import type { Approach } from '@/engine/numerics/limit.ts';
import type { Rounded } from '@/engine/numerics/roundoff.ts';
import { certainDigits, isUndefined } from '@/engine/numerics/roundoff.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { texAngle } from './complexText.ts';

type Value = Extract<Approach, { kind: 'value' }>;

/** One limit for both sides, or null when they differ or one of them has none. */
export function commonLimit(left: Approach, right: Approach): Value | null {
  if (left.kind !== 'value' || right.kind !== 'value') return null;
  if (Math.abs(left.value - right.value) > left.error + right.error) return null;
  return left.error < right.error ? left : right;
}

/** A value that uses all its digits is rounded, as in "ca. 2,71828". A number such as 0,25 ends earlier, but π/2 only seems to end at 1,5708. */
function sayValue(v: Value): string {
  if (Math.abs(v.value) <= v.error) return '$0$';
  const digits = Math.min(6, Math.max(2, certainDigits(v)));
  const shown = Number(v.value.toPrecision(digits));
  const ends = shown === Number(v.value.toPrecision(digits - 1)) && Math.abs(shown - v.value) <= v.error;
  return `${ends ? '' : 'ca. '}$${texNumber(v.value, digits)}$`;
}

function sayApproach(a: Approach): string {
  switch (a.kind) {
    case 'value':
      return `nærmer $f(x)$ sig ${sayValue(a)}`;
    case 'infinite':
      return `går $f(x)$ mod $${a.sign < 0 ? '-' : ''}\\infty$`;
    case 'oscillating':
      return 'bliver $f(x)$ ved med at svinge';
    default:
      return 'kan tallene ikke afgøre, hvad $f(x)$ nærmer sig';
  }
}

function sayConclusion(left: Approach, right: Approach, at: Rounded, x: string): string {
  if (left.kind === 'unclear' || right.kind === 'unclear') return '';
  const common = commonLimit(left, right);
  if (common) {
    if (isUndefined(at)) return ` Grænseværdien findes, selv om $f$ ikke er defineret i $${x}$.`;
    const same = Math.abs(at.value - common.value) <= at.error + common.error;
    return same ? ` Det er også værdien $f(${x})$, så $f$ er kontinuert i $${x}$.` : '';
  }
  if (left.kind === 'value' && right.kind === 'value') return ` De to tal er forskellige, så $f$ har ingen grænseværdi i $${x}$.`;
  const sameInfinity = left.kind === 'infinite' && right.kind === 'infinite' && left.sign === right.sign;
  return ` Der er ingen ${sameInfinity ? 'endelig ' : ''}grænseværdi.`;
}

/** What the samples suggest about the limit of f at x0, as rich text. `at` is f(x0) itself. */
export function sayLimit(left: Approach, right: Approach, at: Rounded, x0: number): string {
  const x = texAngle(x0, 6);
  if (left.kind === 'undefined' && right.kind === 'undefined') return `$f$ er ikke defineret tæt på $${x}$.`;
  if (left.kind === 'undefined' || right.kind === 'undefined') {
    const [missing, other, side] = left.kind === 'undefined' ? ['venstre', 'højre', right] : ['højre', 'venstre', left];
    // On a domain that ends at x0, one side is all there is.
    const conclusion = side.kind === 'value' ? '' : sayConclusion(side, side, at, x);
    return `Til ${missing} for $${x}$ er $f$ ikke defineret. Fra ${other} ${sayApproach(side)}.${conclusion}`;
  }
  const alike = commonLimit(left, right) ?? (left.kind !== 'value' && sayApproach(left) === sayApproach(right) ? left : null);
  const sides = alike ? `Fra begge sider ${sayApproach(alike)}.` : `Fra venstre ${sayApproach(left)}, og fra højre ${sayApproach(right)}.`;
  return sides + sayConclusion(left, right, at, x);
}
