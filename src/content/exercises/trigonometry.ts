import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, div, mul, neg, num, PI, pow, sin, sqrt, tan } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, ExerciseGenerator, ExerciseInstance, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, explanations, L, P, signed } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const TRIG_MISTAKES: Readonly<Record<string, RichText>> = {
  trigInverseConversion: t`Omregningen er vendt om. Fra grader til radianer ganges med $\frac{\pi}{180}$, og fra radianer til grader ganges med $\frac{180}{\pi}$.`,
  trigHalfTurn: t`Du har byttet om på en halv og en hel omgang. En *halv* omgang er $180°$ eller $\pi$, og en *hel* omgang er $360°$ eller $2\pi$.`,
  trigNoPi: t`Der mangler et $\pi$. Husk, at $180°$ svarer til $\pi$ og ikke til $1$.`,
  trigPiLeft: t`$\pi$ radianer *er* $180°$. Når $180°$ er sat ind, skal der ikke stå $\pi$ mere.`,
  trigTurnsDropped: t`Vinklen peger i samme retning, men den er ikke den samme. Omregningen må hverken lægge hele omgange til eller trække dem fra.`,
  trigSignDropped: t`Fortegnet skal med. En negativ vinkel er målt med uret.`,
  trigDegreesInArc: t`Formlen $s = r\theta$ gælder kun, når $\theta$ er i radianer. Gang gradtallet med $\frac{\pi}{180}$ først.`,
  trigDiameter: t`Du har regnet med diameteren. I $s = r\theta$ og $v = r\omega$ er $r$ radius, altså den halve diameter.`,
  trigArcInverted: t`Brøken er vendt om. Vinklen i radianer er buelængden divideret med radius: $\theta = \frac{s}{r}$.`,
  trigExtraPi: t`Der skal ikke ganges med $\pi$. Buelængden divideret med radius *er* vinklen i radianer.`,
  trigStillDegrees: t`Det er vinklen i grader. I radianer er vinklen forholdet mellem buelængde og radius.`,
  trigPerMinute: t`Det er radianer pr. *minut*. Divider med $60$ for at få radianer pr. sekund.`,
  trigTurnsPerSecond: t`Det er antallet af omdrejninger pr. sekund. Hver omdrejning er $2\pi$ radianer.`,
  trigCentimetres: t`Radius skal være i meter, når farten skal være i $\mathrm{m/s}$.`,
  trigSinCosSwap: t`Sinus og cosinus er byttet om. Cosinus er punktets førstekoordinat (vandret), og sinus er andenkoordinaten (lodret).`,
  trigTanInverted: t`Brøken er vendt om: $\tan\theta = \frac{\sin\theta}{\cos\theta}$, ikke $\frac{\cos\theta}{\sin\theta}$.`,
  trigProportional: t`Sinus og cosinus ændrer sig ikke jævnt med vinklen. En dobbelt så stor vinkel giver ikke den dobbelte værdi.`,
  trigQuadrantSign: t`Størrelsen er rigtig, men fortegnet er forkert. Find kvadranten: Cosinus er negativ til venstre for andenaksen, og sinus er negativ under førsteaksen. Tangens er negativ, når de to har hvert sit fortegn.`,
  trigNoRoot: t`Det er kvadratet på det tal, der spørges om. Husk kvadratroden til sidst.`,
  trigLinearPythagoras: t`Det er *kvadraterne*, der har summen $1$: $\cos^2\theta + \sin^2\theta = 1$. Værdierne selv har som regel en anden sum.`,
  trigWrongSymmetry: t`Der er brugt en forkert symmetri. $x$ og $\pi - x$ har samme sinus, $x$ og $-x$ har samme cosinus, og $x$ og $x + \pi$ har samme tangens.`,
  trigSignIgnored: t`Vinklen passer til det modsatte fortegn på højresiden. Tjek, i hvilke kvadranter funktionen har det rigtige fortegn.`,
  trigOutsideInterval: t`Tallet løser ligningen, men ligger uden for intervallet. Læg en hel omgang til, eller træk en fra.`,
  trigDegrees: t`Svaret ser ud til at være i grader. Her regnes der i radianer, hvor en hel omgang er $2\pi$.`,
  trigNotHalved: t`Du har fundet $2x$. Divider med $2$ for at få $x$.`,
  trigSymmetryAfterHalving: t`Symmetrien gælder for hele vinklen $2x$, ikke for $x$. Find først alle værdier af $2x$ i $[0; 4\pi[$, og divider dem så med $2$.`,
  trigStoppedAtValue: t`Det er værdien af sinus eller cosinus, du har fundet. Der mangler et skridt: Hvilke vinkler $x$ giver den værdi?`,
  trigAmplitudeMax: t`Det er den største værdi. Amplituden måles fra midterlinjen, så $k$ skal trækkes fra.`,
  trigAmplitudeNotHalved: t`Det er hele afstanden fra den mindste til den største værdi. Amplituden er det halve, nemlig udsvinget fra midterlinjen.`,
  trigAmplitudeSign: t`Amplituden er størrelsen af udsvinget og derfor positiv. Et minus foran vender kun svingningen på hovedet.`,
  trigPeriodIsOmega: t`Perioden $T$ og vinkelfrekvensen $\omega$ er byttet om. De hænger sammen ved $\omega T = 2\pi$.`,
  trigFrequency: t`Det er frekvensen, altså antallet af svingninger pr. tidsenhed. Der gælder $T = \frac{2\pi}{\omega}$ og $\omega = \frac{2\pi}{T}$.`,
  trigHalfPeriod: t`Du har byttet om på en halv og en hel svingning. En hel svingning svarer til vinklen $2\pi$, og fra en største værdi til den næste mindste er der kun en halv.`,
  trigPhaseIgnored: t`Fasen $\varphi$ er ikke regnet med. Det er *hele* vinklen $\omega t + \varphi$, der afgør, hvor i svingningen du er.`,
  trigPeakSwap: t`Sinus er størst, når vinklen er $\frac{\pi}{2}$. Cosinus er størst, når vinklen er $0$ eller $2\pi$.`,
  trigOmegaLeft: t`Det er vinklen $\omega t$, du har fundet. Divider med $\omega$ for at få tidspunktet $t$.`,
  trigNegativeTime: t`Der ligger en top på det sted, men $t$ er negativ. Læg en periode til.`,
  trigShiftIsPhase: t`Fasen er en vinkel, ikke et stykke på $t$-aksen. Sæt $\omega$ uden for parentes: $\omega t + \varphi = \omega\left(t + \frac{\varphi}{\omega}\right)$.`,
  trigShiftSign: t`Fortegnet er vendt. $\sin(\omega(t - c))$ er forskudt $c$ mod *højre*, så en positiv fase flytter grafen mod venstre.`,
  trigMidline: t`Midterlinjen ligger midt mellem den største og den mindste værdi. $k$ er gennemsnittet af de to.`,
  trigAmplitudeSum: t`Amplituderne kan ikke lægges sammen, for sinus og cosinus er ikke størst på samme tid. Brug $A = \sqrt{a^2 + b^2}$.`,
  trigPhaseSwap: t`Brøken er vendt om. Når $a$ står foran cosinus og $b$ foran sinus, er $\sin\varphi = \frac{a}{A}$ og $\cos\varphi = \frac{b}{A}$.`,
  trigPhaseQuadrant: t`Vinklen passer med $\tan\varphi$, men peger i den modsatte retning. Tjek, at både $\sin\varphi$ og $\cos\varphi$ får det rigtige fortegn.`,
  trigPhaseInterval: t`Vinklen giver den samme svingning, men ligger uden for intervallet. Læg en hel omgang til, eller træk en fra.`,
  trigPhaseSign: t`Et af fortegnene passer ikke. Sæt vinklen ind i $A\sin\varphi$ og $A\cos\varphi$, og sammenlign med tallene foran cosinus og sinus.`,
};

// ---------- Angles ----------

type Trig = 'sin' | 'cos' | 'tan';
const FUNCTIONS = { sin, cos, tan };
const NAMES: Readonly<Record<Trig, string>> = { sin: 'sinus', cos: 'cosinus', tan: 'tangens' };
/** At the start of a sentence. */
const CAPITALISED: Readonly<Record<Trig, string>> = { sin: 'Sinus', cos: 'Cosinus', tan: 'Tangens' };
const COORDINATE: Readonly<Record<'sin' | 'cos', string>> = { sin: 'andenkoordinaten', cos: 'førstekoordinaten' };

const tex = (fn: Trig): string => `\\${fn}`;

/** (n/d)·π in lowest terms. */
const piTimes = (n: number, d = 1): Expr => simplify(mul(num(n, d), PI));

/** Angles are counted in units of π/12, so π/6, π/4 and π/3 are 2, 3 and 4. */
const TURN = 24;
const HALF_TURN = 12;
const RIGHT_ANGLE = 6;
const angle = (k: number): Expr => piTimes(k, 12);
/** The same direction, within the first turn. */
const firstTurn = (k: number): number => ((k % TURN) + TURN) % TURN;
const exactValue = (fn: Trig, k: number): Expr => simplify(FUNCTIONS[fn](angle(k)));

const QUADRANTS = ['første', 'anden', 'tredje', 'fjerde'];
const quadrantOf = (k: number): number => Math.floor(firstTurn(k) / RIGHT_ANGLE);

const approx = (x: number, digits: number): string => x.toFixed(digits).replace('.', '{,}');
/** `latex` ≈ 3,14, with two or three significant digits. */
const rounded = (x: number): string => approx(x, x >= 20 ? 0 : x >= 2 ? 1 : 2);
/** A factor in front of something: 1 is not written. */
const factor = (e: Expr): string => ({ '1': '', '-1': '-' })[L(e)] ?? L(e);
/** Round brackets that grow with a fraction. */
const brackets = (inner: string): string => (inner.includes('\\frac') ? t`\left(${inner}\right)` : `(${inner})`);
/** A value put in the place of something: brackets around a negative one. */
const inserted = (e: Expr): string => (L(e).startsWith('-') ? brackets(L(e)) : L(e));
const either = (options: readonly string[]): string => options.join(t` \quad\text{eller}\quad `);

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

const EXACT_FRACTION = { kind: 'number', exact: true, form: 'fraction' } as const;
const EXACT_ROOT = { kind: 'number', exact: true, form: 'radical' } as const;
/** Where the prompt asks for an exact value, 0,02 is as good as 1/50. Only a rounded decimal is not. */
const exactValueOf = (expected: Expr): Pick<ExerciseAnswer, 'kind' | 'exact' | 'form' | 'decimals'> =>
  expected.kind === 'num' && 10_000n % expected.value.d === 0n ? { kind: 'number', form: 'fraction', decimals: 4 } : EXACT_FRACTION;

// ---------- Degrees, radians and rotation ----------

const DEGREES = [15, 18, 20, 30, 36, 40, 45, 50, 54, 60, 72, 75, 80, 90, 100, 105, 108, 120, 135, 140, 144, 150, 160, 165, 195, 200, 210, 216, 225, 240, 252, 255, 270, 285, 288, 300, 315, 324, 330, 345];

export const angleConversionGenerator: ExerciseGenerator = {
  ...exerciseType('angle-conversion'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    if (difficulty === 1) return toRadians(rng, seed);
    if (difficulty === 2) return toDegrees(rng, seed);
    return rng.weighted([[arcLength, 4], [arcAngle, 2], [angularSpeed, 3], [rimSpeed, 3]] as const)(rng, seed);
  },
};

