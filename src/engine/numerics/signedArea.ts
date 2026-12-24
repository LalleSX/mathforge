import { quadrature } from './quadrature.ts';

/** A stretch of an interval where d = f − g keeps its sign: 1 where f is above g, −1 where it is below. */
export interface SignedPart {
  readonly a: number;
  readonly b: number;
  readonly sign: 1 | -1;
  /** Where the two graphs are furthest apart. */
  readonly widest: number;
}

/** The point between lo and hi where d leaves the sign it has at lo: a zero, a pole or a jump. */
function signChange(d: (x: number) => number, lo: number, hi: number): number {
  const sign = Math.sign(d(lo));
  for (let i = 0; i < 60; i++) {
    const middle = (lo + hi) / 2;
    const here = Math.sign(d(middle));
    if (here === sign) lo = middle;
    else if (here === -sign) hi = middle;
    else return middle;
  }
  return (lo + hi) / 2;
}

/** The parts of [a, b] where d is positive and where it is negative. Touching zero does not end a part. */
export function splitBySign(d: (x: number) => number, a: number, b: number, samples = 400): SignedPart[] {
  const xs = Array.from({ length: samples + 1 }, (_, i) => (i === samples ? b : a + ((b - a) * i) / samples));
  const sizes = xs.map((x) => Math.abs(d(x))).map((size) => (Number.isFinite(size) ? size : 0));
  const parts: SignedPart[] = [];
  let last = a;
  for (const [i, x] of xs.entries()) {
    // At a zero, rounding can give a tiny number with either sign: the computer finds sin π = 10⁻¹⁶.
    if (sizes[i]! <= 1e-6 * Math.max(sizes[i - 1] ?? 0, sizes[i + 1] ?? 0)) continue;
    const sign = d(x) > 0 ? 1 : -1;
    const current = parts.at(-1);
    if (current?.sign === sign) {
      if (sizes[i]! > Math.abs(d(current.widest))) parts[parts.length - 1] = { ...current, widest: x };
    } else {
      const start = current ? signChange(d, last, x) : a;
      if (current) parts[parts.length - 1] = { ...current, b: start };
      parts.push({ a: start, b, sign, widest: x });
    }
    last = x;
  }
  return parts;
}

export interface SignedArea {
  readonly parts: readonly SignedPart[];
  /** Total area of the parts above and below. The integral is `above − below`, the area `above + below`. */
  readonly above: number;
  readonly below: number;
  /** False where d is undefined, or when the region is unbounded and has no area. */
  readonly converged: boolean;
}

export function signedArea(d: (x: number) => number, a: number, b: number): SignedArea {
  const parts = splitBySign(d, a, b);
  const pieces = parts.map((p) => ({ ...p, ...quadrature(d, p.a, p.b) }));
  const total = (sign: 1 | -1): number => pieces.reduce((s, p) => (p.sign === sign ? s + Math.abs(p.value) : s), 0);
  // Without a part, d is either zero throughout or undefined.
  const converged = parts.length > 0 ? pieces.every((p) => p.converged) : quadrature(d, a, b).converged;
  return { parts, above: total(1), below: total(-1), converged };
}
