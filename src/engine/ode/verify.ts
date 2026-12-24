import { derivative } from '../calculus/differentiate.ts';
import type { Expr } from '../expressions/expr.ts';
import { fn, freeSymbols, mul, num, ratNum, sub, substitute, sym } from '../expressions/expr.ts';
import { compile, evaluate } from '../expressions/evaluate.ts';
import { rat } from '../expressions/rational.ts';
import { simplify } from '../expressions/simplify.ts';
import { samplePoints } from '../validation/equivalence.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';

/**
 * Checking a proposed solution by substituting it into the differential
 * equation, so any correct form is accepted: other names or scalings of the
 * constants, factored or expanded.
 */
export interface OdeProblem {
  /** Zero exactly for solutions. Uses the symbols x, y, dy (= y') and ddy (= y''). */
  readonly residual: Expr;
  readonly order: 1 | 2;
  /** Values of y(x₀) and, for second order, y'(x₀). Without them the general solution is asked for. */
  readonly initial?: { readonly x0: Expr; readonly values: readonly Expr[] };
  /** The equation is y' = f(x), so its solutions are the antiderivatives of f. Only the wording of the feedback differs. */
  readonly antiderivative?: true;
  /** A number in the interval the solution is asked for. −ln(x − 3) solves y' = 1/(3 − x), but it is not defined for x < 3. */
  readonly inside?: number;
}

/**
 * All antiderivatives of f, or the one whose graph passes through a point. An
 * answer is checked by differentiating it, so its form does not matter.
 */
export function antiderivativeProblem(f: Expr, through?: { readonly x0: Expr; readonly y0: Expr }, inside?: number): OdeProblem {
  return {
    residual: sub(sym('dy'), f),
    order: 1,
    antiderivative: true,
    ...(through ? { initial: { x0: through.x0, values: [through.y0] } } : {}),
    ...(inside === undefined ? {} : { inside }),
  };
}

/** Names a learner may use for the arbitrary constants. */
export const CONSTANT_NAMES: readonly string[] = ['C', 'c', 'k', 'K', 'A', 'B', 'C_1', 'C_2', 'c_1', 'c_2', 'k_1', 'k_2'];

export type OdeVerdict =
  | { readonly verdict: 'solution'; readonly proved: boolean; readonly samples: number }
  /** The equation fails at x (left minus right side is `residual`). */
  | { readonly verdict: 'not-a-solution'; readonly at: number; readonly residual: number }
  | { readonly verdict: 'initial-condition'; readonly derivativeOrder: 0 | 1; readonly at: number; readonly expected: number; readonly actual: number }
  /** Solves the equation, but does not describe every solution. */
  | { readonly verdict: 'missing-constant'; readonly found: number }
  /** `outside`: the answer is not defined where the solution is asked for. */
  | { readonly verdict: 'undetermined'; readonly outside?: true };

/** Irregular values for the constants when an identity is sampled numerically. */
const CONSTANT_SAMPLES = [rat(137, 100), rat(-83, 100), rat(211, 100), rat(-59, 100)];

const provedZero = (e: Expr, variables: Iterable<string>): boolean => isIdenticallyZero(e, variables).status === 'zero';

/**
 * Is Σ terms = 0 for all x? Rounding is judged against the size of the terms,
 * not against zero, since large terms may cancel. `weak` differences are small
 * enough that rounding inside a term could explain them.
 */
function sampleZero(e: Expr, positive = false): { verdict: 'zero'; samples: number } | { verdict: 'nonzero'; at: number; value: number; weak: boolean } | { verdict: 'unknown' } {
  const terms = (e.kind === 'add' ? e.terms : [e]).map((t) => compile(t));
  let samples = 0;
  const weak: Array<{ at: number; value: number }> = [];
  let marginal = false;
  for (const x of samplePoints(positive)) {
    const values = terms.map((t) => t(x));
    if (!values.every(Number.isFinite)) continue;
    samples++;
    const value = values.reduce((s, v) => s + v, 0);
    const relative = Math.abs(value) / Math.max(1, values.reduce((s, v) => s + Math.abs(v), 0));
    if (relative > 1e-3) return { verdict: 'nonzero', at: x, value, weak: false };
    if (relative > 1e-7) weak.push({ at: x, value });
    else if (relative > 1e-9) marginal = true;
  }
  if (weak.length >= 2) return { verdict: 'nonzero', ...weak[0]!, weak: true };
  return samples >= 4 && !marginal && weak.length === 0 ? { verdict: 'zero', samples } : { verdict: 'unknown' };
}

