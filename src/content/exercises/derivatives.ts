/**
 * Procedurally generated differentiation exercises. Each generator is
 * deterministic in (seed, difficulty) and derives its solution, hints, skills
 * and recognised mistakes from the engine's derivation trace.
 */
import type { BugId, DiffStep } from '@/engine/calculus/differentiate.ts';
import { differentiate, rulesUsed } from '@/engine/calculus/differentiate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, mul, num, PI, substitute, sub, X } from '@/engine/expressions/expr.ts';
import { compile } from '@/engine/expressions/evaluate.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import { parseText } from '@/engine/expressions/text.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { checkEquivalence } from '@/engine/validation/equivalence.ts';
import { L, MISTAKE_TEXT, RULE_SKILL, chainEq, explainStep, partsHint, ruleHint, structureHint } from './derivative-text.ts';

// ---------- Function pools ----------

/** A generated function together with points where f and f' are defined and give tidy exact values. */
interface Candidate {
  readonly f: Expr;
  readonly points: readonly Expr[];
}

const T = parseText;
const sign = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`);
const coef = (n: number): string => (n === 1 ? '' : n === -1 ? '-' : String(n));
const INTEGER_POINTS = [-2, -1, 0, 1, 2, 3].map((n) => num(n));
const POSITIVE_POINTS = [1, 2, 3].map((n) => num(n));
const TRIG_POINTS: Expr[] = [num(0), mul(num(1, 6), PI), mul(num(1, 3), PI), mul(num(1, 2), PI), PI];

function polynomial(rng: Rng): Candidate {
  const degrees = rng.shuffle([2, 3, 4, 5, 6]).slice(0, rng.int(2, 3)).sort((a, b) => b - a);
  let src = degrees.map((d, i) => `${i === 0 ? coef(rng.nonZero(-6, 6)) : sign(rng.nonZero(-9, 9)).replace(/ 1$/, ' ')}x^${d}`).join(' ');
  if (rng.chance(0.6)) src += ` ${sign(rng.nonZero(-9, 9))}x`;
  if (rng.chance(0.6)) src += ` ${sign(rng.nonZero(-9, 9))}`;
  return { f: T(src), points: INTEGER_POINTS };
}

function elementary(rng: Rng): Candidate {
  const a = rng.nonZero(-5, 5);
  const options: Array<[string, readonly Expr[]]> = [
    ['sin(x)', TRIG_POINTS],
    ['cos(x)', TRIG_POINTS],
    ['e^x', [num(0), num(1)]],
    ['ln(x)', POSITIVE_POINTS],
    ['sqrt(x)', [num(1), num(4), num(9)]],
    ['1/x', [num(1), num(2), num(-1)]],
    ['1/x^2', [num(1), num(-1), num(2)]],
  ];
  const [g, points] = rng.pick(options);
  const n = rng.int(2, 4);
  const b = rng.nonZero(-6, 6);
  const scaled = (k: number, e: Expr): Expr => (k === 1 ? e : mul(num(k), e));
  const fn = T(g);
  const power = scaled(b, T(`x^${n}`));
  const f = rng.chance(0.5) ? add(scaled(a, fn), power) : add(power, scaled(a, fn));
  return { f, points };
}

function productOrQuotient(rng: Rng): Candidate {
  const n = rng.int(1, 3);
  const xn = n === 1 ? 'x' : `x^${n}`;
  const a = rng.nonZero(-4, 4);
  const options: Array<[string, readonly Expr[]]> = [
    [`${xn}*sin(x)`, TRIG_POINTS],
    [`${xn}*cos(x)`, TRIG_POINTS],
    [`${xn}*e^x`, [num(0), num(1), num(-1)]],
    [`${xn}*ln(x)`, [num(1), num(2)]],
    [`(x ${sign(a)})*e^x`, [num(0), num(1)]],
    [`sin(x)/x`, [mul(num(1, 2), PI), PI]],
    [`e^x/x`, [num(1), num(2)]],
    [`x/(x ${sign(a)})`, [num(0), num(1), num(2)].filter((p) => p.kind === 'num' && Number(p.value.n) !== -a)],
    [`x^2/(x ${sign(a)})`, [num(0), num(1)].filter((p) => p.kind === 'num' && Number(p.value.n) !== -a)],
    [`ln(x)/x`, [num(1), num(2)]],
  ];
  const [src, points] = rng.pick(options);
  return { f: T(src), points };
}

function chain(rng: Rng): Candidate {
  const a = rng.nonZero(-5, 5);
  const b = rng.nonZero(-6, 6);
  const c = rng.int(1, 9);
  const k = rng.int(2, 5);
  const linear = `${coef(a)}x ${sign(b)}`;
  const options: Array<[string, readonly Expr[]]> = [
    [`sin(${coef(a)}x)`, [num(0), PI]],
    [`cos(${coef(a)}x)`, [num(0), PI]],
    [`e^(${coef(a)}x)`, [num(0), num(1)]],
    [`e^(${coef(a)}x^2)`, [num(0), num(1)]],
    [`(${linear})^${k}`, [num(0), num(1)]],
    [`ln(x^2 + ${c})`, [num(0), num(1), num(2)]],
    [`sqrt(x^2 + ${c})`, [num(0), num(1)]],
    [`sin(x^2)`, [num(0)]],
    [`(x^2 ${sign(b)})^${k}`, [num(0), num(1)]],
    [`ln(${Math.abs(a)}x + ${c})`, [num(0), num(1)]],
  ];
  const [src, points] = rng.pick(options);
  return { f: T(src), points };
}

function combined(rng: Rng): Candidate {
  const a = rng.nonZero(-4, 4);
  const b = rng.int(2, 4);
  const c = rng.int(1, 9);
  const options: Array<[string, readonly Expr[]]> = [
    [`x^${b}*e^(${coef(a)}x)`, [num(0), num(1)]],
    [`x*sin(${coef(a)}x)`, [num(0), PI]],
    [`e^(${coef(a)}x)*cos(x)`, [num(0), PI]],
    [`x^2*ln(x^2 + ${c})`, [num(0), num(1)]],
    [`x*sqrt(x^2 + ${c})`, [num(0), num(1)]],
    [`e^(${coef(a)}x)/x`, [num(1), num(2)]],
    [`sin(x)^${b}`, [num(0), mul(num(1, 2), PI)]],
    [`ln(x)/x^${b}`, [num(1), num(2)]],
    [`x/sqrt(x + ${c})`, [num(0), num(1)]],
    [`e^(-x^2)*x`, [num(0), num(1)]],
  ];
  const [src, points] = rng.pick(options);
  return { f: T(src), points };
}

const POOLS: Record<Difficulty, (rng: Rng) => Candidate> = {
  1: polynomial,
  2: elementary,
  3: productOrQuotient,
  4: chain,
  5: combined,
};

const LEVELS: Record<Difficulty, string> = {
  1: 'Polynomier',
  2: 'Standardfunktioner',
  3: 'Produkt og kvotient',
  4: 'Sammensatte funktioner',
  5: 'Kombinerede regler',
};

// ---------- Shared helpers ----------

const BUGS: readonly BugId[] = [
  'productOfDerivatives',
  'chainMissingInner',
  'lnNoChain',
  'quotientSignSwap',
  'quotientMissingSquare',
  'powerNoDecrement',
  'trigSign',
  'expPowerRule',
  'constantTermKept',
];

/** Buggy derivatives that actually differ from the correct one for this f. */
function mistakeDerivatives(f: Expr, correct: Expr): Array<{ id: BugId; expr: Expr }> {
  const out: Array<{ id: BugId; expr: Expr }> = [];
  for (const id of BUGS) {
    const wrong = differentiate(f, { bug: id }).result;
    if (checkEquivalence(correct, wrong).result.verdict === 'different') out.push({ id, expr: wrong });
  }
  return out;
}

function skillsOf(step: DiffStep, extra: readonly string[] = []): string[] {
  const set = new Set<string>(extra);
  for (const r of rulesUsed(step)) {
    const s = RULE_SKILL[r];
    if (s) set.add(s);
  }
  return [...set];
}

function hintsFor(step: DiffStep): RichText[] {
  const hints = [structureHint(step), ruleHint(step)];
  const parts = partsHint(step);
  if (parts) hints.push(parts);
  return hints;
}

function definedAt(e: Expr, x0: Expr): boolean {
  const value = compile(simplify(substitute(e, 'x', x0)))(0);
  return Number.isFinite(value);
}

/** Pick an evaluation point where f and f' are defined. */
function pickPoint(rng: Rng, c: Candidate, df: Expr): Expr {
  const ok = c.points.filter((p) => definedAt(c.f, p) && definedAt(df, p));
  return ok.length > 0 ? rng.pick(ok) : num(1);
}

/** Simplified exact value of e at x = x0. */
const valueAt = (e: Expr, x0: Expr): Expr => simplify(substitute(e, 'x', x0));

const fLatex = (f: Expr): string => `f(x) = ${L(simplify(f))}`;

function generateDerivative(seed: number, difficulty: Difficulty): ExerciseInstance {
  const rng = createRng(seed);
  const c = POOLS[difficulty](rng);
  const step = differentiate(c.f);
  const df = step.result;
  const mistakes = mistakeDerivatives(c.f, df);
  return {
    key: { generator: 'derivative', difficulty, seed },
    prompt: "Bestem den afledte funktion $f'(x)$.",
    given: fLatex(c.f),
    answerLabel: "f'(x) =",
    answerName: 'Den afledte funktion',
    answer: { kind: 'expression', expected: df, mistakes },
    answerLatex: `f'(x) = ${L(df)}`,
    hints: hintsFor(step),
    solution: [explainStep(step), { title: 'Resultat', latex: `f'(x) = ${L(df)}` }],
    skills: skillsOf(step),
    mistakeExplanations: Object.fromEntries(mistakes.map((m) => [m.id, MISTAKE_TEXT[m.id] ?? ''])),
  };
}

