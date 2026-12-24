/** Which kind of answer a question calls for, and what a calculation entitles you to say. */
import { createRng } from '@/engine/generation/random.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, ExerciseGenerator, RichText, SolutionStep } from '@/engine/generation/types.ts';
import { buildChoice, explanations } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const KIND_MISTAKES: Readonly<Record<string, RichText>> = {
  kindNoFormula: t`Der er intet eksakt udtryk at skrive op eller runde af, for løsningen kan ikke skrives med de sædvanlige funktioner. Den må tilnærmes med en numerisk metode.`,
  kindNeedless: t`Der findes et eksakt udtryk for svaret. En numerisk metode ville kun tilføje en fejl.`,
  kindUnusable: t`Udtrykket er rigtigt, men et tal med $\ln$, $\pi$ eller en rod kan ikke måles op eller aflæses på et ur. Regn eksakt, og rund af til sidst.`,
  kindRoundedTooEarly: t`Her går noget tabt ved at runde af. En afrundet mellemregning giver en fejl, der følger med resten af vejen, og en formel kan slet ikke rundes af.`,
  kindExactClaim: t`Et tal med endeligt mange decimaler fra en numerisk metode er en tilnærmelse, også når decimalerne er holdt op med at ændre sig.`,
  kindOnlySolution: t`Beregningen fandt én løsning. Den siger intet om, hvor mange der er.`,
  kindDecimalsWritten: t`Antallet af decimaler på skærmen siger ikke noget om fejlen. Se på, hvor meget resultatet ændrer sig, når skridtlængden halveres.`,
  kindBetween: t`Fejlen har samme fortegn ved begge skridtlængder. Tallene nærmer sig den rigtige værdi fra samme side, så den ligger ikke mellem dem.`,
  kindSamplesProve: t`Endeligt mange stikprøver kan ikke bevise noget for uendeligt mange værdier af $x$.`,
  kindInsertionWeak: t`Når de to sider er det samme udtryk, er der ingen fejl. Funktionen opfylder ligningen eksakt.`,
  kindBoundIsError: t`En øvre grænse er ikke selve fejlen. Fejlen kan være meget mindre, og grænsen siger ikke, om tilnærmelsen er for stor eller for lille.`,
  kindTooManyDecimals: t`Rund begge ender af intervallet af. Med så mange decimaler giver de ikke det samme tal, så den sidste decimal er usikker.`,
  kindTooFewDecimals: t`Alle de decimaler er sikre, men du kan skrive flere endnu.`,
};

/** A number in running text, and the same number in LaTeX. */
const comma = (x: number, digits: number): string => x.toFixed(digits).replace('-', '−').replace('.', ',');
const D = (x: number, digits: number): string => x.toFixed(digits).replace('.', '{,}');
/** A short decimal such as 0.05, as written. */
const short = (x: number): string => String(x).replace('.', '{,}');

