import type { Expr } from '@/engine/expressions/expr.ts';
import { add, mul, num, pow, ratNum, sub, X } from '@/engine/expressions/expr.ts';
import type { Rational } from '@/engine/expressions/rational.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, ExerciseGenerator, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { addPoly, evaluatePoly, mulPoly, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { texNumber, texRelation } from '@/lib/texNumber.ts';
import { buildAnswers, explanations, L, signed } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const ALGEBRA_MISTAKES: Readonly<Record<string, RichText>> = {
  algAddAcross: t`Nævnerne er lagt sammen eller trukket fra hinanden. Forlæng til samme nævner, og regn kun på tællerne: $\frac{1}{2} + \frac{1}{3} = \frac{3}{6} + \frac{2}{6} = \frac{5}{6}$, ikke $\frac{2}{5}$.`,
  algLeftToRight: 'Tjek rækkefølgen: Et produkt skal beregnes, før du lægger til eller trækker fra.',
  algDivideNotInverted: t`Du har ganget med brøken i nævneren. Vend den om, før du ganger: At dividere med $\frac{c}{d}$ er at gange med $\frac{d}{c}$.`,
  algWrongInverted: 'Resultatet er vendt på hovedet. Det er brøken *under* den lange brøkstreg, der skal vendes om, ikke tælleren.',
  algMinusBracket: 'Tjek minusparentesen: Når den hæves, skifter *alle* led i den fortegn, ikke kun det første.',
  algFirstTermOnly: t`Faktoren foran parentesen skal ganges på alle led i den, ikke kun på det første: $a(b + c) = ab + ac$.`,
  algSquareNoMiddle: t`Det dobbelte produkt mangler: $(a + b)^2 = a^2 + 2ab + b^2$. Prøv med tal: $(1 + 2)^2 = 9$, men $1^2 + 2^2 = 5$.`,
  algMiddleNotDoubled: t`Midterleddet er kun talt med én gang. I $(a + b)(a + b)$ kommer $ab$ to gange, så leddet er $2ab$.`,
  algSquareCoefficient: t`Tallet foran $x$ skal også kvadreres: $(2x)^2 = 4x^2$, ikke $2x^2$.`,
  algSquareLastMinus: t`Sidste led i kvadratsætningen er et kvadrat, og det er positivt: $(x - 3)^2 = x^2 - 6x + 9$, fordi $(-3)^2 = 9$.`,
  algConjugateSign: t`Tjek fortegnet: $(a + b)(a - b) = a^2 - b^2$. Leddene $ab$ og $-ab$ går ud, og det sidste led er $b\cdot(-b) = -b^2$.`,
  algExponentsMultiplied: t`Eksponenterne er ganget. Når to potenser af $x$ ganges, skal de *lægges sammen*: $x^2\cdot x^3 = x^5$. Tæl faktorerne.`,
  algExponentsAdded: t`Eksponenterne er lagt sammen. I en potens af en potens skal de *ganges*: $(x^2)^3 = x^2\cdot x^2\cdot x^2 = x^6$.`,
  algRootInverted: t`Brøken i eksponenten er vendt om. Rodens nummer er nævneren: $\sqrt[3]{x^2} = x^{\frac{2}{3}}$.`,
  algNegativeExponent: t`Et minus i en eksponent er forsvundet. $x^{-2}$ er $\frac{1}{x^2}$ og ikke $x^2$.`,
  algQuotientReversed: t`Eksponenterne er trukket fra hinanden i den forkerte rækkefølge. Tag tællerens eksponent minus nævnerens: $\frac{x^5}{x^2} = x^{5 - 2} = x^3$.`,
  algCoefficientNotRaised: t`Tallet i parentesen skal også opløftes: $(2x^2)^3 = 2^3\cdot(x^2)^3 = 8x^6$.`,
  algNumeratorOnly: t`Eksponenten uden for parentesen gælder hele brøken, også nævneren: $\left(\frac{a}{b}\right)^n = \frac{a^n}{b^n}$.`,
  algDifferenceAsSquare: t`Gang dit svar ud: $(a - b)^2 = a^2 - 2ab + b^2$ har et led for meget. En differens mellem to kvadrater er $a^2 - b^2 = (a + b)(a - b)$.`,
  algFactorLost: 'Den fælles faktor er forsvundet. Den må ikke divideres væk, for så er det et andet udtryk. Gang dit svar ud, og sammenlign.',
  algCommonTwice: t`Den fælles faktor er talt med to gange. Den sættes uden for *én* gang: $ac + bc = (a + b)c$.`,
  algFactorSign: t`Tjek fortegnene: Gang dit svar ud, og sammenlign led for led med det oprindelige udtryk. Skal du bruge et kvadrat, afgør midterleddets fortegn, om det er $(x + a)^2$ eller $(x - a)^2$.`,
  algCoefficientRoot: t`Tallet foran $x^2$ hører med til kvadratet: $9x^2 = (3x)^2$, så begge faktorer begynder med $3x$.`,
  algMinusFraction: t`Minus foran en brøk gælder hele tælleren. Sæt parentes om den, når du ganger brøken væk: $-\frac{x - 3}{5}$ bliver til $-(x - 3) = -x + 3$.`,
  algRightSideNotMultiplied: 'Begge sider af ligningen skal ganges med det samme tal. Her er højre side ikke blevet ganget.',
  algMovedWithoutSign: 'Et led er flyttet over på den anden side uden at skifte fortegn. Træk det fra på begge sider i stedet, så kan du se, hvad der sker.',
  algDividedWrongWay: t`Divisionen er vendt om. Ligningen $ax = b$ har løsningen $x = \frac{b}{a}$, ikke $\frac{a}{b}$.`,
  algQuadraticSign: t`Tjek fortegnet: Tælleren i løsningsformlen begynder med $-b$.`,
  algQuadraticDenominator: t`Tjek nævneren: Hele tælleren $-b \pm \sqrt{D}$ skal divideres med $2a$.`,
  algNotCollected: t`$a$, $b$ og $c$ kan først aflæses, når højre side er $0$. Saml alle led på venstre side, og husk, at de skifter fortegn.`,
  algZeroRuleNonZero: t`Nulreglen gælder kun, når produktet er $0$. Gang parenteserne ud, og saml alt på venstre side.`,
  algFactorRootSign: t`Fortegnet er forkert. Løs faktoren som en ligning: $x - a = 0$ giver $x = a$, og $x + a = 0$ giver $x = -a$.`,
  algSquareRootNotTaken: t`$x^2 = k$ løses med kvadratroden: $x = \pm\sqrt{k}$. Kontrollér ved at kvadrere dit svar.`,
  algLinearFactor: t`Løs hver faktor helt: $2x - 3 = 0$ giver $2x = 3$ og derefter $x = \frac{3}{2}$.`,
  algFalseRoot: 'Tallet løser kun ligningen *efter* kvadreringen. Indsæt det i ligningen, hvor kvadratroden står alene: Den anden side bliver negativ, og det er en kvadratrod aldrig.',
  algRightSideNotSquared: t`Kun roden er fjernet. Begge sider skal kvadreres, så $x + c$ bliver til $(x + c)^2$.`,
  algSwapped: t`$x$ og $y$ er byttet om. Indsæt dine tal i den første ligning, så kan du se det.`,
  algSubstitutionSign: 'Et fortegn er gået galt i substitutionen. Sæt parentes om det udtryk, du indsætter, og gang ind på alle led.',
  algEliminationSign: 'Gør det samme med *alle* led i ligningen, både til venstre og til højre: Enten lægges de alle til, eller også trækkes de alle fra. Pas på med minus foran et negativt tal.',
  algNotTurned: t`Ulighedstegnet er ikke vendt. Når du dividerer med et negativt tal, vender det: $-x < 1$ betyder $x > -1$.`,
  algMinusIgnored: t`Du har divideret med tallet uden dets minus. Prøv en af dine løsninger i den oprindelige ulighed.`,
  algBoundarySign: 'Ulighedstegnet vender rigtigt, men tallet har forkert fortegn. Tjek divisionen med det negative tal.',
  algRegionSwapped: t`Du har valgt det modsatte område. Prøv et tal mellem de to grænser, og se, om det opfylder uligheden.`,
  algIntervalRootSign: t`Rødderne har forkert fortegn. $(x - a)(x - b)$ er $0$ for $x = a$ og $x = b$. Indsæt grænserne, og kontrollér, at de giver $0$.`,
  algOneSided: t`Kun den ene grænse er taget med. $x^2 < 9$ betyder ikke kun $x < 3$: Også $x = -5$ er mindre end $3$, men $(-5)^2 = 25$.`,
  algAbsCentre: t`Midtpunktet har forkert fortegn. $|x - a|$ er afstanden fra $x$ til $a$, og $|x + a| = |x - (-a)|$ er afstanden til $-a$.`,
  algAbsOneSided: 'Afstanden kan måles til begge sider af midtpunktet. Du har kun taget grænsen til højre med.',
};

