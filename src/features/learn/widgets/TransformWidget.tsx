import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, CurveLabel, Dot, Plot, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { substitute, sym } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { containsHandle, stretchAround, ticks } from '@/engine/visualization/viewport.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { SLOT, texTransform } from '@/lib/texTransform.ts';
import type { TransformParameter } from '@/types/content.ts';
import { clean } from './complexText.ts';
import { SliderField } from './SliderField.tsx';
import { useFunction } from './useFunction.ts';

const DEFAULT_VIEW: Viewport = { xMin: -6, xMax: 6, yMin: -4, yMax: 4 };
const ALL: readonly TransformParameter[] = ['a', 'b', 'c', 'd'];
const NAMES: Record<TransformParameter, string> = {
  a: 'Faktoren a foran f',
  b: 'Faktoren b på x',
  c: 'Forskydningen c langs x-aksen',
  d: 'Forskydningen d langs y-aksen',
};
const LIMIT: Record<TransformParameter, number> = { a: 3, b: 3, c: 4, d: 3 };

/** The colour of the sliders, on the numbers they control. */
const coloured = (size: number): string => `\\htmlClass{c-delta}{${texNumber(size)}}`;

/** y = f(x) beside y = a·f(b(x − c)) + d, with a point on the first graph linked to its image on the second. */
export function TransformWidget({ fn, a = 1, b = 1, c = 0, d = 0, sliders = ALL, view = DEFAULT_VIEW }: { fn: string; a?: number; b?: number; c?: number; d?: number; sliders?: readonly TransformParameter[]; view?: Viewport }) {
  const F = useFunction(fn);
  const initial = { a, b, c, d };
  const [t, setT] = useState(initial);
  // The point starts where f has a value inside the picture, and it stays there.
  const visible = useCallback((v: number) => containsHandle(view, v, F.f(v)), [view, F]);
  const initialX = useMemo(() => [1, 2, 0.5, -1, 0, ...ticks(view.xMin, view.xMax)].find(visible) ?? 0, [visible, view]);
  const [low, high] = useMemo(() => stretchAround(visible, initialX, view.xMin, view.xMax), [visible, initialX, view]);
  const [x, setX] = useState(initialX);
  const transformed = useCallback((v: number) => t.a * F.f(t.b * (v - t.c)) + t.d, [F, t]);
  const written = useMemo(() => toLatex(substitute(F.expr, 'x', sym(SLOT)), { decimalSeparator: ',' }), [F]);
  const abstract = `f(${SLOT})`;
  const spoken = `y = ${texTransform(abstract, t, (size) => formatNumber(size))}`;
  const y = clean(F.f(x));
  const image = t.b === 0 ? null : ([clean(x / t.b + t.c), clean(t.a * y + t.d)] as const);
  const point = (px: number, py: number): string => `$(${texNumber(px, 3)};\\,${texNumber(py, 3)})$`;
  const moved = image && point(...image) !== point(x, y);
  const explanation = image
    ? Number.isFinite(y) && `Punktet ${point(x, y)} ${moved ? `flyttes til ${point(...image)}` : 'bliver liggende'}.`
    : Number.isFinite(F.f(0))
      ? 'Når $b = 0$, har $y$ samme værdi for alle $x$.'
      : 'Når $b = 0$, er $y$ ikke defineret, for $f$ er ikke defineret i $0$.';
  const say = (px: number, py: number): string => `(${formatNumber(px, 3)}; ${formatNumber(py, 3)})`;
  const sayMove = !image ? '' : moved ? ` flyttes til ${say(...image)}` : ' bliver liggende';

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} label={`Grafen for ${spoken} sammen med grafen for f(x) = ${fn}`}>
        <Curve fn={F.f} color="var(--mf-ink-muted)" width={1.75} dash="6 4" />
        <Curve fn={transformed} color="var(--mf-tangent)" width={2.5} />
        <CurveLabel fn={F.f} side="left" color="var(--mf-ink-muted)">f</CurveLabel>
        <CurveLabel fn={transformed} color="var(--mf-tangent)">y</CurveLabel>
        {image && (
          <>
            <Segment a={[x, y]} b={image} color="var(--mf-delta)" dash="4 3" />
            <Dot x={image[0]} y={image[1]} color="var(--mf-tangent)" r={4.5} />
          </>
        )}
        <XHandle x={x} y={y} onChange={(v) => setX(Math.min(high, Math.max(low, Number(v.toFixed(2)))))} min={low} max={high} step={0.1} color="var(--mf-delta)" label="Punkt på grafen for f" valueText={say(x, y) + sayMove} />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        {ALL.filter((p) => sliders.includes(p)).map((p) => (
          <SliderField
            key={p}
            label={<Tex latex={p} />}
            name={NAMES[p]}
            value={t[p]}
            onChange={(v) => setT({ ...t, [p]: v })}
            min={Math.min(-LIMIT[p], initial[p])}
            max={Math.max(LIMIT[p], initial[p])}
            step={0.1}
          />
        ))}
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <p><Tex latex={`f(x) = ${F.written}`} /></p>
          <p><Tex latex={`y = ${texTransform(abstract, t, coloured)}`} /></p>
          <p className="text-tangent"><Tex latex={`y = ${texTransform(written, t, coloured)}`} /></p>
        </div>
        {explanation && <RichText as="p" text={explanation} className="text-ink-muted" />}
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setT(initial); setX(initialX); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
