import { describe, expect, it } from 'vitest';
import { compile } from '../expressions/evaluate.ts';
import { num } from '../expressions/expr.ts';
import { toLatex } from '../expressions/latex.ts';
import { parseText } from '../expressions/text.ts';
import { evaluateTaylor, taylorCoefficients } from '../numerics/jet.ts';
import { checkEquivalence } from '../validation/equivalence.ts';
import { taylorPolynomial, taylorTerms } from './taylor.ts';

describe('Taylor polynomials', () => {
  it.each([
    ['e^x', '0', 3, '1+x+x^2/2+x^3/6'],
    ['sin(x)', '0', 5, 'x-x^3/6+x^5/120'],
    ['cos(x)', '0', 4, '1-x^2/2+x^4/24'],
    ['ln(1+x)', '0', 3, 'x-x^2/2+x^3/3'],
    ['ln(x)', '1', 2, '(x-1)-(x-1)^2/2'],
    ['sqrt(x)', '4', 2, '2+(x-4)/4-(x-4)^2/64'],
    ['1/(1-x)', '0', 4, '1+x+x^2+x^3+x^4'],
  ])('%s at %s, degree %i', (f, x0, n, expected) => {
    expect(checkEquivalence(parseText(expected), taylorPolynomial(parseText(f), parseText(x0), n)).result.verdict).toBe('equivalent');
  });

  it('is written in ascending powers of (x − x₀)', () => {
    expect(toLatex(taylorPolynomial(parseText('ln(x)'), num(1), 2))).toBe('x - 1 - \\frac{1}{2}(x - 1)^{2}');
  });
});

describe('series arithmetic agrees with symbolic derivatives', () => {
  it.each([
    ['sin(x)*e^x', 0.7],
    ['ln(1+x^2)', -0.4],
    ['sqrt(1+x)', 0.3],
    ['1/(1+x^2)', 0.5],
    ['tan(x)', 0.6],
    ['arctan(x)', 0.8],
    ['arcsin(x/2)', 0.5],
    ['arccos(x)', -0.2],
    ['x^x', 1.3],
    ['2^x', 1.1],
    ['|x|^3', -1.2],
    ['cos(x^2)', 0.9],
    ['x^(1/3)', -2],
    ['log(x)', 2],
  ])('%s at %f', (source, x0) => {
    const f = parseText(source);
    const c = taylorCoefficients(f, x0, 5)!;
    const terms = taylorTerms(f, parseText('x'), 5);
    terms.forEach((t, k) => {
      const expected = compile(t.coefficient)(x0);
      expect(Math.abs(c[k]! - expected) / Math.max(1, Math.abs(expected)), `order ${k}`).toBeLessThan(1e-9);
    });
  });

  it('reports points where the function is not smooth', () => {
    expect(taylorCoefficients(parseText('|x|'), 0, 2)).toBeNull();
    expect(taylorCoefficients(parseText('ln(x)'), -1, 2)).toBeNull();
    expect(taylorCoefficients(parseText('sqrt(x)'), 0, 2)).toBeNull();
    expect(taylorCoefficients(parseText('1/x'), 0, 2)).toBeNull();
    expect(taylorCoefficients(parseText('x^2'), 0, 3)).toEqual([0, 0, 1, 0]);
  });

  it('uses parameter values', () => {
    const c = taylorCoefficients(parseText('a*sin(x)+b'), 0, 3, { a: 2, b: 5 })!;
    expect(c[0]).toBe(5);
    expect(evaluateTaylor(c, 0, 0.1)).toBeCloseTo(2 * Math.sin(0.1) + 5, 5);
  });
});
