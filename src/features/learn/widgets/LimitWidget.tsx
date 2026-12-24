import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, Plot, PlotText, Segment } from '@/components/plot/Plot.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { approach, valueAt, valueNear } from '@/engine/numerics/limit.ts';
import { certainDigits, isUndefined } from '@/engine/numerics/roundoff.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { viewAround, withRoom } from '@/engine/visualization/viewport.ts';
import { formatRounded, TABLE_DIGITS } from '@/lib/formatRounded.ts';
import { logSteps, nearestStep } from '@/lib/steps.ts';
import { texAngle } from './complexText.ts';
import { commonLimit, sayLimit } from './limitText.ts';
import { SliderField } from './SliderField.tsx';
import { useFunction } from './useFunction.ts';

const POWERS = [0.1, 0.01, 0.001, 0.0001, 0.00001];
const SMALLEST = 1e-6;

/** f near x0, where it need not be defined, with the values at x0 − h and x0 + h as h becomes small. */
export function LimitWidget({ fn, x0, view: givenView }: { fn: string; x0: number; view?: Viewport }) {
  const F = useFunction(fn);
  const [left, right, at] = useMemo(() => [approach(F.expr, x0, -1), approach(F.expr, x0, 1), valueAt(F.expr, x0)], [F, x0]);
  const common = commonLimit(left, right);
  const defined = !isUndefined(at);
  const view = useMemo(() => {
    const limits = [left, right].flatMap((side) => (side.kind === 'value' ? [side.value] : []));
    return withRoom(givenView ?? viewAround(F.f, x0), [x0], limits);
  }, [givenView, F, x0, left, right]);
  const [steps, initialStep] = useMemo(() => {
    const [toLeft, toRight] = [x0 - view.xMin, view.xMax - x0];
    // Both points stay in the picture as a whole, except on a side where there is no graph.
    const room = left.kind === 'undefined' ? toRight : right.kind === 'undefined' ? toLeft : Math.min(toLeft, toRight);
    const all = logSteps(SMALLEST, 0.95 * room);
    return [all, nearestStep(all, room / 3)];
  }, [view, x0, left, right]);
  const [step, setStep] = useState(initialStep);
  const h = steps[step]!;

  // Very close to x0, rounding can make the values jump. A point is only drawn where that cannot be seen.
  const drawn = useCallback(
    (x: number) => {
      const { value, error } = valueNear(F.expr, x0, x - x0);
      const outside = value - error > view.yMax || value + error < view.yMin;
      return outside || error < (view.yMax - view.yMin) / 300 ? value : NaN;
    },
    [F, x0, view],
  );
  const start = (view.xMax - view.xMin) * 1e-4;
  const samples = left.kind === 'oscillating' || right.kind === 'oscillating' ? { samples: 4000 } : {};

  const row = (d: number) => {
    const values = [valueNear(F.expr, x0, -d), valueNear(F.expr, x0, d)] as const;
    return { h: d, before: formatRounded(values[0]), after: formatRounded(values[1]), blurred: values.some((v) => !isUndefined(v) && certainDigits(v) < TABLE_DIGITS) };
  };
  const current = row(h);
  const say = (value: string): string => (value === '–' ? 'ikke defineret' : value);
  // The table goes on from the value that h starts with.
  const rows = [current, ...POWERS.filter((d) => d < steps[initialStep]!).slice(0, 3).map(row)];
  const verdict = sayLimit(left, right, at, x0);
  const x = texAngle(x0, 6);
  const argument = (sign: '+' | '-'): string => (x0 === 0 ? `f(${sign === '-' ? '-' : ''}h)` : `f(${x} ${sign} h)`);
  const axis = Math.min(view.yMax, Math.max(view.yMin, 0));
  const atRight = view.xMax - x0 < 0.1 * (view.xMax - view.xMin);

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} aspect={0.8} label={`Grafen for f(x) = ${fn} omkring x = ${formatNumber(x0)}, med de to punkter i afstanden h = ${formatNumber(h)}`}>
        <Segment a={[x0, view.yMin]} b={[x0, view.yMax]} color="var(--mf-ink-faint)" dash="3 4" width={1} />
        <PlotText x={x0} y={view.yMax} dx={atRight ? -6 : 6} dy={17} anchor={atRight ? 'end' : 'start'}>x₀</PlotText>
        <Curve fn={drawn} to={x0 - start} color="var(--mf-fn)" {...samples} />
        <Curve fn={drawn} from={x0 + start} color="var(--mf-fn)" {...samples} />
        <Segment a={[x0 - h, axis]} b={[x0 + h, axis]} color="var(--mf-delta)" width={3} />
        {[x0 - h, x0 + h].map((p) => (
          <g key={p}>
            <Segment a={[p, axis]} b={[p, drawn(p)]} color="var(--mf-delta)" dash="4 3" />
            <Dot x={p} y={drawn(p)} color="var(--mf-delta)" r={4.5} />
          </g>
        ))}
        {common ? (
          <Dot x={x0} y={common.value} color="var(--mf-tangent)" r={5} open={!defined} />
        ) : (
          <>
            {left.kind === 'value' && <Dot x={x0} y={left.value} color="var(--mf-fn)" r={4.5} open />}
            {right.kind === 'value' && <Dot x={x0} y={right.value} color="var(--mf-fn)" r={4.5} open />}
            {defined && <Dot x={x0} y={at.value} color="var(--mf-fn)" r={4.5} />}
          </>
        )}
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <p><Tex latex={`\\displaystyle f(x) = ${F.written}`} /></p>
        <SliderField
          label={<>Afstand <Tex latex="h" /></>}
          name={`Afstanden h fra ${formatNumber(x0)}`}
          value={step}
          onChange={setStep}
          min={0}
          max={steps.length - 1}
          step={1}
          valueText={formatNumber(h)}
          spoken={`${formatNumber(h)}, værdien til venstre er ${say(current.before)}, til højre ${say(current.after)}`}
        />
        <table className="w-full tabular-nums">
          <caption className="sr-only">Værdier af f på begge sider af {formatNumber(x0)}</caption>
          <thead>
            <tr className="text-xs text-ink-faint">
              <th scope="col" className="py-1 text-left font-normal"><Tex latex="h" /></th>
              <th scope="col" className="py-1 text-right font-normal"><Tex latex={argument('-')} /></th>
              <th scope="col" className="py-1 text-right font-normal"><Tex latex={argument('+')} /></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={`border-t border-line ${i === 0 ? 'text-delta' : ''}`}>
                <th scope="row" className="py-1 text-left font-normal">{formatNumber(r.h)}</th>
                <td className="py-1 text-right">{r.before}</td>
                <td className="py-1 text-right">{r.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.some((r) => r.blurred) && <p className="text-xs text-ink-muted">Når <Tex latex="h" /> er meget lille, forstyrrer computerens afrunding resultatet. De usikre cifre er udeladt.</p>}
        <div className="border-t border-line pt-3">
          <p className="text-xs text-ink-muted">Det tyder tallene på</p>
          <RichText as="p" text={verdict} className="mt-1" />
        </div>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => setStep(initialStep)}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
