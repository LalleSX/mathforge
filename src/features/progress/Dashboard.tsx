import { formatDuration, ui } from '@/app/i18n.ts';
import { Icon } from '@/components/Icon.tsx';
import { ExerciseSymbol } from '@/features/practice/ExerciseSymbol.tsx';
import { availableChapters, chapterById, course, exerciseTypes, lessonById, orderedLessons, skillById } from '@/content/index.ts';
import type { Recommendation } from '@/engine/assessment/recommend.ts';
import { recommend } from '@/engine/assessment/recommend.ts';
import { useNow } from '@/hooks/useNow.ts';
import { dailyActivity, localDay } from '@/storage/activity.ts';
import { calculatorHref, calculators } from '@/features/formulas/calculators.ts';
import { practiceHref } from '@/features/practice/links.ts';
import { currentChapter, lessonInfos, useProgressData } from './data.ts';
import { SkillChapters } from './SkillTable.tsx';
import { TangentPreview } from './TangentPreview.tsx';
import { LessonList } from '@/features/learn/LessonList.tsx';

type Data = ReturnType<typeof useProgressData>;

function NextStep({ rec, data }: { rec?: Recommendation; data: Data }) {
  const lesson = rec && 'lessonId' in rec ? lessonById.get(rec.lessonId) : undefined;
  const chapter = lesson && chapterById.get(lesson.chapter);
  const lastSection = lesson && rec?.kind === 'continue-lesson' ? data.lessons.find((l) => l.lessonId === lesson.id)?.lastSection : null;
  const resume = lesson?.sections.find((s) => s.id === lastSection);
  const skill = rec?.kind === 'review' ? rec.skills[0] : rec?.kind === 'practice-skill' ? rec.skillId : undefined;
  const href = lesson ? `#/learn/${lesson.id}${resume ? `/${resume.id}` : ''}` : skill ? practiceHref(skill) : '#/practice';
  const action = lesson ? (resume ? 'Fortsæt lektion' : 'Start lektion') : rec?.kind === 'review' ? 'Repetér nu' : 'Vælg opgave';
  return (
    <section aria-labelledby="next-h" className="@container mt-6 rounded-2xl border border-line bg-panel">
      <div className="grid items-center @2xl:grid-cols-[1fr_48%]">
        <div className="min-w-0 px-5 py-6 @lg:px-6 @3xl:px-8 @5xl:px-10">
          <div className="flex items-center gap-2 text-sm font-medium text-tangent">
            <Icon name={lesson ? 'learn' : 'practice'} />
            {chapter ? `Kapitel ${chapter.number} · ${chapter.title}` : rec?.kind === 'review' ? 'Tid til repetition' : 'Øv dig videre'}
          </div>
          <h2 id="next-h" className="mt-3 font-serif text-[clamp(1.6rem,1rem+1.6cqi,2.4rem)] leading-[1.22] font-medium tracking-[-0.035em]">
            {lesson?.title ?? (skill && skillById.get(skill)?.title) ?? 'Alle lektioner gennemført'}
          </h2>
          {lesson ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5"><Icon name="list" size={16} />
                {rec?.kind === 'continue-lesson' ? `${rec.sectionsSeen} af ${rec.sectionCount} afsnit læst` : `${lesson.sections.length} afsnit`}
              </span>
              <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={16} />Ca. {lesson.estimatedMinutes} min.</span>
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              {rec?.kind === 'review' ? 'Genopfrisk det, du har lært, med en ny opgave.' :
                rec?.kind === 'practice-skill' ? (rec.reason === 'new' ? 'Prøv din første opgave i emnet.' : 'Prøv en opgave mere for at blive mere sikker.') :
                'Du er ajour med dine repetitioner.'}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href={href} className="inline-flex min-h-11 items-center gap-3 rounded-lg bg-tangent px-4 py-2 text-sm font-semibold text-accent-ink hover:brightness-110">
              {skill && rec?.kind === 'practice-skill' ? 'Øv nu' : action}<Icon name="arrow" size={17} />
            </a>
            <a href={lesson ? '#/practice' : '#/learn'} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-ink-muted hover:text-ink">
              <Icon name={lesson ? 'practice' : 'learn'} size={17} />{lesson ? 'Gå til øvelser' : 'Se lektioner'}
            </a>
          </div>
        </div>
        <div className="overflow-clip rounded-b-2xl border-t border-line @2xl:rounded-s-none @2xl:rounded-e-2xl @2xl:border-t-0">
          <TangentPreview />
        </div>
      </div>
    </section>
  );
}

function Week({ data, now }: { data: Data; now: number }) {
  const days = dailyActivity(data.activity, 7, now);
  const attempts = data.attempts;
  const activeDays = new Set(attempts.map((a) => localDay(a.at)));
  const correct = attempts.filter((a) => a.quality === 1).length;
  const ms = days.reduce((sum, a) => sum + a.ms, 0);
  return (
    <section aria-labelledby="week-h">
      <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
        <h2 id="week-h" className="section-title">Din aktivitet</h2>
        <a href="#/progress" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-tangent">Fremskridt <Icon name="arrow" size={15} /></a>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <div>
          <dt className="text-xs text-ink-muted">Tid<span className="sr-only"> de sidste 7 dage</span></dt>
          <dd className="mt-1 text-xl font-medium tracking-tight">{formatDuration(ms)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Opgaver<span className="sr-only"> de sidste 7 dage</span></dt>
          <dd className="mt-1 text-xl font-medium">{attempts.length}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Uden hjælp<span className="sr-only">, rigtige i første forsøg</span></dt>
          <dd className="mt-1 text-xl font-medium">{attempts.length ? correct : '–'}</dd>
        </div>
      </dl>
      <ol className="mt-6 flex justify-between gap-1" aria-label="Aktivitet de sidste 7 dage">
        {days.map(({ day, ms: dayMs }, i) => {
          const date = new Date(`${day}T12:00:00`);
          const active = dayMs > 0 || activeDays.has(day);
          const today = i === days.length - 1;
          const label = `${date.toLocaleDateString('da-DK', { day: 'numeric', month: 'long' })}, ${active ? formatDuration(dayMs) : 'ingen aktivitet'}`;
          return (
            <li key={day} title={label} aria-current={today ? 'date' : undefined} className="flex flex-col items-center gap-2">
              <span className="sr-only">{label}</span>
              <span aria-hidden="true" className={`text-xs capitalize ${today ? 'text-tangent' : 'text-ink-faint'}`}>{date.toLocaleDateString('da-DK', { weekday: 'short' }).replace('.', '')}</span>
              <span aria-hidden="true" className={`grid size-8 place-items-center rounded-full text-sm ${active ? 'bg-tangent text-accent-ink' : today ? 'border border-tangent text-tangent' : 'bg-raised text-ink-muted'}`}>
                {active ? <Icon name="check" size={17} /> : date.getDate()}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Dashboard() {
  const now = useNow();
  const data = useProgressData(now, 'dashboard');
  if (!data.loaded && !data.failed) return <div className="page text-ink-faint">{ui.common.loading}</div>;
  const recs = recommend(lessonInfos, data.lessonState, data.mastery, now);
  const suggestions = recs.slice(1).filter((r) => r.kind === 'practice-skill');
  const moreReviews = recs[0]?.kind === 'review' ? recs[0].skills.slice(1) : [];
  const targets = [...moreReviews, ...suggestions.map((r) => r.skillId)];
  const chapter = currentChapter(recs, data.mastery);
  const practised = new Set(data.mastery.filter((m) => m.attempts > 0).map((m) => skillById.get(m.skillId)?.chapter));
  const date = new Date(now);
  return (
    <div className="page @container">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Oversigt</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{ui.courseLabel} · {course.title}</p>
        </div>
        <time dateTime={localDay(now)} className="hidden items-center gap-2 text-sm text-ink-muted @2xl:inline-flex">
          <Icon name="calendar" size={17} />
          <span className="first-letter:uppercase">{date.toLocaleDateString('da-DK', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </time>
      </header>

      <NextStep rec={recs[0]} data={data} />

      <div className="mt-8 grid gap-9 @2xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @5xl:gap-14">
        <div className="min-w-0">
          <section aria-labelledby="lessons-h">
            <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
              <h2 id="lessons-h" className="section-title">{chapter.title}</h2>
              <a href="#/learn" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-tangent">Alle kapitler <Icon name="arrow" size={15} /></a>
            </div>
            <LessonList lessons={orderedLessons.filter((l) => l.chapter === chapter.id)} progress={data.lessons} />
          </section>

          <section className="mt-8" aria-labelledby="practice-h">
            <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
              <h2 id="practice-h" className="section-title">Øvelser</h2>
              <a href="#/practice" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-tangent">Alle opgavetyper <Icon name="arrow" size={15} /></a>
            </div>
            <ul className="divide-y divide-line">
              {targets.map((s) => (
                <li key={s}>
                  <a className="flex items-center gap-3 py-3 text-sm text-tangent hover:underline" href={practiceHref(s)}>
                    <Icon name="target" />{moreReviews.includes(s) ? 'Repetér' : 'Øv'} {skillById.get(s)?.title.toLowerCase()}
                  </a>
                </li>
              ))}
              {exerciseTypes.filter((g) => g.topic === chapter.id).map((g) => (
                <li key={g.id}>
                  <a href={`#/practice/${g.id}`} className="group flex items-center gap-3 py-3.5 text-sm hover:text-tangent">
                    <ExerciseSymbol generator={g.id} />
                    <span className="flex-1 font-medium">{g.title}</span>
                    <Icon name="chevron" size={16} className="shrink-0 text-ink-faint group-hover:text-tangent" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="min-w-0">
          {data.loaded && <Week data={data} now={now} />}
          <section className={data.loaded ? 'mt-9' : undefined} aria-labelledby="tools-h">
            <h2 id="tools-h" className="section-title border-b border-line pb-3">Værktøjer</h2>
            <ul className="divide-y divide-line">
              {([
                ['exam', '#/exam', 'Prøveeksamen på tid'],
                ['explore', '#/explore', 'Tegn og undersøg funktioner'],
                ['formulas', '#/formulas', 'Formelsamling'],
                ...calculators.map((c) => ['practice', calculatorHref(c.id), c.title] as const),
              ] as const).map(([icon, href, title]) => (
                <li key={href}>
                  <a className="group flex items-center gap-3 py-3.5 text-sm font-medium hover:text-tangent" href={href}>
                    <Icon name={icon} className="text-ink-muted group-hover:text-tangent" />
                    <span className="flex-1">{title}</span>
                    <Icon name="chevron" size={16} className="text-ink-faint group-hover:text-tangent" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {practised.size > 0 && (
        <section aria-labelledby="skills-h" className="mt-8">
          <h2 id="skills-h" className="section-title mb-3">Færdigheder</h2>
          <SkillChapters chapters={availableChapters.filter((c) => practised.has(c.id))} mastery={data.mastery} now={now} />
        </section>
      )}
      {!data.failed && <p className="mt-8 border-t border-line pt-4 text-xs text-ink-faint">Dine fremskridt gemmes kun i denne browser.</p>}
    </div>
  );
}
