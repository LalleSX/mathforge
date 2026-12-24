import type { ReactNode } from 'react';
import { useId } from 'react';
import type { Chapter } from '@/types/content.ts';

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-9 shrink-0 rounded-lg border px-3 py-1.5 text-sm pointer-coarse:min-h-10 ${active ? 'border-tangent/50 bg-tangent/10 font-medium text-tangent' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink'}`}
    >
      {children}
    </button>
  );
}

/** One chip per chapter, with "Alle" first and the review chapters last. Extra chips are passed as children. The row scrolls on narrow screens. */
export function ChapterFilter({ chapters, value, onChange, children }: {
  chapters: readonly Chapter[];
  value: string | null;
  onChange: (chapter: string | null) => void;
  children?: ReactNode;
}) {
  const chips = (review: boolean): ReactNode => chapters.filter((c) => (c.review ?? false) === review).map((c) => (
    <Chip key={c.id} active={value === c.id} onClick={() => onChange(c.id)}>{c.title}</Chip>
  ));
  const id = useId();
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto p-1 whitespace-nowrap sm:flex-wrap" role="group" aria-label="Filtrér efter kapitel">
      <Chip active={value === null} onClick={() => onChange(null)}>Alle</Chip>
      {children}
      {chips(false)}
      {chapters.some((c) => c.review) && (
        <div role="group" aria-labelledby={id} className="flex shrink-0 gap-1.5 sm:shrink sm:flex-wrap">
          <span id={id} className="self-center px-1.5 text-sm text-ink-faint">Repetition</span>
          {chips(true)}
        </div>
      )}
    </div>
  );
}
