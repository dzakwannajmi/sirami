import { supabase } from "./client";
import type { DeviceStatus } from "@/types/device";
import type { SensorReading } from "@/types/sensor";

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
