import { useEffect, useMemo, useState } from 'react';
import { ui } from '@/app/i18n.ts';
import { navigate } from '@/app/router.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { chapterById, lessonById, orderedLessons, skillById } from '@/content/index.ts';
import { loadLessonBody } from '@/content/lessons/index.ts';
import { masteryLevel } from '@/engine/assessment/mastery.ts';
import { useActiveTime } from '@/hooks/useActiveTime.ts';
import { reportStorageFailure, useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { db } from '@/storage/db.ts';
import { setLessonCompleted } from '@/storage/progress.ts';
import { MasteryDot } from '@/features/progress/MasteryDot.tsx';
import type { Lesson, LessonBody } from '@/types/content.ts';
import { BlockView } from './blocks.tsx';
import { useReadingProgress } from './useReadingProgress.ts';

function LessonLink({ id }: { id: string }) {
  return <a className="text-ink-muted underline decoration-line-strong underline-offset-2 hover:text-ink" href={`#/learn/${id}`}>{lessonById.get(id)?.title}</a>;
}

/** Loads the lesson's text, then shows it. Deep links and reading progress need the sections in the page. */
export function LessonPage({ lessonId, sectionId }: { lessonId: string; sectionId?: string }) {
  const lesson = lessonById.get(lessonId);
  const [body, setBody] = useState<LessonBody | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!lesson) return;
    let alive = true;
    loadLessonBody(lesson.id).then(
      (b) => alive && setBody(b),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [lesson, attempt]);

  if (!lesson) {
    return (
      <div className="p-8">
        <h1 className="text-xl font-semibold">Lektionen findes ikke</h1>
        <p className="mt-2 text-ink-muted">
          <a href="#/learn" className="text-tangent underline">
            Se alle lektioner
          </a>
        </p>
      </div>
    );
  }
  if (body) return <LessonArticle lesson={lesson} body={body} sectionId={sectionId} />;
  return (
    <div className="page">
      <h1 className="page-title">{lesson.title}</h1>
      {failed ? (
        <div role="alert" className="mt-4 text-ink-muted">
          <p>Lektionen kunne ikke hentes. Tjek forbindelsen, og prøv igen.</p>
          <Button className="mt-3" icon="refresh" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>Prøv igen</Button>
        </div>
      ) : (
        <p role="status" className="mt-3 text-ink-faint">{ui.common.loading}</p>
      )}
    </div>
  );
}

