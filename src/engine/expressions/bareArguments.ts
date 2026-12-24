import { ConversionError } from './mathjson.ts';

/**
 * Parentheses around the argument of a function that is written without them.
 *
 * The LaTeX parser takes everything up to the next plus or minus as the
 * argument, so it reads cos x · 4 as cos(4x). In writing, the argument ends at
 * a multiplication sign and at the next function: cos x · 4 is 4 cos x, and
 * sin 2x cos x is sin(2x) cos(x).
 *
 * Some spellings have two readings. sin 2 · x could mean sin(2)·x or sin(2x),
 * and ln x (x + 1) could mean ln(x)·(x + 1) or ln(x(x + 1)). They are errors,
 * so that the learner can say which one it is.
 */
export function bracketArguments(latex: string): string {
  const tokens = latex.match(/\\[a-zA-Z]+|\\[^]|[^]/g) ?? [];
  let out = '';
  for (let i = 0; i < tokens.length; ) {
    const name = functionAt(tokens, i);
    if (!name) {
      out += tokens[i++]!;
      continue;
    }
    const head = readScripts(tokens, name.end).end;
    const argument = readArgument(tokens, head, name.name);
    out += tokens.slice(i, name.end).join('') + bracketArguments(tokens.slice(name.end, head).join(''));
    if (argument > head) out += `\\left(${bracketArguments(tokens.slice(head, argument).join('').trim())}\\right)`;
    i = argument;
  }
  return out;
}

const FUNCTION = /^\\(?:arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|ln|log|lg|lb|exp)$/;
/** Commands that carry their operands in the groups that follow. */
const OPERANDS: Readonly<Record<string, number>> = { '\\frac': 2, '\\dfrac': 2, '\\tfrac': 2, '\\sqrt': 1, '\\mathrm': 1, '\\overline': 1, '\\bar': 1 };
const LETTER = /^(?:[a-zA-Z]|\\(?:alpha|beta|gamma|delta|varepsilon|epsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|rho|sigma|tau|varphi|phi|chi|psi|omega))$/;
const CONSTANT = /^(?:\d|\.|e|i|\\pi|\\exponentialE|\\imaginaryI)$/;
const TIMES = /^(?:\\cdot|\\times|\*)$/;

type Tokens = readonly string[];

function functionAt(tokens: Tokens, i: number): { readonly name: string; readonly end: number } | null {
  const token = tokens[i]!;
  if (FUNCTION.test(token)) return { name: token.slice(1), end: i + 1 };
  if (token !== '\\operatorname') return null;
  const end = groupEnd(tokens, i + 1);
  const name = tokens.slice(i + 1, end).join('').replace(/[{}\s]/g, '');
  return FUNCTION.test(`\\${name}`) ? { name, end } : null;
}

const skipBlanks = (tokens: Tokens, i: number): number => {
  while (i < tokens.length && tokens[i]!.trim() === '') i++;
  return i;
};

/** The position after a balanced group that starts at `i`, or after the single token there. */
function groupEnd(tokens: Tokens, i: number): number {
  i = skipBlanks(tokens, i);
  const open = tokens[i];
  if (open === undefined) return i;
  const until = (opens: string, closes: string) => {
    let depth = 0;
    for (let k = i; k < tokens.length; k++) {
      if (tokens[k] === opens) depth++;
      else if (tokens[k] === closes && --depth === 0) return k + 1;
    }
    return tokens.length;
  };
  if (open === '{') return until('{', '}');
  if (open === '(') return until('(', ')');
  if (open === '[') return until('[', ']');
  // The delimiter after \right belongs to the group.
  if (open === '\\left') return Math.min(tokens.length, skipBlanks(tokens, until('\\left', '\\right')) + 1);
  if (open === '|') {
    const close = tokens.indexOf('|', i + 1);
    return close < 0 ? tokens.length : close + 1;
  }
  return i + 1;
}

/** The exponents and indices from `i`: where they end, and what stands in the exponents. */
function readScripts(tokens: Tokens, i: number): { readonly end: number; readonly exponent: Tokens } {
  let exponent: Tokens = [];
  for (;;) {
    const at = skipBlanks(tokens, i);
    if (tokens[at] !== '^' && tokens[at] !== '_') return { end: i, exponent };
    i = groupEnd(tokens, at + 1);
    if (tokens[at] === '^') exponent = tokens.slice(at + 1, i);
  }
}

const hasVariable = (tokens: Tokens): boolean => tokens.some((t) => LETTER.test(t) && !CONSTANT.test(t));

interface Factor {
  readonly end: number;
  /** A letter can have a number as exponent. Anything larger with a variable in it is compound. */
  readonly kind: 'constant' | 'letter' | 'compound';
}

/** The factor of an argument that starts at `i`, or null when something else stands there. */
function readFactor(tokens: Tokens, i: number): Factor | null {
  const token = tokens[i]!;
  const opens = token === '{' || token === '(' || token === '|' || token === '\\left';
  if (!opens && !(token in OPERANDS) && !LETTER.test(token) && !CONSTANT.test(token)) return null;
  let base = i + 1;
  if (opens) base = groupEnd(tokens, i);
  else if (token in OPERANDS) {
    if (token === '\\sqrt' && tokens[skipBlanks(tokens, base)] === '[') base = groupEnd(tokens, base);
    for (let k = 0; k < OPERANDS[token]!; k++) base = groupEnd(tokens, base);
  }
  const scripts = readScripts(tokens, base);
  let end = scripts.end;
  while (tokens[end] === '!') end++;
  if (!hasVariable(tokens.slice(i, base)) && !hasVariable(scripts.exponent)) return { end, kind: 'constant' };
  return { end, kind: LETTER.test(token) && !CONSTANT.test(token) && !hasVariable(scripts.exponent) ? 'letter' : 'compound' };
}

/** Where the argument ends that starts at `from`. The same position means that the parser can read it as it stands. */
function readArgument(tokens: Tokens, from: number, name: string): number {
  const twoReadings = () => new ConversionError('function-argument', name);
  let i = skipBlanks(tokens, from);
  if (tokens[i] === '(' || (tokens[i] === '\\left' && tokens[skipBlanks(tokens, i + 1)] === '(')) return from;
  // The parser would read ln + 1 as ln(+1).
  if (tokens[i] === '+') throw new ConversionError('syntax', name);
  if (tokens[i] === '-') i = skipBlanks(tokens, i + 1);
  let read: Factor['kind'] | 'nothing' = 'nothing';
  let end = i;
  for (; i < tokens.length; i = skipBlanks(tokens, end)) {
    const inner = functionAt(tokens, i);
    if (inner) {
      if (read !== 'nothing') return end;
      // ln sin x: the argument is the inner function with its own argument.
      const head = readScripts(tokens, inner.end).end;
      const own = readArgument(tokens, head, inner.name);
      end = own > head ? own : readScripts(tokens, groupEnd(tokens, head)).end;
      read = 'compound';
      continue;
    }
    const token = tokens[i]!;
    if (TIMES.test(token)) {
      if (read === 'constant' && !functionAt(tokens, skipBlanks(tokens, i + 1))) throw twoReadings();
      return end;
    }
    if (token === '/' && read !== 'nothing') throw twoReadings();
    // A second bar closes |ln x|.
    const factor: Factor | null = token === '|' && read !== 'nothing' ? null : readFactor(tokens, i);
    if (!factor) return read === 'nothing' ? from : end;
    if (read === 'compound' || (read === 'letter' && factor.kind !== 'letter')) throw twoReadings();
    read = factor.kind;
    end = factor.end;
  }
  return read === 'nothing' ? from : end;
}
