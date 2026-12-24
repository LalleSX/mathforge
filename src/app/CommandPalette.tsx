import { useLayoutEffect, useMemo, useState } from 'react';
import { plainText } from '@/components/RichText.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Icon } from '@/components/Icon.tsx';
import { chapterById, exams, formulaChapters, exerciseTypes, orderedLessons } from '@/content/index.ts';
import { calculators } from '@/features/formulas/calculators.ts';
import { ui } from './i18n.ts';
import { navigate } from './router.ts';
import { useUi } from './store.ts';

interface Command {
  id: string;
  group: keyof typeof ui.palette.groups;
  title: string;
  detail?: string;
  keywords: string;
  run: () => void;
}

/** Fold Danish letters and case so "kaedereglen" finds "Kædereglen". */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Every query word must prefix-match some word of the item; earlier title matches rank higher. */
export function score(query: string, title: string, keywords: string): number {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return 1;
  const titleF = fold(title);
  const hay = `${titleF} ${fold(keywords)}`;
  const hayWords = hay.split(/[^a-z0-9']+/);
  let s = 0;
  for (const w of words) {
    if (!hayWords.some((h) => h.startsWith(w)) && !hay.includes(w)) return 0;
    s += titleF.includes(w) ? 3 : 1;
    if (titleF.startsWith(w)) s += 2;
  }
  return s;
}

function buildCommands(): Command[] {
  const close = (): void => useUi.getState().setPaletteOpen(false);
  const go = (path: string, query?: Record<string, string | number>) => () => {
    close();
    navigate(path, query);
  };
  const cmds: Command[] = [
    { id: 'p-dash', group: 'pages', title: ui.nav.dashboard, keywords: 'oversigt hjem dashboard start', run: go('/') },
    { id: 'p-learn', group: 'pages', title: ui.nav.learn, keywords: 'lær lektioner kursus kapitler', run: go('/learn') },
    { id: 'p-practice', group: 'pages', title: ui.nav.practice, keywords: 'øv opgaver træning', run: go('/practice') },
    { id: 'p-exam', group: 'pages', title: ui.nav.exam, keywords: 'eksamen prøve sæt test på tid', run: go('/exam') },
    { id: 'p-explore', group: 'pages', title: ui.nav.explore, keywords: 'udforsk graf plot laboratorium funktion', run: go('/explore') },
    { id: 'p-formulas', group: 'pages', title: ui.nav.formulas, keywords: 'formler formelsamling', run: go('/formulas') },
    { id: 'p-progress', group: 'pages', title: ui.nav.progress, keywords: 'fremskridt statistik mestring repetition', run: go('/progress') },
  ];
  const chapterTitle = (id: string): string => chapterById.get(id)?.title ?? '';
  for (const l of orderedLessons) {
    cmds.push({ id: `l-${l.id}`, group: 'lessons', title: l.title, detail: plainText(l.summary), keywords: `${plainText(l.summary)} ${chapterTitle(l.chapter)}`, run: go(`/learn/${l.id}`) });
    for (const s of l.sections)
      cmds.push({ id: `s-${l.id}-${s.id}`, group: 'sections', title: s.title, detail: l.title, keywords: l.title, run: go(`/learn/${l.id}/${s.id}`) });
  }
  for (const { chapter, formulas } of formulaChapters)
    for (const f of formulas)
      cmds.push({ id: `f-${f.id}`, group: 'formulas', title: f.title, detail: f.group, keywords: `${(f.keywords ?? []).join(' ')} ${f.group} ${chapterTitle(chapter)}`, run: go(`/formulas/${f.id}`) });
  for (const g of exerciseTypes)
    cmds.push({ id: `g-${g.id}`, group: 'practice', title: g.title, detail: plainText(g.description), keywords: `${plainText(g.description)} ${chapterTitle(g.topic)} opgave øvelse`, run: go(`/practice/${g.id}`) });
  for (const e of exams)
    cmds.push({ id: `e-${e.id}`, group: 'practice', title: `Prøve: ${e.title}`, detail: plainText(e.description), keywords: `prøveeksamen eksamen sæt ${plainText(e.description)}`, run: go(`/exam/${e.id}`) });
  cmds.push(
    ...calculators.map((c): Command => ({ id: `a-${c.id}`, group: 'actions', title: c.title, keywords: c.keywords, run: go(`/formulas/${c.id}`) })),
    { id: 'a-theme', group: 'actions', title: ui.theme.toggle, keywords: 'tema mørk lys dark light', run: () => (close(), useUi.getState().cycleTheme()) },
    { id: 'a-sidebar', group: 'actions', title: ui.shortcuts.sidebar, keywords: 'sidepanel menu', run: () => (close(), useUi.getState().toggleSidebar()) },
    { id: 'a-help', group: 'actions', title: ui.shortcuts.title, keywords: 'genveje tastatur hjælp', run: () => (close(), useUi.getState().setShortcutsOpen(true)) },
  );
  return cmds;
}

export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen);
  const setOpen = useUi((s) => s.setPaletteOpen);
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label={ui.palette.open} className="mt-[12dvh] mb-auto w-[min(40rem,94vw)]">
      <PaletteBody />
    </Dialog>
  );
}

