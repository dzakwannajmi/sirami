import { existsSync } from "node:fs";
import path from "node:path";

const envPath = path.resolve(import.meta.dirname, "../.env");

// Load apps/api/.env in local development. In production the hosting
// platform injects environment variables directly, so there is no
// .env file to read.
//
// Must stay the first import in src/index.ts: ES module imports
// evaluate in the order they appear, so this side effect runs before
// the Supabase client module, which reads SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY at import time.
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}
