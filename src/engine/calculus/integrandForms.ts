import { evaluate } from '../expressions/evaluate.ts';
import type { Expr, FnName } from '../expressions/expr.ts';
import { add, cos, dependsOn, div, exp, exprEquals, fn, isNum, isOneExpr, ln, mul, num, pow, ratNum } from '../expressions/expr.ts';
import type { Rational } from '../expressions/rational.ts';
import * as Q from '../expressions/rational.ts';
import { exprKey, simplify } from '../expressions/simplify.ts';

/**
 * Other ways of writing an integrand, used by `integrate.ts` to recognise what
 * the display simplifier keeps apart: x√x is a power of x, and x² + 1 stands
 * inside (4x² + 4)³. Each function returns an expression with the same value.
 */

export const factorsOf = (e: Expr): readonly Expr[] => (e.kind === 'mul' ? e.factors : [e]);
export const termsOf = (e: Expr): readonly Expr[] => (e.kind === 'add' ? e.terms : [e]);
export const isFn = (e: Expr, ...names: string[]): e is Extract<Expr, { kind: 'fn' }> => e.kind === 'fn' && names.includes(e.name);
export const startsWithMinus = (e: Expr): boolean => factorsOf(termsOf(e)[0]!).some((f) => isNum(f) && Q.isNegative(f.value));

export const partsOf = (e: Expr): readonly Expr[] => (e.kind === 'add' ? e.terms : e.kind === 'mul' ? e.factors : e.kind === 'pow' ? [e.base, e.exp] : e.kind === 'fn' ? [e.arg] : []);

export const hasFunction = (e: Expr): boolean => e.kind === 'fn' || partsOf(e).some(hasFunction);

/** The expression with f applied to the parts it is made of. The same object when nothing changes. */
export function mapParts(e: Expr, f: (part: Expr) => Expr): Expr {
  const parts = partsOf(e);
  const mapped = parts.map(f);
  if (mapped.every((m, i) => m === parts[i])) return e;
  if (e.kind === 'add') return add(...mapped);
  if (e.kind === 'mul') return mul(...mapped);
  return e.kind === 'pow' ? pow(mapped[0]!, mapped[1]!) : e.kind === 'fn' ? fn(e.name, mapped[0]!) : e;
}

/** ln|u| as ln u. Both have the derivative u'/u, but only the second one is differentiated to that form. */
export const withoutBars = (e: Expr): Expr => (isFn(e, 'ln') && isFn(e.arg, 'abs') ? ln(withoutBars(e.arg.arg)) : mapParts(e, withoutBars));

/** The largest number that goes up in every term. */
export const commonFactor = (terms: readonly Expr[]): Rational => terms.map((t) => factorsOf(t).find(isNum)?.value ?? Q.ONE).reduce(Q.ratGcd, Q.ZERO);

/** (e^u)^k = e^(ku), (a^u)^k = a^(ku), √(4x) = 2√x, and (x^p)^k = x^(pk) where it holds for negative x too. */
export function mergePowers(e: Expr): Expr {
  const go = (n: Expr): Expr => {
    const m = mapParts(n, go);
    if (m.kind === 'mul') return mergeRoots(m);
    if (m.kind !== 'pow' || !isNum(m.exp)) return m;
    const { base, exp: k } = m;
    if (isFn(base, 'exp')) return exp(mul(k, base.arg));
    if (base.kind === 'mul') {
      const c = base.factors.find(isNum);
      const root = c && c.value.n > 0n ? Q.exactRationalPower(c.value, k.value) : null;
      return root ? mul(ratNum(root), go(pow(mul(...base.factors.filter((f) => f !== c)), k))) : m;
    }
    if (base.kind !== 'pow') return m;
    if (isNum(base.base) && base.base.value.n > 0n) return pow(base.base, mul(k, base.exp));
    if (!isNum(base.exp)) return m;
    const [p, q] = [base.exp.value, k.value];
    const product = Q.mul(p, q);
    // √(x²) is |x|, but √(x³) only exists for x ≥ 0 and √(x⁴) is x².
    const holds = p.d % 2n === 0n || p.n % 2n !== 0n || q.d % 2n !== 0n || product.n % 2n === 0n;
    return holds ? pow(base.base, ratNum(product)) : m;
  };
  const simple = simplify(e);
  const merged = go(simple);
  return merged === simple ? simple : simplify(merged);
}

/** √c for c > 0 with whole squares taken out of the root: √12 is 2√3 and √(3/4) is √3/2. */
export function squareRoot(c: Expr): Expr {
  if (c.kind !== 'num') return simplify(pow(c, num(1, 2)));
  const split = (n: bigint): { outside: bigint; inside: bigint } => {
    let [outside, inside] = [1n, 1n];
    for (const [p, k] of Q.factorInteger(n)) {
      outside *= p ** (k / 2n);
      if (k % 2n === 1n) inside *= p;
    }
    return { outside, inside };
  };
  const [n, d] = [split(c.value.n), split(c.value.d)];
  return simplify(mul(num(n.outside, d.outside), pow(num(n.inside), num(1, 2)), pow(num(d.inside), num(-1, 2))));
}

