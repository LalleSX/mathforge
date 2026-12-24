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
| `const` | `pi`, `e`, and the imaginary unit `i` in complex answers. |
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
- Danish decimal commas (`0{,}5`) are normalised first. So is MathLive's habit of writing what follows an upright e inside the same `\mathrm`: `\mathrm{e^{x}(x+1)}` is read as `\mathrm{e}^{x}(x+1)`.
- The parser accepts familiar answer labels such as `f'(x) = …` or `y = …`. Practice additionally recognises the exact prefix shown by the current exercise, including labels like `f'(−2) = …`. An unrelated equation such as `x + y = …` is rejected.
- Unknown functions and symbols give specific error codes, which the UI turns into Danish messages.
- Notation that can be read in two ways is an error with an explanation, never a guess, so a right value is not marked wrong because of how it was written: a mixed number (`2\frac{1}{2}`, 2 + ½ or 2 · ½), `±`, `\sin^{-1} x` (arcsin x or 1/sin x), and a function without parentheses such as `\sin 2\cdot x` or `\ln x(x+1)`. A `:` is refused too, because the parser would read `1+6:2` as (1 + 6) : 2.
- A function without parentheses takes the numbers and letters right after it. Its argument ends at a multiplication sign and at the next function, so `\cos x\cdot 4` is 4 cos x (`expressions/bareArguments.ts` adds the parentheses before parsing).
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
| `approximate` | A matching decimal answer when `exact: true`, even if the decimal has the same value (7,5 for 15/2). The feedback prompts the learner to write the exact answer. |
| `incomplete` | The value is right but something is missing. `issue` says what: the requested form, a constant in a general solution, enough decimals, or a different root from one already given. |
| `incorrect` | A counterexample. If the answer equals one of the exercise's simulated mistakes, its `mistakeId` is attached. |
| `undetermined` | Neither proof nor counterexample. |

A rounded literal has a tolerance of half a unit in the last written place. For example, `7.2` allows 0.05, while `7.20` allows 0.005. For a single decimal coefficient multiplied by exact factors, the tolerance scales with the absolute value of those factors at each shared sample point. Decimals inside other expressions get the usual equivalence check.

An `AnswerSpec` can ask for more than equality:

| Field | Effect |
| --- | --- |
| `decimals` | A rounded number needs at least this many decimals. An exact answer is always accepted. |
| `form` | How the answer must be written: `rectangular`, `exponential`, `polynomial`, `factored`, `fraction` (reduced, with π in the numerator when the value has it), `expanded` (multiplied out and collected), `power` (a single power of the variable), `radical` (numbers, fractions and roots only) or `evaluated` (e, π and ln may stand, but no function value that can be worked out, such as cos π or e⁰). Checked only after the value is right. Without a form, retyping the question would count as an answer to "reduce this". |
| `positive` | The exercise says that x > 0. The sample points are then the positive ones, and a proof may substitute x = eᵘ. This makes √(x⁶) a correct way to write x³, which it is not for negative x. |
| `complex` | Compare as complex numbers. |
| `ode` | Accept any solution of a differential equation, or any antiderivative. A solution that is not defined where the exercise needs it is `undetermined`, not wrong. |

`validateAnswers(specs, candidates, unordered)` checks several answers. With `unordered`, each candidate is matched with an answer that has not been used, so roots can be given in any order but not twice.

### Complex answers (`complex/complex.ts`)

The real normal form uses rules that fail for complex numbers, such as `|u|² = u²`. An expression containing `i` is therefore split into a real and an imaginary part, using only identities that hold for all complex numbers. Each part is an ordinary real expression and is proved separately. Splitting fails with a specific reason for roots of negative numbers and for functions without complex support, and the answer is then `undetermined`.

### Differential equations (`ode/verify.ts`)

`verifySolution(problem, y)` substitutes the learner's function into the equation, using symbolic derivatives. The residual must reduce to zero for all x and all values of the constants. Otherwise a sample point where it does not is the counterexample. After that:

- with initial conditions, the values of y and y′ are checked;
- without them, the constants must be able to produce every solution. One missing constant gives `incomplete`, not `incorrect`.

Constants can have any of the usual names (`C`, `k`, `C_1`, `A`, …). Typical mistakes are recognised by comparing the answer with the simulated mistake for fixed values of the constants.

