import { evaluate } from '../expressions/evaluate.ts';
import type { Expr, FnName } from '../expressions/expr.ts';
import { add, fn, isZeroExpr, ln, mul, neg, num, PI, pow, ratNum, sub } from '../expressions/expr.ts';
import type { Rational } from '../expressions/rational.ts';
import * as Q from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';
import { excludesZero, rangeOf } from '../numerics/interval.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import { factorsOf, mapParts, mergePowers, squareRoot, startsWithMinus, termsOf } from './integrandForms.ts';

const isLn = (e: Expr): e is Extract<Expr, { kind: 'fn' }> => e.kind === 'fn' && e.name === 'ln';
const isPositiveNum = (e: Expr): e is Extract<Expr, { kind: 'num' }> => e.kind === 'num' && e.value.n > 0n;

/** arcsin, arccos and arctan of a value that belongs to a multiple of π/6 or π/4, with a proof that it does. */
function exactAngle(name: FnName, value: Expr): Expr | null {
  const inverse = name === 'arcsin' ? 'sin' : name === 'arccos' ? 'cos' : name === 'arctan' ? 'tan' : null;
  const twelfths = Math.round((evaluate(fn(name, value), {}) * 12) / Math.PI);
  if (!inverse || !Number.isFinite(twelfths)) return null;
  const angle = simplify(mul(num(twelfths, 12), PI));
  return isIdenticallyZero(sub(fn(inverse, angle), value), []).status === 'zero' ? angle : null;
}

/** ln of a product of numbers and roots, as a sum of logarithms of numbers: ln(√2/2) is −½ ln 2. */
function splitLogarithm(arg: Expr): Expr {
  const factors = factorsOf(arg);
  if (!factors.every((f) => isPositiveNum(f) || (f.kind === 'pow' && isPositiveNum(f.base) && f.exp.kind === 'num'))) return ln(arg);
  return add(...factors.map((f) => (f.kind === 'pow' ? mul(f.exp, ln(f.base)) : ln(f))));
}

/** Collect the logarithms of numbers in a sum: ln 6 − ln 2 is ln 3, and ln 8 is 3 ln 2. */
function collectLogarithms(e: Expr): Expr {
  const primes = new Map<bigint, Rational>();
  const sizes = new Set<string>();
  const rest = termsOf(e).filter((term) => {
    const factors = factorsOf(term);
    const log = factors.find(isLn);
    if (!log || !isPositiveNum(log.arg) || !factors.every((f) => f === log || f.kind === 'num')) return true;
    const c = factors.reduce((all, f) => (f.kind === 'num' ? Q.mul(all, f.value) : all), Q.ONE);
    sizes.add(Q.ratToString(Q.isNegative(c) ? Q.neg(c) : c));
    for (const [n, sign] of [[log.arg.value.n, 1n], [log.arg.value.d, -1n]] as const)
      for (const [p, k] of Q.factorInteger(n)) primes.set(p, Q.add(primes.get(p) ?? Q.ZERO, Q.mul(c, Q.rat(sign * k))));
    return false;
  });
  const powers = [...primes].filter(([, k]) => !Q.isZero(k));
  if (powers.length === 0) return simplify(add(...rest));
  // Σ k·ln p = g·ln(Π p^(k/g)). One logarithm reads better, unless large powers make it that of a large number.
  const g = powers.map(([, k]) => k).reduce(Q.ratGcd, Q.ZERO);
  const whole = powers.map(([p, k]) => [p, Q.div(k, g).n] as const);
  const limit = sizes.size === 1 ? 9999n : 99n;
  const argument = whole.every(([, k]) => k > -16n && k < 16n) ? whole.reduce((a, [p, k]) => Q.mul(a, Q.powInt(Q.rat(p), k)), Q.ONE) : null;
  if (!argument || argument.n > limit || argument.d > limit) return simplify(add(...powers.map(([p, k]) => mul(ratNum(k), ln(num(p)))), ...rest));
  const log = argument.n > argument.d ? mul(ratNum(g), ln(ratNum(argument))) : mul(ratNum(Q.neg(g)), ln(num(argument.d, argument.n)));
  return simplify(add(log, ...rest));
}

