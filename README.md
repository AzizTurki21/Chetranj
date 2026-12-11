# Torcheg ☕♟️

Torcheg is a Tunisian games café for playing with friends. It currently has multiplayer chess, Dama, Chkobba, and Rami rooms, room-shared YouTube/Spotify links, win points, and a small shop for stickers and soundboard reactions.

## Play with a friend

1. Create a room from a game card.
2. Copy the room URL and send it to your friend.
3. Your friend opens the same link to join the room.

Chess uses the existing color selection flow. Dama, Chkobba, and Rami use the room's Supabase Realtime channel.

## Built with

React, TypeScript, Vite, React Router, chess.js, react-chessboard, Supabase, and Tailwind CSS.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using your Supabase project URL and publishable key.
4. Follow [DEPLOY.md](DEPLOY.md) to configure Supabase Realtime.
5. Start the development server with `npm run dev`.

Use a Supabase publishable key for the browser app. Do not put a Supabase secret or service-role key in a `VITE_` variable.

Match points and shop purchases currently live in browser local storage. Account-backed wallets and authoritative score verification require a user profile and server-side validation.