function LessonArticle({ lesson, body, sectionId }: { lesson: Lesson; body: LessonBody; sectionId?: string }) {
  useActiveTime('learn', lesson.id);
  const progress = useLiveQuery(() => db.lessons.get(lesson.id), [lesson.id]);
  const mastery = useLiveQuery(() => db.mastery.toArray(), []);
  const activeSection = useReadingProgress(lesson);

  useEffect(() => {
    if (!sectionId || !lesson.sections.some((s) => s.id === sectionId)) return;
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [lesson, sectionId]);

  // The course and the review chapters are read separately: one does not lead into the other.
  const path = orderedLessons.filter((l) => chapterById.get(l.chapter)?.review === chapterById.get(lesson.chapter)?.review);
  const index = path.findIndex((l) => l.id === lesson.id);
  const [prev, next] = [path[index - 1], path[index + 1]];
  const masteryBySkill = useMemo(() => new Map((mastery ?? []).map((m) => [m.skillId, m])), [mastery]);
  const chapter = chapterById.get(lesson.chapter);
  const seen = new Set(progress?.sectionsSeen ?? []);
  const completed = progress?.completed ?? false;

  const contents = (
    <nav aria-label="Lektionens afsnit">
      <ol className="flex flex-col border-l border-line">
        {lesson.sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#/learn/${lesson.id}/${s.id}`}
              aria-current={activeSection === s.id ? 'location' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                event.preventDefault();
                const menu = event.currentTarget.closest('details');
                if (menu) menu.open = false;
                if (sectionId === s.id) {
                  const target = document.getElementById(s.id);
                  target?.focus({ preventScroll: true });
                  target?.scrollIntoView({ block: 'start' });
                } else navigate(`/learn/${lesson.id}/${s.id}`, undefined, { replace: true });
              }}
              className={`-ml-px flex items-center gap-2 border-l-2 py-2 pl-3 text-sm hover:text-ink ${activeSection === s.id ? 'border-tangent text-tangent' : 'border-transparent text-ink-muted'}`}
            >
              <span className="flex-1">{s.title}</span>
              {seen.has(s.id) && <><Icon name="check" size={14} className="text-tangent" /><span className="sr-only">Læst</span></>}
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-4 text-xs text-ink-muted tabular-nums">
        {seen.size} af {lesson.sections.length} afsnit læst{completed ? ', gennemført' : ''}
      </div>
      <progress className="mt-2 block h-1 w-full accent-tangent" value={seen.size} max={lesson.sections.length} aria-label="Læste afsnit" />
    </nav>
  );

  return (
    <div className="page flex gap-10">
      <article className="min-w-0 flex-1">
        <header className="max-w-[68ch]">
          <nav aria-label="Brødkrumme" className="text-sm text-ink-muted">
            <a href="#/learn" className="hover:text-ink">
              Lær
            </a>
            <span className="mx-1.5 text-ink-faint">/</span>
            <a href={`#/learn?chapter=${chapter?.id}`} className="hover:text-ink">
              {chapter?.number}. {chapter?.title}
            </a>
          </nav>
          <h1 className="page-title mt-3">{lesson.title}</h1>
          <RichText text={lesson.summary} as="p" className="prose-math mt-2 text-ink-muted" />
          <p className="mt-2 text-sm text-ink-faint">
            Ca. {lesson.estimatedMinutes} minutter
            {lesson.prerequisites.length > 0 && (
              <>
                {', bygger på '}
                {lesson.prerequisites.map((p, i) => (
                  <span key={p}>
                    {i > 0 && ', '}
                    <LessonLink id={p} />
                  </span>
                ))}
              </>
            )}
          </p>
          {lesson.refresh && (
            <p className="mt-1 text-sm text-ink-faint">
              Genopfrisk eventuelt:{' '}
              {lesson.refresh.map((id, i) => <span key={id}>{i > 0 && ' · '}<LessonLink id={id} /></span>)}
            </p>
          )}
          <details data-print-hide className="group mt-5 rounded-lg border border-line bg-panel p-3 xl:hidden">
            <summary className="flex list-none items-center gap-2 text-sm font-medium">
              <Icon name="list" /> I denne lektion
              <span className="ms-auto text-xs text-ink-muted">{seen.size}/{lesson.sections.length}</span>
              <Icon name="chevron" size={16} className="group-open:rotate-90" />
            </summary>
            <div className="mt-3">{contents}</div>
          </details>
          <section aria-labelledby="objectives" className="mt-5 border-y border-line py-3">
            <h2 id="objectives" className="text-sm font-medium">
              Efter lektionen kan du
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {lesson.objectives.map((o) => (
                <li key={o.id} className="flex gap-2.5 font-serif text-[1rem]">
                  <span className="mt-1.5 flex w-6 shrink-0 gap-0.5">
                    {o.skills.map((s) => (
                      <MasteryDot key={s} level={masteryLevel(masteryBySkill.get(s))} title={skillById.get(s)?.title ?? s} />
                    ))}
                  </span>
                  <RichText text={o.text} />
                </li>
              ))}
            </ul>
          </section>
        </header>

        {lesson.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`h-${section.id}`} tabIndex={-1} className="mt-10 scroll-mt-5 focus-visible:outline-none">
            <h2 id={`h-${section.id}`} className="max-w-[68ch] text-[1.3rem] font-semibold tracking-[-0.01em]">
              {section.title}
            </h2>
            <div className="mt-3 flex flex-col gap-5">
              {(body[section.id] ?? []).map((b, i) => (
                <BlockView key={i} block={b} lessonId={lesson.id} />
              ))}
            </div>
          </section>
        ))}

        <footer className="mt-12 flex flex-wrap items-center gap-3 border-t border-line pt-5">
          <Button variant={completed ? 'secondary' : 'primary'} icon="check" onClick={() => void setLessonCompleted(lesson.id, !completed).catch(reportStorageFailure)}>
            {completed ? 'Gennemført (fortryd)' : 'Markér som gennemført'}
          </Button>
          <span className="hidden flex-1 lg:block" />
          {prev && (
            <a href={`#/learn/${prev.id}`} className="text-sm text-ink-muted hover:text-ink">
              Forrige: {prev.title}
            </a>
          )}
          {next && (
            <Button variant="secondary" onClick={() => navigate(`/learn/${next.id}`)}>
              Næste: {next.title}
            </Button>
          )}
        </footer>
      </article>

      <aside data-print-hide className="sticky top-8 hidden max-h-[calc(100dvh-4rem)] w-60 shrink-0 self-start overflow-y-auto xl:block" aria-label="Indhold">
        <h2 className="mb-3 text-sm font-medium">I denne lektion</h2>
        {contents}
      </aside>
    </div>
  );
}
