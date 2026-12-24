/**
 * Danish explanations of integration steps, the counterpart of
 * `derivative-text.ts`. As in the engine's trace, antiderivatives are written
 * without a constant of integration; the caller adds it to the answer.
 */
import { tidy } from '@/engine/calculus/antiderivativeForm.ts';
import { derivative } from '@/engine/calculus/differentiate.ts';
import { factorsOf, isFn, termsOf, withoutBars } from '@/engine/calculus/integrandForms.ts';
import type { IntRuleId, IntStep } from '@/engine/calculus/integrate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, isNum, isOneExpr, mul, neg, num, size, substitute } from '@/engine/expressions/expr.ts';
import { exprKey, simplify } from '@/engine/expressions/simplify.ts';
import type { RichText, SolutionStep } from '@/engine/generation/types.ts';
import { L, W } from './derivative-text.ts';

const t = String.raw;

export const INT_RULE_NAME: Record<IntRuleId, string> = {
  constant: 'Konstant',
  constantMultiple: 'Konstant faktor',
  sum: 'Sum og differens',
  power: 'Potensreglen',
  reciprocal: t`Stamfunktion til $\frac{1}{x}$`,
  exp: 'Eksponentialfunktionen',
  expBase: 'Eksponentialfunktion med grundtal $a$',
  sin: 'Sinus',
  cos: 'Cosinus',
  tan: 'Tangens',
  secSquared: t`Stamfunktion til $\frac{1}{\cos^2(x)}$`,
  arctan: 'Arctangens',
  arcsin: 'Arcsinus',
  linear: 'Lineær indre funktion',
  substitution: 'Integration ved substitution',
  parts: 'Partiel integration',
  cyclicParts: 'Partiel integration to gange',
  rewrite: 'Omskrivning af integranden',
  doubleAngle: 'Formlerne for den dobbelte vinkel',
  polynomialDivision: 'Polynomiers division',
  partialFractions: 'Partialbrøker',
  completeSquare: 'Kvadratkomplettering',
};

const PARTS_FORMULA = t`\int u(x)\cdot v'(x)\,\mathrm{d}x = u(x)\cdot v(x) - \int u'(x)\cdot v(x)\,\mathrm{d}x`;

/** The rule as a formula, in LaTeX. */
export const INT_RULE_FORMULA: Partial<Record<IntRuleId, string>> = {
  constant: t`\int k\,\mathrm{d}x = k\,x`,
  constantMultiple: t`\int k\cdot f(x)\,\mathrm{d}x = k\cdot \int f(x)\,\mathrm{d}x`,
  sum: t`\int \bigl(f(x) \pm g(x)\bigr)\,\mathrm{d}x = \int f(x)\,\mathrm{d}x \pm \int g(x)\,\mathrm{d}x`,
  power: t`\int x^n\,\mathrm{d}x = \frac{1}{n+1}\,x^{n+1},\ n \neq -1`,
  reciprocal: t`\int \frac{1}{x}\,\mathrm{d}x = \ln|x|`,
  exp: t`\int \mathrm{e}^x\,\mathrm{d}x = \mathrm{e}^x`,
  expBase: t`\int a^x\,\mathrm{d}x = \frac{a^x}{\ln(a)}`,
  sin: t`\int \sin(x)\,\mathrm{d}x = -\cos(x)`,
  cos: t`\int \cos(x)\,\mathrm{d}x = \sin(x)`,
  tan: t`\int \tan(x)\,\mathrm{d}x = -\ln\left|\cos(x)\right|`,
  secSquared: t`\int \frac{1}{\cos^2(x)}\,\mathrm{d}x = \int \bigl(1 + \tan^2(x)\bigr)\,\mathrm{d}x = \tan(x)`,
  arctan: t`\int \frac{1}{a^2 + x^2}\,\mathrm{d}x = \frac{1}{a}\arctan\left(\frac{x}{a}\right)`,
  arcsin: t`\int \frac{1}{\sqrt{a^2 - x^2}}\,\mathrm{d}x = \arcsin\left(\frac{x}{a}\right),\ a > 0`,
  linear: t`\int f(ax + b)\,\mathrm{d}x = \frac{1}{a}\cdot F(ax + b),\ F' = f`,
  substitution: t`\int f(g(x))\cdot g'(x)\,\mathrm{d}x = \int f(t)\,\mathrm{d}t,\ t = g(x)`,
  parts: PARTS_FORMULA,
  cyclicParts: PARTS_FORMULA,
  doubleAngle: t`\sin^2(x) = \frac{1 - \cos(2x)}{2},\ \cos^2(x) = \frac{1 + \cos(2x)}{2}`,
  polynomialDivision: t`\frac{P(x)}{Q(x)} = K(x) + \frac{R(x)}{Q(x)}`,
  partialFractions: t`\frac{px + q}{(x - r)(x - s)} = \frac{A}{x - r} + \frac{B}{x - s},\ r \neq s`,
  completeSquare: t`x^2 + bx + c = \left(x + \frac{b}{2}\right)^2 + c - \frac{b^2}{4}`,
};

