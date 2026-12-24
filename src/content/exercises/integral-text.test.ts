import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { derivative } from '@/engine/calculus/differentiate.ts';
import type { IntRuleId, IntStep } from '@/engine/calculus/integrate.ts';
import { integrate, intRulesUsed } from '@/engine/calculus/integrate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { mul, neg, sub, substitute } from '@/engine/expressions/expr.ts';
import { createLatexParser } from '@/engine/expressions/parseLatex.ts';
import { parseText } from '@/engine/expressions/text.ts';
import type { SolutionStep } from '@/engine/generation/types.ts';
import { isIdenticallyZero } from '@/engine/validation/normalForm.ts';
import { renders, richTextRenders } from '../latexChecks.ts';
import { explainIntegral, INT_RULE_FORMULA, INT_RULE_NAME, INT_RULE_SKILL, integrationCheck, intPartsHint, intRuleHint, intStructureHint } from './integral-text.ts';

const t = String.raw;
const parser = createLatexParser(new LatexSyntax());

const trace = (f: string): IntStep => integrate(parseText(f))!.step;
const flat = (s: SolutionStep): SolutionStep[] => [s, ...(s.children ?? []).flatMap(flat)];

function read(latex: string): Expr {
  const parsed = parser.parse(latex, { variables: ['x', 't', 's'] });
  if (!parsed.ok) throw new Error(`cannot read ${latex}`);
  return parsed.expr;
}

/** Integrals that between them use every rule. */
const integrands = [
  ...['7', 'x^5', '1/x', 'sqrt(x)', '1/x^3', '3x^2 - 4x + 5', '-2cos(x)', '5e^x - 2^x', 'sin(x) + tan(x)', '1/cos(x)^2'],
  ...['1/(1 + x^2)', '1/(4x^2 + 9)', '1/sqrt(9 - x^2)', 'e^(-x)', '(3x - 1)^4', '2/(2x + 1)', 'sin(1 - 2x)'],
  ...['x e^(x^2)', 'x/(x^2 - 1)', 'cos(x) sin(x)^3', 'sin(x)^3', 'x sqrt(x + 1)', '1/(x ln(x))', '1/(1 + sqrt(x))'],
  ...['ln(x)', 'x^2 ln(x)', 'x ln(x + 1)', 'x^2 e^x', '(2x + 3) cos(x/2)', 'arctan(x)', 'e^x sin(x)', 'e^(2x) cos(3x)'],
  ...['sin(x)^2', 'sin(x)^2 cos(x)^2', 'x sqrt(x)', '(x + 1)^2/x', 'x^3/(x^2 + 1)', '(2x + 3)/(x^2 - x - 2)', 'x/(x + 1)^2', '1/(x^2 + 2x + 5)', '1/sqrt(3 + 2x - x^2)'],
];

/** Every step of a trace with the variable it is written in. */
const withVariable = (step: IntStep, variable = 'x'): Array<[IntStep, string]> => {
  const { t: name } = step.parts;
  return [[step, variable], ...step.children.flatMap((c) => withVariable(c, name?.kind === 'sym' ? name.name : variable))];
};

/** One side of a printed equation, differentiated with respect to `variable`: ∫ h(t) dt has the derivative h(g(x))·g'(x). */
function slope(side: string, { parts: { t: name, inner } }: IntStep, variable: string): Expr {
  const d = (e: Expr): Expr => derivative(e, { variable });
  const readBack = (latex: string): Expr => (name?.kind === 'sym' ? substitute(read(latex), name.name, inner!) : read(latex));
  const [, before = '', integrand, dx] = /^(.*?)\\int (.*)\\,\\mathrm\{d\}(\w)$/.exec(side) ?? [];
  if (!integrand) return d(readBack(side));
  const f = dx === variable ? readBack(integrand) : mul(readBack(integrand), d(inner!));
  if (before === '' || before === '-') return before ? neg(f) : f;
  if (before.endsWith(' - ')) return sub(d(readBack(before.slice(0, -3))), f);
  return mul(read(before.replace(/\\cdot $/, '')), f);
}

describe('explanations of integrals', () => {
  it('has examples of every rule', () => {
    const used = integrands.reduce((rules, f) => intRulesUsed(trace(f), rules), new Set<IntRuleId>());
    expect(used).toEqual(new Set(Object.keys(INT_RULE_NAME)));
  });

  it('has formulas and names that render', () => {
    Object.values(INT_RULE_FORMULA).forEach(renders);
    richTextRenders(Object.values(INT_RULE_NAME));
    expect(new Set(Object.values(INT_RULE_SKILL))).toEqual(new Set(['int.antiderivative', 'int.substitution', 'int.parts']));
  });

  it.each(integrands)('%s renders', (f) => {
    const step = trace(f);
    const explained = [explainIntegral(step), integrationCheck(step)].flatMap(flat);
    richTextRenders([intStructureHint(step), intRuleHint(step), intPartsHint(step) ?? '', ...explained.flatMap((s) => [s.title, s.text ?? ''])]);
    explained.forEach((s) => renders(s.latex!));
  });

  // The trace is checked with the engine. This is about what is printed.
  it.each(integrands)('%s: all sides of an equation have the integrand as their derivative', (f) => {
    for (const [step, variable] of withVariable(trace(f))) {
      const sides = explainIntegral(step, variable).latex!.split(' = ').filter((side) => side !== 'I');
      expect(sides.length).toBeGreaterThan(1);
      for (const side of sides) expect(isIdenticallyZero(sub(slope(side, step, variable), step.expr), [variable]).status, side).toBe('zero');
    }
    const [, ...checked] = integrationCheck(trace(f)).latex!.split(' = ');
    for (const side of checked) expect(isIdenticallyZero(sub(read(side), parseText(f))).status, side).toBe('zero');
  });
});

