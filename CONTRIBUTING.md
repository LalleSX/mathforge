# Contributing

## Setup

```sh
corepack enable pnpm
pnpm install
pnpm dev
```

Node 24.12+ is required. No backend, Docker or native toolchain is needed.

## Workflow

1. Work in small, focused changes: one feature, fix or content unit per commit.
2. Run the narrowest check that covers your change while you work:
   - `pnpm test src/engine/validation` for one area, or `pnpm test path/to/file.test.ts`;
   - `pnpm typecheck` and `pnpm lint`.
3. Before opening a pull request, run `pnpm check` (lint, unit tests, build) and `pnpm test:e2e`.
4. If you changed something visible, look at it in the browser at a phone width and a desktop width, in both themes.
5. Keep documentation in sync. A change to the engine's guarantees updates `docs/mathematics-engine.md`. A change to the content schema updates `docs/content-authoring.md`. A finished roadmap item is ticked in `ROADMAP.md`.

## Code conventions

- TypeScript strict mode, with `noUncheckedIndexedAccess`. Avoid `any` and avoid non-null assertions where a real check is cheap.
- `src/engine` must not import React, the DOM, storage or content. ESLint enforces this.
- `src/content` is data and may not import UI code.
- Imports use the `@/` alias and explicit `.ts`/`.tsx` extensions. Type-only imports use `import type`.
- Components are function components with named exports. Pages are lazy-loaded.
- Only `src/storage/progress.ts` writes to the database.
- No new dependency without a reason recorded in ARCHITECTURE.md. Prefer a few dozen lines of our own code to a large library.
- UI strings in Danish go in `src/app/i18n.ts` when they are shared, or with the feature when they are specific to it. Identifiers and comments are in English.

## Mathematical correctness

- Never mark an answer as wrong without a counterexample. Never mark one as proved correct without a symbolic proof. See [docs/mathematics-engine.md](docs/mathematics-engine.md).
- Every new rewrite rule in the normal form needs a test that it proves what it should, and a test that it does not prove a nearby non-identity.
- Every generator must pass the generator invariants (see [docs/content-authoring.md](docs/content-authoring.md#exercise-generators)).

## Design conventions

- One mathematical object, one colour. Use the semantic tokens (`--mf-fn`, `--mf-deriv`, `--mf-tangent`, `--mf-secant`, `--mf-delta`), never ad-hoc colours.
- Dense, typographic layouts. Use rules and spacing instead of card grids. No gradients, and no motion that is not a response to the user.
- Every interactive element must be keyboard operable and have an accessible name. Plots have text alternatives.
- No placeholder features. Something that does not work yet is not shown, or is clearly marked as planned.

## Copyright

Do not commit course material: PDFs, slides, exam sets, or text copied from them. Write original explanations and exercises.
