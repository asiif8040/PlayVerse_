-- PLAYVERSE V2 Migration: Progression, Solo Sessions, Simulation Saves & Settings

-- 1. Player Progression (XP, Level, Streaks)
create table if not exists public.player_progression (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  xp bigint not null default 0,
  level int not null default 1,
  streak_days int not null default 0,
  last_played_date date,
  updated_at timestamptz not null default now()
);

-- 2. Solo & AI Sessions (separated from competitive multiplayer ELO)
create table if not exists public.solo_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  mode text not null check (mode in ('SOLO', 'VS_AI', 'LOCAL_MULTIPLAYER')),
  difficulty text not null default 'medium',
  score int not null default 0,
  won boolean not null default false,
  duration_seconds int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_solo_sessions_user on public.solo_sessions(user_id, created_at desc);

-- 3. Persistent Simulation Saves
create table if not exists public.simulation_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint simulation_saves_unique_user_game unique (user_id, game_id)
);

-- 4. User Game Settings
create table if not exists public.user_game_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sound_volume int not null default 80 check (sound_volume between 0 and 100),
  music_volume int not null default 40 check (music_volume between 0 and 100),
  graphics_quality text not null default 'high' check (graphics_quality in ('low', 'medium', 'high')),
  reduced_motion boolean not null default false,
  auto_bot_fallback boolean not null default false,
  updated_at timestamptz not null default now()
);

-- RLS Policies
alter table public.player_progression enable row level security;
alter table public.solo_sessions enable row level security;
alter table public.simulation_saves enable row level security;
alter table public.user_game_settings enable row level security;

create policy "Users can view own progression" on public.player_progression
  for select using (auth.uid() = user_id);
create policy "Users can upsert own progression" on public.player_progression
  for all using (auth.uid() = user_id);

create policy "Users can view own solo sessions" on public.solo_sessions
  for select using (auth.uid() = user_id);
create policy "Users can insert own solo sessions" on public.solo_sessions
  for insert with check (auth.uid() = user_id);

create policy "Users can manage own simulation saves" on public.simulation_saves
  for all using (auth.uid() = user_id);

create policy "Users can manage own settings" on public.user_game_settings
  for all using (auth.uid() = user_id);
