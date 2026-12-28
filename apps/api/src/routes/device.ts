import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import { isDeviceKeyValid } from "../lib/deviceKey.js";
import type { DeviceStatus } from "../types/device.js";
import { DEMO_LIMITS, INCUBATOR_FLAGS } from "../types/incubator.js";
import type { LedControl } from "../types/led.js";

export const deviceRoutes = new Hono();

// A polling device is not worth a write on every request: the dashboard
// subscribes to device_status through Realtime, so each update would
// also push an event to every open browser. One heartbeat per interval
// is enough to keep the online badge accurate.
const HEARTBEAT_INTERVAL_MS = 30_000;

// The LED lab page decides online/offline from led_control.last_seen_at, so
// it needs a finer signal than the pump heartbeat above. The page treats
// the device as offline after 30 seconds (see useLedDeviceOnline in
// apps/web), three times this interval, so one missed write never flips it.
const LED_PRESENCE_INTERVAL_MS = 10_000;

type HeartbeatRow = Pick<DeviceStatus, "is_online" | "last_seen_at">;

type CommandRow = Pick<DeviceStatus, "pump_on" | "mode" | "dry_threshold"> &
  HeartbeatRow;

function isHeartbeatDue(row: HeartbeatRow): boolean {
  if (!row.is_online || !row.last_seen_at) {
    return true;
  }
  return Date.now() - new Date(row.last_seen_at).getTime() > HEARTBEAT_INTERVAL_MS;
}

// A successful poll counts as a sign of life, so the dashboard shows the
// device as online even before it sends any sensor data.
async function recordHeartbeatIfDue(row: HeartbeatRow): Promise<void> {
  if (!isHeartbeatDue(row)) {
    return;
  }
  const { error } = await supabaseAdmin
    .from("device_status")
    .update({ is_online: true, last_seen_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) {
    // The command itself was read fine, so the device still gets it.
    console.error("Failed to record device heartbeat:", error.message);
  }
}

// The device polls this to learn what the dashboard wants it to do.
// The pump button on the dashboard writes device_status.pump_on through
// PATCH /control/pump; this route hands that value back to the device.
deviceRoutes.get("/command", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const { data, error } = await supabaseAdmin
    .from("device_status")
    .select("pump_on, mode, dry_threshold, is_online, last_seen_at")
    .eq("id", 1)
    .maybeSingle<CommandRow>();

  if (error || !data) {
    return c.json({ error: "Failed to read device status" }, 500);
  }

  await recordHeartbeatIfDue(data);

  return c.json({
    pump_on: data.pump_on,
    mode: data.mode,
    dry_threshold: data.dry_threshold,
  });
});

// LED lab page: the device polls this for the two LED switches and the
// brightness sliders and light effect chosen on the dashboard
// (PATCH /control/leds).
deviceRoutes.get("/leds", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const [ledResult, statusResult] = await Promise.all([
    supabaseAdmin
      .from("led_control")
      .select(
        "led1_on, led2_on, led1_brightness, led2_brightness, effect, last_seen_at"
      )
      .eq("id", 1)
      .maybeSingle<
        Pick<
          LedControl,
          | "led1_on"
          | "led2_on"
          | "led1_brightness"
          | "led2_brightness"
          | "effect"
          | "last_seen_at"
        >
      >(),
    supabaseAdmin
      .from("device_status")
      .select("is_online, last_seen_at")
      .eq("id", 1)
      .maybeSingle<HeartbeatRow>(),
  ]);

  if (ledResult.error || !ledResult.data) {
    return c.json({ error: "Failed to read LED control" }, 500);
  }

  if (statusResult.data) {
    await recordHeartbeatIfDue(statusResult.data);
  }

  const { last_seen_at: lastSeenAt, ...command } = ledResult.data;
  const presenceDue =
    !lastSeenAt ||
    Date.now() - new Date(lastSeenAt).getTime() > LED_PRESENCE_INTERVAL_MS;
  if (presenceDue) {
    const { error: presenceError } = await supabaseAdmin
      .from("led_control")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", 1);
    if (presenceError) {
      // The command itself was read fine, so the device still gets it.
      console.error("Failed to record LED presence:", presenceError.message);
    }
  }

  return c.json(command);
});

interface IncubatorReport {
  temperature: number | null;
  humidity: number | null;
  heater_state: boolean;
  mist_state: boolean;
  fan_state: boolean;
}

function isReading(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isValidIncubatorReport(body: unknown): body is IncubatorReport {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const fields = body as Record<string, unknown>;
  return (
    isReading(fields.temperature) &&
    isReading(fields.humidity) &&
    typeof fields.heater_state === "boolean" &&
    typeof fields.mist_state === "boolean" &&
    typeof fields.fan_state === "boolean"
  );
}

// Incubator: one request both reports what the board sees and returns what
// the dashboard wants, so the board needs a single HTTPS round trip.
deviceRoutes.post("/incubator", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  if (!isValidIncubatorReport(body)) {
    return c.json({ error: "Invalid incubator report" }, 400);
  }

  const { temperature, humidity, heater_state, mist_state, fan_state } = body;
  const { data, error } = await supabaseAdmin
    .from("incubator")
    .update({
      temperature,
      humidity,
      heater_state,
      mist_state,
      fan_state,
      last_seen_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select(
      [
        ...INCUBATOR_FLAGS,
        ...Object.keys(DEMO_LIMITS),
        "servo_test",
        "servo_test_id",
      ].join(", ")
    )
    .maybeSingle();
  if (error || !data) {
    return c.json({ error: "Failed to sync incubator" }, 500);
  }

  return c.json(data);
});

// Smart Garden: the board reports its drip valve. In auto mode the board's own
// rules decide, so pump_on mirrors the valve. "forced" means the board closed it
// for safety (open too long, or a sensor fault), which also ends a manual run.
deviceRoutes.post("/valve", async (c) => {
  if (!isDeviceKeyValid(c.req.header("X-Device-Key"))) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  const { open, forced } = (body ?? {}) as Record<string, unknown>;
  if (typeof open !== "boolean" || typeof forced !== "boolean") {
    return c.json({ error: "Body must include boolean open and forced" }, 400);
  }

  const { data: status, error } = await supabaseAdmin
    .from("device_status")
    .select("mode, pump_on")
    .eq("id", 1)
    .maybeSingle<Pick<DeviceStatus, "mode" | "pump_on">>();
  if (error || !status) {
    return c.json({ error: "Failed to read device status" }, 500);
  }

  // In manual mode the dashboard owns pump_on, unless the board forced it shut.
  const pumpOn = forced ? false : open;
  if ((status.mode === "manual" && !forced) || pumpOn === status.pump_on) {
    return c.json({ ok: true });
  }

  const { error: updateError } = await supabaseAdmin
    .from("device_status")
    .update({ pump_on: pumpOn, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (updateError) {
    return c.json({ error: "Failed to update pump status" }, 500);
  }
  await supabaseAdmin.from("pump_activity").insert({ pump_on: pumpOn, source: "auto" });

  return c.json({ ok: true });
});
