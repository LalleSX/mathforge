import type { Expr } from '../expressions/expr.ts';
import type { Rounded } from './roundoff.ts';
import { evaluateRounded, isUndefined } from './roundoff.ts';

/**
 * What the values of f do as x approaches x0 from one side, judged from samples.
 * This is evidence and not a proof. When the samples do not settle the question,
 * the answer is `unclear` rather than a guess.
 */
export type Approach =
  | { readonly kind: 'value'; readonly value: number; readonly error: number }
  | { readonly kind: 'infinite'; readonly sign: 1 | -1 }
  | { readonly kind: 'oscillating' }
  | { readonly kind: 'undefined' }
  | { readonly kind: 'unclear' };

/** A whole number is held exactly, but π/2 and 0.1 are not. */
const inputError = (x0: number): number => (Number.isInteger(x0) ? 0 : Number.EPSILON * Math.abs(x0));

/** f(x0 + h) for h ≠ 0, where the sum x0 + h is itself rounded. */
export function valueNear(f: Expr, x0: number, h: number): Rounded {
  const x = x0 + h;
  if (x === x0) return { value: NaN, error: Infinity };
  return evaluateRounded(f, { value: x, error: inputError(x0) + Math.abs(h - (x - x0)) });
}

/**
 * f(x0) itself. x0 stands for an exact number, so a denominator that rounding
 * cannot tell from 0 is 0. Otherwise 1/cos x would have a value at π/2.
 */
export function valueAt(f: Expr, x0: number): Rounded {
  const at = evaluateRounded(f, { value: x0, error: inputError(x0) }, true);
  return Number.isNaN(at.value) ? { value: NaN, error: 0 } : at;
}

/** The values of f with |x − x0| between two powers of √10, from the furthest to the nearest. */
interface Window {
  readonly values: readonly number[];
  readonly low: number;
  readonly high: number;
  /** The largest rounding error. */
  readonly noise: number;
}

const WINDOWS = 16; // from a distance of 1 down to 10⁻⁸
const PER_WINDOW = 6;

const sampleWindow = (f: Expr, x0: number, side: 1 | -1, k: number): Rounded[] =>
  // The offset avoids the distances 1, 1/10, 1/100, …, where sin(π/x) is always 0.
  Array.from({ length: PER_WINDOW }, (_, i) => valueNear(f, x0, side * 10 ** (-(k + (i + 0.37) / PER_WINDOW) / 2)));

function summarise(samples: readonly Rounded[]): Window {
  const values = samples.map((s) => s.value);
  return { values, low: Math.min(...values), high: Math.max(...values), noise: Math.max(...samples.map((s) => s.error)) };
}

/**
 * Cauchy's criterion on samples: the values have a limit if they lie ever closer
 * together in ever nearer windows. They must do so at a steady rate, because
 * 1/ln x also seems to settle on a computer, far from its limit 0.
 */
function limitOf(windows: readonly Window[]): Approach | null {
  const spread = (w: Window): number => w.high - w.low;
  const widths = windows.map((w) => spread(w) + 2 * w.noise);
  const width = Math.min(...widths);
  const best = widths.indexOf(width);
  const { values, low, high } = windows[best]!;
  // A factor of 0.71 per window is the rate of |x − x0|^0.3. Rounding hides anything below the noise.
  const shrinks = (k: number): boolean => spread(windows[k]!) <= 0.71 * spread(windows[k - 1]!) + 2 * windows[k]!.noise;
  const constant = width <= Math.max(1e-12 * Math.max(Math.abs(low), Math.abs(high)), 1e-300);
  if (!constant && !(best >= 3 && [best - 2, best - 1, best].every(shrinks))) return null;
  // Nearer windows may be blurred by rounding, but must not leave the neighbourhood.
  if (!windows.slice(best + 1).every((w) => w.low >= low - 2 * (width + w.noise) && w.high <= high + 2 * (width + w.noise))) return null;
  const last = values.at(-1)!;
  if (constant) return { kind: 'value', value: last, error: width };
  // Values at the same place in three windows are nearly a geometric sequence, whose limit is known.
  const step = last - windows[best - 1]!.values.at(-1)!;
  const ratio = step / (windows[best - 1]!.values.at(-1)! - windows[best - 2]!.values.at(-1)!);
  return { kind: 'value', value: Math.abs(ratio) < 0.8 ? last + (step * ratio) / (1 - ratio) : last, error: width };
}

/** The values pass every bound: they keep their sign, and their growth does not slow down. */
function growsWithoutBound(windows: readonly Window[]): Approach | null {
  const sign = windows.at(-1)!.low > 0 ? 1 : -1;
  const sizes = windows.slice(-6).map((w) => (sign > 0 ? { min: w.low, max: w.high } : { min: -w.high, max: -w.low }));
  const grows = sizes.every((s, i) => s.min > 0 && (i === 0 || s.min >= sizes[i - 1]!.max * (1 - 1e-6)));
  const steps = sizes.slice(1).map((s, i) => s.min - sizes[i]!.min);
  const steady = steps.slice(1).every((s, i) => s >= 0.95 * steps[i]!);
  return grows && steady ? { kind: 'infinite', sign } : null;
}

/** The values keep turning, and the swings do not become smaller. */
function oscillates(windows: readonly Window[]): boolean {
  const swing = (ws: readonly Window[]): number => Math.max(...ws.map((w) => w.high)) - Math.min(...ws.map((w) => w.low));
  const tail = windows.slice(-10);
  const values = tail.flatMap((w) => w.values);
  const turns = values.filter((v, i) => i > 0 && i < values.length - 1 && (v - values[i - 1]!) * (values[i + 1]! - v) < 0);
  return tail.length === 10 && turns.length >= 3 && swing(tail.slice(5)) >= 0.8 * swing(tail.slice(0, 5));
}

export function approach(f: Expr, x0: number, side: 1 | -1): Approach {
  const samples = Array.from({ length: WINDOWS }, (_, k) => sampleWindow(f, x0, side, k));
  if (samples.at(-1)!.every(isUndefined)) return { kind: 'undefined' };
  const windows = samples.filter((w) => w.every((s) => Number.isFinite(s.value + s.error))).map(summarise);
  const limit = windows.length > 0 && limitOf(windows);
  if (limit) return limit;
  const clear = windows.filter((w) => w.noise <= 0.01 * Math.max(Math.abs(w.low), Math.abs(w.high)));
  if (clear.length < 3) return { kind: 'unclear' };
  return growsWithoutBound(clear) ?? { kind: oscillates(clear) ? 'oscillating' : 'unclear' };
}
