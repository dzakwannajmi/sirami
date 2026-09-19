import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";

export const controlRoutes = new Hono();

function isValidPumpControlInput(body: unknown): body is { pump_on: boolean } {
  if (typeof body !== "object" || body === null) {
    return false;
  }

  const { pump_on } = body as Record<string, unknown>;

  return typeof pump_on === "boolean";
}

// Dashboard calls this to turn the misting pump on or off.
controlRoutes.patch("/pump", async (c) => {
  let body: unknown;

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!isValidPumpControlInput(body)) {
    return c.json({ error: "Body must include boolean pump_on" }, 400);
  }

  const { data, error } = await supabaseAdmin
    .from("device_status")
    .update({ pump_on: body.pump_on, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select()
    .maybeSingle();

  if (error) {
    return c.json({ error: "Failed to update pump status" }, 500);
  }

  return c.json({ ok: true, device_status: data });
});
