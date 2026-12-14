import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
};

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
    const { request_id } = await req.json();
    if (typeof request_id !== "string")
      return Response.json(
        { error: "request_id required" },
        { status: 400, headers: cors },
      );
    const admin = createClient(url, service);
    const { data: request, error } = await admin
      .from("service_requests")
      .select("id,status,price")
      .eq("id", request_id)
      .eq("customer_id", user.id)
      .single();
    if (
      error ||
      !request ||
      request.status !== "completed" ||
      request.price == null
    ) {
      return Response.json(
        { error: "completed, priced request required" },
        { status: 422, headers: cors },
      );
    }
    const amount = Math.round(Number(request.price) * 100);
    if (!Number.isSafeInteger(amount) || amount < 100)
      return Response.json(
        { error: "invalid request amount" },
        { status: 422, headers: cors },
      );
    const { data: prior, error: lookupError } = await admin
      .from("payments")
      .select("status,razorpay_order_id,amount")
      .eq("request_id", request.id)
      .maybeSingle();
    if (lookupError || prior?.status === "paid")
      return Response.json(
        { error: "Payment unavailable or already paid" },
        { status: 409, headers: cors },
      );
    if (
      prior?.razorpay_order_id &&
      Number(prior.amount) === Number(request.price)
    )
      return Response.json(
        {
          key_id: keyId,
          order_id: prior.razorpay_order_id,
          amount,
          currency: "INR",
        },
        { headers: cors },
      );
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${keyId}:${keySecret}`)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: request.id,
        notes: { request_id: request.id },
      }),
    });
    const order = await response.json();
    if (!response.ok || typeof order.id !== "string")
      return Response.json(
        { error: "Razorpay test order creation failed" },
        { status: 502, headers: cors },
      );
    const { error: saveError } = await admin.from("payments").insert({
      request_id: request.id,
      customer_id: user.id,
      amount: request.price,
      provider: "razorpay",
      razorpay_order_id: order.id,
      status: "created",
      updated_at: new Date().toISOString(),
    });
    if (saveError)
      return Response.json(
        { error: "could not save payment order" },
        { status: 500, headers: cors },
      );
    return Response.json(
      { key_id: keyId, order_id: order.id, amount, currency: "INR" },
      { headers: { ...cors, "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "invalid request" },
      { status: 400, headers: cors },
    );
  }
});
