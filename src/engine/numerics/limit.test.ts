import { describe, expect, it } from 'vitest';
import { parseText } from '../expressions/text.ts';
import type { Approach } from './limit.ts';
import { approach, valueAt, valueNear } from './limit.ts';
import { isUndefined } from './roundoff.ts';

const both = (source: string, x0: number): [Approach, Approach] => [approach(parseText(source), x0, -1), approach(parseText(source), x0, 1)];

describe('approach', () => {
  it.each([
    ['(x^2 - 1)/(x - 1)', 1, 2],
    ['(x^3 - 8)/(x - 2)', 2, 12],
    ['sin(x)/x', 0, 1],
    ['sin(100x)/x', 0, 100],
    ['(1 - cos(x))/x^2', 0, 0.5],
    ['(cos(x) - 1 + x^2/2)/x^4', 0, 1 / 24],
    ['(sqrt(x + 4) - 2)/x', 0, 0.25],
    ['(1 + x)^(1/x)', 0, Math.E],
    ['(2^x - 1)/x', 0, Math.LN2],
    ['x sin(1/x)', 0, 0],
    ['x^(1/3)', 0, 0],
    ['exp(-1/x^2)', 0, 0],
    ['(x - 100)/(x^2 - 10000)', 100, 0.005],
    ['cos(x)', 0, 1],
    ['3', 2, 3],
  ])('finds the limit of %s at %d from both sides', (source, x0, limit) => {
    for (const side of both(source, x0)) {
      expect(side.kind).toBe('value');
      if (side.kind !== 'value') continue;
      expect(Math.abs(side.value - limit)).toBeLessThanOrEqual(side.error);
      expect(side.error).toBeLessThan(1e-3);
    }
  });

  it.each([
    ['|x|/x', 0, -1, 1],
    ['arctan(1/x)', 0, -Math.PI / 2, Math.PI / 2],
    ['1/(1 + exp(1/x))', 0, 1, 0],
    ['(x^2 - 4)/|x - 2|', 2, -4, 4],
  ])('keeps the two sides of a jump apart: %s', (source, x0, left, right) => {
    const sides = both(source, x0);
    for (const [i, limit] of [left, right].entries()) expect(sides[i]).toMatchObject({ kind: 'value', value: expect.closeTo(limit, 6) });
  });

  it.each([
    ['1/x^2', 0, 1, 1],
    ['1/x', 0, -1, 1],
    ['1/(x - 1)', 1, -1, 1],
    ['ln(|x|)', 0, -1, -1],
    ['ln(1 - cos(x))', 0, -1, -1],
    ['tan(x)', Math.PI / 2, 1, -1],
    ['(1 - cos(x))/x^3', 0, -1, 1],
  ])('follows %s at %d out of every bound', (source, x0, left, right) => {
    expect(both(source, x0)).toEqual([{ kind: 'infinite', sign: left }, { kind: 'infinite', sign: right }]);
  });

  it.each([
    ['ln(x)', { kind: 'infinite', sign: -1 }],
    ['exp(1/x) + 0ln(x)', { kind: 'infinite', sign: 1 }],
    ['sqrt(x)', { kind: 'value', value: expect.closeTo(0, 6) }],
    ['x ln(x)', { kind: 'value', value: expect.closeTo(0, 6) }],
    ['x^x', { kind: 'value', value: expect.closeTo(1, 6) }],
  ])('reports a domain that ends at x0: %s', (source, right) => {
    const sides = both(source, 0);
    expect(sides[0]).toEqual({ kind: 'undefined' });
    expect(sides[1]).toMatchObject(right);
  });

  // sin(π/x) is 0 at 1/10, 1/100 and 1/1000, so a table of those values suggests a limit.
  it.each([['sin(1/x)', 0], ['sin(pi/x)', 0], ['cos(1/(x - 2))', 2], ['sin(1/x)/x', 0], ['1 + sin(1/x)/10^9', 0]])('sees that %s keeps oscillating', (source, x0) => {
    expect(both(source, x0).map((s) => s.kind)).toEqual(['oscillating', 'oscillating']);
  });

  it.each(['1/ln(x)', 'x^(1/10)', 'ln(-ln(x))', 'sin(1/x)/ln(x)', 'sqrt(sin(1/x))'])('makes no claim where the samples do not settle it: %s', (source) => {
    expect(approach(parseText(source), 0, 1)).toEqual({ kind: 'unclear' });
  });
});

describe('valueAt', () => {
  it.each([
    ['(x^2 - 1)/(x - 1)', 1],
    ['(x^2 - 0.01)/(x - 0.1)', 0.1],
    ['ln(x)', 0],
    ['tan(x)', Math.PI / 2],
    // The computer finds a denominator of about 10⁻¹⁶ in these, and so a number for the fraction.
    ['1/cos(x)', Math.PI / 2],
    ['cos(x)/sin(2x)', Math.PI / 2],
    ['(1 - sin(x))/cos(x)^2', Math.PI / 2],
    ['(1 + cos(x))/sin(x)', Math.PI],
    ['(1 - tan(x))/cos(2x)', Math.PI / 4],
    ['(sin(x) - sin(5pi/3))/(x - 5pi/3)', (5 * Math.PI) / 3],
  ])('sees that %s is undefined at %d', (source, x0) => {
    expect(isUndefined(valueAt(parseText(source), x0))).toBe(true);
  });
  it('gives the value where there is one', () => {
    expect(valueAt(parseText('sqrt(1 - x^2)'), 1)).toEqual({ value: 0, error: 0 });
    expect(valueAt(parseText('x^2'), 1.5).value).toBe(2.25);
    expect(valueAt(parseText('sqrt(1 - sin(x))'), Math.PI / 2).value).toBe(0);
    expect(valueAt(parseText('1/(1 + cos(x))'), Math.PI / 2).value).toBeCloseTo(1, 14);
  });
});

describe('valueNear', () => {
  it('sees another point where f is undefined', () => {
    expect(isUndefined(valueNear(parseText('1/ln(x)'), 0, 1))).toBe(true);
    expect(isUndefined(valueNear(parseText('1/(x^2 - 9)'), 1, 2))).toBe(true);
  });
  it('does not mistake x0 itself for a neighbour when h is lost in the rounding', () => {
    expect(valueNear(parseText('1/(x - 10^9)'), 1e9, 1e-9)).toEqual({ value: NaN, error: Infinity });
  });
});
