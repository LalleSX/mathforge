import { derivative } from '../calculus/differentiate.ts';
import type { ComplexParts } from '../complex/complex.ts';
import { ComplexError, complexParts, isExponential, isRectangular } from '../complex/complex.ts';
import type { Expr } from '../expressions/expr.ts';
import { containsApprox, freeSymbols, mul, num, sub, substitute } from '../expressions/expr.ts';
import { compile, evaluate } from '../expressions/evaluate.ts';
import type { ConversionOptions } from '../expressions/mathjson.ts';
import type { OdeProblem } from '../ode/verify.ts';
import { CONSTANT_NAMES, verifySolution } from '../ode/verify.ts';
import type { DomainDifference, EquivalenceReport, EquivalenceVerdict } from './equivalence.ts';
import { checkEquivalence, sampleCompare, samplePoints } from './equivalence.ts';
import { isEvaluated, isExpanded, isFactored, isPolynomial, isRadical, isReducedFraction, isSinglePower } from './form.ts';
import { isIdenticallyZero } from './normalForm.ts';

/**
 * Validation of a learner's answer against an expected expression.
 *
 * Status meanings:
 * - `correct`: proved equivalent (symbolically).
 * - `correct-unverified`: agrees at every sample point, but no symbolic proof was
 *   found. Accepted, and the UI states that the check was numerical.
 * - `approximate`: a decimal answer that matches to the precision written, where
 *   an exact answer was asked for.
 * - `incomplete`: the value is right, but not written in the requested form, or
 *   a family of solutions is missing a constant. `issue` says which.
 * - `incorrect`: a counterexample exists where both sides are defined.
 * - `undetermined`: neither proof nor counterexample; never counted as wrong.
 */
export type AnswerStatus = 'correct' | 'correct-unverified' | 'approximate' | 'incomplete' | 'incorrect' | 'undetermined';

/**
 * The form an answer must be written in, when the form is the point of the
 * exercise. Without it, retyping "reduce this" or "find sin(π/6)" would count
 * as an answer.
 */
export type AnswerForm =
  | 'rectangular'
  | 'exponential'
  | 'polynomial'
  | 'factored'
  /** A whole number or one fraction in its lowest terms, with π in the numerator when the value has it. */
  | 'fraction'
  /** A polynomial, multiplied out and collected. */
  | 'expanded'
  /** One number times one power of the variable. */
  | 'power'
  /** Numbers, fractions and roots only. */
  | 'radical'
  /** A number that may contain e, π and ln, but nothing that can be worked out, such as cos π, e⁰ or 2 + 3. */
  | 'evaluated';

/** Language-neutral reason behind a status; the UI turns it into Danish. */
export type AnswerIssue =
  | `not-${AnswerForm}`
  | 'missing-constant'
  | 'not-a-solution'
  | 'initial-value'
  | 'initial-slope'
  | 'negative-root'
  | 'unsupported-complex'
  | 'too-few-decimals'
  | 'duplicate'
  | 'not-in-set';

export interface MistakePattern {
  /** Identifier of the typical mistake, e.g. a differentiation bug id. */
  readonly id: string;
  /** The answer this mistake produces for the current exercise. */
  readonly expr: Expr;
}

export interface AnswerSpec {
  readonly expected: Expr;
  readonly variable?: string;
  /** Require an exact answer (no decimals). */
  readonly exact?: boolean;
  /** Decimals a rounded answer needs at least. An exact answer is always accepted. */
  readonly decimals?: number;
  /** Typical wrong answers to recognise. */
  readonly mistakes?: readonly MistakePattern[];
  /** Compare as complex numbers. */
  readonly complex?: boolean;
  readonly form?: AnswerForm;
  /** The exercise says that the variable is positive, so the answer need not agree anywhere else. */
  readonly positive?: boolean;
  /** Accept any solution of this differential equation instead of comparing with `expected`. */
  readonly ode?: OdeProblem;
}

