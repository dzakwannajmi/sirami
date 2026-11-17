import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import { isDeviceKeyValid } from "../lib/deviceKey.js";
import type { ClimateReadingInput } from "../types/climate.js";

export const climateRoutes = new Hono();

// Ranges the DHT11 and DHT22 can actually report. They also match the
// CHECK constraints on climate_readings, so a bad reading is rejected here
// with a clear message instead of failing in the database.
const MIN_TEMPERATURE = -40;
const MAX_TEMPERATURE = 80;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidClimateInput(body: unknown): body is ClimateReadingInput {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const { temperature, humidity } = body as Record<string, unknown>;
  return (
    isFiniteNumber(temperature) &&
    isFiniteNumber(humidity) &&
    temperature >= MIN_TEMPERATURE &&
    temperature <= MAX_TEMPERATURE &&
    humidity >= 0 &&
    humidity <= 100
  );
}

// The device posts one temperature and humidity reading here, roughly once
// a minute. Every post becomes a new row, so the history survives the device
// being switched off.
climateRoutes.post("/", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  if (!isValidClimateInput(body)) {
    return c.json(
      {
        error:
          "Body must include numeric temperature (-40 to 80) and humidity (0 to 100)",
      },
      400
    );
  }

  const { error } = await supabaseAdmin
    .from("climate_readings")
    .insert({ temperature: body.temperature, humidity: body.humidity });
  if (error) {
    return c.json({ error: "Failed to store climate reading" }, 500);
  }

  return c.json({ ok: true }, 201);
});
