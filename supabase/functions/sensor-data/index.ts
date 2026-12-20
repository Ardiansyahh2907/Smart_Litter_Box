import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export default {
  fetch: withSupabase(
    { auth: ["publishable"] },
    async (req, ctx) => {
      if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
      }

      if (req.method !== "POST") {
        return Response.json(
          { success: false, message: "Method not allowed" },
          { status: 405, headers: corsHeaders }
        );
      }

      const deviceToken = Deno.env.get("DEVICE_TOKEN");
      const requestToken = req.headers.get("x-device-token");

      if (!deviceToken || requestToken !== deviceToken) {
        return Response.json(
          { success: false, message: "Unauthorized device" },
          { status: 401, headers: corsHeaders }
        );
      }

      try {
        const body = await req.json();
        const { weight_grams, detected, distance_cm } = body;

        if (
          typeof weight_grams !== "number" ||
          !Number.isFinite(weight_grams) ||
          weight_grams < 0 ||
          typeof detected !== "boolean" ||
          (
            distance_cm !== null &&
            distance_cm !== undefined &&
            (
              typeof distance_cm !== "number" ||
              !Number.isFinite(distance_cm) ||
              distance_cm < 0
            )
          )
        ) {
          return Response.json(
            { success: false, message: "Invalid sensor data" },
            { status: 400, headers: corsHeaders }
          );
        }

        const { data, error } = await ctx.supabaseAdmin
          .from("sensor_readings")
          .insert({
            weight_grams,
            detected,
            distance_cm: distance_cm ?? null,
          })
          .select()
          .single();

        if (error) {
          return Response.json(
            { success: false, message: error.message },
            { status: 500, headers: corsHeaders }
          );
        }

        return Response.json(
          {
            success: true,
            message: "Sensor data saved successfully",
            data,
          },
          { status: 201, headers: corsHeaders }
        );
      } catch {
        return Response.json(
          { success: false, message: "Invalid request body" },
          { status: 400, headers: corsHeaders }
        );
      }
    }
  ),
};
