import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { add, fn, mul, num, pow, sub, sym } from '../expressions/expr.ts';
import { toLatex } from '../expressions/latex.ts';
import { parseText } from '../expressions/text.ts';
import { createRng } from '../generation/random.ts';
import { sampleCompare } from './equivalence.ts';
import { isIdenticallyZero } from './normalForm.ts';

const same = (a: string, b: string): boolean => isIdenticallyZero(sub(parseText(a), parseText(b))).status === 'zero';

it('returns unknown for powers outside the expansion budget', () => {
  for (const source of ['7^(100000001/2)', 'x^(-100000001/2)', '((3^40)^40)^40']) {
    expect(isIdenticallyZero(parseText(source))).toEqual({ status: 'unknown', reason: 'limit' });
  }
});

describe('normal form: proves identities that hold on the common domain', () => {
  it.each([
    ['(x+1)^2', 'x^2+2x+1'],
    ['2x*3', '6x'],
    ['x/x', '1'],
    ['1/(x+1) + 1/(x-1)', '2x/(x^2-1)'],
    ['(x^2-1)/(x-1)', 'x+1'],
    ['sqrt(x)*sqrt(x)', 'x'],
    ['sqrt(-x)*sqrt(-x)', '-x'],
    ['((x+1)^(1/3))^2', '(x+1)^(2/3)'],
    ['sqrt(sqrt(x+1))', '(x+1)^(1/4)'],
    ['x^(3/2)', 'x*sqrt(x)'],
    ['1/(2sqrt(x))', 'x^(-1/2)/2'],
    ['sqrt(8)', '2sqrt(2)'],
    ['sqrt(2)/2', '1/sqrt(2)'],
    ['e^(2x)', 'e^x*e^x'],
    ['e^(x+1)', 'e*e^x'],
    ['exp(x)', 'e^x'],
    ['2^x', 'e^(x ln(2))'],
    ['ln(4)', '2ln(2)'],
    ['ln(2x)', 'ln(2)+ln(x)'],
    ['ln(x^3)', '3ln(x)'],
    ['ln(e^x)', 'x'],
    ['e^(ln(x))', 'x'],
    ['e^(2ln(x))', 'x^2'],
    ['sin(x)^2+cos(x)^2', '1'],
    ['sin(2x)', '2sin(x)cos(x)'],
    ['cos(2x)', '1-2sin(x)^2'],
    ['cos(2x)', 'cos(x)^2-sin(x)^2'],
    ['tan(x)', 'sin(x)/cos(x)'],
    ['1+tan(x)^2', '1/cos(x)^2'],
    ['sin(x+pi/2)', 'cos(x)'],
    ['sin(pi/3)', 'sqrt(3)/2'],
    ['cos(pi)', '-1'],
    ['sin(-x)', '-sin(x)'],
    ['sin(x/2)*cos(x/2)', 'sin(x)/2'],
    ['|x|^2', 'x^2'],
    ['|-3x|', '3|x|'],
    ['log(100)', '2'],
    ['x^(1/3)*x^(2/3)', 'x'],
    ['sqrt(x^2+1)^2', 'x^2+1'],
    ['2sqrt(x+1)', 'sqrt(4x+4)'],
    ['cos(x^2)*2x', '2x*cos(x^2)'],
  ])('%s ≡ %s', (a, b) => {
    expect(same(a, b)).toBe(true);
  });
});

describe('normal form: never proves false identities', () => {
  it.each([
    ['x+1', 'x'],
    ['sqrt(x^2)', 'x'],
    ['sqrt((x+1)^(2/3))', '(x+1)^(1/3)'],
    ['sqrt((1+x)^(1/3)*(1+x)^(1/3))', '(1+x)^(1/3)'],
    ['ln(x^2)', '2ln(x)'],
    ['sin(2x)', '2sin(x)'],
    ['e^(2x)', '2e^x'],
    ['ln(-x)', 'ln(x)'],
    ['(x+1)^2', 'x^2+1'],
    ['|x|', 'x'],
    ['x^(2/3)', 'x^(1/3)^2*2'],
    ['cos(x)', 'sin(x)'],
    ['1/(x+1)', '1/x+1'],
    // The square inside and outside a function.
    ['sin(x)^2', 'sin(x^2)'],
    ['cos(x)^2+1', 'cos(x^2)+1'],
    ['ln(x)^2', 'ln(x^2)'],
    ['arctan(x)^2', 'arctan(x^2)'],
    ['e^(x^2)', 'e^(2x)'],
    ['x*e^(sin(x))', 'e^(x*sin(x))'],
  ])('%s ≢ %s', (a, b) => {
    expect(same(a, b)).toBe(false);
  });
});

/**
 * The keys of the normal form are strings, so two expressions that share a key
 * by accident would be "proved" equal. Near misses are the hard cases: the same
 * pieces put together in another order, such as sin(x²) and (sin x)².
 */
describe('normal form: everything it proves also holds numerically', () => {
  const rng = createRng(1224);
  const x = sym('x');
  const NAMES = ['sin', 'cos', 'tan', 'exp', 'ln', 'log10', 'abs', 'arcsin', 'arccos', 'arctan'] as const;
  const EXPONENTS = [num(2), num(3), num(-1), num(1, 2), num(1, 3), num(-1, 2), num(2, 3)];

  const random = (depth: number): Expr => {
    if (depth === 0 || rng.chance(0.25)) return rng.chance(0.75) ? x : num(rng.int(-3, 4));
    const part = (): Expr => random(depth - 1);
    return rng.pick([() => fn(rng.pick(NAMES), part()), () => fn(rng.pick(NAMES), part()), () => pow(part(), rng.pick(EXPONENTS)), () => add(part(), part()), () => mul(part(), part())])();
  };
  const nearMiss = (e: Expr): Expr => {
    switch (e.kind) {
      case 'fn':
        if (e.arg.kind === 'pow') return pow(fn(e.name, e.arg.base), e.arg.exp);
        if (e.arg.kind === 'fn') return fn(e.arg.name, fn(e.name, e.arg.arg));
        if (e.arg.kind === 'mul') return mul(fn(e.name, e.arg.factors[0]!), ...e.arg.factors.slice(1));
        return fn(rng.pick(NAMES), e.arg);
      case 'pow':
        return e.base.kind === 'fn' ? fn(e.base.name, pow(e.base.arg, e.exp)) : pow(nearMiss(e.base), e.exp);
      case 'add':
        return add(nearMiss(e.terms[0]!), ...e.terms.slice(1));
      case 'mul': {
        const [a, ...rest] = e.factors;
        return a!.kind === 'fn' ? fn(a!.name, mul(a!.arg, ...rest)) : mul(nearMiss(a!), ...rest);
      }
      default:
        return e;
    }
  };

  it('for expressions compared with near misses', () => {
    let proofs = 0;
    for (let i = 0; i < 1000; i++) {
      const a = random(3);
      const b = nearMiss(a);
      if (isIdenticallyZero(sub(a, b), ['x']).status !== 'zero') continue;
      proofs++;
      const verdict = sampleCompare(a, b).result;
      expect(verdict, `${toLatex(a)} ≡ ${toLatex(b)}`).not.toMatchObject({ verdict: 'different' });
    }
    expect(proofs).toBeGreaterThan(150);
  });
});