// ---------- Helpers shared with algebra-equations.ts ----------

/** A whole number or a reduced fraction in LaTeX. */
export const N = (r: Rational): string => L(ratNum(r));
/** A number after a sign or a dot, with parentheses if it is negative. */
export const paren = (r: Rational): string => (!Q.isNegative(r) ? N(r) : Q.isInteger(r) ? `(${N(r)})` : t`\left(${N(r)}\right)`);
export const int = (n: number): Rational => Q.rat(n);
export const lcm = (a: bigint, b: bigint): bigint => (a / Q.gcd(a, b)) * b;

/** c·e without a coefficient of 1. */
export const times = (c: number, e: Expr): Expr => (c === 1 ? e : mul(num(c), e));
/** px + a without terms that are zero. */
export const linear = (p: number, a: number): Expr => (p === 0 ? num(a) : a === 0 ? times(p, X) : add(times(p, X), num(a)));
export const PL = (p: Polynomial): string => (p.length ? L(polyToExpr(p)) : '0');
/** Terms in LaTeX as one sum: "3", "-x" and "2" become "3 - x + 2". */
export const sumLatex = (terms: readonly string[]): string => terms.reduce((s, x) => `${s} ${signed(x)}`);

/** Draw again until the numbers are clean enough for a calculation by hand. */
export function clean<T>(draw: () => T | null): T {
  for (;;) {
    const drawn = draw();
    if (drawn !== null) return drawn;
  }
}

export const mistake = (id: string, value: Rational): MistakePattern => ({ id, expr: ratNum(value) });

/** One way of asking at some level. The generator adds the answers and the explanations. */
export interface Task {
  readonly given: string;
  readonly mistakes: readonly MistakePattern[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
}

// ---------- Reduce: fractions ----------

interface Reduction extends Task {
  readonly expected: Expr;
  readonly latex?: string;
}

function fraction(rng: Rng): Rational {
  const d = rng.pick([2, 3, 4, 5, 6, 8, 9, 10]);
  return Q.rat(rng.pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n < 2 * d && Q.gcd(BigInt(n), BigInt(d)) === 1n)), d);
}

/** "= 10/30 = 1/3", or only "= 3/10" when there is nothing to cancel. */
function reduced(n: bigint, d: bigint): string {
  const value = Q.rat(n, d);
  return `= ${value.d === d ? '' : `${over(n, d)} = `}${N(value)}`;
}
const over = (n: bigint, d: bigint): string => t`${n < 0n ? '-' : ''}\frac{${n < 0n ? -n : n}}{${d}}`;

/** A whole factor only multiplies the numerator, so there is no "· 1" below the line. */
const productLatex = (a: Rational, b: Rational): string =>
  t`${N(a)}\cdot ${N(b)} = \frac{${a.n}\cdot ${b.n}}{${[a.d, b.d].filter((d) => d !== 1n).join(t`\cdot `)}} ${reduced(a.n * b.n, a.d * b.d)}`;
/** Small enough to multiply in the head. */
const easyProduct = (a: Rational, b: Rational): boolean => a.n * b.n <= 60n && a.d * b.d <= 60n;

