import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../../src/types/database';

/**
 * SERVER-ONLY Supabase admin client for Netlify Functions v2.
 * Uses SUPABASE_SERVICE_ROLE_KEY (bypasses RLS) — NEVER import this file from src/.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  const url = Netlify.env.get('SUPABASE_URL') || Netlify.env.get('VITE_SUPABASE_URL');
  const serviceRoleKey = Netlify.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !serviceRoleKey) {
    throw new Error('Server Supabase credentials are not configured.');
  }

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
