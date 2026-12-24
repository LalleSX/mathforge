import { derivative } from '../calculus/differentiate.ts';
import { evaluate } from '../expressions/evaluate.ts';
import type { Expr } from '../expressions/expr.ts';
import { dependsOn } from '../expressions/expr.ts';
import { gcd, isInteger, isNegative } from '../expressions/rational.ts';

/**
 * Tests of how an answer is written. They matter when the form is the point of
 * the exercise: retyping x² − 5x + 6 is not a factorisation of it.
 */
const naturalPower = (e: Expr): boolean => e.kind === 'num' && isInteger(e.value) && !isNegative(e.value);

/** Built from the variable and constants with +, · and natural powers only. */
export function isPolynomial(e: Expr, variable: string): boolean {
  if (!dependsOn(e, variable)) return true;
  switch (e.kind) {
    case 'sym':
      return true;
    case 'add':
      return e.terms.every((t) => isPolynomial(t, variable));
    case 'mul':
      return e.factors.every((f) => isPolynomial(f, variable));
    case 'pow':
      return naturalPower(e.exp) && isPolynomial(e.base, variable);
    default:
      return false;
  }
}

/** A product of constants and powers of first-degree factors. */
export function isFactored(e: Expr, variable: string): boolean {
  if (e.kind === 'mul') return e.factors.every((f) => isFactored(f, variable));
  if (e.kind === 'pow' && dependsOn(e, variable)) return naturalPower(e.exp) && isFactored(e.base, variable);
  return isPolynomial(e, variable) && !dependsOn(derivative(e, { variable }), variable);
}

/** The factors of a product, with nested products opened. */
const factorsOf = (e: Expr): readonly Expr[] => (e.kind === 'mul' ? e.factors.flatMap(factorsOf) : [e]);
const termsOf = (e: Expr): readonly Expr[] => (e.kind === 'add' ? e.terms.flatMap(termsOf) : [e]);

/** The whole number a in a factor 1/a, or null. */
function denominatorOf(e: Expr): bigint | null {
  if (e.kind !== 'pow' || e.exp.kind !== 'num' || e.exp.value.d !== 1n || e.exp.value.n !== -1n) return null;
  return e.base.kind === 'num' && isInteger(e.base.value) ? e.base.value.n : null;
}

const isOne = (e: Expr): boolean => e.kind === 'num' && e.value.d === 1n && e.value.n === 1n;
/** A factor that only carries a sign, such as the −1 in front of −3/4. */
const isUnit = (e: Expr): boolean => isOne(e) || (e.kind === 'num' && e.value.d === 1n && e.value.n === -1n);

/**
 * The size of a constant written as one number: 5, −3/4 or 0,75. Null when
 * something is left to work out, as in 2 · 3, 1/2 · 1/3 or 1/4 · 3.
 */
function singleNumber(factors: readonly Expr[]): { readonly n: bigint; readonly d: bigint } | null {
  const rest = factors.filter((f) => !isUnit(f));
  const denominators = rest.map(denominatorOf).filter((d) => d !== null);
  const numbers = rest.flatMap((f) => (f.kind === 'num' ? [f.value] : []));
  if (numbers.length > 1 || denominators.length > 1 || numbers.length + denominators.length !== rest.length) return null;
  const { n, d } = numbers[0] ?? { n: 1n, d: 1n };
  if (denominators.length === 0) return { n, d };
  // 1/4 · 3 keeps the 1 from its numerator beside the 3.
  if (numbers.length > 0 && factors.some(isOne)) return null;
  return d === 1n ? { n, d: denominators[0]! < 0n ? -denominators[0]! : denominators[0]! } : null;
}

/** A whole number, a decimal, or one fraction in its lowest terms. An exact angle has π in its numerator: 5π/6. */
export function isReducedFraction(e: Expr): boolean {
  const all = factorsOf(e);
  const pi = all.findIndex((f) => f.kind === 'const' && f.name === 'pi');
  const factors = all.filter((_, i) => i !== pi);
  const value = singleNumber(factors);
  if (!value) return false;
  // A decimal is one number too. Whether it is exact enough is a question for the validation.
  return factors.every((f) => denominatorOf(f) === null) || (value.d > 1n && gcd(value.n, value.d) === 1n);
}