`validateDerivation(spec, lines)` checks a chain of intermediate steps. The first line is compared with the expected result and each later line with the one before. The first line with a counterexample is flagged (`firstInvalid`). A step the engine cannot judge is not flagged.

## Differentiation (`calculus/differentiate.ts`)

`differentiate(e, x)` returns the derivative together with a step trace (`DiffStep`: rule, parts, part derivatives, children). Exercises use the trace for hints, solutions and the rules each exercise exercises.

Rule selection follows the way students are taught:

- constant factor and linearity first;
- products with a factor whose integer exponent is negative use the quotient rule;
- composite functions use the chain rule with an explicit inner function.

The same function can apply a **bug** (`BugId`), such as forgetting the inner derivative or swapping the sign in the quotient rule. Generators use these to produce the wrong answers that typical mistakes lead to. A mistake is kept only if `checkEquivalence` shows it really differs from the correct derivative.

## Integration (`calculus/integrate.ts`)

`integrate(f, variable)` returns an antiderivative together with a step trace (`IntStep`), or `null`. No set of rules integrates every function, so this is a bounded search through the methods that are taught, simplest first.

**The search is never trusted.** Its result is differentiated and returned only when that gives the integrand back. `proved` is true when the normal form shows it. Otherwise the two must agree at every sample point, which is evidence and not a proof. A counterexample among the samples always discards the result. The antiderivative must also be defined where the integrand is: `1/x` gives `ln|x|`, and the bars are left out only when the argument cannot be negative. A result that divides by a constant is discarded unless that constant is certain not to be zero. In `xⁿ/n` with `n = (√2 + 1)(√2 − 1) − 1` it is zero, and neither the derivative nor the samples show it.

| Method | Examples |
| --- | --- |
| Table and linear combinations | `3x² − 5/x`, `√x`, `2^x`, `tan x`, `1/cos² x`, `1/(x² + 4)`, `1/√(9 − x²)` |
| Linear inner function | `e^(2x + 1)`, `1/(3x − 1)`, `√(2x + 1)` |
| Substitution | `x·e^(x²)`, `x/(x² + 1)`, `cos x · sin³ x`, `1/(x ln x)`, `x√(x + 1)` |
| Integration by parts | `x²·e^x`, `x·cos 2x`, `√x·ln x`, `arctan x`, `e^x·sin x` |
| Rewriting the integrand | `(x + 1)√x`, `(x² + 1)/x`, `sin² x`, `1/√(2x − x²)` |
| Division and partial fractions | `x³/(x² + 1)`, `(2x + 3)/(x² − x − 2)`, `x/(x + 1)²`, `1/(x² + 2x + 5)`. The roots of the denominator must be rational, apart from those of one quadratic factor without real roots. |

`null` means that no antiderivative was found and confirmed, not that none exists. `e^(−x²)`, `sin(x)/x` and `√(1 + x³)` have no elementary antiderivative. `1/(x² − 2)`, `√(x² + 1)`, `1/(x² + 1)²` and `sin x · cos 2x` have one, but need methods that are not supported. The depth of the search and the total size of the integrands it tries are limited, and so are the size of the numbers and the number of rational roots tried. Giving up takes milliseconds for ordinary integrands, and a few tenths of a second at worst.

`definiteIntegral(f, a, b)` gives `F(b) − F(a)` as an exact value (`calculus/exactValue.ts`). It returns `null` unless f and F are defined on the whole closed interval and `quadrature` agrees with the value. So `1/x²` from −1 to 1 gets no value, and neither does an improper integral such as `ln x` from 0 to 1.

`isDefinedOn` (`calculus/domain.ts`) shows that f and F are defined. It lists what each part must satisfy, such as a denominator that is not zero or a number under a square root that is not negative. It then shows each condition with interval arithmetic (`numerics/interval.ts`): `rangeOf` gives bounds that hold for every x in an interval, together with their rounding error. When the bounds are too wide, the interval is halved. Samples would not be enough here, because a function can have two poles, or a gap in its domain, between any two of them. `false` can also mean that the condition holds but could not be shown.

## Taylor polynomials and other algorithms

