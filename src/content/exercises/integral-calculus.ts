/**
 * Exercises on integration. Hints and solutions come from the engine's
 * integration trace. An antiderivative is checked by differentiating it, so
 * every correct way of writing one is accepted.
 */
import { exactValue } from '@/engine/calculus/exactValue.ts';
import { isFn, partsOf, startsWithMinus, termsOf } from '@/engine/calculus/integrandForms.ts';
import type { IntStep } from '@/engine/calculus/integrate.ts';
import { integrate, intRulesUsed } from '@/engine/calculus/integrate.ts';
import { compile, evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, isOneExpr, mul, neg, num, PI, sub, substitute, sym } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { Difficulty, ExerciseGenerator, ExerciseInstance, RichText, SolutionStep } from '@/engine/generation/types.ts';
import { antiderivativeProblem } from '@/engine/ode/verify.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { axisTask, lineAndParabolaTask, severalPiecesTask } from './areas.ts';
import { buildAnswers, explanations, L } from './build.ts';
import { exerciseType } from './catalog.ts';
import type { NumberTask } from './definite-integrals.ts';
import { essential, firstTerm, integralTask, meanTask, methodTask, productHint, ruleHint, skillsOf } from './definite-integrals.ts';
import { W } from './derivative-text.ts';
import type { Domain, Integrand } from './integrands.ts';
import { cleanPower, cosine, exponential, linearInner, POSITIVE, power, powers, productIntegrand, sine, standardFunctions, substitution, sumOf, withLinear } from './integrands.ts';
import { explainIntegral, INT_RULE_FORMULA, integrationCheck, intPartsHint, intStructureHint } from './integral-text.ts';
import { at, equalities, tall, valueAt, valueSteps } from './integral-values.ts';

const t = String.raw;
const C = sym('C');
const T = sym('t');

