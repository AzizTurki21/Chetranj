# Torcheg deployment

## Required Supabase configuration

The app reads exactly these Vite variables at build time:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Copy `.env.example` to `.env.local` and fill both values from **Supabase → Project Settings → API** (`Project URL` and the publishable/anon key). Never use a `service_role` or secret key in a `VITE_` variable. Restart `npm run dev` after editing the file. The client now reports the exact missing variable names and does not create a client using fake credentials.

For Vercel, add both variables in **Project Settings → Environment Variables** for Production, Preview, and Development as needed. For Netlify, add them in **Site configuration → Environment variables** and include the deploy contexts you use. Trigger a new deployment after changing build-time variables. Preview deployments need their own values; a working production deployment does not populate them automatically.

## Supabase Auth and wallet

1. Enable Anonymous Sign-Ins in **Authentication → Providers** for guest play.
2. Enable Email provider and configure confirmation email/redirect URLs for registration and login.
3. If Google login is wanted, enable the Google provider, supply its OAuth client credentials in Supabase, and add the Supabase callback URL to the Google OAuth client. Add the deployed site and `/account` callback to Supabase's allowed redirect URLs. Also enable identity linking if guest accounts should be upgraded without losing the guest wallet.
4. Run all SQL files in `supabase/migrations/` in order. The migrations create wallets on auth-user creation and enable read-own-wallet policies.
5. To award points, a trusted server must insert a verified match result into `torcheg_verified_match_results` using a server-side `service_role` secret. The browser intentionally cannot publish match outcomes; current realtime game state is a client broadcast and is not proof of a win. Do not expose service-role credentials to Vite. Until a trusted match-result backend is deployed, the wallet can load and shop purchases can work, but game wins cannot safely earn points.

## Build and hosting

```bash
npm ci
npm run build
```

Deploy the generated `dist/` output. `vercel.json` and `netlify.toml` provide SPA route fallback configuration. Add the environment variables to each host before building/deploying.

## Current multiplayer limits

Room state and YouTube track URLs are exchanged with Supabase Realtime broadcasts. They are not persisted room records, server-authoritative game state, synchronized media playback, or anti-cheat protection. Do not use the current rooms for ranked play or trusted reward settlement. Spotify URLs are not supported.
