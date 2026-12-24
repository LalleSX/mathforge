import type { Expr } from './expr.ts';
import { add, constant, div, fn, mul, neg, num, numberLiteral, pow, ratNum, sqrt, sub, sym } from './expr.ts';
import { rat } from './rational.ts';

/**
 * Conversion from (non-canonical) MathJSON, as produced by the CortexJS Compute
 * Engine's LaTeX parser, to the engine's expression tree. Only the subset the
 * engine can reason about is accepted; everything else becomes a typed error
 * so the UI can say *what* is unsupported instead of guessing.
 */
export type MathJson = number | string | { num: string } | { sym: string } | { str: string } | { fn: readonly MathJson[] } | readonly MathJson[];

export type ConversionErrorCode =
  | 'syntax'
  | 'unsupported-function'
  | 'unknown-symbol'
  | 'not-an-expression'
  /** 2½ could mean 2 + ½ or 2·½. */
  | 'mixed-number'
  /** ± stands for two numbers. */
  | 'plus-minus'
  /** sin⁻¹ x is read as arcsin x by some and as 1/sin x by others. */
  | 'inverse-notation'
  /** sin 2 · x could mean sin(2)·x or sin(2x). */
  | 'function-argument'
  | 'empty';

export class ConversionError extends Error {
  constructor(
    readonly code: ConversionErrorCode,
    readonly detail: string,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'ConversionError';
  }
}

export interface ConversionOptions {
  /** Symbols allowed as variables (default: x). Others raise `unknown-symbol`. */
  readonly variables?: readonly string[];
  /** Read `i` as the imaginary unit and accept conjugates. */
  readonly complex?: boolean;
}

const FUNCTION_MAP: Record<string, Extract<Expr, { kind: 'fn' }>['name']> = {
  Sin: 'sin',
  Cos: 'cos',
  Tan: 'tan',
  Exp: 'exp',
  Ln: 'ln',
  Abs: 'abs',
  Arcsin: 'arcsin',
  Arccos: 'arccos',
  Arctan: 'arctan',
};

function numberFrom(value: number | string): Expr {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new ConversionError('not-an-expression', String(value));
    return numberLiteral(String(value));
  }
  return numberLiteral(value.replace(/\.\.\.$/, ''));
}

/** n! for a whole number that is written out, such as the 3! in a Taylor polynomial. */
function factorial(e: Expr): Expr {
  const n = e.kind === 'num' && e.value.d === 1n ? Number(e.value.n) : -1;
  if (n < 0 || n > 20) throw new ConversionError('unsupported-function', 'Factorial');
  let product = 1n;
  for (let k = 2n; k <= n; k++) product *= k;
  return num(product);
}

/** Complex conjugate of an expression whose symbols stand for real numbers. */
export function conjugate(e: Expr): Expr {
  switch (e.kind) {
    case 'const':
      return e.name === 'i' ? neg(e) : e;
    case 'add':
      return add(...e.terms.map(conjugate));
    case 'mul':
      return mul(...e.factors.map(conjugate));
    case 'pow':
      return pow(conjugate(e.base), conjugate(e.exp));
    case 'fn':
      return fn(e.name, conjugate(e.arg));
    default:
      return e;
  }
}

/** The parts of a mixed number such as 2½, written `2 1/2`, or null when the two factors are not one. */
function mixedNumber(whole: MathJson, fraction: MathJson | undefined): string | null {
  const [sign, n] = Array.isArray(whole) && whole[0] === 'Negate' ? ['−', whole[1] as MathJson] : ['', whole];
  if (!Array.isArray(fraction) || fraction[0] !== 'Divide') return null;
  const [, p, q] = fraction as readonly MathJson[];
  const isWhole = (j: MathJson | undefined): j is number => typeof j === 'number' && Number.isInteger(j) && j > 0;
  return isWhole(n) && isWhole(p) && isWhole(q) && p < q ? `${sign}${n} ${p}/${q}` : null;
}

