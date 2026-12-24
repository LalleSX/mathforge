/**
 * Definite integrals and mean values with limits that give clean values. The
 * antiderivatives of levels 1, 2 and 4 come from the engine's trace. At level
 * 3 the limits are the point, so the steps follow the method with its limits.
 */
import { tidy } from '@/engine/calculus/antiderivativeForm.ts';
import { derivative } from '@/engine/calculus/differentiate.ts';
import { exactValue } from '@/engine/calculus/exactValue.ts';
import type { IntStep } from '@/engine/calculus/integrate.ts';
import { integrate, intRulesUsed } from '@/engine/calculus/integrate.ts';
import { compile, evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, E, exp, isOneExpr, isZeroExpr, ln, mul, neg, num, PI, sqrt, sub, substitute, sym, X } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { AnswerForm, MistakePattern } from '@/engine/validation/answer.ts';
import { isRadical } from '@/engine/validation/form.ts';
import { L } from './build.ts';
import { W } from './derivative-text.ts';
import { about, at, atLimits, bracket, decimals, equalities, evaluated, integralFrom, limitSteps, valueAt, valueSteps, withDecimal } from './integral-values.ts';
import { explainIntegral, INT_RULE_SKILL, intPartsHint, intRuleHint } from './integral-text.ts';
import type { Inner, Integrand, Part, Product } from './integrands.ts';
import { arctangent, besideInner, byParts, cleanPower, cosine, COSINE, cube, exponential, growth, LOGARITHM, power, productWith, sine, SINE, square, sumOf, tangent, withLinear, withLogarithm } from './integrands.ts';

const t = String.raw;
const T = sym('t');

