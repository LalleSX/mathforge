import type { Expr } from '../expressions/expr.ts';
import { add, cos, exp, fn, I, isOneExpr, isZeroExpr, ln, mul, neg, num, pow, sin, sqrt } from '../expressions/expr.ts';
import { evaluate } from '../expressions/evaluate.ts';
import { isInteger } from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';

/**
 * Complex numbers as pairs of real expressions.
 *
 * The real normal form uses identities that fail for complex numbers, such as
 * |u|² = u². Instead of weakening it, an expression containing i is split into
 * its real and imaginary part using only identities valid for all complex
 * numbers. Each part is then an ordinary real expression.
 */
export interface ComplexParts {
  readonly re: Expr;
  readonly im: Expr;
}

export interface ComplexValue {
  readonly re: number;
  readonly im: number;
}

export class ComplexError extends Error {
  constructor(readonly reason: 'negative-root' | 'undefined' | 'unsupported' | 'limit') {
    super(reason);
    this.name = 'ComplexError';
  }
}

const MAX_POWER = 24;
const ZERO = num(0);

export function containsI(e: Expr): boolean {
  switch (e.kind) {
    case 'const':
      return e.name === 'i';
    case 'add':
      return e.terms.some(containsI);
    case 'mul':
      return e.factors.some(containsI);
    case 'pow':
      return containsI(e.base) || containsI(e.exp);
    case 'fn':
      return containsI(e.arg);
    default:
      return false;
  }
}

// Dropping neutral elements keeps the trees small and leaves a lone decimal
// literal intact, so its written precision survives the split.
const plus = (a: Expr, b: Expr): Expr => (isZeroExpr(a) ? b : isZeroExpr(b) ? a : add(a, b));
const times = (a: Expr, b: Expr): Expr => (isZeroExpr(a) || isZeroExpr(b) ? ZERO : isOneExpr(a) ? b : isOneExpr(b) ? a : mul(a, b));
const real = (re: Expr): ComplexParts => ({ re, im: ZERO });

const provedZero = (e: Expr): boolean => isZeroExpr(e) || isIdenticallyZero(e).status === 'zero';

function product(a: ComplexParts, b: ComplexParts): ComplexParts {
  return {
    re: plus(times(a.re, b.re), times(num(-1), times(a.im, b.im))),
    im: plus(times(a.re, b.im), times(a.im, b.re)),
  };
}

function reciprocal(z: ComplexParts): ComplexParts {
  if (provedZero(z.re) && provedZero(z.im)) throw new ComplexError('undefined');
  if (isZeroExpr(z.im)) return real(pow(z.re, num(-1)));
  const norm = pow(plus(pow(z.re, num(2)), pow(z.im, num(2))), num(-1));
  return { re: times(z.re, norm), im: neg(times(z.im, norm)) };
}

/** (a + bi)^n by the binomial theorem: the result has n + 1 terms, not 2^n. */
function integerPower(z: ComplexParts, n: number): ComplexParts {
  if (Math.abs(n) > MAX_POWER) throw new ComplexError('limit');
  if (n < 0) return integerPower(reciprocal(z), -n);
  if (n === 0) {
    if (provedZero(z.re) && provedZero(z.im)) throw new ComplexError('undefined');
    return real(num(1));
  }
  if (isZeroExpr(z.im)) return real(pow(z.re, num(n)));
  let re: Expr = ZERO;
  let im: Expr = ZERO;
  let binomial = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) binomial = (binomial * (n - k + 1)) / k;
    const a = k === n ? num(1) : isZeroExpr(z.re) ? ZERO : pow(z.re, num(n - k));
    const b = k === 0 ? num(1) : pow(z.im, num(k));
    const term = times(num(k % 4 < 2 ? binomial : -binomial), times(a, b));
    if (k % 2 === 0) re = plus(re, term);
    else im = plus(im, term);
  }
  return { re, im };
}

function exponential(z: ComplexParts): ComplexParts {
  const r = isZeroExpr(z.re) ? num(1) : exp(z.re);
  if (isZeroExpr(z.im)) return real(r);
  return { re: times(r, cos(z.im)), im: times(r, sin(z.im)) };
}