const commonDenominator = (terms: readonly Rational[]): bigint => terms.map((x) => x.d).reduce(lcm);

function sumStep(terms: readonly Rational[], title: RichText): SolutionStep {
  const common = commonDenominator(terms);
  const tops = terms.map((x) => x.n * (common / x.d));
  const top = tops.reduce((a, b) => a + b);
  const factor = Q.gcd(top, common);
  return {
    title,
    text: t`Den mindste fællesnævner er $${common}$.${factor > 1n ? t` Til sidst forkortes med $${factor}$.` : ''}`,
    latex: `${sumLatex(terms.map(N))} = ${sumLatex(tops.map((n) => over(n, common)))} ${reduced(top, common)}`,
  };
}

function productStep(a: Rational, b: Rational, title: RichText): SolutionStep {
  const factor = Q.gcd(a.n * b.n, a.d * b.d);
  return { title, ...(factor > 1n ? { text: t`Til sidst forkortes med $${factor}$. Det kan også gøres, før du ganger.` } : {}), latex: productLatex(a, b) };
}

/** A sum that needs a common denominator, and one that is not too large. */
const needsCommon = (terms: readonly Rational[]): boolean => new Set(terms.map((x) => x.d)).size > 1 && commonDenominator(terms) <= 36n;

type FractionDraft = Task & { readonly value: Rational };

/** Three fractions put together, or null when the numbers get large or a step disappears. */
function fractionDraft(variant: 'precedence' | 'nested' | 'minus' | 'factor', sign: 1 | -1, a: Rational, b: Rational, c: Rational): FractionDraft | null {
  const op = sign > 0 ? '+' : '-';
  const signedBy = (x: Rational): Rational => (sign > 0 ? x : Q.neg(x));
  const plus = (p: Rational, q: Rational): Rational => Q.add(p, signedBy(q));
  /** Numerators and denominators added separately. */
  const across = (p: Rational, q: Rational): Rational => Q.rat(p.n + BigInt(sign) * q.n, p.d + BigInt(sign) * q.d);

  if (variant === 'precedence') {
    const product = Q.mul(b, c);
    // The last condition: 5/9 − 5/18 = 5/18 would show the result as a partial result.
    if (product.d === 1n || !needsCommon([a, product]) || !easyProduct(b, c) || Q.ratEquals(plus(a, product), product)) return null;
    return {
      value: plus(a, product),
      given: t`${N(a)} ${op} ${N(b)}\cdot ${N(c)}`,
      mistakes: [mistake('algLeftToRight', Q.mul(plus(a, b), c)), mistake('algAddAcross', across(a, product))],
      hints: [
        'Gange kommer før plus og minus. Beregn produktet, før du gør noget andet.',
        'To brøker ganges tæller med tæller og nævner med nævner. Bagefter skal de to led have samme nævner.',
        t`$${N(b)}\cdot ${N(c)} = ${N(product)}$. Den mindste fællesnævner for $${N(a)}$ og $${N(product)}$ er $${commonDenominator([a, product])}$.`,
      ],
      solution: [
        productStep(b, c, 'Beregn produktet først'),
        sumStep([a, signedBy(product)], sign > 0 ? 'Læg de to brøker sammen' : 'Træk produktet fra'),
      ],
    };
  }

  if (variant === 'minus') {
    const terms = [a, Q.neg(b), Q.neg(signedBy(c))];
    if (b.d === c.d || !needsCommon(terms)) return null;
    return {
      value: Q.sub(a, plus(b, c)),
      given: t`${N(a)} - \left(${N(b)} ${op} ${N(c)}\right)`,
      mistakes: [mistake('algMinusBracket', Q.add(Q.sub(a, b), signedBy(c))), mistake('algAddAcross', Q.sub(a, across(b, c)))],
      hints: [
        'Der er minus foran en parentes. Hæv den, eller regn den ud for sig, før du trækker fra.',
        'Når en minusparentes hæves, skifter alle led i den fortegn. Derefter skal alle tre brøker have samme nævner.',
        t`Udtrykket er lig med $${sumLatex(terms.map(N))}$, og den mindste fællesnævner er $${commonDenominator(terms)}$.`,
      ],
      solution: [
        { title: 'Hæv minusparentesen', text: 'Begge led i parentesen skifter fortegn.', latex: t`${N(a)} - \left(${N(b)} ${op} ${N(c)}\right) = ${sumLatex(terms.map(N))}` },
        sumStep(terms, 'Regn med samme nævner'),
      ],
    };
  }

  const inner = plus(a, b);
  if (!needsCommon([a, b]) || inner.n <= 0n || inner.d === 1n) return null;
  const innerStep = (title: RichText): SolutionStep => sumStep([a, signedBy(b)], title);

  if (variant === 'nested') {
    const inverse = Q.div(Q.ONE, c);
    if (!easyProduct(inner, inverse)) return null;
    return {
      value: Q.div(inner, c),
      given: t`\frac{\dfrac{${a.n}}{${a.d}} ${op} \dfrac{${b.n}}{${b.d}}}{\dfrac{${c.n}}{${c.d}}}`,
      mistakes: [
        mistake('algDivideNotInverted', Q.mul(inner, c)),
        mistake('algWrongInverted', Q.div(c, inner)),
        mistake('algAddAcross', Q.div(across(a, b), c)),
      ],
      hints: [
        'Den lange brøkstreg virker som en parentes. Regn tælleren ud først, så der kun er én brøk over stregen.',
        'At dividere med en brøk er at gange med den omvendte brøk.',
        t`Tælleren er $${N(a)} ${op} ${N(b)} = ${N(inner)}$, og den omvendte af $${N(c)}$ er $${N(inverse)}$.`,
      ],
      solution: [innerStep('Regn tælleren ud'), productStep(inner, inverse, t`Gang med den omvendte af $${N(c)}$`)],
    };
  }

  if (!easyProduct(c, inner)) return null;
  return {
    value: Q.mul(c, inner),
    given: t`${N(c)}\cdot\left(${N(a)} ${op} ${N(b)}\right)`,
    mistakes: [mistake('algFirstTermOnly', plus(Q.mul(c, a), b)), mistake('algAddAcross', Q.mul(c, across(a, b)))],
    hints: [
      'Parentesen skal regnes ud, før du ganger.',
      'I parentesen skal brøkerne have samme nævner. Bagefter ganges tæller med tæller og nævner med nævner.',
      t`Fællesnævneren i parentesen er $${commonDenominator([a, b])}$, og parentesen er lig med $${N(inner)}$.`,
    ],
    solution: [innerStep('Regn parentesen ud'), productStep(c, inner, 'Gang de to brøker')],
  };
}

