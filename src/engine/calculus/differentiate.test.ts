import { describe, expect, it } from 'vitest';
import { sub } from '../expressions/expr.ts';
import { compile } from '../expressions/evaluate.ts';
import { simplify } from '../expressions/simplify.ts';
import { parseText } from '../expressions/text.ts';
import { toLatex } from '../expressions/latex.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import type { BugId } from './differentiate.ts';
import { derivative, differentiate, rulesUsed } from './differentiate.ts';

const proved = (a: string, b: string): boolean => isIdenticallyZero(sub(derivative(parseText(a)), parseText(b))).status === 'zero';

/** Central difference with step chosen for double precision. */
function numericDerivative(f: (x: number) => number, x: number): number {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
}

describe('differentiate: textbook results (proved symbolically)', () => {
  it.each([
    ['7', '0'],
    ['x', '1'],
    ['x^5', '5x^4'],
    ['3x^4 - 2x^2 + x - 9', '12x^3 - 4x + 1'],
    ['1/x', '-1/x^2'],
    ['sqrt(x)', '1/(2sqrt(x))'],
    ['x^(2/3)', '(2/3)x^(-1/3)'],
    ['sin(x)', 'cos(x)'],
    ['cos(x)', '-sin(x)'],
    ['tan(x)', '1/cos(x)^2'],
    ['e^x', 'e^x'],
    ['exp(3x)', '3exp(3x)'],
    ['ln(x)', '1/x'],
    ['2^x', '2^x ln(2)'],
    ['log(x)', '1/(x ln(10))'],
    ['x^2 sin(x)', '2x sin(x) + x^2 cos(x)'],
    ['x e^x', 'e^x + x e^x'],
    ['x ln(x)', 'ln(x) + 1'],
    ['sin(x)/x', '(x cos(x) - sin(x))/x^2'],
    ['(x^2+1)/(x-1)', '(x^2-2x-1)/(x-1)^2'],
    ['(2x+1)^5', '10(2x+1)^4'],
    ['sin(x^2)', '2x cos(x^2)'],
    ['e^(-x^2)', '-2x e^(-x^2)'],
    ['ln(x^2+1)', '2x/(x^2+1)'],
    ['sqrt(1-x^2)', '-x/sqrt(1-x^2)'],
    ['sin(x)^2', 'sin(2x)'],
    ['cos(3x+1)', '-3sin(3x+1)'],
    ['x^x', 'x^x (ln(x) + 1)'],
    ['arctan(x)', '1/(1+x^2)'],
    ['arcsin(2x)', '2/sqrt(1-4x^2)'],
    ['e^x sin(x) cos(x)', 'e^x sin(x) cos(x) + e^x cos(x)^2 - e^x sin(x)^2'],
  ])("(%s)' = %s", (f, df) => {
    expect(proved(f, df)).toBe(true);
  });
});

describe('differentiate: agrees with central differences', () => {
  const fs = ['x^3 sin(2x)', 'e^(x/2) / (1 + x^2)', 'ln(2 + cos(x))', 'sqrt(x^2 + 3) * x', 'tan(x/3)', '(x - 1)^4 e^(-x)', 'x^2 ln(x)'];
  it.each(fs)('%s', (src) => {
    const f = parseText(src);
    const F = compile(f);
    const dF = compile(derivative(f));
    for (const x of [0.37, 1.21, 2.63]) {
      const n = numericDerivative(F, x);
      expect(Math.abs(dF(x) - n)).toBeLessThan(1e-5 * Math.max(1, Math.abs(n)));
    }
  });
});

describe('differentiate: derivation trace', () => {
  it('records product and chain rules with their parts', () => {
    const step = differentiate(parseText('x^2 sin(3x)'));
    expect(step.rule).toBe('product');
    expect(toLatex(step.parts.u!)).toBe('x^{2}');
    expect(rulesUsed(step)).toEqual(new Set(['product', 'power', 'chain', 'sin', 'constantMultiple', 'variable']));
  });
  it('uses the quotient rule for a non-constant numerator over a non-constant denominator', () => {
    expect(differentiate(parseText('x/(x+1)')).rule).toBe('quotient');
    expect(differentiate(parseText('3/x^2')).rule).toBe('constantMultiple');
  });
  it('produces readable simplified results', () => {
    expect(toLatex(derivative(parseText('3x^4 - 2x^2 + x - 9')))).toBe('12x^{3} - 4x + 1');
    expect(toLatex(derivative(parseText('x^2 sin(x)')))).toBe('2x\\sin(x) + x^{2}\\cos(x)');
    expect(toLatex(derivative(parseText('sqrt(x)')))).toBe('\\frac{1}{2\\sqrt{x}}');
  });
});

describe('differentiate: simulated mistakes differ from the correct derivative', () => {
  const cases: Array<[string, BugId]> = [
    ['x^2 sin(x)', 'productOfDerivatives'],
    ['sin(x^2)', 'chainMissingInner'],
    ['x/(x+1)', 'quotientSignSwap'],
    ['x/(x+1)', 'quotientMissingSquare'],
    ['x^4', 'powerNoDecrement'],
    ['cos(x)', 'trigSign'],
    ['e^(2x)', 'expPowerRule'],
    ['x^2 + 5', 'constantTermKept'],
    ['ln(3x+1)', 'lnNoChain'],
  ];
  it.each(cases)('%s with %s', (src, bug) => {
    const f = parseText(src);
    const wrong = derivative(f, { bug });
    const right = derivative(f);
    expect(isIdenticallyZero(sub(wrong, right)).status).toBe('unknown');
  });
});

describe('simplify preserves value', () => {
  it.each(['x*x^2*3', '2x + 3x - x^2 + 1 - 1', '(2x)^3', 'e^x*e^(2x)', 'x^0 + 0*x', '-(x+1)', 'sin(0) + cos(0)*x'])('%s', (src) => {
    const e = parseText(src);
    expect(isIdenticallyZero(sub(simplify(e), e)).status).toBe('zero');
  });
});
