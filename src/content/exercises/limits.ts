/** Limits and continuity: what an expression approaches, and when the pieces of a graph fit together. */
import { compile } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, div, exp, exprEquals, ln, mul, num, pow, sin, sqrt, sub, sym, X } from '@/engine/expressions/expr.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, ExerciseGenerator, ExerciseInstance, ExerciseKey, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, buildChoice, explanations, L, signed } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const LIMIT_MISTAKES: Readonly<Record<string, RichText>> = {
  limZero: t`$\frac{0}{0}$ er ikke $0$. Tæller og nævner går mod $0$ samtidig, og det er forholdet mellem dem, der tæller. Omskriv udtrykket, før du indsætter.`,
  limOne: t`$\frac{0}{0}$ er ikke $1$. Tæller og nævner går begge mod $0$, men som regel ikke lige hurtigt. Omskriv udtrykket, før du indsætter.`,
  limFactorSign: t`Tjek fortegnene i faktoriseringen: Roden $-2$ giver faktoren $x + 2$. Gang parenteserne sammen som kontrol.`,
  limLeading: t`Du har sammenlignet de højeste potenser. Det giver grænseværdien for $x \to \infty$, men her går $x$ mod et tal.`,
  limInverted: t`Brøken er vendt på hovedet. Se efter, om det, der er tilbage efter forkortningen, står i tælleren eller i nævneren.`,
  limSign: t`Et fortegn er blevet væk. Når du bytter om på leddene i en differens, skifter den fortegn: $3 - x = -(x - 3)$.`,
  limConjugateSum: t`Den konjugerede er en sum af to led, og begge går mod det samme tal. Summen går derfor mod det dobbelte: $\sqrt{x + 4} + 2$ går mod $4$ og ikke mod $2$, når $x \to 0$.`,
  limConjugateFar: t`Nævneren har to led, og de går mod det samme tal, når $x$ er sat uden for. Summen går derfor mod det dobbelte: $\sqrt{1 + \frac{6}{x}} + 1$ går mod $2$ og ikke mod $1$, når $x \to \infty$.`,
  limRadicandFactor: t`Koefficienten til $x$ under rodtegnet mangler. Når roden er væk, står der for eksempel $(3x + 4) - 4 = 3x$ og ikke $x$.`,
  limDoubleProduct: t`Potensen er ikke ganget rigtigt ud. $(a + h)^2$ er $a^2 + 2ah + h^2$ og ikke $a^2 + h^2$, og det er netop leddet med $h$ i første potens, der giver grænseværdien.`,
  limConstantFactor: t`Tallet foran parentesen skal ganges på alle led, også på det led, der giver grænseværdien.`,
  limReciprocalSign: t`Tjek fortegnet, når du sætter på fælles brøkstreg. I $\frac{1}{a + h} - \frac{1}{a}$ bliver tælleren $a - (a + h) = -h$.`,
  limLostDenominator: t`En nævner er faldet ud undervejs. Den går mod et tal, der ikke er $1$, og det skal du stadig dividere med.`,
  limInner: t`Den indre faktor mangler. $\frac{\sin u}{u}$ går kun mod $1$, når nævneren er præcis det, der står i sinus, så $\frac{\sin(3x)}{x} = 3\cdot\frac{\sin(3x)}{3x}$ går mod $3$. Det samme gælder de andre kendte grænseværdier.`,
  limInnerInverted: t`Brøken er vendt på hovedet. Tæt på $0$ er $\sin(3x) \approx 3x$, så tallet foran $x$ bliver i den del af brøken, hvor det står.`,
  limInnerSign: t`Fortegnet i den indre funktion skal med. I $\mathrm{e}^{-2x}$ er $u = -2x$, så faktoren er $-2$ og ikke $2$.`,
  limHalf: t`Faktoren $\frac{1}{2}$ mangler: $\frac{1 - \cos u}{u^2}$ går mod $\frac{1}{2}$ og ikke mod $1$.`,
  limInnerSquare: t`Den indre faktor skal i anden, for nævneren skal være $u^2$: $\frac{1 - \cos(3x)}{x^2} = 3^2\cdot\frac{1 - \cos(3x)}{(3x)^2}$.`,
  limInfOne: t`$\frac{\infty}{\infty}$ er ikke $1$. Tæller og nævner vokser begge, men ikke nødvendigvis lige hurtigt. Divider med det led, der vokser hurtigst, og se, hvad der er tilbage.`,
  limConstants: t`Du har brugt konstantleddene. De giver værdien for $x = 0$. Når $x$ bliver stor, er det leddene med den højeste potens, der bestemmer resultatet.`,
  limFirstTerms: t`Du har brugt de led, der står først. Det er den højeste potens, der tæller, uanset hvor den står.`,
  limLowerDegree: t`Tjek graderne. Når nævneren har højere grad end tælleren, vokser den hurtigst, og brøken går mod $0$.`,
  limSignInfinity: t`Resultatet skifter ikke fortegn, blot fordi $x \to -\infty$. Når tæller og nævner har samme grad, er der intet $x$ tilbage i de led, der afgør grænseværdien.`,
  limWrongEnd: t`Tjek, hvad eksponentialleddet gør. $\mathrm{e}^{u}$ går mod $0$, når $u \to -\infty$, og vokser uden grænse, når $u \to \infty$.`,
  limStartValue: t`Du har sat eksponentialleddet til $\mathrm{e}^0 = 1$. Det giver værdien i $0$ og ikke det, funktionen nærmer sig.`,
  limOnlyExponential: t`Det er kun eksponentialleddet, der går mod $0$. Konstanterne bliver stående.`,
  limSlowTerm: t`Leddene vokser ikke lige hurtigt. $\frac{\ln x}{x}$ og $\frac{x^n}{\mathrm{e}^x}$ går begge mod $0$, så det langsomme led forsvinder i forhold til det hurtige.`,
  limSqrtSign: t`$\sqrt{x^2}$ er $|x|$. Når $x \to -\infty$, er $x$ negativ, og så er $\sqrt{x^2} = -x$. Derfor skifter resultatet fortegn.`,
  limInfMinusInf: t`$\infty - \infty$ er ikke $0$. To størrelser kan vokse uden grænse, mens deres forskel går mod et hvilket som helst tal. Forlæng med den konjugerede.`,
  limRadicandSquare: t`Når $x^2$ sættes uden for rodtegnet, skal koefficienten stadig under en rod: $\sqrt{9x^2} = 3|x|$ og ikke $9|x|$.`,
  limPoleSign: t`Fortegnet er forkert. Vælg et tal lige ved siden af polen på den rigtige side, og find fortegnet af både tæller og nævner. $x \to 2^-$ betyder, at $x$ er lidt mindre end $2$.`,
  limEvenPower: t`Nævneren er i anden potens. $(x - 2)^2$ er positiv på begge sider af $2$, så fortegnet kommer alene fra tælleren.`,
  limOtherFactor: t`Den anden faktor i nævneren har også et fortegn. Indsæt et tal tæt på polen i alle faktorerne.`,
  limAtInfinity: t`Det er grænseværdien for $x \to \infty$. Her går $x$ mod et tal, hvor nævneren er $0$.`,
  limDivideByZero: t`Division med $0$ giver ikke $0$. Når nævneren går mod $0$, og tælleren ikke gør det, bliver brøken numerisk større end ethvert tal.`,
  limZeroIgnored: t`Du kan ikke se bort fra en faktor i nævneren, der går mod $0$. Jo tættere den er på $0$, jo større bliver brøken numerisk.`,
  limNotPole: t`At nævneren er $0$, giver ikke altid en pol. Her er tælleren også $0$, så undersøg først, om en faktor kan forkortes væk.`,
  limAbsSign: t`Se på, hvilken side $x$ er på. For $x < a$ er $x - a$ negativ, så der er $|x - a| = -(x - a)$.`,
  limLogAtZero: t`$\ln x$ har ingen værdi i $0$. Når $x \to 0^+$, bliver $\ln x$ mindre end ethvert tal: $\ln(\mathrm{e}^{-100}) = -100$. Se også på fortegnet foran logaritmen.`,
  limOtherSide: t`Det er svaret for den anden side. Fra højre er $\frac{1}{x}$ positiv og går mod $\infty$. Fra venstre er $\frac{1}{x}$ negativ og går mod $-\infty$.`,
  limReciprocalZero: t`$\frac{1}{x}$ går ikke mod $0$, når $x \to 0$. Den bliver numerisk større end ethvert tal, så eksponentialleddet er ikke tæt på $\mathrm{e}^0 = 1$.`,
  limExpNegative: t`En eksponentialfunktion er altid positiv. Den kan komme så tæt på $0$, det skal være, men aldrig blive negativ.`,
  limForgotInsert: t`Skillepunktet skal indsættes i alle led med $x$: I $x = 2$ har $ax + 1$ værdien $2a + 1$ og ikke $a + 1$.`,
  limJointSign: t`Tjek fortegnene, når du isolerer konstanten. Et led skifter fortegn, når det flyttes til den anden side af lighedstegnet.`,
  limSlopesEqual: t`Du har sat hældningerne lig med hinanden. Kontinuitet kræver, at de to *værdier* er ens i skillepunktet.`,
  limUnitAtZero: t`Tjek værdien i $0$: Både $\mathrm{e}^0$ og $\cos(0)$ er $1$ og ikke $0$.`,
  limNoShift: t`$b$ er ikke funktionsværdien i skillepunktet. Leddet med $a$ bidrager også: Skal $ax + b$ have værdien $9$ i $x = 3$, er $b = 9 - 3a$.`,
  limValueAsSlope: t`$a$ bestemmer hældningen, så den findes med den afledte. Du har brugt funktionsværdien.`,
  limSlopeHalf: t`Tjek den afledte: $ax^2$ har hældningen $2ax$ og ikke $ax$.`,
};

// ---------- Shared pieces ----------

/** At most `digits` decimals, without trailing zeros, with a Danish comma. */
const D = (x: number, digits = 4): string => String(Number(x.toFixed(digits))).replace('.', '{,}');
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Coefficients and exponents, in the order they are written. */
type Terms = ReadonlyArray<readonly [c: number, k: number]>;

const times = (c: number, e: Expr): Expr => (c === 1 ? e : mul(num(c), e));
/** cvᵏ without a factor 1 or an exponent 1. */
const term = (c: number, k: number, v: Expr = X): Expr => (k === 0 ? num(c) : times(c, k === 1 ? v : pow(v, num(k))));
const sumOf = (terms: Terms, v: Expr = X): Expr => add(...terms.filter(([c]) => c !== 0).map(([c, k]) => term(c, k, v)));
const xMinus = (r: number): Expr => sumOf([[1, 1], [-r, 0]]);
const valueAt = (terms: Terms, x: number): number => terms.reduce((sum, [c, k]) => sum + c * x ** k, 0);

