import { useCallback, useId, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Dot, Plot, PointHandle, Polyline, usePlot } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { evaluate } from '@/engine/expressions/evaluate.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import { parseText } from '@/engine/expressions/text.ts';
import type { Slope } from '@/engine/numerics/ode.ts';
import { euler, solutionCurve } from '@/engine/numerics/ode.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texNumber, texRelation } from '@/lib/texNumber.ts';
import { NumberField } from './NumberField.tsx';

const STEPS = [1, 0.5, 0.25, 0.1, 0.05];

/** Short line segments with the slope the equation prescribes at each grid point. */
function Field({ f }: { f: Slope }) {
  const { view, frame, sx, sy } = usePlot();
  const d = useMemo(() => {
    const gap = Math.max(20, Math.min(34, frame.width / 20));
    const [columns, rows] = [Math.floor(frame.width / gap), Math.floor(frame.height / gap)];
    const [ux, uy] = [frame.width / (view.xMax - view.xMin), frame.height / (view.yMax - view.yMin)];
    let path = '';
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const x = view.xMin + ((i + 0.5) / columns) * (view.xMax - view.xMin);
        const y = view.yMin + ((j + 0.5) / rows) * (view.yMax - view.yMin);
        const slope = f(x, y);
        if (!Number.isFinite(slope)) continue;
        const length = Math.hypot(ux, slope * uy);
        const [dx, dy] = [((ux / length) * gap) / 3, ((slope * uy) / length) * (gap / 3)];
        path += `M${(sx(x) - dx).toFixed(1)},${(sy(y) + dy).toFixed(1)}L${(sx(x) + dx).toFixed(1)},${(sy(y) - dy).toFixed(1)}`;
      }
    }
    return path;
  }, [f, view, frame, sx, sy]);
  return <path d={d} fill="none" stroke="var(--mf-deriv)" strokeOpacity={0.75} strokeWidth={1.4} strokeLinecap="round" pointerEvents="none" />;
}

/** The slope field of y' = f(x, y), the solution through a movable point and, on request, Euler's method. */
export function SlopeFieldWidget({ fn, x0: initialX, y0: initialY, h: initialH, view }: { fn: string; x0: number; y0: number; h?: number; view: Viewport }) {
  const expr = useMemo(() => parseText(fn), [fn]);
  const f = useCallback<Slope>((x, y) => evaluate(expr, { x, y }), [expr]);
  const [point, setPoint] = useState<readonly [number, number]>([initialX, initialY]);
  const [h, setH] = useState(initialH ?? 0.5);
  const [showEuler, setShowEuler] = useState(initialH !== undefined);
  const checkbox = useId();
  const [x0, y0] = point;
  const solution = useMemo(() => solutionCurve(f, x0, y0, view.xMin, view.xMax, 1e4), [f, x0, y0, view]);
  const steps = Math.max(0, Math.floor((view.xMax - x0) / h + 1e-9));
  const approximation = useMemo(() => euler(f, x0, y0, h, steps), [f, x0, y0, h, steps]);
  const slope = f(x0, y0);
  const last = approximation.at(-1)!;
  const exact = solution.length ? interpolate(solution, last[0]) : NaN;

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <Plot view={view} label={`Hældningsfelt for y′ = ${fn} med løsningskurven gennem (${formatNumber(x0)}; ${formatNumber(y0)})`}>
        <Field f={f} />
        <Polyline points={solution} color="var(--mf-tangent)" width={2.5} />
        {showEuler && (
          <>
            <Polyline points={approximation} color="var(--mf-secant)" />
            {approximation.length <= 60 && approximation.map(([x, y]) => <Dot key={x} x={x} y={y} color="var(--mf-secant)" r={3} />)}
          </>
        )}
        <PointHandle x={x0} y={y0} onChange={(x, y) => setPoint([x, y])} color="var(--mf-tangent)" label="Flyt begyndelsespunktet" valueText={`Punktet (${formatNumber(x0)}; ${formatNumber(y0)}), hældningen er ${formatNumber(slope, 3)}`} step={0.25} snap={0.05} />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <p className="text-base"><Tex latex={`y' = ${toLatex(expr, { decimalSeparator: ',' })}`} /></p>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <NumberField name="Begyndelsespunktets førstekoordinat x₀" label={<Tex latex="x_0" />} value={x0} onChange={(x) => setPoint([x, y0])} step={0.25} min={view.xMin} max={view.xMax} color="var(--mf-tangent)" />
          <NumberField name="Begyndelsesværdien y₀" label={<Tex latex="y_0" />} value={y0} onChange={(y) => setPoint([x0, y])} step={0.25} min={view.yMin} max={view.yMax} color="var(--mf-tangent)" />
        </div>
        <p className="text-deriv" aria-live="polite">
          Hældning i punktet: <Tex latex={`y' ${texRelation(slope, 3)} ${texNumber(slope, 3)}`} />
        </p>
        <div className="border-t border-line pt-3">
          <label htmlFor={checkbox} className="flex min-h-8 items-center gap-2 text-secant">
            <input id={checkbox} type="checkbox" checked={showEuler} onChange={(e) => setShowEuler(e.target.checked)} className="accent-[var(--mf-secant)]" />
            Vis Eulers metode
          </label>
          {showEuler && (
            <>
              <div role="group" aria-label="Skridtlængde h" className="mt-2 flex flex-wrap items-center gap-1">
                {STEPS.map((v) => (
                  <button key={v} type="button" aria-pressed={v === h} onClick={() => setH(v)} className={`min-h-8 rounded border px-2 py-1 text-xs tabular-nums ${v === h ? 'border-secant/60 text-secant' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink'}`}>
                    h = {formatNumber(v)}
                  </button>
                ))}
              </div>
              {steps > 0 && (
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 tabular-nums">
                  <dt className="text-secant">Euler, x = {formatNumber(last[0])}</dt>
                  <dd className="text-right text-secant">{formatNumber(last[1], 5)}</dd>
                  <dt className="text-tangent">Løsningskurven</dt>
                  <dd className="text-right text-tangent">{formatNumber(exact, 5)}</dd>
                  <dt>Forskel</dt>
                  <dd className="text-right">{formatNumber(Math.abs(last[1] - exact), 3)}</dd>
                </dl>
              )}
            </>
          )}
        </div>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setPoint([initialX, initialY]); setH(initialH ?? 0.5); setShowEuler(initialH !== undefined); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}

function interpolate(points: ReadonlyArray<readonly [number, number]>, x: number): number {
  const i = points.findIndex((p) => p[0] >= x - 1e-9);
  if (i < 0) return NaN;
  const b = points[i]!;
  const a = points[i - 1];
  if (!a || b[0] === a[0]) return b[1];
  return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}
