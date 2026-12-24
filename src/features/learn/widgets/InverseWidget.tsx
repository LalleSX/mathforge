import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, InfiniteLine, Plot, PlotText, Polyline, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { Point } from '@/engine/numerics/plot.ts';
import { samplePlot } from '@/engine/numerics/plot.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { containsHandle, stretchAround, ticks } from '@/engine/visualization/viewport.ts';
import { texNumber, texRelation } from '@/lib/texNumber.ts';
import { clean, texAngle } from './complexText.ts';
import { NumberField } from './NumberField.tsx';
import { useFunction } from './useFunction.ts';
import { useEqualView } from './useSquareView.ts';

const DEFAULT_REGION: Viewport = { xMin: -4, xMax: 4, yMin: -4, yMax: 4 };

/** A square with the graph and its mirror image. A steep graph is cut off, so the rest stays readable. */
function squareAround(f: (x: number) => number, [from, to]: readonly [number, number]): Viewport {
  const length = to - from;
  const values = Array.from({ length: 101 }, (_, i) => f(from + (length * i) / 100)).filter(Number.isFinite);
  const min = Math.max(Math.min(from, ...values), to - 3 * length);
  const max = Math.min(Math.max(to, ...values), from + 3 * length);
  const air = 0.08 * (max - min);
  return { xMin: min - air, xMax: max + air, yMin: min - air, yMax: max + air };
}

/** f on an interval where it is one-to-one, and its inverse as the reflection of the graph in y = x. */
export function InverseWidget({ fn, x0, domain, view: givenView }: { fn: string; x0: number; domain?: readonly [number, number]; view?: Viewport }) {
  const F = useFunction(fn);
  const region = useMemo(() => givenView ?? (domain ? squareAround(F.f, domain) : DEFAULT_REGION), [givenView, domain, F]);
  const { view, onFrameChange } = useEqualView(region);
  const [from, to] = domain ?? [view.xMin, view.xMax];
  // Both the point and its mirror image stay in the picture.
  const visible = useCallback((x: number) => containsHandle(view, x, F.f(x)) && containsHandle(view, F.f(x), x), [view, F]);
  const start = useMemo(() => [x0, ...ticks(from, to)].find(visible) ?? x0, [x0, from, to, visible]);
  const [low, high] = useMemo(() => stretchAround(visible, start, from, to), [visible, start, from, to]);
  const [moved, setMoved] = useState<number | null>(null);
  const p = moved ?? start;
  const q = clean(F.f(p));
  const mirrored = useMemo(
    () => samplePlot(F.f, { ...view, xMin: from, xMax: to, samples: 400 }).map((segment) => segment.map(([x, y]): Point => [y, x])),
    [F, view, from, to],
  );
  // The names stand near the end of the graphs, on the side away from the line y = x.
  const u = low + 0.92 * (high - low);
  const v = F.f(u);
  const slope = F.df(u) || 0;
  const away = (v > u || slope < 0 ? -16 : 16) / Math.hypot(1, slope);
  const diagonal = 0.85 * Math.min(view.xMax, view.yMax);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} onFrameChange={onFrameChange} aspect={0.9} minHeight={260} label={`Grafen for f(x) = ${fn} og dens spejling i linjen y = x, som er grafen for den omvendte funktion`}>
        <InfiniteLine x0={0} y0={0} slope={1} color="var(--mf-ink-faint)" width={1.25} dash="6 5" />
        <PlotText x={diagonal} y={diagonal} dx={8} dy={14}>y = x</PlotText>
        {domain && <Curve fn={F.f} color="var(--mf-line-strong)" width={1.5} />}
        <Curve fn={F.f} from={from} to={to} color="var(--mf-fn)" />
        {mirrored.map((points, i) => <Polyline key={i} points={points} color="var(--mf-tangent)" />)}
        <PlotText x={u} y={v} dx={slope * away} dy={away + 4} anchor="middle" color="var(--mf-fn)">f</PlotText>
        <PlotText x={v} y={u} dx={-away} dy={-slope * away + 4} anchor="middle" color="var(--mf-tangent)">f⁻¹</PlotText>
        <Segment a={[p, q]} b={[q, p]} color="var(--mf-delta)" dash="4 3" />
        <Dot x={q} y={p} color="var(--mf-tangent)" r={5} />
        <XHandle x={p} y={q} onChange={(x) => setMoved(Number(x.toFixed(2)))} min={low} max={high} step={0.1} color="var(--mf-fn)" label="Punkt på grafen for f" valueText={`(${formatNumber(p)}; ${formatNumber(q)}), spejlbilledet er (${formatNumber(q)}; ${formatNumber(p)})`} />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <p>
          <Tex latex={`f(x) = ${F.written}`} />
          {domain && <>, <Tex latex={`${texAngle(from, 4)} \\le x \\le ${texAngle(to, 4)}`} /></>}
        </p>
        <NumberField name="Punktets førstekoordinat p" label={<Tex latex="p" />} value={p} onChange={setMoved} min={low} max={high} step={0.1} />
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 border-t border-line pt-3">
          <dt>Punkt på <Tex latex="f" /></dt>
          <dd className="text-right"><Tex latex={`f(${texNumber(p)}) ${texRelation(q)} ${texNumber(q)}`} /></dd>
          <dt className="text-tangent">Spejlet punkt</dt>
          <dd className="text-right text-tangent"><Tex latex={`f^{-1}(${texNumber(q)}) ${texRelation(q)} ${texNumber(p)}`} /></dd>
        </dl>
        <p className="text-ink-muted">Spejlingen bytter om på de to koordinater.</p>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => setMoved(null)}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
