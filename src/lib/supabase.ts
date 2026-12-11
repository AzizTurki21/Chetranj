import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './supabaseConfig.mjs';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const config = getSupabaseConfig(url, anonKey);

export const isSupabaseConfigured = config.configured;
export const supabaseConfigError = config.error;

// Never create a client with fake credentials: it hides configuration mistakes
// and can send requests to an unintended endpoint.
export const supabase: SupabaseClient | null = config.configured
  ? createClient(url!, anonKey!)
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error(supabaseConfigError);
  return supabase;
}
