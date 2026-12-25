/**
 * Symbolic zero-testing by normal forms.
 *
 * An expression is mapped to a rational function N/D whose numerator and
 * denominator are polynomials over ℚ in "atoms": the variable, π, prime radicals,
 * exponentials of monomials, logarithms, sine/cosine of a canonical base angle,
 * absolute values and opaque roots of non-monomial bases. Rewrites are only the
 * identities that hold on the common real domain of both sides:
 *
 *   e^(a+b) = e^a e^b,   a^b = e^(b ln a) (a > 0),   ln(c·u) = ln c + ln u (c > 0),
 *   sin/cos of sums and integer multiples,   sin² + cos² = 1,   |u|² = u²,
 *   tan = sin/cos,   (u^(p/q))^k with integer k,   √(prime) arithmetic.
 *
 * `isIdenticallyZero` answers `zero` only with a symbolic proof. `unknown` means
 * "no proof found" — the normal form is not complete for every class of
 * expression, so callers must look for numerical counterexamples before calling
 * an answer wrong.
 */
import type { Expr } from '../expressions/expr.ts';
import type { Rational } from '../expressions/rational.ts';
import {
  ONE,
  ZERO,
  add as radd,
  canExpandPower,
  compare,
  factorInteger,
  floor,
  isInteger,
  isOne,
  isNegative,
  isZero,
  mul as rmul,
  neg as rneg,
  powInt,
  rat,
  ratGcd,
  ratToString,
  sub as rsub,
  div as rdiv,
} from '../expressions/rational.ts';

export class NormalizationError extends Error {
  constructor(
    message: string,
    readonly reason: 'limit' | 'undefined' | 'unsupported',
  ) {
    super(message);
    this.name = 'NormalizationError';
  }
}

const MAX_TERMS = 4000;
const MAX_INT_POWER = 40;
const MAX_TRIG_MULTIPLE = 12;

function boundedPower(base: Rational, exponent: bigint): Rational {
  if (!canExpandPower(base, exponent)) throw new NormalizationError('Coefficient too large', 'limit');
  return powInt(base, exponent);
}

// ---------- Monomials and polynomials ----------

/** Sorted list of [atomKey, exponent]; exponents are non-zero rationals. */
type Monomial = ReadonlyArray<readonly [string, Rational]>;

interface Term {
  readonly mono: Monomial;
  readonly coeff: Rational;
}

/** Polynomial: monomial key → term. Immutable by convention. */
type Poly = ReadonlyMap<string, Term>;

interface Form {
  readonly num: Poly;
  readonly den: Poly;
}

/** Function atoms are bracketed, or (sin x)² and sin(x²) would share the key `sin:1*x^2`. */
const atomKey = (atom: string): string => (atom.includes(':') ? `[${atom}]` : atom);
const monoKey = (m: Monomial): string => m.map(([a, e]) => (e.n === 1n && e.d === 1n ? atomKey(a) : `${atomKey(a)}^${ratToString(e)}`)).join('·');

/** Leave out factors with exponent 0. The monomial itself when there are none, which is nearly always. */
const withoutZeros = (m: Monomial): Monomial => (m.some(([, e]) => isZero(e)) ? m.filter(([, e]) => !isZero(e)) : m);

/** Both lists are sorted, so one pass merges them. This is the innermost loop of every proof. */
function monoMul(a: Monomial, b: Monomial): Monomial {
  if (b.length === 0) return withoutZeros(a);
  if (a.length === 0) return withoutZeros(b);
  const out: Array<readonly [string, Rational]> = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const x = a[i];
    const y = b[j];
    if (x && y && x[0] === y[0]) {
      const e = radd(x[1], y[1]);
      if (!isZero(e)) out.push([x[0], e]);
      i++;
      j++;
    } else if (x && (!y || x[0] < y[0])) {
      if (!isZero(x[1])) out.push(x);
      i++;
    } else if (y) {
      if (!isZero(y[1])) out.push(y);
      j++;
    }
  }
  return out;
}

const monoPow = (a: Monomial, r: Rational): Monomial => (isZero(r) ? [] : a.map(([k, e]) => [k, rmul(e, r)] as const));

const EMPTY: Poly = new Map();
const constPoly = (c: Rational): Poly => (isZero(c) ? EMPTY : new Map([['', { mono: [], coeff: c }]]));
const ONE_POLY = constPoly(ONE);
const monoPoly = (mono: Monomial, coeff: Rational = ONE): Poly => (isZero(coeff) ? EMPTY : new Map([[monoKey(mono), { mono, coeff }]]));

