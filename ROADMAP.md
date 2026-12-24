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
- [x] Formula atlas: search, bookmarks, print, derivative calculator.
- [x] Persistent progress in IndexedDB: attempts, mastery, spaced repetition, lesson progress, active time. Export to JSON, import and reset.
- [x] Unit tests cover the engine, generators, content rendering and activity clock. Browser tests cover lessons, navigation, practice, graph controls, local data and the calculator.
- [x] Responsive layout checked at 390 px and 1440 px, in both themes. The root size scales for 4K screens.

Known gap carried forward:

- The main chunk (≈237 kB gzip) includes KaTeX and the whole formula collection. Lesson texts are loaded per lesson, and the exercise generators (≈131 kB) with the first page that needs them.

## M2: Complex numbers (core) ✅

- [x] Engine: exact arithmetic with real and imaginary parts, polar and exponential form, `e^{iθ}`. Each part is proved with the real normal form, so no identity that fails for complex numbers is used.
- [x] Equivalence for complex-valued answers without an ordering, and a check that the answer has the requested form.
- [x] Lessons: algebraic form and the complex plane; polar form and the complex exponential; equations zⁿ = w.
- [x] Widgets: the complex plane with draggable z and w, showing the sum, and the product as rotation and scaling; the n-th roots of a draggable w.
- [x] Generators: arithmetic (3 levels), polar and exponential form (4), equations (3). Roots can be given in any order. Each has hints and recognises typical mistakes.
- [x] Formulas for the chapter in the atlas.

## M3: Polynomials (core) ✅

- [x] Engine: polynomial division, rational roots and factorisation over ℚ, complex roots of quadratics, conjugate roots.
- [x] Lessons and generators: division with remainder, the factor theorem, complex roots of real polynomials.

## M4: Taylor polynomials (core) ✅

- [x] Lessons: linearisation, Taylor polynomials, the remainder term, error estimates.
- [x] Widget: f with Tₙ, where x₀ and x are draggable, n is chosen with a slider and the error is shown. Explore can show Tₙ for the selected function.
- [x] Generators: Taylor polynomial of a given order (3 levels), estimates and error bounds (3). Answers must be polynomials.

## M5: First- and second-order ODEs (core) ✅

- [x] Engine: a proposed solution is checked by substituting it into the equation, so any correct form is accepted. Initial-value problems and missing constants are handled.
- [x] Lessons: slope fields and separable equations; linear equations; the characteristic equation; initial conditions and inhomogeneous equations.
- [x] Widgets: slope field with a solution curve through a draggable point; the roots of the characteristic equation next to the solution.
- [x] Generators for each equation type: first order (4 levels), second order (4).

## M6: Numerical methods and modelling (core) ✅

- [x] Newton's method and Euler's method, with a comparison between Euler's error and the exact solution.
- [x] Exact, rounded and numerical results as an explicit thread in the lessons. Exercises ask for both the exact and the numerical value.
- [x] Modelling lessons: cooling, mixing tanks and oscillation, with generators for each. The pendulum for small angles combines M4 and M5.
- [x] Exercises that ask which *kind* of answer is appropriate for a given question, and what a calculation has shown (3 levels).

## M7: Exam module ✅

- [x] Mock exams mirroring the real format: part 1 without aids (exact calculations), part 2 with aids. Timed, with the clock shown.
- [x] Exercises drawn from the generators with fixed seeds per exam, so an exam can be reproduced and shared.
- [x] Results feed mastery. A review shows the solution and the recognised mistake for each item.

## M8: Review material (foundation) ✅

Chapters 1–5 and 7 repeat what the core chapters take for granted. They stand after the course under *Repetition* and never hold back a core lesson.

- [x] Engine: symbolic integration with a step trace, by table, linear inner function, substitution, integration by parts and partial fractions. Every result is differentiated and compared with the integrand.
- [x] Answer validation for the new answers: sets of solutions, intervals, finished forms and antiderivatives with an arbitrary constant. Notation that can be read in two ways gets an explanation and not a guess.
- [x] 13 lessons: algebra, functions, exponentials and logarithms, trigonometry, limits and integrals. Core lessons link to the ones worth refreshing first.
- [x] Widgets: linked transformations of a graph, a function and its inverse, the unit circle with its sine curve, a limit approached from both sides, Riemann sums, and the area between graphs.
- [x] 25 generators with hints, generated solutions and recognised mistakes, and a mock exam about the prerequisites.
- [x] An integral calculator next to the derivative calculator, and the area under the graph in Explore.

## Later

- Extensions: linear algebra, functions of several variables, regression.
- An English UI, which the i18n structure already allows.
- A PWA for offline use.
- JSXGraph, lazy-loaded, if Explore needs geometric constructions.
