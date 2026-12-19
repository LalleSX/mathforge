<img src="public/icon.svg" width="64" height="64" alt="">

# MathForge

An interactive mathematics learning platform for **Matematisk Analyse og Modellering** (MAM). It combines an interactive textbook, exercises generated from a seed with symbolic answer checking, a function lab, a formula atlas and local progress tracking.

MathForge is a static web app. There is no backend and no account: all progress stays in the browser's IndexedDB and can be exported as JSON.

The content is in Danish. Code and documentation are in English.

## Status

The first milestone is a vertical slice through **differential calculus**, a foundation topic the course builds on for Taylor polynomials and differential equations. See [ROADMAP.md](ROADMAP.md).

| Module | State |
| --- | --- |
| Oversigt (Dashboard) | Next lesson or review, an interactive tangent, and the last seven days of activity. |
| Lær (Learn) | Two interactive lessons: *Differentialkvotient og tangent* and *Regneregler for differentiation*. |
| Øv (Practice) | Four seeded generators with up to five levels, adaptive difficulty, hints, step checking and worked solutions. |
| Udforsk (Explore) | Function lab: up to five functions with parameters, tangent, secant and symbolic f′. |
| Formler (Formula Atlas) | 14 searchable, printable formulas with bookmarks. The derivative calculator at `#/formulas/calculator` explains each rule and links to practice. |
| Fremskridt (Progress) | Mastery per skill, spaced repetition, knowledge map, 30 days of study time, JSON export and reset. |
| Prøve (Exam) | Not started. It is planned and is not shown in the app. |

## Getting started

You need Node 24.12 or newer and pnpm, which Corepack provides.

```sh
corepack enable pnpm
pnpm install
pnpm dev          # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `pnpm dev` | Vite dev server with HMR. |
| `pnpm build` | Typecheck, then build the static site into `dist/`. |
| `pnpm preview` | Serve `dist/` locally. |
| `pnpm typecheck` | `tsc --noEmit`. |
| `pnpm lint` | ESLint, with zero warnings allowed. |
| `pnpm test` | Vitest unit tests (engine, generators, content integrity). Uses at most 2 workers. |
| `pnpm test:e2e` | Playwright end-to-end tests. Uses 1 worker and reuses a running `pnpm dev`. |

For a single test file, run `pnpm test src/engine/validation/answer.test.ts`.

The end-to-end tests need a Chromium. Either run `pnpm exec playwright install chromium` once, or point `PW_CHROMIUM_PATH` at an existing build. `E2E_BASE_URL` selects the dev server, which defaults to `http://localhost:5173/`.

## Deployment

`pnpm build` writes a fully static site with relative asset paths and hash routing. Serve `dist/` from any static host, including from a sub-path such as GitHub Pages. No server configuration is needed.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): structure, data flow, performance decisions.
- [docs/mathematics-engine.md](docs/mathematics-engine.md): expressions, normal forms, the equivalence policy and its limits.
- [docs/content-authoring.md](docs/content-authoring.md): writing lessons, formulas and exercise generators.
- [docs/curriculum.md](docs/curriculum.md): the curriculum and how it maps to chapters.
- [ROADMAP.md](ROADMAP.md): milestones with acceptance criteria.
- [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md): working conventions for people and coding agents.

## Copyright

Course material from other sources (slides, notes, exam sets, PDFs) is copyrighted. It must never be committed or bundled. All lessons and exercises here are original.
