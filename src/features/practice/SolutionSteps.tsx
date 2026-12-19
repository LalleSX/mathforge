import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { SolutionStep } from '@/engine/generation/types.ts';

/** Nested solution steps; sub-derivations are indented under the step that needs them. */
export function SolutionSteps({ steps, depth = 0 }: { steps: readonly SolutionStep[]; depth?: number }) {
  return (
    <ol className={`flex flex-col gap-3 ${depth > 0 ? 'mt-2 border-l border-line pl-4' : ''}`}>
      {steps.map((s, i) => (
        <li key={i}>
          <div className="text-sm font-medium">
            <RichText text={s.title} />
          </div>
          {s.text && <RichText text={s.text} as="p" className="mt-0.5 font-serif text-[0.98rem] text-ink-muted" />}
          {s.latex && (
            <div className="mt-1 overflow-x-auto">
              <Tex latex={s.latex} display />
            </div>
          )}
          {s.children && s.children.length > 0 && <SolutionSteps steps={s.children} depth={depth + 1} />}
        </li>
      ))}
    </ol>
  );
}
