import { useEffect, useMemo, useRef, useState } from 'react';
import { score } from '@/app/CommandPalette.tsx';
import { isTyping } from '@/app/shortcuts.ts';
import { Button, Kbd } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import { plainText, RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { formulaById, formulas, lessonById, skillById } from '@/content/index.ts';
import { practiceHref } from '@/features/practice/links.ts';
import { useActiveTime } from '@/hooks/useActiveTime.ts';
import { reportStorageFailure, useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { db } from '@/storage/db.ts';
import { toggleBookmark } from '@/storage/progress.ts';
import type { Formula } from '@/types/content.ts';
import { DerivativeCalculator } from './DerivativeCalculator.tsx';

const groups = [...new Set(formulas.map((f) => f.group))];

function searchText(f: Formula): string {
  return [f.title, f.group, plainText(f.description ?? ''), ...(f.keywords ?? []), ...(f.conditions ?? []).map(plainText)].join(' ');
}

export function FormulaAtlas({ formulaId }: { formulaId?: string }) {
  useActiveTime('formulas');
  if (formulaId === 'calculator') {
    return (
      <div className="page">
        <a href="#/formulas" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-tangent">
          <Icon name="arrow" size={16} className="rotate-180" /> Formler
        </a>
        <h1 className="page-title mt-3">Differentiér et udtryk</h1>
        <p className="mt-2 max-w-[68ch] text-ink-muted">Skriv en funktion af x. Se den afledte funktion og de regler, der bruges undervejs.</p>
        <DerivativeCalculator />
      </div>
    );
  }
  return <FormulaList formulaId={formulaId} />;
}

function FormulaList({ formulaId }: { formulaId?: string }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string | 'bookmarks' | null>(null);
  const bookmarks = useLiveQuery(() => db.bookmarks.toArray(), []);
  const marked = useMemo(() => new Set((bookmarks ?? []).map((b) => b.formulaId)), [bookmarks]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && !isTyping(e) && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!formulaId) return;
    const target = document.getElementById(`formula-${formulaId}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
  }, [formulaId]);

  const visible = useMemo(() => {
    let list = formulas.filter((f) => (group === 'bookmarks' ? marked.has(f.id) : group === null || f.group === group));
    if (query.trim()) {
      list = list
        .map((f) => ({ f, s: score(query, f.title, searchText(f)) }))
        .filter((r) => r.s > 0)
        .sort((a, b) => b.s - a.s)
        .map((r) => r.f);
    }
    return list;
  }, [query, group, marked]);

  const chip = (active: boolean): string =>
    `min-h-9 rounded-lg border px-3 py-1.5 text-sm pointer-coarse:min-h-10 ${active ? 'border-tangent/50 bg-tangent/10 font-medium text-tangent' : 'border-line text-ink-muted hover:border-line-strong hover:text-ink'}`;

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Formler</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Differentialregning · {visible.length} af {formulas.length} formler</p>
        </div>
        <div data-print-hide className="flex flex-wrap items-center gap-2">
          <a href="#/formulas/calculator" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong px-3 text-sm hover:bg-raised">
            <span className="text-deriv"><Tex latex="f'(x)" /></span> Differentiér et udtryk
          </a>
          <Button variant="ghost" icon="print" onClick={() => window.print()} disabled={!visible.length}>
            {group || query ? 'Udskriv udvalget' : 'Udskriv'}
          </Button>
        </div>
      </div>

      {formulaId && !formulaById.has(formulaId) && <p className="mt-4 text-warn">Formlen findes ikke. Søg i samlingen herunder.</p>}
      <div data-print-hide className="mt-6 flex flex-col gap-3">
        <div className="flex min-h-12 items-center gap-2 rounded-lg border border-line-strong bg-panel px-3 focus-within:border-tangent">
          <Icon name="search" size={16} className="text-ink-faint" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }}
            placeholder="Søg, f.eks. kædereglen, tangent eller ln"
            aria-label="Søg i formler"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-faint"
          />
          {query ? (
            <button type="button" className="p-2 text-ink-muted hover:text-ink" aria-label="Ryd søgning" onClick={() => {
              setQuery('');
              searchRef.current?.focus();
            }}>
              <Icon name="cross" />
            </button>
          ) : <Kbd className="pointer-coarse:hidden">/</Kbd>}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrér">
          <button type="button" className={chip(group === null)} aria-pressed={group === null} onClick={() => setGroup(null)}>
            Alle
          </button>
          {groups.map((g) => (
            <button key={g} type="button" className={chip(group === g)} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
          <button type="button" className={chip(group === 'bookmarks')} aria-pressed={group === 'bookmarks'} onClick={() => setGroup('bookmarks')}>
            <Icon name="bookmark" size={14} className="mr-1 inline align-[-2px]" />
            Bogmærker {marked.size > 0 && <span className="text-ink-faint tabular-nums">{marked.size}</span>}
          </button>
        </div>
      </div>

      {visible.length === 0 && (
        <div className="mt-8 text-ink-muted" role="status">
          {group === 'bookmarks' && !query ? 'Du har ingen bogmærker endnu. Brug bogmærkeknappen ved en formel for at samle dine egne.' : `Ingen formler matcher „${query}“.`}
          <button type="button" className="ms-2 min-h-9 text-tangent underline" onClick={() => { setGroup(null); setQuery(''); }}>Vis alle formler</button>
        </div>
      )}

      <div className="mt-4 divide-y divide-line border-y border-line">
        {visible.map((f) => (
          <FormulaEntry key={f.id} formula={f} bookmarked={marked.has(f.id)} highlighted={f.id === formulaId} />
        ))}
      </div>

      <a data-print-hide href="#/formulas/calculator" className="mt-6 inline-flex min-h-10 items-center gap-2 text-sm text-tangent hover:underline">
        Differentiér et udtryk <Icon name="arrow" size={16} />
      </a>
    </div>
  );
}

function FormulaEntry({ formula: f, bookmarked, highlighted }: { formula: Formula; bookmarked: boolean; highlighted: boolean }) {
  return (
    <article id={`formula-${f.id}`} tabIndex={-1} className={`print-break-avoid scroll-mt-4 py-6 ${highlighted ? 'border-s-2 border-s-tangent bg-raised/50 ps-4' : ''}`} aria-labelledby={`fh-${f.id}`}>
      <div className="grid grid-cols-1 gap-x-8 gap-y-2 lg:grid-cols-[minmax(12rem,23%)_minmax(0,1fr)]">
        <div>
          <div className="flex items-start gap-2">
            <h2 id={`fh-${f.id}`} className="flex-1 text-[1.05rem] font-medium">
              <a href={`#/formulas/${f.id}`} className="hover:text-tangent">
                {f.title}
              </a>
            </h2>
            <button
              data-print-hide
              type="button"
              onClick={() => void toggleBookmark(f.id).catch(reportStorageFailure)}
              aria-pressed={bookmarked}
              aria-label={bookmarked ? `Fjern bogmærke for ${f.title}` : `Bogmærk ${f.title}`}
              className={`-mt-1.5 grid size-9 shrink-0 place-items-center rounded-lg hover:bg-raised ${bookmarked ? 'text-tangent' : 'text-ink-faint hover:text-ink'}`}
            >
              <svg width={16} height={16} viewBox="0 0 20 20" aria-hidden="true" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
                <path d="M5 3h10v14l-5-4-5 4z" />
              </svg>
            </button>
          </div>
          <div className="text-xs text-ink-faint">{f.group}</div>
        </div>
        <div className="min-w-0">
          <div className="mb-3 rounded-lg bg-panel px-3 py-1 text-[1.1rem]">
            <Tex latex={f.latex} display />
          </div>
          {f.description && <RichText text={f.description} as="p" className="max-w-[68ch] font-serif text-ink-muted" />}
          <dl className="mt-3 grid max-w-[76ch] grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
            {f.variables && f.variables.length > 0 && (
              <>
                <dt className="text-ink-faint">Symboler</dt>
                <dd>
                  {f.variables.map((v, i) => (
                    <span key={i} className="mr-4 inline-block">
                      <Tex latex={v.symbol} /> <RichText text={v.meaning} className="text-ink-muted" />
                    </span>
                  ))}
                </dd>
              </>
            )}
            {f.conditions && f.conditions.length > 0 && (
              <>
                <dt className="text-ink-faint">Forudsætninger</dt>
                <dd className="flex flex-col gap-0.5 text-ink-muted">
                  {f.conditions.map((c, i) => (
                    <RichText key={i} text={c} />
                  ))}
                </dd>
              </>
            )}
            {f.example && (
              <>
                <dt className="text-ink-faint">Eksempel</dt>
                <dd className="text-ink-muted">
                  {f.example.text && <RichText text={f.example.text} />} <Tex latex={f.example.latex} />
                </dd>
              </>
            )}
            {((f.related?.length ?? 0) > 0 || (f.lessons?.length ?? 0) > 0 || (f.skills?.length ?? 0) > 0) && (
              <>
                <dt data-print-hide className="text-ink-faint">
                  Se også
                </dt>
                <dd data-print-hide className="flex flex-wrap gap-x-4 gap-y-1 [&>a]:inline-flex [&>a]:min-h-6 [&>a]:items-center pointer-coarse:[&>a]:min-h-9">
                  {f.related?.map((r) => (
                    <a key={r} href={`#/formulas/${r}`} className="text-ink-muted underline decoration-line-strong underline-offset-2 hover:text-ink">
                      {formulaById.get(r)?.title}
                    </a>
                  ))}
                  {f.lessons?.map((l) => (
                    <a key={l} href={`#/learn/${l}`} className="text-ink-muted underline decoration-line-strong underline-offset-2 hover:text-ink">
                      Lektion: {lessonById.get(l)?.title}
                    </a>
                  ))}
                  {f.skills?.map((s) => {
                    return (
                      <a key={s} href={practiceHref(s)} className="text-ink-muted underline decoration-line-strong underline-offset-2 hover:text-ink">
                        Øv: {skillById.get(s)?.title}
                      </a>
                    );
                  })}
                </dd>
              </>
            )}
          </dl>
          {f.derivation && (
            <details className="mt-2">
              <summary className="cursor-pointer text-sm text-ink-muted hover:text-ink">Udledning</summary>
              <div className="mt-1 grid gap-x-6 md:grid-cols-[minmax(0,auto)_minmax(12rem,1fr)]">
                {f.derivation.map((d, i) => (
                  <div key={i} className="contents">
                    <div className="overflow-x-auto">
                      <Tex latex={d.latex} display />
                    </div>
                    <div className="self-center text-sm text-ink-muted">{d.note && <RichText text={d.note} />}</div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}