function toRadians(rng: Rng, seed: number): ExerciseInstance {
  const degrees = rng.pick(DEGREES);
  const expected = piTimes(degrees, 180);
  const part = L(num(degrees, 180));
  const answers = buildAnswers(
    [{ ...EXACT_FRACTION, label: t`\theta =`, name: 'Vinklen i radianer', expected }],
    [
      { id: 'trigHalfTurn', expr: piTimes(degrees, 360) },
      { id: 'trigHalfTurn', expr: piTimes(degrees, 90) },
      { id: 'trigNoPi', expr: num(degrees, 180) },
      { id: 'trigInverseConversion', expr: div(num(degrees * 180), PI) },
    ],
  );
  return {
    key: { generator: 'angle-conversion', difficulty: 1, seed },
    prompt: t`Angiv vinklen i radianer. Skriv svaret eksakt med $\pi$, og forkort brøken mest muligt.`,
    given: t`\theta = ${degrees}°`,
    answers,
    hints: [
      t`En halv omgang er $180°$, og den svarer til $\pi$ radianer. Hvor stor en del af en halv omgang er $${degrees}°$?`,
      t`$1°$ er $\frac{\pi}{180}$ radianer, så gradtallet skal ganges med $\frac{\pi}{180}$.`,
      t`$\theta = \frac{${degrees}\pi}{180}$. Hvilket tal går op i både $${degrees}$ og $180$?`,
    ],
    solution: [
      { title: 'Brug den halve omgang', latex: t`180° = \pi \quad\Leftrightarrow\quad 1° = \frac{\pi}{180}` },
      { title: t`Gang gradtallet med $\frac{\pi}{180}$, og forkort`, text: t`Både $${degrees}$ og $180$ kan divideres med $${gcd(degrees, 180)}$.`, latex: t`\theta = ${degrees}\cdot\frac{\pi}{180} = \frac{${degrees}\pi}{180} = ${L(expected)}` },
      { title: 'Kontrol', text: t`Vinklen er $${part}$ af en halv omgang, og $${part}\cdot 180° = ${degrees}°$.` },
    ],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function toDegrees(rng: Rng, seed: number): ExerciseInstance {
  const d = rng.pick([2, 3, 4, 5, 6, 9, 10, 12]);
  // Most angles are negative or more than one turn, where the sign and the turns must survive.
  const [from, to, sign] = rng.weighted([[[1, 2 * d - 1, 1], 1], [[1, 2 * d - 1, -1], 3], [[2 * d + 1, 4 * d - 1, 1], 3], [[2 * d + 1, 3 * d, -1], 1]] as const);
  const n = sign * rng.pick(Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((m) => m > 1 && gcd(m, d) === 1));
  const theta = piTimes(n, d);
  const unit = 180 / d;
  const degrees = n * unit;
  const turns = Math.trunc(degrees / 360);
  const reduced = turns === 0 ? degrees - Math.sign(degrees) * 360 : degrees - turns * 360;
  const answers = buildAnswers(
    [{ kind: 'number', form: 'fraction', label: t`\text{Gradtal} =`, name: 'Vinklen i grader', expected: num(degrees) }],
    [
      { id: 'trigTurnsDropped', expr: num(reduced) },
      { id: 'trigSignDropped', expr: num(Math.abs(degrees)) },
      { id: 'trigHalfTurn', expr: num(2 * degrees) },
      { id: 'trigPiLeft', expr: piTimes(degrees) },
      { id: 'trigInverseConversion', expr: mul(theta, piTimes(1, 180)) },
    ],
  );
  const direction = degrees < 0 ? 'Minusset betyder, at vinklen er målt med uret. ' : '';
  const beyond = L(piTimes(Math.abs(reduced), 180));
  const check = turns === 0
    ? t`${direction}Vinklen er $${L(num(Math.abs(n), d))}$ af en halv omgang, og $${L(num(Math.abs(n), d))}\cdot 180° = ${Math.abs(degrees)}°$.`
    : t`${direction}En hel omgang er $360°$ eller $2\pi$. Der er $${Math.abs(reduced)}°$ ud over den, og det svarer til $${beyond}$. I alt er det $2\pi + ${beyond} = ${L(piTimes(Math.abs(n), d))}$.`;
  return {
    key: { generator: 'angle-conversion', difficulty: 2, seed },
    prompt: t`Vinklen er målt i radianer. Angiv den i grader. Skriv kun gradtallet, uden gradtegn.`,
    given: t`\theta = ${L(theta)}`,
    answers,
    hints: [
      t`$\pi$ radianer er en halv omgang, altså $180°$.`,
      t`Sæt $180°$ ind på pladsen for $\pi$. Det er nemmest at dividere med $${d}$ først.`,
      t`$\frac{180°}{${d}} = ${unit}°$. Hvor mange gange skal du bruge den vinkel?`,
    ],
    solution: [
      { title: t`Erstat $\pi$ med $180°$, og divider`, latex: t`\frac{\pi}{${d}} = \frac{180°}{${d}} = ${unit}°` },
      { title: 'Gang med tælleren', latex: t`\theta = ${n}\cdot ${unit}° = ${degrees}°` },
      { title: 'Kontrol', text: check },
    ],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

interface Rolling {
  readonly text: (size: RichText, turned: RichText) => RichText;
  readonly unit: string;
  readonly radii: readonly number[];
  /** The size may be given as a diameter, and the angle may exceed a turn. */
  readonly wheel: boolean;
}

const ROLLING: readonly Rolling[] = [
  { text: (size, v) => t`Et cykelhjul med ${size} drejer ${v} uden at glide. Hvor langt ruller cyklen?`, unit: 'cm', radii: [30, 35], wheel: true },
  { text: (size, v) => t`Et tov løber over en trisse med ${size}. Trissen drejer ${v}, og tovet glider ikke. Hvor langt flytter tovet sig?`, unit: 'cm', radii: [6, 9, 10, 12, 15], wheel: true },
  { text: (size, v) => t`En rem løber over en remskive med ${size}. Skiven drejer ${v}, og remmen glider ikke. Hvor langt flytter remmen sig?`, unit: 'mm', radii: [30, 36, 40, 45, 60, 75], wheel: true },
  { text: (size, v) => t`Udliggeren på en byggekran drejer ${v}. Fra drejeaksen til spidsen er der ${size}. Hvor langt bevæger spidsen sig?`, unit: 'm', radii: [30, 36, 40, 45, 48, 54, 60], wheel: false },
  { text: (size, v) => t`En robotarm drejer ${v} med strakt arm. Fra drejeaksen til griberen er der ${size}. Hvor langt bevæger griberen sig?`, unit: 'cm', radii: [60, 72, 80, 90], wheel: false },
];
const TURNED = [40, 50, 60, 72, 75, 80, 90, 100, 108, 120, 135, 140, 144, 150, 160, 200, 210, 216, 225, 240, 250, 252, 270, 300];
const TURNED_FURTHER = [400, 450, 480, 540, 600, 630];

function arcLength(rng: Rng, seed: number): ExerciseInstance {
  const c = rng.pick(ROLLING);
  const r = rng.pick(c.radii);
  const byDiameter = c.wheel && rng.chance(0.5);
  const clean = (v: number): boolean => (r * v) % 180 === 0 && r * v >= 360;
  const degrees = rng.pick([...TURNED, ...(c.wheel ? TURNED_FURTHER : [])].filter(clean));
  const length = (r * degrees) / 180;
  const unit = t`\,\mathrm{${c.unit}}`;
  const size = byDiameter ? 2 * r : r;
  const symbol = byDiameter ? 'd' : 'r';
  const theta = piTimes(degrees, 180);
  const expected = piTimes(length);
  const answers = buildAnswers(
    [{ ...EXACT_FRACTION, label: 's =', name: `Længden i ${c.unit}`, expected }],
    [
      ...(byDiameter ? [{ id: 'trigDiameter', expr: piTimes(2 * length) }] : []),
      { id: 'trigDegreesInArc', expr: num(r * degrees) },
      ...(byDiameter ? [{ id: 'trigDegreesInArc', expr: num(size * degrees) }] : []),
      { id: 'trigHalfTurn', expr: piTimes(r * degrees, 360) },
      { id: 'trigNoPi', expr: num(length) },
    ],
  );
  const part = degrees / 360;
  return {
    key: { generator: 'angle-conversion', difficulty: 3, seed },
    prompt: t`${c.text(c.wheel ? t`${byDiameter ? 'diameter' : 'radius'} $${size}${unit}$` : t`$${size}${unit}$`, t`$${degrees}°$`)} Angiv længden $s$ i $\mathrm{${c.unit}}$. Skriv kun tallet, eksakt med $\pi$.`,
    given: t`${symbol} = ${size}${unit}, \quad \theta = ${degrees}°`,
    answers,
    hints: [
      t`Stykket er lige så langt som buen på en cirkel med radius $r${byDiameter ? t` = \frac{d}{2}` : ''}$: $s = r\theta$.`,
      t`Formlen kræver, at $\theta$ er i radianer. Gang gradtallet med $\frac{\pi}{180}$.`,
      t`${byDiameter ? t`$r = ${r}${unit}$ og ` : ''}$\theta = ${L(theta)}$.`,
    ],
    solution: [
      ...(byDiameter ? [{ title: 'Find radius', latex: t`r = \frac{${size}}{2} = ${r}` }] : []),
      { title: 'Omregn vinklen til radianer', latex: t`\theta = ${degrees}\cdot\frac{\pi}{180} = ${L(theta)}` },
      { title: 'Gang med radius', text: t`Buen er $\theta$ gange så lang som radius.`, latex: t`s = r\theta = ${r}\cdot ${L(theta)} = ${L(expected)} \approx ${rounded(length * Math.PI)}` },
      {
        title: 'Kontrol',
        text: t`En hel omgang er $2\pi\cdot ${r} \approx ${rounded(2 * Math.PI * r)}${unit}$. Der drejes $${L(num(degrees, 360))}$ omgang${part > 1 ? 'e' : ''}, så ca. $${rounded(length * Math.PI)}${unit}$ er rimeligt.`,
      },
    ],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

interface Pulling {
  readonly text: (length: RichText, size: RichText) => RichText;
  /** Arc length and radius in centimetres. */
  readonly pairs: ReadonlyArray<readonly [number, number]>;
}

const PULLING: readonly Pulling[] = [
  { text: (s, size) => t`En wire trækkes ${s} hen over en rulle med ${size} uden at glide. Hvor mange radianer drejer rullen?`, pairs: [[45, 30], [50, 20], [75, 30], [36, 15], [28, 20], [70, 40], [54, 15]] },
  { text: (s, size) => t`Et spil vikler ${s} wire op på en tromle med ${size}. Hvor mange radianer drejer tromlen?`, pairs: [[150, 20], [200, 16], [120, 25], [270, 20], [180, 25], [330, 20]] },
  { text: (s, size) => t`Et transportbånd flytter en kasse ${s}. Båndet drives af en valse med ${size} og glider ikke. Hvor mange radianer drejer valsen?`, pairs: [[100, 8], [90, 4], [150, 12], [63, 6], [126, 12]] },
];

function arcAngle(rng: Rng, seed: number): ExerciseInstance {
  const c = rng.pick(PULLING);
  const [s, r] = rng.pick(c.pairs);
  const byDiameter = rng.chance(0.5);
  const size = byDiameter ? 2 * r : r;
  const cm = (n: number): string => t`${n}\,\mathrm{cm}`;
  const turns = s / r / (2 * Math.PI);
  const expected = num(s, r);
  const answers = buildAnswers(
    [{ kind: 'number', form: 'fraction', decimals: 2, label: t`\theta =`, name: 'Vinklen i radianer', expected }],
    [
      ...(byDiameter ? [{ id: 'trigDiameter', expr: num(s, size) }] : []),
      { id: 'trigArcInverted', expr: num(r, s) },
      { id: 'trigExtraPi', expr: piTimes(s, r) },
      { id: 'trigStillDegrees', expr: div(num(180 * s, r), PI) },
    ],
  );
  return {
    key: { generator: 'angle-conversion', difficulty: 3, seed },
    prompt: t`${c.text(`$${cm(s)}$`, t`${byDiameter ? 'diameter' : 'radius'} $${cm(size)}$`)} Skriv svaret som et helt tal, en uforkortelig brøk eller et eksakt decimaltal.`,
    given: t`s = ${cm(s)}, \quad ${byDiameter ? 'd' : 'r'} = ${cm(size)}`,
    answers,
    hints: [
      t`Stykket $s$ er lige så langt som buen på cirklen: $s = r\theta$.`,
      t`Isolér vinklen: $\theta = \frac{s}{r}$. Enhederne går ud mod hinanden.`,
      byDiameter ? t`Radius er halvdelen af diameteren: $r = ${cm(r)}$.` : t`$\theta = \frac{${s}}{${r}}$. Forkort brøken.`,
    ],
    solution: [
      ...(byDiameter ? [{ title: 'Find radius', latex: t`r = \frac{${size}}{2} = ${r}` }] : []),
      { title: 'Divider buelængden med radius', text: 'Vinklen i radianer fortæller, hvor mange gange radius går op i buen.', latex: t`\theta = \frac{s}{r} = \frac{${s}}{${r}} = ${L(expected)}` },
      { title: 'Rimelighed', text: t`Det er ca. $${approx(turns, 1)}$ omgang${turns > 1 ? 'e' : ''}, for en omgang er $2\pi \approx 6{,}28$ radianer. $\pi$ kommer kun ind, når vinklen er givet som en del af en omgang.` },
    ],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

/** ω in rad/s from n revolutions per minute, with the usual slips. */
function omegaFrom(rpm: number): { readonly omega: Expr; readonly mistakes: readonly MistakePattern[]; readonly steps: readonly SolutionStep[] } {
  const omega = piTimes(rpm, 30);
  return {
    omega,
    mistakes: [
      { id: 'trigTurnsPerSecond', expr: num(rpm, 60) },
      { id: 'trigPerMinute', expr: piTimes(2 * rpm) },
      { id: 'trigHalfTurn', expr: piTimes(rpm, 60) },
    ],
    steps: [
      { title: 'Find antallet af omdrejninger pr. sekund', latex: t`\frac{${rpm}}{60} = ${L(num(rpm, 60))}` },
      { title: t`Gang med $2\pi$ radianer pr. omdrejning`, latex: t`\omega = ${L(num(rpm, 60))}\cdot 2\pi = ${L(omega)} \approx ${rounded((rpm * Math.PI) / 30)}` },
    ],
  };
}

const SPINNING = [
  { what: 'En elmotor kører med', rpm: [750, 1500, 3000] },
  { what: 'En bilmotor kører med', rpm: [2400, 3000, 4500] },
  { what: 'En vaskemaskine centrifugerer med', rpm: [900, 1200, 1500] },
  { what: 'En skibsskrue drejer med', rpm: [90, 105, 120] },
  { what: 'En harddisk drejer med', rpm: [5400, 7200] },
  { what: 'Rotoren på en vindmølle drejer med', rpm: [9, 10, 12, 15, 18] },
] as const;

function angularSpeed(rng: Rng, seed: number): ExerciseInstance {
  const c = rng.pick(SPINNING);
  const rpm = rng.pick<number>(c.rpm);
  const { omega, mistakes, steps } = omegaFrom(rpm);
  const answers = buildAnswers([{ ...EXACT_FRACTION, label: t`\omega =`, name: 'Vinkelhastigheden i radianer pr. sekund', expected: omega }], mistakes);
  return {
    key: { generator: 'angle-conversion', difficulty: 3, seed },
    prompt: t`${c.what} $${rpm}$ omdrejninger i minuttet. Bestem vinkelhastigheden $\omega$ i radianer pr. sekund. Skriv kun tallet, eksakt med $\pi$.`,
    given: t`n = ${rpm}\ \text{omdr./min}`,
    answers,
    hints: [t`Vinkelhastigheden er den vinkel, der drejes pr. sekund. Hvor mange radianer er én omdrejning?`, t`Regn først om til omdrejninger pr. *sekund*.`, t`Der er $\frac{${rpm}}{60} = ${L(num(rpm, 60))}$ omdrejninger pr. sekund.`],
    solution: [...steps, { title: 'Kontrol', text: t`På et minut drejes $60\omega = ${L(piTimes(2 * rpm))}$ radianer, og det er $${rpm}$ omdrejninger à $2\pi$.` }],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

const RIMS = [
  { text: (size: string, rpm: string) => t`Rotoren på en vindmølle drejer med ${rpm} omdrejninger i minuttet. Fra navet til vingespidsen er der ${size}.`, owner: 'vingespidsens', metres: true, pairs: [[40, 15], [50, 12], [50, 15], [60, 12], [75, 10], [80, 9], [100, 9]] },
  { text: (size: string, rpm: string) => t`En slibeskive har radius ${size} og roterer med ${rpm} omdrejninger i minuttet.`, owner: 'skivekantens', metres: false, pairs: [[10, 1500], [10, 3000], [15, 3000], [20, 1500]] },
  { text: (size: string, rpm: string) => t`Klingen på en rundsav har radius ${size} og roterer med ${rpm} omdrejninger i minuttet.`, owner: 'savtændernes', metres: false, pairs: [[10, 4500], [10, 5400], [15, 3600]] },
  { text: (size: string, rpm: string) => t`Tromlen i en vaskemaskine har radius ${size} og roterer med ${rpm} omdrejninger i minuttet under centrifugeringen.`, owner: 'tromlevæggens', metres: false, pairs: [[20, 1200], [25, 1200], [24, 1500]] },
] as const;

function rimSpeed(rng: Rng, seed: number): ExerciseInstance {
  const c = rng.pick(RIMS);
  const [size, rpm] = rng.pick<readonly [number, number]>(c.pairs);
  const { omega, mistakes, steps } = omegaFrom(rpm);
  // Lengths in centimetres are converted, so v = rω comes out in metres per second.
  const metres = c.metres ? num(size) : num(size, 100);
  const metresLatex = c.metres ? `${size}` : approx(size / 100, size % 10 === 0 ? 1 : 2);
  const speed = simplify(mul(metres, omega));
  const omegaAnswer = buildAnswers([{ ...EXACT_FRACTION, label: t`\omega =`, name: 'Vinkelhastigheden i radianer pr. sekund', expected: omega }], mistakes);
  const speedAnswer = buildAnswers(
    [{ ...EXACT_FRACTION, label: 'v =', name: 'Farten i meter pr. sekund', expected: speed }],
    [
      ...(c.metres ? [] : [{ id: 'trigCentimetres', expr: simplify(mul(num(size), omega)) }]),
      { id: 'trigDiameter', expr: simplify(mul(num(2), speed)) },
      { id: 'trigTurnsPerSecond', expr: simplify(mul(metres, num(rpm, 60))) },
      { id: 'trigPerMinute', expr: simplify(mul(num(60), speed)) },
      { id: 'trigHalfTurn', expr: simplify(mul(num(1, 2), speed)) },
    ],
  );
  const answers = [...omegaAnswer, ...speedAnswer];
  const v = ((c.metres ? size : size / 100) * rpm * Math.PI) / 30;
  const unit = c.metres ? t`\,\mathrm{m}` : t`\,\mathrm{cm}`;
  return {
    key: { generator: 'angle-conversion', difficulty: 3, seed },
    prompt: t`${c.text(`$${size}${unit}$`, `$${rpm}$`)} Bestem vinkelhastigheden $\omega$ i $\mathrm{rad/s}$ og ${c.owner} fart $v$ i $\mathrm{m/s}$. Skriv kun tallene, eksakt med $\pi$.`,
    given: t`r = ${size}${unit}, \quad n = ${rpm}\ \text{omdr./min}`,
    answers,
    hints: [
      t`Find først vinkelhastigheden: antallet af radianer, der drejes pr. sekund.`,
      t`Hver omdrejning er $2\pi$, og der er $\frac{${rpm}}{60} = ${L(num(rpm, 60))}$ omdrejninger pr. sekund.`,
      t`På ét sekund drejes vinklen $\omega$, og punktet bevæger sig stykket $r\omega$ langs cirklen. ${c.metres ? '' : t`Husk at regne radius om til meter.`}`.trim(),
    ],
    solution: [
      ...steps,
      {
        title: 'Gang med radius',
        text: t`På ét sekund er buen $r\omega$ lang, så farten er $v = r\omega$.${c.metres ? '' : t` Radius er $${size}\,\mathrm{cm} = ${metresLatex}\,\mathrm{m}$.`}`,
        latex: t`v = r\omega = ${metresLatex}\cdot ${L(omega)} = ${L(speed)}`,
      },
      { title: 'Kontrol', text: t`En omgang er $2\pi\cdot ${metresLatex}\,\mathrm{m}$ lang, og der er $${L(num(rpm, 60))}$ af dem pr. sekund. Det giver også $${L(speed)} \approx ${rounded(v)}\,\mathrm{m/s}$, eller ca. $${approx(v * 3.6, 0)}\,\mathrm{km/t}$.` },
    ],
    skills: ['trig.radians'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

// ---------- Exact values ----------

/** Why the point at 0, π/6, π/4, π/3 and π/2 is where it is. */
const POINT_REASON: Readonly<Record<number, RichText>> = {
  0: t`Vinklen $0$ peger ud ad førsteaksen.`,
  2: t`$\frac{\pi}{6}$ er $30°$. Radius er hypotenusen i en halv ligesidet trekant. Den lodrette katete er den korteste og halvt så lang som hypotenusen. Den vandrette er $\sqrt{1 - \frac{1}{4}} = \frac{\sqrt{3}}{2}$.`,
  3: t`$\frac{\pi}{4}$ er $45°$, så de to koordinater er lige store. Kald dem $a$. Pythagoras giver $2a^2 = 1$, altså $a = \frac{1}{\sqrt{2}} = \frac{\sqrt{2}}{2}$.`,
  4: t`$\frac{\pi}{3}$ er $60°$. Radius er hypotenusen i en halv ligesidet trekant. Den vandrette katete er den korteste og halvt så lang som hypotenusen. Den lodrette er $\sqrt{1 - \frac{1}{4}} = \frac{\sqrt{3}}{2}$.`,
  6: t`$\frac{\pi}{2}$ er en kvart omgang og peger op ad andenaksen.`,
};
const POINT_HINT: Readonly<Record<number, RichText>> = {
  0: 'Punktet ligger på førsteaksen. Hvilke koordinater har det?',
  2: t`Trekanten er en halv ligesidet trekant, og den korteste katete er halvt så lang som hypotenusen. Er den korteste katete vandret eller lodret?`,
  3: t`De to koordinater er lige store. Kald dem $a$, så er $2a^2 = 1$.`,
  4: t`Trekanten er en halv ligesidet trekant, og den korteste katete er halvt så lang som hypotenusen. Er den korteste katete vandret eller lodret?`,
  6: 'Punktet ligger på andenaksen. Hvilke koordinater har det?',
};
const AXIS_POINT: Readonly<Record<number, string>> = { 0: '(1, 0)', 6: '(0, 1)', 12: '(-1, 0)', 18: '(0, -1)' };
const SIGNS = ['både cosinus og sinus positive', 'cosinus negativ og sinus positiv', 'både cosinus og sinus negative', 'cosinus positiv og sinus negativ'];

const pointLatex = (k: number): string => t`(\cos\theta, \sin\theta) = \left(${L(exactValue('cos', k))}, ${L(exactValue('sin', k))}\right)`;
const callLatex = (fn: Trig, k: number): string => L(FUNCTIONS[fn](angle(k)));

/** The angle to the x-axis, with the calculation that gives it. */
function toAxis(m: number): { readonly k: number; readonly latex: string } {
  const a = L(angle(m));
  const k = [m, HALF_TURN - m, m - HALF_TURN, TURN - m][quadrantOf(m)]!;
  return { k, latex: [a, t`\pi - ${a} = ${L(angle(k))}`, t`${a} - \pi = ${L(angle(k))}`, t`2\pi - ${a} = ${L(angle(k))}`][quadrantOf(m)]! };
}

function valueMistakes(fn: Trig, k: number): MistakePattern[] {
  const value = exactValue(fn, k);
  const quarter = num(firstTurn(k), RIGHT_ANGLE);
  // At π/4 a swap and a wrong sign give the same number. The sign is the likelier slip, so it comes first.
  return [
    { id: 'trigQuadrantSign', expr: simplify(neg(value)) },
    fn !== 'tan'
      ? { id: 'trigSinCosSwap', expr: exactValue(fn === 'sin' ? 'cos' : 'sin', k) }
      : { id: 'trigTanInverted', expr: L(value) === '0' ? value : simplify(pow(value, num(-1))) },
    ...(fn !== 'tan' && firstTurn(k) < RIGHT_ANGLE ? [{ id: 'trigProportional', expr: fn === 'sin' ? quarter : simplify(add(num(1), neg(quarter))) }] : []),
  ];
}

export const trigValuesGenerator: ExerciseGenerator = {
  ...exerciseType('trig-values'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return difficulty === 1 ? firstQuadrantValue(rng, seed) : difficulty === 2 ? circleValue(rng, seed) : otherCoordinate(rng, seed);
  },
};

const VALUE_PROMPT: RichText = 'Bestem den eksakte værdi uden lommeregner. Skriv den som et helt tal, en brøk eller med en kvadratrod.';

function valueAnswers(fn: Trig, k: number) {
  const expected = exactValue(fn, k);
  // 0,5 is exactly 1/2, but a decimal for a square root is always rounded.
  const required = expected.kind === 'num' ? ({ kind: 'number', form: 'radical', decimals: 4 } as const) : EXACT_ROOT;
  return buildAnswers([{ ...required, label: `${callLatex(fn, k)} =`, name: `Værdien af ${NAMES[fn]}`, expected }], valueMistakes(fn, k));
}

function firstQuadrantValue(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.pick<Trig>(['sin', 'cos', 'tan']);
  // The axis angles are part of the table, but easier than the rest.
  const k = rng.weighted<number>([[0, 1], [2, 2], [3, 2], [4, 2], ...(fn === 'tan' ? [] : [[RIGHT_ANGLE, 1] as const])]);
  const answers = valueAnswers(fn, k);
  const value = L(exactValue(fn, k));
  return {
    key: { generator: 'trig-values', difficulty: 1, seed },
    prompt: VALUE_PROMPT,
    given: callLatex(fn, k),
    answers,
    hints: [
      fn === 'tan'
        ? t`$\tan\theta = \frac{\sin\theta}{\cos\theta}$. Find først begge koordinater til punktet på enhedscirklen.`
        : t`${CAPITALISED[fn]} er ${COORDINATE[fn]} til punktet på enhedscirklen. Tegn punktet, der hører til vinklen $${L(angle(k))}$.`,
      k % RIGHT_ANGLE === 0 ? t`Vinklen $${L(angle(k))}$ er ${k === 0 ? 'ingen drejning' : 'en kvart omgang'} fra førsteaksen.` : t`Tegn en lodret linje fra punktet ned til førsteaksen. Du får en retvinklet trekant med hypotenusen $1$ og vinklen $${15 * k}°$.`,
      POINT_HINT[k]!,
    ],
    solution: [
      { title: 'Find punktet på enhedscirklen', text: POINT_REASON[k]!, latex: pointLatex(k) },
      fn === 'tan'
        ? { title: 'Divider sinus med cosinus', latex: t`${callLatex(fn, k)} = \frac{${L(exactValue('sin', k))}}{${L(exactValue('cos', k))}} = ${value}` }
        : { title: 'Aflæs koordinaten', text: t`${CAPITALISED[fn]} er ${COORDINATE[fn]}.`, latex: `${callLatex(fn, k)} = ${value}` },
    ],
    skills: ['trig.values'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function circleValue(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.pick<Trig>(['sin', 'cos', 'tan']);
  const [from, to] = rng.weighted([[[7, 23], 3], [[-23, -1], 4], [[25, 47], 3]] as const);
  const onAxis = fn !== 'tan' && rng.chance(0.2);
  const k = rng.pick(
    Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => (onAxis ? n % RIGHT_ANGLE === 0 : n % RIGHT_ANGLE !== 0 && (n % 2 === 0 || n % 3 === 0))),
  );
  const m = firstTurn(k);
  const theta = L(angle(m));
  const call = callLatex(fn, k);
  const moved = k === m ? '' : t`${L(angle(k))} ${k < 0 ? '+' : '-'} 2\pi = ${theta}`;
  const answers = valueAnswers(fn, k);
  const value = L(exactValue(fn, k));
  const sign = value.startsWith('-') ? '-' : '';
  const flipped = fn === 'cos' ? '' : '-';
  const near = toAxis(m);
  const quadrant = QUADRANTS[quadrantOf(m)];
  const inTable = !onAxis && quadrantOf(m) === 0;
  return {
    key: { generator: 'trig-values', difficulty: 2, seed },
    prompt: VALUE_PROMPT,
    given: call,
    answers,
    hints: [
      moved ? t`En hel omgang ændrer ikke punktet på cirklen. ${k < 0 ? t`Læg $2\pi$ til` : t`Træk $2\pi$ fra`}, så vinklen ligger i $[0; 2\pi[$.` : t`Tegn vinklen på enhedscirklen. ${onAxis ? 'Punktet ligger på en af akserne.' : 'I hvilken kvadrant ligger punktet?'}`,
      ...(onAxis
        ? [t`${moved ? t`$${moved}$. ` : ''}Den vinkel hører til punktet $${AXIS_POINT[m]}$.`, t`${CAPITALISED[fn]} er ${COORDINATE[fn as 'sin' | 'cos']}.`]
        : inTable
          ? [t`$${moved}$, og den vinkel ligger i første kvadrant.`, fn === 'tan' ? t`Tangens er sinus divideret med cosinus. Find begge koordinater til punktet.` : `${m === 3 ? '' : 'Tegn en lodret linje fra punktet ned til førsteaksen. '}${POINT_HINT[m]!}`]
          : [t`$${moved || theta}$${moved ? ', og den vinkel' : ''} ligger i ${quadrant} kvadrant. Hvor stor er vinklen til førsteaksen?`, t`Vinklen til førsteaksen er $${L(angle(near.k))}$. Den giver størrelsen, og kvadranten giver fortegnet.`]),
    ],
    solution: [
      ...(moved ? [{ title: 'Flyt vinklen ind på første omgang', latex: moved }] : []),
      ...(onAxis
        ? [{ title: 'Aflæs punktet på aksen', text: t`Vinklen $${theta}$ hører til punktet $${AXIS_POINT[m]}$, og ${NAMES[fn]} er ${COORDINATE[fn as 'sin' | 'cos']}.`, latex: `${call} = ${value}` }]
        : inTable
          ? [{ title: 'Slå værdien op', text: t`$${theta}$ ligger i første kvadrant og står i tabellen over eksakte værdier.`, latex: `${call} = ${callLatex(fn, m)} = ${value}` }]
          : [
              { title: 'Find vinklen til førsteaksen', text: t`$${theta}$ ligger i ${quadrant} kvadrant.`, latex: near.latex },
              {
                title: 'Bestem fortegn og størrelse',
                text: t`I ${quadrant} kvadrant er ${SIGNS[quadrantOf(m)]}${fn === 'tan' ? `, så tangens er ${sign ? 'negativ' : 'positiv'}` : ''}.`,
                latex: `${call} = ${sign}${callLatex(fn, near.k)} = ${value}`,
              },
            ]),
      ...(k < 0 ? [{ title: 'Kontrol med symmetri', text: t`Der gælder $${tex(fn)}(-\theta) = ${flipped}${tex(fn)}\theta$, og $${flipped}${callLatex(fn, -k)} = ${value}$ giver det samme.` }] : []),
    ],
    skills: ['trig.values'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

const TRIPLES = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25], [20, 21, 29], [21, 20, 29]] as const;
const QUADRANT_INTERVALS = [t`0 < \theta < \frac{\pi}{2}`, t`\frac{\pi}{2} < \theta < \pi`, t`\pi < \theta < \frac{3\pi}{2}`, t`\frac{3\pi}{2} < \theta < 2\pi`];

function otherCoordinate(rng: Rng, seed: number): ExerciseInstance {
  const [p, q, r] = rng.pick(TRIPLES);
  const quadrant = rng.weighted([[0, 1], [1, 3], [2, 3], [3, 3]] as const);
  const sign = { cos: quadrant === 1 || quadrant === 2 ? -1 : 1, sin: quadrant >= 2 ? -1 : 1 };
  const known = rng.pick(['sin', 'cos'] as const);
  const wanted = known === 'sin' ? 'cos' : 'sin';
  const given = num(sign[known] * p, r);
  const found = num(sign[wanted] * q, r);
  const [s, c] = known === 'sin' ? [given, found] : [found, given];
  const tangent = simplify(div(s, c));
  const wantedAnswer = buildAnswers(
    [{ ...EXACT_FRACTION, label: t`${tex(wanted)}\theta =`, name: `${CAPITALISED[wanted]} til vinklen`, expected: found }],
    [
      { id: 'trigQuadrantSign', expr: simplify(neg(found)) },
      { id: 'trigNoRoot', expr: num(q * q, r * r) },
      { id: 'trigLinearPythagoras', expr: simplify(add(num(1), neg(given))) },
    ],
  );
  const tangentAnswer = buildAnswers(
    [{ ...EXACT_FRACTION, label: t`\tan\theta =`, name: 'Tangens til vinklen', expected: tangent }],
    [
      { id: 'trigQuadrantSign', expr: simplify(neg(tangent)) },
      { id: 'trigTanInverted', expr: simplify(pow(tangent, num(-1))) },
      { id: 'trigTanInverted', expr: simplify(neg(pow(tangent, num(-1)))) },
    ],
  );
  const answers = [...wantedAnswer, ...tangentAnswer];
  const name = NAMES[wanted];
  return {
    key: { generator: 'trig-values', difficulty: 3, seed },
    prompt: t`Bestem $${tex(wanted)}\theta$ og $\tan\theta$ eksakt. Skriv svarene som uforkortelige brøker.`,
    given: t`${tex(known)}\theta = ${L(given)}, \quad ${QUADRANT_INTERVALS[quadrant]}`,
    answers,
    hints: [
      t`Punktet $(\cos\theta, \sin\theta)$ ligger på enhedscirklen, så $\cos^2\theta + \sin^2\theta = 1$.`,
      t`$${tex(wanted)}^2\theta = 1 - \frac{${p * p}}{${r * r}} = \frac{${q * q}}{${r * r}}$. Der er to tal med det kvadrat.`,
      t`Intervallet svarer til ${QUADRANTS[quadrant]} kvadrant. Hvilket fortegn har ${name} dér?`,
    ],
    solution: [
      { title: 'Brug grundrelationen', latex: t`${tex(wanted)}^2\theta = 1 - ${tex(known)}^2\theta = 1 - \frac{${p * p}}{${r * r}} = \frac{${q * q}}{${r * r}}` },
      { title: 'Vælg fortegnet ud fra kvadranten', text: t`$\sqrt{\frac{${q * q}}{${r * r}}} = \frac{${q}}{${r}}$, og i ${QUADRANTS[quadrant]} kvadrant er ${name} ${sign[wanted] < 0 ? 'negativ' : 'positiv'}.`, latex: t`${tex(wanted)}\theta = ${L(found)}` },
      { title: 'Divider sinus med cosinus', text: t`Nævneren $${r}$ går ud.`, latex: t`\tan\theta = \frac{\sin\theta}{\cos\theta} = \frac{${sign.sin * (known === 'sin' ? p : q)}}{${sign.cos * (known === 'sin' ? q : p)}}${sign.sin < 0 || sign.cos < 0 ? ` = ${L(tangent)}` : ''}` },
    ],
    skills: ['trig.values'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

// ---------- Equations ----------

/** The other angle with the same value. */
const PARTNER: Readonly<Record<Trig, (k: number) => number>> = { sin: (k) => HALF_TURN - k, cos: (k) => -k, tan: (k) => k + HALF_TURN };
/** An angle with the opposite value. */
const OPPOSITE: Readonly<Record<Trig, (k: number) => number>> = { sin: (k) => -k, cos: (k) => HALF_TURN - k, tan: (k) => -k };
const inOrder = (ks: readonly number[]): number[] => [...new Set(ks)].sort((a, b) => a - b);
/** Every solution in [0, 2π[ of fn(x) = fn(k₀). */
const rootsOf = (fn: Trig, k0: number): number[] => inOrder([firstTurn(k0), firstTurn(PARTNER[fn](k0))]);

/** The angle the inverse function gives, for each value in the table. */
const PRINCIPAL: Readonly<Record<Trig, readonly number[]>> = { sin: [-4, -3, -2, 2, 3, 4], cos: [2, 3, 4, 8, 9, 10], tan: [-4, -3, -2, 2, 3, 4] };
const AXIS_VALUES: Readonly<Record<'sin' | 'cos', readonly number[]>> = { sin: [-6, 0, 6], cos: [0, 6, 12] };

const COUNTS = ['', 'én løsning', 'to løsninger', 'tre løsninger', 'fire løsninger'];
const equationPrompt = (count: number): RichText =>
  t`Ligningen har ${COUNTS[count]} i intervallet $[0; 2\pi[$. Bestem ${count === 1 ? 'den' : 'dem'} eksakt i radianer.`;

function rootAnswers(roots: readonly Expr[], mistakes: readonly MistakePattern[]) {
  // Two slips can lead to the same angle. Only the first explanation of it is ever used.
  const shown = mistakes.map((m) => L(m.expr));
  return buildAnswers(
    roots.map((expected, i) => ({ ...EXACT_FRACTION, label: roots.length === 1 ? 'x =' : `x_{${i + 1}} =`, name: roots.length === 1 ? 'Løsningen' : `Løsning ${i + 1}`, expected })),
    mistakes.filter((_, i) => shown.indexOf(shown[i]!) === i),
  );
}

/** Typical wrong angles for fn(x) = fn(k₀), given as numbers of π/12. */
function rootMistakes(fn: Trig, k0: number, nextTurn = false): MistakePattern[] {
  const negative = L(exactValue(fn, k0)).startsWith('-');
  const at = (id: string, ks: readonly number[]): MistakePattern[] => ks.map((k) => ({ id, expr: angle(k) }));
  const roots = rootsOf(fn, k0);
  const swapped = fn === 'tan' ? at('trigTanInverted', rootsOf('tan', Math.sign(k0) * RIGHT_ANGLE - k0)) : at('trigSinCosSwap', rootsOf(fn === 'sin' ? 'cos' : 'sin', RIGHT_ANGLE - k0));
  return [
    ...at('trigOutsideInterval', [k0, PARTNER[fn](k0), ...(nextTurn ? roots.map((k) => k + TURN) : [])].filter((k) => k < 0 || k >= TURN)),
    ...at(negative || k0 % RIGHT_ANGLE === 0 ? 'trigSignIgnored' : 'trigWrongSymmetry', rootsOf(fn, OPPOSITE[fn](k0))),
    ...swapped,
    ...roots.filter((k) => k > 0).map((k) => ({ id: 'trigDegrees', expr: num(15 * k) })),
  ];
}

const xEquals = (roots: readonly Expr[]): string => either(roots.map((e) => `x = ${L(e)}`));
const callX = (fn: Trig, arg = 'x'): string => (arg.length === 1 ? `${tex(fn)} ${arg}` : `${tex(fn)}(${arg})`);

/** From fn(x) = c to both solutions, as one would do it on the circle. */
function basicSolution(fn: Trig, k0: number): SolutionStep[] {
  const c = L(exactValue(fn, k0));
  const roots = rootsOf(fn, k0);
  if (fn !== 'tan' && k0 % RIGHT_ANGLE === 0)
    return [{
      title: 'Aflæs på enhedscirklen',
      text: roots.length === 1 ? t`$${AXIS_POINT[roots[0]!]}$ er det eneste punkt på cirklen, hvor ${COORDINATE[fn]} er $${c}$.` : t`${CAPITALISED[fn]} er ${COORDINATE[fn]}, og den er $0$ i punkterne $${AXIS_POINT[roots[0]!]}$ og $${AXIS_POINT[roots[1]!]}$.`,
      latex: xEquals(roots.map(angle)),
    }];
  const start = L(angle(k0));
  // The solutions are not numbered here, since the answers are listed in increasing order.
  const one = fn === 'tan' && k0 < 0 ? k0 + HALF_TURN : firstTurn(k0);
  const other = firstTurn(PARTNER[fn](k0));
  const second = {
    sin: { text: t`$x$ og $\pi - x$ ligger lige højt på cirklen og har samme sinus.`, latex: t`x = \pi - ${k0 < 0 ? t`\left(${start}\right)` : start} = ${L(angle(other))}` },
    cos: { text: t`$x$ og $-x$ har samme cosinus. Læg $2\pi$ til, så vinklen kommer ind i intervallet.`, latex: t`x = -${start} + 2\pi = ${L(angle(other))}` },
    tan: { text: t`Tangens har perioden $\pi$, så der er en løsning mere en halv omgang længere fremme.`, latex: t`x = ${L(angle(one))} + \pi = ${L(angle(one + HALF_TURN))}` },
  }[fn];
  return [
    k0 < 0
      ? { title: 'Den ene løsning', text: t`$${callLatex(fn, k0)} = ${c}$, men $${start}$ ligger uden for intervallet. ${fn === 'tan' ? t`Tangens har perioden $\pi$, så læg $\pi$ til.` : 'Læg en hel omgang til.'}`, latex: t`x = ${start} + ${fn === 'tan' ? t`\pi` : t`2\pi`} = ${L(angle(one))}` }
      : { title: 'Den ene løsning', text: 'Brug tabellen over eksakte værdier.', latex: t`${callLatex(fn, k0)} = ${c} \quad\Rightarrow\quad x = ${start}` },
    { title: 'Den anden løsning', ...second },
  ];
}

/** A hint that gives the reference angle, and one that gives the symmetry. */
function basicHints(fn: Trig, k0: number): RichText[] {
  const c = exactValue(fn, k0);
  if (fn !== 'tan' && k0 % RIGHT_ANGLE === 0) return [t`${CAPITALISED[fn]} er ${COORDINATE[fn]}. Tegn enhedscirklen, og find de punkter, hvor den er $${L(c)}$.`, t`Punkterne ligger på en af akserne, så vinklen er $0$ eller et helt antal kvarte omgange.`];
  const reference = Math.min(Math.abs(k0), Math.abs(HALF_TURN - k0));
  const quadrants = rootsOf(fn, k0).map((k) => QUADRANTS[quadrantOf(k)]);
  return [
    t`$${callLatex(fn, reference)} = ${L(exactValue(fn, reference))}$. ${CAPITALISED[fn]} er ${L(c).startsWith('-') ? 'negativ' : 'positiv'} i ${quadrants[0]} og ${quadrants[1]} kvadrant.`,
    { sin: t`$x$ og $\pi - x$ har samme sinus.`, cos: t`$x$ og $2\pi - x$ har samme cosinus.`, tan: t`Tangens har perioden $\pi$: $x$ og $x + \pi$ har samme tangens.` }[fn],
  ];
}

export const trigEquationGenerator: ExerciseGenerator = {
  ...exerciseType('trig-equation'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    if (difficulty === 1) return basicEquation(rng, seed);
    if (difficulty === 2) return linearEquation(rng, seed);
    return rng.weighted([[doubleAngleEquation, 4], [quadraticEquation, 4], [commonFactorEquation, 3]] as const)(rng, seed);
  },
};

const EQUATION_SKILLS = ['trig.equations', 'trig.values'];

function basicEquation(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.pick(['sin', 'cos'] as const);
  const k0 = rng.pick(rng.chance(0.2) ? AXIS_VALUES[fn] : PRINCIPAL[fn]);
  const roots = rootsOf(fn, k0);
  const answers = rootAnswers(roots.map(angle), rootMistakes(fn, k0, true));
  const c = L(exactValue(fn, k0));
  return {
    key: { generator: 'trig-equation', difficulty: 1, seed },
    prompt: equationPrompt(roots.length),
    given: `${callX(fn)} = ${c}`,
    answers,
    unordered: true,
    hints: k0 % RIGHT_ANGLE === 0 ? basicHints(fn, k0) : [t`${CAPITALISED[fn]} er ${COORDINATE[fn]}. Tegn den ${fn === 'sin' ? 'vandrette' : 'lodrette'} linje gennem $${c}$ på ${fn === 'sin' ? 'andenaksen' : 'førsteaksen'}. Den skærer enhedscirklen to steder.`, ...basicHints(fn, k0)],
    solution: [
      ...basicSolution(fn, k0),
      ...(k0 % RIGHT_ANGLE === 0
        ? []
        : [{ title: 'Kontrol', text: t`$${L(angle(roots[0]!))}$ ligger i ${QUADRANTS[quadrantOf(roots[0]!)]} kvadrant og $${L(angle(roots[1]!))}$ i ${QUADRANTS[quadrantOf(roots[1]!)]}. Begge steder er ${NAMES[fn]} ${c.startsWith('-') ? 'negativ' : 'positiv'}, og det skal den være.` }]),
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

/** a·f(x) + b = d for a value of f from the table, in one of the ways it turns up. */
function linearForm(rng: Rng, fn: Trig, c: Expr): { readonly given: string; readonly isolated: string; readonly check: string } {
  const f = callX(fn);
  const value = L(c);
  const minus = value.startsWith('-');
  /** One side of the equation, and the same with the value of f inserted. */
  const side = (a: string, b: string): string => `${a}${f} ${b}`.trim();
  const insertedSide = (a: string, b: string): string => (a ? t`${a.replace(t`\,`, '')}\cdot ${inserted(c)} ${b}` : `${value} ${b}`).trim();
  const isolate = (a: string, right: string): string => t`${a}${f} = ${right} \quad\Leftrightarrow\quad ${f} = ${value}`;
  /** a·f ∓ b = 0, where b is given without its sign. */
  const equalsZero = (a: string, b: string) => ({
    given: `${side(a, `${minus ? '+' : '-'} ${b}`)} = 0`,
    isolated: a ? isolate(a, `${minus ? '-' : ''}${b}`) : `${f} = ${value}`,
    check: `${insertedSide(a, `${minus ? '+' : '-'} ${b}`)} = 0`,
  });
  if (fn === 'tan') {
    const a = rng.int(2, 6);
    if (!value.includes('sqrt')) return equalsZero(`${a}`, `${a}`);
    if (value.includes('frac')) return equalsZero(t`\sqrt{3}\,`, '1');
    return a <= 3 ? equalsZero(`${a}`, t`${a}\sqrt{3}`) : equalsZero('', t`\sqrt{3}`);
  }
  if (value.includes('sqrt')) {
    const root = value.includes(t`\sqrt{2}`) ? t`\sqrt{2}` : t`\sqrt{3}`;
    const a = rng.pick([2, 2, 4]);
    return equalsZero(`${a}`, `${a === 2 ? '' : 2}${root}`);
  }
  const a = rng.pick([2, 2, 4, 6]);
  const right = (minus ? -a : a) / 2;
  const b = rng.nonZero(-5, 5);
  const isolated = isolate(`${a}`, `${right}`);
  if (rng.chance(0.35)) {
    // The function stands on both sides.
    const e = rng.int(2, 4);
    const [left, d] = [signed(`${b}`), b + right === 0 ? '' : signed(`${b + right}`)];
    const both = L(num((minus ? -1 : 1) * (a + e) + 2 * b, 2));
    return { given: `${side(`${a + e}`, left)} = ${side(`${e}`, d)}`, isolated, check: t`${insertedSide(`${a + e}`, left)} = ${both}, \qquad ${insertedSide(`${e}`, d)} = ${both}` };
  }
  return { given: `${side(`${a}`, signed(`${b}`))} = ${b + right}`, isolated, check: `${insertedSide(`${a}`, signed(`${b}`))} = ${b + right}` };
}

function linearEquation(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.weighted<Trig>([['sin', 2], ['cos', 2], ['tan', 3]]);
  const k0 = rng.pick(PRINCIPAL[fn]);
  const c = exactValue(fn, k0);
  const { given, isolated, check } = linearForm(rng, fn, c);
  const answers = rootAnswers(rootsOf(fn, k0).map(angle), rootMistakes(fn, k0, true));
  return {
    key: { generator: 'trig-equation', difficulty: 2, seed },
    prompt: equationPrompt(2),
    given,
    answers,
    unordered: true,
    hints: [t`Behandl $${callX(fn)}$ som én ubekendt, og isolér den først.`, t`Du skal ende med $${callX(fn)} = ${L(c)}$.`, ...basicHints(fn, k0)],
    solution: [
      { title: t`Isolér $${callX(fn)}$`, latex: isolated },
      ...basicSolution(fn, k0),
      { title: 'Kontrol', text: t`Begge vinkler giver $${callX(fn)} = ${L(c)}$. Sæt den værdi ind i den oprindelige ligning.`, latex: check },
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function doubleAngleEquation(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.pick(['sin', 'cos'] as const);
  const k0 = rng.pick(PRINCIPAL[fn]);
  const c = L(exactValue(fn, k0));
  const u = rootsOf(fn, k0);
  const later = u.map((k) => k + TURN);
  const all = [...u, ...later];
  const halved = (k: number): Expr => piTimes(k, 24);
  const answers = rootAnswers(all.map(halved), [
    ...[k0, PARTNER[fn](k0)].filter((k) => k < 0).map((k) => ({ id: 'trigOutsideInterval', expr: halved(k) })),
    ...all.map((k) => ({ id: 'trigNotHalved', expr: angle(k) })),
    ...(fn === 'sin' ? u.map((k) => ({ id: 'trigSymmetryAfterHalving', expr: halved(TURN - k) })) : []),
    ...rootsOf(fn, OPPOSITE[fn](k0)).map((k) => ({ id: L(exactValue(fn, k0)).startsWith('-') ? 'trigSignIgnored' : 'trigWrongSymmetry', expr: halved(k) })),
    ...rootsOf(fn === 'sin' ? 'cos' : 'sin', RIGHT_ANGLE - k0).map((k) => ({ id: 'trigSinCosSwap', expr: halved(k) })),
    ...all.map((k) => ({ id: 'trigDegrees', expr: num(15 * k, 2) })),
  ]);
  const uEquals = (ks: readonly number[]): string => either(ks.map((k) => `2x = ${L(angle(k))}`));
  const last = later[0]!;
  return {
    key: { generator: 'trig-equation', difficulty: 3, seed },
    prompt: equationPrompt(4),
    given: `${callX(fn, '2x')} = ${c}`,
    answers,
    unordered: true,
    hints: [t`Når $x$ løber én gang gennem $[0; 2\pi[$, løber $2x$ gennem $[0; 4\pi[$. Det er *to* omgange.`, t`Find først de to løsninger for $2x$ på første omgang: $${either(u.map((k) => `2x = ${L(angle(k))}`))}$.`, t`Læg $2\pi$ til hver af dem, *før* du dividerer med $2$.`],
    solution: [
      { title: 'Første omgang', text: t`Regn med $2x$ som ubekendt. Den løber gennem $[0; 4\pi[$.`, latex: uEquals(u) },
      { title: 'Anden omgang', text: t`Læg $2\pi$ til begge.`, latex: uEquals(later) },
      { title: 'Divider de to første med 2', latex: xEquals(all.slice(0, 2).map(halved)) },
      { title: 'Divider de to sidste med 2', latex: xEquals(all.slice(2).map(halved)) },
      { title: 'Kontrol', text: t`For $x = ${L(halved(last))}$ er $2x = ${L(angle(last))}$. Det er en hel omgang mere end $${L(angle(u[0]!))}$, og $${callLatex(fn, u[0]!)} = ${c}$.` },
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

/** The root of the table that gives ±1/2 and ±1. */
const PRINCIPAL_OF = { sin: { '1/2': 2, '-1/2': -2, '1': 6, '-1': -6 }, cos: { '1/2': 4, '-1/2': 8, '1': 0, '-1': 12 } } as const;

function quadraticEquation(rng: Rng, seed: number): ExerciseInstance {
  const fn = rng.pick(['sin', 'cos'] as const);
  const f = callX(fn);
  const at = PRINCIPAL_OF[fn];
  if (rng.chance(0.3)) return squareEquation(rng, seed, fn);
  // (2s − p)(s − q) = 0, where |q| = 2 gives no angle.
  const p = rng.pick([1, -1] as const);
  const q = rng.pick([1, -1, 2, -2] as const);
  const [b, c] = [-(2 * q + p), p * q];
  const root = Math.abs(2 * q - p);
  const first = at[p === 1 ? '1/2' : '-1/2'];
  const second = Math.abs(q) === 1 ? at[q === 1 ? '1' : '-1'] : null;
  const roots = inOrder([...rootsOf(fn, first), ...(second === null ? [] : rootsOf(fn, second))]);
  const answers = rootAnswers(roots.map(angle), [
    { id: 'trigStoppedAtValue', expr: num(p, 2) },
    { id: 'trigStoppedAtValue', expr: num(q) },
    ...rootMistakes(fn, first),
    ...(second === null ? [] : rootMistakes(fn, second)),
  ]);
  const term = (n: number, x: string): string => `${n < 0 ? '-' : '+'} ${Math.abs(n) === 1 && x ? '' : Math.abs(n)}${x}`;
  const half = L(num(p, 2));
  return {
    key: { generator: 'trig-equation', difficulty: 3, seed },
    prompt: equationPrompt(roots.length),
    given: `2\\${fn}^2 x ${term(b, f)} ${term(c, '')} = 0`,
    answers,
    unordered: true,
    hints: [
      t`Ligningen er en andengradsligning, når du kalder $${f}$ for $s$.`,
      t`Løs $2s^2 ${term(b, 's')} ${term(c, '')} = 0$. Diskriminanten er $${root * root}$.`,
      t`$s = ${half}$ eller $s = ${q}$. ${second === null ? t`Kan $${f}$ være $${q}$?` : 'Løs de to ligninger hver for sig på enhedscirklen.'}`,
    ],
    solution: [
      { title: t`Sæt $s = ${f}$`, latex: `2s^2 ${term(b, 's')} ${term(c, '')} = 0` },
      { title: 'Løs andengradsligningen', latex: t`D = ${P(num(b))}^2 - 4\cdot 2\cdot ${P(num(c))} = ${root * root}, \qquad s = \frac{${-b} \pm ${root}}{4} \quad\Leftrightarrow\quad ${either([`s = ${half}`, `s = ${q}`])}` },
      { title: t`Løs $${f} = ${half}$`, text: referenceText(fn, first), latex: xEquals(rootsOf(fn, first).map(angle)) },
      second === null
        ? { title: t`$${f} = ${q}$ har ingen løsninger`, text: t`Sinus og cosinus ligger altid mellem $-1$ og $1$. Der er derfor kun de to løsninger ovenfor.` }
        : { title: t`Løs $${f} = ${q}$`, text: t`Det sker kun i punktet $${AXIS_POINT[firstTurn(second)]}$.`, latex: xEquals(rootsOf(fn, second).map(angle)) },
      {
        title: 'Kontrol',
        text: t`Sæt $${f} = ${half}$ ind i den oprindelige ligning.`,
        latex: t`2\cdot\left(${half}\right)^2 ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : t`${Math.abs(b)}\cdot `}${inserted(num(p, 2))} ${term(c, '')} = \frac{1}{2} ${signed(L(num(b * p, 2)))} ${term(c, '')} = 0`,
      },
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

/** Where the two solutions come from: the angle in the table, and the quadrants with the right sign. */
const referenceText = (fn: 'sin' | 'cos', k0: number): RichText => basicHints(fn, k0)[0]!;

/** a·sin²x = b, where both signs of the square root count. */
function squareEquation(rng: Rng, seed: number, fn: 'sin' | 'cos'): ExerciseInstance {
  const f = callX(fn);
  const [a, b, k0] = rng.pick<readonly [number, number, number]>(fn === 'sin' ? [[4, 1, 2], [2, 1, 3], [4, 3, 4]] : [[4, 1, 4], [2, 1, 3], [4, 3, 2]]);
  const positive = rootsOf(fn, k0);
  const negative = rootsOf(fn, OPPOSITE[fn](k0));
  const c = exactValue(fn, k0);
  const roots = inOrder([...positive, ...negative]);
  const answers = rootAnswers(roots.map(angle), [
    { id: 'trigStoppedAtValue', expr: c },
    { id: 'trigStoppedAtValue', expr: simplify(neg(c)) },
    ...rootsOf(fn === 'sin' ? 'cos' : 'sin', RIGHT_ANGLE - k0).map((k) => ({ id: 'trigSinCosSwap', expr: angle(k) })),
    ...roots.map((k) => ({ id: 'trigDegrees', expr: num(15 * k) })),
    { id: 'trigOutsideInterval', expr: angle(-k0) },
  ]);
  return {
    key: { generator: 'trig-equation', difficulty: 3, seed },
    prompt: equationPrompt(4),
    given: rng.chance(0.5) ? `${a}\\${fn}^2 x = ${b}` : `${a}\\${fn}^2 x - ${b} = 0`,
    answers,
    unordered: true,
    hints: [t`Isolér $${tex(fn)}^2 x$, og tag kvadratroden. Husk begge fortegn.`, t`$${tex(fn)}^2 x = \frac{${b}}{${a}}$, så $${f} = \pm ${L(c)}$.`, t`De to fortegn giver to løsninger hver, én i hver kvadrant.`],
    solution: [
      { title: 'Isolér, og tag kvadratroden', text: 'Både den positive og den negative rod giver løsninger.', latex: t`${tex(fn)}^2 x = \frac{${b}}{${a}} \quad\Leftrightarrow\quad ${f} = \pm ${L(c)}` },
      { title: t`Løs $${f} = ${L(c)}$`, text: referenceText(fn, k0), latex: xEquals(positive.map(angle)) },
      { title: t`Løs $${f} = ${L(simplify(neg(c)))}$`, text: referenceText(fn, OPPOSITE[fn](k0)), latex: xEquals(negative.map(angle)) },
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function commonFactorEquation(rng: Rng, seed: number): ExerciseInstance {
  // 2 sin x cos x = m·(common factor), so the other function is m/2.
  const common = rng.pick(['sin', 'cos'] as const);
  const other = common === 'sin' ? 'cos' : 'sin';
  const k0 = rng.pick(PRINCIPAL[other]);
  const c = exactValue(other, k0);
  const m = simplify(mul(num(2), c));
  const zero = common === 'sin' ? 0 : RIGHT_ANGLE;
  const roots = inOrder([...rootsOf(common, zero), ...rootsOf(other, k0)]);
  const answers = rootAnswers(roots.map(angle), [...rootMistakes(other, k0), ...rootMistakes(common, zero)]);
  const asDouble = rng.chance(0.4);
  const [f, g] = [callX(common), callX(other)];
  const right = `${factor(m)}${L(m).includes('sqrt') ? t`\,` : ''}${f}`;
  const parenthesis = t`2${g} ${signed(L(simplify(neg(m))))}`;
  // The check inserts a root of the second factor, where both sides are different from 0.
  const tried = rootsOf(other, k0)[0]!;
  const [s, r] = [exactValue('sin', tried), exactValue('cos', tried)];
  const side = L(simplify(mul(num(2), s, r)));
  return {
    key: { generator: 'trig-equation', difficulty: 3, seed },
    prompt: equationPrompt(4),
    given: `${asDouble ? t`\sin(2x)` : t`2\sin x\cos x`} = ${right}`,
    answers,
    unordered: true,
    hints: [
      ...(asDouble ? [t`Skriv venstresiden om med $\sin(2x) = 2\sin x\cos x$.`] : []),
      t`$${f}$ står på begge sider. Saml leddene på venstre side, og sæt $${f}$ uden for parentes i stedet for at dividere.`,
      t`$${f}\left(${parenthesis}\right) = 0$. Et produkt er $0$, når en af faktorerne er $0$.`,
      t`Løs $${f} = 0$ og $${g} = ${L(c)}$ hver for sig.`,
    ],
    solution: [
      ...(asDouble ? [{ title: 'Brug formlen for den dobbelte vinkel', latex: t`\sin(2x) = 2\sin x\cos x \quad\Rightarrow\quad 2\sin x\cos x = ${right}` }] : []),
      { title: t`Sæt $${f}$ uden for parentes`, text: t`Divider ikke med $${f}$. Den kan være $0$, og så forsvinder to af løsningerne.`, latex: t`${f}\left(${parenthesis}\right) = 0` },
      { title: t`Løs $${f} = 0$`, latex: xEquals(rootsOf(common, zero).map(angle)) },
      { title: t`Løs $${g} = ${L(c)}$`, text: referenceText(other, k0), latex: xEquals(rootsOf(other, k0).map(angle)) },
      {
        title: 'Kontrol',
        text: t`For $x = ${L(angle(tried))}$ er de to sider ens.`,
        latex: t`2\sin x\cos x = 2\cdot ${inserted(s)}\cdot ${inserted(r)} = ${side}, \qquad ${right} = ${side}`,
      },
    ],
    skills: EQUATION_SKILLS,
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

// ---------- Harmonic oscillations ----------

/** ωt with the time variable: 3t, 2πt or (π/6)t. The engine would print the last one as 1/6·π·t. */
const omegaT = (omega: Expr): string => `${factor(omega)} t`.trim();

/** The angle ωt + φ. */
const phaseAngle = (omega: Expr, phase: Expr): string => (L(phase) === '0' ? omegaT(omega) : `${omegaT(omega)} ${signed(L(phase))}`);

interface Wave {
  readonly a: number;
  readonly fn: 'sin' | 'cos';
  readonly omega: Expr;
  readonly phase: Expr;
  readonly k: number;
}

function waveLatex({ a, fn, omega, phase, k }: Wave, constantFirst = false): string {
  const body = `${Math.abs(a) === 1 ? '' : Math.abs(a)}\\${fn}${brackets(phaseAngle(omega, phase))}`;
  if (constantFirst && k !== 0) return `${k} ${a < 0 ? '-' : '+'} ${body}`;
  return `${a < 0 ? '-' : ''}${body}${k === 0 ? '' : ` ${signed(`${k}`)}`}`;
}

export const harmonicOscillationGenerator: ExerciseGenerator = {
  ...exerciseType('harmonic-oscillation'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    if (difficulty === 1) return amplitudeAndPeriod(rng, seed);
    if (difficulty === 2) return rng.chance(0.6) ? firstMaximum(rng, seed) : displacement(rng, seed);
    return difficulty === 3 ? fromMeasurements(rng, seed) : sineAndCosine(rng, seed);
  },
};

const PHASES = [2, 3, 4, -2, -3, -4, -6];
const WHOLE = [2, 3, 4, 5, 6, 8, 10].map((n) => num(n));
const PI_MULTIPLES = [piTimes(1, 2), piTimes(1, 3), piTimes(1, 4), piTimes(1, 5), piTimes(1, 6), piTimes(2, 3), piTimes(4), piTimes(10), piTimes(20), piTimes(50), piTimes(100)];

function amplitudeAndPeriod(rng: Rng, seed: number): ExerciseInstance {
  const omega = rng.pick(rng.chance(0.5) ? WHOLE : PI_MULTIPLES);
  const wave: Wave = {
    a: rng.int(2, 9) * (rng.chance(0.3) ? -1 : 1),
    fn: rng.pick(['sin', 'cos'] as const),
    omega,
    phase: rng.chance(0.6) ? angle(rng.pick(PHASES)) : num(0),
    k: rng.chance(0.7) ? rng.nonZero(-6, 9) : 0,
  };
  const { a, k, fn } = wave;
  const size = Math.abs(a);
  const period = simplify(div(piTimes(2), omega));
  const given = waveLatex(wave, k > 0 && rng.chance(0.35));
  const answers = [
    ...buildAnswers(
      [{ kind: 'number', form: 'fraction', label: 'A =', name: 'Amplituden A', expected: num(size) }],
      [
        { id: 'trigAmplitudeSign', expr: num(-size) },
        { id: 'trigAmplitudeMax', expr: num(size + k) },
        { id: 'trigAmplitudeNotHalved', expr: num(2 * size) },
      ],
    ),
    ...buildAnswers(
      [{ ...exactValueOf(period), label: 'T =', name: 'Perioden T', expected: period }],
      [
        { id: 'trigPeriodIsOmega', expr: omega },
        { id: 'trigFrequency', expr: simplify(pow(period, num(-1))) },
        { id: 'trigHalfPeriod', expr: simplify(mul(num(1, 2), period)) },
      ],
    ),
  ];
  const w = L(omega);
  // A fraction in the denominator is written as multiplication by its reciprocal.
  const quotient = w.includes('frac') ? t`2\pi\cdot ${L(simplify(pow(omega, num(-1))))}` : t`\frac{2\pi}{${w}}`;
  return {
    key: { generator: 'harmonic-oscillation', difficulty: 1, seed },
    prompt: t`Bestem svingningens amplitude $A$ og periode $T$. Skriv perioden eksakt.`,
    given: `f(t) = ${given}`,
    answers,
    hints: [
      t`Sammenlign med $A\sin(\omega t + \varphi) + k$. Hvilket tal styrer højden, og hvilket styrer farten?`,
      t`Sinus og cosinus svinger mellem $-1$ og $1$. Hvor langt fra midten når $f$ altså?`,
      t`Én svingning er færdig, når $${omegaT(omega)}$ er vokset med $2\pi$. Løs $${w}\,T = 2\pi$.`,
    ],
    solution: [
      {
        title: 'Amplituden',
        text: t`$${tex(fn)}$ svinger mellem $-1$ og $1$, så udsvinget til hver side er størrelsen af faktoren foran.${a < 0 ? ' Minusset vender svingningen, men gør den ikke mindre.' : ''}${k === 0 ? '' : t` Tallet $${k}$ flytter kun midterlinjen.`}`,
        latex: `A = ${a < 0 ? `|${a}| = ` : ''}${size}`,
      },
      { title: 'Perioden', text: t`${L(wave.phase) === '0' ? '' : 'Fasen flytter grafen, men ændrer ikke perioden. '}En svingning er færdig, når $${omegaT(omega)}$ er vokset med $2\pi$.`, latex: t`${w}\,T = 2\pi \quad\Leftrightarrow\quad T = ${quotient}${quotient === L(period) ? '' : ` = ${L(period)}`}` },
      { title: 'Kontrol', text: t`$f$ svinger mellem $${k - size}$ og $${k + size}$, og den halve forskel er $${size}$. På tiden $T$ vokser vinklen med $${w}\cdot ${L(period)} = 2\pi$, som er en hel omgang.` },
    ],
    skills: ['trig.oscillation'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

const PHASED_OMEGA = [num(2), num(3), num(4), num(5), num(6), piTimes(1, 2), piTimes(1, 3), piTimes(1, 4), piTimes(1, 6), piTimes(2), piTimes(4)];

function firstMaximum(rng: Rng, seed: number): ExerciseInstance {
  const omega = rng.pick(PHASED_OMEGA);
  const fn = rng.pick(['sin', 'cos'] as const);
  // The peak lies at the angle π/2 for sine and 0 for cosine.
  const peak = fn === 'sin' ? RIGHT_ANGLE : 0;
  const p = rng.pick([2, 3, 4, 8, 9, 10, -2, -3, -4, -6]);
  const wave: Wave = { a: rng.int(2, 9), fn, omega, phase: angle(p), k: rng.chance(0.5) ? rng.nonZero(-4, 9) : 0 };
  const late = p > peak;
  const target = late ? peak + TURN : peak;
  const time = (k: number): Expr => simplify(div(angle(k), omega));
  const expected = time(target - p);
  const answers = buildAnswers(
    [{ ...exactValueOf(expected), label: 't =', name: 'Tidspunktet t', expected }],
    [
      { id: 'trigPeakSwap', expr: time((fn === 'sin' ? 0 : RIGHT_ANGLE) - p) },
      ...(late ? [{ id: 'trigNegativeTime', expr: time(peak - p) }] : []),
      ...(peak === 0 ? [{ id: 'trigPhaseIgnored', expr: num(0) }] : []),
      { id: 'trigPhaseIgnored', expr: time(peak === 0 ? TURN : peak) },
      { id: 'trigOmegaLeft', expr: angle(target - p) },
      ...(late ? [{ id: 'trigOmegaLeft', expr: angle(peak - p) }] : []),
      { id: 'trigShiftSign', expr: time(peak + p) },
    ],
  );
  const inner = phaseAngle(omega, wave.phase);
  const goal = L(angle(target));
  const peakLatex = peak === 0 ? '0' : t`\frac{\pi}{2}`;
  return {
    key: { generator: 'harmonic-oscillation', difficulty: 2, seed },
    prompt: t`Bestem det første tidspunkt $t \ge 0$, hvor $f$ har sin største værdi. Skriv det eksakt.`,
    given: `f(t) = ${waveLatex(wave)}`,
    answers,
    hints: [
      t`$f$ er størst, når $${tex(fn)}$ er $1$. For hvilke vinkler sker det?`,
      t`Sæt hele vinklen $${inner}$ lig med $${peakLatex}$, og løs for $t$.`,
      late ? t`Den løsning er negativ. Brug i stedet den næste top, hvor vinklen er $${goal}$.` : t`$${omegaT(omega)} = ${peak === 0 ? '' : t`\frac{\pi}{2} `}${signed(L(angle(-p)))}$.`.replace('= +', '='),
    ],
    solution: [
      { title: 'Hvornår er svingningen på sit højeste?', text: t`$${tex(fn)}$ er $1$, når vinklen er $${peakLatex}$, og derefter for hver hele omgang. Her er $p$ et helt tal.`, latex: t`${inner} = ${peak === 0 ? '' : t`\frac{\pi}{2} + `}2\pi p` },
      late
        ? { title: 'Vælg den rigtige top', text: t`For $p = 0$ bliver $t = ${L(time(peak - p))}$, som er negativ. Den første top med $t \ge 0$ har $p = 1$.`, latex: t`${inner} = ${goal} \quad\Leftrightarrow\quad ${omegaT(omega)} = ${L(angle(target - p))}` }
        : { title: 'Vælg den rigtige top', text: t`$p = 0$ giver den første top med $t \ge 0$.`, latex: t`${inner} = ${goal} \quad\Leftrightarrow\quad ${omegaT(omega)} = ${L(angle(target - p))}` },
      { title: t`Divider med $${L(omega)}$`, latex: `t = ${L(expected)}` },
      { title: 'Kontrol', text: t`Dér er $f = ${wave.a}\cdot 1${wave.k === 0 ? '' : ` ${signed(`${wave.k}`)}`} = ${wave.a + wave.k}$, som er den største værdi, $f$ kan have.` },
    ],
    skills: ['trig.oscillation'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function displacement(rng: Rng, seed: number): ExerciseInstance {
  const omega = rng.pick(PHASED_OMEGA);
  const p = rng.pick([2, 3, 4, 6, -2, -3, -4, -6]);
  const wave: Wave = { a: rng.int(2, 9), fn: 'sin', omega, phase: angle(p), k: 0 };
  const expected = simplify(div(angle(-p), omega));
  const answers = buildAnswers(
    [{ ...exactValueOf(expected), label: 'c =', name: 'Forskydningen c', expected }],
    [
      { id: 'trigShiftSign', expr: simplify(neg(expected)) },
      { id: 'trigShiftIsPhase', expr: angle(p) },
      { id: 'trigShiftIsPhase', expr: angle(-p) },
    ],
  );
  const base = waveLatex({ ...wave, phase: num(0) });
  const inner = phaseAngle(omega, wave.phase);
  return {
    key: { generator: 'harmonic-oscillation', difficulty: 2, seed },
    prompt: t`Grafen for $f$ er grafen for $${base}$ forskudt vandret. Bestem forskydningen $c$, regnet positiv mod højre. Giv det svar, der ligger tættest på $0$, og skriv det eksakt.`,
    given: `f(t) = ${waveLatex(wave)}`,
    answers,
    hints: [
      t`En forskydning på $c$ mod højre betyder, at $t$ erstattes af $t - c$.`,
      t`Skriv vinklen som $${L(omega)}\,(t - c)$. Hvad skal der stå i parentesen?`,
      t`Når du ganger ud, skal $-${L(omega)}\,c$ blive til $${L(angle(p))}$.`,
    ],
    solution: [
      { title: t`Sæt $${L(omega)}$ uden for parentes`, text: t`Fasen skal divideres med $${L(omega)}$, når faktoren sættes udenfor.`, latex: t`${inner} = ${L(omega)}\left(t ${signed(L(simplify(neg(expected))))}\right)` },
      { title: t`Sammenlign med $t - c$`, text: `Grafen er flyttet mod ${p > 0 ? 'venstre' : 'højre'}.`, latex: `c = ${L(expected)}` },
      { title: 'Kontrol', text: t`I $t = ${L(expected)}$ er vinklen $0$, og $f$ er på vej op gennem $0$. Det samme gælder $${base}$ i $t = 0$.` },
    ],
    skills: ['trig.oscillation'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

interface Situation {
  readonly text: (high: string, low: string, time: string) => RichText;
  readonly unit: string;
  /** Largest and smallest value. */
  readonly ranges: ReadonlyArray<readonly [number, number]>;
  /** The time in the text, as a fraction n/d of `timeUnit`. */
  readonly times: ReadonlyArray<readonly [number, number]>;
  readonly timeUnit: string;
  /** Written after the number instead of the word. */
  readonly timeSymbol?: string;
  /** Whether that time is a whole period, or only from the largest to the smallest value. */
  readonly whole: boolean;
}

const SITUATIONS: readonly Situation[] = [
  {
    text: (high, low, time) => t`Vanddybden i en havn svinger omtrent harmonisk med tidevandet. Den er størst, ${high}, og ${time} senere er den mindst, ${low}.`,
    unit: t`\mathrm{cm}`,
    ranges: [[530, 380], [420, 260], [610, 450], [380, 320], [290, 110], [500, 340], [470, 350], [450, 290]],
    times: [[6, 1]],
    timeUnit: 'timer',
    whole: false,
  },
  {
    text: (high, low, time) => t`Temperaturen i løbet af et døgn svinger omtrent harmonisk. Den er højest, ${high}, og ${time} senere er den lavest, ${low}.`,
    unit: t`°\mathrm{C}`,
    ranges: [[21, 9], [16, 6], [27, 13], [7, -3], [2, -8], [19, 7], [24, 10], [13, 1], [5, -1]],
    times: [[12, 1]],
    timeUnit: 'timer',
    whole: false,
  },
  {
    text: (high, low, time) => t`En gondol i et pariserhjul er højst ${high} og lavest ${low} over jorden. Hjulet drejer med konstant fart, og en omgang tager ${time}.`,
    unit: t`\mathrm{m}`,
    ranges: [[52, 4], [42, 2], [60, 4], [35, 3], [28, 2]],
    times: [[4, 1], [5, 1], [6, 1], [8, 1]],
    timeUnit: 'minutter',
    whole: true,
  },
  {
    text: (high, low, time) => t`Et lod i en fjeder svinger op og ned. Det er højst ${high} og lavest ${low} over bordet, og der går ${time} fra det højeste til det laveste punkt.`,
    unit: t`\mathrm{cm}`,
    ranges: [[34, 20], [45, 25], [28, 12], [40, 30]],
    times: [[1, 5], [1, 4], [2, 5], [1, 2]],
    timeUnit: 'sekunder',
    timeSymbol: 's',
    whole: false,
  },
  {
    text: (high, low, time) => t`Et stempel går op og ned i en cylinder, omtrent harmonisk. Afstanden til cylinderens top er højst ${high} og mindst ${low}, og motoren er ${time} om en omdrejning.`,
    unit: t`\mathrm{mm}`,
    ranges: [[95, 5], [84, 4], [110, 10], [92, 8]],
    times: [[1, 50], [1, 25], [1, 20], [1, 10]],
    timeUnit: 'sekunder',
    timeSymbol: 's',
    whole: true,
  },
  {
    text: (high, low, time) => t`En termostat får temperaturen i en ovn til at svinge omtrent harmonisk mellem ${low} og ${high}. Der går ${time} fra den højeste temperatur til den laveste.`,
    unit: t`°\mathrm{C}`,
    ranges: [[188, 172], [206, 194], [225, 215], [158, 142]],
    times: [[4, 1], [5, 1], [6, 1], [10, 1]],
    timeUnit: 'minutter',
    whole: false,
  },
  {
    text: (high, low, time) => t`En sensor giver et signal, der svinger harmonisk mellem ${low} og ${high}. Der går ${time} fra et maksimum til det næste.`,
    unit: t`\mathrm{V}`,
    ranges: [[5, 1], [9, 1], [10, 2], [8, 2]],
    times: [[10, 1], [20, 1], [40, 1], [50, 1]],
    timeUnit: 'millisekunder',
    timeSymbol: 'ms',
    whole: true,
  },
];

function fromMeasurements(rng: Rng, seed: number): ExerciseInstance {
  const c = rng.pick(SITUATIONS);
  const [high, low] = rng.pick(c.ranges);
  const [n, d] = rng.pick(c.times);
  const quantity = (x: number): string => t`$${x}\,${c.unit}$`;
  const time = d === 1 ? `${n}` : String(n / d).replace('.', '{,}');
  const amplitude = (high - low) / 2;
  const middle = (high + low) / 2;
  // T is n/d or 2n/d, and ω = 2π/T.
  const omega = piTimes((c.whole ? 2 : 1) * d, n);
  const period = num((c.whole ? 1 : 2) * n, d);
  const periodLatex = d === 1 ? L(period) : String(((c.whole ? 1 : 2) * n) / d).replace('.', '{,}');
  const answers = [
    ...buildAnswers(
      [{ kind: 'number', form: 'fraction', label: 'A =', name: 'Amplituden A', expected: num(amplitude) }],
      [
        { id: 'trigAmplitudeNotHalved', expr: num(high - low) },
        { id: 'trigAmplitudeMax', expr: num(high) },
      ],
    ),
    ...buildAnswers(
      [{ kind: 'number', form: 'fraction', label: 'k =', name: 'Midterlinjen k', expected: num(middle) }],
      [
        { id: 'trigMidline', expr: num(amplitude) },
        { id: 'trigMidline', expr: num(low) },
        { id: 'trigMidline', expr: num(high) },
        { id: 'trigMidline', expr: num(high + low) },
      ],
    ),
    ...buildAnswers(
      [{ ...EXACT_FRACTION, label: t`\omega =`, name: 'Vinkelfrekvensen omega', expected: omega }],
      [
        { id: 'trigHalfPeriod', expr: simplify(mul(num(c.whole ? 1 : 2, c.whole ? 2 : 1), omega)) },
        { id: 'trigPeriodIsOmega', expr: period },
        { id: 'trigFrequency', expr: simplify(pow(period, num(-1))) },
      ],
    ),
  ];
  return {
    key: { generator: 'harmonic-oscillation', difficulty: 3, seed },
    prompt: t`${c.text(quantity(high), quantity(low), c.timeSymbol ? t`$${time}\,\mathrm{${c.timeSymbol}}$` : t`$${time}$ ${c.timeUnit}`)} Modellen er $y(t)$ nedenfor med $A > 0$ og $\omega > 0$, hvor $t$ er tiden i ${c.timeUnit}. Bestem $A$, $k$ og $\omega$. Skriv $\omega$ eksakt med $\pi$.`,
    given: t`y(t) = A\sin(\omega t + \varphi) + k`,
    answers,
    hints: [
      t`Sinus svinger mellem $-1$ og $1$. Den største værdi er derfor $k + A$, og den mindste er $k - A$.`,
      t`$A$ er den halve forskel mellem de to værdier, og $k$ er deres gennemsnit.`,
      c.whole ? t`Tiden i teksten er en hel periode $T$, og $\omega T = 2\pi$.` : t`Fra den største til den mindste værdi går der en *halv* periode, så $T = 2\cdot ${time}$. Brug, at $\omega T = 2\pi$.`,
    ],
    solution: [
      { title: 'Amplituden er den halve forskel', latex: t`A = \frac{${high} - ${P(num(low))}}{2} = ${amplitude}` },
      { title: 'Midterlinjen er gennemsnittet', latex: t`k = \frac{${high} + ${P(num(low))}}{2} = ${middle}` },
      c.whole
        ? { title: 'Perioden', text: t`Tiden i teksten er en hel svingning.`, latex: `T = ${periodLatex}` }
        : { title: 'Perioden', text: t`Tiden i teksten er en halv svingning.`, latex: t`T = 2\cdot ${time} = ${periodLatex}` },
      { title: 'Vinkelfrekvensen', latex: t`\omega = \frac{2\pi}{T} = ${periodLatex === '1' ? '' : t`\frac{2\pi}{${periodLatex}} = `}${L(omega)}` },
      { title: 'Kontrol', text: t`$k + A = ${middle + amplitude}$ og $k - A = ${middle - amplitude}$, som teksten siger.` },
    ],
    skills: ['trig.oscillation'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}

function sineAndCosine(rng: Rng, seed: number): ExerciseInstance {
  // a·cos(ωt) + b·sin(ωt) = A·sin(ωt + φ) with a = A·sin φ and b = A·cos φ.
  const p = rng.pick([2, 3, 4, 8, 9, 10, -2, -3, -4, -8, -9, -10]);
  const m = rng.int(1, 4);
  const amplitude = simplify(p % 3 === 0 ? mul(num(m), sqrt(num(2))) : num(2 * m));
  const a = simplify(mul(amplitude, exactValue('sin', p)));
  const b = simplify(mul(amplitude, exactValue('cos', p)));
  const omega = rng.pick([num(2), num(3), num(4), num(5), PI, piTimes(2)]);
  const wt = omegaT(omega);
  const phi = angle(p);
  const wrapped = (k: number): number => { const r = firstTurn(k); return r > HALF_TURN ? r - TURN : r; };
  const absolute = (e: Expr): Expr => (L(e).startsWith('-') ? simplify(neg(e)) : e);
  const answers = [
    ...buildAnswers(
      [{ ...EXACT_ROOT, label: 'A =', name: 'Amplituden A', expected: amplitude }],
      [
        { id: 'trigAmplitudeSum', expr: simplify(add(absolute(a), absolute(b))) },
        { id: 'trigAmplitudeSum', expr: simplify(add(a, b)) },
        { id: 'trigNoRoot', expr: simplify(pow(amplitude, num(2))) },
      ],
    ),
    ...buildAnswers(
      [{ ...EXACT_FRACTION, label: t`\varphi =`, name: 'Fasen phi', expected: phi }],
      [
        { id: 'trigPhaseInterval', expr: angle(p < 0 ? p + TURN : p - TURN) },
        { id: 'trigPhaseQuadrant', expr: angle(wrapped(p + HALF_TURN)) },
        { id: 'trigPhaseSwap', expr: angle(wrapped(RIGHT_ANGLE - p)) },
        { id: 'trigPhaseSign', expr: angle(-p) },
        { id: 'trigPhaseSign', expr: angle(wrapped(HALF_TURN - p)) },
        { id: 'trigDegrees', expr: num(15 * p) },
      ],
    ),
  ];
  const square = (e: Expr): string => t`${L(e).startsWith('-') || L(e).includes('sqrt') ? t`\left(${L(e)}\right)` : L(e)}^2`;
  const given = `${factor(a)}\\cos(${wt}) ${L(b).startsWith('-') ? '-' : '+'} ${factor(absolute(b))}\\sin(${wt})`;
  const [sine, cosine] = [exactValue('sin', p), exactValue('cos', p)];
  const isNegative = (e: Expr): boolean => L(e).startsWith('-');
  const signs = isNegative(a) === isNegative(b)
    ? t`Både $\sin\varphi$ og $\cos\varphi$ er ${isNegative(a) ? 'negative' : 'positive'}`
    : t`$\sin\varphi$ er ${isNegative(a) ? 'negativ' : 'positiv'}, og $\cos\varphi$ er ${isNegative(b) ? 'negativ' : 'positiv'}`;
  const quadrant = QUADRANTS[quadrantOf(p)];
  return {
    key: { generator: 'harmonic-oscillation', difficulty: 4, seed },
    prompt: t`Skriv $f$ som én svingning $f(t) = A\sin(${wt} + \varphi)$ med $A > 0$ og $-\pi < \varphi \le \pi$. Bestem $A$ og $\varphi$ eksakt.`,
    given: `f(t) = ${given}`,
    answers,
    hints: [
      t`Udvid højresiden med additionsformlen: $\sin(${wt} + \varphi) = \sin(${wt})\cos\varphi + \cos(${wt})\sin\varphi$.`,
      t`Sammenlign tallene foran $\cos(${wt})$ og $\sin(${wt})$: $A\sin\varphi = ${L(a)}$ og $A\cos\varphi = ${L(b)}$.`,
      t`Kvadrér og læg sammen: $A^2 = ${L(simplify(pow(amplitude, num(2))))}$. Fortegnene viser, at $\varphi$ ligger i ${quadrant} kvadrant.`,
    ],
    solution: [
      { title: 'Udvid med additionsformlen', latex: t`A\sin(${wt} + \varphi) = A\sin\varphi\,\cos(${wt}) + A\cos\varphi\,\sin(${wt})` },
      { title: 'Sammenlign leddene', latex: t`A\sin\varphi = ${L(a)}, \qquad A\cos\varphi = ${L(b)}` },
      { title: 'Amplituden', text: t`Kvadrér de to ligninger, og læg dem sammen. $\sin^2\varphi + \cos^2\varphi = 1$ giver så $A^2$.`, latex: t`A = \sqrt{${square(a)} + ${square(b)}} = \sqrt{${L(simplify(pow(amplitude, num(2))))}} = ${L(amplitude)}`.replace(/ = (\\sqrt\{\d+\}) = \1$/, ' = $1') },
      { title: 'Fasen', text: t`Divider med $A$. ${signs}, så $\varphi$ ligger i ${quadrant} kvadrant.`, latex: t`\sin\varphi = ${L(sine)}, \quad \cos\varphi = ${L(cosine)} \quad\Rightarrow\quad \varphi = ${L(phi)}` },
      { title: 'Kontrol', text: t`I $t = 0$ er $f(0) = ${L(a)}$, og svingningen giver $${L(amplitude)}\sin${brackets(L(phi))} = ${L(amplitude)}\cdot ${inserted(sine)} = ${L(a)}$.` },
    ],
    skills: ['trig.oscillation', 'trig.values'],
    mistakeExplanations: explanations(answers, TRIG_MISTAKES),
  };
}