const bracketed = (x: number): string => (x < 0 ? `(${D(x)})` : D(x));
/** What stands in front of a letter: nothing for 1, and only the sign for −1. */
const coefficient = (c: number | string): string => (String(c) === '1' ? '' : String(c) === '-1' ? '-' : String(c));

/** A sum with a number in the place of x, as in 2·3² − 5·3 − 3. */
function inserted(terms: Terms, x: number): string {
  return terms.filter(([c]) => c !== 0).map(([c, k], i) => {
    // No brackets around a negative number that comes first, and no −0.
    if (i === 0 && k === 1 && (c === 1 || (c === -1 && x === 0))) return D(x);
    const power = k === 1 ? bracketed(x) : `${bracketed(x)}^${k}`;
    const size = Math.abs(c);
    const body = k === 0 ? String(size) : size === 1 ? power : t`${size}\cdot ${power}`;
    return `${i === 0 ? (c < 0 ? '-' : '') : c < 0 ? ' - ' : ' + '}${body}`;
  }).join('');
}

/** A sum where some of the terms have gone to 0, as in 3 − 0. */
const settled = (terms: ReadonlyArray<readonly [c: number, stays: boolean]>): string =>
  terms.map(([c, stays], i) => (i === 0 ? String(stays ? c : 0) : stays ? signed(String(c)) : c < 0 ? '- 0' : '+ 0')).join(' ');

/** n/d as the calculation gives it, followed by the finished value when that is written differently. */
function quotient(n: number, d: number): string {
  const value = L(num(n, d));
  return Math.abs(d) === 1 || (d > 0 && n > 0 && gcd(n, d) === 1) ? value : t`\frac{${n}}{${d}} = ${value}`;
}

/** One line, or several aligned at the `&` in each. */
const rows = (all: readonly string[]): string => (all.length === 1 ? all[0]!.replace('&', '') : t`\begin{aligned} ${all.join(t` \\ `)} \end{aligned}`);

/** The last step: the expression itself, calculated close to the limit point. */
function check(f: Expr, limit: Expr, at: number, { variable = 'x', name = 'L', atLatex = D(at), digits = 4 } = {}): SolutionStep {
  const value = compile(limit)(0);
  const exact = Math.abs(value - Number(value.toFixed(4))) < 1e-9;
  const decimals = Number.isInteger(value) ? '' : ` ${exact ? '=' : t`\approx`} ${D(value)}`;
  return { title: 'Kontrollér med et tal', text: t`For $${variable} = ${atLatex}$ er udtrykket cirka $${D(compile(f, variable)(at), digits)}$. Det passer med $${name} = ${L(limit)}${decimals}$.` };
}

/** Mistakes, each with the answer n/d it leads to. `false` leaves out one that is not possible. */
type Slips = ReadonlyArray<readonly [id: string, n: number, d?: number] | false>;
/** What 0/0 is taken for, when it is not recognised as a sign that more work is needed. */
const ZERO_OVER_ZERO: Slips = [['limZero', 0], ['limOne', 1]];
/** When two mistakes lead to the same answer, the first is the one that is explained. */
function patterns(slips: Slips): MistakePattern[] {
  const all = slips.flatMap((slip) => (slip && slip[2] !== 0 ? [{ id: slip[0], expr: num(slip[1], slip[2] ?? 1) }] : []));
  return all.filter((m, i) => all.findIndex((o) => exprEquals(o.expr, m.expr)) === i);
}

/** A limit to find, before it is made into an exercise. */
interface Draft {
  readonly f: Expr;
  readonly variable?: 'h' | 't';
  /** What the variable approaches, in LaTeX. */
  readonly to: string;
  readonly prompt?: RichText;
  /** Set when the question is displayed in another way than as L = lim f. */
  readonly given?: string;
  readonly expected: Expr;
  readonly slips: Slips;
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
}

const HOW = 'Skriv den som et helt tal eller en uforkortelig brøk.';

function limitExercise(key: ExerciseKey, skill: string, draft: Draft): ExerciseInstance {
  const { f, variable = 'x', to, prompt = `Bestem grænseværdien $L$. ${HOW}`, expected, hints, solution } = draft;
  const given = draft.given ?? t`L = \lim_{${variable} \to ${to}} ${f.kind === 'add' ? t`\left(${L(f)}\right)` : L(f)}`;
  const answers = buildAnswers([{ kind: 'number', exact: true, form: 'fraction', label: 'L =', name: 'Grænseværdien L', expected, ...(variable === 'x' ? {} : { variable }) }], patterns(draft.slips));
  return { key, prompt, given, answers, hints, solution, skills: [skill], mistakeExplanations: explanations(answers, LIMIT_MISTAKES) };
}

// ---------- A limit at a point ----------

/** px + q, or the number q when p is 0. */
type Factor = readonly [p: number, q: number];

/**
 * (x − r)·A over (x − r)·B, multiplied out, where A and B are factors px + q or numbers.
 * With `gap` the limit is the value a that fills a gap at r, so the fraction must be defined everywhere else.
 */
function cancelFactor(rng: Rng, gap = false): Draft {
  for (;;) {
    const r = rng.chance(0.15) ? 0 : rng.nonZero(-5, 5);
    const shape = gap ? 'top' : rng.weighted([['top', 3], ['bottom', 2], ['both', 4]] as const);
    // −(x − 3) is written 3 − x, where the sign is easily lost.
    const turned = shape !== 'both' && r > 0 && rng.chance(0.3);
    const lone: Factor = [0, turned ? -1 : r === 0 ? rng.int(2, 5) : 1];
    const linear = (): Factor => [rng.pick([1, 1, 1, 2, 3]), rng.nonZero(-6, 6)];
    const [A, B] = [shape === 'bottom' ? lone : linear(), shape === 'top' ? lone : linear()];
    const [a, b] = [A[0] * r + A[1], B[0] * r + B[1]];
    if (a * b === 0 || a === b || Math.max(Math.abs(a), Math.abs(b)) > 15 || [A, B].some(([p, q]) => p > 0 && gcd(p, q) > 1)) continue;

    const xr = L(xMinus(r));
    const plain = ([p, q]: Factor): Terms => [[p, 1], [q, 0]];
    const product = ([p, q]: Factor): Terms => (p === 0 && q < 0 ? [[-q * r, 0], [q, 1]] : [[p, 2], [q - p * r, 1], [-q * r, 0]]);
    const written = (F: Factor): string => L(sumOf(product(F)));
    const factored = (F: Factor): string => L(F[0] === 0 ? times(F[1], xMinus(r)) : mul(xMinus(r), sumOf(plain(F))));
    const f = div(sumOf(product(A)), sumOf(product(B)));
    const expected = num(a, b);
    // What is left when x − r is gone. A denominator ±1 is not written.
    const left = (top: string, bottom: string): string => (B[0] !== 0 || Math.abs(b) > 1 ? t`\frac{${top}}{${bottom}}` : b < 0 ? `-(${top})` : top);
    // The mistake x − 4 for x + 4.
    const wrong = ([p, q]: Factor): number => (p === 0 ? q : p * r - q);
    const name = gap ? 'a' : 'L';
    const [known, where] = A === lone ? [B, 'nævneren'] : [A, 'tælleren'];
    return {
      f,
      to: String(r),
      expected,
      slips: [
        ...ZERO_OVER_ZERO,
        turned && ['limSign', -a, b],
        shape === 'bottom' && ['limInverted', b, a],
        ['limFactorSign', wrong(A), wrong(B)],
        shape === 'both' && ['limFactorSign', wrong(A), b],
        shape === 'both' && ['limFactorSign', a, wrong(B)],
        shape === 'both' && ['limLeading', A[0], B[0]],
      ],
      hints: [
        t`Indsæt $x = ${r}$ i tæller og nævner hver for sig. Hvad fortæller resultaterne dig?`,
        t`Både tæller og nævner er $0$ for $x = ${r}$, så $${xr}$ er en faktor i dem begge. Faktorisér, og forkort.`,
        `${turned ? `Der gælder $${written(lone)} = ${factored(lone)}$, og ${where}` : where === 'nævneren' ? 'Nævneren' : 'Tælleren'} er $${written(known)} = ${factored(known)}$.`,
      ],
      solution: [
        r === 0
          ? { title: t`Indsæt $x = 0$`, text: t`Alle led indeholder $x$, så både tæller og nævner er $0$. Derfor er $x$ en faktor i dem begge.` }
          : {
              title: t`Indsæt $x = ${r}$`,
              text: t`Både tæller og nævner er $0$. Derfor er $${xr}$ en faktor i dem begge.`,
              latex: rows([A, B].map((F, i) => t`\text{${i ? 'Nævner' : 'Tæller'}:}\;\; & ${inserted(product(F), r)} = 0`)),
            },
        {
          title: 'Faktorisér',
          text: r === 0
            ? t`Sæt $x$ uden for parentes:`
            : t`Den ene faktor kender du. Vælg den anden, så første og sidste led passer. I ${where} er det $x\cdot ${L(term(known[0], 1))} = ${L(term(known[0], 2))}$ og $${-r}\cdot ${bracketed(known[1])} = ${-r * known[1]}$.`,
          latex: rows([A, B].filter((F) => F !== lone || turned).map((F) => `${written(F)} &= ${factored(F)}`)),
        },
        {
          title: t`Forkort med $${xr}$`,
          text: t`Det er tilladt, for i grænseværdien er $x \neq ${r}$.`,
          latex: t`\frac{${factored(A)}}{${factored(B)}} = ${left(L(sumOf(plain(A))), L(sumOf(plain(B))))}`,
        },
        { title: t`Lad $x$ gå mod $${r}$`, text: t`Nu kan du indsætte uden at få $\frac{0}{0}$.`, latex: `${name} = ${left(inserted(plain(A), r), inserted(plain(B), r))} = ${quotient(a, b)}` },
        check(f, expected, r + 0.001, { name }),
      ],
    };
  }
}

