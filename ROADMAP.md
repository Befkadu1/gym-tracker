# Gym Tracker Roadmap

This file is the source of truth for what the project will build, in what order, and what is
currently in progress. Coding agents and developers must follow it.

## Rules for using this roadmap

- **Only implement the current slice.** Do not build features from a later slice or milestone,
  even when they look easy or the code would be simpler.
- **Work one slice at a time.** Explain the design, get approval, implement, review, then commit.
- **Keep the existing architecture and conventions** (NestJS modular monolith, Sequelize v6,
  PostgreSQL 18, Angular with Signals, Vitest and Supertest). Do not add a library unless it is
  needed for the current slice and is justified in writing first (see CLAUDE.md, rule 10).
- **Update the status table below** when a slice starts, is blocked, or is complete.
- **Open decisions** must be answered by the project owner before the slice that depends on them.

## Status

| Milestone | Status |
|---|---|
| M1: Project Foundation and Exercise Library | In progress |
| M2: Workout Logging | In progress |
| M3: Workout Planning | Not started |
| M4: Progress Tracking and Analytics | Not started |
| M5: Recovery and Advanced Features | Not started |
| M6: Production Readiness | Not started |

Current slice: M2(a), Workouts table and migration; create and list workouts, with the optional workout name. In progress.

---

## M1: Project Foundation and Exercise Library

**Objective:** a working, tested backend, a local PostgreSQL database, and a shared exercise
catalogue that users can list and maintain through the API and the web UI.

**In scope:**
- Monorepo layout (`backend/`, `frontend/`), Docker Compose database, configuration validation.
- Health check that proves database connectivity.
- Exercise catalogue: create, list, view, update (PUT) and hard delete.
- Angular list page and create/edit form.
- Idempotent seed script with common exercises.

**Out of scope:** authentication, per-user data, workouts, pagination, server-side search, image
uploads. Client-side name search and muscle-group filtering on the list page were added to M1(d)
by owner decision (filtering and sorting happen in the browser; no API change).

**Fixed decisions (approved):**
- Each exercise has one primary muscle group and one equipment type.
- The catalogue is global and shared. No authentication in M1.
- Names are unique regardless of letter case (unique index on `lower(name)`).
- Muscle groups: Chest, Back, Shoulders, Biceps, Triceps, Forearms, Quadriceps, Hamstrings,
  Glutes, Calves, Core, Full body.
- Equipment: Bodyweight, Barbell, Dumbbell, Kettlebell, Machine, Cable, Resistance band, Bench,
  Pull-up bar, Other.
- Description: 1,000 characters maximum.
- List response shape: `{ "items": [...] }`.
- Updates use PUT. Deletes are hard deletes in M1.
- Errors use one shape: `statusCode`, `code`, `message`.
- Migrations are the only way to change the schema.

**Architecture decisions (approved):**
- Use conventional NestJS feature modules.
- Use Controller → Service → Sequelize Model. The exercises feature is flat:
  `exercises.controller.ts`, `exercises.service.ts`, `exercises.module.ts`, `exercise.model.ts`,
  `exercise.types.ts`, `exercise.errors.ts` and `dto/`.
- Keep `ExerciseInputDto` shared between POST and PUT.
- Keep `ExerciseIdParamDto` for UUID validation of `:id`.
- Keep Sequelize models separate from DTOs. Responses are built from the model's output shape.
- Use Umzug for database migrations, with `SequelizeMeta` as the storage table.
- Use a global `ValidationPipe` and one error filter, so every error has the same body.
- Keep unit tests (mocked model, no database) and integration tests (real test database).
- Do not introduce repository interfaces, one-class-per-use-case, or extra layers without a
  concrete justification recorded here first.

### Slices

| Slice | Scope | Status |
|---|---|---|
| M1(a) | Repository layout, Docker Compose PostgreSQL, config validation, `/health`, test setup | Done (committed) |
| M1(b) | First migration, create and list endpoints, validation, error format | Done (committed) |
| M1(c) | Get one, update (PUT), delete (hard), 404 and 409 responses | Done (committed) |
| M1(d) | Angular app shell and exercise list page (Signals) | Done (committed) |
| M1(e) | Angular create and edit form with validation | Done (committed) |
| M1(f) | Idempotent seed script with the approved starter exercises | Done (committed) |

### Deliverables

