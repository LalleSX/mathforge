/**
 * Danish explanations of differentiation steps. Turns the engine's
 * language-neutral derivation trace into solution steps and hints.
 */
import type { DiffStep, RuleId } from '@/engine/calculus/differentiate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { pow, num } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import type { RichText, SolutionStep } from '@/engine/generation/types.ts';

export const L = (e: Expr): string => toLatex(e, { decimalSeparator: ',' });

/** Parenthesise for `(…)'` notation. */
const P = (e: Expr): string => (e.kind === 'sym' ? L(e) : `\\left(${L(e)}\\right)`);

/** Parenthesise a factor only when it is a sum or starts with a minus sign. */
export const W = (e: Expr): string => {
  const s = L(e);
  return e.kind === 'add' || s.startsWith('-') ? `\\left(${s}\\right)` : s;
};

/** Join equal-sign chains, skipping repeated members. */
export const chainEq = (...parts: string[]): string => parts.filter((p, i) => i === 0 || p !== parts[i - 1]).join(' = ');

export const RULE_NAME: Record<RuleId, string> = {
  constant: 'Konstant',
  variable: 'Identiteten',
  constantMultiple: 'Konstant faktor',
  sum: 'Sum og differens',
  power: 'Potensreglen',
  product: 'Produktreglen',
  quotient: 'Kvotientreglen',
  chain: 'Kædereglen',
  exp: 'Eksponentialfunktionen',
  expBase: 'Eksponentialfunktion med grundtal $a$',
  ln: 'Den naturlige logaritme',
  log10: 'Titalslogaritmen',
  sin: 'Sinus',
  cos: 'Cosinus',
  tan: 'Tangens',
  sqrt: 'Kvadratroden',
  abs: 'Numerisk værdi',
  arcsin: 'Arcsinus',
  arccos: 'Arccosinus',
  arctan: 'Arctangens',
  generalPower: 'Omskrivning til eksponentialfunktion',
};

/** The rule as a formula, in LaTeX. */
export const RULE_FORMULA: Partial<Record<RuleId, string>> = {
  constant: "(k)' = 0",
  variable: "(x)' = 1",
  constantMultiple: "(k\\cdot f)' = k\\cdot f'",
  sum: "(f \\pm g)' = f' \\pm g'",
  power: "(x^n)' = n\\,x^{n-1}",
  product: "(u\\cdot v)' = u'\\cdot v + u\\cdot v'",
  quotient: "\\left(\\frac{u}{v}\\right)' = \\frac{u'\\cdot v - u\\cdot v'}{v^2}",
  chain: "\\bigl(f(g(x))\\bigr)' = f'(g(x))\\cdot g'(x)",
  exp: "(\\mathrm{e}^x)' = \\mathrm{e}^x",
  expBase: "(a^x)' = a^x\\ln(a)",
  ln: "(\\ln x)' = \\frac{1}{x}",
  log10: "(\\log x)' = \\frac{1}{x\\ln(10)}",
  sin: "(\\sin x)' = \\cos x",
  cos: "(\\cos x)' = -\\sin x",
  tan: "(\\tan x)' = 1 + \\tan^2 x = \\frac{1}{\\cos^2 x}",
  sqrt: "(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}",
  abs: "(|x|)' = \\frac{x}{|x|},\\ x \\neq 0",
  arcsin: "(\\arcsin x)' = \\frac{1}{\\sqrt{1-x^2}}",
  arccos: "(\\arccos x)' = -\\frac{1}{\\sqrt{1-x^2}}",
  arctan: "(\\arctan x)' = \\frac{1}{1+x^2}",
};

/** Skill practised by each rule. */
export const RULE_SKILL: Partial<Record<RuleId, string>> = {
  constantMultiple: 'diff.linearity',
  sum: 'diff.linearity',
  power: 'diff.power',
  sqrt: 'diff.power',
  product: 'diff.product',
  quotient: 'diff.quotient',
  chain: 'diff.chain',
  generalPower: 'diff.chain',
  exp: 'diff.elementary',
  expBase: 'diff.elementary',
  ln: 'diff.elementary',
  log10: 'diff.elementary',
  sin: 'diff.elementary',
  cos: 'diff.elementary',
  tan: 'diff.elementary',
  abs: 'diff.elementary',
  arcsin: 'diff.elementary',
  arccos: 'diff.elementary',
  arctan: 'diff.elementary',
};