function fractionTask(rng: Rng): Reduction {
  const variant = rng.pick(['precedence', 'nested', 'minus', 'factor'] as const);
  const sign = rng.pick([1, -1] as const);
  const { value, ...task } = clean(() => {
    const drawn = [fraction(rng), fraction(rng), fraction(rng)] as const;
    const draft = fractionDraft(variant, sign, ...drawn);
    // The prompt asks for a fraction, and not one of those in the question. A large denominator is only a test of patience.
    if (!draft || drawn.some((f) => Q.ratEquals(f, draft.value))) return null;
    return draft.value.d > 1n && draft.value.d <= 36n && Math.abs(Q.toNumber(draft.value)) < 5 ? draft : null;
  });
  const decimal = Q.toNumber(value);
  const check = { title: 'Kontrol', text: t`Beregn det oprindelige udtryk på en lommeregner, og sammenlign: $${N(value)} ${texRelation(decimal, 3)} ${texNumber(decimal, 3)}$.` };
  return { ...task, solution: [...task.solution, check], expected: ratNum(value) };
}

// ---------- Reduce: brackets ----------

/** One half of a difference to expand, with the ways it typically goes wrong. */
interface Bracket {
  readonly expr: Expr;
  readonly value: Polynomial;
  readonly wrong: ReadonlyArray<{ readonly id: string; readonly value: Polynomial }>;
  readonly rule: RichText;
  readonly step: SolutionStep;
}

/** (px + a)² */
function squareOf(p: number, a: number): Bracket {
  const [size, s] = [Math.abs(a), Math.sign(a)];
  const expr = pow(linear(p, a), num(2));
  const value = poly(p * p, 2 * p * a, a * a);
  const px = L(times(p, X));
  const op = a < 0 ? '-' : '+';
  return {
    expr,
    value,
    wrong: [
      { id: 'algSquareNoMiddle', value: poly(p * p, 0, a * a) },
      ...(p > 1 ? [{ id: 'algSquareCoefficient', value: poly(p, 2 * p * a, a * a) }] : []),
      { id: 'algMiddleNotDoubled', value: poly(p * p, p * a, a * a) },
      ...(s < 0 ? [{ id: 'algSquareLastMinus', value: poly(p * p, 2 * p * a, -a * a) }] : []),
    ],
    rule: t`$(a ${op} b)^2 = a^2 ${op} 2ab + b^2$, her med $a = ${px}$ og $b = ${size}$`,
    step: { title: t`Gang $${L(expr)}$ ud`, latex: t`${L(expr)} = ${p > 1 ? `(${px})` : 'x'}^{2} ${op} 2\cdot ${px}\cdot ${size} + ${size}^{2} = ${PL(value)}` },
  };
}

/** (px − a)(px + a) */
function conjugates(p: number, a: number): Bracket {
  const expr = mul(linear(p, -a), linear(p, a));
  const value = poly(p * p, 0, -a * a);
  return {
    expr,
    value,
    wrong: [
      { id: 'algConjugateSign', value: poly(p * p, 0, a * a) },
      ...(p > 1 ? [{ id: 'algSquareCoefficient', value: poly(p, 0, -a * a) }] : []),
    ],
    rule: t`$(a + b)(a - b) = a^2 - b^2$, her med $a = ${L(times(p, X))}$ og $b = ${a}$`,
    step: { title: t`Gang $${L(expr)}$ ud`, latex: t`${L(expr)} = ${p > 1 ? `(${L(times(p, X))})` : 'x'}^{2} - ${a}^{2} = ${PL(value)}` },
  };
}

/** kx(px + a) */
function monomialTimes(k: number, p: number, a: number): Bracket {
  const front = times(k, X);
  const expr = mul(front, linear(p, a));
  const value = poly(k * p, k * a, 0);
  return {
    expr,
    value,
    wrong: [{ id: 'algFirstTermOnly', value: poly(k * p, 0, a) }],
    rule: t`$a(b + c) = ab + ac$, her med $a = ${L(front)}$ uden for parentesen`,
    step: { title: t`Gang $${L(expr)}$ ud`, latex: `${L(expr)} = ${PL(value)}` },
  };
}

