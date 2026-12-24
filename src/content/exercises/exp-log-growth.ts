/** Exponential growth: percentages, two points, doubling and halving, and the form with e. */
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, exp, ln, mul, neg, num, pow, sub, sym, X } from '@/engine/expressions/expr.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { ExerciseAnswer, RichText } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, L, signed } from './build.ts';
import type { Levels, Ratio, Task } from './exp-log-shared.ts';
import { decimal, exactNumber, inverse, percent, powerMistakes, rounded, scale, unlessSame, when } from './exp-log-shared.ts';

const t = String.raw;

// ---------- Percentages ----------

/** 1 + r for a change r in per cent with at most one decimal. */
const growthFactor = (change: number): Expr => num(1000 + Math.round(10 * change), 1000);
const factorText = (change: number): string => decimal(1 + change / 100);
/** 1 − 0,15 = 0,85 */
const factorFrom = (change: number): string => `1 ${signed(decimal(change / 100))} = ${factorText(change)}`;

interface Situation {
  /** The start value and the size of the change come with their dollar signs. */
  readonly text: (start: string, change: string) => RichText;
  /** What f(x) and x stand for. */
  readonly quantity: RichText;
  readonly starts: readonly number[];
  /** Change per step in per cent, negative for a decrease. */
  readonly changes: readonly number[];
}

const SITUATIONS: readonly Situation[] = [
  {
    text: (b, p) => t`Et solcelleanlæg producerer ${b} MWh det første år. Derefter falder produktionen med ${p} om året.`,
    quantity: t`den årlige produktion i MWh, når anlægget er $x$ år gammelt`,
    starts: [6, 8, 12, 45, 60],
    changes: [-0.4, -0.5, -0.6, -0.8],
  },
  {
    text: (b, p) => t`En bakteriekultur indeholder ${b} millioner celler, og antallet vokser med ${p} i timen.`,
    quantity: t`antallet af celler i millioner efter $x$ timer`,
    starts: [2, 3, 5, 8, 12],
    changes: [15, 20, 25, 30, 40],
  },
  {
    text: (b, p) => t`En patient får ${b} mg af et lægemiddel. Hver time udskiller kroppen ${p} af den mængde, der er tilbage.`,
    quantity: t`mængden i mg efter $x$ timer`,
    starts: [50, 80, 100, 200, 400, 500],
    changes: [-8, -12, -15, -18, -20],
  },
  {
    text: (b, p) => t`Trykket i en beholder er ${b} hPa. En vakuumpumpe sænker det med ${p} i sekundet.`,
    quantity: t`trykket i hPa efter $x$ sekunder`,
    starts: [400, 600, 800, 950],
    changes: [-2, -3, -5, -8],
  },
  {
    text: (b, p) => t`Et netværk overfører ${b} TB data om måneden, og mængden vokser med ${p} om måneden.`,
    quantity: t`den månedlige datamængde i TB efter $x$ måneder`,
    starts: [40, 75, 120, 250],
    changes: [2, 3, 4, 6],
  },
  {
    text: (b, p) => t`En maskine koster ${b} tusinde kr. som ny, og værdien falder med ${p} om året.`,
    quantity: t`værdien i tusinde kr. efter $x$ år`,
    starts: [180, 240, 350, 480, 620],
    changes: [-12, -15, -18, -20, -25],
  },
  {
    text: (b, p) => t`Lige under overfladen i en sø er lysintensiteten ${b} $\mathrm{W}/\mathrm{m}^2$. Den aftager med ${p} for hver meter, man kommer ned.`,
    quantity: t`lysintensiteten i $\mathrm{W}/\mathrm{m}^2$ i dybden $x$ meter`,
    starts: [200, 350, 500, 800],
    changes: [-15, -20, -25, -30, -35],
  },
  {
    text: (b, p) => t`Et datacenter bruger ${b} GWh strøm om året, og forbruget stiger med ${p} om året.`,
    quantity: t`det årlige forbrug i GWh efter $x$ år`,
    starts: [12, 25, 40],
    changes: [3, 4, 6, 7, 8],
  },
  {
    text: (b, p) => t`Et nyt batteri kan lagre ${b} kWh. Kapaciteten falder med ${p} om året.`,
    quantity: t`kapaciteten i kWh efter $x$ år`,
    starts: [50, 58, 64, 77],
    changes: [-1.5, -2, -2.5, -3],
  },
];

function growthModel(rng: Rng): Task {
  const s = rng.pick(SITUATIONS);
  const b = rng.pick(s.starts);
  const change = rng.pick(s.changes);
  const size = Math.abs(change);
  const a = factorText(change);
  const model = (factor: Expr): Expr => mul(num(b), pow(factor, X));
  const formula = t`f(x) = ${b}\cdot ${a}^{x}`;
  return {
    prompt: t`${s.text(`$${b}$`, `$${percent(size)}$`)} Lad $f(x)$ være ${s.quantity}. Bestem $f(x)$.`,
    answers: buildAnswers(
      [{ kind: 'expression', label: 'f(x) =', name: 'Modellen f(x)', expected: model(growthFactor(change)), latex: formula }],
      [
        { id: 'expPercentAsFactor', expr: model(growthFactor(size - 100)) },
        { id: 'expWrongDirection', expr: model(growthFactor(-change)) },
        ...when(size < 10, 'expDecimalPlace', () => model(growthFactor(10 * change))),
        { id: 'expLinearGrowth', expr: add(num(b), mul(num(Math.round(10 * change) * b, 1000), X)) },
      ],
    ),
    hints: [
      t`Den samme procentdel hver gang giver en eksponentiel model $f(x) = b\cdot a^x$.`,
      t`$b$ er værdien ved $x = 0$. Fremskrivningsfaktoren er $a = 1 + r$, hvor $r$ er ændringen som decimaltal. Ved et fald er $r$ negativ.`,
      t`Her er $r = ${decimal(change / 100)}$.`,
    ],
    solution: [
      {
        title: 'Find fremskrivningsfaktoren',
        text: change < 0 ? t`Når $${percent(size)}$ forsvinder, er der $${percent(100 - size)}$ tilbage.` : t`Når der kommer $${percent(size)}$ til, bliver $100\,\%$ til $${percent(100 + size)}$.`,
        latex: `a = ${factorFrom(change)}`,
      },
      { title: t`Aflæs værdien ved $x = 0$`, latex: `b = f(0) = ${b}` },
      {
        title: 'Skriv forskriften, og kontrollér den',
        text: t`Efter ét trin er $f(1) = ${b}\cdot ${a} = ${decimal(b * (1 + change / 100))}$. ${change < 0 ? 'Faldet' : 'Stigningen'} er $${decimal((b * size) / 100)}$, og det er netop $${percent(size)}$ af $${b}$.`,
        latex: formula,
      },
    ],
    skills: ['exp.growth'],
  };
}

