import { evaluate } from '../expressions/evaluate.ts';
import type { Expr } from '../expressions/expr.ts';
import { add, dependsOn, div, fn, isNum, isOneExpr, ln, mul, neg, ratNum, sym } from '../expressions/expr.ts';
import * as Q from '../expressions/rational.ts';
import { exprKey, simplify } from '../expressions/simplify.ts';
import { polynomialOf } from '../polynomials/partialFractions.ts';
import { polyToExpr } from '../polynomials/polynomial.ts';
import { commonFactor, factorsOf, hasFunction, isFn, mapParts, mergePowers, partsOf, startsWithMinus, termsOf } from './integrandForms.ts';

/**
 * An antiderivative the way it is written on paper: ln u instead of ln|u| where
 * u cannot be negative, like terms collected and a sensible order. A constant
 * term is left out of it, since every antiderivative is one up to a constant:
 * raw = result + constant.
 */
export function writeAntiderivative(raw: Expr, integrand: Expr, v: string): { readonly result: Expr; readonly constant: Expr } {
  const terms = termsOf(mergePowers(removeBars(raw, impliedNonNegative(integrand), v)));
  const open = termsOf(simplify(add(...terms.map((t) => multiplyOut(t, v)))));
  const variable = open.filter((t) => dependsOn(t, v));
  return { result: tidy(add(...inOrder(collect(variable, v), v)), v), constant: add(...open.filter((t) => !variable.includes(t))) };
}

// ---------- Logarithms ----------

/** ln|u| as ln u where u is never negative, and with the sign of u that reads best. */
function removeBars(e: Expr, nonNegative: ReadonlySet<string>, v: string): Expr {
  const m = mapParts(e, (part) => removeBars(part, nonNegative, v));
  if (!isFn(m, 'ln') || !isFn(m.arg, 'abs')) return m;
  const u = simplify(m.arg.arg);
  const minus = simplify(neg(u));
  const isNonNegative = (w: Expr): boolean => nonNegative.has(exprKey(w)) || lowerBound(w, v) >= 0;
  if (isNonNegative(u)) return ln(u);
  if (isNonNegative(minus)) return ln(minus);
  return ln(fn('abs', startsWithMinus(u) ? minus : u));
}

/** What must be ≥ 0 for e to exist: the arguments of logarithms and what stands under an even root. */
function impliedNonNegative(e: Expr, out: Set<string> = new Set()): Set<string> {
  if (isFn(e, 'ln', 'log10')) out.add(exprKey(e.arg));
  if (e.kind === 'pow' && isNum(e.exp) && e.exp.value.d % 2n === 0n) out.add(exprKey(e.base));
  partsOf(e).forEach((part) => impliedNonNegative(part, out));
  return out;
}

/** A number that e never goes below, or −∞ when none is known. */
function lowerBound(e: Expr, v: string): number {
  if (!dependsOn(e, v)) {
    const value = evaluate(e, {});
    return Number.isFinite(value) ? value : -Infinity;
  }
  switch (e.kind) {
    case 'add': {
      const [c, b, a, ...more] = polynomialOf(e, v) ?? [];
      // The vertex of a parabola that opens upwards.
      if (c && b && a && more.length === 0 && !Q.isNegative(a)) return Q.toNumber(Q.sub(c, Q.div(Q.mul(b, b), Q.mul(Q.rat(4), a))));
      return e.terms.reduce((sum, t) => sum + lowerBound(t, v), 0);
    }
    case 'mul': {
      const c = evaluate(mul(...e.factors.filter((f) => !dependsOn(f, v))), {});
      const rest = e.factors.filter((f) => dependsOn(f, v));
      if (rest.length === 1 && isFn(rest[0]!, 'sin', 'cos')) return -Math.abs(c);
      const bounds = rest.map((f) => lowerBound(f, v));
      return c >= 0 && bounds.every((b) => b >= 0) ? bounds.reduce((product, b) => product * b, c) : -Infinity;
    }
    case 'pow':
      // Even powers and even roots, and everything with a positive base.
      if (isNum(e.exp) && (e.exp.value.n % 2n === 0n || e.exp.value.d % 2n === 0n)) return 0;
      return lowerBound(e.base, v) >= 0 ? 0 : -Infinity;
    case 'fn':
      if (isFn(e, 'exp', 'abs', 'arccos')) return 0;
      if (isFn(e, 'sin', 'cos')) return -1;
      return isFn(e, 'arcsin', 'arctan') ? -Math.PI / 2 : -Infinity;
    default:
      return -Infinity;
  }
}

// ---------- Collecting terms ----------

/** Multiply a sum into the rest of its term, unless both contain functions, as in eˣ(sin x − cos x). */
function multiplyOut(term: Expr, v: string): Expr {
  const isPlain = (e: Expr): boolean => !dependsOn(e, v) || polynomialOf(e, v) !== null;
  const factors = factorsOf(term);
  const others = (sum: Expr): Expr[] => factors.filter((f) => f !== sum);
  const sum = factors.find((f) => f.kind === 'add' && (isPlain(f) || isPlain(mul(...others(f)))));
  return sum ? add(...termsOf(sum).map((t) => multiplyOut(mul(t, ...others(sum)), v))) : term;
}

