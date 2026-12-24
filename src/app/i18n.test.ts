import { expect, it } from 'vitest';
import { formatNumber } from './i18n.ts';

it.each([
  [0.5, 4, '0,5'],
  [-0, 4, '0'],
  [NaN, 4, '–'],
  [6.1604e-7, 3, '6,16·10⁻⁷'],
  [-4.75e-14, 3, '-4,75·10⁻¹⁴'],
  [2.5e12, 3, '2,5·10¹²'],
])('formats %s with %s digits', (x, digits, text) => {
  expect(formatNumber(x, digits)).toBe(text);
});

it('keeps the zeros at the end on request', () => {
  expect(formatNumber(0.99999, 3, true)).toBe('1,00');
  expect(formatNumber(2e-7, 3, true)).toBe('2,00·10⁻⁷');
  expect(formatNumber(1234.5, 2, true)).toBe('1.200');
});
