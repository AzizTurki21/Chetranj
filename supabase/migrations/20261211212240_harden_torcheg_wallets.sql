-- Restrict the wallet trigger helper to trigger execution; it is not an RPC endpoint.
revoke execute on function public.torcheg_create_wallet() from public, anon, authenticated;

-- Evaluate the auth identity once per statement in row policies.
drop policy if exists "read own torcheg wallet" on public.torcheg_wallets;
create policy "read own torcheg wallet" on public.torcheg_wallets
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "read own torcheg items" on public.torcheg_wallet_items;
create policy "read own torcheg items" on public.torcheg_wallet_items
for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "read own torcheg awards" on public.torcheg_game_awards;
create policy "read own torcheg awards" on public.torcheg_game_awards
for select to authenticated using ((select auth.uid()) = user_id);

create index if not exists torcheg_verified_match_results_winner_id_idx
  on public.torcheg_verified_match_results(winner_id);