export const INTEGRAL_MISTAKES: Readonly<Record<string, RichText>> = {
  intDifferentiated: t`Du har differentieret. En stamfunktion findes den anden vej: Når du differentierer $F$, skal du få integranden.`,
  intOldExponent: t`Du har divideret med den gamle eksponent. Læg først $1$ til eksponenten, og divider så med den *nye*: $\int x^n\,\mathrm{d}x = \frac{1}{n+1}\,x^{n+1}$.`,
  intNoRaise: t`Eksponenten er ikke talt op. Læg $1$ til eksponenten, og divider med den nye, f.eks. $\int x^2\,\mathrm{d}x = \frac{1}{3}x^3$.`,
  intNotDivided: t`Eksponenten er talt op, men du mangler at dividere med den nye eksponent. Differentiér dit svar: Så kommer eksponenten ned foran som en ekstra faktor.`,
  intConstantTerm: t`Et konstant led har også en stamfunktion: $\int k\,\mathrm{d}x = kx$. Konstanter forsvinder kun, når man differentierer.`,
  intReciprocal: t`Stamfunktionen til $\frac{1}{x}$ er $\ln|x|$. Udtrykket $-\frac{1}{x^2}$ er den afledte af $\frac{1}{x}$, altså den forkerte vej.`,
  intLogOfPower: t`Det giver ikke en logaritme, bare fordi noget står i en nævner. $\ln|g(x)|$ er kun stamfunktion til $\frac{g'(x)}{g(x)}$. Differentiér dit svar, og sammenlign med integranden.`,
  intFactorwise: t`Et produkt eller en brøk kan ikke integreres faktor for faktor. Differentiér dit svar med produktreglen: Det giver ikke integranden.`,
  intTrigSign: t`Tjek fortegnet: $\int \sin(x)\,\mathrm{d}x = -\cos(x)$, fordi $(-\cos(x))' = \sin(x)$. Derimod er $\int \cos(x)\,\mathrm{d}x = \sin(x)$ uden minus.`,
  intExpPower: t`Potensreglen gælder kun, når $x$ står i grundtallet. I $\mathrm{e}^x$ står $x$ i eksponenten, og $\int \mathrm{e}^x\,\mathrm{d}x = \mathrm{e}^x$.`,
  intBaseFactor: t`Når $a^x$ differentieres, ganges der med $\ln(a)$. Når den integreres, skal der derfor *divideres* med $\ln(a)$.`,
  intInnerForgotten: t`Differentiér dit svar: Kædereglen giver en ekstra faktor fra den indre funktion. Den faktor skal du dividere med.`,
  intInnerMultiplied: t`Du har ganget med faktoren fra den indre funktion. Det gør man, når man differentierer. Når man integrerer, skal der *divideres* med den.`,
  intFactorLeft: t`Faktoren ved siden af den sammensatte funktion er brugt, når $g'(x)\,\mathrm{d}x$ er erstattet af $\mathrm{d}t$. Den skal ikke stå i resultatet.`,
  intPartsSign: t`Tjek fortegnet foran det sidste integral: $\int u\cdot v'\,\mathrm{d}x = u\cdot v - \int u'\cdot v\,\mathrm{d}x$. Pas især på, når $v$ selv har et minus.`,
  intPartsMissing: t`Det er kun det første led, $u\cdot v$. Integralet af $u'\cdot v$ skal trækkes fra.`,
  intPartsOnce: t`Det sidste integral er selv et produkt, og dets faktorer kan ikke integreres hver for sig. Brug partiel integration én gang til.`,
  intConstantIsValue: t`$C$ er kun lig med funktionsværdien i punktet, hvis resten af udtrykket er $0$ der. Sæt punktet ind, og husk, at $\mathrm{e}^0 = 1$ og $\cos(0) = 1$.`,
  intConstantSign: t`Tjek ligningen for $C$: Værdien af resten af udtrykket skal trækkes fra funktionsværdien i punktet.`,
  intConstantMissing: t`Det er en stamfunktion, men den har ikke den rigtige værdi i punktet. Læg en konstant $C$ til, og bestem den ud fra betingelsen.`,
  intLimitsSwapped: t`Du har trukket værdierne fra hinanden i den forkerte rækkefølge. Værdien ved den øvre grænse kommer først: $F(b) - F(a)$.`,
  intLowerIgnored: t`Du har kun regnet med den øvre grænse. $F(a)$ skal trækkes fra, og den er ikke altid $0$, heller ikke når $a = 0$: $\mathrm{e}^0 = 1$ og $\cos(0) = 1$.`,
  intLimitsAdded: t`Du har lagt de to værdier sammen. De skal trækkes fra hinanden: $F(b) - F(a)$. Pas på fortegnet, når $F(a)$ er negativ.`,
  intIntegrandValues: t`Du har sat grænserne ind i integranden. De skal sættes ind i en stamfunktion til den: $F(b) - F(a)$.`,
  intOldLimits: t`Grænserne hører til $x$. Når du skifter til $t = g(x)$, løber $t$ fra $g(a)$ til $g(b)$. Vil du beholde de gamle grænser, skal stamfunktionen først skrives tilbage til $x$.`,
  intMeanNoDivision: t`Det er integralet. Middelværdien får du ved at dividere det med intervallets længde, $b - a$.`,
  intMeanEndpoints: t`Det er gennemsnittet af værdierne i de to endepunkter. Middelværdien tager alle funktionsværdier i intervallet med: $m = \frac{1}{b-a}\int_a^b f(x)\,\mathrm{d}x$.`,
  intMeanWrongLength: t`Integralet skal divideres med intervallets længde $b - a$, ikke med den øvre grænse.`,
  intAreaSigned: t`Det er integralet. Grafen ligger under aksen, så integralet er negativt. Et areal er positivt, så fortegnet skal skiftes.`,
  intAreaNotSplit: t`Du har integreret over det hele på én gang, og så tæller stykkerne med hvert sit fortegn. Del intervallet ved skæringerne, og læg arealerne sammen.`,
  intAreaPieces: t`Du har kun fået en del af området med. Det består af flere stykker, og deres arealer skal lægges sammen.`,
  intAreaReversed: t`Et areal kan ikke være negativt. Du har trukket den øverste funktion fra den nederste. Byt om på dem.`,
  intAreaOneGraph: t`Du har kun brugt den ene graf. Området er begrænset af dem begge, så tjek for hvert stykke, hvad der er øverst, og hvad der er nederst.`,
  intAreaParentheses: t`Når den nederste funktion trækkes fra, skal alle dens led skifte fortegn. Sæt den i parentes, før du trækker fra.`,
  intAreaWrongRegion: t`Du har fundet området mellem graferne og $y$-aksen. Det rigtige område ligger under begge grafer og hviler på $x$-aksen. Lav en skitse.`,
};

