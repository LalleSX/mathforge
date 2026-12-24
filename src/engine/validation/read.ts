import { num } from '../expressions/expr.ts';
import type { LatexParser, LatexParseResult } from '../expressions/parseLatex.ts';
import { parseAnswer } from '../expressions/parseLatex.ts';
import type { ExerciseAnswer } from '../generation/types.ts';
import { parseOptions } from './answer.ts';

/** Read what the learner entered: LaTeX, or the number of the chosen option. */
export function readAnswer(parser: LatexParser, entered: string, answer: ExerciseAnswer): LatexParseResult {
  if (answer.kind !== 'choice') return parseAnswer(parser, entered, answer.label, parseOptions(answer));
  const option = Number(entered);
  return Number.isInteger(option) && answer.options?.[option - 1] ? { ok: true, expr: num(option) } : { ok: false, error: 'empty', detail: '' };
}
