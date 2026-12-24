import type { ReactNode } from 'react';
import { useId } from 'react';
import { formatNumber } from '@/app/i18n.ts';

/** A labelled range input with its value, coloured by the quantity it controls. */
export function SliderField({
  label,
  name,
  value,
  onChange,
  min,
  max,
  step,
  color = 'var(--mf-delta)',
  valueText,
  spoken,
}: {
  label: ReactNode;
  /** Accessible name in words. */
  name: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  color?: string;
  valueText?: string;
  /** What a screen reader says for the value when that is more than the visible text. */
  spoken?: string;
}) {
  const id = useId();
  const text = valueText ?? formatNumber(value);
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between" style={{ color }}>
        <span>{label}</span>
        <span className="tabular-nums">{text}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={name}
        aria-valuetext={spoken ?? text}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ ['--slider-color' as string]: color }}
      />
    </div>
  );
}
