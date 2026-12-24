/**
 * Content rich text: prose with `$…$` (inline) and `$$…$$` (display) LaTeX,
 * divided into tokens that also say what must not be separated by a line break.
 *
 * A browser may break the line around every formula, and KaTeX allows a break
 * after every relation and operator inside one. In running text three rules
 * give better lines: a short formula stays whole, punctuation follows the
 * formula it belongs to, and a unit follows its number.
 */

export type RichToken =
  | { readonly t: 'text'; readonly v: string }
  | {
      readonly t: 'math';
      readonly v: string;
      readonly display: boolean;
      /** The formula stays on one line, together with `before` and `after`. */
      readonly whole?: boolean;
      readonly before?: string;
      readonly after?: string;
    };

/** About half the width of a line on a phone. A longer formula must be able to break. */
const WHOLE = 14;

const FUNCTION_NAMES = /^(?:a?(?:rc)?(?:sin|cos|tan)h?|ln|log|exp|lim|max|min|det|Re|Im)$/;
const INVISIBLE = /^(?:left|right|big|Big|bigl|bigr|frac|tfrac|dfrac|sqrt|mathrm|mathbf|text|operatorname|displaystyle|overline|hat|vec|quad|nobreak)$/;

/** A rough count of the characters a formula shows, with one more for the space around each relation and operator. */
export function visibleLength(latex: string): number {
  const shown = latex
    .replace(/\\[^a-zA-Z]/g, '')
    .replace(/\\([a-zA-Z]+)/g, (_, name: string) => (FUNCTION_NAMES.test(name) ? name : INVISIBLE.test(name) ? '' : /^(?:to|approx|leq?|geq?|neq?|in|pm|cdot|Rightarrow)$/.test(name) ? '=' : 'x'))
    .replace(/[{}^_\s]/g, '');
  return shown.length + (shown.match(/[=<>+-]/g)?.length ?? 0);
}

const UNITS = 'V|A|mA|W|J|N|kN|K|bar|ohm|m|mm|cm|km|g|mg|kg|s|ms|h|dB|Hz|kHz|kW|kWh|MWh|Pa|mol|liter|kr\\.|km/t|m/s';
const OPENING = /[([„«]+$/;
const CLOSING = new RegExp(`^(?: (?:${UNITS})(?![\\p{L}\\d/]))?[.,;:!?)\\]“”»–-]*`, 'u');
/** Punctuation that KaTeX can typeset as the last part of a formula. */
const TYPESET = /^[.,;:!?)\]]+/;

const MONTHS = 'januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december';
const DATE = new RegExp(`(\\d{1,2}\\.) (?=(?:${MONTHS})\\b)`, 'g');

function split(src: string): RichToken[] {
  const out: RichToken[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0;
  for (const m of src.matchAll(re)) {
    if (m.index > last) out.push({ t: 'text', v: src.slice(last, m.index) });
    out.push(m[1] !== undefined ? { t: 'math', v: m[1], display: true } : { t: 'math', v: m[2]!, display: false });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ t: 'text', v: src.slice(last) });
  return out;
}

/** What a formula takes over from the text before and after it. */
function taken(tok: RichToken | undefined, previous: RichToken | undefined, next: RichToken | undefined): { before: string; after: string } {
  if (tok?.t !== 'math' || tok.display) return { before: '', after: '' };
  const following = next?.t === 'text' ? next.v : '';
  if (visibleLength(tok.v) > WHOLE) return { before: '', after: TYPESET.exec(following)?.[0] ?? '' };
  return { before: previous?.t === 'text' ? OPENING.exec(previous.v)?.[0] ?? '' : '', after: CLOSING.exec(following)?.[0] ?? '' };
}

export function tokenizeRichText(src: string): readonly RichToken[] {
  const tokens = split(src);
  return tokens.map((tok, i): RichToken => {
    if (tok.t === 'text') {
      const start = taken(tokens[i - 1], tokens[i - 2], tok).after.length;
      const end = tok.v.length - taken(tokens[i + 1], tok, tokens[i + 2]).before.length;
      return { t: 'text', v: tok.v.slice(start, Math.max(start, end)).replace(DATE, '$1\u00a0') };
    }
    if (tok.display) return tok;
    const { before, after } = taken(tok, tokens[i - 1], tokens[i + 1]);
    if (visibleLength(tok.v) <= WHOLE) return { ...tok, whole: true, before, after };
    // The browser may break the line before and after a formula that is not kept whole, so the punctuation becomes a part of it. As a closing symbol it gets no space in front.
    return after === '' ? tok : { ...tok, v: `${tok.v}\\mathclose{\\text{${after}}}` };
  });
}