export const MISTAKE_TEXT: Record<string, RichText> = {
  differenceNoDivision: 'Du har fundet ændringen i funktionsværdien. Dividér den med tilvæksten $h$ for at få sekantens hældning.',
  differenceReversed: 'Tjek fortegnet. Når nævneren er $h$, skal tælleren være $f(x_0+h)-f(x_0)$.',
  productOfDerivatives:
    "Det ligner $(u\\cdot v)' = u'\\cdot v'$. Den afledte af et produkt er ikke produktet af de afledte: brug produktreglen $(u\\cdot v)' = u'v + uv'$.",
  chainMissingInner:
    'Det ligner, at den indre funktions afledte mangler. Ved en sammensat funktion skal den ydre funktions afledte ganges med den indre funktions afledte.',
  lnNoChain: "Det ligner $(\\ln g(x))' = \\frac{1}{g(x)}$. Husk faktoren $g'(x)$: $(\\ln g(x))' = \\frac{g'(x)}{g(x)}$.",
  quotientSignSwap: "Tælleren har byttet fortegn. Kvotientreglen er $\\frac{u'v - uv'}{v^2}$ – rækkefølgen i tælleren er afgørende.",
  quotientMissingSquare: 'Nævneren i kvotientreglen er $v^2$, ikke $v$.',
  powerNoDecrement: "Eksponenten skal sænkes med 1: $(x^n)' = n\\,x^{n-1}$.",
  trigSign: "Fortegnsfejl: $(\\cos x)' = -\\sin x$, mens $(\\sin x)' = \\cos x$.",
  expPowerRule: "Potensreglen gælder ikke for $\\mathrm{e}^x$: eksponenten er variabel. $(\\mathrm{e}^x)' = \\mathrm{e}^x$.",
  constantTermKept: 'Et konstant led har den afledte $0$ og forsvinder ved differentiation.',
  valueOfFunction: "Det er funktionsværdien $f(x_0)$. Opgaven spørger efter hældningen $f'(x_0)$.",
  tangentNoShift: "Hældningen ganges med $(x - x_0)$, ikke med $x$: $y = f'(x_0)(x - x_0) + f(x_0)$.",
  tangentMissingValue: "Tangenten skal gå gennem punktet $(x_0, f(x_0))$: husk leddet $+f(x_0)$.",
  tangentUsesDerivativeFunction: "Hældningen er tallet $f'(x_0)$, ikke funktionen $f'(x)$ – tangenten er en ret linje.",
};

function trivial(step: DiffStep): boolean {
  return step.rule === 'constant' || step.rule === 'variable';
}

/** Short description of the outermost structure of f, for the first hint. */
export function structureHint(step: DiffStep): RichText {
  switch (step.rule) {
    case 'sum':
      return 'Funktionen er en sum af led. Differentiér hvert led for sig.';
    case 'constantMultiple':
      return `Funktionen er en konstant $${L(step.parts.c!)}$ gange $${L(step.parts.f!)}$. Konstanten kan sættes uden for differentiationen.`;
    case 'product':
      return `Funktionen er et produkt $u\\cdot v$ med $u(x) = ${L(step.parts.u!)}$ og $v(x) = ${L(step.parts.v!)}$.`;
    case 'quotient':
      return `Funktionen er en brøk $\\frac{u}{v}$ med $u(x) = ${L(step.parts.u!)}$ og $v(x) = ${L(step.parts.v!)}$.`;
    case 'chain':
      return `Funktionen er sammensat. Den indre funktion er $g(x) = ${L(step.parts.inner!)}$.`;
    case 'generalPower':
      return 'Både grundtal og eksponent afhænger af $x$. Omskriv til $\\mathrm{e}^{\\ldots}$.';
    default:
      return `Brug reglen for ${RULE_NAME[step.rule].toLowerCase()}.`;
  }
}

/** Second hint: the rule that applies at the top level. */
export function ruleHint(step: DiffStep): RichText {
  const inner = step.rule === 'constantMultiple' ? step.children[0] : step;
  const rule = inner && !trivial(inner) ? inner.rule : step.rule;
  const formula = RULE_FORMULA[rule];
  return formula ? `${RULE_NAME[rule]}: $${formula}$` : RULE_NAME[rule];
}

