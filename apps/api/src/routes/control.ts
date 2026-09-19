import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import type { PumpMode } from "../types/device.js";

export const controlRoutes = new Hono();

function isValidPumpControlInput(body: unknown): body is { pump_on: boolean } {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const { pump_on } = body as Record<string, unknown>;
  return typeof pump_on === "boolean";
}

function isValidPumpModeInput(
  body: unknown
): body is { mode: PumpMode; dry_threshold?: number } {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const { mode, dry_threshold } = body as Record<string, unknown>;
  if (mode !== "auto" && mode !== "manual") {
    return false;
  }
  return dry_threshold === undefined || typeof dry_threshold === "number";
}

// Verifies the Supabase Auth session attached to the request. The
// dashboard is the only caller of these routes, and it sends the
// user's own access token as a Bearer header (see
// apps/web/src/lib/api/client.ts). These are the endpoints that
// change how a physical relay behaves, so they must reject anyone
// without a valid session rather than trusting the caller.
async function getAuthenticatedUserId(
  authHeader: string | undefined
): Promise<string | null> {
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice("Bearer ".length);
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }
  return data.user.id;
}

controlRoutes.patch("/pump", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.header("Authorization"));
  if (!userId) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  if (!isValidPumpControlInput(body)) {
    return c.json({ error: "Body must include boolean pump_on" }, 400);
  }

  // A manual toggle from the dashboard is an override: force mode back
  // to "manual" so the auto-decision logic in POST /sensor does not
  // immediately flip the pump back on the next reading.
  const { data, error } = await supabaseAdmin
    .from("device_status")
    .update({
      pump_on: body.pump_on,
      mode: "manual",
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select()
    .maybeSingle();
  if (error) {
    return c.json({ error: "Failed to update pump status" }, 500);
  }

  const { error: activityError } = await supabaseAdmin
    .from("pump_activity")
    .insert({ pump_on: body.pump_on, source: "manual" });
  if (activityError) {
    return c.json(
      { error: "Pump updated, but failed to record activity log" },
      500
    );
  }

  return c.json({ ok: true, device_status: data });
});

controlRoutes.patch("/mode", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.header("Authorization"));
  if (!userId) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  if (!isValidPumpModeInput(body)) {
    return c.json(
      { error: "Body must include mode ('auto' | 'manual') and optional numeric dry_threshold" },
      400
    );
  }

  const update: { mode: PumpMode; dry_threshold?: number; updated_at: string } = {
    mode: body.mode,
    updated_at: new Date().toISOString(),
  };
  if (body.dry_threshold !== undefined) {
    update.dry_threshold = body.dry_threshold;
  }

  const { data, error } = await supabaseAdmin
    .from("device_status")
    .update(update)
    .eq("id", 1)
    .select()
    .maybeSingle();
  if (error) {
    return c.json({ error: "Failed to update pump mode" }, 500);
  }

  return c.json({ ok: true, device_status: data });
});