interface Draft {
  readonly prompt: RichText;
  readonly given?: string;
  readonly answers: ExerciseAnswer[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
}

// ---------- Level 1: the kind of answer ----------

type Kind = 'exact' | 'rounded' | 'numerical';

interface Situation {
  readonly text: RichText;
  readonly given?: string;
  readonly kind: Kind;
  /** The last hint: what to try before deciding. */
  readonly nudge: RichText;
  readonly why: RichText;
  /** The answer in the form the question calls for. */
  readonly result: string;
}

function exactSituation(rng: Rng): Situation {
  return rng.pick<() => Situation>([
    () => {
      const a = rng.pick([2, 3, 5, 6, 7, 10, 11, 13]);
      return {
        text: 'Den positive løsning til ligningen er et mellemresultat i en længere udregning.',
        given: t`x^2 = ${a}`,
        kind: 'exact',
        nudge: 'Løsningen kan skrives med en kvadratrod. Hvad sker der med resten af udregningen, hvis du runder den af her?',
        why: `Løsningen kan skrives med en kvadratrod. Runder du af til ${comma(Math.sqrt(a), 1)} undervejs, følger afrundingsfejlen med resten af vejen.`,
        result: t`x = \sqrt{${a}}`,
      };
    },
    () => {
      // (x − h)² − r with r not a square, so the roots are h ± √r.
      const [h, r] = rng.pick([[1, 2], [1, 3], [1, 5], [2, 2], [2, 3], [2, 5], [2, 7], [3, 2], [3, 5], [3, 7], [4, 3], [4, 6]] as const);
      const c = h * h - r;
      return {
        text: 'Du skal bestemme rødderne, så du kan faktorisere polynomiet.',
        given: t`x^2 - ${2 * h}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`,
        kind: 'exact',
        nudge: 'Løsningsformlen giver rødderne med en kvadratrod. Hvad sker der, hvis du runder dem af og ganger faktorerne sammen igen?',
        why: 'Løsningsformlen giver rødderne med en kvadratrod. Med afrundede rødder bliver produktet af faktorerne et andet polynomium.',
        result: t`x = ${h} \pm \sqrt{${r}}`,
      };
    },
    () => {
      const k = 3 * rng.int(2, 9);
      return {
        text: 'Du skal bestemme den afledte funktion for at finde ud af, hvor $f$ vokser.',
        given: t`f(x) = x^3 - ${k}x`,
        kind: 'exact',
        nudge: 'Er svaret på spørgsmålet et tal eller en funktion?',
        why: 'Svaret er en funktion, ikke et tal. Du kan kun undersøge fortegnet for alle $x$, når du har en forskrift.',
        result: t`f'(x) = 3x^2 - ${k}`,
      };
    },
    () => {
      const k = rng.int(2, 9);
      return {
        text: 'Du skal bestemme den fuldstændige løsning til differentialligningen.',
        given: t`y' = -${k}y`,
        kind: 'exact',
        nudge: 'Den fuldstændige løsning består af uendeligt mange funktioner. Kan en liste med tal beskrive dem?',
        why: 'Den fuldstændige løsning er en formel med en vilkårlig konstant. En numerisk metode kan kun følge én bestemt løsning ad gangen.',
        result: t`y = C\,\mathrm{e}^{-${k}x}`,
      };
    },
    () => {
      const m = rng.pick([2, 3, 5, 6, 7]);
      return {
        text: t`Et lod på $${m}\,\mathrm{kg}$ hænger i en fjeder. Du skal finde ud af, hvordan den kritiske dæmpning $c$ afhænger af fjederkonstanten $k$.`,
        given: t`${m}y'' + cy' + ky = 0`,
        kind: 'exact',
        nudge: 'Der spørges til en sammenhæng mellem to størrelser. Kan et enkelt tal vise den?',
        why: 'Spørgsmålet handler om en sammenhæng. Den kan aflæses af en formel, men ikke af et enkelt tal.',
        result: t`c = 2\sqrt{${m}k}`,
      };
    },
  ])();
}

function roundedSituation(rng: Rng): Situation {
  return rng.pick<() => Situation>([
    () => {
      const area = rng.pick([2, 3, 5, 6, 7]);
      return {
        text: t`En kvadratisk plade skal have arealet $${area}\,\mathrm{m^2}$. Siden skal måles op med et målebånd.`,
        kind: 'rounded',
        nudge: 'Siden er en kvadratrod. Kan du finde den på et målebånd uden at regne den om til et decimaltal?',
        why: 'Længden er en kvadratrod. Den kan du skrive eksakt, men et målebånd viser kun hele millimeter.',
        result: t`s = \sqrt{${area}}\,\mathrm{m} \approx ${D(Math.sqrt(area), 3)}\,\mathrm{m}`,
      };
    },
    () => {
      const room = rng.int(18, 22);
      const start = rng.pick([80, 85, 90, 95]);
      const tau = rng.pick([10, 12, 15, 20]);
      const time = tau * Math.log((start - room) / (50 - room));
      return {
        text: t`En kop te har temperaturen $T(t)$ efter $t$ minutter. Du vil stille et minutur, så det ringer, når teen er $50\,°\mathrm{C}$.`,
        given: t`T(t) = ${room} + ${start - room}\,\mathrm{e}^{-\frac{t}{${tau}}}`,
        kind: 'rounded',
        nudge: 'Ligningen kan løses med den naturlige logaritme. Hvad skal du indstille minuturet på?',
        why: 'Ligningen kan løses med den naturlige logaritme, men minuturet skal bruge et tal.',
        result: t`t = ${tau}\ln\!\left(\frac{${start - room}}{${50 - room}}\right) \approx ${D(time, 1)}\text{ min}`,
      };
    },
    () => {
      const low = rng.pick([2, 3, 4, 6]);
      const tau = rng.pick([3, 5, 8]);
      return {
        text: t`En kondensator aflades. Du vil bruge et stopur til at kontrollere, hvornår spændingen er faldet til $${low}\,\mathrm{V}$. Tiden $t$ måles i sekunder.`,
        given: t`U(t) = 12\,\mathrm{e}^{-\frac{t}{${tau}}}`,
        kind: 'rounded',
        nudge: 'Ligningen kan løses med den naturlige logaritme. Hvad skal du holde øje med på stopuret?',
        why: 'Tidspunktet kan skrives eksakt med den naturlige logaritme. Først når det skal sammenlignes med stopuret, runder du af.',
        result: t`t = ${tau}\ln(${12 / low}) \approx ${D(tau * Math.log(12 / low), 1)}\,\mathrm{s}`,
      };
    },
    () => {
      const m = rng.pick([1, 2, 3]);
      const k = rng.pick([20, 30, 50, 70]);
      return {
        text: t`Et lod på $${m}\,\mathrm{kg}$ svinger i en fjeder med fjederkonstanten $${k}\,\mathrm{N/m}$. Du vil sammenligne svingningstiden med en måling.`,
        given: t`T = 2\pi\sqrt{\frac{m}{k}}`,
        kind: 'rounded',
        nudge: 'Formlen giver svingningstiden eksakt. Hvilken form skal den have, før du kan sammenligne den med en måling?',
        why: t`Formlen giver et eksakt udtryk med $\pi$ og en kvadratrod. Målingen er et decimaltal, så resultatet skal rundes af, før de to kan sammenlignes.`,
        result: t`T = 2\pi\sqrt{\frac{${m}}{${k}}}\,\mathrm{s} \approx ${D(2 * Math.PI * Math.sqrt(m / k), 2)}\,\mathrm{s}`,
      };
    },
  ])();
}

type Slope = (x: number, y: number) => number;

function numericalSituation(rng: Rng): Situation {
  const c = rng.int(1, 4);
  const cx = c === 1 ? 'x' : `${c}x`;
  const equation = (given: string, root: number): Situation => ({
    text: 'Du skal bestemme ligningens løsning.',
    given,
    kind: 'numerical',
    nudge: 'Prøv at isolere $x$. Kan det lade sig gøre?',
    why: t`$x$ står både inde i en funktion og uden for den, og ligningen kan ikke løses for $x$ med de sædvanlige funktioner. Newtons metode giver løsningen med så mange decimaler, du har brug for.`,
    result: t`x \approx ${D(root, 4)}`,
  });
  return rng.pick<() => Situation>([
    () => equation(t`\cos x = ${cx}`, solve((x) => Math.cos(x) - c * x, 0, 1)),
    () => equation(t`\mathrm{e}^{-x} = ${cx}`, solve((x) => Math.exp(-x) - c * x, 0, 1)),
    () => equation(t`x + \ln x = ${c + 1}`, solve((x) => x + Math.log(x) - c - 1, 1, c + 1)),
    () => {
      // Irreducible with exactly three real roots, so the solutions cannot be written with radicals.
      const [p, q] = rng.pick([[4, 2], [6, 3], [10, 5]] as const);
      return {
        text: 'Du skal bestemme ligningens største løsning.',
        given: t`x^5 - ${p}x + ${q} = 0`,
        kind: 'numerical',
        nudge: 'En rational løsning skulle være et helt tal, der går op i konstantleddet. Prøv de få muligheder.',
        why: 'Der findes ingen løsningsformel med rødder for denne femtegradsligning, og den har ingen rational løsning, du kan gætte.',
        result: t`x \approx ${D(solve((x) => x ** 5 - p * x + q, (p / 5) ** 0.25, p), 4)}`,
      };
    },
    () => {
      const [rhs, x1, f] = rng.pick<readonly [string, number, Slope]>([
        ['x^2 + y^2', 0.5, (x, y) => x * x + y * y],
        ['x - y^2', 1, (x, y) => x - y * y],
        [t`\cos(xy)`, 2, (x, y) => Math.cos(x * y)],
      ]);
      return {
        text: t`Du skal bestemme $y(${short(x1)})$.`,
        given: t`y' = ${rhs}, \quad y(0) = 1`,
        kind: 'numerical',
        nudge: 'Er ligningen lineær? Kan du skille de variable?',
        why: 'Ligningen er hverken lineær eller separabel, og løsningen kan ikke skrives med de sædvanlige funktioner. Eulers metode eller en metode af højere orden kan følge løsningen skridt for skridt.',
        result: t`y(${short(x1)}) \approx ${D(follow(f, 0, 1, x1), 3)}`,
      };
    },
    () => {
      const [integrand, a, b, f] = rng.pick<readonly [string, number, number, (x: number) => number]>([
        [t`\mathrm{e}^{-x^2}`, 0, 1, (x) => Math.exp(-x * x)],
        [t`\mathrm{e}^{-x^2}`, 0, 2, (x) => Math.exp(-x * x)],
        [t`\sin(x^2)`, 0, 1, (x) => Math.sin(x * x)],
        [t`\frac{\mathrm{e}^x}{x}`, 1, 2, (x) => Math.exp(x) / x],
      ]);
      const integral = t`\int_{${a}}^{${b}} ${integrand}\,\mathrm{d}x`;
      return {
        text: 'Du skal bestemme integralets værdi.',
        given: integral,
        kind: 'numerical',
        nudge: 'Prøv at finde en stamfunktion. Hvilken regel skulle give den?',
        why: 'Funktionen har en stamfunktion, men den kan ikke skrives med de sædvanlige funktioner. Integralet må beregnes numerisk.',
        result: t`${integral} \approx ${D(follow((x) => f(x), a, 0, b), 4)}`,
      };
    },
  ])();
}

/** The root of f between a and b, by bisection. */
function solve(f: (x: number) => number, a: number, b: number): number {
  const rising = f(b) > 0;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(m) > 0 === rising) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

/** y(x1) for y' = f(x, y), y(x0) = y0, by Runge–Kutta: accurate far beyond the decimals shown. */
function follow(f: Slope, x0: number, y0: number, x1: number): number {
  const n = 400;
  const h = (x1 - x0) / n;
  let y = y0;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * h;
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h / 2) * k1);
    const k3 = f(x + h / 2, y + (h / 2) * k2);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + f(x + h, y + h * k3));
  }
  return y;
}