const IN_PERCENT = 'Skriv tallet uden procenttegn, og skriv et fald som et negativt tal.';

/** The change in per cent, with the misreadings that are possible for any factor 1 + p/100. */
function changeAnswer(change: number, mistakes: readonly MistakePattern[]): ExerciseAnswer[] {
  const p = (value: number): Expr => num(Math.round(1e6 * value), 1e6);
  return buildAnswers(
    [{ ...exactNumber(p(change)), label: 'p =', name: 'Ændringen i procent', expected: p(change), latex: `p = ${decimal(change)}` }],
    [
      ...mistakes,
      { id: 'expFactorAsPercent', expr: p(100 + change) },
      { id: 'expFactorAsPercent', expr: p(-100 - change) },
      { id: 'expRateNotPercent', expr: p(change / 100) },
      { id: 'expSignForgotten', expr: p(Math.abs(change)) },
    ],
  );
}

function readChange(rng: Rng): Task {
  const b = rng.pick([3, 5, 8, 12, 20, 45, 60, 150, 240, 500]);
  const change = rng.pick([2, 3, 4, 6, 7, 8, 12, 15, 25, 40, 2.5, -2, -3, -5, -8, -12, -15, -18, -25, -30, -40, -1.5, -0.5]);
  const a = factorText(change);
  return {
    prompt: t`Hvor mange procent ændrer $f(x)$ sig, hver gang $x$ vokser med $1$? ${IN_PERCENT}`,
    given: t`f(x) = ${b}\cdot ${a}^{x}`,
    answers: changeAnswer(change, when(Math.abs(change) < 10, 'expDecimalPlace', () => num(Math.round(100 * change), 10))),
    hints: [
      t`Når $x$ vokser med $1$, bliver $f(x)$ ganget med fremskrivningsfaktoren.`,
      t`Skriv faktoren som $1 + r$. Så er $r$ ændringen som decimaltal.`,
      t`Løs $1 + r = ${a}$, og gang $r$ med $100$.`,
    ],
    solution: [
      { title: 'Aflæs fremskrivningsfaktoren', latex: `a = ${a}` },
      { title: 'Træk 1 fra', latex: `r = ${a} - 1 = ${decimal(change / 100)}` },
      {
        title: 'Skriv ændringen i procent',
        text: change < 0 ? t`Der er $${percent(100 + change)}$ tilbage efter hvert trin. Det er et fald på $${percent(-change)}$.` : t`Efter hvert trin er der $${percent(100 + change)}$ af det, der var før. Det er en vækst på $${percent(change)}$.`,
        latex: `p = ${decimal(change)}`,
      },
    ],
    skills: ['exp.growth'],
  };
}

/** One change repeated n times: pairs of percentage and number of steps. */
const REPEATED: ReadonlyArray<{ readonly sign: 1 | -1; readonly text: (p: string, n: number) => RichText; readonly changes: ReadonlyArray<readonly [number, number]> }> = [
  { sign: 1, text: (p, n) => t`Elforbruget i et datacenter stiger med ${p} om året i $${n}$ år.`, changes: [[5, 2], [10, 2], [10, 3], [20, 2], [20, 3]] },
  { sign: 1, text: (p, n) => t`En algekultur vokser med ${p} i døgnet i $${n}$ døgn.`, changes: [[20, 2], [20, 3], [30, 2], [40, 2], [50, 2]] },
  { sign: 1, text: (p, n) => t`Datamængden på en server vokser med ${p} om måneden i $${n}$ måneder.`, changes: [[5, 2], [10, 2], [10, 3], [20, 2]] },
  { sign: -1, text: (p, n) => t`En fabriks udledning falder med ${p} om året i $${n}$ år.`, changes: [[5, 2], [10, 2], [10, 3], [20, 2]] },
  { sign: -1, text: (p, n) => t`Trykket i en beholder falder med ${p} i minuttet i $${n}$ minutter.`, changes: [[20, 2], [20, 3], [30, 2], [40, 2], [50, 3]] },
  { sign: -1, text: (p, n) => t`Varmeforbruget i en boligblok falder med ${p} om året i $${n}$ år.`, changes: [[5, 2], [10, 2], [10, 3], [20, 2]] },
];

/** Two different changes in a row. The changes never cancel. */
const TWO_CHANGES: ReadonlyArray<readonly [number, number]> = [[20, -20], [10, -10], [30, -20], [40, -30], [60, -50], [50, -40], [25, -10], [-20, 30], [-10, 20], [-40, 50], [-30, 40], [-25, 40]];
const CHANGING = ['Prisen på kobber', 'Strømforbruget på en fabrik', 'Omsætningen i en virksomhed', 'Trafikken over en bro'];

function totalChange(rng: Rng): Task {
  const single = rng.chance(0.55);
  let text: RichText;
  let steps: readonly number[];
  if (single) {
    const s = rng.pick(REPEATED);
    const [size, n] = rng.pick(s.changes);
    steps = Array.from({ length: n }, () => s.sign * size);
    text = s.text(`$${percent(size)}$`, n);
  } else {
    steps = rng.pick(TWO_CHANGES);
    text = `${rng.pick(CHANGING)} ${steps.map((p, i) => t`${p < 0 ? 'falder' : 'stiger'} ${i ? 'derefter' : 'først'} med $${percent(Math.abs(p))}$`).join(' og ')}.`;
  }
  const total = steps.reduce((acc, p) => acc * (1 + p / 100), 1);
  const change = 100 * (total - 1);
  const product = single ? `${factorText(steps[0]!)}^{${steps.length}}` : steps.map(factorText).join(t`\cdot `);
  return {
    prompt: `${text} Hvor stor er den samlede ændring i procent? Afrund ikke. ${IN_PERCENT}`,
    answers: changeAnswer(change, [{ id: 'expPercentAdded', expr: num(steps.reduce((a, b) => a + b, 0)) }]),
    hints: [
      'Hver ændring svarer til at gange med en faktor.',
      single ? t`Faktoren er $${factorText(steps[0]!)}$ i hvert trin. Gang den på $${steps.length}$ gange.` : t`De to faktorer er $${factorText(steps[0]!)}$ og $${factorText(steps[1]!)}$. Gang dem med hinanden.`,
      t`Beregn $${product}$. Træk derefter $1$ fra, og omregn til procent.`,
    ],
    solution: [
      single
        ? { title: 'Skriv ændringen som en faktor', latex: `a = ${factorFrom(steps[0]!)}` }
        : { title: 'Skriv ændringerne som faktorer', latex: steps.map((p, i) => `a_{${i + 1}} = ${factorFrom(p)}`).join(t`, \qquad `) },
      { title: 'Gang faktorerne', text: 'Den næste ændring virker på det, den forrige efterlod.', latex: `${product} = ${decimal(total)}` },
      { title: 'Oversæt til procent', latex: t`p = 100\cdot (${decimal(total)} - 1) = ${decimal(change)}` },
    ],
    skills: ['exp.growth'],
  };
}

