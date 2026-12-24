import { useMemo, useState } from 'react';
import { formatNumber, readingError } from '@/app/i18n.ts';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import { MathInput } from '@/components/MathInput.tsx';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { Curve, Dot, InfiniteLine, Plot, Segment, XHandle } from '@/components/plot/Plot.tsx';
import { Tex } from '@/components/Tex.tsx';
import { derivative } from '@/engine/calculus/differentiate.ts';
import type { CompiledFn } from '@/engine/expressions/evaluate.ts';
import { compile, hasNonFiniteConstant, restrictToDomain } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { freeSymbols } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import type { ConversionErrorCode } from '@/engine/expressions/mathjson.ts';
import { evaluateTaylor, taylorCoefficients } from '@/engine/numerics/jet.ts';
import type { Frame, Viewport } from '@/engine/visualization/viewport.ts';
import { equalAspect, includePoint, zoomAt } from '@/engine/visualization/viewport.ts';
import { NumberField } from '@/features/learn/widgets/NumberField.tsx';
import { SliderField } from '@/features/learn/widgets/SliderField.tsx';
import { useActiveTime } from '@/hooks/useActiveTime.ts';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import { texLine, texNumber, texRelation } from '@/lib/texNumber.ts';
import { texPolynomial } from '@/lib/texPolynomial.ts';
import { AxisControls } from './AxisControls.tsx';
import type { Bounds } from './IntegralOverlay.tsx';
import { IntegralOverlay, useRegion } from './IntegralOverlay.tsx';

const PARAMS = ['a', 'b', 'c'] as const;
type Param = (typeof PARAMS)[number];
const SERIES = ['var(--mf-fn)', 'var(--mf-series-2)', 'var(--mf-series-3)', 'var(--mf-series-4)', 'var(--mf-series-5)'];
const DEFAULT_VIEW: Viewport = { xMin: -6, xMax: 6, yMin: -4, yMax: 4 };
const MAX_FUNCTIONS = 5;
const MAX_ORDER = 12;

interface Entry {
  id: number;
  latex: string;
  visible: boolean;
}

type Parsed = { ok: true; expr: Expr; dExpr: Expr | null } | { ok: false; message: string };

/** The functions are read while they are typed, so an unfinished one is no error yet. */
function readingProblem(error: ConversionErrorCode, detail: string): string {
  switch (error) {
    case 'empty':
      return '';
    case 'syntax':
    case 'not-an-expression':
      return 'Udtrykket kan ikke læses endnu.';
    case 'unknown-symbol':
      return `Ukendt symbol „${detail}“. Brug x og parametrene a, b, c.`;
    default:
      return readingError(error, detail);
  }
}

/** The Taylor polynomial of e at x₀, or null when there is none. */
function useTaylor(e: Expr | null, x0: number, order: number, params: Readonly<Record<Param, number>>) {
  return useMemo(() => {
    const coefficients = e && taylorCoefficients(e, x0, order, params);
    return coefficients && { coefficients, fn: (x: number) => evaluateTaylor(coefficients, x0, x) };
  }, [e, x0, order, params]);
}

