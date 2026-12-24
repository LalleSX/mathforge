import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { CompiledFn } from '@/engine/expressions/evaluate.ts';
import { compile } from '@/engine/expressions/evaluate.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import { parseOptions, validateAnswer } from '@/engine/validation/answer.ts';
import { compositeGenerator, domainGenerator, inverseGenerator, lineGenerator, transformationGenerator, vertexGenerator } from './functions.ts';
import { testChapter } from './generatorTests.ts';

testChapter('functions');

// The checks below read the question as the learner sees it, and confirm the
// answer by another method than the one the generator used to build it.

const SEEDS = Array.from({ length: 40 }, (_, i) => 77 + i * 104729);
const parser = createLatexParser(new LatexSyntax());

function read(latex: string): CompiledFn {
  const parsed = parser.parse(latex);
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
  return compile(parsed.expr);
}

/** The displayed parts of a question, such as f(x) = … and g(x) = …. */
const parts = (ex: ExerciseInstance): string[] => ex.given!.split(/,(?:\\allowbreak)?\\quad\s*/).map((p) => (p.startsWith('{') ? p.slice(1, -1) : p));
/** The functions defined in a question, by name. */
const functions = (ex: ExerciseInstance): Record<string, CompiledFn> => Object.fromEntries(parts(ex).map((p) => p.split('(x) = ')).map(([name, formula]) => [name, read(formula!)]));
const points = (ex: ExerciseInstance): Array<[number, number]> => [...ex.given!.matchAll(/[PQ]\((-?\d+), (-?\d+)\)/g)].map(([, x, y]) => [Number(x), Number(y)]);
const answers = (ex: ExerciseInstance): CompiledFn[] => ex.answers.map((a) => compile(a.expected));

const RELATIONS: Record<string, (a: number, b: number) => boolean> = {
  '<': (a, b) => a < b,
  '>': (a, b) => a > b,
  '\\le': (a, b) => a <= b,
  '\\ge': (a, b) => a >= b,
  '\\ne': (a, b) => a !== b,
};

/** The condition in a text such as "$x \ge 1$ og $x \ne 3$" or "$-2 < x \le 3$". */
function condition(text: string): (x: number) => boolean {
  if (text === 'Alle $x$') return () => true;
  for (const word of [' og ', ' eller ']) {
    if (!text.includes(word)) continue;
    const both = text.split(word).map(condition);
    return (x) => (word === ' og ' ? both.every((c) => c(x)) : both.some((c) => c(x)));
  }
  const tokens = text.replaceAll('$', '').split(' ');
  const values = tokens.map((s) => (s === 'x' || s in RELATIONS ? null : read(s)(0)));
  return (x) => tokens.every((s, i) => !(s in RELATIONS) || RELATIONS[s]!(values[i - 1] ?? x, values[i + 1] ?? x));
}

/** A set in interval notation, or all real numbers except one. */
function set(latex: string): (x: number) => boolean {
  const except = /\\setminus \\\{(.+)\\\}/.exec(latex);
  if (except) return (x) => x !== Number(except[1]);
  const end = (s: string): number => (s.endsWith('\\infty') ? (s.startsWith('-') ? -Infinity : Infinity) : Number(s));
  const intervals = [...latex.matchAll(/\\left([[\]])(.+?); (.+?)\\right([[\]])/g)];
  return (x) => intervals.some(([, left, lo, hi, right]) => (left === '[' ? x >= end(lo!) : x > end(lo!)) && (right === ']' ? x <= end(hi!) : x < end(hi!)));
}

/** Every half unit, so that boundaries and the numbers next to them are tested. */
const GRID = Array.from({ length: 61 }, (_, i) => -15 + i / 2);
const near = (a: number, b: number): boolean => (Number.isNaN(a) && Number.isNaN(b)) || Math.abs(a - b) <= 1e-9 * (1 + Math.abs(b));

describe('line-through-points', () => {
  it.each([1, 2] as const)('passes through both points at difficulty %i', (d) => {
    for (const ex of SEEDS.map((s) => lineGenerator.generate(s, d))) {
      const [line] = answers(ex);
      expect(points(ex)).toHaveLength(2);
      for (const [x, y] of points(ex)) expect(line!(x), ex.given).toBeCloseTo(y, 9);
    }
  });

  it('passes through P in the direction that is asked for', () => {
    const slope = (h: CompiledFn): number => h(1) - h(0);
    for (const ex of SEEDS.map((s) => lineGenerator.generate(s, 3))) {
      const [line] = answers(ex);
      const [[x, y]] = points(ex) as [[number, number]];
      const given = read(parts(ex)[0]!.replace(/^.*y = /, ''));
      expect(line!(x), ex.given).toBeCloseTo(y, 9);
      if (ex.prompt.includes('vinkelret på')) expect(slope(line!) * slope(given), ex.given).toBeCloseTo(-1, 9);
      else {
        expect(ex.prompt).toContain('parallel med');
        expect(slope(line!), ex.given).toBeCloseTo(slope(given), 9);
      }
      // P is not on the given line, so the two lines differ.
      expect(given(x), ex.given).not.toBeCloseTo(y, 9);
    }
  });
});

