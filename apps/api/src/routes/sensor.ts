import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import type { SensorReadingInput } from "../types/sensor.js";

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
    typeof soil_moisture === "number" &&
    typeof temperature === "number" &&
    typeof air_humidity === "number" &&
    typeof light_level === "number"
  );
}

// ESP32 posts a new reading here after each sensor cycle.
sensorRoutes.post("/", async (c) => {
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

  return c.json({ ok: true }, 201);
});
