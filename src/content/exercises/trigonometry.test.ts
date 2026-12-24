import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { compile } from '@/engine/expressions/evaluate.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance } from '@/engine/generation/types.ts';
import { parseOptions, validateAnswer } from '@/engine/validation/answer.ts';
import { testChapter } from './generatorTests.ts';
import { angleConversionGenerator, harmonicOscillationGenerator, trigEquationGenerator, trigValuesGenerator } from './trigonometry.ts';

testChapter('trigonometry');

/**
 * The checks below read the question as it is shown to the learner and find the
 * answer in another way than the generator: by counting turns, by scanning an
 * interval, or by looking at the values of the function.
 */
const parser = createLatexParser(new LatexSyntax());
const exercises = (g: ExerciseGenerator, level: Difficulty): ExerciseInstance[] => Array.from({ length: 25 }, (_, i) => g.generate(i * 101 + 1, level));

/** The function a piece of displayed LaTeX stands for. */
function fn(latex: string, variable = 't'): (x: number) => number {
  // The thin space in √3 sin x is for the eye only.
  const parsed = parser.parse(latex.replaceAll(String.raw`\,`, ' '), { variables: [variable] });
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
  return compile(parsed.expr, variable);
}
const value = (latex: string): number => fn(latex)(0);
/** The number on the right of the answer with this label. */
function answer(ex: ExerciseInstance, label: string): number {
  const found = ex.answers.find((a) => a.label === `${label} =`);
  if (!found) throw new Error(`No answer ${label} in ${ex.given}`);
  return compile(found.expected)(0);
}
/** The numbers in a text with LaTeX decimal commas. */
const numbers = (s: string): number[] => (s.match(/-?\d+(?:\{,\}\d+)?/g) ?? []).map((n) => Number(n.replace('{,}', '.')));
/** The right-hand sides in "r = 35 cm, θ = 144°", by the symbol on the left. */
const givens = (ex: ExerciseInstance): Record<string, string> => Object.fromEntries(ex.given!.split(String.raw`, \quad `).map((part) => part.split(' = ') as [string, string]));

const TURN = 2 * Math.PI;
const grid = Array.from({ length: 200 }, (_, i) => i / 200);

describe('grader og radianer', () => {
  it('gives the same part of a turn in both units', () => {
    for (const ex of exercises(angleConversionGenerator, 1)) expect(answer(ex, String.raw`\theta`) / TURN, ex.given).toBeCloseTo(numbers(ex.given!)[0]! / 360, 12);
    for (const ex of exercises(angleConversionGenerator, 2)) expect(answer(ex, String.raw`\text{Gradtal}`) / 360, ex.given).toBeCloseTo(value(givens(ex)[String.raw`\theta`]!) / TURN, 12);
  });

  it('finds arcs, angles and speeds that fit the circumference', () => {
    const seen = new Set<string>();
    for (const ex of exercises(angleConversionGenerator, 3)) {
      const data = givens(ex);
      const size = data['r'] ?? data['d'];
      const circumference = size ? numbers(size)[0]! * (data['r'] ? TURN : Math.PI) : NaN;
      seen.add(ex.answers.map((a) => a.label).join());
      // Every number in the question is also in the text.
      for (const part of Object.values(data)) expect(ex.prompt, ex.given).toContain(String(numbers(part)[0]));
      if (data['n']) {
        // One turn takes 60/n seconds.
        const seconds = 60 / numbers(data['n'])[0]!;
        expect(answer(ex, String.raw`\omega`) * seconds, ex.given).toBeCloseTo(TURN, 9);
        if (size) expect(answer(ex, 'v') * seconds, ex.given).toBeCloseTo(circumference / (size.includes('cm') ? 100 : 1), 9);
      } else if (data['s']) expect(answer(ex, String.raw`\theta`) / TURN, ex.given).toBeCloseTo(numbers(data['s'])[0]! / circumference, 12);
      else expect(answer(ex, 's') / circumference, ex.given).toBeCloseTo(numbers(data[String.raw`\theta`]!)[0]! / 360, 12);
    }
    expect(seen.size).toBe(4);
  });
});