export function fromMathJson(json: MathJson, options: ConversionOptions = {}): Expr {
  const variables = new Set(options.variables ?? ['x']);
  const go = (j: MathJson): Expr => {
    if (typeof j === 'number') return numberFrom(j);
    if (typeof j === 'string') return symbol(j);
    if (!Array.isArray(j)) {
      const o = j as { num?: string; sym?: string; fn?: readonly MathJson[] };
      if (o.num !== undefined) return numberFrom(o.num);
      if (o.sym !== undefined) return symbol(o.sym);
      // The parser writes an error this way, with its position in the source.
      if (o.fn !== undefined) return go(o.fn);
      throw new ConversionError('not-an-expression', JSON.stringify(j));
    }
    const [head, ...args] = j as readonly MathJson[];
    if (typeof head !== 'string') throw new ConversionError('not-an-expression', JSON.stringify(j));
    const arg = (i: number): Expr => {
      const a = args[i];
      if (a === undefined) throw new ConversionError('syntax', `${head} is missing an argument`);
      return go(a);
    };
    switch (head) {
      case 'Error':
        throw new ConversionError('syntax', JSON.stringify(args));
      case 'Delimiter':
      case 'Parentheses':
        if (args.length !== 1) throw new ConversionError('syntax', 'delimiter');
        return arg(0);
      case 'Sequence':
        if (args.length === 0) throw new ConversionError('empty', '');
        if (args.length !== 1) throw new ConversionError('syntax', 'sequence');
        return arg(0);
      case 'Add':
        return add(...args.map(go));
      case 'Subtract':
        return args.length === 1 ? neg(arg(0)) : sub(arg(0), add(...args.slice(1).map(go)));
      case 'Negate':
        return neg(arg(0));
      case 'InvisibleOperator':
        args.forEach((a, i) => {
          const mixed = mixedNumber(a, args[i + 1]);
          if (mixed) throw new ConversionError('mixed-number', mixed);
        });
        return mul(...args.map(go));
      case 'Multiply':
        return mul(...args.map(go));
      case 'Divide':
        return div(arg(0), arg(1));
      case 'Rational':
        return div(arg(0), arg(1));
      case 'Power':
        return pow(arg(0), arg(1));
      case 'Square':
        return pow(arg(0), ratNum(rat(2)));
      case 'Sqrt':
        return sqrt(arg(0));
      case 'Root':
        return pow(arg(0), div(ratNum(rat(1)), arg(1)));
      case 'Log':
        // In Danish school and engineering notation, log is the base-10 logarithm.
        if (args.length === 2) return div(fn('ln', arg(0)), fn('ln', arg(1)));
        return fn('log10', arg(0));
      case 'Lb':
        return div(fn('ln', arg(0)), fn('ln', ratNum(rat(2))));
      case 'Lg':
        return fn('log10', arg(0));
      case 'Cot':
        return div(fn('cos', arg(0)), fn('sin', arg(0)));
      case 'Sec':
        return div(ratNum(rat(1)), fn('cos', arg(0)));
      case 'Csc':
        return div(ratNum(rat(1)), fn('sin', arg(0)));
      case 'Factorial':
        return factorial(arg(0));
      case 'Conjugate':
        // Every supported function is real on the real axis, so conjugation replaces i by −i.
        if (options.complex) return conjugate(arg(0));
        throw new ConversionError('unsupported-function', head);
      case 'Equal':
        throw new ConversionError('not-an-expression', 'equation');
      case 'Measurement':
      case 'MinusPlus':
        throw new ConversionError('plus-minus', head);
      default: {
        const f = FUNCTION_MAP[head];
        if (f) {
          if (args.length !== 1) throw new ConversionError('syntax', head);
          return fn(f, arg(0));
        }
        // C(x + 1) looks like a function call, but C is a number here.
        if (variables.has(head) && args.length === 1) return mul(sym(head), arg(0));
        throw new ConversionError('unsupported-function', head);
      }
    }
  };
  const symbol = (name: string): Expr => {
    switch (name) {
      case 'Pi':
        return constant('pi');
      case 'ExponentialE':
      case 'e':
        return constant('e');
      case 'ImaginaryUnit':
      case 'i':
        if (options.complex) return constant('i');
        throw new ConversionError('unknown-symbol', 'i');
      case 'Nothing':
        throw new ConversionError('empty', '');
      case 'PositiveInfinity':
        throw new ConversionError('unknown-symbol', '∞');
    }
    if (variables.has(name)) return sym(name);
    // A function without anything to work on, such as a lone sin.
    if (name in FUNCTION_MAP) throw new ConversionError('syntax', name);
    throw new ConversionError('unknown-symbol', name);
  };
  return go(json);
}

