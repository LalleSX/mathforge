import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { isTyping } from '@/app/shortcuts.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { AttemptOutcome } from '@/engine/assessment/mastery.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { loadLatexParser } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import type { AnswerValidation, DerivationCheck, LineCheck } from '@/engine/validation/answer.ts';
import { isAccepted, statusRank, validateAnswers, validateDerivation, weakest } from '@/engine/validation/answer.ts';
import { readAnswer } from '@/engine/validation/read.ts';
import { recordAttempt } from '@/storage/progress.ts';
import { AnswerField } from './AnswerField.tsx';
import type { Tone } from './feedback.tsx';
import { AnswerDetails, AnswerList, readError, ResultMark, resultText, TONE } from './feedback.tsx';
import { SolutionSteps } from './SolutionSteps.tsx';

type Feedback =
  | { kind: 'parse-error'; line: number; message: string }
  | { kind: 'result'; results: readonly AnswerValidation[]; overall: AnswerValidation; derivation?: DerivationCheck };

function StepMark({ check }: { check: LineCheck }) {
  switch (check.verdict.verdict) {
    case 'different':
      return <><Icon name="cross" className="text-bad" /><span className="sr-only">Ugyldigt trin</span></>;
    case 'equivalent':
      return <><Icon name="check" className="text-good" /><span className="sr-only">Gyldigt trin</span></>;
    default:
      return <><Icon name="info" className="text-warn" /><span className="sr-only">{check.verdict.verdict === 'numerically-equivalent' ? 'Numerisk overensstemmelse' : 'Uafgjort trin'}</span></>;
  }
}

export interface ExerciseViewProps {
  readonly exercise: ExerciseInstance;
  readonly context: 'practice' | 'lesson';
  /** Called by "Ny opgave"; omitted when the host provides its own control. */
  readonly onNext?: () => void;
  readonly nextLabel?: string;
  /** Enable single-key shortcuts (H, S, N). Only one view per page should. */
  readonly shortcuts?: boolean;
}

