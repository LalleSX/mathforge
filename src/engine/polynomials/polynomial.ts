import type { Expr } from '../expressions/expr.ts';
import { add, mul, num, pow, ratNum, X } from '../expressions/expr.ts';
import type { Rational } from '../expressions/rational.ts';
import * as Q from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';

/**
 * Polynomials with rational coefficients. `p[k]` is the coefficient of x^k and
 * the last entry is non-zero; the zero polynomial is the empty list.
 */
export type Polynomial = readonly Rational[];

export function trim(p: Polynomial): Polynomial {
  let n = p.length;
  while (n > 0 && Q.isZero(p[n - 1]!)) n--;
  return n === p.length ? p : p.slice(0, n);
}

/** From integer coefficients in descending order: poly(1, 0, -4) is x² − 4. */
export const poly = (...descending: number[]): Polynomial => trim(descending.map((c) => Q.rat(c)).reverse());

export const degree = (p: Polynomial): number => p.length - 1;
const at = (p: Polynomial, k: number): Rational => p[k] ?? Q.ZERO;

export function addPoly(a: Polynomial, b: Polynomial): Polynomial {
  return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, k) => Q.add(at(a, k), at(b, k))));
}

export function mulPoly(a: Polynomial, b: Polynomial): Polynomial {
  const out: Rational[] = Array.from({ length: Math.max(0, a.length + b.length - 1) }, () => Q.ZERO);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = Q.add(out[i + j]!, Q.mul(x, y)))));
  return trim(out);
}

export interface DivisionStep {
  /** Term added to the quotient. */
  readonly term: Polynomial;
  /** term · divisor, subtracted in this step. */
  readonly product: Polynomial;
  readonly remainder: Polynomial;
}

export interface Division {
  readonly quotient: Polynomial;
  readonly remainder: Polynomial;
  readonly steps: readonly DivisionStep[];
}

/** Long division: p = quotient · d + remainder with deg(remainder) < deg(d). */
export function divide(p: Polynomial, d: Polynomial): Division {
  if (d.length === 0) throw new RangeError('Division by the zero polynomial');
  let remainder = trim(p);
  let quotient: Polynomial = [];
  const steps: DivisionStep[] = [];
  while (remainder.length >= d.length) {
    const shift = remainder.length - d.length;
    const c = Q.div(remainder.at(-1)!, d.at(-1)!);
    const term: Polynomial = [...Array.from({ length: shift }, () => Q.ZERO), c];
    const product = mulPoly(term, d);
    remainder = addPoly(remainder, product.map(Q.neg));
    quotient = addPoly(quotient, term);
    steps.push({ term, product, remainder });
  }
  return { quotient, remainder, steps };
}

export function evaluatePoly(p: Polynomial, x: Rational): Rational {
  return p.reduceRight((acc, c) => Q.add(Q.mul(acc, x), c), Q.ZERO);
}

export const fromRoots = (roots: readonly Rational[], leading: Rational = Q.ONE): Polynomial =>
  roots.reduce<Polynomial>((acc, r) => mulPoly(acc, [Q.neg(r), Q.ONE]), [leading]);

export function polyToExpr(p: Polynomial, variable: Expr = X): Expr {
  const terms = p.map((c, k) => (k === 0 ? ratNum(c) : mul(ratNum(c), k === 1 ? variable : pow(variable, num(k)))));
  return simplify(add(...terms.reverse()));
}

/** Coefficients with so many divisors that there are more candidates than this do not occur in exercises. */
const MAX_CANDIDATES = 50_000;

/** Is n/d a root? Multiplying the value by a power of d leaves only whole numbers, which is much faster than fractions. */
function isRoot(descending: readonly bigint[], n: bigint, d: bigint): boolean {
  let value = 0n;
  let power = 1n;
  for (const c of descending) {
    value = value * n + c * power;
    power *= d;
  }
  return value === 0n;
}

/** Rational roots with multiplicity, by the rational root theorem. */
export function rationalRoots(p: Polynomial): Rational[] {
  let rest = trim(p);
  if (rest.length < 2) return [];
  const roots: Rational[] = [];
  while (rest.length > 1 && Q.isZero(rest[0]!)) {
    roots.push(Q.ZERO);
    rest = rest.slice(1);
  }
  const lcm = rest.reduce((l, c) => (l * c.d) / Q.gcd(l, c.d), 1n);
  const integers = rest.map((c) => c.n * (lcm / c.d));
  const divisors = (n: bigint): bigint[] => {
    const m = n < 0n ? -n : n;
    const out: bigint[] = [];
    for (let k = 1n; k * k <= m && k <= 10_000n; k++) if (m % k === 0n) out.push(k, m / k);
    return out;
  };
  const tops = divisors(integers[0]!);
  const bottoms = divisors(integers.at(-1)!).flatMap((d) => [d, -d]);
  if (tops.length * bottoms.length > MAX_CANDIDATES) return roots;
  const descending = [...integers].reverse();
  for (const n of tops)
    for (const d of bottoms) {
      if (!isRoot(descending, n, d)) continue;
      const r = Q.rat(n, d);
      while (rest.length > 1 && Q.isZero(evaluatePoly(rest, r))) {
        roots.push(r);
        rest = divide(rest, [Q.neg(r), Q.ONE]).quotient;
      }
    }
  return roots;
}
