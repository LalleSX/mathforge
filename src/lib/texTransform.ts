import { texNumber } from './texNumber.ts';

/** The parameters of y = a·f(b(x − c)) + d. */
export interface Transformation {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

/** What stands in the place of x in a function that is to be transformed. */
export const SLOT = 'ξ';

type Write = (size: number) => string;

const plus = (term: number, write: Write): string => (term === 0 ? '' : ` ${term < 0 ? '-' : '+'} ${write(Math.abs(term))}`);

/** Whether a sum or a sign stands outside all brackets, so a factor needs a bracket around it. */
function isSum(latex: string): boolean {
  let rest = latex;
  for (let previous = ''; rest !== previous; ) {
    previous = rest;
    rest = rest.replace(/\{[^{}]*\}|\([^()]*\)|\\left\|[^|]*\\right\|/g, '');
  }
  return /[+-]/.test(rest);
}

function times(factor: number, latex: string, write: Write): string {
  const body = isSum(latex) ? `(${latex})` : latex;
  if (factor === 1) return latex;
  if (factor === -1) return `-${body}`;
  // Two numbers side by side would read as one. A number may be wrapped in a colour.
  const dot = /^(\\htmlClass\{[^}]*\}\{)?(\d|\\frac)/.test(body) ? ' \\cdot ' : '';
  return `${factor < 0 ? '-' : ''}${write(Math.abs(factor))}${dot}${body}`;
}

/**
 * a·f(b(x − c)) + d in LaTeX without factors of 1, terms of 0 and double signs.
 * `f` is the LaTeX of f(ξ), and `write` prints the size of a parameter.
 */
export function texTransform(f: string, { a, b, c, d }: Transformation, write: Write = texNumber): string {
  if (a === 0) return d < 0 ? `-${write(-d)}` : write(d);
  const inner = b === 0 ? '0' : times(b, `x${plus(-c, write)}`, write);
  const body = f.replaceAll(SLOT, (_, at: number) => {
    const before = f.slice(0, at);
    // Directly after \pi, x would give the unknown command \pix. toLatex writes a dot there.
    if (inner === 'x') return /\\[a-z]+$/i.test(before) ? '\\cdot x' : 'x';
    const enclosed = /(^|[({|])$/.test(before) && /^($|[)}]|\\right)/.test(f.slice(at + SLOT.length));
    // 0² needs no bracket, but 2(0) does.
    const alone = inner === '0' && /(^|[\s({|+-])$/.test(before);
    return enclosed || alone ? inner : `(${inner})`;
  });
  return times(a, body, write) + plus(d, write);
}
