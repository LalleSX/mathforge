/** World-to-screen mapping and axis ticks for 2D plots; framework-free. */
export interface Viewport {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

export interface Frame {
  readonly width: number;
  readonly height: number;
}

export const toScreenX = (v: Viewport, f: Frame, x: number): number => ((x - v.xMin) / (v.xMax - v.xMin)) * f.width;
export const toScreenY = (v: Viewport, f: Frame, y: number): number => f.height - ((y - v.yMin) / (v.yMax - v.yMin)) * f.height;
export const toWorldX = (v: Viewport, f: Frame, px: number): number => v.xMin + (px / f.width) * (v.xMax - v.xMin);
export const toWorldY = (v: Viewport, f: Frame, py: number): number => v.yMin + ((f.height - py) / f.height) * (v.yMax - v.yMin);

/** Leave enough precision for distinct pixels and enough headroom for clipping. */
export function usableRange(min: number, max: number): boolean {
  const span = max - min;
  return span >= Math.max(1, Math.abs(min), Math.abs(max)) * 1e-12 && span <= Number.MAX_VALUE / 16;
}

function checkedView(previous: Viewport, next: Viewport): Viewport {
  return usableRange(next.xMin, next.xMax) && usableRange(next.yMin, next.yMax) ? next : previous;
}

export function containsPoint(view: Viewport, x: number, y: number): boolean {
  return x >= view.xMin && x <= view.xMax && y >= view.yMin && y <= view.yMax;
}

/** Extend only the edges that hide the point, leaving the old view in sight. */
export function includePoint(view: Viewport, x: number, y: number): Viewport {
  if (!Number.isFinite(x) || !Number.isFinite(y) || containsPoint(view, x, y)) return view;
  const padX = (Math.max(view.xMax, x) - Math.min(view.xMin, x)) / 10;
  const padY = (Math.max(view.yMax, y) - Math.min(view.yMin, y)) / 10;
  return checkedView(view, {
    xMin: x < view.xMin ? x - padX : view.xMin,
    xMax: x > view.xMax ? x + padX : view.xMax,
    yMin: y < view.yMin ? y - padY : view.yMin,
    yMax: y > view.yMax ? y + padY : view.yMax,
  });
}

/** A "nice" step (1, 2 or 5 × 10^k) giving about `target` intervals over the span. */
export function niceStep(span: number, target = 8): number {
  const raw = span / Math.max(1, target);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return nice * mag;
}

export function ticks(min: number, max: number, target = 8): number[] {
  if (!usableRange(min, max) || !Number.isFinite(target)) return [];
  const step = niceStep(max - min, Math.min(500, target));
  const out: number[] = [];
  // Count integer tick indices, not floating-point increments that can stall
  // when the step is smaller than the spacing between representable numbers.
  const start = Math.ceil(min / step - 1e-9);
  const end = Math.floor(max / step + 1e-9);
  for (let i = 0; i <= end - start; i++) {
    const t = (start + i) * step;
    const value = t === 0 ? 0 : Number(t.toPrecision(15));
    if (out.at(-1) !== value) out.push(value);
  }
  return out;
}

/** Zoom around a world point by a factor (> 1 zooms out). */
export function zoomAt(v: Viewport, cx: number, cy: number, factor: number): Viewport {
  return checkedView(v, {
    xMin: cx + (v.xMin - cx) * factor,
    xMax: cx + (v.xMax - cx) * factor,
    yMin: cy + (v.yMin - cy) * factor,
    yMax: cy + (v.yMax - cy) * factor,
  });
}

export function pan(v: Viewport, dx: number, dy: number): Viewport {
  return checkedView(v, { xMin: v.xMin + dx, xMax: v.xMax + dx, yMin: v.yMin + dy, yMax: v.yMax + dy });
}

/** Adjust a viewport so that one x-unit and one y-unit have the same length on screen. */
export function equalAspect(v: Viewport, f: Frame): Viewport {
  const xPerPx = (v.xMax - v.xMin) / f.width;
  const yCenter = v.yMin + (v.yMax - v.yMin) / 2;
  const half = (xPerPx * f.height) / 2;
  return checkedView(v, { ...v, yMin: yCenter - half, yMax: yCenter + half });
}
