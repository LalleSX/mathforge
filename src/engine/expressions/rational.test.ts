import { describe, expect, it } from 'vitest';
import { evaluate } from './evaluate.ts';
import { num, pow } from './expr.ts';
import { exactIntegerRoot, exactRationalPower, fromDecimalString, rat } from './rational.ts';
import { simplify } from './simplify.ts';
import { parseText } from './text.ts';

describe('finite decimal input', () => {
  it('keeps decimal places and signed exponents exact', () => {
    expect(fromDecimalString('-.25')).toEqual(rat(-1, 4));
    expect(fromDecimalString('0.0350e2')).toEqual(rat(7, 2));
    expect(fromDecimalString('1e-3')).toEqual(rat(1, 1000));
  });

  it('rejects missing digits or impractically large exponents before expansion', () => {
    for (const input of ['', '-', '.', 'e3', '-.e0']) expect(() => fromDecimalString(input)).toThrow(SyntaxError);
    for (const input of ['1e1000000000', '1e-1000000000']) expect(() => fromDecimalString(input)).toThrow(RangeError);
  });
});

describe('exact powers in display expressions', () => {
  it('finds exact roots and leaves nearby non-powers untouched', () => {
    for (const k of [2n, 3n, 10n, 31n]) {
      for (const n of [2n, 5n, 16n, 257n]) {
        expect(exactIntegerRoot(n ** k, k)).toBe(n);
        expect(exactIntegerRoot(n ** k + 1n, k)).toBeNull();
      }
    }
    expect(exactRationalPower(rat(4, 9), rat(-3, 2))).toEqual(rat(27, 8));
    expect(exactIntegerRoot(7n, 1n)).toBe(7n);
    expect(exactIntegerRoot(1n, 0n)).toBeNull();
  });

  it('leaves large powers and high-order roots symbolic', () => {
    expect(exactIntegerRoot(4n, 100_000_000n)).toBeNull();
    expect(exactRationalPower(rat(4), rat(100_000_001, 2))).toBeNull();
    for (const e of [pow(num(7), num(-100_000_000)), parseText('4^0.33333333')]) {
      expect(simplify(e).kind).toBe('pow');
    }
  });

  it('keeps zero to the zeroth power undefined', () => {
    expect(evaluate(simplify(pow(num(0), num(0))), {})).toBeNaN();
  });
});
