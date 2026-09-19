// Mirrors the pump_activity table (see supabase/migrations). apps/api
// only ever inserts rows here; it never reads them back.
export type PumpActivitySource = "manual" | "auto";

export interface PumpActivityInput {
  pump_on: boolean;
  source: PumpActivitySource;
}
