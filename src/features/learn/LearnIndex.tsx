import { useEffect } from 'react';
import { useRoute } from '@/app/router.ts';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { chapterById, course, orderedLessons } from '@/content/index.ts';
import { useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { db } from '@/storage/db.ts';
import type { ChapterRole } from '@/types/content.ts';
import { LessonList } from './LessonList.tsx';

const ROLE_TEXT: Record<ChapterRole, string> = {
  foundation: 'Forudsætning',
  core: 'Kursets kerne',
  extension: 'Udvidelse',
};

export function LearnIndex() {
  const route = useRoute();
  const focus = route.query.get('chapter');
  const progress = useLiveQuery(() => db.lessons.toArray(), []);
  const available = course.chapters.filter((c) => c.status === 'available');
  const planned = course.chapters.filter((c) => c.status === 'planned');

  useEffect(() => {
    if (!focus) return;
    const target = document.getElementById(`chapter-${focus}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  }, [focus]);

  return (
    <div className="page">
      <header>
        <h1 className="page-title">{course.title}</h1>
        <RichText text={course.description} as="p" className="prose-math mt-3 text-ink-muted" />
      </header>

      {available.map((c) => (
        <section key={c.id} tabIndex={-1} id={`chapter-${c.id}`} className="mt-8 rounded-xl border border-line bg-panel px-5 pt-5 pb-1 sm:px-7">
          <div className="flex items-center gap-2 text-sm font-medium text-tangent">
            <Icon name="learn" /> Kapitel {c.number}
          </div>
          <h2 className="mt-1.5 font-serif text-2xl font-medium tracking-tight">{c.title}</h2>
          <RichText text={c.summary} as="p" className="mt-2 mb-4 text-sm text-ink-muted" />
          <div className="border-t border-line">
            <LessonList lessons={orderedLessons.filter((l) => l.chapter === c.id)} progress={progress ?? []} />
          </div>
        </section>
      ))}

      {planned.length > 0 && (
        <details key={focus} open={chapterById.get(focus ?? '')?.status === 'planned'} className="group mt-8 border-y border-line">
          <summary className="flex list-none items-center gap-3 py-4 font-medium hover:text-tangent [&::-webkit-details-marker]:hidden">
            <Icon name="chevron" className="group-open:rotate-90" />
            Planlagte kapitler <span className="text-sm text-ink-faint">{planned.length}</span>
          </summary>
          <ol>
            {planned.map((c) => (
              <li
                key={c.id}
                tabIndex={-1}
                id={`chapter-${c.id}`}
                className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t border-line py-4 pe-3 sm:grid-cols-[2rem_minmax(0,1fr)_9rem] ${focus === c.id ? 'bg-raised' : ''}`}
              >
                <span className="text-right text-ink-faint tabular-nums">{c.number}</span>
                <div>
                  <h2 className="font-medium">{c.title}</h2>
                  <RichText text={c.summary} as="p" className="mt-1 max-w-[70ch] font-serif text-sm leading-relaxed text-ink-muted" />
                </div>
                <div className="col-start-2 mt-1 text-xs text-ink-faint sm:col-start-3 sm:text-right">{ROLE_TEXT[c.role]} · Planlagt</div>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
