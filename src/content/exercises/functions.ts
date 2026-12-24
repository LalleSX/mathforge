import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, div, exp, ln, mul, neg, num, pow, ratNum, sin, sqrt, substitute, sym, X } from '@/engine/expressions/expr.ts';
import * as Q from '@/engine/expressions/rational.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ChoiceOption, ExerciseAnswer, ExerciseGenerator, ExerciseInstance, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { addPoly, evaluatePoly, fromRoots, mulPoly, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, buildChoice, explanations, L, signed } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const FUNCTION_MISTAKES: Readonly<Record<string, RichText>> = {
  funcSlopeInverted: t`Hældningen er vendt om. Den er ændringen i $y$ divideret med ændringen i $x$: $a = \frac{y_2 - y_1}{x_2 - x_1}$.`,
  funcSlopeSign: t`Tjek hældningens fortegn. Punkterne skal stå i samme rækkefølge i tæller og nævner: $\frac{y_2 - y_1}{x_2 - x_1}$.`,
  funcInterceptIsY: t`$b$ er værdien for $x = 0$, ikke $y$-koordinaten i et vilkårligt punkt på linjen. Brug $b = y_1 - ax_1$.`,
  funcInterceptSign: t`Tjek fortegnet på $b$. Når du ganger $a(x - x_1) + y_1$ ud, bliver $b = y_1 - ax_1$.`,
  funcReciprocalOnly: t`Du mangler et fortegn. For vinkelrette linjer er produktet af hældningerne $-1$, så den nye hældning er $-\frac{1}{a}$.`,
  funcNegatedOnly: t`Det modsatte fortegn er ikke nok. For vinkelrette linjer er produktet af hældningerne $-1$, så den nye hældning er $-\frac{1}{a}$.`,
  funcDirectionSwap: t`Du har byttet om på parallel og vinkelret. Parallelle linjer har samme hældning. Vinkelrette linjer har hældninger med produktet $-1$.`,
  funcPointUnused: t`Hældningen er rigtig, men linjen går ikke gennem $P$. Du har genbrugt $b$ fra den givne linje. Indsæt i stedet punktet i $y = a(x - x_1) + y_1$.`,

  funcVertexSign: t`Tjek fortegnet: $x_T = -\frac{b}{2a}$. For eksempel hører $(x - 3)^2$ til et toppunkt med $x_T = 3$.`,
  funcVertexNoHalf: t`Der mangler en halvering. Symmetriaksen er $x = -\frac{b}{2a}$, og det er gennemsnittet af rødderne, ikke deres sum.`,
  funcVertexNoA: t`Koefficienten $a$ mangler i nævneren: $x_T = -\frac{b}{2a}$.`,
  funcVertexConstant: t`Det er $f(0)$, altså skæringen med $y$-aksen. Toppunktets $y$-koordinat er $f(x_T)$.`,
  funcVertexDiscriminant: t`Fortegnet er vendt: $y_T = -\frac{D}{4a}$. Du kan altid kontrollere ved at beregne $f(x_T)$.`,
  funcRootSign: t`Fortegnene på rødderne er vendt. Faktoren $x - 3$ er $0$ for $x = 3$, og faktoren $x + 3$ er $0$ for $x = -3$.`,
  funcVertexDistance: t`Det er den halve *afstand* mellem rødderne. Midtpunktet er gennemsnittet af dem.`,
  funcVertexFactorForgotten: t`Faktoren foran parenteserne mangler i beregningen af $f(x_T)$.`,

  funcRootStrict: t`$\sqrt{0} = 0$ er defineret, så værdien, hvor udtrykket under rodtegnet er $0$, skal med. Kravet er $\ge 0$, ikke $> 0$.`,
  funcInequalityTurn: t`Uligheden vender den forkerte vej. Ulighedstegnet vendes, når du ganger eller dividerer med et negativt tal, og kun da. Prøv med et tal fra dit svar.`,
  funcInnerIsX: t`Kravet gælder *hele* udtrykket i nævneren, under rodtegnet eller i logaritmen, ikke $x$ alene.`,
  funcBoundarySign: t`Tallet i grænsen har forkert fortegn. For eksempel giver $x + 3 \ge 0$ grænsen $x \ge -3$.`,
  funcNumeratorZero: t`Tælleren må gerne være $0$, for så er brøken bare $0$. Det er nævneren, der ikke må være $0$.`,
  funcFractionAsRoot: t`Nævneren må gerne være negativ. Den må kun ikke være $0$.`,
  funcLogZero: t`$\ln(0)$ er ikke defineret. Udtrykket i logaritmen skal være *større end* $0$, så grænsen selv er ikke med.`,
  funcLogNegative: t`Logaritmen er heller ikke defineret for negative tal. Udtrykket skal være positivt, ikke bare forskelligt fra $0$.`,
  funcInsideOutside: t`Du har taget den forkerte side af rødderne. Indsæt et tal mellem rødderne, og se, hvilket fortegn udtrykket under rodtegnet får.`,
  funcOneRootOnly: t`Et andengradspolynomium med to rødder skifter fortegn i dem begge, så der er to grænser. For eksempel er både $x = 5$ og $x = -5$ løsninger til $x^2 \ge 9$.`,
  funcSquareAlwaysEnough: t`$x^2$ er aldrig negativ, men $x^2 - 9$ er det, når $x$ ligger tæt på $0$. Kravet gælder hele udtrykket.`,
  funcOneCondition: t`Der mangler et krav. Skriv et krav op for hver nævner, kvadratrod og logaritme i forskriften, og find de $x$, der opfylder dem alle.`,
  funcOrInsteadOfAnd: t`Kravene skal være opfyldt *samtidig*. Ordet *eller* lukker også de $x$ ind, der kun opfylder det ene.`,
  funcRootAsFraction: t`En kvadratrod kræver mere end en nævner: Udtrykket under rodtegnet må ikke være negativt.`,
  funcDenominatorZero: t`Nævneren må ikke være $0$. $\sqrt{u}$ er $0$ for $u = 0$, og $\ln(u)$ er $0$ for $u = 1$.`,

  funcCompositionOrder: t`Rækkefølgen er byttet om. I $f(g(x))$ regner $g$ først, og resultatet sættes ind i $f$. I $g(f(x))$ er det omvendt.`,
  funcCompositionProduct: t`Du har ganget de to funktioner. $f(g(x))$ er ikke et produkt: Hele $g(x)$ skal stå på $x$'s plads i $f$.`,
  funcCompositionPartial: t`Du har kun udskiftet det ene $x$. Hvert eneste $x$ i den ydre funktion skal erstattes af den indre.`,
  funcSquareNoCross: t`Det dobbelte produkt mangler: $(a + b)^2 = a^2 + 2ab + b^2$.`,
  funcFactorNotDistributed: t`Faktoren skal ganges på *alle* led i den indre funktion, ikke kun på det første.`,
  funcInnerNotWhole: t`Hele den indre funktion skal stå inde i den ydre, også konstantleddet. Sæt parentes om den, før du regner videre.`,
  funcRootOfSum: t`Roden af en sum er ikke summen af rødderne: $\sqrt{9 + 16} = 5$, men $3 + 4 = 7$.`,
  funcFactorMovedIn: t`Tallet foran hører til den ydre funktion og skal blive uden for. For eksempel er $3\sin(x)$ ikke det samme som $\sin(3x)$.`,
  funcSquareInside: t`Det er funktionsværdien, der skal kvadreres, ikke $x$. For eksempel er $(\mathrm{e}^x)^2 = \mathrm{e}^{2x}$ og ikke $\mathrm{e}^{x^2}$, og $\sin^2(x)$ er ikke $\sin(x^2)$.`,
  funcOuterIsWhole: t`Det er $h(x)$ selv. Den ydre funktion fortæller, hvad der sker med tallet $g(x)$, så alt, hvad der hører til $g(x)$, skal erstattes af $x$.`,
  funcOuterPartly: t`Du har kun erstattet en del af $g(x)$. Indsæt $g(x)$ i dit svar: Får du $h(x)$?`,
  funcOuterSign: t`Tjek fortegnet ved at indsætte $g(x)$ i dit svar. Minusset skal med netop én gang, enten i $g$ eller i $f$.`,
  funcOuterConstant: t`Konstanten passer ikke. En del af konstantleddet i $h(x)$ kommer fra kvadratet på $g(x)$. Gang $g(x)^2$ ud, og sammenlign.`,
  funcExpSquareAsDouble: t`$\mathrm{e}^{2x}$ er *kvadratet* på $\mathrm{e}^x$, ikke det dobbelte: $\mathrm{e}^{2x} = (\mathrm{e}^x)^2$.`,

  funcInverseReciprocal: t`Det er $\frac{1}{f(x)}$. Den omvendte funktion går fra $y$ tilbage til $x$, så du skal løse ligningen $y = f(x)$ med hensyn til $x$.`,
  funcInverseSign: t`Tjek fortegnene, når du flytter et led til den anden side. Indsæt en funktionsværdi i dit svar, og se, om du får det $x$, du startede med.`,
  funcInverseOrder: t`Regneoperationerne skal ophæves i omvendt rækkefølge, og hver af dem skal gælde *hele* den anden side.`,
  funcInverseHalfDone: t`Du har kun ophævet det ene trin. Både konstantleddet og koefficienten til $x$ skal væk, før $x$ står alene.`,
  funcInverseNotIsolated: t`Leddet uden for funktionen skal væk først. Når du bruger den omvendte operation på en sum, må du ikke bruge den på hvert led for sig.`,
  funcInverseCollect: t`Tjek fortegnene i det skridt, hvor du samlede leddene med $x$. Leddene *uden* $x$ skal over på den modsatte side.`,
  funcInverseBranch: t`Tjek med definitionsmængden. En ligning som $u^2 = 4$ har to løsninger, og kun den ene passer med de $x$, der er tilladt.`,

  funcShiftDirection: t`Den vandrette flytning går den forkerte vej. $f(x - 2)$ ligger $2$ til *højre* for $f(x)$, for $x$ skal være $2$ større, før $f$ får det samme tal ind.`,
  funcShiftVertical: t`Den lodrette flytning går den forkerte vej. $f(x) + 3$ ligger $3$ højere end $f(x)$.`,
  funcShiftSwapped: t`De to flytninger er byttet om. Et tal inde i parentesen flytter grafen vandret. Et tal uden for flytter den lodret.`,
  funcTransformOrder: t`Rækkefølgen er byttet om. Udfør én ændring ad gangen på den forskrift, du er nået til.`,
  funcStretchDirection: t`Grafen er blevet bredere i stedet for smallere. $f(2x)$ når de samme værdier allerede ved det halve $x$, så dens graf er *smallere* end grafen for $f(x)$.`,
  funcPointForward: t`Du har indsat $x$-koordinaten fra $P$ i parentesen. Spørg i stedet, hvilket $x$ der får parentesen til at give den koordinat.`,
  funcPointOrder: t`Rækkefølgen er byttet om. Punktet strækkes, presses eller spejles *først* og flyttes *derefter*, både vandret og lodret.`,
  funcShiftNotFactored: t`Flytningen kan først aflæses, når $x$ står alene i parentesen. For eksempel er $f(2x - 6) = f(2(x - 3))$ flyttet $3$ til højre og ikke $6$.`,
};

// ---------- Numbers and lines in LaTeX ----------

type Rat = Q.Rational;
const paren = (s: string): string => (s.includes('\\frac') ? t`\left(${s}\right)` : `(${s})`);
const R = (a: Rat): string => L(ratNum(a));
/** A number after an operator: (-3), but 3. */
const RP = (a: Rat): string => (Q.isNegative(a) ? paren(R(a)) : R(a));
/** A number about to be raised to a power. */
const base = (a: Rat): string => (Q.isInteger(a) ? RP(a) : paren(R(a)));
/** The number in front of a letter or a parenthesis: nothing for 1, and only the sign for -1. */
const coefficient = (a: Rat): string => (Q.isOne(a) ? '' : Q.ratEquals(a, Q.MINUS_ONE) ? '-' : R(a));
/** The same in front of a number, where the dot is needed. */
const times = (a: Rat): string => (Q.isOne(a) || Q.ratEquals(a, Q.MINUS_ONE) ? coefficient(a) : t`${R(a)}\cdot `);
/** The next term of a sum. Nothing for 0. */
const plus = (a: Rat): string => (Q.isZero(a) ? '' : ` ${signed(R(a))}`);

