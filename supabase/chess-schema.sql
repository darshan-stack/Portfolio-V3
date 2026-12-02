-- Chess with Darshan: persistent asynchronous games + web push.
-- Run in Supabase SQL Editor. Keep RLS enabled; server accesses tables with service role only.
create extension if not exists pgcrypto;

create table if not exists public.chess_games (
  id uuid primary key default gen_random_uuid(),
  visitor_token_hash text not null unique,
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  moves jsonb not null default '[]'::jsonb,
  turn char(1) not null default 'w' check (turn in ('w','b')),
  status text not null default 'active' check (status in ('active','checkmate','draw','resigned')),
  last_move_by text check (last_move_by in ('visitor','darshan')),
  last_move_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chess_games_turn_updated_idx
  on public.chess_games (turn, updated_at desc);

create table if not exists public.chess_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner text not null check (owner in ('darshan','visitor')),
  game_id uuid references public.chess_games(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists chess_push_owner_game_idx
  on public.chess_push_subscriptions (owner, game_id);

alter table public.chess_games enable row level security;
alter table public.chess_push_subscriptions enable row level security;
-- No anon/authenticated policies: all access must go through authenticated server routes
-- using SUPABASE_SERVICE_ROLE_KEY. Never expose that key in client code.
