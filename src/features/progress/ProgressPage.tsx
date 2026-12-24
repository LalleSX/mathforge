import { useRef, useState } from 'react';
import { formatDate, formatDuration, ui } from '@/app/i18n.ts';
import { href } from '@/app/router.ts';
import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { mistakeText } from '@/content/exercises/index.ts';
import { availableChapters, exerciseTypeById } from '@/content/index.ts';
import { recommend } from '@/engine/assessment/recommend.ts';
import { OutcomeIcon } from '@/features/practice/OutcomeIcon.tsx';
import { useNow } from '@/hooks/useNow.ts';
import { dailyActivity, localDay } from '@/storage/activity.ts';
import type { Backup } from '@/storage/backup.ts';
import { parseBackup } from '@/storage/backup.ts';
import type { ActivityRow, AttemptRow } from '@/storage/db.ts';
import { exportData, resetAllData, restoreBackup } from '@/storage/progress.ts';
import { ActivityChart } from './ActivityChart.tsx';
import { currentChapter, HISTORY_LIMIT, lessonInfos, useProgressData } from './data.ts';
import { KnowledgeMap } from './KnowledgeMap.tsx';
import { SkillChapters } from './SkillTable.tsx';

const KIND_TEXT: Record<ActivityRow['kind'], string> = {
  learn: 'Lær',
  practice: 'Øv',
  exam: 'Prøver',
  explore: 'Udforsk',
  formulas: 'Formler',
};

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function DataControls() {
  const [dialog, setDialog] = useState<'closed' | 'open' | 'deleting' | 'error'>('closed');
  const [message, setMessage] = useState('');
  const [backup, setBackup] = useState<Backup | null>(null);
  const [restoring, setRestoring] = useState<'idle' | 'busy' | 'error'>('idle');
  const fileRef = useRef<HTMLInputElement>(null);
  const choose = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    setMessage('');
    const parsed = await file.text().then(parseBackup, () => null);
    if (!parsed) return setMessage(`„${file.name}“ er ikke en gyldig eksport fra MathForge. Dine data er ikke ændret.`);
    setRestoring('idle');
    setBackup(parsed);
  };
  const restore = async (): Promise<void> => {
    if (!backup) return;
    setRestoring('busy');
    try {
      await restoreBackup(backup);
      setBackup(null);
      setMessage('Dine læringsdata er indlæst fra filen.');
    } catch {
      setRestoring('error');
    }
  };
  const download = async (): Promise<void> => {
    setMessage('');
    try {
      const json = await exportData();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `mathforge-${localDay(Date.now())}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage('Kunne ikke eksportere data. Prøv igen.');
    }
  };
  const reset = async (): Promise<void> => {
    setDialog('deleting');
    try {
      await resetAllData();
      setDialog('closed');
      setMessage('Dine læringsdata er slettet fra denne browser.');
    } catch {
      setDialog('error');
    }
  };
  return (
    <div data-print-hide>
      <div className="flex flex-wrap gap-2">
        <Button icon="download" onClick={() => void download()}>Eksportér data</Button>
        <Button icon="upload" onClick={() => fileRef.current?.click()}>Importér data</Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Fil med eksporterede data"
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = ''; // the same file can be chosen again
          }} />
        <Button icon="trash" variant="ghost" onClick={() => setDialog('open')}>Nulstil</Button>
      </div>
      <p role="status" className="mt-2 text-sm text-ink-muted empty:hidden">{message}</p>
      <Dialog open={backup !== null} onClose={() => { if (restoring !== 'busy') setBackup(null); }} label="Importér data">
        <div className="max-w-md p-5 sm:p-6">
          <h2 className="section-title">Erstat dine data?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Filen indeholder {plural(backup?.attempts.length ?? 0, 'forsøg', 'forsøg')}, {plural(backup?.lessons.length ?? 0, 'påbegyndt lektion', 'påbegyndte lektioner')} og {plural(backup?.bookmarks.length ?? 0, 'bogmærke', 'bogmærker')}.
            Den erstatter alt, hvad der er gemt i denne browser. Eksportér først, hvis du vil beholde de nuværende data.
          </p>
          {restoring === 'error' && <p role="alert" className="mt-3 text-sm text-bad">Kunne ikke indlæse filen. Dine nuværende data er bevaret.</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button disabled={restoring === 'busy'} onClick={() => setBackup(null)}>Annullér</Button>
            <Button variant="primary" disabled={restoring === 'busy'} onClick={() => void restore()}>
              {restoring === 'busy' ? 'Indlæser …' : 'Erstat mine data'}
            </Button>
          </div>
        </div>
      </Dialog>
      <Dialog open={dialog !== 'closed'} onClose={() => { if (dialog !== 'deleting') setDialog('closed'); }} label="Nulstil alle data">
        <div className="max-w-md p-5 sm:p-6">
          <h2 className="section-title">Nulstil alle data?</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Du sletter alle forsøg, færdighedsniveauer, læste afsnit, forudsigelser, bogmærker og registreret tid fra denne browser.
            Det kan ikke fortrydes. Eksportér først, hvis du vil beholde en kopi.
          </p>
          {dialog === 'error' && <p role="alert" className="mt-3 text-sm text-bad">Kunne ikke slette dine data. Prøv igen.</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button disabled={dialog === 'deleting'} onClick={() => setDialog('closed')}>Annullér</Button>
            <Button disabled={dialog === 'deleting'} className="border-bad text-bad" onClick={() => void reset()}>
              {dialog === 'deleting' ? 'Sletter …' : 'Slet alt'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function ActivitySummary({ activity, now }: { activity: readonly ActivityRow[]; now: number }) {
  const perKind = new Map<ActivityRow['kind'], number>();
  for (const a of activity) perKind.set(a.kind, (perKind.get(a.kind) ?? 0) + a.ms);
  const total = [...perKind.values()].reduce((s, v) => s + v, 0);
  return (
    <section aria-labelledby="time-h" className="@container rounded-xl border border-line bg-panel p-5">
      <h2 id="time-h" className="flex items-center gap-2 text-sm font-medium text-ink-muted">
        <Icon name="clock" size={17} className="text-tangent" /> Aktiv tid de sidste 30 dage
      </h2>
      <p className="mt-1 mb-4 text-2xl font-medium tracking-tight tabular-nums">{formatDuration(total)}</p>
      <ActivityChart data={dailyActivity(activity, 30, now)} />
      {total > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm @md:grid-cols-5">
          {(Object.keys(KIND_TEXT) as ActivityRow['kind'][]).map((k) => (
            <div key={k}>
              <dt className="text-xs text-ink-muted">{KIND_TEXT[k]}</dt>
              <dd className="mt-0.5 tabular-nums">{formatDuration(perKind.get(k) ?? 0)}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-3 text-xs leading-relaxed text-ink-faint">Tiden sættes på pause, når du skifter fane eller har været inaktiv i 90 sekunder.</p>
    </section>
  );
}

function RecentExercises({ attempts }: { attempts: readonly AttemptRow[] }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section aria-labelledby="hist-h" className="mt-8">
      <h2 id="hist-h" className="section-title">Seneste opgaver</h2>
      {attempts.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">
          Ingen opgaver endnu. <a href="#/practice" className="text-tangent underline underline-offset-4">Start med at øve</a>.
        </p>
      ) : (
        <ul className="mt-3">
          {attempts.slice(0, expanded ? 25 : 5).map((a) => (
            <li key={a.id} className="flex items-center gap-3 border-t border-line py-2.5 text-sm">
              <OutcomeIcon outcome={a.outcome} />
              <a href={href(`/practice/${a.generator}`, { d: a.difficulty, seed: a.seed, mode: 'fixed' })} className="min-w-0 flex-1 hover:text-tangent" title="Åbn samme opgave igen">
                {exerciseTypeById.get(a.generator)?.title ?? a.generator}
                <span className="mt-0.5 block text-xs text-ink-muted">Niveau {a.difficulty}{a.context === 'lesson' ? ' · I lektion' : a.context === 'exam' && ' · I prøve'}</span>
              </a>
              <span className="shrink-0 text-xs text-ink-faint tabular-nums">{formatDate(a.at)}</span>
            </li>
          ))}
        </ul>
      )}
      {attempts.length > 5 && (
        <Button className="mt-2" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Vis færre' : `Vis de seneste ${Math.min(25, attempts.length)} opgaver`}
        </Button>
      )}
    </section>
  );
}

export function ProgressPage() {
  const now = useNow();
  const data = useProgressData(now, 'progress');
  if (!data.loaded) return (
    <div className="page">
      <h1 className="page-title">Fremskridt</h1>
      <p className="mt-3 text-ink-muted">{data.failed ? 'Dine fremskridt er ikke tilgængelige i denne browser.' : ui.common.loading}</p>
    </div>
  );

  const mistakes = new Map<string, number>();
  for (const a of data.attempts) if (a.mistakeId) mistakes.set(a.mistakeId, (mistakes.get(a.mistakeId) ?? 0) + 1);
  const chapter = currentChapter(recommend(lessonInfos, data.lessonState, data.mastery, now), data.mastery);
  const topMistakes = [...mistakes].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return (
    <div className="page @container">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Fremskridt</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Dine opgaver og læste afsnit i denne browser.</p>
        </div>
        <DataControls />
      </header>

      <div className="mt-8 grid gap-8 @4xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] @5xl:gap-12">
        <div className="min-w-0">
          <section aria-labelledby="skills-h">
            <h2 id="skills-h" className="section-title">Færdigheder</h2>
            <p className="mt-2 mb-4 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
              Vælg en færdighed for at øve den. Dine nyeste forsøg tæller mest. Et sikkert svar er rigtigt i første forsøg med højst lidt hjælp.
            </p>
            <SkillChapters chapters={availableChapters} openChapter={chapter.id} mastery={data.mastery} now={now} detailed />
          </section>
          <section aria-labelledby="mistakes-h" className="mt-8">
            <h2 id="mistakes-h" className="section-title">Typiske fejl</h2>
            {topMistakes.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Når MathForge genkender en fejl i et svar, får du en forklaring her.</p>
            ) : (
              <ul className="mt-3">
                {topMistakes.map(([id, n]) => (
                  <li key={id} className="flex gap-4 border-t border-line py-3 text-sm">
                    <span className="shrink-0 text-ink-muted tabular-nums">{n}×</span>
                    <RichText className="min-w-0 flex-1" text={mistakeText[id] ?? id} />
                  </li>
                ))}
              </ul>
            )}
            {data.attempts.length === HISTORY_LIMIT && <p className="mt-2 text-xs text-ink-muted">Baseret på dine seneste {HISTORY_LIMIT} forsøg.</p>}
          </section>
        </div>
        <div className="min-w-0">
          <ActivitySummary activity={data.activity} now={now} />
          <RecentExercises attempts={data.attempts} />
        </div>
      </div>

      <section aria-labelledby="map-h" className="mt-10 border-t border-line pt-6">
        <h2 id="map-h" className="section-title">Vidensoversigt</h2>
        <p className="mt-2 mb-4 text-sm text-ink-muted">Se, hvad kapitlerne bygger på. Vælg et kapitel for at se indholdet.</p>
        <KnowledgeMap lessons={data.lessons} />
      </section>
    </div>
  );
}
