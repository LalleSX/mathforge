import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { compile } from '@/engine/expressions/evaluate.ts';
import { add, sym } from '@/engine/expressions/expr.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance } from '@/engine/generation/types.ts';
import type { AnswerValidation } from '@/engine/validation/answer.ts';
import { parseOptions, validateAnswer } from '@/engine/validation/answer.ts';
import { testChapter } from './generatorTests.ts';
import { antiderivativeGenerator, antiderivativePointGenerator, areaGenerator, definiteIntegralGenerator } from './integral-calculus.ts';

testChapter('integral-calculus');

/*
 * The generators integrate symbolically. Below, the question is read as it is
 * displayed, and the answer is checked with numbers only: the slope of an
 * antiderivative, and a sum of thin strips for an integral or an area.
 */

type Fn = (x: number) => number;

const parser = createLatexParser(new LatexSyntax());

/** A displayed expression as a function of its variable, with C = 0. */
function read(latex: string, variable = 'x'): Fn {
  const parsed = parser.parse(latex, { variables: [variable, 'C'] });
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
  return compile(parsed.expr, variable, { C: 0 });
}

const valueOf = (latex: string): number => read(latex)(0);
const rightSide = (equation: string): string => equation.slice(equation.indexOf('=') + 1).trim();
/** The equations and conditions a question consists of. */
const partsOf = (ex: ExerciseInstance): string[] => ex.given!.split(',\\quad ');
const answerOf = (ex: ExerciseInstance): string => rightSide(ex.answers[0]!.latex);

const SEEDS = Array.from({ length: 40 }, (_, i) => 500 + i);
const exercises = (generator: ExerciseGenerator, level: Difficulty, seeds = SEEDS): ExerciseInstance[] => seeds.map((seed) => generator.generate(seed, level));

/** Is F' = f wherever both can be computed? */
function hasSlope(F: Fn, f: Fn, about: string): void {
  const h = 1e-4;
  const points = [-4.3, -2.7, -1.6, -0.7, -0.3, 0.2, 0.45, 0.8, 1.35, 2.2, 3.1, 4.6, 5.7].filter((x) => [f(x), F(x - h), F(x + h)].every(Number.isFinite));
  expect(points.length, about).toBeGreaterThanOrEqual(3);
  const errors = points.map((x) => Math.abs((F(x + h) - F(x - h)) / (2 * h) - f(x)) / (1 + Math.abs(f(x))));
  expect(Math.max(...errors), about).toBeLessThan(1e-4);
}

/** Many thin strips. They are narrowest at the ends, where a root may be steep. */
function strips(f: Fn, a: number, b: number, n = 1500): number {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    sum += f(a + (b - a) * u * u * (3 - 2 * u)) * 6 * u * (1 - u);
  }
  return (sum * (b - a)) / n;
}

const isClose = (actual: number, expected: number, about: string): void => expect(Math.abs(actual - expected) / (1 + Math.abs(expected)), about).toBeLessThan(1e-4);

/** The two limits in `\int_{a}^{b} …`, which may contain braces themselves, and what follows them. */
function limitsOf(latex: string): { readonly a: number; readonly b: number; readonly rest: string } {
  const group = (from: number): number => {
    let depth = 0;
    for (let i = from; i < latex.length; i++) {
      if (latex[i] === '{') depth++;
      if (latex[i] === '}' && --depth === 0) return i;
    }
    throw new Error(latex);
  };
  const start = latex.indexOf('_{') + 1;
  const middle = group(start);
  const end = group(middle + 2);
  return { a: valueOf(latex.slice(start + 1, middle)), b: valueOf(latex.slice(middle + 3, end)), rest: latex.slice(end + 1) };
}

/** The interval in `fra $x = a$ til $x = b$`. */
function intervalOf(prompt: string): readonly [number, number] | null {
  const found = /fra \$x = (.+?)\$ til \$x = (.+?)\$/.exec(prompt);
  return found && [valueOf(found[1]!), valueOf(found[2]!)];
}

