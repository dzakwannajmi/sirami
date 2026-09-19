// Mirrors the single-row device_status table (see supabase/migrations/0001_init_schema.sql).
export interface DeviceStatus {
  id: number;
  is_online: boolean;
  pump_on: boolean;
  last_seen_at: string | null;
  updated_at: string;
}