function bracketTask(rng: Rng): Reduction {
  const { first, second, value } = clean(() => {
    const p = rng.weighted([[1, 3], [2, 3], [3, 2]] as const);
    const [a, b] = [rng.nonZero(-6, 6), rng.nonZero(-7, 7)];
    const square = squareOf(p, a);
    const pairs: readonly (readonly [Bracket, Bracket])[] = [
      [square, conjugates(1, Math.abs(b))],
      [square, monomialTimes(1, 1, b)],
      [square, squareOf(1, b)],
      [conjugates(p, Math.abs(a)), squareOf(1, b)],
      [monomialTimes(p, 1, b), squareOf(1, a)],
    ];
    const [first, second] = rng.pick(pairs);
    const value = addPoly(first.value, second.value.map(Q.neg));
    // The result keeps an x and at least one more term.
    const terms = value.filter((c) => !Q.isZero(c)).length;
    return value.length > 1 && terms > 1 && value.every((c) => Math.abs(Q.toNumber(c)) <= 60) ? { first, second, value } : null;
  });
  const minus = (p: Polynomial, q: Polynomial): Expr => polyToExpr(addPoly(p, q.map(Q.neg)));
  /** The minus reaches only the first term of the bracket. */
  const minusFirstOnly = second.value.map((c, k) => (k === second.value.length - 1 ? c : Q.neg(c)));
  const at = evaluatePoly(value, Q.ONE);
  return {
    given: L(sub(first.expr, second.expr)),
    expected: polyToExpr(value),
    mistakes: [
      { id: 'algMinusBracket', expr: minus(first.value, minusFirstOnly) },
      ...first.wrong.map((w) => ({ id: w.id, expr: minus(w.value, second.value) })),
      ...second.wrong.map((w) => ({ id: w.id, expr: minus(first.value, w.value) })),
    ],
    hints: [
      'Udtrykket er en differens. Gang de to dele ud hver for sig, før du samler leddene.',
      `Første del: ${first.rule}. Anden del: ${second.rule}.`,
      t`$${L(first.expr)} = ${PL(first.value)}$. Sæt parentes om den anden del, når du trækker den fra.`,
    ],
    solution: [
      first.step,
      second.step,
      { title: 'Træk fra med parentes om hele den anden del', latex: `${PL(first.value)} - (${PL(second.value)}) = ${sumLatex([PL(first.value), ...termsOf(second.value.map(Q.neg))])}` },
      { title: 'Saml leddene', latex: PL(value) },
      { title: 'Kontrol', text: t`Indsæt et tal i begge udtryk. Med $x = 1$ giver både det oprindelige udtryk og resultatet $${N(at)}$.` },
    ],
  };
}

/** The terms of a polynomial in LaTeX, highest power first. */
const termsOf = (p: Polynomial): string[] => p.flatMap((c, k) => (Q.isZero(c) ? [] : [PL([...Array.from({ length: k }, () => Q.ZERO), c])])).reverse();

// ---------- Reduce: powers and roots ----------

/** A power of x as written in the question, with its exponent. */
interface PowerFactor {
  readonly latex: string;
  readonly exponent: Rational;
}

const xTo = (r: Rational): string => (Q.isOne(r) ? 'x' : `x^{${N(r)}}`);
const whole = (n: number): PowerFactor => ({ latex: xTo(int(n)), exponent: int(n) });
const root = (index: number, n: number): PowerFactor => ({ latex: t`\sqrt${index === 2 ? '' : `[${index}]`}{${xTo(int(n))}}`, exponent: Q.rat(n, index) });
const squareRoot = (rng: Rng): PowerFactor => root(2, rng.pick([1, 1, 3, 5]));

const multiplyPowers = (a: Rational, b: Rational): string => t`${xTo(a)}\cdot ${xTo(b)} = x^{${N(a)} + ${paren(b)}} = ${xTo(Q.add(a, b))}`;
const dividePowers = (a: Rational, b: Rational): string => t`\frac{${xTo(a)}}{${xTo(b)}} = x^{${N(a)} - ${paren(b)}} = ${xTo(Q.sub(a, b))}`;
const raisePower = (a: Rational, n: number): string => t`\left(${xTo(a)}\right)^{${n}} = x^{${N(a)}\cdot ${paren(int(n))}} = ${xTo(Q.mul(a, int(n)))}`;
const rootStep = (...roots: readonly PowerFactor[]): SolutionStep => ({
  title: roots.length > 1 ? 'Skriv rødderne som potenser' : 'Skriv roden som en potens',
  latex: roots.map((r) => `${r.latex} = ${xTo(r.exponent)}`).join(t`, \qquad `),
});

interface PowerDraft extends Omit<Task, 'mistakes'> {
  /** The number in front, if it is not 1. */
  readonly coefficient?: Rational;
  readonly exponent: Rational;
  /** Wrong exponents, with the wrong number in front when that is the mistake. */
  readonly wrong: ReadonlyArray<readonly [id: string, exponent: Rational, coefficient?: Rational]>;
  /** The index of a root that is not a square root. */
  readonly otherRoot?: 3 | 4;
}

/** A number x = 2ᵏ with whole roots to insert in the check. */
const ROOT_CHECKS = {
  2: { k: 2, inserted: t`$x = 4$, hvor $\sqrt{4} = 2$` },
  3: { k: 6, inserted: t`$x = 64$, hvor $\sqrt{64} = 8$ og $\sqrt[3]{64} = 4$` },
  4: { k: 4, inserted: t`$x = 16$, hvor $\sqrt{16} = 4$ og $\sqrt[4]{16} = 2$` },
} as const;

/** xᵐ√x / xⁿ */
function rootInQuotient(rng: Rng): PowerDraft | null {
  const radical = squareRoot(rng);
  const r = radical.exponent;
  // At most one of the whole exponents is negative.
  const [m, n] = rng.pick([[rng.int(1, 5), rng.int(1, 6)], [rng.int(1, 4), -rng.int(1, 3)], [-rng.int(1, 4), rng.int(1, 3)]]);
  if (m === n) return null;
  const [top, bottom] = [whole(m), whole(n)];
  const numerator = Q.add(top.exponent, r);
  return {
    exponent: Q.sub(numerator, bottom.exponent),
    given: t`\frac{${top.latex}${radical.latex}}{${bottom.latex}}`,
    wrong: [
      ['algExponentsMultiplied', Q.sub(Q.mul(top.exponent, r), bottom.exponent)],
      ['algQuotientReversed', Q.sub(bottom.exponent, numerator)],
      ['algRootInverted', Q.sub(Q.add(top.exponent, Q.div(Q.ONE, r)), bottom.exponent)],
      ...(m < 0 || n < 0 ? [['algNegativeExponent', Q.sub(Q.add(int(Math.abs(m)), r), int(Math.abs(n)))] as const] : []),
    ],
    hints: [
      'Skriv først roden som en potens. Så består brøken kun af potenser af $x$.',
      'Når potenser ganges, lægges eksponenterne sammen. Når de divideres, trækkes nævnerens eksponent fra.',
      t`$${radical.latex} = ${xTo(r)}$, så tælleren er $${xTo(numerator)}$.`,
    ],
    solution: [
      rootStep(radical),
      { title: 'Læg eksponenterne i tælleren sammen', latex: multiplyPowers(top.exponent, r) },
      { title: 'Træk nævnerens eksponent fra', latex: dividePowers(numerator, bottom.exponent) },
    ],
  };
}

