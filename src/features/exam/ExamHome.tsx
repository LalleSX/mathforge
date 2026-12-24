import { useState } from 'react';
import { formatDate, formatDuration, ui } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { exams } from '@/content/index.ts';
import type { ExamBlueprint } from '@/engine/assessment/exam.ts';
import { deadline, examStage } from '@/engine/assessment/exam.ts';
import { useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { useNow } from '@/hooks/useNow.ts';
import type { ExamRow } from '@/storage/db.ts';
import { db } from '@/storage/db.ts';
import { aidsText, examHref, examTitle, partTitle, percent, points, scoreOf, sessionHref, stageText, timeSpent } from './data.ts';

const RECENT = 6;

export function ExamHome() {
  const now = useNow(15_000);
  const rows = useLiveQuery(() => db.exams.orderBy('startedAt').reverse().toArray(), []);
  const open = (rows ?? []).filter((r) => r.markedAt === null);
  const marked = (rows ?? []).filter((r) => r.markedAt !== null);
  return (
    <div className="page @container">
      <h1 className="page-title">{ui.nav.exam}</h1>
      <p className="mt-2 max-w-[74ch] text-ink-muted">
        Regn et helt sæt på tid. MathForge retter svarene, når du har afleveret, og viser, hvor du tabte point.
      </p>

      {open.length > 0 && (
        <section className="mt-6" aria-labelledby="open-h">
          <h2 id="open-h" className="section-title">I gang</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {open.map((exam) => <OpenExam key={exam.startedAt} exam={exam} now={now} />)}
          </ul>
        </section>
      )}

      <div className={marked.length > 0 ? 'mt-8 grid gap-10 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] @5xl:gap-14' : 'mt-8'}>
        <section className="min-w-0" aria-labelledby="exams-h">
          <h2 id="exams-h" className="section-title">Vælg en prøve</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {exams.map((exam) => (
              <li key={exam.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-5">
                <div>
                  <h3 className="font-semibold tracking-tight"><a href={examHref(exam.id)} className="hover:text-tangent">{exam.title}</a></h3>
                  <RichText text={exam.description} as="p" className="mt-1 max-w-[68ch] text-sm text-ink-muted" />
                  <PartList exam={exam} />
                </div>
                <a href={examHref(exam.id)} aria-label={`Vælg ${exam.title}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-tangent px-3.5 text-sm font-medium text-accent-ink hover:brightness-110">
                  Vælg <Icon name="arrow" size={16} />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[74ch] text-sm text-ink-muted">
            Opgaverne følger pensum, men opdelingen er MathForges egen. Se kursets side, hvis du vil vide, hvordan din eksamen foregår.
          </p>
        </section>

        {marked.length > 0 && <History exams={marked} />}
      </div>
    </div>
  );
}

export function PartList({ exam }: { exam: ExamBlueprint }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-muted">
      {exam.parts.map((part, i) => (
        <li key={i} className="flex gap-1.5">
          <Icon name="clock" size={15} className="mt-[0.15rem] shrink-0 text-ink-faint" />
          <span>
            {exam.parts.length > 1 ? <><span className="text-ink">{partTitle(exam, i)}</span> {aidsText(part.aids)}</> : <span className="first-letter:uppercase inline-block">{aidsText(part.aids)}</span>}, {part.slots.length} opgaver på {part.minutes} min
          </span>
        </li>
      ))}
    </ul>
  );
}

function OpenExam({ exam, now }: { exam: ExamRow; now: number }) {
  const stage = examStage(exam.parts);
  const end = stage.kind === 'running' ? deadline(exam.parts[stage.part]!, exam.timing) : null;
  return (
    <li>
      <a href={sessionHref(exam.startedAt)} className="group flex min-h-14 items-center gap-3 rounded-lg border border-tangent/50 bg-tangent/5 px-4 py-2.5 text-sm hover:border-tangent">
        <Icon name="clock" className="shrink-0 text-tangent" />
        <span className="min-w-0 flex-1">
          <span className="font-medium">{examTitle(exam.exam)}, sæt {exam.set}</span>
          <span className="block text-ink-muted">{stageText(exam, stage, end === null ? null : end - now)}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-tangent">Fortsæt <Icon name="arrow" size={16} /></span>
      </a>
    </li>
  );
}

function History({ exams: rows }: { exams: readonly ExamRow[] }) {
  const [all, setAll] = useState(false);
  return (
    <section className="min-w-0" aria-labelledby="history-h">
      <h2 id="history-h" className="section-title">Dine resultater</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {rows.slice(0, all ? rows.length : RECENT).map((exam) => {
          const score = scoreOf(exam);
          return (
            <li key={exam.startedAt}>
              <a href={sessionHref(exam.startedAt)} className="group flex items-center gap-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-medium group-hover:text-tangent">{examTitle(exam.exam)}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">Sæt {exam.set} · {formatDate(exam.startedAt)} · {formatDuration(timeSpent(exam.parts))}</span>
                </span>
                <span className="text-right tabular-nums">
                  <span className="font-medium">{percent(score)}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">{points(score)}</span>
                </span>
                <Icon name="chevron" size={16} className="shrink-0 text-ink-faint group-hover:text-tangent" />
              </a>
            </li>
          );
        })}
      </ul>
      {rows.length > RECENT && (
        <Button className="mt-3" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Vis færre' : `Vis alle ${rows.length}`}</Button>
      )}
    </section>
  );
}

/** Decorative: the score always stands next to it in text. */
export function ScoreBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`h-1.5 overflow-hidden rounded-full bg-raised ${className}`}>
      <span className="block h-full rounded-full bg-tangent" style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}