/** How to read the learner's input for this answer. */
export function parseOptions(spec: AnswerSpec): ConversionOptions {
  const variables = [spec.variable ?? 'x', ...(spec.ode && !spec.ode.initial ? CONSTANT_NAMES : [])];
  return { variables, complex: spec.complex === true };
}

export interface AnswerValidation {
  readonly status: AnswerStatus;
  readonly verdict: EquivalenceVerdict;
  readonly domain: DomainDifference;
  /** Recognised typical mistake (only when the answer is incorrect). */
  readonly mistakeId?: string;
  readonly issue?: AnswerIssue;
  /** The answer used symbols other than the variable. */
  readonly unexpectedSymbols?: readonly string[];
}

/**
 * Give a rounded literal (or a rounded coefficient times exact factors) half a
 * unit in its last written place. A decimal elsewhere in an expression cannot
 * justify extra tolerance for the entire answer.
 */
function matchesApproximately(expected: Expr, candidate: Expr, variable: string, positive = false): boolean {
  const factors = candidate.kind === 'mul' ? candidate.factors : [candidate];
  const decimal = factors.find(containsApprox);
  if (decimal?.kind !== 'num' || decimal.decimalPlaces === undefined) return false;
  const rest = factors.filter((factor) => factor !== decimal);
  if (rest.some(containsApprox)) return false;
  const unit = 0.5 * 10 ** -decimal.decimalPlaces;
  const scale = compile(mul(...rest), variable);
  const f = compile(expected, variable);
  const g = compile(candidate, variable);
  const constant = !freeSymbols(expected).has(variable) && !freeSymbols(candidate).has(variable);
  let compared = 0;
  for (const x of constant ? [0] : samplePoints(positive)) {
    const a = f(x);
    const b = g(x);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const tolerance = unit * Math.abs(scale(x));
    const roundoff = 4 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b));
    if (!Number.isFinite(tolerance) || Math.abs(a - b) > tolerance + roundoff) return false;
    compared++;
  }
  return compared >= (constant ? 1 : 4);
}

const NO_DOMAIN: DomainDifference = { candidateUndefinedAt: null, candidateDefinedOutsideAt: null };
const UNDETERMINED: EquivalenceVerdict = { verdict: 'undetermined', reason: 'inconclusive' };

/** Complex numbers are equal when both the real and the imaginary parts are. */
export function compareComplex(expected: ComplexParts, candidate: ComplexParts): EquivalenceVerdict {
  const parts = [sub(candidate.re, expected.re), sub(candidate.im, expected.im)];
  if (parts.every((p) => isIdenticallyZero(p, []).status === 'zero')) return { verdict: 'equivalent', method: 'symbolic' };
  const a = { re: evaluate(expected.re, {}), im: evaluate(expected.im, {}) };
  const b = { re: evaluate(candidate.re, {}), im: evaluate(candidate.im, {}) };
  if (![a.re, a.im, b.re, b.im].every(Number.isFinite)) return { verdict: 'undetermined', reason: 'no-common-domain' };
  const relative = Math.hypot(a.re - b.re, a.im - b.im) / Math.max(1, Math.hypot(a.re, a.im), Math.hypot(b.re, b.im));
  if (relative > 1e-3) return { verdict: 'different', counterexample: { at: null, expected: a.re, actual: b.re, expectedIm: a.im, actualIm: b.im } };
  return relative <= 1e-9 ? { verdict: 'numerically-equivalent', samples: 1 } : UNDETERMINED;
}

/** Compare two learner- or author-written expressions in the way the exercise calls for. */
function compare(spec: AnswerSpec, expected: Expr, candidate: Expr): EquivalenceReport {
  if (!spec.complex) return checkEquivalence(expected, candidate, spec.variable, spec.positive);
  return { result: compareComplex(complexParts(expected), complexParts(candidate)), domain: NO_DOMAIN };
}