/** With `positive`, y only has to be a solution for x > 0, where every x is eᵘ and the roots of eᵘ can be taken apart. */
export function verifySolution(problem: OdeProblem, y: Expr, positive = false): OdeVerdict {
  const constants = [...freeSymbols(y)].filter((s) => s !== 'x');
  let dy: Expr;
  let ddy: Expr;
  try {
    dy = derivative(y);
    ddy = problem.order === 2 ? derivative(dy) : num(0);
  } catch {
    return { verdict: 'undetermined' };
  }
  const residual = [['ddy', ddy], ['dy', dy], ['y', y]].reduce<Expr>((e, [name, value]) => substitute(e, name as string, value as Expr), problem.residual);
  const variables = ['x', ...constants];
  const fix = (e: Expr): Expr => constants.reduce((acc, c, i) => substitute(acc, c, ratNum(CONSTANT_SAMPLES[i % CONSTANT_SAMPLES.length]!)), e);
  const prove = (): boolean => provedZero(residual, variables) || (positive && provedZero(substitute(residual, 'x', fn('exp', sym('x'))), variables));
  // A counterexample is found much faster than a proof is given up. Only a weak one has to stand up to a proof.
  const s = sampleZero(fix(residual), positive);
  const refuted = s.verdict === 'nonzero' && !(s.weak && prove());
  if (refuted) return { verdict: 'not-a-solution', at: s.at, residual: s.value };
  const { inside } = problem;
  // Two numbers, since a correct answer may have a removable hole in one of them.
  if (inside !== undefined && [inside, inside + 0.09].every((x) => !Number.isFinite(compile(fix(y))(x)))) return { verdict: 'undetermined', outside: true };
  const proved = prove();
  if (!proved && s.verdict !== 'zero') return { verdict: 'undetermined' };
  const samples = proved || s.verdict !== 'zero' ? 0 : s.samples;

  if (problem.initial) {
    if (constants.length > 0) return { verdict: 'undetermined' };
    const { x0, values } = problem.initial;
    let exact = proved;
    for (const [i, value] of values.entries()) {
      const difference = simplify(sub(substitute(i === 0 ? y : dy, 'x', x0), value));
      if (provedZero(difference, [])) continue;
      const actual = evaluate(substitute(i === 0 ? y : dy, 'x', x0), {});
      const expected = evaluate(value, {});
      if (!Number.isFinite(actual)) return { verdict: 'undetermined' };
      const relative = Math.abs(actual - expected) / Math.max(1, Math.abs(actual), Math.abs(expected));
      if (relative > 1e-7) return { verdict: 'initial-condition', derivativeOrder: i as 0 | 1, at: evaluate(x0, {}), expected, actual };
      if (relative > 1e-12) return { verdict: 'undetermined' };
      exact = false;
    }
    return { verdict: 'solution', proved: exact, samples };
  }

  // A linear equation of order n has an n-parameter family of solutions. Check
  // that the constants enter linearly and that their factors are independent.
  const factors = constants.map((c) => derivative(y, { variable: c })).filter((d) => !provedZero(d, variables));
  if (factors.some((d) => constants.some((c) => !provedZero(derivative(d, { variable: c }), variables)))) return { verdict: 'undetermined' };
  if (factors.length < problem.order) return { verdict: 'missing-constant', found: factors.length };
  if (problem.order === 2) {
    // Two solutions are independent when their Wronskian is not zero.
    const independent = factors.some((a, i) => factors.slice(i + 1).some((b) => sampleZero(wronskian(a, b)).verdict === 'nonzero'));
    if (!independent) return { verdict: 'missing-constant', found: 1 };
  }
  return { verdict: 'solution', proved, samples };
}

const wronskian = (a: Expr, b: Expr): Expr => sub(mul(a, derivative(b)), mul(b, derivative(a)));