describe('parabola-vertex', () => {
  it.each([1, 2, 3] as const)('finds the point the parabola is symmetric about at difficulty %i', (d) => {
    for (const ex of SEEDS.map((s) => vertexGenerator.generate(s, d))) {
      const f = functions(ex).f!;
      const [x, y] = answers(ex).map((a) => a(0)) as [number, number];
      expect(f(x), ex.given).toBeCloseTo(y, 9);
      for (const h of [0.5, 2, 7]) expect(f(x + h), ex.given).toBeCloseTo(f(x - h), 7);
      expect(JSON.stringify(ex.solution), ex.given).toContain(f(x + 1) > y ? 'mindste værdi' : 'største værdi');
    }
  });
});

describe('function-domain', () => {
  it.each([1, 2, 3] as const)('marks exactly the numbers where f can be evaluated at difficulty %i', (d) => {
    for (const ex of SEEDS.map((s) => domainGenerator.generate(s, d))) {
      const f = functions(ex).f!;
      const defined = GRID.map((x) => !Number.isNaN(f(x)));
      const right = answers(ex)[0]!(0) - 1;
      ex.answers[0]!.options!.forEach((option, i) => {
        const chosen = GRID.map(condition(option.text));
        if (i === right) expect(chosen, `${ex.given}: ${option.text}`).toEqual(defined);
        else expect(chosen, `${ex.given}: ${option.text}`).not.toEqual(defined);
      });
      const written = ex.solution.at(-1)!.latex!;
      expect(GRID.map(set(written)), `${ex.given}: ${written}`).toEqual(defined);
    }
  });
});

describe('composite-function', () => {
  it.each([1, 2] as const)('agrees with calculating from the inside out at difficulty %i', (d) => {
    const orders = new Set<string>();
    for (const ex of SEEDS.map((s) => compositeGenerator.generate(s, d))) {
      const [call, outer, inner] = /([fg])\(([fg])\(x\)\)/.exec(ex.prompt)!;
      const { [outer!]: last, [inner!]: first } = functions(ex);
      const [composed] = answers(ex);
      expect(ex.answers[0]!.label).toBe(`${call} =`);
      expect(GRID.filter((x) => !near(composed!(x), last!(first!(x)))), `${ex.given}: ${ex.answers[0]!.latex}`).toEqual([]);
      orders.add(outer!);
    }
    expect(orders.size).toBe(2);
  });

  // It takes an x where both orders are defined to tell them apart. With 5 - 2√x and √(5 - 2x) there may be none, as the last seeds once showed.
  it.each([1, 2] as const)('recognises the wrong order at difficulty %i', (d) => {
    for (const ex of [...SEEDS, 12816, 64352, 270246, 642439].map((s) => compositeGenerator.generate(s, d))) expect(ex.answers[0]!.mistakes!.map((m) => m.id), ex.given).toContain('funcCompositionOrder');
  });

  it('finds an outer function that gives h back', () => {
    for (const ex of SEEDS.map((s) => compositeGenerator.generate(s, 3))) {
      const { h, g } = functions(ex);
      const [f] = answers(ex);
      expect(GRID.filter((x) => !near(f!(g!(x)), h!(x))), `${ex.given}: ${ex.answers[0]!.latex}`).toEqual([]);
    }
  });
});