// ---------- Shared helpers ----------

const withDomain = (f: string, domain: Domain | undefined): string => (domain ? t`${f},\quad ${domain.latex}` : f);
/** Where x > 0, an answer such as √(x²) for x is right too. */
const validity = (domain: Domain | undefined): { readonly positive?: true } => (domain === POSITIVE ? { positive: true } : {});

/** The argument of a logarithm with bars, as in ln|3x − 1|. */
function barsArgument(e: Expr): Expr | null {
  if (isFn(e, 'ln') && isFn(e.arg, 'abs')) return e.arg.arg;
  return partsOf(e).map(barsArgument).find((u) => u !== null) ?? null;
}

/** −(x − 3) as 3 − x. */
function negative(u: Expr): Expr {
  const terms = termsOf(simplify(neg(u)));
  return add(...terms.filter((e) => !startsWithMinus(e)), ...terms.filter(startsWithMinus));
}

/** What ln|u| is where f is considered. */
function barsNote(F: Expr, { latex, inside }: Domain): RichText {
  const u = barsArgument(F);
  if (!u) return '';
  return ` Da $${latex}$, er $\\ln|${L(u)}| = ${compile(u)(inside) > 0 ? tall(`\\ln(${L(u)})`) : tall(`\\ln(${L(negative(u))})`)}$.`;
}

// ---------- All antiderivatives ----------

const POOLS: Record<Difficulty, (rng: Rng) => Integrand> = { 1: powers, 2: standardFunctions, 3: linearInner, 4: substitution, 5: productIntegrand };

/** Rules that need no formula in a hint. */
const STRUCTURE = ['sum', 'constantMultiple', 'rewrite'];

/** The table rules the terms need, as formulas. */
function formulasHint(step: IntStep): RichText {
  const formulas = [...intRulesUsed(step)].filter((rule) => !STRUCTURE.includes(rule)).map((rule) => `$${INT_RULE_FORMULA[rule]}$`);
  return `Du får brug for ${formulas.length > 1 ? `${formulas.slice(0, -1).join(', ')} og ${formulas.at(-1)}` : formulas[0]}.`;
}

/** The power rule with the exponent of the integrand. */
function exponentHint({ parts: { n } }: IntStep): RichText {
  const raised = simplify(add(n!, num(1)));
  return `Den nye eksponent er $${L(n!)} + 1 = ${L(raised)}$. At dividere med den er det samme som at gange med $${L(simplify(div(num(1), raised)))}$.`;
}

function antiderivativeHints(step: IntStep, level: Difficulty): RichText[] {
  const main = essential(step);
  if (level === 4) return ['Se efter en indre funktion, hvis afledte står ved siden af, når du ser bort fra en konstant.', intStructureHint(main), intPartsHint(main)!];
  if (level === 5) {
    const alone = isOneExpr(main.parts.dv!);
    return [
      alone ? intStructureHint(main) : productHint(main.parts.u!, main.parts.dv!),
      `$${INT_RULE_FORMULA.parts}$. Vælg $u$, så $u'$ er enklere end $u$. ${isFn(main.parts.u!, 'ln') ? t`Logaritmen er et godt valg, for $(\ln(x))' = \frac{1}{x}$.` : 'Et polynomium er et godt valg, for graden falder, når det differentieres.'}`,
      intPartsHint(main)!,
    ];
  }
  const sum = main.rule === 'rewrite' ? essential(main.children[0]!) : main;
  if (sum.rule === 'sum') return [sum === main ? intStructureHint(main) : `Skriv integranden som en sum af led. $${L(main.expr)} = ${L(main.parts.rewritten!)}$.`, formulasHint(sum), firstTerm(sum)];
  return [intStructureHint(main), ruleHint(main), intPartsHint(main) ?? exponentHint(main)];
}