/** ax + b with the whole coefficient in front of x: 2/3 · x, not 2x/3. */
const lineLatex = (a: Rat, b: Rat): string => `${coefficient(a)}x${plus(b)}`;
const lineExpr = (a: Rat, b: Rat): Expr => add(mul(ratNum(a), X), ratNum(b));
const lineThrough = (a: Rat, x: Rat, y: Rat): Expr => lineExpr(a, Q.sub(y, Q.mul(a, x)));

/** kv + m with a positive term first when there is one: 3 - 2x, not -2x + 3. */
function linearIn(v: Expr, k: number, m: number): Expr {
  const term = k === 1 ? v : mul(num(k), v);
  if (m === 0) return term;
  return k < 0 && m > 0 ? add(num(m), term) : add(term, num(m));
}

// ---------- Straight lines ----------

/** From the slope and the point P to y = ax + b. */
function lineSteps(a: Rat, x: Rat, y: Rat): SolutionStep[] {
  const ax = Q.mul(a, x);
  return [
    { title: t`Indsæt hældningen og punktet $P$`, text: t`Linjen gennem $(x_1, y_1)$ med hældningen $a$ er $y = a(x - x_1) + y_1$.`, latex: `y = ${coefficient(a)}(x${plus(Q.neg(x))})${plus(y)}` },
    { title: 'Gang ud, og saml tallene', latex: `y = ${coefficient(a)}x${plus(Q.neg(ax))}${plus(y)} = ${lineLatex(a, Q.sub(y, ax))}` },
  ];
}