function addTerm(map: Map<string, Term>, mono: Monomial, coeff: Rational): void {
  if (isZero(coeff)) return;
  const key = monoKey(mono);
  const prev = map.get(key);
  const c = prev ? radd(prev.coeff, coeff) : coeff;
  if (isZero(c)) map.delete(key);
  else map.set(key, { mono, coeff: c });
}

function polyAdd(a: Poly, b: Poly): Poly {
  const out = new Map(a);
  for (const t of b.values()) addTerm(out, t.mono, t.coeff);
  return out;
}

function polyScale(a: Poly, c: Rational, m: Monomial = []): Poly {
  const out = new Map<string, Term>();
  for (const t of a.values()) addTerm(out, monoMul(t.mono, m), rmul(t.coeff, c));
  return out;
}

const polyNeg = (a: Poly): Poly => polyScale(a, rat(-1));

const hasZeroExponent = (a: Poly): boolean => {
  for (const t of a.values()) if (t.mono.some(([, e]) => isZero(e))) return true;
  return false;
};

/** Most denominators are 1, and multiplying by 1 needs no new polynomial. */
function isOnePoly(a: Poly): boolean {
  const t = singleTerm(a);
  return t !== null && t.mono.length === 0 && isOne(t.coeff);
}

function polyMul(a: Poly, b: Poly): Poly {
  if (a.size * b.size > MAX_TERMS * 4) throw new NormalizationError('Polynomial product too large', 'limit');
  if (isOnePoly(a) && !hasZeroExponent(b)) return normalizeRadicals(b);
  if (isOnePoly(b) && !hasZeroExponent(a)) return normalizeRadicals(a);
  const out = new Map<string, Term>();
  for (const s of a.values()) for (const t of b.values()) addTerm(out, monoMul(s.mono, t.mono), rmul(s.coeff, t.coeff));
  if (out.size > MAX_TERMS) throw new NormalizationError('Polynomial too large', 'limit');
  return normalizeRadicals(out);
}

function polyPowInt(a: Poly, k: number): Poly {
  if (k > MAX_INT_POWER) throw new NormalizationError('Exponent too large to expand', 'limit');
  let result = ONE_POLY;
  let base = a;
  let n = k;
  while (n > 0) {
    if (n & 1) result = polyMul(result, base);
    n >>= 1;
    if (n > 0) base = polyMul(base, base);
  }
  return result;
}

const isZeroPoly = (a: Poly): boolean => a.size === 0;

function polyKey(a: Poly): string {
  return [...a.entries()]
    .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
    .map(([k, t]) => `${ratToString(t.coeff)}*${k}`)
    .join('+');
}

function singleTerm(a: Poly): Term | null {
  if (a.size !== 1) return null;
  return a.values().next().value ?? null;
}

/** The term with the greatest monomial key; used to fix a canonical scaling. */
function leadingTerm(a: Poly): Term {
  let best: [string, Term] | null = null;
  for (const entry of a.entries()) if (best === null || entry[0] > best[0]) best = entry;
  if (!best) throw new Error('leadingTerm of zero polynomial');
  return best[1];
}

/** Rational content: gcd of coefficients, signed so the leading coefficient becomes positive. */
function content(a: Poly): Rational {
  let g: Rational = ZERO;
  for (const t of a.values()) g = isZero(g) ? (isNegative(t.coeff) ? rneg(t.coeff) : t.coeff) : ratGcd(g, t.coeff);
  return g;
}

// ---------- Radicals of primes: canonical exponent in [0, 1) ----------

function normalizeRadicals(p: Poly): Poly {
  let changed = false;
  for (const t of p.values()) if (t.mono.some(([k, e]) => k.startsWith('#') && (isNegative(e) || compare(e, ONE) >= 0))) changed = true;
  if (!changed) return p;
  const out = new Map<string, Term>();
  for (const t of p.values()) {
    let coeff = t.coeff;
    const mono: Array<readonly [string, Rational]> = [];
    for (const [k, e] of t.mono) {
      if (k.startsWith('#')) {
        const whole = floor(e);
        const frac = rsub(e, rat(whole));
        coeff = rmul(coeff, boundedPower(rat(BigInt(k.slice(1))), whole));
        if (!isZero(frac)) mono.push([k, frac]);
      } else mono.push([k, e]);
    }
    addTerm(out, mono, coeff);
  }
  return out;
}

