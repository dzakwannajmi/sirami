import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";
import { isDeviceKeyValid } from "../lib/deviceKey.js";
import type { DeviceStatus } from "../types/device.js";

export const deviceRoutes = new Hono();

// A polling device is not worth a write on every request: the dashboard
// subscribes to device_status through Realtime, so each update would
// also push an event to every open browser. One heartbeat per interval
// is enough to keep the online badge accurate.
// The dashboard treats the board as offline after 30 seconds, three times this.
const HEARTBEAT_INTERVAL_MS = 10_000;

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