describe('stamfunktioner', () => {
  it.each(antiderivativeGenerator.difficulties)('have the integrand as their slope at level %i', (level) => {
    for (const ex of exercises(antiderivativeGenerator, level)) hasSlope(read(answerOf(ex)), read(rightSide(partsOf(ex)[0]!)), ex.given!);
  });

  it('go through the point', () => {
    for (const level of antiderivativePointGenerator.difficulties)
      for (const ex of exercises(antiderivativePointGenerator, level)) {
        const [f, condition] = partsOf(ex) as [string, string | undefined];
        const variable = f[f.indexOf('(') + 1]!;
        const F = read(answerOf(ex), variable);
        hasSlope(F, read(rightSide(f), variable), ex.given!);
        const [x0, y0] = variable === 'x' ? /P(?:\\left)?\((.+?),\\,(.+?)(?:\\right)?\)\$/.exec(ex.prompt)!.slice(1) : [/\((.+?)\)/.exec(condition!)![1]!, rightSide(condition!)];
        isClose(F(valueOf(x0!)), valueOf(y0!), ex.prompt + ex.given!);
      }
  });

  it('are recognised as the same mistake with and without a constant', () => {
    for (const level of antiderivativeGenerator.difficulties)
      for (const ex of exercises(antiderivativeGenerator, level, [1, 2, 3])) {
        const answer = ex.answers[0]!;
        for (const { id, expr } of answer.mistakes!) {
          const ids = [expr, add(expr, sym('C'))].map((e) => validateAnswer(answer, e).mistakeId);
          expect(ids[0], `${ex.given} ${id}`).toBeTruthy();
          expect(ids[1], `${ex.given} ${id}`).toBe(ids[0]);
        }
      }
  });
});

describe('bestemte integraler', () => {
  it.each([1, 2, 3] as const)('are what many thin strips add up to at level %i', (level) => {
    for (const ex of exercises(definiteIntegralGenerator, level)) {
      const { a, b, rest } = limitsOf(ex.given!);
      expect(b, ex.given!).toBeGreaterThan(a);
      isClose(valueOf(answerOf(ex)), strips(read(rest.replace('\\,\\mathrm{d}x', '')), a, b), ex.given!);
    }
  });

  it('are divided by the length of the interval in a mean', () => {
    for (const ex of exercises(definiteIntegralGenerator, 4)) {
      const [f, period] = partsOf(ex) as [string, string | undefined];
      const [a, b] = intervalOf(ex.prompt) ?? [0, valueOf(period!.slice(period!.lastIndexOf('\\le') + 3))];
      const mean = strips(read(rightSide(f), f[f.indexOf('(') + 1]), a, b) / (b - a);
      isClose(valueOf(answerOf(ex)), mean, ex.given!);
    }
  });
});

describe('arealer', () => {
  /** The whole numbers where a function is 0. The crossings that are not given are chosen that way. */
  const wholeZeros = (f: Fn): number[] => Array.from({ length: 61 }, (_, i) => i - 20).filter((x) => Math.abs(f(x)) < 1e-9);

  it.each(areaGenerator.difficulties)('are what many thin strips between the graphs add up to at level %i', (level) => {
    for (const ex of exercises(areaGenerator, level)) {
      const [f, g = () => 0] = partsOf(ex).map((part) => read(rightSide(part)));
      const gap: Fn = (x) => Math.abs(f!(x) - g(x));
      let area: number;
      if (ex.prompt.includes('første kvadrant')) {
        // Below both graphs, from the origin to where the line meets the axis.
        const [end] = wholeZeros(g).filter((x) => x > 0);
        area = strips((x) => Math.min(f!(x), g(x)), 0, end!);
      } else {
        const crossings = wholeZeros((x) => f!(x) - g(x));
        const [a, b] = intervalOf(ex.prompt) ?? [crossings[0]!, crossings.at(-1)!];
        if (!intervalOf(ex.prompt)) expect(crossings.length, ex.given!).toBe(ex.prompt.includes('to områder') ? 3 : 2);
        area = strips(gap, a, b);
      }
      expect(area, ex.given!).toBeGreaterThan(0);
      isClose(valueOf(answerOf(ex)), area, `${ex.prompt} ${ex.given}`);
    }
  });
});

