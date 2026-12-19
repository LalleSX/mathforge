import { useId, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, InfiniteLine, Plot, PlotText, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { differenceQuotient } from '@/engine/numerics/plot.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { useFunction } from './useFunction.ts';

const TABLE_H = [1, 0.5, 0.1, 0.01, 0.001, -0.001, -0.1, -1];
const DEFAULT_VIEW: Viewport = { xMin: -2, xMax: 4, yMin: -1, yMax: 6 };

/**
 * Secant through P = (x0, f(x0)) and Q = (x0 + h, f(x0 + h)). The tangent is
 * hidden until the learner chooses to show it, so the limit can be predicted.
 */
export function DifferenceQuotientWidget({ fn, x0, h: initialH, view = DEFAULT_VIEW }: { fn: string; x0: number; h: number; view?: Viewport }) {
  const F = useFunction(fn);
  const [h, setH] = useState(initialH);
  const [showTangent, setShowTangent] = useState(false);
  const sliderId = useId();
  const tangentId = useId();
  const y0 = F.f(x0);
  const x1 = x0 + h;
  const y1 = F.f(x1);
  const q = differenceQuotient(F.f, x0, h);
  const slope = F.df(x0);
  const setQ = (x: number): void => {
    const next = Number((x - x0).toFixed(3));
    setH(next === 0 ? (h > 0 ? -0.001 : 0.001) : next);
  };

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} label={`Sekant for f(x) = ${fn} gennem x = ${formatNumber(x0)} og x = ${formatNumber(x1)}, hældning ${formatNumber(q)}`}>
        <Curve fn={F.f} color="var(--mf-fn)" />
        {showTangent && <InfiniteLine x0={x0} y0={y0} slope={slope} color="var(--mf-tangent)" dash="6 5" />}
        <InfiniteLine x0={x0} y0={y0} slope={q} color="var(--mf-secant)" />
        <Segment a={[x0, y0]} b={[x1, y0]} color="var(--mf-delta)" width={2} />
        <Segment a={[x1, y0]} b={[x1, y1]} color="var(--mf-delta)" width={2} dash="4 3" />
        <PlotText x={(x0 + x1) / 2} y={y0} dy={y1 >= y0 ? 16 : -8} anchor="middle" color="var(--mf-delta)">
          Δx
        </PlotText>
        <PlotText x={x1} y={(y0 + y1) / 2} dx={8} color="var(--mf-delta)">
          Δy
        </PlotText>
        <Dot x={x0} y={y0} color="var(--mf-ink)" r={4.5} />
        <PlotText x={x0} y={y0} dx={-10} dy={-10} anchor="end" color="var(--mf-ink)">
          P
        </PlotText>
        <PlotText x={x1} y={y1} dx={10} dy={-10} color="var(--mf-secant)">
          Q
        </PlotText>
        <XHandle x={x1} y={y1} onChange={setQ} min={x0 - 2} max={x0 + 2} color="var(--mf-secant)" label="Punktet Q, førstekoordinat x₀ + h" step={0.01} valueText={`h = ${formatNumber(h)}`} />
      </Plot>

      <div className="flex flex-col gap-3 text-sm">
        <div>
          <label htmlFor={sliderId} className="flex items-baseline justify-between">
            <span className="text-delta">
              <Tex latex="h" />
            </span>
            <span className="tabular-nums text-delta">{formatNumber(h)}</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={-2}
            max={2}
            step={0.001}
            value={h}
            aria-label="Afstanden h med fortegn"
            aria-valuetext={formatNumber(h)}
            onChange={(e) => {
              const v = Number(e.target.value);
              setH(v === 0 ? (h > 0 ? -0.001 : 0.001) : v);
            }}
            className="w-full"
            style={{ ['--slider-color' as string]: 'var(--mf-delta)' }}
          />
          <div className="mt-1 flex flex-wrap gap-1">
            {[1, 0.1, 0.01, -0.5].map((v) => (
              <button key={v} type="button" onClick={() => setH(v)} className="min-h-8 rounded border border-line px-2 py-1 text-xs tabular-nums text-ink-muted hover:border-line-strong hover:text-ink">
                h = {formatNumber(v)}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-line pt-2.5">
          <Tex
            display
            latex={`\\frac{\\htmlClass{c-delta}{\\Delta y}}{\\htmlClass{c-delta}{\\Delta x}} = \\frac{f(${texNumber(x0)} ${h < 0 ? '-' : '+'} ${texNumber(Math.abs(h))}) - f(${texNumber(x0)})}{${texNumber(h)}} = \\htmlClass{c-secant}{${texNumber(q, 6)}}`}
          />
        </div>

        <label htmlFor={tangentId} className="flex items-center gap-2 text-ink-muted">
          <input id={tangentId} type="checkbox" checked={showTangent} onChange={(e) => setShowTangent(e.target.checked)} className="accent-[var(--mf-tangent)]" />
          Vis tangenten i <Tex latex="P" />
        </label>
        {showTangent && (
          <p className="text-tangent" aria-live="polite">
            Tangentens hældning: <Tex latex={`f'(${texNumber(x0)}) = ${texNumber(slope, 6)}`} />
          </p>
        )}

        <table className="w-full text-xs tabular-nums">
          <caption className="mb-1 text-left text-ink-faint">Differenskvotienter</caption>
          <thead>
            <tr className="text-ink-faint">
              <th scope="col" className="py-1 text-left font-normal">
                <span className="sr-only">Tilvækst h</span>
                <span aria-hidden="true"><Tex latex="h" /></span>
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                <span className="sr-only">Differenskvotient, ændring i y divideret med ændring i x</span>
                <span aria-hidden="true"><Tex latex="\Delta y / \Delta x" /></span>
              </th>
            </tr>
          </thead>
          <tbody>
            {TABLE_H.map((th) => (
              <tr key={th} className={`border-t border-line ${Math.abs(th - h) < 1e-12 ? 'text-secant' : ''}`}>
                <th scope="row" className="py-0.5 text-left font-normal">{formatNumber(th)}</th>
                <td className="py-0.5 text-right">{formatNumber(differenceQuotient(F.f, x0, th), 7)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div>
          <Button
            variant="ghost"
            icon="refresh"
            onClick={() => {
              setH(initialH);
              setShowTangent(false);
            }}
          >
            Nulstil
          </Button>
        </div>
      </div>
    </div>
  );
}