describe('inverse-function', () => {
  it.each([1, 2, 3] as const)('undoes f on its domain, and has the range of f as its domain, at difficulty %i', (d) => {
    for (const ex of SEEDS.map((s) => inverseGenerator.generate(s, d))) {
      const f = functions(ex).f!;
      const inverse = answers(ex)[0]!;
      const about = `${ex.given}: ${ex.answers[0]!.latex}`;
      const allowed = condition(/defineret for (\$.+?\$)/.exec(ex.prompt)?.[1] ?? 'Alle $x$');
      const reached = condition(ex.solution.map((s) => /værdimængden for \$f\$: (\$.+?\$)/.exec(s.text ?? '')?.[1]).find(Boolean) ?? 'Alle $x$');
      // Every x comes back. Far from 0, rounding hides either e^x or the constant that is added to it.
      const lost = GRID.filter((x) => Math.abs(x) <= 5 && allowed(x) && Math.abs(inverse(f(x)) - x) > 1e-6);
      expect(lost, about).toEqual([]);
      // A number is a function value exactly when there is an allowed x that gives it.
      const isValue = (y: number): boolean => allowed(inverse(y)) && Math.abs(f(inverse(y)) - y) < 1e-6;
      expect(GRID.map(isValue), about).toEqual(GRID.map(reached));
    }
  });
});

describe('graph-transformation', () => {
  type Point = readonly [number, number];
  const STEP = /\$(\d+)\$ (til højre|til venstre|op|ned)|\$([xy])\$-aksen (ganges|divideres) med \$(\d+)\$/g;

  /** What one step in the question does to a point. */
  function move([, distance, way, axis, how, factor]: RegExpMatchArray): (p: Point) => Point {
    const [n, k] = [Number(distance), how === 'ganges' ? Number(factor) : 1 / Number(factor)];
    if (axis) return ([x, y]) => (axis === 'x' ? [x, k * y] : [k * x, y]);
    return ([x, y]) => (way === 'op' ? [x, y + n] : way === 'ned' ? [x, y - n] : [way === 'til højre' ? x + n : x - n, y]);
  }

  it.each([1, 2] as const)('moves every point of the graph as described at difficulty %i', (d) => {
    for (const ex of SEEDS.map((s) => transformationGenerator.generate(s, d))) {
      const f = functions(ex).f!;
      const [g] = answers(ex);
      const steps = [...ex.prompt.matchAll(STEP)].map(move);
      expect(steps, ex.prompt).toHaveLength(2);
      const moved = [-2.5, -1, 0.5, 1, 4].filter((x) => !Number.isNaN(f(x))).map((x) => steps.reduce<Point>((p, step) => step(p), [x, f(x)]));
      expect(moved.length).toBeGreaterThan(2);
      for (const [x, y] of moved) expect(near(g!(x), y), `${ex.prompt} ${ex.given}: ${ex.answers[0]!.latex}`).toBe(true);
    }
  });

  // √(x/3 - 6) is only defined from x = 18, and the validator tries smaller numbers. The last seeds once gave such a question.
  it('recognises a graph that is made wider instead of narrower', () => {
    const squeezed = [...SEEDS, 98447, 719698].map((s) => transformationGenerator.generate(s, 2)).filter((ex) => ex.prompt.includes('sammen vandret'));
    expect(squeezed.length).toBeGreaterThan(10);
    for (const ex of squeezed) expect(ex.answers[0]!.mistakes!.map((m) => m.id), ex.given).toContain('funcStretchDirection');
  });

  it('follows P to the point where g uses the same value of f', () => {
    for (const ex of SEEDS.map((s) => transformationGenerator.generate(s, 3))) {
      const [, a, inside, d] = /^g\(x\) = (-?\d*)f\((.+)\) ([+-] \d+)$/.exec(parts(ex)[0]!)!;
      const [[x0, y0]] = points(ex) as [[number, number]];
      const [x, y] = answers(ex).map((v) => v(0)) as [number, number];
      const factor = a === '' ? 1 : a === '-' ? -1 : Number(a);
      expect(read(inside!)(x), ex.given).toBeCloseTo(x0, 9);
      expect(factor * y0 + Number(d!.replace(' ', '')), ex.given).toBeCloseTo(y, 9);
    }
  });
});

describe('finished answers', () => {
  // A line from the solution where something is still left to do.
  it.each([
    ['a line that is not multiplied out', (s: number) => lineGenerator.generate(s, 2), 1],
    ['an inner function that is only inserted', (s: number) => compositeGenerator.generate(s, 1), 0],
  ] as const)('does not accept %s', (_name, generate, step) => {
    for (const ex of SEEDS.map(generate)) {
      const answer = ex.answers[0]!;
      // The first part of "y = 2(x - 1) + 3 = 2x + 1".
      const unfinished = ex.solution[step]!.latex!.split(' = ').slice(0, 2).join(' = ');
      const parsed = parseAnswer(parser, unfinished, answer.label, parseOptions(answer));
      expect(parsed.ok && validateAnswer(answer, parsed.expr).status, unfinished).toBe('incomplete');
    }
  });
});
