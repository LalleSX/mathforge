import { useMemo } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Area, Segment, usePlot, XHandle } from '@/components/plot/Plot.tsx';
import type { SignedArea } from '@/engine/numerics/signedArea.ts';
import { signedArea } from '@/engine/numerics/signedArea.ts';
import { niceStep } from '@/engine/visualization/viewport.ts';

export interface Bounds {
  readonly from: number;
  readonly to: number;
}

/** The region between the graph and the x-axis, or null when it is not wanted. */
export function useRegion(f: ((x: number) => number) | null, { from, to }: Bounds): SignedArea | null {
  return useMemo(() => f && signedArea(f, from, to), [f, from, to]);
}

/** The region with its two movable ends. The part below the axis is paler, because it counts as negative. */
export function IntegralOverlay({ f, region, bounds, onChange, color }: { f: (x: number) => number; region: SignedArea; bounds: Bounds; onChange: (bounds: Bounds) => void; color: string }) {
  const { view } = usePlot();
  const step = niceStep(view.xMax - view.xMin, 100);
  // Room to grab either end when they are close.
  const gap = 4 * step;
  const snap = (x: number): number => Number((Math.round(x / step) * step).toFixed(9));
  const axis = Math.min(view.yMax, Math.max(view.yMin, 0));
  const { from, to } = bounds;
  const say = region.converged ? `integralet er cirka ${formatNumber(region.above - region.below)}` : 'integralet kan ikke beregnes';
  return (
    <>
      {region.parts.map((p) => <Area key={p.a} f={f} from={p.a} to={p.b} color={color} opacity={p.sign > 0 ? 0.26 : 0.12} />)}
      {[from, to].map((x, i) => <Segment key={i} a={[x, axis]} b={[x, f(x)]} color={color} dash="4 3" />)}
      <XHandle x={from} y={axis} onChange={(x) => onChange({ from: Math.min(to - gap, snap(x)), to })} max={to - gap} step={step} color={color} label="Integralets nedre grænse x₁" valueText={`x₁ = ${formatNumber(from)}, ${say}`} />
      <XHandle x={to} y={axis} onChange={(x) => onChange({ from, to: Math.max(from + gap, snap(x)) })} min={from + gap} step={step} color={color} label="Integralets øvre grænse x₂" valueText={`x₂ = ${formatNumber(to)}, ${say}`} />
    </>
  );
}