function generateAntiderivative(seed: number, difficulty: Difficulty): ExerciseInstance {
  const { f, domain, wrong, wrongTerm = [] } = POOLS[difficulty](createRng(seed));
  const { step, result } = integrate(f)!;
  const answers = buildAnswers([{ kind: 'expression', label: 'F(x) =', name: 'Alle stamfunktioner', expected: add(result, C), ode: antiderivativeProblem(f, undefined, domain?.inside), ...validity(domain) }], [...wrong, ...wrongTerm]);
  return {
    key: { generator: 'antiderivative', difficulty, seed },
    prompt: 'Bestem alle stamfunktioner $F$ til $f$. Skriv den vilkårlige konstant som $C$.',
    given: withDomain(`f(x) = ${L(step.expr)}`, domain),
    answers,
    hints: antiderivativeHints(step, difficulty),
    solution: [
      explainIntegral(step),
      integrationCheck(step),
      { title: 'Alle stamfunktioner', text: `Læg en vilkårlig konstant til.${domain ? barsNote(result, domain) : ''}`, latex: answers[0]!.latex },
    ],
    skills: skillsOf(step),
    mistakeExplanations: explanations(answers, INTEGRAL_MISTAKES),
  };
}

export const antiderivativeGenerator: ExerciseGenerator = {
  ...exerciseType('antiderivative'),
  generate: generateAntiderivative,
};

// ---------- One antiderivative ----------

/** An integrand and the value its antiderivative has at a point. */
interface Condition {
  readonly integrand: Integrand;
  readonly x0: Expr;
  readonly y0: Expr;
}

/** The mistakes with the constant, and wrong antiderivatives with a constant that fits the point. */
function constantMistakes({ integrand: { F, wrong, wrongTerm = [] }, x0, y0 }: Condition): MistakePattern[] {
  const value = valueAt(F, x0);
  return [
    { id: 'intConstantIsValue', expr: add(F, y0) },
    { id: 'intConstantMissing', expr: F },
    { id: 'intConstantSign', expr: add(F, simplify(sub(value, y0))) },
    ...[...wrong, ...wrongTerm].map((m) => ({ id: m.id, expr: add(m.expr, sub(y0, substitute(m.expr, 'x', x0))) })).filter((m) => Number.isFinite(evaluate(substitute(m.expr, 'x', num(3, 2)), {}))),
  ];
}

/** From all antiderivatives to the one with F(x₀) = y₀. */
function constantSteps(step: IntStep, F: Expr, x0: Expr, y0: Expr, name = 'F', variable = 'x'): SolutionStep[] {
  const value = valueAt(F, x0, variable);
  const c = exactValue(sub(y0, value));
  const whole = L(add(F, c));
  return [
    { title: 'Find alle stamfunktioner', latex: `${name}(${variable}) = ${L(add(F, C))}`, children: [explainIntegral(step, variable)] },
    { title: 'Indsæt betingelsen', latex: `${at(name, x0)} = ${equalities(...valueSteps(F, x0, variable).map((s) => `${s} + C`))}` },
    { title: 'Bestem $C$', latex: t`${L(add(value, C))} = ${L(y0)} \quad\Leftrightarrow\quad C = ${equalities(`${L(y0)} - ${W(value)}`, L(c))}` },
    { title: 'Resultat', text: `Kontrol: $${at(name, x0)} = ${L(add(value, c))} = ${L(y0)}$, som det skal være.`, latex: `${name}(${variable}) = ${whole}` },
  ];
}

