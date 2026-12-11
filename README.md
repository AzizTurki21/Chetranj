# Torcheg · the Tunisian games café

Torcheg brings a café table online with chess, Dama, Chkobba, Rami, a room-shared YouTube link player, and a points shop. Accounts support guest play, email/password, and optional Google OAuth. This is the existing Chetranj app extended into the Torcheg café experience.

## Play with friends

Open a game table, copy its room URL, and share it with a friend. Current room state is exchanged through Supabase Realtime broadcasts. The games are casual prototypes, not server-authoritative competitive play.

## Supabase setup

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` locally and in each deployed environment. See [DEPLOY.md](DEPLOY.md) for dashboard paths, guest/email setup, Google OAuth and redirect configuration. The frontend must use only a publishable/anon key; never put service-role credentials in a `VITE_` variable.

Run migrations in `supabase/migrations/` in order. Wallet creation is automatic after Supabase auth creates a user. The client cannot verify match outcomes, so a trusted backend must record a completed result before the wallet award RPC will grant points. That backend is not part of this repository yet. Wallet reads and item purchases use database policies/RPCs.

## Local development

```bash
npm ci
npm run dev
npm run build
```
