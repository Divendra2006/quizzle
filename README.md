# KuizoSphere

**A real-time, head-to-head quiz platform with ELO-rated matches.** Two players race through the same set of questions live, watch each other's progress as it happens, and have their skill ratings updated the instant the match ends.

Built as a full-stack, production-minded system: async Python backend, Postgres with row-level security, Valkey-backed Socket.IO fan-out, Google sign-in, and a React + TypeScript client.

> **Status:** Core product is working end to end (auth → create/join match → live play → ELO result → history). Matchmaking queue, AI question generation, leaderboard and deployment are scoped in [`plan.md`](./plan.md) and listed under [Roadmap](#roadmap). I've kept this README honest about what is built and what is planned.

---

## What it does

- **Sign in with Google** (Supabase Auth) — one click, no passwords.
- **Create a match** by topic (JavaScript / Python / SQL), difficulty and question count, then share the match ID.
- **Live head-to-head play** — when the opponent opens the match it starts on both screens with no refresh; each player sees the other's progress and online/offline status in real time.
- **Automatic results** — when the final answer lands, both players receive the outcome and their new ELO simultaneously, exactly once.
- **Survives disconnects** — refresh the tab or lose the network mid-match and you resume on the right question; your opponent just sees you drop and come back.
- **Match history & profile** — past matches, rating, editable username.
- Polished UI: live race HUD, sound effects, confetti on victory, toast notifications, light/dark theme.

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["React + TypeScript (Vite)"]
        UI[Pages & components]
        SB[supabase-js<br/>Google OAuth]
        SC[socket.io-client]
    end

    subgraph API["FastAPI process (uvicorn)"]
        direction TB
        REST["REST routers<br/>auth · quiz · health"]
        SIO["python-socketio<br/>rooms + handlers"]
        SVC["Quiz service<br/>match lifecycle · ELO"]
        REST --> SVC
        SIO --> SVC
    end

    subgraph Data["State"]
        PG[("Supabase Postgres<br/>durable state + RLS")]
        VK[("Valkey<br/>pub/sub + presence")]
    end

    AUTH["Supabase Auth<br/>(Google)"]

    UI --> SB --> AUTH
    UI -- "REST + JWT" --> REST
    SC -- "WebSocket + JWT" --> SIO
    SVC -- "asyncpg (raw SQL)" --> PG
    SIO <-- "AsyncRedisManager<br/>cross-instance fan-out" --> VK
    SIO -- "presence hash" --> VK
```

**One FastAPI service, split by domain**, talking to two stores:

| Store | Holds | Why |
|---|---|---|
| **Supabase Postgres** | Profiles, questions, matches, answers, ratings | Durable, transactional, enforceable with row locks and RLS |
| **Valkey** | Socket.IO pub/sub between instances, per-match presence | Ephemeral, fast, wire-compatible with Redis |

The Socket.IO server is mounted around the FastAPI app (`socketio.ASGIApp(sio, other_asgi_app=fastapi_app)`), so REST and WebSocket traffic share one process, one port and one auth model. Because fan-out goes through Valkey, **multiple API instances behind a load balancer stay in sync** — a player connected to instance A receives events triggered from instance B. The API refuses to boot if Valkey is unreachable, because otherwise cross-instance delivery would silently fail while single-instance tests still passed.

### Request lifecycle of a live match

```
Player A  ── POST /api/matches ──────────────▶  match created (pending), A is player_a
Player A  ── socket: subscribe ──────────────▶  joins room match:{id}, presence set
Player B  ── socket: subscribe ──────────────▶  claims player_b slot (atomic, under row lock)
                                                 └─▶ room broadcast: match_started
Either    ── socket: submit_answer ──────────▶  validated + stored in one transaction
                                                 └─▶ room broadcast: progress
Last answer lands ───────────────────────────▶  exactly ONE handler completes the match
                                                 └─▶ ELO applied, room broadcast: match_completed
Tab closes ──────────────────────────────────▶  presence cleared → opponent_disconnected
Tab reopens ─────────────────────────────────▶  subscribe returns full state → resumes in place
```

---

## Tech stack

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, React Router | Typed UI, fast dev loop |
| Realtime client | socket.io-client | Automatic reconnection; fresh JWT fetched on every reconnect attempt |
| Backend | **FastAPI** (async), Pydantic | One schema layer for API contracts and (later) LLM structured output |
| Realtime server | **python-socketio** (`AsyncServer`, `AsyncRedisManager`) | Rooms, acks and reconnection primitives without hand-rolling WebSockets |
| Database | **Supabase Postgres** via **asyncpg** + raw SQL | Real transactions and row locks; no ORM hiding the SQL |
| Auth | **Supabase Auth** (Google OAuth), JWT verified server-side with PyJWT | Passwordless; backend never trusts the client's claims |
| Cache / pub-sub | **Valkey** (via `redis-py`) | BSD-licensed, RESP-compatible Redis fork — zero code difference |
| Migrations | Supabase CLI SQL files | Versioned, reviewable schema |
| Tooling | uv, ruff, pytest + pytest-asyncio, Docker Compose, GitHub Actions | Reproducible builds, lint/format/test gates |

---

## Engineering highlights

These are the parts that were non-obvious and are worth reading the code for.

### 1. Exactly-once match completion under concurrency
When both players submit their final answer within milliseconds, a naive "count answers, then complete" check lets *both* handlers see "all done" and broadcast two results. Instead, `submit_answer` takes `SELECT … FOR UPDATE` on the match row, inserts the answer and counts total answers **inside one transaction**. Both submitters contend on the same row lock, so only one transaction ever observes `count == 2 × questions` — and only that one completes the match and broadcasts. Verified by an integration test that asserts each client receives exactly one `match_completed`.
(`server/app/quiz/service.py`)

### 2. Server-authoritative, leak-free answer checking
`correct_index` is never selected into any API or socket payload — answers are checked on the server only, including in the reconnection/recovery payload. The state sent on resume contains your own answered question IDs and both players' *counts*, never the opponent's choices.

### 3. Defense-in-depth authorization
The backend uses a direct Postgres connection (which bypasses RLS) and enforces ownership explicitly in SQL (`where user_id = $1`, participant checks → 404 for non-participants). **Row-level-security policies are also enabled on every table**, so if the client ever talks to Supabase directly, the database itself still refuses cross-user reads. Profile rows are created by a database trigger on `auth.users`, not application code, so "a user always has a profile" is a database guarantee.

### 4. JWT verification that handles modern Supabase projects
Newer Supabase projects sign tokens with asymmetric keys (ES256) and rotate them by `kid`. The auth layer inspects the token's algorithm: HS256 verifies against the configured secret; anything else fetches the project's public key from its JWKS endpoint (cached per process). Audience is enforced (`authenticated`). The same verification is reused for the Socket.IO handshake, and failures are mapped to a proper `ConnectionRefusedError` so the client gets a reason instead of an opaque disconnect.

### 5. Socket.IO error handling that can't hang
With `async_handlers=True`, an exception inside a handler is swallowed by asyncio and the client's `call()` simply times out. Every handler is wrapped by an `acked` decorator that converts `HTTPException`/validation/unexpected errors into `{ok, data}` / `{ok: false, error}` ack payloads, which are correlated to the originating request (unlike a bare `error` event, which races with concurrent actions). Payloads are serialized with `model_dump(mode="json")` so `UUID`/`datetime` fields never break packet encoding.

### 6. Presence that doesn't lie
Presence is stored in a Valkey hash keyed by **socket id**, not user id, with a TTL — so closing a second tab doesn't mark a still-connected player offline, a crashed process doesn't leave a player "online" forever, and presence is correct across instances (room membership alone is instance-local).

### 7. A real bug found by real infrastructure
asyncpg decodes `uuid` columns as `uuid.UUID`, while the rest of the code (JWT `sub`, Pydantic models) uses strings — which silently made every participant check `False`. It was invisible because the DB-backed tests skip when no database is reachable. I caught it by running the full suite against throwaway Postgres and Valkey containers, then fixed it with a global asyncpg type codec (`app/db.py`). Lesson recorded: a test suite that goes green by skipping proves nothing.

### 8. Testing real concurrency with a real client
There is no in-process Socket.IO test client, so integration tests run the actual app under uvicorn on a kernel-assigned port inside the test's own event loop and drive it with real `socketio.AsyncClient`s — covering auth refusal, slot claiming, live progress, single completion broadcast, duplicate-answer errors, disconnect/reconnect notifications and state recovery.

---

## Data model

```
auth.users (Supabase) ──trigger──▶ profiles (id, username, rating=1200, matches_played)
                                       │ 1
                                       │
                                       ▼ N
questions (topic, difficulty, prompt, choices[jsonb], correct_index)
                                       ▲
                                       │ question_ids uuid[]
matches (player_a, player_b?, topic, difficulty, status, rating_{a,b}_{before,after})
   status: pending → active → completed (| abandoned)
                                       │ 1
                                       ▼ N
match_answers (match_id, user_id, question_id, selected_index, is_correct)
   unique (match_id, user_id, question_id)   ← duplicate answers rejected at the DB level
```

- A `check` constraint prevents a player from joining their own match.
- Indexes on `questions(topic, difficulty)`, `matches(player_a)`, `matches(player_b)`, `match_answers(match_id)`.
- 45 seeded questions across JavaScript, Python and SQL at three difficulties (`supabase/seed.sql`).

### ELO rating
Standard ELO with a rating-aware K-factor — new players move faster, established players stabilise:

```
expected = 1 / (1 + 10^((opponent − self) / 400))
K        = 32 (< 30 matches) · 24 (< 100) · 16 (100+)
new      = round(self + K × (score − expected))      score ∈ {1, 0.5, 0}
```

Implemented as pure functions (`server/app/quiz/elo.py`) so they are trivially unit-testable; applying the result is idempotent and guarded by the match row lock, so ratings can never be applied twice.

---

## API surface

**REST** (all require `Authorization: Bearer <supabase JWT>` except health)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/healthz` | Liveness |
| `GET` | `/readyz` | Readiness — checks Postgres and Valkey |
| `GET` / `PATCH` | `/api/me` | Profile / change username (409 if taken) |
| `POST` | `/api/matches` | Create a match |
| `GET` | `/api/matches` | Paginated match history |
| `GET` | `/api/matches/{id}` | Match detail (participants only) |
| `POST` | `/api/matches/{id}/join`, `/answers`, `/complete` | REST equivalents of the gameplay actions |

**Socket.IO** (JWT passed in the connection `auth` payload)

| Direction | Event | Payload |
|---|---|---|
| client → server | `subscribe` | `{match_id}` → ack with full recovery state |
| client → server | `submit_answer` | `{match_id, question_id, selected_index}` → ack `{is_correct, match_complete}` |
| server → room | `match_started` | updated match |
| server → room | `progress` | per-player `{answered, correct, total}` |
| server → room | `match_completed` | final result with before/after ratings |
| server → room | `opponent_disconnected` / `opponent_reconnected` | presence changes |

---

## Project structure

```
.
├── client/                     React + TypeScript SPA
│   └── src/
│       ├── pages/              Login · Home · NewMatch · Match · History
│       ├── components/         LiveRaceHud · QuestionCard · MatchResultModal · Navbar · toasts …
│       └── lib/                supabase, REST client, useMatchSocket (live-match hook), auth context
├── server/
│   ├── app/
│   │   ├── main.py             App assembly, lifespan (pool + Valkey, fail-fast ping)
│   │   ├── config.py           Typed settings from .env
│   │   ├── db.py · valkey.py   Connection pool / client lifecycle
│   │   ├── auth/               JWT verification (HS256 + JWKS), profile routes
│   │   ├── quiz/               Models, ELO, match service (transactions/locks), REST routes
│   │   ├── realtime/           Socket.IO server, auth-on-connect, event handlers
│   │   └── health/             Liveness / readiness
│   └── tests/                  Unit + real-infrastructure integration tests
├── supabase/
│   ├── migrations/             0001 profiles · 0002 questions · 0003 matches + answers (all with RLS)
│   └── seed.sql                Question bank
├── docker-compose.yml          API + Valkey for local development
├── .github/workflows/ci.yml    Lint, format check, tests, type-check, build
└── plan.md                     Full architecture & roadmap
```

---

## Testing & quality

- **Unit tests** — ELO maths, JWT validation (valid / expired / wrong signature / missing header).
- **Integration tests** — full match lifecycle against real Postgres (ratings change in opposite directions, non-participants get 404, duplicate answers get 409, double-complete doesn't double-apply ELO) and the Socket.IO suite described above, run against real Postgres + Valkey rather than mocks.
- **CI** (GitHub Actions) — `ruff check`, `ruff format --check`, `pytest` for the server; `tsc -b` and a production build for the client.

DB/Valkey-backed tests skip automatically when those services aren't reachable, so the fast path stays green anywhere; run them against disposable containers to exercise everything:

```bash
docker run -d --name kuizo-test-pg -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test -p 55432:5432 postgres:16-alpine
docker run -d --name kuizo-test-valkey -p 56379:6379 valkey/valkey:8-alpine
# apply the migrations (minus the auth.users/auth.uid() bits — vanilla Postgres has no `auth` schema)
cd server
DATABASE_URL=postgresql://postgres:test@localhost:55432/test \
VALKEY_URL=redis://localhost:56379/0 uv run pytest
```

---

## Running it locally

**Prerequisites:** Docker + Compose, [uv](https://docs.astral.sh/uv/), Node 22+, the [Supabase CLI](https://supabase.com/docs/guides/cli), and a free Supabase project.

1. **Configure** — `cp .env.example .env` and fill in the Supabase values (Project Settings → API / Database). Use the `postgresql://` scheme and URL-encode special characters in the DB password.
2. **Schema** — `supabase link --project-ref <ref> && supabase db push`, then load `supabase/seed.sql`.
3. **Google sign-in** — create an OAuth Web client in Google Cloud (redirect URI `https://<ref>.supabase.co/auth/v1/callback`, origin `http://localhost:5173`), enable the Google provider in Supabase, and set the Site URL to `http://localhost:5173`.
4. **Run**
   ```bash
   docker compose up --build          # API on :8000, Valkey on :6379
   curl localhost:8000/readyz         # {"status":"ready"}
   cd client && npm install && npm run dev   # UI on :5173
   ```
5. Open two browser profiles, sign in as two different Google accounts, create a match in one and open its ID in the other.

---

## Roadmap

Built so far: foundations, auth & data model, quiz engine, realtime layer. Planned (see [`plan.md`](./plan.md)):

- [ ] **Matchmaking** — Valkey-backed queue via arq, rating-based pairing with timeout/backfill (replaces share-the-ID joining)
- [ ] **AI question generation** — OpenAI structured output validated against a Pydantic schema, cached in Postgres by topic + difficulty
- [ ] **Leaderboard & analytics** — Postgres views, Valkey cache in front of hot reads
- [ ] **Observability & load testing** — Sentry, Playwright E2E, k6 for concurrency and latency numbers
- [ ] **Deployment** — production images, CD via GitHub Actions
- [ ] CI services (Postgres + Valkey) so the integration tests run in the pipeline instead of skipping

## Known limitations

- The JWT is validated at socket connect time; a connection that outlives the token (~1 h) isn't re-verified. Matches are short, so this is an accepted trade-off.
- Matches are joined by sharing an ID until the matchmaking queue lands.
- The question bank is a fixed seed set until AI generation is added.
