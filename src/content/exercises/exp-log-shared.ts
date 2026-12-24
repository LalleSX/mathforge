/** What the three generators of the chapter about exponential functions and logarithms have in common. */
import type { Expr } from '@/engine/expressions/expr.ts';
import { div, mul, neg, num } from '@/engine/expressions/expr.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { Difficulty, ExerciseAnswer, ExerciseGenerator, ExerciseInstance, RichText } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { explanations } from './build.ts';

const t = String.raw;

/** The rules are written with u and v, because a, b, k and x are unknowns in the exercises. */
export const EXP_LOG_MISTAKES: Readonly<Record<string, RichText>> = {
  // Changes in per cent
  expPercentAsFactor: t`Procenttallet er brugt som fremskrivningsfaktor. Faktoren er $1$ plus ændringen: En vækst på $7\,\%$ giver faktoren $1{,}07$, og et fald på $7\,\%$ giver $0{,}93$.`,
  expWrongDirection: t`Retningen er forkert. Når værdien falder, er fremskrivningsfaktoren mindre end $1$, og når den vokser, er faktoren større end $1$.`,
  expDecimalPlace: t`Kommaet er flyttet en plads. $5\,\%$ er $0{,}05$, så en vækst på $5\,\%$ svarer til faktoren $1{,}05$, ikke $1{,}5$.`,
  expLinearGrowth: t`Det er lineær vækst, hvor det samme *antal* lægges til hver gang. Her er det den samme *procentdel*, så der skal ganges med den samme faktor hver gang.`,
  expFactorAsPercent: t`Det er selve fremskrivningsfaktoren skrevet i procent. Faktoren $1{,}07$ er $107\,\%$ af det, der var før, men *ændringen* er kun $7\,\%$. Træk $100$ fra.`,
  expSignForgotten: t`Størrelsen er rigtig, men værdien falder. Skriv ændringen med minus.`,
  expRateNotPercent: t`Det er ændringen som decimaltal. Gang med $100$, så den står i procent, og skriv tallet uden procenttegn.`,
  expPercentAdded: t`Procenterne er lagt sammen. Men hver ændring er en procentdel af den værdi, der er nået, ikke af den oprindelige. Gang fremskrivningsfaktorerne.`,
  expPercentDivided: t`Den samlede ændring er delt med antallet af trin. Men faktorerne *ganges* med hinanden, så du skal tage roden af den samlede faktor.`,
  expPercentBack: t`Du har regnet procenten af den nye værdi. Den er regnet af den *gamle*, så du skal dividere med fremskrivningsfaktoren.`,
  expAppliedTwice: t`Du har regnet ændringen med én gang til. Værdien i opgaven gælder *efter* ændringen, så du skal regne baglæns.`,
  // Two points
  expRootForgotten: t`Det er forholdet mellem de to værdier. $f$ er ganget med $a$, hver gang $x$ er vokset med $1$, så du skal tage roden: $a = \sqrt[n]{\frac{y_2}{y_1}}$ med $n = x_2 - x_1$.`,
  expRatioInverted: t`Brøken er vendt om. Divider den sidste værdi med den første. Når $f$ vokser, skal $a$ blive større end $1$.`,
  expRootAsDivision: t`Forholdet er delt med antallet af trin. $a$ er *ganget* på i hvert trin, så det er en rod, der skal til, ikke en division.`,
  expLinearSlope: t`Du har regnet med en ret linje. I en eksponentiel udvikling er det forholdet mellem værdierne, der er fast, ikke forskellen.`,
  expStartIsFirst: t`Det er værdien i det første punkt. $b$ er værdien ved $x = 0$, så du skal regne baglæns: $b = \frac{y_1}{a^{x_1}}$.`,
  expStartWrongWay: t`Du har ganget med potensen af $a$. Af $y_1 = b\cdot a^{x_1}$ følger, at du skal dividere: $b = \frac{y_1}{a^{x_1}}$.`,
  // Doubling and halving
  expRateForLog: t`Du har divideret med vækstraten. Der skal divideres med $\ln a$, hvor $a$ er fremskrivningsfaktoren. De to tal er kun næsten ens, og kun når ændringen er lille.`,
  expLinearDoubling: t`Det ville passe, hvis ændringen var lige stor hver gang. Her er den en fast *procentdel* af den værdi, der er nået, så den bliver større eller mindre undervejs.`,
  expPowerAsProduct: t`$a^x$ er ikke $a\cdot x$. Den ukendte står i eksponenten, og den henter du ned med logaritmen: $\ln(a^x) = x\ln a$.`,
  expTimeInverted: t`Brøken er vendt om. Produktet $kT$, hvor $k = \ln a$, er $\ln 2$ ved en fordobling og $-\ln 2$ ved en halvering. Isolér den af de to, du mangler.`,
  expTimesInsteadOfDivided: t`Du har ganget, hvor du skulle dividere. Det er produktet $kT$, der er $\ln 2$ ved en fordobling og $-\ln 2$ ved en halvering.`,
  expTimeSign: t`Tilvæksten er blevet negativ. Når $f$ falder, er både $k$ og $\ln\frac{1}{2} = -\ln 2$ negative, så de to minusser går ud mod hinanden.`,
  expRateSign: t`Fortegnet er forkert. $k$ er positiv, når $f$ vokser, og negativ, når $f$ falder.`,
  expFactorForRate: t`Det er fremskrivningsfaktoren $a$, ikke $k$. De hænger sammen ved $a = \mathrm{e}^{k}$, altså $k = \ln a$.`,
  expLinearHalving: t`Hver halveringstid fjerner halvdelen af det, der er *tilbage*, ikke halvdelen af det, der var fra begyndelsen. Derfor bliver mængden aldrig nul.`,
  expDecayedShare: t`Det er den andel, der er forsvundet. Resten er tilbage.`,
  expHalvingTimes: t`Du har delt med $2$ gange antallet af halveringer. Hver halvering deler det, der er tilbage, så $n$ halveringer giver $\left(\frac{1}{2}\right)^n$.`,
  expShareDivided: t`Tiden er delt med nævneren i brøken. Find først antallet af halveringer: Hvilken potens af $\frac{1}{2}$ giver andelen?`,
  // From a^x to e^(kx) and back
  expRateAsK: t`Du har brugt vækstraten $a - 1$ som $k$. Men $a = \mathrm{e}^k$, så $k = \ln a$. De to tal er kun næsten ens, og kun når ændringen er lille.`,
  expBaseAsK: t`Du har brugt grundtallet som $k$. Skriv det først som en potens af $\mathrm{e}$: $a = \mathrm{e}^{\ln a}$, så $a^x = \mathrm{e}^{x\ln a}$.`,
  expScaleForgotten: t`Husk tallet, som $x$ er ganget med i eksponenten: $a^{cx} = \mathrm{e}^{cx\ln a}$, så $k = c\ln a$.`,
  expKAsPercent: t`Du har læst $k$ som ændringen pr. trin. Men $f$ ganges med $\mathrm{e}^k$, så ændringen er $\mathrm{e}^k - 1$. Det er tæt på $k$, når $k$ er lille, men ikke det samme.`,
  expCoefficientAsFactor: t`Et tal foran logaritmen bliver til en *eksponent*, ikke en faktor: $\mathrm{e}^{p\ln u} = u^p$, ikke $p\cdot u$.`,
  expCoefficientIgnored: t`Tallet foran logaritmen er glemt. Det bliver til en eksponent: $\mathrm{e}^{p\ln u} = u^p$.`,
  expMinusOutside: t`Et minus i eksponenten gør ikke tallet negativt: $\mathrm{e}^{-\ln u} = \frac{1}{u}$. En potens af $\mathrm{e}$ er altid positiv.`,
  expMinusDropped: t`Minusset i eksponenten er forsvundet: $\mathrm{e}^{-\ln u}$ er $\frac{1}{u}$, ikke $u$.`,
  expBaseExponentSwap: t`Grundtal og eksponent er byttet om: $\mathrm{e}^{p\ln u}$ er $u^p$, ikke $p^u$.`,
  // The rules for logarithms
  expLogSum: t`Der findes ingen regel for logaritmen af en sum. $\ln u + \ln v$ er $\ln(uv)$: Tallene skal ganges, ikke lægges sammen.`,
  expLogDifference: t`$\ln u - \ln v$ er $\ln\frac{u}{v}$: Tallene skal divideres, ikke trækkes fra hinanden.`,
  expLogCoefficient: t`En faktor foran logaritmen bliver til en *eksponent*: $p\ln u = \ln(u^p)$, ikke $\ln(pu)$.`,
  expLogOrder: t`Brøken er vendt om. Hold øje med, hvad der står i tælleren, og hvad der står i nævneren: $\ln u - \ln v = \ln\frac{u}{v}$.`,
  expLogMinusIgnored: t`Du har regnet, som om der stod plus. Det, der står i nævneren, skal trækkes fra: $\ln\frac{u}{v} = \ln u - \ln v$.`,
  expExponentsMultiplied: t`Eksponenterne er ganget med hinanden. Når potenser med samme grundtal ganges, skal eksponenterne *lægges sammen*.`,
  expRootAsSquare: t`En rod er en brøk i eksponenten: $\sqrt{u} = u^{1/2}$ og $\sqrt[3]{u} = u^{1/3}$.`,
  expReciprocalLog: t`$\ln\frac{1}{u}$ er $-\ln u$, ikke $\frac{1}{\ln u}$. En brøk inde i logaritmen bliver til et minus uden for den.`,
  expLogSignForgotten: t`Logaritmen af et tal mellem $0$ og $1$ er negativ, for kun negative eksponenter giver så små tal.`,
  expLogAsDivision: t`Du har divideret med $10$. Logaritmen spørger om noget andet: Hvilken eksponent skal $10$ have for at give tallet?`,
  expDigitsCounted: t`Du har talt én for meget. Tæl nullerne efter $1$-tallet, eller pladserne efter kommaet: $10^2 = 100$ og $10^{-2} = 0{,}01$.`,
  expLogQuotient: t`$\frac{\ln u}{\ln v}$ kan ikke forkortes, og det er heller ikke $\ln\frac{u}{v}$. Brøkreglen handler om *forskellen* $\ln u - \ln v$.`,
  expQuotientInverted: t`Brøken er vendt om. $\frac{\ln u}{\ln v}$ er den eksponent, som $v$ skal have for at give $u$.`,
  expPowerSum: t`En sum i eksponenten bliver til et produkt, og en forskel bliver til en brøk: $\mathrm{e}^{u + v} = \mathrm{e}^u\cdot\mathrm{e}^v$ og $\mathrm{e}^{u - v} = \frac{\mathrm{e}^u}{\mathrm{e}^v}$.`,
  expFactorNotRaised: t`Hele parentesen skal opløftes, også tallet foran $x$: $(mx)^p = m^p x^p$.`,
  expFactorForgotten: t`Tallet foran logaritmen er glemt. Det bliver til en eksponent på alt det, der står inde i logaritmen.`,
  // Equations
  expNoLog: t`Logaritmen mangler. Af $\mathrm{e}^{u} = q$ følger $u = \ln q$, ikke $u = q$.`,
  expKNotDivided: t`Logaritmen giver hele eksponenten, ikke $x$ alene. Til sidst skal $x$ isoleres.`,
  expKWrongWay: t`Tallet foran $x$ er flyttet forkert over. Af $kx = \ln q$ følger $x = \frac{\ln q}{k}$: Du skal dividere med $k$, ikke gange.`,
  expLogTooSoon: t`Du har taget logaritmen, før eksponentialfunktionen stod alene. $\ln(A\,\mathrm{e}^{kx})$ er $\ln A + kx$, ikke $A\cdot kx$. Divider med $A$ først.`,
  expConstantIgnored: t`Konstanten på venstre side er glemt. Fjern den på begge sider, før du dividerer.`,
  expSignMoved: t`Konstanten er flyttet over med samme fortegn. Et tal, der er lagt til på den ene side, skal trækkes fra på den anden.`,
  expTermwiseLog: t`Logaritmen af en sum kan ikke tages led for led, for $\ln(u + v)$ er ikke $\ln u + \ln v$.`,
  expFactorMerged: t`$A\cdot a^x$ er ikke $(A\cdot a)^x$, for kun $a$ er opløftet i $x$. Divider med $A$ først.`,
  expExpForgotten: t`Logaritmen er fjernet, uden at der er gjort noget ved højre side. Af $\ln u = c$ følger $u = \mathrm{e}^c$, og af $\log u = c$ følger $u = 10^c$.`,
  expWrongBase: t`Grundtallet er forkert: $\ln$ hører sammen med $\mathrm{e}$, og $\log$ hører sammen med $10$.`,
  expPartialDivision: t`Hele højre side skal divideres, også den konstant, du flyttede over.`,
  expLogFactorKept: t`Tallet foran logaritmen er glemt. Divider med det, før du bruger eksponentialfunktionen på begge sider.`,
  expLogSplit: t`Logaritmen af en sum kan ikke deles op i to logaritmer. Brug eksponentialfunktionen på begge sider med det samme.`,
  expLogOfOne: t`$\ln u = 0$ betyder, at $u = 1$, ikke at $u = 0$. Logaritmen af $0$ findes ikke.`,
  expStoppedAtU: t`Det er værdien af eksponentialfunktionen, ikke af $x$. Tag logaritmen for at komme tilbage til $x$.`,
  expDenominatorForgotten: t`Nævneren i løsningsformlen er glemt. Hele tælleren skal divideres med $2$ gange tallet foran andengradsleddet.`,
  expNegativeLog: t`Den negative rod giver ingen løsning, for en eksponentialfunktion er altid positiv. $\ln(-q)$ findes ikke. Det er hverken $\ln q$ eller $-\ln q$.`,
  expFalseSolution: t`Tallet løser andengradsligningen, men ikke den ligning, du begyndte med. Sæt det ind: Mindst én af logaritmerne skal tages af et negativt tal.`,
};

