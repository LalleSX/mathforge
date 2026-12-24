import { describe, expect, it } from 'vitest';
import { texPolynomial } from './texPolynomial.ts';

describe('texPolynomial', () => {
  it.each([
    [[1, 1, 0.5], 0, '= 1 + x + 0{,}5x^{2}'],
    [[0, 1, 0, -1 / 6], 0, '\\approx x - 0{,}167x^{3}'],
    [[2, 0.25], 4, '= 2 + 0{,}25(x - 4)'],
    [[0, -1, 1], -1, '= -(x + 1) + (x + 1)^{2}'],
    [[0, 0, 0], 0, '= 0'],
    [[3], 1 / 3, '\\approx 3'],
  ])('writes %j at %f', (coefficients, x0, latex) => {
    expect(texPolynomial(coefficients, x0)).toBe(latex);
  });
});