/** A square root minus its value a at the limit point, over a multiple of x − r, or the other way up. */
function conjugate(rng: Rng): Draft {
  for (;;) {
    const a = rng.int(2, 5);
    const b = rng.pick([1, 1, 1, 2, 3, 4]);
    const r = rng.weighted([[0, 4], [rng.nonZero(-4, 6), 4], [a * a, b === 1 ? 2 : 0]]);
    const k = r === 0 ? rng.pick([1, 1, 2, 3]) : 1;
    const flipped = rng.chance(0.25);
    const [n, d] = flipped ? [2 * a * k, b] : [b, 2 * a * k];
    if (n === d || gcd(k, b) > 1) continue;

    const radicand = sumOf([[b, 1], [a * a - b * r, 0]]);
    const [difference, sum] = [sub(sqrt(radicand), num(a)), add(sqrt(radicand), num(a))];
    const [above, below] = [times(b, xMinus(r)), times(k, xMinus(r))];
    const f = flipped ? div(below, difference) : div(difference, below);
    const expected = num(n, d);
    const inside = radicand.kind === 'add' ? `(${L(radicand)})` : L(radicand);
    // (√ − a)(√ + a) = b(x − r), with the steps that are different from each other.
    const squares = [...new Set([`${inside} - ${a * a}`, L(sumOf([[b, 1], [-b * r, 0]])), L(above)])].join(' = ');
    const conjugated = t`\left(${L(difference)}\right)\left(${L(sum)}\right) = ${squares}`;
    const extended = flipped ? div(mul(below, sum), above) : div(above, mul(below, sum));
    const left = (s: Expr): string => L(flipped ? (b === 1 ? times(k, s) : div(times(k, s), num(b))) : div(num(b), times(k, s)));
    return {
      f,
      to: String(r),
      expected,
      slips: [
        ...ZERO_OVER_ZERO,
        flipped ? ['limConjugateSum', n, 2 * d] : ['limConjugateSum', 2 * n, d],
        b !== 1 && (flipped ? ['limRadicandFactor', n * b, d] : ['limRadicandFactor', n, d * b]),
        ['limInverted', d, n],
      ],
      hints: [
        t`Indsæt $x = ${r}$. Både tæller og nævner bliver $0$, men på grund af roden kan du ikke faktorisere med det samme.`,
        t`Forlæng brøken med den konjugerede, $${L(sum)}$. Reglen $(p - q)(p + q) = p^2 - q^2$ fjerner roden.`,
        t`$${conjugated}$.`,
      ],
      solution: [
        { title: t`Indsæt $x = ${r}$`, text: t`Roden er $\sqrt{${a * a}} = ${a}$, så både tæller og nævner er $0$. Brøken må skrives om.` },
        { title: 'Forlæng med den konjugerede', text: t`Gang tæller og nævner med $${L(sum)}$. Så forsvinder roden fra ${flipped ? 'nævneren' : 'tælleren'}:`, latex: conjugated },
        { title: t`Forkort med $${L(xMinus(r))}$`, latex: `${L(extended)} = ${left(sum)}` },
        { title: t`Lad $x$ gå mod $${r}$`, text: t`Begge led i den konjugerede går mod $${a}$.`, latex: `L = ${left(add(num(a), num(a)))} = ${L(expected)}` },
        check(f, expected, r + 0.001),
      ],
    };
  }
}

const H = sym('h');
/** The last step for a difference quotient, which can be found with the rules of differentiation as well. */
const asDerivative = (f: string, a: number, value: string): SolutionStep => ({
  title: 'Kontrollér med den afledte',
  text: t`Udtrykket er differenskvotienten for $f(x) = ${f}$ i $x_0 = ${a}$, så $L$ er $f'(${a})$. Differentiationsreglerne giver det samme:`,
  latex: `f'(${a}) = ${value}`,
});

/** The difference quotient of px² + qx at a, written with numbers. */
function powerQuotient(rng: Rng): Draft {
  for (;;) {
    const a = rng.nonZero(-6, 6);
    const [p, q] = rng.chance(0.6) ? [rng.pick([1, 1, 2, 3, 5]), 0] : [1, rng.pick([-4, -3, -2, 2, 3, 4])];
    const [start, slope] = [p * a * a + q * a, 2 * p * a + q];
    if (start === 0 || slope === 0 || slope === 1) continue;

    const base = add(num(a), H);
    const square: Terms = [[a * a, 0], [2 * a, 1], [1, 2]];
    const value = add(times(p, pow(base, num(2))), ...(q ? [mul(num(q), base)] : []));
    const between = q ? `${L(sumOf([...square, [q * a, 0], [q, 1]], H))} = ` : p === 1 ? '' : t`${p}(${L(sumOf(square, H))}) = `;
    return {
      f: div(add(value, num(-start)), H),
      variable: 'h',
      to: '0',
      expected: num(slope),
      slips: [['limDoubleProduct', q], p !== 1 && ['limConstantFactor', 2 * a], ...ZERO_OVER_ZERO],
      hints: [
        t`Indsæt $h = 0$. Både tæller og nævner bliver $0$. Gang tælleren ud for at se, hvad der sker tæt på $0$.`,
        t`Når alt er ganget ud, forsvinder konstanterne, og hvert led, der er tilbage i tælleren, indeholder $h$.`,
        t`$${L(pow(base, num(2)))} = ${L(sumOf(square, H))}$.`,
      ],
      solution: [
        { title: 'Gang ud', latex: `${L(value)} = ${between}${L(sumOf([[start, 0], [slope, 1], [p, 2]], H))}` },
        {
          title: t`Forkort med $h$`,
          text: t`Konstanten går ud mod $${-start}$, og resten af tælleren indeholder faktoren $h$.`,
          latex: t`\frac{${L(sumOf([[slope, 1], [p, 2]], H))}}{h} = ${L(sumOf([[slope, 0], [p, 1]], H))}`,
        },
        { title: t`Lad $h$ gå mod $0$`, text: t`Kun konstanten $${slope}$ er tilbage, så $L = ${slope}$.` },
        asDerivative(L(sumOf([[p, 2], [q, 1]])), a, t`${2 * p}\cdot ${bracketed(a)}${q ? ` ${signed(String(q))}` : ''} = ${slope}`),
      ],
    };
  }
}

/** The difference quotient of k/x at a, written with numbers. */
function reciprocalQuotient(rng: Rng): Draft {
  for (;;) {
    const [k, a] = [rng.pick([1, 1, 2, 3, 5]), rng.pick([2, 3, 4, 5, 6, 10])];
    if (gcd(k, a) > 1) continue;
    const inside = t`\frac{${k}}{${a} + h} - \frac{${k}}{${a}}`;
    const [top, bottom] = [k === 1 ? `${a} - (${a} + h)` : t`${k}\cdot ${a} - ${k}(${a} + h)`, `${a}(${a} + h)`];
    const expected = num(-k, a * a);
    return {
      f: div(sub(div(num(k), add(num(a), H)), num(k, a)), H),
      given: t`L = \lim_{h \to 0} \frac{1}{h}\left(${inside}\right)`,
      variable: 'h',
      to: '0',
      expected,
      slips: [['limReciprocalSign', k, a * a], ['limLostDenominator', -k, a], ...ZERO_OVER_ZERO],
      hints: [
        t`For $h \to 0$ går parentesen mod $0$, og den skal divideres med $h$. Udtrykket er altså af typen $\frac{0}{0}$ og må skrives om.`,
        t`Sæt parentesen på fælles brøkstreg med nævneren $${bottom}$.`,
        t`Tælleren bliver $${top} = ${coefficient(-k)}h$.`,
      ],
      solution: [
        { title: 'Sæt på fælles brøkstreg', latex: t`${inside} = \frac{${top}}{${bottom}} = \frac{${coefficient(-k)}h}{${bottom}}` },
        { title: t`Gang med $\frac{1}{h}$`, text: t`Faktoren $h$ kan forkortes væk:`, latex: t`\frac{1}{h}\cdot\frac{${coefficient(-k)}h}{${bottom}} = \frac{${-k}}{${bottom}}` },
        { title: t`Lad $h$ gå mod $0$`, latex: t`L = \frac{${-k}}{${a}\cdot ${a}} = ${L(expected)}` },
        asDerivative(t`\frac{${k}}{x}`, a, t`-\frac{${k}}{${a}^2} = ${L(expected)}`),
      ],
    };
  }
}

/** A function that behaves like (ax)ⁿ near 0, up to the factor ½ for the cosine. */
interface Known {
  readonly f: Expr;
  readonly a: number;
  readonly n: 1 | 2;
  /** The known limit, in the variable u. */
  readonly fact: string;
}
const KNOWN = {
  sin: (a: number): Known => ({ f: sin(term(a, 1)), a, n: 1, fact: t`\frac{\sin u}{u} \to 1` }),
  exp: (a: number): Known => ({ f: sub(exp(term(a, 1)), num(1)), a, n: 1, fact: t`\frac{\mathrm{e}^u - 1}{u} \to 1` }),
  ln: (a: number): Known => ({ f: ln(add(num(1), term(a, 1))), a, n: 1, fact: t`\frac{\ln(1 + u)}{u} \to 1` }),
  cos: (a: number): Known => ({ f: sub(num(1), cos(term(a, 1))), a, n: 2, fact: t`\frac{1 - \cos u}{u^2} \to \frac{1}{2}` }),
};

/** Limits at 0 that come from the known ones, once each has its own argument under it. `gap` as in `cancelFactor`. */
function standardLimit(rng: Rng, gap = false): Draft {
  for (;;) {
    const shape = rng.weighted([['single', 3], ['cosine', 2], ['quotient', gap ? 0 : 3], ['product', gap ? 0 : 1]] as const);
    const pair = [0, 1].map(() => {
      const family = rng.pick(gap ? ['sin', 'exp'] as const : ['sin', 'exp', 'ln'] as const);
      return KNOWN[family](rng.int(2, 6) * (family === 'sin' ? 1 : rng.pick([1, 1, -1])));
    });
    // In a product, a factor in parentheses is written first.
    const [p, q] = (shape === 'product' && pair[1]!.f.kind === 'add' ? pair.reverse() : pair) as [Known, Known];
    const used = shape === 'cosine' ? [KNOWN.cos(rng.int(2, 6))] : shape === 'single' ? [p] : [p, q];
    const c = rng.int(shape === 'product' ? 1 : 2, shape === 'product' ? 5 : 7);
    // n/d is the factor that is left when every function has its own argument under it.
    const inner = used[0]!.a;
    const [n, d] = shape === 'quotient' ? [p.a, q.a] : [used.reduce((s, k) => s * k.a ** k.n, 1), c];
    const half = shape === 'cosine' ? 2 : 1;
    if (Math.abs(n) === Math.abs(d) || Math.abs(n) === Math.abs(d * half) || Math.abs(n) > 60 || L(p.f) === L(q.f)) continue;

    const f = shape === 'quotient' ? div(p.f, q.f) : div(mul(...used.map((k) => k.f)), term(c, shape === 'single' ? 1 : 2));
    const expected = num(n, d * half);
    const u = (k: Known): string => (k.n === 2 ? `(${L(term(k.a, 1))})^2` : L(term(k.a, 1)));
    const parts = used.map((k, i) => (shape === 'quotient' && i ? t`\frac{${u(k)}}{${L(k.f)}}` : t`\frac{${L(k.f)}}{${u(k)}}`));
    const facts = [...new Set(used.map((k) => k.fact))];
    const name = gap ? 'a' : 'L';
    return {
      f,
      to: '0',
      expected,
      slips: [
        shape === 'cosine' && ['limHalf', n, d],
        shape === 'cosine' && ['limInnerSquare', inner, 2 * d],
        shape === 'quotient' ? ['limInner', 1] : ['limInner', 1, c * half],
        shape !== 'cosine' && shape !== 'product' && ['limInnerInverted', d, n],
        n * d < 0 && ['limInnerSign', -n, d],
        ...ZERO_OVER_ZERO,
      ],
      hints: [
        t`For $x \to 0$ går både tæller og nævner mod $0$. Hvilke af de kendte grænseværdier minder udtrykket om?`,
        t`For $u \to 0$ gælder $${facts.join(t`$ og $`)}$, men kun når det er *samme* $u$ i tæller og nævner.`,
        t`Her er $u = ${L(term(inner, 1))}$${used.length > 1 ? t` i den første funktion og $u = ${L(term(q.a, 1))}$ i den anden` : ''}. Skriv $${L(used[0]!.f)} = ${u(used[0]!)}\cdot\frac{${L(used[0]!.f)}}{${u(used[0]!)}}$${used.length > 1 ? ', og gør det samme med den anden' : ''}.`,
      ],
      solution: [
        { title: 'Find de kendte grænseværdier', text: t`Både tæller og nævner går mod $0$. For $u \to 0$ gælder`, latex: facts.join(t` \qquad `) },
        {
          title: used.length > 1 ? 'Giv hver funktion sit eget u' : 'Skab den rigtige nævner',
          text: used.length > 1
            ? t`Her er $u = ${L(term(p.a, 1))}$ i den første funktion og $u = ${L(term(q.a, 1))}$ i den anden. Saml tallene i én faktor:`
            : t`Her er $u = ${L(term(inner, 1))}$, så nævneren skal være $${u(used[0]!)}$. Saml tallene i én faktor:`,
          latex: `${L(f)} = ${[L(num(n, d)), ...parts].join(t`\cdot `)}`,
        },
        { title: 'Tag grænseværdien af hver faktor', latex: `${name} = ${[L(num(n, d)), ...used.map((k) => (k.n === 2 ? t`\frac{1}{2}` : '1'))].join(t`\cdot `)} = ${L(expected)}` },
        check(f, expected, 0.001, { name }),
      ],
    };
  }
}

