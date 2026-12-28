import { supabase } from "./client";
import type { DeviceStatus } from "@/types/device";
import type { SensorReading } from "@/types/sensor";
import type { PumpActivity } from "@/types/pumpActivity";
import type { Incubator } from "@/types/incubator";
import type { LedControl } from "@/types/led";
import type { ClimateReading } from "@/types/climate";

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

// Newest rows kept per history query. At one reading a minute this covers
// more than the longest chart range (24 hours = 1440 rows).
const CLIMATE_HISTORY_LIMIT = 2000;

export async function getLatestClimateReading(): Promise<ClimateReading | null> {
  const { data, error } = await supabase
    .from("climate_readings")
    .select("*")
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch latest climate reading: ${error.message}`);
  }

  return data;
}

// Climate readings from the last `hours` hours, oldest first, for charting.
// Fetched newest-first so the row limit drops the oldest rows, never the
// latest ones, then reversed.
export async function getClimateHistory(hours: number): Promise<ClimateReading[]> {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("climate_readings")
    .select("*")
    .gte("recorded_at", since)
    .order("recorded_at", { ascending: false })
    .limit(CLIMATE_HISTORY_LIMIT);

  if (error) {
    throw new Error(`Failed to fetch climate history: ${error.message}`);
  }

  return (data ?? []).reverse();
}

// The single incubator row: dashboard commands and the board's last report.
export async function getIncubator(): Promise<Incubator | null> {
  const { data, error } = await supabase
    .from("incubator")
    .select("*")
    .eq("id", 1)
    .maybeSingle<Incubator>();

  if (error) {
    throw new Error(`Failed to fetch incubator: ${error.message}`);
  }

  return data;
}
