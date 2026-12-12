# Architecture and Technology Overview

This document explains what Gym Tracker is built with, how the code is organised, and why those
choices were made. It describes the code on the `feat/m1f-exercise-seed` branch.

Items marked **planned** are on the roadmap ([ROADMAP.md](../ROADMAP.md)) but are not in the
repository yet.

## 1. Summary

- **Style:** modular monolith. One backend application (NestJS), one frontend application
  (Angular), one database (PostgreSQL).
- **Backend:** a single NestJS process, split into feature modules. Each module owns one part of the
  domain (today: exercises, health, database and configuration).
- **Frontend:** an Angular single-page application that talks to the backend over HTTP/JSON.
- **Current scope:** Milestone 1, the project foundation and the exercise library.

## 2. Technology stack

| Area | Technology | Version | Where it is used |
|---|---|---|---|
| Runtime | Node.js | 26 | `.nvmrc`, `backend/package.json` engines |
| Backend framework | NestJS (`@nestjs/core`, `@nestjs/common`) | 12.6 | `backend/src/` |
| HTTP adapter | Express (via `@nestjs/platform-express`) | Nest default | Runs under NestJS, not used directly |
| ORM | Sequelize | 6.37 | Models and queries in `backend/src/exercises/` |
| TypeScript mapping | sequelize-typescript, @nestjs/sequelize | 2.1, 12.0 | Decorator-based models |
| PostgreSQL driver | pg | 8.23 | Sequelize connection |
| Migrations | Umzug | 3.8 | `backend/src/database/migrations/` |
| Validation | class-validator, class-transformer | 0.15, 0.5 | DTOs in `backend/src/exercises/dto/` |
| Configuration | @nestjs/config | 12.1 | `backend/src/config/env.validation.ts` |
| Backend tests | Vitest, Supertest, @nestjs/testing | 5.1, 7.3, 12.6 | `*.spec.ts`, `*.integration.spec.ts` |
| Test transform | SWC (unplugin-swc) | 1.x | Fast TypeScript transform for Vitest |
| Frontend framework | Angular (Signals, standalone components, Router, HttpClient) | 22.3 | `frontend/src/app/` |
| Reactive streams | RxJS | 7.8 | HTTP calls in `exercises-api.ts` |
| Frontend tests | Vitest, jsdom | 5.0, 31 | `frontend/src/app/**/*.spec.ts` |
| Language | TypeScript | 6.0 | Both applications |
| Database | PostgreSQL | 18.7 (pinned) | `docker-compose.yml` |
| Local infrastructure | Docker Compose | — | Runs PostgreSQL on `127.0.0.1` |

### Planned or discussed, not in the repository yet

| Technology | Status | Notes |
|---|---|---|
| Docker images for the backend and frontend | Planned (M6b) | Only PostgreSQL is containerised today. |
| GitHub Actions (CI: lint, tests, build) | Planned (M6c) | There is no `.github/` folder yet. A pull request should not merge unless these checks pass. |
| Playwright (end-to-end browser tests) | Not adopted | It is not in any milestone. It appears in the lockfiles only as part of Vitest's browser-mode package. No test uses it. Adopting it needs a written justification first (CLAUDE.md, rule 10). |

## 3. Architecture style

### Why a modular monolith

The application has one team, one database and a small domain. A single deployable process keeps
deployment, transactions and debugging simple. Feature modules keep the code boundaries clear, so a
module could be split out later if a real need appears. Splitting into microservices now would add
network calls, distributed failures and deployment work without a matching benefit.

### System context

```mermaid
flowchart LR
  user([User browser])
  subgraph fe [Frontend]
    spa["Angular SPA<br/>Signals + RxJS"]
  end
  subgraph be [Backend: NestJS modular monolith]
    api["HTTP API<br/>(Express adapter)"]
  end
  db[("PostgreSQL 18.7<br/>Docker Compose")]

  user -->|"http://localhost:4200"| spa
  spa -->|"/exercises, /health<br/>(Angular dev proxy)"| api
  api -->|"Sequelize"| db
```

