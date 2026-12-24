import { useMemo } from 'react';
import { formatDate, formatDuration } from '@/app/i18n.ts';
import { href } from '@/app/router.ts';
import { CopyLink } from '@/components/CopyLink.tsx';
import type { IconName } from '@/components/Icon.tsx';
import { Icon } from '@/components/Icon.tsx';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { availableChapters, exerciseTypeById } from '@/content/index.ts';
import type { Mark, MarkedAnswer, Score } from '@/engine/assessment/exam.ts';
import { markExercise, total } from '@/engine/assessment/exam.ts';
import type { LatexParser } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseAnswer, ExerciseInstance } from '@/engine/generation/types.ts';
import { AnswerDetails, AnswerList, readError, resultText, TONE } from '@/features/practice/feedback.tsx';
import { SolutionSteps } from '@/features/practice/SolutionSteps.tsx';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import type { ExamItemRow, ExamRow } from '@/storage/db.ts';
import { aidsText, examHref, examTitle, exerciseOf, partTitle, percent, points, scoreOf, timeSpent, TIMING_TEXT } from './data.ts';
import { ScoreBar } from './ExamHome.tsx';
import { useArrival } from './useArrival.ts';

const partScore = (items: readonly ExamItemRow[]): Score => total(items.flatMap((i) => i.mark ?? []));

