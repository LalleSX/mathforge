import type { Expr } from '../expressions/expr.ts';
import { add, cos, dependsOn, div, exprEquals, fn, freeSymbols, isNum, isOneExpr, isZeroExpr, ln, mul, neg, num, pow, ratNum, sin, size, sub, substitute, sym, tan } from '../expressions/expr.ts';
import { compile, evaluate } from '../expressions/evaluate.ts';
import type { Rational } from '../expressions/rational.ts';
import * as Q from '../expressions/rational.ts';
import { exprKey, simplify } from '../expressions/simplify.ts';
import { excludesZero, rangeOf } from '../numerics/interval.ts';
import { quadrature } from '../numerics/quadrature.ts';
import { factorised, partialFractions, polynomialOf } from '../polynomials/partialFractions.ts';
import type { Polynomial } from '../polynomials/polynomial.ts';
import { degree, divide, polyToExpr } from '../polynomials/polynomial.ts';
import { sampleCompare } from '../validation/equivalence.ts';
import { isPolynomial } from '../validation/form.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import { termsInOrder, tidy, writeAntiderivative } from './antiderivativeForm.ts';
import { derivative } from './differentiate.ts';
import { isDefinedOn } from './domain.ts';
import { exactValue } from './exactValue.ts';
import { asPower, commonFactor, expand, factorsOf, hasFunction, isFn, mapParts, mergePowers, partsOf, quotient, secSquaredArgument, squareOf, squareRoot, startsWithMinus, termsOf, withoutBars } from './integrandForms.ts';

/**
 * Symbolic integration with a derivation trace, the counterpart of
 * `differentiate.ts`.
 *
 * No set of rules integrates every function, so this is a bounded search
 * through the methods that are taught, in the order a teacher would try them.
 * The search may give up, but it is never trusted: `integrate` differentiates
 * the result and returns it only when that gives the integrand back.
 */

export type IntRuleId =
  | 'constant'
  | 'constantMultiple'
  | 'sum'
  | 'power'
  /** 1/x */
  | 'reciprocal'
  | 'exp'
  | 'expBase'
  | 'sin'
  | 'cos'
  | 'tan'
  /** 1/cos² x, also written 1 + tan² x */
  | 'secSquared'
  /** 1/(a² + x²) */
  | 'arctan'
  /** 1/√(a² − x²) */
  | 'arcsin'
  /** A function of ax + b. */
  | 'linear'
  | 'substitution'
  | 'parts'
  /** e^(ax) sin(bx) and e^(ax) cos(bx): two integrations by parts lead back to the integral itself. */
  | 'cyclicParts'
  /** The integrand written in another way: multiplied out, split into terms or collected in one power. */
  | 'rewrite'
  | 'doubleAngle'
  | 'polynomialDivision'
  | 'partialFractions'
  | 'completeSquare';

export interface IntStep {
  readonly rule: IntRuleId;
  /** The integrand of this step. */
  readonly expr: Expr;
  /** One antiderivative, lightly simplified, without + C. */
  readonly result: Expr;
  /**
   * Named parts for the explanation:
   * - `c`, `f` (constant factor), `n` (exponent), `a` (the base of a^x, or a in a² ± x²);
   * - `t`, `inner`, `derivative` (the new variable, g(x) and g'(x)) and `integrand` (what is integrated
   *   with respect to t: h(t) in h(ax + b), and h(t) in h(g(x))·g'(x)). `replaced` = `replacement` when
   *   g(x) alone was not enough, such as x = t − 1;
   * - `u`, `dv`, `du`, `v` (u, v', u' and v in integration by parts). The second time in `cyclicParts`
   *   u' is differentiated to `du2` and v integrated to `v2`, and the integral is `boundary` − `k` times itself;
   * - `rewritten` (the integrand in its new form), and for partial fractions `denominator` = `factorised`;
   * - `constant` (a constant term left out of `result`).
   */
  readonly parts: Readonly<Record<string, Expr>>;
  /** The integrals this one was reduced to. Below `linear` and `substitution` the variable is `parts.t`. */
  readonly children: readonly IntStep[];
}

