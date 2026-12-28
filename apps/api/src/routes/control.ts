import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import type { PumpMode } from "../types/device.js";
import {
  DEMO_LIMITS,
  INCUBATOR_FLAGS,
  SERVO_TESTS,
  type IncubatorPatch,
} from "../types/incubator.js";
import { isBrightness, isLedEffect, type LedControlPatch } from "../types/led.js";

export const controlRoutes = new Hono();

function isValidLedControlInput(body: unknown): body is LedControlPatch {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const fields = body as Record<string, unknown>;
  const { led1_on, led2_on, led1_brightness, led2_brightness, effect } = fields;
  const provided = [led1_on, led2_on, led1_brightness, led2_brightness, effect];
  if (provided.every((value) => value === undefined)) {
    return false;
  }
  if (led1_on !== undefined && typeof led1_on !== "boolean") {
    return false;
  }
  if (led2_on !== undefined && typeof led2_on !== "boolean") {
    return false;
  }
  if (led1_brightness !== undefined && !isBrightness(led1_brightness)) {
    return false;
  }
  if (led2_brightness !== undefined && !isBrightness(led2_brightness)) {
    return false;
  }
  return effect === undefined || isLedEffect(effect);
}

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

function isValidIncubatorInput(body: unknown): body is IncubatorPatch {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const entries = Object.entries(body);
  return (
    entries.length > 0 &&
    entries.every(([key, value]) => {
      if ((INCUBATOR_FLAGS as readonly string[]).includes(key)) {
        return typeof value === "boolean";
      }
      if (key === "servo_test") {
        return (SERVO_TESTS as readonly unknown[]).includes(value);
      }
      if (key !== "demo_temperature" && key !== "demo_humidity") {
        return false;
      }
      const { min, max } = DEMO_LIMITS[key];
      return typeof value === "number" && value >= min && value <= max;
    })
  );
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

// LED lab page: each LED has its own on/off flag, plus an optional light
// effect. Only the fields present in the body are changed. Same
// Supabase Auth requirement as the pump routes above.
controlRoutes.patch("/leds", async (c) => {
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
  if (!isValidLedControlInput(body)) {
    return c.json(
      {
        error:
          "Body must include at least one of boolean led1_on/led2_on, integer led1_brightness/led2_brightness (0-100), or a valid effect",
      },
      400
    );
  }

  const update: LedControlPatch & { updated_at: string } = {
    updated_at: new Date().toISOString(),
  };
  if (body.led1_on !== undefined) update.led1_on = body.led1_on;
  if (body.led2_on !== undefined) update.led2_on = body.led2_on;
  if (body.led1_brightness !== undefined) update.led1_brightness = body.led1_brightness;
  if (body.led2_brightness !== undefined) update.led2_brightness = body.led2_brightness;
  if (body.effect !== undefined) update.effect = body.effect;

  const { data, error } = await supabaseAdmin
    .from("led_control")
    .update(update)
    .eq("id", 1)
    .select()
    .maybeSingle();
  if (error) {
    return c.json({ error: "Failed to update LED control" }, 500);
  }

  return c.json({ ok: true, led_control: data });
});

// Incubator page: mode, manual switches, tray servo and hatching phase. Only
// the fields present in the body are changed.
controlRoutes.patch("/incubator", async (c) => {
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
  if (!isValidIncubatorInput(body)) {
    return c.json(
      {
        error: `Body must include booleans among ${INCUBATOR_FLAGS.join(", ")}, or demo_temperature/demo_humidity in range, or servo_test`,
      },
      400
    );
  }

  const { error } = await supabaseAdmin
    .from("incubator")
    .update({
      ...body,
      ...(body.servo_test && { servo_test_id: Date.now() }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);
  if (error) {
    return c.json({ error: "Failed to update incubator" }, 500);
  }

  return c.json({ ok: true });
});
