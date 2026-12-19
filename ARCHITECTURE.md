# Architecture

MathForge is a client-only React application. Mathematics, content and UI are separate layers with one-way dependencies:

```
content  ──►  engine  ◄──  features / components / app
   ▲                              │
   └──────────────────────────────┘
storage (Dexie)  ◄──  features, hooks
```

- **`src/engine`** is plain TypeScript with no React, no DOM and no storage. It is unit-tested in Node and could run in a worker. ESLint enforces this: `no-restricted-imports` forbids React, Dexie, MathLive, KaTeX, `app/` and `content/` imports inside `src/engine`.
- **`src/content`** is data: the course outline, lessons, formulas, skills and exercise generators. It may use the engine, for example to build expressions and solutions, but never UI code (also enforced by ESLint).
- **`src/features`** contains one folder per module (learn, practice, explore, formulas, progress). Each folder holds the pages and the widgets specific to it.
- **`src/components`** holds shared UI: KaTeX rendering, rich text, the MathLive input, the SVG plot kit, buttons, icons and dialog.
- **`src/storage`** holds the Dexie database and the only functions that write to it.
- **`src/app`** holds the shell, the hash router, the command palette, global shortcuts, the UI store and the Danish UI strings.

## Directory map

```
src/
  app/            Shell, router, store (Zustand), i18n, command palette, shortcuts
  components/     Tex, RichText, MathInput, plot/Plot, Button, Dialog, Icon
  features/
    learn/        LearnIndex, LessonPage, blocks, widgets/ (tangent, difference quotient, f and f′)
    practice/     PracticePage (home + session), ExerciseView, SolutionSteps
    explore/      ExplorePage (function lab)
    formulas/     FormulaAtlas, DerivativeCalculator
    progress/     Dashboard, ProgressPage, KnowledgeMap, SkillTable, ActivityChart
  engine/
    expressions/  Expr AST, exact rationals, evaluation, LaTeX output, text and LaTeX parsing, display simplifier
    validation/   normal-form zero test, equivalence, answer and derivation validation
    calculus/     symbolic differentiation with a step trace and simulated mistakes
    generation/   seeded PRNG and exercise types
    assessment/   mastery model, spaced repetition, adaptive difficulty, recommendations
    numerics/     plot sampling, difference quotients
    visualization/ viewport maths (world/screen transforms, ticks, zoom, pan)
  content/
    courses/      the course outline (chapters, roles, prerequisites)
    lessons/      lesson documents
    exercises/    generators and their Danish texts
    formulas/     formula entries
    skills.ts     the skill graph used by mastery
  storage/        db.ts (schema), progress.ts (writes, export, reset), activity.ts (calendar and active time)
  hooks/          useLiveQuery, useActiveTime, useNow, useLatexParser
  lib/            KaTeX cache, number formatting for LaTeX
  styles/         design tokens and global CSS
  types/          content schema and MathLive JSX typing
```

## Routing and loading

- The app uses hash routing (`#/learn/derivative-concept/tangent`) with no router dependency, so the static build works from any path.
- Every page is a `React.lazy` chunk.
- Expensive libraries are loaded on first use only:
  - **MathLive** (≈220 kB gzip) loads when a math input first mounts (`components/MathInput.tsx`).
  - **The Compute Engine LaTeX parser** (`@cortex-js/compute-engine/latex-syntax`, ≈175 kB gzip) loads on the first answer check or on opening Explore or the derivative calculator. MathForge uses the LaTeX → MathJSON module and performs symbolic work in its own engine.
  - **KaTeX** is in the main chunk because nearly every page renders math. Rendered strings are cached.
- A failed lazy import is not cached, so the next use retries. The UI shows a retry message instead of spinning forever.
- `optimizeDeps.include` pre-bundles the lazy libraries so the dev server does not reload on first use.

## Data flow for an exercise

1. `PracticeSession` picks a generator, a fixed or adaptive difficulty and a seed. Links with a `skill` parameter use `seedForSkill` to select an exercise tagged with that skill. The URL stores the resulting seed so a shared link reproduces the exercise.
2. `generator.generate(seed, difficulty)` returns an `ExerciseInstance`. This is pure data: prompt, expected `Expr`, LaTeX, hints, solution steps, skills and the simulated mistakes with their explanations.
3. `ExerciseView` parses the student's LaTeX with `LatexSyntax`, converts MathJSON to `Expr` with `fromMathJson`, and calls `validateAnswer`. In step mode it also calls `validateDerivation`.
4. One attempt per instance goes to `recordAttempt` on success, revealing the solution or leaving after a valid check. A correct final expression with a demonstrably invalid intermediate step stays editable. The best checked answer is kept on departure. Undetermined results stay in the history and contribute no mastery evidence.
5. Dashboard and progress views read Dexie through `useLiveQuery` and update live.