/** Third hint: the derivatives of the parts. */
export function partsHint(step: DiffStep): RichText | null {
  const s = step.rule === 'constantMultiple' ? step.children[0]! : step;
  switch (s.rule) {
    case 'product':
    case 'quotient':
      return `$u'(x) = ${L(s.derivatives.u!)}$ og $v'(x) = ${L(s.derivatives.v!)}$.`;
    case 'chain':
      return `Den ydre funktions afledte i $g(x)$ er $${L(s.derivatives.outer!)}$, og $g'(x) = ${L(s.derivatives.inner!)}$.`;
    case 'sum':
      return `Leddenes afledte er ${s.children
        .filter((c) => c.rule !== 'constant')
        .map((c) => `$${L(c.result)}$`)
        .join(', ')}; konstante led giver $0$.`;
    default:
      return null;
  }
}

/** Turn a derivation trace into solution steps (Danish). */
export function explainStep(step: DiffStep): SolutionStep {
  const f = step.expr;
  const result = L(step.result);
  switch (step.rule) {
    case 'sum': {
      const children = step.children.filter((c) => !trivial(c) || c.rule === 'variable');
      return {
        title: 'Differentiér ledvis',
        text: step.children.some((c) => c.rule === 'constant') ? 'Konstante led har den afledte $0$.' : undefined,
        latex: `${P(f)}' = ${result}`,
        children: children.filter((c) => !trivial(c)).map(explainStep),
      };
    }
    case 'constantMultiple': {
      const [inner] = step.children;
      return {
        title: `Konstanten $${L(step.parts.c!)}$ sættes uden for`,
        latex: chainEq(`${P(f)}'`, `${W(step.parts.c!)}\\cdot ${P(step.parts.f!)}'`, `${W(step.parts.c!)}\\cdot ${W(inner!.result)}`, result),
        children: inner && !trivial(inner) && inner.rule !== 'power' ? [explainStep(inner)] : [],
      };
    }
    case 'product': {
      const { u, v } = step.parts;
      const raw = `${W(step.derivatives.u!)}\\cdot ${W(v!)} + ${W(u!)}\\cdot ${W(step.derivatives.v!)}`;
      return {
        title: 'Produktreglen',
        text: `$u(x) = ${L(u!)}$ og $v(x) = ${L(v!)}$ har de afledte $u'(x) = ${L(step.derivatives.u!)}$ og $v'(x) = ${L(step.derivatives.v!)}$.`,
        latex: chainEq(`${P(f)}'`, "u'v + uv'", raw, result),
        children: step.children.filter((c) => !trivial(c) && c.rule !== 'power').map(explainStep),
      };
    }
    case 'quotient': {
      const { u, v } = step.parts;
      const numerator = `${W(step.derivatives.u!)}\\cdot ${W(v!)} - ${W(u!)}\\cdot ${W(step.derivatives.v!)}`;
      return {
        title: 'Kvotientreglen',
        text: `$u(x) = ${L(u!)}$ og $v(x) = ${L(v!)}$ har de afledte $u'(x) = ${L(step.derivatives.u!)}$ og $v'(x) = ${L(step.derivatives.v!)}$.`,
        latex: chainEq(`${P(f)}'`, "\\frac{u'v - uv'}{v^2}", `\\frac{${numerator}}{${L(pow(v!, num(2)))}}`, result),
        children: step.children.filter((c) => !trivial(c) && c.rule !== 'power').map(explainStep),
      };
    }
    case 'chain': {
      const [outer, inner] = step.children;
      return {
        title: 'Kædereglen',
        text: `Indre funktion $g(x) = ${L(step.parts.inner!)}$ med $g'(x) = ${L(step.derivatives.inner!)}$. Den ydre funktion er $${L(step.parts.outer!)}$ (med $u = g(x)$), og dens afledte i $g(x)$ er $${L(step.derivatives.outer!)}$${outer ? ` (${RULE_NAME[outer.rule].toLowerCase()})` : ''}.`,
        latex: chainEq(`${P(f)}'`, `${W(step.derivatives.outer!)}\\cdot ${W(step.derivatives.inner!)}`, result),
        children: inner && !trivial(inner) && inner.rule !== 'power' && inner.rule !== 'constantMultiple' && inner.rule !== 'sum' ? [explainStep(inner)] : [],
      };
    }
    case 'generalPower':
      return {
        title: 'Omskrivning til eksponentialfunktion',
        text: `For $x > 0$ er $${L(f)} = ${L(step.parts.rewritten!)}$.`,
        latex: `${P(f)}' = ${result}`,
        children: step.children.map(explainStep),
      };
    default: {
      const formula = RULE_FORMULA[step.rule];
      return {
        title: RULE_NAME[step.rule],
        latex: `${P(f)}' = ${result}`,
        text: formula && step.rule !== 'constant' && step.rule !== 'variable' ? `Regel: $${formula}$.` : undefined,
      };
    }
  }
}