// ---------- Building an exercise ----------

/** A fraction n/d in lowest terms with d > 0. */
export type Ratio = readonly [n: number, d: number];

/** What a level contributes. The key and the explanations are the same everywhere. */
export type Task = Omit<ExerciseInstance, 'key' | 'mistakeExplanations'>;
export type Levels = Readonly<Partial<Record<Difficulty, (rng: Rng) => Task>>>;

/** `generate` of a generator whose levels are given as a table. */
export const fromLevels = (generator: string, levels: Levels): ExerciseGenerator['generate'] => (seed, difficulty) => {
  const task = levels[difficulty]!(createRng(seed));
  return { key: { generator, difficulty, seed }, ...task, mistakeExplanations: explanations(task.answers, EXP_LOG_MISTAKES) };
};

/** A finite decimal the Danish way. */
export const decimal = (value: number): string => String(Number(value.toFixed(6))).replace('.', '{,}');
export const rounded = (value: number, digits = 3): string => value.toFixed(digits).replace('.', '{,}');
export const percent = (value: number): string => t`${decimal(value)}\,\%`;

/**
 * A whole number or one reduced fraction. A finite decimal is just as exact
 * when no digit is missing. A fraction such as 1/3 has no such decimal.
 */
export function exactNumber(value: Expr): Pick<ExerciseAnswer, 'kind' | 'form' | 'exact' | 'decimals'> {
  if (value.kind !== 'num') throw new TypeError('Expected a rational number');
  for (let digits = 0; digits <= 6; digits++) {
    if (10n ** BigInt(digits) % value.value.d === 0n) return { kind: 'number', form: 'fraction', decimals: digits };
  }
  return { kind: 'number', form: 'fraction', exact: true };
}

