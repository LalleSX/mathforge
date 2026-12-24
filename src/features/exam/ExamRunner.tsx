import type { Ref } from 'react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '@/app/router.ts';
import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { deadline } from '@/engine/assessment/exam.ts';
import type { LatexParser } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import { readAnswer } from '@/engine/validation/read.ts';
import { calculatorHref, calculators } from '@/features/formulas/calculators.ts';
import { AnswerField } from '@/features/practice/AnswerField.tsx';
import { readError } from '@/features/practice/feedback.tsx';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import { useNow } from '@/hooks/useNow.ts';
import type { ExamRow } from '@/storage/db.ts';
import { deleteExam, handInExamPart, saveExamItem } from '@/storage/progress.ts';
import { aidsText, clockText, examTitle, exerciseOf, partTitle } from './data.ts';

type Progress = 'blank' | 'partial' | 'unreadable' | 'answered';
const PROGRESS_TEXT: Record<Progress, string> = {
  blank: 'Ikke besvaret',
  partial: 'Mangler et svar',
  unreadable: 'Svaret kan ikke læses',
  answered: 'Besvaret',
};
const PROGRESS_MARK: Record<Progress, string> = {
  blank: 'bg-line-strong',
  partial: 'bg-warn',
  unreadable: 'bg-warn',
  answered: 'bg-tangent',
};

function progressOf(parser: LatexParser | null, exercise: ExerciseInstance | null, entered: readonly string[]): Progress {
  const given = entered.filter((v) => v !== '').length;
  if (given === 0) return 'blank';
  // Say so before handing in, when an answer cannot be read. Whether it is right waits for the result.
  if (parser && exercise?.answers.some((answer, i) => unreadable(parser, entered[i]!, answer) !== null)) return 'unreadable';
  return given < entered.length ? 'partial' : 'answered';
}

function unreadable(parser: LatexParser, entered: string, answer: ExerciseInstance['answers'][number]): string | null {
  if (entered === '') return null;
  const r = readAnswer(parser, entered, answer);
  return r.ok || r.error === 'empty' ? null : readError(r, answer);
}