export function ExerciseView({ exercise, context, onNext, nextLabel = 'Ny opgave', shortcuts = false }: ExerciseViewProps) {
  const { answers } = exercise;
  const multiple = answers.length > 1;
  // One line per answer, or the lines of a derivation when there is one answer.
  // The constants of a general solution can be named freely, so its
  // intermediate lines cannot be compared with each other.
  const canShowSteps = !multiple && answers[0]!.kind !== 'choice' && !(answers[0]!.ode && !answers[0]!.ode.initial);
  const [lines, setLines] = useState<string[]>(() => answers.map(() => ''));
  const [stepMode, setStepMode] = useState(false);
  const [hints, setHints] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [solution, setSolution] = useState(false);
  const [checking, setChecking] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const feedbackId = useId();
  const inputs = useRef<Array<MathInputHandle | null>>([]);
  const revision = useRef(0);

  // The best verdict and the submitted LaTeX always refer to the same check.
  const attempt = useRef({
    started: 0,
    wrong: 0,
    recorded: false,
    best: null as AnswerValidation | null,
    answer: '',
    mistakeId: undefined as string | undefined,
  });

  const finalize = useCallback(
    (outcome: AttemptOutcome) => {
      const a = attempt.current;
      if (a.recorded) return;
      a.recorded = true;
      void recordAttempt({
        at: Date.now(),
        generator: exercise.key.generator,
        difficulty: exercise.key.difficulty,
        seed: exercise.key.seed,
        skills: [...exercise.skills],
        outcome,
        hintsUsed: hints,
        hintsAvailable: exercise.hints.length,
        retries: outcome === 'incorrect' ? Math.max(0, a.wrong - 1) : a.wrong,
        ...(a.mistakeId ? { mistakeId: a.mistakeId } : {}),
        durationMs: Date.now() - a.started,
        answer: a.answer,
        context,
      }).catch(() => setSaveFailed(true));
    },
    [exercise, hints, context],
  );

  const finalizeRef = useRef(finalize);
  useLayoutEffect(() => {
    finalizeRef.current = finalize;
  });
  useEffect(() => {
    attempt.current.started = Date.now();
    const finish = (): void => {
      revision.current++;
      const a = attempt.current;
      if (!a.recorded && a.best) finalizeRef.current(a.best.status);
    };
    const onPageHide = (event: PageTransitionEvent): void => {
      // A page cached for back/forward navigation can resume the same attempt.
      if (!event.persisted) finish();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      finish();
    };
  }, []);

  const clearFeedback = (): void => {
    revision.current++;
    setFeedback(null);
    setChecking(false);
  };

  const check = useCallback(() => {
    if (attempt.current.recorded || checking) return;
    const token = ++revision.current;
    setChecking(true);
    // Loading is deferred until the first check. Ignore responses after edits,
    // a solution reveal, or navigation to a different exercise.
    void loadLatexParser().then((parser) => {
      if (token !== revision.current || attempt.current.recorded) return;
      const active = stepMode ? lines : lines.slice(0, answers.length);
      const exprs: Expr[] = [];
      for (let i = 0; i < active.length; i++) {
        const answer = answers[multiple ? i : 0]!;
        const r = readAnswer(parser, active[i]!, answer);
        if (!r.ok) {
          if (stepMode && r.error === 'empty' && i > 0 && i === active.length - 1) break;
          setFeedback({ kind: 'parse-error', line: i, message: readError(r, answer) });
          inputs.current[i]?.focus();
          return;
        }
        exprs.push(r.expr);
      }
      const results = validateAnswers(answers, multiple ? exprs : exprs.slice(-1), exercise.unordered);
      const overall = weakest(results);
      const derivation = stepMode && exprs.length > 1 ? validateDerivation(answers[0]!, exprs) : undefined;
      const a = attempt.current;
      if (!a.best || statusRank(overall.status) >= statusRank(a.best.status)) {
        a.best = overall;
        a.answer = active.slice(0, exprs.length).join(multiple ? ' ,\\quad ' : ' \\;=\\; ');
      }
      const mistakeId = results.find((r) => r.mistakeId)?.mistakeId;
      if (mistakeId) a.mistakeId = mistakeId;
      setFeedback({ kind: 'result', results, overall, derivation });
      if (isAccepted(overall.status)) {
        if (derivation?.firstInvalid == null) finalize(overall.status);
      } else if (overall.status === 'incorrect') a.wrong++;
    }, () => {
      if (token === revision.current) setFeedback({ kind: 'parse-error', line: 0, message: 'Matematikmodulet kunne ikke indlæses. Tjek forbindelsen, og prøv igen.' });
    }).catch(() => {
      if (token === revision.current) setFeedback({ kind: 'parse-error', line: 0, message: 'Udtrykket kunne ikke kontrolleres. Prøv at skrive det på en anden form.' });
    }).finally(() => {
      if (token === revision.current) setChecking(false);
    });
  }, [checking, stepMode, lines, answers, multiple, exercise.unordered, finalize]);

  const showHint = useCallback(() => {
    if (!attempt.current.recorded) setHints((h) => Math.min(exercise.hints.length, h + 1));
  }, [exercise.hints.length]);
  const showSolution = useCallback(() => {
    revision.current++;
    setChecking(false);
    setSolution(true);
    const best = attempt.current.best?.status;
    finalize(best && isAccepted(best) ? best : 'revealed');
  }, [finalize]);

  useEffect(() => {
    if (!shortcuts) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.defaultPrevented || e.repeat || e.isComposing || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if (k === 'h') showHint();
      else if (k === 's') showSolution();
      else if (k === 'n' && onNext) onNext();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcuts, showHint, showSolution, onNext]);

  const checked = feedback?.kind === 'result' ? feedback : null;
  const correct = checked !== null && isAccepted(checked.overall.status);
  const done = correct && checked.derivation?.firstInvalid == null;
  const locked = solution || done;
  const accepted = checked ? checked.results.filter((r) => isAccepted(r.status)).length : 0;
  let result: { title: string; body?: string; tone: Tone } | null = null;
  if (correct && !done) result = { title: 'Rigtigt slutresultat', body: 'Tjek dine mellemregninger. Du kan rette en linje og prøve igen.', tone: 'warn' };
  else if (checked) {
    const { title, tone } = resultText(checked.overall, answers[checked.results.indexOf(checked.overall)]!);
    // Partly right is not wrong altogether: say how much of the work holds.
    result = multiple && !correct && accepted > 0 ? { title: `${accepted} af ${answers.length} svar er rigtige`, tone: 'warn' } : { title, tone };
  }

  return (
    <div className="@container flex flex-col gap-5">
      <div>
        <RichText text={exercise.prompt} as="p" className="font-serif text-[1.05rem] leading-relaxed" />
        {exercise.given && (
          <div className={`mt-3 rounded-xl px-2 py-4 text-lg @md:text-xl ${context === 'practice' ? 'bg-panel' : 'bg-sunken'}`}>
            <Tex latex={exercise.given} display />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">{multiple ? 'Dine svar' : 'Dit svar'}</h2>
          {exercise.unordered && <p className="text-sm text-ink-muted">Rækkefølgen er ligegyldig.</p>}
          {canShowSteps && <label className="flex min-h-8 items-center gap-2 text-sm text-ink-muted">
            <input type="checkbox" checked={stepMode} onChange={(e) => {
              clearFeedback();
              setStepMode(e.target.checked);
            }} disabled={locked} className="size-4 accent-tangent" />
            Skriv mellemregninger
          </label>}
        </div>
        {stepMode && (
          <p className="text-sm text-ink-muted">
            Skriv ét udtryk på hver linje. Den første linje sammenlignes med facit og de næste med linjen ovenfor. Den sidste linje er dit svar.
          </p>
        )}
        {(stepMode ? lines : lines.slice(0, answers.length)).map((line, i) => {
          const answer = answers[multiple ? i : 0]!;
          const lineCheck = checked?.derivation?.lines[i];
          const wrong = stepMode ? lineCheck?.verdict.verdict === 'different' : checked?.results[i]?.status === 'incorrect';
          const parseError = feedback?.kind === 'parse-error' && i === feedback.line;
          return (
            <div key={i} className="flex min-w-0 items-center gap-2 @md:gap-3">
              <div className="min-w-0 flex-1">
                <AnswerField
                  ref={(field) => { inputs.current[i] = field; }}
                  answer={answer}
                  named={multiple}
                  value={line}
                  {...(!multiple && i > 0 ? { line: { label: '=', name: `Mellemregning ${i + 1}` } } : {})}
                  disabled={locked}
                  focusOnMount={stepMode && i > 0}
                  errorId={parseError || wrong ? feedbackId : undefined}
                  onChange={(v) => {
                    if (locked) return;
                    clearFeedback();
                    setLines((ls) => ls.map((l, j) => (j === i ? v : l)));
                  }}
                  onSubmit={locked ? undefined : check}
                />
              </div>
              {lineCheck && <span className="shrink-0"><StepMark check={lineCheck} /></span>}
              {multiple && checked && <span className="shrink-0"><ResultMark validation={checked.results[i]!} /></span>}
              {stepMode && lines.length > 1 && !locked && (
                <button type="button" className="rounded-md p-1.5 text-ink-muted hover:bg-raised hover:text-bad" aria-label={`Fjern linje ${i + 1}`} onClick={() => {
                  clearFeedback();
                  setLines((ls) => ls.filter((_, j) => j !== i));
                  inputs.current[Math.max(0, i - 1)]?.focus();
                }}>
                  <Icon name="cross" />
                </button>
              )}
            </div>
          );
        })}
        {stepMode && !locked && (
          <Button className="self-start" variant="ghost" icon="plus" onClick={() => {
            clearFeedback();
            setLines((ls) => [...ls, '']);
          }}>
            Tilføj linje
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!locked && (
          <>
            <Button variant="primary" icon="check" onClick={check} disabled={checking}>
              {checking ? 'Tjekker …' : 'Tjek svar'}
            </Button>
            <Button variant="secondary" icon="bulb" onClick={showHint} disabled={checking || hints >= exercise.hints.length} shortcut={shortcuts ? 'H' : undefined}>
              Hint <span className="text-ink-faint tabular-nums">{hints}/{exercise.hints.length}</span>
            </Button>
          </>
        )}
        {!solution && (
          <Button variant="ghost" icon="eye" onClick={showSolution} shortcut={shortcuts ? 'S' : undefined}>
            Vis løsning
          </Button>
        )}
        {onNext && (
          <Button className="@xl:ms-auto" variant={locked ? 'primary' : 'ghost'} icon="refresh" onClick={onNext} shortcut={shortcuts ? 'N' : undefined}>
            {nextLabel}
          </Button>
        )}
      </div>

      {saveFailed && <p role="alert" className="text-sm text-warn">Forsøget kunne ikke gemmes i denne browser.</p>}
      <div id={feedbackId} role="status" aria-label="Svarfeedback" aria-live="polite" className="flex flex-col gap-3 empty:sr-only">
        {feedback?.kind === 'parse-error' && (
          <div className="rounded-md border border-warn/50 px-3 py-2 text-sm text-warn">
            {stepMode && lines.length > 1 && `Linje ${feedback.line + 1}: `}
            {multiple && <><Tex latex={answers[feedback.line]!.label} /> </>}
            {feedback.message}
          </div>
        )}
        {result && checked && (
          <div className={`rounded-md border px-3 py-2.5 text-sm ${TONE[result.tone]}`}>
            <div className="flex items-center gap-2 font-medium">
              <Icon name={result.tone === 'good' ? 'check' : result.tone === 'bad' ? 'cross' : 'info'} />
              {result.title}
            </div>
            {result.body && <p className="mt-1 text-ink-muted">{result.body}</p>}
            {!result.body && !multiple && <AnswerDetails validation={checked.overall} answer={answers[0]!} exercise={exercise} />}
            {multiple && !correct && (
              <ul className="mt-2 flex flex-col gap-2">
                {checked.results.map((r, i) => isAccepted(r.status) ? null : (
                  <li key={i} className="border-t border-line pt-2">
                    <span className="text-ink"><Tex latex={answers[i]!.label.replace(/\s*=$/, '')} /></span>
                    <AnswerDetails validation={r} answer={answers[i]!} exercise={exercise} />
                  </li>
                ))}
              </ul>
            )}
            {checked.derivation && checked.derivation.firstInvalid !== null && (
              <p className="mt-1 text-ink">
                {checked.derivation.firstInvalid === 0
                  ? 'Allerede første linje er forskellig fra facit.'
                  : `Overgangen fra linje ${checked.derivation.firstInvalid} til linje ${checked.derivation.firstInvalid + 1} er ikke gyldig.`}
              </p>
            )}
            {done && <AnswerList answers={answers} />}
          </div>
        )}
      </div>

      {hints > 0 && (
        <ol aria-label="Hints" className="flex flex-col gap-1.5 text-sm">
          {exercise.hints.slice(0, hints).map((h, i) => (
            <li key={i} className="flex gap-2 rounded-md bg-raised px-3 py-2">
              <span className="shrink-0 text-warn tabular-nums">Hint {i + 1}</span>
              <RichText text={h} className="min-w-0 text-ink" />
            </li>
          ))}
        </ol>
      )}

      {solution && (
        <section aria-label="Løsning" className="rounded-xl border border-line p-3 @md:p-5">
          <h2 className="section-title mb-4">Løsning</h2>
          <SolutionSteps steps={exercise.solution} />
          {exercise.solution.at(-1)?.latex !== answers[0]!.latex && (
            <div className="mt-3 border-t border-line pt-3">
              <h3 className="text-sm font-medium">Facit</h3>
              <AnswerList answers={answers} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