// ---------- Forms (rational functions) ----------

const formOf = (num: Poly, den: Poly = ONE_POLY): Form => absorbMonomialDen({ num, den });

/** Fold a monomial denominator into the numerator (Laurent monomials), so den is 1 or a genuine sum. */
function absorbMonomialDen(f: Form): Form {
  const t = singleTerm(f.den);
  if (!t) {
    if (isZeroPoly(f.den)) throw new NormalizationError('Division by zero', 'undefined');
    // Scale so the denominator's leading coefficient is 1.
    const lc = leadingTerm(f.den).coeff;
    if (lc.n === 1n && lc.d === 1n) return f;
    const inv = rdiv(ONE, lc);
    return { num: polyScale(f.num, inv), den: polyScale(f.den, inv) };
  }
  if (t.mono.length === 0 && t.coeff.n === 1n && t.coeff.d === 1n) return f;
  return { num: normalizeRadicals(new Map(polyScale(f.num, rdiv(ONE, t.coeff), monoPow(t.mono, rat(-1))))), den: ONE_POLY };
}

function formAdd(a: Form, b: Form): Form {
  if (a.den === b.den || polyKey(a.den) === polyKey(b.den)) return formOf(polyAdd(a.num, b.num), a.den);
  return formOf(polyAdd(polyMul(a.num, b.den), polyMul(b.num, a.den)), polyMul(a.den, b.den));
}

const formMul = (a: Form, b: Form): Form => formOf(polyMul(a.num, b.num), polyMul(a.den, b.den));

function formInv(a: Form): Form {
  if (isZeroPoly(a.num)) throw new NormalizationError('Division by zero', 'undefined');
  return formOf(a.den, a.num);
}

function formPowInt(a: Form, k: number): Form {
  if (Math.abs(k) > MAX_INT_POWER) throw new NormalizationError('Exponent too large', 'limit');
  if (k === 0) return formOf(ONE_POLY);
  if (k < 0) return formPowInt(formInv(a), -k);
  const t = singleTerm(a.num);
  if (t && a.den.size === 1 && singleTerm(a.den)!.mono.length === 0) {
    // Monomial: exponents multiply directly.
    return formOf(normalizeRadicals(new Map(monoPoly(monoPow(t.mono, rat(k)), boundedPower(t.coeff, BigInt(k))))));
  }
  return formOf(polyPowInt(a.num, k), polyPowInt(a.den, k));
}

const constForm = (c: Rational): Form => formOf(constPoly(c));
const atomForm = (key: string, e: Rational = ONE): Form => formOf(monoPoly([[key, e]]));

function formKey(f: Form): string {
  return f.den.size === 1 && singleTerm(f.den)!.mono.length === 0 ? polyKey(f.num) : `(${polyKey(f.num)})/(${polyKey(f.den)})`;
}

/** The constant value of a form, or null if it contains atoms. */
function constantValue(f: Form): Rational | null {
  if (f.den !== ONE_POLY && polyKey(f.den) !== '1*') return null;
  if (isZeroPoly(f.num)) return ZERO;
  const t = singleTerm(f.num);
  return t && t.mono.length === 0 ? t.coeff : null;
}

/** The polynomial of a form whose denominator is 1, else null. */
function polyOf(f: Form): Poly | null {
  return polyKey(f.den) === '1*' ? f.num : null;
}

// ---------- Atoms ----------

type AtomInfo =
  | { kind: 'var'; name: string }
  | { kind: 'const' } // π, radicals, constant logs and other positive constants
  | { kind: 'exp'; arg: Form }
  | { kind: 'trig'; fn: 'sin' | 'cos'; angle: string }
  | { kind: 'abs'; arg: Form }
  | { kind: 'root'; base: Form } // opaque base^(fraction), base not a monomial
  | { kind: 'ln'; arg: Form }
  | { kind: 'other' };

/** Atoms that are positive wherever defined; any rational power distributes over them. */
const POSITIVE_KINDS = new Set(['const', 'exp']);

class Normalizer {
  readonly atoms = new Map<string, AtomInfo>();
  /** Base angle coefficient per non-constant monomial key appearing in trig arguments. */
  trigBase = new Map<string, Rational>();
  /** Coefficients collected during the scanning pass. */
  private scan: Map<string, Rational[]> | null = null;

  constructor(readonly variables: ReadonlySet<string>) {}

