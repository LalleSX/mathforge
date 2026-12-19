import type { Expr, FnName } from '../expressions/expr.ts';
import { add, cos, dependsOn, div, exp, fn, ln, mul, neg, num, pow, ratNum, sin, sqrt, sub } from '../expressions/expr.ts';
import { simplify } from '../expressions/simplify.ts';
import { isInteger, isNegative, sub as rsub, ONE } from '../expressions/rational.ts';

/**
 * Symbolic differentiation with a derivation trace.
 *
 * Every rule application produces a `DiffStep` so the app can explain the
 * solution, generate hints and tag the skills an exercise exercises. Optional
 * "bugs" reproduce typical learner mistakes; validation compares a wrong answer
 * against these variants to name the mistake.
 */

export type RuleId =
  | 'constant'
  | 'variable'
  | 'constantMultiple'
  | 'sum'
  | 'power'
  | 'product'
  | 'quotient'
  | 'chain'
  | 'exp'
  | 'expBase'
  | 'ln'
  | 'log10'
  | 'sin'
  | 'cos'
  | 'tan'
  | 'sqrt'
  | 'abs'
  | 'arcsin'
  | 'arccos'
  | 'arctan'
  | 'generalPower';

export type BugId =
  | 'productOfDerivatives'
  | 'chainMissingInner'
  | 'quotientSignSwap'
  | 'quotientMissingSquare'
  | 'powerNoDecrement'
  | 'trigSign'
  | 'expPowerRule'
  | 'constantTermKept'
  | 'lnNoChain';

export interface DiffStep {
  readonly rule: RuleId;
  /** The expression differentiated in this step. */
  readonly expr: Expr;
  /** Its derivative, lightly simplified. */
  readonly result: Expr;
  /**
   * Named parts for the explanation, e.g. u, v (product/quotient), inner/outer
   * (chain), c (constant factor), n (exponent), a (base).
   */
  readonly parts: Readonly<Record<string, Expr>>;
  /** Derivatives of the parts, matching `parts` (u → du, …). */
  readonly derivatives: Readonly<Record<string, Expr>>;
  readonly children: readonly DiffStep[];
}

export interface DiffOptions {
  readonly variable?: string;
  readonly bug?: BugId;
}

export class DifferentiationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DifferentiationError';
  }
}

export function differentiate(e: Expr, options: DiffOptions = {}): DiffStep {
  return new Differentiator(options.variable ?? 'x', options.bug).d(e);
}

export function derivative(e: Expr, options: DiffOptions = {}): Expr {
  return differentiate(e, options).result;
}

/** All rules used anywhere in a derivation (for skill tagging). */
export function rulesUsed(step: DiffStep, out: Set<RuleId> = new Set()): Set<RuleId> {
  out.add(step.rule);
  step.children.forEach((c) => rulesUsed(c, out));
  return out;
}

const isNumber = (e: Expr): e is Extract<Expr, { kind: 'num' }> => e.kind === 'num';

class Differentiator {
  constructor(
    readonly v: string,
    readonly bug: BugId | undefined,
  ) {}

  private isConst(e: Expr): boolean {
    return !dependsOn(e, this.v);
  }

  private step(rule: RuleId, expr: Expr, raw: Expr, parts: Record<string, Expr> = {}, derivatives: Record<string, Expr> = {}, children: DiffStep[] = []): DiffStep {
    return { rule, expr, result: simplify(raw), parts, derivatives, children };
  }

  d(e: Expr): DiffStep {
    if (this.isConst(e)) return this.step('constant', e, num(0));
    switch (e.kind) {
      case 'sym':
        return this.step('variable', e, num(1));
      case 'add':
        return this.sum(e);
      case 'mul':
        return this.product(e);
      case 'pow':
        return this.power(e);
      case 'fn':
        return this.func(e);
      default:
        throw new DifferentiationError(`Cannot differentiate ${e.kind}`);
    }
  }

  private sum(e: Extract<Expr, { kind: 'add' }>): DiffStep {
    const children = e.terms.map((t) => this.d(t));
    const kept = this.bug === 'constantTermKept' ? e.terms.filter((t) => this.isConst(t)) : [];
    const raw = add(...children.filter((c) => c.rule !== 'constant').map((c) => c.result), ...kept);
    return this.step('sum', e, raw, {}, {}, children);
  }

  private product(e: Extract<Expr, { kind: 'mul' }>): DiffStep {
    const constants = e.factors.filter((f) => this.isConst(f));
    const variables = e.factors.filter((f) => !this.isConst(f));
    if (constants.length > 0) {
      const c = mul(...constants);
      const g = mul(...variables);
      const inner = this.d(g);
      return this.step('constantMultiple', e, mul(c, inner.result), { c, f: g }, { f: inner.result }, [inner]);
    }
    // Quotient: factors with negative integer exponent form the denominator.
    const denFactors = variables.filter((f) => f.kind === 'pow' && isNumber(f.exp) && isNegative(f.exp.value) && isInteger(f.exp.value));
    if (denFactors.length > 0 && denFactors.length < variables.length) {
      const u = mul(...variables.filter((f) => !denFactors.includes(f)));
      const v = mul(...denFactors.map((f) => (f.kind === 'pow' && isNumber(f.exp) ? (f.exp.value.n === -1n ? f.base : pow(f.base, ratNum({ n: -f.exp.value.n, d: 1n }))) : f)));
      return this.quotient(e, u, v);
    }
    const [first, ...rest] = variables;
    const u = first!;
    const v = mul(...rest);
    const du = this.d(u);
    const dv = this.d(v);
    const raw = this.bug === 'productOfDerivatives' ? mul(du.result, dv.result) : add(mul(du.result, v), mul(u, dv.result));
    return this.step('product', e, raw, { u, v }, { u: du.result, v: dv.result }, [du, dv]);
  }

