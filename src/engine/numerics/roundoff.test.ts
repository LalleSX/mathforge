import { describe, expect, it } from 'vitest';
import { evaluate } from '../expressions/evaluate.ts';
import { parseText } from '../expressions/text.ts';
import { certainDigits, evaluateRounded, isUndefined } from './roundoff.ts';

const at = (source: string, x: number) => evaluateRounded(parseText(source), { value: x, error: 0 });

describe('evaluateRounded', () => {
  it.each(['x^3 - 2x + 1', 'sin(x)/x', 'exp(-x^2)', 'sqrt(x + 2) ln(x)', '|x - 3|', 'x^x', 'x^(-1/3)', 'pi x + 0.1', 'arctan(2x) - tan(x)'])(
    'has the same value as the ordinary evaluation of %s',
    (source) => {
      for (const x of [0.3, 1.7, 4]) {
        const { value, error } = at(source, x);
        expect(value).toBeCloseTo(evaluate(parseText(source), { x }), 12);
        expect(error).toBeLessThan(1e-14 * Math.max(1, Math.abs(value)));
      }
    },
  );

  // The exact values are 1/2 − x²/24 + … and 1/24 − x²/720 + …
  it.each([
    ['(1 - cos(x))/x^2', 1 / 2, 1 / 24],
    ['(cos(x) - 1 + x^2/2)/x^4', 1 / 24, 1 / 720],
  ])('bounds the error when almost equal numbers are subtracted in %s', (source, limit, next) => {
    for (const x of [0.1, 0.01, 0.001, 1e-4, 1e-5, 1e-6, 1e-8]) {
      const { value, error } = at(source, x);
      expect(Math.abs(value - (limit - next * x * x))).toBeLessThanOrEqual(error + x ** 4);
    }
  });

  it('separates undefined values from values the computer cannot hold', () => {
    for (const [source, x] of [['1/x', 0], ['ln(x)', -1], ['sqrt(x)', -1], ['arcsin(x)', 2], ['0^x', 0], ['1/(x - 2)', 2]] as const)
      expect(isUndefined(at(source, x)), source).toBe(true);
    // exp(1000) is too large, exp(-1000) is rounded to 0, and 1 − cos(10⁻⁹) is lost.
    for (const [source, x] of [['exp(x)', 1000], ['1/exp(x)', -1000], ['1/(1 + exp(x))', 1000], ['ln(1 - cos(x))', 1e-9]] as const)
      expect(at(source, x), source).toEqual({ value: NaN, error: Infinity });
  });

  it('has no bound for a division by what may be 0', () => {
    // cos(π/2) is computed as 6·10⁻¹⁷, because π/2 is not held exactly.
    const x = { value: Math.PI / 2, error: Number.EPSILON * Math.PI };
    for (const source of ['1/cos(x)', '1/cos(x)^2', 'cos(x)/sin(2x)', 'cos(x)^(-x)'])
      expect(evaluateRounded(parseText(source), x), source).toEqual({ value: NaN, error: Infinity });
    expect(at('1/x', 1e-300).value).toBeCloseTo(1e300, -290);
  });

  it('can settle that what may be 0 is 0', () => {
    const settled = (source: string, x: number) => evaluateRounded(parseText(source), { value: x, error: Number.EPSILON * x }, true);
    expect(isUndefined(settled('cos(x)/sin(2x)', Math.PI / 2))).toBe(true);
    expect(isUndefined(settled('ln(sin(x)^2)', Math.PI))).toBe(true);
    // sin π is computed as 10⁻¹⁶, which would leave the root without a value.
    expect(settled('sqrt(-sin(x))', Math.PI)).toEqual({ value: 0, error: 0 });
    expect(settled('1/(x - 3)', Math.PI).value).toBeCloseTo(1 / (Math.PI - 3), 12);
  });

  it('knows that whole numbers are exact', () => {
    for (const [source, x, value] of [['x^2 - 4', 2, 0], ['sqrt(1 - x^2)', 1, 0], ['3x^3 - |x|', -2, -26], ['1 - cos(x)', 0, 0]] as const)
      expect(at(source, x), source).toEqual({ value, error: 0 });
  });

  it('keeps the real roots of negative numbers', () => {
    expect(at('x^(1/3)', -8).value).toBeCloseTo(-2, 14);
    expect(at('x^(2/3)', -8).value).toBeCloseTo(4, 14);
  });
});

describe('certainDigits', () => {
  it.each([
    [0.5004, 0.0004, 3],
    [0.5, 0.00005, 4],
    [123.456, 0.4, 3],
    [123.456, 30, 1],
    [1, 2, 0],
    [0, 1e-9, 0],
    [2, 0, 17],
    [NaN, 0, 0],
    [3, Infinity, 0],
  ])('counts the digits of %d with the error %d', (value, error, digits) => {
    expect(certainDigits({ value, error })).toBe(digits);
  });
});