The Angular dev server forwards `/exercises` and `/health` to the backend on port 3000
(`frontend/proxy.conf.json`). The browser therefore talks to one origin, and the backend needs no
CORS configuration.

### Backend modules

```mermaid
flowchart TB
  app["AppModule<br/>(composition root)"]
  app --> cfg["ConfigModule<br/>global, validates .env at startup"]
  app --> dbm["DatabaseModule<br/>global, one Sequelize connection"]
  app --> health["HealthModule<br/>GET /health"]
  app --> ex["ExercisesModule<br/>/exercises CRUD"]
  health -. "injects Sequelize" .-> dbm
  ex -. "injects Sequelize" .-> dbm
```

`ConfigModule` and `DatabaseModule` are global, so feature modules receive configuration and the
database connection through dependency injection without importing them again.

### Layers inside a feature

Each feature follows the same three-layer split. `ExercisesModule` is the reference example.

```mermaid
flowchart TB
  req["HTTP request"] --> pipe["ValidationPipe<br/>checks the DTO"]
  pipe --> ctrl["ExercisesController<br/>HTTP only: routes, status codes, headers"]
  ctrl --> svc["ExercisesService<br/>business rules, maps database errors"]
  svc --> model["ExerciseModel<br/>Sequelize model: table mapping and queries"]
  model --> table[("exercises table")]
  ctrl -. "throws" .-> filter["HttpErrorFilter<br/>one error body for every failure"]
  svc -. "throws" .-> filter
  filter --> res["JSON response"]
```

| Layer | Responsibility | Must not |
|---|---|---|
| Controller | Maps routes to methods, sets status codes and headers, returns the result | Contain business rules or touch the model |
| Service | Business rules, uniqueness handling, not-found handling, error mapping | Know about HTTP status codes or request objects |
| Model | Describes the table and runs queries | Contain business rules |

### Request lifecycle: creating a duplicate name

```mermaid
sequenceDiagram
  autonumber
  participant C as Angular client
  participant R as ExercisesController
  participant S as ExercisesService
  participant M as ExerciseModel (Sequelize)
  participant DB as PostgreSQL
  participant F as HttpErrorFilter

  C->>R: POST /exercises {name, muscleGroup, equipment}
  R->>S: create(fields) (after ValidationPipe)
  S->>M: create()
  M->>DB: INSERT
  alt name differs only by letter case
    DB-->>M: unique violation on lower(name)
    M-->>S: UniqueConstraintError
    S-->>R: ExerciseNameTakenError
    R-->>F: error
    F-->>C: 409 {code: "exercise_name_taken"}
  else name is new
    DB-->>M: new row
    M-->>S: exercise
    S-->>R: exercise
    R-->>C: 201 Created + Location header
  end
```

The uniqueness rule lives in the database (a unique index on `lower(name)`), not in a
check-then-insert in code. A check first would let two concurrent requests both pass it.

### Frontend structure

```mermaid
flowchart LR
  page["ExerciseListPage<br/>signals: items, loading, query, selectedGroup"]
  derived["computed(): visibleItems,<br/>muscleGroups, isEmpty"]
  api["ExercisesApi<br/>methods return Observable"]
  http["HttpClient"]
  backend[("Backend /exercises")]

  page --> api
  api --> http
  http --> backend
  page -. "derives state" .-> derived
```

The service returns Observables and the page turns the results into signals. The service holds no UI
state, so the page owns how the data is shown.

### Development and delivery

```mermaid
flowchart LR
  subgraph today ["Today: local development"]
    dev["Developer machine<br/>npm run start:dev, ng serve"]
    compose["docker compose<br/>postgres:18.7 on 127.0.0.1"]
    dev --> compose
  end
  subgraph planned ["Planned: M6"]
    ci["GitHub Actions<br/>lint, tests, build"]
    images["Container images<br/>backend and frontend"]
    host["Hosting target<br/>(open decision)"]
    ci -.-> images -.-> host
  end
```

Solid lines are in place today. Dashed lines are planned.

## 4. Design patterns used