const KIND_TEXT: Readonly<Record<Kind, string>> = {
  exact: 'Et eksakt udtryk',
  rounded: 'Et eksakt udtryk, der rundes af til sidst',
  numerical: 'Et tal fundet med en numerisk metode',
};
/** What each wrong choice overlooks: KIND_MISTAKE[right][chosen]. */
const KIND_MISTAKE: Readonly<Record<Kind, Partial<Record<Kind, string>>>> = {
  exact: { rounded: 'kindRoundedTooEarly', numerical: 'kindNeedless' },
  rounded: { exact: 'kindUnusable', numerical: 'kindNeedless' },
  numerical: { exact: 'kindNoFormula', rounded: 'kindNoFormula' },
};

function kindOfAnswer(rng: Rng): Draft {
  const s = rng.pick([exactSituation, roundedSituation, numericalSituation])(rng);
  return {
    prompt: `${s.text} Hvilken slags svar passer bedst?`,
    given: s.given,
    answers: buildChoice('Slags svar', (Object.keys(KIND_TEXT) as Kind[]).map((kind) => ({
      text: KIND_TEXT[kind],
      ...(kind === s.kind ? { correct: true as const } : { mistake: KIND_MISTAKE[s.kind][kind]! }),
    }))),
    hints: [
      t`Spørg først, om svaret overhovedet kan skrives med rødder, $\mathrm{e}$, $\ln$ og de andre sædvanlige funktioner.`,
      'Kan det skrives, så spørg, hvad det skal bruges til: at regne videre med eller at måle og aflæse?',
      s.nudge,
    ],
    solution: [
      { title: KIND_TEXT[s.kind], text: s.why },
      { title: 'Svaret kunne se sådan ud', latex: s.result },
    ],
  };
}

