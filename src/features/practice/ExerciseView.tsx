import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { formatNumber, ui } from '@/app/i18n.ts';
import { isTyping } from '@/app/shortcuts.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { MathInput } from '@/components/MathInput.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import type { AttemptOutcome } from '@/engine/assessment/mastery.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import type { LatexParseResult } from '@/engine/expressions/parseLatex.ts';
import { loadLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import type { AnswerValidation, DerivationCheck } from '@/engine/validation/answer.ts';
import { validateAnswer, validateDerivation } from '@/engine/validation/answer.ts';
import { recordAttempt } from '@/storage/progress.ts';
import { SolutionSteps } from './SolutionSteps.tsx';

type Feedback =
  | { kind: 'parse-error'; line: number; message: string }
  | { kind: 'result'; validation: AnswerValidation; derivation?: DerivationCheck };

const PARSE_MESSAGES: Record<Exclude<LatexParseResult, { ok: true }>['error'], (detail: string) => string> = {
  empty: () => 'Skriv et svar først.',
  syntax: () => 'Udtrykket kunne ikke læses. Tjek parenteser, brøker og operatorer.',
  'unsupported-function': (d) => `Funktionen „${d}“ understøttes ikke i denne opgave.`,
  'unknown-symbol': (d) => `Symbolet „${d}“ indgår ikke i opgaven. Brug x som variabel.`,
  'not-an-expression': () => 'Skriv et udtryk. Et lighedstegn er kun tilladt efter f′(x) eller y.',
};

/** Danish explanation of a validation result. */
function resultText(v: AnswerValidation, kind: 'expression' | 'number'): { title: string; body: string; tone: 'good' | 'warn' | 'bad' | 'neutral' } {
  const target = kind === 'number' ? 'den rigtige værdi' : 'facit';
  switch (v.status) {
    case 'correct':
      return { title: ui.status.correct, body: kind === 'number' ? 'Værdien er eksakt rigtig.' : 'Dit udtryk er symbolsk vist at være lig med facit.', tone: 'good' };
    case 'correct-unverified':
      return {
        title: ui.status.correctUnverified,
        body:
          v.verdict.verdict === 'numerically-equivalent'
            ? `Dit svar stemmer med ${target} i alle ${v.verdict.samples} testpunkter. Ligheden kunne ikke bevises symbolsk, så svaret er godkendt på numerisk grundlag.`
            : `Dit svar stemmer med ${target} inden for den præcision, du har skrevet.`,
        tone: 'good',
      };
    case 'approximate':
      return { title: ui.status.approximate, body: 'Decimaltallet stemmer med resultatet afrundet, men opgaven beder om den eksakte værdi, f.eks. en brøk, en rod, ln eller e.', tone: 'warn' };
    case 'incorrect': {
      const ce = v.verdict.verdict === 'different' ? v.verdict.counterexample : null;
      // Enough significant digits to visibly distinguish a weak counterexample.
      const at = ce && ce.at !== null
        ? `For x = ${formatNumber(ce.at, 9)} giver dit udtryk ${formatNumber(ce.actual, 9)}, men ${target} er ${formatNumber(ce.expected, 9)}.`
        : ce ? `Dit svar er ${formatNumber(ce.actual, 9)}, men ${target} er ${formatNumber(ce.expected, 9)}.` : '';
      return { title: ui.status.incorrect, body: at, tone: 'bad' };
    }
    case 'undetermined':
      return {
        title: ui.status.undetermined,
        body: v.verdict.verdict === 'undetermined' && v.verdict.reason === 'inconclusive'
          ? 'De numeriske værdier ligger tæt, men MathForge kunne ikke afgøre, om udtrykkene er ens. Det tæller ikke som forkert. Prøv en anden skrivemåde.'
          : 'MathForge fandt for få punkter, hvor både dit svar og facit er defineret. Det tæller ikke som forkert. Tjek definitionsmængden, eller prøv en anden skrivemåde.',
        tone: 'neutral',
      };
  }
}

function domainNote(v: AnswerValidation): string | null {
  if (v.status === 'incorrect') return null;
  if (v.domain.candidateUndefinedAt !== null) return `Dit udtryk er ikke defineret for x = ${formatNumber(v.domain.candidateUndefinedAt, 9)}, hvor facit er defineret. Omskrivningen ændrer definitionsmængden.`;
  if (v.domain.candidateDefinedOutsideAt !== null) return `Dit udtryk er defineret for x = ${formatNumber(v.domain.candidateDefinedOutsideAt, 9)}, hvor facit ikke er.`;
  return null;
}

const TONE: Record<'good' | 'warn' | 'bad' | 'neutral', string> = {
  good: 'border-good/50 text-good',
  warn: 'border-warn/50 text-warn',
  bad: 'border-bad/50 text-bad',
  neutral: 'border-line-strong text-ink-muted',
};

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
  const [lines, setLines] = useState<string[]>(['']);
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
      const active = stepMode ? lines : lines.slice(0, 1);
      const exprs: Expr[] = [];
      for (let i = 0; i < active.length; i++) {
        const r = parseAnswer(parser, active[i]!, exercise.answerLabel);
        if (!r.ok) {
          if (stepMode && r.error === 'empty' && i > 0 && i === active.length - 1) break;
          setFeedback({ kind: 'parse-error', line: i, message: PARSE_MESSAGES[r.error](r.detail) });
          inputs.current[i]?.focus();
          return;
        }
        exprs.push(r.expr);
      }
      const validation = validateAnswer(exercise.answer, exprs[exprs.length - 1]!);
      const derivation = stepMode && exprs.length > 1 ? validateDerivation(exercise.answer, exprs) : undefined;
      const a = attempt.current;
      const rank = { correct: 4, 'correct-unverified': 3, approximate: 2, undetermined: 1, incorrect: 0 } as const;
      if (!a.best || rank[validation.status] >= rank[a.best.status]) {
        a.best = validation;
        a.answer = active.slice(0, exprs.length).join(' \\;=\\; ');
      }
      if (validation.mistakeId) a.mistakeId = validation.mistakeId;
      setFeedback({ kind: 'result', validation, derivation });
      if (validation.status === 'correct' || validation.status === 'correct-unverified') {
        if (derivation?.firstInvalid == null) finalize(validation.status);
      } else if (validation.status === 'incorrect') a.wrong++;
    }, () => {
      if (token === revision.current) setFeedback({ kind: 'parse-error', line: 0, message: 'Matematikmodulet kunne ikke indlæses. Tjek forbindelsen, og prøv igen.' });
    }).catch(() => {
      if (token === revision.current) setFeedback({ kind: 'parse-error', line: 0, message: 'Udtrykket kunne ikke kontrolleres. Prøv at skrive det på en anden form.' });
    }).finally(() => {
      if (token === revision.current) setChecking(false);
    });
  }, [checking, stepMode, lines, exercise, finalize]);

  const showHint = useCallback(() => {
    if (!attempt.current.recorded) setHints((h) => Math.min(exercise.hints.length, h + 1));
  }, [exercise.hints.length]);
  const showSolution = useCallback(() => {
    revision.current++;
    setChecking(false);
    setSolution(true);
    const best = attempt.current.best?.status;
    finalize(best === 'correct' || best === 'correct-unverified' ? best : 'revealed');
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

  const correct = feedback?.kind === 'result' && (feedback.validation.status === 'correct' || feedback.validation.status === 'correct-unverified');
  const done = correct && feedback.derivation?.firstInvalid == null;
  const locked = solution || done;
  const result = correct && !done
    ? { title: 'Rigtigt slutresultat', body: 'Tjek dine mellemregninger. Du kan rette en linje og prøve igen.', tone: 'warn' as const }
    : feedback?.kind === 'result' ? resultText(feedback.validation, exercise.answer.kind) : null;
  const mistakeId = feedback?.kind === 'result' ? feedback.validation.mistakeId : undefined;
  const note = feedback?.kind === 'result' ? domainNote(feedback.validation) : null;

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
          <h2 className="text-sm font-medium">Dit svar</h2>
          <label className="flex min-h-8 items-center gap-2 text-sm text-ink-muted">
            <input type="checkbox" checked={stepMode} onChange={(e) => {
              clearFeedback();
              setStepMode(e.target.checked);
            }} disabled={locked} className="size-4 accent-tangent" />
            Skriv mellemregninger
          </label>
        </div>
        {stepMode && (
          <p className="text-sm text-ink-muted">
            Skriv ét udtryk på hver linje. Den første linje sammenlignes med facit og de næste med linjen ovenfor. Den sidste linje er dit svar.
          </p>
        )}
        {(stepMode ? lines : lines.slice(0, 1)).map((line, i) => {
          const lineCheck = feedback?.kind === 'result' ? feedback.derivation?.lines[i] : undefined;
          const lineBad = lineCheck?.verdict.verdict === 'different';
          const parseError = feedback?.kind === 'parse-error' && i === feedback.line;
          return (
            <div key={i} className="flex min-w-0 items-center gap-2 @md:gap-3">
              <div className="max-w-[30%] shrink-0 text-right text-ink-muted @sm:w-20 @sm:text-lg">
                <Tex latex={i === 0 ? exercise.answerLabel : '='} />
              </div>
              <div className="min-w-0 flex-1">
                <MathInput
                  ref={(field) => { inputs.current[i] = field; }}
                  value={line}
                  label={i === 0 ? `Svar, ${exercise.answerName.toLocaleLowerCase('da-DK')}` : `Mellemregning ${i + 1}`}
                  disabled={locked}
                  focusOnMount={i > 0}
                  errorId={parseError || lineBad || (!stepMode && feedback?.kind === 'result' && feedback.validation.status === 'incorrect') ? feedbackId : undefined}
                  onChange={(v) => {
                    if (locked) return;
                    clearFeedback();
                    setLines((ls) => ls.map((l, j) => (j === i ? v : l)));
                  }}
                  onSubmit={locked ? undefined : check}
                />
              </div>
              {lineCheck && (
                <span className="shrink-0">
                  {lineBad ? <><Icon name="cross" className="text-bad" /><span className="sr-only">Ugyldigt trin</span></> :
                    lineCheck.verdict.verdict === 'equivalent' ? <><Icon name="check" className="text-good" /><span className="sr-only">Gyldigt trin</span></> :
                    <><Icon name="info" className="text-warn" /><span className="sr-only">{lineCheck.verdict.verdict === 'numerically-equivalent' ? 'Numerisk overensstemmelse' : 'Uafgjort trin'}</span></>}
                </span>
              )}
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
            {stepMode && lines.length > 1 ? `Linje ${feedback.line + 1}: ` : ''}
            {feedback.message}
          </div>
        )}
        {result && feedback?.kind === 'result' && (
          <div className={`rounded-md border px-3 py-2.5 text-sm ${TONE[result.tone]}`}>
            <div className="flex items-center gap-2 font-medium">
              <Icon name={result.tone === 'good' ? 'check' : result.tone === 'bad' ? 'cross' : 'info'} />
              {result.title}
            </div>
            {result.body && <p className="mt-1 text-ink-muted">{result.body}</p>}
            {mistakeId && exercise.mistakeExplanations[mistakeId] && (
              <div className="mt-2 border-t border-line pt-2 text-ink">
                <span className="text-bad">Typisk fejl. </span>
                <RichText text={exercise.mistakeExplanations[mistakeId]} />
              </div>
            )}
            {feedback.validation.unexpectedSymbols && <p className="mt-1 text-ink-muted">Dit svar indeholder {feedback.validation.unexpectedSymbols.join(', ')}, som ikke indgår i opgaven.</p>}
            {feedback.derivation && feedback.derivation.firstInvalid !== null && (
              <p className="mt-1 text-ink">
                {feedback.derivation.firstInvalid === 0
                  ? 'Allerede første linje er forskellig fra facit.'
                  : `Overgangen fra linje ${feedback.derivation.firstInvalid} til linje ${feedback.derivation.firstInvalid + 1} er ikke gyldig.`}
              </p>
            )}
            {note && <p className="mt-1 text-ink-muted">{note}</p>}
            {done && (
              <div className="mt-2 min-w-0 overflow-x-auto text-ink">
                <Tex latex={exercise.answerLatex} />
              </div>
            )}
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
          {exercise.solution.at(-1)?.latex !== exercise.answerLatex && (
            <div className="mt-3 border-t border-line pt-3">
              <Tex latex={exercise.answerLatex} display />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
