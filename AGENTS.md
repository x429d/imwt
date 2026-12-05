# AGENTS.md — imtw

## Overview

- **Purpose:** Manifest V3 extension for Helium (Chromium) that renders inline image previews for links posted in Twitch chat.
- **Stack:** TypeScript 7.0.2, Vite 8.4.1, Biome 2.6.10, Vitest 5.1.2 + jsdom, pnpm 12.10.1.
- **Repo Map:**
  - `src/` — extension source (`core/`, `shared/`, `content/`, `popup/`)
  - `public/` — MV3 `manifest.json` and `content.css`
  - `tests/` — Vitest unit and DOM smoke tests
  - `docs/SPEC.md` — product scope, contracts, non-goals
  - `docs/ARCHITECTURE.md` — module boundaries & dependency rules
  - `docs/STATE.md` — live session memory & next action
  - `docs/knowledge/INDEX.md` — searchable per-topic knowledge base

## Commands

Run via `make` (never invent ad-hoc commands):

- Format: `make fmt`
- Lint: `make lint`
- Typecheck: `make typecheck`
- Test: `make test`
- Build: `make build`
- **Full Gate (required before commit):** `make check`

## Architecture & Boundaries

- **Allowed Dependencies:** `core/` imports nothing internal; `shared/` imports `core/`; `content/` and `popup/` import `core/` and `shared/`.
- **Forbidden Imports:** `core/` must never import DOM/browser APIs or `shared/`/`content/`/`popup/`; `content/` and `popup/` must never import each other.
- **Key Invariants:**
  - Only `https:` image URLs are accepted; DOM injection uses `createElement` only (never `innerHTML`).
  - `dist/content.js` must build as a single self-contained IIFE (no ES `import` chunks in MV3 content scripts).

## Conventions & Hard Rules

- Follow [docs/SPEC.md](docs/SPEC.md); do not add features outside active scope without updating the spec first.
- Keep functions small, cohesive, and explicit about error paths.
- Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).
- **Hard Bans:**
  - Never commit secrets, unpinned lockfile drift, or disabled lint/type checks.
  - Never mark work done without running `make check` and observing exit code `0`.

## Workflow & Memory

1. Read `docs/STATE.md` and `docs/SPEC.md` at session start; search `docs/knowledge/` via `INDEX.md` before touching unfamiliar areas.
2. Implement in vertical slices with tests.
3. Update `docs/STATE.md` and `CHANGELOG.md` (`[Unreleased]`) when completing a feature or fix.
4. **Signal-only knowledge notes:** Add or update a topic file in `docs/knowledge/` (`<= 50` lines/file) _only_ for durable, non-obvious facts—never spam trivial logs or duplicate code.
5. Record major architectural trade-offs in `docs/adr/NNNN-<slug>.md`.

## Project Skills

Invoke local skills in `.agents/skills/` when their trigger matches:

- `implement-feature` — building any new feature or behavior change
- `verify-and-commit` — running final gates, diff audit, and creating a commit
- `twitch-dom-extension` — modifying Twitch chat selectors, DOM rendering, CSP, or MV3 manifest

## Definition of Done

- [ ] Behavior matches `docs/SPEC.md` acceptance criteria
- [ ] Module boundaries in `docs/ARCHITECTURE.md` respected
- [ ] Tests cover happy path + key edge cases
- [ ] `make check` passes cleanly after the final edit
- [ ] `docs/STATE.md` and `CHANGELOG.md` updated
