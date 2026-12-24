import type { ReactNode } from 'react';
import { Kbd } from '@/components/Button.tsx';
import type { IconName } from '@/components/Icon.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { Section } from './App.tsx';
import { CommandPalette } from './CommandPalette.tsx';
import { ui } from './i18n.ts';
import { ShortcutsDialog } from './ShortcutsDialog.tsx';
import { useUi } from './store.ts';

interface NavItem {
  readonly id: Section;
  readonly href: string;
  readonly label: string;
  readonly icon: IconName;
  readonly key: string;
  /** On a narrow screen this page is reached through another one, which is marked instead. */
  readonly under?: Section;
}

const NAV: readonly NavItem[] = [
  { id: 'dashboard', href: '#/', label: ui.nav.dashboard, icon: 'dashboard', key: 'o' },
  { id: 'learn', href: '#/learn', label: ui.nav.learn, icon: 'learn', key: 'l' },
  { id: 'practice', href: '#/practice', label: ui.nav.practice, icon: 'practice', key: 'ø' },
  { id: 'exam', href: '#/exam', label: ui.nav.exam, icon: 'exam', key: 'e', under: 'practice' },
  { id: 'explore', href: '#/explore', label: ui.nav.explore, icon: 'explore', key: 'u' },
  { id: 'formulas', href: '#/formulas', label: ui.nav.formulas, icon: 'formulas', key: 'f' },
  { id: 'progress', href: '#/progress', label: ui.nav.progress, icon: 'progress', key: 'p' },
];
const TABS = NAV.filter((item) => !item.under);

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <a href="#/" className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg ${collapsed ? 'justify-center' : 'px-1.5'}`} aria-label={`${ui.appName}, ${ui.nav.dashboard}`} title={collapsed ? ui.nav.dashboard : undefined}>
      <svg viewBox="0 0 40 40" aria-hidden="true" className="size-8 shrink-0 md:size-[2.125rem]">
        <use href="./icon.svg?v=2#mark" />
      </svg>
      {!collapsed && <span className="text-[1.1875rem] leading-none font-[630] tracking-[-0.04em]">{ui.appName}</span>}
    </a>
  );
}

function ThemeButton({ collapsed }: { collapsed: boolean }) {
  const theme = useUi((s) => s.theme);
  const cycle = useUi((s) => s.cycleTheme);
  const label = theme === 'dark' ? ui.theme.dark : theme === 'light' ? ui.theme.light : ui.theme.system;
  return (
    <button
      type="button"
      onClick={cycle}
      className="sidebar-item"
      title={`${ui.theme.toggle}: ${label}`}
      aria-label={`${ui.theme.toggle} (nu: ${label})`}
    >
      <Icon name={theme === 'dark' ? 'moon' : theme === 'light' ? 'sun' : 'system'} size={19} />
      {!collapsed && <span>{label}</span>}
    </button>
  );
}

export function Shell({ section, children }: { section: Section; children: ReactNode }) {
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const toggle = useUi((s) => s.toggleSidebar);
  const openPalette = useUi((s) => s.setPaletteOpen);
  const openShortcuts = useUi((s) => s.setShortcutsOpen);
  const tab = NAV.find((item) => item.id === section)?.under ?? section;

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        onClick={(event) => {
          // A fragment change would send the hash router to a different page.
          event.preventDefault();
          document.getElementById('main')?.focus({ preventScroll: true });
          window.scrollTo({ top: 0 });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded focus:bg-panel focus:p-2"
      >
        Gå til indhold
      </a>

      <aside
        data-print-hide
        data-collapsed={collapsed}
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-line bg-panel px-3 pt-4 pb-5 md:flex ${collapsed ? 'w-[4.5rem]' : 'w-[13rem] lg:w-[14.5rem]'}`}
      >
        <Brand collapsed={collapsed} />
        <button
          type="button"
          onClick={() => openPalette(true)}
          className="sidebar-item mt-5 border border-line-strong bg-sunken"
          aria-label={ui.palette.open}
          title={collapsed ? ui.palette.open : undefined}
          aria-haspopup="dialog"
        >
          <Icon name="search" size={18} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Søg</span>
              <Kbd>Ctrl K</Kbd>
            </>
          )}
        </button>
        <nav aria-label={ui.nav.main} className="mt-5 flex flex-col gap-1">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={item.href}
              aria-current={item.id === section ? 'page' : undefined}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              className="sidebar-item group"
            >
              <Icon name={item.icon} size={20} />
              {!collapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  <span aria-hidden="true" className="font-mono text-xs opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">g {item.key}</span>
                </>
              )}
            </a>
          ))}
        </nav>
        <div className="mt-auto pt-8">
          <div className="flex flex-col gap-0.5 border-t border-line pt-3">
            <button type="button" className="sidebar-item" onClick={() => openShortcuts(true)} aria-label={ui.shortcuts.title} title={ui.shortcuts.title} aria-haspopup="dialog">
              <Icon name="keyboard" size={19} />
              {!collapsed && <><span className="flex-1 text-left">{ui.shortcuts.title}</span><Kbd className="hidden lg:inline">?</Kbd></>}
            </button>
            <ThemeButton collapsed={collapsed} />
            <button
              type="button"
              onClick={toggle}
              className="sidebar-item"
              aria-expanded={!collapsed}
              aria-label={collapsed ? ui.nav.expand : ui.nav.collapse}
              title={`${collapsed ? ui.nav.expand : ui.nav.collapse} (Ctrl B)`}
            >
              <Icon name="sidebar" size={19} />
              {!collapsed && <span>{ui.nav.collapse}</span>}
            </button>
          </div>
        </div>
      </aside>

      <header data-print-hide className="sticky top-0 z-30 flex min-h-14 items-center justify-between border-b border-line bg-panel px-2.5 md:hidden">
        <Brand collapsed={false} />
        <div className="flex">
          <button type="button" onClick={() => openPalette(true)} className="sidebar-item" aria-label={ui.palette.open} aria-haspopup="dialog">
            <Icon name="search" size={20} />
          </button>
          <ThemeButton collapsed />
        </div>
      </header>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        {children}
      </main>

      <nav data-print-hide aria-label={ui.nav.main} className="mobile-tabs fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-panel md:hidden">
        {TABS.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={item.id === tab ? (tab === section ? 'page' : 'true') : undefined}
            className="relative flex min-h-15 flex-col items-center justify-center gap-1 text-[0.68rem] text-ink-muted aria-current:font-medium aria-current:text-tangent"
          >
            {item.id === tab && <span aria-hidden="true" className="absolute -top-px h-0.5 w-7 rounded-full bg-tangent" />}
            <Icon name={item.icon} size={20} />
            {item.label}
          </a>
        ))}
      </nav>

      <CommandPalette />
      <ShortcutsDialog />
    </div>
  );
}