- Running backend, frontend and database started with documented commands.
- Exercise API: `POST /exercises`, `GET /exercises`, `GET /exercises/:id`, `PUT /exercises/:id`,
  `DELETE /exercises/:id`.
- Exercise list and form in the web UI.
- Seed script and documentation in `README.md`.

### Acceptance criteria

1. `GET /health` returns 200 with the database up, and 503 when it is down.
2. Creating an exercise returns 201 with the created resource.
3. Creating a second exercise whose name differs only by letter case returns 409.
4. Invalid input (empty name, unknown muscle group or equipment, description over 1,000 characters)
   returns 400 with the error shape and no database change.
5. The list returns `{ "items": [...] }` sorted by name, ignoring case.
6. Updating with PUT replaces all fields. Deleting removes the exercise. Unknown IDs return 404.
7. The UI lists exercises, creates them, and edits them, with validation messages.
8. Running the seed twice creates no duplicates.
9. All unit and integration tests pass. Integration tests use only `gym_tracker_test`.

### Open decisions for M1

- Exact seed list (about 30 exercises).

---

## M2: Workout Logging

**Objective:** record what the user actually did: a workout on a date, containing
exercises with sets, reps and weight.

**In scope:**
- Create, list, view, edit and delete workouts.
- Add exercises to a workout, with ordered sets (reps and weight).
- Web UI to log a workout and review past workouts.

**Out of scope:** planned workouts (M3), analytics (M4), user accounts (M6).

**Data rules (approved by the owner):**
- A workout has a date (`performedOn`), an optional name and optional notes.
- The name is a simple optional text field, at most 100 characters, and may be null. Examples: "Push Day", "Leg Day". There are no predefined categories or templates. The name is independent of exercises and entries: it describes the event, not the catalogue.
- The name is nullable and optional, so the workouts table needs no backfill for it.
- `performedOn` must be a valid calendar date. Future dates are rejected. Past dates and today are allowed, so workouts can be logged retrospectively.
- "Today" is the calendar date in the Europe/Stockholm time zone at the moment of the request, with summer and winter time handled automatically. Reason: this is a single-user local app, so the owner's calendar day is the reference, and a future-date rule must be decided against one time zone.
- Notes are separate from the name, optional, and at most 1,000 characters.
- Name and notes are trimmed before they are stored. A value that contains only whitespace becomes null. "Whitespace" means the characters that JavaScript's `trim()` removes, including non-breaking space and the byte order mark.
- Length of the name (100) and of the notes (1,000) is counted in Unicode code points, not UTF-16 units, so one emoji counts as one character. This matches PostgreSQL `varchar(n)`.
- Validation of name and notes length, and of the future-date rule, is enforced on the backend (M2(a)). The frontend repeats the same length checks in the workout form (M2(e)), but the backend is authoritative.
- Workouts list newest first: `performedOn` descending, then `createdAt` descending, then `id` descending as a final tie-breaker.
- The create response has no `Location` header yet. It is deferred to M2(c), when `GET /workouts/:id` exists.
- Deleting a workout cascade-deletes its entries and sets. Implemented with the entries table in M2(b).
- Deleting an exercise used by any workout entry is refused with 409 (restrictive foreign key). Implemented with the entries table in M2(b).
- A workout contains entries that reference catalogue exercises. Entries have an order.
- Each entry has one or more sets, each with reps and weight in kilograms.

### Slices

| Slice | Scope | Status |
|---|---|---|
| M2(a) | Workouts table and migration, including the optional workout name; create and list workouts | In progress |
| M2(b) | Entries and sets; add exercises and sets to a workout | Not started |
| M2(c) | View, update and delete workouts; 404 and 409 handling | Not started |
| M2(d) | Angular workout list and workout detail pages (shows name, falls back to date when name is null) | Not started |
| M2(e) | Angular logging form (workout date, name and notes with length validation; add exercise, add sets) | Not started |

### Acceptance criteria

1. A workout can be created with a date, then retrieved with its exercises and sets.
2. Deleting a workout removes its entries and sets, and nothing else.
3. Deleting an exercise referenced by a workout returns 409 and changes nothing.
4. Sets reject negative reps or weight, and reps must be whole numbers.
5. The UI can log a complete workout from start to finish.

### Open decisions for M2

- Store the exercise name inside each entry, so a later rename does not change past logs?
  (Recommended: yes.)
