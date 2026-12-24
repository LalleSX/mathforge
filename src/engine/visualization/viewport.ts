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

/** Whether a handle at the point is in the view as a whole, and not cut off by the edge. */
export function containsHandle(view: Viewport, x: number, y: number): boolean {
  const [dx, dy] = [0.03 * (view.xMax - view.xMin), 0.03 * (view.yMax - view.yMin)];
  return x >= view.xMin + dx && x <= view.xMax - dx && y >= view.yMin + dy && y <= view.yMax - dy;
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

/** Extend the view where needed, so these positions on the axes stand clear of its edges. There is room for a line of text above and below the heights. */
export function withRoom(view: Viewport, xs: readonly number[], ys: readonly number[] = []): Viewport {
  const widen = (min: number, max: number, positions: readonly number[], share: number): [number, number] => {
    const room = share * (Math.max(max, ...positions) - Math.min(min, ...positions));
    return [Math.min(min, ...positions.map((p) => p - room)), Math.max(max, ...positions.map((p) => p + room))];
  };
  const [xMin, xMax] = widen(view.xMin, view.xMax, xs, 0.06);
  const [yMin, yMax] = widen(view.yMin, view.yMax, ys, 0.12);
  return { xMin, xMax, yMin, yMax };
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
  return multiples(niceStep(max - min, Math.min(500, target)), min, max);
}

/** The multiples of `step` from min to max. */
export function multiples(step: number, min: number, max: number): number[] {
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

/** The smallest view that contains the region and has the same unit on both axes. */
export function containEqual(region: Viewport, f: Frame): Viewport {
  const unit = Math.min(f.width / (region.xMax - region.xMin), f.height / (region.yMax - region.yMin));
  const [cx, cy] = [(region.xMin + region.xMax) / 2, (region.yMin + region.yMax) / 2];
  const [rx, ry] = [f.width / (2 * unit), f.height / (2 * unit)];
  return { xMin: cx - rx, xMax: cx + rx, yMin: cy - ry, yMax: cy + ry };
}

type Fn = (x: number) => number;

const valuesOf = (fs: readonly Fn[], from: number, to: number): number[] =>
  fs.flatMap((f) => Array.from({ length: 101 }, (_, i) => f(from + ((to - from) * i) / 100))).filter(Number.isFinite);

/**
 * A view of the graphs from a to b with the x-axis and a little of what lies
 * beside the interval. Values there count only up to half the height inside it,
 * so a steep curve does not flatten the rest.
 */
export function viewOver(fs: readonly Fn[], a: number, b: number): Viewport {
  const beside = 0.35 * (b - a);
  const inside = [0, ...valuesOf(fs, a, b)];
  const around = valuesOf(fs, a - beside, b + beside);
  const [low, high] = [Math.min(...inside), Math.max(...inside)];
  const reach = (high - low) / 2;
  const yMin = Math.max(low - reach, Math.min(low, ...around));
  const yMax = Math.min(high + reach, Math.max(high, ...around));
  const air = 0.1 * (yMax - yMin || 1);
  // Twice as much below, where the end points have their names.
  return { xMin: a - beside, xMax: b + beside, yMin: yMin - 2 * air, yMax: yMax + air };
}

/** The heights of the graph at the distances from `near` to `far` on both sides of x0, without the most extreme twentieth at each end. */
function heightsAround(f: Fn, x0: number, near: number, far: number): [number, number] {
  const values = [...valuesOf([f], x0 - far, x0 - near), ...valuesOf([f], x0 + near, x0 + far)].sort((p, q) => p - q);
  const cut = Math.floor(values.length / 20);
  return values.length > 0 ? [values[cut]!, values.at(-1 - cut)!] : [-1, 1];
}

/**
 * A view around x0 where f may have a pole, so the values closest to x0 do not
 * count. Neither do the most extreme ones, because one pole further away would
 * flatten the rest. The x-axis is included when it is near.
 */
export function viewAround(f: Fn, x0: number, largest = 3): Viewport {
  const height = (near: number, far: number): number => {
    const [min, max] = heightsAround(f, x0, near, far);
    return max - min;
  };
  // A graph such as (e²ˣ − 1)/x would look level at x0 in a wide view. Narrow it until the middle third has a tenth of the height.
  const radius = [1, 0.5, 0.25, 0.1, 0.05].map((k) => k * largest).find((r) => height(0.13 * r, r / 3) >= 0.1 * height(0.13 * r, r)) ?? largest;
  const [min, max] = heightsAround(f, x0, 0.13 * radius, radius);
  const [low, high] = [min < max - min ? Math.min(0, min) : min, -max < max - min ? Math.max(0, max) : max];
  const air = 0.2 * (high - low) || 1;
  return { xMin: x0 - radius, xMax: x0 + radius, yMin: low - air, yMax: high + air };
}

/**
 * The longest stretch around x0 inside [a, b] where `ok` holds, as far as samples
 * can tell. The ends are rounded inward to two decimals, like the positions of a handle.
 */
export function stretchAround(ok: (x: number) => boolean, x0: number, a: number, b: number): [number, number] {
  const edge = (end: number): number => {
    let inside = x0;
    for (let i = 1; i <= 200; i++) {
      let outside = x0 + ((end - x0) * i) / 200;
      if (ok(outside)) {
        inside = outside;
        continue;
      }
      for (let j = 0; j < 40; j++) {
        const middle = (inside + outside) / 2;
        if (ok(middle)) inside = middle;
        else outside = middle;
      }
      return inside;
    }
    return end;
  };
  // `|| 0` because rounding up can give −0.
  return [Math.ceil(edge(a) * 100 - 1e-6) / 100 || 0, Math.floor(edge(b) * 100 + 1e-6) / 100];
}

/**
 * A direction is only known up to whole turns. This is the angle in that
 * direction closest to the previous one, so a drag past 360° continues.
 */
export function continueAngle(direction: number, previous: number, min: number, max: number): number {
  const angle = direction + 360 * Math.round((previous - direction) / 360);
  return Math.min(max, Math.max(min, angle));
}