/** One part of an exam on the clock. Every change is stored at once, so a reload loses nothing. */
export function ExamRunner({ exam, part }: { exam: ExamRow; part: number }) {
  const { startedAt } = exam;
  const row = exam.parts[part]!;
  const count = row.items.length;
  const { parser } = useLatexParser();
  const [exercises] = useState(() => row.items.map(exerciseOf));
  const [answers, setAnswers] = useState(() => row.items.map((item) => item.answers));
  // The questions, and after them the overview where the part is handed in.
  const [at, setAt] = useState(() => Math.max(0, answers.findIndex((a) => a.every((v) => v === ''))));
  const [trouble, setTrouble] = useState<'save' | 'hand-in' | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const handedIn = useRef(false);
  /** Stores the time on the current question so far. */
  const bankTime = useRef<() => Promise<void>>(() => Promise.resolve());

  const progress = useMemo(() => answers.map((entered, i) => progressOf(parser, exercises[i]!, entered)), [parser, exercises, answers]);
  const end = deadline(row, exam.timing);

  useEffect(() => {
    if (at >= count) return;
    let since = document.hidden ? null : Date.now();
    const save = async (): Promise<void> => {
      const ms = since === null ? 0 : Date.now() - since;
      since = document.hidden ? null : Date.now();
      if (ms > 0) await saveExamItem(startedAt, part, at, { ms });
    };
    const onVisibility = (): void => void save().catch(() => setTrouble('save'));
    bankTime.current = save;
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      bankTime.current = () => Promise.resolve();
      void save().catch(() => setTrouble('save'));
    };
  }, [startedAt, part, at, count]);

  // Bring keyboard and screen reader users along to the next question.
  useLayoutEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [at]);
  const go = (to: number): void => {
    moved.current = true;
    setAt(to);
  };

  const handIn = useCallback(async (time: number): Promise<void> => {
    if (handedIn.current) return;
    handedIn.current = true;
    try {
      await bankTime.current();
      await handInExamPart(startedAt, part, time);
    } catch {
      handedIn.current = false;
      setTrouble('hand-in');
    }
  }, [startedAt, part]);
  const timeUp = useCallback(() => void handIn(end ?? Date.now()), [handIn, end]);

  const change = (field: number, value: string): void => {
    const next = answers[at]!.map((v, i) => (i === field ? value : v));
    setAnswers((all) => all.map((a, i) => (i === at ? next : a)));
    void saveExamItem(startedAt, part, at, { answers: next }).then(() => setTrouble(null), () => setTrouble('save'));
  };

  const title = partTitle(exam, part);
  const exercise = exercises[at];
  return (
    <div className="@container">
      <header className="sticky top-14 z-20 border-b border-line bg-bg md:top-0">
        <div className="mx-auto flex max-w-[82rem] flex-wrap items-center gap-x-5 gap-y-1 px-[clamp(1.25rem,3.5vw,3.5rem)] py-2">
          <div className="order-1 min-w-0 flex-1 @3xl:flex-none">
            <h1 className="truncate text-sm font-medium">{examTitle(exam.exam)}</h1>
            <p className="truncate text-xs text-ink-muted">{exam.parts.length > 1 ? `${title} ${aidsText(row.aids)}` : `Sæt ${exam.set}, ${aidsText(row.aids)}`}</p>
          </div>
          <div className="order-2 @3xl:order-3"><Clock start={row.startedAt!} end={end} onEnd={timeUp} /></div>
          <nav aria-label="Opgaver" className="order-3 w-full @3xl:order-2 @3xl:w-auto @3xl:flex-1">
            <ol className="flex gap-1 py-1">
              {progress.map((p, i) => (
                <li key={i} className="max-w-12 min-w-0 flex-1">
                  <button
                    type="button"
                    aria-label={`Opgave ${i + 1}, ${PROGRESS_TEXT[p].toLowerCase()}`}
                    aria-current={i === at ? 'step' : undefined}
                    onClick={() => go(i)}
                    className="flex h-10 w-full flex-col items-center justify-center gap-1 rounded-md text-sm text-ink-muted tabular-nums hover:bg-raised hover:text-ink aria-[current]:bg-tangent/15 aria-[current]:font-medium aria-[current]:text-tangent"
                  >
                    {i + 1}
                    <span aria-hidden="true" className={`h-0.5 w-4 rounded-full ${PROGRESS_MARK[p]}`} />
                  </button>
                </li>
              ))}
              <li className="ms-auto shrink-0 ps-1">
                <Button className="h-10" aria-current={at === count ? 'step' : undefined} onClick={() => go(count)}>Aflever</Button>
              </li>
            </ol>
          </nav>
        </div>
      </header>

      <div className="page">
        {trouble && (
          <p role="alert" className="mb-5 rounded-md border border-warn/50 px-3 py-2 text-sm text-warn">
            {trouble === 'save' ? 'Dit seneste svar kunne ikke gemmes i browseren. Hold siden åben, og ret i svaret for at prøve igen.' : 'Delen kunne ikke afleveres. Prøv igen.'}
          </p>
        )}
        <div className="max-w-[56rem]">
          {at < count ? (
            <>
              {exercise
                ? <Question key={at} ref={heading} exercise={exercise} number={at + 1} count={count} entered={answers[at]!} parser={parser} onChange={change} onDone={() => go(at + 1)} />
                : <h2 ref={heading} tabIndex={-1} className="section-title outline-none">Opgave {at + 1} findes ikke længere</h2>}
              <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-line pt-5">
                <Button disabled={at === 0} onClick={() => go(at - 1)}><Icon name="arrow" size={16} className="rotate-180" /> Forrige</Button>
                <Button variant="primary" onClick={() => go(at + 1)}>{at === count - 1 ? 'Gennemse og aflever' : 'Næste opgave'} <Icon name="arrow" size={16} /></Button>
              </div>
            </>
          ) : (
            <Overview ref={heading} exam={exam} title={title} progress={progress} onOpen={go} onHandIn={() => void handIn(Date.now())} />
          )}
          {row.aids && <Aids />}
        </div>
      </div>
    </div>
  );
}

const WARN_MINUTES = [1, 5, 10] as const;

/** Time left, or time spent without a limit. It can be hidden until the last five minutes. */
function Clock({ start, end, onEnd }: { start: number; end: number | null; onEnd: () => void }) {
  const now = useNow(500);
  const [hidden, setHidden] = useState(false);
  const left = end === null ? null : Math.max(0, end - now);
  const over = left === 0;
  useEffect(() => {
    if (over) onEnd();
  }, [over, onEnd]);
  const under = left === null ? undefined : WARN_MINUTES.find((m) => left <= m * 60_000);
  const urgent = under !== undefined && under <= 5;
  return (
    <div className={`flex items-center gap-1 ${urgent ? 'text-warn' : ''}`}>
      {(!hidden || urgent) && (
        <span role="timer" aria-label={end === null ? 'Tid brugt' : 'Tid tilbage'} className="text-xl font-medium tabular-nums">
          {clockText(left ?? now - start)}
        </span>
      )}
      {!urgent && (
        <button type="button" onClick={() => setHidden(!hidden)} aria-label={hidden ? 'Vis uret' : 'Skjul uret'} title={hidden ? 'Vis uret' : 'Skjul uret'} className="grid size-9 place-items-center rounded-md text-ink-faint hover:bg-raised hover:text-ink">
          <Icon name={hidden ? 'eye' : 'eyeOff'} />
        </button>
      )}
      <span role="status" className="sr-only">{under !== undefined && !over && `Mindre end ${under} min tilbage`}</span>
    </div>
  );
}