/** Skill practised by each rule. */
export const INT_RULE_SKILL: Partial<Record<IntRuleId, string>> = {
  constant: 'int.antiderivative',
  constantMultiple: 'int.antiderivative',
  sum: 'int.antiderivative',
  power: 'int.antiderivative',
  reciprocal: 'int.antiderivative',
  exp: 'int.antiderivative',
  expBase: 'int.antiderivative',
  sin: 'int.antiderivative',
  cos: 'int.antiderivative',
  tan: 'int.antiderivative',
  secSquared: 'int.antiderivative',
  arctan: 'int.antiderivative',
  arcsin: 'int.antiderivative',
  linear: 'int.substitution',
  substitution: 'int.substitution',
  parts: 'int.parts',
  cyclicParts: 'int.parts',
};

// ---------- Notation ----------

/** ∫ f dx. */
const integral = (f: Expr, variable: string): string => t`\int ${W(f)}\,\mathrm{d}${variable}`;

/** The first factor of a product: unlike the later ones it may start with a minus sign. */
const first = (e: Expr): string => (e.kind === 'add' ? W(e) : L(e));

/** c·F: 2·F, −F, or F itself when c is 1. */
function times(c: Expr, F: string): string {
  if (isOneExpr(c)) return F;
  return isOneExpr(simplify(neg(c))) ? `-${F}` : t`${first(c)}\cdot ${F}`;
}

/** An equal-sign chain without the members that only differ from the next one by a dot, as in 2·sin x = 2 sin x. */
function chain(...members: readonly string[]): string {
  const plain = members.map((m) => m.replaceAll(t`\cdot `, ''));
  return members.filter((_, i) => plain[i] !== plain[i + 1]).join(' = ');
}

/** The new variable of a substitution. */
const nameOf = (step: IntStep): string => L(step.parts.t!);

/** dt = g'(x) dx. */
function differential(step: IntStep, variable: string): string {
  const dg = step.parts.derivative!;
  return t`\mathrm{d}${nameOf(step)} = ${isOneExpr(dg) ? '' : t`${first(dg)}\,`}\mathrm{d}${variable}`;
}

/** A function of the new variable as one of x again, tidied only when something merges, as in e^x + 1 − 1. */
function substituteBack(e: Expr, { parts: { t: name, inner } }: IntStep): Expr {
  if (name?.kind !== 'sym') return e;
  const back = substitute(e, name.name, inner!);
  const merged = simplify(back);
  return size(merged) < size(back) ? merged : back;
}

/** u, v', u' and v as they are chosen in integration by parts. */
function choice({ parts: { u, dv, du, v } }: IntStep, variable: string): string {
  return t`Vælg $u(${variable}) = ${L(u!)}$ og $v'(${variable}) = ${L(dv!)}$. Så er $u'(${variable}) = ${L(du!)}$ og $v(${variable}) = ${L(v!)}$.`;
}

// ---------- Hints ----------

/** The step the hints are about: a constant in front is not the point. */
const essential = (step: IntStep): IntStep => (step.rule === 'constantMultiple' ? step.children[0]! : step);

