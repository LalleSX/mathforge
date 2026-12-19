import { useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, InfiniteLine, Plot, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { NumberField } from './NumberField.tsx';
import { useFunction } from './useFunction.ts';

const DEFAULT_VIEW: Viewport = { xMin: -4, xMax: 4, yMin: -3, yMax: 3 };

/** f with its tangent above, f' below; both linked to the same x0. */
export function DerivativeGraphWidget({ fn, x0: initialX0, view = DEFAULT_VIEW }: { fn: string; x0: number; view?: Viewport }) {
  const F = useFunction(fn);
  const [x0, setX0] = useState(initialX0);
  const y0 = F.f(x0);
  const slope = F.df(x0);
  // Range for the f' plot: sample f' over the view and pad.
  const dView = useMemo<Viewport>(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const v = F.df(view.xMin + ((view.xMax - view.xMin) * i) / 200);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    if (!Number.isFinite(lo)) return view;
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
    const pad = Math.max(0.5, (hi - lo) * 0.12);
    return { xMin: view.xMin, xMax: view.xMax, yMin: Math.max(lo - pad, -50), yMax: Math.min(hi + pad, 50) };
  }, [F, view]);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="flex flex-col gap-1.5">
        <Plot view={view} aspect={0.42} minHeight={180} label={`Grafen for f(x) = ${fn} med tangent i x = ${formatNumber(x0)}`}>
          <Curve fn={F.f} color="var(--mf-fn)" />
          <InfiniteLine x0={x0} y0={y0} slope={slope} color="var(--mf-tangent)" />
          <XHandle x={x0} y={y0} onChange={setX0} color="var(--mf-tangent)" label="x₀ på grafen for f" />
        </Plot>
        <Plot view={dView} aspect={0.32} minHeight={150} label={`Grafen for den afledte funktion f′; f′(${formatNumber(x0)}) = ${formatNumber(slope)}`}>
          <Curve fn={F.df} color="var(--mf-deriv)" />
          <Segment a={[x0, 0]} b={[x0, slope]} color="var(--mf-deriv)" dash="3 3" width={1.25} />
          <Dot x={x0} y={slope} color="var(--mf-deriv)" r={4.5} />
          <XHandle x={x0} y={slope} onChange={setX0} color="var(--mf-deriv)" label="x₀ på grafen for f′" />
        </Plot>
      </div>
      <div className="flex flex-col gap-3 text-sm">
        <div>
          <Tex latex={`f(x) = ${F.latex}`} />
        </div>
        <div className="text-deriv">
          <Tex latex={`f'(x) = ${F.derivativeLatex}`} />
        </div>
        <NumberField name="Førstekoordinat x₀ på de to grafer" label={<Tex latex="x_0" />} value={x0} onChange={setX0} step={0.1} min={view.xMin} max={view.xMax} color="var(--mf-tangent)" />
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-2.5">
          <dt>
            <Tex latex="f(x_0)" />
          </dt>
          <dd className="text-right tabular-nums">{formatNumber(y0)}</dd>
          <dt className="text-deriv">
            <Tex latex="f'(x_0)" />
          </dt>
          <dd className="text-right text-deriv tabular-nums">{formatNumber(slope)}</dd>
        </dl>
        <p className="text-xs text-ink-muted" aria-live="polite">
          {Math.abs(slope) < 0.02 ? 'Vandret tangent: f′ skærer x-aksen.' : slope > 0 ? 'f′ > 0, så f er voksende omkring x₀.' : 'f′ < 0, så f er aftagende omkring x₀.'}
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
