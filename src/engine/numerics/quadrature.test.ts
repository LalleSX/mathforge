import { describe, expect, it } from 'vitest';
import type { RiemannRule } from './quadrature.ts';
import { quadrature, riemannStrips, riemannSum } from './quadrature.ts';

describe('quadrature', () => {
  it('is exact for polynomials within rounding', () => {
    for (let n = 0; n <= 22; n++) expect(quadrature((x) => x ** n, 0, 1).value).toBeCloseTo(1 / (n + 1), 14);
  });
  it.each<[string, (x: number) => number, number, number, number]>([
    ['sin over half a period', Math.sin, 0, Math.PI, 2],
    ['a full period', Math.sin, 0, 2 * Math.PI, 0],
    ['a narrow peak', (x) => 1 / (1 + (100 * (x - 0.3)) ** 2), -1, 1, (Math.atan(70) + Math.atan(130)) / 100],
    ['a kink', Math.abs, -1, 2, 2.5],
    ['a jump', (x) => (x < 0.123 ? 0 : 1), 0, 1, 0.877],
    ['reversed limits', Math.exp, 1, 0, 1 - Math.E],
    ['an integrable singularity at an end point', (x) => 1 / Math.sqrt(x), 0, 1, 2],
  ])('integrates %s', (_name, f, a, b, expected) => {
    const r = quadrature(f, a, b);
    expect(r.converged).toBe(true);
    expect(Math.abs(r.value - expected)).toBeLessThan(1e-7);
  });
  it.each<[string, (x: number) => number, number, number]>([
    ['a pole inside the interval', (x) => 1 / (x - 0.3), -1, 1],
    ['a pole at the centre', (x) => 1 / x, -1, 1],
    ['a pole whose sides cancel', (x) => 1 / x ** 3, -1, 1],
    ['a divergent pole at an end point', (x) => 1 / x, 0, 1],
    ['values outside the domain', (x) => Math.log(x), -1, 1],
  ])('does not claim a value for %s', (_name, f, a, b) => expect(quadrature(f, a, b).converged).toBe(false));
});

describe('Riemann sums', () => {
  const square = (x: number): number => x * x;
  it('match the sums worked out by hand', () => {
    expect(riemannSum(square, 0, 2, 2, 'left')).toBe(1);
    expect(riemannSum(square, 0, 2, 2, 'right')).toBe(5);
    expect(riemannSum(square, 0, 2, 2, 'midpoint')).toBe(2.5);
    expect(riemannSum(square, 0, 2, 2, 'trapezoid')).toBe(3);
  });
  it('approach the integral at the expected rate', () => {
    const error = (rule: RiemannRule, n: number): number => Math.abs(riemannSum(Math.exp, 0, 1, n, rule) - (Math.E - 1));
    for (const [rule, factor] of [['left', 2], ['right', 2], ['midpoint', 4], ['trapezoid', 4]] as const)
      expect(error(rule, 50) / error(rule, 100)).toBeCloseTo(factor, 1);
  });
  it('cover the interval without gaps', () => {
    const strips = riemannStrips(square, -1, 2, 7, 'midpoint');
    expect(strips[0]!.x0).toBe(-1);
    expect(strips.at(-1)!.x1).toBe(2);
    strips.slice(1).forEach((s, i) => expect(s.x0).toBeCloseTo(strips[i]!.x1, 12));
  });
});
