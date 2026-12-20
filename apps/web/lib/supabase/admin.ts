import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

/**
 * Privileged Supabase client using SUPABASE_SECRET_KEY.
 * Strictly server-only. Use only for trusted backend workflows such as
 * atomic credit RPCs, webhook handlers, and background workers.
 */
export function createServiceRoleSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error("createServiceRoleSupabaseClient() must only run on the server.");
  }
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new Error(
      "Supabase service role is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY.",
    );
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
