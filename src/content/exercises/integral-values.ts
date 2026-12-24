/**
 * The calculation of a definite integral as it is written on paper: numbers
 * inserted in the antiderivative, the value at each limit, and the difference.
 */
import { exactValue } from '@/engine/calculus/exactValue.ts';
import { mapParts, startsWithMinus, termsOf, withoutBars } from '@/engine/calculus/integrandForms.ts';
import { evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { dependsOn, isZeroExpr, neg, num, sub, substitute, sym } from '@/engine/expressions/expr.ts';
import * as Q from '@/engine/expressions/rational.ts';
import type { SolutionStep } from '@/engine/generation/types.ts';
import { L } from './build.ts';
import { W } from './derivative-text.ts';

const t = String.raw;

// ---------- Notation ----------

/** Parentheses and bars that grow with a fraction inside them. */
export const tall = (latex: string): string => latex.replace(/(?<!\\left)\(([^()]*\\frac[^()]*)\)/g, t`\left($1\right)`).replace(/(?<!\\left|\\right)\|([^|]*\\frac[^|]*)\|/g, t`\left|$1\right|`);

/** The name of a function at a number: F(2) or F(π/2). */
export const at = (name: string, x0: Expr): string => tall(`${name}(${L(x0)})`);

/** A limit is set in small type, so its fractions are written on one line. */
const limit = (e: Expr): string => L(e).replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2');

/** ∫ f dx from a to b. */
export const integralFrom = (a: Expr, b: Expr, f: string, variable = 'x'): string => t`\int_{${limit(a)}}^{${limit(b)}} ${f}\,\mathrm{d}${variable}`;

/** The antiderivative with its limits: [F(x)] from a to b. */
export const bracket = (F: Expr, a: Expr, b: Expr): string => t`\left[${L(F)}\right]_{${limit(a)}}^{${limit(b)}}`;

const plain = (latex: string): string => latex.replaceAll(/\\cdot |\\left|\\right|\s/g, '');

/** An equal-sign chain without members that only differ from the next one in how they are set, as 2·e and 2e do. */
export const equalities = (...members: readonly string[]): string => members.filter((m, i) => i === members.length - 1 || plain(m) !== plain(members[i + 1]!)).join(' = ');

const rounded = (x: number): number => Number(x.toFixed(2));
const isRounded = (x: number): boolean => Math.abs(x - rounded(x)) > 1e-9;

/** A number with at most two decimals. */
export const decimals = (x: number): string => String(rounded(x)).replace('.', '{,}');

/** "2,5" when that is the exact value, and otherwise "ca. 2,72". */
export const about = (x: number): string => `${isRounded(x) ? 'ca. ' : ''}$${decimals(x)}$`;

/** A chain that ends with an exact value, followed by the decimal number it is close to. */
export const withDecimal = (latex: string, x: number): string => (isRounded(x) ? t`${latex} \approx ${decimals(x)}` : latex);

// ---------- Numbers in place of the variable ----------

const TOKEN = /\\[a-zA-Z]+|\\.|./gs;
/** What a number in front is multiplied by: a function, a root, a fraction or a parenthesis. */
const FACTOR = /^(?:\\(?:a?r?c?(?:sin|cos|tan)|ln|sqrt|mathrm|frac|left|pi)|\(|[a-z])$/;

/** The index just after the group {…} that starts at `start`. */
function afterGroup(tokens: readonly string[], start: number): number {
  let depth = 0;
  for (let i = start; i < tokens.length; i++) {
    if (tokens[i] === '{') depth++;
    if (tokens[i] === '}') depth--;
    if (depth === 0) return i + 1;
  }
  return tokens.length;
}

/**
 * A formula with numbers in place of its variables: 2x³ becomes 2·3³ and x²
 * becomes (−1)². Working on the formula and not on the expression keeps the
 * calculation as it is to be done, with a dot where numbers would run together.
 */
function inserted(latex: string, values: ReadonlyMap<string, string>): string {
  const tokens = latex.match(TOKEN) ?? [];
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const value = values.get(tokens[i]!);
    if (value === undefined) {
      out += tokens[i]!;
      continue;
    }
    const before = out.trimEnd();
    const raised = tokens[i + 1] === '^';
    const end = raised ? afterGroup(tokens, i + 2) : i + 1;
    const isFactor = /(?:[\d})]|\\pi)$/.test(before);
    const isFollowed = FACTOR.test(tokens[end] ?? '');
    const isSum = / [+-] /.test(value);
    const parenthesised = raised ? !/^(?:\d+|\\pi|\\mathrm\{e\})$/.test(value) : (value.startsWith('-') && (isFactor || /[+-]$/.test(before))) || (isSum && (isFactor || isFollowed));
    out += `${isFactor ? t`\cdot ` : ''}${parenthesised ? `(${value})` : value}${tokens.slice(i + 1, end).join('')}${isFollowed ? t`\cdot ` : ''}`;
    i = end - 1;
  }
  return tall(out);
}