/** (xᵐ)ⁿ·√x or (xᵐ)ⁿ/√x */
function powerOfPower(rng: Rng): PowerDraft {
  const radical = squareRoot(rng);
  const r = radical.exponent;
  const [m, n] = [rng.pick([-3, -2, -1, 2, 3]), rng.pick([2, 3])];
  const divided = rng.chance(0.5);
  const power = int(m * n);
  const combine = divided ? Q.sub : Q.add;
  const raised = t`\left(${whole(m).latex}\right)^{${n}}`;
  return {
    exponent: combine(power, r),
    given: divided ? t`\frac{${raised}}{${radical.latex}}` : t`${raised}\cdot ${radical.latex}`,
    wrong: [
      ['algExponentsAdded', combine(int(m + n), r)],
      ['algRootInverted', combine(power, Q.div(Q.ONE, r))],
      ...(m < 0 ? [['algNegativeExponent', combine(int(-m * n), r)] as const] : []),
      divided ? ['algQuotientReversed', Q.sub(r, power)] : ['algExponentsMultiplied', Q.mul(power, r)],
    ],
    hints: [
      'Der er en potens af en potens og en rod. Skriv hver af dem som én potens af $x$.',
      t`I en potens af en potens ganges eksponenterne: $(x^m)^n = x^{m\cdot n}$. En kvadratrod er en potens med nævneren $2$ i eksponenten.`,
      t`$${raised} = ${xTo(power)}$ og $${radical.latex} = ${xTo(r)}$.`,
    ],
    solution: [
      { title: 'Gang eksponenterne i potensen af en potens', latex: raisePower(int(m), n) },
      rootStep(radical),
      divided ? { title: 'Træk nævnerens eksponent fra', latex: dividePowers(power, r) } : { title: 'Læg eksponenterne sammen', latex: multiplyPowers(power, r) },
    ],
  };
}

/** (kxᵐ)ⁿ / (jxᵇ√x) */
function powerOfProduct(rng: Rng): PowerDraft {
  const [k, n, j] = rng.pick([[2, 3, 2], [2, 3, 4], [2, 4, 8], [3, 2, 3], [4, 2, 2], [4, 2, 8], [5, 2, 5], [6, 2, 4]] as const);
  const m = rng.pick([1, 2, 3, -1, -2]);
  const b = rng.int(1, 3);
  const below = Q.add(int(b), Q.rat(1, 2));
  const power = int(m * n);
  const coefficient = Q.rat(k ** n, j);
  const top = t`\left(${k}${whole(m).latex}\right)^{${n}}`;
  const bottom = t`${j}${whole(b).latex}\sqrt{x}`;
  return {
    coefficient,
    exponent: Q.sub(power, below),
    given: t`\frac{${top}}{${bottom}}`,
    wrong: [
      ['algCoefficientNotRaised', Q.sub(power, below), Q.rat(k, j)],
      ['algCoefficientNotRaised', Q.sub(power, below), Q.rat(k * n, j)],
      ...(m === 1 ? [] : [['algExponentsAdded', Q.sub(int(m + n), below)] as const]),
      ['algQuotientReversed', Q.sub(below, power)],
    ],
    hints: [
      'Regn tælleren og nævneren ud hver for sig. Begge kan skrives som et tal gange en potens af $x$.',
      t`En potens af et produkt gælder hver faktor: $(ab)^n = a^nb^n$. Roden er $\sqrt{x} = x^{\frac{1}{2}}$.`,
      t`Tælleren er $${k ** n}${xTo(power)}$, og nævneren er $${j}${xTo(below)}$.`,
    ],
    solution: [
      { title: 'Opløft både tallet og potensen', latex: t`${top} = ${k}^{${n}}\cdot x^{${m === 1 ? '' : t`${m}\cdot `}${n}} = ${k ** n}${xTo(power)}` },
      { title: 'Skriv nævneren med én potens', latex: t`${bottom} = ${j}x^{${b} + \frac{1}{2}} = ${j}${xTo(below)}` },
      { title: 'Divider tallene for sig og potenserne for sig', latex: t`\frac{${k ** n}}{${j}}\cdot x^{${N(power)} - ${N(below)}} = ${N(coefficient)}${xTo(Q.sub(power, below))}` },
    ],
  };
}

/** √x·∛x / xⁿ, or with a fourth root */
function twoRoots(rng: Rng): PowerDraft {
  const index = rng.pick([3, 3, 4] as const);
  const [square, other] = [root(2, rng.pick([1, 1, 3])), root(index, rng.pick(index === 3 ? [1, 2, 4, 5] : [1, 3, 5]))];
  const [r, s] = [square.exponent, other.exponent];
  const sum = Q.add(r, s);
  const common = lcm(r.d, s.d);
  const n = int(rng.int(1, 3));
  return {
    otherRoot: index,
    exponent: Q.sub(sum, n),
    given: t`\frac{${square.latex}\cdot ${other.latex}}{${xTo(n)}}`,
    wrong: [
      ['algExponentsMultiplied', Q.sub(Q.mul(r, s), n)],
      ['algRootInverted', Q.sub(Q.add(Q.div(Q.ONE, r), Q.div(Q.ONE, s)), n)],
      ['algAddAcross', Q.sub(Q.rat(r.n + s.n, r.d + s.d), n)],
      ['algQuotientReversed', Q.sub(n, sum)],
    ],
    hints: [
      'Rødderne er af forskellig slags. Skriv dem som potenser, så kan de samles.',
      t`$\sqrt[n]{x^m} = x^{\frac{m}{n}}$. Læg eksponenterne i tælleren sammen med fællesnævneren $${common}$, og træk nævnerens eksponent fra.`,
      t`$${square.latex} = ${xTo(r)}$ og $${other.latex} = ${xTo(s)}$.`,
    ],
    solution: [
      rootStep(square, other),
      { title: 'Læg eksponenterne i tælleren sammen', text: t`$${N(r)} + ${N(s)} = ${over(r.n * (common / r.d), common)} + ${over(s.n * (common / s.d), common)} = ${N(sum)}$.`, latex: multiplyPowers(r, s) },
      { title: 'Træk nævnerens eksponent fra', latex: dividePowers(sum, n) },
    ],
  };
}

