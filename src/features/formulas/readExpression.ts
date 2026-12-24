import { readingError } from '@/app/i18n.ts';
import { hasNonFiniteConstant } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import type { LatexParser } from '@/engine/expressions/parseLatex.ts';

/** What a field in a calculator holds. Null while it is empty. */
export type Entry = { readonly expr: Expr; readonly error?: undefined } | { readonly expr?: undefined; readonly error: string } | null;

function read(parser: LatexParser, latex: string, variables: readonly string[], unknownSymbol: (symbol: string) => string): Entry {
  const r = parser.parse(latex, { variables });
  if (!r.ok) {
    if (r.error === 'empty') return null;
    return { error: r.error === 'unknown-symbol' ? unknownSymbol(r.detail) : readingError(r.error, r.detail) };
  }
  return hasNonFiniteConstant(r.expr) ? { error: 'En konstant i udtrykket kan ikke beregnes som et endeligt reelt tal.' } : { expr: r.expr };
}

/** A function of x. */
export const readFunction = (parser: LatexParser, latex: string): Entry =>
  read(parser, latex, ['x'], (symbol) => `Brug kun x som variabel. Symbolet „${symbol}“ er ukendt.`);

/** A number such as 2, −1/2 or π. */
export const readNumber = (parser: LatexParser, latex: string): Entry =>
  read(parser, latex, [], (symbol) => `Skriv et tal. Symbolet „${symbol}“ er ukendt.`);
