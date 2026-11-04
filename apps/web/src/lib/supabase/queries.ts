import { supabase } from "./client";
import type { DeviceStatus } from "@/types/device";
import type { SensorReading } from "@/types/sensor";
import type { PumpActivity } from "@/types/pumpActivity";
import type { LedControl } from "@/types/led";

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
// first, for charting. Capped at 2000 rows as a safety net against an
// unexpectedly high ESP32 reporting frequency.
export async function getSensorHistory(hours: number): Promise<SensorReading[]> {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("sensor_data")
    .select("*")
    .gte("recorded_at", since)
    .order("recorded_at", { ascending: true })
    .limit(2000);

  if (error) {
    throw new Error(`Failed to fetch sensor history: ${error.message}`);
  }

  return data ?? [];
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

// The single led_control row (LED lab page): what the dashboard wants
// the two LEDs on the device to do.
export async function getLedControl(): Promise<LedControl | null> {
  const { data, error } = await supabase
    .from("led_control")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch LED control: ${error.message}`);
  }

  return data;
}
