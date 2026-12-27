# SmartAid — Volunteer & NGO Coordination Platform

> A full-stack platform that aggregates community crisis reports from user submissions and the web, intelligently deduplicates and categorizes them, and connects volunteers with real-world opportunities.

---

## Monorepo Structure

```text
GoogleSolnProject/
├── GoogleSolutionChallengeBackend/    # Node.js + Express 5 + MongoDB REST API
└── GoogleSolutionChallengeFrontend/   # React 19 + TypeScript + Vite SPA
```

---

## Quick Start

### Prerequisites
- **Node.js** >= 18.x
- **npm** >= 9.x
- **MongoDB** (Atlas cluster or local instance)
- **SerpAPI key** *(optional — only needed for automated web ingestion)*

### 1. Backend Setup
```bash
cd GoogleSolutionChallengeBackend
npm install
```

Create `.env` based on `.env.example`:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/smartaid
JWT_SECRET=replace_with_a_strong_random_secret
SERP_API_KEY=your_serpapi_key_optional
CORS_ORIGIN=http://localhost:5173
```

Seed realistic sample NGOs and volunteer opportunities (optional, recommended for local dev):
```bash
npm run seed
# Or include a demo volunteer account (volunteer@smartaid.demo / Demo1234!):
node scripts/seed.js --with-demo-user
```

Start the backend:
```bash
npm run dev    # development (nodemon) at http://localhost:3000
npm start      # production
```

Run backend unit tests:
```bash
npm test
```

### 2. Frontend Setup
```bash
cd ../GoogleSolutionChallengeFrontend
npm install
npm run dev    # http://localhost:5173 (proxies /api -> http://localhost:3000)
```

Build & lint:
```bash
npm run build
npm run lint
```

---

## Key Features

- **JWT Authentication & Onboarding**: Direct email/password signup and login with bcrypt (12 rounds), normalized emails, password visibility toggle, and 3-step profile onboarding (skills, interests, availability, real GPS location detection).
- **Opportunity Discovery & Map View**: Filter open, joined, saved, and reported tasks by keyword, category (`food`, `medical`, `disaster`, `education`, `shelter`, `water`, `environment`, `general`), urgency, and real Haversine GPS distance when location access is enabled.
- **Full Volunteer Lifecycle**: View full task details (deep-linkable via `#task-detail?id=<id>`), bookmark tasks, share links, **join / leave**, and **mark tasks completed** to log hours and automatically update `peopleHelped`, `tasksCompleted`, `hoursContributed`, and `rankingScore`.
- **Smart Recommendations**: Case-insensitive matching engine mapping human-friendly profile skills/interests (e.g., `Healthcare`, `Disaster Relief`, `First Aid`) to canonical categories, urgency, and city proximity with transparent match reasons.
- **Crisis Reporting**: Submit live crisis reports or save drafts with optional contact info, people affected, and volunteers needed.
- **Notifications & Leaderboard**: In-app notifications popover with unread badges and mark-as-read actions, plus community leaderboard and dynamically unlocked achievements.
- **Automated Web Ingestion & Deduplication**: Scheduled SerpAPI ingestion with safer regex escaping, contextual people-affected parsing, city coordinate lookup, SHA-256 hash checks, and Levenshtein fuzzy matching.

---

## API Reference (Base: `/api`)

Protected routes require `Authorization: Bearer <jwt_token>`.

### Auth & Profile
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/signup` | No | Register account (`email`, `password`, optional `name`) |
| `POST` | `/auth/login` | No | Sign in and receive JWT |
| `GET` | `/profile` | Yes | Fetch profile, stats, and activity summary |
| `POST` | `/profile/setup` | Yes | Complete initial onboarding |
| `PUT` | `/profile` | Yes | Update name, skills, interests, availability, location |

### Opportunities
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/opportunities` | No | List/filter (`category`, `urgency`, `search`, `location`, `page`, `limit`) |
| `GET` | `/opportunities/nearby` | No | Geo-query (`longitude`, `latitude`, `maxDistanceKm`) |
| `GET` | `/opportunities/my-tasks` | Yes | Fetch user's `joined`, `completed`, `saved`, and `reported` lists |
| `GET` | `/opportunities/:id` | No | Fetch single opportunity |
| `POST` | `/opportunities/:id/join` | Yes | Join an opportunity |
| `POST` | `/opportunities/:id/leave` | Yes | Leave an opportunity |
| `POST` | `/opportunities/:id/complete` | Yes | Mark completed and credit impact stats (`hoursContributed`) |
| `POST` | `/opportunities/:id/save` | Yes | Toggle bookmark |

### Reports, Analytics, Notifications & Ingestion
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/report` | Yes | Submit a crisis report or save as draft |
| `GET` | `/dashboard/stats` | No | Aggregate dashboard metrics |
| `GET` | `/recommendations` | Yes | Personalized ranked opportunity matches |
| `GET` | `/leaderboard` | No | Top 10 volunteers by impact score |
| `GET` | `/notifications` | Yes | List notifications and unread count |
| `PATCH` | `/notifications/:id/read` | Yes | Mark single notification read |
| `PATCH` | `/notifications/read-all` | Yes | Mark all notifications read |
| `GET` | `/ingest` | Yes | Manually trigger web ingestion |
| `GET` | `/submissions` | Yes | List raw submissions |
| `POST` | `/submissions` | Yes | Create raw submission |
| `POST` | `/submissions/:id/process` | Yes | Process a pending submission |
| `GET` | `/health` | No | API health check |

---

## Security Notes

- In production, the backend does **not** serve static files from the project root. `/test.html` is exposed only when `NODE_ENV !== "production"`.
- Protected routes reject deleted or missing users even if a JWT signature is still valid.
- Ingestion and raw submission endpoints require authentication to protect external API quotas.
- Set a strong `JWT_SECRET` and explicit `CORS_ORIGIN` in production.

---

## Environment Variables (`GoogleSolutionChallengeBackend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default `3000`) |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret used to sign/verify JWTs |
| `CORS_ORIGIN` | No | Comma-separated allowed origins (defaults to reflecting origin in dev) |
| `SERP_API_KEY` | No | SerpAPI key for web ingestion |
| `INGESTION_CRON_ENABLED` | No | Set to `false` to disable background cron jobs |
| `INGESTION_CONCURRENCY` | No | Parallel ingestion workers (default `4`) |
| `CRON_TIMEZONE` | No | Cron schedule timezone (default `Asia/Kolkata`) |
