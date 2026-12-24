import { describe, expect, it } from 'vitest';
import { compile } from '../expressions/evaluate.ts';
import { parseText } from '../expressions/text.ts';
import { createRng } from '../generation/random.ts';
import type { Range } from './interval.ts';
import { excludesZero, rangeOf } from './interval.ts';

const between = (lo: number, hi: number): Range => ({ lo, hi, error: 0 });
const bounds = (f: string, lo: number, hi: number): Range | null => rangeOf(parseText(f), between(lo, hi));

describe('rangeOf', () => {
  it.each<[string, number, number, number, number]>([
    ['x^2', -1, 2, 0, 4],
    ['x^3', -1, 2, -1, 8],
    ['1/x', 1, 4, 0.25, 1],
    ['1/x^2', -2, -1, 0.25, 1],
    ['x^(1/3)', -8, 1, -2, 1],
    ['x^(2/3)', -8, 1, 0, 4],
    ['x^pi', 0, 1, 0, 1],
    ['2^(-x)', 0, 1, 0.5, 1],
    ['x^x', 1, 2, 1, 4],
    ['sin(x)', 1, 2, Math.sin(1), 1],
    ['cos(x)', 3, 7, -1, 1],
    ['tan(x)', -1, 1, -Math.tan(1), Math.tan(1)],
    ['abs(x)', -3, 1, 0, 3],
    ['arccos(x)', -1, 1, 0, Math.PI],
    // The two x's are not known to be the same, so the bounds are too wide.
    ['x - x^2', 0, 1, -1, 1],
    // Points without a value are not noticed.
    ['sqrt(x)', -1, 4, 0, 2],
  ])('%s from %f to %f', (f, lo, hi, least, greatest) => {
    const values = bounds(f, lo, hi)!;
    expect(values.lo).toBeCloseTo(least, 12);
    expect(values.hi).toBeCloseTo(greatest, 12);
    expect(values.error).toBeLessThan(1e-12);
  });

  it.each<[string, number, number]>([
    ['1/x', -1, 1],
    ['ln(x)', 0, 1],
    ['tan(x)', 1, 2],
    ['x^x', 0, 1],
    ['e^x', 0, 1000],
    ['a x', 0, 1],
  ])('has no bounds for %s from %f to %f', (f, lo, hi) => expect(bounds(f, lo, hi)).toBeNull());

  it('holds for every value', () => {
    const r = createRng(11);
    const inner = ['x', '2x - 1', 'x^2 - 3', '1 - x/3', 'e^x', 'x^(1/3)', 'sin(3x)', 'abs(x)'];
    const outer = ['sin(@)', 'cos(@)', 'tan(@)', 'e^(@)', '2^(@)', 'ln(@)', 'log(@)', '(@)^3', '(@)^2', '1/(@)', '(@)^(-2/3)', 'sqrt(@)', 'abs(@)', 'arctan(@)', 'arcsin(@)', '(@)^pi'];
    let checked = 0;
    for (let i = 0; i < 1500; i++) {
      const [g, h] = [r.pick(outer), r.pick(outer)].map((f) => f.replace('@', r.pick(inner)));
      const e = parseText(r.pick([`${g} + ${h}`, `(${g}) * (${h})`, r.pick(outer).replace('@', g!)]));
      const lo = r.int(-40, 40) / 10;
      const hi = lo + r.int(0, 30) / 10;
      const values = rangeOf(e, between(lo, hi));
      if (!values) continue;
      const f = compile(e);
      for (let k = 0; k <= 20; k++) {
        const y = f(lo + ((hi - lo) * k) / 20);
        if (Number.isNaN(y)) continue;
        checked++;
        expect(y).toBeGreaterThanOrEqual(values.lo - values.error);
        expect(y).toBeLessThanOrEqual(values.hi + values.error);
      }
    }
    expect(checked).toBeGreaterThan(10_000);
  });

  it('knows how uncertain a value is', () => {
    const isNotZero = (constant: string): boolean => excludesZero(rangeOf(parseText(constant))!);
    expect(isNotZero('(sqrt(2) + 1)(sqrt(2) - 1) - 1')).toBe(false);
    expect(isNotZero('ln(6) - ln(2) - ln(3)')).toBe(false);
    expect(isNotZero('1/10^12')).toBe(true);
    expect(isNotZero('sqrt(2) - 1.41421356')).toBe(true);
  });
});
