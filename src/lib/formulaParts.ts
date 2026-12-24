/**
 * Where a formula may break on a narrow screen.
 *
 * KaTeX allows a line break after every relation and operator. On a phone that
 * cuts `f(x + h)` after the plus, and puts the first half of one equation on
 * the same line as the equation before it. Two rules give better breaks: a
 * display formula is divided where the author wrote \quad, \qquad or an
 * implication arrow, and short parentheses and products stay whole.
 */

interface Token {
  readonly text: string;
  /** Outside braces, environments and \left…\right, where KaTeX can break the line. */
  readonly outer: boolean;
}

export interface FormulaPart {
  /** Space before the part, in em, when it stands on the same line as the previous one. */
  readonly gap: number;
  readonly latex: string;
}

const QUADS: ReadonlyMap<string, number> = new Map([['\\quad', 1], ['\\qquad', 2]]);
const RELATION_SPACE = 0.28;
const ARROWS: ReadonlySet<string> = new Set(['\\Leftrightarrow', '\\Rightarrow', '\\Longleftrightarrow', '\\Longrightarrow', '\\iff', '\\implies']);
/** An arrow, or a word such as "og" or "eller", which belongs to what follows it. */
const CONNECTOR = /^(?:\s|\\[,;:! ]|\\allowbreak(?![a-zA-Z])|\\(?:Leftrightarrow|Rightarrow|Longleftrightarrow|Longrightarrow|iff|implies|land|lor)(?![a-zA-Z])|\\text\{[^{}]*\})+$/;

const PRODUCTS: ReadonlySet<string> = new Set(['\\cdot', '\\times']);
const OPERATORS: ReadonlySet<string> = new Set([
  ...'+-=<>:*', ...PRODUCTS, ...ARROWS, '\\pm', '\\mp', '\\le', '\\leq', '\\ge', '\\geq', '\\ne', '\\neq', '\\approx',
  '\\to', '\\mapsto', '\\in', '\\notin', '\\cup', '\\cap', '\\setminus', '\\circ', '\\mid', '\\sim', '\\equiv', '\\land', '\\lor',
]);
/** A parenthesis with more operators than this may be too wide for a phone, so it can break. */
const SHORT = 3;

function tokenize(latex: string): Token[] {
  let depth = 0;
  let delimiter = false;
  return (latex.match(/\\[a-zA-Z]+|\\[^]|[^]/g) ?? []).map((text) => {
    if (delimiter && text.trim() !== '') {
      delimiter = false;
      return { text, outer: false };
    }
    if (text === '{' || text === '\\begin' || text === '\\left') depth++;
    const outer = depth === 0;
    if (text === '}' || text === '\\end' || text === '\\right') depth--;
    if (text === '\\left' || text === '\\right') delimiter = true;
    return { text, outer };
  });
}

/** The parentheses that break the line nowhere else than at their own operators, as [open, close] positions. */
function parentheses(tokens: readonly Token[]): (readonly [number, number])[] {
  const open: number[] = [];
  return tokens.flatMap(({ text, outer }, i) => {
    if (outer && text === '(') open.push(i);
    const start = outer && text === ')' ? open.pop() : undefined;
    return start === undefined ? [] : [[start, i] as const];
  });
}

/** Divide a display formula into the parts that should each stay on one line. */
export function formulaParts(latex: string): readonly FormulaPart[] {
  const tokens = tokenize(latex);
  const pairs = parentheses(tokens);
  const parts: FormulaPart[] = [];
  let gap = 0;
  let current = '';
  const finish = (nextGap: number) => {
    if (current.trim() !== '') parts.push({ gap, latex: current });
    gap = current.trim() === '' ? gap + nextGap : nextGap;
    current = '';
  };
  tokens.forEach(({ text, outer }, i) => {
    const divides = outer && !pairs.some(([start, end]) => start < i && i < end);
    const quad = divides ? QUADS.get(text) : undefined;
    if (quad !== undefined && !CONNECTOR.test(current)) finish(quad);
    else {
      if (divides && ARROWS.has(text) && current.trim() !== '') finish(RELATION_SPACE);
      current += text;
    }
  });
  finish(0);
  return parts;
}

/** Forbid line breaks after the operators in short parentheses and after multiplication signs. */
export function keepTogether(latex: string): string {
  const tokens = tokenize(latex);
  const operators = tokens.flatMap(({ text, outer }, i) => (outer && OPERATORS.has(text) ? [i] : []));
  const short = parentheses(tokens)
    .map(([start, end]) => operators.filter((i) => start < i && i < end))
    .filter((inside) => inside.length <= SHORT);
  const kept = new Set([...short.flat(), ...operators.filter((i) => PRODUCTS.has(tokens[i]!.text))]);
  return tokens.map(({ text }, i) => (kept.has(i) ? `${text}\\nobreak ` : text)).join('');
}
