import type { Expr } from '../expressions/expr.ts';
import { containsApprox, freeSymbols, mul } from '../expressions/expr.ts';
import { compile } from '../expressions/evaluate.ts';
import type { DomainDifference, EquivalenceVerdict } from './equivalence.ts';
import { checkEquivalence, SAMPLE_POINTS } from './equivalence.ts';

/**
 * Validation of a learner's answer against an expected expression.
 *
 * Status meanings:
 * - `correct`: proved equivalent (symbolically).
 * - `correct-unverified`: agrees at every sample point, but no symbolic proof was
 *   found. Accepted, and the UI states that the check was numerical.
 * - `approximate`: a decimal answer that matches to the precision written, where
 *   an exact answer was asked for.
 * - `incorrect`: a counterexample exists where both sides are defined.
 * - `undetermined`: neither proof nor counterexample; never counted as wrong.
 */
export type AnswerStatus = 'correct' | 'correct-unverified' | 'approximate' | 'incorrect' | 'undetermined';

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
  /** Typical wrong answers to recognise. */
  readonly mistakes?: readonly MistakePattern[];
}

export interface AnswerValidation {
  readonly status: AnswerStatus;
  readonly verdict: EquivalenceVerdict;
  readonly domain: DomainDifference;
  /** Recognised typical mistake (only when the answer is incorrect). */
  readonly mistakeId?: string;
  /** The answer used symbols other than the variable. */
  readonly unexpectedSymbols?: readonly string[];
}

/**
 * Give a rounded literal (or a rounded coefficient times exact factors) half a
 * unit in its last written place. A decimal elsewhere in an expression cannot
 * justify extra tolerance for the entire answer.
 */
function matchesApproximately(expected: Expr, candidate: Expr, variable: string): boolean {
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
  for (const x of constant ? [0] : SAMPLE_POINTS) {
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

export function validateAnswer(spec: AnswerSpec, candidate: Expr): AnswerValidation {
  const variable = spec.variable ?? 'x';
  const unexpected = [...freeSymbols(candidate)].filter((s) => s !== variable);
  const report = checkEquivalence(spec.expected, candidate, variable);
  const base = { verdict: report.result, domain: report.domain, ...(unexpected.length ? { unexpectedSymbols: unexpected } : {}) };

  const approximate = containsApprox(candidate);
  if (approximate && report.result.verdict !== 'equivalent') {
    if (matchesApproximately(spec.expected, candidate, variable)) return { ...base, status: spec.exact ? 'approximate' : 'correct-unverified' };
  }
  switch (report.result.verdict) {
    case 'equivalent':
      return { ...base, status: approximate && spec.exact ? 'approximate' : 'correct' };
    case 'numerically-equivalent':
      return { ...base, status: approximate && spec.exact ? 'approximate' : 'correct-unverified' };
    case 'undetermined':
      return { ...base, status: 'undetermined' };
    case 'different': {
      const mistake = spec.mistakes?.find((m) => {
        const r = checkEquivalence(m.expr, candidate, variable).result.verdict;
        return r === 'equivalent' || r === 'numerically-equivalent';
      });
      return { ...base, status: 'incorrect', ...(mistake ? { mistakeId: mistake.id } : {}) };
    }
  }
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

/**
 * Check a chain of learner-written expressions that should all equal the same
 * function: the first against the expected result, each later line against the
 * line before it. A transformation is flagged only with a counterexample.
 */
export function validateDerivation(spec: AnswerSpec, lines: readonly Expr[]): DerivationCheck {
  const variable = spec.variable ?? 'x';
  const checks: LineCheck[] = [];
  let firstInvalid: number | null = null;
  lines.forEach((line, i) => {
    const reference = i === 0 ? spec.expected : lines[i - 1]!;
    const report = checkEquivalence(reference, line, variable);
    checks.push({ index: i, from: i === 0 ? 'expected' : 'previous', verdict: report.result, domain: report.domain });
    if (firstInvalid === null && report.result.verdict === 'different') firstInvalid = i;
  });
  const last = lines[lines.length - 1];
  const finalStatus = last ? validateAnswer(spec, last).status : 'undetermined';
  return { lines: checks, firstInvalid, finalStatus };
}
