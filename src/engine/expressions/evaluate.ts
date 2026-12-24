import type { ConstName, Expr } from './expr.ts';
import { freeSymbols } from './expr.ts';
import type { Rational } from './rational.ts';
import { add, div, mul, ONE, toNumber, ZERO } from './rational.ts';

/**
 * Real-valued numeric evaluation. Undefined operations (division by zero,
 * logarithm of a non-positive number, even root of a negative number, …)
 * return NaN rather than a complex value or ±Infinity.
 *
 * Convention for powers: x^(p/q) with q odd is the real root for x < 0;
 * with q even it is undefined for x < 0. A non-rational exponent requires x > 0
 * unless the exponent evaluates to an integer.
 */
export type Env = Readonly<Record<string, number>>;
export type CompiledFn = (x: number) => number;

const finite = (v: number): number => (Number.isFinite(v) ? v : NaN);

export function realPow(base: number, exponent: number, oddDenominator = false, evenNumerator = false): number {
  if (Number.isNaN(base) || Number.isNaN(exponent)) return NaN;
  if (base === 0) {
    if (exponent > 0) return 0;
    return NaN; // 0^0 and 0^(negative) are undefined
  }
  if (base < 0) {
    if (Number.isInteger(exponent)) return finite(base ** exponent);
    if (oddDenominator) return finite((evenNumerator ? 1 : -1) * (-base) ** exponent);
    return NaN;
  }
  return finite(base ** exponent);
}

/** The imaginary unit has no real value, so every real evaluation containing it is undefined. */
const constantValue = (name: ConstName): number => (name === 'pi' ? Math.PI : name === 'e' ? Math.E : NaN);

function applyFn(name: string, a: number): number {
  switch (name) {
    case 'sin':
      return Math.sin(a);
    case 'cos':
      return Math.cos(a);
    case 'tan': {
      // Undefined where cos is (numerically) zero.
      return Math.abs(Math.cos(a)) < 1e-15 ? NaN : Math.tan(a);
    }
    case 'exp':
      return finite(Math.exp(a));
    case 'ln':
      return a > 0 ? Math.log(a) : NaN;
    case 'log10':
      return a > 0 ? Math.log10(a) : NaN;
    case 'abs':
      return Math.abs(a);
    case 'arcsin':
      return a >= -1 && a <= 1 ? Math.asin(a) : NaN;
    case 'arccos':
      return a >= -1 && a <= 1 ? Math.acos(a) : NaN;
    case 'arctan':
      return Math.atan(a);
    default:
      return NaN;
  }
}

/** A fraction in parsed input is a product with a reciprocal. Recover its
 * reduced numerator and denominator exactly, without guessing from a float. */
export function rationalExponent(e: Expr): Rational | null {
  if (e.kind === 'num') return e.value;
  if (e.kind === 'pow' && e.exp.kind === 'num' && e.exp.value.n === -1n && e.exp.value.d === 1n) {
    const base = rationalExponent(e.base);
    return base && base.n !== 0n ? div(ONE, base) : null;
  }
  if (e.kind !== 'add' && e.kind !== 'mul') return null;
  let result = e.kind === 'add' ? ZERO : ONE;
  for (const term of e.kind === 'add' ? e.terms : e.factors) {
    const r = rationalExponent(term);
    if (!r) return null;
    result = e.kind === 'add' ? add(result, r) : mul(result, r);
  }
  return result;
}

export function evaluate(e: Expr, env: Env): number {
  switch (e.kind) {
    case 'num':
      return toNumber(e.value);
    case 'const':
      return constantValue(e.name);
    case 'sym': {
      const v = env[e.name];
      return v === undefined ? NaN : v;
    }
    case 'add': {
      let s = 0;
      for (const t of e.terms) s += evaluate(t, env);
      return finite(s);
    }
    case 'mul': {
      let p = 1;
      for (const f of e.factors) p *= evaluate(f, env);
      return finite(p);
    }
    case 'pow': {
      const base = evaluate(e.base, env);
      const r = rationalExponent(e.exp);
      return r ? realPow(base, toNumber(r), r.d % 2n === 1n, r.n % 2n === 0n) : realPow(base, evaluate(e.exp, env));
    }
    case 'fn':
      return applyFn(e.name, evaluate(e.arg, env));
  }
}

/** A derivative can lose a domain restriction, e.g. (ln x)' = 1/x only for x > 0. */
export function restrictToDomain(df: CompiledFn, f: CompiledFn): CompiledFn {
  return (x) => Number.isFinite(f(x)) ? df(x) : NaN;
}

/** Catch constant subexpressions such as x + ln(0) before differentiation
 * can eliminate them. Variable-dependent domains are handled at plot time. */
export function hasNonFiniteConstant(e: Expr): boolean {
  if (!freeSymbols(e).size) return !Number.isFinite(evaluate(e, {}));
  switch (e.kind) {
    case 'add': return e.terms.some(hasNonFiniteConstant);
    case 'mul': return e.factors.some(hasNonFiniteConstant);
    case 'pow': return hasNonFiniteConstant(e.base) || hasNonFiniteConstant(e.exp);
    case 'fn': return hasNonFiniteConstant(e.arg);
    default: return false;
  }
}

/** Compile to a closure of one variable for fast repeated evaluation (plots, sampling). */
export function compile(e: Expr, variable = 'x', env: Env = {}): CompiledFn {
  const go = (n: Expr): ((x: number) => number) => {
    switch (n.kind) {
      case 'num': {
        const v = toNumber(n.value);
        return () => v;
      }
      case 'const': {
        const v = constantValue(n.name);
        return () => v;
      }
      case 'sym': {
        if (n.name === variable) return (x) => x;
        const v = env[n.name] ?? NaN;
        return () => v;
      }
      case 'add': {
        const fs = n.terms.map(go);
        return (x) => {
          let s = 0;
          for (const f of fs) s += f(x);
          return finite(s);
        };
      }
      case 'mul': {
        const fs = n.factors.map(go);
        return (x) => {
          let p = 1;
          for (const f of fs) p *= f(x);
          return finite(p);
        };
      }
      case 'pow': {
        const b = go(n.base);
        const r = rationalExponent(n.exp);
        if (r) {
          const k = toNumber(r);
          const odd = r.d % 2n === 1n;
          const even = r.n % 2n === 0n;
          return (x) => realPow(b(x), k, odd, even);
        }
        const ex = go(n.exp);
        return (x) => realPow(b(x), ex(x));
      }
      case 'fn': {
        const a = go(n.arg);
        const name = n.name;
        return (x) => applyFn(name, a(x));
      }
    }
  };
  return go(e);
}
