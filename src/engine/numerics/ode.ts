import type { Point } from './plot.ts';

export type Slope = (x: number, y: number) => number;

/** Euler's method: follow the slope at each point for one step of length h. */
export function euler(f: Slope, x0: number, y0: number, h: number, steps: number): Point[] {
  const out: Point[] = [[x0, y0]];
  let x = x0;
  let y = y0;
  for (let i = 1; i <= steps; i++) {
    y += h * f(x, y);
    x = x0 + i * h;
    if (!Number.isFinite(y)) break;
    out.push([x, y]);
  }
  return out;
}

/** Classical fourth-order Runge–Kutta, used to draw accurate solution curves. */
export function rungeKutta(f: Slope, x0: number, y0: number, h: number, steps: number, limit = 1e6): Point[] {
  const out: Point[] = [[x0, y0]];
  let y = y0;
  for (let i = 0; i < steps; i++) {
    const x = x0 + i * h;
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h / 2) * k1);
    const k3 = f(x + h / 2, y + (h / 2) * k2);
    const k4 = f(x + h, y + h * k3);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (!Number.isFinite(y) || Math.abs(y) > limit) break;
    out.push([x0 + (i + 1) * h, y]);
  }
  return out;
}

/** The solution through (x0, y0) across [xMin, xMax], drawn in both directions. */
export function solutionCurve(f: Slope, x0: number, y0: number, xMin: number, xMax: number, limit: number, stepsPerSide = 400): Point[] {
  const right = rungeKutta(f, x0, y0, (xMax - x0) / stepsPerSide, stepsPerSide, limit);
  const left = rungeKutta(f, x0, y0, (xMin - x0) / stepsPerSide, stepsPerSide, limit);
  return [...left.reverse().slice(0, -1), ...right];
}
