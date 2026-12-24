import { texNumber } from './texNumber.ts';

/**
 * "= 1 + x + 0,5x^2" from coefficients of (x − x₀)ᵏ. Uses ≈ when a coefficient
 * or x₀ is rounded, and leaves out terms that are zero.
 */
export function texPolynomial(coefficients: readonly number[], x0: number, digits = 3): string {
  const round = (v: number): number => Number(v.toPrecision(digits));
  const base = Math.abs(x0) < 1e-12 ? 'x' : `(x ${x0 < 0 ? '+' : '-'} ${texNumber(Math.abs(x0), digits)})`;
  let exact = Math.abs(round(x0) - x0) < 1e-12;
  let out = '';
  coefficients.forEach((c, k) => {
    if (Math.abs(c) < 1e-12) return;
    if (Math.abs(round(c) - c) > 1e-12 * Math.max(1, Math.abs(c))) exact = false;
    const size = Math.abs(round(c));
    const power = k === 0 ? '' : k === 1 ? base : `${base}^{${k}}`;
    const term = k > 0 && size === 1 ? power : `${texNumber(size, digits)}${power}`;
    out += out === '' ? `${c < 0 ? '-' : ''}${term}` : ` ${c < 0 ? '-' : '+'} ${term}`;
  });
  return `${exact ? '=' : '\\approx'} ${out || '0'}`;
}
