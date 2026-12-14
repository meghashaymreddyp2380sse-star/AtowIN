import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
};

async function hmacHex(secret: string, message: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(message),
  );
  return [...new Uint8Array(signature)]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(left: string, right: string) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return difference === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method !== "POST")
      return Response.json(
        { error: "method not allowed" },
        { status: 405, headers: cors },
      );
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer "))
      return Response.json(
        { error: "unauthorized" },
        { status: 401, headers: cors },
      );
    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (
      Deno.env.get("RAZORPAY_MODE") !== "test" ||
      !keyId?.startsWith("rzp_test_") ||
      !keySecret
    ) {
      return Response.json(
        { error: "Razorpay test credentials are not configured" },
        { status: 503, headers: cors },
      );
    }
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
    });
    const {
      data: { user },
    } = await auth.auth.getUser();
    if (!user)
      return Response.json(
        { error: "unauthorized" },
        { status: 401, headers: cors },
      );
    const body = await req.json();
    const {
      request_id,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;
    if (
      ![
        request_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      ].every((value) => typeof value === "string")
    ) {
      return Response.json(
        { error: "invalid payment response" },
        { status: 400, headers: cors },
      );
    }
    const admin = createClient(url, service);
    const { data: payment } = await admin
      .from("payments")
      .select("id,amount,razorpay_order_id,status")
      .eq("request_id", request_id)
      .eq("customer_id", user.id)
      .single();
    if (!payment || payment.razorpay_order_id !== razorpay_order_id)
      return Response.json(
        { error: "payment order mismatch" },
        { status: 403, headers: cors },
      );
    const expected = await hmacHex(
      keySecret,
      `${payment.razorpay_order_id}|${razorpay_payment_id}`,
    );
    if (!constantTimeEqual(razorpay_signature as string, expected))
      return Response.json(
        { error: "signature verification failed" },
        { status: 400, headers: cors },
      );
    const api = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id as string)}`,
      {
        headers: { Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}` },
      },
    );
    const providerPayment = await api.json();
    if (
      !api.ok ||
      providerPayment.order_id !== payment.razorpay_order_id ||
      providerPayment.amount !== Math.round(Number(payment.amount) * 100) ||
      providerPayment.currency !== "INR" ||
      providerPayment.status !== "captured"
    ) {
      return Response.json(
        { error: "payment is not captured for this order" },
        { status: 422, headers: cors },
      );
    }
    const { error } = await admin
      .from("payments")
      .update({
        provider_payment_id: razorpay_payment_id,
        status: "paid",
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id)
      .eq("razorpay_order_id", razorpay_order_id)
      .select("id")
      .single();
    if (error)
      return Response.json(
        { error: "payment verified but status update failed" },
        { status: 500, headers: cors },
      );
    return Response.json(
      { verified: true },
      { headers: { ...cors, "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "invalid request" },
      { status: 400, headers: cors },
    );
  }
});