export const limitAtPointGenerator: ExerciseGenerator = {
  ...exerciseType('limit-at-point'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const make = difficulty === 1 ? cancelFactor : difficulty === 2 ? rng.weighted([[conjugate, 5], [powerQuotient, 3], [reciprocalQuotient, 2]]) : standardLimit;
    return limitExercise({ generator: 'limit-at-point', difficulty, seed }, difficulty === 3 ? 'lim.standard' : 'lim.algebraic', make(rng));
  },
};

// ---------- A limit at infinity ----------

type Side = 1 | -1;
const infinity = (sign: number): string => (sign > 0 ? t`\infty` : t`-\infty`);

/** Polynomials over each other, with the terms in any order. */
function rationalAtInfinity(rng: Rng): Draft {
  for (;;) {
    const lower = rng.chance(0.25);
    const n = lower ? rng.pick([2, 2, 3]) : rng.pick([1, 2, 2, 2, 3]);
    const side: Side = rng.pick([1, 1, -1]);
    // The highest power, and one or two lower ones.
    const polynomial = (degree: number, leading: number, mixed: number): Terms => {
      const others = degree === 1 ? [0] : rng.pick([[0], [degree - 1], [degree - 1, 0]]);
      const terms: Terms = [[leading, degree], ...others.map((k) => [rng.nonZero(-9, 9), k] as const)];
      return rng.chance(mixed) ? rng.shuffle(terms) : terms;
    };
    const top = polynomial(lower ? n - 1 : n, rng.pick([1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5]), 0.6);
    const bottom = polynomial(n, rng.int(2, 8), 0.3);
    const at = (terms: Terms, k: number): number => terms.find((c) => c[1] === k)?.[0] ?? 0;
    const [a, b] = [at(top, n), at(bottom, n)];
    if (a === b || top.reduce((g, [c]) => gcd(g, c), 0) !== 1) continue;

    const f = div(sumOf(top), sumOf(bottom));
    const expected = num(a, b);
    const xn = L(term(1, n));
    // Every term divided by xⁿ, and what is left of it for large x.
    const over = (terms: Terms): Expr => add(...terms.map(([c, k]) => (k === n ? num(c) : div(num(c), term(1, n - k)))));
    const left = (terms: Terms): string => settled(terms.map(([c, k]) => [c, k === n]));
    const [c, e] = [at(top, 0), at(bottom, 0)];
    return {
      f,
      to: infinity(side),
      expected,
      slips: [
        ['limInfOne', 1],
        lower && ['limLowerDegree', at(top, n - 1), b],
        side < 0 && ['limSignInfinity', -a, b],
        ['limFirstTerms', top[0]![0], bottom[0]![0]],
        c * e !== 0 && ['limConstants', c, e],
      ],
      hints: [
        t`Når $x$ er numerisk stor, overdøver leddet med den højeste potens alle de andre. Hvilket led er det i tælleren, og hvilket i nævneren?`,
        t`Divider alle led i tæller og nævner med $${xn}$, den højeste potens i nævneren.`,
        t`Efter divisionen er tælleren $${L(over(top))}$. Hvad går hvert led mod?`,
      ],
      solution: [
        { title: t`Divider med den højeste potens i nævneren, $${xn}$`, latex: `${L(f)} = ${L(div(over(top), over(bottom)))}` },
        { title: t`Lad $x$ gå mod $${infinity(side)}$`, text: t`Alle led med $x$ i nævneren går mod $0$.${lower ? ' Tælleren går mod $0$, men det gør nævneren ikke.' : ''}`, latex: t`L = \frac{${left(top)}}{${left(bottom)}} = ${quotient(a, b)}` },
        check(f, expected, side * 1000),
      ],
    };
  }
}

/** (a·eᵏˣ + b)/(c·eᵏˣ + d), which has a different limit at each end. */
function exponentialAtInfinity(rng: Rng): Draft {
  for (;;) {
    const [a, b, c, d] = [rng.nonZero(-9, 9), rng.nonZero(-9, 9), rng.int(2, 8), rng.int(2, 8)];
    const [k, side]: [number, Side] = [rng.pick([1, 2, 3, -1, -2, -3]), rng.pick([1, -1])];
    const grows = k * side > 0;
    const [n, m] = grows ? [a, c] : [b, d];
    if (a * d === b * c || n === m) continue;

    const [e, back] = [exp(term(k, 1)), exp(term(-k, 1))];
    const constantFirst = rng.chance(0.5);
    const pair = (u: number, v: number): Expr => (constantFirst ? add(num(v), times(u, e)) : add(times(u, e), num(v)));
    const f = div(pair(a, b), pair(c, d));
    const divided = div(add(num(a), times(b, back)), add(num(c), times(d, back)));
    const left = (u: number, v: number): string => settled(grows ? [[u, true], [v, false]] : constantFirst ? [[v, true], [u, false]] : [[u, false], [v, true]]);
    const end = infinity(side);
    return {
      f,
      to: end,
      expected: num(n, m),
      slips: [grows ? ['limWrongEnd', b, d] : ['limWrongEnd', a, c], ['limStartValue', a + b, c + d], grows ? ['limInfOne', 1] : ['limOnlyExponential', 0]],
      hints: [
        t`Afgør først, om $${L(e)}$ går mod $0$ eller vokser uden grænse, når $x \to ${end}$.`,
        grows ? t`$${L(e)}$ vokser uden grænse. Divider tæller og nævner med den.` : t`$${L(e)}$ går mod $0$, og konstanterne bliver stående.`,
        grows ? t`Efter divisionen står der $${L(divided)}$.` : t`Indsæt $0$ i stedet for $${L(e)}$ i både tæller og nævner.`,
      ],
      solution: [
        grows
          ? { title: t`Divider med $${L(e)}$`, text: t`Når $x \to ${end}$, går eksponenten $${L(term(k, 1))}$ mod $\infty$, så $${L(e)}$ vokser uden grænse. Divider tæller og nævner med den:`, latex: `${L(f)} = ${L(divided)}` }
          : { title: 'Se på eksponenten', text: t`Når $x \to ${end}$, går eksponenten $${L(term(k, 1))}$ mod $-\infty$, og derfor går $${L(e)}$ mod $0$.` },
        { title: t`Lad $x$ gå mod $${end}$`, text: grows ? t`Nu går $${L(back)}$ mod $0$:` : 'Kun konstanterne bliver stående:', latex: t`L = \frac{${left(a, b)}}{${left(c, d)}} = ${quotient(n, m)}` },
        check(f, num(n, m), side * 20),
      ],
    };
  }
}

/** A model that settles at a steady state. */
interface Model {
  readonly story: RichText;
  readonly name: string;
  readonly given: string;
  readonly f: Expr;
  /** The steady state, the value at t = 0, and the numerator that is left when the denominator is overlooked. */
  readonly values: readonly [limit: number, start: number, top: number];
  /** The term that disappears, and the limit with 0 in its place. */
  readonly e: string;
  readonly settled: string;
  readonly late: number;
  readonly meaning: RichText;
}
const T = sym('t');

function fishModel(rng: Rng): Model {
  const [capacity, ratio, c, rate] = [rng.pick([240, 360, 400, 600, 800]), rng.pick([3, 4, 7, 9]), rng.int(2, 5), rng.pick([2, 3, 4, 5, 8])];
  const [total, d] = [capacity * c, ratio * c];
  const e = t`\mathrm{e}^{-0{,}${rate}t}`;
  return {
    story: t`Antallet af fisk i en sø følger modellen nedenfor, hvor $t$ er tiden i år.`,
    name: 'N',
    given: t`\frac{${total}}{${c} + ${d}\,${e}}`,
    f: div(num(total), add(num(c), mul(num(d), exp(mul(num(-rate, 10), T))))),
    values: [capacity, total / (c + d), total],
    e,
    settled: t`\frac{${total}}{${c} + ${d}\cdot 0} = \frac{${total}}{${c}}`,
    late: 40,
    meaning: t`Bestanden begynder med $\frac{${total}}{${c} + ${d}} = ${total / (c + d)}$ fisk og nærmer sig $${capacity}$, som er det antal, søen kan ernære. Tallet $0{,}${rate}$ i eksponenten bestemmer, hvor hurtigt det går, men ikke hvor bestanden ender.`,
  };
}

function tankModel(rng: Rng): Model {
  const [volume, level, tau] = [rng.pick([200, 250, 300, 400, 500]), rng.int(3, 8), rng.pick([20, 25, 40, 50])];
  const start = rng.int(1, level - 1);
  const [total, missing] = [volume * level, volume * (level - start)];
  const e = t`\mathrm{e}^{-\frac{t}{${tau}}}`;
  return {
    story: t`Der løber saltvand til og fra en tank på $${volume}$ liter. Efter $t$ minutter er saltkoncentrationen $c(t)$ gram pr. liter.`,
    name: 'c',
    given: t`\frac{${total} - ${missing}\,${e}}{${volume}}`,
    f: div(add(num(total), mul(num(-missing), exp(mul(num(-1, tau), T)))), num(volume)),
    values: [level, start, total],
    e,
    settled: t`\frac{${total} - ${missing}\cdot 0}{${volume}} = \frac{${total}}{${volume}}`,
    late: 10 * tau,
    meaning: t`Koncentrationen begynder i $${start}$ gram pr. liter og nærmer sig $${level}$ gram pr. liter. Det er ligevægten, hvor der løber lige så meget salt ud, som der løber ind.`,
  };
}

