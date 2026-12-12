alter table public.torcheg_game_invites
  add column if not exists target_score integer not null default 11 check (target_score in (11, 21));
