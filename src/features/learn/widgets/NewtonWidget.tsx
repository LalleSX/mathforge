import { useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, Plot, PlotText, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { newtonIterations } from '@/engine/numerics/newton.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { useFunction } from './useFunction.ts';

const MAX_STEPS = 8;

/** Newton's method one tangent at a time, with the iterations in a table. */
export function NewtonWidget({ fn, x0: initialX0, view }: { fn: string; x0: number; view: Viewport }) {
  const F = useFunction(fn);
  const [x0, setX0] = useState(initialX0);
  const [steps, setSteps] = useState(1);
  const all = useMemo(() => newtonIterations(F.f, F.df, x0, MAX_STEPS), [F, x0]);
  const shown = all.slice(0, steps + 1);
  const last = all.at(-1)!;
  const finished = steps >= all.length - 1;
  const stuck = last.slope === 0 || !Number.isFinite(last.slope) || !Number.isFinite(last.fx);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Plot view={view} label={`Newtons metode for f(x) = ${fn} med startværdien ${formatNumber(x0)}, ${steps} skridt`}>
        <Curve fn={F.f} color="var(--mf-fn)" />
        {shown.map((p, i) => {
          const next = all[i + 1];
          return (
            <g key={i}>
              <Segment a={[p.x, 0]} b={[p.x, p.fx]} color="var(--mf-ink-faint)" dash="4 3" />
              {i < steps && next && <Segment a={[p.x, p.fx]} b={[next.x, 0]} color="var(--mf-tangent)" width={2} />}
              <Dot x={p.x} y={0} color="var(--mf-delta)" r={3.5} />
              {/* Below the tick labels, since iterates often land on them. */}
              {i < 3 && <PlotText x={p.x} y={0} dy={32} anchor="middle" color="var(--mf-delta)">{`x${'₀₁₂'[i]}`}</PlotText>}
            </g>
          );
        })}
        <XHandle x={x0} y={F.f(x0)} onChange={setX0} color="var(--mf-tangent)" label="Startværdien x₀" />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <p><Tex latex={`f(x) = ${F.latex}`} /></p>
        <table className="w-full tabular-nums">
          <caption className="sr-only">Iterationer i Newtons metode</caption>
          <thead>
            <tr className="text-xs text-ink-faint">
              <th scope="col" className="py-1 text-left font-normal"><Tex latex="n" /></th>
              <th scope="col" className="py-1 text-right font-normal"><Tex latex="x_n" /></th>
              <th scope="col" className="py-1 text-right font-normal"><Tex latex="f(x_n)" /></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p, i) => (
              <tr key={i} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal text-ink-muted">{i}</th>
                <td className="py-1 text-right text-delta">{formatNumber(p.x, 10)}</td>
                <td className="py-1 text-right">{formatNumber(p.fx, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-ink-muted" aria-live="polite">
          {finished && (stuck ? 'Metoden går i stå: Tangenten er vandret eller ikke defineret.' : Math.abs(last.fx) < 1e-9 ? 'Iterationerne er blevet stående. Det er løsningen med den nøjagtighed, computeren regner med.' : 'Efter otte skridt har iterationerne ikke fundet en løsning.')}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setSteps((s) => s + 1)} disabled={finished}>Næste skridt</Button>
          <Button onClick={() => setSteps((s) => Math.max(0, Math.min(s, all.length - 1) - 1))} disabled={steps === 0}>Et skridt tilbage</Button>
          <Button variant="ghost" icon="refresh" onClick={() => { setX0(initialX0); setSteps(1); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
