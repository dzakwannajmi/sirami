// Mirrors the pump_activity table (see supabase/migrations).
export type PumpActivitySource = "manual" | "auto";

export interface PumpActivity {
  id: number;
  pump_on: boolean;
  source: PumpActivitySource;
  changed_at: string;
}
