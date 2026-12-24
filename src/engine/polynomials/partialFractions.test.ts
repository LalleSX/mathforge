import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { add, div, num, pow, sub } from '../expressions/expr.ts';
import { toLatex } from '../expressions/latex.ts';
import * as Q from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';
import { parseText } from '../expressions/text.ts';
import { createRng } from '../generation/random.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import type { PartialFraction } from './partialFractions.ts';
import { factorised, partialFractions, polynomialOf } from './partialFractions.ts';
import type { Polynomial } from './polynomial.ts';
import { fromRoots, mulPoly, poly, polyToExpr } from './polynomial.ts';

const t = String.raw;
const toExpr = ({ numerator, factor, power }: PartialFraction): Expr => div(polyToExpr(numerator), pow(polyToExpr(factor), num(power)));

describe('polynomialOf', () => {
  it('multiplies out', () => {
    expect(polynomialOf(parseText('(x + 1)^2 (x - 3) + 5'))).toEqual(poly(1, -1, -5, 2));
    expect(polynomialOf(parseText('x (x + 1) - x^2 - x'))).toEqual([]);
    expect(polynomialOf(parseText('x/2 + 1/3'))).toEqual([Q.rat(1, 3), Q.rat(1, 2)]);
    expect(polynomialOf(parseText('(x + 1)/(2 - 5)^2'))).toEqual([Q.rat(1, 9), Q.rat(1, 9)]);
    expect(polynomialOf(parseText('a b'), 'a')).toBeNull();
  });
  it.each(['1/x', 'sqrt(x)', 'sin(x)', 'pi x', '2^x', 'x^25', '(x^5 + 1)^5', 'x/0', 'x + (((9^24 + 1)^24 + 1)^24 + 1)^24'])('is null for %s', (src) => expect(polynomialOf(parseText(src))).toBeNull());
});

describe('factorised', () => {
  it.each<[Polynomial, string]>([
    [poly(1, 0, -1), '(x - 1)(x + 1)'],
    [poly(6, -5, 1), '(2x - 1)(3x - 1)'],
    [poly(1, 1, 0, 0), 'x^{2}(x + 1)'],
    [poly(1, 0, 0, 1), '(x + 1)(x^{2} - x + 1)'],
    [poly(-3, 0, 3), '-3(x - 1)(x + 1)'],
    [poly(1, 0, 1), 'x^{2} + 1'],
  ])('case %#', (q, expected) => {
    const factors = factorised(q);
    expect(toLatex(factors)).toBe(expected);
    expect(polynomialOf(factors)).toEqual(q);
  });
});

describe('partialFractions', () => {
  it.each<[Polynomial, Polynomial, string[]]>([
    [poly(1), poly(1, 0, -1), [t`\frac{1}{2(x - 1)}`, t`-\frac{1}{2(x + 1)}`]],
    [poly(1, 0), poly(1, 2, 1), [t`\frac{1}{x + 1}`, t`-\frac{1}{(x + 1)^{2}}`]],
    [poly(1), poly(1, 1, 0, 0), [t`-\frac{1}{x}`, t`\frac{1}{x^{2}}`, t`\frac{1}{x + 1}`]],
    [poly(1), poly(1, 0, 1, 0), [t`\frac{1}{x}`, t`-\frac{x}{x^{2} + 1}`]],
  ])('case %#', (p, q, expected) => {
    const fractions = partialFractions(p, q)!.map((f) => toLatex(simplify(toExpr(f))));
    expect(new Set(fractions)).toEqual(new Set(expected));
  });

  it('gives fractions that add up to the one they came from', () => {
    const r = createRng(7);
    for (let i = 0; i < 40; i++) {
      const roots = Array.from({ length: r.int(1, 4) }, () => Q.rat(r.int(-3, 3), r.int(1, 2)));
      const linear = fromRoots(roots, Q.rat(r.nonZero(-3, 3)));
      const q = r.chance(0.4) ? mulPoly(linear, poly(1, 2, r.int(2, 5))) : linear;
      const p = poly(...Array.from({ length: q.length - 1 }, () => r.int(-5, 5)));
      const fractions = partialFractions(p, q)!;
      const difference = sub(add(num(0), num(0), ...fractions.map(toExpr)), div(polyToExpr(p), polyToExpr(q)));
      expect(isIdenticallyZero(difference).status).toBe('zero');
      for (const { numerator, factor } of fractions) expect(numerator.length).toBeLessThan(factor.length);
    }
  });

  it('is null when a factor of degree 3 or more is left', () => expect(partialFractions(poly(1), poly(1, 0, 0, 1, 1))).toBeNull());
});