| Pattern | Where | Why it is used |
|---|---|---|
| **Modular architecture** (feature modules) | `app.module.ts`, `exercises.module.ts`, `health.module.ts` | Groups code by domain. Each module declares what it provides and uses. |
| **Dependency injection (IoC container)** | Constructor injection in `exercises.service.ts`, `health.service.ts`; `@InjectModel` | Classes receive their dependencies, so tests can replace them with doubles. |
| **Layered architecture** (controller, service, model) | `exercises.controller.ts`, `exercises.service.ts`, `exercise.model.ts` | Separates HTTP, business rules and persistence (see section 3). |
| **Active Record** (Sequelize model) | `exercise.model.ts` | The model class also runs queries. This is the simplest fit for CRUD. It couples the service to Sequelize, which is an accepted trade-off. |
| **Data Transfer Object + validation** | `dto/exercise-input.dto.ts`, `common/configure-app.ts` | Input is checked at the boundary. `whitelist` and `forbidNonWhitelisted` reject unknown fields. |
| **Pipeline** (global pipes) | `ValidationPipe` in `configure-app.ts` | Runs the same validation on every request before the controller. |
| **Centralised exception handling** (filter) | `common/http-error.filter.ts` | Every failure becomes the same body (`statusCode`, `code`, `message`). Unknown errors are logged, not sent to the client. |
| **Error translation** (at a boundary) | `exercises.service.ts` (`UniqueConstraintError` to `ExerciseNameTakenError`) | Database errors do not leak into HTTP responses. Domain errors carry meaning. |
| **Fail-fast configuration** | `config/env.validation.ts` | Missing or invalid settings stop the app at startup, with every problem listed at once. |
| **Factory** (async provider) | `database/database.module.ts` (`forRootAsync`) | The database connection is built from validated configuration when the app starts. |
| **Versioned migrations** | `database/migrations/`, Umzug | The schema changes only through numbered, reversible steps. Sequelize never alters tables itself. |
| **Idempotent seed** | `database/seed/seed-exercises.ts` | Running the seed twice creates no duplicates. |
| **Structural typing to avoid framework types** | `HeaderResponse` in `exercises.controller.ts`, `JsonResponse` in `http-error.filter.ts` | The code depends on the small interface it uses, not on Express types. This keeps the adapter replaceable. |
| **Test double** | Unit tests mock the Sequelize model | Business logic is tested without a database. |
| **Real-dependency integration tests** | `*.integration.spec.ts`, `testing/integration-database.ts` | Tests run against a real PostgreSQL test database. A guard refuses any database other than `gym_tracker_test`. |
| **Observer** (RxJS) | `exercises-api.ts`, `exercise-list-page.ts` | HTTP results arrive as a stream. `takeUntilDestroyed` unsubscribes when the page is closed. |
| **Reactive state** (Signals and `computed`) | `exercise-list-page.ts` | State is written in one place. Derived values (filtered list, chips, empty state) update automatically. |
| **Dev reverse proxy** | `frontend/proxy.conf.json` | Lets the browser call the API on the same origin, so no CORS is needed. |

### Patterns deliberately not used

The approved decisions (see the project memory and ROADMAP.md) reject these for now:

- **Repository pattern.** The service uses the Sequelize model directly. A repository would add an
  interface and a class with no second data source to justify it.
- **One class per use case, mappers, hexagonal or Clean Architecture.** The exercises feature is
  flat: controller, service, module, model, types and DTOs. Extra layers need a concrete reason
  recorded first.
- **CQRS and event sourcing.** Nothing in the current requirements needs them.

These can be added later if a real requirement appears, such as a second data store or complex
workout rules in M2 and beyond.

## 5. Why NestJS, compared with Express and Koa

The three are not alternatives in the same sense. Express and Koa are HTTP libraries. NestJS is a
framework that runs on top of an HTTP library, and by default that library is Express.