/** The same change in every step: what has changed, the unit of a step, and percentages with a number of steps. */
const PER_STEP: ReadonlyArray<{ readonly what: string; readonly unit: string; readonly each: string; readonly changes: ReadonlyArray<readonly [number, 2 | 3]> }> = [
  { what: 'Elforbruget i et datacenter', unit: 'år', each: 'hvert år', changes: [[10, 2], [10, 3], [20, 2], [20, 3], [30, 2]] },
  { what: 'Antallet af brugere af en tjeneste', unit: 'måneder', each: 'hver måned', changes: [[20, 2], [30, 2], [40, 2], [50, 2], [50, 3]] },
  { what: 'Udledningen fra en fabrik', unit: 'år', each: 'hvert år', changes: [[-10, 2], [-10, 3], [-20, 2]] },
  { what: 'Prisen på en batteritype', unit: 'år', each: 'hvert år', changes: [[-10, 2], [-20, 2], [-20, 3], [-30, 2]] },
  { what: 'Aktiviteten af et radioaktivt stof', unit: 'døgn', each: 'hvert døgn', changes: [[-20, 2], [-30, 2], [-40, 2], [-50, 3]] },
];

function changePerStep(rng: Rng): Task {
  const s = rng.pick(PER_STEP);
  const [change, n] = rng.pick(s.changes);
  const total = (1 + change / 100) ** n;
  const totalPercent = 100 * (total - 1);
  const a = factorText(change);
  return {
    prompt: t`${s.what} er ${change < 0 ? 'faldet' : 'steget'} med $${percent(Math.abs(totalPercent))}$ på $${n}$ ${s.unit}. Ændringen i procent har været den samme ${s.each}. Hvor stor har den været? ${IN_PERCENT}`,
    answers: changeAnswer(change, [{ id: 'expPercentDivided', expr: num(Math.round(10 * totalPercent), 10 * n) }]),
    hints: [
      t`Kald fremskrivningsfaktoren for ét trin $a$. Efter $${n}$ trin er der ganget med $a^{${n}}$.`,
      t`Den samlede ændring svarer til faktoren $${decimal(total)}$.`,
      t`Løs $a^{${n}} = ${decimal(total)}$, og oversæt $a$ til procent.`,
    ],
    solution: [
      { title: 'Skriv den samlede ændring som en faktor', latex: `1 ${signed(decimal(total - 1))} = ${decimal(total)}` },
      { title: 'Tag roden', text: t`Den samme faktor $a$ er ganget på $${n}$ gange.`, latex: t`a^{${n}} = ${decimal(total)} \quad\Rightarrow\quad a = ${n === 2 ? t`\sqrt{${decimal(total)}}` : t`\sqrt[3]{${decimal(total)}}`} = ${a}` },
      { title: 'Oversæt til procent', text: t`Kontrol: $${a}^{${n}} = ${decimal(total)}$.`, latex: t`p = 100\cdot (${a} - 1) = ${decimal(change)}` },
    ],
    skills: ['exp.growth'],
  };
}

const BEFORE: ReadonlyArray<{ readonly text: (p: string, y: string) => RichText; readonly before: readonly number[]; readonly changes: readonly number[] }> = [
  { text: (p, y) => t`Prisen på en pumpe er steget med ${p} til ${y} kr. Hvad var prisen $b$ før stigningen?`, before: [400, 450, 500, 640, 800], changes: [5, 10, 15, 20, 25] },
  { text: (p, y) => t`Strømmen i en ledning er steget med ${p} til ${y} mA. Hvor stor var strømmen $b$ før?`, before: [40, 60, 80, 120, 150, 200, 240], changes: [5, 10, 15, 20, 25, 30, 40, 50] },
  { text: (p, y) => t`Ved tørring er massen af en prøve faldet med ${p} til ${y} g. Hvad var massen $b$ før tørringen?`, before: [40, 60, 80, 120, 150, 200, 250], changes: [-5, -10, -15, -20, -25, -30, -40] },
  { text: (p, y) => t`Et program er gjort hurtigere. Køretiden er faldet med ${p} til ${y} ms. Hvad var køretiden $b$ før?`, before: [200, 240, 320, 400, 450, 500, 640, 800], changes: [-10, -15, -20, -25, -30, -40] },
];

function valueBefore(rng: Rng): Task {
  for (;;) {
    const s = rng.pick(BEFORE);
    const before = rng.pick(s.before);
    const change = rng.pick(s.changes);
    const after = (before * (100 + change)) / 100;
    const back = (after * (100 - change)) / 100;
    if (!Number.isInteger(after) || !Number.isInteger(back)) continue;
    const a = factorText(change);
    const size = Math.abs(change);
    return {
      prompt: `${s.text(`$${percent(size)}$`, `$${after}$`)} Skriv tallet uden enhed.`,
      answers: buildAnswers(
        [{ ...exactNumber(num(before)), label: 'b =', name: 'Værdien b før ændringen', expected: num(before) }],
        [
          { id: 'expPercentBack', expr: num(back) },
          { id: 'expAppliedTwice', expr: num(after * (100 + change), 100) },
          { id: 'expPercentAsFactor', expr: num(after * 100, size) },
        ],
      ),
      hints: ['Procenten er regnet af den værdi, du skal finde, ikke af den, du kender.', t`Skriv ændringen som en fremskrivningsfaktor: $a = ${a}$.`, t`Løs ligningen $b\cdot ${a} = ${after}$.`],
      solution: [
        { title: 'Skriv ændringen som en faktor', latex: `a = ${factorFrom(change)}` },
        { title: 'Opstil en ligning', latex: t`b\cdot ${a} = ${after}` },
        { title: 'Divider', text: t`Kontrol: $${percent(size)}$ af $${before}$ er $${decimal((before * size) / 100)}$, og $${before} ${signed(decimal((before * change) / 100))} = ${after}$.`, latex: t`b = \frac{${after}}{${a}} = ${before}` },
      ],
      skills: ['exp.growth'],
    };
  }
}

