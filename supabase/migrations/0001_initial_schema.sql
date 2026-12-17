-- PLAYVERSE Initial PostgreSQL Schema & Row Level Security
-- Compatible with Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) >= 3 and char_length(username) <= 24),
  avatar_url text,
  role text not null default 'player' check (role in ('player', 'moderator', 'admin')),
  is_banned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles(username);

-- ============================================================================
-- 2. GAMES
-- ============================================================================
create table if not exists public.games (
  id text primary key,
  slug text unique not null,
  title text not null,
  description text not null,
  instructions text not null default '',
  controls text not null default '',
  thumbnail_url text not null default '',
  category text not null check (category in (
    'Arcade', 'Action', 'Puzzle', 'Strategy', 'Racing', 'Board Games', 'Multiplayer', 'Casual', 'Sports'
  )),
  engine text not null default 'canvas' check (engine in ('phaser', 'canvas', 'react')),
  min_players int not null default 2 check (min_players >= 1),
  max_players int not null default 2 check (max_players >= min_players),
  is_multiplayer boolean not null default true,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  play_count bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_games_category on public.games(category);
create index if not exists idx_games_published on public.games(is_published);

-- ============================================================================
-- 3. FRIENDSHIPS
-- ============================================================================
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint friendships_no_self check (requester_id <> addressee_id),
  constraint friendships_unique_pair unique (requester_id, addressee_id)
);

create index if not exists idx_friendships_requester on public.friendships(requester_id);
create index if not exists idx_friendships_addressee on public.friendships(addressee_id);

-- ============================================================================
-- 4. MATCHES & MATCH PLAYERS
-- ============================================================================
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games(id) on delete cascade,
  room_id text not null,
  room_code text,
  mode text not null default 'casual',
  status text not null default 'active' check (status in ('waiting', 'active', 'completed', 'abandoned')),
  winner_id uuid references public.profiles(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_matches_game_id on public.matches(game_id);
create index if not exists idx_matches_completed_at on public.matches(completed_at desc);

create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  guest_name text,
  score int not null default 0,
  result text not null check (result in ('win', 'loss', 'draw', 'abandoned')),
  rank int not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_match_players_match_id on public.match_players(match_id);
create index if not exists idx_match_players_user_id on public.match_players(user_id);

-- ============================================================================
-- 5. LEADERBOARD ENTRIES
-- ============================================================================
create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null default 1000,
  score bigint not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  updated_at timestamptz not null default now(),
  constraint leaderboard_unique_game_user unique (game_id, user_id)
);

create index if not exists idx_leaderboard_game_rating on public.leaderboard_entries(game_id, rating desc);
create index if not exists idx_leaderboard_updated_at on public.leaderboard_entries(updated_at desc);

-- ============================================================================
-- 6. USER FAVORITES
-- ============================================================================
create table if not exists public.user_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- ============================================================================
-- 7. REPORTS
-- ============================================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) >= 5 and char_length(reason) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.reports(status);

-- ============================================================================
-- 8. NOTIFICATIONS
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('friend_request', 'game_invite', 'match_result', 'system')),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications(user_id, read_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.friendships enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.user_favorites enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

-- Helper function to check admin role safely
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles: public read, self update (non-role fields), admin full access
create policy "Profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

create policy "Admins can manage profiles" on public.profiles
  for all using (public.is_admin());

-- Games: published games readable by all, admins can manage all
create policy "Published games are viewable by everyone" on public.games
  for select using (is_published = true or public.is_admin());

create policy "Admins can manage games" on public.games
  for all using (public.is_admin());

-- Friendships: involved users can read/insert/update/delete
create policy "Users can view own friendships" on public.friendships
  for select using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users can send friend requests" on public.friendships
  for insert with check (auth.uid() = requester_id);

create policy "Involved users can update friendships" on public.friendships
  for update using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Involved users can delete friendships" on public.friendships
  for delete using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Matches & match_players: public read for history/leaderboards, service_role writes
create policy "Matches are viewable by everyone" on public.matches
  for select using (true);

create policy "Match players are viewable by everyone" on public.match_players
  for select using (true);

-- Leaderboard: public read, service_role writes
create policy "Leaderboards are viewable by everyone" on public.leaderboard_entries
  for select using (true);

-- Favorites: user-scoped
create policy "Users can view own favorites" on public.user_favorites
  for select using (auth.uid() = user_id);

create policy "Users can manage own favorites" on public.user_favorites
  for all using (auth.uid() = user_id);

-- Reports: reporter can create & view own, admins can view & update all
create policy "Users can create reports" on public.reports
  for insert with check (auth.uid() = reporter_id);

create policy "Users can view own reports or admins all" on public.reports
  for select using (auth.uid() = reporter_id or public.is_admin());

create policy "Admins can update reports" on public.reports
  for update using (public.is_admin());

-- Notifications: user-scoped
create policy "Users can view own notifications" on public.notifications
  for select using (auth.uid() = user_id);

create policy "Users can update own notifications" on public.notifications
  for update using (auth.uid() = user_id);

create policy "Authenticated users can send game invite notifications" on public.notifications
  for insert with check (auth.uid() is not null and type in ('friend_request', 'game_invite'));

-- Trigger to auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
begin
  base_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(new.email, '@', 1)
  );
  base_username := regexp_replace(base_username, '[^a-zA-Z0-9_]', '', 'g');
  if char_length(base_username) < 3 then
    base_username := 'player_' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    left(base_username, 18) || '_' || substr(new.id::text, 1, 4),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
