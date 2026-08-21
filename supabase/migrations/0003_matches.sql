create table public.matches (
  id uuid primary key default gen_random_uuid(),
  player_a uuid not null references public.profiles (id),
  player_b uuid references public.profiles (id),
  topic text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  question_ids uuid[] not null,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'completed', 'abandoned')),
  rating_a_before int,
  rating_a_after int,
  rating_b_before int,
  rating_b_after int,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (player_b is null or player_b <> player_a)
);

create index matches_player_a_idx on public.matches (player_a);
create index matches_player_b_idx on public.matches (player_b);

alter table public.matches enable row level security;

create policy "participants can read their matches"
  on public.matches for select
  to authenticated
  using (auth.uid() = player_a or auth.uid() = player_b);

create table public.match_answers (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  question_id uuid not null references public.questions (id),
  selected_index int not null check (selected_index between 0 and 3),
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  unique (match_id, user_id, question_id)
);

create index match_answers_match_id_idx on public.match_answers (match_id);

alter table public.match_answers enable row level security;

create policy "participants can read answers for their matches"
  on public.match_answers for select
  to authenticated
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id
        and (auth.uid() = m.player_a or auth.uid() = m.player_b)
    )
  );
