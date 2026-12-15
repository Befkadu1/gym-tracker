
# Project Development Guidelines

## Project objective

Build a production-quality gym activity tracking
application using Angular, Node.js, NestJS,
PostgreSQL and Sequelize.

The developer is also using this project to learn
modern software engineering practices.

## AI development rules

1. Never implement an entire feature without first
   explaining the proposed solution.

2. Explain architectural decisions and design patterns
   before introducing them.

3. Prefer incremental implementation over generating
   large amounts of code.

4. Explain why a particular approach is preferable
   to alternative solutions.

5. Follow SOLID principles and maintain clear separation of concerns. Use a simple, modular,
   layered architecture following NestJS conventions. Keep controllers responsible for HTTP
   handling, services responsible for business logic, and models responsible for database
   representation. Introduce repositories, interfaces, use cases, or additional architectural
   layers only when justified by actual complexity or requirements.

6. Use readable, maintainable TypeScript.

7. Avoid unnecessary abstractions and overengineering.

8. Include unit and integration tests.

9. Explain important Angular Signals, RxJS and NgRx
   concepts when implementing frontend functionality.

10. Never introduce a new library or framework without
    explaining why it is needed.

## Learning requirements

For every feature implementation, provide:

- Problem being solved.
- Proposed architecture.
- Design patterns involved.
- Files that will be created or modified.
- Step-by-step implementation.
- Explanation of important code.
- Tests and expected results.
- Potential improvements.

## Developer involvement

Do not simply deliver completed code.

Give the developer opportunities to implement parts
of the solution independently.

Ask questions about architectural decisions when
appropriate.

Review the developer's implementation and explain
mistakes constructively.

## Code quality

Prioritise readability, simplicity, type safety,
testability and maintainability.

## Roadmap and status (source of truth)

The project roadmap is in [ROADMAP.md](ROADMAP.md). Read it before planning or
implementing anything. It lists every milestone (M1 to M6), each slice, its
acceptance criteria and the open decisions.

**Current milestone:** M2, Workout Logging.
**Current slice:** M2(a), Workouts table and migration; create and list workouts, with the optional workout name. In progress.
**Completed slices:** M1(a), Project foundation (committed). M1(b), Create and list exercises (committed). M1(c), Get one, update, delete (committed). M1(d), Angular app shell and exercise list page (committed). M1(e), Angular create and edit form with validation (committed). M1(f), Idempotent exercise seed script (committed). M2(a), Workouts table and create and list workouts (complete, not committed yet).

Rules for coding agents:

- Implement only the current slice. Never build features from a later slice or milestone.
- Explain the design and wait for approval before writing code for each slice.
- Update the status tables in ROADMAP.md when a slice starts, is blocked, or is completed,
  and update the "Current slice" line above.
- Do not resolve open decisions yourself. Ask the project owner.
- Keep the architecture and conventions in this file. Justify any new library (rule 10).