/** Coarsest written precision anywhere in the expression, or null if it is exact. */
function writtenUnit(e: Expr): number | null {
  switch (e.kind) {
    case 'num':
      return e.approx && e.decimalPlaces !== undefined ? 0.5 * 10 ** -e.decimalPlaces : null;
    case 'add':
    case 'mul': {
      const units = (e.kind === 'add' ? e.terms : e.factors).map(writtenUnit).filter((u) => u !== null);
      return units.length ? Math.max(...units) : null;
    }
    case 'pow':
      return writtenUnit(mul(e.base, e.exp));
    case 'fn':
      return writtenUnit(e.arg);
    default:
      return null;
  }
}

function matchesForm(form: AnswerForm, e: Expr, variable: string): boolean {
  switch (form) {
    case 'rectangular':
      return isRectangular(e);
    case 'exponential':
      return isExponential(e);
    case 'polynomial':
      return isPolynomial(e, variable);
    case 'factored':
      return isFactored(e, variable);
    case 'fraction':
      return isReducedFraction(e);
    case 'expanded':
      return isExpanded(e, variable);
    case 'power':
      return isSinglePower(e, variable);
    case 'radical':
      return isRadical(e);
    case 'evaluated':
      return isEvaluated(e);
  }
}

function findMistake(spec: AnswerSpec, candidate: Expr, comparable = (e: Expr): Expr => e): { mistakeId?: string } {
  const own = comparable(candidate);
  const mistake = spec.mistakes?.find((m) => {
    const typical = comparable(m.expr);
    // Numbers are enough to recognise a mistake, and much faster than a proof. A proof is only needed when they cannot tell.
    const sampled = spec.complex ? 'undetermined' : sampleCompare(typical, own, spec.variable, spec.positive).result.verdict;
    const r = sampled === 'undetermined' ? compare(spec, typical, own).result.verdict : sampled;
    return r === 'equivalent' || r === 'numerically-equivalent';
  });
  return mistake ? { mistakeId: mistake.id } : {};
}

/** Decimals can only earn "correctly rounded", which still asks for the exact answer. */
function isRoundingOf(expected: ComplexParts, candidate: Expr, unit: number): boolean {
  const actual = complexParts(candidate);
  if (isRectangular(candidate)) {
    // Each part has its own written precision: 0,5 may be exact beside a rounded 0,87.
    const matches = (a: Expr, b: Expr): boolean => isIdenticallyZero(sub(b, a), []).status === 'zero' || matchesApproximately(a, b, 'x');
    return matches(expected.re, actual.re) && matches(expected.im, actual.im);
  }
  const [a, b, c, d] = [expected.re, expected.im, actual.re, actual.im].map((e) => evaluate(e, {})) as [number, number, number, number];
  return Math.hypot(a - c, b - d) <= 2 * unit * (1 + Math.hypot(a, b));
}

function validateComplex(spec: AnswerSpec, candidate: Expr): AnswerValidation {
  let verdict: EquivalenceVerdict;
  try {
    verdict = compareComplex(complexParts(spec.expected), complexParts(candidate));
  } catch (err) {
    if (!(err instanceof ComplexError)) throw err;
    const issue = err.reason === 'negative-root' ? 'negative-root' : 'unsupported-complex';
    return { status: 'undetermined', verdict: { verdict: 'undetermined', reason: 'no-common-domain' }, domain: NO_DOMAIN, issue };
  }
  const base = { verdict, domain: NO_DOMAIN };
  const unit = writtenUnit(candidate);
  if (unit !== null && verdict.verdict !== 'equivalent' && isRoundingOf(complexParts(spec.expected), candidate, unit)) return { ...base, status: 'approximate' };
  if (verdict.verdict === 'different') return { ...base, status: 'incorrect', ...findMistake(spec, candidate) };
  if (verdict.verdict === 'undetermined') return { ...base, status: 'undetermined' };
  if (spec.form && !matchesForm(spec.form, candidate, 'x')) return { ...base, status: 'incomplete', issue: `not-${spec.form}` };
  if (unit !== null && spec.exact) return { ...base, status: 'approximate' };
  return { ...base, status: verdict.verdict === 'equivalent' ? 'correct' : 'correct-unverified' };
}

