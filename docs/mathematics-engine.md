# Mathematics engine

`src/engine` is MathForge's own symbolic and numeric core. It has no UI dependencies and is tested in Node. This document covers what the engine guarantees and where it stops.

## Guiding rules

1. **A proof or a counterexample, nothing in between.** An answer is *correct* when its difference from the expected result reduces symbolically to zero. It is *incorrect* only when a concrete point exists where both sides are defined and clearly differ.
2. **Numerical sampling never proves equivalence.** If no symbolic proof is found but every sample agrees, the answer is accepted as `correct-unverified`, and the UI says the check was numerical.
3. **Unsupported does not mean wrong.** When the engine can neither prove nor refute, the status is `undetermined`. It is never counted as a mistake.
4. **Exact arithmetic first.** Numbers are rationals with `bigint` numerator and denominator. Decimals typed by the learner are kept exactly (`0.1` = 1/10) but are marked `approx`, so "exact answer required" can be enforced.

## Expressions (`expressions/`)

`Expr` is a small immutable AST:

| Kind | Meaning |
| --- | --- |
| `num` | Exact rational. A decimal literal records `approx: true` and the written `decimalPlaces` before reduction. |
| `const` | `pi`, `e`. |
| `sym` | Variables and parameters. |
| `add`, `mul` | n-ary. |
| `pow` | Base and exponent. |
| `fn` | `sin`, `cos`, `tan`, `exp`, `ln`, `log10`, `abs`, `arcsin`, `arccos`, `arctan`. There is no `sqrt` node; roots are powers. |

Normal conventions:

- Subtraction is `a + (−1)·b`, and division is `a · b^(−1)`.
- Roots are rational powers: `√u = u^(1/2)` and `∛u = u^(1/3)`.
- `e^u` is `fn exp`. The constant `e` appears on its own only when it is used as a number.

### Real powers

For a negative base, reduce the rational exponent `p/q` first. Odd denominators give the real root. The numerator decides the sign, so `(−8)^(1/3) = −2` and `(−8)^(2/3) = 4`. Even denominators give no real value. The evaluator and the plot compiler recover fractions from exact arithmetic in the expression tree. A nearby decimal does not establish an odd denominator. Zero raised to zero or to a negative exponent is undefined.

### Parsing

- **LaTeX** from MathLive goes through `@cortex-js/compute-engine/latex-syntax` (raw MathJSON, no canonicalisation), then `fromMathJson`, which knows our conventions. For example, `\log` is base 10 and `e`/`\mathrm{e}` is Euler's number.
- Danish decimal commas (`0{,}5`) are normalised first.
- The parser accepts familiar answer labels such as `f'(x) = …` or `y = …`. Practice additionally recognises the exact prefix shown by the current exercise, including labels like `f'(−2) = …`. An unrelated equation such as `x + y = …` is rejected.
- Unknown functions and symbols give specific error codes, which the UI turns into Danish messages.
- **Text** (`parseText`, the `m` template tag) is a small ASCII parser for content and tests. It supports implicit multiplication, `|x|`, `sqrt` and `pi`.

### Output

- `toLatex` prints with the conventions of Danish textbooks: decimal comma, `\mathrm{e}`, fractions for negative powers, `\sin^{2}(x)`.
- `simplify` is a **display** simplifier. It folds constants, collects like terms, merges equal bases and evaluates exact trigonometric values. It is not a canonical form and must never be used to decide equality.

## Zero testing by normal forms (`validation/normalForm.ts`)

`isIdenticallyZero(e, vars)` maps `e` to a rational function N/D whose numerator and denominator are polynomials over ℚ in *atoms*:

