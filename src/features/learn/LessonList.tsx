import { Icon } from '@/components/Icon.tsx';
import { chapterById } from '@/content/index.ts';
import type { LessonProgressRow } from '@/storage/db.ts';
import type { Lesson } from '@/types/content.ts';

export function LessonList({ lessons, progress }: { lessons: readonly Lesson[]; progress: readonly LessonProgressRow[] }) {
  return (
    <ol className="@container divide-y divide-line">
      {lessons.map((lesson) => {
        const chapter = chapterById.get(lesson.chapter)!;
        const row = progress.find((p) => p.lessonId === lesson.id);
        const seen = row?.sectionsSeen.length ?? 0;
        const total = lesson.sections.length;
        const label = row?.completed ? 'Gennemført' : seen ? `${seen} af ${total} afsnit læst` : 'Ikke startet';
        return (
          <li key={lesson.id}>
            <a href={`#/learn/${lesson.id}`} className="group flex items-center gap-3 py-4 hover:text-tangent @md:gap-4">
              <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-lg border text-sm font-medium tabular-nums ${row?.completed ? 'border-tangent/30 bg-tangent/10 text-tangent' : 'border-line bg-panel text-ink-muted group-hover:text-tangent'}`}>
                {row?.completed ? <Icon name="check" /> : `${chapter.number}.${chapter.lessons.indexOf(lesson.id) + 1}`}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-medium">{lesson.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-faint">
                  <span>{total} afsnit</span><span aria-hidden="true">·</span><span>Ca. {lesson.estimatedMinutes} min.</span>
                  <span className={`@lg:hidden ${!seen && !row?.completed ? 'hidden' : 'text-tangent'}`}>{label}</span>
                </span>
              </span>
              <span className={`hidden text-xs @lg:block ${row?.completed ? 'text-tangent' : 'text-ink-muted'}`}>
                {label}
                {seen > 0 && !row?.completed && (
                  <span className="mt-1.5 block h-1 rounded-full bg-raised" aria-hidden="true">
                    <span className="block h-full rounded-full bg-tangent" style={{ width: `${100 * seen / total}%` }} />
                  </span>
                )}
              </span>
              <Icon name="chevron" size={17} className="shrink-0 text-ink-faint group-hover:text-tangent" />
            </a>
          </li>
        );
      })}
    </ol>
  );
}
