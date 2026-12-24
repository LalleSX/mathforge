import { expect, it } from 'vitest';
import { formatRounded } from './formatRounded.ts';

it.each([
  [2.1, 1e-14, '2,1'],
  [2.0009999999999177, 1e-12, '2,001'],
  [0.9999999983, 1e-15, '1,000000'],
  [0.50004445, 4e-4, '0,500'],
  [1 / 3, 1e-16, '0,3333333'],
  [1e6, 1e-9, '1.000.000'],
  [0, 0, '0'],
  [2e-19, 3e-19, '0'],
  [-413.7, 22204, 'usikker'],
  [NaN, Infinity, 'usikker'],
  [NaN, 0, '–'],
])('writes %d with the error %d', (value, error, text) => expect(formatRounded({ value, error })).toBe(text));