/** Powers whose antiderivatives have whole coefficients, and a point where they are easy to work out. */
function drawPowerCondition(rng: Rng): { readonly integrand: Integrand; readonly x0: Expr } {
  const sign = (): number => rng.pick([1, -1]);
  /** (n + 1)·k·xⁿ. */
  const whole = (n: number, k: number): ReturnType<typeof power> => power((n + 1) * k, n);
  switch (rng.weighted([['polynomial', 5], ['root', 3], ['negative', 2], ['reciprocal', 2]] as const)) {
    case 'polynomial': {
      const [m, n] = rng.shuffle([0, 1, 2, 3]).slice(0, 2).sort((a, b) => b - a) as [number, number];
      return { integrand: sumOf([whole(m, rng.int(1, 3)), whole(n, sign() * rng.int(1, 4))]), x0: num(rng.pick(m > 2 ? [-1, 1, 2] : [-2, -1, 1, 2, 3])) };
    }
    case 'root':
      return { integrand: sumOf([rng.chance(0.6) ? power(3 * rng.int(1, 3), 1, 2) : power(rng.int(1, 5), -1, 2), whole(rng.int(0, 1), sign() * rng.int(1, 3))], POSITIVE), x0: num(rng.pick([1, 4, 9])) };
    case 'negative': {
      const x0 = rng.int(1, 3);
      return { integrand: sumOf([power(sign() * x0 * rng.int(1, 4), -2), whole(rng.int(0, 2), rng.int(1, 2))], POSITIVE), x0: num(x0) };
    }
    case 'reciprocal':
      return { integrand: sumOf([whole(rng.int(1, 3), rng.int(1, 3)), power(sign() * rng.int(1, 6), -1)], POSITIVE), x0: num(1) };
  }
}

/** Standard functions of ax + b with a point where they have whole values. */
function drawLinearCondition(rng: Rng): { readonly integrand: Integrand; readonly x0: Expr } {
  const a = rng.int(2, 4);
  const k = rng.int(1, 3);
  const at0 = (n: number, d: number): Expr => simplify(mul(num(n, d), PI));
  const above = (b: number): Domain => ({ latex: `x > ${L(num(-b, a))}`, inside: (1 - b) / a });
  switch (rng.weighted([['exp', 3], ['sine', 3], ['cosine', 2], ['power', 2], ['root', 2], ['reciprocal', 2]] as const)) {
    case 'exp': {
      const slope = rng.pick([a, -1, -a]);
      return { integrand: sumOf([withLinear(exponential(), Math.abs(slope) * k, num(slope), 0)]), x0: num(0) };
    }
    case 'sine':
      return { integrand: sumOf([withLinear(sine(), a * k, num(a), 0)]), x0: rng.chance(0.6) ? num(0) : at0(1, a) };
    case 'cosine':
      return { integrand: sumOf([withLinear(cosine(), a * k, num(a), 0)]), x0: at0(1, 2 * a) };
    case 'power': {
      const [n, x0] = [rng.int(2, 3), rng.int(1, 2)];
      return { integrand: sumOf([withLinear(power(1, n), a * (n + 1), num(a), rng.pick([1, 2, -1]) - a * x0)]), x0: num(x0) };
    }
    case 'root': {
      const [x0, root] = [rng.int(1, 3), rng.int(1, 2)];
      const b = root ** 2 - a * x0;
      return { integrand: sumOf([rng.chance(0.5) ? withLinear(power(1, 1, 2), a % 2 === 0 ? (3 * a) / 2 : 3 * a, num(a), b) : withLinear(power(1, -1, 2), a * k, num(a), b)], above(b)), x0: num(x0) };
    }
    case 'reciprocal': {
      // ln 1 = 0, so the other term decides the constant.
      const x0 = rng.int(1, 2);
      return { integrand: sumOf([withLinear(power(1, -1), a * k, num(a), 1 - a * x0), cleanPower(rng, rng.int(0, 2))], above(1 - a * x0)), x0: num(x0) };
    }
  }
}

/** A condition where the constant is neither 0 nor the given value. */
function drawCondition(rng: Rng, draw: (rng: Rng) => { readonly integrand: Integrand; readonly x0: Expr }): Condition {
  for (;;) {
    const { integrand, x0 } = draw(rng);
    const y0 = simplify(add(valueAt(integrand.F, x0), num(rng.nonZero(-9, 9))));
    const value = evaluate(y0, {});
    if (Math.abs(evaluate(substitute(integrand.F, 'x', x0), {})) > 1e-9 && value !== 0 && Math.abs(value) <= 40) return { integrand, x0, y0 };
  }
}

