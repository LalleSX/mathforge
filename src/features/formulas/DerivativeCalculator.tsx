import { useMemo, useState } from 'react';
import { ParserStatus } from '@/components/ParserStatus.tsx';
import { Tex } from '@/components/Tex.tsx';
import { explainStep, L, RULE_SKILL } from '@/content/exercises/derivative-text.ts';
import { differentiate } from '@/engine/calculus/differentiate.ts';
import { useLatexParser } from '@/hooks/useLatexParser.ts';
import { Derivation, Examples, FunctionField } from './CalculatorParts.tsx';
import { readFunction } from './readExpression.ts';

const examples = [
  { title: 'Produkt', latex: 'x^2\\sin(x)' },
  { title: 'Kvotient', latex: '\\frac{x^2+1}{x-1}' },
  { title: 'Sammensat funktion', latex: '\\ln(1+x^2)' },
];

/** Show the derivation for the same expression that the learner can edit. */
export function DerivativeCalculator() {
  const { parser, failed, retry } = useLatexParser();
  const [latex, setLatex] = useState(examples[0]!.latex);
  const result = useMemo(() => {
    const f = parser && readFunction(parser, latex);
    if (!f?.expr) return f;
    try {
      return { step: differentiate(f.expr) };
    } catch {
      return { error: 'Udtrykket kan ikke differentieres her.' };
    }
  }, [parser, latex]);
  const step = result && 'step' in result ? result.step : null;
  const error = result && 'error' in result ? result.error : undefined;

  return (
    <div className="mt-6 max-w-[56rem]">
      <section aria-label="Differentiation" className="rounded-xl border border-line bg-panel p-4 sm:p-6">
        <FunctionField value={latex} onChange={setLatex} label="Funktion f(x) til differentiation" errorId={error ? 'calculator-error' : undefined} />
        <Examples examples={examples} onPick={(example) => setLatex(example.latex)} />
        <div aria-live="polite" className="mt-4 border-t border-line pt-4">
          {!parser ? <ParserStatus failed={failed} retry={retry} /> :
            error ? <p id="calculator-error" className="text-sm text-warn">{error}</p> :
              !step ? <p className="text-sm text-ink-muted">Skriv en funktion, eller vælg et eksempel.</p> : (
                <>
                  <h2 className="font-medium text-deriv">Afledt funktion</h2>
                  <Tex latex={`f'(x) = ${L(step.result)}`} className="text-lg text-deriv sm:text-xl" display />
                </>
              )}
        </div>
      </section>
      {step && <Derivation steps={[explainStep(step)]} skillId={RULE_SKILL[step.rule]} />}
    </div>
  );
}