describe('eksakte værdier', () => {
  it('agrees with the calculator', () => {
    for (const level of [1, 2] as const)
      for (const ex of exercises(trigValuesGenerator, level)) expect(compile(ex.answers[0]!.expected)(0), ex.given).toBeCloseTo(value(ex.given!), 12);
  });

  it('finds the angle in the interval and reads the other values from it', () => {
    for (const ex of exercises(trigValuesGenerator, 3)) {
      const [equation, interval] = ex.given!.split(String.raw`, \quad `);
      const [left, right] = equation!.split(' = ');
      const [from, , to] = interval!.split('<');
      const known = left!.includes('cos') ? Math.cos : Math.sin;
      // Both functions are monotone in a quadrant, so the angle is found by bisection.
      let [a, b] = [value(from!), value(to!)];
      const target = value(right!);
      const rising = known(b) > known(a);
      for (let i = 0; i < 50; i++) {
        const middle = (a + b) / 2;
        if (known(middle) < target === rising) a = middle;
        else b = middle;
      }
      const other = left!.includes('cos') ? String.raw`\sin\theta` : String.raw`\cos\theta`;
      expect(answer(ex, other), ex.given).toBeCloseTo(other.includes('cos') ? Math.cos(a) : Math.sin(a), 9);
      expect(answer(ex, String.raw`\tan\theta`), ex.given).toBeCloseTo(Math.tan(a), 9);
    }
  });
});

describe('trigonometriske ligninger', () => {
  /** The number of places in one turn where the difference between the two sides touches 0. */
  function countRoots(f: (x: number) => number): number {
    const n = 720;
    const size = Array.from({ length: n }, (_, i) => Math.abs(f(((i + 0.37) * TURN) / n)));
    return size.filter((v, i) => v < 0.08 && v < size.at(i - 1)! && v <= size[(i + 1) % n]!).length;
  }

  it.each([1, 2, 3] as const)('lists every solution in the interval at level %i', (level) => {
    const seen = new Set<string>();
    for (const ex of exercises(trigEquationGenerator, level)) {
      const [left, right] = ex.given!.split(' = ').map((side) => fn(side, 'x'));
      const difference = (x: number): number => left!(x) - right!(x);
      const roots = ex.answers.map((a) => compile(a.expected)(0));
      for (const x of roots) {
        expect(x >= 0 && x < TURN, ex.given).toBe(true);
        expect(difference(x), ex.given).toBeCloseTo(0, 9);
      }
      expect(roots.length, ex.given).toBe(countRoots(difference));
      expect(ex.prompt).toContain(['', 'har én løsning', 'har to løsninger', 'har tre løsninger', 'har fire løsninger'][roots.length]);
      seen.add(ex.prompt);
    }
    expect(seen.size).toBeGreaterThanOrEqual(level === 2 ? 1 : 2);
  });
});

