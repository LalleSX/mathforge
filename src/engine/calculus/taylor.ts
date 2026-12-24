import type { Expr } from '../expressions/expr.ts';
import { add, isZeroExpr, mul, num, pow, substitute, sub, X } from '../expressions/expr.ts';
import { simplify } from '../expressions/simplify.ts';
import { derivative } from './differentiate.ts';

export interface TaylorTerm {
  readonly order: number;
  /** f⁽ᵏ⁾(x). */
  readonly derivative: Expr;
  /** f⁽ᵏ⁾(x₀), exact. */
  readonly value: Expr;
  /** f⁽ᵏ⁾(x₀) / k!. */
  readonly coefficient: Expr;
}

/** The exact data behind Tₙ: every derivative, its value at x₀ and the coefficient. */
export function taylorTerms(f: Expr, x0: Expr, n: number): TaylorTerm[] {
  const out: TaylorTerm[] = [];
  let d = simplify(f);
  let factorial = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) {
      d = derivative(d);
      factorial *= k;
    }
    const value = simplify(substitute(d, 'x', x0));
    out.push({ order: k, derivative: d, value, coefficient: simplify(mul(num(1, factorial), value)) });
  }
  return out;
}

/** Σ cₖ (x − x₀)ᵏ, in ascending order as Taylor polynomials are usually written. */
export function taylorSum(terms: readonly TaylorTerm[], x0: Expr): Expr {
  const base = isZeroExpr(x0) ? X : simplify(sub(X, x0));
  const parts = terms
    .filter((t) => !isZeroExpr(t.coefficient))
    .map((t) => {
      if (t.order === 0) return t.coefficient;
      const power = t.order === 1 ? base : pow(base, num(t.order));
      return t.coefficient.kind === 'num' && t.coefficient.value.n === 1n && t.coefficient.value.d === 1n ? power : mul(t.coefficient, power);
    });
  return parts.length ? add(...parts) : num(0);
}

export const taylorPolynomial = (f: Expr, x0: Expr, n: number): Expr => taylorSum(taylorTerms(f, x0, n), x0);