/** Short description of how to attack the integral, for the first hint. */
export function intStructureHint(step: IntStep): RichText {
  switch (step.rule) {
    case 'sum':
      return 'Integranden er en sum af led. Integrér hvert led for sig.';
    case 'constantMultiple':
      return t`Integranden er konstanten $${L(step.parts.c!)}$ gange $${L(step.parts.f!)}$. Konstanten kan sættes uden for integralet.`;
    case 'linear':
      return t`Integranden er en sammensat funktion, og den indre funktion $${L(step.parts.inner!)}$ er lineær.`;
    case 'substitution':
      return t`Integralet bliver lettere med en ny variabel. Prøv med $${nameOf(step)} = ${L(step.parts.inner!)}$.`;
    case 'parts':
      return isOneExpr(step.parts.dv!) ? t`Skriv integranden som $${W(step.expr)}\cdot 1$, og brug partiel integration.` : 'Integranden er et produkt af to funktioner. Prøv partiel integration.';
    case 'cyclicParts':
      return 'Integranden er en eksponentialfunktion gange sinus eller cosinus. Brug partiel integration to gange.';
    case 'rewrite':
      return 'Skriv integranden på en anden form, før du integrerer.';
    case 'doubleAngle':
      return 'Omskriv kvadratet på sinus eller cosinus med formlerne for den dobbelte vinkel.';
    case 'polynomialDivision':
      return 'Integranden er en brøk, hvor tællerens grad er mindst lige så stor som nævnerens. Begynd med at dividere.';
    case 'partialFractions':
      return 'Integranden er en brøk, hvor nævneren kan faktoriseres. Skriv den som en sum af simplere brøker.';
    case 'completeSquare':
      return 'Skriv andengradspolynomiet som et kvadrat plus eller minus en konstant.';
    default:
      return 'Du kan finde stamfunktionen ved at bruge en differentiationsregel baglæns.';
  }
}

/** Second hint: the rule that applies at the top level. */
export function intRuleHint(step: IntStep): RichText {
  const { rule, children } = essential(step);
  if (rule === 'rewrite') {
    const next = essential(children[0]!);
    return next.rule === 'sum' ? 'Skriv integranden som en sum af led, der kan integreres hver for sig.' : `Skriv integranden om, så du kan bruge denne regel. ${intRuleHint(next)}`;
  }
  const formula = INT_RULE_FORMULA[rule];
  return formula ? `${INT_RULE_NAME[rule]}: $${formula}$` : INT_RULE_NAME[rule];
}

/** Third hint: the parts the rule is used on. */
export function intPartsHint(step: IntStep, variable = 'x'): RichText | null {
  const s = essential(step);
  switch (s.rule) {
    case 'linear':
      return t`Med $${nameOf(s)} = ${L(s.parts.inner!)}$ er $${integral(s.parts.integrand!, nameOf(s))} = ${L(s.children[0]!.result)}$.`;
    case 'substitution':
      return t`Med $${nameOf(s)} = ${L(s.parts.inner!)}$ er $${differential(s, variable)}$, og integralet bliver $${integral(s.parts.integrand!, nameOf(s))}$.`;
    case 'parts':
    case 'cyclicParts':
      return choice(s, variable);
    case 'sum': {
      const results = s.children.map((c) => `$${L(c.result)}$`);
      return `Leddene har stamfunktionerne ${results.slice(0, -1).join(', ')} og ${results.at(-1)}.`;
    }
    default:
      return s.parts.rewritten ? `Integranden kan skrives $${L(s.expr)} = ${L(s.parts.rewritten)}$.` : asPower(s, variable);
  }
}

// ---------- Solution steps ----------

/** A table rule with an a that is not 1, as in 1/(a² + x²). */
const hasParameter = ({ parts: { a } }: IntStep): boolean => a !== undefined && !isOneExpr(a);

/** Read off from the table as it stands. */
const isLookup = (step: IntStep, variable: string): boolean => step.children.length === 0 && !hasParameter(step) && !asPower(step, variable);

/** Integrals that need no step of their own below another one. */
const isObvious = (step: IntStep, variable: string): boolean => step.rule === 'constant' || (step.rule === 'power' && isLookup(step, variable));

