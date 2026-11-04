// Mirrors the single-row led_control table (see supabase/migrations).
export const LED_EFFECTS = [
  "none",
  "alternate_blink",
  "sync_blink",
  "breathing_fade",
  "swing_fade",
  "sos",
  "candle",
] as const;

export type LedEffect = (typeof LED_EFFECTS)[number];

export interface LedControl {
  id: number;
  led1_on: boolean;
  led2_on: boolean;
  // Percent, 0-100. Applies while the LED is on and no effect is running.
  led1_brightness: number;
  led2_brightness: number;
  effect: LedEffect;
  // Last time the device polled for commands. Null until it first does.
  last_seen_at: string | null;
  updated_at: string;
}

// Body accepted by PATCH /control/leds: any subset, at least one field.
export interface LedControlPatch {
  led1_on?: boolean;
  led2_on?: boolean;
  led1_brightness?: number;
  led2_brightness?: number;
  effect?: LedEffect;
}

export function isLedEffect(value: unknown): value is LedEffect {
  return typeof value === "string" && (LED_EFFECTS as readonly string[]).includes(value);
}

export function isBrightness(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100;
}
