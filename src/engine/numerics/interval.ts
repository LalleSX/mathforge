import { evaluate, rationalExponent } from '../expressions/evaluate.ts';
import type { Expr, FnName } from '../expressions/expr.ts';
import { toNumber } from '../expressions/rational.ts';

/**
 * Interval arithmetic: bounds that hold for every x in an interval, where
 * samples only tell about the points they are taken in.
 */

/** Every value lies between lo and hi, and these two are known to within `error`. */
export interface Range {
  readonly lo: number;
  readonly hi: number;
  readonly error: number;
}

/** Rounding error of one operation, relative to its result. */
const ROUNDING = 2 ** -51;

const largest = (lo: number, hi: number): number => Math.max(Math.abs(lo), Math.abs(hi));

/** Null when there are no bounds, or when they are too large for a number. */
function range(lo: number, hi: number, inherited: number): Range | null {
  const error = inherited + ROUNDING * largest(lo, hi);
  return Number.isFinite(hi - lo + error) ? { lo, hi, error } : null;
}

/** Is it certain that 0 is not among the values? */
export const excludesZero = ({ lo, hi, error }: Range): boolean => lo > error || hi < -error;

const plus = (u: Range, v: Range): Range | null => range(u.lo + v.lo, u.hi + v.hi, u.error + v.error);

function times(u: Range, v: Range): Range | null {
  const products = [u.lo * v.lo, u.lo * v.hi, u.hi * v.lo, u.hi * v.hi];
  return range(Math.min(...products), Math.max(...products), largest(u.lo, u.hi) * v.error + largest(v.lo, v.hi) * u.error + u.error * v.error);
}

/** g(u) for a g that only rises or only falls. */
function monotone(u: Range, g: (x: number) => number): Range | null {
  const [p, q] = [g(u.lo), g(u.hi)];
  const errors = [g(u.lo - u.error) - p, g(u.lo + u.error) - p, g(u.hi - u.error) - q, g(u.hi + u.error) - q];
  return range(Math.min(p, q), Math.max(p, q), Math.max(...errors.map(Math.abs)));
}

/** sin or cos, with its maxima at `top` + 2πk and its minima halfway between them. */
function wave(u: Range, g: (x: number) => number, top: number): Range | null {
  const contains = (x: number): boolean => Math.ceil((u.lo - x) / (2 * Math.PI)) <= Math.floor((u.hi - x) / (2 * Math.PI));
  const [p, q] = [g(u.lo), g(u.hi)];
  return range(contains(top + Math.PI) ? -1 : Math.min(p, q), contains(top) ? 1 : Math.max(p, q), u.error + ROUNDING * largest(u.lo, u.hi));
}

const cosine = (u: Range): Range | null => wave(u, Math.cos, 0);
const absolute = (u: Range): Range => ({ lo: Math.max(0, u.lo, -u.hi), hi: largest(u.lo, u.hi), error: u.error });

function applyFn(name: FnName, u: Range): Range | null {
  const inside = (x: number): number => Math.min(1, Math.max(-1, x));
  switch (name) {
    case 'sin':
      return wave(u, Math.sin, Math.PI / 2);
    case 'cos':
      return cosine(u);
    case 'tan': {
      const c = cosine(u);
      return c && excludesZero(c) ? monotone(u, Math.tan) : null;
    }
    case 'exp':
      return monotone(u, Math.exp);
    case 'ln':
      return monotone(u, Math.log);
    case 'log10':
      return monotone(u, Math.log10);
    case 'abs':
      return absolute(u);
    case 'arcsin':
      return monotone(u, (x) => Math.asin(inside(x)));
    case 'arccos':
      return monotone(u, (x) => Math.acos(inside(x)));
    case 'arctan':
      return monotone(u, Math.atan);
  }
}

/** u^k. The parity is that of an exponent with an odd denominator. Without it, u^k is defined for u ≥ 0 only. */
function power(u: Range, k: number, parity: 'even' | 'odd' | null): Range | null {
  if (k < 0) {
    const p = power(u, -k, parity);
    return p && excludesZero(p) ? monotone(p, (x) => 1 / x) : null;
  }
  if (parity === 'odd') return monotone(u, (x) => Math.sign(x) * Math.abs(x) ** k);
  return monotone(parity === 'even' ? absolute(u) : u, (x) => Math.max(0, x) ** k);
}

/**
 * Bounds on e when x lies in the given range, or null when there are none to
 * give. Points where e has no value are not noticed: √x on [−1, 4] gives [0, 2].
 */
export function rangeOf(e: Expr, x?: Range, variable = 'x'): Range | null {
  const go = (n: Expr): Range | null => rangeOf(n, x, variable);
  switch (e.kind) {
    case 'num':
    case 'const': {
      const value = evaluate(e, {});
      return range(value, value, 0);
    }
    case 'sym':
      return e.name === variable && x ? x : null;
    case 'add':
      return e.terms.map(go).reduce((sum, u) => sum && u && plus(sum, u));
    case 'mul':
      return e.factors.map(go).reduce((product, u) => product && u && times(product, u));
    case 'pow': {
      const u = go(e.base);
      const r = rationalExponent(e.exp);
      if (r) return u && power(u, toNumber(r), r.d % 2n === 0n ? null : r.n % 2n === 0n ? 'even' : 'odd');
      const k = go(e.exp);
      // u^k is e^(k ln u), and x^π may start at 0.
      const log = u && monotone(u, Math.log);
      const exponent = log && k && times(k, log);
      return exponent ? monotone(exponent, Math.exp) : u && k && k.lo === k.hi ? power(u, k.lo, null) : null;
    }
    case 'fn': {
      const u = go(e.arg);
      return u && applyFn(e.name, u);
    }
  }
}
