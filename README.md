# KuizoSphere v2

ELO-based head-to-head quiz app. See [`plan.md`](./plan.md) for the full architecture and roadmap. This repo currently implements **Phases 0–2**: foundations, auth, and the core quiz engine (playable single-match flow over REST, no realtime/matchmaking/AI yet).

```
React + TS Client  →  FastAPI (auth, quiz engine)  →  Supabase Postgres (durable state, RLS)
                                                    →  Valkey (health-checked now, load-bearing from Phase 3)
```

## Prerequisites

- [uv](https://docs.astral.sh/uv/) (Python 3.12)
- Node 22+ / npm
- Docker + Docker Compose
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- A Supabase project (free tier is fine)

## One-time setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com/dashboard).
2. **Copy `.env.example` to `.env`** and fill in from your project's dashboard:
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` — Project Settings → API
   - `SUPABASE_JWT_SECRET` — Project Settings → API → JWT Settings
   - `DATABASE_URL` — Project Settings → Database → Connection string (direct connection, not the pooler; use `postgresql://`, not `postgres://`)
   - `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` — same as above, exposed to the client
3. **Link and push the schema:**
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push          # applies supabase/migrations/*.sql
   psql "$DATABASE_URL" -f supabase/seed.sql   # or run seed.sql via the SQL editor
   ```
4. **Enable email auth** (on by default) under Authentication → Providers. For local dev you can disable "Confirm email" under Authentication → Settings so sign-up doesn't require clicking an email link.

## Running locally

```bash
docker compose up --build       # FastAPI on :8000, Valkey on :6379
curl localhost:8000/readyz      # → {"status": "ready"} once .env is filled in

cd client
npm install
npm run dev                     # Vite dev server on :5173
```

Open two browser profiles (or one normal + one incognito), sign up two different users, create a match as one, and join it by match ID as the other.

## Tests

```bash
cd server
uv run pytest        # ELO + auth tests always run; match-lifecycle tests skip without a reachable DATABASE_URL
uv run ruff check .
```

## Design notes worth knowing

- **RLS is defense-in-depth, not the only guard.** The FastAPI backend connects with the direct Postgres connection string, which bypasses RLS — it enforces ownership explicitly in SQL (`where user_id = $1`). RLS protects the case where the React client talks to Supabase directly (auth, and later realtime `postgres_changes` if used). Both layers are deliberate.
- **`questions.correct_index` never reaches the client.** Excluded at the API's SELECT list (`app/quiz/service.py::_load_questions`), not by an RLS column policy — answer checking is server-side only.
- **Profile creation is a DB trigger** (`handle_new_user` in `0001_profiles.sql`), not application code, so a profile row existing is a database guarantee.
- **Matches are joined by ID for now.** Phase 4 replaces the manual "join by match ID" flow with a Valkey-backed matchmaking queue that pairs players automatically by rating.