describe('harmoniske svingninger', () => {
  const extremes = (f: (t: number) => number, period: number): [number, number] => {
    const values = grid.map((s) => f(s * period));
    return [Math.min(...values), Math.max(...values)];
  };
  const shown = (ex: ExerciseInstance): ((t: number) => number) => fn(ex.given!.replace(/^.*? = /, ''));

  it('reads amplitude and period that fit the graph', () => {
    for (const ex of exercises(harmonicOscillationGenerator, 1)) {
      const f = shown(ex);
      const [amplitude, period] = [answer(ex, 'A'), answer(ex, 'T')];
      const [low, high] = extremes(f, period);
      expect((high - low) / 2 / amplitude, ex.given).toBeCloseTo(1, 3);
      // The graph repeats after T, and not after a part of it.
      const repeats = (T: number): boolean => grid.every((s) => Math.abs(f(s * period + T) - f(s * period)) < 1e-6);
      expect([1, 2, 3, 5].map((n) => repeats(period / n)), ex.given).toEqual([true, false, false, false]);
    }
  });

  it('finds the first top and the smallest displacement', () => {
    const kinds = new Set<string>();
    for (const ex of exercises(harmonicOscillationGenerator, 2)) {
      const f = shown(ex);
      kinds.add(ex.answers[0]!.label);
      if (ex.answers[0]!.label === 't =') {
        const t = answer(ex, 't');
        const top = f(t);
        expect(t, ex.given).toBeGreaterThanOrEqual(0);
        expect(Math.max(...Array.from({ length: 800 }, (_, i) => f(i * 0.0473))), ex.given).toBeLessThanOrEqual(top + 1e-9);
        expect(grid.every((s) => f(s * 0.99 * t) < top - 1e-6), ex.given).toBe(true);
      } else {
        const base = fn(/grafen for \$(.+?)\$ forskudt/.exec(ex.prompt)![1]!);
        const c = answer(ex, 'c');
        const fits = (shift: number): boolean => grid.every((s) => Math.abs(f(10 * s) - base(10 * s - shift)) < 1e-6);
        expect(fits(c), ex.given).toBe(true);
        for (let i = 0; i <= 40; i++) expect(fits((i / 20 - 1) * 0.97 * Math.abs(c)), ex.given).toBe(false);
      }
    }
    expect([...kinds].sort()).toEqual(['c =', 't =']);
  });

  it('builds a model with the extremes and the timing of the text', () => {
    const seen = new Set<boolean>();
    for (const ex of exercises(harmonicOscillationGenerator, 3)) {
      const [text] = ex.prompt.split('Modellen er');
      const isTime = /\$(\d+(?:\{,\}\d+)?)(?:\$ (?:timer|minutter)|\\,\\mathrm\{m?s\}\$)/.exec(text!)!;
      const levels = numbers(text!.replace(isTime[0], '')).sort((a, b) => a - b);
      const time = numbers(isTime[1]!)[0]!;
      const whole = /en omgang tager|om en omdrejning|fra et maksimum til det næste/.test(text!);
      seen.add(whole);
      expect(levels, text).toHaveLength(2);
      const [A, k, omega] = [answer(ex, 'A'), answer(ex, 'k'), answer(ex, String.raw`\omega`)];
      // Started at its top, the model must reach the next event of the text at the right time.
      const y = (t: number): number => A * Math.cos(omega * t) + k;
      expect(y(0), text).toBeCloseTo(levels[1]!, 9);
      expect(y(time), text).toBeCloseTo(levels[whole ? 1 : 0]!, 9);
      expect(extremes(y, whole ? time : 2 * time)[0], text).toBeCloseTo(levels[0]!, 2);
      expect(grid.slice(1).every((s) => (whole ? y(s * time) < levels[1]! - 1e-9 : y(s * time) > levels[0]! + 1e-9)), text).toBe(true);
    }
    expect(seen.size).toBe(2);
  });

  it('writes a sum as one oscillation with the same values', () => {
    for (const ex of exercises(harmonicOscillationGenerator, 4)) {
      const f = shown(ex);
      const angle = fn(/A\\sin\((.+?) \+ \\varphi\)/.exec(ex.prompt)![1]!);
      const [A, phi] = [answer(ex, 'A'), answer(ex, String.raw`\varphi`)];
      expect(A > 0 && phi > -Math.PI && phi <= Math.PI, ex.given).toBe(true);
      for (const s of grid.slice(0, 30)) expect(A * Math.sin(angle(7 * s) + phi), ex.given).toBeCloseTo(f(7 * s), 9);
    }
  });
});