## Persistence

Dexie database `mathforge`, schema version 1:

| Table | Key | Content |
| --- | --- | --- |
| `attempts` | `++id`, indexes `at`, `generator`, `[generator+at]` | One row per exercise instance: seed, difficulty, outcome, quality, hints, retries, mistake, duration, answer. |
| `mastery` | `skillId` | Exponentially weighted score, attempt counts, Leitner box, due date. |
| `lessons` | `lessonId` | Sections seen, last section, completed. |
| `activity` | `[day+kind]` | Active milliseconds per local day and module. |
| `bookmarks` | `formulaId` | Bookmarked formulas. |
| `predictions` | `key` | Answers to "predict first" questions in lessons. |

UI preferences (theme, collapsed sidebar) live in `localStorage` under `mathforge-ui` through Zustand `persist`. An inline script in `index.html` applies the theme before first paint.

Active time counts only while the tab is visible and the user has interacted within the last 90 seconds. The clock flushes every 30 seconds, on hiding the page and on departure. The clock splits sessions at local midnight. The dashboard covers seven local calendar days, and all time totals on the progress page cover 30 days including today.

If IndexedDB is unavailable the shell warns the learner. Lessons, graphing and answer checking remain usable without persistent progress.

## Rendering and performance

- Plots are hand-written SVG (`components/plot/Plot.tsx`). There is no animation loop: a plot re-renders only when its inputs change. `samplePlot` adapts sampling to the pixel width and breaks segments at discontinuities.
- Functions are compiled once per edit (`compile`) and evaluated many times. Derivatives are symbolic, never finite differences, except where the difference quotient is the point of the lesson.
- Lesson sections count as read after six uninterrupted seconds in the visible reading area. An IntersectionObserver tracks sections and the dashboard resumes the last one read.
- Vitest runs at most two threads. Playwright runs one worker and reuses the dev server.

## Design system

Tokens are in `src/styles/index.css` (CSS variables exposed to Tailwind 4 with `@theme inline`).

- **One mathematical object, one colour.** The same colour marks the same object everywhere, in prose (`\htmlClass{c-deriv}{…}` inside KaTeX), in plots and in tables:

  | Object | Colour |
  | --- | --- |
  | f | foreground ink |
  | tangent and brand | mint |
  | f′ | amber |
  | secant | violet |
  | Δ | sky blue |

- The MathForge mark and favicon share `public/icon.svg`. The in-app `<use>` inherits the ink and tangent colours. Standalone SVG colours follow the browser colour scheme.
- Dark mode uses true black (#000) for OLED screens, with panels in blue-black. Light mode is a full palette, not an inversion.
- Fonts: Literata (serif) for reading text and Geist for UI. Monospace appears only in keyboard hints.
- The root font size scales at 1800, 2400 and 3200 px widths for 4K screens.
- Keyboard:

  | Keys | Action |
  | --- | --- |
  | Ctrl/⌘ K | Command palette |
  | Ctrl/⌘ B | Sidebar |
  | `g` + letter | Navigate |
  | `?` | Shortcut list |
  | H / S / N | Practice: hint, solution, new exercise |
  | `/` | Formula search |

  Plot handles are ARIA sliders that respond to arrow keys.

## Dependencies and why

| Package | Purpose | Notes |
| --- | --- | --- |
| react, react-dom | UI | |
| zustand | UI preferences | Tiny; only for cross-page UI state. |
| dexie | IndexedDB | Live queries for progress. |
| katex | Math rendering | Fast and synchronous; output is cached. |
| mathlive | Math input | Lazy. |
| @cortex-js/compute-engine | LaTeX → MathJSON | Only the `latex-syntax` subpath is used. |
| tailwindcss | Styling | CSS-first configuration. |
| @fontsource-variable/* | Self-hosted fonts | No external requests. |

JSXGraph is **deliberately not installed**. The milestone's plots are function graphs with draggable points, which about 300 lines of SVG handle with full control over colour, accessibility and rendering cost. JSXGraph should be added later only if Explore needs geometric constructions (complex-plane geometry, phase portraits with many constraints). It should then be lazy-loaded.
