# Roadmap

Milestones are ordered by the curriculum (see [docs/curriculum.md](docs/curriculum.md)). Each milestone is a vertical slice: content, engine support, exercises, tests and UI, shipped together. A milestone is done only when every acceptance criterion holds and `pnpm check` and `pnpm test:e2e` pass.

## M1: Differential calculus vertical slice ✅

The foundation topic that the core chapters build on, and the proof that the architecture works.

Acceptance criteria:

- [x] App shell with collapsible sidebar, mobile tab bar, command palette (Ctrl K), keyboard shortcuts, dark and light themes.
- [x] Dashboard with recommendations, skill mastery, activity and lesson progress from local data. New learners can start a lesson or try the interactive tangent.
- [x] Two lessons: *Differentialkvotient og tangent* and *Regneregler for differentiation*. They contain predict-first questions, worked examples, typical mistakes and embedded exercises.
- [x] Graph with a draggable, keyboard-operable point of tangency.
- [x] Difference-quotient widget with h slider, Δx and Δy, and a table of h → 0.
- [x] Reproducible exercises for derivatives (5 levels), derivatives at a point (5), tangent lines (4) and difference quotients (3). Skill links choose an exercise that uses the requested rule.
- [x] Math input with MathLive, Danish decimal comma, Enter to check.
- [x] Symbolic validation: proof by normal form, counterexamples for wrong answers, numerical agreement reported as such, domain notes.
- [x] Step-by-step solutions generated from the differentiation trace, and checking of the student's own intermediate steps.
- [x] Graded hints, and recognition of nine typical differentiation mistakes with explanations.
- [x] Formula atlas: 14 formulas, search, bookmarks, print, derivative calculator.
- [x] Persistent progress in IndexedDB: attempts, mastery, spaced repetition, lesson progress, active time. Export to JSON and reset.
- [x] Unit tests cover the engine, generators, content rendering and activity clock. Browser tests cover lessons, navigation, practice, graph controls, local data and the calculator.
- [x] Responsive layout checked at 390 px and 1440 px, in both themes. The root size scales for 4K screens.

Known gaps carried forward:

- The main chunk (≈214 kB gzip) includes KaTeX and the current content. Split content per chapter once there are more chapters.
- The approximation lesson (linearisation, differentials) is a formula only, with no lesson yet.

## M2: Complex numbers (core)

- [ ] Engine: complex arithmetic (exact Gaussian rationals and radicals), polar and exponential form, `e^{iθ}`, and normal-form support for `i` with i² = −1.
- [ ] Equivalence for complex-valued answers, with a sampling policy that works without an ordering.
- [ ] Lessons: algebraic form; the complex plane; polar form and the complex exponential; equations zⁿ = w.
- [ ] Widget: the complex plane with draggable z and w, showing sum, product as rotation and scaling, and the n-th roots.
- [ ] Generators: arithmetic, conversion between forms, roots of zⁿ = w. Each has hints and a list of typical mistakes.
- [ ] Formulas for the chapter in the atlas.

## M3: Polynomials (core)

- [ ] Engine: polynomial division, factorisation over ℚ, roots of second-degree polynomials with complex roots, conjugate roots.
- [ ] Lessons and generators: division, the factor theorem, complex roots of real polynomials.

## M4: Taylor polynomials (core)

- [ ] Lessons: linearisation (building on M1), Taylor polynomials, the remainder term, simple error estimates.
- [ ] Widget: f with Tₙ, where n and x₀ are draggable and the error is shown.
- [ ] Generators: Taylor polynomial of a given order, error estimates. Answers that are polynomials in (x − x₀) must be validated as polynomials.

## M5: First- and second-order ODEs (core)

- [ ] Engine: checking a proposed solution by substituting it into the equation, so any correct form is accepted. Initial-value problems.
- [ ] Lessons: separable and linear first-order equations; second-order equations with constant coefficients, using the characteristic equation and complex roots from M2.
- [ ] Widget: slope field with solution curves through draggable initial points.
- [ ] Generators for each equation type.

## M6: Numerical methods and modelling (core)

- [ ] Euler's method and its error compared with exact solutions; Newton's method.
- [ ] Exact vs approximate vs numerical as an explicit thread, with exercises that ask which kind of answer is appropriate.
- [ ] Modelling case studies (growth, cooling, oscillation) that combine M4 and M5.

## M7: Exam module

Only after M2 to M5 provide enough exercise types.

- [ ] Mock exams mirroring the real format: part 1 without aids (exact calculations), part 2 with aids. Timed, with the clock shown.
- [ ] Exercises drawn from the generators with fixed seeds per exam, so an exam can be reproduced and shared.
- [ ] Results feed mastery. A review shows the solution and the recognised mistake for each item.

## Later

- Foundation chapters 1–5 and 7 as review material.
- Extensions: linear algebra, functions of several variables, regression.
- An English UI, which the i18n structure already allows.
- A PWA for offline use.
- JSXGraph, lazy-loaded, if Explore needs geometric constructions.