export interface Integration {
  readonly step: IntStep;
  readonly result: Expr;
  /** Proved by differentiating the result symbolically; otherwise it agrees at every sample point. */
  readonly proved: boolean;
}

/** Levels of search below the integrand. Six integrations by parts are enough for x⁶eˣ. */
const MAX_DEPTH = 8;
/** Work allowed for each term of the integrand: the size of all the integrands tried, also those that lead nowhere. The integrals taught need about 100. */
const MAX_WORK = 200;
/** Names for t = g(x), for a substitution inside that one, and so on. */
const NEW_VARIABLES = ['t', 's', 'r'];

/** What the parts of one search share. */
interface Search {
  /** The variable of the given integrand. */
  readonly variable: string;
  workLeft: number;
  /** Integrands given up, or still being worked on, and the depth they were tried with. Keeps the search from going in circles. */
  readonly tried: Map<string, number>;
}

/**
 * An antiderivative of f with its derivation, or null when no rule applies or
 * the result could not be confirmed. Symbols other than the variable are constants.
 */
export function integrate(f: Expr, variable = 'x'): Integration | null {
  if (size(f) > 200) return null;
  const names = NEW_VARIABLES.filter((name) => name !== variable && !freeSymbols(f).has(name));
  const search = { variable, workLeft: MAX_WORK * termsOf(f).length, tried: new Map<string, number>() };
  const step = new Integrator(variable, names, search).integrand(f);
  if (!step) return null;
  const slope = derivative(step.result, { variable });
  const proved = isIdenticallyZero(sub(slope, f), [variable]).status === 'zero';
  const { verdict } = sampleCompare(f, slope, variable).result;
  // A counterexample overrules the proof, so an error in the normal form cannot let a wrong result through.
  if (verdict === 'different' || (!proved && verdict !== 'numerically-equivalent')) return null;
  // ln x has the derivative 1/x, but is an antiderivative on only half of the domain.
  if (sampleCompare(f, step.result, variable).domain.candidateUndefinedAt !== null) return null;
  if (dividesByZero(step.result, variable)) return null;
  return { step, result: step.result, proved };
}

/**
 * Does F divide by a constant that is, or may be, zero in disguise? In xⁿ/n with
 * n = (√2 + 1)(√2 − 1) − 1 it is, and since n cancels out in the derivative,
 * neither the proof nor the samples show it.
 */
function dividesByZero(e: Expr, variable: string): boolean {
  if (e.kind === 'pow' && !dependsOn(e, variable) && !(evaluate(e.exp, {}) >= 0)) {
    const parameters = [...freeSymbols(e.base)];
    const values = rangeOf(e.base);
    if (parameters.length > 0 ? isIdenticallyZero(e.base, parameters).status === 'zero' : !values || !excludesZero(values)) return true;
  }
  return partsOf(e).some((part) => dividesByZero(part, variable));
}

/** All rules used anywhere in a derivation (for skill tagging). */
export function intRulesUsed(step: IntStep, out: Set<IntRuleId> = new Set()): Set<IntRuleId> {
  out.add(step.rule);
  step.children.forEach((c) => intRulesUsed(c, out));
  return out;
}

// ---------- The search ----------

class Integrator {
  private readonly x: Expr;

  constructor(
    readonly v: string,
    /** Unused names for the variable of a substitution. */
    private readonly names: readonly string[],
    private readonly search: Search,
  ) {
    this.x = sym(v);
  }

  private isConst(e: Expr): boolean {
    return !dependsOn(e, this.v);
  }

  private isVariable(e: Expr): boolean {
    return e.kind === 'sym' && e.name === this.v;
  }

  private d(e: Expr): Expr {
    return derivative(withoutBars(e), { variable: this.v });
  }

  private isLinear(e: Expr): boolean {
    return !this.isConst(e) && isPolynomial(e, this.v) && this.isConst(this.d(e));
  }

  private step(rule: IntRuleId, expr: Expr, raw: Expr, parts: Record<string, Expr> = {}, children: IntStep[] = []): IntStep {
    const { result, constant } = writeAntiderivative(raw, expr, this.v);
    const named = Object.entries(isZeroExpr(constant) ? parts : { ...parts, constant });
    return { rule, expr: tidy(expr, this.v), result, parts: Object.fromEntries(named.map(([name, part]) => [name, tidy(part, this.v)])), children };
  }

