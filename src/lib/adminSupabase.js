import { createClient } from "@supabase/supabase-js";

const url =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://lztxxxexbpxrkxdfxbgk.supabase.co";

const key =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable_tnpMeXTZIxECYi60Vxf_gg_F6VdJCrf";

// Dedicated authentication storage for administrator sessions.
// This keeps administrator login separate from customer login.
export const adminSupabase = createClient(url, key, {
  auth: {
    storageKey: "moscat-admin-auth-v1",
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    experimental: {
      passkey: true,
    },
  },
});