/** (xᵐ/√x)ⁿ */
function powerOfQuotient(rng: Rng): PowerDraft {
  const radical = squareRoot(rng);
  const r = radical.exponent;
  const [m, n] = [rng.pick([1, 2, 2, 3, 3, 4, -1, -2]), rng.pick([3, 3, -1, -3])];
  const inner = Q.sub(int(m), r);
  return {
    exponent: Q.mul(inner, int(n)),
    given: t`\left(\frac{${whole(m).latex}}{${radical.latex}}\right)^{${n}}`,
    wrong: [
      ['algNumeratorOnly', Q.sub(int(m * n), r)],
      ['algExponentsAdded', Q.add(inner, int(n))],
      ['algQuotientReversed', Q.mul(Q.neg(inner), int(n))],
      ['algRootInverted', Q.mul(Q.sub(int(m), Q.div(Q.ONE, r)), int(n))],
    ],
    hints: [
      'Reducér brøken i parentesen til én potens af $x$, før du bruger eksponenten uden for.',
      'Når du dividerer potenser, trækkes eksponenterne fra hinanden. Når du opløfter en potens, ganges de.',
      t`Parentesen er $\frac{${whole(m).latex}}{${xTo(r)}} = ${xTo(inner)}$.`,
    ],
    solution: [
      rootStep(radical),
      { title: 'Reducér parentesen', latex: dividePowers(int(m), r) },
      { title: 'Gang med eksponenten uden for parentesen', latex: raisePower(inner, n) },
    ],
  };
}

function powerTask(rng: Rng): Reduction {
  const draw = rng.pick([rootInQuotient, powerOfPower, powerOfProduct, twoRoots, powerOfQuotient]);
  const { coefficient = Q.ONE, exponent, wrong, otherRoot = 2, ...task } = clean(() => {
    const draft = draw(rng);
    // Larger exponents only make the check unwieldy.
    return draft && Math.abs(Q.toNumber(draft.exponent)) <= (draft.otherRoot ? 1.5 : 4.5) ? draft : null;
  });
  const written = (e: Rational, c = coefficient): Expr => simplify(mul(ratNum(c), pow(X, ratNum(e))));
  const { k, inserted } = ROOT_CHECKS[otherRoot];
  const value = Q.mul(coefficient, Q.powInt(int(2), Q.mul(exponent, int(k)).n));
  return {
    ...task,
    expected: written(exponent),
    latex: `${Q.isOne(coefficient) ? '' : N(coefficient)}${xTo(exponent)}`,
    mistakes: wrong.map(([id, e, c]) => ({ id, expr: written(e, c) })),
    solution: [...task.solution, { title: 'Kontrol', text: t`Indsæt ${inserted}. Både det oprindelige udtryk og resultatet giver $${N(value)}$.` }],
  };
}

// ---------- Reduce: factorise ----------

/** Check with a number that does not make the expression 0. */
function checkWithNumber(p: Polynomial): SolutionStep {
  const at = [1, 2, 3, 4].find((x) => !Q.isZero(evaluatePoly(p, int(x))))!;
  return { title: 'Kontrol', text: t`Indsæt et tal i begge udtryk. Med $x = ${at}$ giver de begge $${N(evaluatePoly(p, int(at)))}$.` };
}

/** p²x² − b² */
function differenceTask(rng: Rng): Reduction {
  const p = rng.pick([2, 3, 4, 5]);
  const b = rng.pick([1, 2, 3, 5, 7].filter((k) => Q.gcd(BigInt(k), BigInt(p)) === 1n));
  const given = PL(poly(p * p, 0, -b * b));
  const expected = mul(linear(p, b), linear(p, -b));
  return {
    given,
    expected,
    mistakes: [
      { id: 'algCoefficientRoot', expr: mul(linear(p * p, b), linear(p * p, -b)) },
      { id: 'algDifferenceAsSquare', expr: pow(linear(p, -b), num(2)) },
    ],
    hints: [
      'Der er to led med minus imellem, og de har ingen fælles faktor. Er de begge kvadrater?',
      t`Læs kvadratsætningen baglæns: $a^2 - b^2 = (a + b)(a - b)$.`,
      t`$${p * p}x^2 = (${p}x)^2$ og $${b * b} = ${b}^2$.`,
    ],
    solution: [
      { title: 'Skriv begge led som kvadrater', latex: t`${given} = (${p}x)^{2} - ${b}^{2}` },
      { title: t`Brug $a^2 - b^2 = (a + b)(a - b)$`, latex: L(expected) },
      { title: 'Kontrol', text: t`Gang ud: $(${p}x)^2 - ${p * b}x + ${p * b}x - ${b}^2 = ${given}$.` },
    ],
  };
}

