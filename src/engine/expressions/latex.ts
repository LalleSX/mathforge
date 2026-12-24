import type { Expr } from './expr.ts';
import { freeSymbols } from './expr.ts';
import { isNegative, neg as ratNeg, toNumber, rat } from './rational.ts';
import type { Rational } from './rational.ts';

export interface LatexOptions {
  /** Decimal separator for approximate numbers. Danish texts use ','. */
  decimalSeparator?: '.' | ',';
}

const FN_LATEX: Record<string, string> = {
  sin: '\\sin',
  cos: '\\cos',
  tan: '\\tan',
  ln: '\\ln',
  log10: '\\log',
  arcsin: '\\arcsin',
  arccos: '\\arccos',
  arctan: '\\arctan',
};

function formatDecimal(v: Rational, sep: string): string {
  const s = String(Number(toNumber(v).toPrecision(12)));
  return sep === ',' ? s.replace('.', '{,}') : s;
}

function numLatex(v: Rational, approx: boolean | undefined, sep: string): string {
  if (approx && v.d !== 1n) return formatDecimal(v, sep);
  if (v.d === 1n) return v.n.toString();
  const sign = v.n < 0n ? '-' : '';
  const n = v.n < 0n ? -v.n : v.n;
  return `${sign}\\frac{${n}}{${v.d}}`;
}

/** Split a term into its sign and absolute value for printing inside a sum. */
function splitSign(e: Expr): { negative: boolean; abs: Expr } {
  if (e.kind === 'num' && isNegative(e.value)) return { negative: true, abs: { ...e, value: ratNeg(e.value) } };
  if (e.kind === 'mul' && e.factors.length > 0) {
    const first = e.factors[0]!;
    if (first.kind === 'num' && isNegative(first.value)) {
      const v = ratNeg(first.value);
      const rest = e.factors.slice(1);
      const factors = v.n === 1n && v.d === 1n && rest.length > 0 ? rest : [{ ...first, value: v }, ...rest];
      return { negative: true, abs: factors.length === 1 ? factors[0]! : { kind: 'mul', factors } };
    }
  }
  return { negative: false, abs: e };
}

function wrap(s: string): string {
  return s.includes('\\frac') ? `\\left(${s}\\right)` : `(${s})`;
}

