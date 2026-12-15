-- Account-only access remains enforced even if anonymous auth is enabled later.
drop policy if exists "read own torcheg wallet" on public.torcheg_wallets;
create policy "read own torcheg wallet" on public.torcheg_wallets
for select to authenticated
using (
  (select auth.uid()) = user_id
  and (select coalesce((auth.jwt()->>'is_anonymous')::boolean, false)) = false
);

drop policy if exists "read own torcheg items" on public.torcheg_wallet_items;
create policy "read own torcheg items" on public.torcheg_wallet_items
for select to authenticated
using (
  (select auth.uid()) = user_id
  and (select coalesce((auth.jwt()->>'is_anonymous')::boolean, false)) = false
);

drop policy if exists "read own torcheg awards" on public.torcheg_game_awards;
create policy "read own torcheg awards" on public.torcheg_game_awards
for select to authenticated
using (
  (select auth.uid()) = user_id
  and (select coalesce((auth.jwt()->>'is_anonymous')::boolean, false)) = false
);

create or replace function public.torcheg_award_win(p_room_id text, p_game text)
returns table(awarded boolean, points integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer;
begin
  if v_user_id is null then raise exception 'Sign in is required'; end if;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'A permanent account is required to earn points';
  end if;
  if p_game not in ('chess', 'dama', 'chkobba', 'rami') then raise exception 'Invalid game'; end if;
  if not exists (
    select 1 from public.torcheg_verified_match_results r
    where r.room_id = p_room_id and r.game = p_game and r.winner_id = v_user_id
  ) then raise exception 'This match has no verified result yet; points are only awarded after a trusted match result is recorded.'; end if;

  insert into public.torcheg_wallets(user_id) values (v_user_id) on conflict (user_id) do nothing;
  insert into public.torcheg_game_awards(user_id, room_id, game, points)
  values (v_user_id, p_room_id, p_game, 25)
  on conflict (user_id, room_id, game) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    update public.torcheg_wallets w set points = w.points + 25 where w.user_id = v_user_id;
  end if;
  return query select (v_inserted = 1), w.points from public.torcheg_wallets w where w.user_id = v_user_id;
end;
$$;

create or replace function public.torcheg_buy_item(p_item_id text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_cost integer;
  v_balance integer;
begin
  if v_user_id is null then raise exception 'Sign in is required'; end if;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'A permanent account is required to use the shop';
  end if;
  v_cost := case p_item_id when 'sticker' then 20 when 'sound' then 35 else null end;
  if v_cost is null then raise exception 'Unknown shop item'; end if;
  insert into public.torcheg_wallets(user_id) values (v_user_id) on conflict (user_id) do nothing;
  update public.torcheg_wallets w set points = w.points - v_cost
    where w.user_id = v_user_id and w.points >= v_cost
    returning w.points into v_balance;
  if v_balance is null then raise exception 'Not enough café points'; end if;
  insert into public.torcheg_wallet_items(user_id, item_id) values (v_user_id, p_item_id);
  return v_balance;
end;
$$;

revoke all on function public.torcheg_award_win(text, text) from public, anon;
revoke all on function public.torcheg_buy_item(text) from public, anon;
grant execute on function public.torcheg_award_win(text, text) to authenticated;
grant execute on function public.torcheg_buy_item(text) to authenticated;
