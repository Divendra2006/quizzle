# KuizoSphere v2

ELO-based head-to-head quiz app. See [`plan.md`](./plan.md) for the full architecture and roadmap. This repo currently implements **Phases 0–3**: foundations, auth, the core quiz engine, and a Socket.IO realtime layer for live matches (no matchmaking queue/AI generation yet — matches are still joined by sharing the match ID).

```
React + TS Client  →  FastAPI (auth, quiz engine) + Socket.IO (live matches)  →  Supabase Postgres (durable state, RLS)
                                                                              →  Valkey (cache/health + Socket.IO cross-instance pub/sub)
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
4. **Enable Google sign-in** (the only auth method — there's no email/password flow):
   - In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID** (Application type: Web application).
     - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
     - Authorized JavaScript origin: `http://localhost:5173` (add your deployed client origin too, later)
   - In Supabase: Authentication → Providers → **Google** → paste the Client ID and Client Secret → enable.
   - In Supabase: Authentication → URL Configuration → set **Site URL** to `http://localhost:5173` (and add it to Redirect URLs) so the OAuth callback lands back on the client.

## Running locally

```bash
docker compose up --build       # FastAPI on :8000, Valkey on :6379
curl localhost:8000/readyz      # → {"status": "ready"} once .env is filled in

cd client
npm install
npm run dev                     # Vite dev server on :5173
```

Open two browser profiles (or one normal + one incognito), sign up two different users, create a match as one, and open the same match ID as the other — it starts automatically, no refresh or "join" button needed.

## Tests

```bash
cd server
uv run pytest        # ELO + auth tests always run; match/realtime tests skip without a reachable DATABASE_URL + VALKEY_URL
uv run ruff check .
```

Match-lifecycle and realtime tests need a real, reachable Postgres and Valkey (`DATABASE_URL`/`VALKEY_URL`) — they're integration tests against real transactions, row locks, and a real Socket.IO connection, not mocks. They skip cleanly without one, which is what CI does today (no DB/Valkey service configured there yet). To actually run them locally against throwaway containers instead of your Supabase project:

```bash
docker run -d --name kuizo-test-pg -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test -p 55432:5432 postgres:16-alpine
docker run -d --name kuizo-test-valkey -p 56379:6379 valkey/valkey:8-alpine
# apply supabase/migrations/*.sql minus the auth.users/auth.uid() bits (vanilla Postgres has no `auth` schema),
# or just point at a real Supabase project's DATABASE_URL if you don't mind test data being written and cleaned up there.
DATABASE_URL=postgresql://postgres:test@localhost:55432/test VALKEY_URL=redis://localhost:56379/0 uv run pytest
```

## Design notes worth knowing

- **RLS is defense-in-depth, not the only guard.** The FastAPI backend connects with the direct Postgres connection string, which bypasses RLS — it enforces ownership explicitly in SQL (`where user_id = $1`). RLS protects the case where the React client talks to Supabase directly (auth, and later realtime `postgres_changes` if used). Both layers are deliberate.
- **`questions.correct_index` never reaches the client.** Excluded at the API's SELECT list (`app/quiz/service.py::_load_questions`), not by an RLS column policy — answer checking is server-side only.
- **Profile creation is a DB trigger** (`handle_new_user` in `0001_profiles.sql`), not application code, so a profile row existing is a database guarantee.
- **Matches are joined by ID for now.** Phase 4 replaces the manual "join by match ID" flow with a Valkey-backed matchmaking queue that pairs players automatically by rating.
- **Auth is Google-only.** No email/password flow — `Login.tsx` calls `supabase.auth.signInWithOAuth({ provider: "google" })`, which both signs up new users and signs in existing ones. `vite.config.ts` sets `envDir` to the repo root so the client reads the same `.env` as the server instead of needing its own copy.
- **All live gameplay is Socket.IO, not REST.** `subscribe`, `submit_answer`, and completion are socket events (`app/realtime/handlers.py`); REST (`app/quiz/routes.py`) still exists for match creation, history, and one-shot state fetch, and is still what the existing tests exercise, but the client no longer calls `/join` or `/complete`. A single `subscribe` event both joins the Socket.IO room and — if the caller isn't a participant yet and the match is open — claims the player_b slot, so "opening a match ID" is the entire join flow.
- **CORS is set twice, deliberately.** `socketio.AsyncServer(cors_allowed_origins=...)` and FastAPI's `CORSMiddleware` both read `settings.client_origin` (`app/config.py`) — Socket.IO's own routing intercepts `/socket.io/*` before it ever reaches `CORSMiddleware`, so the middleware's origin list has no effect on the socket handshake.
- **Socket.IO errors come back as ack payloads** (`{ok, data}` or `{ok: false, error: {status, detail}}`), not thrown exceptions or a bare `error` event — with `async_handlers=True` (the default), an exception escaping a handler is silently swallowed and the client's `call()` just hangs to timeout. See the `acked` decorator in `app/realtime/handlers.py`.
- **Exactly-once match completion is enforced by a DB row lock, not app logic.** `submit_answer` locks the match row, inserts the answer, and counts total answers all in one transaction (`app/quiz/service.py`) — when both players' final answers land at nearly the same instant, only one transaction observes the count hit `2 * question_count`, so only one triggers `complete_match` and one `match_completed` broadcast.
- **asyncpg decodes `uuid` columns as `str`, not `uuid.UUID`** (`app/db.py::_init_connection`) — a deliberate global codec override. Every id elsewhere in the codebase (JWT `sub`, Pydantic `str` id fields) is already a plain string; leaving asyncpg's default UUID objects in place made `user_id in (match["player_a"], match["player_b"])`-style checks silently always-false. This was caught by actually running the integration tests against a real Postgres instead of trusting the "skips without a DB" path — worth remembering next time that path goes green by skipping.