/** A question with one number as its answer. The generator adds the key and explains the mistakes. */
export interface NumberTask {
  readonly prompt: RichText;
  readonly given: string;
  readonly answer: Omit<ExerciseAnswer, 'kind' | 'latex' | 'mistakes'>;
  readonly mistakes: readonly MistakePattern[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
  readonly skills: readonly string[];
}

interface Limited {
  readonly integrand: Integrand;
  readonly a: Expr;
  readonly b: Expr;
}

// ---------- Values ----------

const SIMPLE = 1e-9;
const size = (e: Expr): number => Math.abs(evaluate(e, {}));

/** The form that keeps a half-finished answer such as −cos(π) + cos(0) from being accepted. */
const formOf = (value: Expr): 'fraction' | 'radical' | 'evaluated' => (value.kind === 'num' ? 'fraction' : isRadical(value) ? 'radical' : 'evaluated');

const FORM_TEXT = {
  fraction: 'Skriv resultatet som et helt tal eller en uforkortelig brøk.',
  radical: 'Regn helt ud, så resultatet kun består af tal, brøker og rødder.',
  evaluated: 'Skriv den eksakte værdi, så enkelt som muligt, og ikke et decimaltal.',
} as const;

/** How to write an exact value, and what the validation should require. */
export function exactAnswer(value: Expr): { readonly text: string; readonly spec: { readonly exact: true; readonly form: AnswerForm } } {
  const form = formOf(value);
  return { text: FORM_TEXT[form], spec: { exact: true, form } };
}

/** Worth calculating: not 0 or ±1, and without large numbers. */
function isClean(value: Expr): boolean {
  if (size(value) < SIMPLE || Math.abs(size(value) - 1) < SIMPLE || size(value) > 150) return false;
  return value.kind !== 'num' || value.value.d <= 12n;
}

/** What the mistakes give between the limits. Those without a value there are left out. */
function mistakesBetween({ f, F, wrong }: Omit<Integrand, 'domain'>, a: Expr, b: Expr, own: readonly MistakePattern[] = []): MistakePattern[] {
  const to = (e: Expr, x0: Expr): Expr => substitute(e, 'x', x0);
  const between = (e: Expr): Expr => sub(to(e, b), to(e, a));
  return [
    ...own,
    { id: 'intLowerIgnored', expr: to(F, b) },
    { id: 'intLimitsSwapped', expr: sub(to(F, a), to(F, b)) },
    ...wrong.map((m) => ({ id: m.id, expr: between(m.expr) })),
    { id: 'intIntegrandValues', expr: between(f) },
    { id: 'intLimitsAdded', expr: add(to(F, b), to(F, a)) },
  ].filter((m) => Number.isFinite(evaluate(m.expr, {})));
}

// ---------- Levels 1 and 2 ----------

/** Powers, roots and fractions between whole numbers. */
function powersBetween(rng: Rng): Limited {
  const sign = (): number => rng.pick([1, -1]);
  switch (rng.weighted([['polynomial', 5], ['root', 3], ['negative', 2]] as const)) {
    case 'polynomial': {
      const m = rng.int(2, 3);
      const a = rng.int(-2, 2);
      return { integrand: sumOf([cleanPower(rng, m), cleanPower(rng, rng.int(0, m - 1), sign())]), a: num(a), b: num(a + rng.int(1, 3)) };
    }
    case 'root': {
      const root = rng.chance(0.6) ? power(3 * rng.int(1, 3), 1, 2) : power(rng.int(1, 4), -1, 2);
      const [a, b] = rng.pick([[1, 4], [1, 9], [4, 9], [0, 4]].filter(([start]) => start !== 0 || Number.isFinite(compile(root.f)(0)))) as [number, number];
      return { integrand: sumOf(rng.chance(0.4) ? [root] : [root, power(sign() * rng.int(1, 4), rng.int(0, 1))]), a: num(a), b: num(b) };
    }
    case 'negative': {
      const [a, b] = rng.pick([[1, 2], [1, 3], [2, 3], [2, 4], [1, 4]] as const);
      const m = rng.int(2, 3);
      return { integrand: sumOf([power(a * b * rng.int(1, 3) * (m - 1), -m), ...(rng.chance(0.7) ? [power(sign() * rng.int(1, 5), rng.int(0, 1))] : [])]), a: num(a), b: num(b) };
    }
  }
}

const partOfPi = (n: number, d: number): Expr => simplify(mul(num(n, d), PI));

/** Standard functions with limits where their values are known. */
function standardBetween(rng: Rng): Limited {
  const limits = (...pairs: ReadonlyArray<readonly [Expr, Expr]>): { a: Expr; b: Expr } => {
    const [a, b] = rng.pick(pairs);
    return { a, b };
  };
  const k = rng.int(1, 4);
  switch (rng.weighted([['exp', 4], ['wave', 5], ['logarithm', 3], ['linear', 2], ['sum', 4], ['arctan', 1], ['tan', 1]] as const)) {
    case 'exp': {
      const slope = rng.pick([1, 2, 3, -1, -2]);
      const m = rng.int(2, 5);
      const ends: Array<readonly [Expr, Expr]> = [[num(0), num(1)], [num(0), Math.abs(slope) === 1 ? num(2) : num(1)], [num(0), ln(num(m))]];
      return { integrand: sumOf([withLinear(exponential(), Math.abs(slope) * k, num(slope), 0)]), ...limits(...ends) };
    }
    case 'wave': {
      const slope = rng.pick([1, 1, 2, 3]);
      const outer = rng.pick([sine, cosine]);
      // As parts of π for sin x and cos x. With a slope they are divided by it, but never into more than twelfths.
      const angles = outer === sine ? [[0, 1, 1, 1], [0, 1, 1, 2], [0, 1, 1, 3], [1, 3, 1, 1], [0, 1, 2, 3]] : [[0, 1, 1, 2], [0, 1, 1, 6], [1, 6, 1, 2], [0, 1, 1, 4], [-1, 2, 1, 2]];
      const ends = angles.filter(([, d, , c]) => Math.max(d!, c!) * slope <= 12).map(([n, d, m, c]) => [partOfPi(n!, d! * slope), partOfPi(m!, c! * slope)] as const);
      return { integrand: sumOf([withLinear(outer(), slope * k, num(slope), 0)]), ...limits(...ends) };
    }
    case 'logarithm': {
      const ends = limits([num(1), E], [num(1), exp(num(2))], [num(1), num(3)], [num(2), num(6)], [num(3), num(4)], [num(2), num(8)], [num(1), num(5)]);
      const isWhole = ends.b.kind === 'num';
      return { integrand: sumOf(isWhole && rng.chance(0.6) ? [power(k, -1), power(rng.pick([-2, 2, 4]), 1)] : [power(k, -1)]), ...ends };
    }
    case 'linear': {
      const [slope, b] = rng.pick([[2, 1], [2, 3], [3, 1], [3, 2], [4, 1], [4, 3]] as const);
      return { integrand: sumOf([withLinear(power(1, -1), slope * rng.int(1, 3), num(slope), b)]), ...limits([num(0), num(1)], [num(0), num(2)], [num(1), num(3)], [num(0), num(4)]) };
    }
    case 'sum': {
      const line = power(rng.pick([-2, 2, 4]), 1);
      if (rng.chance(0.5)) return { integrand: sumOf([exponential(k), line]), ...limits([num(0), num(1)], [num(0), num(2)], [num(1), num(2)], [num(-1), num(1)]) };
      return { integrand: sumOf([rng.pick([sine, cosine])(k), rng.chance(0.5) ? line : power(rng.int(1, 3), 0)]), ...limits([num(0), partOfPi(1, 2)], [num(0), PI], [partOfPi(1, 2), PI]) };
    }
    case 'arctan':
      return { integrand: sumOf([arctangent(k)]), ...limits([num(0), num(1)], [num(-1), num(1)], [num(0), sqrt(num(3))]) };
    case 'tan':
      return { integrand: sumOf([tangent(k + 1)]), ...limits([num(0), partOfPi(1, 4)], [num(0), partOfPi(1, 3)], [partOfPi(-1, 4), partOfPi(1, 4)]) };
  }
}

/** A rectangle with the height in the middle has roughly the same area. Null when the function varies too much for that. */
function estimateStep(f: Expr, a: Expr, b: Expr, value: Expr): SolutionStep | null {
  const [low, high, exact] = [a, b, value].map((e) => evaluate(e, {})) as [number, number, number];
  const [height, length] = [compile(f)((low + high) / 2), high - low];
  const area = Number(height.toFixed(2)) * Number(length.toFixed(2));
  if (!(Math.abs(area - exact) < 0.2 * Math.abs(exact))) return null;
  const product = t`$${decimals(height)}\cdot ${decimals(length)}$, altså ${about(area)}`;
  return {
    title: 'Kontrol med et overslag',
    text: `Midt i intervallet er integranden ${about(height)}, og intervallets længde er ${about(length)}. ${height > 0 ? `Et rektangel med de mål har arealet ${product}.` : `Et rektangel med de mål ligger under aksen og tæller derfor negativt: ${product}.`} Integralet er ${about(exact)}, så størrelsen passer.`,
  };
}

/** Draw until the integral and the value at the lower limit are worth calculating. */
function drawBetween(rng: Rng, draw: (rng: Rng) => Limited, isWanted = (value: Expr, _: Limited): boolean => isClean(value)): Limited & { readonly value: Expr; readonly step: IntStep; readonly F: Expr } {
  for (;;) {
    const limited = draw(rng);
    const { integrand, a, b } = limited;
    if (size(substitute(integrand.F, 'x', a)) < SIMPLE && rng.chance(0.6)) continue;
    const integration = integrate(integrand.f);
    if (!integration) continue;
    const F = atLimits(integration.result, [a, b]);
    const value = exactValue(sub(valueAt(F, b), valueAt(F, a)));
    if (isWanted(value, limited)) return { ...limited, value, step: integration.step, F };
  }
}

/** The step the solution is about: a constant in front is not the point. */
export const essential = (step: IntStep): IntStep => (step.rule === 'constantMultiple' ? step.children[0]! : step);

/** The rule as a hint. It ends with a period, also after a formula. */
export const ruleHint = (step: IntStep): RichText => intRuleHint(step).replace(/\.?$/, '.');

/** The given skill and those of the rules of integration that are used. */
export const skillsOf = (step: IntStep, ...own: readonly string[]): string[] => [...new Set([...own, ...[...intRulesUsed(step)].flatMap((rule) => INT_RULE_SKILL[rule] ?? [])])];

/** "En stamfunktion" as a step, with a remark on the bars of ln|u|. */
function antiderivativeStep(step: IntStep, F: Expr, variable = 'x'): SolutionStep {
  const removed = L(F) !== L(step.result) ? 'Mellem grænserne er logaritmens argument positivt, så numerisktegnet kan udelades.' : undefined;
  return { title: 'Find en stamfunktion', ...(removed ? { text: removed } : {}), latex: `F(${variable}) = ${L(F)}`, children: [explainIntegral(step, variable)] };
}

export function integralTask(rng: Rng, level: 1 | 2): NumberTask {
  const { integrand, a, b, value, step, F } = drawBetween(rng, level === 1 ? powersBetween : standardBetween);
  const { text, spec } = exactAnswer(value);
  const check = estimateStep(integrand.f, a, b, value);
  const main = essential(step);
  const sum = main.rule === 'rewrite' ? essential(main.children[0]!) : main;
  return {
    prompt: `Beregn integralet. ${text}`,
    given: `I = ${integralFrom(a, b, W(step.expr))}`,
    answer: { label: 'I =', name: 'Integralets værdi', expected: value, ...spec },
    mistakes: mistakesBetween(integrand, a, b),
    hints: [
      t`Find først en stamfunktion $F$ til integranden. Integralet er $F(b) - F(a)$, hvor $a$ er den nedre og $b$ den øvre grænse.`,
      sum.rule === 'sum' ? `Integrér leddene hver for sig. ${firstTerm(sum)}` : ruleHint(main),
      `En stamfunktion er $F(x) = ${L(F)}$.`,
      `Indsæt den øvre grænse: $${at('F', b)} = ${L(valueAt(F, b))}$. Indsæt så den nedre på samme måde.`,
    ],
    solution: [antiderivativeStep(step, F), ...limitSteps(F, a, b), ...(check ? [check] : [])],
    skills: skillsOf(step, 'int.definite'),
  };
}

/** The first term of a sum integrated, as a concrete start. */
export function firstTerm(sum: IntStep, variable = 'x'): RichText {
  const first = sum.children[0]!;
  const asPower = essential(first).rule === 'power' ? intPartsHint(first, variable) : null;
  return `${asPower ? `${asPower} ` : ''}Det første led giver $${t`\int ${W(first.expr)}\,\mathrm{d}${variable} = ${L(first.result)}`}$.`;
}

// ---------- Level 3: the methods with limits ----------

interface Substitution {
  readonly outer: Part;
  readonly inner: Inner;
  readonly k: number;
  readonly a: Expr;
  readonly b: Expr;
}

function drawSubstitution(rng: Rng): Substitution {
  const between = (outer: Part, inner: Inner, k: number, ...pairs: ReadonlyArray<readonly [Expr, Expr]>): Substitution => {
    const [a, b] = rng.pick(pairs);
    return { outer, inner, k, a, b };
  };
  const [zero, one, two] = [num(0), num(1), num(2)];
  const n = rng.int(2, 3);
  const quarter = partOfPi(1, 2);
  switch (rng.weighted([['power', 4], ['root', 4], ['fraction', 3], ['exp', 3], ['sine', 3], ['logarithm', 3], ['growth', 2]] as const)) {
    case 'power':
      return rng.chance(0.75)
        ? between(power(1, n), square(rng.nonZero(-3, 3)), rng.pick([1, 2, 2 * (n + 1)]), [zero, one], [zero, two], [one, two])
        : between(power(1, n), cube(rng.pick([-1, 1, 2])), rng.pick([1, 3]), [zero, one], [num(-1), one]);
    case 'root': {
      // t runs between square numbers.
      const [b, sign, start, end] = rng.pick<readonly [number, 1 | -1, Expr, Expr]>([
        [9, 1, zero, num(4)],
        [16, 1, zero, num(3)],
        [1, 1, zero, sqrt(num(3))],
        [4, 1, zero, sqrt(num(5))],
        [25, -1, zero, num(3)],
        [25, -1, zero, num(4)],
        [25, -1, num(3), num(5)],
      ]);
      return between(rng.chance(0.7) ? power(1, 1, 2) : power(1, -1, 2), square(b, sign), rng.pick([1, 3, 6]), [start, end]);
    }
    case 'fraction':
      return between(rng.chance(0.7) ? power(1, -1) : power(1, -2), square(rng.int(1, 5)), rng.pick([1, 2, 4, 6]), [zero, one], [zero, two], [one, two], [one, num(3)]);
    case 'exp':
      return between(exponential(), square(0, rng.pick([1, -1])), rng.pick([1, 2, 4, 6]), [zero, one], [zero, two], [one, two]);
    case 'sine':
      return rng.chance(0.5)
        ? between(rng.chance(0.7) ? power(1, n) : exponential(), SINE, rng.pick([1, n + 1]), [zero, quarter], [zero, partOfPi(1, 6)], [partOfPi(1, 6), quarter])
        : between(rng.chance(0.7) ? power(1, n) : exponential(), COSINE, rng.pick([1, n + 1]), [zero, quarter], [zero, partOfPi(1, 3)], [zero, PI]);
    case 'logarithm':
      return between(power(1, rng.int(1, 3)), LOGARITHM, rng.pick([1, 2, 4]), [one, E], [one, exp(two)], [E, exp(two)]);
    case 'growth':
      return between(rng.chance(0.5) ? power(1, -1) : power(1, 2), growth(rng.int(1, 3)), rng.pick([1, 3]), [zero, ln(two)], [zero, ln(num(3))], [zero, one]);
  }
}

/** 2x dx, −dt or dx. Only a sum needs parentheses in front of a differential. */
function timesDifferential(e: Expr, variable: string): string {
  if (isOneExpr(e)) return t`\mathrm{d}${variable}`;
  return isOneExpr(simplify(neg(e))) ? t`-\mathrm{d}${variable}` : t`${e.kind === 'add' ? W(e) : L(e)}\,\mathrm{d}${variable}`;
}

function substitutionTask(rng: Rng): NumberTask {
  for (;;) {
    const { outer, inner, k, a, b } = drawSubstitution(rng);
    const whole = besideInner(outer, inner, k);
    const ratio = simplify(div(num(k), inner.c));
    const h = simplify(mul(ratio, substitute(outer.f, 'x', T)));
    const [from, to] = [a, b].map((x0) => valueAt(inner.g, x0)) as [Expr, Expr];
    const integration = integrate(h, 't');
    if (!integration) continue;
    const H = atLimits(integration.result, [from, to], 't');
    const value = exactValue(sub(valueAt(H, to, 't'), valueAt(H, from, 't')));
    if (!isClean(value)) continue;
    const { text, spec } = exactAnswer(value);
    const [g, F] = [inner.g, whole.F].map((e) => tidy(e, 'x')) as [Expr, Expr];
    const beside = simplify(mul(num(k), inner.p));
    const differential = t`\mathrm{d}t = ${timesDifferential(derivative(inner.g), 'x')}`;
    const replaced = isOneExpr(ratio) ? '' : ` Derfor er $${timesDifferential(beside, 'x')} = ${timesDifferential(ratio, 't')}$.`;
    const inT = integralFrom(from, to, W(h), 't');
    const line = (x0: Expr): string => t`x = ${L(x0)}: &\quad t = ${equalities(...valueSteps(g, x0))}`;
    const old = sub(substitute(H, 't', b), substitute(H, 't', a));
    return {
      prompt: `Beregn integralet. ${text}`,
      given: `I = ${integralFrom(a, b, W(tidy(whole.f, 'x')))}`,
      answer: { label: 'I =', name: 'Integralets værdi', expected: value, ...spec },
      mistakes: mistakesBetween({ f: whole.f, F: whole.F, wrong: sumOf([whole]).wrong }, a, b, [{ id: 'intOldLimits', expr: old }]),
      hints: [
        'Se efter en indre funktion, hvis afledte står ved siden af, når du ser bort fra en konstant.',
        t`Prøv med $t = ${L(g)}$. Så er $${differential}$.`,
        t`Grænserne skal følge med: $x = ${L(a)}$ giver $t = ${L(from)}$, og $x = ${L(b)}$ giver $t = ${L(to)}$.`,
        `Med den nye variabel er integralet $${inT}$.`,
      ],
      solution: [
        { title: 'Vælg en ny variabel', text: t`Sæt $t = ${L(g)}$. Så er $${differential}$.${replaced}` },
        { title: 'Omregn grænserne', text: 'Grænserne hører til $x$, så de skal skiftes sammen med variablen.', latex: t`\begin{aligned} ${line(a)} \\ ${line(b)} \end{aligned}` },
        { title: 'Integrér med den nye variabel', latex: `I = ${equalities(inT, ...evaluated(H, from, to, 't'))}` },
        { title: 'Kontrol', text: t`Skrevet tilbage til $x$ er stamfunktionen $F(x) = ${L(F)}$. Den kan efterprøves ved differentiation, og med de gamle grænser giver den det samme.`, latex: `${at('F', b)} - ${at('F', a)} = ${equalities(...evaluated(F, a, b).slice(1))}` },
      ],
      skills: ['int.definite', 'int.substitution'],
    };
  }
}

/** Why the integrand calls for integration by parts. ln(x)/x² is a product too, but does not look like one. */
export const productHint = (u: Expr, dv: Expr): RichText =>
  `${L(dv).startsWith('\\frac') ? t`Brøken er også et produkt: $${L(simplify(mul(u, dv)))} = ${W(u)}\cdot ${L(dv)}$. Ingen` : 'Integranden er et produkt, men ingen'} af faktorerne er den afledte af en indre funktion i den anden. Prøv partiel integration.`;

function drawProduct(rng: Rng): { readonly product: Product; readonly a: Expr; readonly b: Expr } {
  const between = (product: Product, ...pairs: ReadonlyArray<readonly [Expr, Expr]>): ReturnType<typeof drawProduct> => {
    const [a, b] = rng.pick(pairs);
    return { product, a, b };
  };
  const [zero, one, two] = [num(0), num(1), num(2)];
  const line = (k: number, b: number): Expr => simplify(add(mul(num(k), X), num(b)));
  const shift = rng.chance(0.5) ? rng.nonZero(-3, 3) : 0;
  switch (rng.weighted([['exp', 4], ['sine', 3], ['cosine', 3], ['logarithm', 5]] as const)) {
    case 'exp': {
      const slope = rng.pick([1, 2, -1]);
      return between(productWith(slope === 2 ? line(rng.pick([2, 4]), 0) : line(rng.int(1, 3), shift), exponential(), num(slope)), [zero, one],...(slope === 2 ? [] : [[zero, two] as const]));
    }
    case 'sine':
      return rng.chance(0.6)
        ? between(productWith(line(rng.int(1, 3), shift), sine()), [zero, PI], [zero, partOfPi(1, 2)])
        : between(productWith(line(rng.pick([2, 4]), 0), sine(), two), [zero, partOfPi(1, 2)], [zero, partOfPi(1, 4)]);
    case 'cosine':
      return rng.chance(0.6)
        ? between(productWith(line(rng.int(1, 3), shift), cosine()), [zero, PI], [zero, partOfPi(1, 2)])
        : between(productWith(line(rng.pick([2, 4]), 0), cosine(), two), [zero, partOfPi(1, 4)], [zero, partOfPi(1, 2)]);
    case 'logarithm':
      return rng.weighted([
        [() => between(withLogarithm(rng.int(1, 4), 0), [one, E], [one, two], [one, num(3)], [one, exp(two)], [two, num(4)]), 3],
        [() => between(withLogarithm(rng.pick([1, 2, 4]), 1), [one, E], [one, two], [one, num(3)]), 3],
        [() => between(withLogarithm(rng.pick([3, 9]), 2), [one, E], [one, two]), 1],
        [() => between(withLogarithm(rng.int(1, 3), -2), [one, E], [one, two]), 1],
      ])();
  }
}

function partsTask(rng: Rng): NumberTask {
  for (;;) {
    const { product, a, b } = drawProduct(rng);
    const { u, dv } = product;
    const whole = byParts(product);
    const [du, v] = [derivative(u), integrate(dv)!.result];
    const rest = tidy(simplify(mul(du, v)), 'x');
    const [uv, V] = [tidy(simplify(mul(u, v)), 'x'), integrate(rest)!.result];
    const [first, last] = [uv, V].map((e) => exactValue(sub(valueAt(e, b), valueAt(e, a)))) as [Expr, Expr];
    const value = exactValue(sub(first, last));
    if (!isClean(value)) continue;
    const { text, spec } = exactAnswer(value);
    const alone = isOneExpr(dv);
    const choice = t`Vælg $u(x) = ${L(u)}$ og $v'(x) = ${L(dv)}$. Så er $u'(x) = ${L(du)}$ og $v(x) = ${L(v)}$.`;
    const formula = t`\int_a^b u\cdot v'\,\mathrm{d}x = \bigl[u\cdot v\bigr]_a^b - \int_a^b u'\cdot v\,\mathrm{d}x`;
    return {
      prompt: `Beregn integralet. ${text}`,
      given: `I = ${integralFrom(a, b, W(tidy(whole.f, 'x')))}`,
      answer: { label: 'I =', name: 'Integralets værdi', expected: value, ...spec },
      mistakes: mistakesBetween({ f: whole.f, F: whole.F, wrong: sumOf([whole]).wrong }, a, b),
      hints: [
        alone ? t`Skriv integranden som $${W(u)}\cdot 1$, og brug partiel integration.` : productHint(u, dv),
        `$${formula}$. Vælg $u$, så $u'$ er enklere end $u$.`,
        choice,
        `Det første led giver $${bracket(uv, a, b)} = ${L(first)}$. Så mangler du kun at trække $${integralFrom(a, b, W(rest))}$ fra.`,
      ],
      solution: [
        { title: "Vælg $u$ og $v'$", text: `${alone ? t`Integranden er $${W(u)}\cdot 1$. ` : ''}${choice}` },
        { title: 'Brug formlen for partiel integration', latex: `I = ${bracket(uv, a, b)} - ${integralFrom(a, b, W(rest))}` },
        { title: 'Beregn det første led', latex: equalities(...evaluated(uv, a, b)) },
        { title: 'Beregn det sidste integral', latex: equalities(integralFrom(a, b, W(rest)), ...evaluated(V, a, b)) },
        { title: 'Træk fra', latex: `I = ${equalities(`${L(first)} - ${W(last)}`, L(value))}` },
      ],
      skills: ['int.definite', 'int.parts'],
    };
  }
}

export const methodTask = (rng: Rng): NumberTask => (rng.chance(0.55) ? substitutionTask(rng) : partsTask(rng));

// ---------- Level 4: mean values ----------

const MEAN = t`m = \frac{1}{b - a}\int_a^b f(x)\,\mathrm{d}x`;
const RANGE = Array.from({ length: 201 }, (_, i) => i / 200);

/** The mean value lies between the smallest and the largest value of the function. */
function rangeStep(f: Expr, [a, b]: readonly [number, number], mean: Expr): SolutionStep {
  const values = RANGE.map((s) => compile(f)(a + s * (b - a)));
  return {
    title: 'Kontrol',
    text: `En middelværdi ligger mellem den mindste og den største funktionsværdi. Her er de ${about(Math.min(...values))} og ${about(Math.max(...values))}, og middelværdien er ${about(evaluate(mean, {}))}.`,
  };
}

/** What the mistakes with the mean, the limits and the antiderivative give. */
function meanMistakes(integrand: Integrand, a: Expr, b: Expr, value: Expr): MistakePattern[] {
  const length = simplify(sub(b, a));
  const { f } = integrand;
  return [
    { id: 'intMeanNoDivision', expr: value },
    { id: 'intMeanEndpoints', expr: div(add(substitute(f, 'x', a), substitute(f, 'x', b)), num(2)) },
    ...(isZeroExpr(a) || isZeroExpr(b) ? [] : [{ id: 'intMeanWrongLength', expr: div(value, b) }]),
    ...mistakesBetween(integrand, a, b).map((m) => ({ id: m.id, expr: div(m.expr, length) })),
  ];
}

function pureMeanTask(rng: Rng): NumberTask {
  const meanOf = (value: Expr, a: Expr, b: Expr): Expr => exactValue(div(value, sub(b, a)));
  const { integrand, a, b, value, step, F } = drawBetween(rng, powersBetween, (v, limited) => size(sub(limited.b, limited.a)) > 1 && isClean(v) && isClean(meanOf(v, limited.a, limited.b)));
  const mean = meanOf(value, a, b);
  const length = simplify(sub(b, a));
  const { text, spec } = exactAnswer(mean);
  return {
    prompt: t`Bestem middelværdien $m$ af $f$ på intervallet fra $x = ${L(a)}$ til $x = ${L(b)}$. ${text}`,
    given: `f(x) = ${L(step.expr)}`,
    answer: { label: 'm =', name: 'Middelværdien', expected: mean, ...spec },
    mistakes: meanMistakes(integrand, a, b, value),
    hints: [
      `Middelværdien er integralet divideret med intervallets længde: $${MEAN}$.`,
      `Intervallets længde er $${L(b)} - ${W(a)} = ${L(length)}$, og en stamfunktion til $f$ er $F(x) = ${L(F)}$.`,
      `Integralet er $${integralFrom(a, b, 'f(x)')} = ${L(value)}$.`,
    ],
    solution: [
      antiderivativeStep(step, F),
      ...limitSteps(F, a, b),
      { title: 'Divider med intervallets længde', latex: t`m = \frac{I}{${L(b)} - ${W(a)}} = ${equalities(t`\frac{1}{${L(length)}}\cdot ${W(value)}`, L(mean))}` },
      rangeStep(integrand.f, [evaluate(a, {}), evaluate(b, {})], mean),
    ],
    skills: skillsOf(step, 'int.definite'),
  };
}

/** A quantity f(t) for 0 ≤ t ≤ length whose mean is asked for. The integrand is written in x, like the others. */
interface Situation {
  readonly text: RichText;
  readonly name: string;
  readonly integrand: Integrand;
  readonly length: number;
  /** What the integral itself means, such as an energy. */
  readonly total?: (integral: number) => RichText;
}

function drawSituation(rng: Rng): Situation {
  const halfDay = (top: number): Part => withLinear(sine(), top, partOfPi(1, 12), 0);
  switch (rng.int(1, 4)) {
    case 1:
      return {
        text: t`Temperaturen i et drivhus er $T(t)$ (°C), hvor $t$ er antallet af timer efter kl. 6. Bestem gennemsnitstemperaturen $m$ fra kl. 6 til kl. 18.`,
        name: 'T',
        integrand: sumOf([power(rng.int(12, 18), 0), halfDay(2 * rng.int(2, 6))]),
        length: 12,
      };
    case 2:
      return {
        text: t`Et solcelleanlæg leverer effekten $P(t)$ (kW), hvor $t$ er antallet af timer efter solopgang. Bestem den gennemsnitlige effekt $m$ i de $12$ timer, solen er oppe.`,
        name: 'P',
        integrand: sumOf([halfDay(rng.pick([3, 4, 5, 6, 8]))]),
        length: 12,
        total: (energy) => `Integralet selv er den producerede energi, ${about(energy)} kWh.`,
      };
    case 3: {
      const [tau, periods] = [rng.pick([2, 3, 4]), rng.int(2, 3)];
      return {
        text: t`Koncentrationen af et lægemiddel i blodet er $c(t)$ (mg/L), hvor $t$ er antallet af timer efter en indsprøjtning. Bestem den gennemsnitlige koncentration $m$ i de første $${tau * periods}$ timer.`,
        name: 'c',
        integrand: sumOf([withLinear(exponential(), 2 * rng.int(2, 6), num(-1, tau), 0)]),
        length: tau * periods,
      };
    }
    default: {
      // t − t²/T: the lift starts with an acceleration of 1 m/s² and stops after T seconds. Its largest speed is T/4.
      const length = rng.pick([8, 9, 10, 12, 15]);
      return {
        text: t`En elevator kører fra en etage til en anden på $${length}$ sekunder. Undervejs er farten $v(t)$ (m/s) efter $t$ sekunder. Bestem den gennemsnitlige fart $m$.`,
        name: 'v',
        integrand: sumOf([power(1, 1), power(num(-1, length), 2)]),
        length,
        total: (distance) => `Integralet selv er den kørte strækning, ${about(distance)} m.`,
      };
    }
  }
}

function situationTask(rng: Rng): NumberTask {
  const { text, name, integrand, length, total } = drawSituation(rng);
  const [a, b] = [num(0), num(length)];
  const { step, result: F } = integrate(substitute(integrand.f, 'x', T), 't')!;
  const value = exactValue(sub(valueAt(F, b, 't'), valueAt(F, a, 't')));
  const mean = exactValue(div(value, b));
  const f = L(step.expr);
  return {
    prompt: `${text} Skriv tallet eksakt eller med mindst to decimaler.`,
    given: t`${name}(t) = ${f},\quad 0 \le t \le ${length}`,
    answer: { label: 'm =', name: 'Middelværdien', expected: mean, decimals: 2 },
    mistakes: meanMistakes(integrand, a, b, value),
    hints: [
      `Middelværdien er integralet divideret med intervallets længde: $${MEAN.replaceAll('x', 't').replace('f(', `${name}(`)}$.`,
      `En stamfunktion er $F(t) = ${L(F)}$.`,
      `Indsæt grænserne: $${at('F', b)} = ${L(valueAt(F, b, 't'))}$ og $F(0) = ${L(valueAt(F, a, 't'))}$.`,
    ],
    solution: [
      antiderivativeStep(step, F, 't'),
      ...limitSteps(F, a, b, { variable: 't' }),
      { title: 'Divider med intervallets længde', ...(total ? { text: total(evaluate(value, {})) } : {}), latex: withDecimal(`m = ${equalities(t`\frac{1}{${length}}\cdot ${W(value)}`, L(mean))}`, evaluate(mean, {})) },
      rangeStep(integrand.f, [0, length], mean),
    ],
    skills: skillsOf(step, 'int.definite'),
  };
}

export const meanTask = (rng: Rng): NumberTask => (rng.chance(0.4) ? pureMeanTask(rng) : situationTask(rng));
