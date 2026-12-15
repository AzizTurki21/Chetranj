-- Torcheg's points are a casual-play reward. Realtime game state is currently
-- client-broadcast, so this RPC guarantees authenticated ownership and one
-- five-credit award per user/room/game, but it is not anti-cheat verification.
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
    raise exception 'A permanent account is required to earn credits';
  end if;
  if p_game not in ('chess', 'dama', 'chkobba', 'rami', 'ludo') then
    raise exception 'Invalid game';
  end if;
  if p_room_id is null or p_room_id !~ '^[a-f0-9]{8}$' then
    raise exception 'Invalid room identifier';
  end if;

  insert into public.torcheg_wallets(user_id)
  values (v_user_id) on conflict (user_id) do nothing;

  insert into public.torcheg_game_awards(user_id, room_id, game, points)
  values (v_user_id, p_room_id, p_game, 5)
  on conflict (user_id, room_id, game) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    update public.torcheg_wallets w
      set points = w.points + 5
      where w.user_id = v_user_id;
  end if;

  return query
    select (v_inserted = 1), w.points
    from public.torcheg_wallets w
    where w.user_id = v_user_id;
end;
$$;

revoke all on function public.torcheg_award_win(text, text) from public, anon;
grant execute on function public.torcheg_award_win(text, text) to authenticated;
