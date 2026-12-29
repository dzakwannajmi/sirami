import { supabase } from "./client";
import type { DeviceStatus } from "@/types/device";
import type { SensorReading } from "@/types/sensor";
import type { PumpActivity } from "@/types/pumpActivity";

export async function getLatestSensorReading(): Promise<SensorReading | null> {
  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch latest sensor reading: ${error.message}`);
  }

  return data;
}

// Fetches sensor_data readings recorded in the last `hours` hours, oldest
// first, for charting. Capped at the newest rows, since a board that reports
// every few seconds passes the cap within hours.
export async function getSensorHistory(hours: number): Promise<SensorReading[]> {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .gte("recorded_at", since)
    .order("recorded_at", { ascending: false })
    .limit(1000);

  if (error) {
    throw new Error(`Failed to fetch sensor history: ${error.message}`);
  }

  return (data ?? []).reverse();
}

export async function getDeviceStatus(): Promise<DeviceStatus | null> {
  const { data, error } = await supabase
    .from("device_status")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch device status: ${error.message}`);
  }

  return data;
}

// Latest pump state changes (manual toggles and auto-decision flips),
// newest first. Capped at `limit` rows -- this is a supplementary log
// next to the sensor history table, not a paginated archive.
export async function getPumpActivity(limit: number): Promise<PumpActivity[]> {
  const { data, error } = await supabase
    .from("pump_activity")
    .select("*")
    .order("changed_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch pump activity: ${error.message}`);
  }

  return data ?? [];
}