/** The marked exam: what it scored, where the points were lost and why. */
export function ExamResult({ exam }: { exam: ExamRow }) {
  const heading = useArrival();
  const { parser, failed, retry } = useLatexParser();
  const score = scoreOf(exam);
  return (
    <div className="page @container">
      <nav aria-label="Brødkrumme" className="text-sm text-ink-muted">
        <a href="#/exam" className="inline-flex items-center gap-1.5 hover:text-tangent">
          <Icon name="arrow" size={16} className="rotate-180" /> Prøveeksamen
        </a>
      </nav>
      <h1 ref={heading} tabIndex={-1} className="page-title mt-3 outline-none">Resultat</h1>
      <p className="mt-1.5 text-sm text-ink-muted">{examTitle(exam.exam)}, sæt {exam.set} · {formatDate(exam.startedAt)} · {TIMING_TEXT[exam.timing]}</p>

      <div className="mt-6 grid gap-x-12 gap-y-8 border-y border-line py-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-label="Point">
          <p className="text-4xl font-medium tracking-tight tabular-nums">{percent(score)}</p>
          <p className="mt-1 text-ink-muted">{points(score)}</p>
          <table className="mt-5 w-full text-sm">
            <caption className="sr-only">Point og tid for hver del</caption>
            <tbody>
              {exam.parts.map((part, i) => (
                <tr key={i} className="border-t border-line">
                  <th scope="row" className="py-2 pr-3 text-left font-normal">{partTitle(exam, i)} {aidsText(part.aids)}</th>
                  <td className="py-2 text-right whitespace-nowrap tabular-nums">{points(partScore(part.items))}</td>
                  <td className="py-2 ps-4 text-right whitespace-nowrap text-ink-muted tabular-nums">{formatDuration(timeSpent([part]))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Topics exam={exam} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <a href={examHref(exam.exam)} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-tangent px-3 text-sm font-medium text-accent-ink hover:brightness-110 pointer-coarse:min-h-11">
          <Icon name="refresh" size={17} /> Tag et nyt sæt
        </a>
        <a href={examHref(exam.exam, exam.set)} className="inline-flex min-h-9 items-center rounded-lg border border-line-strong px-3 text-sm hover:bg-raised pointer-coarse:min-h-11">Tag sæt {exam.set} igen</a>
        <CopyLink hash={examHref(exam.exam, exam.set)} />
      </div>

      <h2 className="section-title mt-10">Gennemgang</h2>
      <p className="mt-1.5 max-w-[74ch] text-sm text-ink-muted">Åbn en opgave for at se dit svar, en forklaring og løsningen. De opgaver, du har besvaret, tæller med i dine færdigheder.</p>
      {!parser && <div className="mt-3"><ParserStatus failed={failed} retry={retry} /></div>}
      {exam.parts.map((part, p) => (
        <section key={p} className="mt-5" aria-label={exam.parts.length > 1 ? `Prøvens del ${p + 1}` : 'Prøvens opgaver'}>
          {exam.parts.length > 1 && <h3 className="mb-2 text-sm font-medium">{partTitle(exam, p)} <span className="font-normal text-ink-muted">{aidsText(part.aids)}</span></h3>}
          <div className="border-b border-line">
            {part.items.map((item, i) => <ReviewItem key={i} item={item} number={i + 1} parser={parser} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

/** Points per chapter, where most was lost first. */
function Topics({ exam }: { exam: ExamRow }) {
  const items = exam.parts.flatMap((p) => p.items);
  const topics = availableChapters
    .map((chapter) => ({ chapter, score: partScore(items.filter((i) => exerciseTypeById.get(i.generator)?.topic === chapter.id)) }))
    .filter(({ score }) => score.possible > 0)
    .sort((a, b) => b.score.possible - b.score.points - (a.score.possible - a.score.points));
  return (
    <section aria-labelledby="topics-h">
      <h2 id="topics-h" className="text-sm font-medium">Fordelt på emner</h2>
      <ul className="mt-2 text-sm">
        {topics.map(({ chapter, score }) => (
          <li key={chapter.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t border-line @md:grid-cols-[minmax(0,1fr)_6rem_auto_auto]">
            <a href={href('/learn', { chapter: chapter.id })} className="py-2 hover:text-tangent">{chapter.title}</a>
            <ScoreBar value={score.points / score.possible} className="hidden @md:block" />
            <span className="text-right tabular-nums">{points(score)}</span>
            <a href={href('/practice', { chapter: chapter.id })} aria-label={`Øv ${chapter.title}`} className="py-2 ps-1 text-tangent underline-offset-4 hover:underline">Øv</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS: Record<'right' | 'partial' | 'wrong' | 'blank' | 'open', { icon: IconName; cls: string; text: string }> = {
  right: { icon: 'check', cls: 'text-good', text: 'Rigtigt' },
  partial: { icon: 'info', cls: 'text-warn', text: 'Delvist rigtigt' },
  wrong: { icon: 'cross', cls: 'text-bad', text: 'Ikke rigtigt' },
  blank: { icon: 'empty', cls: 'text-ink-faint', text: 'Ikke besvaret' },
  open: { icon: 'info', cls: 'text-ink-faint', text: 'Kunne ikke afgøres' },
};

function statusOf(item: ExamItemRow): keyof typeof STATUS {
  if (item.answers.every((a) => a === '')) return 'blank';
  if (!item.mark || item.mark.possible === 0) return 'open';
  if (item.mark.points === item.mark.possible) return 'right';
  return item.mark.points > 0 ? 'partial' : 'wrong';
}

function ReviewItem({ item, number, parser }: { item: ExamItemRow; number: number; parser: LatexParser | null }) {
  const generator = exerciseTypeById.get(item.generator);
  const status = STATUS[statusOf(item)];
  return (
    <details className="group/item border-t border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 py-2.5 text-sm hover:text-tangent [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" size={15} className="shrink-0 text-ink-faint group-open/item:rotate-90" />
        <span className={`shrink-0 ${status.cls}`}><Icon name={status.icon} /><span className="sr-only">{status.text}</span></span>
        <span className="min-w-0 flex-1">
          <span className="font-medium">Opgave {number}</span>
          <span className="block text-xs text-ink-muted">{generator?.title ?? 'Opgavetypen findes ikke længere'}{item.ms >= 1000 && ` · ${formatDuration(item.ms)}`}</span>
        </span>
        {item.mark && <span className="shrink-0 text-ink-muted tabular-nums">{item.mark.possible > 0 ? points(item.mark) : 'Tæller ikke med'}</span>}
      </summary>
      {parser && generator && <ReviewBody item={item} parser={parser} />}
    </details>
  );
}

function ReviewBody({ item, parser }: { item: ExamItemRow; parser: LatexParser }) {
  const { exercise, mark } = useMemo(() => {
    const exercise = exerciseOf(item)!;
    return { exercise, mark: markExercise(parser, exercise, item.answers) };
  }, [item, parser]);
  return (
    <div className="flex max-w-[56rem] flex-col gap-5 pt-1 pb-7 @md:ps-7">
      <div>
        <RichText text={exercise.prompt} as="p" className="font-serif text-[1.05rem] leading-relaxed" />
        {exercise.given && <div className="mt-3 rounded-xl bg-panel px-2 py-4 text-lg"><Tex latex={exercise.given} display /></div>}
      </div>
      <section aria-label={exercise.answers.length > 1 ? 'Dine svar' : 'Dit svar'} className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">{exercise.answers.length > 1 ? 'Dine svar' : 'Dit svar'}</h4>
        {exercise.answers.map((answer, i) => <Marked key={i} exercise={exercise} answer={answer} entered={item.answers[i] ?? ''} marked={mark.answers[i]!} />)}
      </section>
      <Correct exercise={exercise} mark={mark} />
      <a href={href(`/practice/${item.generator}`, { d: item.difficulty, mode: 'fixed' })} className="inline-flex items-center gap-1.5 self-start text-sm text-tangent hover:underline">
        Øv en lignende opgave <Icon name="arrow" size={16} />
      </a>
    </div>
  );
}

/** What the learner wrote, and the same explanation as in an ordinary exercise. */
function Marked({ exercise, answer, entered, marked }: { exercise: ExerciseInstance; answer: ExerciseAnswer; entered: string; marked: MarkedAnswer }) {
  const result = marked.state === 'checked' ? resultText(marked.validation, answer) : null;
  const written = answer.kind === 'choice'
    ? <RichText text={answer.options?.[Number(entered) - 1]?.text ?? ''} className="font-serif" />
    : <Tex latex={`${answer.label} ${entered}`} />;
  return (
    <div className={`rounded-md border px-3 py-2.5 text-sm ${TONE[result?.tone ?? 'neutral']}`}>
      {marked.state === 'blank'
        ? <span>{answer.kind !== 'choice' && <Tex latex={answer.label} className="me-2 text-ink" />}Ikke besvaret</span>
        : <div className="overflow-x-auto text-base text-ink">{written}</div>}
      {marked.state === 'unreadable' && <p className="mt-1">{readError(marked.problem, answer)}</p>}
      {result && marked.state === 'checked' && (
        <>
          <p className="mt-1 font-medium">{result.title}</p>
          <AnswerDetails validation={marked.validation} answer={answer} exercise={exercise} />
        </>
      )}
    </div>
  );
}

function Correct({ exercise, mark }: { exercise: ExerciseInstance; mark: Mark }) {
  const right = mark.points === exercise.answers.length;
  return (
    <>
      {!right && (
        <section aria-label="Facit">
          <h4 className="text-sm font-medium">Facit</h4>
          <AnswerList answers={exercise.answers} />
        </section>
      )}
      <details className="group/solution" open={!right || undefined}>
        <summary className="cursor-pointer text-sm font-medium hover:text-tangent">Løsning</summary>
        <div className="mt-3 rounded-xl border border-line p-3 @md:p-5"><SolutionSteps steps={exercise.solution} /></div>
      </details>
    </>
  );
}
