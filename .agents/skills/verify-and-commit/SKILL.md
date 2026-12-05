---

name: verify-and-commit
description: "Run all quality gates, audit diff against architecture rules, and commit with Conventional Commits."
---

# Verify and Commit

## Trigger

Use when work is ready to be verified and committed to git.

## Steps

1. Run `make check` and confirm exit code `0` (Biome CI, `tsc --noEmit`, Vitest, Vite build).
2. Inspect `git status` and `git diff` against module boundaries in `AGENTS.md` and `docs/ARCHITECTURE.md`.
3. Verify `dist/content.js` remains an IIFE with no `import` statements and `dist/content.css` exists.
4. Stage intended files and commit using Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`).

## Verification Checklist

- [ ] No untracked build artifacts or secrets staged
- [ ] `make check` passes with exit code `0`
- [ ] Commit message follows Conventional Commits