// ---------- Level 2: what a calculation shows ----------

type Claims = Parameters<typeof buildChoice>[1];
type Conclusion = Omit<Draft, 'answers'> & { readonly claims: Claims };

function conclusion(rng: Rng): Draft {
  const { claims, ...draft } = rng.pick([newtonRun, halvedStep, samplePoints, insertion, errorBound])(rng);
  return { ...draft, answers: buildChoice('Konklusion', claims, rng) };
}

function newtonRun(rng: Rng): Conclusion {
  // x³ − px + q with three real roots, one of them between 0 and 1, and none of them rational.
  const [p, q] = rng.pick([[4, 1], [5, 1], [5, 3], [6, 1], [6, 2], [7, 1], [7, 2], [7, 3]] as const);
  const f = (x: number): number => x ** 3 - p * x + q;
  let x = Math.ceil(Math.sqrt(p));
  const xs = [x];
  while (xs.length < 3 || D(xs.at(-1)!, 6) !== D(xs.at(-2)!, 6)) {
    x -= f(x) / (3 * x * x - p);
    xs.push(x);
  }
  const n = xs.length - 1;
  return {
    prompt: t`Newtons metode er brugt på ligningen med startværdien $x_0 = ${xs[0]}$. Den giver $x_${n - 1} \approx ${D(xs[n - 1]!, 6)}$ og $x_${n} \approx ${D(x, 6)}$. Hvad kan du slutte?`,
    given: t`x^3 - ${p}x + ${q} = 0`,
    claims: [
      { text: t`Ligningen har en løsning tæt på $${D(x, 4)}$.`, spoken: `Ligningen har en løsning tæt på ${comma(x, 4)}.`, correct: true },
      { text: t`Ligningens løsning er præcis $${D(x, 6)}$.`, spoken: `Ligningens løsning er præcis ${comma(x, 6)}.`, mistake: 'kindExactClaim' },
      { text: 'Ligningen har kun denne ene løsning.', mistake: 'kindOnlySolution' },
    ],
    hints: [
      'Et udsagn må ikke love mere, end beregningen har undersøgt.',
      'Metoden følger tangenter fra én startværdi. Hvad ved den om resten af grafen?',
      'Hvad ville der ske med decimalerne, hvis du viste flere af dem?',
    ],
    solution: [
      {
        title: 'Decimalerne ligger fast',
        text: t`To på hinanden følgende værdier er ens med seks decimaler. Det tyder på en løsning tæt på $${D(x, 4)}$. Du kan kontrollere det ved at beregne $f(x) = x^3 - ${p}x + ${q}$ på hver side af tallet:`,
        latex: t`f(${D(x - 0.001, 3)}) < 0 < f(${D(x + 0.001, 3)})`,
      },
      { title: 'Men tallet er ikke eksakt', text: 'Løsningen har uendeligt mange decimaler. Beregningen viser seks.' },
      { title: 'Og der er flere løsninger', text: t`En anden startværdi kan finde en anden løsning. Ligningen har også en løsning mellem $0$ og $1$ og en negativ løsning.` },
    ],
  };
}

