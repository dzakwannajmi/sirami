import { supabase } from "@/lib/supabase/client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error(
    "Missing NEXT_PUBLIC_API_URL environment variable. Set it in apps/web/.env.local, e.g. http://localhost:3001"
  );
}

// /control/pump requires the caller's Supabase Auth session (see
// apps/api/src/routes/control.ts): it flips a physical relay, so an
// unauthenticated request must not be able to reach it.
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
