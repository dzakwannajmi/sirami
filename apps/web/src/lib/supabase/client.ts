import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable. " +
      "Check apps/web/.env.local."
  );
}

// Anon key client: read-only for sensor_data and device_status, enforced
// by row level security policies (see supabase/migrations). Used in
// client components for the initial fetch and for Supabase Realtime
// subscriptions.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
