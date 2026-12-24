import type { Ref } from 'react';
import { useId, useImperativeHandle, useRef } from 'react';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { MathInput } from '@/components/MathInput.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { ExerciseAnswer } from '@/engine/generation/types.ts';

interface AnswerFieldProps {
  readonly answer: ExerciseAnswer;
  /** LaTeX, or the number of the chosen option. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSubmit?: () => void;
  readonly disabled?: boolean;
  readonly errorId?: string;
  readonly focusOnMount?: boolean;
  /** Replaces the answer's own label, e.g. in the later lines of a derivation. */
  readonly line?: { readonly label: string; readonly name: string };
  /** Show the name of a choice, when the exercise has other answers too. */
  readonly named?: boolean;
  readonly ref?: Ref<MathInputHandle>;
}

/** "Kvotient" → "Svar, kvotient" */
const spokenName = (answer: ExerciseAnswer): string => `Svar, ${answer.name.charAt(0).toLocaleLowerCase('da-DK')}${answer.name.slice(1)}`;

/** The field for one answer: a math input with its label, or the options of a choice. */
export function AnswerField({ answer, line, named, ...field }: AnswerFieldProps) {
  if (answer.kind === 'choice') return <ChoiceField answer={answer} named={named} {...field} />;
  return (
    <div className="flex min-w-0 items-center gap-2 @md:gap-3">
      <div className="max-w-[30%] shrink-0 text-right text-ink-muted @sm:min-w-20 @sm:text-lg">
        <Tex latex={line?.label ?? answer.label} />
      </div>
      <div className="min-w-0 flex-1">
        <MathInput {...field} label={line?.name ?? spokenName(answer)} />
      </div>
    </div>
  );
}

function ChoiceField({ answer, value, onChange, onSubmit, disabled, errorId, named, ref }: AnswerFieldProps) {
  const group = useId();
  const options = answer.options ?? [];
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  useImperativeHandle(ref, () => ({
    focus: () => inputs.current[Math.max(0, Number(value) - 1)]?.focus(),
    clear: () => onChange(''),
  }));
  return (
    <fieldset aria-describedby={errorId} className="flex min-w-0 flex-col gap-1.5">
      <legend className={named ? 'mb-1.5 text-sm text-ink-muted' : 'sr-only'}>{answer.name}</legend>
      {options.map((o, i) => (
        <label
          key={o.text}
          className={`flex min-h-11 items-start gap-3 rounded-lg border px-3 py-2.5 ${value === String(i + 1) ? 'border-tangent bg-tangent/10' : 'border-line-strong'} ${disabled ? '' : 'cursor-pointer hover:border-tangent'}`}
        >
          <input
            ref={(el) => { inputs.current[i] = el; }}
            type="radio"
            name={group}
            value={i + 1}
            checked={value === String(i + 1)}
            disabled={disabled}
            aria-label={o.spoken}
            onChange={() => onChange(String(i + 1))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !onSubmit) return;
              e.preventDefault();
              onSubmit();
            }}
            className="mt-1 size-4 shrink-0 accent-tangent"
          />
          <RichText text={o.text} className="min-w-0 font-serif" />
        </label>
      ))}
    </fieldset>
  );
}