describe('wording', () => {
  it('substitution', () => {
    const step = trace('x e^(x^2)');
    expect(intStructureHint(step)).toBe('Integralet bliver lettere med en ny variabel. Prøv med $t = x^{2}$.');
    expect(intPartsHint(step)).toBe(t`Med $t = x^{2}$ er $\mathrm{d}t = 2x\,\mathrm{d}x$, og integralet bliver $\int \frac{1}{2}\mathrm{e}^{t}\,\mathrm{d}t$.`);
    const { title, text, latex, children } = explainIntegral(step);
    expect(title).toBe('Integration ved substitution');
    expect(text).toBe(t`Sæt $t = x^{2}$. Så er $\frac{\mathrm{d}t}{\mathrm{d}x} = 2x$, og dermed $\mathrm{d}t = 2x\,\mathrm{d}x$.`);
    expect(latex).toBe(t`\int x\mathrm{e}^{x^{2}}\,\mathrm{d}x = \int \frac{1}{2}\mathrm{e}^{x^{2}}\cdot 2x\,\mathrm{d}x = \int \frac{1}{2}\mathrm{e}^{t}\,\mathrm{d}t = \frac{1}{2}\mathrm{e}^{t} = \frac{1}{2}\mathrm{e}^{x^{2}}`);
    expect(children!.map((c) => c.title)).toEqual([t`Konstanten $\frac{1}{2}$ sættes uden for integralet`]);
  });

  it('a linear inner function', () => {
    const { text, latex } = explainIntegral(trace('e^(3x)'));
    expect(text).toBe(t`Den indre funktion $t = 3x$ har den konstante afledte $3$, og $\int \mathrm{e}^{t}\,\mathrm{d}t = \mathrm{e}^{t}$. Divider derfor med $3$.`);
    expect(latex).toBe(t`\int \mathrm{e}^{3x}\,\mathrm{d}x = \frac{1}{3}\mathrm{e}^{3x}`);
  });

  it('integration by parts', () => {
    const { text, latex } = explainIntegral(trace('x cos(x)'));
    expect(text).toBe(t`Vælg $u(x) = x$ og $v'(x) = \cos(x)$. Så er $u'(x) = 1$ og $v(x) = \sin(x)$.`);
    expect(latex).toBe(t`\int x\cos(x)\,\mathrm{d}x = x\cdot \sin(x) - \int \sin(x)\,\mathrm{d}x = x\cdot \sin(x) - \left(-\cos(x)\right) = x\sin(x) + \cos(x)`);
    expect(intStructureHint(trace('ln(x)'))).toBe(t`Skriv integranden som $\ln(x)\cdot 1$, og brug partiel integration.`);
  });

  it('two integrations by parts that lead back to the integral itself', () => {
    const { latex, children } = explainIntegral(trace('e^x sin(x)'));
    expect(latex).toBe(t`I = \int \mathrm{e}^{x}\sin(x)\,\mathrm{d}x = \frac{\mathrm{e}^{x}(\sin(x) - \cos(x))}{2}`);
    expect(children!.map((c) => c.latex)).toEqual([
      t`I = \sin(x)\cdot \mathrm{e}^{x} - \int \cos(x)\mathrm{e}^{x}\,\mathrm{d}x`,
      t`\int \cos(x)\mathrm{e}^{x}\,\mathrm{d}x = \cos(x)\cdot \mathrm{e}^{x} - \int \left(-\sin(x)\mathrm{e}^{x}\right)\,\mathrm{d}x = \cos(x)\cdot \mathrm{e}^{x} + I`,
      t`I = \mathrm{e}^{x}\sin(x) - \mathrm{e}^{x}\cos(x) - I \quad\Leftrightarrow\quad 2 I = \mathrm{e}^{x}\sin(x) - \mathrm{e}^{x}\cos(x) \quad\Leftrightarrow\quad I = \frac{\mathrm{e}^{x}(\sin(x) - \cos(x))}{2}`,
    ]);
  });

  it('sums and roots', () => {
    expect(intPartsHint(trace('x^2 + 3x - 5'))).toBe(t`Leddene har stamfunktionerne $\frac{1}{3}x^{3}$, $\frac{3}{2}x^{2}$ og $-5x$.`);
    expect(intPartsHint(trace('sqrt(x)'))).toBe(t`Skriv $\sqrt{x} = x^{\frac{1}{2}}$.`);
    expect(intRuleHint(trace('(x + 1)^2/x'))).toBe('Skriv integranden som en sum af led, der kan integreres hver for sig.');
  });

  it('the check by differentiation', () => {
    expect(integrationCheck(trace('ln(x)')).latex).toBe(t`\left(x\ln(x) - x\right)' = \ln(x)`);
    expect(integrationCheck(trace('x e^x')).latex).toBe(t`\left((x - 1)\mathrm{e}^{x}\right)' = \mathrm{e}^{x} + (x - 1)\mathrm{e}^{x} = x\mathrm{e}^{x}`);
    expect(integrationCheck(trace('cos(x) sin(x)^3')).latex).toBe(t`\left(\frac{1}{4}\sin^{4}(x)\right)' = \cos(x)\sin^{3}(x)`);
  });
});
