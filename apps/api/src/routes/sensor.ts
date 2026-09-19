import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import type { SensorReadingInput } from "../types/sensor.js";
import type { DeviceStatus } from "../types/device.js";

export const sensorRoutes = new Hono();

// Optional shared-secret check for the ESP32's ingestion endpoint.
// Unlike /control/pump (a Supabase Auth session), the caller here is
// firmware, not a logged-in browser, so it needs a different
// mechanism (see docs/progress/project-status.md for why this is
// opt-in rather than always-on): set DEVICE_API_KEY in apps/api/.env
// and have the ESP32 send it as the X-Device-Key header to require
// it. Left unset (the default, matching every deployment so far),
// this check is skipped entirely so existing firmware keeps working
// unchanged -- enforcing it unconditionally would have started
// rejecting every reading from Najmi's actual physical device the
// moment this shipped, with no way for him to fix it except editing
// firmware that lives outside this repo.
function isDeviceKeyValid(providedKey: string | undefined): boolean {
  const expectedKey = process.env.DEVICE_API_KEY;
  if (!expectedKey) {
    return true;
  }
  return providedKey === expectedKey;
}

function isValidSensorReadingInput(body: unknown): body is SensorReadingInput {
  if (typeof body !== "object" || body === null) {
    return false;
  }

  const { soil_moisture, temperature, air_humidity, light_level } = body as Record<
    string,
    unknown
  >;

  return (
    typeof soil_moisture === "number" &&
    typeof temperature === "number" &&
    typeof air_humidity === "number" &&
    typeof light_level === "number"
  );
}

// When device_status.mode is "auto", decides whether the pump should
// be on based on how the latest soil_moisture reading compares to the
// configurable dry_threshold (lower soil_moisture means drier soil).
// Only touches the database when the decision actually changes the
// pump's current state, so a steady reading does not spam
// device_status updates or the activity log every sensor cycle.
async function applyAutoPumpDecision(soilMoisture: number): Promise<void> {
  const { data: status, error: statusError } = await supabaseAdmin
    .from("device_status")
    .select("mode, dry_threshold, pump_on")
    .eq("id", 1)
    .maybeSingle<Pick<DeviceStatus, "mode" | "dry_threshold" | "pump_on">>();

  if (statusError || !status || status.mode !== "auto") {
    return;
  }

  const desiredPumpOn = soilMoisture < status.dry_threshold;
  if (desiredPumpOn === status.pump_on) {
    return;
  }

  const { error: updateError } = await supabaseAdmin
    .from("device_status")
    .update({ pump_on: desiredPumpOn, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (updateError) {
    return;
  }

  await supabaseAdmin
    .from("pump_activity")
    .insert({ pump_on: desiredPumpOn, source: "auto" });
}

// ESP32 posts a new reading here after each sensor cycle.
sensorRoutes.post("/", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;

  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!isValidSensorReadingInput(body)) {
    return c.json(
      {
        error:
          "Body must include numeric soil_moisture, temperature, air_humidity, light_level",
      },
      400
    );
  }

  const { error: insertError } = await supabaseAdmin.from("sensor_data").insert(body);

  if (insertError) {
    return c.json({ error: "Failed to store sensor reading" }, 500);
  }

  const { error: statusError } = await supabaseAdmin
    .from("device_status")
    .update({ is_online: true, last_seen_at: new Date().toISOString() })
    .eq("id", 1);

  if (statusError) {
    return c.json({ error: "Reading stored, but failed to update device status" }, 500);
  }

  await applyAutoPumpDecision(body.soil_moisture);

  return c.json({ ok: true }, 201);
});
