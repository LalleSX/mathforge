export interface NewtonStep {
  readonly x: number;
  readonly fx: number;
  readonly slope: number;
}

/**
 * Newton's method: x_{n+1} = x_n − f(x_n)/f'(x_n). Stops when f vanishes to
 * rounding error, or when the tangent is horizontal or undefined.
 */
export function newtonIterations(f: (x: number) => number, df: (x: number) => number, x0: number, maxSteps: number): NewtonStep[] {
  const out: NewtonStep[] = [];
  let x = x0;
  for (let i = 0; i <= maxSteps; i++) {
    const fx = f(x);
    const slope = df(x);
    out.push({ x, fx, slope });
    if (!Number.isFinite(fx) || !Number.isFinite(slope) || slope === 0) break;
    const next = x - fx / slope;
    if (next === x || Math.abs(fx) < 1e-14) break;
    x = next;
  }
  return out;
}
