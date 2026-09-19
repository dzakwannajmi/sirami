import "./loadEnv.js";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { supabaseAdmin } from "./lib/supabase/client.js";
import { sensorRoutes } from "./routes/sensor.js";
import { controlRoutes } from "./routes/control.js";

const port = Number(process.env.PORT ?? 3001);
const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: webOrigin,
    allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
  })
);

// Proves the API can reach Supabase: reads the singleton device_status
// row through the service role client.
app.get("/health", async (c) => {
  const { error } = await supabaseAdmin
    .from("device_status")
    .select("id")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return c.json({ status: "error", supabase: error.message }, 500);
  }

  return c.json({ status: "ok", supabase: "connected" });
});

app.route("/sensor", sensorRoutes);
app.route("/control", controlRoutes);

app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Internal server error" }, 500);
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Sirami API listening on port ${info.port}`);
});
