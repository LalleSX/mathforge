import { useMemo, useState } from 'react';
import { formatNumber } from '@/app/i18n.ts';
import { MathInput } from '@/components/MathInput.tsx';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { Area, Curve, Plot } from '@/components/plot/Plot.tsx';
import { RichText } from '@/components/RichText.tsx';
import { Tex } from '@/components/Tex.tsx';
import { L, W } from '@/content/exercises/derivative-text.ts';
import { explainIntegral, INT_RULE_SKILL, integrationCheck } from '@/content/exercises/integral-text.ts';
import { definiteIntegral, integrate } from '@/engine/calculus/integrate.ts';
import { compile, evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { quadrature } from '@/engine/numerics/quadrature.ts';
import { signedArea } from '@/engine/numerics/signedArea.ts';
import { viewOver } from '@/engine/visualization/viewport.ts';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import { texNumber, texRelation } from '@/lib/texNumber.ts';
import { Derivation, Examples, FunctionField } from './CalculatorParts.tsx';
import { readFunction, readNumber } from './readExpression.ts';

const examples = [
  { title: 'Led for led', f: '3x^2-\\frac{2}{x}', a: '1', b: '2' },
  { title: 'Substitution', f: 'x\\,\\mathrm{e}^{x^2}', a: '0', b: '1' },
  { title: 'Partiel integration', f: 'x\\cos(x)', a: '0', b: '\\pi' },
  { title: 'Kun numerisk', f: '\\mathrm{e}^{-x^2}', a: '0', b: '1' },
];
const LIMITS = [['a', 'Nedre grænse a'], ['b', 'Øvre grænse b']] as const;
const DIGITS = 6;

const integralTex = (f: Expr, limits = ''): string => `\\int${limits} ${W(f)}\\,\\mathrm{d}x`;

/** An antiderivative with its derivation and, between two limits, the definite integral. */
export function IntegralCalculator() {
  const { parser, failed, retry } = useLatexParser();
  const [input, setInput] = useState(examples[0]!);
  const f = useMemo(() => parser && readFunction(parser, input.f), [parser, input.f]);
  const a = useMemo(() => parser && readNumber(parser, input.a), [parser, input.a]);
  const b = useMemo(() => parser && readNumber(parser, input.b), [parser, input.b]);
  const integration = useMemo(() => (f?.expr ? integrate(f.expr) : null), [f]);

  return (
    <div className="mt-6 max-w-[56rem]">
      <section aria-label="Integration" className="rounded-xl border border-line bg-panel p-4 sm:p-6">
        <FunctionField value={input.f} onChange={(latex) => setInput((s) => ({ ...s, f: latex }))} label="Funktion f(x) til integration" errorId={f?.error ? 'calculator-error' : undefined} />
        <fieldset className="mt-4">
          <legend className="text-sm text-ink-muted">Grænser, hvis du vil have det bestemte integral</legend>
          <div className="mt-2 grid max-w-md grid-cols-2 gap-3">
            {LIMITS.map(([key, name]) => {
              const error = (key === 'a' ? a : b)?.error;
              return (
                <div key={key}>
                  <div className="flex items-center gap-2">
                    <Tex className="shrink-0" latex={`${key} =`} />
                    <div className="min-w-0 flex-1">
                      <MathInput value={input[key]} onChange={(latex) => setInput((s) => ({ ...s, [key]: latex }))} label={name} errorId={error ? `limit-${key}-error` : undefined} />
                    </div>
                  </div>
                  {error && <p id={`limit-${key}-error`} className="mt-1 text-sm text-warn">{error}</p>}
                </div>
              );
            })}
          </div>
        </fieldset>
        <Examples examples={examples} onPick={setInput} />
        <div aria-live="polite" className="mt-4 border-t border-line pt-4">
          {!parser ? <ParserStatus failed={failed} retry={retry} /> :
            !f ? <p className="text-sm text-ink-muted">Skriv en funktion, eller vælg et eksempel.</p> :
              f.error !== undefined ? <p id="calculator-error" className="text-sm text-warn">{f.error}</p> : (
                <>
                  <h2 className="font-medium text-tangent">Ubestemt integral</h2>
                  {integration ? (
                    <>
                      <div className="overflow-x-auto"><Tex latex={`${integralTex(f.expr)} = ${L(integration.result)} + C`} className="text-lg sm:text-xl" display /></div>
                      {!integration.proved && <p className="text-sm text-ink-muted">Integrationsprøven stemmer i alle de punkter, MathForge har afprøvet, men den er ikke bevist.</p>}
                    </>
                  ) : (
                    <RichText as="p" className="mt-1 max-w-[68ch] text-sm text-ink-muted" text={'MathForge kan ikke finde en stamfunktion. For nogle funktioner, f.eks. $\\mathrm{e}^{-x^2}$, kan den slet ikke skrives med de funktioner, du kender. Et bestemt integral kan stadig beregnes numerisk.'} />
                  )}
                  {a?.expr && b?.expr ? <Definite f={f.expr} a={a.expr} b={b.expr} /> :
                    (a?.expr || b?.expr) && <p className="mt-4 text-sm text-ink-muted">Skriv begge grænser for at få det bestemte integral.</p>}
                </>
              )}
        </div>
      </section>
      {integration && <Derivation steps={[explainIntegral(integration.step), integrationCheck(integration.step)]} skillId={INT_RULE_SKILL[integration.step.rule]} />}
    </div>
  );
}

/** The integral from a to b: exact when F(b) − F(a) gives it, and otherwise numerical. The region is drawn below. */
function Definite({ f, a, b }: { f: Expr; a: Expr; b: Expr }) {
  const { g, from, to, exact, numerical } = useMemo(() => {
    const g = compile(f);
    const [from, to] = [evaluate(a, {}), evaluate(b, {})];
    return { g, from, to, exact: definiteIntegral(f, a, b), numerical: quadrature(g, from, to) };
  }, [f, a, b]);
  const limits = `_{${L(a)}}^{${L(b)}}`;
  const left = integralTex(f, limits);
  if (!exact && !numerical.converged) {
    return (
      <Section>
        <p className="mt-1 max-w-[68ch] text-sm text-warn">MathForge kan ikke beregne integralet mellem disse grænser. Det kan skyldes, at funktionen ikke er defineret i hele intervallet, eller at arealet er uendeligt stort.</p>
      </Section>
    );
  }
  const value = exact ? evaluate(exact.value, {}) : numerical.value;
  const isWhole = exact?.value.kind === 'num' && Number.isInteger(value);
  return (
    <Section>
      <div className="overflow-x-auto">
        <Tex display className="text-lg" latex={exact
          ? `\\begin{aligned} &${left} \\\\ &\\quad = \\Bigl[\\,${L(exact.integration.result)}\\,\\Bigr]${limits} \\\\ &\\quad = ${L(exact.value)}${isWhole ? '' : ` ${texRelation(value, DIGITS)} ${texNumber(value, DIGITS)}`} \\end{aligned}`
          : `${left} \\approx ${texNumber(value, DIGITS)}`} />
      </div>
      {!exact && (
        <p className="max-w-[68ch] text-sm text-ink-muted">
          {!Number.isFinite(g(from) + g(to)) && 'Funktionen er ikke defineret i begge grænser, så integralet er uegentligt. '}Værdien er beregnet numerisk, så den er en tilnærmelse.
        </p>
      )}
      {from !== to && <Region f={g} from={Math.min(from, to)} to={Math.max(from, to)} />}
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h2 className="font-medium text-tangent">Bestemt integral</h2>
      {children}
    </div>
  );
}

/** The region between the graph and the x-axis, in the colours of the lesson figure. */
function Region({ f, from, to }: { f: (x: number) => number; from: number; to: number }) {
  const view = useMemo(() => viewOver([f], from, to), [f, from, to]);
  const { parts, above, below } = useMemo(() => signedArea(f, from, to), [f, from, to]);
  return (
    <div className="mt-3 max-w-xl">
      <Plot view={view} aspect={0.5} label={`Grafen for f med området mellem grafen og x-aksen fra ${formatNumber(from)} til ${formatNumber(to)}`}>
        {parts.map((p) => <Area key={p.a} f={f} from={p.a} to={p.b} color={p.sign > 0 ? 'var(--mf-tangent)' : 'var(--mf-secant)'} opacity={0.28} />)}
        <Curve fn={f} color="var(--mf-fn)" />
      </Plot>
      {below > 0 && (
        <p className="mt-2 text-sm text-ink-muted">
          {above > 0
            ? <>Området under x-aksen tæller negativt i integralet. Arealet af begge dele er <Tex latex={`${texRelation(above + below, DIGITS)} ${texNumber(above + below, DIGITS)}`} />.</>
            : 'Området ligger under x-aksen, så integralet er arealet med minus foran.'}
        </p>
      )}
    </div>
  );
}
