# Torcheg ☕♟️

Torcheg is a Tunisian games café for playing with friends. It includes multiplayer chess, Dama, Chkobba, and Rami rooms, a room-shared YouTube link player, match points, and a shop for stickers and soundboard reactions.

Players can enter as guests, create an email/password account, or sign in with Google. Guest wallets are stored in Supabase and can be linked to email or Google from the account page. Google sign-in requires the provider setup described below.

## Play with a friend

1. Create a room from a game card.
2. Copy the room URL and send it to your friend.
3. Your friend opens the same link to join the room.

## Set up Supabase

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`.
2. Run [the Torcheg wallet migration](supabase/migrations/20261211000000_torcheg_wallet.sql) in the Supabase SQL Editor.
3. In Supabase Auth, enable anonymous sign-ins for guest play and keep email sign-up enabled.
4. To enable Gmail login, configure a Google OAuth Web client and Supabase's Google provider, enable manual identity linking, and allow your deployed URL plus `/account` as a redirect.

Use a Supabase publishable key for the browser app. Never put a Supabase secret or service-role key in a `VITE_` variable.

Match rewards and purchases are stored in Supabase and are idempotent per user, room, and game. Game state is currently client-driven over Realtime, so this is a casual-play wallet rather than a competitive anti-cheat system.

## Run locally

1. Install dependencies with `npm install`.
2. Start the development server with `npm run dev`.
3. Build and preview locally with `npm run build` and `npm run preview`.