// ---------- Two points ----------

/** Bases with roots that can be taken without a calculator. */
const BASES: readonly Ratio[] = [[2, 1], [3, 1], [4, 1], [5, 1], [10, 1], [1, 2], [1, 3], [1, 4], [1, 5], [3, 2], [2, 3], [5, 2], [2, 5], [4, 3], [3, 4], [5, 3], [3, 5]];

function twoPoints(rng: Rng): Task {
  for (;;) {
    const [p, q] = rng.pick(BASES);
    const x1 = rng.weighted([[1, 5], [2, 5], [3, 2], [-1, 1]] as const);
    const gap = rng.weighted([[2, 3], [3, 4], [4, 1]] as const);
    const x2 = x1 + gap;
    // b must absorb the denominators of both values.
    const b = q ** x2 * p ** Math.max(-x1, 0) * rng.int(1, 9);
    const at = (x: number): number => Math.round(b * (p / q) ** x);
    const [y1, y2] = [at(x1), at(x2)];
    if (b < 2 || Math.max(b, y1, y2) > 999 || Math.min(y1, y2) < 2) continue;
    // 4/2 = √4, so dividing by the number of steps would give the right answer.
    if (p === 2 * q && gap === 2) continue;

    const a = num(p, q);
    const ratio = num(p ** gap, q ** gap);
    const base = q === 1 ? String(p) : t`\left(${L(a)}\right)`;
    const power = (x: number): string => (x === 1 ? L(a) : `${base}^{${x}}`);
    const unknown = (x: number): string => (x === 1 ? 'a' : `a^{${x}}`);
    const root = gap === 2 ? t`\sqrt{${L(ratio)}}` : t`\sqrt[${gap}]{${L(ratio)}}`;
    // The nearest point to the right of 0 has the smallest power.
    const [near, far] = x1 > 0 ? [x1, x2] : [x2, x1];
    return {
      prompt: t`To værdier af en eksponentiel udvikling $f(x) = b\cdot a^x$ er kendt. Bestem $a$ og $b$. Skriv hvert tal som et helt tal eller en uforkortelig brøk.`,
      given: t`f(${x1}) = ${y1},\qquad f(${x2}) = ${y2}`,
      answers: [
        ...buildAnswers(
          [{ ...exactNumber(a), label: 'a =', name: 'Fremskrivningsfaktoren a', expected: a }],
          [
            { id: 'expRootForgotten', expr: ratio },
            { id: 'expRatioInverted', expr: num(q, p) },
            { id: 'expRootAsDivision', expr: num(p ** gap, q ** gap * gap) },
            { id: 'expLinearSlope', expr: num(y2 - y1, gap) },
          ],
        ),
        ...buildAnswers(
          [{ ...exactNumber(num(b)), label: 'b =', name: 'Begyndelsesværdien b', expected: num(b) }],
          [
            { id: 'expStartIsFirst', expr: num(y1) },
            { id: 'expStartWrongWay', expr: num(at(near) * p ** near, q ** near) },
            { id: 'expLinearSlope', expr: num(y1 * gap - x1 * (y2 - y1), gap) },
          ],
        ),
      ],
      hints: [
        t`Skriv begge oplysninger som ligninger: $b\cdot ${unknown(x1)} = ${y1}$ og $b\cdot ${unknown(x2)} = ${y2}$.`,
        t`Divider den anden ligning med den første. Så forsvinder $b$, og der står en potens af $a$ tilbage.`,
        t`Du får $a^{${gap}} = ${L(ratio)}$. Tag roden, og brug derefter et af punkterne til at finde $b$.`,
      ],
      solution: [
        { title: 'Divider de to ligninger', text: t`$b$ forkortes væk, og eksponenterne trækkes fra hinanden.`, latex: t`\frac{f(${x2})}{f(${x1})} = \frac{b\cdot ${unknown(x2)}}{b\cdot ${unknown(x1)}} = a^{${gap}} = \frac{${y2}}{${y1}}${unlessSame(t`\frac{${y2}}{${y1}}`, L(ratio))}` },
        { title: 'Tag roden', text: t`$${base}^{${gap}} = ${L(ratio)}$${gap % 2 === 0 ? t`, og $a$ er positiv, så den negative rod falder væk` : ''}.`, latex: `a = ${root} = ${L(a)}` },
        { title: t`Indsæt $a$ i den ene ligning`, latex: t`b\cdot ${power(near)} = ${near > 1 ? t`b\cdot ${L(num(p ** near, q ** near))} = ` : ''}${at(near)} \quad\Leftrightarrow\quad b = ${b}` },
        { title: 'Kontrol i det andet punkt', latex: t`f(${far}) = ${b}\cdot ${power(far)} = ${at(far)}` },
      ],
      skills: ['exp.growth'],
    };
  }
}

// ---------- Doubling and halving ----------

const LN2 = ln(num(2));

/** The words and symbols that differ between doubling and halving. */
const direction = (up: boolean) => ({
  symbol: up ? 'T_{2}' : 'T_{1/2}',
  noun: up ? 'fordoblingskonstanten' : 'halveringskonstanten',
  time: up ? 'fordoblingstiden' : 'halveringstiden',
  name: up ? 'Fordoblingskonstanten' : 'Halveringskonstanten',
  timeName: up ? 'Fordoblingstiden' : 'Halveringstiden',
  done: up ? 'fordoblet' : 'halveret',
  /** What the function is multiplied by, and its logarithm. */
  factor: up ? '2' : t`\frac{1}{2}`,
  log: up ? t`\ln(2)` : t`\ln\left(\frac{1}{2}\right)`,
  sign: up ? 1 : -1,
});

const EXACT_WITH_LN = t`Skriv svaret eksakt med $\ln$ og uden decimaltal.`;