  normalize(e: Expr): Form {
    switch (e.kind) {
      case 'num':
        return constForm(e.value);
      case 'const':
        if (e.name === 'pi') return this.atom('π', { kind: 'const' });
        // Several rewrites (|u|² = u², ln splitting, real roots) fail for complex numbers.
        if (e.name === 'i') throw new NormalizationError('Complex numbers are split into real and imaginary parts first', 'unsupported');
        return this.atom('exp:1', { kind: 'exp', arg: constForm(ONE) });
      case 'sym':
        if (!this.variables.has(e.name)) return this.atom(`?${e.name}`, { kind: 'other' });
        return this.atom(e.name, { kind: 'var', name: e.name });
      case 'add':
        return e.terms.map((t) => this.normalize(t)).reduce(formAdd);
      case 'mul':
        return e.factors.map((t) => this.normalize(t)).reduce(formMul);
      case 'pow':
        return this.power(this.normalize(e.base), this.normalize(e.exp));
      case 'fn':
        return this.func(e.name, this.normalize(e.arg));
    }
  }

  private atom(key: string, info: AtomInfo, e: Rational = ONE): Form {
    if (!this.atoms.has(key)) this.atoms.set(key, info);
    return atomForm(key, e);
  }

  private isPositiveAtom(key: string): boolean {
    if (key.startsWith('#')) return true;
    const info = this.atoms.get(key);
    return info !== undefined && POSITIVE_KINDS.has(info.kind);
  }

  // ----- powers -----

  power(base: Form, exponent: Form): Form {
    const r = constantValue(exponent);
    if (r !== null) return this.rationalPower(base, r);
    // Symbolic exponent: e^u, or a^u = e^(u ln a) for a > 0 (the only domain where it is real in general).
    if (this.isE(base)) return this.expOf(exponent);
    return this.expOf(formMul(exponent, this.lnOf(base)));
  }

  private isE(f: Form): boolean {
    const t = singleTerm(f.num);
    return polyKey(f.den) === '1*' && t !== null && t.coeff.n === 1n && t.coeff.d === 1n && monoKey(t.mono) === atomKey('exp:1');
  }

  rationalPower(base: Form, r: Rational): Form {
    if (isZero(r) && isZeroPoly(base.num)) throw new NormalizationError('Zero to the zeroth power', 'undefined');
    if ((r.n < 0n ? -r.n : r.n) > BigInt(MAX_INT_POWER) * r.d) throw new NormalizationError('Exponent too large', 'limit');
    if (isInteger(r)) return formPowInt(base, Number(r.n));
    const c = constantValue(base);
    if (c !== null) return this.constantPower(c, r);
    const poly = polyOf(base);
    const t = poly ? singleTerm(poly) : null;
    if (t) {
      // Monomial base: distribute over atoms where valid.
      const oddDen = r.d % 2n === 1n;
      // An even root of -x may be real. Keep the sign with the unknown factors.
      const keepSign = !oddDen && isNegative(t.coeff);
      let result = this.constantPower(keepSign ? rneg(t.coeff) : t.coeff, r);
      const leftover: Array<readonly [string, Rational]> = [];
      for (const [k, e] of t.mono) {
        // An odd root can be negative. In particular √((∛u)²) = |∛u|.
        if (oddDen || this.isPositiveAtom(k) || (this.atoms.get(k)?.kind === 'root' && e.d % 2n === 0n)) {
          result = formMul(result, this.atomPower(k, rmul(e, r)));
        } else leftover.push([k, e]);
      }
      if (leftover.length === 0 && !keepSign) return result;
      if (leftover.length === 0) throw new NormalizationError('Even root of a negative number', 'undefined');
      // Even root of a factor of unknown sign: keep it as an opaque root.
      return formMul(result, this.opaqueRoot(formOf(monoPoly(leftover, keepSign ? rat(-1) : ONE)), r));
    }
    return this.opaqueRoot(base, r);
  }

  /** atom^e, re-expanding opaque roots whose exponent leaves [0, 1). */
  private atomPower(key: string, e: Rational): Form {
    const info = this.atoms.get(key);
    if (info?.kind === 'root') {
      const whole = floor(e);
      const frac = rsub(e, rat(whole));
      let f = formPowInt(info.base, Number(whole));
      if (!isZero(frac)) f = formMul(f, atomForm(key, frac));
      return f;
    }
    return atomForm(key, e);
  }