/** c·e with one fraction line: 2e/3 instead of (2/3)e. */
export function scale([n, d]: Ratio, e: Expr): Expr {
  const top = Math.abs(n) === 1 ? e : mul(num(Math.abs(n)), e);
  const size = d === 1 ? top : div(top, num(d));
  return n < 0 ? neg(size) : size;
}

export const inverse = ([n, d]: Ratio): Ratio => (n < 0 ? [-d, -n] : [d, n]);

/** e.g. "= 3", unless it would repeat what is already written. */
export const unlessSame = (written: string, value: string): string => (written === value ? '' : ` = ${value}`);

/** A mistake that is possible only in some cases, or has a value only then. */
export const when = (condition: boolean, id: string, expr: () => Expr): MistakePattern[] => (condition ? [{ id, expr: expr() }] : []);

/** The ways to get e^(p ln q) = q^p wrong. */
export function powerMistakes(p: number, q: number): MistakePattern[] {
  const size = q ** Math.abs(p);
  return [
    ...when(p < 0, 'expMinusOutside', () => num(-size)),
    ...when(p < 0, 'expMinusDropped', () => num(size)),
    // For p = −1 this is the negative number above.
    ...when(p !== -1, 'expCoefficientAsFactor', () => num(p * q)),
    ...when(p > 1, 'expCoefficientIgnored', () => num(q)),
    ...when(p < -1, 'expCoefficientIgnored', () => num(1, q)),
    ...when(p > 0, 'expBaseExponentSwap', () => num(p ** q)),
  ];
}