/** Terms with the same functions belong together: x²eˣ − 2xeˣ + 2eˣ is (x² − 2x + 2)eˣ. */
function collect(terms: readonly Expr[], v: string): Expr[] {
  const isPlain = (f: Expr): boolean => polynomialOf(f, v) !== null;
  const functionsIn = (t: Expr): Expr => mul(...factorsOf(t).filter((f) => !isPlain(f)));
  const groups = new Map<string, Expr[]>();
  for (const t of terms) {
    const key = exprKey(functionsIn(t));
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.values()].flatMap((group) => {
    const functions = functionsIn(group[0]!);
    const p = polynomialOf(add(...group.map((t) => mul(...factorsOf(t).filter(isPlain)))), v);
    if (group.length === 1 || isOneExpr(functions) || !p) return group;
    const coefficients = p.filter((r) => !Q.isZero(r));
    const common = coefficients.reduce(Q.ratGcd, Q.ZERO);
    // −(x + 1)eˣ, but (1 − x)eˣ.
    const isMinusOutside = Q.isNegative(coefficients.at(-1)!) && (coefficients.length > 2 || coefficients.every(Q.isNegative));
    const c = isMinusOutside ? Q.neg(common) : common;
    return [mul(ratNum(c), polyToExpr(p.map((r) => Q.div(r, c)), sym(v)), functions)].map(simplify);
  });
}

// ---------- Order ----------

/** By descending growth, but with a positive term first where one is just as natural: 4x − x², tan x − x. */
function inOrder(terms: readonly Expr[], v: string): Expr[] {
  const sorted = [...terms].sort((a, b) => growth(b, v) - growth(a, v));
  const top = sorted.length > 0 ? growth(sorted[0]!, v) : 0;
  const first = sorted.find((t) => !startsWithMinus(t) && (growth(t, v) === top || (sorted.length === 2 && growth(t, v) <= 1)));
  return first ? [first, ...sorted.filter((t) => t !== first)] : sorted;
}

/** How fast a term grows for large x: x² ln x before x², x before ln x, and the bounded functions last. */
function growth(e: Expr, v: string): number {
  if (!dependsOn(e, v)) return 0;
  switch (e.kind) {
    case 'add':
      return Math.max(...e.terms.map((t) => growth(t, v)));
    case 'mul':
      return e.factors.reduce((sum, f) => sum + growth(f, v), 0);
    case 'pow':
      if (!dependsOn(e.exp, v)) return (evaluate(e.exp, {}) || 1) * growth(e.base, v);
      return Math.log(evaluate(e.base, {})) * exponentialGrowth(e.exp, v);
    case 'fn':
      if (e.name === 'exp') return exponentialGrowth(e.arg, v);
      if (e.name === 'abs') return growth(e.arg, v);
      return isFn(e, 'ln', 'log10') ? 0.1 : 0;
    default:
      return 1;
  }
}

/** Above or below every power of x, depending on the sign of the exponent. */
const exponentialGrowth = (exponent: Expr, v: string): number => evaluate(exponent, { [v]: 1000 }) || 1000;

function factorRank(f: Expr, v: string): number {
  if (isNum(f)) return 0;
  if (!dependsOn(f, v)) return f.kind === 'fn' && f.name !== 'exp' ? 3 : 1;
  if (f.kind === 'sym') return 2;
  // x² sin x, but (x − 1)√x.
  if (f.kind === 'pow' && f.base.kind === 'sym') return polynomialOf(f, v) ? 2 : 4.5;
  if (f.kind === 'add') return hasFunction(f) ? 7 : 4;
  return isFn(f, 'exp') ? 5 : 6;
}

/** Whole numbers in the sums of a product: 2(x + ½) is 2x + 1. */
function clearFractions(factors: readonly Expr[]): Expr {
  const i = factors.findIndex((f) => f.kind === 'add' && !Q.isInteger(commonFactor(f.terms)));
  if (i < 0) return mul(...factors);
  const c = ratNum(commonFactor(termsOf(factors[i]!)));
  return simplify(mul(c, ...factors.map((f, j) => (j === i ? add(...termsOf(f).map((t) => simplify(div(t, c)))) : f))));
}

/** The terms of a sum in the usual order: 1 − x² rather than −x² + 1, but −x² + 2x in powers of x. */
export function termsInOrder(e: Extract<Expr, { kind: 'add' }>, v: string): readonly Expr[] {
  const [first, second, ...more] = e.terms;
  if (!first || !second || more.length > 0 || !startsWithMinus(first) || startsWithMinus(second)) return e.terms;
  return dependsOn(second, v) && polynomialOf(e, v) ? e.terms : [second, first];
}

/** Factors and terms in the usual order: √3x, xeˣ, eˣ sin x and 1 − x². */
export function tidy(e: Expr, v: string): Expr {
  if (!dependsOn(e, v)) return e;
  const m = mapParts(e.kind === 'mul' ? clearFractions(e.factors) : e, (part) => tidy(part, v));
  if (m.kind === 'mul') return mul(...[...m.factors].sort((a, b) => factorRank(a, v) - factorRank(b, v)));
  return m.kind === 'add' ? add(...termsInOrder(m, v)) : m;
}