interface Halved {
  readonly rhs: string;
  readonly f: Slope;
  readonly x1: number;
  readonly h: number;
}
/** With y(0) = 1. Here both errors have the same sign, and the change is within 10 % of the error that is left. */
const HALVED: readonly Halved[] = [
  { rhs: 'x^2 - y^2', f: (x, y) => x * x - y * y, x1: 1, h: 0.1 },
  { rhs: 'x^2 - y^2', f: (x, y) => x * x - y * y, x1: 2, h: 0.05 },
  { rhs: 'x - y^2', f: (x, y) => x - y * y, x1: 1, h: 0.05 },
  { rhs: t`\cos(xy)`, f: (x, y) => Math.cos(x * y), x1: 0.5, h: 0.1 },
  { rhs: t`\cos(xy)`, f: (x, y) => Math.cos(x * y), x1: 2, h: 0.05 },
  { rhs: t`\sin(xy)`, f: (x, y) => Math.sin(x * y), x1: 1, h: 0.1 },
  { rhs: t`x + \sin y`, f: (x, y) => x + Math.sin(y), x1: 1, h: 0.05 },
  { rhs: t`x - \sin y`, f: (x, y) => x - Math.sin(y), x1: 1, h: 0.1 },
  { rhs: t`x^2 + \cos y`, f: (x, y) => x * x + Math.cos(y), x1: 1, h: 0.1 },
  { rhs: t`\mathrm{e}^{-xy}`, f: (x, y) => Math.exp(-x * y), x1: 1, h: 0.05 },
  { rhs: t`\mathrm{e}^{-xy}`, f: (x, y) => Math.exp(-x * y), x1: 2, h: 0.1 },
];

