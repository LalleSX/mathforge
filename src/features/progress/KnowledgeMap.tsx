import { useState } from 'react';
import { href } from '@/app/router.ts';
import { chapterById, course } from '@/content/index.ts';
import type { LessonProgressRow } from '@/storage/db.ts';

interface Position {
  column: number;
  row: number;
}

/** Lay out each chapter below its prerequisites. Two grid tracks per chapter
 * allow a row with an odd number of cards to sit exactly in the centre. */
function chapterLayout() {
  const depths = new Map<string, number>();
  const depth = (id: string): number => {
    const cached = depths.get(id);
    if (cached !== undefined) return cached;
    const parents = chapterById.get(id)!.prerequisites;
    const row = parents.length ? 1 + Math.max(...parents.map(depth)) : 0;
    depths.set(id, row);
    return row;
  };
  const rows: string[][] = [];
  for (const chapter of course.chapters) (rows[depth(chapter.id)] ??= []).push(chapter.id);
  const width = Math.max(...rows.map((r) => r.length));
  const positions = new Map<string, Position>();
  rows.forEach((ids, row) => ids.forEach((id, i) => positions.set(id, { row, column: width - ids.length + i * 2 + 1 })));
  return { positions, tracks: width * 2, rows: rows.length };
}

const layout = chapterLayout();

function connection(from: Position, to: Position): string {
  const x = from.column;
  const y = from.row + 0.5;
  const end = to.row + 0.5;
  // Take longer links around the outside to avoid passing through another card.
  if (end - y > 1) {
    const side = x + to.column <= layout.tracks ? 0 : layout.tracks;
    return `M${x} ${y} V${y + 0.48} H${side} V${end - 0.48} H${to.column} V${end}`;
  }
  return `M${x} ${y} C${x} ${y + 0.9} ${to.column} ${end - 0.9} ${to.column} ${end}`;
}

function relatives(id: string): Set<string> {
  const result = new Set([id]);
  const visit = (key: string, upstream: boolean): void => {
    const ids = upstream ? chapterById.get(key)!.prerequisites : course.chapters.filter((c) => c.prerequisites.includes(key)).map((c) => c.id);
    for (const next of ids) {
      if (result.has(next)) continue;
      result.add(next);
      visit(next, upstream);
    }
  };
  visit(id, true);
  visit(id, false);
  return result;
}

/** On narrow screens the same links form a list with explicit prerequisites. */
export function KnowledgeMap({ lessons }: { lessons: readonly LessonProgressRow[] }) {
  const [focus, setFocus] = useState<string | null>(null);
  const related = focus ? relatives(focus) : null;
  const completed = new Set(lessons.filter((l) => l.completed).map((l) => l.lessonId));

  return (
    <div className="@container">
      <div className="relative @4xl:grid @4xl:auto-rows-fr" style={{ gridTemplateColumns: `repeat(${layout.tracks}, minmax(0, 1fr))` }}>
        <svg viewBox={`-0.05 0 ${layout.tracks + 0.1} ${layout.rows}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden size-full @4xl:block" aria-hidden="true">
          {course.chapters.flatMap((c) => c.prerequisites.map((id) => {
            const highlighted = related?.has(id) && related.has(c.id);
            return (
              <path
                key={`${id}-${c.id}`}
                d={connection(layout.positions.get(id)!, layout.positions.get(c.id)!)}
                fill="none"
                stroke={highlighted ? 'var(--mf-tangent)' : 'var(--mf-line-strong)'}
                strokeWidth={highlighted ? 2 : 1.5}
                vectorEffect="non-scaling-stroke"
              />
            );
          }))}
        </svg>
        {course.chapters.map((c) => {
          const { row, column } = layout.positions.get(c.id)!;
          const available = c.status === 'available';
          const count = c.lessons.filter((id) => completed.has(id)).length;
          const prereqs = c.prerequisites.map((p) => chapterById.get(p)!.title);
          return (
            <a
              key={c.id}
              href={href('/learn', { chapter: c.id })}
              style={{ gridRow: row + 1, gridColumn: `${column} / span 2` }}
              onMouseEnter={() => setFocus(c.id)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(c.id)}
              onBlur={() => setFocus(null)}
              className={`relative flex flex-col justify-center gap-1 border-t border-line py-3 text-sm hover:text-tangent @4xl:mx-2 @4xl:my-4 @4xl:rounded-lg @4xl:border @4xl:bg-panel @4xl:px-3 @4xl:text-center @4xl:hover:border-tangent ${
                available ? 'text-tangent @4xl:border-tangent/70' : 'text-ink-muted @4xl:border-line-strong'
              } ${related && !related.has(c.id) ? '@4xl:opacity-45' : ''}`}
            >
              <span className="font-medium text-pretty [overflow-wrap:anywhere]">{c.number}. {c.title}</span>
              <span className="text-xs text-ink-faint">{available ? `${count} af ${c.lessons.length} lektioner læst` : 'Planlagt'}</span>
              {!!prereqs.length && <span className="text-xs text-ink-muted @4xl:sr-only">Bygger på {prereqs.join(' og ')}</span>}
            </a>
          );
        })}
      </div>
    </div>
  );
}