/** Multiplied out and collected: a sum of terms c·xⁿ with each power at most once. */
export function isExpanded(e: Expr, variable: string): boolean {
  const seen = new Set<bigint>();
  return termsOf(e).every((term) => {
    const factors = factorsOf(term);
    const powers = factors.filter((f) => dependsOn(f, variable));
    if (powers.length > 1 || !singleNumber(factors.filter((f) => !dependsOn(f, variable)))) return false;
    const [power] = powers;
    let degree: bigint;
    if (!power) degree = 0n;
    else if (power.kind === 'sym') degree = 1n;
    else if (power.kind === 'pow' && power.base.kind === 'sym' && naturalPower(power.exp) && power.exp.kind === 'num') degree = power.exp.value.n;
    else return false;
    if (seen.has(degree)) return false;
    seen.add(degree);
    return true;
  });
}

/** What an exponent does to its base, when it is one written number: turn it over, take a root, or raise it. */
function exponentRole(e: Expr): { readonly role: 'reciprocal' | 'root' | 'power'; readonly n: bigint; readonly d: bigint } | null {
  const size = singleNumber(factorsOf(e));
  if (!size || size.n === 0n) return null;
  const divisor = gcd(size.n, size.d);
  const [n, d] = [size.n / divisor, size.d / divisor];
  const negative = evaluate(e, {}) < 0;
  if (d === 1n && n === 1n) return { role: 'reciprocal', n: negative ? -1n : 1n, d };
  return { role: n === 1n && !negative ? 'root' : 'power', n: negative ? -n : n, d };
}

/**
 * One number times one power of the variable, such as 3x², 1/√x or the cube root
 * of x². Nothing is left to work out, as in x^(5/2 − 1), (x²)³, √(x⁶) or 1/x⁻².
 */
export function isSinglePower(e: Expr, variable: string): boolean {
  const factors = factorsOf(e);
  const powers = factors.filter((f) => dependsOn(f, variable));
  if (powers.length !== 1 || !singleNumber(factors.filter((f) => !dependsOn(f, variable)))) return false;
  const roles = new Map<string, { readonly n: bigint; readonly d: bigint }>();
  let base = powers[0]!;
  while (base.kind === 'pow') {
    const exponent = exponentRole(base.exp);
    if (!exponent || roles.has(exponent.role)) return false;
    roles.set(exponent.role, exponent);
    base = base.base;
  }
  const [power, root] = [roles.get('power'), roles.get('root')];
  if (power && root && (power.d !== 1n || gcd(power.n, root.d) !== 1n)) return false;
  return base.kind === 'sym' && !(power && power.n < 0n && roles.has('reciprocal'));
}

/** Written with whole numbers and the four operations only, such as 2² or 3 · 0 + 2. */
function isRational(e: Expr): boolean {
  if (e.kind === 'pow') return isRational(e.base) && e.exp.kind === 'num' && isInteger(e.exp.value);
  return e.kind === 'num' || (e.kind === 'add' && e.terms.every(isRational)) || (e.kind === 'mul' && e.factors.every(isRational));
}

/** The terms of a sum with −(a + b) opened. Only the signs are lost. */
function openTerms(e: Expr): readonly Expr[] {
  if (e.kind === 'add') return e.terms.flatMap(openTerms);
  const [sum, ...others] = factorsOf(e).filter((f) => !isUnit(f));
  return sum?.kind === 'add' && others.length === 0 ? openTerms(sum) : [e];
}

/**
 * Nothing left to work out: no numbers to add, no sin, cos, tan or arctan of a
 * number, no e⁰ or e^(ln 2), and no ln 1, ln e or ln e². ln 6 − ln 2 may stand.
 */
export function isEvaluated(e: Expr): boolean {
  switch (e.kind) {
    case 'add':
      return e.terms.every(isEvaluated) && openTerms(e).filter(isRational).length < 2;
    case 'mul':
      return e.factors.every(isEvaluated);
    case 'pow':
      return isEvaluated(e.base) && isRadical(e.exp) && evaluate(e.exp, {}) !== 0;
    case 'fn': {
      if (e.name === 'abs') return isEvaluated(e.arg);
      if (e.name === 'exp') return isRadical(e.arg) && evaluate(e.arg, {}) !== 0;
      if ((e.name !== 'ln' && e.name !== 'log10') || !isEvaluated(e.arg)) return false;
      const sixths = 6 * evaluate(e, {});
      return Math.abs(sixths - Math.round(sixths)) > 1e-9;
    }
    default:
      return true;
  }
}

/** A number worked out as far as numbers, fractions and roots: no sin, ln, π or e left. */
export function isRadical(e: Expr): boolean {
  switch (e.kind) {
    case 'num':
      return true;
    case 'add':
      return e.terms.every(isRadical);
    case 'mul':
      return e.factors.every(isRadical);
    case 'pow':
      return isRadical(e.base) && isRadical(e.exp);
    default:
      return false;
  }
}
