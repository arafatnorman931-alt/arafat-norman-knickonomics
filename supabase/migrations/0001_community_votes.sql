-- Champonomics community award voting.
-- Run once in the Supabase SQL editor (or `supabase db push`). Then, in Authentication →
-- Providers, enable Email (magic link) and add your site URL to the redirect allow-list.
-- One vote per signed-in user per poll (primary key); users can change their vote while the
-- poll is open; individual votes are private; anyone can read aggregated results.

create table if not exists public.polls (
  id text primary key,
  title text not null,
  award text not null,
  season text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.poll_options (
  poll_id text not null references public.polls(id) on delete cascade,
  option_id text not null,
  label text not null,
  player_id text,
  team text,
  primary key (poll_id, option_id)
);

create table if not exists public.votes (
  poll_id text not null references public.polls(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  option_id text not null,
  updated_at timestamptz not null default now(),
  primary key (poll_id, user_id),
  foreign key (poll_id, option_id) references public.poll_options(poll_id, option_id)
);

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.votes enable row level security;

create policy "polls are public" on public.polls for select using (true);
create policy "options are public" on public.poll_options for select using (true);

-- Votes: a user sees, inserts and changes only their own vote, and only while the poll is open.
create policy "read own vote" on public.votes for select using (auth.uid() = user_id);
create policy "cast own vote" on public.votes for insert
  with check (auth.uid() = user_id and exists (select 1 from public.polls p where p.id = poll_id and p.status = 'open'));
create policy "change own vote" on public.votes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.polls p where p.id = poll_id and p.status = 'open'));

create or replace function public.touch_vote() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists votes_touch on public.votes;
create trigger votes_touch before update on public.votes for each row execute function public.touch_vote();

-- Aggregated, anonymous results (no user ids exposed).
create or replace function public.poll_results(p_poll text)
returns table (option_id text, votes bigint)
language sql stable security definer set search_path = public as $$
  select o.option_id, count(v.user_id)
  from public.poll_options o
  left join public.votes v on v.poll_id = o.poll_id and v.option_id = o.option_id
  where o.poll_id = p_poll
  group by o.option_id
$$;
grant execute on function public.poll_results(text) to anon, authenticated;

-- First poll. Candidates are the top six from the official 2025–26 MVP voting; edit freely.
insert into public.polls (id, title, award, season) values
  ('mvp-2026-27', '2026–27 MVP — fan vote', 'mvp', '2026–27')
on conflict (id) do nothing;
insert into public.poll_options (poll_id, option_id, label, player_id, team) values
  ('mvp-2026-27', 'gilgesh01', 'Shai Gilgeous-Alexander', 'gilgesh01', 'OKC'),
  ('mvp-2026-27', 'jokicni01', 'Nikola Jokić', 'jokicni01', 'DEN'),
  ('mvp-2026-27', 'wembavi01', 'Victor Wembanyama', 'wembavi01', 'SAS'),
  ('mvp-2026-27', 'doncilu01', 'Luka Dončić', 'doncilu01', 'LAL'),
  ('mvp-2026-27', 'cunnica01', 'Cade Cunningham', 'cunnica01', 'DET'),
  ('mvp-2026-27', 'brownja02', 'Jaylen Brown', 'brownja02', 'BOS')
on conflict do nothing;
