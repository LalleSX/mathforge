import { useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import type { AxisTicks } from '@/components/plot/Plot.tsx';
import { AngleHandle, Circle, Curve, Dot, Plot, PlotText, Polyline, Segment } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { Point } from '@/engine/numerics/plot.ts';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { texBothUnits, texExact } from '@/lib/angle.ts';
import { texNumber } from '@/lib/texNumber.ts';
import { clean } from './complexText.ts';
import { useSquareView } from './useSquareView.ts';

const ANGLE = 'var(--mf-secant)';
const COSINE = 'var(--mf-delta)';
const SINE = 'var(--mf-tangent)';

const STANDARD = [0, 30, 45, 60, 90];
const RADIUS = 1.35;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** A whole turn in degrees. The handle and the graphs reach a little past both ends. */
const turn = (from: number, to: number) => ({
  min: from - 30,
  max: to + 30,
  graph: { xMin: radians(from - 42), xMax: radians(to + 42), yMin: -RADIUS, yMax: RADIUS } satisfies Viewport,
});
const FROM_ZERO = turn(0, 360);
/** For a lesson that starts at a negative angle. */
const AROUND_ZERO = turn(-180, 180);

const CIRCLE_TICKS: AxisTicks = { step: 0.5, parts: 5, format: (x) => formatNumber(x) };
const GRAPH_TICKS: AxisTicks = {
  step: Math.PI / 2,
  parts: 3,
  format: (x) => (x < 0 ? '-' : '') + ['', 'π/2', 'π', '3π/2', '2π'][Math.round(Math.abs(x) / (Math.PI / 2))]!,
};
/** The same lines as in the circle, but a label at ±1/2 would stand on a curve. */
const GRAPH_Y_TICKS: AxisTicks = { ...CIRCLE_TICKS, format: (y) => (Number.isInteger(y) ? formatNumber(y) : '') };

/** The lesson gives radians. π/3 is not exactly 60° on a computer, but it is meant to be. */
function toDegrees(theta: number): number {
  const degrees = (theta * 180) / Math.PI;
  const whole = Math.abs(degrees - Math.round(degrees)) < 0.01 ? Math.round(degrees) : degrees;
  return whole >= AROUND_ZERO.min && whole <= FROM_ZERO.max ? whole : whole - 360 * Math.floor(whole / 360);
}

/** Points of an arc from 0 to θ. The radius can grow along the way, so a second turn does not hide the first. */
const arc = (theta: number, from: number, growth: number): Point[] =>
  Array.from({ length: 121 }, (_, i) => {
    const t = (theta * i) / 120;
    const r = from + growth * Math.abs(t);
    return [r * Math.cos(t), r * Math.sin(t)];
  });

/** cos θ = √3/2 ≈ 0,866 for the standard angles and cos θ ≈ 0,766 for the others. */
function texValue(name: 'cos' | 'sin', degrees: number): string {
  const value = Math[name](radians(degrees));
  const exact = texExact(name, degrees);
  if (exact === null) return `\\approx ${texNumber(value, 3)}`;
  if (/^-?\d$/.test(exact)) return `= ${exact}`;
  return `= ${exact} ${exact.includes('sqrt') ? '\\approx' : '='} ${texNumber(value, 3)}`;
}

/** A point on the unit circle beside the graphs of sine and cosine, where the same angle and lengths appear again. */
export function UnitCircleWidget({ theta: initialTheta }: { theta: number }) {
  const initial = toDegrees(initialTheta);
  const { min, max, graph } = initial < 0 ? AROUND_ZERO : FROM_ZERO;
  const [degrees, setDegrees] = useState(initial);
  const { view, onFrameChange } = useSquareView(RADIUS);
  const theta = radians(degrees);
  const [cos, sin] = [clean(Math.cos(theta)), clean(Math.sin(theta))];
  const [small, along] = useMemo(() => [arc(theta, 0.2, 0.012), arc(theta, 1, 0)], [theta]);
  const say = `${formatNumber(degrees)} grader, cosinus er ${formatNumber(cos, 3)}, sinus er ${formatNumber(sin, 3)}`;
  const middle = theta / 2;
  // The height has its name in the triangle when that is wide, and otherwise outside it, where the circle is far away.
  const right = (cos >= 0) !== (Math.abs(cos) > 0.6);

  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid gap-3 lg:grid-cols-[2fr_3fr]">
        <Plot view={view} onFrameChange={onFrameChange} xTicks={CIRCLE_TICKS} yTicks={CIRCLE_TICKS} aspect={1} minHeight={200} maxHeight={320} label={`Enhedscirklen med vinklen ${say}`}>
          <Circle r={1} color="var(--mf-ink-muted)" width={1.5} />
          <Polyline points={small} color={ANGLE} />
          <Polyline points={along} color={ANGLE} width={3} />
          <Segment a={[0, 0]} b={[cos, sin]} color="var(--mf-ink-muted)" />
          {/* The height of the point continues into the graph of sine when it stands beside the circle. */}
          <g className="max-lg:hidden"><Segment a={[cos, sin]} b={[view.xMax, sin]} color={SINE} width={1} dash="4 4" /></g>
          <Segment a={[0, 0]} b={[cos, 0]} color={COSINE} width={3} />
          <Segment a={[cos, 0]} b={[cos, sin]} color={SINE} width={3} />
          {/* Above the axis, the name of the width stands clear of the small arc. */}
          {Math.abs(cos) > 0.45 && <PlotText x={cos * (sin >= 0 ? 0.5 : 0.75)} y={0} dy={sin >= 0 ? 17 : -8} anchor="middle" color={COSINE}><tspan fontStyle="normal">cos</tspan> θ</PlotText>}
          {Math.abs(sin) > 0.3 && <PlotText x={cos} y={0.4 * sin} dx={right ? 7 : -7} dy={5} anchor={right ? 'start' : 'end'} color={SINE}><tspan fontStyle="normal">sin</tspan> θ</PlotText>}
          {Math.abs(theta) > 0.4 && <PlotText x={0.36 * Math.cos(middle)} y={0.36 * Math.sin(middle)} dy={5} anchor="middle" color={ANGLE}>θ</PlotText>}
          <AngleHandle degrees={degrees} onChange={setDegrees} min={min} max={max} color={ANGLE} label="Vinklen θ, punktet på enhedscirklen" valueText={say} />
        </Plot>
        <Plot view={graph} xTicks={GRAPH_TICKS} yTicks={GRAPH_Y_TICKS} aspect={2 / 3} minHeight={200} maxHeight={320} label={`Graferne for sinus og cosinus, hvor vinklen er ${say}`}>
          <Curve fn={Math.cos} color={COSINE} />
          <Curve fn={Math.sin} color={SINE} />
          <PlotText x={max > 360 ? 2 * Math.PI : 0} y={1} dy={-9} anchor="middle" color={COSINE}><tspan fontStyle="normal">cos</tspan> θ</PlotText>
          <PlotText x={Math.PI / 2} y={1} dy={-9} anchor="middle" color={SINE}><tspan fontStyle="normal">sin</tspan> θ</PlotText>
          <g className="max-lg:hidden"><Segment a={[graph.xMin, sin]} b={[theta, sin]} color={SINE} width={1} dash="4 4" /></g>
          <Segment a={[theta, Math.min(0, sin, cos)]} b={[theta, Math.max(0, sin, cos)]} color="var(--mf-ink-faint)" dash="4 3" />
          <Segment a={[0, 0]} b={[theta, 0]} color={ANGLE} width={3} />
          <Dot x={theta} y={cos} color={COSINE} r={4.5} />
          <Dot x={theta} y={sin} color={SINE} r={4.5} />
        </Plot>
      </div>
      <dl className="grid items-center gap-x-6 gap-y-2 sm:grid-cols-3">
        <div className="text-secant">
          <dt className="text-xs">Vinkel</dt>
          <dd><Tex latex={`\\theta ${texBothUnits(degrees)}`} /></dd>
        </div>
        <div className="text-delta">
          <dt className="text-xs">Vandret</dt>
          <dd><Tex latex={`\\cos\\theta ${texValue('cos', degrees)}`} /></dd>
        </div>
        <div className="text-tangent">
          <dt className="text-xs">Lodret</dt>
          <dd><Tex latex={`\\sin\\theta ${texValue('sin', degrees)}`} /></dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Vælg en vinkel" className="flex flex-wrap gap-1">
          {STANDARD.map((v) => (
            <button
              key={v}
              type="button"
              aria-label={`${v} grader`}
              aria-pressed={v === degrees}
              onClick={() => setDegrees(v)}
              className={`min-h-9 min-w-11 rounded border px-2 py-1 text-xs tabular-nums pointer-coarse:min-h-11 ${v === degrees ? 'border-secant/60 text-secant' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink'}`}
            >
              {v}°
            </button>
          ))}
        </div>
        <Button variant="ghost" icon="refresh" onClick={() => setDegrees(initial)}>Nulstil</Button>
      </div>
    </div>
  );
}
