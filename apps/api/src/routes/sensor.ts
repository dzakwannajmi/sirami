import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import { isDeviceKeyValid } from "../lib/deviceKey.js";
import type { SensorReadingInput } from "../types/sensor.js";
import type { DeviceStatus } from "../types/device.js";

export const sensorRoutes = new Hono();

function isValidSensorReadingInput(body: unknown): body is SensorReadingInput {
  if (typeof body !== "object" || body === null) {
    return false;
  }

  const { soil_moisture, temperature, air_humidity, light_level } = body as Record<
    string,
    unknown
  >;

  return (
    (soil_moisture === null || typeof soil_moisture === "number") &&
    typeof temperature === "number" &&
    typeof air_humidity === "number" &&
    (light_level === undefined || light_level === null || typeof light_level === "number")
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
          "Body must include numeric temperature and air_humidity, soil_moisture (number or null), and optional light_level",
      },
      400
    );
  }

  const { soil_moisture, temperature, air_humidity, light_level } = body;
  const { error: insertError } = await supabaseAdmin.from("sensor_data").insert({
    soil_moisture,
    temperature,
    air_humidity,
    light_level: light_level ?? null,
  });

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

  // A board that runs its own valve rules reports the result through
  // POST /device/valve, so the threshold decision here must not override it.
  // A null soil_moisture means the probe is faulty, so there is nothing to
  // decide from.
  const selfControlled = "self_controlled" in body && body.self_controlled === true;
  if (!selfControlled && soil_moisture !== null) {
    await applyAutoPumpDecision(soil_moisture);
  }

  return c.json({ ok: true }, 201);
});
