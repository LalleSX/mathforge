import { formatNumber } from '@/app/i18n.ts';
import type { Rounded } from '@/engine/numerics/roundoff.ts';
import { certainDigits, isUndefined } from '@/engine/numerics/roundoff.ts';

/** The most digits a value is written with. */
export const TABLE_DIGITS = 7;

/**
 * A computed value with only the digits that rounding has left untouched.
 * A value that has more digits than shown keeps its zeros at the end, so
 * 0.99999999 becomes 1,000000, while 2.1 stays 2,1.
 */
export function formatRounded(r: Rounded): string {
  if (isUndefined(r)) return '–';
  const digits = Math.min(TABLE_DIGITS, certainDigits(r));
  if (digits === 0) return Math.abs(r.value) + r.error < 1e-10 ? '0' : 'usikker';
  const complete = digits === TABLE_DIGITS && Math.abs(Number(r.value.toPrecision(digits)) - r.value) <= r.error;
  return formatNumber(r.value, digits, !complete);
}
