import "./loadEnv.js";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { supabaseAdmin } from "./lib/supabase/client.js";
import { sensorRoutes } from "./routes/sensor.js";
import { controlRoutes } from "./routes/control.js";
import { deviceRoutes } from "./routes/device.js";
import { climateRoutes } from "./routes/climate.js";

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
app.route("/device", deviceRoutes);
app.route("/climate", climateRoutes);

app.onError((error, c) => {
  console.error(error);
  return c.json({ error: "Internal server error" }, 500);
});

// Vercel deploys Hono apps by importing this module's default export
// and wrapping the app's routes as Vercel Functions (zero-config Hono
// support) -- it never calls serve() itself, so starting a local
// listener there would just bind an unused port. Guarded to local
// dev/self-hosted runs only; Vercel sets VERCEL=1 in its build and
// runtime environment.
if (process.env.VERCEL !== "1") {
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`Sirami API listening on port ${info.port}`);
  });
}

export default app;