function halvedStep(rng: Rng): Conclusion {
  const { rhs, f, x1, h } = rng.pick(HALVED);
  const euler = (step: number): number => {
    let y = 1;
    for (let i = 0; i < Math.round(x1 / step); i++) y += step * f(i * step, y);
    return y;
  };
  const [coarse, fine] = [euler(h), euler(h / 2)];
  const change = Math.abs(fine - coarse);
  // One significant digit: more would claim to know the error better than this.
  const digits = Math.ceil(-Math.log10(change));
  const y1 = `y(${short(x1)})`;
  return {
    prompt: t`Eulers metode giver $${y1} \approx ${D(coarse, 4)}$ med skridtlængden $h = ${short(h)}$ og $${y1} \approx ${D(fine, 4)}$ med $h = ${short(h / 2)}$. Hvad kan du slutte?`,
    given: t`y' = ${rhs}, \quad y(0) = 1`,
    claims: [
      { text: t`Fejlen ved $h = ${short(h / 2)}$ er omkring $${D(change, digits)}$.`, spoken: `Fejlen ved den mindste skridtlængde er omkring ${comma(change, digits)}.`, correct: true },
      { text: t`Værdien $${D(fine, 4)}$ er rigtig på alle fire decimaler.`, spoken: `Værdien ${comma(fine, 4)} er rigtig på alle fire decimaler.`, mistake: 'kindDecimalsWritten' },
      { text: 'Den rigtige værdi ligger mellem de to tal.', mistake: 'kindBetween' },
    ],
    hints: [
      'Eulers metode er en førsteordensmetode. Hvad sker der med fejlen, når skridtlængden halveres?',
      t`Kald fejlen ved $h = ${short(h / 2)}$ for $E$. Så er fejlen ved den dobbelte skridtlængde omtrent $2E$.`,
      t`Forskellen mellem de to tal er altså omtrent $2E - E = E$.`,
    ],
    solution: [
      {
        title: 'Fejlen halveres',
        text: 'Med den store skridtlængde er fejlen omtrent dobbelt så stor. Forskellen mellem de to resultater er derfor omtrent lige så stor som den fejl, der er tilbage.',
        latex: t`|${D(fine, 4)} - ${D(coarse, 4)}| \approx ${D(change, digits)}`,
      },
      {
        title: 'Fra samme side',
        text: `Begge tal er for ${fine > coarse ? 'små' : 'store'}, for resultatet ${fine > coarse ? 'vokser' : 'falder'}, når skridtene bliver mindre. En nøjagtigere metode giver`,
        latex: t`${y1} \approx ${D(follow(f, 0, 1, x1), 4)}`,
      },
    ],
  };
}

function samplePoints(rng: Rng): Conclusion {
  const k = rng.int(2, 9);
  const rest = k === 2 ? 'x' : `${k - 1}x`;
  const { left, right, proof } = rng.pick([
    { left: t`(\sin x + \cos x)^2`, right: t`1 + \sin(2x)`, proof: t`\sin^2 x + \cos^2 x + 2\sin x\cos x = 1 + \sin(2x)` },
    { left: t`\ln(${k}x) - \ln x`, right: t`\ln ${k}`, proof: t`\ln ${k} + \ln x - \ln x = \ln ${k}` },
    { left: t`\frac{x^2 - ${k * k}}{x + ${k}}`, right: `x - ${k}`, proof: t`\frac{(x - ${k})(x + ${k})}{x + ${k}} = x - ${k}` },
    { left: t`\mathrm{e}^{${k}x}\cdot\mathrm{e}^{-x}`, right: t`\mathrm{e}^{${rest}}`, proof: t`\mathrm{e}^{${k}x - x} = \mathrm{e}^{${rest}}` },
  ]);
  const n = rng.pick([10, 20, 100]);
  return {
    prompt: t`En computer har beregnet de to udtryk i ${n} forskellige punkter mellem $x = 1$ og $x = 5$. De giver det samme med ti decimaler hver gang. Hvad har beregningen vist?`,
    given: t`${left} \quad\text{og}\quad ${right}`,
    claims: [
      { text: 'Det tyder stærkt på, at udtrykkene er ens, men det er ikke bevist.', correct: true },
      { text: t`Det er bevist, at udtrykkene er ens for alle $x$ fra $1$ til $5$.`, spoken: 'Det er bevist, at udtrykkene er ens for alle x fra 1 til 5.', mistake: 'kindSamplesProve' },
      { text: 'Det er bevist, at udtrykkene er ens, overalt hvor de er defineret.', mistake: 'kindSamplesProve' },
    ],
    hints: [
      'Hvor mange værdier af $x$ er undersøgt, og hvor mange er der i intervallet?',
      'Et eneste punkt med forskellige værdier ville bevise, at udtrykkene er forskellige. Gælder det også den anden vej?',
      'Hvad skal der til for at dække alle værdier af $x$ på én gang?',
    ],
    solution: [
      { title: 'Stikprøver', text: `Beregningen siger noget om ${n} punkter. Et eneste punkt med forskellige værdier ville have afgjort sagen, men enighed i nogle punkter er kun et tegn.` },
      { title: 'Et bevis', text: 'Beviset er en omskrivning med regneregler, der gælder for alle de tilladte værdier af $x$.', latex: `${left} = ${proof}` },
    ],
  };
}

