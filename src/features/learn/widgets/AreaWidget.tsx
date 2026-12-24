import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Area, Curve, CurveLabel, Plot, Segment, usePlot } from '@/components/plot/Plot.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { SignedArea, SignedPart } from '@/engine/numerics/signedArea.ts';
import { signedArea } from '@/engine/numerics/signedArea.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { viewOver, withRoom } from '@/engine/visualization/viewport.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { clean, texAngle } from './complexText.ts';
import { IntervalHandles } from './IntervalHandles.tsx';
import { useFunction } from './useFunction.ts';

type Fn = (x: number) => number;

const colorOf = (sign: 1 | -1): string => (sign > 0 ? 'var(--mf-tangent)' : 'var(--mf-secant)');

/** The sign a part has in the integral, where there is room for it. */
function PartSign({ part, f, g }: { part: SignedPart; f: Fn; g: Fn }) {
  const { frame, sx, sy, wx } = usePlot();
  const [left, right] = [Math.max(0, sx(part.a)) + 13, Math.min(frame.width, sx(part.b)) - 13];
  // In the widest place, but beside the axes and not on them.
  const best = Math.abs(sx(part.widest) - sx(0)) < 13 ? sx(0) + 13 : sx(part.widest);
  const px = Math.min(right, Math.max(left, best));
  // Only what the picture shows counts, because a steep graph can leave it.
  const inside = (y: number): number => Math.min(frame.height, Math.max(0, sy(y)));
  const [top, bottom] = [inside(f(wx(px))), inside(g(wx(px)))].sort((p, q) => p - q) as [number, number];
  if (left > right || !(bottom - top > 28)) return null;
  const middle = (top + bottom) / 2;
  const axis = sy(0);
  // Beside a number on the axis, the sign would read as part of it: − and 6 as −6.
  const onNumbers = middle > axis - 13 && middle < axis + 26;
  const py = !onNumbers ? middle : axis - top > 22 ? axis - 14 : bottom - axis > 42 ? axis + 34 : Math.max(middle, axis + 13);
  return (
    <text x={px} y={py + 7} fill={colorOf(part.sign)} fontSize={20} textAnchor="middle" pointerEvents="none">
      {part.sign > 0 ? '+' : '−'}
    </text>
  );
}

/** Why the two numbers are equal or not, for the region in the figure. */
function explain({ parts, above, below }: SignedArea, lower: string): string {
  if (parts.length === 0) return `Grafen for $f$ og ${lower} falder sammen, så begge tal er 0.`;
  if (below === 0) return `Hele området ligger over ${lower}, så integralet er arealet.`;
  if (above === 0) return `Hele området ligger under ${lower}, så integralet er arealet med minus foran.`;
  return `Det, der ligger under ${lower}, trækkes fra i integralet, men lægges til i arealet.`;
}

const zero: Fn = () => 0;

/** The region between f and another graph (the x-axis by default): the integral of the difference beside the area. */
export function AreaWidget({ fn, lower, a: initialA, b: initialB, view: givenView }: { fn: string; lower?: string; a: number; b: number; view?: Viewport }) {
  const F = useFunction(fn);
  const G = useFunction(lower ?? '0');
  const g = lower === undefined ? zero : G.f;
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);
  const view = useMemo(() => withRoom(givenView ?? viewOver([F.f, g], initialA, initialB), [initialA, initialB]), [givenView, F, g, initialA, initialB]);
  const difference = useCallback((x: number) => F.f(x) - g(x), [F, g]);
  const region = useMemo(() => signedArea(difference, a, b), [difference, a, b]);
  const { parts, above, below, converged } = region;
  // Parts that cancel leave only rounding.
  const integral = clean(above - below, above + below);
  const axis = Math.min(view.yMax, Math.max(view.yMin, 0));
  const integrand = lower === undefined ? 'f(x)' : '\\bigl(f(x) - g(x)\\bigr)';
  const say = converged ? `integralet er cirka ${formatNumber(integral)}, og arealet er cirka ${formatNumber(above + below)}` : 'arealet kan ikke beregnes';

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} aspect={0.75} label={`Området mellem f(x) = ${fn} og ${lower === undefined ? 'x-aksen' : `g(x) = ${lower}`} fra ${formatNumber(a)} til ${formatNumber(b)}: ${say}.`}>
        {parts.map((p) => <Area key={p.a} f={F.f} g={g} from={p.a} to={p.b} color={colorOf(p.sign)} opacity={0.28} />)}
        {lower !== undefined && (
          <>
            <Curve fn={g} color="var(--mf-ink-muted)" dash="6 4" />
            <CurveLabel fn={g} color="var(--mf-ink-muted)">g</CurveLabel>
            <CurveLabel fn={F.f} color="var(--mf-fn)">f</CurveLabel>
          </>
        )}
        <Curve fn={F.f} color="var(--mf-fn)" />
        {[a, b].map((x, i) => <Segment key={i} a={[x, axis]} b={[x, F.f(x)]} color="var(--mf-ink-faint)" dash="4 3" />)}
        {parts.map((p) => <PartSign key={p.a} part={p} f={F.f} g={g} />)}
        <IntervalHandles a={a} b={b} onChangeA={setA} onChangeB={setB} color="var(--mf-ink)" spoken={say} />
      </Plot>
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex flex-col gap-1">
          <Tex latex={`f(x) = ${F.written}`} />
          {lower !== undefined && <Tex latex={`g(x) = ${G.written}`} className="text-ink-muted" />}
        </div>
        {converged ? (
          <>
            <dl className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 border-t border-line pt-3 tabular-nums">
              <dt className="text-tangent">{lower === undefined ? 'Over x-aksen' : <>Over <Tex latex="g" /></>}</dt>
              <dd className="text-right text-tangent">{formatNumber(above)}</dd>
              <dt className="text-secant">{lower === undefined ? 'Under x-aksen' : <>Under <Tex latex="g" /></>}</dt>
              <dd className="text-right text-secant">{formatNumber(below)}</dd>
            </dl>
            <dl className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 border-t border-line pt-3 tabular-nums">
              <dt><Tex latex={`\\int_{${texAngle(a, 4)}}^{${texAngle(b, 4)}} ${integrand}\\,\\mathrm{d}x`} /></dt>
              <dd className="text-right"><Tex latex={`\\approx ${texNumber(integral)}`} /></dd>
              <dt>Areal</dt>
              <dd className="text-right"><Tex latex={`\\approx ${texNumber(above + below)}`} /></dd>
            </dl>
            <div className="text-ink-muted" aria-live="polite"><RichText as="p" text={explain(region, lower === undefined ? 'x-aksen' : 'grafen for $g$')} /></div>
          </>
        ) : (
          <p className="border-t border-line pt-3 text-warn">Arealet kan ikke beregnes her. Funktionerne skal være definerede og begrænsede i hele intervallet.</p>
        )}
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setA(initialA); setB(initialB); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