- `calculus/taylor.ts` finds exact derivatives, values and coefficients symbolically. Generators and solutions use it.
- `numerics/jet.ts` finds the same coefficients numerically by power-series arithmetic, so graphs can follow x₀ while it is dragged.
- `numerics/quadrature.ts` approximates definite integrals. `quadrature` compares a 7-point Gauss rule with a 15-point Kronrod rule and halves the interval with the largest difference until the estimated error is below 10⁻¹⁰, relative to the value when that is above 1. `converged: false` means that the function is undefined somewhere or that the estimate did not settle, as for a divergent integral. Such a value must not be shown. `riemannSum` and `riemannStrips` give the left, right, midpoint and trapezoid sums.
- `polynomials/polynomial.ts` divides, factorises and finds rational roots with exact coefficients. `polynomials/partialFractions.ts` splits a fraction of two polynomials into partial fractions.
- `numerics/newton.ts` and `numerics/ode.ts` hold Newton's method, Euler's method and a fourth-order Runge–Kutta method. Runge–Kutta draws the solution curves in the slope field.
- `numerics/quadrature.ts` integrates numerically with an error estimate, and holds the sums of strips. A divergent integral gives no value.
- `numerics/signedArea.ts` splits an interval where f − g changes sign and integrates each part. The integral is the parts above minus the parts below, and the area is their sum.
- `numerics/roundoff.ts` evaluates an expression together with a bound on the rounding error, followed through every operation. When almost equal numbers are subtracted, as in (1 − cos x)/x² near 0, a figure can leave out the digits that are only noise.

### Limits (`numerics/limit.ts`)

`approach(f, x0, side)` samples f ever closer to x₀ from one side and reports what the values do:

| Kind | When |
| --- | --- |
| `value` | The values lie closer and closer together at a steady rate. Comes with an error estimate. |
| `infinite` | They pass every bound with the same sign, and their growth does not slow down. |
| `oscillating` | They keep turning, and the swings do not become smaller. |
| `undefined` | f is not defined close to x₀ on that side. |
| `unclear` | None of these can be seen. |

This is evidence and not a proof, so figures say what the numbers suggest. A function that settles too slowly for a computer is `unclear`: 1/ln x is still −0.05 at 10⁻⁸, far from its limit 0.

## Exercise generation (`generation/`)

- `createRng(seed)` is sfc32 seeded through splitmix32, so a `(generator, difficulty, seed)` triple always produces the same exercise. The seed is in the practice URL.
- `ExerciseInstance` is plain data, so generators live in `src/content/exercises` and can be tested without a browser.

## Assessment (`assessment/`)

- **Attempt quality** is a value from 0 to 1:

  | Outcome | Quality |
  | --- | --- |
  | correct | 1 − 0.4 × (share of hints used) − 0.25 per wrong check before it, at least 0.3 |
  | approximate (decimal where exact was asked) or incomplete | 0.5, minus half the hint penalty |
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
- **Mock exams** (`exam.ts`) draw the exercises of a set from its number and mark the answers with `validateAnswers`. A question gives one point for each answer field, and half a point when the value is right but not written as asked. An answer that cannot be judged counts neither for nor against the learner. Blank questions score nothing and leave mastery unchanged.
- **Recommendations** are a pure function over local data, in this order: due reviews, the lesson in progress, the next lesson whose prerequisites are complete, the weakest practised skill, then taught but unpractised skills.

## Numerics and visualisation

- `samplePlot` samples a compiled function across the pixel width. It splits the curve where the function is undefined and where a jump is detected (checked against the midpoint), so `1/x` and `tan x` do not get false vertical lines. A curve is followed to the edge of its domain, so the graph of `√x` starts on the axis.
- `sampleRegion` outlines the region between two graphs and splits it in the same places.
- Plots restrict the derivative to points where the original function evaluates to a finite real value. For example, the graph of the derivative of `ln(x)` has no branch at negative x.
- The viewport helpers reject intervals too narrow for distinct tick labels. Equal scaling uses the dimensions of the rendered SVG. Moving a selected point outside the current view offers a way to include it without changing its coordinates.

## Known limits

