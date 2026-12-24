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

/** Keep far-off points at a finite distance from the view; SVG loses precision otherwise. */
export function nearView(v: Pick<PlotSampling, 'yMin' | 'yMax'>, y: number): number {
  const span = v.yMax - v.yMin;
  return Math.max(v.yMin - 4 * span, Math.min(v.yMax + 4 * span, y));
}

/** The last point where f is defined on the way from `inside` to `outside`, so √x starts on the axis and ln x leaves the view. */
function domainEdge(f: (x: number) => number, inside: number, outside: number): Point {
  for (let i = 0; i < 40; i++) {
    const middle = (inside + outside) / 2;
    if (Number.isFinite(f(middle))) inside = middle;
    else outside = middle;
  }
  return [inside, f(inside)];
}

/**
 * The ends of the graph on both sides of a pole or a jump between two samples, or
 * null if it is continuous there. A continuous graph has less and less to climb
 * between two points that move closer together.
 */
function gapBetween(f: (x: number) => number, left: Point, right: Point): [Point, Point] | null {
  const jump = Math.abs(right[1] - left[1]);
  const level = (left[1] + right[1]) / 2;
  let [a, b] = [left, right];
  for (let i = 0; i < 40; i++) {
    // Not quite halfway, because a pole is often exactly in the middle.
    const x = a[0] + 0.45 * (b[0] - a[0]);
    const y = f(x);
    if (!Number.isFinite(y)) break;
    if (y > level === left[1] > level) a = [x, y];
    else b = [x, y];
    if (Math.abs(b[1] - a[1]) < jump / 2) return null;
  }
  return [a, b];
}

export function samplePlot(f: (x: number) => number, s: PlotSampling): Point[][] {
  const segments: Point[][] = [];
  let current: Point[] = [];
  const span = s.yMax - s.yMin;
  const n = Math.max(2, Math.floor(s.samples));
  const dx = (s.xMax - s.xMin) / (n - 1);
  let prev: Point | null = null;
  const add = ([x, y]: Point): number => current.push([x, nearView(s, y)]);
  for (let i = 0; i < n; i++) {
    const x = i === n - 1 ? s.xMax : s.xMin + i * dx;
    const y = f(x);
    if (!Number.isFinite(y)) {
      if (prev) add(domainEdge(f, prev[0], x));
      if (current.length > 1) segments.push(current);
      current = [];
      prev = null;
      continue;
    }
    if (!prev && i > 0) add(domainEdge(f, x, x - dx));
    // Only a visible step can hide a pole or a jump.
    const gap = prev && Math.abs(y - prev[1]) > span / 50 && gapBetween(f, prev, [x, y]);
    if (gap) {
      add(gap[0]);
      segments.push(current);
      current = [];
      add(gap[1]);
    }
    add([x, y]);
    prev = [x, y];
  }
  if (current.length > 1) segments.push(current);
  return segments;
}

/**
 * The region between y = f(x) and y = g(x) as closed outlines, one for each
 * stretch where both are defined. Like the curves, it breaks at poles.
 */
export function sampleRegion(f: (x: number) => number, g: (x: number) => number, s: PlotSampling): Point[][] {
  return samplePlot((x) => f(x) - g(x), s).map((segment) => {
    const along = segment.map(([x]): Point => [x, nearView(s, f(x))]);
    const back = segment.map(([x]): Point => [x, nearView(s, g(x))]).reverse();
    return [...along, ...back];
  });
}

/** Difference quotient (f(x0 + h) − f(x0)) / h. */
export function differenceQuotient(f: (x: number) => number, x0: number, h: number): number {
  return (f(x0 + h) - f(x0)) / h;
}
