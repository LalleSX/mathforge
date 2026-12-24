import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, Plot, PlotText, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { evaluateTaylor, taylorCoefficients } from '@/engine/numerics/jet.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { texPolynomial } from '@/lib/texPolynomial.ts';
import { SliderField } from './SliderField.tsx';
import { useFunction } from './useFunction.ts';

const DEFAULT_VIEW: Viewport = { xMin: -5, xMax: 5, yMin: -3, yMax: 3 };

/** f with its Taylor polynomial Tₙ. The learner moves x₀ and x and chooses n. */
export function TaylorWidget({ fn, x0: initialX0, n: initialN, maxOrder = 9, view = DEFAULT_VIEW }: { fn: string; x0: number; n: number; maxOrder?: number; view?: Viewport }) {
  const F = useFunction(fn);
  const initialX = Math.min(view.xMax, initialX0 + (view.xMax - view.xMin) / 5);
  const [x0, setX0] = useState(initialX0);
  const [n, setN] = useState(initialN);
  const [x, setX] = useState(initialX);
  const coefficients = useMemo(() => taylorCoefficients(F.expr, x0, n), [F, x0, n]);
  const T = useCallback((t: number) => (coefficients ? evaluateTaylor(coefficients, x0, t) : NaN), [coefficients, x0]);
  const error = Math.abs(F.f(x) - T(x));

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} label={`f(x) = ${fn} og Taylorpolynomiet af orden ${n} med udviklingspunkt ${formatNumber(x0)}`}>
        <Curve fn={F.f} color="var(--mf-fn)" />
        <Curve fn={T} color="var(--mf-tangent)" />
        <Segment a={[x, F.f(x)]} b={[x, T(x)]} color="var(--mf-delta)" width={3} />
        <Dot x={x} y={T(x)} color="var(--mf-tangent)" r={3.5} />
        <PlotText x={x0} y={F.f(x0)} dx={10} dy={20} color="var(--mf-tangent)">x₀</PlotText>
        <PlotText x={x} y={F.f(x)} dx={11} dy={-9} color="var(--mf-delta)">x</PlotText>
        {/* On f, because Tₙ(x) soon leaves the picture. */}
        <XHandle x={x} y={F.f(x)} onChange={setX} color="var(--mf-delta)" label="Punktet x, hvor fejlen måles" valueText={`x = ${formatNumber(x)}, fejlen er ${formatNumber(error, 3)}`} />
        <XHandle x={x0} y={F.f(x0)} onChange={setX0} color="var(--mf-tangent)" label="Udviklingspunktet x₀" />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <SliderField label={<>Orden <Tex latex="n" /></>} name="Orden n" value={n} onChange={setN} min={0} max={maxOrder} step={1} color="var(--mf-tangent)" />
        <div className="text-tangent">
          {coefficients ? <Tex display latex={`T_{${n}}(x) ${texPolynomial(coefficients, x0)}`} /> : <p className="text-warn">Funktionen kan ikke udvikles i dette punkt.</p>}
        </div>
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 border-t border-line pt-3">
          <dt><Tex latex={`f(${texNumber(x, 3)})`} /></dt>
          <dd className="text-right tabular-nums">{formatNumber(F.f(x), 6)}</dd>
          <dt className="text-tangent"><Tex latex={`T_{${n}}(${texNumber(x, 3)})`} /></dt>
          <dd className="text-right text-tangent tabular-nums">{formatNumber(T(x), 6)}</dd>
          <dt className="text-delta">Fejl</dt>
          <dd className="text-right text-delta tabular-nums">{formatNumber(error, 3)}</dd>
        </dl>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setX0(initialX0); setN(initialN); setX(initialX); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