- Expressions have one real variable, apart from the constants in general solutions. Explore additionally accepts the parameters `a`, `b` and `c` with values from the sliders.
- Symbolic expansion has limits on polynomial size, exponents and coefficient growth. Reaching a limit returns `unknown`, and the usual numerical comparison still runs. The display simplifier leaves large powers symbolic.
- Complex answers are constants. Functions of a complex variable are not supported.
- General solutions are checked for linear differential equations only. If a constant enters nonlinearly, the answer is `undetermined`. Particular solutions can be checked for any equation the parser can express.
- Limits are judged from samples only. There is no symbolic computation of limits.
- The normal form is incomplete for inverse trigonometric functions, nested radicals and `ln` of non-monomial products. These cases fall back to numerical evidence.
- `simplify` is for display only, and its output is not always the shortest form.

## Tests

| File | Covers |
| --- | --- |
| `validation/normalForm.test.ts` | Identities that must reduce to zero, non-identities that must not, and a numerical check of every proof among a thousand random near misses such as sin(x²) and sin²(x). |
| `expressions/evaluate.test.ts` | Consistent real powers in input, derivatives and plotted functions. |
| `expressions/rational.test.ts` | Exact decimal input, integer roots and expansion limits. |
| `expressions/latex.test.ts` | Absolute values as arguments, printed and read back. |
| `visualization/viewport.test.ts` | Finite ticks, zoom bounds, equal scale and views that fit a graph. |
| `calculus/differentiate.test.ts` | Textbook derivatives proved symbolically, agreement with central differences, traces, LaTeX output, mistakes that really differ. |
| `calculus/integrate.test.ts` | Every family of integrals proved, with each line of its trace. Random integrands against central differences, exact values against the quadrature, and integrals that must give `null`. |
| `calculus/domain.test.ts` | Intervals where a function is defined, also when a root reaches 0 at an end, and narrow gaps that samples would miss. |
| `calculus/exactValue.test.ts` | Roots, logarithms and angles in the values of definite integrals. |
| `validation/answer.test.ts` | LaTeX input as MathLive produces it, decimals, error codes, every status, derivations. |
| `assessment/assessment.test.ts` | Mastery, intervals, adaptivity, recommendations. |
| `assessment/exam.test.ts` | Reproducible sets, the clock and the marking of every kind of answer. |
| `complex/complex.test.ts` | Splitting into parts, forms, rounding and complex counterexamples. |
| `polynomials/polynomial.test.ts` | Division, rational roots and expansion. Coefficients with thousands of divisors. |
| `polynomials/partialFractions.test.ts` | Fractions that add up to the one they came from. |
| `calculus/taylor.test.ts` | Exact Taylor polynomials, and agreement with the numerical coefficients. |
| `ode/verify.test.ts` | General and particular solutions, missing constants, initial conditions, Euler, Runge–Kutta and Newton. |
| `validation/form.test.ts` | Written forms of an answer, and that a repeated question is not accepted. |
| `numerics/interval.test.ts` | Bounds of single functions, and that every sampled value of random expressions lies within them. |
| `numerics/quadrature.test.ts` | Known integrals, sums worked out by hand, and divergent integrals that must not get a value. |
| `numerics/signedArea.test.ts` | Where two graphs cross, areas that differ from the integral, and regions without an area. |
| `numerics/plot.test.ts` | Curves and regions at poles and at the edge of a domain. |
| `numerics/roundoff.test.ts` | Bounds that hold when almost equal numbers are subtracted, and undefined values kept apart from overflow. |
| `numerics/limit.test.ts` | Known limits, jumps, poles, one-sided domains and oscillation, and functions where nothing may be claimed. |
| `content/exercises/<chapter>.test.ts` | Determinism, self-validation, parsing displayed solutions, simulated mistakes, KaTeX and variety over 40 seeds at every level. The rules are in `generatorTests.ts`. |
| `content/exercises/integral-text.test.ts` | Explanations of every integration rule: wording, KaTeX, and that each side of a printed equation has the integrand as its derivative. |
| `content/exercises/exercises.test.ts` | Skill links, unique ids, and that every chapter with exercises has a test file. |
| `content/content.test.ts` | Cross-references, usable widget parameters, and that every lesson and formula renders in KaTeX. |
| `content/widgetChecks.test.ts` | Which widget parameters are refused, and which are accepted. |
| `content/exams.test.ts` | That every mock exam draws existing levels, asks for exact answers without aids and leaves time to think. |