  /** A step that writes the integrand in another way and passes on the antiderivative. */
  private rewrite(rule: IntRuleId, f: Expr, rewritten: Expr | null, depth: number, parts: Record<string, Expr> = {}): IntStep | null {
    let child = rewritten && this.solve(rewritten, depth);
    // Two rewritings in a row read as one.
    if (rule === 'rewrite' && child?.rule === 'rewrite') child = child.children[0]!;
    return child && this.step(rule, f, child.result, { ...parts, rewritten: child.expr }, [child]);
  }

  /** How many times the variable is written. */
  private occurrences(e: Expr): number {
    return this.isVariable(e) ? 1 : partsOf(e).reduce((n, part) => n + this.occurrences(part), 0);
  }

  /** The given integrand. Collecting powers first, as in x√x = x^(3/2), is a step of its own. */
  integrand(f: Expr): IntStep | null {
    const simple = simplify(f);
    const merged = mergePowers(simple);
    const visible = this.occurrences(f) !== this.occurrences(simple) || !exprEquals(merged, simple);
    return visible ? this.rewrite('rewrite', f, merged, MAX_DEPTH) : this.solve(merged, MAX_DEPTH);
  }

  private solve(f: Expr, depth: number): IntStep | null {
    const { search } = this;
    const key = exprKey(substitute(f, this.v, sym('')));
    if ((search.tried.get(key) ?? -1) >= depth || search.workLeft <= 0) return null;
    search.workLeft -= size(f);
    search.tried.set(key, depth);
    const step = this.byMethod(f, depth);
    if (step) search.tried.delete(key);
    return step;
  }

  /** The methods in the order they are tried. With no depth left only table integrals and sums of them count. */
  private byMethod(f: Expr, depth: number): IntStep | null {
    const { search } = this;
    if (this.isConst(f)) return this.step('constant', f, mul(f, this.x), { c: f });
    const c = mul(...factorsOf(f).filter((g) => this.isConst(g)));
    const g = mul(...factorsOf(f).filter((h) => !this.isConst(h)));
    const scaled = (inner: IntStep | null): IntStep | null => (inner && !isOneExpr(c) ? this.step('constantMultiple', f, mul(c, inner.result), { c, f: g }, [inner]) : inner);

    const known = this.table(g) ?? this.linear(g);
    if (known) return scaled(known);
    if (g.kind === 'add') return scaled(this.sum(g, depth));
    if (depth === 0) return null;

    const multipliedOut = (): IntStep | null => this.rewrite('rewrite', f, expand(f, 5), 0);
    const short = this.isPlainProduct(g) ? (multipliedOut() ?? this.substitution(f, 0)) : (this.substitution(f, 0) ?? multipliedOut());
    if (short) return short;
    if (!isOneExpr(c)) return scaled(this.solve(g, depth));
    return (
      this.cyclicParts(f) ??
      this.shifted(f, depth - 1) ??
      this.byParts(f, depth - 1) ??
      this.trigonometricSquares(f, depth - 1) ??
      this.rational(f, depth - 1) ??
      this.quadratic(f) ??
      this.substitution(f, depth - 1, this.v === search.variable) ??
      this.rewrite('rewrite', f, expand(f), depth - 1)
    );
  }

  private sum(f: Extract<Expr, { kind: 'add' }>, depth: number): IntStep | null {
    const children: IntStep[] = [];
    for (const term of termsInOrder(f, this.v)) {
      const child = this.solve(term, depth);
      if (!child) return null;
      children.push(child);
    }
    return this.step('sum', f, add(...children.map((c) => c.result)), {}, children);
  }

