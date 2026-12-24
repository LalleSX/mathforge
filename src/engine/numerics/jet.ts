import type { Expr } from '../expressions/expr.ts';
import { dependsOn } from '../expressions/expr.ts';
import type { Env } from '../expressions/evaluate.ts';
import { evaluate } from '../expressions/evaluate.ts';

/**
 * Taylor coefficients f⁽ᵏ⁾(x₀)/k! for k = 0…n by power-series arithmetic.
 *
 * Differentiating symbolically n times makes expressions grow quickly. Series
 * arithmetic costs O(n²) per operation, so graphs can follow x₀ while dragging.
 * Returns null where f is not smooth or not defined.
 */
export function taylorCoefficients(e: Expr, x0: number, n: number, env: Env = {}, variable = 'x'): number[] | null {
  const size = n + 1;
  const zeros = (): number[] => new Array<number>(size).fill(0);
  const constant = (v: number): number[] => {
    const s = zeros();
    s[0] = v;
    return s;
  };
  const multiply = (a: number[], b: number[]): number[] => {
    const s = zeros();
    for (let k = 0; k < size; k++) for (let j = 0; j <= k; j++) s[k]! += a[j]! * b[k - j]!;
    return s;
  };
  /** Integrate u'·g term by term: the series whose derivative is `product`. */
  const fromDerivative = (first: number, u: number[], g: (k: number) => number): number[] => {
    // s_k = (1/k) Σ_{j=1..k} j·u_j·g_{k−j}
    const s = constant(first);
    for (let k = 1; k < size; k++) {
      let sum = 0;
      for (let j = 1; j <= k; j++) sum += j * u[j]! * g(k - j);
      s[k] = sum / k;
    }
    return s;
  };
  const exponential = (u: number[]): number[] => {
    const s = constant(Math.exp(u[0]!));
    for (let k = 1; k < size; k++) {
      let sum = 0;
      for (let j = 1; j <= k; j++) sum += j * u[j]! * s[k - j]!;
      s[k] = sum / k;
    }
    return s;
  };
  const logarithm = (u: number[]): number[] => {
    if (!(u[0]! > 0)) return constant(NaN);
    const s = constant(Math.log(u[0]!));
    for (let k = 1; k < size; k++) {
      let sum = k * u[k]!;
      for (let j = 1; j < k; j++) sum -= j * s[j]! * u[k - j]!;
      s[k] = sum / (k * u[0]!);
    }
    return s;
  };
  /** u^r for a constant r; needs u(x₀) ≠ 0 unless r is a non-negative integer. */
  const power = (u: number[], r: number, first: number): number[] => {
    if (Number.isInteger(r) && r >= 0 && r <= 64) {
      let result = constant(1);
      for (let k = 0; k < r; k++) result = multiply(result, u);
      return r === 0 && u[0] === 0 ? constant(NaN) : result;
    }
    if (u[0] === 0) return constant(NaN);
    const s = constant(first);
    for (let k = 1; k < size; k++) {
      let sum = 0;
      for (let j = 1; j <= k; j++) sum += (r * j - (k - j)) * u[j]! * s[k - j]!;
      s[k] = sum / (k * u[0]!);
    }
    return s;
  };
  const sinCos = (u: number[]): { s: number[]; c: number[] } => {
    const s = constant(Math.sin(u[0]!));
    const c = constant(Math.cos(u[0]!));
    for (let k = 1; k < size; k++) {
      let a = 0;
      let b = 0;
      for (let j = 1; j <= k; j++) {
        a += j * u[j]! * c[k - j]!;
        b -= j * u[j]! * s[k - j]!;
      }
      s[k] = a / k;
      c[k] = b / k;
    }
    return { s, c };
  };

  const go = (node: Expr): number[] => {
    if (!dependsOn(node, variable)) return constant(evaluate(node, env));
    switch (node.kind) {
      case 'sym': {
        const s = constant(x0);
        if (size > 1) s[1] = 1;
        return s;
      }
      case 'add':
        return node.terms.map(go).reduce((a, b) => a.map((v, k) => v + b[k]!));
      case 'mul':
        return node.factors.map(go).reduce(multiply);
      case 'pow': {
        const at = evaluate(node, { ...env, [variable]: x0 });
        if (!dependsOn(node.exp, variable)) return power(go(node.base), evaluate(node.exp, env), at);
        return exponential(multiply(go(node.exp), logarithm(go(node.base))));
      }
      case 'fn': {
        const u = go(node.arg);
        const at = evaluate(node, { ...env, [variable]: x0 });
        const oneMinusSquare = (): number[] => multiply(u, u).map((v, k) => (k === 0 ? 1 - v : -v));
        switch (node.name) {
          case 'exp':
            return exponential(u);
          case 'ln':
            return logarithm(u);
          case 'log10':
            return logarithm(u).map((v) => v / Math.LN10);
          case 'sin':
            return sinCos(u).s;
          case 'cos':
            return sinCos(u).c;
          case 'tan': {
            const { s, c } = sinCos(u);
            return multiply(s, power(c, -1, 1 / c[0]!));
          }
          case 'abs':
            return u[0] === 0 ? constant(NaN) : u.map((v) => (u[0]! < 0 ? -v : v));
          case 'arctan': {
            const g = power(multiply(u, u).map((v, k) => (k === 0 ? 1 + v : v)), -1, 1 / (1 + u[0]! ** 2));
            return fromDerivative(at, u, (k) => g[k]!);
          }
          case 'arcsin':
          case 'arccos': {
            const w = oneMinusSquare();
            if (!(w[0]! > 0)) return constant(NaN);
            const g = power(w, -0.5, w[0]! ** -0.5);
            const sign = node.name === 'arcsin' ? 1 : -1;
            return fromDerivative(at, u, (k) => sign * g[k]!);
          }
        }
        break;
      }
      default:
        break;
    }
    return constant(NaN);
  };

  const out = go(e);
  return out.every(Number.isFinite) ? out : null;
}

/** Evaluate Σ cₖ (x − x₀)ᵏ by Horner's method. */
export function evaluateTaylor(coefficients: readonly number[], x0: number, x: number): number {
  let s = 0;
  for (let k = coefficients.length - 1; k >= 0; k--) s = s * (x - x0) + coefficients[k]!;
  return s;
}
