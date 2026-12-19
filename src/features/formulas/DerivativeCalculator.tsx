import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/Button.tsx';
import { Icon } from '@/components/Icon.tsx';
import type { MathInputHandle } from '@/components/MathInput.tsx';
import { MathInput } from '@/components/MathInput.tsx';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { Tex } from '@/components/Tex.tsx';
import { skillById } from '@/content/index.ts';
import { explainStep, L, RULE_SKILL } from '@/content/exercises/derivative-text.ts';
import { differentiate } from '@/engine/calculus/differentiate.ts';
import { hasNonFiniteConstant } from '@/engine/expressions/evaluate.ts';
import { practiceHref } from '@/features/practice/links.ts';
import { SolutionSteps } from '@/features/practice/SolutionSteps.tsx';
import { useLatexParser } from '@/hooks/useLatexParser.ts';

const examples = [
  { title: 'Produkt', latex: 'x^2\\sin(x)' },
  { title: 'Kvotient', latex: '\\frac{x^2+1}{x-1}' },
  { title: 'Sammensat funktion', latex: '\\ln(1+x^2)' },
];

/** Show the derivation for the same expression that the learner can edit. */
export function DerivativeCalculator() {
  const { parser, failed, retry } = useLatexParser();
  const [latex, setLatex] = useState(examples[0]!.latex);
  const input = useRef<MathInputHandle>(null);
  const result = useMemo(() => {
    if (!parser) return null;
    const r = parser.parse(latex, ['x']);
    if (!r.ok) {
      if (r.error === 'empty') return null;
      if (r.error === 'unknown-symbol') return { error: `Brug kun x som variabel. Symbolet „${r.detail}“ er ukendt.` };
      if (r.error === 'unsupported-function') return { error: `Funktionen „${r.detail}“ understøttes ikke.` };
      return { error: 'Udtrykket kunne ikke læses. Tjek parenteser, brøker og operatorer.' };
    }
    try {
      if (hasNonFiniteConstant(r.expr)) return { error: 'En konstant i udtrykket kan ikke beregnes som et endeligt reelt tal.' };
      const step = differentiate(r.expr);
      const skill = RULE_SKILL[step.rule];
      return { df: L(step.result), solution: explainStep(step), skill: skill ? skillById.get(skill) : undefined };
    } catch {
      return { error: 'Udtrykket kan ikke differentieres her.' };
    }
  }, [parser, latex]);

  return (
    <div className="mt-6 max-w-[56rem]">
      <section aria-label="Differentiation" className="rounded-xl border border-line bg-panel p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="font-medium">Funktion</h2>
          <Button className="ms-auto" variant="ghost" icon="cross" disabled={!latex} onClick={() => {
            input.current?.clear();
            input.current?.focus();
          }}>Ryd felt</Button>
        </div>
        <div className="flex items-center gap-3">
          <Tex className="shrink-0 text-lg" latex="f(x) =" />
          <div className="min-w-0 flex-1">
            <MathInput ref={input} value={latex} onChange={setLatex} label="Funktion f(x) til differentiation"
              errorId={result?.error ? 'calculator-error' : undefined} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="text-ink-muted">Prøv et eksempel</span>
          {examples.map((example) => (
            <button type="button" key={example.title} className="min-h-8 text-tangent underline-offset-4 hover:underline"
              onClick={() => setLatex(example.latex)}>
              {example.title}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="mt-4 border-t border-line pt-4">
          {!parser ? <ParserStatus failed={failed} retry={retry} /> :
            !result ? <p className="text-sm text-ink-muted">Skriv en funktion, eller vælg et eksempel.</p> :
              result.error ? <p id="calculator-error" className="text-sm text-warn">{result.error}</p> : (
                <>
                  <h2 className="font-medium text-deriv">Afledt funktion</h2>
                  <Tex latex={`f'(x) = ${result.df}`} className="text-lg text-deriv sm:text-xl" display />
                </>
              )}
        </div>
      </section>
      {result?.solution && (
        <section aria-labelledby="steps-h" className="mt-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 id="steps-h" className="section-title">Regler og mellemregninger</h2>
            {result.skill && (
              <a className="inline-flex items-center gap-1.5 text-sm text-tangent hover:underline" href={practiceHref(result.skill.id)}>
                Øv {result.skill.title.toLocaleLowerCase('da-DK')} <Icon name="arrow" size={16} />
              </a>
            )}
          </div>
          <SolutionSteps steps={[result.solution]} />
        </section>
      )}
    </div>
  );
}
