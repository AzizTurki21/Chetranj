-- Only a trusted backend (service_role, never the browser) may publish a
-- completed match result. Client broadcasts are not authoritative proof of a win.
create table if not exists public.torcheg_verified_match_results (
  room_id text not null,
  game text not null check (game in ('chess', 'dama', 'chkobba', 'rami')),
  winner_id uuid not null references auth.users(id) on delete cascade,
  verified_at timestamptz not null default now(),
  primary key (room_id, game)
);

alter table public.torcheg_verified_match_results enable row level security;
revoke all on public.torcheg_verified_match_results from public, anon, authenticated;
grant select, insert on public.torcheg_verified_match_results to service_role;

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

revoke all on function public.torcheg_award_win(text, text) from public, anon;
grant execute on function public.torcheg_award_win(text, text) to authenticated;