/** A constant percentage in words. The question is when the quantity has doubled or halved. */
const TIMES: ReadonlyArray<{ readonly text: (p: string) => RichText; readonly unit: string; readonly changes: readonly number[] }> = [
  { text: (p) => t`Antallet af celler i en bakteriekultur vokser med ${p} i timen.`, unit: 'timer', changes: [15, 20, 25, 30, 35] },
  { text: (p) => t`Elforbruget i et datacenter stiger med ${p} om året.`, unit: 'år', changes: [4, 6, 7, 8, 12] },
  { text: (p) => t`Værdien af en maskine falder med ${p} om året.`, unit: 'år', changes: [-12, -15, -18, -20, -25] },
  { text: (p) => t`Mængden af et lægemiddel i kroppen falder med ${p} i timen.`, unit: 'timer', changes: [-8, -12, -15, -18, -20] },
];

function timeFromFactor(rng: Rng): Task {
  const s = rng.chance(0.4) ? rng.pick(TIMES) : null;
  // 2 % is left out: ln 2/ln 1,02 = 35,003 looks like the whole number 35.
  const change = rng.pick(s ? s.changes : [3, 4, 5, 6, 7, 8, 12, 15, 25, 30, -2, -3, -5, -6, -8, -10, -12, -15, -20, -25, -30]);
  const up = change > 0;
  const c = direction(up);
  const b = rng.pick([3, 5, 8, 12, 20, 40, 60, 150, 250, 400]);
  const a = factorText(change);
  const size = Math.abs(change);
  const lnA = ln(growthFactor(change));
  const T = Math.log(2) / Math.abs(Math.log(1 + change / 100));
  const latex = t`${c.symbol} = \frac{${c.log}}{\ln(${a})}`;
  const ask = s ? t`Bestem ${c.time} $${c.symbol}$ i ${s.unit}.` : t`Bestem ${c.noun} $${c.symbol}$, altså hvor meget $x$ skal vokse, før $f(x)$ er ${c.done}.`;
  return {
    prompt: `${s ? `${s.text(`$${percent(size)}$`)} ` : ''}${ask} ${t`Skriv svaret eksakt eller med mindst $2$ decimaler.`}`,
    ...(s ? {} : { given: t`f(x) = ${b}\cdot ${a}^{x}` }),
    answers: buildAnswers(
      [{ kind: 'number', decimals: 2, label: `${c.symbol} =`, name: s ? `${c.timeName} i ${s.unit}` : c.name, expected: div(scale([c.sign, 1], LN2), lnA), latex }],
      [
        { id: 'expRateForLog', expr: div(LN2, num(size, 100)) },
        { id: 'expLinearDoubling', expr: up ? num(100, size) : num(50, size) },
        { id: 'expTimeInverted', expr: div(lnA, scale([c.sign, 1], LN2)) },
        ...when(!up, 'expTimeSign', () => div(LN2, lnA)),
        ...when(up, 'expPowerAsProduct', () => num(200, 100 + change)),
      ],
    ),
    hints: [
      s ? t`Find først fremskrivningsfaktoren $a$. Begyndelsesværdien er uden betydning.` : t`Tilvæksten er den samme, uanset hvor du begynder. Derfor er $b = ${b}$ uden betydning.`,
      t`Løs ligningen $${a}^{T} = ${c.factor}$, hvor $T$ er den søgte ${s ? 'tid' : 'tilvækst'}.`,
      t`Tag den naturlige logaritme på begge sider, og brug $\ln(u^T) = T\ln u$.`,
    ],
    solution: [
      ...(s ? [{ title: 'Find fremskrivningsfaktoren', latex: `a = ${factorFrom(change)}` }] : []),
      { title: 'Opstil ligningen', text: s ? t`I løbet af tiden $T$ bliver værdien ganget med $${a}^{T}$.` : t`Når $x$ vokser med $T$, bliver $f(x)$ ganget med $${a}^{T}$.`, latex: `${a}^{T} = ${c.factor}` },
      { title: 'Tag den naturlige logaritme på begge sider', latex: t`T\ln(${a}) = ${c.log}` },
      {
        title: t`Isolér $T$`,
        text: t`${up ? '' : 'Både tæller og nævner er negative, så resultatet er positivt. '}Kontrol: $${a}^{${rounded(T, 2)}} \approx ${rounded((1 + change / 100) ** Number(T.toFixed(2)), 2)}$.`,
        latex: t`${latex} \approx ${rounded(T, 2)}`,
      },
    ],
    skills: ['exp.doubling'],
  };
}

function timeFromRate(rng: Rng): Task {
  // The voltage of a capacitor has a time constant in whole seconds.
  const capacitor = rng.chance(0.35);
  const up = !capacitor && rng.chance(0.5);
  const c = direction(up);
  const [n, d] = capacitor ? ([1, rng.pick([2, 3, 4, 5, 8, 10, 20])] as const) : rng.pick<Ratio>([[1, 2], [1, 3], [1, 4], [1, 5], [1, 8], [2, 3], [3, 4], [2, 5], [3, 5], [3, 2], [5, 2], [3, 10], [2, 1], [3, 1], [4, 1]]);
  const [f, v] = capacitor ? ['U(t)', 't'] : ['f(x)', 'x'];
  const b = rng.pick(capacitor ? [5, 9, 12, 24, 48] : [3, 4, 5, 7, 12, 20, 60]);
  const T = scale([d, n], LN2);
  const value = (Math.LN2 * d) / n;
  const exponent = (name: string): string => L(scale([c.sign * n, d], sym(name)));
  return {
    prompt: capacitor
      ? t`En kondensator aflades, og spændingen over den er $U(t)$ volt efter $t$ sekunder. Bestem halveringstiden $T_{1/2}$ i sekunder. ${EXACT_WITH_LN}`
      : t`Bestem ${c.noun} $${c.symbol}$, altså hvor meget $x$ skal vokse, før $f(x)$ er ${c.done}. ${EXACT_WITH_LN}`,
    given: t`${f} = ${b}\,\mathrm{e}^{${exponent(v)}}`,
    answers: buildAnswers(
      [{ kind: 'number', exact: true, label: `${c.symbol} =`, name: capacitor ? 'Halveringstiden i sekunder' : c.name, expected: T }],
      [
        ...when(!up, 'expTimeSign', () => neg(T)),
        { id: 'expTimeInverted', expr: div(num(n, d), LN2) },
        ...when(up, 'expNoLog', () => num(2 * d, n)),
        { id: 'expTimesInsteadOfDivided', expr: scale([n, d], LN2) },
      ],
    ),
    hints: [
      t`Tallet $${b}$ er uden betydning. Hvad skal eksponentialfunktionen ganges med, når $${f}$ skal være ${c.done}?`,
      t`Løs ligningen $\mathrm{e}^{${exponent('T')}} = ${c.factor}$, hvor $T$ er den søgte ${capacitor ? 'tid' : 'tilvækst'}.`,
      t`Tag den naturlige logaritme på begge sider${up ? t`: $${exponent('T')} = \ln(2)$` : t`, og brug, at $\ln\left(\frac{1}{2}\right) = -\ln(2)$`}.`,
    ],
    solution: [
      { title: 'Opstil ligningen', text: t`Når $${v}$ vokser med $T$, bliver $${f}$ ganget med $\mathrm{e}^{${exponent('T')}}$.`, latex: t`\mathrm{e}^{${exponent('T')}} = ${c.factor}` },
      { title: 'Tag den naturlige logaritme på begge sider', latex: `${exponent('T')} = ${c.log}${up ? '' : t` = -\ln(2)`}` },
      { title: t`Isolér $T$`, text: t`Kontrol: $\mathrm{e}^{${L(num(c.sign * n, d))}\cdot ${rounded(value)}} \approx ${rounded(Math.exp(((c.sign * n) / d) * Number(value.toFixed(3))), 2)}$.`, latex: t`${c.symbol} = ${L(T)} \approx ${rounded(value)}` },
    ],
    skills: ['exp.doubling'],
  };
}

