# Notes for coding agents

Read [ARCHITECTURE.md](ARCHITECTURE.md) and [CONTRIBUTING.md](CONTRIBUTING.md) first. This file adds what an automated contributor most often gets wrong in this repository.

## Resource limits

This project is developed on a modest machine. Keep it cheap:

- Run **targeted** tests (`pnpm test <file>`), not the full suite after every edit. Vitest is capped at 2 workers and Playwright at 1. Do not raise these limits.
- Do not run `pnpm build` repeatedly. `pnpm typecheck` catches type errors. Build only to check bundling or before finishing.
- Start at most **one** dev server. Vite refuses a second one for the same project, and `pnpm test:e2e` reuses the running one (set `E2E_BASE_URL` if it is not on port 5173). Stop servers you started when you are done.
- Do not add file watchers, background daemons, Docker, a backend or native dependencies.
- If `tsc` reports errors that do not match the code, delete `node_modules/.cache/tsbuildinfo`.

## Correctness rules that must not be relaxed

- `isIdenticallyZero` returning `unknown` is **not** "different". An answer is `incorrect` only with a counterexample from `sampleCompare`.
- Numerical agreement is `correct-unverified`, never `correct`.
- `simplify` is for display. Never compare `simplify(a)` with `simplify(b)` to decide equality.
- Generators must be deterministic in `(seed, difficulty)`. Use only the provided `rng`.

## Content rules

- Danish text, English identifiers. Use correct Danish mathematical terminology (see `docs/curriculum.md`).
- No text, figures or exercises copied from course material or textbooks. Never add PDFs.
- No fake data, placeholder lessons or buttons without a function. Planned chapters stay `status: 'planned'` with no lessons.
- After changing content, run `pnpm test src/content`. It renders every LaTeX string with KaTeX.

## Shell commands

Nobody can answer a prompt while you work. A command that asks a question waits until its time limit, or skips the work without an error.

- `cp` and `mv` may be aliases that ask before they overwrite. Write `command cp -f` and `command mv -f`.
- Give a long script its own limit, such as `timeout 60`, so that one that hangs costs a minute.

## Verifying UI changes

Check visible changes in a real browser at 390 px and ≥1280 px wide, in both themes. With no interactive browser available, Playwright's Chromium can take screenshots against the dev server. Interactions with MathLive need human-like typing: focus the field first, and type with a small delay.

## Git

- Commit only when asked. Use small commits with clear messages.
- Never push without explicit permission.
- Never commit `.env` files, credentials or course material.
