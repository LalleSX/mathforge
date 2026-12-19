import { Tex } from '@/components/Tex.tsx';
import type { Viewport } from '@/engine/visualization/viewport.ts';
import { usableRange } from '@/engine/visualization/viewport.ts';
import { NumberField } from '@/features/learn/widgets/NumberField.tsx';

const fields = [
  ['xMin', 'x', 'min', 'Mindste x-værdi'],
  ['xMax', 'x', 'max', 'Største x-værdi'],
  ['yMin', 'y', 'min', 'Mindste y-værdi'],
  ['yMax', 'y', 'max', 'Største y-værdi'],
] as const;

export function AxisControls({ view, onChange }: { view: Viewport; onChange: (view: Viewport) => void }) {
  return (
    <section aria-labelledby="axes-h">
      <h2 id="axes-h" className="font-medium">Koordinatsystem</h2>
      <div className="mt-3 grid grid-cols-2 items-start gap-3">
        {fields.map(([key, axis, bound, name]) => (
          <NumberField
            key={key}
            name={name}
            label={<Tex latex={`${axis}_{\\${bound}}`} />}
            value={view[key]}
            onChange={(v) => onChange({ ...view, [key]: v })}
            validate={(v) => {
              const lo = bound === 'min' ? v : view[`${axis}Min`];
              const hi = bound === 'max' ? v : view[`${axis}Max`];
              if (lo >= hi) return 'Minimum skal være mindre end maksimum.';
              if (!usableRange(lo, hi)) return 'Vælg et interval, der kan vises.';
            }}
            step={1}
          />
        ))}
      </div>
    </section>
  );
}