function Question({ exercise, number, count, entered, parser, onChange, onDone, ref }: {
  exercise: ExerciseInstance;
  number: number;
  count: number;
  entered: readonly string[];
  parser: LatexParser | null;
  onChange: (field: number, value: string) => void;
  onDone: () => void;
  ref: Ref<HTMLHeadingElement>;
}) {
  const id = useId();
  const { answers } = exercise;
  const fields = useRef<Array<MathInputHandle | null>>([]);
  // An answer is checked for typing errors when the learner leaves the field, not at every key.
  const [left, setLeft] = useState(() => [...entered]);
  return (
    <section aria-labelledby={`${id}-h`} className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`${id}-h`} ref={ref} tabIndex={-1} className="section-title outline-none">Opgave {number} <span className="font-normal text-ink-muted">af {count}</span></h2>
        <span className="text-sm text-ink-muted">{answers.length} point</span>
      </div>
      <div>
        <RichText text={exercise.prompt} as="p" className="font-serif text-[1.05rem] leading-relaxed" />
        {exercise.given && <div className="mt-3 rounded-xl bg-panel px-2 py-4 text-lg @md:text-xl"><Tex latex={exercise.given} display /></div>}
      </div>
      <div className="flex flex-col gap-3">
        {exercise.unordered && <p className="text-sm text-ink-muted">Rækkefølgen er ligegyldig.</p>}
        {answers.map((answer, i) => {
          const error = parser && left[i] === entered[i] ? unreadable(parser, entered[i]!, answer) : null;
          return (
            <div key={i} onBlur={() => setLeft([...entered])}>
              <AnswerField
                ref={(field) => { fields.current[i] = field; }}
                answer={answer}
                named={answers.length > 1}
                value={entered[i]!}
                errorId={error ? `${id}-${i}` : undefined}
                onChange={(value) => onChange(i, value)}
                onSubmit={() => (i < answers.length - 1 ? fields.current[i + 1]?.focus() : onDone())}
              />
              {error && <p id={`${id}-${i}`} className="mt-1.5 text-sm text-warn">{error}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Overview({ exam, title, progress, onOpen, onHandIn, ref }: {
  exam: ExamRow;
  title: string;
  progress: readonly Progress[];
  onOpen: (question: number) => void;
  onHandIn: () => void;
  ref: Ref<HTMLHeadingElement>;
}) {
  const [deleting, setDeleting] = useState(false);
  const open = progress.filter((p) => p !== 'answered').length;
  return (
    <section aria-labelledby="overview-h">
      <h2 id="overview-h" ref={ref} tabIndex={-1} className="section-title outline-none">Gennemse og aflever</h2>
      <p className={`mt-2 ${open ? 'text-warn' : 'text-ink-muted'}`}>
        {open === 0 ? 'Alle opgaver er besvaret.' : `${open} ${open === 1 ? 'opgave' : 'opgaver'} mangler et svar, der kan læses.`} {exam.timing !== 'none' && <span className="text-ink-muted">Du kan rette, indtil du afleverer, eller tiden er gået.</span>}
      </p>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {progress.map((p, i) => (
          <li key={i}>
            <button type="button" onClick={() => onOpen(i)} className="group flex min-h-11 w-full items-center gap-3 py-2 text-left text-sm">
              <span aria-hidden="true" className={`h-4 w-1 rounded-full ${PROGRESS_MARK[p]}`} />
              <span className="flex-1 group-hover:text-tangent">Opgave {i + 1}</span>
              <span className={p === 'answered' ? 'text-ink-muted' : 'text-warn'}>{PROGRESS_TEXT[p]}</span>
              <Icon name="chevron" size={16} className="text-ink-faint group-hover:text-tangent" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <Button variant="primary" icon="check" className="min-h-11 px-5" onClick={onHandIn}>Aflever {title.toLowerCase()}</Button>
        <Button variant="ghost" icon="trash" onClick={() => setDeleting(true)}>Slet prøven</Button>
      </div>
      <Dialog open={deleting} onClose={() => setDeleting(false)} label="Slet prøven">
        <div className="max-w-md p-5 sm:p-6">
          <h2 className="section-title">Slet prøven?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">Svarene bliver slettet uden at blive rettet, og prøven tæller ikke med i dine fremskridt.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button onClick={() => setDeleting(false)}>Annullér</Button>
            <Button className="border-bad text-bad" onClick={() => void deleteExam(exam.startedAt).then(() => navigate('/exam'))}>Slet</Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}

const TOOLS = [['#/formulas', 'Formelsamling'], ['#/explore', 'Graftegner'], ...calculators.map((c) => [calculatorHref(c.id), c.title] as const)] as const;

function Aids() {
  return (
    <nav aria-label="Hjælpemidler" className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-muted">
      <span>Hjælpemidler i en ny fane</span>
      {TOOLS.map(([href, text]) => (
        <a key={href} href={href} target="_blank" rel="noopener" className="inline-flex min-h-9 items-center text-tangent underline-offset-4 hover:underline">{text}</a>
      ))}
    </nav>
  );
}