/** Turn an integration trace into a solution step (Danish). `variable` is the variable of integration. */
export function explainIntegral(step: IntStep, variable = 'x'): SolutionStep {
  const { expr, parts, children } = step;
  const left = integral(expr, variable);
  const [child] = children;
  const below = (steps: readonly IntStep[], name = variable): SolutionStep[] => steps.filter((s) => !isObvious(s, name)).map((s) => explainIntegral(s, name));
  /** The result together with a constant term that is then left out. */
  const result = L(parts.constant ? add(step.result, parts.constant) : step.result);
  const omitted = parts.constant ? t` Leddet $${L(parts.constant)}$ er konstant og kan udelades, fordi det indgår i den vilkårlige konstant.` : '';

  switch (step.rule) {
    case 'sum':
      return {
        title: 'Integrér ledvis',
        latex: `${left} = ${result}`,
        children: children.filter((s) => s.rule !== 'constant').map((s) => explainIntegral(s, variable)),
      };
    case 'constantMultiple': {
      const c = parts.c!;
      return {
        title: isOneExpr(simplify(neg(c))) ? 'Fortegnet sættes uden for integralet' : `Konstanten $${L(c)}$ sættes uden for integralet`,
        latex: chain(left, times(c, integral(parts.f!, variable)), times(c, W(child!.result)), result),
        children: below(children),
      };
    }
    case 'linear': {
      const a = parts.derivative!;
      const name = nameOf(step);
      const back = substituteBack(child!.result, step);
      const divide = isOneExpr(a) ? '' : ` Divider derfor med $${L(a)}$.`;
      return {
        title: INT_RULE_NAME.linear,
        text: t`Den indre funktion $${name} = ${L(parts.inner!)}$ har den konstante afledte $${L(a)}$, og $${integral(parts.integrand!, name)} = ${L(child!.result)}$.${divide}${omitted}`,
        latex: chain(left, isOneExpr(a) ? L(back) : times(simplify(div(num(1), a)), W(back)), result),
        children: isLookup(child!, name) ? [] : [explainIntegral(child!, name)],
      };
    }
    case 'substitution': {
      const dg = parts.derivative!;
      const name = nameOf(step);
      const outer = substituteBack(parts.integrand!, step);
      const replaced = parts.replaced ? t` Desuden er $${L(parts.replaced)} = ${L(parts.replacement!)}$.` : '';
      return {
        title: INT_RULE_NAME.substitution,
        text: t`Sæt $${name} = ${L(parts.inner!)}$. Så er $\frac{\mathrm{d}${name}}{\mathrm{d}${variable}} = ${L(dg)}$, og dermed $${differential(step, variable)}$.${replaced}${omitted}`,
        latex: chain(
          left,
          isOneExpr(dg) || isOneExpr(outer) ? left : t`\int ${W(outer)}\cdot ${W(dg)}\,\mathrm{d}${variable}`,
          integral(parts.integrand!, name),
          L(child!.result),
          L(substituteBack(child!.result, step)),
          result,
        ),
        children: below(children, name),
      };
    }
    case 'parts': {
      const uv = t`${W(parts.u!)}\cdot ${W(parts.v!)}`;
      return {
        title: INT_RULE_NAME.parts,
        text: `${isOneExpr(parts.dv!) ? t`Integranden er $${W(parts.u!)}\cdot 1$. ` : ''}${choice(step, variable)}${omitted}`,
        latex: chain(left, `${uv} - ${integral(child!.expr, variable)}`, `${uv} - ${W(child!.result)}`, result),
        children: below(children),
      };
    }
    case 'cyclicParts':
      return {
        title: INT_RULE_NAME.cyclicParts,
        text: 'Kald integralet $I$. Efter partiel integration to gange står $I$ også på højre side, og så kan $I$ findes ved at løse en ligning.',
        latex: `I = ${left} = ${result}`,
        children: cycle(step, variable),
      };
    case 'rewrite':
    case 'doubleAngle':
    case 'polynomialDivision':
    case 'partialFractions':
    case 'completeSquare':
      return {
        title: step.rule === 'rewrite' ? 'Omskriv integranden' : INT_RULE_NAME[step.rule],
        text: `${reason(step)}${omitted}`,
        latex: chain(left, integral(parts.rewritten!, variable), result),
        children: below(child!.rule === 'sum' ? child!.children : children),
      };
    default: {
      const where = hasParameter(step) ? `, her med $a = ${L(parts.a!)}$` : '';
      const power = asPower(step, variable);
      return {
        title: INT_RULE_NAME[step.rule],
        text: step.rule === 'constant' ? undefined : `${power ? `${power} ` : ''}Regel: $${INT_RULE_FORMULA[step.rule]}$${where}.`,
        latex: `${left} = ${result}`,
      };
    }
  }
}

/** Roots and fractions are integrated as powers: √x is x^(1/2). Null when the integrand already looks like one. */
function asPower({ rule, expr, parts: { n } }: IntStep, variable: string): string | null {
  if (rule !== 'power' || isOneExpr(n!)) return null;
  const power = `${variable}^{${L(n!)}}`;
  return L(expr) === power ? null : `Skriv $${L(expr)} = ${power}$.`;
}

