import { useEffect, useId, useState } from 'react';
import { formatDate } from '@/app/i18n.ts';
import { navigate } from '@/app/router.ts';
import { Button } from '@/components/Button.tsx';
import { CopyLink } from '@/components/CopyLink.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import type { ExamBlueprint, ExamTiming } from '@/engine/assessment/exam.ts';
import { allowedMinutes, isSetNumber, MAX_SET } from '@/engine/assessment/exam.ts';
import { useLiveQuery } from '@/hooks/useLiveQuery.ts';
import type { ExamRow } from '@/storage/db.ts';
import { db } from '@/storage/db.ts';
import { startExam } from '@/storage/progress.ts';
import { examHref, newParts, points, randomSet, scoreOf, sessionHref, TIMING_TEXT } from './data.ts';
import { PartList } from './ExamHome.tsx';

const TIMINGS: readonly ExamTiming[] = ['normal', 'extra', 'none'];

/** Everything to know before the clock starts. The address holds the set, so it can be shared. */
export function ExamCover({ exam, query }: { exam: ExamBlueprint; query: URLSearchParams }) {
  const param = Number(query.get('set'));
  const set = isSetNumber(param) ? param : null;
  // What is being typed, which need not be a set number yet.
  const [draft, setDraft] = useState<string | null>(null);
  const [timing, setTiming] = useState<ExamTiming>('normal');
  const [state, setState] = useState<'idle' | 'starting' | 'failed'>('idle');
  const id = useId();
  const typed = draft ?? String(set ?? '');
  const valid = set !== null && Number(typed) === set;
  const choose = (n: number): void => navigate(`/exam/${exam.id}`, { set: n }, { replace: true });

  useEffect(() => {
    if (set === null) navigate(`/exam/${exam.id}`, { set: randomSet() }, { replace: true });
  }, [exam.id, set]);

  const start = async (): Promise<void> => {
    if (set === null) return;
    setState('starting');
    try {
      navigate(`/exam/session/${await startExam(exam.id, set, timing, newParts(exam, set))}`);
    } catch {
      setState('failed');
    }
  };

  const minutes = (t: ExamTiming): number => exam.parts.reduce((sum, p) => sum + allowedMinutes(p.minutes, t), 0);
  return (
    <div className="page @container">
      <nav aria-label="Brødkrumme" className="text-sm text-ink-muted">
        <a href="#/exam" className="inline-flex items-center gap-1.5 hover:text-tangent">
          <Icon name="arrow" size={16} className="rotate-180" /> Prøveeksamen
        </a>
      </nav>
      <h1 className="page-title mt-3">{exam.title}</h1>
      <RichText text={exam.description} as="p" className="mt-2 max-w-[68ch] text-ink-muted" />
      <PartList exam={exam} />

      <form
        className="mt-7 max-w-[50rem] border-t border-line"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void start();
        }}
      >
        <div className="grid gap-x-8 gap-y-2 border-b border-line py-5 @lg:grid-cols-[8rem_1fr]">
          <label htmlFor={`${id}-set`} className="text-sm font-medium @lg:pt-2.5">Sætnummer</label>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={`${id}-set`}
                inputMode="numeric"
                autoComplete="off"
                value={typed}
                aria-invalid={!valid && typed !== '' ? true : undefined}
                aria-describedby={`${id}-set-help`}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const n = Number(e.target.value);
                  if (isSetNumber(n)) choose(n);
                }}
                className="h-10 w-24 rounded-lg border border-line-strong bg-sunken px-3 text-lg tabular-nums aria-invalid:border-warn"
              />
              <Button icon="refresh" onClick={() => {
                setDraft(null);
                choose(randomSet());
              }}>Nyt sæt</Button>
              <CopyLink key={set} hash={examHref(exam.id, set ?? undefined)} />
            </div>
            <p id={`${id}-set-help`} className={`mt-2 text-sm ${valid ? 'text-ink-muted' : 'text-warn'}`}>
              {valid ? 'Samme nummer giver de samme opgaver. Aftal et nummer, hvis I er flere om prøven.' : `Skriv et helt tal fra 1 til ${MAX_SET}.`}
            </p>
            {set !== null && <Earlier exam={exam.id} set={set} />}
          </div>
        </div>

        <fieldset className="border-b border-line py-5 @lg:grid @lg:grid-cols-[8rem_1fr] @lg:gap-x-8">
          <legend className="float-left mb-2 text-sm font-medium @lg:mb-0">Tid</legend>
          <div className="clear-left flex flex-wrap gap-2 @lg:clear-none">
            {TIMINGS.map((t) => (
              <label key={t} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:border-tangent ${t === timing ? 'border-tangent bg-tangent/10' : 'border-line-strong'}`}>
                <input type="radio" name={`${id}-timing`} checked={t === timing} onChange={() => setTiming(t)} className="size-4 accent-tangent" />
                {TIMING_TEXT[t]}
                {t !== 'none' && <span className="text-ink-muted tabular-nums">{minutes(t)} min</span>}
              </label>
            ))}
          </div>
        </fieldset>

        <ul className="flex list-disc flex-col gap-1.5 py-5 ps-5 text-sm leading-relaxed text-ink-muted marker:text-ink-faint">
          {timing === 'none'
            ? <li>Du afleverer selv hver del, når du er færdig.</li>
            : <li>Uret kører videre, hvis du lukker siden. Når tiden er gået, bliver delen afleveret med de svar, du har skrevet.</li>}
          {exam.parts.length > 1 && <li>Når du har afleveret del 1, kan du holde pause. Del 2 begynder først, når du selv starter den.</li>}
          <li>Undervejs kan du se, om dine svar kan læses, men ikke om de er rigtige. Der er ingen hints.</li>
          <li>Hvert svarfelt giver ét point, eller et halvt, hvis værdien er rigtig, men ikke skrevet på den form, opgaven beder om.</li>
        </ul>

        {state === 'failed' && <p role="alert" className="mb-3 text-sm text-bad">Prøven kunne ikke startes, fordi browseren ikke kan gemme dine svar.</p>}
        <button type="submit" disabled={!valid || state === 'starting'} className="inline-flex min-h-11 items-center gap-3 rounded-lg bg-tangent px-5 text-sm font-semibold text-accent-ink hover:brightness-110 disabled:pointer-events-none disabled:opacity-50">
          {state === 'starting' ? 'Starter …' : 'Start prøven'} <Icon name="arrow" size={17} />
        </button>
      </form>
    </div>
  );
}

function Earlier({ exam, set }: { exam: string; set: number }) {
  const rows = useLiveQuery(() => db.exams.filter((r: ExamRow) => r.exam === exam && r.set === set).reverse().toArray(), [exam, set]) ?? [];
  if (rows.length === 0) return null;
  const open = rows.find((r) => r.markedAt === null);
  const last = rows.find((r) => r.markedAt !== null);
  return (
    <p className="mt-2 text-sm">
      {open
        ? <a href={sessionHref(open.startedAt)} className="text-tangent underline underline-offset-4">Du er allerede i gang med dette sæt. Fortsæt</a>
        : last && <a href={sessionHref(last.startedAt)} className="text-tangent underline underline-offset-4">Du har taget sættet før og fik {points(scoreOf(last))} den {formatDate(last.startedAt)}</a>}
    </p>
  );
}