  /** Integrals looked up in a table, with the variable itself in place of x. */
  private table(e: Expr): IntStep | null {
    const { x } = this;
    const found = (rule: IntRuleId, result: Expr, parts: Record<string, Expr> = {}): IntStep => this.step(rule, e, result, parts);
    if (this.isVariable(e)) return found('power', mul(num(1, 2), pow(x, num(2))), { n: num(1) });
    const u = secSquaredArgument(e);
    if (u && this.isVariable(u)) return found('secSquared', tan(x));
    if (e.kind === 'fn' && this.isVariable(e.arg)) {
      switch (e.name) {
        case 'exp':
          return found('exp', e);
        case 'sin':
          return found('sin', neg(cos(x)));
        case 'cos':
          return found('cos', sin(x));
        case 'tan':
          return found('tan', neg(ln(fn('abs', cos(x)))));
        case 'ln':
          return this.byParts(e, 0);
        default:
          return null;
      }
    }
    if (e.kind !== 'pow') return null;
    if (this.isConst(e.base) && this.isVariable(e.exp)) return found('expBase', div(e, ln(e.base)), { a: e.base });
    if (this.isVariable(e.base) && this.isConst(e.exp)) {
      const n = simplify(add(e.exp, num(1)));
      return isZeroExpr(n) ? found('reciprocal', ln(fn('abs', x))) : found('power', div(pow(x, n), n), { n: e.exp });
    }
    if (exprEquals(e, pow(cos(x), num(-2)))) return found('secSquared', tan(x));
    if (exprEquals(e.exp, num(-1))) {
      const c = this.constantBeside(e.base, pow(x, num(2)));
      const root = c && squareRoot(simplify(div(num(1), c)));
      return root && found('arctan', mul(root, fn('arctan', mul(root, x))), { a: squareRoot(c) });
    }
    if (exprEquals(e.exp, num(-1, 2))) {
      const c = this.constantBeside(e.base, neg(pow(x, num(2))));
      return c && found('arcsin', fn('arcsin', mul(squareRoot(simplify(div(num(1), c))), x)), { a: squareRoot(c) });
    }
    return null;
  }

  /** The positive constant c in the sum `term` + c, or null when e is something else. */
  private constantBeside(e: Expr, term: Expr): Expr | null {
    if (e.kind !== 'add') return null;
    const rest = e.terms.filter((t) => !exprEquals(t, term));
    const c = add(...rest);
    return rest.length === e.terms.length - 1 && this.isConst(c) && evaluate(c, {}) > 0 ? c : null;
  }

  /** h(ax + b) for an h in the table: the inner function has a constant derivative. */
  private linear(e: Expr): IntStep | null {
    return this.throughLinear(e, this.linearInner(e), (next, h) => next.table(h));
  }

  /** (x + 1)ln(x + 1) and other functions of x + b alone, where writing t for x + b makes the integral easier to read. */
  private shifted(f: Expr, depth: number): IntStep | null {
    const inner = this.occurrences(f) > 1 ? this.linearInner(f) : null;
    return inner?.kind === 'add' ? this.throughLinear(f, inner, (next, h) => next.solve(h, depth)) : null;
  }

  private throughLinear(e: Expr, inner: Expr | null, solve: (next: Integrator, h: Expr) => IntStep | null): IntStep | null {
    const [name, ...names] = this.names;
    const h = name && inner && this.inTermsOf(e, inner, sym(name));
    const child = h && solve(new Integrator(name, names, this.search), h);
    if (!child) return null;
    const a = this.d(inner);
    return this.step('linear', e, div(substitute(child.result, name, inner), a), { t: sym(name), inner, derivative: a, integrand: child.expr }, [child]);
  }

  private linearInner(e: Expr): Expr | null {
    // 4x² + 9 is (2x)² + 9.
    if (e.kind === 'pow' && e.base.kind === 'add') {
      const [c, b, a, ...more] = polynomialOf(e.base, this.v) ?? [];
      if (c && b && a && more.length === 0 && Q.isZero(b) && Q.isOne(Q.ratGcd(a, c))) return simplify(mul(squareRoot(ratNum(Q.isNegative(a) ? Q.neg(a) : a)), this.x));
    }
    for (const part of partsOf(e)) {
      if (this.isVariable(part)) return null;
      const inner = e.kind !== 'add' && e.kind !== 'mul' && this.isLinear(part) ? part : this.linearInner(part);
      if (inner) return inner;
    }
    return null;
  }