function insertion(rng: Rng): Conclusion {
  const k = rng.int(2, 5);
  const m = rng.int(1, 4);
  const c = rng.int(2, 6);
  const e = t`\mathrm{e}^{${k}x}`;
  return {
    prompt: t`Du sætter funktionen $y = ${c}${e} - ${m}$ ind i differentialligningen. Begge sider bliver til det samme udtryk, $${k * c}${e}$. Hvad har du vist?`,
    given: t`y' = ${k}y + ${k * m}`,
    claims: [
      { text: 'Funktionen er en løsning.', correct: true },
      { text: 'Funktionen er den eneste løsning.', mistake: 'kindOnlySolution' },
      { text: 'Funktionen er en god tilnærmelse til en løsning.', mistake: 'kindInsertionWeak' },
    ],
    hints: [
      'Er de to sider ens i nogle punkter eller for alle $x$?',
      'En løsning er en funktion, der opfylder ligningen. Det er netop det, du har undersøgt.',
      t`Prøv at erstatte $${c}$ med et andet tal. Går ligningen stadig op?`,
    ],
    solution: [
      {
        title: 'Indsættelse er et bevis',
        text: 'De to sider er det samme udtryk, ikke kun næsten lige store tal. Funktionen opfylder derfor ligningen for alle $x$.',
        latex: t`\begin{aligned} y' &= ${k * c}${e} \\ ${k}y + ${k * m} &= ${k}\left(${c}${e} - ${m}\right) + ${k * m} = ${k * c}${e} \end{aligned}`,
      },
      { title: 'Der er flere løsninger', text: t`Tallet $${c}$ kan erstattes af en vilkårlig konstant. En begyndelsesbetingelse udpeger én af løsningerne.`, latex: t`y = C\,${e} - ${m}` },
    ],
  };
}

function errorBound(rng: Rng): Conclusion {
  // eˣ on [0; x] with Tₙ: the error is at most M·xⁿ⁺¹/(n + 1)!, where M ≥ eˣ. Tₙ(x) has finitely many decimals.
  const [x, n, M] = rng.pick([[0.1, 2, 1.25], [0.2, 2, 1.25], [0.3, 2, 1.5], [0.4, 2, 1.5], [0.3, 3, 1.5], [0.6, 3, 2]] as const);
  let term = 1;
  let sum = 1;
  for (let k = 1; k <= n; k++) {
    term *= x / k;
    sum += term;
  }
  const remainder = (M * term * x) / (n + 1);
  // Rounded up in its first digit, so it is still a bound.
  const digits = Math.ceil(-Math.log10(remainder));
  const bound = Math.ceil(remainder * 10 ** digits) / 10 ** digits;
  const places = placesOf(sum);
  const ends = Math.max(digits, places);
  const [low, high] = [sum - bound, sum + bound];
  const [fx, Tx] = [`f(${short(x)})`, `T_${n}(${short(x)})`];
  return {
    prompt: t`Taylorpolynomiet $T_${n}$ giver $${Tx} = ${D(sum, places)}$, og Taylors formel viser, at fejlen højst er $${D(bound, digits)}$. Hvad ved du om $${fx}$?`,
    given: t`f(x) = \mathrm{e}^x, \quad x_0 = 0`,
    claims: [
      { text: t`Den ligger mellem $${D(low, ends)}$ og $${D(high, ends)}$.`, spoken: `Den ligger mellem ${comma(low, ends)} og ${comma(high, ends)}.`, correct: true },
      { text: t`Den er $${D(high, ends)}$.`, spoken: `Den er ${comma(high, ends)}.`, mistake: 'kindBoundIsError' },
      { text: t`Den afviger præcis $${D(bound, digits)}$ fra $${Tx}$.`, spoken: `Den afviger præcis ${comma(bound, digits)} fra Taylorpolynomiets værdi.`, mistake: 'kindBoundIsError' },
    ],
    hints: [
      'Læs ordet „højst“ en gang til.',
      t`Fejlen er $|${fx} - ${Tx}|$. Hvad betyder det for $${fx}$, at den er højst $${D(bound, digits)}$?`,
      'En øvre grænse giver et interval omkring tilnærmelsen.',
    ],
    solution: [
      { title: 'Grænsen giver et interval', latex: t`\left|${fx} - ${D(sum, places)}\right| \le ${D(bound, digits)}` },
      { title: 'Fejlen selv er mindre', text: t`Den rigtige værdi er $\mathrm{e}^{${short(x)}} \approx ${D(Math.exp(x), 6)}$, så fejlen er ca. $${D(Math.exp(x) - sum, 6)}$.` },
    ],
  };
}

