import { formatNumber } from '@/app/i18n.ts';
import { texNumber } from '@/lib/texNumber.ts';

export type Complex = readonly [number, number];

export const multiply = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
export const modulus = ([a, b]: Complex): number => Math.hypot(a, b);
/** Principal argument in ]−π, π]; undefined for 0. */
export const argument = ([a, b]: Complex): number => (a === 0 && b === 0 ? NaN : Math.atan2(b, a));

/** A result that differs from 0 by rounding only is 0. `size` is the size of the numbers it comes from. */
export const clean = (x: number, size = 1): number => (Math.abs(x) < 1e-9 * Math.max(1, size) ? 0 : x);

/** a + bi in LaTeX, without zero parts or unit coefficients. */
export function texComplex([re, im]: Complex, digits = 3): string {
  const [a, b] = [clean(re), clean(im)];
  if (b === 0) return texNumber(a, digits);
  const size = Number(Math.abs(b).toPrecision(digits)) === 1 ? '' : texNumber(Math.abs(b), digits);
  if (a === 0) return `${b < 0 ? '-' : ''}${size}\\mathrm{i}`;
  return `${texNumber(a, digits)} ${b < 0 ? '-' : '+'} ${size}\\mathrm{i}`;
}

/** "=" when texComplex shows the number exactly, otherwise "≈". */
export const complexRelation = (z: Complex, digits = 3): '=' | '\\approx' =>
  z.every((v) => Math.abs(Number(clean(v).toPrecision(digits)) - v) < 1e-10) ? '=' : '\\approx';

/** The same number for screen readers. */
export function sayComplex([re, im]: Complex): string {
  const [a, b] = [clean(re), clean(im)];
  if (b === 0) return formatNumber(a, 3);
  if (a === 0) return `${formatNumber(b, 3)} i`;
  return `${formatNumber(a, 3)} ${b < 0 ? 'minus' : 'plus'} ${formatNumber(Math.abs(b), 3)} i`;
}

/** An angle as a multiple of π when it is a simple fraction, otherwise as a decimal. */
export function texAngle(theta: number, digits = 3): string {
  if (!Number.isFinite(theta)) return '\\text{udefineret}';
  for (const d of [1, 2, 3, 4, 6, 12]) {
    const n = (theta / Math.PI) * d;
    if (Math.abs(n - Math.round(n)) < 1e-9) {
      const k = Math.round(n);
      if (k === 0) return '0';
      const top = `${Math.abs(k) === 1 ? '' : Math.abs(k)}\\pi`;
      return `${k < 0 ? '-' : ''}${d === 1 ? top : `\\frac{${top}}{${d}}`}`;
    }
  }
  return texNumber(theta, digits);
}