  /** Sums and powers of x or eˣ multiplied together, where multiplying out is the obvious thing to do. */
  private isPlainProduct(f: Expr): boolean {
    const isPower = (e: Expr): boolean => this.isVariable(e) || isFn(e, 'exp') || (e.kind === 'pow' && this.isVariable(e.base) && this.isConst(e.exp));
    const isTerm = (e: Expr): boolean => factorsOf(e).filter((g) => !this.isConst(g)).every(isPower);
    return f.kind === 'mul' && f.factors.every((g) => isPower(g) || (g.kind === 'add' && g.terms.every(isTerm)));
  }

  // ----- substitution -----

  /**
   * f(x) = h(g(x))·g'(x): divide by g'(x) and write the rest in terms of t = g(x).
   * With `solveForX`, what is left of x may be found from t as well, as in x = t − 1.
   */
  private substitution(f: Expr, depth: number, solveForX = false): IntStep | null {
    const [name, ...names] = this.names;
    if (!name) return null;
    for (const g of this.innerFunctions(f, solveForX)) {
      const dg = this.d(g);
      const q = quotient(f, dg, this.v);
      const direct = this.inTermsOf(q, g, sym(name));
      const solved = direct ? { h: direct, parts: {} } : solveForX ? this.solveFor(q, g, sym(name)) : null;
      const child = solved && new Integrator(name, names, this.search).solve(solved.h, depth);
      if (child) return this.step('substitution', f, substitute(child.result, name, g), { t: sym(name), inner: g, derivative: dg, integrand: child.expr, ...solved.parts }, [child]);
    }
    return null;
  }

  /** Candidates for g: first what stands inside functions, powers and roots, then the functions themselves. */
  private innerFunctions(f: Expr, withLinear: boolean): Expr[] {
    const inside: Expr[] = [];
    const whole: Expr[] = [];
    const visit = (e: Expr): void => {
      if (this.isConst(e)) return;
      if (e.kind === 'fn') {
        // Writing t for 2x in e^(2x) gets nowhere, unlike t = x + 1.
        if (e.arg.kind === 'add' || !this.isLinear(e.arg)) inside.push(e.arg);
        whole.push(e);
        // sin³ x is sin x (1 − cos² x).
        if (withLinear && isFn(e, 'sin', 'cos')) whole.push(fn(e.name === 'sin' ? 'cos' : 'sin', e.arg));
      } else if (e.kind === 'pow') {
        if (!this.isConst(e.exp)) inside.push(e.exp);
        else if (!this.isVariable(e.base)) inside.push(e.base);
        else if (isNum(e.exp)) whole.push(...this.rootsOf(e.exp.value));
      }
      partsOf(e).forEach(visit);
    };
    visit(f);
    const seen = new Set<string>();
    return [...inside, ...whole].filter((g) => {
      const key = exprKey(g);
      if (seen.has(key) || this.isConst(g) || this.isVariable(g) || (!withLinear && this.isLinear(g))) return false;
      seen.add(key);
      return true;
    });
  }

  /** Powers of x that x^r is a power of: x⁴ and x² for x⁴, √x for x^(3/2). */
  private rootsOf(r: Rational): Expr[] {
    if (!Q.isInteger(r)) return [pow(this.x, num(1n, r.d))];
    const n = Math.min(12, Math.abs(Number(r.n)));
    return Array.from({ length: n - 1 }, (_, i) => n - i).filter((k) => n % k === 0).map((k) => pow(this.x, num(k)));
  }

  /** e with `value` in place of g(x) and its powers. */
  private replace(e: Expr, g: Expr, value: Expr): Expr {
    const target = asPower(g, this.v);
    const key = exprKey(target.base);
    const go = (n: Expr): Expr => {
      if (this.isConst(n)) return n;
      const p = asPower(n, this.v);
      const k = Q.div(p.k, target.k);
      return exprKey(p.base) === key && Q.isInteger(k) ? mul(p.c, pow(div(value, target.c), ratNum(k))) : mapParts(n, go);
    };
    return go(e);
  }

