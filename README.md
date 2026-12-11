# Gym Tracker

A gym activity tracker built with Angular, NestJS 12, PostgreSQL 18 and Sequelize v6.

## Requirements

- Node.js 26 (see `.nvmrc`)
- Docker Desktop (runs PostgreSQL)

## First-time setup

```bash
cp .env.example .env            # then set POSTGRES_PASSWORD and DB_PASSWORD to the same value
docker compose up -d --wait db  # starts PostgreSQL and waits until it is healthy
cd backend && npm install
```

Keep `DB_USER`, `DB_PASSWORD` and `DB_PORT` in `.env` matching the `POSTGRES_*` values.

## Running the backend

```bash
cd backend
npm run start:dev    # development server with reload, port 3000 (or PORT from .env)
npm run build        # compile to backend/dist
npm start            # run the compiled build
```

Health check: `GET /health` returns `200 {"status":"ok","database":"up"}` when the database
answers, and `503 {"status":"error","database":"down"}` when it does not.

## Tests

The backend has two test suites that run with Vitest.

| Command | What it runs | Needs the database? |
|---|---|---|
| `npm test` | Unit tests (`src/**/*.spec.ts`) | No |
| `npm run test:integration` | Integration tests (`src/**/*.integration.spec.ts`) | Yes: `gym_tracker_test` |
| `npm run test:watch` | Unit tests, re-run on change | No |

Run them from the `backend/` folder. Integration tests use NestJS `TestingModule` and Supertest to send real HTTP requests to the app.

### Test database safety rules

- Integration tests only ever use the `gym_tracker_test` database. Each integration test file checks that the database name ends in `_test` before it connects, and refuses to run otherwise.
- Integration tests run one file at a time, so they never share the database concurrently.
- Tests never reset, truncate or modify the development database `gym_tracker`.
- Tests must not use the development database for writes. Only the health check (a read-only `SELECT`) touches the database today.

If `gym_tracker_test` is missing (for example, the Docker volume was created before the init script existed), create it:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d postgres -c "CREATE DATABASE gym_tracker_test;"'
```

## Database

- PostgreSQL 18.7 runs in Docker, bound to `127.0.0.1` only.
- The schema changes only through migrations. Sequelize never creates or alters tables on its own (`synchronize` is off).
- `docker compose down` stops the database and keeps its data. `docker compose down -v` **deletes all data**, including the development database.

## Project layout

```
backend/   NestJS API (Sequelize, Vitest)
frontend/  Angular app (planned)
docker/    PostgreSQL init scripts
```

## Configuration

All settings come from environment variables, validated at startup in
`backend/src/config/env.validation.ts`. Every problem is listed at once and the app exits.
Values from `.env` are loaded at startup; a variable already set in the shell overrides `.env`.
