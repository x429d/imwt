---

name: implement-feature
description: "Implement a new feature or behavior change in imtw safely and cleanly."
---

# Implement Feature

## Trigger

Use when building any new feature, URL resolver, or UI setting in `imtw`.

## Steps

1. Read `docs/STATE.md`, `docs/SPEC.md`, and relevant notes via `docs/knowledge/INDEX.md`.
2. Confirm module boundaries in `docs/ARCHITECTURE.md` (`core/` stays pure TS with zero DOM/`chrome.*` imports).
3. Write or update tests in `tests/` alongside the implementation (`src/core/`, `src/content/`, `src/popup/`).
4. Run `make check` and fix all formatting, lint, type, test, or build errors.
5. Update `docs/STATE.md`, `CHANGELOG.md` (`[Unreleased]`), and `docs/knowledge/` (only if a non-obvious trap emerged).

## Verification Checklist

- [ ] Behavior matches `docs/SPEC.md`
- [ ] `make check` passes with exit code `0`
- [ ] `docs/STATE.md` and `CHANGELOG.md` updated