  /** e as a function of t = g(x) alone, or null when x is still there. */
  private inTermsOf(e: Expr, g: Expr, t: Expr): Expr | null {
    const h = this.replace(e, g, t);
    return this.isConst(h) ? mergePowers(h) : null;
  }

  /** As `inTermsOf`, with the help of x = (t − b)/a from t = ax + b, or of sin² x = 1 − t² from t = cos x. */
  private solveFor(e: Expr, g: Expr, t: Expr): { readonly h: Expr; readonly parts: Record<string, Expr> } | null {
    let replaced: Expr;
    let replacement: Expr;
    if (isFn(g, 'sin', 'cos')) {
      replaced = pow(fn(g.name === 'sin' ? 'cos' : 'sin', g.arg), num(2));
      replacement = sub(num(1), pow(t, num(2)));
    } else {
      const [w, ...more] = termsOf(g).filter((s) => !this.isConst(s));
      if (!w || more.length > 0) return null;
      const { c, base, k } = asPower(w, this.v);
      replaced = simplify(pow(base, ratNum(k)));
      replacement = simplify(div(add(t, ...termsOf(g).filter((s) => this.isConst(s)).map(neg)), c));
    }
    const h = this.inTermsOf(this.replace(e, replaced, replacement), g, t);
    return h && { h, parts: { replaced, replacement } };
  }

  // ----- integration by parts -----

  /** ∫ u·v' = u·v − ∫ u'·v, where u is what gets simpler when it is differentiated. */
  private byParts(f: Expr, depth: number): IntStep | null {
    const factors = factorsOf(f);
    const isLogarithmic = (e: Expr): boolean => isFn(e, 'ln', 'log10', 'arctan', 'arcsin', 'arccos') || (e.kind === 'pow' && isFn(e.base, 'ln') && isNum(e.exp) && Q.isInteger(e.exp.value) && e.exp.value.n > 0n);
    const log = factors.find(isLogarithmic);
    const chosen = log ? [log] : factors.filter((g) => isPolynomial(g, this.v));
    const rest = factors.filter((g) => !chosen.includes(g));
    // A polynomial times a root or a fraction is not made simpler by this.
    if (chosen.length === 0 || (!log && rest.every((g) => g.kind === 'pow' && this.isConst(g.exp) && isPolynomial(g.base, this.v)))) return null;
    const u = chosen.length === 1 ? chosen[0]! : expand(mul(...chosen)) ?? simplify(mul(...chosen));
    const dv = mul(...rest);
    const v = this.solve(dv, Math.min(depth, 1))?.result;
    // ln x · eˣ would only lead on to eˣ/x.
    const isLogOfPlain = log !== undefined && !partsOf(log.kind === 'pow' ? log.base : log).some(hasFunction);
    if (!v || (isLogOfPlain && hasFunction(v))) return null;
    const du = this.d(u);
    const remaining = this.solve(mergePowers(mul(v, du)), depth);
    return remaining && this.step('parts', f, sub(mul(u, v), remaining.result), { u, dv, du, v }, [remaining]);
  }

  /** e^p·sin q and e^p·cos q with linear p and q. Integrating by parts twice gives I = B − k·I. */
  private cyclicParts(f: Expr): IntStep | null {
    const factors = factorsOf(f);
    const growth = factors.find((g) => isFn(g, 'exp') && this.isLinear(g.arg));
    const wave = factors.find((g) => isFn(g, 'sin', 'cos') && this.isLinear(g.arg));
    if (factors.length !== 2 || growth?.kind !== 'fn' || wave?.kind !== 'fn') return null;
    const [a, b] = [this.d(growth.arg), this.d(wave.arg)];
    const du = this.d(wave);
    const other = fn(wave.name === 'sin' ? 'cos' : 'sin', wave.arg);
    const sign = num(wave.name === 'sin' ? -1 : 1);
    const v = simplify(div(growth, a));
    const boundary = simplify(add(mul(wave, v), mul(sign, div(b, a), other, v)));
    const k = simplify(pow(div(b, a), num(2)));
    // (a² + b²)·I = e^p·(a·sin q − b·cos q), and correspondingly for cos q.
    const waves = [simplify(mul(a, wave)), simplify(mul(sign, b, other))];
    const common = ratNum(waves.every(startsWithMinus) ? Q.neg(commonFactor(waves)) : commonFactor(waves));
    const total = add(pow(a, num(2)), pow(b, num(2)));
    const result = mul(div(common, total), growth, add(...waves.map((w) => div(w, common))));
    return this.step('cyclicParts', f, result, { u: wave, dv: growth, du, v, du2: this.d(du), v2: simplify(div(v, a)), boundary, k });
  }

