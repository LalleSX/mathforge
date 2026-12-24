import { useId, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Area, Curve, Dot, Plot, Segment, usePlot } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { nearView } from '@/engine/numerics/plot.ts';
import type { RiemannRule, Strip } from '@/engine/numerics/quadrature.ts';
import { quadrature, riemannStrips, riemannSum } from '@/engine/numerics/quadrature.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { viewOver, withRoom } from '@/engine/visualization/viewport.ts';
import { nearestStep } from '@/lib/steps.ts';
import { texNumber, texRelation } from '@/lib/texNumber.ts';
import { clean, texAngle } from './complexText.ts';
import { IntervalHandles } from './IntervalHandles.tsx';
import { SliderField } from './SliderField.tsx';
import { useFunction } from './useFunction.ts';

const RULES: ReadonlyArray<{ rule: RiemannRule; label: string }> = [
  { rule: 'left', label: 'Venstre' },
  { rule: 'right', label: 'Højre' },
  { rule: 'midpoint', label: 'Midtpunkt' },
  { rule: 'trapezoid', label: 'Trapez' },
];

/** Every number while each strip is visible, then steps that still make a difference. */
const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];

/** The strips as one path, because there can be a hundred of them, with dots where f decides the height. */
function Strips({ strips, rule }: { strips: readonly Strip[]; rule: RiemannRule }) {
  const { view, sx, sy } = usePlot();
  const defined = useMemo(() => strips.filter((s) => Number.isFinite(s.y0 + s.y1)), [strips]);
  const d = useMemo(() => {
    const point = (x: number, y: number): string => `${sx(x).toFixed(1)},${sy(nearView(view, y)).toFixed(1)}`;
    return defined.map((s) => `M${point(s.x0, 0)}L${point(s.x0, s.y0)}L${point(s.x1, s.y1)}L${point(s.x1, 0)}Z`).join('');
  }, [defined, view, sx, sy]);
  const width = defined[0] ? sx(defined[0].x1) - sx(defined[0].x0) : 0;
  return (
    <>
      <path d={d} fill="var(--mf-delta)" fillOpacity={0.22} stroke="var(--mf-delta)" strokeWidth={Math.min(1.25, width / 6)} strokeLinejoin="round" pointerEvents="none" />
      {width >= 14 &&
        defined.map((s) => (
          <g key={s.x0}>
            {rule !== 'right' && <Dot x={rule === 'midpoint' ? (s.x0 + s.x1) / 2 : s.x0} y={s.y0} color="var(--mf-delta)" r={2.75} />}
            {(rule === 'right' || rule === 'trapezoid') && <Dot x={s.x1} y={s.y1} color="var(--mf-delta)" r={2.75} />}
          </g>
        ))}
    </>
  );
}

/** The integral of f from a to b beside the sum of n strips. The learner chooses the end points, n and the rule. */
export function RiemannWidget({ fn, a: initialA, b: initialB, n: initialN, rule: initialRule = 'left', view: givenView }: { fn: string; a: number; b: number; n: number; rule?: RiemannRule; view?: Viewport }) {
  const F = useFunction(fn);
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);
  const [n, setN] = useState(initialN);
  const [rule, setRule] = useState(initialRule);
  const group = useId();
  const view = useMemo(() => withRoom(givenView ?? viewOver([F.f], initialA, initialB), [initialA, initialB]), [givenView, F, initialA, initialB]);
  const counts = useMemo(() => [...new Set([...COUNTS, initialN])].sort((p, q) => p - q), [initialN]);
  const strips = useMemo(() => riemannStrips(F.f, a, b, n, rule), [F, a, b, n, rule]);
  const integral = useMemo(() => quadrature(F.f, a, b), [F, a, b]);
  const exact = integral.converged ? clean(integral.value) : NaN;
  const rows = useMemo(
    () =>
      RULES.map((r) => {
        const sum = integral.converged ? riemannSum(F.f, a, b, n, r.rule) : NaN;
        return { ...r, sum: formatNumber(clean(sum), 6), difference: formatNumber(clean(sum - exact, Math.abs(exact)), 3) };
      }),
    [F, a, b, n, integral.converged, exact],
  );
  const chosen = rows.find((r) => r.rule === rule)!;
  // Without the rounding in b − a, so that 2,05 − 1,8 gives exactly 0,25.
  const dx = Number(((b - a) / n).toPrecision(12));
  const axis = Math.min(view.yMax, Math.max(view.yMin, 0));
  const say = integral.converged ? `summen er ${chosen.sum}, og integralet er cirka ${formatNumber(exact, 5)}` : 'integralet kan ikke beregnes';

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} aspect={0.8} label={`Grafen for f(x) = ${fn} med ${n} ${n === 1 ? 'strimmel' : 'strimler'} fra ${formatNumber(a)} til ${formatNumber(b)}. Regel: ${chosen.label}, ${say}.`}>
        <Area f={F.f} from={a} to={b} color="var(--mf-tangent)" />
        <Strips strips={strips} rule={rule} />
        <Curve fn={F.f} color="var(--mf-fn)" />
        <Segment a={[a, axis]} b={[b, axis]} color="var(--mf-tangent)" width={2.5} />
        <IntervalHandles a={a} b={b} onChangeA={setA} onChangeB={setB} color="var(--mf-tangent)" spoken={say} />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <p><Tex latex={`f(x) = ${F.written}`} /></p>
        <SliderField
          label={<>Delintervaller <Tex latex="n" /></>}
          name="Antal delintervaller n"
          value={nearestStep(counts, n)}
          onChange={(i) => setN(counts[i]!)}
          min={0}
          max={counts.length - 1}
          step={1}
          valueText={String(n)}
          spoken={`${n}, ${say}`}
        />
        <p className="text-delta"><Tex latex={`\\Delta x = \\frac{b - a}{n} ${texRelation(dx)} ${texNumber(dx)}`} /></p>
        <fieldset>
          <legend className="sr-only">Regel for strimlernes højde</legend>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="text-xs text-ink-faint">
                <th scope="col" className="py-1 text-left font-normal">Regel</th>
                <th scope="col" className="py-1 text-right font-normal">Sum</th>
                <th scope="col" className="py-1 text-right font-normal">Forskel</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.rule} className={`border-t border-line ${r.rule === rule ? 'text-delta' : ''}`}>
                  <th scope="row" className="text-left font-normal">
                    <label className="flex min-h-9 items-center gap-2 pointer-coarse:min-h-11">
                      <input type="radio" name={group} checked={r.rule === rule} onChange={() => setRule(r.rule)} className="accent-[var(--mf-delta)]" />
                      {r.label}
                    </label>
                  </th>
                  <td className="text-right">{r.sum}</td>
                  <td className="text-right">{r.difference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </fieldset>
        <div className="border-t border-line pt-3">
          {integral.converged ? (
            <>
              <p className="text-tangent"><Tex latex={`\\int_{${texAngle(a, 4)}}^{${texAngle(b, 4)}} f(x)\\,\\mathrm{d}x \\approx ${texNumber(exact, 6)}`} /></p>
              <p className="mt-1 text-xs text-ink-muted">Forskellen er summen minus integralet.</p>
            </>
          ) : (
            <p className="text-warn">Integralet kan ikke beregnes her. Funktionen skal være defineret og begrænset i hele intervallet.</p>
          )}
        </div>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setA(initialA); setB(initialB); setN(initialN); setRule(initialRule); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
