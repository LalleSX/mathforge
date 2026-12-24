/**
 * Besides the rules for every generator, each answer is checked once more from
 * what the learner sees: numbers and functions are read from the question, and
 * the answer is put back into it. No check repeats the generator's own formula.
 */
import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { compile } from '@/engine/expressions/evaluate.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance } from '@/engine/generation/types.ts';
import { isAccepted, parseOptions, validateAnswer } from '@/engine/validation/answer.ts';
import { exponentialEquationGenerator, exponentialGrowthGenerator, logarithmRulesGenerator } from './exp-log.ts';
import { testChapter } from './generatorTests.ts';

testChapter('exp-log');

const t = String.raw;
const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const parser = createLatexParser(new LatexSyntax());

// ---------- Reading the question ----------

/** Displayed LaTeX as a function of one variable. */
function read(latex: string, variable = 'x'): (x: number) => number {
  const parsed = parser.parse(latex, { variables: [variable] });
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.error}`);
  return compile(parsed.expr, variable);
}

const rightSide = (given: string): string => given.slice(given.indexOf('=') + 1);
const toNumber = (danish: string): number => Number(danish.replace('{,}', '.'));
/** Numbers that stand alone between dollar signs. A percentage counts as its number. */
const numbers = (text: string): number[] => [...text.matchAll(/\$(-?\d+(?:\{,\}\d+)?)(?:\\,\\%)?\$/g)].map((m) => toNumber(m[1]!));
const sign = (text: string): number => (/falde|sænker|udskiller|aftager/.test(text) ? -1 : 1);
const doubled = (text: string): number => (text.includes('fordobl') ? 2 : 1 / 2);

/** The amount after some changes, each a percentage of the amount reached. */
const grow = (start: number, changes: readonly number[]): number => changes.reduce((amount, p) => amount + (amount * p) / 100, start);
const repeat = (value: number, n: number): number[] => Array.from({ length: n }, () => value);
/** What is left of 1 after a time, halved once for every half-life. */
function halve(time: number, halfLife: number): number {
  let left = 1;
  for (let passed = 0; passed < time; passed += halfLife) left /= 2;
  return left;
}

// ---------- Checking the answer ----------

interface Question {
  readonly ex: ExerciseInstance;
  readonly prompt: string;
  readonly given: string;
  /** The answers as numbers, in the order of the fields. */
  readonly values: readonly number[];
  readonly same: (value: number, expected: number) => void;
}
type Check = readonly [wording: RegExp, check: (q: Question) => void];

/** Every exercise must match one wording, and every wording must turn up. */
function checkLevel(generator: ExerciseGenerator, difficulty: Difficulty, checks: readonly Check[]): void {
  it(`${generator.levels[difficulty]}: svaret passer i opgaven`, () => {
    const seen = new Set<RegExp>();
    for (const seed of SEEDS) {
      const ex = generator.generate(seed, difficulty);
      const about = `${ex.prompt} ${ex.given ?? ''} → ${ex.answers.map((a) => a.latex).join(', ')}`;
      const matching = checks.filter(([wording]) => wording.test(ex.prompt));
      expect(matching, about).toHaveLength(1);
      const [wording, check] = matching[0]!;
      seen.add(wording);
      check({
        ex,
        prompt: ex.prompt,
        given: ex.given ?? '',
        values: ex.answers.map((a) => compile(a.expected)(0)),
        same: (value, expected) => expect(Math.abs(value - expected), about).toBeLessThan(1e-9 * Math.max(1, Math.abs(expected))),
      });
    }
    expect(seen.size).toBe(checks.length);
  });
}

describe('exponential growth from the question', () => {
  checkLevel(exponentialGrowthGenerator, 1, [
    [/Bestem \$f\(x\)\$/, ({ ex, prompt, same }) => {
      const f = compile(ex.answers[0]!.expected);
      const [start, percent] = numbers(prompt);
      same(f(0), start!);
      for (const x of [0, 1, 5]) same(f(x + 1), grow(f(x), [sign(prompt) * percent!]));
    }],
    [/ændrer \$f\(x\)\$ sig/, ({ given, values, same }) => {
      const f = read(rightSide(given));
      same(grow(f(3), [values[0]!]), f(4));
    }],
    [/samlede ændring/, ({ prompt, values, same }) => {
      const changes = [...prompt.matchAll(/(stiger|vokser|falder)[^$]*\$([\d{},]+)\\,\\%\$/g)].map((m) => sign(m[1]!) * toNumber(m[2]!));
      same(100 + values[0]!, grow(100, changes.length > 1 ? changes : repeat(changes[0]!, numbers(prompt)[1]!)));
    }],
    [/Hvor stor har den været/, ({ prompt, values, same }) => {
      const [total, steps] = numbers(prompt);
      same(grow(100, repeat(values[0]!, steps!)), 100 + sign(prompt) * total!);
    }],
    [/Skriv tallet uden enhed/, ({ prompt, values, same }) => {
      const [percent, after] = numbers(prompt);
      same(grow(values[0]!, [sign(prompt) * percent!]), after!);
    }],
  ]);

  checkLevel(exponentialGrowthGenerator, 2, [
    [/To værdier/, ({ given, values: [a, b], same }) => {
      const points = [...given.matchAll(/f\((-?\d+)\) = (\d+)/g)];
      expect(points).toHaveLength(2);
      expect(a).toBeGreaterThan(0);
      for (const [, x, y] of points) same(b! * a! ** Number(x), Number(y));
    }],
  ]);

  checkLevel(exponentialGrowthGenerator, 3, [
    [/hvor meget \$x\$ skal vokse|kondensator/, ({ prompt, given, values, same }) => {
      const f = read(rightSide(given), given.startsWith('U(t)') ? 't' : 'x');
      for (const x of [0, 2.5]) same(f(x + values[0]!), doubled(prompt) * f(x));
    }],
    [/(vokser|stiger|falder) med .* Bestem (fordoblings|halverings)tiden/, ({ prompt, values, same }) => {
      same(grow(1, [sign(prompt) * numbers(prompt)[0]!]) ** values[0]!, doubled(prompt));
    }],
    [/hver gang der går/, ({ prompt, values, same }) => same(Math.exp(values[0]! * numbers(prompt)[0]!), doubled(prompt))],
    [/Hvor stor en andel/, ({ prompt, values, same }) => {
      const [halfLife, time] = numbers(prompt);
      same(values[0]!, halve(time!, halfLife!));
    }],
    [/^I løbet af/, ({ prompt, values, same }) => same(halve(numbers(prompt)[0]!, values[0]!), 1 / Number(/\\frac\{1\}\{(\d+)\}/.exec(prompt)![1]))],
  ]);

  const formFactor = (prompt: string): number => Number(/på formen \$(\d+)/.exec(prompt)![1]);
  checkLevel(exponentialGrowthGenerator, 4, [
    [/Hvad er \$k\$/, ({ prompt, given, values, same }) => {
      for (const x of [-1, 0.5, 2]) same(formFactor(prompt) * Math.exp(values[0]! * x), read(rightSide(given))(x));
    }],
    [/Hvad er \$a\$/, ({ prompt, given, values, same }) => {
      for (const x of [-1, 0.5, 2]) same(formFactor(prompt) * values[0]! ** x, read(rightSide(given))(x));
    }],
    [/Hvor mange procent/, ({ given, values, same }) => {
      const f = read(rightSide(given));
      same(grow(f(3), [values[0]!]), f(4));
    }],
  ]);
});

describe('logarithm rules from the question', () => {
  checkLevel(logarithmRulesGenerator, 1, [
    [/Bestem tallet \$a\$/, ({ given, values, same }) => same(read(given.split(' = ')[0]!)(0), (given.includes(t`\log`) ? Math.log10 : Math.log)(values[0]!))],
  ]);
  checkLevel(logarithmRulesGenerator, 2, [
    [/uden lommeregner/, ({ ex, given, values, same }) => {
      same(read(rightSide(given))(0), values[0]!);
      // The question has the same value, but copying it is no answer.
      const [answer] = ex.answers;
      const copied = parseAnswer(parser, given, answer!.label, parseOptions(answer!));
      expect(copied.ok && isAccepted(validateAnswer(answer!, copied.expr).status), given).toBe(false);
    }],
  ]);
  checkLevel(logarithmRulesGenerator, 3, [
    [/Bestem \$k\$ og \$n\$/, ({ given, values: [k, n], same }) => {
      for (const x of [0.4, 1, 3]) same(Math.log(k! * x ** n!), read(given)(x));
    }],
  ]);
});

describe('equations with the answer inserted', () => {
  /** The difference between the two sides. It is zero in a solution and not a number outside the domain. */
  const difference = (given: string): ((x: number) => number) => {
    const [left, right] = given.split('=').map((side) => read(side));
    return (x) => left!(x) - right!(x);
  };
  const solves = ({ given, values, same }: Question): void => values.forEach((x) => same(difference(given)(x), 0));

  /** The number of sign changes on a grid that misses the solutions themselves. */
  function solutions(given: string, from: number, to: number, step: number): number {
    const d = difference(given);
    let count = 0;
    let before = NaN;
    for (let x = from + step / 3; x < to; x += step) {
      const here = d(x);
      if (before * here < 0) count++;
      before = here;
    }
    return count;
  }
  const hasSolutions = (n: number) => (q: Question): void => {
    solves(q);
    expect([q.values.length, solutions(q.given, -3, 4, 0.05)], q.given).toEqual([n, n]);
  };

  checkLevel(exponentialEquationGenerator, 1, [[/med \$\\ln\$/, solves]]);
  checkLevel(exponentialEquationGenerator, 2, [[/med \$\\mathrm\{e\}\$/, solves], [/som et helt tal/, solves]]);
  checkLevel(exponentialEquationGenerator, 3, [[/to løsninger/, hasSolutions(2)], [/netop én løsning/, hasSolutions(1)]]);
  checkLevel(exponentialEquationGenerator, 4, [
    [/netop én løsning/, (q) => {
      solves(q);
      expect(solutions(q.given, -10, 40, 0.25), q.given).toBe(1);
      // The other root of the quadratic would need the logarithm of a negative number.
      const wrong = q.ex.answers[0]!.mistakes!.find((m) => m.id === 'expFalseSolution')!;
      expect(difference(q.given)(compile(wrong.expr)(0)), q.given).toBeNaN();
    }],
  ]);
});

// ---------- What learners write ----------

/** A question, its answer, and what the learner may write instead with the status or the mistake it gets. */
const WRITTEN: ReadonlyArray<readonly [ExerciseGenerator, Difficulty, seed: number, answer: string, ReadonlyArray<readonly [latex: string, verdict: string]>]> = [
  [exponentialGrowthGenerator, 1, 14, t`f(x) = 200\cdot 0{,}92^{x}`, [
    [t`200\cdot\left(1-0{,}08\right)^x`, 'correct'],
    [t`200\,\mathrm{e}^{x\ln(0{,}92)}`, 'correct'],
    [t`200\cdot0{,}08^x`, 'expPercentAsFactor'],
    [t`200-16x`, 'expLinearGrowth'],
  ]],
  [exponentialGrowthGenerator, 1, 22, t`p = -1{,}5`, [[t`-\frac{3}{2}`, 'correct'], [t`1{,}5`, 'expSignForgotten'], [t`98{,}5`, 'expFactorAsPercent']]],
  [exponentialGrowthGenerator, 2, 3, t`a = \frac{1}{2}`, [[t`0{,}5`, 'correct'], [t`\sqrt[3]{\frac{1}{8}}`, 'incomplete'], [t`2`, 'expRatioInverted']]],
  [exponentialGrowthGenerator, 3, 15, t`T_{2} = \frac{\ln(2)}{\ln(1{,}08)}`, [
    [t`\frac{\ln2}{\ln1{,}08}`, 'correct'],
    [t`\frac{\log2}{\log1{,}08}`, 'correct'],
    [t`9{,}01`, 'correct-unverified'],
    [t`9{,}0`, 'incomplete'],
    [t`12{,}5`, 'expLinearDoubling'],
  ]],
  [exponentialGrowthGenerator, 3, 14, t`T_{1/2} = 5\ln(2)`, [[t`\ln32`, 'correct'], [t`-5\ln\frac{1}{2}`, 'correct'], [t`3{,}47`, 'approximate']]],
  [exponentialGrowthGenerator, 4, 7, t`k = \ln(0{,}7)`, [[t`\ln\frac{7}{10}`, 'correct'], [t`-0{,}3567`, 'correct-unverified'], [t`-0{,}3`, 'expRateAsK']]],
  [logarithmRulesGenerator, 1, 2, t`a = \frac{8}{3}`, [[t`\frac{24}{9}`, 'incomplete'], [t`2{,}67`, 'approximate'], [t`4`, 'expLogCoefficient']]],
  [logarithmRulesGenerator, 2, 7, t`A = 125`, [[t`5^3`, 'incomplete'], [t`15`, 'expCoefficientAsFactor']]],
  [exponentialEquationGenerator, 1, 5, t`x = \frac{\ln(3)}{3}`, [[t`\frac{1}{3}\ln3`, 'correct'], [t`\ln\sqrt[3]{3}`, 'correct'], [t`0{,}366`, 'approximate'], [t`1`, 'expNoLog']]],
  [exponentialEquationGenerator, 1, 2, t`x = \frac{\ln(40)}{\ln(2)}`, [[t`\log_2(40)`, 'correct'], [t`\frac{\log40}{\log2}`, 'correct'], [t`\ln40-\ln2`, 'expLogQuotient'], [t`\frac{\ln2}{\ln40}`, 'expQuotientInverted']]],
  [exponentialEquationGenerator, 2, 3, t`x = \frac{\mathrm{e}^{2} + 3}{3}`, [[t`1+\frac{\mathrm{e}^2}{3}`, 'correct'], [t`\frac{\mathrm{e}^2}{3}+3`, 'expPartialDivision']]],
  [exponentialEquationGenerator, 3, 14, t`x_{1} = \ln\left(\frac{3}{2}\right)`, [[t`\ln3-\ln2`, 'correct'], [t`\frac{3}{2}`, 'expStoppedAtU']]],
  [exponentialEquationGenerator, 4, 7, t`x = 4`, [[t`-7`, 'expFalseSolution']]],
];

describe('what learners write', () => {
  for (const [generator, difficulty, seed, latex, written] of WRITTEN)
    it(`for ${latex}`, () => {
      const answer = generator.generate(seed, difficulty).answers[0]!;
      expect(answer.latex).toBe(latex);
      for (const [text, verdict] of written) {
        const parsed = parseAnswer(parser, text, answer.label, parseOptions(answer));
        const result = parsed.ok ? validateAnswer(answer, parsed.expr) : null;
        expect(result?.mistakeId ?? result?.status, text).toBe(verdict);
      }
    });
});