function rateFromTime(rng: Rng): Task {
  const up = rng.chance(0.4);
  const c = direction(up);
  const T = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 24]);
  const [unit, plural] = rng.pick([['time', 'timer'], ['minut', 'minutter'], ['døgn', 'døgn'], ['år', 'år']] as const);
  const k = scale([c.sign, T], LN2);
  return {
    prompt: t`En størrelse bliver ${c.done}, hver gang der går $${T}$ ${plural}. Den beskrives ved $f(t) = b\,\mathrm{e}^{kt}$, hvor $t$ er tiden i ${plural}. Bestem $k$. ${EXACT_WITH_LN}`,
    answers: buildAnswers(
      [{ kind: 'number', exact: true, label: 'k =', name: `Konstanten k pr. ${unit}`, expected: k }],
      [
        { id: 'expRateSign', expr: scale([-c.sign, T], LN2) },
        { id: 'expTimeInverted', expr: div(num(c.sign * T), LN2) },
        { id: 'expTimesInsteadOfDivided', expr: scale([c.sign * T, 1], LN2) },
        { id: 'expFactorForRate', expr: pow(up ? num(2) : num(1, 2), num(1, T)) },
        { id: 'expLinearDoubling', expr: up ? num(1, T) : num(-1, 2 * T) },
      ],
    ),
    hints: [
      t`Når $t$ vokser med $${T}$, skal $\mathrm{e}^{kt}$ blive ganget med $${c.factor}$.`,
      t`Løs ligningen $\mathrm{e}^{${T}k} = ${c.factor}$.`,
      t`Tag den naturlige logaritme på begge sider${up ? t`: $${T}k = \ln(2)$` : t`, og brug, at $\ln\left(\frac{1}{2}\right) = -\ln(2)$`}.`,
    ],
    solution: [
      { title: 'Opstil ligningen', text: t`Efter $${T}$ ${plural} er $f$ ganget med $\mathrm{e}^{${T}k}$.`, latex: t`\mathrm{e}^{${T}k} = ${c.factor}` },
      { title: 'Tag den naturlige logaritme på begge sider', latex: `${T}k = ${c.log}${up ? '' : t` = -\ln(2)`}` },
      { title: t`Isolér $k$`, text: up ? t`$k$ er positiv, fordi størrelsen vokser.` : t`$k$ er negativ, fordi størrelsen falder.`, latex: t`k = ${L(k)} \approx ${rounded((c.sign * Math.LN2) / T, 4)}` },
    ],
    skills: ['exp.doubling'],
  };
}

/** Half-lives of substances an engineer or a patient may meet, rounded to whole numbers. */
const SUBSTANCES = [
  { text: 'Halveringstiden for jod-131 er', time: 8, unit: 'døgn' },
  { text: 'Halveringstiden for technetium-99m er', time: 6, unit: 'timer' },
  { text: 'Halveringstiden for fluor-18 er', time: 110, unit: 'minutter' },
  { text: 'Halveringstiden for cæsium-137 er', time: 30, unit: 'år' },
  { text: 'Halveringstiden for tritium er omtrent', time: 12, unit: 'år' },
  { text: 'Halveringstiden for koffein i kroppen er omtrent', time: 5, unit: 'timer' },
  { text: 'Et lægemiddel har halveringstiden', time: 3, unit: 'timer' },
] as const;

function remainingShare(rng: Rng): Task {
  const s = rng.pick(SUBSTANCES);
  const n = rng.int(2, 6);
  const share = num(1, 2 ** n);
  return {
    prompt: t`${s.text} $${s.time}$ ${s.unit}. Hvor stor en andel $A$ er der tilbage efter $${n * s.time}$ ${s.unit}? Skriv andelen som en uforkortelig brøk.`,
    answers: buildAnswers(
      [{ ...exactNumber(share), label: 'A =', name: 'Andelen A, der er tilbage', expected: share }],
      [
        ...when(n === 2, 'expLinearHalving', () => num(0)),
        { id: 'expDecayedShare', expr: num(2 ** n - 1, 2 ** n) },
        { id: 'expHalvingTimes', expr: num(1, 2 * n) },
      ],
    ),
    hints: ['Hvor mange gange når mængden at blive halveret?', t`Antallet af halveringer er $\frac{${n * s.time}}{${s.time}}$.`, t`Hver halvering ganger det, der er tilbage, med $\frac{1}{2}$. Hvad giver det efter $${n}$ halveringer?`],
    solution: [
      { title: 'Tæl halveringerne', latex: t`n = \frac{${n * s.time}}{${s.time}} = ${n}` },
      { title: t`Gang med $\frac{1}{2}$ for hver halvering`, text: t`Det er $${percent(100 / 2 ** n)}$ af det, der var fra begyndelsen.`, latex: t`A = \left(\frac{1}{2}\right)^{${n}} = ${L(share)}` },
    ],
    skills: ['exp.doubling'],
  };
}

