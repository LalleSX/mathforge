import type { Rational } from './rational.ts';
import { fromDecimalString, rat, ratEquals, ONE, MINUS_ONE } from './rational.ts';

/** Elementary functions the engine understands. */
export type FnName = 'sin' | 'cos' | 'tan' | 'exp' | 'ln' | 'log10' | 'abs' | 'arcsin' | 'arccos' | 'arctan';

/** `i` is the imaginary unit. The real evaluator and normal form reject it; see `complex/`. */
export type ConstName = 'pi' | 'e' | 'i';

/**
 * Expression tree. Subtraction is `a + (-1)·b`, division is `a · b^(-1)`,
 * roots are rational powers. Nodes are immutable plain objects.
 *
 * `approx` marks a number that was written as a decimal by the learner, so the
 * validator can tell an exact answer from a rounded one.
 */
export type Expr =
  | { readonly kind: 'num'; readonly value: Rational; readonly approx?: boolean; readonly decimalPlaces?: number }
  | { readonly kind: 'const'; readonly name: ConstName }
  | { readonly kind: 'sym'; readonly name: string }
  | { readonly kind: 'add'; readonly terms: readonly Expr[] }
  | { readonly kind: 'mul'; readonly factors: readonly Expr[] }
  | { readonly kind: 'pow'; readonly base: Expr; readonly exp: Expr }
  | { readonly kind: 'fn'; readonly name: FnName; readonly arg: Expr };

export type ExprKind = Expr['kind'];

// ---------- Constructors (no simplification beyond flattening) ----------

export const num = (n: bigint | number, d: bigint | number = 1n): Expr => ({ kind: 'num', value: rat(n, d) });
export const ratNum = (value: Rational, approx = false): Expr => (approx ? { kind: 'num', value, approx } : { kind: 'num', value });

/** Preserve written precision before the rational is reduced (7.20 versus 7.2). */
export function numberLiteral(source: string): Expr {
  const value = fromDecimalString(source);
  const [mantissa, exponent] = source.toLowerCase().split('e');
  const fraction = mantissa!.split('.')[1];
  if (fraction === undefined && exponent === undefined) return ratNum(value);
  const decimalPlaces = (fraction?.length ?? 0) - Number(exponent ?? 0);
  return { kind: 'num', value, approx: true, decimalPlaces };
}

export const sym = (name: string): Expr => ({ kind: 'sym', name });
export const constant = (name: ConstName): Expr => ({ kind: 'const', name });
export const PI = constant('pi');
export const E = constant('e');
export const I = constant('i');
export const X = sym('x');

export function add(...terms: Expr[]): Expr {
  const flat = terms.flatMap((t) => (t.kind === 'add' ? t.terms : [t]));
  if (flat.length === 0) return num(0);
  if (flat.length === 1) return flat[0]!;
  return { kind: 'add', terms: flat };
}

export function mul(...factors: Expr[]): Expr {
  const flat = factors.flatMap((f) => (f.kind === 'mul' ? f.factors : [f]));
  if (flat.length === 0) return num(1);
  if (flat.length === 1) return flat[0]!;
  return { kind: 'mul', factors: flat };
}

export const pow = (base: Expr, exp: Expr): Expr => ({ kind: 'pow', base, exp });
export const fn = (name: FnName, arg: Expr): Expr => ({ kind: 'fn', name, arg });
export const neg = (a: Expr): Expr => mul(ratNum(MINUS_ONE), a);
export const sub = (a: Expr, b: Expr): Expr => add(a, neg(b));
export const div = (a: Expr, b: Expr): Expr => mul(a, pow(b, num(-1)));
export const sqrt = (a: Expr): Expr => pow(a, num(1, 2));
export const sin = (a: Expr): Expr => fn('sin', a);
export const cos = (a: Expr): Expr => fn('cos', a);
export const tan = (a: Expr): Expr => fn('tan', a);
export const exp = (a: Expr): Expr => fn('exp', a);
export const ln = (a: Expr): Expr => fn('ln', a);

// ---------- Predicates and helpers ----------

export const isNum = (e: Expr): e is Extract<Expr, { kind: 'num' }> => e.kind === 'num';
export const isNumValue = (e: Expr, v: Rational): boolean => e.kind === 'num' && ratEquals(e.value, v);
export const isZeroExpr = (e: Expr): boolean => e.kind === 'num' && e.value.n === 0n;
export const isOneExpr = (e: Expr): boolean => isNumValue(e, ONE);

/** Structural equality (ignores the `approx` flag). */
export function exprEquals(a: Expr, b: Expr): boolean {
  if (a === b) return true;
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'num':
      return ratEquals(a.value, (b as typeof a).value);
    case 'const':
    case 'sym':
      return a.name === (b as typeof a).name;
    case 'add':
    case 'mul': {
      const xs = a.kind === 'add' ? a.terms : a.factors;
      const ys = b.kind === 'add' ? b.terms : (b as Extract<Expr, { kind: 'mul' }>).factors;
      return xs.length === ys.length && xs.every((x, i) => exprEquals(x, ys[i]!));
    }
    case 'pow': {
      const bb = b as typeof a;
      return exprEquals(a.base, bb.base) && exprEquals(a.exp, bb.exp);
    }
    case 'fn': {
      const bb = b as typeof a;
      return a.name === bb.name && exprEquals(a.arg, bb.arg);
    }
  }
}

/** Free symbol names (constants excluded). */
export function freeSymbols(e: Expr, out: Set<string> = new Set()): Set<string> {
  switch (e.kind) {
    case 'sym':
      out.add(e.name);
      break;
    case 'add':
      e.terms.forEach((t) => freeSymbols(t, out));
      break;
    case 'mul':
      e.factors.forEach((t) => freeSymbols(t, out));
      break;
    case 'pow':
      freeSymbols(e.base, out);
      freeSymbols(e.exp, out);
      break;
    case 'fn':
      freeSymbols(e.arg, out);
      break;
  }
  return out;
}

export const dependsOn = (e: Expr, v: string): boolean => freeSymbols(e).has(v);

/** True if any number in the tree was entered as a decimal approximation. */
export function containsApprox(e: Expr): boolean {
  switch (e.kind) {
    case 'num':
      return e.approx === true;
    case 'add':
      return e.terms.some(containsApprox);
    case 'mul':
      return e.factors.some(containsApprox);
    case 'pow':
      return containsApprox(e.base) || containsApprox(e.exp);
    case 'fn':
      return containsApprox(e.arg);
    default:
      return false;
  }
}

/** Replace every occurrence of symbol `name` by `value`. */
export function substitute(e: Expr, name: string, value: Expr): Expr {
  switch (e.kind) {
    case 'sym':
      return e.name === name ? value : e;
    case 'add':
      return add(...e.terms.map((t) => substitute(t, name, value)));
    case 'mul':
      return mul(...e.factors.map((t) => substitute(t, name, value)));
    case 'pow':
      return pow(substitute(e.base, name, value), substitute(e.exp, name, value));
    case 'fn':
      return fn(e.name, substitute(e.arg, name, value));
    default:
      return e;
  }
}

/** Number of nodes; used to bound work and to compare answer complexity. */
export function size(e: Expr): number {
  switch (e.kind) {
    case 'add':
      return 1 + e.terms.reduce((s, t) => s + size(t), 0);
    case 'mul':
      return 1 + e.factors.reduce((s, t) => s + size(t), 0);
    case 'pow':
      return 1 + size(e.base) + size(e.exp);
    case 'fn':
      return 1 + size(e.arg);
    default:
      return 1;
  }
}