/** How many decimals it takes to write x exactly. */
function placesOf(x: number): number {
  let d = 0;
  while (d < 6 && Math.abs(x - Number(x.toFixed(d))) > 1e-9) d++;
  return d;
}

// ---------- Level 3: how many decimals ----------

const DECIMALS = ['én decimal', 'to decimaler', 'tre decimaler', 'fire decimaler'] as const;
const SOURCES = ['En numerisk metode', 'Et Taylorpolynomium', 'En beregning med lille skridtlængde'] as const;

function decimals(rng: Rng): Draft {
  // Whole numbers of millionths, so rounding has no floating-point surprises.
  const UNIT = 1_000_000;
  const rounded = (v: number, d: number): number => {
    const step = UNIT / 10 ** d;
    return Math.floor((v + step / 2) / step) / 10 ** d;
  };
  for (;;) {
    const value = 10 * rng.int(20_000, 990_000);
    const exponent = rng.pick([3, 4, 5]);
    const error = rng.int(1, 9) * 10 ** (6 - exponent);
    const [low, high] = [value - error, value + error];
    // An end exactly halfway between two roundings would make the answer a matter of convention.
    if ([1, 2, 3, 4].some((d) => [low, high].some((v) => (v % (UNIT / 10 ** d)) * 2 === UNIT / 10 ** d))) continue;
    const safe = [1, 2, 3, 4].map((d) => rounded(low, d) === rounded(high, d));
    const most = safe.lastIndexOf(true) + 1;
    // A number of decimals can be safe although a smaller one is not. Leave those cases out.
    if (most < 1 || most > 3 || safe.slice(0, most).includes(false)) continue;
    const show = (v: number): string => D(v / UNIT, 5);
    const bound = D(error / UNIT, exponent);
    return {
      prompt: t`${rng.pick(SOURCES)} giver værdien nedenfor, og fejlen er højst $${bound}$. Du vil runde af, så du er sikker på, at alle de decimaler, du skriver, er rigtige. Hvad er det bedste, du kan skrive?`,
      given: t`y \approx ${show(value)}`,
      answers: buildChoice('Afrundet værdi', [1, 2, 3, 4].map((d) => ({
        text: `$${D(rounded(value, d), d)}$`,
        spoken: `${comma(rounded(value, d), d)} med ${DECIMALS[d - 1]}`,
        ...(d === most ? { correct: true as const } : { mistake: d < most ? 'kindTooFewDecimals' : 'kindTooManyDecimals' }),
      }))),
      hints: [
        'Find det interval, den rigtige værdi ligger i.',
        t`Den mindste mulige værdi er $${show(value)} - ${bound} = ${show(low)}$. Find også den største.`,
        'Rund begge ender af med én decimal, så med to og så videre. Hvor længe giver de det samme?',
      ],
      solution: [
        { title: 'Den rigtige værdi ligger i et interval', latex: t`${show(low)} \le y \le ${show(high)}` },
        {
          title: 'Rund begge ender af',
          children: [1, 2, 3, 4].slice(0, most + 1).map((d) => ({
            title: `Med ${DECIMALS[d - 1]}`,
            latex: t`${D(rounded(low, d), d)} \quad\text{og}\quad ${D(rounded(high, d), d)} \quad\text{er ${safe[d - 1] ? 'ens' : 'forskellige'}}`,
          })),
        },
        { title: 'Svar', text: `Med ${DECIMALS[most - 1]} er afrundingen sikker, men ikke med flere.`, latex: t`y \approx ${D(rounded(value, most), most)}` },
      ],
    };
  }
}

const LEVELS = { 1: kindOfAnswer, 2: conclusion, 3: decimals };

export const answerKindGenerator: ExerciseGenerator = {
  ...exerciseType('answer-kind'),
  generate(seed, difficulty) {
    const draft = LEVELS[difficulty as 1 | 2 | 3](createRng(seed));
    return {
      key: { generator: 'answer-kind', difficulty, seed },
      ...draft,
      skills: ['num.kind'],
      mistakeExplanations: explanations(draft.answers, KIND_MISTAKES),
    };
  },
};
