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
| `**…**` | bold, used for terms being defined |
| `*…*` | italics |

For LaTeX-heavy strings, use the `String.raw` template so backslashes and quotes stay as written:

```ts
const t = String.raw;
{ type: 'text', body: t`Hvis $f(x) = \mathrm{e}^{3x}$, er $f'(x) = 3\mathrm{e}^{3x}$.` }
```

Conventions:

- Write `\mathrm{e}` for Euler's number and `\ln` for the natural logarithm.
- Use `\,` for thin spaces and `{,}` for the decimal comma in LaTeX (`0{,}5`).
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

Each lesson is one file in `src/content/lessons/` and is registered in `src/content/index.ts` (`lessons`) and in its chapter's `lessons` list in `courses/mam.ts`.

```ts
export const derivativeConcept: Lesson = {
  id: 'derivative-concept',          // URL: #/learn/derivative-concept
  chapter: 'differential-calculus',
  title: 'Differentialkvotient og tangent',
  summary: '…',
  estimatedMinutes: 35,
  prerequisites: [],                 // lesson ids
  objectives: [{ text: '…', skills: ['diff.concept'] }],
  sections: [{ id: 'secant', title: 'Fra sekant til tangent', blocks: [/* … */] }],
};
```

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

The plain-text syntax supports `+ - * / ^`, implicit multiplication (`2x`, `x sin(x)`), `sqrt`, `|x|`, `sin cos tan exp ln log`, `pi` and `e`. The derivative shown in widgets is computed symbolically.

## Formulas

Formulas live in `src/content/formulas/*.ts` and are registered in `src/content/index.ts`. Every field except `id`, `title`, `group` and `latex` is optional, but a useful entry has:

- `description`: one or two sentences on what the formula says;
- `variables`: what each symbol means;
- `conditions`: when the formula holds, such as differentiability or h ≠ 0;
- `example`: one worked instance;
- `derivation`: why it holds, as `DerivationLine`s, shown on demand;
- `related`, `lessons`, `skills`: these feed the links and the practice button;
- `keywords`: synonyms and English names for search.

## Exercise generators

A generator is a pure function from `(seed, difficulty)` to an `ExerciseInstance` (`src/engine/generation/types.ts`). It lives in `src/content/exercises/` and is registered in `exercises/index.ts`. If it trains a skill, also add it to `practiceForSkill`.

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
6. **Mistakes must really differ.** Generate the typical wrong answers with the engine's bug simulation and keep only those that `checkEquivalence` shows are different. Every mistake id needs a Danish explanation in `MISTAKE_TEXT`.
7. **The expected answer must validate itself.** For 40 seeds at every level, the tests require a symbolic proof for both the expected expression and the displayed solution parsed back from LaTeX. Each simulated mistake must be `different` and have an explanation. Include at least two hints.
8. **Name the input in Danish.** Use `answerName` for the spoken field name and `answerLabel` for the typeset prefix, including its equals sign. Learners can paste the complete `answerLatex` or just its right-hand side.

## Checks before committing content

```sh
pnpm test src/content         # cross-references, KaTeX rendering, generator invariants
pnpm typecheck
```

`content.test.ts` verifies:

- that ids are unique and every reference resolves (lessons, chapters, formulas, skills, generators);
- that every LaTeX string, in lessons, formulas and generated exercises, renders in KaTeX without errors.

Then open the lesson in `pnpm dev`. Check it in both themes and at a phone width.
