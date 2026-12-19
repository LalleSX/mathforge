import type { Expr } from './expr.ts';
import { add, constant, div, fn, mul, neg, numberLiteral, pow, ratNum, sqrt, sub, sym } from './expr.ts';
import { rat } from './rational.ts';

/**
 * Conversion from (non-canonical) MathJSON, as produced by the CortexJS Compute
 * Engine's LaTeX parser, to the engine's expression tree. Only the subset the
 * engine can reason about is accepted; everything else becomes a typed error
 * so the UI can say *what* is unsupported instead of guessing.
 */
export type MathJson = number | string | { num: string } | { sym: string } | { str: string } | readonly MathJson[];

export type ConversionErrorCode =
  | 'syntax'
  | 'unsupported-function'
  | 'unknown-symbol'
  | 'not-an-expression'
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

export function fromMathJson(json: MathJson, options: ConversionOptions = {}): Expr {
  const variables = new Set(options.variables ?? ['x']);
  const go = (j: MathJson): Expr => {
    if (typeof j === 'number') return numberFrom(j);
    if (typeof j === 'string') return symbol(j);
    if (!Array.isArray(j)) {
      const o = j as Record<string, string>;
      if ('num' in o) return numberFrom(o.num!);
      if ('sym' in o) return symbol(o.sym!);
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
      case 'Multiply':
      case 'InvisibleOperator':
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
      case 'Equal':
        throw new ConversionError('not-an-expression', 'equation');
      default: {
        const f = FUNCTION_MAP[head];
        if (f) {
          if (args.length !== 1) throw new ConversionError('syntax', head);
          return fn(f, arg(0));
        }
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
      case 'Nothing':
        throw new ConversionError('empty', '');
    }
    if (variables.has(name)) return sym(name);
    throw new ConversionError('unknown-symbol', name);
  };
  return go(json);
}

/**
 * Normalise LaTeX produced by MathLive before parsing: Danish decimal commas
 * (`0{,}5`, `0,5`) become points, and stray `\left.`/`\right.` are removed.
 */
export function preprocessLatex(latex: string): string {
  return latex
    .replace(/(\d)\{,\}(\d)/g, '$1.$2')
    .replace(/(\d),(\d)/g, '$1.$2')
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
