# NogginBrains v2

A friendly brain-teaser PWA with accounts, persistent history, daily challenges, streaks, and friend competition.

## Stack

- **Frontend** — Static PWA in `web/` (vanilla TS, no framework). Vite dev server in container.
- **Backend** — Express + TypeScript in `server/`. REST + JSON. JWT in httpOnly cookies.
- **Database** — Postgres 16. Prisma for migrations + types.
- **Shared** — `shared/` holds the 110 questions and pure scoring logic, importable by both sides.
- **Auth** — Email/password (bcrypt) + Google OAuth + GitHub OAuth. Account merge on email match.

## Quick start (Docker, full stack)

Everything runs in containers. Three services: Postgres, API, web PWA.

```bash
# 1. Configure
cp .env.example .env
# Edit .env: set JWT_SECRET and QUESTION_SIGNING_SECRET to 32+ char random strings.
# OAuth keys are optional; the corresponding buttons 400 until set.

# 2. Build and start
docker compose up -d --build

# 3. Apply migrations + seed (first time only)
docker compose exec server \
  node node_modules/.pnpm/prisma@5.22.0/node_modules/prisma/build/index.js migrate deploy
docker compose exec server node dist/prisma/seed.js
```

Open <http://localhost:5173>. The web PWA's Vite dev server proxies `/api/*` to the API at <http://localhost:4000>, so the JWT cookie is set on a single origin.

HMR works: edit any file in `web/src/` and the browser updates without restarting the container.

### Services exposed

| Service | URL | Container port |
|---|---|---|
| Web PWA (Vite dev) | http://localhost:5173 | 5173 |
| API (Express) | http://localhost:4000 | 4000 |
| Postgres | postgresql://localhost:5432 | 5432 |

## Quick start (local, no Docker)

Requires a local Postgres 14+ and Node 20+.

```bash
createdb nogginbrains
createdb nogginbrains_test    # for the integration test suite

cp .env.example .env
# Edit DATABASE_URL=postgresql://YOU@localhost:5432/nogginbrains

pnpm install
pnpm --filter @nogginbrains/server db:migrate
pnpm --filter @nogginbrains/server db:seed   # creates demo@nogginbrains.test / demo1234!

pnpm dev:server   # API on http://localhost:4000
pnpm dev:web      # PWA on http://localhost:5173
```

## Tests

```bash
pnpm test                                                  # 26 unit tests
DATABASE_URL=...nogginbrains_test pnpm test:integration   # 11 integration tests
```

## Production build

```bash
pnpm build
# shared/dist/   scoring + questions + picker
# server/dist/   run with: node server/dist/index.js
# web/dist/      static: serve with any web server, set COOKIE_SECURE=true
```

For a production-style web container (built static files served by Nginx, no Vite), see `web/Dockerfile` — override the command to `pnpm build && pnpm exec vite preview`.

## Demo account

The seed creates one: **`demo@nogginbrains.test`** / **`demo1234!`** — pre-loaded with 10 full tests, 5 daily tests, and a 1-day streak so the dashboard has something to show.

## Why Debian-slim, not Alpine

The runtime images are `node:22-bookworm-slim`, not `-alpine`. Prisma's bundled query engine is built against glibc and OpenSSL 1.1; Alpine uses musl and ships OpenSSL 3.x, so the engine binary fails to load. The Dockerfiles install `libssl3` on top of the slim images. Don't switch to Alpine without rebuilding the Prisma engines.

## Repo layout

```
server/   Express + Prisma API
web/      Static PWA (Vite dev server in container)
shared/   Question bank + pure scoring logic
```

## License

MIT.