/** The argument of a named function. An absolute value brings its own delimiters: ln|x| and not ln(|x|). */
function wrapArgument(arg: Expr, options: LatexOptions): string {
  if (arg.kind !== 'fn' || arg.name !== 'abs') return wrap(toLatex(arg, options));
  const s = toLatex(arg.arg, options);
  // Bars that do not stretch are ordinary symbols, so a sign or a function name after one would be spaced wrongly.
  return /^[\w(]/.test(s) && !s.includes('\\frac') ? `|${s}|` : `\\left|${s}\\right|`;
}

export function toLatex(e: Expr, options: LatexOptions = {}): string {
  const sep = options.decimalSeparator ?? '.';
  const L = (n: Expr): string => toLatex(n, options);

  switch (e.kind) {
    case 'num':
      return numLatex(e.value, e.approx, sep);
    case 'const':
      return e.name === 'pi' ? '\\pi' : `\\mathrm{${e.name}}`;
    case 'sym':
      // C_1 prints with a subscript; other long names are set as one word.
      return /^[a-zA-Z]_\w$/.test(e.name) ? `${e.name[0]}_{${e.name[2]}}` : e.name.length > 1 ? `\\mathit{${e.name}}` : e.name;
    case 'add': {
      let out = '';
      e.terms.forEach((t, i) => {
        const { negative, abs } = splitSign(t);
        const text = L(abs);
        // x − (−2), never x − −2.
        const body = abs.kind === 'add' || (i > 0 && text.startsWith('-')) ? wrap(text) : text;
        if (i === 0) out += negative ? `-${body}` : body;
        else out += negative ? ` - ${body}` : ` + ${body}`;
      });
      return out;
    }
    case 'mul':
      return mulLatex(e.factors, options);
    case 'pow':
      return powLatex(e.base, e.exp, options);
    case 'fn': {
      if (e.name === 'exp') return e.arg.kind === 'num' && e.arg.value.n === 1n && e.arg.value.d === 1n ? '\\mathrm{e}' : `\\mathrm{e}^{${L(e.arg)}}`;
      if (e.name === 'abs') return `\\left|${L(e.arg)}\\right|`;
      return `${FN_LATEX[e.name]}${wrapArgument(e.arg, options)}`;
    }
  }
}

function needsParensInProduct(f: Expr): boolean {
  if (f.kind === 'add') return true;
  if (f.kind === 'num' && isNegative(f.value)) return true;
  return false;
}

const isSquareRootOfNumber = (e: Expr): boolean => e.kind === 'pow' && e.base.kind === 'num' && e.exp.kind === 'num' && e.exp.value.n === 1n && e.exp.value.d === 2n;

function mulLatex(factors: readonly Expr[], options: LatexOptions): string {
  const L = (n: Expr): string => toLatex(n, options);
  // Leading sign.
  let coeff: Rational = rat(1);
  const numer: Expr[] = [];
  const denom: Expr[] = [];
  let folded = false;
  for (const f of factors) {
    if (f.kind === 'num' && !f.approx && !folded) {
      folded = true;
      coeff = rat(coeff.n * f.value.n, coeff.d * f.value.d);
    } else if (f.kind === 'pow' && f.exp.kind === 'num' && isNegative(f.exp.value)) {
      const e = ratNeg(f.exp.value);
      denom.push(e.n === 1n && e.d === 1n ? f.base : { kind: 'pow', base: f.base, exp: { kind: 'num', value: e } });
    } else {
      numer.push(f);
    }
  }
  const sign = coeff.n < 0n ? '-' : '';
  const cn = coeff.n < 0n ? -coeff.n : coeff.n;
  const cd = coeff.d;

  const join = (fs: Expr[], leadingNumber: bigint | null): string => {
    const parts: string[] = [];
    if (leadingNumber !== null && (leadingNumber !== 1n || fs.length === 0)) parts.push(leadingNumber.toString());
    fs.forEach((f, i) => {
      const s = needsParensInProduct(f) ? wrap(L(f)) : L(f);
      const prev = parts[parts.length - 1];
      // Use an explicit dot where juxtaposition would merge digits or symbols, or read ambiguously.
      const afterSecondNumber = parts.length > 1 && fs[i - 1]?.kind === 'num';
      // A space is enough after a command: \pi t.
      const afterCommand = prev !== undefined && /\\[a-zA-Z]+$/.test(prev) && /^[a-zA-Z]/.test(s);
      if (afterCommand) parts.push(' ');
      else if (prev !== undefined && (afterSecondNumber || /^[\d-]/.test(s) || (/\d$/.test(prev) && /^\\frac/.test(s)) || (/[a-zA-Z]$/.test(prev) && /^[a-zA-Z]/.test(s)))) parts.push('\\cdot ');
      parts.push(s);
    });
    return parts.join('');
  };

  if (denom.length === 0 && cd === 1n) {
    if (numer.length === 0) return `${sign}${cn}`;
    return sign + join(numer, cn);
  }
  if (denom.every((f) => f.kind === 'const') && numer.length > 0 && numer.every((f) => f.kind !== 'add')) {
    // c/d · stuff → \frac{c}{d} stuff  (reads better than \frac{c·stuff}{d} for long factors), also with π in d
    const isSymbolTimesConstants = numer.every((f) => f.kind === 'sym' || (f.kind === 'const' && f.name !== 'i')) && numer.filter((f) => f.kind === 'sym').length <= 1;
    const short = isSymbolTimesConstants || (numer.length === 1 && isSquareRootOfNumber(numer[0]!)) || (denom.length > 0 && numer.every((f) => freeSymbols(f).size === 0));
    if (!short) return `${sign}\\frac{${cn}}{${join(denom, cd === 1n ? null : cd)}}${join(numer, null)}`;
  }
  // A lone sum in a numerator needs no parentheses: \frac{a + b}{c}.
  const top = numer.length === 1 && numer[0]!.kind === 'add' && cn === 1n ? L(numer[0]!) : join(numer, cn);
  const bottom = denom.length === 1 && denom[0]!.kind === 'add' && cd === 1n ? L(denom[0]!) : join(denom, cd === 1n ? null : cd) || '1';
  return `${sign}\\frac{${top || '1'}}{${bottom}}`;
}

function powLatex(base: Expr, exp: Expr, options: LatexOptions): string {
  const L = (n: Expr): string => toLatex(n, options);
  if (exp.kind === 'num' && !exp.approx) {
    const v = exp.value;
    if (isNegative(v)) {
      const pos = ratNeg(v);
      const inner = pos.n === 1n && pos.d === 1n ? base : ({ kind: 'pow', base, exp: { kind: 'num', value: pos } } as Expr);
      return `\\frac{1}{${L(inner)}}`;
    }
    if (v.n === 1n && v.d === 2n) return `\\sqrt{${L(base)}}`;
    if (v.n === 1n && v.d > 2n) return `\\sqrt[${v.d}]{${L(base)}}`;
    // Trig powers in the conventional form sin^2(x).
    if (base.kind === 'fn' && v.d === 1n && v.n > 1n && base.name !== 'exp' && base.name !== 'abs') {
      const name = FN_LATEX[base.name];
      if (name) return `${name}^{${v.n}}${wrapArgument(base.arg, options)}`;
    }
  }
  let b = L(base);
  const simpleBase =
    base.kind === 'sym' || base.kind === 'const' || (base.kind === 'num' && !isNegative(base.value) && base.value.d === 1n) || base.kind === 'fn' && base.name === 'abs';
  if (!simpleBase) b = wrap(b);
  return `${b}^{${L(exp)}}`;
}
