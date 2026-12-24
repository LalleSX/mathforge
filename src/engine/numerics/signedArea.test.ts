import { describe, expect, it } from 'vitest';
import { signedArea, splitBySign } from './signedArea.ts';

describe('splitBySign', () => {
  it('finds the zeros between the parts, also when they fall on a sample', () => {
    const parts = splitBySign((x) => x ** 3 - x, -1.5, 1.5);
    expect(parts.map((p) => p.sign)).toEqual([-1, 1, -1, 1]);
    for (const [i, zero] of [-1, 0, 1].entries()) {
      expect(parts[i]!.b).toBeCloseTo(zero, 12);
      expect(parts[i + 1]!.a).toBe(parts[i]!.b);
    }
    expect(parts[0]!.a).toBe(-1.5);
    expect(parts.at(-1)!.b).toBe(1.5);
  });
  it('keeps one part where d only touches zero, is undefined at a point or vanishes for a while', () => {
    expect(splitBySign((x) => x * x, -1, 1)).toHaveLength(1);
    expect(splitBySign((x) => Math.sin(x) / x, -1, 1)).toHaveLength(1);
    expect(splitBySign((x) => Math.max(0, Math.abs(x) - 0.5), -1, 1)).toMatchObject([{ a: -1, b: 1, sign: 1 }]);
    expect(splitBySign(() => 0, 0, 1)).toEqual([]);
  });
  it('is not fooled by the rounding at a zero', () => {
    // Both have a sample at the zero, where the computed value has the wrong sign.
    const touching = (x: number): number => x ** 2 + 0.6 * x + 0.09;
    expect(touching(-1.2 + (3.75 * 96) / 400)).toBeLessThan(0);
    expect(splitBySign(touching, -1.2, 2.55)).toEqual([expect.objectContaining({ a: -1.2, b: 2.55, sign: 1 })]);
    expect(Math.sin(Math.PI)).toBeGreaterThan(0);
    expect(splitBySign(Math.sin, Math.PI, 2 * Math.PI)).toEqual([expect.objectContaining({ a: Math.PI, b: 2 * Math.PI, sign: -1 })]);
  });
  it('marks where the graphs are furthest apart', () => {
    expect(splitBySign((x) => x * (2 - x), 0, 2)[0]!.widest).toBeCloseTo(1, 2);
  });
  it('separates the two sides of a pole', () => {
    const [left, right] = splitBySign((x) => 1 / x, -1, 1.1);
    expect([left!.sign, right!.sign]).toEqual([-1, 1]);
    expect(right!.a).toBeCloseTo(0, 12);
  });
});

describe('signedArea', () => {
  it.each<[string, (x: number) => number, number, number, number, number]>([
    ['parts that cancel', (x) => x ** 3 - x, -1, 1, 0.25, 0.25],
    ['a region above', (x) => x + 2 - x * x, -1, 2, 4.5, 0],
    ['a region below', (x) => x * x - 1, -1, 1, 0, 4 / 3],
    ['a whole period', Math.sin, 0, 2 * Math.PI, 2, 2],
    ['two identical graphs', () => 0, 0, 3, 0, 0],
  ])('measures %s', (_name, d, a, b, above, below) => {
    const r = signedArea(d, a, b);
    expect(r.converged).toBe(true);
    expect(r.above).toBeCloseTo(above, 9);
    expect(r.below).toBeCloseTo(below, 9);
  });
  it.each<[string, (x: number) => number]>([
    ['an unbounded region', (x) => 1 / x],
    ['a gap in the domain', (x) => Math.sqrt(x * x - 0.25)],
    ['a function without values', () => NaN],
  ])('has no value for %s', (_name, d) => expect(signedArea(d, -1, 1).converged).toBe(false));
});
