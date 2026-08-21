# KuizoSphere v2 — Architecture & Build Plan

**Stack:** React + TS · FastAPI · Supabase / Postgres · Valkey · python-socketio · arq · OpenAI

A ground-up redesign of the original MERN quiz app: async FastAPI backend, Supabase Postgres, Valkey for real-time and queueing state, and a single, defensible OpenAI integration for question generation — built so every major decision has a number behind it, not just a name.

---

## 00. Overview

Same core idea as the resume project it's modeled on — ELO-based head-to-head quizzes, AI-generated questions — rebuilt with a stack and a set of engineering decisions that each answer a specific question an interviewer would ask: how do you scale WebSockets, how do you keep LLM output reliable, how do you keep infra cost down. Every choice below is picked to be defensible, not just impressive-sounding.

---

## 01. System architecture

One FastAPI service, modular by domain, talking to two stores: Supabase for durable state, Valkey for anything ephemeral or fan-out. OpenAI is called synchronously and cached — no separate AI microservice.

```
React + TS Client (match UI, leaderboard)
   │
   ├── REST (auth, history) ─────────────┐
   └── WebSocket ────────────────────────┤
                                          ▼
                        ┌───────────────────────────────────┐
                        │          FastAPI application       │
                        │                                     │
                        │  ┌────────┐ ┌─────────────┐        │
                        │  │  Auth  │ │ Matchmaking │        │
                        │  │Supabase│ │ arq worker  │        │
                        │  │  JWT   │ │ skill-based │        │
                        │  │verify  │ │  pairing    │        │
                        │  └───┬────┘ └──────┬──────┘        │
                        │      │             │                │
                        │  ┌───┴─────────┐ ┌─┴───────────┐   │
                        │  │ Quiz Engine │ │ Leaderboard │   │
                        │  │ match state │ │  analytics  │   │
                        │  │    · ELO    │ │             │   │
                        │  │ → OpenAI on │ │             │   │
                        │  │    start    │ │             │   │
                        │  └──────┬──────┘ └──────┬──────┘   │
                        └─────────┼────────────────┼─────────┘
                                  │                 │
                    ┌─────────────┴───┐   ┌─────────┴────────┐
                    │      Valkey      │   │     Supabase      │
                    │ queue · pub/sub  │   │ Postgres + Auth   │
                    │     · cache      │   │       + RLS       │
                    └──────────────────┘   └────────┬──────────┘
                                                      │
                                              ┌───────┴───────┐
                                              │    OpenAI      │
                                              │ structured out  │
                                              └────────────────┘
```

Match state lives in Valkey for cross-instance pub/sub (so two socket servers behind a load balancer stay in sync); everything durable — users, matches, ratings, cached questions — lives in Supabase Postgres.

---

## 02. Stack decisions

Each row is a choice you should be able to defend unprompted in an interview — the "why" is the answer to "why not X."

| Layer | Choice | Why this, not the obvious default | What it buys you |
|---|---|---|---|
| Backend | FastAPI | Async-native, and Pydantic gives one schema layer for both API contracts and LLM structured output — not two different validation stories. | Fewer moving parts between "what the API returns" and "what the model returns." |
| Realtime | python-socketio | Rooms/namespaces without hand-rolling reconnection and broadcast logic on raw WebSockets. | Same reconnection/room primitives as Socket.io, one language end-to-end. |
| Database | Supabase (Postgres) | Auth, RLS-based authorization, and Postgres in one managed service — no Mongo/Postgres split to justify. | Row-level security instead of hand-rolled authz checks scattered through route handlers. |
| Cache / queue | Valkey + arq | Redis-protocol compatible, but not exposed to Redis Inc.'s 2024 license change; arq is async-native, matching FastAPI's event loop. | No blocking calls inside async handlers, no licensing question to field later. |
| AI | OpenAI, structured output, direct call | RAG/embeddings add real complexity for a resume project's actual need — grounded topic generation, not document Q&A. | Reliable JSON via schema, easy to explain end-to-end in an interview. |
| Deploy | Docker + GitHub Actions | Reproducible builds, and CI is table stakes for "production maturity" signal. | One command to run locally, one pipeline to ship. |

---

## 03. Why Valkey specifically

> **Infra choice, explained**
>
> In March 2024, Redis Inc. moved Redis off its open-source license (BSD) onto SSPL/RSALv2. The Linux Foundation responded by forking the last open version into **Valkey**, now backed by AWS, Google, and Oracle, staying BSD-3-licensed and wire-compatible with Redis (same RESP protocol, same client libraries).
>
> For KuizoSphere that means **zero code difference** from Redis — same `redis-py` / hiredis clients, same commands — but two real advantages: it keeps the project genuinely open-source if you ever self-host or open the repo, and it's a small, concrete signal that you track infrastructure-ecosystem shifts rather than defaulting to whatever a tutorial used. Good one-liner to have ready in an interview.

