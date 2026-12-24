import { useRef } from 'react';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { MathInput } from '@/components/MathInput.tsx';
import { Tex } from '@/components/Tex.tsx';
import { skillById } from '@/content/index.ts';
import type { SolutionStep } from '@/engine/generation/types.ts';
import { practiceHref } from '@/features/practice/links.ts';
import { SolutionSteps } from '@/features/practice/SolutionSteps.tsx';

/** The function a calculator works on. */
export function FunctionField({ value, onChange, label, errorId }: { value: string; onChange: (latex: string) => void; label: string; errorId?: string }) {
  const input = useRef<MathInputHandle>(null);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="font-medium">Funktion</h2>
        <Button className="ms-auto" variant="ghost" icon="cross" disabled={!value} onClick={() => {
          input.current?.clear();
          input.current?.focus();
        }}>Ryd felt</Button>
      </div>
      <div className="flex items-center gap-3">
        <Tex className="shrink-0 text-lg" latex="f(x) =" />
        <div className="min-w-0 flex-1">
          <MathInput ref={input} value={value} onChange={onChange} label={label} errorId={errorId} />
        </div>
      </div>
    </>
  );
}

export function Examples<T extends { readonly title: string }>({ examples, onPick }: { examples: readonly T[]; onPick: (example: T) => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="text-ink-muted">Prøv et eksempel</span>
      {examples.map((example) => (
        <button type="button" key={example.title} className="min-h-8 text-tangent underline-offset-4 hover:underline" onClick={() => onPick(example)}>
          {example.title}
        </button>
      ))}
    </div>
  );
}

/** How the result was found, with a link to exercises that use the same rule. */
export function Derivation({ steps, skillId = '' }: { steps: readonly SolutionStep[]; skillId?: string }) {
  const skill = skillById.get(skillId);
  return (
    <section aria-labelledby="steps-h" className="mt-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 id="steps-h" className="section-title">Regler og mellemregninger</h2>
        {skill && (
          <a className="inline-flex items-center gap-1.5 text-sm text-tangent hover:underline" href={practiceHref(skill.id)}>
            Øv {skill.title.toLocaleLowerCase('da-DK')} <Icon name="arrow" size={16} />
          </a>
        )}
      </div>
      <SolutionSteps steps={steps} />
    </section>
  );
}