| Atom | Example |
| --- | --- |
| variables and parameters | `x`, `a` |
| π | |
| prime radicals | `#2` for √2, exponents kept in [0, 1) |
| exponentials of a monomial argument | `exp:x`, with `e^(a+b) = e^a·e^b` |
| logarithms | `ln:x`, `ln#3`; `ln(c·u) = ln c + ln u` for c > 0 |
| sine and cosine of a base angle | chosen by a gcd pre-scan, so `sin 2x` expands in terms of `sin x`, `cos x` |
| absolute values | `|u|` |
| opaque roots of non-monomial bases | `(x²+1)^(1/2)` |

During reduction:

- negative exponents are cleared;
- `sin² → 1 − cos²`;
- `|u|² → u²`;
- integer powers of opaque roots are expanded;
- `tan = sin/cos`;
- `a^b = e^(b·ln a)` when `a > 0`.

The result is either `{status: 'zero'}`, which is a proof, or `{status: 'unknown', reason}`. The normal form is **sound but not complete**: every rewrite holds on the common real domain, but some true identities are not recognised. Examples are inverse trigonometric identities and nested radicals such as `√(3+2√2) = 1+√2`.

## Equivalence (`validation/equivalence.ts`)

`checkEquivalence(expected, candidate)` combines the zero test with numerical sampling:

| Verdict | When |
| --- | --- |
| `equivalent` | Normal form of the difference is zero. |
| `different` | A sample point where both sides are defined and the relative difference exceeds 10⁻³, or two points above 10⁻⁷. Comes with a counterexample `{at, expected, actual}`. |
| `numerically-equivalent` | No proof, but every one of at least 4 shared points agrees to 10⁻⁹. |
| `undetermined` | Fewer than 4 shared points, or only marginal disagreement. |

The 24 sample points are fixed, irregular values that avoid integers, simple fractions and multiples of π. This keeps results deterministic and makes accidental agreement unlikely. Constants need one comparison. For functions the checker also probes 0, ±1 and ±2 solely to detect differences in domain. These extra probes never supply evidence of equality or inequality.

**Domain differences** are reported separately as `candidateUndefinedAt` and `candidateDefinedOutsideAt`. For example, `x²/x` versus `x` is mathematically the same rule on the common domain, but the answer adds an excluded point. The UI shows a note and does not mark the answer wrong.

## Answer validation (`validation/answer.ts`)

`validateAnswer(spec, candidate)` returns:

| Status | Meaning |
| --- | --- |
| `correct` | Proved equivalent. |
| `correct-unverified` | Numerically equivalent, or a decimal answer that matches to the precision written when an exact answer is not required. |
| `approximate` | A matching decimal answer when `exact: true`. The feedback prompts the learner to write the exact answer. |
| `incorrect` | A counterexample. If the answer equals one of the exercise's simulated mistakes, its `mistakeId` is attached. |
| `undetermined` | Neither proof nor counterexample. |

A rounded literal has a tolerance of half a unit in the last written place. For example, `7.2` allows 0.05, while `7.20` allows 0.005. For a single decimal coefficient multiplied by exact factors, the tolerance scales with the absolute value of those factors at each shared sample point. Decimals inside other expressions get the usual equivalence check.

`validateDerivation(spec, lines)` checks a chain of intermediate steps. The first line is compared with the expected result and each later line with the one before. The first line with a counterexample is flagged (`firstInvalid`). A step the engine cannot judge is not flagged.

## Differentiation (`calculus/differentiate.ts`)

`differentiate(e, x)` returns the derivative together with a step trace (`DiffStep`: rule, parts, part derivatives, children). Exercises use the trace for hints, solutions and the rules each exercise exercises.

Rule selection follows the way students are taught:

- constant factor and linearity first;
- products with a factor whose integer exponent is negative use the quotient rule;
- composite functions use the chain rule with an explicit inner function.

The same function can apply a **bug** (`BugId`), such as forgetting the inner derivative or swapping the sign in the quotient rule. Generators use these to produce the wrong answers that typical mistakes lead to. A mistake is kept only if `checkEquivalence` shows it really differs from the correct derivative.

## Exercise generation (`generation/`)