---

## 04. Build plan

Sequenced so each phase is independently demoable — you always have something working, not a half-built system until the end.

0. **Foundations** — Repo scaffold, Docker Compose (FastAPI + Valkey local), Supabase project, CI skeleton on GitHub Actions.
1. **Auth & data model** — Supabase Auth wired into FastAPI via JWT middleware; users/profiles tables; RLS policies for per-user data.
2. **Quiz engine core** — Match creation, scoring, ELO update logic, REST endpoints — playable single-match flow, no realtime yet.
3. **Realtime layer** — python-socketio rooms for live matches, reconnection and match-state recovery on drop.
4. **Matchmaking** — Valkey-backed queue via arq, skill-based pairing on rating, timeout/backfill handling.
5. **AI question generation** — OpenAI structured-output call on match start, Pydantic schema validation, Supabase-side caching by topic+difficulty.
6. **Leaderboard & analytics** — Postgres views for rankings/history, Valkey cache in front of hot leaderboard reads.
7. **Observability & tests** — Sentry error tracking, Pytest + httpx for API, Playwright for one critical E2E path, k6 smoke load test.
8. **Deploy & polish** — Production Docker images, CD via GitHub Actions, custom domain, README with architecture diagram and demo clip.

---

## 05. Resume bullets

Led by a number, not a tech list — a metric is what makes a reader stop scanning. Every bracketed value is a placeholder: fill it in only after you've actually run the measurement described underneath. Use three or four, not all six.

**1. `core`**
Cut average matchmaking wait time to under **[X]s** by replacing per-request polling with a Valkey-backed queue and pub/sub match events, validated against **[N]** simulated concurrent users.
*Measured via:* k6 script ramping N virtual users through the matchmaking endpoint, logging time from queue-join to match-found event.

**2. `core`**
Cut OpenAI cost per quiz by **[X]%** and generation latency from ~**[Y]s** to **[Z]ms** on cache hits, by caching generated question sets in Supabase keyed on topic and difficulty (**[W]%** cache hit rate).
*Measured via:* hit/miss counters on the cache lookup, before/after cost from the OpenAI usage dashboard, p50 latency cache-hit vs. cache-miss.

**3. `core`**
Sustained **[N]** concurrent real-time match sessions across horizontally scaled FastAPI instances, and kept p95 leaderboard reads under **[X]ms** — **[Y]x** faster than uncached Postgres — by routing match-state fanout and hot leaderboard reads through a shared Valkey layer.
*Measured via:* k6/Locust WebSocket ramp test across 2+ load-balanced instances for concurrency; direct Postgres query benchmark vs. cache-hit benchmark for leaderboard latency.

**4. `core`**
Eliminated malformed AI-question output — from ~**[X]%** under free-text prompting to 0% — by enforcing OpenAI structured output against a Pydantic schema, across **[N]** test generations.
*Measured via:* log validation failures before vs. after switching from raw text parsing to structured output/function calling.

**5. `core`**
Cut deploy time to under **[X]** minutes with a **[Y]%** pipeline success rate by containerizing the service and automating build, test, and deploy through GitHub Actions.
*Measured via:* GitHub Actions run history — average pipeline duration and success rate over the last N runs.

**6. `optional — only if built and benchmarked`**
Reduced LLM prompt token usage by **[X]%** on context-heavy generation calls by encoding structured history data in TOON instead of JSON.
*Measured via:* token count of the same payload encoded as JSON vs. TOON, via the OpenAI tokenizer.

---

## 06. Further improvements to consider

Not required for v1. Worth doing if there's time left before the resume deadline — each is small, isolated, and doesn't force a rearchitect.

**TOON for prompt context** `stretch`
If the "avoid repeating these questions" list sent to OpenAI grows long, encode it as TOON instead of JSON in the prompt — same idea as CSV vs. JSON for tabular data, fewer tokens for the same array-of-objects payload. Only touches the prompt-construction helper; API responses and DB storage stay plain JSON. Benchmark token count before claiming it on the resume.

**Logfire for tracing** `stretch`
Pydantic's own observability tool, built for FastAPI + Pydantic specifically — traces request/response validation and LLM calls with less setup than wiring OpenTelemetry by hand. Pairs naturally with a stack that's already Pydantic-first.

**Rate limiting on the AI route** `stretch`
A Valkey-backed token bucket (slowapi, or a dozen lines by hand) in front of the question-generation endpoint. Protects OpenAI spend from abuse and is a legitimate one-line resume mention: "rate-limited AI usage via a Valkey token bucket."

**pgvector, later** `optional`
Supabase already ships pgvector. If there's appetite post-v1 to reintroduce personalization — e.g. avoid regenerating similar questions a user has already seen, using embeddings instead of a raw text list — the extension is a flip of a switch away, without needing a separate AI service.
