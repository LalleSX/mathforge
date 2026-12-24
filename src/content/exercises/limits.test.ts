/** Besides the common rules: the displayed question and the solution are read back, and calculated close to the limit point. */
import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { Env } from '@/engine/expressions/evaluate.ts';
import { compile, evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { createLatexParser } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseAnswer, ExerciseGenerator, ExerciseInstance } from '@/engine/generation/types.ts';
import { rightOption } from '@/engine/generation/types.ts';
import { testChapter } from './generatorTests.ts';
import { continuityParameterGenerator, limitAtInfinityGenerator, limitAtPointGenerator, oneSidedLimitGenerator } from './limits.ts';

testChapter('limits');

type Fn = (x: number) => number;
const t = String.raw;
const parser = createLatexParser(new LatexSyntax());
const exercises = (generator: ExerciseGenerator, count = 40): ExerciseInstance[] =>
  generator.difficulties.flatMap((d) => Array.from({ length: count }, (_, i) => generator.generate(1 + i * 37, d)));
const value = (answer: ExerciseAnswer): number => compile(answer.expected)(0);

/** What has been read already. Parsing takes time, and the same formulas and numbers come again and again. */
const known = new Map<string, Expr>();
function parse(latex: string): Expr {
  const parsed = parser.parse(latex.replaceAll(t`\dfrac`, t`\frac`).replaceAll(t`\,`, t`\cdot `), { variables: ['x', 'h', 't', 'a', 'b', 'L'] });
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
  known.set(latex, parsed.expr);
  return parsed.expr;
}

/** A displayed formula as a function of its variable x, h or t, with values for the constants in it. */
function read(latex: string, constants: Env = {}): Fn {
  const expr = known.get(latex) ?? parse(latex);
  return (x) => evaluate(expr, { x, h: x, t: x, ...constants });
}

/** What the variable approaches, and from which sides. */
function place(ex: ExerciseInstance): { at: number; sides: readonly number[] } {
  const [, minus, end, side] = /(?:\\to|x =) (-?)(\\infty|\d+)(\^[+-])?/.exec(`${ex.given} ${ex.prompt}`)!;
  const at = Number(minus + end!.replace(t`\infty`, 'Infinity'));
  return { at, sides: at === Infinity || side === '^+' ? [1] : at === -Infinity || side === '^-' ? [-1] : [-1, 1] };
}

const RELATIONS: Readonly<Record<string, (u: number, v: number) => boolean>> = {
  '<': (u, v) => u < v,
  '>': (u, v) => u > v,
  '=': (u, v) => u === v,
  [t`\le`]: (u, v) => u <= v,
  [t`\ge`]: (u, v) => u >= v,
  [t`\neq`]: (u, v) => u !== v,
};

/** A function written with cases. At every x exactly one of the conditions must hold, such as 0 < x \le 3. */
function readCases(latex: string, constants: Env): Fn {
  const [, f, whereF, g, whereG] = /^f\(x\) = \\begin\{cases\} (.+), & (.+) \\\\\[4pt\] (.+), & (.+) \\end\{cases\}$/.exec(latex)!;
  const pieces = [[read(f!, constants), whereF!], [read(g!, constants), whereG!]] as const;
  return (x) => {
    const valid = pieces.filter(([, where]) => {
      const parts = where.replace('x', String(x)).split(' ');
      return parts.every((part, i) => i % 2 === 0 || RELATIONS[part]!(Number(parts[i - 1]), Number(parts[i + 1])));
    });
    expect(valid.length, `${latex} for x = ${x}`).toBe(1);
    return valid[0]![0](x);
  };
}

