-- Chess with Darshan: persistent async games and web-push subscriptions.
-- Run once in a new Supabase project. No public/anon/authenticated policies are created.
create extension if not exists pgcrypto;

create table public.chess_games (
  id uuid primary key default gen_random_uuid(),
  visitor_token_hash text not null unique,
  fen text not null default 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
  pgn text not null default '1. e4',
  moves jsonb not null default '[{"san":"e4","from":"e2","to":"e4","color":"w","promotion":null}]'::jsonb,
  turn char(1) not null default 'b' check (turn in ('w','b')),
  status text not null default 'active' check (status in ('active','checkmate','draw','resigned')),
  last_move_by text default 'darshan' check (last_move_by in ('visitor','darshan')),
  last_move_at timestamptz,
  version bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chess_games_turn_updated_idx on public.chess_games (turn, updated_at desc);

create table public.chess_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner text not null check (owner in ('darshan','visitor')),
  game_id uuid references public.chess_games(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);
create index chess_push_owner_game_idx on public.chess_push_subscriptions (owner, game_id);

create table public.chess_runtime_config (
  id text primary key default 'singleton' check (id = 'singleton'),
  internal_secret_hash text not null,
  admin_password_hash text not null,
  vapid_public_key text not null,
  vapid_private_key text not null,
  vapid_subject text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chess_admin_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index chess_admin_sessions_expires_idx on public.chess_admin_sessions (expires_at);

alter table public.chess_games enable row level security;
alter table public.chess_push_subscriptions enable row level security;
alter table public.chess_runtime_config enable row level security;
alter table public.chess_admin_sessions enable row level security;

revoke all on public.chess_games, public.chess_push_subscriptions,
  public.chess_runtime_config, public.chess_admin_sessions
  from public, anon, authenticated;
grant all on public.chess_games, public.chess_push_subscriptions,
  public.chess_runtime_config, public.chess_admin_sessions to service_role;

-- Important: Insert the chess_runtime_config singleton separately via a secure secret
-- provisioning workflow. Never commit internal secrets, admin password hashes, or VAPID
-- private keys into this SQL file or your Git repository.

-- Global unique visitor counter. One UUID per browser/device is recorded once.
-- Access is server-side only through the chess Edge Function.
create table public.site_visitors (
  visitor_id uuid primary key,
  first_seen_at timestamptz not null default now()
);

alter table public.site_visitors enable row level security;
revoke all on public.site_visitors from public, anon, authenticated;
grant all on public.site_visitors to service_role;
