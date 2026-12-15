import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupabaseConfig } from '../src/lib/supabaseConfig.mjs';

test('reports both missing Supabase browser variables and setup locations', () => {
  const config = getSupabaseConfig('', undefined);
  assert.equal(config.configured, false);
  assert.deepEqual(config.missing, ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']);
  assert.match(config.error, /\.env\.local/);
  assert.match(config.error, /Vercel\/Netlify/);
});

test('identifies only the missing key', () => {
  assert.deepEqual(getSupabaseConfig('https://project.supabase.co', '').missing, ['VITE_SUPABASE_ANON_KEY']);
});

test('accepts both non-empty values', () => {
  assert.deepEqual(getSupabaseConfig('https://project.supabase.co', 'anon-key'), {
    configured: true, missing: [], error: '',
  });
});
