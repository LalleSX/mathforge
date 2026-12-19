import { expect, it } from 'vitest';
import { texLine, texNumber, texRelation } from './texNumber.ts';

it('distinguishes rounded values from floating-point noise', () => {
  expect(texRelation(1 / 3)).toBe('\\approx');
  expect(texRelation(0.1 + 0.2)).toBe('=');
  expect(texRelation(0.12345, 5)).toBe('=');
  expect(texRelation(0.12345, 4)).toBe('\\approx');
});

it.each([
  [0, 0, 'y = 0'],
  [-0, 3.5, 'y = 3{,}5'],
  [1, 0, 'y = x'],
  [-1, -3, 'y = -x - 3'],
  [2.5, 1, 'y = 2{,}5\\,x + 1'],
  [1 / 3, 0, 'y \\approx 0{,}3333\\,x'],
  [1, -1 / 3, 'y \\approx x - 0{,}3333'],
  [NaN, 1, '\\text{udefineret}'],
] as const)('prints the line with slope %s and intercept %s', (slope, intercept, expected) => {
  expect(texLine(slope, intercept)).toBe(expected);
});

it('formats extreme values as powers of ten', () => {
  expect(texNumber(1.25e-8)).toBe('1{,}25\\cdot 10^{-8}');
  expect(texNumber(Number.MAX_VALUE)).not.toContain('Infinity');
});