/** What a model ends at, with numbers that have to be put together first. */
function steadyState(rng: Rng): Draft {
  const { story, name, given, f, values: [limit, start, top], e, settled: end, late, meaning } = rng.pick([fishModel, tankModel])(rng);
  return {
    f,
    variable: 't',
    to: t`\infty`,
    prompt: t`${story} Bestem $L = \lim_{t \to \infty} ${name}(t)$, og skriv tallet uden enhed.`,
    given: `${name}(t) = ${given}`,
    expected: num(limit),
    slips: [['limStartValue', start], ['limLostDenominator', top], ['limOnlyExponential', 0]],
    hints: [
      t`Kun ét led afhænger af tiden. Hvad sker der med det, når $t \to \infty$?`,
      t`Eksponenten går mod $-\infty$, så eksponentialleddet går mod $0$. Resten bliver stående.`,
      t`Indsæt $0$ i stedet for $${e}$, og regn brøken ud.`,
    ],
    solution: [
      { title: 'Find det, der forsvinder', text: t`Når $t \to \infty$, går eksponenten mod $-\infty$, og derfor gælder`, latex: t`${e} \to 0` },
      { title: 'Indsæt', latex: `L = ${end} = ${limit}` },
      check(f, num(limit), late, { variable: 't', digits: limit < 100 ? 4 : 0 }),
      { title: 'Fortolk', text: meaning },
    ],
  };
}

/** A fast term against slower ones: the logarithm, a power and the exponential function. */
function growthOrder(rng: Rng): Draft {
  for (;;) {
    const [a, c, b, d] = [rng.int(2, 9), rng.int(2, 9), rng.nonZero(-9, 9), rng.nonZero(-9, 9)];
    if (a === c || a + b === 0 || c + d === 0) continue;
    // The fastest term, a slower one above the bar, and the exponent of another below it.
    const [fast, slow, k] = rng.pick([[X, ln(X), 0], [term(1, 2), ln(X), 1], [exp(X), term(1, rng.int(2, 4)), 1]] as const);
    const power = fast.kind !== 'fn';
    const bottom = add(times(c, fast), term(d, k));
    const f = div(rng.pick([add(times(a, fast), times(b, slow)), add(times(b, slow), times(a, fast))]), bottom);
    const divided = div(add(num(a), div(times(b, slow), fast)), add(num(c), power ? div(num(d), X) : div(term(d, 1), fast)));
    const expected = num(a, c);
    return {
      f,
      to: t`\infty`,
      expected,
      slips: [['limSlowTerm', a + b, c + d], ['limSlowTerm', a + b, c], ['limInfOne', 1]],
      hints: [
        t`Hvilket led vokser hurtigst i tælleren, og hvilket i nævneren? Husk rækkefølgen: $\ln x$ er langsommere end $x$, $x^2$ og alle andre potenser, og $\mathrm{e}^x$ er hurtigere.`,
        t`Divider tæller og nævner med det led, der vokser hurtigst, $${L(fast)}$.`,
        t`$${L(div(slow, fast))}$ går mod $0$, når $x \to \infty$.`,
      ],
      solution: [
        { title: t`Divider med det hurtigste led, $${L(fast)}$`, latex: `${L(f)} = ${L(divided)}` },
        { title: 'Sammenlign, hvor hurtigt de vokser', text: t`$${L(fast)}$ vokser hurtigere end $${L(slow)}$${k ? ' og $x$' : ''}, så de små brøker går mod $0$:`, latex: t`L = \frac{${settled([[a, true], [b, false]])}}{${settled([[c, true], [d, false]])}} = ${quotient(a, c)}` },
        power ? check(f, expected, 1e7, { atLatex: '10^7' }) : check(f, expected, 60),
      ],
    };
  }
}

/** √(k²x² + ax) and kx, so far out that only half of a/k is left between them. */
function rootDifference(rng: Rng): Draft {
  for (;;) {
    const [k, a] = [rng.pick([1, 1, 1, 2, 3, 4]), rng.nonZero(-12, 12)];
    // For x → −∞ the root is close to −kx, so there it is their sum that is ∞ − ∞.
    const side: Side = rng.pick([1, 1, -1]);
    const [n, d] = [side * a, 2 * k];
    if (n === d) continue;
    const radicand = sumOf([[k * k, 2], [a, 1]]);
    const kx = term(k, 1);
    const [sum, difference] = [add(sqrt(radicand), kx), sub(sqrt(radicand), kx)];
    const [f, conjugated] = side > 0 ? [difference, sum] : [sum, difference];
    const expected = num(n, d);
    const top = L(term(a, 1));
    const squares = `(${L(radicand)}) - ${L(term(k * k, 2))}`;
    return {
      f,
      to: infinity(side),
      expected,
      slips: [['limInfMinusInf', 0], side < 0 && ['limSqrtSign', a, d], ['limConjugateFar', n, k], k !== 1 && ['limRadicandSquare', n, k * k + k]],
      hints: [
        side < 0
          ? t`For $x \to -\infty$ går roden mod $\infty$ og $${L(kx)}$ mod $-\infty$. Udtrykket er af typen $\infty - \infty$ og må skrives om.`
          : t`Begge led går mod $\infty$. Udtrykket er af typen $\infty - \infty$ og må skrives om.`,
        t`Gang og divider med den konjugerede, $${L(conjugated)}$. Reglen $(p - q)(p + q) = p^2 - q^2$ fjerner roden.`,
        t`Tælleren bliver $${squares} = ${top}$. ${side < 0 ? t`Husk, at $\sqrt{x^2} = -x$ for negative $x$.` : t`Divider bagefter tæller og nævner med $x$.`}`,
      ],
      solution: [
        { title: 'Gang og divider med den konjugerede', latex: t`${L(f)} = \frac{${squares}}{${L(conjugated)}} = \frac{${top}}{${L(conjugated)}}` },
        {
          title: t`Sæt $x$ uden for i nævneren`,
          text: side < 0 ? t`For $x < 0$ er $\sqrt{x^2} = |x| = -x$, så` : t`For $x > 0$ er $\sqrt{x^2} = x$, så`,
          latex: t`${L(conjugated)} = ${side < 0 ? '-' : ''}x\left(\sqrt{${L(add(num(k * k), div(num(a), X)))}} + ${k}\right)`,
        },
        { title: t`Forkort, og lad $x$ gå mod $${infinity(side)}$`, text: t`$\frac{${Math.abs(a)}}{x}$ går mod $0$, så roden går mod $${k}$:`, latex: t`L = \frac{${n}}{${k} + ${k}} = ${quotient(n, d)}` },
        check(f, expected, side * 1000),
      ],
    };
  }
}

/** √(k²x² + b) over cx + d, or the other way up. For x → −∞ the root is close to −kx. */
function rootQuotient(rng: Rng): Draft {
  for (;;) {
    const [k, b, c, d] = [rng.int(1, 5), rng.nonZero(-9, 9), rng.int(1, 6), rng.nonZero(-9, 9)];
    const side: Side = rng.pick([-1, -1, -1, 1]);
    const flipped = rng.chance(0.35);
    const [n, m] = flipped ? [side * c, k] : [side * k, c];
    if (k === c || gcd(c, d) !== 1) continue;
    const [root, linear] = [sqrt(sumOf([[k * k, 2], [b, 0]])), sumOf([[c, 1], [d, 0]])];
    const f = flipped ? div(linear, root) : div(root, linear);
    const expected = num(n, m);
    const inner = L(sqrt(add(num(k * k), div(num(b), pow(X, num(2))))));
    const rest = L(add(num(c), div(num(d), X)));
    const minus = side < 0 ? '-' : '';
    const over = (above: string, below: string): string => (flipped ? t`\frac{${below}}{${above}}` : t`\frac{${above}}{${below}}`);
    return {
      f,
      to: infinity(side),
      expected,
      slips: [
        side < 0 && ['limSqrtSign', -n, m],
        k !== 1 && (flipped ? ['limRadicandSquare', side * c, k * k] : ['limRadicandSquare', side * k * k, c]),
        ['limInfOne', 1],
        ['limInverted', m, n],
      ],
      hints: [
        t`Når $x$ er numerisk stor, betyder konstanterne næsten intet. Hvad ligner $${L(root)}$ så?`,
        t`Sæt $x^2$ uden for rodtegnet, og husk, at $\sqrt{x^2} = |x|$.`,
        side < 0 ? t`Her er $x$ negativ, så $|x| = -x$.` : t`Her er $x$ positiv, så $|x| = x$.`,
      ],
      solution: [
        { title: t`Sæt $x^2$ uden for rodtegnet`, text: t`$\sqrt{x^2} = |x|$, og for $x \to ${infinity(side)}$ er $|x| = ${minus}x$.`, latex: `${L(root)} = |x|${inner} = ${minus}x${inner}` },
        { title: t`Forkort med $x$`, latex: t`${L(f)} = ${over(`${minus}x${inner}`, t`x\left(${rest}\right)`)} = ${minus}${over(inner, rest)}` },
        { title: t`Lad $x$ gå mod $${infinity(side)}$`, latex: `L = ${minus}${over(t`\sqrt{${k * k}}`, String(c))} = ${L(expected)}` },
        check(f, expected, side * 1000),
      ],
    };
  }
}

export const limitAtInfinityGenerator: ExerciseGenerator = {
  ...exerciseType('limit-at-infinity'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const make = difficulty === 1 ? rationalAtInfinity : rng.weighted(difficulty === 2 ? [[exponentialAtInfinity, 4], [steadyState, 4], [growthOrder, 3]] : [[rootDifference, 1], [rootQuotient, 1]]);
    return limitExercise({ generator: 'limit-at-infinity', difficulty, seed }, 'lim.infinity', make(rng));
  },
};

// ---------- One-sided limits ----------

type Option = Parameters<typeof buildChoice>[1][number];
/** An option is right, unless a typical mistake leads to it. */
const reason = (mistake?: string): { correct: true } | { mistake: string } => (mistake ? { mistake } : { correct: true });
const infinite = (sign: number, mistake?: string): Option => ({ text: `$${infinity(sign)}$`, spoken: sign > 0 ? 'uendelig' : 'minus uendelig', ...reason(mistake) });
const finite = (n: number, d: number, mistake?: string): Option => ({ text: `$${L(num(n, d))}$`, spoken: spoken(n, d), ...reason(mistake) });

const PARTS = ['', '', 'halve', 'tredjedele', 'fjerdedele', 'femtedele', 'sjettedele', 'syvendedele', 'ottendedele', 'niendedele', 'tiendedele'];
/** A number as it is read aloud, with a denominator of at most 10. */
function spoken(n: number, d: number): string {
  const g = gcd(n, d);
  const [size, part] = [Math.abs(n / g), Math.abs(d / g)];
  return `${n * d < 0 ? 'minus ' : ''}${part === 1 ? size : size === 1 ? `en ${PARTS[part]!.slice(0, -1)}` : `${size} ${PARTS[part]}`}`;
}

