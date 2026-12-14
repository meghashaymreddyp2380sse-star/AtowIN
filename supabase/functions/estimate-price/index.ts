import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method !== "POST")
      return new Response("Method not allowed", { status: 405, headers: cors });
    const jwt = req.headers.get("Authorization");
    if (!jwt?.startsWith("Bearer "))
      return Response.json(
        { error: "unauthorized" },
        { status: 401, headers: cors },
      );
    const url = Deno.env.get("SUPABASE_URL")!,
      anon = Deno.env.get("SUPABASE_ANON_KEY")!,
      service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth = createClient(url, anon, {
      global: { headers: { Authorization: jwt } },
    });
    const {
      data: { user },
      error,
    } = await auth.auth.getUser();
    if (error || !user)
      return Response.json(
        { error: "unauthorized" },
        { status: 401, headers: cors },
      );
    const body = await req.json();
    const { service_type, pickup, dropoff, fuel_type, litres } = body;
    if (
      !["tow", "fuel"].includes(service_type) ||
      !pickup ||
      typeof pickup.lon !== "number" ||
      typeof pickup.lat !== "number"
    )
      return Response.json(
        { error: "invalid input" },
        { status: 400, headers: cors },
      );
    if (
      service_type === "fuel" &&
      Deno.env.get("ENABLE_FUEL_DELIVERY") === "false"
    )
      return Response.json(
        { error: "service unavailable" },
        { status: 404, headers: cors },
      );
    const { data: profile } = await auth
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "customer")
      return Response.json(
        { error: "customer account required" },
        { status: 403, headers: cors },
      );
    const admin = createClient(url, service);
    const { data, error: priceError } = await admin.rpc(
      "estimate_service_price",
      {
        p_service_type: service_type,
        p_pickup_lon: pickup.lon,
        p_pickup_lat: pickup.lat,
        p_dropoff_lon: dropoff?.lon ?? null,
        p_dropoff_lat: dropoff?.lat ?? null,
        p_fuel_type: fuel_type ?? null,
        p_litres: litres ?? null,
      },
    );
    if (priceError)
      return Response.json(
        { error: "estimate unavailable" },
        { status: 422, headers: cors },
      );
    return Response.json(data, {
      headers: { ...cors, "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "invalid request" },
      { status: 400, headers: cors },
    );
  }
});
