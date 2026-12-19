import type { ReactNode } from 'react';
import { useId, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';

// Do not put locale grouping separators into an editable number. A Danish
// "10.000" must never turn into 10 when a field loses focus.
const editable = (v: number): string => String(Number(v.toPrecision(13))).replace('.', ',');

function parse(text: string): number {
  const clean = text.trim().replace(',', '.').replace('−', '-');
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(clean) ? Number(clean) : NaN;
}

/** Preserve the exact external value until the learner actually edits it. */
export function NumberField({
  label,
  name,
  value,
  onChange,
  step = 0.1,
  min,
  max,
  nonzero = false,
  validate,
  color,
}: {
  label: ReactNode;
  name: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  nonzero?: boolean;
  validate?: (v: number) => string | undefined;
  color?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<{ at: number; text: string; error?: string } | null>(null);
  if (draft && draft.at !== value) setDraft(null);
  const check = (v: number): string | undefined => {
    if (!Number.isFinite(v)) return 'Skriv et tal.';
    if (nonzero && v === 0) return 'Vælg en anden værdi end 0.';
    if ((min !== undefined && v < min) || (max !== undefined && v > max)) {
      if (min !== undefined && max !== undefined) return `Skriv et tal mellem ${formatNumber(min)} og ${formatNumber(max)}.`;
      return min !== undefined ? `Mindste værdi er ${formatNumber(min)}.` : `Største værdi er ${formatNumber(max!)}.`;
    }
    return validate?.(v);
  };
  const submit = (text: string): void => {
    const v = parse(text);
    const error = check(v);
    if (error) {
      setDraft({ at: value, text, error });
      return;
    }
    setDraft(null);
    if (v !== value) onChange(v);
  };
  const commit = (): void => {
    if (draft) submit(draft.text);
  };
  return (
    <div className="grid min-w-0 max-w-52 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1">
      <label htmlFor={id} className="min-w-6 text-sm" style={color ? { color } : undefined}>
        {label}
      </label>
      <input
        id={id}
        aria-label={name}
        inputMode="decimal"
        value={draft?.text ?? editable(value)}
        aria-invalid={!!draft?.error}
        aria-describedby={draft?.error ? `${id}-err` : undefined}
        onChange={(e) => setDraft({ at: value, text: e.target.value })}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          else if (e.key === 'Escape') setDraft(null);
          else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            const start = draft ? parse(draft.text) : value;
            const increment = e.key === 'ArrowUp' ? step : -step;
            const next = Number(((Number.isFinite(start) ? start : value) + increment).toFixed(10));
            const candidate = nonzero && next === 0 ? increment : next;
            if (!check(candidate)) submit(editable(candidate));
          } else return;
          e.preventDefault();
        }}
        className={`h-9 w-full min-w-0 rounded-md border bg-sunken px-2 text-right text-base tabular-nums pointer-fine:text-sm ${draft?.error ? 'border-bad' : 'border-line-strong'}`}
      />
      {draft?.error && (
        <span id={`${id}-err`} role="alert" className="col-span-2 text-xs text-bad">
          {draft.error}
        </span>
      )}
    </div>
  );
}