function generateValue(seed: number, difficulty: Difficulty): ExerciseInstance {
  const rng = createRng(seed);
  const c = POOLS[difficulty](rng);
  const step = differentiate(c.f);
  const df = step.result;
  const x0 = pickPoint(rng, c, df);
  const expected = valueAt(df, x0);
  const mistakes: MistakePattern[] = [
    ...mistakeDerivatives(c.f, df).map((m) => ({ id: m.id, expr: valueAt(m.expr, x0) })),
    { id: 'valueOfFunction', expr: valueAt(c.f, x0) },
  ].filter((m) => checkEquivalence(expected, m.expr).result.verdict === 'different');
  const x0L = L(x0);
  const solution: SolutionStep[] = [
    { title: "Bestem først $f'(x)$", children: [explainStep(step)], latex: `f'(x) = ${L(df)}` },
    {
      title: `Indsæt $x = ${x0L}$`,
      latex: `f'\\!\\left(${x0L}\\right) = ${L(substitute(df, 'x', x0))} = ${L(expected)}`,
    },
  ];
  return {
    key: { generator: 'derivative-value', difficulty, seed },
    prompt: `Bestem differentialkvotienten $f'(${x0L})$ eksakt.`,
    given: fLatex(c.f),
    answerLabel: `f'(${x0L}) =`,
    answerName: 'Differentialkvotienten i det angivne punkt',
    answer: { kind: 'number', expected, exact: true, mistakes },
    answerLatex: `f'(${x0L}) = ${L(expected)}`,
    hints: [...hintsFor(step).slice(0, 2), `Indsæt $x = ${x0L}$ i $f'(x) = ${L(df)}$.`],
    solution,
    skills: skillsOf(step, ['diff.value']),
    mistakeExplanations: Object.fromEntries(mistakes.map((m) => [m.id, MISTAKE_TEXT[m.id] ?? ''])),
  };
}

