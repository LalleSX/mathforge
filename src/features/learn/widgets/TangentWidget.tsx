import { useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, InfiniteLine, Plot, PlotText, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texLine } from '@/lib/texNumber.ts';
import { NumberField } from './NumberField.tsx';
import { useFunction } from './useFunction.ts';

const DEFAULT_VIEW: Viewport = { xMin: -4, xMax: 4, yMin: -3, yMax: 3 };

function describeSlope(slope: number): string {
  if (!Number.isFinite(slope)) return 'Hældningen kan ikke beregnes i dette punkt.';
  if (slope === 0) return 'Tangenten er vandret, fordi f′(x₀) = 0.';
  if (Math.abs(slope) < 0.02) return 'Tangenten er næsten vandret, fordi f′(x₀) ≈ 0.';
  return slope > 0 ? 'Grafen stiger her, fordi f′(x₀) > 0.' : 'Grafen falder her, fordi f′(x₀) < 0.';
}

/** Graph of f with a tangent whose point of contact the learner moves. */
export function TangentWidget({ fn, x0: initialX0, view = DEFAULT_VIEW }: { fn: string; x0: number; view?: Viewport }) {
  const F = useFunction(fn);
  const [x0, setX0] = useState(initialX0);
  const y0 = F.f(x0);
  const slope = F.df(x0);
  const intercept = y0 - slope * x0;

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <Plot view={view} label={`Grafen for f(x) = ${fn} med tangenten i x = ${formatNumber(x0)}, hældning ${formatNumber(slope)}`}>
        <Curve fn={F.f} color="var(--mf-fn)" />
        <InfiniteLine x0={x0} y0={y0} slope={slope} color="var(--mf-tangent)" />
        <Dot x={x0} y={y0} color="var(--mf-tangent)" r={3} />
        <PlotText x={view.xMax} y={F.f(view.xMax - (view.xMax - view.xMin) * 0.04)} dx={-28} dy={-8} anchor="end">
          f
        </PlotText>
        <XHandle x={x0} y={y0} onChange={setX0} color="var(--mf-tangent)" label="Røringspunktets førstekoordinat x₀" />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <NumberField name="Røringspunktets førstekoordinat x₀" label={<Tex latex="x_0" />} value={x0} onChange={setX0} step={0.1} min={view.xMin} max={view.xMax} color="var(--mf-tangent)" />
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5">
          <dt>
            <Tex latex="f(x_0)" />
          </dt>
          <dd className="text-right tabular-nums">{formatNumber(y0)}</dd>
          <dt className="text-deriv">
            <Tex latex="f'(x_0)" />
          </dt>
          <dd className="text-right text-deriv tabular-nums">{formatNumber(slope)}</dd>
        </dl>
        <div className="border-t border-line pt-2.5">
          <div className="text-xs text-ink-faint">Tangentens ligning</div>
          <div className="mt-1 text-tangent">
            <Tex latex={texLine(slope, intercept)} />
          </div>
        </div>
        <p className="text-xs text-ink-muted" aria-live="polite">
          {describeSlope(slope)}
        </p>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => setX0(initialX0)}>
            Nulstil
          </Button>
        </div>
      </div>
    </div>
  );
}