describe('grænseværdier og kontinuitet', () => {
  it('has values close to the answer on both sides of the point, but none in it', () => {
    for (const ex of exercises(limitAtPointGenerator)) {
      const f = read(ex.given!.replace(/^L = \\lim_\{.*?\} /, ''));
      const { at } = place(ex);
      expect(f(at), ex.given).toBeNaN();
      expect((f(at - 1e-3) + f(at + 1e-3)) / 2, ex.given).toBeCloseTo(value(ex.answers[0]!), 3);
    }
  });

  it('has values close to the answer far out on the axis', () => {
    for (const ex of exercises(limitAtInfinityGenerator)) {
      const f = read(ex.given!.replace(/^L = \\lim_\{.*?\} |^\w\(t\) = /, ''));
      // An exponential function soon gets too large to calculate with.
      const values = [1, 2, 3, 4, 5, 6].map((k) => f(place(ex).sides[0]! * 10 ** k)).filter(Number.isFinite);
      expect(values.at(-1), ex.given).toBeCloseTo(value(ex.answers[0]!), 3);
    }
  });

  it('offers exactly one option that fits the values on the side that is asked about', () => {
    const claim = (text: string): number => (text.includes('infty') ? (text.includes('-') ? -Infinity : Infinity) : read(text.slice(1, -1))(0));
    for (const ex of exercises(oneSidedLimitGenerator)) {
      const f = read(ex.given!.replace(/^\\lim_\{.*?\} /, ''));
      const { at, sides } = place(ex);
      const [near, nearer] = [1e-3, 1e-6].map((d) => f(at + sides[0]! * d)) as [number, number];
      // Close to a pole, and for a logarithm, the values keep moving. Only e^(1/x) gets too large to calculate with.
      const observed = Number.isNaN(nearer) ? Infinity : Math.abs(nearer - near) < 0.1 ? nearer : (nearer - near) * Infinity;
      const fitting = ex.answers[0]!.options!.filter((o) => claim(o.text) === observed || Math.abs(claim(o.text) - observed) < 1e-3);
      expect(fitting, ex.given).toEqual([rightOption(ex.answers[0]!)]);
    }
  });

  it('has constants that remove the jump, and the bend when that is asked for', () => {
    const d = 1e-5;
    for (const ex of exercises(continuityParameterGenerator)) {
      const { at } = place(ex);
      const [a, b = 0] = ex.answers.map(value) as [number, number?];
      const slopes = (f: Fn): [left: number, right: number] => [(f(at) - f(at - d)) / d, (f(at + d) - f(at)) / d];
      const f = readCases(ex.given!, { a, b });
      expect(f(at - d), ex.given).toBeCloseTo(f(at), 3);
      expect(f(at + d), ex.given).toBeCloseTo(f(at), 3);
      if (ex.answers.length === 2) expect(slopes(f)[0], ex.given).toBeCloseTo(slopes(f)[1], 2);
      // Another a gives a jump or a bend.
      const [left, right] = slopes(readCases(ex.given!, { a: a + 1, b }));
      expect(Math.abs(left - right), ex.given).toBeGreaterThan(0.5);
    }
  });

  it('writes only equations that hold in the solutions', () => {
    let equations = 0;
    for (const ex of [limitAtPointGenerator, limitAtInfinityGenerator, oneSidedLimitGenerator, continuityParameterGenerator].flatMap((g) => exercises(g, 12))) {
      const { at, sides } = place(ex);
      const points = sides.map((side) => (Number.isFinite(at) ? at + side / 10 : side * 20));
      const constants = ex.answers[0]!.kind === 'choice' ? {} : Object.fromEntries(ex.answers.map((answer) => [answer.label.replace(' =', ''), value(answer)]));
      for (const { latex = '' } of ex.solution) {
        const lines = latex.replace(/\\(begin|end)\{aligned\}|&|\\text\{.*?\}\\;\\;|^x = .*?: \\quad/g, '').split(/\\\\|\\quad\\Leftrightarrow\\quad/);
        // The conclusion lim … = ∞ is not an equation between numbers.
        for (const line of lines.filter((l) => l.includes(' = ') && !l.includes(t`\lim`))) {
          const [first, ...rest] = line.replace(/f'\(.*?\)/, 'L').split(' = ').map((side) => read(side, constants)) as [Fn, ...Fn[]];
          for (const x of points) for (const side of rest) expect(Math.abs(side(x) - first(x)), `${ex.given}: ${line}`).toBeLessThan(1e-9 * Math.max(1, Math.abs(first(x))));
          equations++;
        }
      }
    }
    expect(equations).toBeGreaterThan(200);
  });
});
