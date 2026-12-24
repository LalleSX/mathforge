import { useEffect } from 'react';
import { href, useRoute } from '@/app/router.ts';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { availableChapters, chapterById, course, orderedLessons } from '@/content/index.ts';
import { useLiveQuery } from '@/hooks/useLiveQuery.ts';
import type { LessonProgressRow } from '@/storage/db.ts';
import { db } from '@/storage/db.ts';
import type { Chapter, ChapterRole } from '@/types/content.ts';
import { LessonList } from './LessonList.tsx';

const ROLE_TEXT: Record<ChapterRole, string> = {
  foundation: 'Forudsætning',
  core: 'Kursets kerne',
  extension: 'Udvidelse',
};

export function LearnIndex() {
  const route = useRoute();
  const focus = route.query.get('chapter');
  const progress = useLiveQuery(() => db.lessons.toArray(), []) ?? [];
  const main = availableChapters.filter((c) => !c.review);
  const review = availableChapters.filter((c) => c.review);
  const planned = course.chapters.filter((c) => c.status === 'planned');

  useEffect(() => {
    if (!focus) return;
    const target = document.getElementById(`chapter-${focus}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: chapterById.get(focus)?.status === 'planned' ? 'center' : 'start' });
  }, [focus]);

  return (
    <div className="page">
      <header>
        <h1 className="page-title">{course.title}</h1>
        <RichText text={course.description} as="p" className="prose-math mt-3 text-ink-muted" />
        {review.length > 0 && (
          <p className="mt-3 text-sm text-ink-muted">
            Mangler du noget af det, kurset bygger på, så <a href={href('/learn', { chapter: 'review' })} className="text-tangent underline underline-offset-4">gå til repetitionen</a>.
          </p>
        )}
      </header>

      <div className="mt-8 border-b border-line">
        {main.map((c) => <ChapterSection key={c.id} chapter={c} heading="h2" focused={focus === c.id} progress={progress} />)}
      </div>

      {review.length > 0 && (
        <section tabIndex={-1} id="chapter-review" aria-labelledby="review-h" className="scroll-mt-6 pt-12">
          <h2 id="review-h" className="font-serif text-3xl font-medium tracking-tight">Repetition</h2>
          <p className="mt-2 mb-7 max-w-[70ch] text-ink-muted">Stof, du sikkert har mødt før. Slå op i det, når noget driller, eller læs det igennem, inden du går i gang med kurset.</p>
          <div className="border-b border-line">
            {review.map((c) => <ChapterSection key={c.id} chapter={c} heading="h3" focused={focus === c.id} progress={progress} />)}
          </div>
        </section>
      )}

      {planned.length > 0 && (
        <details key={focus} open={chapterById.get(focus ?? '')?.status === 'planned'} className="group border-b border-line">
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

function ChapterSection({ chapter: c, heading: Heading, focused, progress }: { chapter: Chapter; heading: 'h2' | 'h3'; focused: boolean; progress: readonly LessonProgressRow[] }) {
  const lessons = orderedLessons.filter((l) => l.chapter === c.id);
  const done = lessons.filter((l) => progress.some((p) => p.lessonId === l.id && p.completed)).length;
  return (
    <section tabIndex={-1} id={`chapter-${c.id}`} aria-labelledby={`chapter-h-${c.id}`} className={`grid gap-x-10 border-t border-line pt-6 pb-3 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] ${focused ? 'border-t-tangent' : ''}`}>
      <div className="lg:pb-4">
        <div className="text-sm font-medium text-tangent">Kapitel {c.number}</div>
        <Heading id={`chapter-h-${c.id}`} className="mt-1 font-serif text-2xl font-medium tracking-tight">{c.title}</Heading>
        <RichText text={c.summary} as="p" className="mt-2 text-sm text-ink-muted" />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm [&>a]:inline-flex [&>a]:min-h-8 [&>a]:items-center [&>a]:gap-1.5 [&>a]:text-ink-muted hover:[&>a]:text-tangent pointer-coarse:[&>a]:min-h-10">
          <a href={href('/practice', { chapter: c.id })} aria-label={`Øv ${c.title.toLowerCase()}`}><Icon name="practice" size={15} />Øv</a>
          <a href={href('/formulas', { chapter: c.id })} aria-label={`Formler til ${c.title.toLowerCase()}`}><Icon name="formulas" size={15} />Formler</a>
          {done > 0 && <span className="text-xs text-ink-faint">{done} af {lessons.length} gennemført</span>}
        </div>
      </div>
      <div className="mt-3 border-t border-line lg:mt-0 lg:border-t-0">
        <LessonList lessons={lessons} progress={progress} />
      </div>
    </section>
  );
}
