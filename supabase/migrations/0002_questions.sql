create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  prompt text not null,
  choices jsonb not null,
  correct_index int not null check (correct_index between 0 and 3),
  source text not null default 'seed',
  created_at timestamptz not null default now()
);

create index questions_topic_difficulty_idx on public.questions (topic, difficulty);

alter table public.questions enable row level security;

-- correct_index is included in this policy but the FastAPI layer never selects
-- it into a response — exclusion happens at the API's SELECT list, not here.
create policy "questions are readable by any authenticated user"
  on public.questions for select
  to authenticated
  using (true);
