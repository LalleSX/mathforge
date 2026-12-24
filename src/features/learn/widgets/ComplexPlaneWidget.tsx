import { useState } from 'react';
import { Button } from '@/components/Button.tsx';
import { AngleArc, Circle, Plot, PlotText, PointHandle, Segment, Vector } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { ComplexSpec } from '@/types/content.ts';
import type { Complex } from './complexText.ts';
import { argument, modulus, multiply, sayComplex, texAngle, texComplex } from './complexText.ts';
import { NumberField } from './NumberField.tsx';
import { useSquareView } from './useSquareView.ts';
import { texNumber } from '@/lib/texNumber.ts';

type Mode = 'sum' | 'product' | 'polar';

const Z = 'var(--mf-delta)';
const W = 'var(--mf-secant)';
const RESULT = 'var(--mf-tangent)';
const RADIUS: Record<Mode, number> = { sum: 6, product: 4.5, polar: 4 };

function Parts({ name, value, onChange, color, limit }: { name: string; value: Complex; onChange: (v: Complex) => void; color: string; limit: number }) {
  return (
    <fieldset className="grid grid-cols-2 gap-2">
      <legend className="mb-1 text-sm" style={{ color }}>
        <Tex latex={`${name} = ${texComplex(value)}`} />
      </legend>
      <NumberField name={`Realdelen af ${name}`} label="Re" value={value[0]} onChange={(a) => onChange([a, value[1]])} step={0.5} min={-limit} max={limit} />
      <NumberField name={`Imaginærdelen af ${name}`} label="Im" value={value[1]} onChange={(b) => onChange([value[0], b])} step={0.5} min={-limit} max={limit} />
    </fieldset>
  );
}

function Polar({ label, value, color }: { label: string; value: Complex; color: string }) {
  return (
    <tr className="border-t border-line" style={{ color }}>
      <th scope="row" className="py-1.5 text-left font-normal"><Tex latex={label} /></th>
      <td className="py-1.5 text-right"><Tex latex={texNumber(modulus(value), 3)} /></td>
      <td className="py-1.5 text-right"><Tex latex={texAngle(argument(value))} /></td>
    </tr>
  );
}

/** z and w as movable points, with their sum as a parallelogram or their product as rotation and scaling. */
export function ComplexPlaneWidget({ mode, z: initialZ, w: initialW = [1, 1] }: { mode: Mode; z: ComplexSpec; w?: ComplexSpec }) {
  const [z, setZ] = useState<Complex>(initialZ);
  const [w, setW] = useState<Complex>(initialW);
  const { view, onFrameChange } = useSquareView(RADIUS[mode]);
  const limit = mode === 'sum' ? 3 : mode === 'product' ? 2 : 3.5;
  const hold = (v: number): number => Math.min(limit, Math.max(-limit, v));
  const result: Complex = mode === 'sum' ? [z[0] + w[0], z[1] + w[1]] : multiply(z, w);
  const outside = Math.abs(result[0]) > view.xMax || Math.abs(result[1]) > view.yMax;
  const two = mode !== 'polar';
  const theta = argument(z);
  const name = mode === 'sum' ? 'z + w' : 'zw';
  const label = two
    ? `Den komplekse talplan med z = ${sayComplex(z)}, w = ${sayComplex(w)} og ${mode === 'sum' ? 'summen' : 'produktet'} ${sayComplex(result)}`
    : `Den komplekse talplan med z = ${sayComplex(z)}`;

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <Plot view={view} onFrameChange={onFrameChange} aspect={0.75} label={label}>
        <PlotText x={view.xMax} y={0} dx={-8} dy={-8} anchor="end">Re</PlotText>
        <PlotText x={0} y={view.yMax} dx={8} dy={16}>Im</PlotText>
        {mode !== 'sum' && <Circle r={1} color="var(--mf-line-strong)" dash="4 4" />}
        {mode === 'polar' && (
          <>
            <Segment a={[z[0], 0]} b={z} color="var(--mf-ink-faint)" dash="4 3" />
            <Segment a={[0, z[1]]} b={z} color="var(--mf-ink-faint)" dash="4 3" />
          </>
        )}
        {mode === 'sum' && (
          <>
            <Segment a={z} b={result} color={W} dash="5 4" />
            <Segment a={w} b={result} color={Z} dash="5 4" />
          </>
        )}
        {mode !== 'sum' && Number.isFinite(theta) && <AngleArc theta={theta} color={Z} radius={30} />}
        {mode === 'product' && (
          <>
            <AngleArc theta={argument(w)} color={W} radius={40} />
            <AngleArc theta={argument(result)} color={RESULT} radius={52} />
          </>
        )}
        <Vector to={z} color={Z} />
        {two && <Vector to={w} color={W} />}
        {two && <Vector to={result} color={RESULT} />}
        <PlotText x={z[0]} y={z[1]} dx={12} dy={-10} color={Z}>z</PlotText>
        {two && <PlotText x={w[0]} y={w[1]} dx={12} dy={-10} color={W}>w</PlotText>}
        {two && !outside && <PlotText x={result[0]} y={result[1]} dx={10} dy={-10} color={RESULT}>{name}</PlotText>}
        <PointHandle x={z[0]} y={z[1]} onChange={(a, b) => setZ([hold(a), hold(b)])} color={Z} label="Flyt z" valueText={`z = ${sayComplex(z)}`} step={0.5} snap={0.1} />
        {two && <PointHandle x={w[0]} y={w[1]} onChange={(a, b) => setW([hold(a), hold(b)])} color={W} label="Flyt w" valueText={`w = ${sayComplex(w)}`} step={0.5} snap={0.1} />}
      </Plot>
      <div className="flex flex-col gap-4 text-sm">
        <Parts name="z" value={z} onChange={setZ} color={Z} limit={limit} />
        {two && <Parts name="w" value={w} onChange={setW} color={W} limit={limit} />}
        {two && (
          <p className="border-t border-line pt-3 text-base text-tangent" aria-live="polite">
            <Tex latex={`${name} = ${texComplex(result)}`} />
          </p>
        )}
        {mode !== 'sum' && (
          <table className="w-full tabular-nums">
            <caption className="sr-only">Modulus og argument</caption>
            <thead>
              <tr className="text-xs text-ink-faint">
                <th scope="col" className="py-1 text-left font-normal">Tal</th>
                <th scope="col" className="py-1 text-right font-normal">Modulus</th>
                <th scope="col" className="py-1 text-right font-normal">Argument</th>
              </tr>
            </thead>
            <tbody>
              <Polar label="z" value={z} color={Z} />
              {two && <Polar label="w" value={w} color={W} />}
              {two && <Polar label="zw" value={result} color={RESULT} />}
            </tbody>
          </table>
        )}
        {outside && two && <p className="text-xs text-ink-muted">Resultatet ligger uden for figuren. Flyt punkterne tættere på 0.</p>}
        <div>
          <Button variant="ghost" icon="refresh" onClick={() => { setZ(initialZ); setW(initialW); }}>Nulstil</Button>
        </div>
      </div>
    </div>
  );
}