function timeFromShare(rng: Rng): Task {
  const n = rng.int(2, 5);
  const T = rng.pick([3, 5, 6, 7, 9, 10, 12, 14, 20]);
  const [unit, what] = rng.pick([['timer', 'aktiviteten af et radioaktivt stof'], ['døgn', 'aktiviteten af et radioaktivt stof'], ['minutter', 'mængden af et stof i en reaktor']] as const);
  const share = L(num(1, 2 ** n));
  return {
    prompt: t`I løbet af $${n * T}$ ${unit} er ${what} faldet til $${share}$ af begyndelsesværdien. Den aftager eksponentielt. Bestem halveringstiden $T_{1/2}$ i ${unit}.`,
    answers: buildAnswers(
      [{ ...exactNumber(num(T)), label: 'T_{1/2} =', name: `Halveringstiden i ${unit}`, expected: num(T) }],
      [
        { id: 'expShareDivided', expr: num(n * T, 2 ** n) },
        { id: 'expLinearDoubling', expr: num(n * T * 2 ** (n - 1), 2 ** n - 1) },
      ],
    ),
    hints: [
      'Hvor mange halveringer skal der til, før andelen er så lille?',
      t`Skriv andelen som en potens: $${share} = \left(\frac{1}{2}\right)^n$. Hvad er $n$?`,
      t`De $n$ halveringstider varer tilsammen $${n * T}$ ${unit}.`,
    ],
    solution: [
      { title: t`Skriv andelen som en potens af $\frac{1}{2}$`, latex: t`${share} = \left(\frac{1}{2}\right)^{${n}}` },
      { title: 'Fordel tiden på halveringerne', text: t`Der er $${n}$ lige lange halveringstider på $${n * T}$ ${unit}.`, latex: t`T_{1/2} = \frac{${n * T}}{${n}} = ${T}` },
    ],
    skills: ['exp.doubling'],
  };
}

// ---------- The form with e ----------

/** From b·a^(cx) to b·e^(kx): find k = c·ln a. */
function rateFromBase(rng: Rng): Task {
  const kind = rng.weighted([['decimal', 4], ['plain', 3], ['scaled', 4]] as const);
  const rounding = kind === 'decimal';
  const [p, q] = rng.pick<Ratio>(
    // So far from 1 that the growth rate is not a rounding of k.
    kind === 'decimal' ? [112, 115, 118, 125, 135, 140, 88, 85, 82, 75, 70, 65, 60].map((n) => [n, 100] as const)
    : kind === 'plain' ? [[2, 1], [3, 1], [5, 1], [7, 1], [10, 1], [1, 2], [1, 3], [2, 5], [3, 4], [5, 2], [3, 2], [2, 3]]
    : [[2, 1], [3, 1], [5, 1], [6, 1], [7, 1], [10, 1]],
  );
  const c: Ratio = kind === 'scaled' ? rng.pick<Ratio>([[1, 2], [1, 3], [1, 4], [1, 5], [2, 1], [3, 1], [-1, 1], [-2, 1], [-1, 2], [-1, 3]]) : [1, 1];
  const b = rng.pick([2, 4, 5, 6, 7, 8, 12, 30, 150].filter((v) => v !== p));
  const a = num(p, q);
  const k = scale(c, ln(a));
  const value = (c[0] / c[1]) * Math.log(p / q);
  // A decimal base is written by hand, since the engine would print a fraction.
  const base = rounding ? decimal(p / q) : L(a);
  const log = rounding ? t`\ln(${base})` : L(ln(a));
  const exponent = L(scale(c, X));
  const power = rounding ? `${base}^{x}` : L(pow(a, scale(c, X)));
  const kx = rounding ? `x${log}` : L(scale(c, mul(X, ln(a))));
  return {
    prompt: t`Skriv $f(x)$ på formen $${b}\,\mathrm{e}^{kx}$. Hvad er $k$? ${rounding ? t`Skriv tallet eksakt eller med mindst $4$ decimaler.` : EXACT_WITH_LN}`,
    given: `f(x) = ${rounding ? t`${b}\cdot ${power}` : L(mul(num(b), pow(a, scale(c, X))))}`,
    answers: buildAnswers(
      [{ kind: 'number', ...(rounding ? { decimals: 4, latex: `k = ${log}` } : { exact: true }), label: 'k =', name: 'Konstanten k', expected: k }],
      [
        ...when(kind !== 'scaled', 'expRateAsK', () => num(p - q, q)),
        { id: 'expBaseAsK', expr: num(c[0] * p, c[1] * q) },
        ...when(kind === 'scaled', 'expScaleForgotten', () => ln(a)),
        ...when(kind === 'scaled', 'expScaleForgotten', () => scale(inverse(c), ln(a))),
      ],
    ),
    hints: [
      t`Skriv grundtallet som en potens af $\mathrm{e}$. Hvilken eksponent giver $${base}$?`,
      t`Brug $${base} = \mathrm{e}^{${log}}$ og reglen $(\mathrm{e}^u)^v = \mathrm{e}^{uv}$.`,
      t`$${power} = \mathrm{e}^{${kx}}$. Aflæs det, $x$ er ganget med.`,
    ],
    solution: [
      { title: t`Skriv grundtallet som en potens af $\mathrm{e}$`, latex: t`${base} = \mathrm{e}^{${log}}` },
      { title: 'Gang eksponenterne', latex: t`${power} = \left(\mathrm{e}^{${log}}\right)^{${exponent}} = \mathrm{e}^{${kx}}` },
      {
        title: t`Aflæs $k$`,
        text: `${value > 0 ? t`$k$ er positiv, så $f$ vokser.` : t`$k$ er negativ, så $f$ aftager.`}${rounding ? t` Læg mærke til, at $k$ ikke er det samme som vækstraten $${decimal((p - q) / q)}$.` : ''}`,
        latex: t`k = ${rounding ? log : L(k)} \approx ${rounded(value, rounding ? 4 : 3)}`,
      },
    ],
    skills: ['exp.growth'],
  };
}

/** What stands in front of x in the exponent, the base it leads to, and the ways to get it wrong. */
interface Rate {
  readonly k: Expr;
  /** The exponent kx as it is displayed. */
  readonly exponent: string;
  readonly a: Expr;
  /** k written as one logarithm. */
  readonly collected: string;
  readonly mistakes: readonly MistakePattern[];
}

/** p·ln q with p = 2, 3, −1 or −2. */
function multipleRate(rng: Rng): Rate {
  const p = rng.pick([2, 3, -1, -2]);
  // 2·2 = 2² and 4² = 2⁴, so a wrong rule would give the right answer.
  const q = rng.pick(p === 3 ? [2, 3, 5] : p === 2 ? [3, 5, 6, 7] : [3, 4, 5, 6]);
  const size = q ** Math.abs(p);
  const a = p < 0 ? num(1, size) : num(size);
  return {
    k: scale([p, 1], ln(num(q))),
    exponent: L(scale([p, 1], mul(X, ln(num(q))))),
    a,
    collected: t`\ln(${q}^{${p}}) = ${L(ln(a))}`,
    mistakes: powerMistakes(p, q),
  };
}