/** What an expression does on one side of a point, before it is made into a question. */
interface SideDraft {
  readonly f: string;
  readonly r: number;
  readonly side: Side;
  readonly options: readonly Option[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
}

const sideOf = (side: number): string => (side > 0 ? 'højre' : 'venstre');
const toward = (r: number, side: Side): string => t`x \to ${r}^${side > 0 ? '+' : '-'}`;
const signWord = (x: number): string => (x > 0 ? 'positiv' : 'negativ');
const poleStep = (r: number, side: Side, v: number): SolutionStep => ({
  title: 'Tæller og nævner hver for sig',
  text: t`Når $${toward(r, side)}$, går tælleren mod $${v}$ og nævneren mod $0$. Brøken bliver derfor numerisk større end ethvert tal, og svaret er enten $\infty$ eller $-\infty$.`,
});
const conclude = (f: string, r: number, side: Side, value: string): SolutionStep => ({ title: 'Konklusion', latex: t`\lim_{${toward(r, side)}} ${f} = ${value}` });

/** A first-degree numerator, or a number, over x − r or r − x. */
function simplePole(rng: Rng): SideDraft {
  for (;;) {
    const [r, p, q] = [rng.int(1, 6), rng.pick([0, 0, 1, 1, 2, 3, -1, -2]), rng.nonZero(-9, 9)];
    const [v, side]: [number, Side] = [p * r + q, rng.pick([1, -1])];
    if (v === 0) continue;
    // 3 − x instead of x − 3
    const turned = rng.chance(0.3);
    const top: Terms = [[p, 1], [q, 0]];
    const f = t`\frac{${L(sumOf(top))}}{${turned ? `${r} - x` : `x - ${r}`}}`;
    const below = turned ? -side : side;
    const x = r + side / 100;
    return {
      f,
      r,
      side,
      options: [
        infinite(v * below),
        infinite(-v * below, turned ? 'limSign' : 'limPoleSign'),
        finite(0, 1, 'limDivideByZero'),
        p === 0 ? finite(q, 1, 'limZeroIgnored') : finite(turned ? -p : p, 1, 'limAtInfinity'),
      ],
      hints: [
        t`Se på tæller og nævner hver for sig. Hvad går de mod, når $x$ nærmer sig $${r}$?`,
        t`Nævneren går mod $0$, men det gør tælleren ikke. Så vokser brøken numerisk uden grænse, og kun fortegnet mangler.`,
        t`Prøv med $x = ${D(x)}$. Er nævneren positiv eller negativ?`,
      ],
      solution: [
        poleStep(r, side, v),
        {
          title: t`Vælg et tal lige til ${sideOf(side)} for $${r}$`,
          text: t`Tælleren er ${signWord(v)}, og nævneren er ${signWord(below)}, så brøken er ${signWord(v * below)}:`,
          latex: t`x = ${D(x)}: \quad \frac{${inserted(top, x)}}{${turned ? `${r} - ${D(x)}` : `${D(x)} - ${r}`}} = \frac{${D(valueAt(top, x))}}{${D(below / 100)}} = ${D(valueAt(top, x) / (below / 100))}`,
        },
        conclude(f, r, side, infinity(v * below)),
      ],
    };
  }
}

/** A pole where the denominator is a square, so both sides have the same sign. */
function evenPole(rng: Rng): SideDraft {
  for (;;) {
    const [r, p, v] = [rng.int(1, 6), rng.pick([1, 1, 2, -1]), rng.nonZero(-6, 6)];
    const side: Side = v > 0 ? -1 : rng.pick([1, -1]);
    const top: Terms = [[p, 1], [v - p * r, 0]];
    if (v === p * r) continue;
    const f = t`\frac{${L(sumOf(top))}}{(x - ${r})^2}`;
    const x = r + side / 100;
    return {
      f,
      r,
      side,
      options: [infinite(v), infinite(-v, side < 0 ? 'limEvenPower' : 'limPoleSign'), finite(0, 1, 'limDivideByZero'), finite(v, 1, 'limZeroIgnored')],
      hints: [
        t`Hvad går tælleren mod, og hvad går nævneren mod, når $x$ nærmer sig $${r}$?`,
        'Nævneren er et kvadrat. Hvilket fortegn kan et kvadrat have?',
        t`Fortegnet kommer fra tælleren. Hvad er den i $x = ${r}$?`,
      ],
      solution: [
        poleStep(r, side, v),
        {
          title: 'Find fortegnet',
          text: t`Nævneren er et kvadrat og derfor positiv på begge sider af $${r}$. Tælleren er ${signWord(v)} tæt på $${r}$, så brøken er ${signWord(v)}:`,
          latex: t`x = ${D(x)}: \quad \frac{${inserted(top, x)}}{(${D(x)} - ${r})^2} = \frac{${D(valueAt(top, x))}}{0{,}0001} = ${D(valueAt(top, x) * 1e4)}`,
        },
        conclude(f, r, side, infinity(v)),
      ],
    };
  }
}

/** Two factors below the bar, where the one that does not go to 0 also has a sign. */
function twoFactors(rng: Rng): SideDraft {
  for (;;) {
    const r = rng.int(1, 5);
    const s = rng.chance(0.7) ? r + rng.int(1, 5) : rng.nonZero(-5, 5);
    const [p, q, side]: [number, number, Side] = [rng.pick([1, 1, 2, -1]), rng.nonZero(-7, 7), rng.pick([1, -1])];
    const v = p * r + q;
    if (s === r || v === 0 || p * s + q === 0) continue;
    const top: Terms = [[p, 1], [q, 0]];
    const zeros = [r, s].sort((u, w) => u - w);
    const product = zeros.map((z) => `(${L(xMinus(z))})`).join('');
    const expanded = L(sumOf([[1, 2], [-r - s, 1], [r * s, 0]]));
    const shown = rng.chance(0.6) ? expanded : product;
    const f = t`\frac{${L(sumOf(top))}}{${shown}}`;
    const [near, other] = [L(xMinus(r)), L(xMinus(s))];
    const sign = v * side * (r - s);
    const x = r + side / 100;
    return {
      f,
      r,
      side,
      options: [infinite(sign), infinite(-sign, s > r ? 'limOtherFactor' : 'limPoleSign'), finite(0, 1, 'limAtInfinity'), finite(v, r - s, 'limZeroIgnored')],
      hints: [
        shown === product ? t`Hvilken af de to faktorer i nævneren går mod $0$, når $x$ nærmer sig $${r}$?` : 'Faktorisér nævneren, så du kan se på én faktor ad gangen.',
        t`Kun $${near}$ går mod $0$, så brøken vokser numerisk uden grænse. Fortegnet afhænger af *alle* faktorerne.`,
        t`Indsæt $x = ${D(x)}$, og skriv fortegnet af tælleren og af hver faktor i nævneren.`,
      ],
      solution: [
        ...(shown === product ? [] : [{ title: 'Faktorisér nævneren', latex: `${expanded} = ${product}` }]),
        { title: 'Find den faktor, der går mod 0', text: t`Når $x \to ${r}$, går $${near}$ mod $0$, mens $${other}$ går mod $${r - s}$ og tælleren mod $${v}$. Brøken bliver derfor numerisk større end ethvert tal.` },
        {
          title: 'Find fortegnet af hver faktor',
          text: t`Lige til ${sideOf(side)} for $${r}$ er tælleren ${signWord(v)}, $${near}$ er ${signWord(side)}, og $${other}$ er ${signWord(r - s)}. Brøken er derfor ${signWord(sign)}:`,
          latex: t`x = ${D(x)}: \quad \frac{${D(valueAt(top, x))}}{${zeros.map((z) => bracketed(x - z)).join(t`\cdot `)}} \approx ${D(valueAt(top, x) / ((x - r) * (x - s)), 0)}`,
        },
        conclude(f, r, side, infinity(sign)),
      ],
    };
  }
}

/** An absolute value that changes its formula at the point. */
function jump(rng: Rng): SideDraft {
  const [r, k, side]: [number, number, Side] = [rng.int(2, 5), rng.int(2, 4), rng.pick([-1, -1, 1])];
  const multiple = rng.chance(0.5);
  const [bar, line, square] = [`|x - ${r}|`, `x - ${r}`, `x^2 - ${r * r}`];
  const without = side > 0 ? line : `-(${line})`;
  const f = multiple ? t`\frac{|${k}x - ${k * r}|}{${line}}` : t`\frac{${square}}{${bar}}`;
  const n = side * (multiple ? k : 2 * r);
  return {
    f,
    r,
    side,
    options: [finite(n, 1), finite(-n, 1, 'limAbsSign'), finite(0, 1, 'limZero'), infinite(side, 'limNotPole')],
    hints: [
      t`Både tæller og nævner går mod $0$, så du skal kunne forkorte. Begynd med at fjerne den numeriske værdi.`,
      multiple ? t`Sæt $${k}$ uden for: $|${k}x - ${k * r}| = ${k}${bar}$.` : t`Faktorisér: $${square} = (${line})(x + ${r})$.`,
      t`Er $${line}$ positiv eller negativ, når $x$ ligger til ${sideOf(side)} for $${r}$?`,
    ],
    solution: [
      { title: 'Fjern den numeriske værdi', text: t`Når $x$ ligger til ${sideOf(side)} for $${r}$, er $${line}$ ${signWord(side)}. Derfor er`, latex: `${bar} = ${without}` },
      {
        title: t`Forkort med $${line}$`,
        latex: multiple
          ? t`${f} = \frac{${k}${bar}}{${line}} = \frac{${side > 0 ? k : -k}(${line})}{${line}} = ${n}`
          : t`${f} = \frac{(${line})(x + ${r})}{${without}} = ${side > 0 ? `x + ${r}` : `-(x + ${r})`}`,
      },
      { title: t`Lad $x$ gå mod $${r}$`, text: t`Grafen springer i $x = ${r}$: Fra ${sideOf(-side)} er grænseværdien $${-n}$.`, latex: t`\lim_{${toward(r, side)}} ${f} = ${n}` },
    ],
  };
}

/** a + b·ln x at 0, where the logarithm falls without bound. */
function logarithmAtZero(rng: Rng): SideDraft {
  const [a, b] = [rng.int(1, 6), rng.pick([1, 2, 3, -1, -2, -3])];
  const f = t`\left(${a} ${signed(t`${coefficient(b)}\ln x`)}\right)`;
  const at = (x: number): string => D(a + b * Math.log(x), 1);
  return {
    f,
    r: 0,
    side: 1,
    options: [infinite(-b), infinite(b, 'limLogAtZero'), finite(a, 1, 'limLogAtZero'), finite(a + b, 1, 'limLogAtZero')],
    hints: [
      t`Tænk på grafen for $\ln x$. Hvad sker der med den tæt på andenaksen?`,
      t`$\ln x$ er den eksponent, man skal sætte på $\mathrm{e}$ for at få $x$. Hvilken eksponent giver et tal meget tæt på $0$?`,
      t`$\ln x \to -\infty$ for $x \to 0^+$. ${b === 1 ? t`Hvad betyder det for $${a} + \ln x$?` : t`Hvad betyder faktoren $${b}$ foran?`}`,
    ],
    solution: [
      { title: 'Logaritmen tæt på 0', text: t`For at $\mathrm{e}^{y}$ kan komme tæt på $0$, må $y$ være negativ og numerisk stor. Derfor går $\ln x$ mod $-\infty$, når $x \to 0^+$, men langsomt:`, latex: t`\ln(0{,}01) \approx ${D(Math.log(0.01), 1)}, \qquad \ln(0{,}0001) \approx ${D(Math.log(0.0001), 1)}` },
      { title: 'Se på hele udtrykket', text: t`${b < 0 ? 'Den negative faktor vender fortegnet, så udtrykket vokser uden grænse' : t`Udtrykket følger $\ln x$ ned under ethvert tal`}. For $x = 0{,}01$ er det cirka $${at(0.01)}$, og for $x = 0{,}0001$ cirka $${at(0.0001)}$.` },
      conclude(f, 0, 1, infinity(-b)),
    ],
  };
}

/** e to the power of k/x, which has a different fate on each side of 0. */
function exponentialAtZero(rng: Rng): SideDraft {
  const [k, side]: [number, Side] = [rng.pick([1, 2, 3, -1, -2]), rng.pick([1, -1])];
  const up = k * side > 0;
  const f = t`\mathrm{e}^{${k}/x}`;
  const exponent = L(div(num(k), X));
  const [m, power] = Math.exp(10 * k * side).toExponential(1).split('e') as [string, string];
  return {
    f,
    r: 0,
    side,
    options: [
      up ? infinite(1) : finite(0, 1),
      up ? finite(0, 1, 'limOtherSide') : infinite(1, 'limOtherSide'),
      finite(1, 1, 'limReciprocalZero'),
      infinite(-1, 'limExpNegative'),
    ],
    hints: [
      t`Se først kun på eksponenten $${exponent}$. Hvad går den mod, når $${toward(0, side)}$?`,
      t`$\frac{1}{x}$ går mod $\infty$ fra højre og mod $-\infty$ fra venstre.`,
      t`Eksponenten går mod $${infinity(k * side)}$. Hvad sker der så med $\mathrm{e}^u$?`,
    ],
    solution: [
      { title: 'Se på eksponenten', text: t`Når $${toward(0, side)}$, er $x$ ${signWord(side)} og tæt på $0$. Derfor gælder`, latex: t`${exponent} \to ${infinity(k * side)}` },
      { title: 'Brug eksponentialfunktionen', text: up ? t`$\mathrm{e}^u$ vokser uden grænse, når $u \to \infty$.` : t`$\mathrm{e}^u$ går mod $0$, når $u \to -\infty$.`, latex: t`\lim_{${toward(0, side)}} ${f} = ${up ? t`\infty` : '0'}` },
      { title: 'Kontrollér med et tal', text: t`For $x = ${D(side / 10)}$ er eksponenten $${10 * k * side}$, og $\mathrm{e}^{${10 * k * side}} \approx ${m.replace('.', '{,}')}\cdot 10^{${Number(power)}}$.` },
    ],
  };
}

/** A zero below the bar that is only a gap, because the numerator is 0 as well. */
function gapNotPole(rng: Rng): SideDraft {
  for (;;) {
    const [r, s, side]: [number, number, Side] = [rng.int(1, 5), rng.nonZero(-6, 6), rng.pick([1, -1])];
    const v = r - s;
    if (v === 0 || v === 1) continue;
    const top = L(sumOf([[1, 2], [-r - s, 1], [r * s, 0]]));
    const [near, other] = [L(xMinus(r)), L(xMinus(s))];
    const f = t`\frac{${top}}{${near}}`;
    return {
      f,
      r,
      side,
      options: [finite(v, 1), infinite(side, 'limNotPole'), finite(0, 1, 'limZero'), finite(1, 1, 'limOne')],
      hints: [
        t`Nævneren går mod $0$. Hvad gør tælleren?`,
        t`Når begge er $0$ for $x = ${r}$, har de en fælles faktor. Så kan der være et hul i grafen i stedet for en pol.`,
        t`Tælleren er $(${near})(${other})$.`,
      ],
      solution: [
        { title: 'Undersøg tælleren', text: t`For $x = ${r}$ er tælleren også $0$, så $${near}$ er en faktor i den:`, latex: `${top} = (${near})(${other})` },
        { title: t`Forkort med $${near}$`, latex: `${f} = ${other}` },
        { title: t`Lad $x$ gå mod $${r}$`, text: t`Grafen er en ret linje med et hul i $x = ${r}$, så grænseværdien er den samme fra begge sider.`, latex: t`\lim_{${toward(r, side)}} ${f} = ${r} ${signed(String(-s))} = ${v}` },
      ],
    };
  }
}

export const oneSidedLimitGenerator: ExerciseGenerator = {
  ...exerciseType('one-sided-limit'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const make = difficulty === 1 ? simplePole : rng.weighted([[evenPole, 2], [twoFactors, 3], [jump, 2], [logarithmAtZero, 1], [exponentialAtZero, 1.5], [gapNotPole, 1]]);
    const { f, r, side, options, hints, solution } = make(rng);
    const answers = buildChoice('Hvad udtrykket går mod', options, rng);
    return {
      key: { generator: 'one-sided-limit', difficulty, seed },
      prompt: t`Hvad går udtrykket mod, når $x$ nærmer sig $${r}$ fra ${sideOf(side)}?`,
      given: t`\lim_{${toward(r, side)}} ${f}`,
      answers,
      hints,
      solution,
      skills: ['lim.one-sided'],
      mistakeExplanations: explanations(answers, LIMIT_MISTAKES),
    };
  },
};

// ---------- Continuity ----------

/** Constants that make a function fit together, before they are made into an exercise. */
interface JoinDraft {
  readonly given: string;
  readonly at: number;
  readonly a: Expr;
  readonly aSlips: Slips;
  /** Set when the slope has to fit as well, which takes a second constant. */
  readonly b?: { readonly value: Expr; readonly slips: Slips };
  readonly skills?: readonly string[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
}

const cases = (...pieces: ReadonlyArray<readonly [formula: string, where: string]>): string =>
  t`f(x) = \begin{cases} ${pieces.map(([f, where]) => `${f}, & ${where}`).join(t` \\[4pt] `)} \end{cases}`;

/** Two formulas on either side of c, in an order and with inequality signs that vary. */
function around(rng: Rng, c: number, withA: string, other: string): string {
  const [first, second] = rng.chance(0.65) ? [withA, other] : [other, withA];
  return rng.chance(0.5) ? cases([first, `x < ${c}`], [second, t`x \ge ${c}`]) : cases([first, t`x \le ${c}`], [second, `x > ${c}`]);
}

/** A formula whose value at the joint is p + qa. */
interface Piece {
  readonly f: string;
  /** The formula with the joint in the place of x, and the same calculated. */
  readonly inserted: string;
  readonly value: string;
  readonly p: number;
  readonly q: number;
}
const fixed = (terms: Terms, c: number): Piece => ({ f: L(sumOf(terms)), inserted: inserted(terms, c), value: String(valueAt(terms, c)), p: valueAt(terms, c), q: 0 });
/** ax + b */
const line = (b: number, c: number): Piece => ({
  f: `ax ${signed(String(b))}`,
  inserted: t`a\cdot ${bracketed(c)} ${signed(String(b))}`,
  value: `${coefficient(c)}a ${signed(String(b))}`,
  p: b,
  q: c,
});

/** Two pieces with the same value at c, which is an equation of the first degree for a. */
function meet(given: string, c: number, one: Piece, two: Piece, slips: Slips, reminder = ''): JoinDraft {
  const [n, d] = [two.p - one.p, one.q - two.q];
  const a = num(n, d);
  const equation = [`${one.value} = ${two.value}`, ...(d === 1 ? [] : [`${coefficient(d)}a = ${n}`]), `a = ${L(a)}`];
  return {
    given,
    at: c,
    a,
    aSlips: [...slips, ['limJointSign', one.p + two.p, d], ['limJointSign', -n, d]],
    hints: [
      t`Kontinuitet i $x = ${c}$ betyder, at de to forskrifter skal give samme værdi der.`,
      t`Indsæt $x = ${c}$ i begge forskrifter, og sæt de to resultater lig med hinanden.`,
      `${reminder}${two.q === 0 ? t`Forskriften med $a$ har værdien $${one.value}$ i $x = ${c}$.` : t`De to værdier er $${one.value}$ og $${two.value}$.`}`,
    ],
    solution: [
      { title: 'Hvad kræver kontinuitet?', text: t`De to forskrifter er hver for sig kontinuerte, så kun skillepunktet kan give et problem. Grafen hænger sammen, når de har samme værdi i $x = ${c}$.` },
      { title: t`Indsæt $x = ${c}$`, latex: rows([one, two].map((piece) => `${piece.inserted} &= ${piece.value}`)) },
      { title: 'Sæt værdierne lig med hinanden', latex: equation.join(t` \quad\Leftrightarrow\quad `) },
      { title: 'Kontrollér', text: t`Med $a = ${L(a)}$ har begge forskrifter værdien $${one.p + (one.q * n) / d}$ i $x = ${c}$.` },
    ],
  };
}

/** One constant that makes lines and parabolas meet. */
function meetingPolynomials(rng: Rng): JoinDraft {
  for (;;) {
    const c = rng.pick([-3, -2, -1, 2, 2, 3, 4]);
    // a is the slope of a line, the constant of a parabola, or both.
    const shape = rng.weighted([['slope', 5], ['shift', 2], ['both', 3]] as const);
    // An even joint leaves room for halves.
    const a = rng.nonZero(-5, 6) + (shape === 'slope' && c % 2 === 0 && rng.chance(0.3) ? 0.5 : 0);
    const [b, m] = [rng.nonZero(-7, 7), rng.nonZero(-4, 5)];
    const quadratic = shape === 'slope' && rng.chance(0.5);
    // The common value at the joint, and the constant term that gives it.
    const v = shape === 'slope' ? a * c + b : c * c + a;
    const n = v - (shape === 'both' ? a * c : quadratic ? c * c : m * c);
    if (a === 1 || n === 0 || Math.abs(n) > 20 || (shape === 'slope' && !quadratic && m === a)) continue;

    const parabola: Piece = { f: 'x^2 + a', inserted: `${bracketed(c)}^2 + a`, value: `${c * c} + a`, p: c * c, q: 1 };
    const other = fixed(quadratic ? [[1, 2], [n, 0]] : [[m, 1], [n, 0]], c);
    const [one, two] = shape === 'slope' ? [line(b, c), other] : shape === 'shift' ? [parabola, other] : [line(n, c), parabola];
    return meet(around(rng, c, one.f, two.f), c, one, two, [
      shape === 'slope' && ['limForgotInsert', v - b],
      shape === 'shift' && ['limForgotInsert', m + n - c * c],
      shape !== 'shift' && ['limSlopesEqual', shape === 'both' || quadratic ? 2 * c : m],
    ]);
  }
}

/** One constant that makes a line meet a root, or a curve that is easy to calculate at 0. */
function meetingFunctions(rng: Rng): JoinDraft {
  for (;;) {
    const n = rng.nonZero(-9, 9);
    if (rng.chance(0.4)) {
      const [w, c] = [rng.int(2, 5), rng.pick([-3, -2, 2, 3, 4, 5])];
      const d = w * w - c;
      if (d === 0 || w === n || w - n === c) continue;
      const inside = `${c} ${signed(String(d))}`;
      const root: Piece = { f: t`\sqrt{x ${signed(String(d))}}`, inserted: t`\sqrt{${inside}}`, value: String(w), p: w, q: 0 };
      // The root is not defined far to the left, so it comes last.
      const given = cases([line(n, c).f, `x < ${c}`], [root.f, t`x \ge ${c}`]);
      return meet(given, c, line(n, c), root, [['limForgotInsert', w - n], ['limSlopesEqual', 1, 2 * w]], t`Roden har værdien $\sqrt{${inside}} = ${w}$. `);
    }
    // eᵏˣ and cos(kx) are both 1 at 0.
    const [m, q, k] = [rng.nonZero(-5, 5), rng.nonZero(-6, 6), rng.pick([1, 2, 3, -1, -2])];
    const [g, one] = rng.chance(0.6) ? [exp(term(k, 1)), t`\mathrm{e}^0`] : [cos(term(Math.abs(k), 1)), t`\cos(0)`];
    if (n === q || n === q + 1) continue;
    const factor = rng.chance(0.5);
    const curve: Piece = factor
      ? { f: `a${g.kind === 'fn' && g.name === 'exp' ? t`\,` : ''}${L(g)} ${signed(String(q))}`, inserted: t`a\cdot ${one} ${signed(String(q))}`, value: `a ${signed(String(q))}`, p: q, q: 1 }
      : { f: `${L(times(q, g))} + a`, inserted: `${Math.abs(q) === 1 ? coefficient(q) : t`${q}\cdot `}${one} + a`, value: `${q} + a`, p: q, q: 1 };
    const other = fixed([[m, 1], [n, 0]], 0);
    return meet(around(rng, 0, curve.f, other.f), 0, curve, other, [!factor && ['limUnitAtZero', n]], `Husk, at $${one} = 1$. `);
  }
}

/** The value that fills a gap in the graph, which is the limit at the point. */
function fillTheGap(rng: Rng): JoinDraft {
  const known = rng.chance(0.5);
  const { f, to, expected, slips, hints, solution } = (known ? standardLimit : cancelFactor)(rng, true);
  return {
    given: cases([L(f).replace(/^\\frac/, t`\dfrac`), t`x \neq ${to}`], ['a', `x = ${to}`]),
    at: Number(to),
    a: expected,
    aSlips: slips,
    skills: ['lim.continuity', known ? 'lim.standard' : 'lim.algebraic'],
    hints: [t`Kontinuitet i $x = ${to}$ betyder, at funktionsværdien $a$ er lig med grænseværdien for $x \to ${to}$.`, ...hints.slice(1)],
    solution: [
      { title: 'Hvad kræver kontinuitet?', text: t`$f$ er kontinuert i $x = ${to}$, netop når $f(${to}) = \lim_{x \to ${to}} f(x)$. Tallet $a$ skal altså være grænseværdien af brøken.` },
      ...solution,
    ],
  };
}

/** A curve without constants, with its value and its slope at the joint as fractions. */
interface Curve {
  readonly g: string;
  readonly where: string;
  readonly c: number;
  readonly value: readonly [n: number, d: number];
  readonly slope: readonly [n: number, d: number];
  /** The derivative, and the same with the joint in the place of x. */
  readonly derivative: string;
  readonly at: string;
}
const CURVES: ReadonlyArray<(rng: Rng) => Curve> = [
  (rng) => {
    const c = rng.pick([-3, -2, 2, 3, 4, 5]);
    return { g: 'x^2', where: t`x \le ${c}`, c, value: [c * c, 1], slope: [2 * c, 1], derivative: '2x', at: t`2\cdot ${bracketed(c)}` };
  },
  (rng) => {
    const c = rng.pick([-2, -1, 1, 2]);
    return { g: 'x^3', where: t`x \le ${c}`, c, value: [c ** 3, 1], slope: [3 * c * c, 1], derivative: '3x^2', at: t`3\cdot ${bracketed(c)}^2` };
  },
  (rng) => {
    const w = rng.int(1, 5);
    return { g: t`\sqrt{x}`, where: t`0 \le x \le ${w * w}`, c: w * w, value: [w, 1], slope: [1, 2 * w], derivative: t`\frac{1}{2\sqrt{x}}`, at: t`\frac{1}{2\sqrt{${w * w}}}` };
  },
  (rng) => {
    const [k, c] = rng.pick([[2, 1], [4, 2], [6, 3], [6, 2], [12, 2], [12, 3], [8, 2], [3, 1]] as const);
    return { g: t`\dfrac{${k}}{x}`, where: t`0 < x \le ${c}`, c, value: [k, c], slope: [-k, c * c], derivative: t`-\frac{${k}}{x^2}`, at: t`-\frac{${k}}{${c}^2}` };
  },
  (rng) => {
    const [p, k] = [rng.int(2, 6), rng.pick([2, 3, -1, -2])];
    const e = L(exp(term(k, 1)));
    return { g: `${p}${e}`, where: t`x \le 0`, c: 0, value: [p, 1], slope: [p * k, 1], derivative: `${coefficient(p * k)}${e}`, at: t`${p * k}\,\mathrm{e}^0` };
  },
];

/** Two constants, so that both the value and the slope agree at the joint. */
function smoothJoint(rng: Rng): JoinDraft {
  for (;;) {
    // The parabola ax² + b meets a line, or the line ax + b continues a curve.
    const parabola = rng.chance(0.4);
    const [ka, kb, kc] = [rng.nonZero(-4, 4), rng.nonZero(-9, 9), rng.pick([-2, -1, 1, 2, 3])];
    const [m, n] = [2 * ka * kc, kb - ka * kc * kc];
    if (parabola && (n === 0 || Math.abs(n) > 25)) continue;
    const straight: Terms = [[m, 1], [n, 0]];
    const { g, where, c, value, slope, derivative, at }: Curve = parabola
      ? { g: L(sumOf(straight)), where: '', c: kc, value: [valueAt(straight, kc), 1], slope: [m, 1], derivative: String(m), at: String(m) }
      : rng.pick(CURVES)(rng);

    // The slope and the value of the piece with the constants are ua and wa + b.
    const [u, w] = parabola ? [2 * c, c * c] : [1, c];
    const [unknown, itsSlope, itsValue] = [parabola ? 'ax^2 + b' : 'ax + b', parabola ? '2ax' : 'a', w === 0 ? 'b' : `${coefficient(w)}a + b`];
    const a = num(slope[0], slope[1] * u);
    const [part, d] = [slope[0] * w * value[1], slope[1] * u * value[1]];
    const whole = value[0] * slope[1] * u;
    const b = num(whole - part, d);
    const shown = g.replace('dfrac', 'frac');
    const [tangent, curve] = parabola ? [shown, L(sumOf([[ka, 2], [kb, 0]]))] : [`${coefficient(L(a))}x ${signed(L(b))}`, shown];
    return {
      given: parabola ? around(rng, c, unknown, g) : cases([g, where], [unknown, `x > ${c}`]),
      at: c,
      a,
      aSlips: [parabola && ['limSlopeHalf', m, c], ['limValueAsSlope', ...value]],
      b: { value: b, slips: [['limNoShift', ...value], ['limJointSign', whole + part, d]] },
      hints: [
        t`To krav giver to ligninger: I $x = ${c}$ skal de to forskrifter have samme hældning og samme værdi.`,
        t`Begynd med hældningerne, for der indgår kun $a$. Den afledte af $${unknown}$ er $${itsSlope}$, og den afledte af $${shown}$ er $${derivative}$.`,
        t`I $x = ${c}$ giver det $${coefficient(u)}a = ${at}$. Find $a$, og sæt så værdierne lig med hinanden.`,
      ],
      solution: [
        { title: 'Samme hældning', text: t`Den afledte af $${unknown}$ er $${itsSlope}$, og den afledte af $${shown}$ er $${derivative}$. I $x = ${c}$ skal de være ens:`, latex: parabola ? t`${coefficient(u)}a = ${m} \quad\Leftrightarrow\quad a = ${L(a)}` : `a = ${at} = ${L(a)}` },
        { title: 'Samme værdi', text: t`I $x = ${c}$ har $${shown}$ værdien $${L(num(...value))}$, og $${unknown}$ har værdien $${itsValue}$:`, latex: w === 0 ? `b = ${L(b)}` : t`${L(num(part, d))} + b = ${L(num(...value))} \quad\Leftrightarrow\quad b = ${L(b)}` },
        { title: 'Fortolk', text: t`Linjen $y = ${tangent}$ er tangent til $y = ${curve}$ i $x = ${c}$. Derfor går graferne over i hinanden uden spring og uden knæk.` },
      ],
    };
  }
}

export const continuityParameterGenerator: ExerciseGenerator = {
  ...exerciseType('continuity-parameter'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const make = difficulty === 1 ? meetingPolynomials : difficulty === 2 ? rng.pick([fillTheGap, meetingFunctions]) : smoothJoint;
    const { given, at, a, aSlips, b, skills = ['lim.continuity'], hints, solution } = make(rng);
    // Each constant has its own mistakes: the value at the joint is a different slip for a and for b.
    const constant = (name: string, expected: Expr, slips: Slips): ExerciseAnswer[] =>
      buildAnswers([{ kind: 'number', exact: true, form: 'fraction', label: `${name} =`, name: `Konstanten ${name}`, expected }], patterns(slips));
    const answers = [...constant('a', a, aSlips), ...(b ? constant('b', b.value, b.slips) : [])];
    return {
      key: { generator: 'continuity-parameter', difficulty, seed },
      prompt: b
        ? t`Bestem konstanterne $a$ og $b$, så $f$ er både kontinuert og differentiabel i $x = ${at}$. Skriv dem som hele tal eller uforkortelige brøker.`
        : t`Bestem konstanten $a$, så $f$ er kontinuert i $x = ${at}$. ${HOW}`,
      given,
      answers,
      hints,
      solution,
      skills,
      mistakeExplanations: explanations(answers, LIMIT_MISTAKES),
    };
  },
};
