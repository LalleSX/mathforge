import { formatNumber } from '@/app/i18n.ts';
import { PlotText, usePlot, XHandle } from '@/components/plot/Plot.tsx';
import { niceStep } from '@/engine/visualization/viewport.ts';

/** The end points a and b of an integral as handles on the x-axis. They keep their order and stay in the picture. */
export function IntervalHandles({ a, b, onChangeA, onChangeB, color, spoken }: { a: number; b: number; onChangeA: (a: number) => void; onChangeB: (b: number) => void; color: string; /** The result, read aloud after the value. */ spoken: string }) {
  const { view, frame } = usePlot();
  const step = niceStep(view.xMax - view.xMin, 100);
  const round = (x: number): number => Number((Math.round(x / step) * step).toFixed(9));
  const [low, high] = [round(view.xMin + 1.5 * step), round(view.xMax - 1.5 * step)];
  // Far enough apart that neither handle covers the other.
  const gap = (28 / frame.width) * (view.xMax - view.xMin);
  const [beforeB, afterA] = [round(b - gap), round(a + gap)];
  const y = Math.min(view.yMax, Math.max(view.yMin, 0));
  return (
    <>
      {/* Below the tick labels, because end points are often whole numbers. */}
      <PlotText x={a} y={y} dy={32} anchor="middle" color={color}>a</PlotText>
      <PlotText x={b} y={y} dy={32} anchor="middle" color={color}>b</PlotText>
      <XHandle x={a} y={y} onChange={(x) => onChangeA(Math.max(low, Math.min(beforeB, round(x))))} min={low} max={beforeB} step={step} color={color} label="Nedre grænse a" valueText={`a = ${formatNumber(a)}, ${spoken}`} />
      <XHandle x={b} y={y} onChange={(x) => onChangeB(Math.min(high, Math.max(afterA, round(x))))} min={afterA} max={high} step={step} color={color} label="Øvre grænse b" valueText={`b = ${formatNumber(b)}, ${spoken}`} />
    </>
  );
}
