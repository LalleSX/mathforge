import { describe, expect, it } from 'vitest';
import * as Q from '../expressions/rational.ts';
import { toLatex } from '../expressions/latex.ts';
import { parseText } from '../expressions/text.ts';
import { validateAnswer } from '../validation/answer.ts';
import { addPoly, divide, fromRoots, mulPoly, poly, polyToExpr, rationalRoots } from './polynomial.ts';

describe('polynomials', () => {
  it('divides with a remainder of lower degree', () => {
    const p = poly(2, -3, 0, 5, -1);
    const d = poly(1, 0, -2);
    const { quotient, remainder, steps } = divide(p, d);
    expect(addPoly(mulPoly(quotient, d), remainder)).toEqual(p);
    expect(remainder.length).toBeLessThan(d.length);
    expect(steps).toHaveLength(3);
    expect(divide(poly(1, 1), poly(1, 0, 0))).toMatchObject({ quotient: [], remainder: poly(1, 1) });
    expect(() => divide(p, [])).toThrow(RangeError);
  });

  it('finds rational roots with multiplicity', () => {
    const sorted = (rs: Q.Rational[]): string[] => rs.sort(Q.compare).map(Q.ratToString);
    expect(sorted(rationalRoots(fromRoots([Q.rat(1), Q.rat(1), Q.rat(-2), Q.rat(1, 2)], Q.rat(2))))).toEqual(['-2', '1/2', '1', '1']);
    expect(rationalRoots(poly(1, 0, 1))).toEqual([]);
    expect(sorted(rationalRoots(poly(1, 0, -4, 0, 0)))).toEqual(['-2', '0', '0', '2']);
    // 5040 has 60 divisors.
    expect(sorted(rationalRoots(mulPoly(fromRoots([Q.rat(7, 720), Q.rat(-5, 7)], Q.rat(5040)), poly(1, 0, 720))))).toEqual(['-5/7', '7/720']);
  });

  it('gives up on coefficients with thousands of divisors', () => {
    expect(rationalRoots(poly(735134400, 0, 7, 735134400))).toEqual([]);
  });

  it('prints in descending order', () => {
    expect(toLatex(polyToExpr(poly(1, 0, -1, 2)))).toBe('x^{3} - x + 2');
  });
});

describe('forms', () => {
  const spec = { expected: parseText('x^2-5x+6'), form: 'factored' as const };
  it('accepts a factorisation, in any order', () => {
    for (const s of ['(x-2)(x-3)', '(3-x)(2-x)', '2(x/2-1)(x-3)']) expect(validateAnswer(spec, parseText(s)).status, s).toBe('correct');
    expect(validateAnswer({ expected: parseText('x^2-2x+1'), form: 'factored' }, parseText('(x-1)^2')).status).toBe('correct');
  });
  it('does not accept the given expression as its own factorisation', () => {
    for (const s of ['x^2-5x+6', 'x(x-5)+6', '1*(x^2-5x+6)']) expect(validateAnswer(spec, parseText(s)), s).toMatchObject({ status: 'incomplete', issue: 'not-factored' });
    expect(validateAnswer(spec, parseText('(x+2)(x-3)')).status).toBe('incorrect');
  });
  it('does not accept a fraction as a quotient polynomial', () => {
    const quotient = { expected: parseText('x+1'), form: 'polynomial' as const };
    expect(validateAnswer(quotient, parseText('(x^2-1)/(x-1)'))).toMatchObject({ status: 'incomplete', issue: 'not-polynomial' });
    expect(validateAnswer(quotient, parseText('1+x')).status).toBe('correct');
  });
});