  // ----- rewriting the integrand -----

  /** Even powers of sin, cos and tan. With an odd power of sin or cos beside them, a substitution is the way. */
  private trigonometricSquares(f: Expr, depth: number): IntStep | null {
    const isWave = (g: Expr): boolean => isFn(g.kind === 'pow' ? g.base : g, 'sin', 'cos');
    const evenExponent = (g: Expr): bigint | null => (g.kind === 'pow' && isNum(g.exp) && Q.isInteger(g.exp.value) && g.exp.value.n % 2n === 0n ? g.exp.value.n : null);
    const factors = factorsOf(f);
    if (factors.some((g) => isWave(g) && evenExponent(g) === null)) return null;
    const rewritten = factors.map((g) => {
      const n = evenExponent(g);
      const square = n && n > 0n && g.kind === 'pow' && g.base.kind === 'fn' ? squareOf(g.base.name, g.base.arg) : null;
      return square ? pow(square, num(n! / 2n)) : g;
    });
    const changed = factors.filter((g, i) => g !== rewritten[i]);
    const expanded = changed.length > 0 ? expand(mul(...rewritten)) : null;
    if (!expanded || !changed.some(isWave)) return this.rewrite('rewrite', f, expanded, depth);
    // ½ + ½ cos 2x, as in the formula.
    const terms = [...termsOf(expanded)].sort((a, b) => Number(hasFunction(a)) - Number(hasFunction(b)));
    return this.rewrite('doubleAngle', f, add(...terms), depth);
  }

  /** A fraction of two polynomials: divide, then split into partial fractions. */
  private rational(f: Expr, depth: number): IntStep | null {
    const isBelow = (g: Expr): g is Extract<Expr, { kind: 'pow' }> => g.kind === 'pow' && isNum(g.exp) && Q.isInteger(g.exp.value) && Q.isNegative(g.exp.value);
    const above = factorsOf(f).filter((g) => !isBelow(g));
    const below = factorsOf(f).filter(isBelow);
    const under = simplify(pow(mul(...below), num(-1)));
    const p = polynomialOf(mul(...above), this.v);
    const q = polynomialOf(under, this.v) ?? polynomialOf(expand(under) ?? under, this.v);
    if (!p || !q || degree(q) < 1) return null;
    if (degree(p) >= degree(q)) {
      const { quotient: whole, remainder } = divide(p, q);
      const rest = remainder.length > 0 ? [simplify(mul(polyToExpr(remainder, this.x), ...below))] : [];
      return this.rewrite('polynomialDivision', f, add(polyToExpr(whole, this.x), ...rest), depth);
    }
    const [c, b, a, ...more] = q;
    const hasNoRoots = c && b && a && more.length === 0 && Q.compare(Q.mul(b, b), Q.mul(Q.rat(4), Q.mul(a, c))) < 0;
    if (hasNoRoots) return this.rewrite('rewrite', f, this.splitNumerator(p, [c, b, a]), depth);
    const sum = this.sumOfFractions(p, q);
    // 1/(x² − 4x + 4) is 1/(x − 2)², a single fraction.
    if (sum?.kind !== 'add') return this.rewrite('rewrite', f, sum, depth);
    const parts: Record<string, Expr> = under.kind === 'add' ? { denominator: under, factorised: factorised(q, this.x) } : {};
    return this.rewrite('partialFractions', f, sum, depth, parts);
  }

  /** top/bottom^power. */
  private fraction(top: Polynomial, bottom: Polynomial, power = 1): Expr {
    return simplify(mul(polyToExpr(top, this.x), pow(polyToExpr(bottom, this.x), num(-power))));
  }