function generateTangent(seed: number, difficulty: Difficulty): ExerciseInstance {
  const rng = createRng(seed);
  const c = POOLS[difficulty](rng);
  const step = differentiate(c.f);
  const df = step.result;
  const x0 = pickPoint(rng, c, df);
  const slope = valueAt(df, x0);
  const y0 = valueAt(c.f, x0);
  // Expanded form y = a·x + b, with b = f(x0) − f'(x0)·x0 computed exactly.
  const expected = simplify(add(mul(slope, X), simplify(sub(y0, mul(slope, x0)))));
  const candidates: MistakePattern[] = [
    { id: 'tangentNoShift', expr: simplify(add(mul(slope, X), y0)) },
    { id: 'tangentMissingValue', expr: simplify(mul(slope, sub(X, x0))) },
    { id: 'tangentUsesDerivativeFunction', expr: simplify(add(mul(df, sub(X, x0)), y0)) },
    ...mistakeDerivatives(c.f, df).map((m) => ({ id: m.id, expr: simplify(add(mul(valueAt(m.expr, x0), sub(X, x0)), y0)) })),
  ];
  const mistakes = candidates.filter((m) => checkEquivalence(expected, m.expr).result.verdict === 'different');
  const x0L = L(x0);
  return {
    key: { generator: 'tangent-line', difficulty, seed },
    prompt: `Bestem en ligning for tangenten til grafen for $f$ i punktet $P\\bigl(${x0L},\\,f(${x0L})\\bigr)$.`,
    given: fLatex(c.f),
    answerLabel: 'y =',
    answerName: 'Højresiden i tangentens ligning',
    answer: { kind: 'expression', expected, mistakes },
    answerLatex: `y = ${L(expected)}`,
    hints: [
      "Tangentens ligning er $y = f'(x_0)(x - x_0) + f(x_0)$.",
      `Beregn $f(${x0L}) = ${L(y0)}$.`,
      structureHint(step),
      `$f'(x) = ${L(df)}$, så hældningen er $f'(${x0L}) = ${L(slope)}$.`,
    ],
    solution: [
      { title: 'Punktets andenkoordinat', latex: `f(${x0L}) = ${L(substitute(c.f, 'x', x0))} = ${L(y0)}` },
      { title: "Bestem $f'(x)$", children: [explainStep(step)], latex: `f'(x) = ${L(df)}` },
      { title: 'Hældningen', latex: `f'(${x0L}) = ${L(slope)}` },
      {
        title: 'Indsæt i tangentens ligning',
        latex: chainEq(`y = f'(x_0)(x - x_0) + f(x_0)`, L(add(mul(slope, sub(X, x0)), y0)), L(expected)),
      },
    ],
    skills: skillsOf(step, ['diff.value', 'diff.tangent']),
    mistakeExplanations: Object.fromEntries(mistakes.map((m) => [m.id, MISTAKE_TEXT[m.id] ?? ''])),
  };
}