  private opaqueRoot(base: Form, r: Rational): Form {
    // Pull out a positive rational content so 2√(x+1)… and √(4x+4) agree.
    const poly = polyOf(base);
    let scale = constForm(ONE);
    let b = base;
    if (poly && poly.size > 1) {
      const c = content(poly);
      if (!isZero(c) && !(c.n === 1n && c.d === 1n)) {
        b = formOf(polyScale(poly, rdiv(ONE, c)));
        scale = this.constantPower(c, r);
      }
    }
    const key = `root:${formKey(b)}`;
    if (!this.atoms.has(key)) this.atoms.set(key, { kind: 'root', base: b });
    return formMul(scale, this.atomPower(key, r));
  }

  /** c^r for rational c and non-integer rational r, via prime radicals. */
  constantPower(c: Rational, r: Rational): Form {
    if (isInteger(r)) return constForm(boundedPower(c, r.n));
    if (isZero(c)) {
      if (isNegative(r)) throw new NormalizationError('Zero to a negative power', 'undefined');
      return constForm(ZERO);
    }
    let sign = ONE;
    let a = c;
    if (isNegative(c)) {
      if (r.d % 2n === 0n) throw new NormalizationError('Even root of a negative number', 'undefined');
      a = rneg(c);
      if (r.n % 2n !== 0n) sign = rat(-1);
    }
    let result = constForm(sign);
    const addPrime = (p: bigint, e: bigint): void => {
      result = formMul(result, formOf(normalizeRadicals(new Map(monoPoly([[`#${p}`, rmul(rat(e), r)]])))));
    };
    for (const [p, e] of factorInteger(a.n)) addPrime(p, e);
    for (const [p, e] of factorInteger(a.d)) addPrime(p, -e);
    return result;
  }

  // ----- exponentials -----

  expOf(arg: Form): Form {
    const poly = polyOf(arg);
    if (!poly) return this.atom(`exp:${formKey(arg)}`, { kind: 'exp', arg });
    let result = constForm(ONE);
    for (const t of poly.values()) {
      // e^(c·ln u) = u^c, valid where ln u is defined (u > 0).
      if (t.mono.length === 1 && t.mono[0]![0].startsWith('ln:') && t.mono[0]![1].n === 1n && t.mono[0]![1].d === 1n) {
        const info = this.atoms.get(t.mono[0]![0]);
        if (info?.kind === 'ln') {
          result = formMul(result, this.rationalPower(info.arg, t.coeff));
          continue;
        }
      }
      if (t.mono.length === 1 && t.mono[0]![0].startsWith('ln#') && t.mono[0]![1].n === 1n && t.mono[0]![1].d === 1n) {
        result = formMul(result, this.constantPower(rat(BigInt(t.mono[0]![0].slice(3))), t.coeff));
        continue;
      }
      const key = t.mono.length === 0 ? 'exp:1' : `exp:${monoKey(t.mono)}`;
      if (!this.atoms.has(key)) this.atoms.set(key, { kind: 'exp', arg: formOf(monoPoly(t.mono)) });
      result = formMul(result, atomForm(key, t.coeff));
    }
    return result;
  }

  // ----- logarithms -----

  lnOf(arg: Form): Form {
    const c = constantValue(arg);
    if (c !== null) {
      if (c.n <= 0n) throw new NormalizationError('Logarithm of a non-positive number', 'undefined');
      return this.lnRational(c);
    }
    const poly = polyOf(arg);
    const t = poly ? singleTerm(poly) : null;
    if (t) {
      // Only split off factors guaranteed positive wherever ln(P·R) exists.
      let result = constForm(ZERO);
      const rest: Array<readonly [string, Rational]> = [];
      for (const [k, e] of t.mono) {
        const info = this.atoms.get(k);
        if (k.startsWith('#')) result = formAdd(result, formMul(constForm(e), this.lnRational(rat(BigInt(k.slice(1))))));
        else if (info?.kind === 'exp') result = formAdd(result, formMul(constForm(e), info.arg));
        else if (info?.kind === 'root' && e.d % 2n === 0n) result = formAdd(result, formMul(constForm(e), this.lnAtom(info.base)));
        else if (info?.kind === 'const') result = formAdd(result, formMul(constForm(e), this.lnAtom(atomForm(k))));
        else rest.push([k, e]);
      }
      const positive = !isNegative(t.coeff);
      result = formAdd(result, this.lnRational(positive ? t.coeff : rneg(t.coeff)));
      if (rest.length === 0) {
        if (!positive) throw new NormalizationError('Logarithm of a negative quantity', 'undefined');
        return result;
      }
      // ln(a^(p/q)) = (p/q)·ln a for a single factor with odd p: a^(p/q) > 0 exactly when a > 0.
      if (positive && rest.length === 1 && rest[0]![1].n % 2n !== 0n) {
        const [k, e] = rest[0]!;
        const info = this.atoms.get(k);
        return formAdd(result, formMul(constForm(e), this.lnAtom(info?.kind === 'root' ? info.base : atomForm(k))));
      }
      return formAdd(result, this.lnAtom(formOf(monoPoly(rest, positive ? ONE : rat(-1)))));
    }
    if (poly) {
      // ln(c·P) = ln c + ln P for the positive content c.
      const g = content(poly);
      if (!(g.n === 1n && g.d === 1n)) return formAdd(this.lnRational(g), this.lnAtom(formOf(polyScale(poly, rdiv(ONE, g)))));
    }
    return this.lnAtom(arg);
  }