/** Give the arbitrary constants fixed values, so two general solutions can be compared as functions of x. */
const fixConstants = (e: Expr): Expr => CONSTANT_NAMES.reduce((acc, name) => substitute(acc, name, /^B$|2$/.test(name) ? num(-83, 100) : num(137, 100)), e);

function findSolutionMistake(spec: AnswerSpec, ode: OdeProblem, candidate: Expr): { mistakeId?: string } {
  // A wrong antiderivative is the same mistake with any constant, or none, so there the derivatives are compared.
  return findMistake(spec, candidate, ode.antiderivative && !ode.initial ? (e) => derivative(e) : fixConstants);
}

function validateSolution(spec: AnswerSpec, ode: OdeProblem, candidate: Expr): AnswerValidation {
  const r = verifySolution(ode, candidate, spec.positive);
  const wrong = (at: number, expected: number, actual: number): EquivalenceVerdict => ({ verdict: 'different', counterexample: { at, expected, actual } });
  switch (r.verdict) {
    case 'solution':
      return r.proved
        ? { status: 'correct', verdict: { verdict: 'equivalent', method: 'symbolic' }, domain: NO_DOMAIN }
        : { status: 'correct-unverified', verdict: { verdict: 'numerically-equivalent', samples: r.samples }, domain: NO_DOMAIN };
    case 'not-a-solution':
      return { status: 'incorrect', verdict: wrong(r.at, 0, r.residual), domain: NO_DOMAIN, issue: 'not-a-solution', ...findSolutionMistake(spec, ode, candidate) };
    case 'initial-condition':
      return { status: 'incorrect', verdict: wrong(r.at, r.expected, r.actual), domain: NO_DOMAIN, issue: r.derivativeOrder === 0 ? 'initial-value' : 'initial-slope', ...findSolutionMistake(spec, ode, candidate) };
    case 'missing-constant':
      return { status: 'incomplete', verdict: UNDETERMINED, domain: NO_DOMAIN, issue: 'missing-constant' };
    case 'undetermined':
      return { status: 'undetermined', verdict: r.outside ? { verdict: 'undetermined', reason: 'no-common-domain' } : UNDETERMINED, domain: NO_DOMAIN };
  }
}

export function validateAnswer(spec: AnswerSpec, candidate: Expr): AnswerValidation {
  if (spec.complex) return validateComplex(spec, candidate);
  if (spec.ode) return validateSolution(spec, spec.ode, candidate);
  const variable = spec.variable ?? 'x';
  const unexpected = [...freeSymbols(candidate)].filter((s) => s !== variable);
  const report = checkEquivalence(spec.expected, candidate, variable, spec.positive);
  const base = { verdict: report.result, domain: report.domain, ...(unexpected.length ? { unexpectedSymbols: unexpected } : {}) };

  const approximate = containsApprox(candidate);
  if (approximate && report.result.verdict !== 'equivalent') {
    if (matchesApproximately(spec.expected, candidate, variable, spec.positive)) {
      const unit = writtenUnit(candidate);
      if (spec.decimals !== undefined && unit !== null && unit > 0.6 * 10 ** -spec.decimals) return { ...base, status: 'incomplete', issue: 'too-few-decimals' };
      return { ...base, status: spec.exact ? 'approximate' : 'correct-unverified' };
    }
  }
  switch (report.result.verdict) {
    case 'equivalent':
    case 'numerically-equivalent':
      if (spec.form && !matchesForm(spec.form, candidate, variable)) return { ...base, status: 'incomplete', issue: `not-${spec.form}` };
      // Even 0,5 for 1/2: where an exact answer is asked for, it must be written without decimals.
      if (approximate && spec.exact) return { ...base, status: 'approximate' };
      return { ...base, status: report.result.verdict === 'equivalent' ? 'correct' : 'correct-unverified' };
    case 'undetermined':
      return { ...base, status: 'undetermined' };
    case 'different':
      return { ...base, status: 'incorrect', ...findMistake(spec, candidate) };
  }
}

