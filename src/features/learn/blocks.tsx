import { lazy, Suspense, useMemo, useState } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx';
import { Icon } from '@/components/Icon.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { generatorById } from '@/content/exercises/index.ts';
import { chapterById, formulaById, lessonById } from '@/content/index.ts';
import { reportStorageFailure, useLiveQuery } from '@/hooks/useLiveQuery.ts';
import { db } from '@/storage/db.ts';
import { clearPrediction, savePrediction } from '@/storage/progress.ts';
import type { Block, WidgetBlock } from '@/types/content.ts';

const ExerciseView = lazy(() => import('@/features/practice/ExerciseView.tsx').then((m) => ({ default: m.ExerciseView })));
const TangentWidget = lazy(() => import('./widgets/TangentWidget.tsx').then((m) => ({ default: m.TangentWidget })));
const DifferenceQuotientWidget = lazy(() => import('./widgets/DifferenceQuotientWidget.tsx').then((m) => ({ default: m.DifferenceQuotientWidget })));
const DerivativeGraphWidget = lazy(() => import('./widgets/DerivativeGraphWidget.tsx').then((m) => ({ default: m.DerivativeGraphWidget })));
const ComplexPlaneWidget = lazy(() => import('./widgets/ComplexPlaneWidget.tsx').then((m) => ({ default: m.ComplexPlaneWidget })));
const ComplexRootsWidget = lazy(() => import('./widgets/ComplexRootsWidget.tsx').then((m) => ({ default: m.ComplexRootsWidget })));
const TaylorWidget = lazy(() => import('./widgets/TaylorWidget.tsx').then((m) => ({ default: m.TaylorWidget })));
const SlopeFieldWidget = lazy(() => import('./widgets/SlopeFieldWidget.tsx').then((m) => ({ default: m.SlopeFieldWidget })));
const NewtonWidget = lazy(() => import('./widgets/NewtonWidget.tsx').then((m) => ({ default: m.NewtonWidget })));
const OscillatorWidget = lazy(() => import('./widgets/OscillatorWidget.tsx').then((m) => ({ default: m.OscillatorWidget })));
const RiemannWidget = lazy(() => import('./widgets/RiemannWidget.tsx').then((m) => ({ default: m.RiemannWidget })));
const AreaWidget = lazy(() => import('./widgets/AreaWidget.tsx').then((m) => ({ default: m.AreaWidget })));
const UnitCircleWidget = lazy(() => import('./widgets/UnitCircleWidget.tsx').then((m) => ({ default: m.UnitCircleWidget })));
const LimitWidget = lazy(() => import('./widgets/LimitWidget.tsx').then((m) => ({ default: m.LimitWidget })));
const TransformWidget = lazy(() => import('./widgets/TransformWidget.tsx').then((m) => ({ default: m.TransformWidget })));
const InverseWidget = lazy(() => import('./widgets/InverseWidget.tsx').then((m) => ({ default: m.InverseWidget })));

const prose = 'prose-math';

function Widget({ block }: { block: WidgetBlock }) {
  switch (block.widget) {
    case 'tangent':
      return <TangentWidget fn={block.fn} x0={block.x0} {...(block.view ? { view: block.view } : {})} />;
    case 'difference-quotient':
      return <DifferenceQuotientWidget fn={block.fn} x0={block.x0} h={block.h} {...(block.view ? { view: block.view } : {})} />;
    case 'derivative-graph':
      return <DerivativeGraphWidget fn={block.fn} x0={block.x0} {...(block.view ? { view: block.view } : {})} />;
    case 'complex-plane':
      return <ComplexPlaneWidget mode={block.mode} z={block.z} {...(block.w ? { w: block.w } : {})} />;
    case 'complex-roots':
      return <ComplexRootsWidget w={block.w} n={block.n} />;
    case 'taylor':
      return <TaylorWidget fn={block.fn} x0={block.x0} n={block.n} {...(block.maxOrder ? { maxOrder: block.maxOrder } : {})} {...(block.view ? { view: block.view } : {})} />;
    case 'slope-field':
      return <SlopeFieldWidget fn={block.fn} x0={block.x0} y0={block.y0} view={block.view} {...(block.h ? { h: block.h } : {})} />;
    case 'newton':
      return <NewtonWidget fn={block.fn} x0={block.x0} view={block.view} />;
    case 'oscillator':
      return <OscillatorWidget b={block.b} c={block.c} y0={block.y0} v0={block.v0} />;
    case 'riemann':
      return <RiemannWidget fn={block.fn} a={block.a} b={block.b} n={block.n} rule={block.rule} view={block.view} />;
    case 'area':
      return <AreaWidget fn={block.fn} lower={block.lower} a={block.a} b={block.b} view={block.view} />;
    case 'unit-circle':
      return <UnitCircleWidget theta={block.theta} />;
    case 'limit':
      return <LimitWidget fn={block.fn} x0={block.x0} view={block.view} />;
    case 'transform':
      return <TransformWidget fn={block.fn} a={block.a} b={block.b} c={block.c} d={block.d} sliders={block.sliders} view={block.view} />;
    case 'inverse':
      return <InverseWidget fn={block.fn} x0={block.x0} domain={block.domain} view={block.view} />;
  }
}

