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
        const { event } = body;

        if (event !== "ENTER" && event !== "EXIT") {
          return Response.json(
            { success: false, message: "Invalid event" },
            { status: 400, headers: corsHeaders }
          );
        }

        if (event === "ENTER") {
          const { data: activeVisit, error: checkError } =
            await ctx.supabaseAdmin
              .from("visits")
              .select("id")
              .is("exited_at", null)
              .order("entered_at", { ascending: false })
              .limit(1)
              .maybeSingle();

          if (checkError) {
            return Response.json(
              { success: false, message: checkError.message },
              { status: 500, headers: corsHeaders }
            );
          }

          if (activeVisit) {
            return Response.json(
              {
                success: true,
                message: "Visit already active",
                data: activeVisit,
              },
              { status: 200, headers: corsHeaders }
            );
          }

          const { data, error } = await ctx.supabaseAdmin
            .from("visits")
            .insert({
              entered_at: new Date().toISOString(),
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
              message: "Visit started",
              data,
            },
            { status: 201, headers: corsHeaders }
          );
        }

        const { data: activeVisit, error: checkError } =
          await ctx.supabaseAdmin
            .from("visits")
            .select("id, entered_at")
            .is("exited_at", null)
            .order("entered_at", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (checkError) {
          return Response.json(
            { success: false, message: checkError.message },
            { status: 500, headers: corsHeaders }
          );
        }

        if (!activeVisit) {
          return Response.json(
            {
              success: false,
              message: "No active visit found",
            },
            { status: 404, headers: corsHeaders }
          );
        }

        const exitedAt = new Date();
        const enteredAt = new Date(activeVisit.entered_at);

        const durationSeconds = Math.max(
          0,
          Math.floor(
            (exitedAt.getTime() - enteredAt.getTime()) / 1000
          )
        );

        const { data, error } = await ctx.supabaseAdmin
          .from("visits")
          .update({
            exited_at: exitedAt.toISOString(),
            duration_seconds: durationSeconds,
          })
          .eq("id", activeVisit.id)
          .is("exited_at", null)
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
            message: "Visit completed",
            data,
          },
          { status: 200, headers: corsHeaders }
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
