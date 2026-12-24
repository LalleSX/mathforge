import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { expect, it } from 'vitest';
import type { Env } from '@/engine/expressions/evaluate.ts';
import { evaluate } from '@/engine/expressions/evaluate.ts';
import { createLatexParser } from '@/engine/expressions/parseLatex.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance, SolutionStep } from '@/engine/generation/types.ts';
import { rightOption } from '@/engine/generation/types.ts';
import { validateAnswer } from '@/engine/validation/answer.ts';
import { algebraReduceGenerator } from './algebra.ts';
import { equationGenerator, inequalityGenerator, linearSystemGenerator } from './algebra-equations.ts';
import { testChapter } from './generatorTests.ts';

testChapter('algebra');

// The checks below start from the question on the screen. Its LaTeX is read back and
// evaluated with numbers, so neither the generator's own numbers nor the symbolic
// comparison of answers takes part.

const parser = createLatexParser(new LatexSyntax());
type Reading = (values: Env) => number;
const readings = new Map<string, Reading | null>();

/** Displayed LaTeX as a function of x and y, or null if it is not an expression in them. */
function reading(latex: string): Reading | null {
  let known = readings.get(latex);
  if (known === undefined) {
    const parsed = parser.parse(latex, { variables: ['x', 'y'] });
    known = parsed.ok ? (values) => evaluate(parsed.expr, values) : null;
    readings.set(latex, known);
  }
  return known;
}

function read(latex: string): Reading {
  const f = reading(latex);
  if (!f) throw new Error(`Cannot read ${latex}`);
  return f;
}

/** "3(x - 1) = x + 5" as left side minus right side, which is 0 for a solution. */
function difference(equation: string): Reading {
  const sides = equation.split('=').map(read);
  expect(sides, equation).toHaveLength(2);
  return (values) => sides[0]!(values) - sides[1]!(values);
}

/** Whether "-2 \le x < 4" is true for x. At a boundary rounding must not decide. */
function relation(latex: string): (x: number) => boolean {
  const parts = latex.split(/(<|>|\\[lg]e(?![a-z]))/);
  const sides = parts.filter((_, i) => i % 2 === 0).map(read);
  const signs = parts.filter((_, i) => i % 2 === 1);
  expect(signs.length, latex).toBeGreaterThan(0);
  return (x) => signs.every((sign, i) => {
    const d = sides[i]!({ x }) - sides[i + 1]!({ x });
    return sign === '<' ? d < -1e-9 : sign === '>' ? d > 1e-9 : sign === t`\le` ? d < 1e-9 : d > -1e-9;
  });
}

const t = String.raw;
const SEEDS = Array.from({ length: 40 }, (_, i) => 17 + i * 6101);
/** The numbers in the displayed answers, which may have their label in front: x = 2. */
const values = (ex: ExerciseInstance): number[] => ex.answers.map((a) => read(a.latex.split('=').at(-1)!)({}));

/** The exercises of one level, drawn once and shared by the checks. */
const drawn = new Map<string, readonly ExerciseInstance[]>();
function exercises(generator: ExerciseGenerator, level: Difficulty): readonly ExerciseInstance[] {
  const key = `${generator.id} ${level}`;
  const known = drawn.get(key) ?? SEEDS.map((seed) => generator.generate(seed, level));
  drawn.set(key, known);
  return known;
}

function forEachLevel(generator: ExerciseGenerator, title: string, check: (ex: ExerciseInstance, level: Difficulty) => void): void {
  it.each(generator.difficulties)(`${generator.id} %i: ${title}`, (level) => exercises(generator, level).forEach((ex) => check(ex, level)));
}

