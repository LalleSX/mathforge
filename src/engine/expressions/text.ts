import type { Expr, FnName } from './expr.ts';
import { add, constant, div, fn, mul, neg, numberLiteral, pow, ratNum, sym } from './expr.ts';

/**
 * A small parser for plain-text mathematics, used by content authors, tests and
 * the Explore input fallback:
 *
 *   2x^3 - 4x + 1,  x*sin(x),  e^(2x),  sqrt(x^2+1),  ln(x)/x,  |x|,  pi/4
 *
 * Multiplication may be implicit. `-x^2` means `-(x^2)`. Powers associate to the
 * right. Function calls need parentheses. Single letters are variables;
 * `pi`, `e` and `i` are constants. Learner input goes through the LaTeX parser instead.
 */

const FUNCTIONS: Record<string, FnName | 'sqrt' | 'log'> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  exp: 'exp',
  ln: 'ln',
  log: 'log',
  sqrt: 'sqrt',
  abs: 'abs',
  arcsin: 'arcsin',
  arccos: 'arccos',
  arctan: 'arctan',
};

type Token =
  | { t: 'num'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '^' | '(' | ')' | '|' };

export class ParseError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
    this.name = 'ParseError';
  }
}

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i]!;
    if (/\s/.test(c)) {
      i++;
    } else if (/[\d.]/.test(c)) {
      let j = i;
      while (j < src.length && /[\d.]/.test(src[j]!)) j++;
      out.push({ t: 'num', v: src.slice(i, j) });
      i = j;
    } else if (/[a-zA-Z]/.test(c)) {
      let j = i;
      while (j < src.length && /[a-zA-Z]/.test(src[j]!)) j++;
      const word = src.slice(i, j);
      // Split words into known function/constant names and single-letter variables: "xsin" → x, sin.
      let k = 0;
      while (k < word.length) {
        const rest = word.slice(k);
        const name = Object.keys(FUNCTIONS)
          .concat(['pi'])
          .sort((a, b) => b.length - a.length)
          .find((n) => rest.startsWith(n));
        if (name) {
          out.push({ t: 'id', v: name });
          k += name.length;
        } else {
          out.push({ t: 'id', v: rest[0]! });
          k += 1;
        }
      }
      i = j;
    } else if ('+-*/^()|'.includes(c)) {
      out.push({ t: 'op', v: c as '+' });
      i++;
    } else if (c === '·' || c === '⋅') {
      out.push({ t: 'op', v: '*' });
      i++;
    } else if (c === '−') {
      out.push({ t: 'op', v: '-' });
      i++;
    } else {
      throw new ParseError(`Unexpected character '${c}'`, i);
    }
  }
  return out;
}

export function parseText(src: string): Expr {
  const tokens = tokenize(src);
  let pos = 0;
  let absDepth = 0;
  const peek = (): Token | undefined => tokens[pos];
  const isOp = (v: string): boolean => {
    const t = peek();
    return t?.t === 'op' && t.v === v;
  };
  const expectOp = (v: string): void => {
    if (!isOp(v)) throw new ParseError(`Expected '${v}'`, pos);
    pos++;
  };

  const parseExpr = (): Expr => {
    const terms: Expr[] = [parseTerm()];
    while (isOp('+') || isOp('-')) {
      const op = (peek() as { v: string }).v;
      pos++;
      const t = parseTerm();
      terms.push(op === '-' ? neg(t) : t);
    }
    return add(...terms);
  };

  const startsPrimary = (t: Token | undefined): boolean =>
    t !== undefined && (t.t === 'num' || t.t === 'id' || (t.t === 'op' && (t.v === '(' || (t.v === '|' && absDepth === 0))));

  const parseTerm = (): Expr => {
    let left = parseUnary();
    for (;;) {
      if (isOp('*')) {
        pos++;
        left = mul(left, parseUnary());
      } else if (isOp('/')) {
        pos++;
        left = div(left, parseUnary());
      } else if (startsPrimary(peek())) {
        left = mul(left, parsePower());
      } else {
        return left;
      }
    }
  };

  const parseUnary = (): Expr => {
    if (isOp('-')) {
      pos++;
      return neg(parseUnary());
    }
    if (isOp('+')) {
      pos++;
      return parseUnary();
    }
    return parsePower();
  };

  const parsePower = (): Expr => {
    const base = parsePrimary();
    if (isOp('^')) {
      pos++;
      return pow(base, parseUnary());
    }
    return base;
  };

  const parsePrimary = (): Expr => {
    const t = peek();
    if (!t) throw new ParseError('Unexpected end of input', pos);
    if (t.t === 'num') {
      pos++;
      return numberLiteral(t.v);
    }
    if (t.t === 'id') {
      pos++;
      if (t.v === 'pi') return constant('pi');
      if (t.v === 'e' || t.v === 'i') return constant(t.v);
      const f = FUNCTIONS[t.v];
      if (f) {
        expectOp('(');
        const arg = parseExpr();
        expectOp(')');
        if (f === 'sqrt') return pow(arg, ratNum({ n: 1n, d: 2n }));
        if (f === 'log') return fn('log10', arg);
        return fn(f, arg);
      }
      return sym(t.v);
    }
    if (t.v === '(') {
      pos++;
      const e = parseExpr();
      expectOp(')');
      return e;
    }
    if (t.v === '|') {
      pos++;
      absDepth++;
      const e = parseExpr();
      absDepth--;
      expectOp('|');
      return fn('abs', e);
    }
    throw new ParseError(`Unexpected '${t.v}'`, pos);
  };

  const result = parseExpr();
  if (pos < tokens.length) throw new ParseError('Unexpected trailing input', pos);
  return result;
}

/** Template-literal helper for content and tests: m`x^2 sin(x)`. */
export function m(strings: TemplateStringsArray, ...values: unknown[]): Expr {
  return parseText(strings.reduce((acc, s, i) => acc + s + (i < values.length ? String(values[i]) : ''), ''));
}