  private lnAtom(arg: Form): Form {
    return this.atom(`ln:${formKey(arg)}`, { kind: 'ln', arg });
  }

  lnRational(c: Rational): Form {
    if (c.n <= 0n) throw new NormalizationError('Logarithm of a non-positive number', 'undefined');
    let result = constForm(ZERO);
    const addPrime = (p: bigint, e: bigint): void => {
      result = formAdd(result, formMul(constForm(rat(e)), this.atom(`ln#${p}`, { kind: 'const' })));
    };
    for (const [p, e] of factorInteger(c.n)) addPrime(p, e);
    for (const [p, e] of factorInteger(c.d)) addPrime(p, -e);
    return result;
  }

  // ----- functions -----

  func(name: string, arg: Form): Form {
    switch (name) {
      case 'exp':
        return this.expOf(arg);
      case 'ln':
        return this.lnOf(arg);
      case 'log10':
        return formMul(this.lnOf(arg), formInv(this.lnRational(rat(10))));
      case 'sin':
      case 'cos':
        return this.trig(name, arg);
      case 'tan':
        return formMul(this.trig('sin', arg), formInv(this.trig('cos', arg)));
      case 'abs':
        return this.absOf(arg);
      default:
        return this.atom(`${name}:${formKey(arg)}`, { kind: 'other' });
    }
  }

  private absOf(arg: Form): Form {
    const c = constantValue(arg);
    if (c !== null) return constForm(isNegative(c) ? rneg(c) : c);
    const poly = polyOf(arg);
    const t = poly ? singleTerm(poly) : null;
    if (t && t.mono.every(([k]) => this.isPositiveAtom(k))) return formOf(monoPoly(t.mono, isNegative(t.coeff) ? rneg(t.coeff) : t.coeff));
    // |c·u| = |c|·|u| and |−u| = |u|: scale so the leading coefficient is 1.
    let scale = ONE;
    let a = arg;
    if (poly) {
      const lc = leadingTerm(poly).coeff;
      scale = isNegative(lc) ? rneg(lc) : lc;
      a = formOf(polyScale(poly, rdiv(ONE, lc)));
    }
    return formMul(constForm(scale), this.atom(`abs:${formKey(a)}`, { kind: 'abs', arg: a }));
  }

  // ----- trigonometry -----

  private isConstantMono(m: Monomial): boolean {
    return m.every(([k]) => {
      const info = this.atoms.get(k);
      if (k.startsWith('#')) return true;
      if (!info) return false;
      if (info.kind === 'var') return false;
      if (info.kind === 'const') return true;
      if (info.kind === 'exp') return k === 'exp:1';
      return false;
    });
  }

  private trig(fname: 'sin' | 'cos', arg: Form): Form {
    const poly = polyOf(arg);
    if (!poly) return this.trigAtom(fname, formKey(arg));
    const parts: Array<{ sin: Form; cos: Form }> = [];
    let constant = constPoly(ZERO);
    for (const t of poly.values()) {
      if (t.mono.length === 0 || this.isConstantMono(t.mono)) {
        constant = polyAdd(constant, monoPoly(t.mono, t.coeff));
        continue;
      }
      const key = monoKey(t.mono);
      if (this.scan) {
        const list = this.scan.get(key) ?? [];
        list.push(t.coeff);
        this.scan.set(key, list);
      }
      const g = this.trigBase.get(key) ?? (isNegative(t.coeff) ? rneg(t.coeff) : t.coeff);
      let k = rdiv(t.coeff, g);
      let angle = formKey(formOf(monoPoly(t.mono, g)));
      if (!isInteger(k) || k.n > BigInt(MAX_TRIG_MULTIPLE) || k.n < -BigInt(MAX_TRIG_MULTIPLE)) {
        k = isNegative(t.coeff) ? rat(-1) : ONE;
        angle = formKey(formOf(monoPoly(t.mono, isNegative(t.coeff) ? rneg(t.coeff) : t.coeff)));
      }
      parts.push(this.multipleAngle(angle, Number(k.n)));
    }
    if (constant.size > 0) parts.push(this.constantAngle(constant));
    // Addition formulas.
    let acc = parts[0] ?? { sin: constForm(ZERO), cos: constForm(ONE) };
    for (const p of parts.slice(1)) {
      acc = {
        sin: formAdd(formMul(acc.sin, p.cos), formMul(acc.cos, p.sin)),
        cos: formAdd(formMul(acc.cos, p.cos), formMul(constForm(rat(-1)), formMul(acc.sin, p.sin))),
      };
    }
    return fname === 'sin' ? acc.sin : acc.cos;
  }