describe('svar, som en studerende skriver dem', () => {
  const t = String.raw;
  function judge(generator: ExerciseGenerator, level: Difficulty, seed: number, latex: string): AnswerValidation {
    const answer = generator.generate(seed, level).answers[0]!;
    const parsed = parseAnswer(parser, latex, answer.label, parseOptions(answer));
    if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
    return validateAnswer(answer, parsed.expr);
  }

  it.each([
    // 3x² − 12√x, 1/x with x > 0, and 3/(4 − x) with x < 4
    [antiderivativeGenerator, 1, 3, [t`x^3-8x\sqrt{x}+C`, t`F(x)=x^3-8\sqrt{x^3}+k`, t`x^2\left(x-\frac{8}{\sqrt{x}}\right)+C`]],
    [antiderivativeGenerator, 1, 2, [t`3x^2+3x-6\ln x+C`, t`3x^2+3x-\ln(x^6)+C`]],
    [antiderivativeGenerator, 3, 4, [t`-3\ln(4-x)+C`, t`3\ln\frac{1}{4-x}+C`]],
    [antiderivativeGenerator, 4, 1, [t`(\ln x)^3+C`, t`\ln(x)^3+C`]],
    [antiderivativeGenerator, 5, 2, [t`\frac{x^3}{9}(3\ln x-1)+C`]],
    // 3e − 1, where 3e-1 is not 0,3, and 2 ln 2
    [definiteIntegralGenerator, 2, 11, [t`3e-1`, t`-1+3\mathrm{e}`]],
    [definiteIntegralGenerator, 2, 3, [t`\ln 4`, t`\ln 8-\ln 2`]],
    [definiteIntegralGenerator, 3, 1, [t`4e-4e^{-1}`, t`4\left(e-\frac{1}{e}\right)`]],
    [areaGenerator, 3, 29, [t`2(\sqrt{2}-1)`]],
  ] as const)('accepts other ways of writing the answer, case %#', (generator, level, seed, answers) => {
    for (const latex of answers) expect(judge(generator, level, seed, latex).status, latex).toBe('correct');
  });

  it('asks for the last calculations', () => {
    expect(judge(definiteIntegralGenerator, 2, 11, t`3e+2-3e^0`).issue).toBe('not-evaluated');
    expect(judge(definiteIntegralGenerator, 2, 12, t`4\arctan(1)-4\arctan(-1)`).issue).toBe('not-evaluated');
    expect(judge(definiteIntegralGenerator, 2, 3, t`\ln(3\cdot 2+2)-\ln(3\cdot 0+2)`).issue).toBe('not-evaluated');
    expect(judge(definiteIntegralGenerator, 2, 13, t`\sin\frac{\pi}{2}-\sin\frac{\pi}{6}`).issue).toBe('not-fraction');
  });

  it('does not accept a logarithm that is undefined where the function is considered', () => {
    expect(judge(antiderivativeGenerator, 3, 4, t`-3\ln(x-4)+C`).status).toBe('undetermined');
    expect(judge(antiderivativeGenerator, 1, 2, t`3x^2+3x-6\ln(-x)+C`).status).toBe('undetermined');
  });

  it('recognises a mistake in only one of the terms, and c · ln x that is only differentiated', () => {
    expect(judge(antiderivativeGenerator, 1, 3, t`x^3-12x\sqrt{x}+C`).mistakeId).toBe('intNotDivided');
    expect(judge(antiderivativeGenerator, 5, 29, t`\frac{4}{x}+C`).mistakeId).toBe('intDifferentiated');
  });
});
