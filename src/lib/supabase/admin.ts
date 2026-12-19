import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client with the service role key. Used only to look up
 * the email address of the person we need to notify. Returns null when the key
 * is not configured, so notifications are skipped rather than breaking a page.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // The Vercel variable was saved as UPABASE_SERVICE_ROLE_KEY (missing S) and Vercel can't rename keys; accept both.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.UPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