- Weight unit: kilograms only, or a per-user unit later?
- Should a workout allow exercises to be reordered after creation?

---

## M3: Workout Planning

**Objective:** let the user define reusable workout plans, and start a workout from a plan.

**In scope:**
- Create, list, view, edit and delete plans.
- A plan contains exercises with target sets and target reps.
- Start a new workout pre-filled from a plan. Logged results stay separate from the plan.

**Out of scope:** automatic progression, coaching suggestions, shared plans (M6).

### Slices

| Slice | Scope | Status |
|---|---|---|
| M3(a) | Plans table and migration; create and list plans | Not started |
| M3(b) | Plan exercises with target sets and reps | Not started |
| M3(c) | Start a workout from a plan | Not started |
| M3(d) | Angular plan list and plan editor | Not started |

### Acceptance criteria

1. A plan can be created with several exercises and targets.
2. Starting a workout from a plan creates a workout with those exercises and no logged sets.
3. Editing or deleting a plan does not change workouts that were already started from it.

### Open decisions for M3

- Can a plan be started more than once per day?
- Should planned exercises be a snapshot of the catalogue name, as in M2?

---

## M4: Progress Tracking and Analytics

**Objective:** show how training is going over time, using the data from M2.

**In scope:**
- Volume (sets x reps x weight) per exercise per week.
- Personal records per exercise (heaviest weight at a given rep count).
- Weekly summary: workouts, total volume, and most-trained muscle groups.
- Charts in the web UI.

**Out of scope:** recovery estimates (M5), external data import, caching layers.

### Slices

| Slice | Scope | Status |
|---|---|---|
| M4(a) | Read-only query endpoints for volume per exercise per week | Not started |
| M4(b) | Personal records endpoint | Not started |
| M4(c) | Weekly summary endpoint | Not started |
| M4(d) | Angular progress page with charts | Not started |

### Acceptance criteria

1. Volume totals match a manual calculation on a fixed test data set.
2. Personal records update when a heavier set is logged, and never move when it is deleted.
3. Analytics endpoints are read-only and never change data.

### Open decisions for M4

- Chart library. It must be justified in writing before it is added (CLAUDE.md rule 10).

---

## M5: Recovery and Advanced Features

**Objective:** help the user balance training and rest, and add optional personal metrics.

**In scope:**
- Rest-day logging.
- Recovery view per muscle group: days since each group was last trained.
- Optional body-weight log.

**Out of scope:** medical advice, wearable integrations, automatic programme generation.

### Slices

| Slice | Scope | Status |
|---|---|---|
| M5(a) | Rest-day logging | Not started |
| M5(b) | Recovery view per muscle group, derived from logged workouts | Not started |
| M5(c) | Body-weight log | Not started |

### Acceptance criteria

1. Recovery days are calculated from logged workouts and rest days only.
2. The recovery view never recommends training. It only shows elapsed time.

### Open decisions for M5

- Is the body-weight log in M5 or deferred to a later milestone?

---

## M6: Production Readiness

**Objective:** make the application deployable, secure and maintainable for real users.

**In scope:**
- User accounts and authentication. Each user owns their workouts and plans. The exercise
  catalogue stays shared, with restricted editing.
- Container images for the backend and the frontend.
- Continuous integration: lint, unit and integration tests, build.
- Production configuration, migration deployment step, and structured logging.
- Basic security hardening: security headers, rate limiting on authentication endpoints.
- Backup and restore procedure, tested at least once.

**Out of scope:** multi-region deployment, native mobile apps.

### Slices

| Slice | Scope | Status |
|---|---|---|
| M6(a) | Authentication and per-user ownership (includes a migration for owner columns) | Not started |
| M6(b) | Container images for backend and frontend | Not started |
| M6(c) | Continuous integration pipeline | Not started |
| M6(d) | Production configuration, logging and security headers | Not started |
| M6(e) | Backup and restore procedure, tested | Not started |

### Acceptance criteria

1. A new user can register, log in, and see only their own workouts and plans.
2. The backend and frontend build as container images and run from them.
3. A pull request cannot merge unless lint, tests and build pass.
4. A restore from backup has been performed and documented.

### Open decisions for M6

- Authentication method (session cookies or tokens). Decide before M6(a) starts.
- Hosting target. Decide before M6(b) starts.
