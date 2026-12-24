/**
 * Numerical integration. A result is an approximation with an error estimate,
 * never a proof of an exact value.
 */
export interface Quadrature {
  readonly value: number;
  /** Estimated absolute error. */
  readonly error: number;
  /** False when f is undefined somewhere, or the estimate did not settle, as for a divergent integral. */
  readonly converged: boolean;
}

/** Nodes in [0, 1) of the 15-point Kronrod rule with its weights. Every second node belongs to the 7-point Gauss rule. */
const NODES = [0.9914553711208126, 0.9491079123427585, 0.8648644233597691, 0.7415311855993945, 0.5860872354676911, 0.4058451513773972, 0.2077849550078985, 0];
const KRONROD = [0.022935322010529224, 0.06309209262997856, 0.10479001032225019, 0.14065325971552592, 0.1690047266392679, 0.19035057806478542, 0.20443294007529889, 0.20948214108472782];
const GAUSS = [0, 0.1294849661688697, 0, 0.27970539148927664, 0, 0.3818300505051189, 0, 0.4179591836734694];

interface Piece {
  readonly a: number;
  readonly b: number;
  readonly value: number;
  readonly error: number;
}

function kronrod(f: (x: number) => number, a: number, b: number): Piece {
  const centre = (a + b) / 2;
  const half = (b - a) / 2;
  let fine = 0;
  let coarse = 0;
  for (const [i, node] of NODES.entries()) {
    const sum = node === 0 ? f(centre) : f(centre - half * node) + f(centre + half * node);
    fine += KRONROD[i]! * sum;
    coarse += GAUSS[i]! * sum;
  }
  return { a, b, value: fine * half, error: Math.abs((fine - coarse) * half) };
}

/**
 * ∫ f from a to b. The interval with the largest error is halved until the
 * total error is small. The end points are never evaluated, so an integrable
 * singularity there is allowed.
 */
export function quadrature(f: (x: number) => number, a: number, b: number, { tolerance = 1e-10, maxPieces = 400 } = {}): Quadrature {
  if (a === b) return { value: 0, error: 0, converged: true };
  // Start with a few unequal pieces, so a symmetric or periodic f cannot hide between the nodes.
  const cuts = [0, 0.29, 0.57, 1].map((u) => a + (b - a) * u);
  const pieces = cuts.slice(1).map((end, i) => kronrod(f, cuts[i]!, end));
  const total = (key: 'value' | 'error'): number => pieces.reduce((s, p) => s + p[key], 0);
  while (pieces.length < maxPieces) {
    const [value, error] = [total('value'), total('error')];
    if (!Number.isFinite(value)) return { value: NaN, error: Infinity, converged: false };
    if (error <= tolerance * Math.max(1, Math.abs(value))) return { value, error, converged: true };
    const worst = pieces.reduce((w, p, i) => (p.error > pieces[w]!.error ? i : w), 0);
    const { a: left, b: right } = pieces[worst]!;
    const middle = (left + right) / 2;
    // Halving further cannot improve a piece as narrow as the rounding of x.
    if (middle === left || middle === right) break;
    pieces.splice(worst, 1, kronrod(f, left, middle), kronrod(f, middle, right));
  }
  return { value: total('value'), error: total('error'), converged: false };
}

export type RiemannRule = 'left' | 'right' | 'midpoint' | 'trapezoid';

/** One strip of a sum: its base from x0 to x1 and its height at both ends. */
export interface Strip {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

/** The n strips of equal width that approximate the area under f from a to b. */
export function riemannStrips(f: (x: number) => number, a: number, b: number, n: number, rule: RiemannRule): Strip[] {
  const dx = (b - a) / n;
  return Array.from({ length: n }, (_, i) => {
    const x0 = a + i * dx;
    const x1 = i === n - 1 ? b : x0 + dx;
    if (rule === 'trapezoid') return { x0, x1, y0: f(x0), y1: f(x1) };
    const y = f(rule === 'left' ? x0 : rule === 'right' ? x1 : (x0 + x1) / 2);
    return { x0, x1, y0: y, y1: y };
  });
}

export function riemannSum(f: (x: number) => number, a: number, b: number, n: number, rule: RiemannRule): number {
  return riemannStrips(f, a, b, n, rule).reduce((s, p) => s + ((p.y0 + p.y1) / 2) * (p.x1 - p.x0), 0);
}
