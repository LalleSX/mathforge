import { evaluate, rationalExponent } from '../expressions/evaluate.ts';
import type { Expr } from '../expressions/expr.ts';
import { cos, num, pow, sub } from '../expressions/expr.ts';
import type { Range } from '../numerics/interval.ts';
import { excludesZero, rangeOf } from '../numerics/interval.ts';
import { derivative } from './differentiate.ts';
import { partsOf } from './integrandForms.ts';

/** What a part of an expression must be for the whole to have a value. */
interface Condition {
  readonly of: Expr;
  readonly must: 'be positive' | 'not be negative' | 'not be zero';
}

/** The conditions for e to have a value, those of its parts first. */
function conditions(e: Expr): Condition[] {
  return [...partsOf(e).flatMap(conditions), ...ownConditions(e)];
}

function ownConditions(e: Expr): Condition[] {
  if (e.kind === 'pow') {
    const r = rationalExponent(e.exp);
    const isEvenRoot = !r || r.d % 2n === 0n;
    // An exponent with x in it has no value here, and counts too.
    const mayBeZero = r ? r.n > 0n : evaluate(e.exp, {}) > 0;
    if (!mayBeZero) return [{ of: e.base, must: isEvenRoot ? 'be positive' : 'not be zero' }];
    return isEvenRoot ? [{ of: e.base, must: 'not be negative' }] : [];
  }
  if (e.kind !== 'fn') return [];
  switch (e.name) {
    case 'ln':
    case 'log10':
      return [{ of: e.arg, must: 'be positive' }];
    case 'tan':
      return [{ of: cos(e.arg), must: 'not be zero' }];
    case 'arcsin':
    case 'arccos':
      return [{ of: sub(num(1), pow(e.arg, num(2))), must: 'not be negative' }];
    default:
      return [];
  }
}

/** How many pieces of an interval to look at before giving up. */
const MAX_PIECES = 4000;

/** The least range with both p and q in it. */
const hull = (p: Range, q: Range): Range => ({ lo: Math.min(p.lo, q.lo), hi: Math.max(p.hi, q.hi), error: Math.max(p.error, q.error) });

/** Shown by bounds on the whole interval, or on each half of it, and so on. */
function holds({ of: g, must }: Condition, from: Range, to: Range, variable: string): boolean {
  const isShown = (values: Range | null): boolean => {
    if (!values) return false;
    if (must === 'not be zero') return excludesZero(values);
    // 0 with a rounding error counts as 0, as in √(sin x) for x = π.
    return must === 'be positive' ? values.lo > values.error : values.lo >= -values.error;
  };
  let slope: Expr | undefined;
  /** When g only rises or only falls from p to q, its values lie between g(p) and g(q). Needed where g reaches 0 at an end, as 2x − x² does. */
  const betweenEnds = (p: Range, q: Range): Range | null => {
    slope ??= derivative(g, { variable });
    const d = rangeOf(slope, hull(p, q), variable);
    const [first, last] = [rangeOf(g, p, variable), rangeOf(g, q, variable)];
    if (!d || !first || !last || (d.lo < -d.error && d.hi > d.error)) return null;
    const values = hull(first, last);
    return { ...values, error: values.error + d.error * (q.hi - p.lo) };
  };
  const pieces: Array<readonly [Range, Range]> = [[from, to]];
  for (let tried = 1; pieces.length > 0; tried++) {
    if (tried > MAX_PIECES) return false;
    const [p, q] = pieces.pop()!;
    if (isShown(rangeOf(g, hull(p, q), variable)) || isShown(betweenEnds(p, q))) continue;
    const x = (p.lo + q.lo) / 2;
    const middle: Range = { lo: x, hi: x, error: 0 };
    if (x <= p.lo || x >= q.lo || !isShown(rangeOf(g, middle, variable))) return false;
    pieces.push([p, middle], [middle, q]);
  }
  return true;
}

/**
 * Does e have a value everywhere from a to b, both included? Everything it is
 * made of is continuous where it is defined, so then e is continuous too.
 * False also when that could not be shown.
 */
export function isDefinedOn(e: Expr, a: Expr, b: Expr, variable = 'x'): boolean {
  const [p, q] = [rangeOf(a), rangeOf(b)];
  if (!p || !q) return false;
  const [from, to] = p.lo < q.lo ? [p, q] : [q, p];
  return rangeOf(e, from, variable) !== null && conditions(e).every((c) => holds(c, from, to, variable));
}
