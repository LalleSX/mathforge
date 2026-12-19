import type { Expr } from './expr.ts';
import type { ConversionErrorCode, MathJson } from './mathjson.ts';
import { ConversionError, answerSideOfEquation, fromMathJson, preprocessLatex } from './mathjson.ts';

export type LatexParseResult =
  | { readonly ok: true; readonly expr: Expr }
  | { readonly ok: false; readonly error: ConversionErrorCode; readonly detail: string };

export interface LatexParser {
  parse(latex: string, variables?: readonly string[]): LatexParseResult;
}

/** Allow the whole displayed equation, including point-specific labels such
 * as f'(−2). Never discard an arbitrary left-hand side or a chain of equals. */
export function parseAnswer(parser: LatexParser, latex: string, label: string): LatexParseResult {
  const equal = latex.indexOf('=');
  if (equal >= 0 && equal === latex.lastIndexOf('=')) {
    const normalize = (s: string) => s.replace(/\\(?:left|right)(?=[()])/g, '').replace(/\s+/g, '');
    if (normalize(latex.slice(0, equal + 1)) === normalize(label)) return parser.parse(latex.slice(equal + 1));
  }
  return parser.parse(latex);
}

/** What the parser needs: LaTeX in, MathJSON out, without canonicalisation. */
interface LatexToMathJson {
  parse(latex: string): unknown;
}

let parserPromise: Promise<LatexParser> | null = null;

/**
 * Load the LaTeX parser on first use and share it afterwards. Only the
 * Compute Engine's LaTeX syntax module is used (LaTeX to raw MathJSON); its
 * symbolic engine is not needed, since validation runs on our own engine.
 */
export function loadLatexParser(): Promise<LatexParser> {
  parserPromise ??= import('@cortex-js/compute-engine/latex-syntax').then(
    ({ LatexSyntax }) => createLatexParser(new LatexSyntax()),
    (err: unknown) => {
      // Do not cache a failed download (offline, redeployed chunk); retry next time.
      parserPromise = null;
      throw err;
    },
  );
  return parserPromise;
}

export function createLatexParser(syntax: LatexToMathJson): LatexParser {
  return {
    parse(latex, variables = ['x']) {
      const source = preprocessLatex(latex);
      if (source === '') return { ok: false, error: 'empty', detail: '' };
      try {
        const parsed = syntax.parse(source) as MathJson | null;
        if (parsed === null) return { ok: false, error: 'syntax', detail: '' };
        let json = parsed;
        const rhs = answerSideOfEquation(json);
        if (rhs !== null) json = rhs;
        return { ok: true, expr: fromMathJson(json, { variables }) };
      } catch (err) {
        if (err instanceof ConversionError) return { ok: false, error: err.code, detail: err.detail };
        return { ok: false, error: 'syntax', detail: err instanceof Error ? err.message : String(err) };
      }
    },
  };
}