function lineTwoPoints(rng: Rng, seed: number, difficulty: 1 | 2): ExerciseInstance {
  let a: Rat, b: Rat, x1: number, x2: number, y1: number, dx: number, dy: number;
  do {
    a = difficulty === 1 ? Q.rat(rng.pick([-5, -4, -3, -2, 2, 3, 4, 5])) : Q.rat(rng.nonZero(-5, 5), rng.int(2, 5));
    x1 = rng.nonZero(-6, 6);
    dx = difficulty === 1 ? rng.pick([2, 3, 3, 4, 4, 5, 5, -2, -3, -4]) : Number(a.d) * rng.pick([1, 1, 2, 2, -1]);
    x2 = x1 + dx;
    y1 = rng.nonZero(-9, 9);
    dy = (Number(a.n) * dx) / Number(a.d);
    b = Q.sub(Q.rat(y1), Q.mul(a, Q.rat(x1)));
  } while (x2 === 0 || Math.abs(x2) > 9 || Math.abs(y1 + dy) > 20 || Q.isZero(b) || (difficulty === 2 && (Q.isInteger(a) || (!Q.isInteger(b) && rng.chance(0.5)))));
  const y2 = y1 + dy;
  const [px, py] = [Q.rat(x1), Q.rat(y1)];
  const answers = buildAnswers(
    [{ kind: 'expression', form: 'expanded', label: 'y =', name: 'Linjens ligning', expected: lineExpr(a, b), latex: `y = ${lineLatex(a, b)}` }],
    [
      { id: 'funcSlopeInverted', expr: lineThrough(Q.rat(dx, dy), px, py) },
      { id: 'funcSlopeSign', expr: lineThrough(Q.neg(a), px, py) },
      { id: 'funcInterceptIsY', expr: lineExpr(a, py) },
      { id: 'funcInterceptSign', expr: lineExpr(a, Q.add(py, Q.mul(a, px))) },
    ],
  );
  const fraction = t`\frac{${dy}}{${dx}}`;
  return {
    key: { generator: 'line-through-points', difficulty, seed },
    prompt: t`Bestem ligningen for den rette linje gennem $P$ og $Q$. Skriv svaret på formen $y = ax + b$${difficulty === 2 ? ' med eksakte tal' : ''}.`,
    given: t`P(${x1}, ${y1}),\quad Q(${x2}, ${y2})`,
    answers,
    hints: [
      t`Find først hældningen: Hvor meget ændrer $y$ sig, når $x$ vokser med $1$?`,
      t`Hældningen er $a = \frac{y_2 - y_1}{x_2 - x_1}$. Brug derefter $y = a(x - x_1) + y_1$. Så går linjen gennem $P$, og du mangler kun at gange ud.`,
      t`Fra $P$ til $Q$ ændrer $x$ sig med $${dx}$ og $y$ med $${dy}$.`,
    ],
    solution: [
      { title: 'Beregn hældningen', latex: t`a = \frac{y_2 - y_1}{x_2 - x_1} = \frac{${y2} - ${RP(py)}}{${x2} - ${RP(px)}} = ${fraction === R(a) ? '' : `${fraction} = `}${R(a)}` },
      ...lineSteps(a, px, py),
      { title: t`Kontrol med $Q$`, text: t`$x = ${x2}$ giver $y = ${R(a)}\cdot ${RP(Q.rat(x2))}${plus(b)} = ${y2}$, som det skal.` },
    ],
    skills: ['func.linear'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

const SLOPES: ReadonlyArray<readonly [number, number]> = [[2, 1], [3, 1], [4, 1], [-2, 1], [-3, 1], [-4, 1], [1, 2], [-1, 2], [1, 3], [-1, 3], [2, 3], [-2, 3], [3, 2], [-3, 2], [3, 4], [-3, 4]];

function lineDirection(rng: Rng, seed: number): ExerciseInstance {
  const perpendicular = rng.chance(0.6);
  let given: Rat, a: Rat, b0: Rat, b: Rat, x: Rat, y: Rat;
  do {
    given = Q.rat(...rng.pick(SLOPES));
    a = perpendicular ? Q.div(Q.MINUS_ONE, given) : given;
    b0 = Q.rat(rng.nonZero(-6, 6));
    x = Q.rat(Number(a.d) * rng.pick([-3, -2, -1, 1, 2, 3]));
    y = Q.rat(rng.nonZero(-8, 8));
    b = Q.sub(y, Q.mul(a, x));
  } while (Q.isZero(b) || Q.ratEquals(b, b0) || Math.abs(Q.toNumber(b)) > 12 || Math.abs(Q.toNumber(x)) > 8 || Q.ratEquals(Q.add(Q.mul(given, x), b0), y));
  const answers = buildAnswers(
    [{ kind: 'expression', form: 'expanded', label: 'y =', name: 'Linjens ligning', expected: lineExpr(a, b), latex: `y = ${lineLatex(a, b)}` }],
    [
      ...(perpendicular
        ? [
            { id: 'funcReciprocalOnly', expr: lineThrough(Q.neg(a), x, y) },
            { id: 'funcNegatedOnly', expr: lineThrough(Q.neg(given), x, y) },
            { id: 'funcDirectionSwap', expr: lineThrough(given, x, y) },
          ]
        : [{ id: 'funcDirectionSwap', expr: lineThrough(Q.div(Q.MINUS_ONE, a), x, y) }]),
      { id: 'funcPointUnused', expr: lineExpr(a, b0) },
      { id: 'funcInterceptSign', expr: lineExpr(a, Q.add(y, Q.mul(a, x))) },
    ],
  );
  const direction = perpendicular ? 'vinkelret på' : 'parallel med';
  return {
    key: { generator: 'line-through-points', difficulty: 3, seed },
    prompt: t`Bestem ligningen for den rette linje, der går gennem $P$ og er ${direction} $\ell$. Skriv svaret på formen $y = ax + b$ med eksakte tal.`,
    given: t`\ell\colon\ y = ${lineLatex(given, b0)},\quad P(${R(x)}, ${R(y)})`,
    answers,
    hints: [
      perpendicular ? t`Hvad gælder der om hældningerne af to linjer, der står vinkelret på hinanden?` : 'Hvad gælder der om hældningerne af to parallelle linjer?',
      perpendicular ? t`Produktet af hældningerne er $-1$. Sæt den nye hældning og punktet $P$ ind i $y = a(x - x_1) + y_1$.` : t`Hældningerne er ens. Sæt hældningen og punktet $P$ ind i $y = a(x - x_1) + y_1$.`,
      perpendicular ? t`$\ell$ har hældningen $${R(given)}$, så den nye linje har hældningen $${R(a)}$.` : t`Begge linjer har hældningen $${R(a)}$. Begynd med $y = ${coefficient(a)}(x${plus(Q.neg(x))})${plus(y)}$.`,
    ],
    solution: [
      perpendicular
        ? { title: 'Find hældningen', text: t`Hældningerne af to vinkelrette linjer har produktet $-1$.`, latex: t`a\cdot ${RP(given)} = -1 \quad\Leftrightarrow\quad a = ${R(a)}` }
        : { title: 'Find hældningen', text: t`Parallelle linjer har samme hældning, så $a = ${R(a)}$. Det er kun $b$, der er forskellig.` },
      ...lineSteps(a, x, y),
      { title: t`Kontrol med $P$`, text: t`$x = ${R(x)}$ giver $y = ${R(a)}\cdot ${RP(x)}${plus(b)} = ${R(y)}$, som det skal.` },
    ],
    skills: ['func.linear'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

export const lineGenerator: ExerciseGenerator = {
  ...exerciseType('line-through-points'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return difficulty === 3 ? lineDirection(rng, seed) : lineTwoPoints(rng, seed, difficulty === 1 ? 1 : 2);
  },
};

// ---------- Parabolas ----------

function vertexAnswers(x: Rat, y: Rat, xMistakes: readonly MistakePattern[], yMistakes: readonly MistakePattern[]): ExerciseAnswer[] {
  // Two decimals are enough to write halves and quarters exactly, but -6,3 for -6,25 is not the vertex.
  const shared = { kind: 'number', form: 'fraction', decimals: 2 } as const;
  return [
    ...buildAnswers([{ ...shared, label: 'x =', name: 'Toppunktets x-koordinat', expected: ratNum(x) }], xMistakes),
    ...buildAnswers([{ ...shared, label: 'y =', name: 'Toppunktets y-koordinat', expected: ratNum(y) }], yMistakes),
  ];
}

const extremum = (a: Rat, y: Rat): string =>
  Q.isNegative(a) ? t`Da $a = ${R(a)} < 0$, vender grenene nedad, og $${R(y)}$ er funktionens største værdi.` : t`Da $a = ${R(a)} > 0$, vender grenene opad, og $${R(y)}$ er funktionens mindste værdi.`;

function vertexStandard(rng: Rng, seed: number, difficulty: 1 | 2): ExerciseInstance {
  let a: Rat, b: Rat, c: Rat, x: Rat, y: Rat;
  do {
    a = Q.rat(difficulty === 1 ? 1 : rng.pick([2, 2, 3, 4, -1, -2, -2, -3]));
    // With an even a, half a unit still gives a simple y-coordinate.
    x = a.n % 2n === 0n && rng.chance(0.5) ? Q.rat(rng.pick([-5, -3, -1, 1, 3, 5]), 2) : Q.rat(rng.nonZero(-6, 6));
    b = Q.mul(Q.rat(-2), Q.mul(a, x));
    c = Q.rat(rng.nonZero(-20, 40));
    y = Q.sub(c, Q.mul(a, Q.mul(x, x)));
  } while (Math.abs(Q.toNumber(y)) > (difficulty === 1 ? 12 : 20) || [x, y].some((v) => Q.isZero(v) || Q.isOne(v)));
  const f = [c, b, a];
  const at = (v: Rat): Expr => ratNum(evaluatePoly(f, v));
  const answers = vertexAnswers(
    x,
    y,
    [
      { id: 'funcVertexSign', expr: ratNum(Q.neg(x)) },
      { id: 'funcVertexNoHalf', expr: ratNum(Q.mul(Q.rat(2), x)) },
      { id: 'funcVertexNoA', expr: ratNum(Q.mul(a, x)) },
    ],
    [
      { id: 'funcVertexConstant', expr: ratNum(c) },
      { id: 'funcVertexDiscriminant', expr: ratNum(Q.neg(y)) },
      { id: 'funcVertexSign', expr: at(Q.neg(x)) },
      { id: 'funcVertexNoA', expr: at(Q.mul(a, x)) },
    ],
  );
  const [ax2, bx] = [Q.mul(a, Q.mul(x, x)), Q.mul(b, x)];
  const inserted = t`${times(a)}${base(x)}^2 ${signed(`${times(b)}${RP(x)}`)}${plus(c)} = ${R(ax2)}${plus(bx)}${plus(c)} = ${R(y)}`;
  const square = `${paren(`x${plus(Q.neg(x))}`)}^2`;
  return {
    key: { generator: 'parabola-vertex', difficulty, seed },
    prompt: t`Grafen for $f$ er en parabel. Bestem toppunktets koordinater eksakt.`,
    given: `f(x) = ${L(polyToExpr(f))}`,
    answers,
    hints: [
      'En parabel er symmetrisk om den lodrette linje gennem toppunktet. Find først den linje.',
      difficulty === 1 ? t`Kvadratkomplettér: $f(x) = (x - x_T)^2 + y_T$, hvor $x_T$ er halvdelen af koefficienten til $x$ med modsat fortegn.` : t`Toppunktet ligger på symmetriaksen $x = -\frac{b}{2a}$. Indsæt det tal i $f$, så får du $y$-koordinaten.`,
      difficulty === 1 ? t`Halvdelen af $${R(b)}$ er $${R(Q.neg(x))}$, så $f(x) = ${square} + y_T$. Hvad skal $y_T$ være?` : t`Her er $a = ${R(a)}$ og $b = ${R(b)}$, så $x_T = -\frac{${R(b)}}{2\cdot ${RP(a)}}$.`,
    ],
    solution:
      difficulty === 1
        ? [
            { title: 'Kvadratkomplettér', text: t`Halvdelen af $${R(b)}$ er $${R(Q.neg(x))}$, og $${square} = ${L(polyToExpr(fromRoots([x, x])))}$. Træk derfor $${R(ax2)}$ fra igen.`, latex: `f(x) = ${square} - ${R(ax2)}${plus(c)} = ${square}${plus(y)}` },
            { title: 'Aflæs toppunktet', text: t`Kvadratet er aldrig negativt, og det er $0$ for $x = ${R(x)}$. Derfor er $${R(y)}$ den mindste værdi, $f$ kan antage.`, latex: `(x_T, y_T) = (${R(x)}, ${R(y)})` },
            { title: 'Kontrol', latex: `f(${R(x)}) = ${inserted}` },
          ]
        : [
            { title: 'Find symmetriaksen', latex: t`x_T = -\frac{b}{2a} = -\frac{${R(b)}}{2\cdot ${RP(a)}} = ${R(x)}` },
            { title: t`Indsæt i $f$`, latex: t`y_T = f${paren(R(x))} = ${inserted}` },
            { title: 'Fortolk', text: t`${extremum(a, y)} Toppunktet kan også aflæses, når forskriften er kvadratkompletteret:`, latex: `f(x) = ${coefficient(a)}${square}${plus(y)}` },
          ],
    skills: ['func.graph'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

function vertexFactored(rng: Rng, seed: number): ExerciseInstance {
  let a: Rat, p: Rat, q: Rat, x: Rat, y: Rat;
  do {
    a = Q.rat(rng.pick([1, -1, 2, -2, 3, -3]));
    [p, q] = [Q.rat(rng.int(-6, 5)), Q.rat(rng.int(-5, 8))];
    x = Q.div(Q.add(p, q), Q.rat(2));
    y = Q.mul(a, Q.mul(Q.sub(x, p), Q.sub(x, q)));
  } while (Q.toNumber(q) - Q.toNumber(p) < 2 || Math.abs(Q.toNumber(y)) > 50 || [x, y].some((v) => Q.isZero(v) || Q.isOne(v)));
  const f = fromRoots([p, q], a);
  const answers = vertexAnswers(
    x,
    y,
    [
      { id: 'funcRootSign', expr: ratNum(Q.neg(x)) },
      { id: 'funcVertexNoHalf', expr: ratNum(Q.add(p, q)) },
      { id: 'funcVertexDistance', expr: ratNum(Q.div(Q.sub(q, p), Q.rat(2))) },
    ],
    [
      { id: 'funcVertexFactorForgotten', expr: ratNum(Q.div(y, a)) },
      { id: 'funcVertexConstant', expr: ratNum(f[0]!) },
      { id: 'funcRootSign', expr: ratNum(evaluatePoly(f, Q.neg(x))) },
    ],
  );
  // The root 0 comes first, as in -2x(x - 6).
  const roots = Q.isZero(q) ? [q, p] : [p, q];
  const written = roots.map((r) => (Q.isZero(r) ? 'x' : `(x${plus(Q.neg(r))})`)).join('');
  const inserted = roots.map((r) => (Q.isZero(r) ? RP(x) : paren(`${R(x)}${plus(Q.neg(r))}`))).join(t`\cdot `);
  const factors = roots.map((r) => RP(Q.sub(x, r))).join(t`\cdot `);
  return {
    key: { generator: 'parabola-vertex', difficulty: 3, seed },
    prompt: t`Grafen for $f$ er en parabel. Bestem toppunktets koordinater eksakt.`,
    given: `f(x) = ${coefficient(a)}${written}`,
    answers,
    hints: [
      'Du behøver ikke gange ud. Hvad kan du aflæse direkte af de to faktorer?',
      t`Parablen skærer $x$-aksen i rødderne, og toppunktet ligger midt imellem dem, fordi parablen er symmetrisk.`,
      t`Rødderne er $${R(p)}$ og $${R(q)}$. Find gennemsnittet, og indsæt det i $f$.`,
    ],
    solution: [
      { title: 'Aflæs rødderne', text: t`$f(x)$ er $0$, når en af faktorerne er $0$.`, latex: t`x = ${R(p)} \quad\text{eller}\quad x = ${R(q)}` },
      { title: 'Find midtpunktet', latex: t`x_T = \frac{${R(p)} + ${RP(q)}}{2} = ${R(x)}` },
      { title: t`Indsæt i $f$`, latex: t`y_T = f${paren(R(x))} = ${times(a)}${inserted} = ${times(a)}${factors} = ${R(y)}` },
      { title: 'Fortolk', text: extremum(a, y) },
    ],
    skills: ['func.graph'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

export const vertexGenerator: ExerciseGenerator = {
  ...exerciseType('parabola-vertex'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return difficulty === 3 ? vertexFactored(rng, seed) : vertexStandard(rng, seed, difficulty === 1 ? 1 : 2);
  },
};

// ---------- Domains ----------

const RELATIONS = {
  '<': ['<', 'mindre end'],
  '<=': [t`\le`, 'mindre end eller lig med'],
  '>': ['>', 'større end'],
  '>=': [t`\ge`, 'større end eller lig med'],
  '!=': [t`\ne`, 'forskellig fra'],
} as const;
type Relation = keyof typeof RELATIONS;

const say = (k: number): string => (k < 0 ? `minus ${-k}` : `${k}`);
/** A condition on x as an option, such as x ≥ -3. */
const is = (relation: Relation, k: number): ChoiceOption => ({ text: `$x ${RELATIONS[relation][0]} ${k}$`, spoken: `x er ${RELATIONS[relation][1]} ${say(k)}` });
const between = (lo: number, left: '<' | '<=', right: '<' | '<=', hi: number): ChoiceOption => ({
  text: `$${lo} ${RELATIONS[left][0]} x ${RELATIONS[right][0]} ${hi}$`,
  spoken: `x er ${RELATIONS[left === '<' ? '>' : '>='][1]} ${say(lo)} og ${RELATIONS[right][1]} ${say(hi)}`,
});
const combine = (a: ChoiceOption, word: 'og' | 'eller', b: ChoiceOption): ChoiceOption => ({ text: `${a.text} ${word} ${b.text}`, spoken: `${a.spoken}, ${word} ${b.spoken}` });
const outside = (lo: number, hi: number, strict = false): ChoiceOption => combine(is(strict ? '<' : '<=', lo), 'eller', is(strict ? '>' : '>=', hi));

const INF = t`\infty`;
const interval = (left: '[' | ']', lo: number | string, hi: number | string, right: '[' | ']'): string => t`\left${left}${lo}; ${hi}\right${right}`;
const REALS = t`\mathbb{R}`;

interface DomainTask {
  readonly f: Expr;
  readonly right: ChoiceOption;
  /** Wrong options with the mistake behind each, the most tempting first. */
  readonly wrong: ReadonlyArray<readonly [string, ChoiceOption]>;
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
  /** The domain in interval notation. */
  readonly domain: string;
}

/** a(x - r) multiplied out, with a positive term first. */
const zeroAt = (r: number, a = 1): Expr => linearIn(X, a, -a * r);
const xSquared = pow(X, num(2));

/** Solve ax + b > 0, ≥ 0 or ≠ 0 with the zero r. */
function solveLinear(a: number, r: number, relation: '>' | '>=' | '!='): string {
  const sign = RELATIONS[relation][0];
  const [u, solved] = [L(zeroAt(r, a)), t`x ${a < 0 ? RELATIONS[relation === '>' ? '<' : '<='][0] : sign} ${r}`];
  if (a === 1) return t`${u} ${sign} 0 \quad\Leftrightarrow\quad ${solved}`;
  return t`${u} ${sign} 0 \quad\Leftrightarrow\quad ${coefficient(Q.rat(a))}x ${sign} ${a * r} \quad\Leftrightarrow\quad ${solved}`;
}
const TURN = 'Ulighedstegnet vender, når du dividerer med et negativt tal.';

function rootOfLine(rng: Rng): DomainTask {
  const falling = rng.chance(0.5);
  const r = falling ? rng.int(1, 6) : rng.nonZero(-6, 5);
  const a = falling ? -rng.int(1, 4) : rng.int(1, 5);
  const u = zeroAt(r, a);
  const [good, bad] = falling ? [r - 1, r + 1] : [r + 1, r - 1];
  const at = (x: number): number => a * (x - r);
  return {
    f: sqrt(u),
    right: is(falling ? '<=' : '>=', r),
    wrong: [
      falling ? ['funcInequalityTurn', is('>=', r)] : ['funcRootStrict', is('>', r)],
      falling ? ['funcRootStrict', is('<', r)] : ['funcInequalityTurn', is('<=', r)],
      ['funcInnerIsX', is('>=', 0)],
      ['funcBoundarySign', is(falling ? '<=' : '>=', -r)],
    ],
    hints: [
      'Hvad kan gå galt, når du sætter et tal ind på $x$\'s plads?',
      'Udtrykket under rodtegnet må ikke være negativt. Det må godt være $0$.',
      t`Løs uligheden $${L(u)} \ge 0$.${falling ? ' Hold øje med ulighedstegnet, når du dividerer.' : ''}`,
    ],
    solution: [
      { title: 'Stil kravet op', text: t`Kvadratroden er kun defineret for tal, der er mindst $0$. Derfor skal $${L(u)} \ge 0$.` },
      { title: 'Løs uligheden', ...(falling ? { text: TURN } : {}), latex: solveLinear(a, r, '>=') },
      { title: 'Kontrol', text: t`$x = ${good}$ giver $\sqrt{${at(good)}}$, som er defineret, mens $x = ${bad}$ giver $\sqrt{${at(bad)}}$, som ikke er et reelt tal.` },
    ],
    domain: falling ? interval(']', `-${INF}`, r, ']') : interval('[', r, INF, '['),
  };
}

function fraction(rng: Rng): DomainTask {
  const a = rng.pick([1, 2, 3, 4]);
  const r = rng.nonZero(-6, 6);
  const zero = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((k) => Math.abs(k) !== Math.abs(r)));
  const u = zeroAt(r, a);
  return {
    f: div(zeroAt(zero), u),
    right: is('!=', r),
    wrong: [['funcNumeratorZero', is('!=', zero)], ['funcBoundarySign', is('!=', -r)], ['funcFractionAsRoot', is('>', r)], ['funcInnerIsX', is('!=', 0)]],
    hints: ['Hvilket tal må du aldrig dividere med?', t`Tælleren kan altid regnes ud. Det er kun nævneren, der sætter en grænse: Den må ikke være $0$.`, t`Løs ligningen $${L(u)} = 0$. Løsningen er det tal, der ikke er med.`],
    solution: [
      { title: 'Stil kravet op', text: t`Nævneren må ikke være $0$, så $${L(u)} \ne 0$.` },
      { title: 'Find det tal, der skal udelades', latex: solveLinear(a, r, '!=') },
      { title: 'Tælleren er uden betydning', text: t`For $x = ${zero}$ er tælleren $0$, og så er $f(${zero}) = 0$. Det er tilladt.` },
    ],
    domain: t`${REALS} \setminus \{${r}\}`,
  };
}

function logOfLine(rng: Rng): DomainTask {
  const falling = rng.chance(0.5);
  const r = falling ? rng.int(1, 6) : rng.nonZero(-6, 5);
  const a = falling ? -rng.int(1, 4) : rng.int(1, 5);
  const u = zeroAt(r, a);
  return {
    f: ln(u),
    right: is(falling ? '<' : '>', r),
    wrong: [
      ['funcLogZero', is(falling ? '<=' : '>=', r)],
      falling ? ['funcInequalityTurn', is('>', r)] : ['funcInnerIsX', is('>', 0)],
      ['funcLogNegative', is('!=', r)],
      falling ? ['funcInnerIsX', is('>', 0)] : ['funcBoundarySign', is('>', -r)],
    ],
    hints: ['Hvilke tal kan du tage logaritmen af?', t`$\ln(u)$ er kun defineret for $u > 0$. Hvad er $u$ her?`, t`Løs uligheden $${L(u)} > 0$.${falling ? ' Hold øje med ulighedstegnet, når du dividerer.' : ''}`],
    solution: [
      { title: 'Stil kravet op', text: t`Logaritmen er kun defineret for *positive* tal, for $\mathrm{e}^y$ er altid positiv. Derfor skal $${L(u)} > 0$.` },
      { title: 'Løs uligheden', ...(falling ? { text: TURN } : {}), latex: solveLinear(a, r, '>') },
      { title: 'Grænsen selv', text: t`$x = ${r}$ giver $\ln(0)$, som ikke er defineret. Derfor er grænsen ikke med.` },
    ],
    domain: falling ? interval(']', `-${INF}`, r, '[') : interval(']', r, INF, '['),
  };
}

function rootOfQuadratic(rng: Rng): DomainTask {
  const symmetric = rng.chance(0.5);
  const opensUp = rng.chance(0.5);
  const m = rng.int(2, 7);
  let [p, q] = [-m, m];
  // Otherwise two other roots, with a whole number between them.
  while (q - p < 2 || (p + q === 0) !== symmetric) [p, q] = [rng.nonZero(-5, 4), rng.nonZero(-3, 7)];
  const up = polyToExpr(poly(1, -p - q, p * q));
  const u = opensUp ? up : symmetric ? add(num(m * m), neg(xSquared)) : polyToExpr(poly(-1, p + q, -p * q));
  const outer = outside(p, q);
  const inner = between(p, '<=', '<=', q);
  const solved = symmetric ? t`x^2 = ${m * m} \quad\Leftrightarrow\quad x = \pm ${m}` : t`${opensUp ? '' : t`${L(up)} = 0 \quad\Leftrightarrow\quad `}x = ${p} \quad\text{eller}\quad x = ${q}`;
  // What the radicand is at a number between the roots.
  const middle = Math.floor((p + q) / 2);
  const value = (opensUp ? 1 : -1) * (middle - p) * (middle - q);
  return {
    f: sqrt(u),
    right: opensUp ? outer : inner,
    wrong: [
      ['funcInsideOutside', opensUp ? inner : outer],
      ['funcOneRootOnly', is(opensUp ? '>=' : '<=', q)],
      ['funcRootStrict', opensUp ? outside(p, q, true) : between(p, '<', '<', q)],
      symmetric ? (opensUp ? ['funcSquareAlwaysEnough', { text: 'Alle $x$', spoken: 'alle x' }] : ['funcInnerIsX', is('>=', 0)]) : ['funcRootSign', opensUp ? outside(-q, -p) : between(-q, '<=', '<=', -p)],
    ],
    hints: [
      'Udtrykket under rodtegnet må ikke være negativt. Hvornår skifter det fortegn?',
      t`Et andengradspolynomium kan kun skifte fortegn i sine rødder. Find dem, og undersøg, hvor parablen ligger på eller over $x$-aksen.`,
      t`Rødderne er $${p}$ og $${q}$, og grenene vender ${opensUp ? 'opad' : 'nedad'}.`,
    ],
    solution: [
      { title: 'Stil kravet op', latex: t`${L(u)} \ge 0` },
      { title: 'Find rødderne', latex: t`${L(u)} = 0 \quad\Leftrightarrow\quad ${solved}` },
      {
        title: 'Undersøg fortegnet',
        text: t`Parablens grene vender ${opensUp ? 'opad, så den ligger under $x$-aksen *mellem* rødderne' : 'nedad, så den ligger over $x$-aksen *mellem* rødderne'}. Et tal mellem dem viser det samme: $x = ${middle}$ giver $${value}$ under rodtegnet. I rødderne er udtrykket $0$, og det er tilladt.`,
      },
    ],
    domain: opensUp ? t`${interval(']', `-${INF}`, p, ']')} \cup ${interval('[', q, INF, '[')}` : interval('[', p, q, ']'),
  };
}

/** Two boundaries p < q. */
function twoConditions(rng: Rng): DomainTask {
  let p: number, q: number;
  do [p, q] = [rng.nonZero(-5, 4), rng.nonZero(-3, 8)];
  while (q - p < 2);
  const [up, uq, down] = [zeroAt(p), zeroAt(q), zeroAt(q, -1)];
  const step = (conditions: string, combined: RichText, turn = false): SolutionStep[] => [
    { title: 'Stil et krav op for hver del', ...(turn ? { text: TURN } : {}), latex: conditions },
    { title: 'Kræv dem begge', text: combined },
  ];
  const [atLeast, above, apart, atMost] = [solveLinear(1, p, '>='), solveLinear(1, p, '>'), solveLinear(1, q, '!='), solveLinear(-1, q, '>=')];
  const both = (a: string, b: string): string => t`\begin{gathered} ${a} \\ ${b} \end{gathered}`;
  const structure = 'Hver nævner, kvadratrod og logaritme giver sit eget krav. Hvor mange er der her?';
  const kinds: ReadonlyArray<() => DomainTask> = [
    () => ({
      f: div(sqrt(up), uq),
      right: combine(is('>=', p), 'og', is('!=', q)),
      wrong: [['funcOneCondition', is('>=', p)], ['funcRootStrict', combine(is('>', p), 'og', is('!=', q))], ['funcOneCondition', is('!=', q)], ['funcRootAsFraction', combine(is('!=', p), 'og', is('!=', q))]],
      hints: [structure, t`Udtrykket under rodtegnet skal være mindst $0$, og nævneren må ikke være $0$.`, t`Kravene er $${L(up)} \ge 0$ og $${L(uq)} \ne 0$.`],
      solution: step(both(atLeast, apart), t`$x$ skal være mindst $${p}$, og $${q}$ ligger i det område. Derfor skal $${q}$ tages ud igen.`),
      domain: t`${interval('[', p, q, '[')} \cup ${interval(']', q, INF, '[')}`,
    }),
    () => ({
      f: div(ln(up), uq),
      right: combine(is('>', p), 'og', is('!=', q)),
      wrong: [['funcOneCondition', is('>', p)], ['funcLogZero', combine(is('>=', p), 'og', is('!=', q))], ['funcOneCondition', is('!=', q)], ['funcOrInsteadOfAnd', combine(is('>', p), 'eller', is('!=', q))]],
      hints: [structure, t`Logaritmen kræver et positivt tal, og nævneren må ikke være $0$.`, t`Kravene er $${L(up)} > 0$ og $${L(uq)} \ne 0$.`],
      solution: step(both(above, apart), t`$x$ skal være større end $${p}$, og $${q}$ ligger i det område. Derfor skal $${q}$ tages ud igen.`),
      domain: t`${interval(']', p, q, '[')} \cup ${interval(']', q, INF, '[')}`,
    }),
    () => ({
      f: add(sqrt(down), ln(up)),
      right: between(p, '<', '<=', q),
      wrong: [['funcLogZero', between(p, '<=', '<=', q)], ['funcRootStrict', between(p, '<', '<', q)], ['funcOneCondition', is('>', p)], ['funcOrInsteadOfAnd', combine(is('>', p), 'eller', is('<=', q))]],
      hints: [structure, t`Kvadratroden kræver et tal, der er mindst $0$. Logaritmen kræver et positivt tal.`, t`Kravene er $${L(down)} \ge 0$ og $${L(up)} > 0$.`],
      solution: step(both(atMost, above), t`$x$ skal både være højst $${q}$ og større end $${p}$. Grænsen $${q}$ er med, for $\sqrt{0} = 0$. Grænsen $${p}$ er ikke med, for $\ln(0)$ er ikke defineret.`, true),
      domain: interval(']', p, q, ']'),
    }),
    () => ({
      f: add(sqrt(up), sqrt(down)),
      right: between(p, '<=', '<=', q),
      wrong: [['funcOneCondition', is('>=', p)], ['funcRootStrict', between(p, '<', '<', q)], ['funcOneCondition', is('<=', q)], ['funcOrInsteadOfAnd', combine(is('>=', p), 'eller', is('<=', q))]],
      hints: [structure, t`Begge udtryk under rodtegnene skal være mindst $0$.`, t`Kravene er $${L(up)} \ge 0$ og $${L(down)} \ge 0$.`],
      solution: step(both(atLeast, atMost), t`$x$ skal både være mindst $${p}$ og højst $${q}$. Det er tallene mellem de to grænser og grænserne selv.`, true),
      domain: interval('[', p, q, ']'),
    }),
  ];
  return rng.pick(kinds)();
}

/** A root or a logarithm in the denominator: one of the values it can take is 0. */
function insideDenominator(rng: Rng): DomainTask {
  const r = rng.pick([-5, -4, -3, -2, 1, 2, 3, 4, 5]);
  const structure = t`Der er to ting at holde øje med: Hvornår er nævneren defineret, og hvornår er den $0$?`;
  if (rng.chance(0.5)) {
    const a = rng.int(1, 4);
    const u = zeroAt(r, a);
    return {
      f: div(num(1), sqrt(u)),
      right: is('>', r),
      wrong: [['funcDenominatorZero', is('>=', r)], ['funcRootAsFraction', is('!=', r)], ['funcInnerIsX', is('>', 0)], ['funcBoundarySign', is('>', -r)]],
      hints: [structure, t`Udtrykket under rodtegnet skal være mindst $0$, men det må ikke være $0$, for så er nævneren $0$.`, t`Tilsammen er kravet $${L(u)} > 0$.`],
      solution: [
        { title: 'Stil kravene op', text: t`Kvadratroden kræver, at $${L(u)} \ge 0$. Nævneren må ikke være $0$, så $${L(u)} \ne 0$. Tilsammen skal $${L(u)} > 0$.` },
        { title: 'Løs uligheden', latex: solveLinear(a, r, '>') },
        { title: 'Grænsen selv', text: t`$x = ${r}$ giver $\frac{1}{\sqrt{0}} = \frac{1}{0}$, som ikke er defineret.` },
      ],
      domain: interval(']', r, INF, '['),
    };
  }
  const u = zeroAt(r);
  return {
    f: div(num(1), ln(u)),
    right: combine(is('>', r), 'og', is('!=', r + 1)),
    wrong: [['funcDenominatorZero', is('>', r)], ['funcLogZero', combine(is('>=', r), 'og', is('!=', r + 1))], ['funcOneCondition', is('!=', r + 1)], ['funcLogNegative', is('!=', r)]],
    hints: [structure, t`Logaritmen kræver et positivt tal. Desuden er $\ln(1) = 0$, så tallet i logaritmen må heller ikke være $1$.`, t`Kravene er $${L(u)} > 0$ og $${L(u)} \ne 1$.`],
    solution: [
      { title: 'Logaritmen skal være defineret', latex: solveLinear(1, r, '>') },
      { title: t`Nævneren må ikke være $0$`, text: t`$\ln(u) = 0$ for $u = 1$, så $${L(u)}$ må ikke være $1$.`, latex: t`${L(u)} \ne 1 \quad\Leftrightarrow\quad x \ne ${r + 1}` },
      { title: 'Kræv dem begge', text: t`$x$ skal være større end $${r}$, og $${r + 1}$ skal tages ud.` },
    ],
    domain: t`${interval(']', r, r + 1, '[')} \cup ${interval(']', r + 1, INF, '[')}`,
  };
}

export const domainGenerator: ExerciseGenerator = {
  ...exerciseType('function-domain'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const kinds = { 1: [rootOfLine, rootOfLine, fraction], 2: [logOfLine, rootOfQuadratic, rootOfQuadratic], 3: [twoConditions, twoConditions, insideDenominator] };
    const task = rng.pick(kinds[difficulty as 1 | 2 | 3])(rng);
    const [key, ...rest] = task.wrong;
    const wrong = [key!, ...rng.shuffle(rest).slice(0, 2)];
    const answers = buildChoice('Definitionsmængden', [{ ...task.right, correct: true }, ...wrong.map(([mistake, option]) => ({ ...option, mistake }))], rng);
    return {
      key: { generator: 'function-domain', difficulty, seed },
      prompt: t`Hvad er den største mulige definitionsmængde for $f$?`,
      given: `f(x) = ${L(task.f)}`,
      answers,
      hints: task.hints,
      solution: [...task.solution, { title: 'Definitionsmængden', text: task.right.text, latex: t`\operatorname{Dm}(f) = ${task.domain}` }],
      skills: ['func.domain'],
      mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
    };
  },
};

// ---------- Composite functions ----------

/** outer(inner(x)) for polynomials, by Horner's rule. */
const composePoly = (outer: Polynomial, inner: Polynomial): Polynomial => outer.reduceRight<Polynomial>((acc, c) => addPoly(mulPoly(acc, inner), [c]), []);
const PL = (p: Polynomial): string => L(polyToExpr(p));

/** The two functions, one of them called f and the other g, and the question outer(inner(x)). */
function composition(rng: Rng, outer: Expr, inner: Expr): { given: string; call: string; outerName: string; innerName: string } {
  const [outerName, innerName] = rng.chance(0.5) ? ['f', 'g'] : ['g', 'f'];
  const [f, g] = outerName === 'f' ? [outer, inner] : [inner, outer];
  return { given: t`{f(x) = ${L(f)}},\allowbreak\quad{g(x) = ${L(g)}}`, call: `${outerName}(${innerName}(x))`, outerName, innerName };
}

function composePolynomials(rng: Rng, seed: number): ExerciseInstance {
  const quadraticOutside = rng.chance(0.6);
  let quadratic: Polynomial, line: Polynomial, result: Polynomial;
  do {
    quadratic = poly(rng.pick([1, 1, 1, 2, 3, -1]), rng.nonZero(-5, 5), rng.nonZero(-7, 7));
    line = poly(rng.pick([2, 3, -2, -1]), rng.nonZero(-5, 5));
    result = quadraticOutside ? composePoly(quadratic, line) : composePoly(line, quadratic);
  } while (result.some(Q.isZero) || result.some((c) => Math.abs(Q.toNumber(c)) > 50));
  const [outer, inner] = quadraticOutside ? [quadratic, line] : [line, quadratic];
  const [c, b, a] = [quadratic[0]!, quadratic[1]!, quadratic[2]!];
  const [n, m] = [line[0]!, line[1]!];
  const quadraticExpr = polyToExpr(quadratic);
  const lineOf = (v: Expr): Expr => linearIn(v, Q.toNumber(m), Q.toNumber(n));
  const { given, call, outerName, innerName } = quadraticOutside ? composition(rng, quadraticExpr, lineOf(X)) : composition(rng, lineOf(X), quadraticExpr);
  const lineSquared = mulPoly(line, line);
  const scale = (k: Rat, p: Polynomial): Polynomial => p.map((v) => Q.mul(k, v));
  const answers = buildAnswers(
    [{ kind: 'expression', form: 'expanded', label: `${call} =`, name: 'Den sammensatte funktion', expected: polyToExpr(result) }],
    [
      { id: 'funcCompositionOrder', expr: polyToExpr(composePoly(inner, outer)) },
      { id: 'funcCompositionProduct', expr: polyToExpr(mulPoly(outer, inner)) },
      ...(quadraticOutside
        ? [
            { id: 'funcCompositionPartial', expr: polyToExpr(addPoly(scale(a, lineSquared), [c, b])) },
            { id: 'funcSquareNoCross', expr: polyToExpr(addPoly(scale(a, [Q.mul(n, n), Q.ZERO, Q.mul(m, m)]), addPoly(scale(b, line), [c]))) },
          ]
        : [{ id: 'funcFactorNotDistributed', expr: polyToExpr(addPoly([c, b, Q.mul(m, a)], [n])) }]),
    ],
  );
  // The line keeps its parentheses, also in (4 - 2x)² + (4 - 2x) + 1, where the sum would do without them.
  const lineInside = paren(L(lineOf(X)));
  const inserted = quadraticOutside ? `${coefficient(a)}${lineInside}^{2} ${signed(`${coefficient(b)}${lineInside}`)}${plus(c)}` : L(lineOf(quadraticExpr));
  const expanded = quadraticOutside ? L(add(polyToExpr(scale(a, lineSquared)), polyToExpr(scale(b, line)), ratNum(c))) : L(add(polyToExpr(scale(m, quadratic)), ratNum(n)));
  // A small number to test the result with.
  const x0 = Q.rat([1, 2, -1].find((v) => !Q.isZero(evaluatePoly(inner, Q.rat(v)))) ?? 1);
  const u0 = evaluatePoly(inner, x0);
  return {
    key: { generator: 'composite-function', difficulty: 1, seed },
    prompt: t`Bestem $${call}$. Gang ud, og saml leddene.`,
    given,
    answers,
    hints: [
      t`Læs indefra: $${innerName}$ regner først, og resultatet sættes ind i $${outerName}$.`,
      t`Skriv forskriften for $${outerName}$ op, og erstat *hvert* $x$ med hele $${innerName}(x)$ i parentes.`,
      t`Begynd med $${call} = ${inserted}$.`,
    ],
    solution: [
      { title: t`Sæt $${innerName}(x)$ ind på $x$'s plads i $${outerName}$`, latex: `${call} = ${inserted}` },
      { title: 'Gang ud', ...(quadraticOutside ? { text: t`Husk det dobbelte produkt: $${lineInside}^2 = ${PL(lineSquared)}$.` } : {}), latex: `${call} = ${expanded}` },
      { title: 'Saml leddene', latex: `${call} = ${PL(result)}` },
      { title: t`Kontrol med $x = ${R(x0)}$`, text: t`$${innerName}(${R(x0)}) = ${R(u0)}$ og $${outerName}(${R(u0)}) = ${R(evaluatePoly(outer, u0))}$. Indsæt $x = ${R(x0)}$ i svaret: Det giver også $${R(evaluatePoly(result, x0))}$.` },
    ],
    skills: ['func.composite'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

const ELEMENTARY = { sqrt, exp, ln, sin, cos } as const;

interface Composed {
  readonly outer: Expr;
  readonly inner: Expr;
  readonly expected: Expr;
  readonly mistakes: readonly MistakePattern[];
  /** The inner function inserted, when that is not yet the short way to write it: (sin x)² + 1. */
  readonly inserted?: string;
  /** What remains after inserting, when there is something. */
  readonly rewrite?: SolutionStep;
  /** The two functions in the other order. */
  readonly swapped: string;
  /** The condition on x for the other order, when the reduced formula no longer shows it. */
  readonly swappedFor?: string;
}

/** √, e^x, ln, sin or cos of a polynomial. */
function elementaryOutside(rng: Rng): Composed {
  const name = rng.pick(['sqrt', 'exp', 'ln', 'sin', 'cos'] as const);
  const h = ELEMENTARY[name];
  const positive = name === 'sqrt' || name === 'ln';
  const quadratic = rng.chance(0.5);
  const root = rng.int(2, 5);
  const n = quadratic ? (name === 'sqrt' ? root * root : rng.int(1, 9)) : rng.nonZero(-7, 9);
  const k = rng.pick(positive ? [2, 3, 4, 5] : [2, 3, 4, 5, -2, -3]);
  const first = quadratic ? xSquared : mul(num(k), X);
  const inner = quadratic ? add(xSquared, num(n)) : linearIn(X, k, n);
  return {
    outer: h(X),
    inner,
    expected: h(inner),
    mistakes: [
      { id: 'funcCompositionOrder', expr: name === 'sqrt' && quadratic ? add(X, num(n)) : substitute(inner, 'x', h(X)) },
      { id: 'funcCompositionProduct', expr: mul(h(X), inner) },
      ...(name === 'sqrt' && quadratic ? [{ id: 'funcRootOfSum', expr: add(X, num(root)) }] : []),
      { id: 'funcInnerNotWhole', expr: add(h(first), num(n)) },
    ],
    swapped: quadratic && name === 'exp' ? L(add(exp(mul(num(2), X)), num(n))) : quadratic && name === 'sqrt' ? t`(\sqrt{x})^2 + ${n} = x + ${n}` : L(substitute(inner, 'x', h(X))),
    ...(quadratic && name === 'sqrt' ? { swappedFor: t`x \ge 0` } : {}),
  };
}

/** A polynomial of √x, e^x, ln x, sin x or cos x. */
function elementaryInside(rng: Rng): Composed {
  const quadratic = rng.chance(0.65);
  const name = rng.pick(quadratic ? (['exp', 'exp', 'ln', 'sin', 'cos'] as const) : (['sqrt', 'exp', 'ln', 'sin', 'cos'] as const));
  const h = ELEMENTARY[name];
  const n = rng.nonZero(-7, 9);
  // With a negative factor, 5 - 2√x and √(5 - 2x) have few x in common or none, and the wrong order would not be recognised.
  const k = rng.pick(name === 'sqrt' || name === 'ln' ? [2, 3, 4, 5] : [2, 3, 4, 5, -2, -3]);
  const outer = quadratic ? add(xSquared, num(n)) : linearIn(X, k, n);
  const inner = h(X);
  const expected = quadratic && name === 'exp' ? add(exp(mul(num(2), X)), num(n)) : substitute(outer, 'x', inner);
  return {
    outer,
    inner,
    expected,
    mistakes: [
      { id: 'funcCompositionOrder', expr: h(outer) },
      { id: 'funcCompositionProduct', expr: mul(inner, outer) },
      quadratic ? { id: 'funcSquareInside', expr: add(h(xSquared), num(n)) } : { id: 'funcFactorMovedIn', expr: add(h(mul(num(k), X)), num(n)) },
    ],
    swapped: L(h(outer)),
    ...(quadratic
      ? {
          inserted: `${paren(L(inner))}^{2}${plus(Q.rat(n))}`,
          rewrite:
            name === 'exp'
              ? { title: 'Brug potensreglen', text: t`$(\mathrm{e}^x)^2 = \mathrm{e}^{2x}$, for eksponenterne ganges.` }
              : { title: 'Skriv kvadratet kortere', text: t`$${paren(L(inner))}^2$ skrives normalt $${L(pow(inner, num(2)))}$.` },
        }
      : {}),
  };
}

function composeElementary(rng: Rng, seed: number): ExerciseInstance {
  const { outer, inner, expected, mistakes, inserted, rewrite, swapped, swappedFor } = rng.chance(0.5) ? elementaryOutside(rng) : elementaryInside(rng);
  const { given, call, outerName, innerName } = composition(rng, outer, inner);
  const answers = buildAnswers([{ kind: 'expression', label: `${call} =`, name: 'Den sammensatte funktion', expected }], mistakes);
  return {
    key: { generator: 'composite-function', difficulty: 2, seed },
    prompt: t`Bestem $${call}$.`,
    given,
    answers,
    hints: [
      t`Læs indefra: $${innerName}$ regner først, og resultatet sættes ind i $${outerName}$.`,
      t`Den ydre funktion er $${outerName}(x) = ${L(outer)}$. Erstat $x$ med hele $${innerName}(x)$.`,
      t`Du skal altså beregne $${outerName}${paren(L(inner))}$.`,
    ],
    solution: [
      { title: 'Find den indre og den ydre funktion', text: t`I $${call}$ står $${innerName}$ inderst. Derfor er $${innerName}(x) = ${L(inner)}$ den indre funktion, og $${outerName}(x) = ${L(outer)}$ er den ydre.` },
      { title: 'Sæt den indre ind i den ydre', latex: t`${call} = ${outerName}${paren(L(inner))} = ${inserted ?? L(substitute(outer, 'x', inner))}` },
      ...(rewrite ? [{ ...rewrite, latex: `${call} = ${L(expected)}` }] : []),
      { title: 'Sammenlign med den anden rækkefølge', text: t`Her får du $${innerName}(${outerName}(x)) = ${swapped}$${swappedFor ? t` for $${swappedFor}$` : ''}. Det er en anden funktion.` },
    ],
    skills: ['func.composite'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

interface Decomposition {
  readonly h: Expr;
  readonly g: Expr;
  readonly f: Expr;
  readonly mistakes: readonly MistakePattern[];
  /** How h is rewritten so that g(x) becomes visible. */
  readonly rewrite?: RichText;
}

const U = sym('u');

function decompositions(rng: Rng): ReadonlyArray<() => Decomposition> {
  const a = rng.pick([2, 3, 4, 5, -2, -3]);
  const b = rng.nonZero(-6, 6);
  const c = rng.nonZero(-6, 6);
  const n = rng.int(1, 9);
  const m = rng.int(2, 3);
  const s = rng.nonZero(-4, 4);
  const quadratic = polyToExpr(poly(1, b, c));
  const inserted = (f: Expr, g: Expr): Expr => substitute(f, 'x', g);
  return [
    // (3x + 1)^4 + 2(3x + 1)
    () => {
      const g = linearIn(X, m, s);
      const k = rng.int(3, 5);
      const f = add(pow(X, num(k)), mul(num(a), X));
      return { h: inserted(f, g), g, f, mistakes: [{ id: 'funcOuterPartly', expr: add(pow(X, num(k)), mul(num(a), g)) }] };
    },
    // 5√(x² + 1) - 2 and its relatives
    () => {
      const g = add(xSquared, num(n));
      const h = rng.pick([sqrt, ln]);
      const f = add(mul(num(a), h(X)), num(c));
      return { h: inserted(f, g), g, f, mistakes: [{ id: 'funcOuterPartly', expr: add(mul(num(a), h(add(X, num(n)))), num(c)) }] };
    },
    // sin²x + 3 sin x - 1
    () => {
      const inner = rng.pick([sin, cos, ln]);
      const g = inner(X);
      const name = L(g);
      return {
        h: inserted(quadratic, g),
        g,
        f: quadratic,
        mistakes: [{ id: 'funcOuterPartly', expr: add(xSquared, mul(num(b), g), num(c)) }, { id: 'funcOuterPartly', expr: add(pow(g, num(2)), mul(num(b), X), num(c)) }],
        rewrite: t`$${L(pow(g, num(2)))}$ betyder $${paren(name)}^2 = u^2$.`,
      };
    },
    // e^(2x) - 4e^x + 3
    () => ({
      h: add(exp(mul(num(2), X)), mul(num(b), exp(X)), num(c)),
      g: exp(X),
      f: quadratic,
      mistakes: [{ id: 'funcExpSquareAsDouble', expr: polyToExpr(poly(2 + b, c)) }, { id: 'funcOuterPartly', expr: add(exp(mul(num(2), X)), mul(num(b), X), num(c)) }],
      rewrite: t`Potensreglen giver $\mathrm{e}^{2x} = (\mathrm{e}^x)^2 = u^2$.`,
    }),
    // 3e^(-x²) with the sign in g or in f
    () => {
      const inG = rng.chance(0.5);
      const f = mul(num(a), exp(inG ? X : neg(X)));
      return { h: mul(num(a), exp(neg(xSquared))), g: inG ? neg(xSquared) : xSquared, f, mistakes: [{ id: 'funcOuterSign', expr: mul(num(a), exp(inG ? neg(X) : X)) }] };
    },
    // x^4 - 5x² + 4
    () => ({
      h: add(pow(X, num(4)), mul(num(b), xSquared), num(c)),
      g: xSquared,
      f: quadratic,
      mistakes: [{ id: 'funcOuterPartly', expr: add(pow(X, num(4)), mul(num(b), X), num(c)) }, { id: 'funcOuterPartly', expr: add(xSquared, mul(num(b), xSquared), num(c)) }],
      rewrite: t`$x^4 = (x^2)^2 = u^2$.`,
    }),
    // 4x² + 12x + 10 = (2x + 3)² + 1
    () => {
      const g = poly(m, s);
      const square = mulPoly(g, g);
      const extra = c === -s * s ? 1 : c;
      const h = addPoly(square, [Q.rat(extra)]);
      return {
        h: polyToExpr(h),
        g: polyToExpr(g),
        f: add(xSquared, num(extra)),
        mistakes: [{ id: 'funcOuterConstant', expr: add(xSquared, ratNum(h[0]!)) }],
        rewrite: t`Kvadratet på $g(x)$ er $(${PL(g)})^2 = ${PL(square)}$. Det passer med leddene med $x$ i $h(x)$, så kun konstantleddet skal rettes.`,
      };
    },
  ];
}

function decompose(rng: Rng, seed: number): ExerciseInstance {
  const { h, g, f, mistakes, rewrite } = rng.pick(decompositions(rng))();
  const answers = buildAnswers([{ kind: 'expression', label: 'f(x) =', name: 'Den ydre funktion', expected: f }], [{ id: 'funcOuterIsWhole', expr: h }, ...mistakes]);
  const inU = L(substitute(f, 'x', U));
  return {
    key: { generator: 'composite-function', difficulty: 3, seed },
    prompt: t`$h$ er en sammensat funktion: $h(x) = f(g(x))$. Bestem den ydre funktion $f$.`,
    given: t`{h(x) = ${L(h)}},\allowbreak\quad{g(x) = ${L(g)}}`,
    answers,
    hints: [
      t`Tænk på $g(x)$ som ét tal, $u$. Hvad gør $h$ ved det tal?`,
      t`Omskriv $h(x)$, så $x$ kun optræder som en del af $${L(g)}$. Skriv derefter $u$ hver gang, $${L(g)}$ står der.`,
      rewrite ?? t`$h(x) = ${inU}$, når $u = ${L(g)}$.`,
    ],
    solution: [
      { title: t`Kald den indre funktion $u$`, latex: `u = g(x) = ${L(g)}` },
      { title: t`Skriv $h(x)$ med $u$`, ...(rewrite ? { text: rewrite } : {}), latex: `h(x) = ${inU}` },
      { title: 'Aflæs den ydre funktion', text: t`$f(u) = ${inU}$. Navnet på variablen er uden betydning, så skriv $x$ i stedet for $u$.`, latex: `f(x) = ${L(f)}` },
      { title: 'Kontrol', text: t`Sæt $g(x)$ ind i $f$: $f(g(x)) = ${L(substitute(f, 'x', g))}$, som er $h(x)$.` },
    ],
    skills: ['func.composite'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

export const compositeGenerator: ExerciseGenerator = {
  ...exerciseType('composite-function'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return [composePolynomials, composeElementary, decompose][difficulty - 1]!(rng, seed);
  },
};

// ---------- Inverse functions ----------

interface Inverse {
  readonly f: Expr;
  /** The domain of f as a condition on x, when it is stated. */
  readonly domain?: string;
  /** The formula for f⁻¹ in the variable given. */
  readonly inverse: (v: Expr) => Expr;
  /** The domain of f⁻¹ as a condition on x, when it is not all real numbers. */
  readonly inverseDomain?: string;
  readonly mistakes: readonly MistakePattern[];
  readonly hints: readonly [RichText, RichText];
  /** From y = f(x) to the line before x is isolated. */
  readonly steps: readonly SolutionStep[];
  /** A value of x with a simple function value. */
  readonly test: readonly [x: number, y: number, calculation: string];
}

const Y = sym('y');

function inverseOfLine(rng: Rng): Inverse {
  const b = rng.nonZero(-9, 9);
  if (rng.chance(0.35)) {
    const k = rng.int(2, 5);
    return {
      f: add(div(X, num(k)), num(b)),
      inverse: (v) => mul(num(k), add(v, num(-b))),
      mistakes: [
        { id: 'funcInverseSign', expr: mul(num(k), add(X, num(b))) },
        { id: 'funcInverseOrder', expr: add(mul(num(k), X), num(-b)) },
        { id: 'funcInverseHalfDone', expr: add(div(X, num(k)), num(-b)) },
        { id: 'funcInverseReciprocal', expr: div(num(1), add(div(X, num(k)), num(b))) },
      ],
      hints: [t`Her divideres først med $${k}$, og derefter ${b < 0 ? `trækkes $${-b}$ fra` : `lægges $${b}$ til`}. Ophæv det i modsat rækkefølge.`, t`Begynd med $${L(add(Y, num(-b)))} = ${L(div(X, num(k)))}$.`],
      steps: [{ title: 'Flyt konstantleddet', latex: t`${L(add(Y, num(-b)))} = ${L(div(X, num(k)))}` }, { title: t`Gang hele venstresiden med $${k}$`, latex: t`x = ${L(mul(num(k), add(Y, num(-b))))}` }],
      test: [2 * k, 2 + b, t`${k}\cdot 2 = ${2 * k}`],
    };
  }
  const a = rng.pick(b > 0 ? [2, 3, 4, 5, -2, -3, -4, -5] : [2, 3, 4, 5]);
  const size = Math.abs(a);
  // (x - b)/a, written (b - x)/|a| when a is negative.
  const top = (v: Expr): Expr => (a > 0 ? add(v, num(-b)) : add(num(b), neg(v)));
  const y1 = 2 * a + b;
  return {
    f: linearIn(X, a, b),
    inverse: (v) => div(top(v), num(size)),
    mistakes: [
      { id: 'funcInverseSign', expr: div(add(X, num(b)), num(a)) },
      { id: 'funcInverseSign', expr: div(add(X, num(-b)), num(-a)) },
      { id: 'funcInverseOrder', expr: add(div(X, num(a)), num(-b)) },
      { id: 'funcInverseHalfDone', expr: add(mul(num(a), X), num(-b)) },
      { id: 'funcInverseReciprocal', expr: div(num(1), linearIn(X, a, b)) },
    ],
    hints: [t`Her ganges først med $${a}$, og derefter ${b < 0 ? `trækkes $${-b}$ fra` : `lægges $${b}$ til`}. Ophæv det i modsat rækkefølge.`, t`Begynd med $${L(add(Y, num(-b)))} = ${coefficient(Q.rat(a))}x$.`],
    steps: [{ title: 'Flyt konstantleddet', latex: t`${L(add(Y, num(-b)))} = ${coefficient(Q.rat(a))}x` }, { title: t`Divider hele venstresiden med $${a}$`, latex: t`x = ${a > 0 ? '' : t`\frac{${L(add(Y, num(-b)))}}{${a}} = `}${L(div(top(Y), num(size)))}` }],
    test: [2, y1, t`\frac{${a > 0 ? y1 - b : b - y1}}{${size}} = 2`],
  };
}

/** How far an expression kv + m is from having its positive term first. */
const minusSigns = (k: number, m: number): number => (k < 0 && m <= 0 ? 2 : k < 0 || m < 0 ? 1 : 0);

function inverseOfFraction(rng: Rng): Inverse {
  let a: number, b: number, c: number, d: number, x1: number | undefined;
  do {
    [a, b] = [rng.pick([1, 2, 3, 4, 5, -1, -2]), rng.nonZero(-7, 7)];
    [c, d] = [rng.pick([1, 1, 2]), rng.nonZero(-5, 5)];
    // An x with a whole function value, for the check at the end. The fraction in the check has the denominator ±(bc - ad)/(cx + d).
    const whole = [1, 2, 3, -1, -2, 4, -3, 5, -4, 6, -6, 0].filter((x) => c * x + d !== 0 && (a * x + b) % (c * x + d) === 0);
    x1 = whole.find((x) => Math.abs((b * c - a * d) / (c * x + d)) > 1) ?? whole[0];
    // Not a constant function, one that is its own inverse, or a fraction that can be reduced by 2.
  } while (x1 === undefined || a * d === b * c || a === -d || (c === 2 && [a, b, d].every((v) => v % 2 === 0)));
  // x(cy - a) = b - dy, or with all signs turned x(a - cy) = dy - b.
  const turned = minusSigns(d, -b) + minusSigns(-c, a) < minusSigns(-d, b) + minusSigns(c, -a);
  const top = (v: Expr): Expr => (turned ? linearIn(v, d, -b) : linearIn(v, -d, b));
  const bottom = (v: Expr): Expr => (turned ? linearIn(v, -c, a) : linearIn(v, c, -a));
  const y1 = (a * x1 + b) / (c * x1 + d);
  const sign = turned ? -1 : 1;
  const [numerator, denominator] = [sign * (b - d * y1), sign * (c * y1 - a)];
  const factor = L(linearIn(X, c, d));
  return {
    f: div(linearIn(X, a, b), linearIn(X, c, d)),
    domain: t`x \ne ${R(Q.rat(-d, c))}`,
    inverse: (v) => div(top(v), bottom(v)),
    inverseDomain: t`x \ne ${R(Q.rat(a, c))}`,
    mistakes: [
      { id: 'funcInverseReciprocal', expr: div(linearIn(X, c, d), linearIn(X, a, b)) },
      { id: 'funcInverseCollect', expr: div(linearIn(X, d, b), linearIn(X, c, -a)) },
      { id: 'funcInverseCollect', expr: div(linearIn(X, -d, b), linearIn(X, c, a)) },
    ],
    hints: [t`Gang med nævneren, så brøken forsvinder. Saml derefter alle led med $x$ på den ene side, og sæt $x$ uden for parentes.`, t`Begynd med $y(${factor}) = ${L(linearIn(X, a, b))}$.`],
    steps: [
      { title: 'Gang med nævneren', latex: t`y(${factor}) = ${L(linearIn(X, a, b))}` },
      { title: t`Saml leddene med $x$ på venstre side`, latex: t`${c === 1 ? '' : c}xy ${signed(`${coefficient(Q.rat(-a))}x`)} = ${L(linearIn(Y, -d, b))}` },
      { title: t`Sæt $x$ uden for parentes, og divider`, latex: t`x(${L(linearIn(Y, c, -a))}) = ${L(linearIn(Y, -d, b))} \quad\Leftrightarrow\quad x = ${turned ? t`\frac{${L(linearIn(Y, -d, b))}}{${L(linearIn(Y, c, -a))}} = ` : ''}${L(div(top(Y), bottom(Y)))}` },
    ],
    test: [x1, y1, `${Math.abs(denominator) === 1 ? '' : t`\frac{${numerator}}{${denominator}} = `}${x1}`],
  };
}

function inverseOnDomain(rng: Rng): Inverse {
  const p = rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4]);
  const q = rng.pick([1, 2, 3, 4, 5, 6, -1, -2, -3, -4, -5, -6].filter((k) => Math.abs(k) !== Math.abs(p)));
  const a = rng.pick([2, 3, 4]);
  const minusQ = (v: Expr): Expr => add(v, num(-q));
  const xp = add(X, num(-p));
  const kinds: ReadonlyArray<() => Inverse> = [
    () => ({
      f: add(sqrt(xp), num(q)),
      domain: t`x \ge ${p}`,
      inverse: (v) => add(pow(minusQ(v), num(2)), num(p)),
      inverseDomain: t`x \ge ${q}`,
      mistakes: [
        { id: 'funcInverseNotIsolated', expr: add(xSquared, num(p - q * q)) },
        { id: 'funcInverseNotIsolated', expr: add(xSquared, num(p + q * q)) },
        { id: 'funcInverseSign', expr: add(pow(add(X, num(q)), num(2)), num(p)) },
        { id: 'funcInverseSign', expr: add(pow(minusQ(X), num(2)), num(-p)) },
      ],
      hints: [t`Få først roden til at stå alene. Kvadrér derefter hele den anden side.`, t`Begynd med $${L(minusQ(Y))} = ${L(sqrt(xp))}$.`],
      steps: [{ title: 'Isolér roden', latex: t`${L(minusQ(Y))} = ${L(sqrt(xp))}` }, { title: 'Kvadrér begge sider', latex: t`(${L(minusQ(Y))})^2 = ${L(xp)} \quad\Leftrightarrow\quad x = ${L(add(pow(minusQ(Y), num(2)), num(p)))}` }],
      test: [p + 4, 2 + q, t`2^2${plus(Q.rat(p))} = ${p + 4}`],
    }),
    () => {
      const right = rng.chance(0.7);
      const inverse = (v: Expr): Expr => (right ? add(sqrt(minusQ(v)), num(p)) : add(num(p), neg(sqrt(minusQ(v)))));
      return {
        f: add(pow(xp, num(2)), num(q)),
        domain: t`x ${right ? t`\ge` : t`\le`} ${p}`,
        inverse,
        inverseDomain: t`x \ge ${q}`,
        mistakes: [
          { id: 'funcInverseBranch', expr: add(num(p), right ? neg(sqrt(minusQ(X))) : sqrt(minusQ(X))) },
          { id: 'funcInverseSign', expr: add(num(-p), right ? sqrt(minusQ(X)) : neg(sqrt(minusQ(X)))) },
          { id: 'funcInverseSign', expr: add(num(p), right ? sqrt(add(X, num(q))) : neg(sqrt(add(X, num(q))))) },
          { id: 'funcInverseNotIsolated', expr: add(num(p - q), right ? sqrt(X) : neg(sqrt(X))) },
        ],
        hints: [t`Få først kvadratet til at stå alene. Når du tager kvadratroden, er der to muligheder. Definitionsmængden fortæller, hvilken der er den rigtige.`, t`Begynd med $${L(minusQ(Y))} = ${L(pow(xp, num(2)))}$.`],
        steps: [
          { title: 'Isolér kvadratet', latex: t`${L(minusQ(Y))} = ${L(pow(xp, num(2)))}` },
          { title: 'Tag kvadratroden, og vælg fortegn', text: t`$x ${right ? t`\ge` : t`\le`} ${p}$ betyder, at $${L(xp)} ${right ? t`\ge` : t`\le`} 0$. Derfor er det roden med ${right ? 'plus' : 'minus'}.`, latex: t`${L(xp)} = ${right ? '' : '-'}${L(sqrt(minusQ(Y)))} \quad\Leftrightarrow\quad x = ${L(inverse(Y))}` },
        ],
        test: [right ? p + 2 : p - 2, 4 + q, t`${p} ${right ? '+' : '-'} \sqrt{4} = ${right ? p + 2 : p - 2}`],
      };
    },
    () => {
      const k = rng.pick([1, 2, 3]);
      const cube = k === 1 ? pow(X, num(3)) : mul(num(k), pow(X, num(3)));
      const under = (v: Expr): Expr => (k === 1 ? minusQ(v) : div(minusQ(v), num(k)));
      return {
        f: add(cube, num(q)),
        inverse: (v) => pow(under(v), num(1, 3)),
        mistakes: [
          { id: 'funcInverseSign', expr: pow(k === 1 ? add(X, num(q)) : div(add(X, num(q)), num(k)), num(1, 3)) },
          { id: 'funcInverseNotIsolated', expr: add(pow(k === 1 ? X : div(X, num(k)), num(1, 3)), num(-q)) },
          ...(k === 1 ? [{ id: 'funcInverseReciprocal', expr: div(num(1), add(cube, num(q))) }] : [{ id: 'funcInverseOrder', expr: div(pow(minusQ(X), num(1, 3)), num(k)) }]),
        ],
        hints: [t`Få først $x^3$ til at stå alene. Tag derefter kubikroden af hele den anden side.`, t`Begynd med $${L(minusQ(Y))} = ${L(cube)}$.`],
        steps: [{ title: t`Isolér $x^3$`, latex: t`x^3 = ${L(under(Y))}` }, { title: 'Tag kubikroden', text: 'Kubikroden er defineret for alle tal, også de negative, og der er kun én.', latex: t`x = ${L(pow(under(Y), num(1, 3)))}` }],
        test: [2, 8 * k + q, t`\sqrt[3]{8} = 2`],
      };
    },
    () => {
      const inverse = (v: Expr): Expr => div(ln(minusQ(v)), num(a));
      return {
        f: add(exp(mul(num(a), X)), num(q)),
        inverse,
        inverseDomain: t`x > ${q}`,
        mistakes: [
          { id: 'funcInverseNotIsolated', expr: div(minusQ(ln(X)), num(a)) },
          { id: 'funcInverseNotIsolated', expr: div(add(ln(X), mul(num(-Math.sign(q)), ln(num(Math.abs(q))))), num(a)) },
          { id: 'funcInverseSign', expr: div(ln(add(X, num(q))), num(a)) },
          { id: 'funcInverseOrder', expr: ln(div(minusQ(X), num(a))) },
        ],
        hints: [t`Få først eksponentialfunktionen til at stå alene. Tag derefter den naturlige logaritme af hele den anden side.`, t`Begynd med $${L(minusQ(Y))} = ${L(exp(mul(num(a), X)))}$.`],
        steps: [{ title: 'Isolér eksponentialfunktionen', latex: t`${L(minusQ(Y))} = ${L(exp(mul(num(a), X)))}` }, { title: 'Tag logaritmen', latex: t`\ln(${L(minusQ(Y))}) = ${a}x \quad\Leftrightarrow\quad x = ${L(inverse(Y))}` }],
        test: [0, 1 + q, t`${L(div(ln(num(1)), num(a)))} = 0`],
      };
    },
    () => ({
      f: add(ln(xp), num(q)),
      domain: t`x > ${p}`,
      inverse: (v) => add(exp(minusQ(v)), num(p)),
      mistakes: [
        { id: 'funcInverseNotIsolated', expr: add(exp(X), num(p - q)) },
        { id: 'funcInverseSign', expr: add(exp(add(X, num(q))), num(p)) },
        { id: 'funcInverseSign', expr: add(exp(minusQ(X)), num(-p)) },
      ],
      hints: [t`Få først logaritmen til at stå alene. Brug derefter eksponentialfunktionen på hele den anden side.`, t`Begynd med $${L(minusQ(Y))} = ${L(ln(xp))}$.`],
      steps: [{ title: 'Isolér logaritmen', latex: t`${L(minusQ(Y))} = ${L(ln(xp))}` }, { title: 'Brug eksponentialfunktionen på begge sider', latex: t`${L(exp(minusQ(Y)))} = ${L(xp)} \quad\Leftrightarrow\quad x = ${L(add(exp(minusQ(Y)), num(p)))}` }],
      test: [p + 1, q, t`\mathrm{e}^{0}${plus(Q.rat(p))} = ${p + 1}`],
    }),
  ];
  return rng.pick(kinds)();
}

export const inverseGenerator: ExerciseGenerator = {
  ...exerciseType('inverse-function'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const task = [inverseOfLine, inverseOfFraction, inverseOnDomain][difficulty - 1]!(rng);
    const expected = task.inverse(X);
    const answers = buildAnswers([{ kind: 'expression', label: 'f^{-1}(x) =', name: 'Den omvendte funktion', expected }], task.mistakes);
    const [x1, y1, calculation] = task.test;
    return {
      key: { generator: 'inverse-function', difficulty, seed },
      prompt: task.domain ? t`Funktionen $f$ er defineret for $${task.domain}$. Bestem forskriften for den omvendte funktion $f^{-1}(x)$.` : t`Bestem forskriften for den omvendte funktion $f^{-1}(x)$.`,
      given: `f(x) = ${L(task.f)}`,
      answers,
      hints: [t`Den omvendte funktion går fra $y$ tilbage til $x$. Skriv $y = f(x)$, og løs ligningen med hensyn til $x$.`, ...task.hints],
      solution: [
        { title: t`Skriv $y = f(x)$`, latex: `y = ${L(task.f)}` },
        ...task.steps,
        {
          title: 'Byt om på navnene',
          text: task.inverseDomain ? t`Den omvendte funktion får $y$-værdierne ind, så dens definitionsmængde er værdimængden for $f$: $${task.inverseDomain}$.` : t`Normalt kaldes den uafhængige variabel $x$, så skriv $x$ i stedet for $y$.`,
          latex: `f^{-1}(x) = ${L(expected)}`,
        },
        { title: 'Kontrol', text: t`$f(${x1}) = ${y1}$, og $f^{-1}(${y1}) = ${calculation}$. Du kommer tilbage, hvor du startede.` },
      ],
      skills: ['func.inverse'],
      mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
    };
  },
};

// ---------- Moving and stretching a graph ----------

type Formula = (x: Expr) => Expr;

/** One change of a graph: what the learner is told, and what it does to the formula and to a point. */
interface Change {
  /** Continues "Først" or "Derefter". */
  readonly words: string;
  readonly title: string;
  readonly rule: RichText;
  /** What to watch out for when this is the second change. */
  readonly second?: RichText;
  readonly formula: (h: Formula) => Formula;
  readonly point: (x: Rat, y: Rat) => readonly [Rat, Rat];
}

const shiftRight = (c: number): Change => ({
  words: t`flyttes den $${Math.abs(c)}$ til ${c > 0 ? 'højre' : 'venstre'}`,
  title: 'Flyt vandret',
  rule: t`Erstat $x$ med $x${plus(Q.rat(-c))}$. Så skal $x$ være $${Math.abs(c)}$ ${c > 0 ? 'større' : 'mindre'} for at give den samme værdi.`,
  second: t`Faktoren foran $x$ gælder nu hele parentesen.`,
  formula: (h) => (x) => h(add(x, num(-c))),
  point: (x, y) => [Q.add(x, Q.rat(c)), y],
});

const shiftUp = (d: number): Change => ({
  words: t`flyttes den $${Math.abs(d)}$ ${d > 0 ? 'op' : 'ned'}`,
  title: 'Flyt lodret',
  rule: d > 0 ? t`Læg $${d}$ til alle funktionsværdier.` : t`Træk $${-d}$ fra alle funktionsværdier.`,
  formula: (h) => (x) => add(h(x), num(d)),
  point: (x, y) => [x, Q.add(y, Q.rat(d))],
});

const squeeze = (k: Rat): Change => ({
  words: t`presses den sammen vandret, så alle afstande til $y$-aksen divideres med $${R(k)}$`,
  title: 'Pres sammen vandret',
  rule: t`Erstat $x$ med $${R(k)}x$. Når $x$ er divideret med $${R(k)}$, får $f$ så det samme tal ind som før.`,
  second: t`Kun $x$ erstattes. Tallet fra flytningen bliver stående.`,
  formula: (h) => (x) => h(mul(ratNum(k), x)),
  point: (x, y) => [Q.div(x, k), y],
});

const stretchUp = (k: number): Change => ({
  words: t`strækkes den lodret, så alle afstande til $x$-aksen ganges med $${k}$`,
  title: 'Stræk lodret',
  rule: t`Gang alle funktionsværdier med $${k}$.`,
  second: t`Også tallet fra flytningen ganges.`,
  formula: (h) => (x) => mul(num(k), h(x)),
  point: (x, y) => [x, Q.mul(Q.rat(k), y)],
});

/** Well-known graphs, each with a point that is easy to follow. */
const SHAPES: ReadonlyArray<{ readonly f: Formula; readonly x: number; readonly y: number }> = [
  { f: (u) => pow(u, num(2)), x: 3, y: 9 },
  { f: (u) => pow(u, num(3)), x: 2, y: 8 },
  { f: (u) => pow(u, num(-1)), x: 1, y: 1 },
  { f: sqrt, x: 4, y: 2 },
  { f: exp, x: 0, y: 1 },
  { f: ln, x: 1, y: 0 },
  { f: sin, x: 0, y: 0 },
];

function changeGraph(rng: Rng, seed: number, difficulty: 1 | 2): ExerciseInstance {
  const { f, x, y } = rng.pick(SHAPES);
  const k = rng.pick([2, 3]);
  const horizontal = rng.chance(0.6);
  const stretchFirst = rng.chance(0.5);
  let c: number, d: number, first: Change, second: Change, x1: Rat, y1: Rat;
  /** The two changes, with a shift in the other direction or a stretch the other way for the typical mistakes. */
  const changes = (right: number, up: number, scale: Rat): readonly [Change, Change] => {
    if (difficulty === 1) return [shiftRight(right), shiftUp(up)];
    const pair: readonly [Change, Change] = horizontal ? [squeeze(scale), shiftRight(right)] : [stretchUp(k), shiftUp(up)];
    return stretchFirst ? pair : [pair[1], pair[0]];
  };
  const after = ([one, two]: readonly [Change, Change]): Expr => two.formula(one.formula(f))(X);
  // √ or ln moved c to the right and then stretched instead of squeezed starts at x = kc. The validator only tries small numbers, so kc must be small.
  const startsAt = (right: number): number => (difficulty === 2 && horizontal && !stretchFirst && (f === sqrt || f === ln) ? k * right : 0);
  do {
    c = rng.nonZero(-6, 6);
    d = rng.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6].filter((v) => Math.abs(v) !== Math.abs(c)));
    [first, second] = changes(c, d, Q.rat(k));
    // The point used in the check has to move.
    [x1, y1] = second.point(...first.point(Q.rat(x), Q.rat(y)));
  } while ((Q.toNumber(x1) === x && Q.toNumber(y1) === y) || startsAt(c) > 6);
  const expected = after([first, second]);
  const answers = buildAnswers(
    [{ kind: 'expression', label: 'g(x) =', name: 'Forskriften for den nye graf', expected }],
    [
      { id: 'funcTransformOrder', expr: after([second, first]) },
      { id: 'funcShiftDirection', expr: after(changes(-c, d, Q.rat(k))) },
      { id: 'funcShiftVertical', expr: after(changes(c, -d, Q.rat(k))) },
      { id: 'funcStretchDirection', expr: after(changes(c, d, Q.rat(1, k))) },
      ...(difficulty === 1 ? [{ id: 'funcShiftSwapped', expr: after(changes(-d, c, Q.ONE)) }] : []),
    ],
  );
  return {
    key: { generator: 'graph-transformation', difficulty, seed },
    prompt:
      difficulty === 1
        ? t`Grafen for $f$ ${first.words.replace(' den', '')} og $${Math.abs(d)}$ ${d > 0 ? 'op' : 'ned'}. Bestem forskriften $g(x)$ for den nye graf.`
        : t`Grafen for $f$ ændres i to trin: Først ${first.words}. Derefter ${second.words}. Bestem forskriften $g(x)$ for den nye graf.`,
    given: `f(x) = ${L(f(X))}`,
    answers,
    hints: [
      difficulty === 1 ? 'Den ene flytning ændrer det tal, der går ind i funktionen. Den anden ændrer det, der kommer ud.' : horizontal ? 'Begge ændringer er vandrette. De ændrer det tal, der går ind i funktionen, så de skal foretages på $x$.' : 'Begge ændringer er lodrette. De ændrer det, der kommer ud af funktionen.',
      difficulty === 1 ? t`Den nye graf er $g(x) = f(x - c) + d$, hvor $c$ er flytningen til højre, og $d$ er flytningen op.` : 'Foretag én ændring ad gangen, og brug den anden på den forskrift, du er nået til.',
      t`Begynd med den ${difficulty === 1 ? 'vandrette' : 'første'} ændring. Den giver forskriften $${L(first.formula(f)(X))}$.`,
    ],
    solution: [
      { title: first.title, text: first.rule, latex: L(first.formula(f)(X)) },
      { title: second.title, text: difficulty === 2 && second.second ? `${second.rule} ${second.second}` : second.rule, latex: `g(x) = ${L(expected)}` },
      { title: 'Kontrol med et punkt', text: t`$(${x}, ${y})$ på grafen for $f$ havner i $(${R(x1)}, ${R(y1)})$. Indsæt $x = ${R(x1)}$ i $g$: Det giver $${R(y1)}$, som det skal.` },
    ],
    skills: ['func.graph'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

/** Where a point on the graph of f ends up on y = a·f(b(x - c)) + d. */
function followPoint(rng: Rng, seed: number): ExerciseInstance {
  const a = rng.pick([2, 3, -1, -2]);
  const b = rng.pick([2, 3, 4]);
  let c: number, d: number, x0: number, y0: number, x: number, y: number;
  do {
    [c, d] = [rng.nonZero(-5, 5), rng.nonZero(-7, 7)];
    [x0, y0] = [b * rng.nonZero(-3, 3), rng.nonZero(-5, 5)];
    [x, y] = [x0 / b + c, a * y0 + d];
  } while (x === 0 || x === 1 || y === 0 || y === 1 || x === x0 || y === y0);
  // Half of the time the factor b is multiplied in: f(2x - 6).
  const factored = rng.chance(0.5);
  const inside = L(factored ? mul(num(b), add(X, num(-c))) : add(mul(num(b), X), num(-b * c)));
  const g = t`${coefficient(Q.rat(a))}f(${inside})${plus(Q.rat(d))}`;
  const shared = { kind: 'number', form: 'fraction' } as const;
  const answers = [
    ...buildAnswers(
      [{ ...shared, label: 'x =', name: 'Det nye punkts x-koordinat', expected: num(x) }],
      [
        { id: 'funcPointForward', expr: num(b * (x0 - c)) },
        { id: 'funcShiftDirection', expr: num(x0 / b - c) },
        { id: 'funcStretchDirection', expr: num(x0 * b + c) },
        ...(factored ? [] : [{ id: 'funcShiftNotFactored', expr: num(x0 / b + b * c) }]),
        { id: 'funcPointOrder', expr: num(x0 + c, b) },
      ],
    ),
    ...buildAnswers(
      [{ ...shared, label: 'y =', name: 'Det nye punkts y-koordinat', expected: num(y) }],
      [
        { id: 'funcPointOrder', expr: num(a * (y0 + d)) },
        { id: 'funcShiftVertical', expr: num(a * y0 - d) },
      ],
    ),
  ];
  const [ra, rx0, ry0] = [Q.rat(a), Q.rat(x0), Q.rat(y0)];
  const vertical = [...(a === -1 ? [] : [t`afstanden til $x$-aksen ganget med $${Math.abs(a)}$`]), ...(a < 0 ? ['punktet spejlet i $x$-aksen'] : [])].join(' og ');
  return {
    key: { generator: 'graph-transformation', difficulty: 3, seed },
    prompt: t`Punktet $P$ ligger på grafen for $f$. Bestem koordinaterne til det tilsvarende punkt på grafen for $g$.`,
    given: t`{g(x) = ${g}},\allowbreak\quad{P(${x0}, ${y0})}`,
    answers,
    hints: [
      t`Det eneste, du ved om $f$, er, at $f(${x0}) = ${y0}$. Hvornår bruger $g$ netop den værdi?`,
      t`Parentesen skal give $${x0}$. Løs den ligning, så har du den nye $x$-koordinat. Beregn derefter $g(x)$.`,
      t`Ligningen er $${inside} = ${x0}$.`,
    ],
    solution: [
      { title: t`Find den nye $x$-koordinat`, text: t`$f$ skal have $${x0}$ ind, ligesom i $P$.`, latex: t`${inside} = ${x0} \quad\Leftrightarrow\quad ${factored ? t`x${plus(Q.rat(-c))} = ${x0 / b}` : `${b}x = ${x0 + b * c}`} \quad\Leftrightarrow\quad x = ${x}` },
      { title: t`Find den nye $y$-koordinat`, text: t`Indsæt den nye $x$-koordinat i $g$. Så får $f$ netop $${x0}$ ind, og $f(${x0}) = ${y0}$ kender du fra $P$.`, latex: t`y = g(${x}) = ${times(ra)}f${paren(R(rx0))}${plus(Q.rat(d))} = ${times(ra)}${RP(ry0)}${plus(Q.rat(d))} = ${y}`.replace(t`\cdot f`, 'f') },
      { title: 'Fortolk', text: t`${factored ? '' : t`Skriv parentesen som $${L(mul(num(b), add(X, num(-c))))}$. `}Vandret er afstanden til $y$-aksen divideret med $${b}$, og derefter er punktet flyttet $${Math.abs(c)}$ til ${c > 0 ? 'højre' : 'venstre'}. Lodret er ${vertical}, og derefter er det flyttet $${Math.abs(d)}$ ${d > 0 ? 'op' : 'ned'}.` },
    ],
    skills: ['func.graph'],
    mistakeExplanations: explanations(answers, FUNCTION_MISTAKES),
  };
}

export const transformationGenerator: ExerciseGenerator = {
  ...exerciseType('graph-transformation'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return difficulty === 3 ? followPoint(rng, seed) : changeGraph(rng, seed, difficulty === 1 ? 1 : 2);
  },
};
