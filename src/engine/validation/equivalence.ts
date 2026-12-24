import type { Expr } from '../expressions/expr.ts';
import { fn, freeSymbols, sub, substitute, sym } from '../expressions/expr.ts';
import { compile } from '../expressions/evaluate.ts';
import { excludesZero, rangeOf } from '../numerics/interval.ts';
import { isIdenticallyZero } from './normalForm.ts';

/**
 * Deciding whether two expressions denote the same function of one variable.
 *
 * - `equivalent`: proved symbolically (normal form of the difference is zero).
 * - `different`: a numerical counterexample where both sides are defined and
 *   differ far beyond rounding error. A counterexample is evidence, not a guess.
 * - `numerically-equivalent`: no proof, but agreement on every sample. Never
 *   reported as proved; the UI says so.
 * - `undetermined`: too few points where both are defined to say anything.
 *
 * Domain differences (one side defined where the other is not) are reported
 * separately: they do not make an answer wrong on the common domain.
 */
export type EquivalenceVerdict =
  | { readonly verdict: 'equivalent'; readonly method: 'symbolic' }
  | { readonly verdict: 'numerically-equivalent'; readonly samples: number }
  | { readonly verdict: 'different'; readonly counterexample: Counterexample }
  | { readonly verdict: 'undetermined'; readonly reason: 'no-common-domain' | 'inconclusive' };

export interface Counterexample {
  /** Value of the variable (undefined for constant expressions). */
  readonly at: number | null;
  readonly expected: number;
  readonly actual: number;
  /** Imaginary parts, present only when complex numbers were compared. */
  readonly expectedIm?: number;
  readonly actualIm?: number;
}

export interface DomainDifference {
  /** A point where the expected expression is defined but the candidate is not. */
  readonly candidateUndefinedAt: number | null;
  /** A point where the candidate is defined but the expected expression is not. */
  readonly candidateDefinedOutsideAt: number | null;
}

export interface EquivalenceReport {
  readonly result: EquivalenceVerdict;
  readonly domain: DomainDifference;
}

/**
 * Deterministic sample points: irregular values that avoid integers, simple
 * fractions and multiples of π, where special-case coincidences are unlikely.
 */
export const SAMPLE_POINTS: readonly number[] = [
  0.3173, -0.4419, 0.7853981 + 0.0391, -1.2731, 1.6142, -2.0477, 2.4719, -2.9113, 3.3359, -3.7741, 0.0913, -0.1529,
  4.2307, -4.6871, 5.7369, -6.1103, 1.1271, -1.7323, 2.8957, -0.8679, 7.4113, -9.2011, 0.5527, 1.9381,
];

/** The sample points an exercise allows: all of them, or only the positive ones when it says that x > 0. */
export const samplePoints = (positive = false): readonly number[] => (positive ? SAMPLE_POINTS.filter((x) => x > 0) : SAMPLE_POINTS);

const REL_TOL_SAME = 1e-9;
const REL_TOL_STRONG = 1e-3;
const REL_TOL_WEAK = 1e-7;

function relativeDifference(a: number, b: number): number {
  return Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b));
}

/**
 * Whether two expressions agree wherever both are defined, or, with `positive`,
 * for x > 0. Every positive x is eᵘ for a real u, and the normal form can take
 * roots of eᵘ apart: √(x⁶) = x³ is an identity there, but not for negative x.
 */
export function checkEquivalence(expected: Expr, candidate: Expr, variable = 'x', positive = false): EquivalenceReport {
  const difference = sub(candidate, expected);
  const isZero = (e: Expr): boolean => isIdenticallyZero(e, [variable]).status === 'zero';
  const proved = isZero(difference) || (positive && isZero(substitute(difference, variable, fn('exp', sym(variable)))));
  const numeric = sampleCompare(expected, candidate, variable, positive);
  if (proved) return { result: { verdict: 'equivalent', method: 'symbolic' }, domain: numeric.domain };
  return { result: numeric.result, domain: numeric.domain };
}

/** Numerical comparison only. Used for evidence of difference and for domain probing. */
export function sampleCompare(expected: Expr, candidate: Expr, variable = 'x', positive = false): EquivalenceReport {
  const vars = new Set([...freeSymbols(expected), ...freeSymbols(candidate)]);
  const isConstant = !vars.has(variable);
  const f = compile(expected, variable);
  const g = compile(candidate, variable);
  const points = isConstant ? [0] : samplePoints(positive);
  let both = 0;
  let candidateUndefinedAt: number | null = null;
  let candidateDefinedOutsideAt: number | null = null;
  const disagreements: Array<{ at: number; expected: number; actual: number; rel: number }> = [];
  for (const x of points) {
    const a = f(x);
    const b = g(x);
    const da = Number.isFinite(a);
    const db = Number.isFinite(b);
    if (da && !db) candidateUndefinedAt ??= x;
    if (!da && db) candidateDefinedOutsideAt ??= x;
    if (!da || !db) continue;
    both++;
    const rel = relativeDifference(a, b);
    if (rel > REL_TOL_SAME) disagreements.push({ at: x, expected: a, actual: b, rel });
  }
  // Removable singularities often sit exactly on small integers. Keep these
  // probes separate so exceptional points never count as numerical agreement.
  if (!isConstant) {
    for (const x of positive ? [1, 2] : [0, 1, -1, 2, -2]) {
      const da = Number.isFinite(f(x));
      const db = Number.isFinite(g(x));
      if (da && !db) candidateUndefinedAt ??= x;
      if (!da && db) candidateDefinedOutsideAt ??= x;
    }
  }
  const domain: DomainDifference = {
    candidateUndefinedAt: isConstant ? null : candidateUndefinedAt,
    candidateDefinedOutsideAt: isConstant ? null : candidateDefinedOutsideAt,
  };
  const strong = disagreements.filter((d) => d.rel > REL_TOL_STRONG);
  const weak = disagreements.filter((d) => d.rel > REL_TOL_WEAK);
  // A constant has one sample only, but bounds on the rounding error settle whether 1201 and 1200 differ.
  const bounds = isConstant && weak.length > 0 ? rangeOf(sub(candidate, expected)) : null;
  const evidence = strong[0] ?? (weak.length >= 2 || (bounds && excludesZero(bounds)) ? weak[0] : undefined);
  if (evidence) {
    return {
      result: { verdict: 'different', counterexample: { at: isConstant ? null : evidence.at, expected: evidence.expected, actual: evidence.actual } },
      domain,
    };
  }
  if (disagreements.length > 0) return { result: { verdict: 'undetermined', reason: 'inconclusive' }, domain };
  if (both < (isConstant ? 1 : 4)) return { result: { verdict: 'undetermined', reason: 'no-common-domain' }, domain };
  return { result: { verdict: 'numerically-equivalent', samples: both }, domain };
}