export const valueAt = (e: Expr, x0: Expr, variable = 'x'): Expr => exactValue(substitute(e, variable, x0));

type Choice = (part: Expr, whole: Expr) => boolean;

/** What is inside a function, a power or the parentheses of a product. */
const isInside: Choice = (part, whole) => whole.kind === 'pow' || whole.kind === 'fn' || (whole.kind === 'mul' && part.kind === 'add');
/** The functions themselves, and roots such as x^(3/2). */
const isFunction: Choice = (part, whole) => part.kind === 'fn' || (part.kind === 'pow' && !(part.exp.kind === 'num' && Q.isInteger(part.exp.value))) || isInside(part, whole);

const HIDDEN = 'uvwpqrabcd';

/** The formula with x₀ inserted, and with the parts that are chosen replaced by their values. */
function withValues(F: Expr, x0: Expr, variable: string, isChosen: Choice): string {
  const values = new Map([[variable, L(x0)]]);
  const replace = (part: Expr, whole: Expr): Expr => {
    if (part.kind === 'sym' || !dependsOn(part, variable)) return part;
    const name = HIDDEN[values.size - 1];
    if (!isChosen(part, whole) || !name) return mapParts(part, (inner) => replace(inner, part));
    values.set(name, L(valueAt(part, x0, variable)));
    return sym(name);
  };
  // A value stands behind the coefficient, as the function did: 2/3 · 27.
  const formula = L(replace(F, num(0))).replace(new RegExp(t`\\frac\{(\d*)([${HIDDEN}])\}\{(\d+)\}`, 'g'), (_, over: string, name: string, under: string) => t`\frac{${over || 1}}{${under}}${name}`);
  return inserted(formula, values);
}

/** The values of the terms as a sum. A term that is 0 keeps its sign: 3 − 0. */
function sumOfValues(F: Expr, x0: Expr, variable: string): string {
  return termsOf(F).reduce((sum, term, i) => {
    const value = valueAt(term, x0, variable);
    const isMinus = isZeroExpr(value) ? i > 0 && startsWithMinus(term) : value.kind !== 'add' && startsWithMinus(value);
    const size = L(isMinus ? exactValue(neg(value)) : value);
    return i === 0 ? `${isMinus ? '-' : ''}${size}` : `${sum} ${isMinus ? '-' : '+'} ${size}`;
  }, '');
}

/**
 * F(x₀) step by step, without the name: the number inserted, what is inside
 * functions and parentheses worked out, the functions replaced by their
 * values, the value of each term, and the sum.
 */
export function valueSteps(F: Expr, x0: Expr, variable = 'x'): string[] {
  const total = valueAt(F, x0, variable);
  const values = termsOf(F).map((term) => valueAt(term, x0, variable));
  const [first, inner, functions] = [() => false, isInside, isFunction].map((isChosen) => withValues(F, x0, variable, isChosen)) as [string, string, string];
  // Adding zeros is not worth a member when the one before shows them, and neither are the terms of the sum in another order.
  const isRepeated = (values.some(isZeroExpr) && (functions !== inner || isZeroExpr(total))) || values.map(L).sort().join() === termsOf(total).map(L).sort().join();
  // e^(−0) is only a way to e^0.
  return [...[first, inner, functions].filter((s) => !s.includes('{-0}')), ...(isRepeated ? [] : [sumOfValues(F, x0, variable)]), L(total)];
}

// ---------- Between the limits ----------

/** F with ln u in place of ln|u|, when u is positive at the limits. */
export function atLimits(F: Expr, limits: readonly Expr[], variable = 'x'): Expr {
  const open = withoutBars(F);
  return limits.every((x0) => Number.isFinite(evaluate(substitute(open, variable, x0), {}))) ? open : F;
}

/** F(b) − F(a) in numbers, and the result. */
export function difference(F: Expr, a: Expr, b: Expr, variable = 'x'): string[] {
  const [low, high] = [valueAt(F, a, variable), valueAt(F, b, variable)];
  return [`${L(high)} - ${W(low)}`, L(exactValue(sub(high, low)))];
}

/** The integral of a function with the antiderivative F on one line: [F(x)] from a to b, the difference and the value. */
export const evaluated = (F: Expr, a: Expr, b: Expr, variable = 'x'): string[] => [bracket(F, a, b), ...difference(F, a, b, variable)];

/** The last steps of a definite integral with the antiderivative F, for the answer `name`. */
export function limitSteps(F: Expr, a: Expr, b: Expr, { variable = 'x', name = 'I' } = {}): SolutionStep[] {
  const line = (x0: Expr): string => `${at('F', x0)} &= ${equalities(...valueSteps(F, x0, variable))}`;
  return [
    { title: 'Indsæt grænserne', latex: t`\begin{aligned} ${line(b)} \\ ${line(a)} \end{aligned}` },
    { title: 'Øvre minus nedre grænse', latex: `${name} = ${equalities(bracket(F, a, b), `${at('F', b)} - ${at('F', a)}`, ...difference(F, a, b, variable))}` },
  ];
}
