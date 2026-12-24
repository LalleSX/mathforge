import { useEffect, useMemo, useState } from 'react';
import { formatDate, ui } from '@/app/i18n.ts';
import { href, navigate } from '@/app/router.ts';
import { ChapterFilter } from '@/components/ChapterFilter.tsx';
import { CopyLink } from '@/components/CopyLink.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { generatorById, generators, seedForSkill } from '@/content/exercises/index.ts';
import { availableChapters, chapterById, practiceForSkill, skillById } from '@/content/index.ts';
import { nextDifficulty } from '@/engine/assessment/adaptive.ts';
import { isDue } from '@/engine/assessment/mastery.ts';
import { randomSeed } from '@/engine/generation/random.ts';
import type { Difficulty, ExerciseGenerator, ExerciseKey } from '@/engine/generation/types.ts';
import { useActiveTime } from '@/hooks/useActiveTime.ts';
import { reportStorageFailure, useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { useNow } from '@/hooks/useNow.ts';
import { db } from '@/storage/db.ts';
import { ExerciseSymbol } from './ExerciseSymbol.tsx';
import { ExerciseView } from './ExerciseView.tsx';
import { practiceHref } from './links.ts';
import { OutcomeIcon } from './OutcomeIcon.tsx';

export function PracticePage({ generatorId, query }: { generatorId?: string; query: URLSearchParams }) {
  useActiveTime('practice');
  const chapter = query.get('chapter');
  if (!generatorId) return <PracticeHome key={chapter} initialChapter={availableChapters.some((c) => c.id === chapter) ? chapter : null} />;
  const generator = generatorById.get(generatorId);
  if (!generator) {
    return (
      <div className="p-8">
        <h1 className="text-xl font-semibold">Opgavetypen findes ikke</h1>
        <a href="#/practice" className="mt-2 inline-block text-tangent underline">
          Se alle opgavetyper
        </a>
      </div>
    );
  }
  return <PracticeSession key={generator.id} generator={generator} query={query} />;
}

function PracticeHome({ initialChapter }: { initialChapter: string | null }) {
  const [chapter, setChapter] = useState(initialChapter);
  const attempts = useLiveQuery(() => Promise.all(generators.map(async (g) => {
    const recent = await db.attempts.where('[generator+at]').between([g.id, 0], [g.id, Infinity]).reverse().limit(20).toArray();
    return [g.id, recent] as const;
  })).then((rows) => new Map(rows)), []);
  const mastery = useLiveQuery(() => db.mastery.toArray(), []);
  const now = useNow();
  const due = (mastery ?? []).filter((m) => isDue(m, now)).sort((a, b) => a.dueAt - b.dueAt);

  return (
    <div className="page @container">
      <h1 className="page-title">Øv</h1>
      <p className="mt-2 max-w-[74ch] text-ink-muted">
        Vælg et niveau, eller tryk på Start for at lade sværhedsgraden følge dine resultater.
      </p>
      <ExamLink />
      {due.length > 0 && (
        <section className="mt-6" aria-labelledby="due-h">
          <h2 id="due-h" className="section-title">Klar til repetition</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {due.map((m) => (
              <li key={m.skillId}>
                <a href={practiceHref(m.skillId)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm hover:border-tangent">
                  <Icon name="refresh" size={15} className="text-tangent" />
                  {skillById.get(m.skillId)?.title ?? m.skillId}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6">
        <ChapterFilter chapters={availableChapters} value={chapter} onChange={setChapter} />
      </div>

      {availableChapters.filter((c) => chapter === null || c.id === chapter).map((c) => (
        <section key={c.id} className="mt-8" aria-labelledby={`types-${c.id}`}>
          <h2 id={`types-${c.id}`} className="section-title">
            <span className="me-2 text-ink-faint tabular-nums">{c.number}</span>{c.title}
            {c.review && <span className="ms-2.5 text-sm font-normal text-ink-faint">Repetition</span>}
          </h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
          {generators.filter((g) => g.topic === c.id).map((g) => {
            const recent = attempts?.get(g.id) ?? [];
            const good = recent.filter((a) => a.quality === 1).length;
            return (
              <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 py-6 @3xl:grid-cols-[auto_minmax(0,1fr)_auto] @3xl:gap-x-5">
                <div className="row-span-2 hidden min-h-14 items-center justify-center rounded-lg border border-line bg-panel p-2 @3xl:flex">
                  <ExerciseSymbol generator={g.id} />
                </div>
                <div>
                  <h3 className="font-semibold tracking-tight"><a href={`#/practice/${g.id}`} className="hover:text-tangent">{g.title}</a></h3>
                  <RichText text={g.description} as="p" className="mt-1 text-sm text-ink-muted" />
                  {recent.length > 0 && <p className="mt-1 text-xs text-ink-faint">{good} af {recent.length} rigtige i første forsøg uden hjælp</p>}
                </div>
                <a href={`#/practice/${g.id}`} aria-label={`Start ${g.title.toLowerCase()} med tilpasset niveau`} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-tangent px-3.5 text-sm font-medium text-accent-ink hover:brightness-110 @3xl:row-span-2 @3xl:self-center">
                  Start <Icon name="arrow" size={16} />
                </a>
                <ul className="col-span-2 flex flex-wrap gap-2 @3xl:col-span-1" aria-label={`Niveauer for ${g.title.toLowerCase()}`}>
                  {g.difficulties.map((d) => (
                    <li key={d}>
                      <a href={`#/practice/${g.id}?d=${d}&mode=fixed`} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 text-xs text-ink-muted hover:border-tangent/60 hover:text-ink pointer-coarse:min-h-10">
                        <span className="font-medium text-tangent"><span className="sr-only">{g.title}, niveau </span>{d}</span>
                        {g.levels[d]}
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The way to the mock exams on a narrow screen, where the navigation has no room for them. */
function ExamLink() {
  const open = useLiveQuery(() => db.exams.filter((exam) => exam.markedAt === null).first().then((exam) => exam?.startedAt ?? null), []);
  return (
    <a href={open ? `#/exam/session/${open}` : '#/exam'} className="group mt-5 flex max-w-[44rem] items-center gap-3 rounded-lg border border-line px-4 py-3 text-sm hover:border-tangent">
      <Icon name="exam" className="shrink-0 text-tangent" />
      <span className="min-w-0 flex-1">
        <span className="font-medium">{ui.nav.exam}</span>
        <span className="block text-ink-muted">{open ? 'Du har en prøve i gang.' : 'Regn et helt sæt på tid, og få det rettet.'}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-tangent">{open ? 'Fortsæt' : 'Vælg prøve'} <Icon name="arrow" size={16} /></span>
    </a>
  );
}

function ShareExercise({ exercise }: { exercise: ExerciseKey }) {
  return (
    <section className="mt-6 text-sm">
      <h2 className="font-medium">Del opgaven</h2>
      <p className="mt-1 mb-3 text-sm text-ink-muted">Linket åbner den samme opgave på niveau {exercise.difficulty}.</p>
      <CopyLink hash={href(`/practice/${exercise.generator}`, { d: exercise.difficulty, seed: exercise.seed, mode: 'fixed' })} />
    </section>
  );
}

function PracticeSession({ generator, query }: { generator: ExerciseGenerator; query: URLSearchParams }) {
  const mode = query.get('mode') === 'fixed' ? 'fixed' : 'auto';
  const dParam = Number(query.get('d'));
  const seedParam = Number(query.get('seed'));
  const requested = query.get('skill') ?? '';
  const target = practiceForSkill[requested];
  const skill = mode === 'fixed' && target?.generator === generator.id && target.difficulty === dParam ? requested : undefined;
  const hasExercise = !!query.get('seed')?.trim() && Number.isSafeInteger(seedParam) && generator.difficulties.includes(dParam as Difficulty);
  const [session] = useState(() => Date.now());
  const history = useLiveQuery(() => db.attempts.where('[generator+at]').between([generator.id, 0], [generator.id, Infinity]).reverse().limit(10).toArray(), [generator.id]);
  const sessionAttempts = useLiveQuery(() => db.attempts.where('[generator+at]').between([generator.id, session], [generator.id, Infinity]).toArray(), [generator.id, session]) ?? [];

  // Choose difficulty and seed when the URL does not fix them. Reading the
  // history here (after the previous attempt's write) keeps adaptation current.
  useEffect(() => {
    if (hasExercise) return;
    let alive = true;
    void (async () => {
      let d: Difficulty;
      if (mode === 'fixed' && generator.difficulties.includes(dParam as Difficulty)) d = dParam as Difficulty;
      else {
        const recent = await db.attempts.where('[generator+at]').between([generator.id, 0], [generator.id, Infinity]).reverse().limit(12).toArray().catch(() => {
          reportStorageFailure();
          return [];
        });
        d = nextDifficulty(
          recent
            .reverse()
            .filter((a) => a.quality !== null)
            .map((a) => ({ difficulty: a.difficulty, quality: a.quality! })),
          generator.difficulties,
        );
      }
      if (!alive) return;
      const seed = skill ? seedForSkill(generator, d, skill, randomSeed()) : randomSeed();
      navigate(`/practice/${generator.id}`, { d, seed, mode: mode === 'fixed' ? 'fixed' : undefined, skill }, { replace: true });
    })();
    return () => {
      alive = false;
    };
  }, [hasExercise, mode, dParam, generator, skill]);

  const difficulty = dParam as Difficulty;
  const exercise = useMemo(() => (hasExercise ? generator.generate(seedParam, difficulty) : null), [hasExercise, generator, seedParam, difficulty]);
  const next = (): void => {
    window.scrollTo({ top: 0 });
    navigate(`/practice/${generator.id}`, mode === 'fixed' ? { d: difficulty, mode, skill } : undefined);
  };
  const setLevel = (d: Difficulty | 'auto'): void =>
    d === 'auto' ? navigate(`/practice/${generator.id}`) : navigate(`/practice/${generator.id}`, { d, mode: 'fixed' });

  return (
    <div className="page flex flex-col gap-10 xl:flex-row">
      <div className="min-w-0 flex-1">
        <nav aria-label="Brødkrumme" className="text-sm text-ink-muted">
          <a href="#/practice" className="inline-flex items-center gap-1.5 hover:text-tangent">
            <Icon name="arrow" size={16} className="rotate-180" /> Øv
          </a>
        </nav>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <h1 className="page-title">{generator.title}</h1>
          <div role="group" aria-label="Sværhedsgrad" className="flex max-w-full flex-wrap gap-0.5 rounded-lg border border-line bg-panel p-1 text-sm">
            {(['auto', ...generator.difficulties] as const).map((d) => {
              const active = d === 'auto' ? mode === 'auto' : mode === 'fixed' && d === difficulty;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  aria-label={d === 'auto' ? 'Tilpasset' : `Niveau ${d}, ${generator.levels[d]}`}
                  onClick={() => { if (!active || skill) setLevel(d); }}
                  title={d === 'auto' ? 'Sværhedsgraden tilpasses dine resultater' : generator.levels[d]}
                  className={`min-h-9 min-w-9 rounded-md px-2 tabular-nums pointer-coarse:min-h-10 ${active ? 'bg-tangent/15 font-medium text-tangent' : 'text-ink-muted hover:bg-raised hover:text-ink'}`}
                >
                  {d === 'auto' ? 'Tilpasset' : d}
                </button>
              );
            })}
          </div>
        </div>
        {exercise && (
          <p className="mt-3 text-sm text-ink-muted">
            Niveau {difficulty} · {generator.levels[difficulty]}
            {skill && exercise.skills.includes(skill) && <span className="text-tangent"> · {skillById.get(skill)?.title}</span>}
            {mode === 'auto' && ' · Tilpasset niveau'}
          </p>
        )}

        <div className="mt-6 max-w-[56rem] border-t border-line pt-6">
          {exercise ? (
            <ExerciseView key={`${exercise.key.seed}-${difficulty}`} exercise={exercise} context="practice" onNext={next} shortcuts />
          ) : (
            <div className="min-h-48 text-sm text-ink-muted">{ui.common.loading}</div>
          )}
        </div>
      </div>

      <aside className="w-full shrink-0 border-t border-line pt-6 xl:w-72 xl:border-s xl:border-t-0 xl:ps-6 xl:pt-0" aria-label="Opgaveoversigt">
        <section>
          <h2 className="text-sm font-medium">{chapterById.get(generator.topic)?.title ?? 'Opgavetyper'}</h2>
          <ul className="mt-2 flex flex-col gap-0.5">
            {generators.filter((g) => g.topic === generator.topic).map((g) => (
              <li key={g.id}>
                <a
                  href={`#/practice/${g.id}`}
                  aria-current={g.id === generator.id ? 'page' : undefined}
                  className={`block rounded-lg px-3 py-2.5 text-sm ${g.id === generator.id ? 'bg-tangent/10 text-tangent' : 'text-ink-muted hover:bg-raised hover:text-ink'}`}
                >
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
          <a href="#/practice" className="mt-1 inline-flex min-h-9 items-center gap-1.5 px-3 text-sm text-ink-muted hover:text-tangent">
            Alle opgavetyper <Icon name="arrow" size={15} />
          </a>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-medium">Seneste forsøg</h2>
          {sessionAttempts.length > 0 && (
            <p className="mt-1 text-xs text-ink-faint tabular-nums">
              Denne session: {sessionAttempts.filter((a) => a.quality === 1).length} af {sessionAttempts.length} rigtige uden hjælp
            </p>
          )}
          {history && history.length === 0 && <p className="mt-2 text-sm text-ink-faint">Ingen forsøg med denne opgavetype endnu.</p>}
          <ol className="mt-2 flex flex-col">
            {(history ?? []).map((a) => (
              <li key={a.id} className="flex items-center gap-2 border-t border-line py-1.5 text-sm">
                <OutcomeIcon outcome={a.outcome} />
                <a href={`#/practice/${a.generator}?d=${a.difficulty}&seed=${a.seed}&mode=fixed`} className="flex-1 text-ink-muted hover:text-ink">
                  Niveau {a.difficulty}
                  {a.hintsUsed > 0 && <span className="text-ink-faint">, {a.hintsUsed} hint</span>}
                </a>
                <span className="text-xs text-ink-faint">{formatDate(a.at)}</span>
              </li>
            ))}
          </ol>
        </section>

        {exercise && <ShareExercise key={`${exercise.key.seed}-${difficulty}`} exercise={exercise.key} />}
      </aside>
    </div>
  );
}