/** px(x + a) + b(x + a), where the common factor is a whole bracket. */
function groupedTask(rng: Rng): Reduction {
  const { p, a, b } = clean(() => {
    const drawn = { p: rng.pick([1, 2, 2, 3]), a: rng.nonZero(-7, 7), b: rng.nonZero(-7, 7) };
    return Q.gcd(BigInt(drawn.p), BigInt(Math.abs(drawn.b))) === 1n && Math.abs(drawn.a * drawn.p) !== Math.abs(drawn.b) ? drawn : null;
  });
  const common = linear(1, a);
  const [front, rest] = [L(times(p, X)), linear(p, b)];
  const given = `${front}(${L(common)}) ${signed(String(b))}(${L(common)})`.replace(/([+-]) 1\(/, '$1 (');
  const expected = mul(rest, common);
  return {
    given,
    expected,
    mistakes: [
      { id: 'algCommonTwice', expr: mul(rest, pow(common, num(2))) },
      { id: 'algFactorLost', expr: rest },
      { id: 'algFactorSign', expr: mul(linear(p, -b), common) },
      { id: 'algFactorSign', expr: mul(rest, linear(1, -a)) },
    ],
    hints: [
      'De to led har en hel parentes til fælles. Betragt den som ét tal.',
      t`Sæt den fælles faktor uden for en ny parentes: $ac + bc = (a + b)c$.`,
      t`Den fælles faktor er $c = ${L(common)}$. Det, der står foran den, er $${front}$ i det første led og $${b}$ i det andet.`,
    ],
    solution: [
      { title: 'Find den fælles faktor', text: t`Begge led er noget ganget med $(${L(common)})$: Det første er $${front}$ gange parentesen, og det andet er $${b}$ gange parentesen.` },
      { title: t`Sæt $(${L(common)})$ uden for en ny parentes`, latex: `${given} = ${L(expected)}` },
      checkWithNumber(mulPoly(poly(p, b), poly(1, a))),
    ],
  };
}

function factorTask(rng: Rng): Reduction {
  const variant = rng.weighted([['cubic', 2], ['difference', 2], ['grouped', 3], ['scaled', 1], ['square', 1], ['cubic-square', 1]] as const);
  if (variant === 'difference') return differenceTask(rng);
  if (variant === 'grouped') return groupedTask(rng);

  // A common factor, and a square or a difference of squares inside.
  const [a, s] = [rng.int(2, 7), rng.pick([1, -1] as const)];
  const cubic = variant === 'cubic' || variant === 'cubic-square';
  const isSquare = variant === 'square' || variant === 'cubic-square';
  const k = variant === 'cubic-square' ? 1 : rng.pick(cubic ? [1, 2, 3] : [2, 3, 5]);
  const front = cubic ? times(k, X) : num(k);
  const inner = isSquare ? poly(1, 2 * s * a, a * a) : poly(1, 0, -a * a);
  const given = mulPoly(cubic ? poly(k, 0) : poly(k), inner);
  const [plusA, minusA] = [linear(1, a), linear(1, -a)];
  const factors = isSquare ? [pow(linear(1, s * a), num(2))] : [plusA, minusA];
  const expected = mul(front, ...factors);
  const op = s > 0 ? '+' : '-';
  return {
    given: PL(given),
    expected,
    mistakes: [
      { id: 'algFactorLost', expr: mul(...factors) },
      ...(isSquare
        ? [{ id: 'algFactorSign', expr: mul(front, pow(linear(1, -s * a), num(2))) }, { id: 'algFactorSign', expr: mul(front, plusA, minusA) }]
        : [{ id: 'algDifferenceAsSquare', expr: mul(front, pow(minusA, num(2))) }]),
    ],
    hints: [
      'Se først efter en faktor, som alle led har til fælles, og sæt den uden for en parentes.',
      isSquare ? t`Det, der er tilbage, er en kvadratsætning læst baglæns: $a^2 ${op} 2ab + b^2 = (a ${op} b)^2$.` : t`Det, der er tilbage, er en differens mellem to kvadrater: $a^2 - b^2 = (a + b)(a - b)$.`,
      t`Den fælles faktor er $${L(front)}$, og $${PL(given)} = ${L(front)}(${PL(inner)})$.`,
    ],
    solution: [
      { title: t`Sæt $${L(front)}$ uden for en parentes`, latex: `${PL(given)} = ${L(front)}(${PL(inner)})` },
      {
        title: 'Genkend kvadratsætningen',
        text: isSquare ? t`$${a * a} = ${a}^2$, og midterleddet er $2\cdot x\cdot ${a} = ${2 * a}x$ med ${s > 0 ? 'plus' : 'minus'} foran.` : t`$${a * a} = ${a}^2$, så der står en differens mellem to kvadrater.`,
        latex: `${PL(inner)} = ${L(mul(...factors))}`,
      },
      { title: 'Saml faktorerne', latex: L(expected) },
      checkWithNumber(given),
    ],
  };
}

interface ReductionLevel {
  readonly task: (rng: Rng) => Reduction;
  readonly skill: string;
  readonly answer: Pick<ExerciseAnswer, 'kind' | 'form' | 'name' | 'positive'>;
  readonly prompt: RichText;
}

const REDUCTIONS: readonly ReductionLevel[] = [
  { task: fractionTask, skill: 'alg.fractions', answer: { kind: 'number', form: 'fraction', name: 'Resultatet som brøk' }, prompt: 'Beregn, og skriv resultatet som én uforkortelig brøk, ikke som decimaltal eller blandet tal.' },
  { task: bracketTask, skill: 'alg.expand', answer: { kind: 'expression', form: 'expanded', name: 'Det reducerede udtryk' }, prompt: 'Gang ud, og reducér. Svaret skal være uden parenteser og med højst ét led for hver potens af $x$.' },
  { task: powerTask, skill: 'alg.powers', answer: { kind: 'expression', form: 'power', name: 'Udtrykket som én potens', positive: true }, prompt: t`Skriv udtrykket som én potens $x^r$, eventuelt med et tal foran. Der gælder $x > 0$.` },
  { task: factorTask, skill: 'alg.expand', answer: { kind: 'expression', form: 'factored', name: 'Udtrykket som et produkt' }, prompt: 'Faktorisér udtrykket. Hver faktor i svaret må højst være af første grad.' },
];

export const algebraReduceGenerator: ExerciseGenerator = {
  ...exerciseType('algebra-reduce'),
  generate(seed, difficulty) {
    const { task: draw, skill, answer, prompt } = REDUCTIONS[difficulty - 1]!;
    const { given, expected, latex, mistakes, hints, solution } = draw(createRng(seed));
    const answers = buildAnswers([{ ...answer, exact: true, label: '=', expected, latex: latex ?? L(expected) }], mistakes);
    return { key: { generator: 'algebra-reduce', difficulty, seed }, prompt, given, answers, hints, solution, skills: [skill], mistakeExplanations: explanations(answers, ALGEBRA_MISTAKES) };
  },
};
