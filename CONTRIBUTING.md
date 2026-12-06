# Contributing to imtw

Thank you for your interest in contributing to **imtw**!

## Setup

- **Node.js:** 24+ (or 22+)
- **pnpm:** 12.10.1 (`corepack enable` or `npm i -g pnpm@12.10.1`)

```bash
pnpm install --frozen-lockfile
make check
```

## Architecture & Rules

Please follow the module boundaries in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and product scope in [docs/SPEC.md](docs/SPEC.md):

- `src/core/` must remain pure TypeScript with **no** DOM or `chrome.*` imports.
- `src/content/` and `src/popup/` may import from `core/` and `shared/`, never from each other.
- Only `https:` image URLs are accepted; DOM injection must use `document.createElement` (never `innerHTML`).
- `dist/content.js` must build as a single self-contained IIFE.

## Pull Requests

1. Create a branch from `main`.
2. Add or update unit/DOM tests in `tests/` for your changes.
3. Update `CHANGELOG.md` under `[Unreleased]` for user-facing changes.
4. Ensure `make check` passes with exit code `0` before pushing.
5. Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).
