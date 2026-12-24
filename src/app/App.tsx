import type { ReactNode } from 'react';
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx';
import { examById, formulaById, exerciseTypeById, lessonById } from '@/content/index.ts';
import { calculators } from '@/features/formulas/calculators.ts';
import { useStorageFailure } from '@/hooks/useLiveQuery.ts';
import { ui } from './i18n.ts';
import type { Route } from './router.ts';
import { useRoute } from './router.ts';
import { resolvedTheme, useUi } from './store.ts';
import { Shell } from './Shell.tsx';
import { useGlobalShortcuts } from './shortcuts.ts';

const Dashboard = lazy(() => import('@/features/progress/Dashboard.tsx').then((m) => ({ default: m.Dashboard })));
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage.tsx').then((m) => ({ default: m.ProgressPage })));
const LearnIndex = lazy(() => import('@/features/learn/LearnIndex.tsx').then((m) => ({ default: m.LearnIndex })));
const LessonPage = lazy(() => import('@/features/learn/LessonPage.tsx').then((m) => ({ default: m.LessonPage })));
const PracticePage = lazy(() => import('@/features/practice/PracticePage.tsx').then((m) => ({ default: m.PracticePage })));
const ExamPage = lazy(() => import('@/features/exam/ExamPage.tsx').then((m) => ({ default: m.ExamPage })));
const ExplorePage = lazy(() => import('@/features/explore/ExplorePage.tsx').then((m) => ({ default: m.ExplorePage })));
const FormulaAtlas = lazy(() => import('@/features/formulas/FormulaAtlas.tsx').then((m) => ({ default: m.FormulaAtlas })));

const SECTIONS = ['learn', 'practice', 'exam', 'explore', 'formulas', 'progress'] as const;
export type Section = 'dashboard' | (typeof SECTIONS)[number];

function sectionOf(route: Route): Section {
  return SECTIONS.find((s) => s === route.path[0]) ?? 'dashboard';
}

function pageTitle(route: Route): string {
  const [first, id] = route.path;
  if (first === 'learn' && id) return lessonById.get(id)?.title ?? 'Lektionen findes ikke';
  if (first === 'practice' && id) return exerciseTypeById.get(id)?.title ?? 'Opgavetypen findes ikke';
  if (first === 'exam' && id && id !== 'session') return examById.get(id)?.title ?? 'Prøven findes ikke';
  if (first === 'formulas' && id) return (calculators.find((c) => c.id === id) ?? formulaById.get(id))?.title ?? 'Formlen findes ikke';
  const section = sectionOf(route);
  return first && section === 'dashboard' ? 'Siden findes ikke' : ui.nav[section];
}

function page(route: Route): ReactNode {
  const [first, second, third] = route.path;
  switch (first) {
    case 'learn':
      return second ? <LessonPage key={second} lessonId={second} sectionId={third} /> : <LearnIndex />;
    case 'practice':
      return <PracticePage generatorId={second} query={route.query} />;
    case 'exam':
      return <ExamPage id={second} session={third} query={route.query} />;
    case 'explore':
      return <ExplorePage />;
    case 'formulas':
      return <FormulaAtlas key={`${second ?? 'index'}-${route.query.get('chapter') ?? ''}`} formulaId={second} chapter={route.query.get('chapter')} />;
    case 'progress':
      return <ProgressPage />;
    case undefined:
      return <Dashboard />;
    default:
      return <NotFound />;
  }
}

function NotFound() {
  return (
    <div className="p-8">
      <h1 className="text-xl font-semibold">Siden findes ikke</h1>
      <p className="mt-2 text-ink-muted">
        Adressen peger ikke på en side i MathForge. <a className="text-tangent underline" href="#/">Gå til oversigten</a>.
      </p>
    </div>
  );
}

export function App() {
  const route = useRoute();
  const storageFailure = useStorageFailure();
  const theme = useUi((s) => s.theme);
  useGlobalShortcuts();

  useEffect(() => {
    const apply = (): void => {
      document.documentElement.dataset.theme = resolvedTheme(theme);
    };
    apply();
    if (theme !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const title = pageTitle(route);
  useEffect(() => {
    document.title = `${title} · ${ui.appName}`;
  }, [title]);

  // Run before deep links scroll to a chapter, lesson section or formula.
  const pageKey = route.path.slice(0, 2).join('/');
  const deepLink = route.path[0] === 'learn' && (route.path[2] !== undefined || route.query.has('chapter'));
  useLayoutEffect(() => {
    if (!deepLink) window.scrollTo({ top: 0 });
  }, [pageKey, deepLink]);

  return (
    <Shell section={sectionOf(route)}>
      {storageFailure && (
        <p role="alert" className="border-b border-warn/40 bg-panel px-5 py-3 text-sm text-warn">
          Browseren kunne ikke læse eller gemme alle dine data. Du kan stadig øve dig, men dine fremskridt gemmes muligvis ikke.
        </p>
      )}
      <ErrorBoundary key={pageKey} what="Siden">
        <Suspense fallback={<div className="p-8 text-ink-faint">{ui.common.loading}</div>}>{page(route)}</Suspense>
      </ErrorBoundary>
    </Shell>
  );
}
