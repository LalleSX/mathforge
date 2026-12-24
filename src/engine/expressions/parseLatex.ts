import { bracketArguments } from './bareArguments.ts';
import type { Expr } from './expr.ts';
import type { ConversionErrorCode, ConversionOptions, MathJson } from './mathjson.ts';
import { ConversionError, answerSideOfEquation, fromMathJson, preprocessLatex } from './mathjson.ts';

export type LatexParseResult =
  | { readonly ok: true; readonly expr: Expr }
  | { readonly ok: false; readonly error: ConversionErrorCode; readonly detail: string };

export interface LatexParser {
  parse(latex: string, options?: ConversionOptions): LatexParseResult;
}

/** Allow the whole displayed equation, including point-specific labels such
 * as f'(−2). Never discard an arbitrary left-hand side or a chain of equals. */
export function parseAnswer(parser: LatexParser, latex: string, label: string, options?: ConversionOptions): LatexParseResult {
  const equal = latex.indexOf('=');
  if (equal >= 0 && equal === latex.lastIndexOf('=')) {
    const normalize = (s: string) => s.replace(/\\(?:left|right)(?=[()])/g, '').replace(/_\{(\w)\}/g, '_$1').replace(/\s+/g, '');
    const [written, shown] = [normalize(latex.slice(0, equal + 1)), normalize(label)];
    // One of several solutions may be written x = 3 in the field for x_1.
    if (written === shown || written === shown.replace(/_\w(?==$)/, '')) return parser.parse(latex.slice(equal + 1), options);
  }
  return parser.parse(latex, options);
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
    parse(latex, options = {}) {
      const source = preprocessLatex(latex);
      if (source === '') return { ok: false, error: 'empty', detail: '' };
      // Both would be lost in MathJSON, which drops an empty exponent and has one form for sin⁻¹ x and sin(x)⁻¹.
      if (/\^\{\s*\}/.test(source)) return { ok: false, error: 'syntax', detail: 'exponent' };
      const inverse = /\\(sin|cos|tan)\s*\^\{\s*-1\s*\}/.exec(source);
      if (inverse) return { ok: false, error: 'inverse-notation', detail: inverse[1]! };
      try {
        const parsed = syntax.parse(bracketArguments(source)) as MathJson | null;
        if (parsed === null) return { ok: false, error: 'syntax', detail: '' };
        let json = parsed;
        const rhs = answerSideOfEquation(json);
        if (rhs !== null) json = rhs;
        return { ok: true, expr: fromMathJson(json, options) };
      } catch (err) {
        if (err instanceof ConversionError) return { ok: false, error: err.code, detail: err.detail };
        return { ok: false, error: 'syntax', detail: err instanceof Error ? err.message : String(err) };
      }
    },
  };
}