function pointTask(rng: Rng, seed: number, difficulty: 1 | 2): ExerciseInstance {
  const condition = drawCondition(rng, difficulty === 1 ? drawPowerCondition : drawLinearCondition);
  const { integrand, x0, y0 } = condition;
  const { step, result } = integrate(integrand.f)!;
  const c = exactValue(sub(y0, valueAt(result, x0)));
  const answers = buildAnswers(
    [{ kind: 'expression', label: 'F(x) =', name: 'Stamfunktionen gennem punktet', expected: add(result, c), ode: antiderivativeProblem(integrand.f, { x0, y0 }, integrand.domain?.inside), ...validity(integrand.domain) }],
    constantMistakes(condition),
  );
  const main = essential(step);
  return {
    key: { generator: 'antiderivative-point', difficulty, seed },
    prompt: t`Bestem den stamfunktion $F$ til $f$, hvis graf går gennem punktet $${tall(t`P(${L(x0)},\,${L(y0)})`)}$.`,
    given: withDomain(`f(x) = ${L(step.expr)}`, integrand.domain),
    answers,
    hints: [
      'Find først alle stamfunktioner med konstanten $C$. Punktet bestemmer, hvilken af dem der er den rigtige.',
      main.rule === 'sum' ? firstTerm(main) : ruleHint(main),
      `Alle stamfunktioner er $F(x) = ${L(add(result, C))}$.`,
      t`Indsæt punktet: $${L(add(valueAt(result, x0), C))}$ skal være $${L(y0)}$.`,
    ],
    solution: constantSteps(step, result, x0, y0),
    skills: skillsOf(step, 'int.initial'),
    mistakeExplanations: explanations(answers, INTEGRAL_MISTAKES),
  };
}

/** A rate of change and the value of the quantity at one time. */
interface Motion extends Condition {
  readonly text: RichText;
  /** The quantity and its rate of change, as they are named in the text. */
  readonly name: string;
  readonly rate: string;
}

function drawMotion(rng: Rng): Motion {
  switch (rng.int(1, 5)) {
    case 1: {
      const [speed, braking] = rng.pick([[20, 4], [24, 4], [28, 4], [18, 6], [24, 6], [30, 6], [24, 8], [32, 8]] as const);
      const [time, start] = [rng.int(1, 2), rng.int(2, 9)];
      return {
        text: 'En bil bremser, indtil den holder stille. Efter $t$ sekunder er farten $v(t)$ (m/s), og bilen er $s(t)$ meter forbi et vejskilt. Bestem $s(t)$.',
        name: 's',
        rate: 'v',
        integrand: sumOf([power(speed, 0), power(-braking, 1)]),
        x0: num(time),
        y0: num(speed * time - (braking / 2) * time ** 2 + start),
      };
    }
    case 2: {
      const [top, tau] = [rng.pick([6, 8, 10]), rng.pick([4, 5])];
      return {
        text: 'En cyklist sætter i gang. Efter $t$ sekunder er farten $v(t)$ (m/s), og cyklisten har kørt $x(t)$ meter. Bestem $x(t)$.',
        name: 'x',
        rate: 'v',
        integrand: sumOf([power(top, 0), withLinear(exponential(), -top, num(-1, tau), 0)]),
        x0: num(0),
        y0: num(0),
      };
    }
    case 3: {
      const [amplitude, omega] = [rng.int(2, 5), rng.int(2, 5)];
      return {
        text: 'Et lod i en fjeder svinger op og ned. Efter $t$ sekunder er hastigheden $v(t)$ (cm/s, positiv opad), og loddet er $y(t)$ cm over bordet. Bestem $y(t)$.',
        name: 'y',
        rate: 'v',
        integrand: sumOf([withLinear(sine(), amplitude * omega, num(omega), 0)]),
        x0: num(0),
        y0: num(rng.pick([10, 12, 15, 20])),
      };
    }
    case 4: {
      const [flow, tau] = rng.pick([[6, 10], [3, 20], [2, 30], [4, 10], [5, 20]] as const);
      return {
        text: "Vand løber fra en beholder over i en anden, langsommere og langsommere. Efter $t$ minutter er der $V(t)$ liter tilbage, og mængden ændrer sig med $V'(t)$ liter pr. minut. Bestem $V(t)$.",
        name: 'V',
        rate: "V'",
        integrand: sumOf([withLinear(exponential(), -flow, num(-1, tau), 0)]),
        x0: num(0),
        y0: num(flow * tau + rng.pick([10, 20, 30, 50])),
      };
    }
    default: {
      const [rate, tau] = rng.pick([[3, 20], [2, 30], [2, 35], [4, 15]] as const);
      return {
        text: "En kop kaffe køler af. Efter $t$ minutter er temperaturen $T(t)$ (°C), og den ændrer sig med $T'(t)$ °C pr. minut. Bestem $T(t)$.",
        name: 'T',
        rate: "T'",
        integrand: sumOf([withLinear(exponential(), -rate, num(-1, tau), 0)]),
        x0: num(0),
        y0: num(rate * tau + rng.pick([18, 20, 22])),
      };
    }
  }
}