// ---------- Several answers ----------

/** From worst to best. The status of a whole exercise is that of its weakest part. */
const STATUS_ORDER: readonly AnswerStatus[] = ['incorrect', 'undetermined', 'incomplete', 'approximate', 'correct-unverified', 'correct'];
export const statusRank = (s: AnswerStatus): number => STATUS_ORDER.indexOf(s);
export const isAccepted = (s: AnswerStatus): boolean => s === 'correct' || s === 'correct-unverified';

export function weakest(results: readonly AnswerValidation[]): AnswerValidation {
  return results.reduce((a, b) => (statusRank(b.status) < statusRank(a.status) ? b : a));
}

/**
 * Validate one candidate per answer. With `unordered`, the answers form a set
 * (all roots of an equation, say): each candidate is matched with an answer
 * that has not been used yet, in any order.
 */
export function validateAnswers(specs: readonly AnswerSpec[], candidates: readonly Expr[], unordered = false): AnswerValidation[] {
  if (!unordered) return specs.map((spec, i) => validateAnswer(spec, candidates[i]!));
  const used = new Set<number>();
  return candidates.map((candidate) => {
    const results = specs.map((spec) => validateAnswer(spec, candidate));
    const best = results.reduce((b, r, i) => (statusRank(r.status) > statusRank(results[b]!.status) ? i : b), 0);
    const result = results[best]!;
    if (result.status === 'incorrect') return { ...result, issue: 'not-in-set' };
    if (result.status === 'undetermined') return result;
    if (used.has(best)) return { ...result, status: 'incomplete', issue: 'duplicate' };
    used.add(best);
    return result;
  });
}

// ---------- Step-by-step derivations ----------

export interface LineCheck {
  readonly index: number;
  /** Compared with the previous line (index > 0) or the expected result (index 0, `from: 'expected'`). */
  readonly from: 'previous' | 'expected';
  readonly verdict: EquivalenceVerdict;
  readonly domain: DomainDifference;
}

export interface DerivationCheck {
  readonly lines: readonly LineCheck[];
  /** Index of the first line whose transformation is shown to be invalid, or null. */
  readonly firstInvalid: number | null;
  /** Whether the final line equals the expected result. */
  readonly finalStatus: AnswerStatus;
}

function compareLines(spec: AnswerSpec, reference: Expr, line: Expr): EquivalenceReport {
  try {
    return compare(spec, reference, line);
  } catch (err) {
    if (err instanceof ComplexError) return { result: UNDETERMINED, domain: NO_DOMAIN };
    throw err;
  }
}

/**
 * Check a chain of learner-written expressions that should all equal the same
 * function: the first against the expected result, each later line against the
 * line before it. A transformation is flagged only with a counterexample.
 */
export function validateDerivation(spec: AnswerSpec, lines: readonly Expr[]): DerivationCheck {
  const checks: LineCheck[] = [];
  let firstInvalid: number | null = null;
  lines.forEach((line, i) => {
    const reference = i === 0 ? spec.expected : lines[i - 1]!;
    const report = compareLines(spec, reference, line);
    checks.push({ index: i, from: i === 0 ? 'expected' : 'previous', verdict: report.result, domain: report.domain });
    if (firstInvalid === null && report.result.verdict === 'different') firstInvalid = i;
  });
  const last = lines[lines.length - 1];
  const finalStatus = last ? validateAnswer(spec, last).status : 'undetermined';
  return { lines: checks, firstInvalid, finalStatus };
}
