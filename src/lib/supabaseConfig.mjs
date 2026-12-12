/** @param {string | undefined} url @param {string | undefined} anonKey */
export function getSupabaseConfig(url, anonKey) {
  const missing = [
    !url?.trim() && 'VITE_SUPABASE_URL',
    !anonKey?.trim() && 'VITE_SUPABASE_ANON_KEY',
  ].filter(Boolean);
  return {
    configured: missing.length === 0,
    missing,
    error: missing.length
      ? `Supabase is not configured. Missing ${missing.join(' and ')}. Add both values to .env.local for local development and to your Vercel/Netlify environment variables for each deployment environment, then restart or redeploy.`
      : '',
  };
}