function PaletteBody() {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const commands = useMemo(() => buildCommands(), []);
  const results = useMemo(() => {
    const scored = commands.map((c) => ({ c, s: score(query, c.title, c.keywords) })).filter((r) => r.s > 0);
    if (query.trim()) scored.sort((a, b) => b.s - a.s);
    // Sections and formulas are too many to browse; they appear when the learner searches.
    if (!query.trim()) return commands.filter((c) => c.group !== 'sections' && c.group !== 'formulas');
    return scored.map((r) => r.c).slice(0, 40);
  }, [commands, query]);
  const clamped = Math.min(active, Math.max(0, results.length - 1));
  const selected = results[clamped]?.id;
  useLayoutEffect(() => {
    if (selected) document.getElementById(`cmd-${selected}`)?.scrollIntoView({ block: 'nearest' });
  }, [selected, query]);

  return (
    <div>
      <div className="flex items-center gap-2 border-b border-line px-3">
        <Icon name="search" className="text-ink-faint" />
        <input
          autoFocus
          value={query}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === 'ArrowDown') setActive((a) => Math.min(results.length - 1, a + 1));
            else if (e.key === 'ArrowUp') setActive((a) => Math.max(0, a - 1));
            else if (e.key === 'Enter') results[clamped]?.run();
            else return;
            e.preventDefault();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          placeholder={ui.palette.placeholder}
          aria-label={ui.palette.placeholder}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[clamped] ? `cmd-${results[clamped].id}` : undefined}
          className="h-13 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-faint"
        />
        <button type="button" className="rounded-md p-2 text-ink-muted hover:bg-raised" aria-label={ui.common.close} onClick={() => useUi.getState().setPaletteOpen(false)}>
          <Icon name="cross" />
        </button>
      </div>
      {results.length === 0 && <p role="status" className="px-3 py-6 text-center text-sm text-ink-faint">{ui.palette.empty}</p>}
      <ul id="palette-list" role="listbox" aria-label="Søgeresultater" className="max-h-[55dvh] overflow-y-auto overscroll-contain p-1.5">
        {results.map((c, i) => {
          const showGroup = i === 0 || results[i - 1]!.group !== c.group;
          return (
            <li key={c.id} role="presentation">
              {showGroup && !query.trim() && <div className="px-2.5 pt-2 pb-1 text-xs text-ink-faint">{ui.palette.groups[c.group]}</div>}
              <div
                id={`cmd-${c.id}`}
                role="option"
                aria-selected={i === clamped}
                onMouseMove={() => setActive(i)}
                onClick={() => c.run()}
                className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm ${i === clamped ? 'bg-tangent/10 text-tangent' : 'text-ink-muted'}`}
              >
                <span className="min-w-0 [overflow-wrap:anywhere] sm:shrink-0">{c.title}</span>
                {c.detail && <span className="hidden truncate text-xs text-ink-faint sm:block">{c.detail}</span>}
                {query.trim() && <span className="ml-auto shrink-0 text-xs text-ink-faint">{ui.palette.groups[c.group]}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