forEachLevel(algebraReduceGenerator, 'the result has the same value as the question, and the form that is asked for', (ex, level) => {
  const answer = ex.answers[0]!.latex;
  for (const x of [0.3, 1.7, 4.2, 9.1]) expect(read(answer)({ x }) / read(ex.given!)({ x }), ex.given).toBeCloseTo(1, 9);
  const form = { 1: /^-?\d+$|^-?\\frac\{\d+\}\{\d+\}$/, 2: /^[^()/]+$/, 3: /^\d*x\^\{-?\\frac\{\d+\}\{\d+\}\}$/, 4: /^(\d*x)?(\(\d*x( [+-] \d+)?\)(\^\{2\})?|\d+(?=\()|x(?=\())+$/ }[level as 1 | 2 | 3 | 4];
  expect(answer).toMatch(form);
  // A fraction that already stands in the question would give the result away.
  if (level === 1) for (const [, n, d] of ex.given!.matchAll(/\\d?frac\{(\d+)\}\{(\d+)\}/g)) expect(Number(n) / Number(d), ex.given).not.toBeCloseTo(read(answer)({}), 9);
});

it('algebra-reduce 3: x > 0, so a power may be written with a root', () => {
  for (const ex of exercises(algebraReduceGenerator, 3)) {
    const answer = ex.answers[0]!;
    const [, front, minus, n, d] = /^(\d*)x\^\{(-?)\\frac\{(\d+)\}\{(\d+)\}\}$/.exec(answer.latex)!;
    const root = t`\sqrt${d === '2' ? '' : `[${d}]`}{x${n === '1' ? '' : `^{${n}}`}}`;
    const written = parser.parse(minus ? t`\frac{${front || 1}}{${root}}` : `${front}${root}`);
    expect(written.ok && validateAnswer(answer, written.expr).status, ex.given).toBe('correct');
    // √(x²ʳ) is |x|ʳ, so this is only the same because x > 0.
    const squared = parser.parse(t`${front || 1}\cdot\sqrt{x^{${minus}\frac{${2 * Number(n)}}{${d}}}}`);
    expect(squared.ok && validateAnswer(answer, squared.expr).verdict.verdict, ex.given).toBe('equivalent');
  }
});

forEachLevel(equationGenerator, 'the roots solve the equation, and there are no others', (ex, level) => {
  const roots = values(ex);
  expect(new Set(roots).size, ex.given).toBe({ 1: 1, 2: 2, 3: 3, 4: 1 }[level as 1 | 2 | 3 | 4]);
  const f = difference(ex.given!);
  for (const x of roots) expect(f({ x }), `${ex.given}, x = ${x}`).toBeCloseTo(0, 9);
  if (level < 4) {
    // A polynomial with as many roots as its degree has no more: beyond all of them it keeps the sign of its first term.
    const [low, high] = [Math.min(...roots) - 1, Math.max(...roots) + 1];
    expect(Math.sign(f({ x: low }) * f({ x: high })), ex.given).toBe(level === 2 ? 1 : -1);
    return;
  }
  // Squaring also gives the solution of the equation with the opposite sign of the root, and nothing else.
  const wrong = ex.answers[0]!.mistakes!.filter((m) => m.id === 'algFalseRoot').map((m) => evaluate(m.expr, {}));
  expect(wrong, ex.given).toHaveLength(1);
  expect(f({ x: wrong[0]! }), ex.given).not.toBeCloseTo(0, 9);
  expect(difference(ex.given!.replace(t`\sqrt`, t`(-1)\sqrt`))({ x: wrong[0]! }), ex.given).toBeCloseTo(0, 9);
});

forEachLevel(linearSystemGenerator, 'the pair satisfies both equations, and no other pair does', (ex, level) => {
  const rows = ex.given!.replace(/\\(begin|end)\{aligned\}|&/g, '').split(t`\\`).map(difference);
  const [x, y] = values(ex) as [number, number];
  for (const row of rows) expect(row({ x, y }), ex.given).toBeCloseTo(0, 9);
  const [[a1, b1], [a2, b2]] = rows.map((row) => [row({ x: 1, y: 0 }) - row({ x: 0, y: 0 }), row({ x: 0, y: 1 }) - row({ x: 0, y: 0 })]) as [[number, number], [number, number]];
  expect(a1 * b2 - a2 * b1, ex.given).not.toBeCloseTo(0, 9);
  // Level 1 can be solved by substitution without fractions, and level 2 cannot.
  expect([a1, b1, a2, b2].some((c) => Math.abs(c) === 1), ex.given).toBe(level === 1);
});

const POINTS = Array.from({ length: 121 }, (_, i) => -30 + i / 2);
const numbersIn = (text: string): string[] => text.replaceAll('{,}', ',').replaceAll('minus ', '-').match(/-?\d+(,\d+)?/g) ?? [];

forEachLevel(inequalityGenerator, 'only the right option has the same solutions as the inequality', (ex) => {
  const answer = ex.answers[0]!;
  const holds = relation(ex.given!);
  const options = answer.options!.map((o) => ({ ...o, parts: o.text.replaceAll('$', '').split('eller').map(relation) }));
  // Every half unit, and close to every boundary that is offered.
  const boundaries = answer.options!.flatMap((o) => numbersIn(o.text)).map((n) => Number(n.replace(',', '.')));
  const points = [...POINTS, ...boundaries.flatMap((b) => [b - 1e-3, b, b + 1e-3])];
  const same = options.filter(({ parts }) => points.every((x) => parts.some((p) => p(x)) === holds(x)));
  expect(same.map((o) => o.text), ex.given).toEqual([rightOption(answer)!.text]);
  for (const o of options) expect(numbersIn(o.spoken!), o.text).toEqual(numbersIn(o.text));
});

/** All formulas in the solution, also those in the steps under a step. */
const formulas = (steps: readonly SolutionStep[]): string[] => steps.flatMap((s) => [...(s.latex ? [s.latex] : []), ...formulas(s.children ?? [])]);

it.each([algebraReduceGenerator, equationGenerator, linearSystemGenerator].map((g) => [g.id, g] as const))('%s: every line of the solution is true', (id, generator) => {
  for (const ex of generator.difficulties.flatMap((level) => exercises(generator, level).slice(0, 15))) {
    const known = values(ex);
    const cases: Env[] = id === 'algebra-reduce' ? [{ x: 0.3 }, { x: 4.2 }] : id === 'linear-system' ? [{ x: known[0]!, y: known[1]! }] : known.map((x) => ({ x }));
    const lines = formulas(ex.solution).flatMap((latex) => latex.replace(/\\(begin|end)\{aligned\}|&/g, '').split(/\\quad\\Leftrightarrow\\quad|\\\\|, \\qquad/));
    let checked = 0;
    for (const line of lines) {
      // "x = 2 eller x = -5": each solution is on one side of "eller". Lines about a, b, c and D are formulas, not statements about x.
      const statements = line.split(t`\quad\text{eller}\quad`).map((s) => s.split('=').map(reading));
      if (statements.some((sides) => sides.length < 2 || sides.includes(null))) continue;
      checked++;
      for (const env of cases) expect(statements.some((sides) => sides.every((f) => Math.abs(f!(env) - sides[0]!(env)) < 1e-9)), `${ex.given}: ${line}`).toBe(true);
    }
    expect(checked, ex.given).toBeGreaterThan(0);
  }
});