/** Multiply out a product of constants: 2(ln 2 − 1) is 2 ln 2 − 2, and √2·√3 is √6. */
function product(factors: readonly Expr[]): Expr {
  const terms = factors.reduce<readonly Expr[]>((all, f) => all.flatMap((s) => termsOf(f).map((t) => mul(s, t))), [num(1)]);
  if (terms.length > 24) return simplify(mul(...factors));
  const isFunction = (f: Expr): boolean => f.kind === 'fn' && f.name !== 'exp';
  return simplify(add(...terms.map((t) => mul(...[...factorsOf(mergePowers(t))].sort((a, b) => Number(isFunction(a)) - Number(isFunction(b)))))));
}

/** sin, tan, arcsin and arctan are odd functions, and cos is even: cos(−1) is cos 1. */
function functionValue(name: FnName, arg: Expr): Expr {
  const known = exactAngle(name, arg);
  if (known) return known;
  const isOdd = name === 'sin' || name === 'tan' || name === 'arcsin' || name === 'arctan';
  if ((!isOdd && name !== 'cos') || !(evaluate(arg, {}) < 0)) return simplify(fn(name, arg));
  const value = simplify(fn(name, simplify(neg(arg))));
  return isOdd ? simplify(neg(value)) : value;
}

/** 1 − π/4 rather than −π/4 + 1, also inside roots and fractions. */
function positiveFirst(e: Expr): Expr {
  const m = mapParts(e, positiveFirst);
  const first = termsOf(m).find((t) => !startsWithMinus(t));
  return m.kind === 'add' && first ? add(first, ...m.terms.filter((t) => t !== first)) : m;
}

/**
 * A constant written the way it is on paper: |−2| is 2, arctan 1 is π/4,
 * 2^(3/2) is 2√2, e^(2 ln 3) is 9 and ln 6 − ln 2 is ln 3. The display
 * simplifier leaves these alone, because they only make sense for numbers.
 */
export function exactValue(e: Expr): Expr {
  const go = (n: Expr): Expr => {
    switch (n.kind) {
      case 'add':
        return simplify(add(...n.terms.map(go)));
      case 'mul':
        return product(n.factors.map(go));
      case 'pow': {
        const [base, k] = [go(n.base), go(n.exp)];
        // Odd roots of negative numbers: (−8)^(1/3) is −2.
        if (base.kind === 'num' && Q.isNegative(base.value) && k.kind === 'num' && k.value.d > 1n && k.value.d % 2n !== 0n) {
          const size = go(pow(ratNum(Q.neg(base.value)), k));
          return k.value.n % 2n === 0n ? size : simplify(neg(size));
        }
        if (!isPositiveNum(base) || k.kind !== 'num' || k.value.d !== 2n) return simplify(pow(base, k));
        // c^(3/2) = c·√c and c^(−1/2) = √c/c.
        return simplify(mul(pow(base, num((k.value.n - 1n) / 2n)), squareRoot(base)));
      }
      case 'fn': {
        const arg = go(n.arg);
        const value = n.name === 'abs' ? rangeOf(arg) : null;
        if (value && (excludesZero(value) || isZeroExpr(arg))) return value.lo >= 0 ? arg : simplify(neg(arg));
        const log = n.name === 'exp' ? factorsOf(arg).find(isLn) : undefined;
        if (log && Number.isFinite(evaluate(log, {}))) return go(pow(log.arg, simplify(mul(...factorsOf(arg).filter((f) => f !== log)))));
        if (n.name === 'ln') return simplify(splitLogarithm(arg));
        return functionValue(n.name, arg);
      }
      default:
        return n;
    }
  };
  return positiveFirst(collectLogarithms(go(simplify(e))));
}
