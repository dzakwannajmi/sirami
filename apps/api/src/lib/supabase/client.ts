import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable. " +
      "Copy apps/api/.env.example to apps/api/.env and fill in the values from the Supabase dashboard."
  );
}

// Service role client: bypasses row level security. Used only on the
// backend to write sensor readings and device status coming from the
// ESP32. Never expose this client or its key to apps/web.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
