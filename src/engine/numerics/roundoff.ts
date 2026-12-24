import type { Expr } from '../expressions/expr.ts';
import { dependsOn, sym } from '../expressions/expr.ts';
import { evaluate, realPow } from '../expressions/evaluate.ts';

/**
 * A computed number with a bound on its rounding error. Without a number the
 * value is NaN. The error is then 0 if f is undefined, and infinite if the
 * computer just cannot tell, because of rounding or because it is too large.
 */
export interface Rounded {
  readonly value: number;
  readonly error: number;
}

/** Twice the rounding of one operation, because library functions may be off by a little more. */
const UNIT = Number.EPSILON;
const ZERO: Rounded = { value: 0, error: 0 };
const UNDEFINED: Rounded = { value: NaN, error: 0 };
const UNKNOWN: Rounded = { value: NaN, error: Infinity };
const U = sym('u');

export const isUndefined = (a: Rounded): boolean => Number.isNaN(a.value) && a.error === 0;

/** Whether rounding can be all that separates the number from 0. */
const mayBeZero = (a: Rounded): boolean => Math.abs(a.value) <= a.error;

/** A whole number computed from whole numbers is exact, so 2² − 4 is 0 and not almost 0. */
const rounding = (value: number, ...from: number[]): number => ([value, ...from].every(Number.isSafeInteger) ? 0 : UNIT * Math.abs(value));

/** g(a), where g is one operation. The error in a moves the result, and the result is rounded. */
function apply(g: (v: number) => number, a: Rounded): Rounded {
  if (Number.isNaN(a.value)) return a;
  const value = g(a.value);
  const ends = a.error === 0 ? [value] : [g(a.value - a.error), g(a.value + a.error)];
  if (Number.isNaN(value)) return ends.every(Number.isNaN) ? UNDEFINED : UNKNOWN;
  const spread = Math.max(...ends.map((v) => Math.abs(v - value)));
  return { value, error: Number.isNaN(spread) ? Infinity : spread + rounding(value, a.value) };
}

/**
 * The same for powers and exp, whose values can pass 10³⁰⁸ or fall below 10⁻³²³.
 * Such a number exists and is not 0, but the computer cannot hold it.
 */
function applyGrowing(g: (v: number) => number, a: Rounded): Rounded {
  const result = apply(g, a);
  if (isUndefined(result) && Number.isFinite(g(Math.sign(a.value || a.error)))) return UNKNOWN;
  return result.value === 0 && a.value !== 0 ? { value: 0, error: Math.max(result.error, Number.MIN_VALUE) } : result;
}

function combine(a: Rounded, b: Rounded, value: number, error: number): Rounded {
  if (Number.isFinite(value)) return { value, error: Number.isNaN(error) ? Infinity : error + rounding(value, a.value, b.value) };
  return isUndefined(a) || isUndefined(b) ? UNDEFINED : UNKNOWN;
}

const sum = (a: Rounded, b: Rounded): Rounded => combine(a, b, a.value + b.value, a.error + b.error);
const product = (a: Rounded, b: Rounded): Rounded =>
  combine(a, b, a.value * b.value, a.error * Math.abs(b.value) + b.error * Math.abs(a.value) + a.error * b.error);

/**
 * The value of e at x with a bound on the rounding error, followed through every
 * operation. The difference of two almost equal numbers keeps their errors but
 * not their size, so (1 − cos x)/x² has few correct digits when x is small.
 *
 * With `settleZeros`, a part of e that rounding cannot tell from 0 is 0. That is
 * meant for a point such as π/2, where the computer finds cos x = 6·10⁻¹⁷.
 */
export function evaluateRounded(e: Expr, x: Rounded, settleZeros = false): Rounded {
  const go = (node: Expr): Rounded => {
    const part = evaluateRounded(node, x, settleZeros);
    return settleZeros && part.error < Infinity && mayBeZero(part) ? ZERO : part;
  };
  switch (e.kind) {
    case 'num':
    case 'const': {
      const value = evaluate(e, {});
      return Number.isNaN(value) ? UNDEFINED : { value, error: rounding(value) };
    }
    case 'sym':
      return e.name === 'x' ? x : UNDEFINED;
    case 'add':
      return e.terms.map(go).reduce(sum);
    case 'mul':
      return e.factors.map(go).reduce(product);
    case 'pow': {
      const [base, exponent] = [go(e.base), go(e.exp)];
      // Near 0 a negative power passes every bound, and at 0 it has no value.
      if (base.error > 0 && mayBeZero(base) && exponent.value - exponent.error < 0) return UNKNOWN;
      // The exponent as it is written decides whether a negative number has the root.
      if (!dependsOn(e.exp, 'x')) return applyGrowing((u) => evaluate({ ...e, base: U }, { u }), base);
      const power = applyGrowing((u) => realPow(u, exponent.value), base);
      return combine(power, exponent, power.value, power.error + apply((u) => realPow(base.value, u), exponent).error);
    }
    case 'fn': {
      const g = (u: number): number => evaluate({ ...e, arg: U }, { u });
      return (e.name === 'exp' ? applyGrowing : apply)(g, go(e.arg));
    }
  }
}

/** How many significant digits rounding has left untouched: 0.5004 with the error 0.0004 has three. */
export function certainDigits({ value, error }: Rounded): number {
  if (!Number.isFinite(value + error)) return 0;
  if (error === 0) return 17;
  if (value === 0) return 0;
  const leading = Math.floor(Math.log10(Math.abs(value)));
  return Math.min(17, Math.max(0, leading - Math.ceil(Math.log10(2 * error)) + 1));
}
