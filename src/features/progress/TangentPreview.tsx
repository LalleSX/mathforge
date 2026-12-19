import { useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { Icon } from '@/components/Icon.tsx';
import { Curve, InfiniteLine, Plot, Segment, usePlot, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { texNumber } from '@/lib/texNumber.ts';

const view = { xMin: -2.75, xMax: 3.25, yMin: -1.1, yMax: 4.7 };
const square = (x: number): number => x * x;

function Axes({ x }: { x: number }) {
  const { sx, sy, frame } = usePlot();
  const { width, height } = frame;
  const ox = sx(0);
  const oy = sy(0);
  const grid = width / 16;
  return (
    <g pointerEvents="none" aria-hidden="true">
      <g stroke="var(--mf-line)" strokeWidth={0.8}>
        {Array.from({ length: 19 }, (_, i) => {
          const offset = (i - 9) * grid;
          return <path key={i} d={`M${ox + offset} 0v${height} M0 ${oy + offset}h${width}`} />;
        })}
      </g>
      <g stroke="var(--mf-axis)" fill="none" strokeWidth={1.3}>
        <path d={`M0 ${oy}H${width - 10}l-6-4m6 4-6 4 M${ox} ${height}V10l-4 6m4-6 4 6`} />
      </g>
      <g fontFamily="var(--font-serif)" fontStyle="italic" fontSize={15} fill="var(--mf-ink-muted)">
        <text x={width - 23} y={oy + 20}>x</text>
        <text x={ox + 12} y={20}>y</text>
        <text x={ox - 16} y={oy + 20} fontSize={12} fontStyle="normal">0</text>
        <text x={x < 0 ? sx(1.68) - 10 : sx(-1.68) + 10} y={sy(square(1.68)) - 10} textAnchor={x < 0 ? 'end' : 'start'} fill="var(--mf-fn)">f(x) = x²</text>
        {Math.abs(sx(x) - ox) > (x < 0 ? 28 : 12) && <text x={sx(x)} y={oy + 20} textAnchor="middle" fill="var(--mf-tangent)">x₀</text>}
      </g>
    </g>
  );
}

/** A small, manipulable version of the parabola from the first lesson. */
export function TangentPreview() {
  const [x, setX] = useState(1.25);
  const y = square(x);
  const slope = 2 * x;
  const description = `x₀ = ${formatNumber(x)}, tangentens hældning er ${formatNumber(slope)}`;
  return (
    <figure className="min-w-0">
      <Plot bare view={view} aspect={0.47} minHeight={168} maxHeight={320} label="Grafen for f(x) = x² og tangenten i det valgte punkt">
        <Axes x={x} />
        <Curve fn={square} color="var(--mf-fn)" width={2.5} />
        <Segment a={[x, 0]} b={[x, y]} color="var(--mf-tangent)" dash="4 4" />
        <InfiniteLine x0={x} y0={y} slope={slope} color="var(--mf-tangent)" width={2.25} />
        <XHandle
          x={x} y={y} min={-1.95} max={1.95}
          onChange={(v) => setX(Math.round(v * 20) / 20)}
          color="var(--mf-tangent)"
          label="Flyt røringspunktet"
          valueText={description}
        />
      </Plot>
      <figcaption className="flex min-h-11 flex-wrap items-center justify-between gap-1 px-4 py-2">
        <span className="flex items-center gap-1.5 text-xs text-ink-faint"><Icon name="move" size={15} />Træk i punktet</span>
        <Tex className="text-sm text-deriv" latex={`f'(${texNumber(x)}) = ${texNumber(slope)}`} />
      </figcaption>
    </figure>
  );
}