describe('svar, som en studerende ville skrive dem', () => {
  /** The first exercise that shows exactly this. */
  function asked(g: ExerciseGenerator, level: Difficulty, given: string): ExerciseInstance {
    for (let seed = 1; seed < 3000; seed++) {
      const ex = g.generate(seed, level);
      if (ex.given === given) return ex;
    }
    throw new Error(`Never asks ${given}`);
  }
  const judge = (ex: ExerciseInstance, input: string, i = 0): string => {
    const a = ex.answers[i]!;
    const parsed = parseAnswer(parser, input, a.label, parseOptions(a));
    if (!parsed.ok) return parsed.error;
    const { status, mistakeId } = validateAnswer(a, parsed.expr);
    return mistakeId ?? status;
  };

  it.each([
    [angleConversionGenerator, 1, String.raw`\theta = 150°`, {
      [String.raw`\frac{5\pi}{6}`]: 'correct', [String.raw`\frac{5}{6}\pi`]: 'correct', [String.raw`5\pi/6`]: 'correct', [String.raw`\theta = \frac{5\pi}{6}`]: 'correct',
      [String.raw`\frac{150\pi}{180}`]: 'incomplete', [String.raw`\pi - \frac{\pi}{6}`]: 'incomplete', '2{,}618': 'approximate',
      [String.raw`\frac{5}{6}`]: 'trigNoPi', [String.raw`\frac{5\pi}{12}`]: 'trigHalfTurn', [String.raw`\frac{27000}{\pi}`]: 'trigInverseConversion',
    }],
    [angleConversionGenerator, 2, String.raw`\theta = -\frac{3\pi}{4}`, { '-135': 'correct', '135': 'trigSignDropped', '225': 'trigTurnsDropped', '-270': 'trigHalfTurn', [String.raw`-135\pi`]: 'trigPiLeft' }],
    [trigValuesGenerator, 1, String.raw`\sin\left(\frac{\pi}{4}\right)`, {
      [String.raw`\frac{\sqrt{2}}{2}`]: 'correct', [String.raw`\frac{1}{\sqrt{2}}`]: 'correct', [String.raw`\frac12\sqrt2`]: 'correct',
      [String.raw`\sin\left(\frac{\pi}{4}\right)`]: 'incomplete', [String.raw`\cos\left(\frac{\pi}{4}\right)`]: 'incomplete', '0{,}71': 'approximate', [String.raw`\frac{1}{2}`]: 'trigProportional',
    }],
    [trigValuesGenerator, 1, String.raw`\cos\left(\frac{\pi}{3}\right)`, { [String.raw`\frac{1}{2}`]: 'correct', '0{,}5': 'correct', [String.raw`\sin\left(\frac{\pi}{6}\right)`]: 'incomplete', [String.raw`\frac{\sqrt{3}}{2}`]: 'trigSinCosSwap' }],
    [trigValuesGenerator, 1, String.raw`\tan\left(\frac{\pi}{6}\right)`, { [String.raw`\frac{1}{\sqrt{3}}`]: 'correct', [String.raw`\frac{\sqrt{3}}{3}`]: 'correct', [String.raw`\sqrt{3}`]: 'trigTanInverted', [String.raw`-\frac{\sqrt{3}}{3}`]: 'trigQuadrantSign' }],
    [trigEquationGenerator, 1, String.raw`\sin x = \frac{1}{2}`, {
      [String.raw`\frac{\pi}{6}`]: 'correct', [String.raw`\frac{\pi}{6} + 2\pi`]: 'trigOutsideInterval',
      [String.raw`\pi - \frac{5\pi}{6}`]: 'incomplete', '30': 'trigDegrees', [String.raw`\frac{\pi}{3}`]: 'trigSinCosSwap', [String.raw`\frac{7\pi}{6}`]: 'trigWrongSymmetry',
    }],
  ] as const)('%# judges the answers', (generator, level, given, inputs) => {
    const ex = asked(generator, level, given);
    expect(Object.fromEntries(Object.keys(inputs).map((input) => [input, judge(ex, input)]))).toEqual(inputs);
  });

  it('takes an exact decimal for a time, but not a rounded one', () => {
    const mains = asked(harmonicOscillationGenerator, 1, String.raw`f(t) = 5 + 4\cos(100\pi t)`);
    expect(['0{,}02', String.raw`\frac{1}{50}`, String.raw`\frac{2\pi}{100\pi}`, '50', '0{,}01'].map((s) => judge(mains, s, 1))).toEqual(['correct', 'correct', 'incomplete', 'trigFrequency', 'trigHalfPeriod']);
    const other = asked(harmonicOscillationGenerator, 1, String.raw`f(t) = 4\sin(3 t) + 8`);
    expect([String.raw`\frac{2\pi}{3}`, '2{,}09'].map((s) => judge(other, s, 1))).toEqual(['correct', 'approximate']);
  });

  it('takes fractions from a triangle with both signs written in front or above', () => {
    const ex = asked(trigValuesGenerator, 3, String.raw`\sin\theta = \frac{3}{5}, \quad \frac{\pi}{2} < \theta < \pi`);
    expect([String.raw`-\frac{4}{5}`, String.raw`\frac{-4}{5}`, String.raw`\frac{4}{5}`, String.raw`\frac{16}{25}`, String.raw`\frac{2}{5}`].map((s) => judge(ex, s))).toEqual(['correct', 'correct', 'trigQuadrantSign', 'trigNoRoot', 'trigLinearPythagoras']);
    expect([String.raw`-\frac{3}{4}`, String.raw`-\frac{4}{3}`, String.raw`\frac{3}{4}`].map((s) => judge(ex, s, 1))).toEqual(['correct', 'trigTanInverted', 'trigQuadrantSign']);
  });
});
