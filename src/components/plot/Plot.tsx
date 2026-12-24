import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Point } from '@/engine/numerics/plot.ts';
import { nearView, samplePlot, sampleRegion } from '@/engine/numerics/plot.ts';
import type { Frame, Viewport } from '@/engine/visualization/viewport.ts';
import { containsPoint, continueAngle, multiples, niceStep, pan, ticks, toScreenX, toScreenY, toWorldX, toWorldY, zoomAt } from '@/engine/visualization/viewport.ts';
import { formatNumber } from '@/app/i18n.ts';

/**
 * SVG plotting on "graph paper": a millimetre grid on a dark field. Everything
 * is recomputed only when the viewport, the frame size or a layer's own inputs
 * change; there is no animation loop.
 */
interface PlotContextValue {
  readonly view: Viewport;
  readonly frame: Frame;
  sx(x: number): number;
  sy(y: number): number;
  wx(px: number): number;
  wy(py: number): number;
  /** Client coordinates → world coordinates. */
  clientToWorld(clientX: number, clientY: number): [number, number];
}

const PlotContext = createContext<PlotContextValue | null>(null);

export function usePlot(): PlotContextValue {
  const ctx = useContext(PlotContext);
  if (!ctx) throw new Error('usePlot outside <Plot>');
  return ctx;
}

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry!.contentRect.width);
      setWidth((prev) => (prev === w ? prev : w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/**
 * Chosen ticks, for example at the multiples of π/2. Their labels stand at the
 * bottom or left edge, clear of the curves that cross the axis there.
 */
export interface AxisTicks {
  readonly step: number;
  /** Number of squares between two ticks. */
  readonly parts: number;
  readonly format: (value: number) => string;
}

export interface PlotProps {
  readonly view: Viewport;
  /** Enables drag-to-pan and wheel zoom. */
  readonly onViewChange?: (v: Viewport) => void;
  /** Let the surrounding illustration supply its own background and axes. */
  readonly bare?: boolean;
  readonly onFrameChange?: (frame: Frame) => void;
  readonly xTicks?: AxisTicks;
  readonly yTicks?: AxisTicks;
  /** Height as a fraction of the width (default 0.62), clamped to [minHeight, maxHeight]. */
  readonly aspect?: number;
  readonly minHeight?: number;
  readonly maxHeight?: number;
  /** Accessible description of the figure. */
  readonly label: string;
  readonly children?: ReactNode;
  readonly className?: string;
}

export function Plot({ view, onViewChange, bare, onFrameChange, xTicks, yTicks, aspect = 0.62, minHeight = 220, maxHeight = 560, label, children, className = '' }: PlotProps) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const height = Math.round(Math.max(minHeight, Math.min(maxHeight, width * aspect)));
  const frame = useMemo<Frame>(() => ({ width: Math.max(1, width), height }), [width, height]);
  useEffect(() => {
    if (width > 0) onFrameChange?.(frame);
  }, [width, frame, onFrameChange]);

  const ctx = useMemo<PlotContextValue>(() => {
    const clientToWorld = (cx: number, cy: number): [number, number] => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r) return [0, 0];
      return [toWorldX(view, frame, cx - r.left), toWorldY(view, frame, cy - r.top)];
    };
    return {
      view,
      frame,
      sx: (x) => toScreenX(view, frame, x),
      sy: (y) => toScreenY(view, frame, y),
      wx: (px) => toWorldX(view, frame, px),
      wy: (py) => toWorldY(view, frame, py),
      clientToWorld,
    };
  }, [view, frame]);

  // Pan by dragging the background; zoom with the wheel (anchored at the pointer).
  const drag = useRef<{ id: number; x: number; y: number; view: Viewport } | null>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !onViewChange) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const [x, y] = ctx.clientToWorld(e.clientX, e.clientY);
      onViewChange(zoomAt(view, x, y, Math.exp(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.0022)));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [ctx, view, onViewChange]);

  return (
    <div ref={wrapRef} className={`relative w-full ${bare ? '' : 'overflow-clip rounded-lg border border-line bg-bg'} ${className}`}>
      {width > 0 && (
        <svg
          ref={svgRef}
          width={frame.width}
          height={frame.height}
          role="group"
          aria-label={label}
          className={`block select-none ${onViewChange ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
          onPointerDown={(e) => {
            if (!onViewChange || e.target !== e.currentTarget.firstChild) return;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId || !onViewChange) return;
            const dx = ((e.clientX - d.x) / frame.width) * (d.view.xMax - d.view.xMin);
            const dy = ((e.clientY - d.y) / frame.height) * (d.view.yMax - d.view.yMin);
            onViewChange(pan(d.view, -dx, dy));
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        >
          <rect x={0} y={0} width={frame.width} height={frame.height} fill="transparent" />
          <PlotContext.Provider value={ctx}>
            {!bare && <GraphPaper xTicks={xTicks} yTicks={yTicks} />}
            {children}
          </PlotContext.Provider>
        </svg>
      )}
      {width === 0 && <div style={{ height: minHeight }} />}
    </div>
  );
}

/** Millimetre grid, axes and tick labels. */
function GraphPaper({ xTicks, yTicks }: Pick<PlotProps, 'xTicks' | 'yTicks'>) {
  const { view, frame, sx, sy } = usePlot();
  const targetX = Math.max(3, Math.round(frame.width / 90));
  const targetY = Math.max(3, Math.round(frame.height / 70));
  const stepX = niceStep(view.xMax - view.xMin, targetX);
  const stepY = niceStep(view.yMax - view.yMin, targetY);
  const xt = xTicks ? multiples(xTicks.step, view.xMin, view.xMax) : ticks(view.xMin, view.xMax, targetX);
  const yt = yTicks ? multiples(yTicks.step, view.yMin, view.yMax) : ticks(view.yMin, view.yMax, targetY);
  const minor = (min: number, max: number, step: number): number[] => ticks(min, max, Math.round((max - min) / (step / 5)));
  const minorX = xTicks ? multiples(xTicks.step / xTicks.parts, view.xMin, view.xMax) : minor(view.xMin, view.xMax, stepX);
  const minorY = yTicks ? multiples(yTicks.step / yTicks.parts, view.yMin, view.yMax) : minor(view.yMin, view.yMax, stepY);
  const axisY = Math.min(Math.max(sy(0), 0), frame.height);
  const axisX = Math.min(Math.max(sx(0), 0), frame.width);
  const labelYBelow = axisY < frame.height - 19;
  const labelXLeft = !yTicks && axisX > 34;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g stroke="var(--mf-grid-minor)" strokeWidth={1}>
        {minorX.map((x) => (
          <line key={`mx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={frame.height} />
        ))}
        {minorY.map((y) => (
          <line key={`my${y}`} x1={0} x2={frame.width} y1={sy(y)} y2={sy(y)} />
        ))}
      </g>
      <g stroke="var(--mf-grid-major)" strokeWidth={1}>
        {xt.map((x) => (
          <line key={`gx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={frame.height} />
        ))}
        {yt.map((y) => (
          <line key={`gy${y}`} x1={0} x2={frame.width} y1={sy(y)} y2={sy(y)} />
        ))}
      </g>
      <g stroke="var(--mf-axis)" strokeWidth={1.25}>
        {view.yMin <= 0 && view.yMax >= 0 && <line x1={0} x2={frame.width} y1={sy(0)} y2={sy(0)} />}
        {view.xMin <= 0 && view.xMax >= 0 && <line x1={sx(0)} x2={sx(0)} y1={0} y2={frame.height} />}
      </g>
      <g fill="var(--mf-ink-faint)" fontSize={11} fontFamily="var(--font-sans)" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {/* Far enough from both axes to stay clear of a point or a handle there. */}
        {xt
          .filter((x) => x !== 0 && sx(x) > 10 && sx(x) < frame.width - 10)
          .map((x) => (
            <text key={`lx${x}`} x={sx(x)} y={xTicks ? frame.height - 6 : labelYBelow ? axisY + 16 : axisY - 5} textAnchor="middle">
              {xTicks ? xTicks.format(x) : formatNumber(x, 6)}
            </text>
          ))}
        {yt
          .filter((y) => y !== 0 && sy(y) > 10 && sy(y) < frame.height - 8)
          .map((y) => (
            <text key={`ly${y}`} x={yTicks ? 6 : labelXLeft ? axisX - 9 : axisX + 9} y={sy(y) + 4} textAnchor={labelXLeft ? 'end' : 'start'}>
              {yTicks ? yTicks.format(y) : formatNumber(y, 6)}
            </text>
          ))}
      </g>
    </g>
  );
}

const pathOf = (segments: Point[][], sx: (x: number) => number, sy: (y: number) => number): string =>
  segments.map((seg) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join('')).join('');

interface CurveProps {
  readonly fn: (x: number) => number;
  readonly color: string;
  readonly width?: number;
  readonly dash?: string;
  readonly label?: string;
  /** Draw only this part of the graph. */
  readonly from?: number;
  readonly to?: number;
  /** For a curve with more detail than the usual sampling can follow. */
  readonly samples?: number;
}

export function Curve({ fn, color, width = 2, dash, label, from = -Infinity, to = Infinity, samples }: CurveProps) {
  const { view, frame, sx, sy } = usePlot();
  const d = useMemo(() => {
    const [xMin, xMax] = [Math.max(from, view.xMin), Math.min(to, view.xMax)];
    return xMin < xMax ? pathOf(samplePlot(fn, { ...view, xMin, xMax, samples: samples ?? Math.min(1200, Math.max(200, frame.width / 1.5)) }), sx, sy) : '';
  }, [fn, from, to, samples, view, frame, sx, sy]);
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" aria-label={label} pointerEvents="none" />;
}

const xAxis = (): number => 0;

/** The region between y = f(x) and y = g(x), by default the x-axis, from `from` to `to`. */
export function Area({ f, g = xAxis, from, to, color, opacity = 0.2 }: { f: (x: number) => number; g?: (x: number) => number; from: number; to: number; color: string; opacity?: number }) {
  const { view, sx, sy } = usePlot();
  const d = useMemo(() => {
    const [xMin, xMax] = [Math.max(from, view.xMin), Math.min(to, view.xMax)];
    return xMin < xMax ? pathOf(sampleRegion(f, g, { ...view, xMin, xMax, samples: Math.max(60, (sx(xMax) - sx(xMin)) / 1.5) }), sx, sy) : '';
  }, [f, g, from, to, view, sx, sy]);
  return <path d={d} fill={color} fillOpacity={opacity} pointerEvents="none" />;
}

interface Placement {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
  readonly anchor: 'start' | 'end';
}

/** Where a name fits beside the curve, as close as possible to the edge of the view and preferably clear of the x-axis and its numbers. */
function besideCurve(fn: (x: number) => number, right: boolean, { frame, wx, sy }: PlotContextValue): Placement | null {
  const at = (px: number): number => wx(right ? frame.width - px : px);
  const [inward, outward] = right ? (['end', 'start'] as const) : (['start', 'end'] as const);
  const out = right ? 10 : -10;
  let clear: Placement | null = null;
  let cramped: Placement | null = null;
  for (let px = 12; px < frame.width; px += 4) {
    const y = sy(fn(at(px)));
    if (!(y > 24 && y < frame.height - 24)) continue;
    // Above a curve that falls towards the middle and below one that rises, so the letters
    // do not cross it. There is room on both sides of one that is almost level.
    const fall = sy(fn(at(px + 20))) - y;
    const sides = fall > 4 ? [-9] : fall < -4 ? [19] : fall > 0 ? [-9, 19] : [19, -9];
    // A little towards the middle, where a steep curve is further away.
    const places: Placement[] = sides.map((dy) => ({ x: at(px), y: fn(at(px)), dx: right ? -5 : 5, dy, anchor: inward }));
    // The foot of a steep curve has room on its outer side.
    if (Math.abs(fall) > 4 && px > 28) places.push({ x: at(px), y: fn(at(px)), dx: out, dy: fall > 0 ? 12 : -4, anchor: outward });
    for (const place of places) {
      const below = y + place.dy - 4 - sy(0);
      if (below < -11 || below > 26) {
        // Along the axis, a curve cannot be told from others that run there too.
        if (Math.abs(y - sy(0)) > 8) return place;
        clear ??= place;
      } else cramped ??= place;
    }
  }
  return clear ?? cramped;
}

/** The name of a curve at the left or right edge of the view. */
export function CurveLabel({ fn, side = 'right', color, children }: { fn: (x: number) => number; side?: 'left' | 'right'; color: string; children: ReactNode }) {
  const plot = usePlot();
  const at = useMemo(() => besideCurve(fn, side === 'right', plot), [fn, side, plot]);
  return at && <PlotText {...at} color={color}>{children}</PlotText>;
}

/** A straight line through (x0, y0) with the given slope, clipped to the view. */
export function InfiniteLine({ x0, y0, slope, color, width = 1.75, dash }: { x0: number; y0: number; slope: number; color: string; width?: number; dash?: string }) {
  const { view, sx, sy } = usePlot();
  if (!Number.isFinite(slope) || !Number.isFinite(y0)) return null;
  const xa = view.xMin - (view.xMax - view.xMin);
  const xb = view.xMax + (view.xMax - view.xMin);
  return (
    <line
      x1={sx(xa)}
      y1={sy(y0 + slope * (xa - x0))}
      x2={sx(xb)}
      y2={sy(y0 + slope * (xb - x0))}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      pointerEvents="none"
    />
  );
}

export function Segment({ a, b, color, width = 1.5, dash }: { a: readonly [number, number]; b: readonly [number, number]; color: string; width?: number; dash?: string }) {
  const { sx, sy } = usePlot();
  if (![...a, ...b].every(Number.isFinite)) return null;
  return <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} stroke={color} strokeWidth={width} strokeDasharray={dash} pointerEvents="none" />;
}

/** A curve given by its points, e.g. a numerical solution. */
export function Polyline({ points, color, width = 2, dash }: { points: readonly Point[]; color: string; width?: number; dash?: string }) {
  const { view, sx, sy } = usePlot();
  const d = useMemo(() => pathOf([points.map(([x, y]) => [x, nearView(view, y)] as const)], sx, sy), [points, view, sx, sy]);
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />;
}

/** An arrow from `from` (the origin by default) to `to`. */
export function Vector({ from = [0, 0], to, color, width = 2, dash }: { from?: readonly [number, number]; to: readonly [number, number]; color: string; width?: number; dash?: string }) {
  const { sx, sy } = usePlot();
  const [x1, y1, x2, y2] = [sx(from[0]), sy(from[1]), sx(to[0]), sy(to[1])];
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) return null;
  const head = Math.min(10, length / 2);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const [bx, by] = [x2 - ux * head, y2 - uy * head];
  return (
    <g pointerEvents="none">
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} />
      <polygon points={`${x2},${y2} ${bx - uy * head * 0.4},${by + ux * head * 0.4} ${bx + uy * head * 0.4},${by - ux * head * 0.4}`} fill={color} />
    </g>
  );
}

/** A circle in world coordinates, drawn as an ellipse if the axes have different scales. */
export function Circle({ x = 0, y = 0, r, color, width = 1.25, dash }: { x?: number; y?: number; r: number; color: string; width?: number; dash?: string }) {
  const { sx, sy } = usePlot();
  return <ellipse cx={sx(x)} cy={sy(y)} rx={Math.abs(sx(x + r) - sx(x))} ry={Math.abs(sy(y + r) - sy(y))} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} pointerEvents="none" />;
}

/** The angle from the positive x-axis to the direction `theta`, as an arc around the origin. */
export function AngleArc({ theta, radius = 26, color }: { theta: number; radius?: number; color: string }) {
  const { sx, sy } = usePlot();
  const [cx, cy] = [sx(0), sy(0)];
  if (Math.abs(theta) < 0.02) return null;
  const end = [cx + radius * Math.cos(theta), cy - radius * Math.sin(theta)];
  return <path d={`M${cx + radius},${cy} A${radius},${radius} 0 ${Math.abs(theta) > Math.PI ? 1 : 0} ${theta > 0 ? 0 : 1} ${end[0]!.toFixed(2)},${end[1]!.toFixed(2)}`} fill="none" stroke={color} strokeWidth={2} pointerEvents="none" />;
}

/** A point. An open one marks where a graph has a hole. */
export function Dot({ x, y, color, r = 4, open = false }: { x: number; y: number; color: string; r?: number; open?: boolean }) {
  const { sx, sy } = usePlot();
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return <circle cx={sx(x)} cy={sy(y)} r={r} fill={open ? 'var(--mf-bg)' : color} stroke={color} strokeWidth={open ? 2 : 0} pointerEvents="none" />;
}

export function PlotText({ x, y, children, color = 'var(--mf-ink-muted)', dx = 0, dy = 0, anchor = 'start' }: { x: number; y: number; children: ReactNode; color?: string; dx?: number; dy?: number; anchor?: 'start' | 'middle' | 'end' }) {
  const { sx, sy } = usePlot();
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return (
    <text x={sx(x) + dx} y={sy(y) + dy} fill={color} fontSize={13} fontFamily="var(--font-serif)" fontStyle="italic" textAnchor={anchor} pointerEvents="none" paintOrder="stroke" stroke="var(--mf-bg)" strokeWidth={4}>
      {children}
    </text>
  );
}

/** What a handle looks like: a ring in the colour of its object, a larger area to grab and a focus ring. */
function HandleMark({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={20} fill="transparent" />
      <circle className="handle-ring opacity-0" cx={cx} cy={cy} r={12} fill="none" stroke="var(--mf-focus)" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={6.5} fill="var(--mf-bg)" stroke={color} strokeWidth={2.5} />
    </>
  );
}

/**
 * A point the learner can move along the x-axis (by pointer or arrow keys).
 * `y` gives its height, typically f(x). Exposed as an ARIA slider.
 */
export function XHandle({
  x,
  y,
  onChange,
  color,
  label,
  min,
  max,
  step = 0.05,
  valueText,
}: {
  x: number;
  y: number;
  onChange: (x: number) => void;
  color: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  valueText?: string;
}) {
  const { view, sx, sy, clientToWorld } = usePlot();
  const lo = min ?? view.xMin;
  const hi = max ?? view.xMax;
  const clamp = (v: number): number => Math.min(hi, Math.max(lo, v));
  const dragging = useRef<number | null>(null);
  // Keep the element mounted during a drag across an asymptote, but leave
  // off-screen handles out of the tab order until they are visible again.
  const visible = containsPoint(view, x, y);
  const cx = visible ? sx(x) : 0;
  const cy = visible ? sy(y) : 0;
  return (
    <g
      role="slider"
      visibility={visible ? undefined : 'hidden'}
      tabIndex={visible ? 0 : -1}
      aria-label={label}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuenow={x}
      aria-valuetext={valueText ?? formatNumber(x)}
      className="cursor-ew-resize touch-none outline-none [&:focus-visible_.handle-ring]:opacity-100"
      onPointerDown={(e) => {
        e.stopPropagation();
        dragging.current = e.pointerId;
        (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (dragging.current !== e.pointerId) return;
        onChange(clamp(clientToWorld(e.clientX, e.clientY)[0]));
      }}
      onLostPointerCapture={() => {
        dragging.current = null;
      }}
      onKeyDown={(e) => {
        const big = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(Number((x + step * big).toFixed(6))));
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(Number((x - step * big).toFixed(6))));
        else if (e.key === 'Home') onChange(lo);
        else if (e.key === 'End') onChange(hi);
        else return;
        e.preventDefault();
      }}
    >
      <HandleMark cx={cx} cy={cy} color={color} />
    </g>
  );
}

/**
 * A point the learner can move freely in the plane. The arrow keys move it in
 * all four directions. ARIA has no two-dimensional slider, so `valueText`
 * states both coordinates; number fields beside the plot offer the same control.
 */
export function PointHandle({
  x,
  y,
  onChange,
  color,
  label,
  valueText,
  step = 0.1,
  snap,
}: {
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  color: string;
  label: string;
  valueText: string;
  step?: number;
  /** Round pointer positions to this grid. */
  snap?: number;
}) {
  const { view, sx, sy, clientToWorld } = usePlot();
  const dragging = useRef<number | null>(null);
  const round = (v: number, unit: number): number => Number((Math.round(v / unit) * unit).toFixed(6));
  const move = (nx: number, ny: number, unit: number): void =>
    onChange(round(Math.min(view.xMax, Math.max(view.xMin, nx)), unit), round(Math.min(view.yMax, Math.max(view.yMin, ny)), unit));
  const visible = containsPoint(view, x, y);
  const cx = visible ? sx(x) : 0;
  const cy = visible ? sy(y) : 0;
  return (
    <g
      role="slider"
      visibility={visible ? undefined : 'hidden'}
      tabIndex={visible ? 0 : -1}
      aria-label={label}
      aria-valuemin={view.xMin}
      aria-valuemax={view.xMax}
      aria-valuenow={x}
      aria-valuetext={valueText}
      className="cursor-move touch-none outline-none [&:focus-visible_.handle-ring]:opacity-100"
      onPointerDown={(e) => {
        e.stopPropagation();
        dragging.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (dragging.current !== e.pointerId) return;
        const [wx, wy] = clientToWorld(e.clientX, e.clientY);
        move(wx, wy, snap ?? 0.01);
      }}
      onLostPointerCapture={() => {
        dragging.current = null;
      }}
      onKeyDown={(e) => {
        const d = step * (e.shiftKey ? 5 : 1);
        if (e.key === 'ArrowRight') move(x + d, y, step);
        else if (e.key === 'ArrowLeft') move(x - d, y, step);
        else if (e.key === 'ArrowUp') move(x, y + d, step);
        else if (e.key === 'ArrowDown') move(x, y - d, step);
        else return;
        e.preventDefault();
      }}
    >
      <HandleMark cx={cx} cy={cy} color={color} />
    </g>
  );
}

/**
 * A point the learner can move around a circle with its centre at the origin.
 * Angles are in degrees, and the pointer moves in whole degrees. The arrow keys
 * go to the next multiple of 5°, with Shift to the next multiple of 30°.
 */
export function AngleHandle({
  degrees,
  radius = 1,
  onChange,
  color,
  label,
  valueText,
  min = 0,
  max = 360,
}: {
  degrees: number;
  radius?: number;
  onChange: (degrees: number) => void;
  color: string;
  label: string;
  valueText: string;
  min?: number;
  max?: number;
}) {
  const { sx, sy, clientToWorld } = usePlot();
  const dragging = useRef<number | null>(null);
  const theta = (degrees * Math.PI) / 180;
  const clamp = (v: number): number => Math.min(max, Math.max(min, v));
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={degrees}
      aria-valuetext={valueText}
      className="cursor-move touch-none outline-none [&:focus-visible_.handle-ring]:opacity-100"
      onPointerDown={(e) => {
        e.stopPropagation();
        dragging.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (dragging.current !== e.pointerId) return;
        const [x, y] = clientToWorld(e.clientX, e.clientY);
        onChange(Math.round(continueAngle((Math.atan2(y, x) * 180) / Math.PI, degrees, min, max)));
      }}
      onLostPointerCapture={() => {
        dragging.current = null;
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 30 : 5;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(clamp(step * Math.floor(degrees / step + 1)));
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(clamp(step * Math.ceil(degrees / step - 1)));
        else if (e.key === 'Home') onChange(min);
        else if (e.key === 'End') onChange(max);
        else return;
        e.preventDefault();
      }}
    >
      <HandleMark cx={sx(radius * Math.cos(theta))} cy={sy(radius * Math.sin(theta))} color={color} />
    </g>
  );
}
