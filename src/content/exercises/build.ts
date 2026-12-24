/** Shared helpers for exercise generators. */
import { complexParts, rectangular } from '@/engine/complex/complex.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { num } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { ChoiceOption, ExerciseAnswer, RichText } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { validateAnswer } from '@/engine/validation/answer.ts';

/** LaTeX with a Danish decimal comma. */
export const L = (e: Expr): string => toLatex(e, { decimalSeparator: ',' });

/** Parenthesise sums and negative numbers, for use as a factor or base. */
export const P = (e: Expr): string => {
  const s = L(e);
  return e.kind === 'add' || s.startsWith('-') ? `(${s})` : s;
};

/** "+ 3" or "- 3", for writing sums term by term. */
export const signed = (latex: string): string => (latex.startsWith('-') ? `- ${latex.slice(1)}` : `+ ${latex}`);

/** The exact value of a complex expression on the form a + bi. */
export function complexValue(e: Expr): Expr {
  const z = complexParts(e);
  return rectangular(z.re, z.im);
}

type AnswerDraft = Omit<ExerciseAnswer, 'latex' | 'mistakes'> & { readonly latex?: string };

/**
 * Complete a set of answers. A simulated mistake is kept only when it is
 * demonstrably wrong for every answer, since a mistake for one root of an
 * equation may happen to be another root.
 */
export function buildAnswers(drafts: readonly AnswerDraft[], mistakes: readonly MistakePattern[] = []): ExerciseAnswer[] {
  const wrong = mistakes.filter((m) => drafts.every((x) => validateAnswer(x, m.expr).status === 'incorrect'));
  return drafts.map((d) => ({ ...d, latex: d.latex ?? `${d.label} ${L(d.expected)}`, mistakes: wrong }));
}

interface ChoiceDraft extends ChoiceOption {
  /** Set on exactly one option. */
  readonly correct?: true;
  /** The typical mistake that makes a wrong option tempting. */
  readonly mistake?: string;
}

/**
 * A question with one right option. The options are shuffled, unless `rng` is
 * left out because their order means something, such as increasing numbers.
 */
export function buildChoice(name: string, options: readonly ChoiceDraft[], rng?: Rng): ExerciseAnswer[] {
  const ordered = rng ? rng.shuffle(options) : options;
  return buildAnswers(
    [{
      kind: 'choice',
      label: '\\text{Svar} =',
      name,
      expected: num(ordered.findIndex((o) => o.correct) + 1),
      options: ordered.map((o) => ({ text: o.text, ...(o.spoken ? { spoken: o.spoken } : {}) })),
    }],
    ordered.flatMap((o, i) => (o.mistake ? [{ id: o.mistake, expr: num(i + 1) }] : [])),
  );
}

export function explanations(answers: readonly ExerciseAnswer[], texts: Readonly<Record<string, RichText>>): Record<string, RichText> {
  return Object.fromEntries(answers.flatMap((a) => a.mistakes ?? []).map((m) => [m.id, texts[m.id]!]));
}
