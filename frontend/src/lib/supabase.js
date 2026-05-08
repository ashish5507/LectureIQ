/**
 * LectureIQ — Supabase Client
 * Initializes the Supabase browser client for auth and storage operations.
 * Gracefully handles missing env vars for local development.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Create Supabase client only when credentials are available.
 * This allows public pages to render even without a configured Supabase project.
 */
let supabase = null;

if (supabaseUrl && supabaseAnonKey) {
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });
}

export { supabase };

