import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Point } from '@/engine/numerics/plot.ts';
import { samplePlot } from '@/engine/numerics/plot.ts';
import type { Frame, Viewport } from '@/engine/visualization/viewport.ts';
import { containsPoint, niceStep, pan, ticks, toScreenX, toScreenY, toWorldX, toWorldY, zoomAt } from '@/engine/visualization/viewport.ts';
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

export interface PlotProps {
  readonly view: Viewport;
  /** Enables drag-to-pan and wheel zoom. */
  readonly onViewChange?: (v: Viewport) => void;
  /** Let the surrounding illustration supply its own background and axes. */
  readonly bare?: boolean;
  readonly onFrameChange?: (frame: Frame) => void;
  /** Height as a fraction of the width (default 0.62), clamped to [minHeight, maxHeight]. */
  readonly aspect?: number;
  readonly minHeight?: number;
  readonly maxHeight?: number;
  /** Accessible description of the figure. */
  readonly label: string;
  readonly children?: ReactNode;
  readonly className?: string;
}

export function Plot({ view, onViewChange, bare, onFrameChange, aspect = 0.62, minHeight = 220, maxHeight = 560, label, children, className = '' }: PlotProps) {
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
            {!bare && <GraphPaper />}
            {children}
          </PlotContext.Provider>
        </svg>
      )}
      {width === 0 && <div style={{ height: minHeight }} />}
    </div>
  );
}

/** Millimetre grid, axes and tick labels. */
function GraphPaper() {
  const { view, frame, sx, sy } = usePlot();
  const targetX = Math.max(3, Math.round(frame.width / 90));
  const targetY = Math.max(3, Math.round(frame.height / 70));
  const stepX = niceStep(view.xMax - view.xMin, targetX);
  const stepY = niceStep(view.yMax - view.yMin, targetY);
  const xt = ticks(view.xMin, view.xMax, targetX);
  const yt = ticks(view.yMin, view.yMax, targetY);
  const minor = (min: number, max: number, step: number): number[] => ticks(min, max, Math.round((max - min) / (step / 5)));
  const axisY = Math.min(Math.max(sy(0), 0), frame.height);
  const axisX = Math.min(Math.max(sx(0), 0), frame.width);
  const labelYBelow = axisY < frame.height - 16;
  const labelXLeft = axisX > 30;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <g stroke="var(--mf-grid-minor)" strokeWidth={1}>
        {minor(view.xMin, view.xMax, stepX).map((x) => (
          <line key={`mx${x}`} x1={sx(x)} x2={sx(x)} y1={0} y2={frame.height} />
        ))}
        {minor(view.yMin, view.yMax, stepY).map((y) => (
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
        {xt
          .filter((x) => x !== 0 && sx(x) > 10 && sx(x) < frame.width - 10)
          .map((x) => (
            <text key={`lx${x}`} x={sx(x)} y={labelYBelow ? axisY + 13 : axisY - 5} textAnchor="middle">
              {formatNumber(x, 6)}
            </text>
          ))}
        {yt
          .filter((y) => y !== 0 && sy(y) > 10 && sy(y) < frame.height - 8)
          .map((y) => (
            <text key={`ly${y}`} x={labelXLeft ? axisX - 5 : axisX + 5} y={sy(y) + 4} textAnchor={labelXLeft ? 'end' : 'start'}>
              {formatNumber(y, 6)}
            </text>
          ))}
      </g>
    </g>
  );
}

const pathOf = (segments: Point[][], sx: (x: number) => number, sy: (y: number) => number): string =>
  segments.map((seg) => seg.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join('')).join('');

export function Curve({ fn, color, width = 2, dash, label }: { fn: (x: number) => number; color: string; width?: number; dash?: string; label?: string }) {
  const { view, frame, sx, sy } = usePlot();
  const d = useMemo(
    () => pathOf(samplePlot(fn, { ...view, samples: Math.min(1200, Math.max(200, frame.width / 1.5)) }), sx, sy),
    [fn, view, frame, sx, sy],
  );
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" strokeLinecap="round" aria-label={label} pointerEvents="none" />;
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
  return <line x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} stroke={color} strokeWidth={width} strokeDasharray={dash} pointerEvents="none" />;
}

export function Dot({ x, y, color, r = 4 }: { x: number; y: number; color: string; r?: number }) {
  const { sx, sy } = usePlot();
  if (!Number.isFinite(y)) return null;
  return <circle cx={sx(x)} cy={sy(y)} r={r} fill={color} pointerEvents="none" />;
}

export function PlotText({ x, y, children, color = 'var(--mf-ink-muted)', dx = 0, dy = 0, anchor = 'start' }: { x: number; y: number; children: ReactNode; color?: string; dx?: number; dy?: number; anchor?: 'start' | 'middle' | 'end' }) {
  const { sx, sy } = usePlot();
  if (!Number.isFinite(y)) return null;
  return (
    <text x={sx(x) + dx} y={sy(y) + dy} fill={color} fontSize={13} fontFamily="var(--font-serif)" fontStyle="italic" textAnchor={anchor} pointerEvents="none" paintOrder="stroke" stroke="var(--mf-bg)" strokeWidth={4}>
      {children}
    </text>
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
      <circle cx={cx} cy={cy} r={20} fill="transparent" />
      <circle className="handle-ring opacity-0" cx={cx} cy={cy} r={12} fill="none" stroke="var(--mf-focus)" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={6.5} fill="var(--mf-bg)" stroke={color} strokeWidth={2.5} />
    </g>
  );
}