  private trigAtom(fname: 'sin' | 'cos', angle: string): Form {
    return this.atom(`${fname}:${angle}`, { kind: 'trig', fn: fname, angle });
  }

  /** sin(kθ), cos(kθ) as polynomials in s = sin θ, c = cos θ (de Moivre). */
  private multipleAngle(angle: string, k: number): { sin: Form; cos: Form } {
    const s = this.trigAtom('sin', angle);
    const c = this.trigAtom('cos', angle);
    const sign = k < 0 ? -1 : 1;
    const n = Math.abs(k);
    let sinF = constForm(ZERO);
    let cosF = constForm(ZERO);
    let binom = 1n;
    for (let j = 0; j <= n; j++) {
      if (j > 0) binom = (binom * BigInt(n - j + 1)) / BigInt(j);
      const term = formMul(formPowInt(c, n - j), formPowInt(s, j));
      const coeff = rat(binom * (j % 4 < 2 ? 1n : -1n));
      if (j % 2 === 0) cosF = formAdd(cosF, formMul(constForm(coeff), term));
      else sinF = formAdd(sinF, formMul(constForm(coeff), term));
    }
    return { sin: sign < 0 ? formMul(constForm(rat(-1)), sinF) : sinF, cos: cosF };
  }

  /** Exact values at rational multiples of π with denominator 1, 2, 3, 4 or 6; otherwise constant atoms. */
  private constantAngle(p: Poly): { sin: Form; cos: Form } {
    const t = singleTerm(p);
    let r: Rational | null = null;
    if (p.size === 0) r = ZERO;
    else if (t && t.mono.length === 1 && t.mono[0]![0] === 'π' && t.mono[0]![1].n === 1n && t.mono[0]![1].d === 1n) r = t.coeff;
    if (r !== null && [1n, 2n, 3n, 4n, 6n].includes(r.d)) {
      // Reduce to [0, 2) and look up (sin, cos) of r·π via the 1/12 grid.
      const twelfths = Number(((rmul(r, rat(12)).n % 24n) + 24n) % 24n);
      const [sv, cv] = this.exactTwelfths(twelfths);
      return { sin: sv, cos: cv };
    }
    const lead = leadingTerm(p);
    const flip = isNegative(lead.coeff);
    const angle = polyKey(flip ? polyNeg(p) : p);
    const s = this.trigAtom('sin', angle);
    return { sin: flip ? formMul(constForm(rat(-1)), s) : s, cos: this.trigAtom('cos', angle) };
  }

  private exactTwelfths(t: number): [Form, Form] {
    const half = constForm(rat(1, 2));
    const r2 = formMul(half, this.constantPower(rat(2), rat(1, 2)));
    const r3 = formMul(half, this.constantPower(rat(3), rat(1, 2)));
    const zero = constForm(ZERO);
    const one = constForm(ONE);
    const negF = (f: Form): Form => formMul(constForm(rat(-1)), f);
    // Values on [0, π/2] for multiples of π/12 that occur (0, 2, 3, 4, 6).
    const firstQuadrant = (u: number): [Form, Form] => {
      switch (u) {
        case 0:
          return [zero, one];
        case 2:
          return [half, r3];
        case 3:
          return [r2, r2];
        case 4:
          return [r3, half];
        case 6:
          return [one, zero];
        default:
          throw new NormalizationError('Unsupported exact angle', 'unsupported');
      }
    };
    if (t <= 6) return firstQuadrant(t);
    if (t <= 12) {
      const [s, c] = firstQuadrant(12 - t);
      return [s, negF(c)];
    }
    if (t <= 18) {
      const [s, c] = firstQuadrant(t - 12);
      return [negF(s), negF(c)];
    }
    const [s, c] = firstQuadrant(24 - t);
    return [negF(s), c];
  }

