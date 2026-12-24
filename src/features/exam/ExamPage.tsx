import { useEffect, useState } from 'react';
import { ui } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { examById } from '@/content/index.ts';
import type { ExamTiming } from '@/engine/assessment/exam.ts';
import { allowedMinutes, examStage } from '@/engine/assessment/exam.ts';
import { useActiveTime } from '@/hooks/useActiveTime.ts';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import { useLiveQuery, useStorageFailure } from '@/hooks/useLiveQuery.ts';
import type { ExamRow } from '@/storage/db.ts';
import { db } from '@/storage/db.ts';
import { endExamEarly, recordExam, startExamPart } from '@/storage/progress.ts';
import { aidsText, examTitle, markItems } from './data.ts';
import { ExamCover } from './ExamCover.tsx';
import { ExamHome } from './ExamHome.tsx';
import { ExamResult } from './ExamResult.tsx';
import { ExamRunner } from './ExamRunner.tsx';
import { useArrival } from './useArrival.ts';

export function ExamPage({ id, session, query }: { id?: string; session?: string; query: URLSearchParams }) {
  useActiveTime('exam');
  if (!id) return <ExamHome />;
  if (id === 'session') return <ExamSession key={session} startedAt={Number(session)} />;
  const exam = examById.get(id);
  return exam ? <ExamCover key={exam.id} exam={exam} query={query} /> : <Missing text="Prøven findes ikke." />;
}

function Missing({ text }: { text: string }) {
  return (
    <div className="page">
      <h1 className="page-title">{ui.nav.exam}</h1>
      <p className="mt-3 text-ink-muted">{text} <a href="#/exam" className="text-tangent underline underline-offset-4">Se alle prøver</a>.</p>
    </div>
  );
}

/** One exam from start to result. Its stored clock decides what to show, also after a reload. */
function ExamSession({ startedAt }: { startedAt: number }) {
  const failed = useStorageFailure();
  const exam = useLiveQuery(async () => (Number.isFinite(startedAt) ? (await db.exams.get(startedAt)) ?? null : null), [startedAt]);
  if (exam === undefined) return failed ? <Missing text="Prøven kan ikke hentes i denne browser." /> : <div className="page text-ink-faint">{ui.common.loading}</div>;
  if (exam === null) return <Missing text="Prøven findes ikke i denne browser." />;
  if (exam.markedAt !== null) return <ExamResult exam={exam} />;
  const stage = examStage(exam.parts);
  if (stage.kind === 'handed-in') return <Marking exam={exam} />;
  if (stage.kind === 'ready') return <Break exam={exam} part={stage.part} />;
  return <ExamRunner key={stage.part} exam={exam} part={stage.part} />;
}

const timeText = (minutes: number, timing: ExamTiming): string => (timing === 'none' ? 'ingen tidsgrænse' : `${allowedMinutes(minutes, timing)} min`);

/** Between two parts, where no clock is running. */
function Break({ exam, part }: { exam: ExamRow; part: number }) {
  const [failed, setFailed] = useState(false);
  const heading = useArrival();
  const row = exam.parts[part]!;
  const run = (change: Promise<void>): void => void change.catch(() => setFailed(true));
  return (
    <div className="page">
      <p className="flex items-center gap-2 text-sm font-medium text-good"><Icon name="check" /> Del {part} er afleveret</p>
      <h1 ref={heading} tabIndex={-1} className="page-title mt-3 outline-none">Del {part + 1} {aidsText(row.aids)}</h1>
      <p className="mt-2 text-ink-muted">{examTitle(exam.exam)}, sæt {exam.set} · {row.items.length} opgaver · {timeText(row.minutes, exam.timing)}</p>
      <p className="mt-5 max-w-[68ch] leading-relaxed">
        Uret står stille, til du går i gang. {row.aids
          ? 'I denne del må du bruge noter, formelsamling, graftegner og lommeregner. Opgaven fortæller, om svaret skal være eksakt eller afrundet.'
          : 'I denne del må du kun bruge papir og blyant, og svarene skal være eksakte.'}
      </p>
      {failed && <p role="alert" className="mt-4 text-sm text-bad">Browseren kunne ikke gemme ændringen. Prøv igen.</p>}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="primary" className="min-h-11 px-5" onClick={() => run(startExamPart(exam.startedAt, part))}>
          Start del {part + 1} <Icon name="arrow" size={17} />
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={() => run(endExamEarly(exam.startedAt))}>Stop her, og se resultatet</Button>
      </div>
    </div>
  );
}

/** Mark the answers once the last part is handed in. The result page takes over when the marks are saved. */
function Marking({ exam }: { exam: ExamRow }) {
  const { parser, failed, retry } = useLatexParser();
  const heading = useArrival();
  const [unsaved, setUnsaved] = useState(false);
  useEffect(() => {
    if (!parser) return;
    let alive = true;
    void recordExam(exam.startedAt, markItems(parser, exam)).catch(() => { if (alive) setUnsaved(true); });
    return () => { alive = false; };
  }, [parser, exam]);
  return (
    <div className="page">
      <h1 ref={heading} tabIndex={-1} className="page-title outline-none">Prøven er afleveret</h1>
      <div className="mt-3">
        {unsaved
          ? <p role="alert" className="text-sm text-bad">Resultatet kunne ikke gemmes. Genindlæs siden for at prøve igen. Dine svar er bevaret.</p>
          : failed ? <ParserStatus failed retry={retry} /> : <p role="status" className="text-ink-muted">Retter dine svar …</p>}
      </div>
    </div>
  );
}
