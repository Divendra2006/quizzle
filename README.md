# Quizzle

## What is Quizzle?

**Quizzle** is an open-source, real-time 1v1 multiplayer trivia platform with competitive ELO skill ratings. Two players enter a match, race through the same synchronized set of questions live with sub-200ms updates, watch each other's progress in real time, and have their ratings updated the instant the match concludes.

### Core Stack
- **Frontend:** React 19, TypeScript, Vite, React Router
- **Backend:** FastAPI (async Python 3.12+), `python-socketio`, Pydantic
- **State & Realtime:** Supabase PostgreSQL (via `asyncpg` with row-level locks), Valkey 8 (pub/sub fan-out & presence)
- **Auth:** Supabase Auth (Google OAuth)

---

## Contributing to Quizzle

We welcome contributions of all levels—whether you're fixing a bug, adding questions, improving documentation, or building a new feature.

### 1. Prerequisites

Before getting started, make sure you have:
- **Git**
- **Docker & Docker Compose** (for running the database and Valkey message bus)
- **Python 3.12+** and [uv](https://docs.astral.sh/uv/) (Python package manager)
- **Node.js 22+** and `npm`

---

### 2. Quick Setup

#### Step 1: Fork & Clone
```bash
# Fork the repo on GitHub, then clone your fork:
git clone https://github.com/<your-username>/quizzle.git
cd quizzle
```

#### Step 2: Configure Environment
```bash
cp .env.example .env
# Fill in your Supabase credentials in .env
```

#### Step 3: Run Locally

**Option A — Using Docker Compose (Easiest):**
```bash
# Start backend API (:8000) and Valkey (:6379)
docker compose up --build -d

# Start the frontend dev server (:5173)
cd client
npm install
npm run dev
```

**Option B — Manual / Native:**
```bash
# 1. Run Valkey
docker run -d --name valkey -p 6379:6379 valkey/valkey:8-alpine

# 2. Run Backend
cd server
uv sync --all-extras --dev
uv run uvicorn app.main:app --reload --port 8000

# 3. Run Frontend (in a new terminal)
cd client
npm install
npm run dev
```

Visit `http://localhost:5173` to verify everything is running.

---

### 3. Contribution Workflow

1. **Create a branch** for your work:
   ```bash
   git checkout -b feature/your-feature-name
   # or: git checkout -b fix/issue-description
   ```

2. **Make your changes** and write tests if applicable.

3. **Commit your changes** with a clear message:
   ```bash
   git commit -m "feat: add leaderboard sorting by topic"
   ```

4. **Push to your fork:**
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Open a Pull Request (PR)** against the `main` branch of `Divendra2006/quizzle`:
   - Describe what changed and why.
   - Mention any related issues (e.g. `Fixes #12`).
   - Include screenshots or terminal output for UI/API changes.

---