export function ExplorePage() {
  useActiveTime('explore');
  const { parser, failed, retry } = useLatexParser();
  const [entries, setEntries] = useState<Entry[]>([
    { id: 1, latex: 'a\\sin(x)+b', visible: true },
    { id: 2, latex: '\\frac{x^2}{4}', visible: true },
  ]);
  const [nextId, setNextId] = useState(3);
  const [active, setActive] = useState(1);
  const [params, setParams] = useState<Record<Param, number>>({ a: 1.5, b: 0, c: 1 });
  const [view, setView] = useState<Viewport>(DEFAULT_VIEW);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [x0, setX0] = useState(1);
  const [h, setH] = useState(1);
  const [show, setShow] = useState({ derivative: true, tangent: true, secant: false, taylor: false, integral: false });
  const [bounds, setBounds] = useState<Bounds>({ from: 0, to: 2 });
  const [order, setOrder] = useState(2);

  // Parse each function once per edit; derivatives are symbolic.
  const parsed = useMemo(() => {
    const out = new Map<number, Parsed>();
    if (!parser) return out;
    for (const e of entries) {
      const r = parser.parse(e.latex, { variables: ['x', ...PARAMS] });
      if (!r.ok) {
        out.set(e.id, { ok: false, message: readingProblem(r.error, r.detail) });
        continue;
      }
      let dExpr: Expr | null;
      try {
        if (hasNonFiniteConstant(r.expr)) {
          out.set(e.id, { ok: false, message: 'En konstant i udtrykket kan ikke beregnes som et endeligt reelt tal.' });
          continue;
        }
        dExpr = derivative(r.expr);
      } catch {
        dExpr = null;
      }
      out.set(e.id, { ok: true, expr: r.expr, dExpr });
    }
    return out;
  }, [parser, entries]);

  // Compile with the current parameter values; recompiled only when they change.
  const compiled = useMemo(() => {
    const out = new Map<number, { f: CompiledFn; df: CompiledFn | null }>();
    for (const [id, p] of parsed) {
      if (!p.ok) continue;
      const f = compile(p.expr, 'x', params);
      const df = p.dExpr ? restrictToDomain(compile(p.dExpr, 'x', params), f) : null;
      out.set(id, { f, df });
    }
    return out;
  }, [parsed, params]);

  const usedParams = useMemo(() => {
    const s = new Set<string>();
    for (const e of entries) {
      const p = parsed.get(e.id);
      if (e.visible && p?.ok) freeSymbols(p.expr, s);
    }
    return PARAMS.filter((p) => s.has(p));
  }, [parsed, entries]);

  const selected = entries.find((e) => e.id === active);
  const activeFn = selected?.visible ? compiled.get(active) : undefined;
  const activeParsed = parsed.get(active);
  const y0 = activeFn ? activeFn.f(x0) : NaN;
  const slope = activeFn?.df && Number.isFinite(y0) ? activeFn.df(x0) : NaN;
  const y1 = activeFn ? activeFn.f(x0 + h) : NaN;
  const secantSlope = (y1 - y0) / h;
  const pointView = includePoint(view, x0, y0);
  const secantDefined = show.secant && Number.isFinite(y0) && Number.isFinite(y1);
  const expandedView = secantDefined ? includePoint(pointView, x0 + h, y1) : pointView;
  const activeIndex = entries.findIndex((e) => e.id === active);
  const activeColor = SERIES[Math.max(0, activeIndex) % SERIES.length]!;

  const taylor = useTaylor(show.taylor && activeFn && activeParsed?.ok ? activeParsed.expr : null, x0, order, params);

  const region = useRegion(show.integral && activeFn ? activeFn.f : null, bounds);

  const zoom = (factor: number): void => setView((v) => zoomAt(v, v.xMin + (v.xMax - v.xMin) / 2, v.yMin + (v.yMax - v.yMin) / 2, factor));
  const toggle = (k: keyof typeof show) => (e: React.ChangeEvent<HTMLInputElement>) => setShow((s) => ({ ...s, [k]: e.target.checked }));
  const update = (id: number, patch: Partial<Pick<Entry, 'latex' | 'visible'>>): void =>
    setEntries((es) => es.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  return (
    <div className="page @container">
      <h1 className="page-title">Udforsk</h1>
      <p className="mt-2 max-w-[75ch] text-sm leading-relaxed text-ink-muted">
        Træk i punktet for at ændre hældningen, eller træk i grafpapiret for at flytte udsnittet.
      </p>
      <div className="mt-5 grid items-start gap-6 @2xl:grid-cols-[minmax(19rem,34%)_minmax(0,1fr)] @5xl:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="fns-h">
            <h2 id="fns-h" className="section-title">Funktioner</h2>
            <p className="mt-1 mb-3 text-sm text-ink-muted">Vælg en farvet streg for at undersøge funktionen. Brug a, b og c som parametre.</p>
            <ul className="mt-2 flex flex-col gap-2">
              {entries.map((e, i) => {
                const p = parsed.get(e.id);
                const color = SERIES[i % SERIES.length]!;
                const current = e.visible && e.id === active;
                return (
                  <li key={e.id} className={`rounded-lg border p-1.5 ${current ? 'border-line-strong bg-panel' : 'border-line'}`}>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActive(e.id);
                          if (!e.visible) update(e.id, { visible: true });
                        }}
                        aria-pressed={current}
                        aria-label={`Vælg funktion ${i + 1} til tangent og afledt`}
                        title="Vælg til tangent og afledt"
                        className="flex size-9 shrink-0 items-center justify-center rounded hover:bg-raised"
                      >
                        <span className={`block h-1 w-5 rounded-full ${current ? 'outline-2 outline-offset-2 outline-tangent' : ''} ${!e.visible ? 'opacity-30' : ''}`} style={{ background: color }} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <MathInput value={e.latex} onChange={(latex) => update(e.id, { latex })} focusOnMount={e.id > 2}
                          label={`Funktion ${i + 1}`} placeholder="x^2" errorId={p && !p.ok && p.message ? `function-error-${e.id}` : undefined} />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          update(e.id, { visible: !e.visible });
                          if (!e.visible && !selected?.visible) setActive(e.id);
                        }}
                        aria-label={e.visible ? `Skjul funktion ${i + 1}` : `Vis funktion ${i + 1}`}
                        className="grid size-9 shrink-0 place-items-center rounded text-ink-muted hover:bg-raised hover:text-ink"
                      >
                        <Icon name={e.visible ? 'eye' : 'eyeOff'} size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const remaining = entries.filter((x) => x.id !== e.id);
                          setEntries(remaining);
                          if (active === e.id) setActive(remaining.find((x) => x.visible)?.id ?? remaining[0]?.id ?? 0);
                        }}
                        aria-label={`Fjern funktion ${i + 1}`}
                        className="grid size-9 shrink-0 place-items-center rounded text-ink-muted hover:bg-raised hover:text-bad"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                    {p && !p.ok && p.message && <p id={`function-error-${e.id}`} className="mt-1 px-2 text-sm text-warn">{p.message}</p>}
                  </li>
                );
              })}
            </ul>
            <Button
              variant="ghost"
              icon="plus"
              className="mt-1"
              disabled={entries.length >= MAX_FUNCTIONS}
              onClick={() => {
                setEntries((es) => [...es, { id: nextId, latex: '', visible: true }]);
                setActive(nextId);
                setNextId((n) => n + 1);
              }}
            >
              Tilføj funktion
            </Button>
          </section>

          {usedParams.length > 0 && (
            <section aria-labelledby="params-h">
              <h2 id="params-h" className="font-medium">
                Parametre
              </h2>
              <div className="mt-2 flex flex-col gap-2">
                {usedParams.map((p) => (
                  <label key={p} className="grid grid-cols-[1.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-sm">
                    <Tex latex={p} />
                    <input type="range" min={-5} max={5} step={0.1} value={params[p]} className="h-7 w-full min-w-0" onChange={(e) => setParams((s) => ({ ...s, [p]: Number(e.target.value) }))} aria-label={`Parameter ${p}`} />
                    <span className="text-right tabular-nums">{formatNumber(params[p])}</span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {activeFn && (
            <section aria-labelledby="point-h">
              <h2 id="point-h" className="font-medium">Punkt på funktion {activeIndex + 1}</h2>
              <div className="mt-3 grid grid-cols-2 items-start gap-3">
                <NumberField name="Førstekoordinat x₀" label={<Tex latex="x_0" />} value={x0} onChange={setX0} color="var(--mf-tangent)" />
                {show.secant && (
                  <NumberField name="Tilvækst h" label={<Tex latex="h" />} value={h} onChange={setH} nonzero color="var(--mf-delta)"
                    validate={(v) => x0 + v === x0 || !Number.isFinite(x0 + v) ? 'Vælg en tilvækst, der ændrer x₀.' : undefined} />
                )}
              </div>
            </section>
          )}
          {region && (
            <section aria-labelledby="bounds-h">
              <h2 id="bounds-h" className="font-medium">Grænser for integralet</h2>
              <div className="mt-3 grid grid-cols-2 items-start gap-3">
                <NumberField name="Nedre grænse x₁" label={<Tex latex="x_1" />} value={bounds.from} onChange={(from) => setBounds({ ...bounds, from })}
                  validate={(v) => v >= bounds.to ? 'Vælg et tal under x₂.' : undefined} />
                <NumberField name="Øvre grænse x₂" label={<Tex latex="x_2" />} value={bounds.to} onChange={(to) => setBounds({ ...bounds, to })}
                  validate={(v) => v <= bounds.from ? 'Vælg et tal over x₁.' : undefined} />
              </div>
            </section>
          )}
          <AxisControls view={view} onChange={setView} />
        </div>

        <div className="order-first min-w-0 @2xl:order-none @2xl:self-start [@media(min-height:48rem)]:@2xl:sticky [@media(min-height:48rem)]:@2xl:top-5">
          <Plot view={view} onViewChange={setView} onFrameChange={setFrame} maxHeight={480} label="Graf over de valgte funktioner">
            {entries.map((e, i) => {
              const c = compiled.get(e.id);
              if (!c || !e.visible) return null;
              return <Curve key={e.id} fn={c.f} color={SERIES[i % SERIES.length]!} width={e.id === active ? 2.25 : 1.75} />;
            })}
            {activeFn && show.derivative && activeFn.df && <Curve fn={activeFn.df} color="var(--mf-deriv)" dash="7 5" width={1.75} />}
            {secantDefined && (
              <>
                <InfiniteLine x0={x0} y0={y0} slope={secantSlope} color="var(--mf-secant)" />
                <Segment a={[x0, y0]} b={[x0 + h, y0]} color="var(--mf-delta)" width={2} />
                <Segment a={[x0 + h, y0]} b={[x0 + h, y1]} color="var(--mf-delta)" width={2} dash="4 3" />
                <XHandle x={x0 + h} y={y1} onChange={(x) => setH(Number((x - x0).toPrecision(8)) || (h > 0 ? -0.001 : 0.001))} color="var(--mf-secant)" label="Sekantens andet punkt" />
              </>
            )}
            {activeFn && show.tangent && Number.isFinite(slope) && <InfiniteLine x0={x0} y0={y0} slope={slope} color="var(--mf-tangent)" />}
            {taylor && <Curve fn={taylor.fn} color="var(--mf-delta)" width={2} />}
            {activeFn && show.derivative && Number.isFinite(slope) && <Dot x={x0} y={slope} color="var(--mf-deriv)" />}
            {activeFn && region && <IntegralOverlay f={activeFn.f} region={region} bounds={bounds} onChange={setBounds} color={activeColor} />}
            {activeFn && <XHandle x={x0} y={y0} onChange={(x) => setX0(Number(x.toPrecision(10)))} color={show.tangent ? 'var(--mf-tangent)' : activeColor} label="Punktet x₀ på den valgte funktion" />}
          </Plot>
          <div className="mt-2 flex flex-wrap items-center gap-1" role="group" aria-label="Grafudsnit">
            <Button className="min-w-10 px-2" onClick={() => zoom(0.8)} aria-label="Zoom ind">+</Button>
            <Button className="min-w-10 px-2" onClick={() => zoom(1.25)} aria-label="Zoom ud">−</Button>
            <Button variant="ghost" disabled={!frame} onClick={() => frame && setView((v) => equalAspect(v, frame))} title="Samme enhed på akserne" aria-label="Samme enhed på akserne">
              1 ∶ 1
            </Button>
            <Button className="ms-auto" variant="ghost" icon="refresh" onClick={() => setView(DEFAULT_VIEW)}>Nulstil udsnit</Button>
          </div>
          {expandedView !== view && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-panel px-3 py-2 text-sm text-ink-muted">
              <span>{secantDefined ? 'Sekanten har et punkt uden for udsnittet.' : 'Punktet ligger uden for udsnittet.'}</span>
              <Button onClick={() => setView(expandedView)}>Vis {secantDefined ? 'begge punkter' : 'punktet'}</Button>
            </div>
          )}
          <div className="mt-3 border-t border-line pt-3">
            {!parser ? <ParserStatus failed={failed} retry={retry} /> : !activeFn ? (
              <p role="status" className="text-sm text-ink-muted">
                {!selected ? 'Tilføj en funktion for at tegne en graf.'
                  : !selected.visible ? `Funktion ${activeIndex + 1} er skjult. Vis den, eller vælg en anden funktion.`
                  : `Skriv et gyldigt udtryk i funktion ${activeIndex + 1} for at se grafen.`}
              </p>
            ) : (
              <>
                <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <legend className="sr-only">Vis på grafen for funktion {activeIndex + 1}</legend>
                  <span className="flex items-center gap-2 font-medium">
                    <span className="h-0.5 w-4 rounded-full" style={{ background: activeColor }} />
                    Funktion {activeIndex + 1}
                  </span>
                  <label className="flex min-h-8 items-center gap-2 text-deriv">
                    <input type="checkbox" checked={show.derivative} onChange={toggle('derivative')} disabled={!activeFn.df} className="size-4 accent-[var(--mf-deriv)]" />
                    Afledt funktion f′
                  </label>
                  <label className="flex min-h-8 items-center gap-2 text-tangent">
                    <input type="checkbox" checked={show.tangent} onChange={toggle('tangent')} disabled={!activeFn.df} className="size-4 accent-[var(--mf-tangent)]" />
                    Tangent
                  </label>
                  <label className="flex min-h-8 items-center gap-2 text-secant">
                    <input type="checkbox" checked={show.secant} onChange={toggle('secant')} className="size-4 accent-[var(--mf-secant)]" />
                    Sekant
                  </label>
                  <label className="flex min-h-8 items-center gap-2 text-delta">
                    <input type="checkbox" checked={show.taylor} onChange={toggle('taylor')} className="size-4 accent-[var(--mf-delta)]" />
                    Taylorpolynomium
                  </label>
                  <label className="flex min-h-8 items-center gap-2">
                    <input type="checkbox" checked={show.integral} onChange={toggle('integral')} className="size-4 accent-[var(--mf-ink)]" />
                    Integral
                  </label>
                </fieldset>
                {show.taylor && (
                  <div className="mt-2 max-w-sm text-sm">
                    <SliderField label={<>Orden <Tex latex="n" /></>} name="Taylorpolynomiets orden" value={order} onChange={setOrder} min={0} max={MAX_ORDER} step={1} color="var(--mf-delta)" />
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 rounded-lg bg-panel px-4 py-3 text-sm">
                  <Tex latex={`f(${texNumber(x0, 6)}) ${texRelation(y0)} ${texNumber(y0)}`} />
                  {!activeFn.df && <span className="text-warn">Den afledte kan ikke beregnes her.</span>}
                  {activeFn.df && (show.derivative || show.tangent) && (
                    <Tex className="text-deriv" latex={`f'(${texNumber(x0, 6)}) ${texRelation(slope)} ${texNumber(slope)}`} />
                  )}
                  {show.derivative && activeParsed?.ok && activeParsed.dExpr && (
                    <div className="max-w-full overflow-x-auto text-deriv">
                      <Tex latex={`f'(x) = ${toLatex(activeParsed.dExpr, { decimalSeparator: ',' })}`} />
                    </div>
                  )}
                  {show.tangent && Number.isFinite(slope) && (
                    <Tex className="text-tangent" latex={texLine(slope, y0 - slope * x0)} />
                  )}
                  {show.taylor && (
                    <div className="max-w-full overflow-x-auto text-delta">
                      {taylor ? <Tex latex={`T_{${order}}(x) ${texPolynomial(taylor.coefficients, x0)}`} /> : <span className="text-warn">Funktionen har ikke noget Taylorpolynomium her.</span>}
                    </div>
                  )}
                  {region && (region.converged ? (
                    <span className="flex flex-wrap items-baseline gap-x-4">
                      <Tex latex={`\\int_{${texNumber(bounds.from)}}^{${texNumber(bounds.to)}} f(x)\\,\\mathrm{d}x \\approx ${texNumber(region.above - region.below, 6)}`} />
                      {region.above > 0 && region.below > 0 && <span className="text-ink-muted">Areal <Tex latex={`\\approx ${texNumber(region.above + region.below, 6)}`} /></span>}
                    </span>
                  ) : <span className="text-warn">Integralet kan ikke beregnes mellem disse grænser.</span>)}
                  {show.secant && (
                    <Tex className="text-secant" latex={`\\frac{\\Delta y}{\\Delta x} ${texRelation(secantSlope, 6)} ${texNumber(secantSlope, 6)}`} />
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
