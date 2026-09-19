// Mirrors the single-row device_status table (see supabase/migrations).
export type PumpMode = "auto" | "manual";

export interface DeviceStatus {
  id: number;
  is_online: boolean;
  pump_on: boolean;
  mode: PumpMode;
  dry_threshold: number;
  last_seen_at: string | null;
  updated_at: string;
}
