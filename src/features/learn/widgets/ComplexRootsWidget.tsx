import { useState } from 'react';
import { Button } from '@/components/Button.tsx';
import { Circle, Dot, Plot, PlotText, PointHandle, Segment, Vector } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { texNumber } from '@/lib/texNumber.ts';
import type { ComplexSpec } from '@/types/content.ts';
import type { Complex } from './complexText.ts';
import { argument, modulus, sayComplex, texAngle, complexRelation, texComplex } from './complexText.ts';
import { SliderField } from './SliderField.tsx';
import { useSquareView } from './useSquareView.ts';

const W = 'var(--mf-secant)';
const ROOT = 'var(--mf-tangent)';

/** The n solutions of zⁿ = w as the corners of a regular polygon. */
export function ComplexRootsWidget({ w: initialW, n: initialN }: { w: ComplexSpec; n: number }) {
  const [w, setW] = useState<Complex>(initialW);
  const [n, setN] = useState(initialN);
  const { view, onFrameChange } = useSquareView(Math.max(1.6, 1.4 * modulus(initialW)));
  const r = modulus(w) ** (1 / n);
  const theta = Number.isFinite(argument(w)) ? argument(w) / n : 0;
  const roots = Array.from({ length: n }, (_, k): Complex => {
    const a = theta + (2 * Math.PI * k) / n;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} onFrameChange={onFrameChange} aspect={0.75} label={`De ${n} løsninger til z^${n} = ${sayComplex(w)} på en cirkel med radius ${texNumber(r, 3).replace('{,}', ',')}`}>
        <PlotText x={view.xMax} y={0} dx={-8} dy={-8} anchor="end">Re</PlotText>
        <PlotText x={0} y={view.yMax} dx={8} dy={16}>Im</PlotText>
        <Circle r={r} color="var(--mf-line-strong)" dash="4 4" />
        {n > 2 && roots.map((a, k) => <Segment key={k} a={a} b={roots[(k + 1) % n]!} color={ROOT} width={1} />)}
        {roots.map((z, k) => <Vector key={k} to={z} color={ROOT} width={1.5} />)}
        {roots.map((z, k) => <Dot key={k} x={z[0]} y={z[1]} color={ROOT} r={4.5} />)}
        <Vector to={w} color={W} dash="6 4" />
        <PlotText x={w[0]} y={w[1]} dx={12} dy={-10} color={W}>w</PlotText>
        <PointHandle x={w[0]} y={w[1]} onChange={(a, b) => setW([a, b])} color={W} label="Flyt w" valueText={`w = ${sayComplex(w)}`} step={0.5} snap={0.1} />
      </Plot>
      <div className="flex flex-col gap-4 text-sm">
        <SliderField label={<Tex latex="n" />} name="Eksponenten n" value={n} onChange={setN} min={2} max={8} step={1} />
        <p style={{ color: W }}>
          <Tex latex={`w = ${texComplex(w)}`} />
        </p>
        <p className="text-ink-muted">
          <Tex latex={`|z| = |w|^{1/${n}} ${complexRelation([r, 0])} ${texNumber(r, 3)}`} />
        </p>
        <ol className="grid gap-1 border-t border-line pt-3 text-tangent" aria-label="Løsninger">
          {roots.map((z, k) => (
            <li key={k} className="flex justify-between gap-3">
              <Tex latex={`z_{${k + 1}} ${complexRelation(z)} ${texComplex(z)}`} />
              <span className="text-ink-faint"><Tex latex={`\\theta = ${texAngle(theta + (2 * Math.PI * k) / n)}`} /></span>
            </li>
          ))}
        </ol>
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setW(initialW); setN(initialN); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
