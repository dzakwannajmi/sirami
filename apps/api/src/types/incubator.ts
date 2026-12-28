// Mirrors the single-row incubator table (see supabase/migrations).
export const INCUBATOR_FLAGS = [
  "manual",
  "heater_on",
  "mist_on",
  "fan_on",
  "servo_on",
  "hatching",
  "demo",
  "turn_6h",
] as const;

// Values the board uses in place of its sensor while demo is on.
export const DEMO_LIMITS = {
  demo_temperature: { min: 20, max: 45 },
  demo_humidity: { min: 20, max: 95 },
} as const;

export type DemoField = keyof typeof DEMO_LIMITS;

// One-shot servo tests the board can run.
export const SERVO_TESTS = ["90", "180", "240", "360", "full"] as const;

export type ServoTest = (typeof SERVO_TESTS)[number];

export type IncubatorFlag = (typeof INCUBATOR_FLAGS)[number];

// Body accepted by PATCH /control/incubator: any subset, at least one field.
export type IncubatorPatch = Partial<
  Record<IncubatorFlag, boolean> &
    Record<DemoField, number> & { servo_test: ServoTest }
>;

export interface Incubator
  extends Record<IncubatorFlag, boolean>,
    Record<DemoField, number> {
  id: number;
  servo_test: ServoTest | null;
  // Changes on every test request, so the same test can run again.
  servo_test_id: number;
  // Null until the board reports, or while its sensor cannot be read.
  temperature: number | null;
  humidity: number | null;
  heater_state: boolean;
  mist_state: boolean;
  fan_state: boolean;
  last_seen_at: string | null;
  updated_at: string;
}