  private quotient(e: Expr, u: Expr, v: Expr): DiffStep {
    const du = this.d(u);
    const dv = this.d(v);
    let numerator = sub(mul(du.result, v), mul(u, dv.result));
    if (this.bug === 'quotientSignSwap') numerator = sub(mul(u, dv.result), mul(du.result, v));
    const denominator = this.bug === 'quotientMissingSquare' ? v : pow(v, num(2));
    return this.step('quotient', e, div(numerator, denominator), { u, v }, { u: du.result, v: dv.result }, [du, dv]);
  }

  /** Chain rule wrapper: outer'(inner) · inner'. */
  private chain(e: Expr, rule: RuleId, inner: Expr, outerDerivativeAtInner: Expr, outer: Expr, parts: Record<string, Expr> = {}): DiffStep {
    const di = this.d(inner);
    const isPlainVariable = inner.kind === 'sym' && inner.name === this.v;
    const outerStep = this.step(rule, e, outerDerivativeAtInner, { ...parts, inner }, {});
    if (isPlainVariable) return outerStep;
    const missing = this.bug === 'chainMissingInner' || (this.bug === 'lnNoChain' && rule === 'ln');
    const raw = missing ? outerDerivativeAtInner : mul(outerDerivativeAtInner, di.result);
    return this.step('chain', e, raw, { inner, outer }, { inner: di.result, outer: simplify(outerDerivativeAtInner) }, [outerStep, di]);
  }

  private power(e: Extract<Expr, { kind: 'pow' }>): DiffStep {
    const { base, exp: ex } = e;
    if (this.isConst(ex)) {
      // u^n → n·u^(n−1)·u'
      const n = ex;
      if (isNumber(n) && n.value.n === 1n && n.value.d === 2n) {
        const outer = mul(num(1, 2), pow(base, num(-1, 2)));
        return this.chain(e, 'sqrt', base, outer, sqrt(sym0()), { n });
      }
      const newExp = isNumber(n) ? ratNum(rsub(n.value, ONE)) : sub(n, num(1));
      const outer = this.bug === 'powerNoDecrement' ? mul(n, pow(base, n)) : mul(n, pow(base, newExp));
      return this.chain(e, 'power', base, outer, pow(sym0(), n), { n });
    }
    if (this.isConst(base)) {
      // a^u → a^u · ln a · u'   (e^u → e^u · u')
      if (base.kind === 'const' && base.name === 'e') {
        const outer = this.bug === 'expPowerRule' ? mul(ex, pow(base, sub(ex, num(1)))) : pow(base, ex);
        return this.chain(e, 'exp', ex, outer, exp(sym0()));
      }
      return this.chain(e, 'expBase', ex, mul(pow(base, ex), ln(base)), pow(base, sym0()), { a: base });
    }
    // u^w with both depending on x: rewrite as e^(w ln u).
    const rewritten = exp(mul(ex, ln(base)));
    const inner = this.d(rewritten);
    return this.step('generalPower', e, inner.result, { rewritten }, {}, [inner]);
  }

  private func(e: Extract<Expr, { kind: 'fn' }>): DiffStep {
    const u = e.arg;
    const outer = (name: FnName): Expr => fn(name, sym0());
    switch (e.name) {
      case 'sin':
        return this.chain(e, 'sin', u, cos(u), outer('sin'));
      case 'cos':
        return this.chain(e, 'cos', u, this.bug === 'trigSign' ? sin(u) : neg(sin(u)), outer('cos'));
      case 'tan':
        return this.chain(e, 'tan', u, add(num(1), pow(fn('tan', u), num(2))), outer('tan'));
      case 'exp':
        return this.chain(e, 'exp', u, this.bug === 'expPowerRule' ? mul(u, exp(sub(u, num(1)))) : exp(u), outer('exp'));
      case 'ln':
        return this.chain(e, 'ln', u, pow(u, num(-1)), outer('ln'));
      case 'log10':
        return this.chain(e, 'log10', u, div(num(1), mul(u, ln(num(10)))), outer('log10'));
      case 'abs':
        return this.chain(e, 'abs', u, div(u, fn('abs', u)), outer('abs'));
      case 'arcsin':
        return this.chain(e, 'arcsin', u, pow(sub(num(1), pow(u, num(2))), num(-1, 2)), outer('arcsin'));
      case 'arccos':
        return this.chain(e, 'arccos', u, neg(pow(sub(num(1), pow(u, num(2))), num(-1, 2))), outer('arccos'));
      case 'arctan':
        return this.chain(e, 'arctan', u, div(num(1), add(num(1), pow(u, num(2)))), outer('arctan'));
    }
  }
}

/** Placeholder symbol for the outer function's argument, e.g. sin(□). */
function sym0(): Expr {
  return { kind: 'sym', name: 'u' };
}
