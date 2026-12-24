# Content authoring

All learning content lives in `src/content` as typed TypeScript data. The schema is in `src/types/content.ts`. Content never contains React or HTML. Lessons describe *what* to show, and the app decides *how*. This keeps the content portable and testable, and ready for translation.

Write content in **Danish**, with correct terminology (see the table in [curriculum.md](curriculum.md#terminology)). Write identifiers in English.

> Never copy text, figures or exercises from course material or textbooks. Write original explanations and exercises.

## Rich text

Text fields of type `RichText` are strings with a small markup:

| Markup | Result |
| --- | --- |
| `$…$` | inline math (KaTeX) |
| `$$…$$` | display math |
| `**…**` | bold, used for terms being defined. Keep formulas outside the asterisks. |
| `*…*` | italics |

For LaTeX-heavy strings, use the `String.raw` template so backslashes and quotes stay as written:

```ts
const t = String.raw;
{ type: 'text', body: t`Hvis $f(x) = \mathrm{e}^{3x}$, er $f'(x) = 3\mathrm{e}^{3x}$.` }
```

Conventions:

- Write `\mathrm{e}` for Euler's number and `\ln` for the natural logarithm.
- Use `\,` for thin spaces and `{,}` for the decimal comma in LaTeX (`0{,}5`).
- Write intervals with a semicolon and outward brackets, `[0; 2\pi[` and `]{-\infty}; 3]`, since the comma is the decimal mark. Points keep the comma: `(2, 5)`.
- Separate the parts of a display formula with `\quad` or `\qquad`. On a narrow screen the line breaks there first, and before `\Rightarrow` and `\Leftrightarrow`. Two `aligned` blocks with `\qquad` between them stand side by side on a wide screen and below each other on a phone.
- **Semantic colours.** Wrap a mathematical object in `\htmlClass{c-…}{…}` so it has the same colour as in the plots:

  | Class | Object |
  | --- | --- |
  | `c-fn` | the function f |
  | `c-deriv` | the derivative f′ |
  | `c-tangent` | the tangent |
  | `c-secant` | the secant |
  | `c-delta` | Δx and Δy |

  Use colour sparingly and only where a widget nearby uses the same colour.

## Lessons

A lesson has two parts. The **outline** in `src/content/lessons/outlines.ts` is loaded with the app, since the course index, search and recommendations need it. The **body** is a file of its own that is fetched when the lesson is opened.

```ts
// outlines.ts
{
  id: 'derivative-concept',          // URL: #/learn/derivative-concept
  chapter: 'differential-calculus',
  title: 'Differentialkvotient og tangent',
  summary: '…',
  estimatedMinutes: 35,
  prerequisites: [],                 // lesson ids
  refresh: ['function-graphs'],      // optional: review lessons worth a look first
  objectives: [{ text: '…', skills: ['diff.concept'] }],
  sections: [{ id: 'secant', title: 'Fra sekant til tangent' }],
}

// derivative-concept.ts: blocks for every section, in the same order
export const body: LessonBody = { secant: [/* blocks */] };
```

To add a lesson, write both parts, add the body's `import()` to `lessons/index.ts` and list the id under its chapter in `courses/mam.ts`. The tests require the section ids of the two parts to match.

Section ids become deep links (`#/learn/<lesson>/<section>`) and command palette entries. Keep them short and stable.

### Blocks

| Block | Use |
| --- | --- |
| `text` | Prose paragraph. |
| `math` | Display formula on its own. |
| `definition` | A definition: title, body and an optional central formula. |
| `theorem` | A theorem, with optional `proof` lines. |
| `derivation` | A calculation shown line by line. Each line has an optional `note` that justifies the step. |
| `example` | Worked example: problem, then steps. The steps are hidden behind "Vis udregning" so the reader tries first. |
| `mistake` | A typical mistake: `wrong` and `right` as LaTeX, plus an explanation of *why* the wrong one is tempting and false. |
| `note` | `info`, `tip` or `warning` aside. Use it for notation and for connections to other subjects. |
| `predict` | Multiple-choice prediction before a widget or result. Write a Danish `spoken` label for each option containing mathematics. Options can have individual `feedback`. The answer is stored locally under the lesson and question IDs. |
| `widget` | Interactive visualisation (see below). |
| `exercise` | An embedded generated exercise with a fixed `seed`. "Ny variant" draws new seeds. |
| `connections` | Links to other lessons, chapters and formulas, each with one sentence on why it is related. |

Lessons in a chapter marked `review` in `courses/mam.ts` cover what the learner met before the course. Link to them freely, but never list one as a prerequisite of a lesson outside the review chapters: new learners are led around them.

A good section usually follows this pattern: motivate, let the reader predict, let them explore with a widget, define precisely, work an example, warn about a mistake, and end with an exercise.

### Widgets

Functions are given in the engine's plain-text syntax, never as code:

```ts
{ type: 'widget', widget: 'tangent', fn: 'x^3/4 - x + 1', x0: 1,
  view: { xMin: -3, xMax: 3, yMin: -2, yMax: 4 }, caption: '…' }
```

| Widget | Parameters | Shows |
| --- | --- | --- |
| `tangent` | `fn`, `x0`, `view?`, `showDerivative?` | f with a draggable point of tangency, its value, slope and tangent equation. |
| `difference-quotient` | `fn`, `x0`, `h`, `view?` | Secant through P and Q, Δx and Δy, an h slider, the tangent on request, and a table of h values. |
| `derivative-graph` | `fn`, `x0`, `view?` | f with tangent above f′, linked through x₀, so the sign of f′ can be read against the slope of f. |
| `complex-plane` | `mode` (`sum`, `product` or `polar`), `z`, `w?` | Draggable z and w with their sum, their product as rotation and scaling, or modulus and argument. |
| `complex-roots` | `w`, `n` | All solutions of zⁿ = w for a draggable w. |
| `taylor` | `fn`, `x0`, `n`, `maxOrder?`, `view?` | f with Tₙ and the error at a draggable x. |
| `slope-field` | `fn` (in x and y), `x0`, `y0`, `view`, `h?` | Slope field with the solution through a draggable point. With `h`, Euler's method is shown from the start. |
| `newton` | `fn`, `x0`, `view` | Newton's method one step at a time, with a table. |
| `oscillator` | `b`, `c`, `y0`, `v0` | The solution of y″ + by′ + cy = 0 next to the roots of the characteristic equation. |
| `riemann` | `fn`, `a`, `b`, `n`, `rule?` (`left`, `right`, `midpoint` or `trapezoid`), `view?` | The integral from a to b next to a sum of n strips, with a slider for n and the difference between the two. |
| `area` | `fn`, `lower?`, `a`, `b`, `view?` | The region between f and `lower` (the x-axis by default). The integral, where parts below count as negative, stands next to the area. |
| `unit-circle` | `theta` (radians) | A draggable point on the unit circle, linked to the graphs of sine and cosine. |
| `limit` | `fn`, `x0`, `view?` | f on both sides of x₀, where it need not be defined, with a table of values that closes in on x₀. |
| `transform` | `fn`, `a?`, `b?`, `c?`, `d?`, `sliders?`, `view?` | y = a·f(b(x − c)) + d next to y = f(x). `sliders` lists the parameters the reader may change, all four by default. |
| `inverse` | `fn`, `x0`, `domain?`, `view?` | f on an interval where it is one-to-one, and its inverse as the reflection in y = x, with a linked pair of points. |

`riemann`, `area`, `limit` and an `inverse` with a `domain` choose a view that fits the graph, so give `view` only to show something else. By default, `transform` shows x from −6 to 6 and y from −4 to 4, and an `inverse` without a `domain` shows both from −4 to 4. Three more things to know:

- `limit` judges the limit from computed values. A function that settles very slowly, such as 1/ln x at 0, gets the answer that the numbers cannot decide.
- `inverse` needs a `domain` when f is not one-to-one, such as [0, 3] for x².
- `unit-circle` takes an angle from −π to 2π. A multiple of 30° or 45° is shown with exact values.

The plain-text syntax supports `+ - * / ^`, implicit multiplication (`2x`, `x sin(x)`), `sqrt`, `|x|`, `sin cos tan exp ln log`, `pi` and `e`. The derivative shown in widgets is computed symbolically.

## Formulas

Formulas live in `src/content/formulas/`, one list per chapter, and are registered in `formulas/index.ts`. Every field except `id`, `title`, `group` and `latex` is optional, but a useful entry has:

- `description`: one or two sentences on what the formula says;
- `variables`: what each symbol means;
- `conditions`: when the formula holds, such as differentiability or h ≠ 0;
- `example`: one worked instance;
- `derivation`: why it holds, as `DerivationLine`s, shown on demand;
- `related`, `lessons`, `skills`: these feed the links and the practice button;
- `keywords`: synonyms and English names for search.

## Exercise generators

A generator is a pure function from `(seed, difficulty)` to an `ExerciseInstance` (`src/engine/generation/types.ts`). It lives in `src/content/exercises/` and is registered in `exercises/index.ts`. Its title, description, levels and skills are an entry in `exercises/catalog.ts`, which the generator spreads: `{ ...exerciseType('my-generator'), generate }`. The app loads the catalogue at once and the generators only with a page that has exercises. If the generator trains a skill, also add it to `practiceForSkill` in the catalogue. Give it a symbol in `src/features/practice/ExerciseSymbol.tsx`, and make sure its chapter has a test file: `<chapter id>.test.ts` with one call to `testChapter`.

```ts
export const derivativeGenerator: ExerciseGenerator = {
  id: 'derivative', title: 'Bestem den afledte funktion', description: '…',
  topic: 'differential-calculus', skills: [...], difficulties: [1, 2, 3, 4, 5],
  levels: { 1: 'Polynomier', 2: 'Standardfunktioner', /* … */ },
  generate(seed, difficulty) {
    const rng = createRng(seed);
    // build the function with Expr constructors, never by string concatenation
    // differentiate with the step trace; build hints and solution from it
  },
};
```

Rules:

1. **Use only `rng`** for randomness, so the same seed always gives the same exercise. Never use `Math.random` or `Date`.
2. **Build expressions with the constructors** (`add`, `mul`, `pow`, `sin`, …). Building them with string templates produces malformed input such as `31/x`.
3. **Choose numbers that give clean answers** at the given difficulty: small integer coefficients, and no coincidental cancellation unless that is the point.
4. **Hints are graded.** Give structure first ("the function is a product"), then the rule, then the parts. Each hint should be useful without giving the answer away.
5. **Solutions explain**, using the differentiation trace: rule, parts, part derivatives, assembly, simplification.
6. **Mistakes must really differ.** Generate the typical wrong answers with the engine's bug simulation and keep only those that `checkEquivalence` shows are different. Every mistake id needs a Danish explanation in the chapter's `*_MISTAKES` record, and the record must be listed in `mistakeRecords`. Ids are shared by all chapters, so they must be unique.
7. **The expected answer must validate itself.** For 40 seeds at every level, the tests require a symbolic proof for both the expected expression and the displayed solution parsed back from LaTeX. Each simulated mistake must be `different` and have an explanation. Include at least two hints.
8. **The question is not its own answer.** When the learner is asked to reduce or calculate an expression, set a `form`. Otherwise retyping the question is accepted, because it has the right value.
9. **Name the input in Danish.** Each entry in `answers` has a `name`, the spoken field name, and a `label`, the typeset prefix including its equals sign. Learners can paste the complete `latex` or just its right-hand side.

The label of an answer stands next to the field, also on a phone. Keep it short: `F(x) =`, not the whole integral.

An exercise can have several answers, such as quotient and remainder. Set `unordered` when they form a set, such as the roots of an equation. An answer can also state how it must be written (`form`), how many decimals a rounded number needs (`decimals`), that the prompt restricts it to x > 0 (`positive`), that it is complex (`complex`) or that any solution of a differential equation counts (`ode`). See [answer validation](mathematics-engine.md#answer-validation-validationanswerts).

Two kinds of answer have helpers of their own:

- **Antiderivatives.** `ode: antiderivativeProblem(f)` from `engine/ode/verify.ts` accepts every antiderivative with an arbitrary constant. The answer is checked by differentiating it, so its form does not matter. `antiderivativeProblem(f, { x0, y0 })` asks for the one through a point. The third argument is a number in the interval the exercise is about. An answer that is not defined there, such as ln(x − 3) for x < 3, is then sent back with a note on the domain.
- **Choices.** `buildChoice(name, options, rng)` makes a question with one right option. Use it when the answer is a judgement or something the input field cannot express, such as an interval. Options are shuffled when `rng` is passed; leave it out when their order means something. Give each wrong option the `mistake` id of the misconception behind it, and a `spoken` text if it contains mathematics. Do not use a choice where the learner could write the answer instead.

## Mock exams

A mock exam is a blueprint in `src/content/exams.ts`. It holds no exercises of its own, only the generators and levels that each question can be drawn from:

```ts
{
  id: 'short', title: 'Kort prøve', description: '…',
  parts: [{
    aids: false,                    // may the learner use formulas and tools?
    minutes: 20,
    slots: [
      [['derivative', 3], ['derivative', 4]],   // question 1: one of these two
      [['complex-equations', 1]],               // question 2: always this one
    ],
  }],
}
```

- **The set number decides everything else.** The same number gives everyone the same exam. A change to the slots, or to the generators they use, changes what every number gives. Exams that learners have already started or finished keep the exercises they were given, as long as the generators still make them.
- **A part without aids uses only exercises with exact answers.** The tests reject a level that asks for a rounded number.
- **Allow at least four minutes per question.** The tests check this too.
- Give a question several exercises to draw from when it can test the same thing in more than one way. When slots overlap, an exercise type that has already been drawn is avoided.
- The exams follow the curriculum, but their format is MathForge's own. Do not present one as the format of a real exam, and do not turn points into grades.

## Checks before committing content

```sh
pnpm test src/content         # cross-references, KaTeX rendering, generator invariants
pnpm test src/content/exercises/taylor   # only the exercises of one chapter
pnpm typecheck
```

`content.test.ts` and `exams.test.ts` verify:

- that ids are unique and every reference resolves (lessons, chapters, formulas, skills, generators);
- that every skill in an available chapter can be practised;
- that no mock exam asks for a level that does not exist, or the same question twice;
- that every widget gets usable parameters, such as a < b, x₀ inside the view and an f that is one-to-one where it is inverted;
- that every LaTeX string, in lessons, formulas and generated exercises, renders in KaTeX without errors.

Then open the lesson in `pnpm dev`. Check it in both themes and at a phone width.
