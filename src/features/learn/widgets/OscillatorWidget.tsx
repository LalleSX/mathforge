import { useCallback, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Curve, Dot, Plot, PlotText } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { sayComplex, texComplex } from './complexText.ts';
import { SliderField } from './SliderField.tsx';
import { useSquareView } from './useSquareView.ts';

/** The solution of y'' + by' + cy = 0 with y(0) = y₀ and y'(0) = v₀. */
function solve(b: number, c: number, y0: number, v0: number): (x: number) => number {
  const alpha = -b / 2;
  const d = alpha * alpha - c;
  const slope = v0 - alpha * y0;
  if (Math.abs(d) < 1e-9) return (x) => Math.exp(alpha * x) * (y0 + slope * x);
  if (d < 0) {
    const beta = Math.sqrt(-d);
    return (x) => Math.exp(alpha * x) * (y0 * Math.cos(beta * x) + (slope / beta) * Math.sin(beta * x));
  }
  const s = Math.sqrt(d);
  return (x) => {
    const [p, q] = [Math.exp((alpha + s) * x), Math.exp((alpha - s) * x)];
    return ((y0 + slope / s) / 2) * p + ((y0 - slope / s) / 2) * q;
  };
}

function regime(b: number, d: number): string {
  if (Math.abs(d) < 1e-9) return 'Dobbeltrod: kritisk dæmpning. Udsvinget dør ud uden at svinge.';
  if (d > 0) return 'To reelle rødder: overdæmpet. Udsvinget dør langsomt ud uden at svinge.';
  if (b === 0) return 'Rent imaginære rødder: udæmpet svingning, der fortsætter med samme udsving.';
  return 'Komplekse rødder: dæmpet svingning. Realdelen styrer dæmpningen, og imaginærdelen styrer frekvensen.';
}

/** Characteristic roots in the complex plane next to the solution they produce. */
export function OscillatorWidget({ b: initialB, c: initialC, y0, v0 }: { b: number; c: number; y0: number; v0: number }) {
  const [b, setB] = useState(initialB);
  const [c, setC] = useState(initialC);
  const d = b * b - 4 * c;
  const roots: Array<readonly [number, number]> =
    d >= 0 ? [[(-b + Math.sqrt(d)) / 2, 0], [(-b - Math.sqrt(d)) / 2, 0]] : [[-b / 2, Math.sqrt(-d) / 2], [-b / 2, -Math.sqrt(-d) / 2]];
  const { view: plane, onFrameChange } = useSquareView(4.4);
  const y = useCallback((x: number) => solve(b, c, y0, v0)(x), [b, c, y0, v0]);
  const envelope = useCallback((x: number) => Math.exp((-b / 2) * x) * Math.hypot(y0, d < 0 ? (v0 + (b / 2) * y0) / (Math.sqrt(-d) / 2) : 0), [b, d, y0, v0]);
  const lower = useCallback((x: number) => -envelope(x), [envelope]);
  const top = 1.5 * Math.max(1, Math.abs(y0));
  const view: Viewport = { xMin: -0.4, xMax: 12, yMin: -top, yMax: top };
  const double = Math.abs(d) < 1e-9;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Plot view={plane} onFrameChange={onFrameChange} aspect={1} minHeight={240} maxHeight={320} label={`Rødderne i karakterligningen: ${roots.map(sayComplex).join(' og ')}`}>
          <PlotText x={plane.xMax} y={0} dx={-6} dy={-8} anchor="end">Re</PlotText>
          <PlotText x={0} y={plane.yMax} dx={8} dy={16}>Im</PlotText>
          {roots.map(([re, im], i) => <Dot key={i} x={re} y={im} color="var(--mf-secant)" r={6} />)}
        </Plot>
        <Plot view={view} minHeight={240} maxHeight={320} label={`Løsningskurven for y″ + ${formatNumber(b)}y′ + ${formatNumber(c)}y = 0`}>
          {d < 0 && b > 0 && (
            <>
              <Curve fn={envelope} color="var(--mf-ink-faint)" width={1.25} dash="5 4" />
              <Curve fn={lower} color="var(--mf-ink-faint)" width={1.25} dash="5 4" />
            </>
          )}
          <Curve fn={y} color="var(--mf-tangent)" width={2.5} />
        </Plot>
      </div>
      <div className="grid items-start gap-x-6 gap-y-3 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex flex-col gap-2">
          <SliderField label={<>Dæmpning <Tex latex="b" /></>} name="Dæmpning b" value={b} onChange={setB} min={0} max={6} step={0.1} />
          <SliderField label={<>Stivhed <Tex latex="c" /></>} name="Stivhed c" value={c} onChange={setC} min={0.5} max={9} step={0.1} />
        </div>
        <div className="flex flex-col gap-2">
          <p><Tex latex={`y'' ${b === 0 ? '' : `+ ${b === 1 ? '' : texNumber(b)}y' `}+ ${c === 1 ? '' : texNumber(c)}y = 0, \\qquad D = ${texNumber(d, 3)}`} /></p>
          <p className="text-secant">
            <Tex latex={double ? `\\lambda = ${texNumber(-b / 2, 3)}` : `\\lambda_1 = ${texComplex(roots[0]!)}, \\quad \\lambda_2 = ${texComplex(roots[1]!)}`} />
          </p>
          <p className="text-ink-muted" aria-live="polite">{regime(b, d)}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setB(0)}>Ingen dæmpning</Button>
            <Button onClick={() => setB(Number((2 * Math.sqrt(c)).toFixed(12)))} disabled={2 * Math.sqrt(c) > 6}>Kritisk dæmpning</Button>
            <Button variant="ghost" icon="refresh" onClick={() => { setB(initialB); setC(initialC); }}>Nulstil</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