/**
 * MathLive writes what follows an upright e inside the same `\mathrm`, e.g.
 * `\mathrm{e^{x}\left(x+1\right)}`. Read that as e followed by the rest, or the
 * whole group looks like the name of one symbol.
 */
function closeUprightE(latex: string): string {
  const open = '\\mathrm{e';
  let out = '';
  let from = 0;
  for (let at = latex.indexOf(open); at >= 0; at = latex.indexOf(open, from)) {
    const rest = at + open.length;
    let end = rest;
    for (let depth = 1; end < latex.length; end++) {
      if (latex[end] === '\\') end++;
      else if (latex[end] === '{') depth++;
      else if (latex[end] === '}' && --depth === 0) break;
    }
    out += `${latex.slice(from, at)}${open}}${closeUprightE(latex.slice(rest, end))}`;
    // Keep a following letter apart from a command that ended the group: \pi x.
    if (/\\[a-zA-Z]+$/.test(latex.slice(rest, end))) out += ' ';
    from = end + 1;
  }
  return out + latex.slice(from);
}

/**
 * Normalise LaTeX before parsing: Danish decimal commas (`0{,}5`, `0,5`) become
 * points, and spacing commands and stray `\left.`/`\right.` are removed.
 */
export function preprocessLatex(latex: string): string {
  return closeUprightE(latex)
    // Spacing carries no meaning, also not in 10\,000. A blank keeps \cdot\,x apart.
    .replace(/\\[,:;!]|\\q?quad(?![a-zA-Z])|\\(?= )/g, ' ')
    .replace(/(\d)\{,\}(\d)/g, '$1.$2')
    .replace(/(\d),(\d)/g, '$1.$2')
    // In 2e-1 the e is Euler's number. The parser would read 2·10⁻¹.
    .replace(/(\d)\s*e(?=\s*[-+]?\s*\d)/g, '$1\\mathrm{e}')
    .replace(/\\left\.|\\right\./g, '')
    .replace(/\\placeholder\{\}/g, '')
    .trim();
}

/**
 * Split an equation like `f'(x) = 2x` or `y = 3x - 2` into the side the learner
 * wrote as their answer. Returns the right-hand side when the left-hand side is a
 * function name or `y`, otherwise null.
 */
export function answerSideOfEquation(json: MathJson): MathJson | null {
  if (!Array.isArray(json) || json[0] !== 'Equal' || json.length !== 3) return null;
  const lhs = json[1] as MathJson;
  const rhs = json[2] as MathJson;
  const isName = (node: MathJson): boolean => typeof node === 'string' && /^[fghF]$/.test(node);
  if (lhs === 'y' || isName(lhs)) return rhs;
  if (!Array.isArray(lhs)) return null;
  const [op, name, arg] = lhs;
  if (op === 'Prime' && lhs.length === 2 && isName(name)) return rhs;
  if (lhs.length !== 3) return null;
  // Match a whole label, never a subexpression such as the y in x + y = 2.
  if (op === 'InvisibleOperator' && isName(name) && Array.isArray(arg) && arg.length === 2 && arg[0] === 'Delimiter' && arg[1] === 'x') return rhs;
  if (op === 'Apply' && arg === 'x' && Array.isArray(name) && name[0] === 'Derivative' && isName(name[1]) && name[2] === 1) return rhs;
  return null;
}
