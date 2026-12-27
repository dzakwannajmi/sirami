import { supabase } from "@/lib/supabase/client";
import type { PumpMode } from "@/types/device";
import type { IncubatorPatch } from "@/types/incubator";
import type { LedControlPatch } from "@/types/led";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    "Missing NEXT_PUBLIC_API_URL environment variable. Set it in apps/web/.env.local, e.g. http://localhost:3001"
  );
}

// /control/pump and /control/mode require the caller's Supabase Auth
// session (see apps/api/src/routes/control.ts): they change how a
// physical relay behaves, so an unauthenticated request must not be
// able to reach them.
async function authHeader(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function setPumpStatus(pumpOn: boolean): Promise<void> {
  const response = await fetch(`${apiUrl}/control/pump`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(await authHeader()),
    },
    body: JSON.stringify({ pump_on: pumpOn }),
  });

  if (!response.ok) {
    throw new Error(`Failed to update pump status (HTTP ${response.status})`);
  }
}

export async function setPumpMode(mode: PumpMode, dryThreshold?: number): Promise<void> {
  const response = await fetch(`${apiUrl}/control/mode`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(await authHeader()),
    },
    body: JSON.stringify(
      dryThreshold === undefined ? { mode } : { mode, dry_threshold: dryThreshold }
    ),
  });

  if (!response.ok) {
    throw new Error(`Failed to update pump mode (HTTP ${response.status})`);
  }
}

// /control/leds changes what the physical LEDs do, so like the pump
// routes it requires the caller's Supabase Auth session.
export async function setLedControl(patch: LedControlPatch): Promise<void> {
  const response = await fetch(`${apiUrl}/control/leds`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(await authHeader()),
    },
    body: JSON.stringify(patch),
  });

  if (!response.ok) {
    throw new Error(`Failed to update LED control (HTTP ${response.status})`);
  }
}

// Switches a physical heater, so it requires the caller's session too.
export async function setIncubator(patch: IncubatorPatch): Promise<void> {
  const response = await fetch(`${apiUrl}/control/incubator`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(await authHeader()),
    },
    body: JSON.stringify(patch),
  });

  if (!response.ok) {
    throw new Error(`Failed to update incubator (HTTP ${response.status})`);
  }
}