function PredictBlock({ lessonId, block }: { lessonId: string; block: Extract<Block, { type: 'predict' }> }) {
  const key = `${lessonId}:${block.id}`;
  const stored = useLiveQuery(() => db.predictions.get(key), [key]);
  const [local, setLocal] = useState<number | null>(null);
  const choice = local ?? stored?.choice ?? null;
  const chosen = choice !== null ? block.options[choice] : undefined;
  return (
    <div className="max-w-[68ch] rounded-md border border-line bg-panel p-4">
      <div className="flex items-center gap-2 text-sm text-secant">
        <Icon name="target" size={16} />
        Forudsig først
      </div>
      <RichText text={block.question} as="p" className={`${prose} mt-1.5`} />
      <div role="group" aria-label="Svarmuligheder" className="mt-3 flex flex-col gap-1.5">
        {block.options.map((o, i) => {
          const selected = choice === i;
          const reveal = choice !== null;
          return (
            <button
              key={i}
              type="button"
              aria-label={o.spoken}
              aria-pressed={selected}
              disabled={reveal}
              onClick={() => {
                setLocal(i);
                void savePrediction(key, i, o.correct).catch(reportStorageFailure);
              }}
              className={`flex items-start gap-2.5 rounded-md border px-3 py-2 text-left font-serif ${
                reveal && o.correct ? 'border-good/60' : selected ? 'border-bad/60' : 'border-line hover:border-line-strong'
              } disabled:cursor-default`}
            >
              <span className={`mt-1 size-3.5 shrink-0 rounded-full border ${selected ? 'border-[5px] border-tangent' : 'border-line-strong'}`} aria-hidden="true" />
              <RichText text={o.text} className="min-w-0" />
              {reveal && o.correct && <Icon name="check" className="ml-auto shrink-0 text-good" />}
            </button>
          );
        })}
      </div>
      {chosen && (
        <div aria-live="polite" className="mt-3 border-t border-line pt-3">
          <p className={`mb-1.5 text-sm font-medium ${chosen.correct ? 'text-good' : 'text-warn'}`}>{chosen.correct ? 'Korrekt' : 'Se forklaringen'}</p>
          {!chosen.correct && chosen.feedback && <RichText text={chosen.feedback} as="p" className={`${prose} text-ink-muted`} />}
          <RichText text={block.explanation} as="p" className={`${prose} mt-1`} />
          <button type="button" className="mt-2 min-h-9 text-sm text-tangent underline underline-offset-4" onClick={() => {
              void clearPrediction(key).catch(reportStorageFailure).then(() => setLocal(null));
            }}>
            Prøv igen
          </button>
        </div>
      )}
    </div>
  );
}

