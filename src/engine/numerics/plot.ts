/**
 * Sampling of y = f(x) for plotting. Produces polyline segments that break at
 * undefined values and at jump discontinuities (e.g. tan, 1/x) instead of
 * drawing vertical connecting lines.
 */
export type Point = readonly [number, number];

export interface PlotSampling {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
  /** Number of uniform samples (≈ plot width in px / 2). */
  readonly samples: number;
}

export function samplePlot(f: (x: number) => number, s: PlotSampling): Point[][] {
  const segments: Point[][] = [];
  let current: Point[] = [];
  const span = s.yMax - s.yMin;
  const clampY = (y: number): number => Math.max(s.yMin - 4 * span, Math.min(s.yMax + 4 * span, y));
  const n = Math.max(2, Math.floor(s.samples));
  const dx = (s.xMax - s.xMin) / (n - 1);
  let prev: Point | null = null;
  for (let i = 0; i < n; i++) {
    const x = s.xMin + i * dx;
    const y = f(x);
    if (!Number.isFinite(y)) {
      if (current.length > 1) segments.push(current);
      current = [];
      prev = null;
      continue;
    }
    if (prev) {
      const jump = Math.abs(y - prev[1]);
      if (jump > span) {
        // Probe the midpoint: a continuous steep curve passes between the values, a pole does not.
        const ym = f((x + prev[0]) / 2);
        const between = Number.isFinite(ym) && ym >= Math.min(y, prev[1]) - span * 0.05 && ym <= Math.max(y, prev[1]) + span * 0.05;
        if (!between) {
          if (current.length > 1) segments.push(current);
          current = [];
        }
      }
    }
    const p: Point = [x, clampY(y)];
    current.push(p);
    prev = [x, y];
  }
  if (current.length > 1) segments.push(current);
  return segments;
}

/** Difference quotient (f(x0 + h) − f(x0)) / h. */
export function differenceQuotient(f: (x: number) => number, x0: number, h: number): number {
  return (f(x0 + h) - f(x0)) / h;
}