function power(base: Expr, exponent: Expr): ComplexParts {
  if (base.kind === 'const' && base.name === 'e') return exponential(complexParts(exponent));
  const n = simplify(exponent);
  const z = complexParts(base);
  if (n.kind === 'num' && isInteger(n.value)) return integerPower(z, Number(n.value.n));
  if (!provedZero(z.im)) throw new ComplexError('unsupported');
  const sign = evaluate(z.re, {});
  // A root of a negative number is ambiguous: require it to be written with i.
  if (sign < 0) throw new ComplexError('negative-root');
  if (!containsI(n)) return real(pow(z.re, n));
  if (!(sign > 0)) throw new ComplexError('unsupported');
  return exponential(product(complexParts(n), real(ln(z.re))));
}

/** Split an expression into real and imaginary parts. Symbols stand for real numbers. */
export function complexParts(e: Expr): ComplexParts {
  switch (e.kind) {
    case 'num':
    case 'sym':
      return real(e);
    case 'const':
      return e.name === 'i' ? { re: ZERO, im: num(1) } : real(e);
    case 'add':
      return e.terms.map(complexParts).reduce((a, b) => ({ re: plus(a.re, b.re), im: plus(a.im, b.im) }));
    case 'mul':
      return e.factors.map(complexParts).reduce(product);
    case 'pow':
      return power(e.base, e.exp);
    case 'fn': {
      const z = complexParts(e.arg);
      if (e.name === 'exp') return exponential(z);
      if (e.name === 'abs') return real(isZeroExpr(z.im) ? fn('abs', z.re) : sqrt(plus(pow(z.re, num(2)), pow(z.im, num(2)))));
      if (!provedZero(z.im)) throw new ComplexError('unsupported');
      return real(fn(e.name, z.re));
    }
  }
}

export function evaluateComplex(e: Expr): ComplexValue {
  const z = complexParts(e);
  return { re: evaluate(z.re, {}), im: evaluate(z.im, {}) };
}

/** a + bi in simplified form, ready for printing. */
export function rectangular(re: Expr, im: Expr): Expr {
  const a = simplify(re);
  const b = simplify(im);
  if (isZeroExpr(b)) return a;
  const imaginary = isOneExpr(b) ? I : b.kind === 'mul' ? mul(...b.factors, I) : mul(b, I);
  return isZeroExpr(a) ? imaginary : add(a, imaginary);
}

/** r·e^{iθ}, leaving out a modulus of 1. */
export function exponentialForm(r: Expr, theta: Expr): Expr {
  const t = simplify(theta);
  const angle = isZeroExpr(t) ? ZERO : isOneExpr(t) ? I : t.kind === 'mul' && t.factors[0]!.kind === 'num' ? mul(t.factors[0]!, I, ...t.factors.slice(1)) : mul(I, t);
  const direction = exp(angle);
  return isOneExpr(r) ? direction : mul(r, direction);
}

// ---------- Written forms ----------

/** Is this written as a + bi, with the real and imaginary terms collected? */
export function isRectangular(e: Expr): boolean {
  // (3 + 4i)/5 is an accepted way to write 3/5 + 4i/5.
  if (e.kind === 'mul') {
    const sums = e.factors.filter((f) => f.kind === 'add' && containsI(f));
    const others = e.factors.filter((f) => !sums.includes(f));
    if (sums.length === 1 && others.every((f) => f.kind === 'pow' && f.exp.kind === 'num' && f.exp.value.n === -1n && f.exp.value.d === 1n && !containsI(f.base) && f.base.kind !== 'add'))
      return isRectangular(sums[0]!);
  }
  const terms = e.kind === 'add' ? e.terms : [e];
  let imaginary = 0;
  let rational = 0;
  for (const t of terms) {
    if (t.kind === 'num') rational++;
    if (!containsI(t)) continue;
    imaginary++;
    const factors = t.kind === 'mul' ? t.factors : [t];
    const units = factors.filter(containsI);
    if (units.length !== 1 || units[0]!.kind !== 'const') return false;
  }
  return imaginary <= 1 && rational <= 1;
}

/** Is this written as r·e^{iθ} with r > 0 and a real θ? */
export function isExponential(e: Expr): boolean {
  const factors = e.kind === 'mul' ? e.factors : [e];
  const withI = factors.filter(containsI);
  const modulus = factors.filter((f) => !containsI(f));
  if (withI.length > 1) return false;
  if (withI.length === 1) {
    const f = withI[0]!;
    const exponent = f.kind === 'fn' && f.name === 'exp' ? f.arg : f.kind === 'pow' && f.base.kind === 'const' && f.base.name === 'e' ? f.exp : null;
    if (!exponent) return false;
    try {
      if (!provedZero(complexParts(exponent).re)) return false;
    } catch {
      return false;
    }
  }
  return evaluate(mul(num(1), ...modulus), {}) > 0;
}