function EmbeddedExercise({ block }: { block: Extract<Block, { type: 'exercise' }> }) {
  const [seed, setSeed] = useState(block.seed);
  const generator = generatorById.get(block.generator);
  const exercise = useMemo(() => generator?.generate(seed, block.difficulty), [generator, seed, block.difficulty]);
  if (!generator || !exercise) return null;
  return (
    <div className="rounded-md border border-line bg-panel p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{block.title ?? generator.title}</span>
        <a href={`#/practice/${generator.id}?d=${block.difficulty}&mode=fixed`} className="shrink-0 text-xs text-ink-muted hover:text-ink">
          Flere opgaver af denne type
        </a>
      </div>
      <ErrorBoundary what="Opgaven">
        <Suspense fallback={<div className="h-40" />}>
          <ExerciseView key={seed} exercise={exercise} context="lesson" onNext={() => setSeed((s) => s + 1)} nextLabel="Ny variant" />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

export function BlockView({ block, lessonId }: { block: Block; lessonId: string }) {
  switch (block.type) {
    case 'text':
      return <RichText text={block.body} as="p" className={prose} />;
    case 'math':
      return (
        <div className="max-w-[68ch] overflow-x-auto">
          <Tex latex={block.latex} display />
        </div>
      );
    case 'definition':
      return (
        <div className="max-w-[68ch] border-l-2 border-fn/70 pl-4">
          <p className={prose}>
            <strong>Definition</strong> <span className="text-ink-muted">({block.title}).</span> <RichText text={block.body} />
          </p>
          {block.latex && <Tex latex={block.latex} display />}
        </div>
      );
    case 'theorem':
      return (
        <div className="max-w-[68ch] border-l-2 border-tangent pl-4">
          <p className={prose}>
            <strong>Sætning</strong> <span className="text-ink-muted">({block.title}).</span> <RichText text={block.body} />
          </p>
          {block.latex && <Tex latex={block.latex} display />}
          {block.proof && (
            <details className="group mt-1">
              <summary className="cursor-pointer text-sm text-ink-muted hover:text-ink">Bevis</summary>
              <div className="mt-2">
                {block.proofIntro && <RichText text={block.proofIntro} as="p" className={prose} />}
                <DerivationLines lines={block.proof} />
              </div>
            </details>
          )}
        </div>
      );
    case 'derivation':
      return (
        <div className="max-w-[76ch]">
          <h3 className="font-serif text-[1.1rem] font-semibold">
            <RichText text={block.title} />
          </h3>
          {block.intro && <RichText text={block.intro} as="p" className={`${prose} mt-1`} />}
          <DerivationLines lines={block.lines} />
        </div>
      );
    case 'example':
      return (
        <div className="max-w-[68ch]">
          <p className={prose}>
            <strong>Eksempel</strong> <span className="text-ink-muted">(</span>
            <RichText text={block.title} className="text-ink-muted" />
            <span className="text-ink-muted">).</span> <RichText text={block.problem} />
          </p>
          <details className="mt-1.5">
            <summary className="cursor-pointer text-sm text-ink-muted hover:text-ink">Vis udregning</summary>
            <ol className="mt-2 flex flex-col gap-1">
              {block.steps.map((s, i) => (
                <li key={i}>
                  <RichText text={s.text} as="p" className={prose} />
                  {s.latex && <Tex latex={s.latex} display />}
                </li>
              ))}
            </ol>
          </details>
        </div>
      );
    case 'mistake':
      return (
        <div className="max-w-[68ch] rounded-md border border-line p-4">
          <div className="text-sm font-medium">
            <Icon name="warn" size={16} className="mr-1.5 inline align-[-3px] text-bad" />
            {block.title}
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded bg-raised px-3 py-1">
              <div className="text-xs text-bad">Forkert</div>
              <div className="opacity-90 [&_.katex]:line-through [&_.katex]:decoration-bad/70">
                <Tex latex={block.wrong} display />
              </div>
            </div>
            <div className="rounded bg-raised px-3 py-1">
              <div className="text-xs text-good">Rigtigt</div>
              <Tex latex={block.right} display />
            </div>
          </div>
          <RichText text={block.explanation} as="p" className={`${prose} mt-2 text-ink-muted`} />
        </div>
      );
    case 'note':
      return (
        <div className="flex max-w-[68ch] gap-3 rounded-md bg-raised px-4 py-3">
          <Icon name={block.tone === 'warning' ? 'warn' : block.tone === 'tip' ? 'bulb' : 'info'} className={`mt-1 shrink-0 ${block.tone === 'warning' ? 'text-warn' : 'text-delta'}`} />
          <div>
            {block.title && <div className="text-sm font-medium">{block.title}</div>}
            <RichText text={block.body} as="p" className={prose} />
          </div>
        </div>
      );
    case 'predict':
      return <PredictBlock lessonId={lessonId} block={block} />;
    case 'widget':
      return (
        <figure className="m-0">
          <ErrorBoundary what="Figuren">
            <Suspense fallback={<div className="h-80 rounded-md border border-line bg-sunken" />}>
              <Widget block={block} />
            </Suspense>
          </ErrorBoundary>
          {block.caption && (
            <figcaption className="mt-2 max-w-[68ch] text-sm text-ink-muted">
              <RichText text={block.caption} />
            </figcaption>
          )}
        </figure>
      );
    case 'exercise':
      return <EmbeddedExercise block={block} />;
    case 'connections':
      return (
        <ul className="flex max-w-[68ch] flex-col divide-y divide-line border-y border-line">
          {block.items.map((item) => {
            const target =
              item.kind === 'lesson'
                ? { href: `#/learn/${item.id}`, title: lessonById.get(item.id)?.title, kind: 'Lektion' }
                : item.kind === 'formula'
                  ? { href: `#/formulas/${item.id}`, title: formulaById.get(item.id)?.title, kind: 'Formel' }
                  : { href: `#/learn?chapter=${item.id}`, title: chapterById.get(item.id)?.title, kind: chapterById.get(item.id)?.status === 'planned' ? 'Kapitel, planlagt' : 'Kapitel' };
            return (
              <li key={`${item.kind}-${item.id}`} className="py-2.5">
                <a href={target.href} className="group block">
                  <span className="text-sm font-medium group-hover:text-tangent">{target.title}</span>
                  <span className="ml-2 text-xs text-ink-faint">{target.kind}</span>
                  <RichText text={item.text} as="p" className="mt-0.5 font-serif text-[0.98rem] text-ink-muted" />
                </a>
              </li>
            );
          })}
        </ul>
      );
  }
}

function DerivationLines({ lines }: { lines: readonly { latex: string; note?: string }[] }) {
  return (
    <div className="mt-2 grid grid-cols-1 gap-x-6 md:grid-cols-[minmax(0,auto)_minmax(12rem,1fr)]">
      {lines.map((l, i) => (
        <div key={i} className="contents">
          <div className="overflow-x-auto">
            <Tex latex={l.latex} display />
          </div>
          <div className="self-center pb-2 text-sm text-ink-muted md:pb-0">{l.note && <RichText text={l.note} />}</div>
        </div>
      ))}
    </div>
  );
}

