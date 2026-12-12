create table if not exists public.torcheg_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 3 and 24),
  username_lower text not null unique check (username_lower = lower(username)),
  updated_at timestamptz not null default now()
);
alter table public.torcheg_profiles enable row level security;
grant select, insert, update on public.torcheg_profiles to authenticated;
drop policy if exists "Authenticated users can find profiles" on public.torcheg_profiles;
create policy "Authenticated users can find profiles" on public.torcheg_profiles for select to authenticated using (true);
drop policy if exists "Users create own profile" on public.torcheg_profiles;
create policy "Users create own profile" on public.torcheg_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own profile" on public.torcheg_profiles;
create policy "Users update own profile" on public.torcheg_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.torcheg_friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);
create unique index if not exists torcheg_friendships_pair_unique on public.torcheg_friendships (least(requester_id, recipient_id), greatest(requester_id, recipient_id));
alter table public.torcheg_friendships enable row level security;
grant select, insert, delete on public.torcheg_friendships to authenticated;
grant update(status) on public.torcheg_friendships to authenticated;
drop policy if exists "Users see their own friendships" on public.torcheg_friendships;
create policy "Users see their own friendships" on public.torcheg_friendships for select to authenticated using ((select auth.uid()) in (requester_id, recipient_id));
drop policy if exists "Users request another player" on public.torcheg_friendships;
create policy "Users request another player" on public.torcheg_friendships for insert to authenticated with check ((select auth.uid()) = requester_id and requester_id <> recipient_id);
drop policy if exists "Recipient responds to request" on public.torcheg_friendships;
create policy "Recipient responds to request" on public.torcheg_friendships for update to authenticated using ((select auth.uid()) = recipient_id and status = 'pending') with check ((select auth.uid()) = recipient_id and status = 'accepted');
drop policy if exists "Either player removes friendship" on public.torcheg_friendships;
create policy "Either player removes friendship" on public.torcheg_friendships for delete to authenticated using ((select auth.uid()) in (requester_id, recipient_id));

create table if not exists public.torcheg_game_invites (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references auth.users(id) on delete cascade,
  invitee_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null check (char_length(room_id) between 4 and 80),
  game text not null check (game in ('chess','dama','chkobba','rami','ludo')),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  check (inviter_id <> invitee_id)
);
create index if not exists torcheg_game_invites_inbox_idx on public.torcheg_game_invites (invitee_id, created_at desc) where status = 'pending';
alter table public.torcheg_game_invites enable row level security;
grant select, insert on public.torcheg_game_invites to authenticated;
grant update(status) on public.torcheg_game_invites to authenticated;
drop policy if exists "Players see their invites" on public.torcheg_game_invites;
create policy "Players see their invites" on public.torcheg_game_invites for select to authenticated using ((select auth.uid()) in (inviter_id, invitee_id));
drop policy if exists "Invite accepted friend" on public.torcheg_game_invites;
create policy "Invite accepted friend" on public.torcheg_game_invites for insert to authenticated with check (
  (select auth.uid()) = inviter_id and inviter_id <> invitee_id and exists (
    select 1 from public.torcheg_friendships f where f.status = 'accepted'
    and ((f.requester_id = inviter_id and f.recipient_id = invitee_id) or (f.recipient_id = inviter_id and f.requester_id = invitee_id))
  )
);
drop policy if exists "Invitee responds to invite" on public.torcheg_game_invites;
create policy "Invitee responds to invite" on public.torcheg_game_invites for update to authenticated using ((select auth.uid()) = invitee_id and status = 'pending') with check ((select auth.uid()) = invitee_id and status in ('accepted','declined'));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'torcheg_friendships') then
    alter publication supabase_realtime add table public.torcheg_friendships;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'torcheg_game_invites') then
    alter publication supabase_realtime add table public.torcheg_game_invites;
  end if;
end $$;
