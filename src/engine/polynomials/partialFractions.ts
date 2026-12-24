import type { Expr } from '../expressions/expr.ts';
import { mul, num, pow, X } from '../expressions/expr.ts';
import * as Q from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';
import type { Polynomial } from './polynomial.ts';
import { addPoly, degree, divide, evaluatePoly, mulPoly, polyToExpr, rationalRoots, trim } from './polynomial.ts';

/** Exercises stay far below this, and multiplying out higher powers takes time. */
const MAX_DEGREE = 24;

/** The polynomial over ℚ that an expression stands for, multiplied out, or null when it is not one. */
export function polynomialOf(e: Expr, variable = 'x'): Polynomial | null {
  switch (e.kind) {
    case 'num':
      return trim([e.value]);
    case 'sym':
      return e.name === variable ? [Q.ZERO, Q.ONE] : null;
    case 'add':
      return e.terms.reduce<Polynomial | null>((sum, t) => {
        const p = polynomialOf(t, variable);
        return sum && p && addPoly(sum, p);
      }, []);
    case 'mul':
      return e.factors.reduce<Polynomial | null>((product, f) => {
        const p = polynomialOf(f, variable);
        return product && p && degree(product) + degree(p) <= MAX_DEGREE ? mulPoly(product, p) : null;
      }, [Q.ONE]);
    case 'pow': {
      if (e.exp.kind !== 'num' || !Q.isInteger(e.exp.value)) return null;
      const k = e.exp.value.n;
      const n = Number(k);
      const base = Math.abs(n) <= MAX_DEGREE ? polynomialOf(e.base, variable) : null;
      // Powers of powers could otherwise have coefficients with millions of digits.
      if (!base || degree(base) * n > MAX_DEGREE || !base.every((c) => Q.canExpandPower(c, k))) return null;
      // Division by a number, as in x/2.
      if (n < 1) return degree(base) === 0 ? [Q.powInt(base[0]!, k)] : null;
      return Array.from({ length: n }).reduce<Polynomial>((product) => mulPoly(product, base), [Q.ONE]);
    }
    default:
      return null;
  }
}

/** q as a product: a factor with whole coefficients for each rational root, and what is left of q. */
export function factorised(q: Polynomial, variable: Expr = X): Expr {
  const factors: Expr[] = [];
  let rest = trim(q);
  for (const root of rationalRoots(q)) {
    const factor: Polynomial = [Q.rat(-root.n), Q.rat(root.d)];
    let power = 0;
    for (; degree(rest) > 0 && Q.isZero(evaluatePoly(rest, root)); power++) rest = divide(rest, factor).quotient;
    factors.push(pow(polyToExpr(factor, variable), num(power)));
  }
  return simplify(mul(...factors, polyToExpr(rest, variable)));
}

/** The term numerator / factor^power. */
export interface PartialFraction {
  readonly numerator: Polynomial;
  readonly factor: Polynomial;
  readonly power: number;
}

/**
 * p/q with deg p < deg q as a sum of simpler fractions. The factors of q come
 * from its rational roots. What they leave of q must be of degree 2 at most;
 * otherwise the result is null.
 */
export function partialFractions(p: Polynomial, q: Polynomial): PartialFraction[] | null {
  const out: PartialFraction[] = [];
  let top = trim(p);
  let rest = trim(q);
  for (const root of rationalRoots(q)) {
    const factor: Polynomial = [Q.neg(root), Q.ONE];
    const terms: PartialFraction[] = [];
    let power = 0;
    for (; degree(rest) > 0 && Q.isZero(evaluatePoly(rest, root)); power++) rest = divide(rest, factor).quotient;
    // The fraction is now top / ((x − r)^power · rest). Multiply by (x − r)^power and
    // let x = r: only the numerator above that power is left.
    for (; power > 0; power--) {
      const a = Q.div(evaluatePoly(top, root), evaluatePoly(rest, root));
      if (!Q.isZero(a)) terms.unshift({ numerator: [a], factor, power });
      // Without this term, x − r divides the numerator, so the power drops by one.
      top = divide(addPoly(top, rest.map((c) => Q.neg(Q.mul(a, c)))), factor).quotient;
    }
    out.push(...terms);
  }
  if (degree(rest) > 2) return null;
  if (top.length > 0) out.push({ numerator: top, factor: rest, power: 1 });
  return out;
}
