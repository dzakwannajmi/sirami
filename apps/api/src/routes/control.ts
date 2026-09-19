import { Hono } from "hono";
import { supabaseAdmin } from "../lib/supabase/client.js";

export const controlRoutes = new Hono();

function isValidPumpControlInput(body: unknown): body is { pump_on: boolean } {
  if (typeof body !== "object" || body === null) {
    return false;
  }
  const { pump_on } = body as Record<string, unknown>;
  return typeof pump_on === "boolean";
}

// Verifies the Supabase Auth session attached to the request. The
// dashboard is the only caller of this route, and it sends the
// user's own access token as a Bearer header (see
// apps/web/src/lib/api/client.ts). This is the one endpoint that
// flips a physical relay, so it must reject anyone without a valid
// session rather than trusting the caller.
async function getAuthenticatedUserId(
  authHeader: string | undefined
): Promise<string | null> {
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice("Bearer ".length);
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }
  return data.user.id;
}

controlRoutes.patch("/pump", async (c) => {
  const userId = await getAuthenticatedUserId(c.req.header("Authorization"));
  if (!userId) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  if (!isValidPumpControlInput(body)) {
    return c.json({ error: "Body must include boolean pump_on" }, 400);
  }
  const { data, error } = await supabaseAdmin
    .from("device_status")
    .update({ pump_on: body.pump_on, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select()
    .maybeSingle();
  if (error) {
    return c.json({ error: "Failed to update pump status" }, 500);
  }
  return c.json({ ok: true, device_status: data });
});