/** √2·√3 = √6 and 6/√3 = 2√3. */
function mergeRoots(e: Extract<Expr, { kind: 'mul' }>): Expr {
  const isRoot = (f: Expr): f is Extract<Expr, { kind: 'pow' }> => f.kind === 'pow' && isNum(f.base) && f.base.value.n > 0n && isNum(f.exp) && f.exp.value.d === 2n;
  const roots = e.factors.filter(isRoot);
  const c = e.factors.find(isNum)?.value ?? Q.ONE;
  const cancels = roots.some(({ base, exp: k }) => startsWithMinus(k) && isNum(base) && Q.ratGcd(c, base.value).n > 1n);
  if (roots.length < 2 && !cancels) return e;
  const [sign, square] = cancels ? [Q.isNegative(c) ? -1 : 1, Q.mul(c, c)] : [1, Q.ONE];
  const root = squareRoot(simplify(mul(ratNum(square), ...roots.map((r) => pow(r.base, mul(num(2), r.exp))))));
  return mul(num(sign), root, ...e.factors.filter((f) => !isRoot(f) && !(cancels && isNum(f))));
}

/** Multiply out products and whole powers of sums. Null when nothing can be multiplied out, or there are too many terms. */
export function expand(e: Expr, maxTerms = 12): Expr | null {
  const factors = factorsOf(e).flatMap((f) => (f.kind === 'pow' && f.base.kind === 'add' && isNum(f.exp) && Q.isInteger(f.exp.value) && f.exp.value.n > 0n && f.exp.value.n <= 8n ? Array<Expr>(Number(f.exp.value.n)).fill(f.base) : [f]));
  // In a fixed order, so that sin x cos x + cos x sin x is recognised as like terms.
  const product = (s: Expr, t: Expr): Expr => mul(...[...factorsOf(s), ...factorsOf(t)].sort((a, b) => (exprKey(a) < exprKey(b) ? -1 : 1)));
  let result: Expr = num(1);
  for (const factor of factors) {
    result = simplify(add(...termsOf(result).flatMap((s) => termsOf(factor).map((t) => product(s, t)))));
    if (termsOf(result).length > maxTerms) return null;
  }
  return result.kind === 'add' ? result : null;
}

/** sin² u = ½ − ½ cos 2u, cos² u = ½ + ½ cos 2u and tan² u = 1/cos² u − 1. Null for the other functions. */
export function squareOf(name: FnName, u: Expr): Expr | null {
  switch (name) {
    case 'sin':
    case 'cos':
      return add(num(1, 2), mul(num(name === 'sin' ? -1 : 1, 2), cos(simplify(mul(num(2), u)))));
    case 'tan':
      return add(pow(cos(u), num(-2)), num(-1));
    default:
      return null;
  }
}

/** 1 + tan² u is 1/cos² u. Returns u. */
export function secSquaredArgument(e: Expr): Expr | null {
  if (e.kind !== 'add' || e.terms.length !== 2 || !e.terms.some(isOneExpr)) return null;
  const square = e.terms.find((t) => t.kind === 'pow' && isFn(t.base, 'tan') && exprEquals(t.exp, num(2)));
  return square?.kind === 'pow' && square.base.kind === 'fn' ? square.base.arg : null;
}

/** The expression c · base^k with a constant c. */
export interface Power {
  readonly c: Expr;
  readonly base: Expr;
  readonly k: Rational;
}

/**
 * e as c · base^k, with the same base for everything that is a power of it up to
 * a constant: 4x + 2 and (2x + 1)³, x² and x⁴, or e^(2x) and e^(−x).
 */
export function asPower(e: Expr, v: string): Power {
  const opaque: Power = { c: num(1), base: e, k: Q.ONE };
  switch (e.kind) {
    case 'mul': {
      const rest = e.factors.filter((f) => dependsOn(f, v));
      const p = rest.length === 1 ? asPower(rest[0]!, v) : { ...opaque, base: mul(...rest) };
      return { ...p, c: simplify(mul(...e.factors.filter((f) => !dependsOn(f, v)), p.c)) };
    }
    case 'add': {
      const sorted = [...e.terms].sort((a, b) => (exprKey(a) < exprKey(b) ? -1 : 1));
      const common = commonFactor(sorted);
      const c = ratNum(startsWithMinus(simplify(add(...sorted))) ? Q.neg(common) : common);
      const base = simplify(add(...sorted.map((t) => div(t, c))));
      const u = secSquaredArgument(base);
      return u ? { c, base: cos(u), k: Q.rat(-2) } : { c, base, k: Q.ONE };
    }
    case 'pow': {
      if (isNum(e.exp)) {
        const p = asPower(e.base, v);
        // An even root of u² is |u|, and that of a negative constant times u cannot be split.
        const splits = Q.isInteger(e.exp.value) || (Q.isOne(p.k) && evaluate(p.c, {}) > 0);
        return splits ? { c: simplify(pow(p.c, e.exp)), base: p.base, k: Q.mul(p.k, e.exp.value) } : opaque;
      }
      const p = asPower(e.exp, v);
      return isNum(p.c) && isNum(e.base) ? { ...opaque, base: pow(e.base, pow(p.base, ratNum(p.k))), k: p.c.value } : opaque;
    }
    case 'fn': {
      if (e.name !== 'exp') return opaque;
      const p = asPower(e.arg, v);
      return isNum(p.c) && !Q.isZero(p.c.value) ? { ...opaque, base: exp(simplify(pow(p.base, ratNum(p.k)))), k: p.c.value } : opaque;
    }
    default:
      return opaque;
  }
}

/** f/g with common factors cancelled, also those that differ by a constant. */
export function quotient(f: Expr, g: Expr, v: string): Expr {
  const q = mergePowers(div(f, g));
  const powers = factorsOf(q).map((e) => asPower(e, v));
  if (new Set(powers.map((p) => exprKey(p.base))).size === powers.length) return q;
  return mergePowers(mul(...powers.flatMap((p) => [p.c, pow(p.base, ratNum(p.k))])));
}
