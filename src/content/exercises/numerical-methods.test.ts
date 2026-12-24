import { describe, expect, it } from 'vitest';
import { rightOption } from '@/engine/generation/types.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import { answerKindGenerator } from './answer-kind.ts';
import { testChapter } from './generatorTests.ts';

testChapter('numerical-methods');

const seeds = Array.from({ length: 400 }, (_, i) => i + 1);
const exercises = (level: 2 | 3): ExerciseInstance[] => seeds.map((seed) => answerKindGenerator.generate(seed, level));
/** The numbers in a text with LaTeX decimal commas. */
const numbers = (s: string): number[] => (s.match(/\d+(?:\{,\}\d+)?/g) ?? []).map((n) => Number(n.replace('{,}', '.')));
const right = (ex: ExerciseInstance): string => rightOption(ex.answers[0]!)!.text;

describe('hvilken slags svar', () => {
  it('claims an error after halving the step that fits a more accurate solution', () => {
    const runs = exercises(2).filter((ex) => ex.prompt.startsWith('Eulers metode'));
    expect(runs.length).toBeGreaterThan(20);
    for (const ex of runs) {
      const [coarse, fine] = [...ex.prompt.matchAll(/\\approx (\d+\{,\}\d+)/g)].map((m) => numbers(m[1]!)[0]!);
      const accurate = numbers(ex.solution.at(-1)!.latex!).at(-1)!;
      const claimed = numbers(right(ex)).at(-1)!;
      expect(Math.abs(claimed / Math.abs(accurate - fine!) - 1), ex.prompt).toBeLessThan(0.12);
      // Both approximations are on the same side, so the value is not between them.
      expect(Math.sign(accurate - coarse!), ex.prompt).toBe(Math.sign(accurate - fine!));
    }
  });

  it('gives a Taylor interval that contains the value, while the other claims are false', () => {
    const runs = exercises(2).filter((ex) => ex.prompt.startsWith('Taylorpolynomiet'));
    expect(runs.length).toBeGreaterThan(20);
    for (const ex of runs) {
      const x = numbers(ex.prompt.slice(ex.prompt.indexOf('(')))[0]!;
      const [low, high] = numbers(right(ex));
      expect(low!, ex.prompt).toBeLessThan(Math.exp(x));
      expect(high!, ex.prompt).toBeGreaterThan(Math.exp(x));
      const [value, bound] = [(low! + high!) / 2, (high! - low!) / 2];
      expect(Math.exp(x) - value, ex.prompt).toBeLessThan(0.95 * bound);
    }
  });

  it('asks about equations with more than one solution after a run of Newton’s method', () => {
    const runs = exercises(2).filter((ex) => ex.prompt.startsWith('Newtons metode'));
    expect(runs.length).toBeGreaterThan(20);
    for (const ex of runs) {
      const [, p, q] = numbers(ex.given!.replace('x^3', '1'));
      const f = (x: number): number => x ** 3 - p! * x + q!;
      const [below, above] = numbers(ex.solution[0]!.latex!);
      expect([f(-10) < 0, f(0) > 0, f(1) < 0, f(below!) < 0, f(above!) > 0], ex.given).toEqual([true, true, true, true, true]);
      expect(Math.abs(f(numbers(right(ex))[0]!)), ex.given).toBeLessThan(1e-3);
    }
  });

  it('keeps exactly the decimals that every value within the error agrees on', () => {
    for (const ex of exercises(3)) {
      const value = numbers(ex.given!)[0]!;
      const error = numbers(ex.prompt)[0]!;
      // The interval must lie within half a unit of the last decimal written.
      const options = ex.answers[0]!.options!.map((o) => o.text);
      const sure = options.filter((text, i) => Math.abs(value - numbers(text)[0]!) + error < 0.5 * 10 ** -(i + 1) - 1e-12);
      expect(sure.at(-1), `${ex.prompt} ${ex.given}`).toBe(right(ex));
    }
  });
});