export const derivativeGenerator: ExerciseGenerator = {
  id: 'derivative',
  title: 'Bestem den afledte funktion',
  description: 'Differentiér en funktion ved hjælp af regnereglerne.',
  topic: 'differential-calculus',
  skills: ['diff.linearity', 'diff.power', 'diff.elementary', 'diff.product', 'diff.quotient', 'diff.chain'],
  difficulties: [1, 2, 3, 4, 5],
  levels: LEVELS,
  generate: generateDerivative,
};

export const derivativeValueGenerator: ExerciseGenerator = {
  id: 'derivative-value',
  title: 'Differentialkvotient i et punkt',
  description: "Beregn $f'(x_0)$ eksakt.",
  topic: 'differential-calculus',
  skills: ['diff.value', 'diff.power', 'diff.elementary', 'diff.product', 'diff.quotient', 'diff.chain'],
  difficulties: [1, 2, 3, 4, 5],
  levels: LEVELS,
  generate: generateValue,
};

export const tangentGenerator: ExerciseGenerator = {
  id: 'tangent-line',
  title: 'Tangentens ligning',
  description: 'Bestem en ligning for tangenten i et givet punkt.',
  topic: 'differential-calculus',
  skills: ['diff.tangent', 'diff.value', 'diff.power', 'diff.elementary', 'diff.product', 'diff.chain'],
  difficulties: [1, 2, 3, 4],
  levels: LEVELS,
  generate: generateTangent,
};