| Concern | Express | Koa | NestJS (used here) |
|---|---|---|---|
| What it is | Minimal HTTP library with middleware and routing | Smaller middleware core using `async`/`await` and `ctx` | Application framework. Uses Express (default) or Fastify underneath |
| Project structure | Chosen by the developer | Chosen by the developer | Enforced conventions: modules, controllers, providers |
| Dependency injection | Not included | Not included | Built in, through constructor injection |
| Validation | Add a library and wire it up yourself | Add a library and wire it up yourself | `ValidationPipe` with class-validator DTOs |
| Error handling | Write error middleware | Write error middleware | Exception filters, applied globally |
| Database integration | Manual | Manual | Official `@nestjs/sequelize` module |
| Testing | Start the app yourself | Start the app yourself | `Test.createTestingModule` replaces providers with doubles |
| Familiarity for this project | Common | Less common | Same decorator and DI style as Angular, which the frontend already uses |

### Why NestJS for this project

1. **Structure is needed.** The approved design has feature modules, controllers, services and
   models. With Express, we would write those conventions and their wiring by hand. Nest supplies
   them, so every feature looks the same.
2. **Validation and errors are built in.** Requirements such as "unknown fields return 400" and
   "every error has the same body" are one global pipe and one global filter.
3. **Testing.** Nest's testing module builds a real application with replaceable providers. That is
   how the unit tests (no database) and integration tests (real database) share one setup.
4. **Learning value.** Nest's decorators, modules and dependency injection match Angular's model.
   The developer learns one mental model that works on both the frontend and the backend.
5. **Still Express underneath.** Nest does not hide the HTTP layer. The code avoids Express types
   where it can, so the adapter could be switched later.

### Why not Express or Koa

- **Express** is a fine choice for a small API. Its freedom, however, means every project makes its
  own structure, and that choice has to be explained and maintained. For a learning project that
  should show established practice, the framework's conventions are the lesson.
- **Koa** is smaller still and has no routing, validation, DI or testing module. Choosing it would
  mean building the features Nest already provides, or adding many separate packages. Its main
  strength, a lean and composable core, matters less here.

### Trade-offs of NestJS

- More concepts to learn: decorators, `reflect-metadata`, providers, modules, scopes.
- Some behaviour is implicit. A decorator can change how a request is processed, so it has to be
  read carefully.
- More boilerplate for a very small endpoint.
- The project depends on the framework's release cycle. Major upgrades (the project is on NestJS 12
  today) need to be planned and tested.

## 6. Testing strategy

| Level | Tool | What it covers | Needs a database? |
|---|---|---|---|
| Backend unit | Vitest | Services, DTOs, filters, configuration. The model is mocked. | No |
| Backend integration | Vitest, Supertest, `@nestjs/testing` | Real HTTP requests through the full app, against `gym_tracker_test` | Yes |
| Frontend unit | Vitest, jsdom, Angular testing | Pages, services, validation messages, with a mocked HTTP layer | No |
| End-to-end (browser) | Not adopted | Would test the running app in a real browser | — |

Test isolation rules are in the README: integration tests run one file at a time, and no test
writes to the development database `gym_tracker`.

## 7. Database

- **Engine:** PostgreSQL 18.7, pinned in `docker-compose.yml`.
- **Schema:** created only by migrations. `synchronize` is off.
- **Constraints in the database:** `CHECK` constraints for muscle groups and equipment, a unique
  index on `lower(name)`, and a `gen_random_uuid()` default for IDs.
- **Why the database enforces rules:** a rule in the database holds for every client, including
  scripts and future services. A check in code does not.

## 8. Roadmap

| Milestone | Status | Summary |
|---|---|---|
| M1: Project foundation and exercise library | In progress (all slices done) | Exercise catalogue, health check, Angular list and form, seed |
| M2: Workout logging | Not started | Sessions, exercises and sets |
| M3: Workout planning | Not started | Reusable plans, start a session from a plan |
| M4: Progress and analytics | Not started | Volume, personal records, weekly summary, charts |
| M5: Recovery and advanced features | Not started | Rest days, recovery view, body-weight log |
| M6: Production readiness | Not started | Authentication, container images, CI, logging, backups |

See [ROADMAP.md](../ROADMAP.md) for acceptance criteria and open decisions.
