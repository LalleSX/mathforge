/**
 * Exact rational numbers backed by bigint. Always stored in lowest terms with a
 * positive denominator, so structural equality is numeric equality.
 */
export interface Rational {
  readonly n: bigint;
  readonly d: bigint;
}

const abs = (a: bigint): bigint => (a < 0n ? -a : a);

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

export function rat(n: bigint | number, d: bigint | number = 1n): Rational {
  let nn = typeof n === 'number' ? BigInt(n) : n;
  let dd = typeof d === 'number' ? BigInt(d) : d;
  if (dd === 0n) throw new RangeError('Rational with zero denominator');
  if (dd < 0n) {
    nn = -nn;
    dd = -dd;
  }
  const g = gcd(nn, dd);
  return g > 1n ? { n: nn / g, d: dd / g } : { n: nn, d: dd };
}

export const ZERO: Rational = { n: 0n, d: 1n };
export const ONE: Rational = { n: 1n, d: 1n };
export const MINUS_ONE: Rational = { n: -1n, d: 1n };

export const isZero = (a: Rational): boolean => a.n === 0n;
export const isOne = (a: Rational): boolean => a.n === 1n && a.d === 1n;
export const isInteger = (a: Rational): boolean => a.d === 1n;
export const isNegative = (a: Rational): boolean => a.n < 0n;
export const ratEquals = (a: Rational, b: Rational): boolean => a.n === b.n && a.d === b.d;

/** Leave large powers symbolic instead of materialising thousands of digits
 * on the main thread. The bit lengths give an upper bound before expansion. */
export function canExpandPower(a: Rational, k: bigint): boolean {
  const magnitude = k < 0n ? -k : k;
  const n = a.n < 0n ? -a.n : a.n;
  if (magnitude <= 1n || (n <= 1n && a.d === 1n)) return true;
  const bits = Math.max(n.toString(2).length, a.d.toString(2).length);
  return BigInt(bits) * magnitude <= 16_384n;
}

export const add = (a: Rational, b: Rational): Rational => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rational, b: Rational): Rational => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rational, b: Rational): Rational => rat(a.n * b.n, a.d * b.d);
export const neg = (a: Rational): Rational => ({ n: -a.n, d: a.d });

export function div(a: Rational, b: Rational): Rational {
  if (b.n === 0n) throw new RangeError('Division by zero');
  return rat(a.n * b.d, a.d * b.n);
}

export function compare(a: Rational, b: Rational): number {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
}

/** a^k for an integer k (k may be negative when a ≠ 0). */
export function powInt(a: Rational, k: bigint): Rational {
  if (k === 0n) return ONE;
  if (k < 0n) {
    if (a.n === 0n) throw new RangeError('Zero to a negative power');
    return powInt(rat(a.d, a.n), -k);
  }
  return rat(a.n ** k, a.d ** k);
}

/** Largest integer ≤ a. */
export function floor(a: Rational): bigint {
  const q = a.n / a.d;
  return a.n < 0n && q * a.d !== a.n ? q - 1n : q;
}

export const toNumber = (a: Rational): number => Number(a.n) / Number(a.d);

/** Greatest common divisor of two rationals: gcd(numerators) / lcm(denominators). */
export function ratGcd(a: Rational, b: Rational): Rational {
  const g = gcd(a.n, b.n);
  const l = (a.d * b.d) / gcd(a.d, b.d);
  return rat(g, l);
}

/**
 * Convert a finite decimal number to the exact rational it denotes in decimal
 * notation (0.1 → 1/10), using the shortest round-trip representation.
 */
export function fromDecimal(x: number): Rational {
  if (!Number.isFinite(x)) throw new RangeError('Non-finite number');
  if (Number.isInteger(x)) return rat(BigInt(x));
  return fromDecimalString(String(x));
}

export function fromDecimalString(s: string): Rational {
  const m = /^(-?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(s.trim());
  if (!m || (!m[2] && !m[3])) throw new SyntaxError(`Not a decimal number: ${s}`);
  const [, sign, intPart = '', frac = '', expPart] = m;
  let exponent = -frac.length + (expPart ? Number(expPart) : 0);
  if (Math.abs(exponent) > 4096) throw new RangeError('Decimal exponent too large');
  let n = BigInt(intPart + frac);
  let d = 1n;
  if (exponent >= 0) n *= 10n ** BigInt(exponent);
  else {
    exponent = -exponent;
    d = 10n ** BigInt(exponent);
  }
  return rat(sign === '-' ? -n : n, d);
}

export function ratToString(a: Rational): string {
  return a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`;
}

/** Prime factorisation of a positive integer (trial division; inputs are small). */
export function factorInteger(n: bigint): Map<bigint, bigint> {
  const out = new Map<bigint, bigint>();
  if (n < 2n) return out;
  let m = n;
  for (let p = 2n; p * p <= m; p += p === 2n ? 1n : 2n) {
    while (m % p === 0n) {
      out.set(p, (out.get(p) ?? 0n) + 1n);
      m /= p;
    }
    if (p > 1_000_000n) break;
  }
  if (m > 1n) out.set(m, (out.get(m) ?? 0n) + 1n);
  return out;
}

/** Integer k-th root of a non-negative bigint if it is exact, else null. */
export function exactIntegerRoot(n: bigint, k: bigint): bigint | null {
  if (n < 0n || k <= 0n) return null;
  if (n < 2n || k === 1n) return n;
  // For a decimal exponent k can be enormous, even for a tiny base.
  // No integer root ≥ 2 exists when 2^k already exceeds n.
  const bits = BigInt(n.toString(2).length);
  if (k >= bits) return null;
  let lo = 2n;
  let hi = 1n << ((bits + k - 1n) / k);
  while (lo <= hi) {
    const mid = (lo + hi) / 2n;
    const p = mid ** k;
    if (p === n) return mid;
    if (p < n) lo = mid + 1n;
    else hi = mid - 1n;
  }
  return null;
}

/** a^(p/q) as a rational when it is one (e.g. 4^(3/2) = 8), else null. a ≥ 0. */
export function exactRationalPower(a: Rational, e: Rational): Rational | null {
  if (a.n < 0n) return null;
  if (a.n === 0n) return e.n > 0n ? ZERO : null;
  const rn = exactIntegerRoot(a.n, e.d);
  const rd = exactIntegerRoot(a.d, e.d);
  if (rn === null || rd === null) return null;
  const root = rat(rn, rd);
  return canExpandPower(root, e.n) ? powInt(root, e.n) : null;
}
