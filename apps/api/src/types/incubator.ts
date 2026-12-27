// Mirrors the single-row incubator table (see supabase/migrations).
export const INCUBATOR_FLAGS = [
  "manual",
  "heater_on",
  "mist_on",
  "fan_on",
  "servo_on",
  "hatching",
] as const;

export type IncubatorFlag = (typeof INCUBATOR_FLAGS)[number];

// Body accepted by PATCH /control/incubator: any subset, at least one field.
export type IncubatorPatch = Partial<Record<IncubatorFlag, boolean>>;

export interface Incubator extends Record<IncubatorFlag, boolean> {
  id: number;
  // Null until the board reports, or while its sensor cannot be read.
  temperature: number | null;
  humidity: number | null;
  heater_state: boolean;
  mist_state: boolean;
  fan_state: boolean;
  last_seen_at: string | null;
  updated_at: string;
}
