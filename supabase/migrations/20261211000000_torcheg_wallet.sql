-- Torcheg account wallet, match rewards, and shop inventory
create table if not exists public.torcheg_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  points integer not null default 0 check (points >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.torcheg_wallet_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (item_id in ('sticker', 'sound')),
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.torcheg_game_awards (
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null,
  game text not null check (game in ('chess', 'dama', 'chkobba', 'rami')),
  points integer not null default 25,
  created_at timestamptz not null default now(),
  primary key (user_id, room_id, game)
);

create or replace function public.torcheg_create_wallet()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.torcheg_wallets (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists torcheg_new_user_wallet on auth.users;
create trigger torcheg_new_user_wallet
after insert on auth.users
for each row execute function public.torcheg_create_wallet();

-- Give existing Supabase users a zero-balance wallet too.
insert into public.torcheg_wallets (user_id)
select id from auth.users
on conflict (user_id) do nothing;

alter table public.torcheg_wallets enable row level security;
alter table public.torcheg_wallet_items enable row level security;
alter table public.torcheg_game_awards enable row level security;

drop policy if exists "read own torcheg wallet" on public.torcheg_wallets;
create policy "read own torcheg wallet" on public.torcheg_wallets
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "read own torcheg items" on public.torcheg_wallet_items;
create policy "read own torcheg items" on public.torcheg_wallet_items
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "read own torcheg awards" on public.torcheg_game_awards;
create policy "read own torcheg awards" on public.torcheg_game_awards
for select to authenticated using (auth.uid() = user_id);

revoke all on public.torcheg_wallets from anon, authenticated;
revoke all on public.torcheg_wallet_items from anon, authenticated;
revoke all on public.torcheg_game_awards from anon, authenticated;
grant select on public.torcheg_wallets, public.torcheg_wallet_items, public.torcheg_game_awards to authenticated;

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
  if p_room_id is null or length(p_room_id) < 4 or length(p_room_id) > 80 then raise exception 'Invalid room'; end if;
  if p_game not in ('chess', 'dama', 'chkobba', 'rami') then raise exception 'Invalid game'; end if;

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