/** Half of the logarithm of a square. */
function halfRate(rng: Rng): Rate {
  const q = rng.int(3, 9);
  return {
    k: scale([1, 2], ln(num(q * q))),
    exponent: L(scale([1, 2], mul(X, ln(num(q * q))))),
    a: num(q),
    collected: t`\ln\left(\sqrt{${q * q}}\right) = \ln(${q})`,
    mistakes: [{ id: 'expCoefficientAsFactor', expr: num(q * q, 2) }, { id: 'expCoefficientIgnored', expr: num(q * q) }],
  };
}

/** ln u − ln v or ln u + ln v */
function combinedRate(rng: Rng): Rate {
  const minus = rng.chance(0.7);
  const [u, v] = rng.pick<Ratio>(minus ? [[5, 2], [7, 3], [3, 4], [2, 5], [5, 3], [9, 2], [3, 8], [7, 4]] : [[2, 5], [3, 4], [2, 7], [3, 5]]);
  const a = minus ? num(u, v) : num(u * v);
  const k = minus ? sub(ln(num(u)), ln(num(v))) : add(ln(num(u)), ln(num(v)));
  return {
    k,
    exponent: t`(${L(k)})x`,
    a,
    collected: `${minus ? '' : t`\ln(${u}\cdot ${v}) = `}${L(ln(a))}`,
    mistakes: minus ? [{ id: 'expLogDifference', expr: num(u - v) }, { id: 'expLogOrder', expr: num(v, u) }] : [{ id: 'expLogSum', expr: num(u + v) }],
  };
}

/** From b·e^(kx), where k is built from logarithms, back to b·a^x. */
function baseFromRate(rng: Rng): Task {
  const b = rng.pick([2, 3, 4, 5, 7, 8, 20]);
  const { k, exponent, a, collected, mistakes } = rng.weighted([[multipleRate, 5], [halfRate, 2], [combinedRate, 4]])(rng);
  return {
    prompt: t`Skriv $f(x)$ på formen $${b}\cdot a^x$. Hvad er $a$? Skriv tallet som et helt tal eller en uforkortelig brøk.`,
    given: t`f(x) = ${b}\,\mathrm{e}^{${exponent}}`,
    answers: buildAnswers([{ ...exactNumber(a), label: 'a =', name: 'Fremskrivningsfaktoren a', expected: a }], mistakes),
    hints: [
      t`$\mathrm{e}^{kx} = \left(\mathrm{e}^{k}\right)^x$, så $a = \mathrm{e}^{k}$.`,
      t`Her er $k = ${L(k)}$. Skriv det som én logaritme.`,
      t`$${L(k)} = ${collected}$. Brug nu $\mathrm{e}^{\ln u} = u$.`,
    ],
    solution: [
      { title: t`Aflæs $k$`, text: t`$k$ er det, $x$ er ganget med i eksponenten.`, latex: `k = ${L(k)}` },
      { title: 'Skriv det som én logaritme', latex: `k = ${collected}` },
      { title: t`Beregn $a = \mathrm{e}^k$`, latex: t`a = \mathrm{e}^{${L(ln(a))}} = ${L(a)}` },
    ],
    skills: ['exp.growth'],
  };
}

/** The change per step from k: close to k, but not equal to it. */
function percentFromRate(rng: Rng): Task {
  const b = rng.pick([2, 3, 5, 8, 20, 60, 150]);
  const k = rng.pick([2, 3, 4, 5, 6, 8, 10, 15, 20, -2, -3, -4, -5, -6, -8, -10, -15, -20]);
  const rate = decimal(k / 100);
  const a = Math.exp(k / 100);
  const factor = exp(num(k, 100));
  const p = mul(num(100), sub(factor, num(1)));
  const latex = t`p = 100\left(\mathrm{e}^{${rate}} - 1\right)`;
  return {
    prompt: t`Hvor mange procent ændrer $f(x)$ sig, hver gang $x$ vokser med $1$? Skriv tallet eksakt eller med mindst $2$ decimaler og uden procenttegn. Skriv et fald som et negativt tal.`,
    given: t`f(x) = ${b}\,\mathrm{e}^{${rate}x}`,
    answers: buildAnswers(
      [{ kind: 'number', decimals: 2, label: 'p =', name: 'Ændringen i procent', expected: p, latex }],
      [
        { id: 'expKAsPercent', expr: num(k) },
        { id: 'expFactorAsPercent', expr: mul(num(100), factor) },
        { id: 'expRateNotPercent', expr: sub(factor, num(1)) },
        ...when(k < 0, 'expSignForgotten', () => neg(p)),
      ],
    ),
    hints: [
      t`Hvad bliver $f(x)$ ganget med, når $x$ vokser med $1$?`,
      t`Fremskrivningsfaktoren er $a = \mathrm{e}^{${rate}}$.`,
      t`Træk $1$ fra $a$, og gang med $100$.`,
    ],
    solution: [
      { title: 'Find fremskrivningsfaktoren', text: t`Når $x$ vokser med $1$, bliver $f(x)$ ganget med $\mathrm{e}^{${rate}}$.`, latex: t`a = \mathrm{e}^{${rate}} \approx ${rounded(a, 5)}` },
      {
        title: 'Oversæt til procent',
        text: t`${k > 0 ? 'Stigningen er lidt større' : 'Faldet er lidt mindre'} end de $${Math.abs(k)}\,\%$, man kunne tro ud fra $k$.`,
        latex: t`${latex} \approx ${rounded(100 * (a - 1), 2)}`,
      },
    ],
    skills: ['exp.growth'],
  };
}

export const growthLevels: Levels = {
  1: (rng) => rng.weighted([[growthModel, 5], [readChange, 2], [totalChange, 3], [changePerStep, 2], [valueBefore, 2]])(rng),
  2: twoPoints,
  3: (rng) => rng.weighted([[timeFromFactor, 4], [timeFromRate, 3], [rateFromTime, 2], [remainingShare, 2], [timeFromShare, 1]])(rng),
  4: (rng) => rng.weighted([[rateFromBase, 5], [baseFromRate, 4], [percentFromRate, 2]])(rng),
};
