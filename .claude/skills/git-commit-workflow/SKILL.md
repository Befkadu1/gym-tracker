---
name: git-commit-workflow
description: How to commit and prepare GitHub changes for the gym-tracker repo using Conventional Commits 1.0.0. Use whenever the user asks to commit, stage, amend, or prepare a pull request.
---

# Git commit workflow (gym-tracker)

Follow this every time the user asks for a commit. Commit only when asked; never push unless the user asks for that too.

## 1. Inspect before staging

- Run `git status --short` and `git diff --stat`.
- Never stage or commit: `.env` (only `.env.example` is tracked), `node_modules/`, `dist/`, or editor/OS files. The root `.gitignore` covers them, but check anyway.
- Leave out files that are not part of the current work (for example, editor or tool folders). Ask the user if unsure, and do not delete them.
- Run the relevant checks first. For backend changes: `npm test` and `npm run test:integration` in `backend/`, plus `npm run build`. Only commit when they pass, or say clearly which ones failed.

## 2. Split the work into logical commits

- One commit per logical change, ordered so each commit makes sense on its own: config and tooling first, then infrastructure, then features, then docs.
- Stage by explicit path (`git add <path>`), never `git add .` or `-A`.
- If a feature cannot be split without writing throwaway intermediate code, keep it as one commit and say so in the body.

## 3. Message format: Conventional Commits 1.0.0

```
<type>[optional scope]: <short imperative summary>

<optional body: what and why, wrapped at ~72 columns>

<optional footers>
```

- **Types used here:** `feat` (new behaviour), `fix` (bug fix), `chore` (tooling, config, dependencies), `docs` (documentation only), `test` (tests only), `refactor` (no behaviour change), `build` (build system), `ci` (CI config).
- **Scope rule:** name the feature or module the change belongs to (`exercises`, `health`, `config`, `database`). Use an area name (`db`, `backend`, `frontend`) only for infrastructure, tooling or changes that span several features. Never use file names as scopes. Omit the scope when a change is truly project-wide (for example `docs`).
- Examples: `feat(exercises): add create and list endpoints`, `feat(health): report database status`, `chore(db): add PostgreSQL 18 Compose setup`.
- Summary: lowercase after the colon, imperative mood ("add", not "added"), no trailing period, about 72 characters or fewer.
- Breaking changes: add `!` after the type or scope (for example `feat(api)!:`) and a `BREAKING CHANGE: <what breaks>` footer.
- Footers: always end with the attribution line from the current system reminder (for example `Co-Authored-By: ...`). Use the attribution the reminder gives, not one from memory.

Example:

```
feat(backend): add NestJS API with validated config and health check

- Validate environment variables at startup and report every problem at once
- Add GET /health: 200 when the database is up, 503 when it is down

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```

## 4. Commit safely

- Use a heredoc so quotes and newlines survive:
  ```bash
  git commit -F - <<'EOF'
  type(scope): summary

  body

  Co-Authored-By: ...
  EOF
  ```
- Author identity: if `git config user.name` is not set, use the author of the repo's existing commits (`git log -1 --format='%an <%ae>'`). Pass it per command with `-c user.name=... -c user.email=...`. Do not write it to the global or repo Git config without asking.
- Never use `--no-verify`, `--amend` on a pushed commit, `reset --hard`, or force-push unless the user explicitly asks.

## 5. Verify after committing

- `git log --oneline -n <count>` shows the new messages in the right order.
- `git ls-files | grep -E '(^|/)\.env$|node_modules/|/dist/'` must print nothing.
- `git status --short` should show only files the user chose to leave out.

## 6. Pull requests

- Title: the same Conventional Commit style as the main commit.
- Body: summary, test results (unit and integration counts), and how to verify.
- End the description with the footer `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- Create PRs only when the user asks.