  /** p/q for a q of the second degree, with p split into a multiple of q' (which gives ln q) and a constant (which gives arctan). */
  private splitNumerator([p0 = Q.ZERO, p1 = Q.ZERO]: Polynomial, q: readonly [Rational, Rational, Rational]): Expr {
    const [, b, a] = q;
    const k = Q.div(p1, Q.mul(Q.rat(2), a));
    return simplify(add(this.fraction([Q.mul(k, b), p1], q), this.fraction([Q.sub(p0, Q.mul(k, b))], q)));
  }

  /** p/q in partial fractions with whole numbers in the denominators: ½/(x + ½) is 1/(2x + 1). */
  private sumOfFractions(p: Polynomial, q: Polynomial): Expr | null {
    const fractions = partialFractions(p, q)?.map(({ numerator, factor, power }) => {
      const scale = Q.div(Q.ONE, factor.reduce(Q.ratGcd, Q.ZERO));
      const top = numerator.map((r) => Q.mul(r, Q.powInt(scale, BigInt(power))));
      return this.fraction(top, factor.map((r) => Q.mul(r, scale)), power);
    });
    return fractions ? simplify(add(...fractions)) : null;
  }

  /** 1/q(x) and 1/√q(x) for a q of the second degree: complete the square to reach arctan or arcsin. */
  private quadratic(f: Expr): IntStep | null {
    if (f.kind !== 'pow' || !isNum(f.exp)) return null;
    const isRoot = exprEquals(f.exp, num(-1, 2));
    const [c, b, a, ...more] = polynomialOf(f.base, this.v) ?? [];
    if ((!isRoot && !exprEquals(f.exp, num(-1))) || !c || !b || !a || more.length > 0) return null;
    const common = [a, b, c].filter((r) => !Q.isZero(r)).reduce(Q.ratGcd);
    if (!Q.isOne(common)) {
      const rest = polyToExpr([c, b, a].map((r) => Q.div(r, common)), this.x);
      return this.rewrite('rewrite', f, simplify(mul(isRoot ? squareRoot(ratNum(Q.div(Q.ONE, common))) : ratNum(Q.div(Q.ONE, common)), pow(rest, f.exp))), 1);
    }
    // q = a((x + h)² + r)
    const h = Q.div(b, Q.mul(Q.rat(2), a));
    const r = Q.sub(Q.div(c, a), Q.mul(h, h));
    const square = pow(add(this.x, ratNum(h)), num(2));
    if (Q.isZero(h)) return null;
    if (!isRoot) return this.rewrite('completeSquare', f, simplify(mul(ratNum(Q.div(Q.ONE, a)), pow(add(square, ratNum(r)), num(-1)))), 0);
    if (!Q.isNegative(a)) return null;
    return this.rewrite('completeSquare', f, simplify(mul(squareRoot(ratNum(Q.neg(Q.div(Q.ONE, a)))), pow(add(ratNum(Q.neg(r)), neg(square)), num(-1, 2)))), 0);
  }
}

// ---------- Definite integrals ----------

/**
 * ∫ f(x) dx from a to b as F(b) − F(a), written as an exact value. Null when
 * that is not the integral, such as when f has a pole between a and b, and when
 * it could not be shown that f and F are defined all the way. The numerical
 * integral must agree with the value.
 */
export function definiteIntegral(f: Expr, a: Expr, b: Expr): { readonly integration: Integration; readonly value: Expr } | null {
  if (!isDefinedOn(f, a, b)) return null;
  const integration = integrate(f);
  if (!integration || !isDefinedOn(integration.result, a, b)) return null;
  const at = (x0: Expr): Expr => exactValue(substitute(integration.result, 'x', x0));
  const value = exactValue(sub(at(b), at(a)));
  const exact = evaluate(value, {});
  const numerical = quadrature(compile(f), evaluate(a, {}), evaluate(b, {}));
  const agrees = numerical.converged && Math.abs(exact - numerical.value) <= 1e-8 * Math.max(1, Math.abs(exact));
  return agrees ? { integration, value } : null;
}