  /** First pass: collect the coefficients of each monomial in trig arguments to choose base angles. */
  prepareTrig(e: Expr): void {
    this.scan = new Map();
    try {
      this.normalize(e);
    } catch {
      // Errors resurface in the real pass.
    }
    for (const [key, coeffs] of this.scan) {
      this.trigBase.set(key, coeffs.reduce((g, c) => ratGcd(g, c)));
    }
    this.scan = null;
    this.atoms.clear();
  }

  // ----- reduction modulo identities -----

  /**
   * Bring a numerator polynomial to a reduced form: clear negative exponents,
   * re-expand opaque roots with exponent ≥ 1, and apply sin² = 1 − cos² and |u|² = u².
   */
  reduce(p: Poly): Poly {
    let current = p;
    for (let iter = 0; iter < 12; iter++) {
      const next = this.reduceOnce(current);
      if (polyKey(next) === polyKey(current)) return next;
      current = next;
    }
    return current;
  }

  private reduceOnce(p: Poly): Poly {
    if (p.size === 0) return p;
    // 1. Clear negative exponents by multiplying with a monomial (valid where it is non-zero).
    const minExp = new Map<string, Rational>();
    for (const t of p.values())
      for (const [k, e] of t.mono) if (isNegative(e) && !k.startsWith('#')) minExp.set(k, minExp.has(k) && compare(minExp.get(k)!, e) < 0 ? minExp.get(k)! : e);
    let q = p;
    if (minExp.size > 0) q = polyScale(q, ONE, [...minExp.entries()].map(([k, e]) => [k, rneg(e)] as const).sort(([a], [b]) => (a < b ? -1 : 1)));
    // 2. Expand opaque roots, sin^n (n ≥ 2), |u|^n (n ≥ 2).
    let result: Form = constForm(ZERO);
    for (const t of q.values()) {
      let termForm: Form = constForm(t.coeff);
      for (const [k, e] of t.mono) {
        const info = this.atoms.get(k);
        let factor: Form;
        if (info?.kind === 'root' && compare(e, ONE) >= 0) factor = this.atomPower(k, e);
        else if (info?.kind === 'trig' && info.fn === 'sin' && compare(e, rat(2)) >= 0) {
          const cosK = `cos:${info.angle}`;
          if (!this.atoms.has(cosK)) this.atoms.set(cosK, { kind: 'trig', fn: 'cos', angle: info.angle });
          const oneMinusC2 = formOf(polyAdd(ONE_POLY, polyNeg(monoPoly([[cosK, rat(2)]]))));
          factor = formMul(atomForm(k, rsub(e, rat(2))), oneMinusC2);
        } else if (info?.kind === 'abs' && compare(e, rat(2)) >= 0) factor = formMul(atomForm(k, rsub(e, rat(2))), formPowInt(info.arg, 2));
        else factor = atomForm(k, e);
        termForm = formMul(termForm, factor);
      }
      result = formAdd(result, termForm);
    }
    return result.num;
  }
}

// ---------- Public API ----------

export type ZeroTest = { status: 'zero' } | { status: 'unknown'; reason: 'nonzero-form' | 'limit' | 'undefined' | 'unsupported' };

/**
 * Try to prove that `e` is identically zero (on its domain) in the given variables.
 * Returns `zero` only with a proof; otherwise `unknown`.
 */
export function isIdenticallyZero(e: Expr, variables: Iterable<string> = ['x']): ZeroTest {
  const n = new Normalizer(new Set(variables));
  try {
    n.prepareTrig(e);
    const f = n.normalize(e);
    const reduced = n.reduce(f.num);
    return reduced.size === 0 ? { status: 'zero' } : { status: 'unknown', reason: 'nonzero-form' };
  } catch (err) {
    if (err instanceof NormalizationError) return { status: 'unknown', reason: err.reason };
    throw err;
  }
}

/** A string view of the reduced normal form, for debugging. */
export function normalFormKey(e: Expr, variables: Iterable<string> = ['x']): string {
  const n = new Normalizer(new Set(variables));
  n.prepareTrig(e);
  const f = n.normalize(e);
  return `${polyKey(n.reduce(f.num))} | ${polyKey(f.den)}`;
}