/** Why the integrand is rewritten. */
function reason({ rule, expr, parts, children }: IntStep): string {
  switch (rule) {
    case 'doubleAngle': {
      const formulas = { sin: t`$\sin^2(u) = \frac{1}{2} - \frac{1}{2}\cos(2u)$`, cos: t`$\cos^2(u) = \frac{1}{2} + \frac{1}{2}\cos(2u)$` };
      const used = (['sin', 'cos'] as const).filter((name) => factorsOf(expr).some((f) => f.kind === 'pow' && isFn(f.base, name)));
      return `Brug ${used.map((name) => formulas[name]).join(' og ')}.`;
    }
    case 'polynomialDivision':
      return 'Tællerens grad er mindst lige så stor som nævnerens. Divider derfor først tælleren med nævneren.';
    case 'partialFractions': {
      const isSquared = (f: Expr): boolean => f.kind === 'pow' && isNum(f.exp) && f.exp.value.n < -1n;
      return [
        ...(parts.denominator ? [`Nævneren er $${L(parts.denominator)} = ${L(parts.factorised!)}$.`] : []),
        'Skriv brøken som en sum af brøker med hver sin faktor i nævneren.',
        ...(termsOf(parts.rewritten!).some((term) => factorsOf(term).some(isSquared)) ? ['En faktor, der optræder flere gange, giver en brøk for hver potens.'] : []),
        'Gang med den fælles nævner, og sammenlign koefficienterne for at finde tællerne.',
      ].join(' ');
    }
    case 'completeSquare':
      return 'Skriv andengradspolynomiet som et kvadrat plus eller minus en konstant.';
    default:
      return children[0]!.rule === 'sum' ? 'Skriv integranden som en sum, så den kan integreres ledvis.' : 'Skriv integranden på en form, der er lettere at integrere.';
  }
}

/** The two integrations by parts in `cyclicParts` and the equation they lead to. */
function cycle(step: IntStep, variable: string): SolutionStep[] {
  const { u, du, v, du2, v2, boundary, k } = step.parts;
  const second = integral(simplify(mul(du!, v!)), variable);
  const timesI = (c: Expr): string => (isOneExpr(c) ? 'I' : `${first(c)} I`);
  return [
    { title: 'Første gang', text: choice(step, variable), latex: t`I = ${W(u!)}\cdot ${W(v!)} - ${second}` },
    {
      title: 'Anden gang',
      text: t`Vælg nu $u(${variable}) = ${L(du!)}$ og $v'(${variable}) = ${L(v!)}$. Så er $u'(${variable}) = ${L(du2!)}$ og $v(${variable}) = ${L(v2!)}$.`,
      latex: chain(second, t`${W(du!)}\cdot ${W(v2!)} - ${integral(simplify(mul(du2!, v2!)), variable)}`, t`${W(du!)}\cdot ${W(v2!)} + ${timesI(k!)}`),
    },
    {
      title: 'Find $I$',
      text: 'Sæt det andet udtryk ind i det første, og saml $I$ på venstre side.',
      latex: t`I = ${L(boundary!)} - ${timesI(k!)} \quad\Leftrightarrow\quad ${timesI(simplify(add(num(1), k!)))} = ${L(boundary!)} \quad\Leftrightarrow\quad I = ${L(step.result)}`,
    },
  ];
}

/** Checking an antiderivative by differentiating it ("integrationsprøven"). */
export function integrationCheck(step: IntStep, variable = 'x'): SolutionStep {
  const found = tidy(derivative(withoutBars(step.result), { variable }), variable);
  const unordered = (e: Expr): string => termsOf(e).map((term) => factorsOf(term).map(exprKey).sort().join()).sort().join('+');
  // cos x sin³ x and sin³ x cos x need no equal sign between them, and neither do eˣ + 1/x and 1/x + eˣ.
  const members = unordered(found) === unordered(step.expr) ? [step.expr] : [found, step.expr];
  return {
    title: 'Integrationsprøven',
    text: 'Differentiér stamfunktionen. Det skal give integranden.',
    latex: chain(t`\left(${L(step.result)}\right)'`, ...members.map(L)),
  };
}