function motionTask(rng: Rng, seed: number): ExerciseInstance {
  const motion = drawMotion(rng);
  const { text, name, rate, integrand, x0, y0 } = motion;
  const inTime = (e: Expr): Expr => substitute(e, 'x', T);
  const { step, result } = integrate(inTime(integrand.f), 't')!;
  const value = valueAt(result, x0, 't');
  const main = essential(step);
  const answers = buildAnswers(
    [{ kind: 'expression', variable: 't', label: `${name}(t) =`, name: `Funktionen ${name}(t)`, expected: add(result, exactValue(sub(y0, value))) }],
    constantMistakes(motion).map((m) => ({ id: m.id, expr: inTime(m.expr) })),
  );
  return {
    key: { generator: 'antiderivative-point', difficulty: 2, seed },
    prompt: text,
    given: t`${rate}(t) = ${L(step.expr)},\quad ${name}(${L(x0)}) = ${L(y0)}`,
    answers,
    hints: [
      `$${name}'(t) = ${rate === `${name}'` ? '' : `${rate}(t) = `}${L(step.expr)}$, så $${name}$ er en stamfunktion. Find dem alle, og brug betingelsen til at bestemme konstanten.`,
      main.rule === 'sum' ? firstTerm(main, 't') : ruleHint(main),
      `Alle stamfunktioner er $${name}(t) = ${L(add(result, C))}$.`,
      `Indsæt betingelsen: $${L(add(value, C))}$ skal være $${L(y0)}$.`,
    ],
    solution: constantSteps(step, result, x0, y0, name, 't'),
    skills: skillsOf(step, 'int.initial'),
    mistakeExplanations: explanations(answers, INTEGRAL_MISTAKES),
  };
}

export const antiderivativePointGenerator: ExerciseGenerator = {
  ...exerciseType('antiderivative-point'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    if (difficulty === 1) return pointTask(rng, seed, 1);
    return rng.chance(0.5) ? pointTask(rng, seed, 2) : motionTask(rng, seed);
  },
};

// ---------- Numbers: integrals, means and areas ----------

function numberExercise(generator: string, difficulty: Difficulty, seed: number, { answer, mistakes, skills, ...task }: NumberTask): ExerciseInstance {
  const answers = buildAnswers([{ kind: 'number', ...answer }], mistakes);
  return { key: { generator, difficulty, seed }, ...task, answers, skills, mistakeExplanations: explanations(answers, INTEGRAL_MISTAKES) };
}

export const definiteIntegralGenerator: ExerciseGenerator = {
  ...exerciseType('definite-integral'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const task = difficulty === 1 || difficulty === 2 ? integralTask(rng, difficulty) : difficulty === 3 ? methodTask(rng) : meanTask(rng);
    return numberExercise('definite-integral', difficulty, seed, task);
  },
};

export const areaGenerator: ExerciseGenerator = {
  ...exerciseType('area-between-graphs'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return numberExercise('area-between-graphs', difficulty, seed, difficulty === 1 ? axisTask(rng) : difficulty === 2 ? lineAndParabolaTask(rng) : severalPiecesTask(rng));
  },
};
