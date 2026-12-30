create table if not exists public.game_boards (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  players jsonb not null check (
    jsonb_typeof(players) = 'array'
    and jsonb_array_length(players) between 2 and 10
  )
);

alter table public.game_boards enable row level security;

grant select, insert on public.game_boards to anon, authenticated;
grant usage, select on sequence public.game_boards_id_seq to anon, authenticated;

create policy "Anyone can view saved game boards"
  on public.game_boards for select
  to anon, authenticated
  using (true);

create policy "Anyone can save a game board"
  on public.game_boards for insert
  to anon, authenticated
  with check (
    jsonb_typeof(players) = 'array'
    and jsonb_array_length(players) between 2 and 10
  );

-- Migration for an existing database: run in Supabase SQL Editor.
alter table public.game_boards drop constraint if exists game_boards_players_check;
alter table public.game_boards add constraint game_boards_players_check check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) between 2 and 10);
drop policy if exists "Anyone can save a game board" on public.game_boards;
create policy "Anyone can save a game board" on public.game_boards for insert to anon, authenticated with check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) between 2 and 10);
grant update on public.game_boards to anon, authenticated;
drop policy if exists "Anyone can update saved game boards" on public.game_boards;
create policy "Anyone can update saved game boards" on public.game_boards for update to anon, authenticated using (true) with check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) between 2 and 10);