- `createRng(seed)` is sfc32 seeded through splitmix32, so a `(generator, difficulty, seed)` triple always produces the same exercise. The seed is in the practice URL.
- `ExerciseInstance` is plain data, so generators live in `src/content/exercises` and can be tested without a browser.

## Assessment (`assessment/`)

- **Attempt quality** is a value from 0 to 1:

  | Outcome | Quality |
  | --- | --- |
  | correct | 1 − 0.4 × (share of hints used) − 0.25 per wrong check before it, at least 0.3 |
  | approximate (decimal where exact was asked) | 0.5, minus half the hint penalty |
  | incorrect or solution revealed | 0 |
  | undetermined | no evidence; mastery is unchanged |

- **Mastery** per skill is an exponentially weighted score (α = 0.3; the first attempt counts at 60 %) plus a Leitner box from 1 to 5. Review intervals are 1, 2, 4, 8 and 16 days. Quality ≥ 0.8 moves the skill up one box, quality < 0.5 sends it back to box 1, and anything in between keeps it in place.
- **Levels**:

  | Level | Condition |
  | --- | --- |
  | `new` | No attempts. |
  | `learning` | Score below 0.45. |
  | `practised` | Score ≥ 0.45. |
  | `secure` | Score ≥ 0.75, at least 5 attempts and box ≥ 3. |

- **Adaptive difficulty** looks at the last 4 attempts at the current level. It moves up after 3 strong ones (quality ≥ 0.8, including the latest) and down after 2 failures (quality < 0.5, including the latest).
- **Recommendations** are a pure function over local data, in this order: due reviews, the lesson in progress, the next lesson whose prerequisites are complete, the weakest practised skill, then taught but unpractised skills.

## Numerics and visualisation

- `samplePlot` samples a compiled function across the pixel width. It splits the curve where the function is undefined and where a jump is detected (checked against the midpoint), so `1/x` and `tan x` do not get false vertical lines.
- Plots restrict the derivative to points where the original function evaluates to a finite real value. For example, the graph of the derivative of `ln(x)` has no branch at negative x.
- The viewport helpers reject intervals too narrow for distinct tick labels. Equal scaling uses the dimensions of the rendered SVG. Moving a selected point outside the current view offers a way to include it without changing its coordinates.

## Known limits

- Exercises use one real variable. Explore additionally accepts the parameters `a`, `b` and `c` with values from the sliders.
- Symbolic expansion has limits on polynomial size, exponents and coefficient growth. Reaching a limit returns `unknown`, and the usual numerical comparison still runs. The display simplifier leaves large powers symbolic.
- No complex numbers yet. These are needed for the core chapter on complex numbers, see the roadmap.
- The normal form is incomplete for inverse trigonometric functions, nested radicals and `ln` of non-monomial products. These cases fall back to numerical evidence.
- `simplify` is for display only, and its output is not always the shortest form.

## Tests

| File | Covers |
| --- | --- |
| `validation/normalForm.test.ts` | Identities that must reduce to zero, and non-identities that must not. |
| `expressions/evaluate.test.ts` | Consistent real powers in input, derivatives and plotted functions. |
| `expressions/rational.test.ts` | Exact decimal input, integer roots and expansion limits. |
| `visualization/viewport.test.ts` | Finite ticks, zoom bounds and equal scale. |
| `calculus/differentiate.test.ts` | Textbook derivatives proved symbolically, agreement with central differences, traces, LaTeX output, mistakes that really differ. |
| `validation/answer.test.ts` | LaTeX input as MathLive produces it, decimals, error codes, every status, derivations. |
| `assessment/assessment.test.ts` | Mastery, intervals, adaptivity, recommendations. |
| `content/exercises/derivatives.test.ts` | Skill links, determinism, self-validation, parsing displayed solutions, simulated mistakes and variety over 40 seeds at every level. |
| `content/content.test.ts` | Cross-references, and that every lesson, formula and generated text renders in KaTeX. |
