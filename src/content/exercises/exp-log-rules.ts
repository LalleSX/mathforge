/** The rules for logarithms: with numbers, without a calculator and with a variable. */
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, E, exp, fn, ln, mul, num, pow, sub } from '@/engine/expressions/expr.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { RichText } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, L } from './build.ts';
import type { Levels, Ratio, Task } from './exp-log-shared.ts';
import { exactNumber, powerMistakes, scale, unlessSame, when } from './exp-log-shared.ts';

const t = String.raw;
const log10 = (e: Expr): Expr => fn('log10', e);

// ---------- Collecting terms ----------

/** c·ln(arg), where c is ±1, ±2, ±3 or ½. */
interface LogTerm {
  readonly c: number;
  readonly arg: number;
}

/** The number inside the logarithm once the factor has become an exponent. */
const raised = (c: number, arg: number): number => Math.round(arg ** Math.abs(c));
/** A factor in front that would give the right answer even with the wrong rule: 2·2 = 2². */
const hidesMistake = (c: number, arg: number): boolean => Math.abs(c) !== 1 && Math.abs(c) * arg === raised(c, arg);

/** Logarithms added term by term, with the sign of each coefficient between the terms. */
function logSum(terms: ReadonlyArray<readonly [c: number, log: string]>): string {
  return terms
    .map(([c, log], i) => {
      const size = Math.abs(c) === 0.5 ? t`\frac{1}{2}` : Math.abs(c) === 1 ? '' : String(Math.abs(c));
      const sign = c < 0 ? '-' : '+';
      return `${i ? ` ${sign} ` : c < 0 ? '-' : ''}${size}${log}`;
    })
    .join('');
}

/** Factors with sign 1 above and sign −1 below one fraction line. */
function fractionOf(factors: ReadonlyArray<readonly [sign: number, text: string]>): string {
  const side = (sign: number): string => factors.filter(([s]) => s === sign).map(([, text]) => text).join(t`\cdot `);
  return side(-1) ? t`\frac{${side(1)}}{${side(-1)}}` : side(1);
}

/** The value of such a product. Halves are allowed. */
function productOf(factors: ReadonlyArray<readonly [sign: number, value: number]>): Expr {
  let [n, d] = [1, 1];
  for (const [sign, value] of factors) {
    const [top, bottom] = Number.isInteger(value) ? [value, 1] : [Math.round(2 * value), 2];
    n *= sign > 0 ? top : bottom;
    d *= sign > 0 ? bottom : top;
  }
  return num(n, d);
}

const LOG_SUMS: ReadonlyArray<readonly [(rng: Rng) => LogTerm[], number]> = [
  [(rng) => [{ c: rng.pick([2, 3]), arg: rng.int(2, 5) }, { c: 1, arg: rng.int(2, 7) }], 4],
  [(rng) => [{ c: rng.pick([2, 3]), arg: rng.int(2, 6) }, { c: -1, arg: rng.int(2, 9) }], 4],
  [(rng) => [{ c: 0.5, arg: rng.pick([9, 16, 25, 36, 49, 64, 100]) }, { c: rng.pick([1, -1]), arg: rng.int(2, 7) }], 3],
  [(rng) => [{ c: 1, arg: rng.pick([6, 8, 10, 12, 15]) }, { c: 1, arg: rng.pick([3, 4, 5, 6, 9]) }, { c: -1, arg: rng.int(2, 5) }], 2],
  [(rng) => [{ c: 1, arg: rng.pick([12, 18, 20, 24, 40, 45, 50]) }, { c: -2, arg: rng.int(3, 5) }], 2],
  [(rng) => [{ c: 2, arg: rng.pick([4, 5, 6, 8, 10]) }, { c: rng.pick([-2, -3]), arg: rng.pick([2, 3]) }], 2],
  [(rng) => [{ c: 3, arg: 2 }, { c: 2, arg: rng.pick([3, 5]) }, { c: -1, arg: rng.pick([4, 6, 10]) }], 1],
];

function collectLogs(rng: Rng): Task {
  for (;;) {
    const terms = rng.weighted(LOG_SUMS)(rng);
    const parts = terms.map(({ c, arg }) => [Math.sign(c), raised(c, arg)] as const);
    const a = productOf(parts);
    const minus = parts.some(([sign]) => sign < 0);
    // No answer 1, no unwieldy numbers and no two terms that could be joined at once.
    if (a.kind !== 'num' || a.value.n === a.value.d || a.value.n > 200n) continue;
    if (new Set(terms.map((x) => x.arg)).size < terms.length || new Set(parts.map(([, v]) => v)).size < parts.length) continue;
    if (terms.some((x) => hidesMistake(x.c, x.arg))) continue;

    const name = rng.weighted([[t`\ln`, 3], [t`\log`, 1]]);
    const log = (x: string): string => (x.includes(t`\frac`) || x.includes(t`\sqrt`) ? t`${name}\left(${x}\right)` : `${name}(${x})`);
    const factors = terms.filter((x) => Math.abs(x.c) !== 1);
    const moved = logSum(parts.map(([sign, v]) => [sign, log(String(v))]));
    const inside = fractionOf(parts.map(([sign, v]) => [sign, String(v)]));
    const total = parts.reduce((acc, [sign, v]) => acc + sign * v, 0);
    return {
      prompt: t`Bestem tallet $a$. Skriv det som et helt tal eller en uforkortelig brøk.${name === t`\log` ? t` $\log$ er titalslogaritmen.` : ''}`,
      given: `${logSum(terms.map((x) => [x.c, log(String(x.arg))]))} = ${log('a')}`,
      answers: buildAnswers(
        [{ ...exactNumber(a), label: 'a =', name: 'Tallet a', expected: a }],
        [
          ...when(factors.length > 0, 'expLogCoefficient', () => productOf(terms.map((x) => [Math.sign(x.c), Math.abs(x.c) * x.arg]))),
          ...when(total > 0, minus ? 'expLogDifference' : 'expLogSum', () => num(total)),
          ...when(minus, 'expLogMinusIgnored', () => productOf(parts.map(([, v]) => [1, v]))),
          ...when(minus, 'expLogOrder', () => productOf(parts.map(([sign, v]) => [-sign, v]))),
        ],
      ),
      hints: [
        'Skriv venstre side som én logaritme. Så skal tallene inde i de to logaritmer være ens.',
        factors.length ? t`Gør først ${factors.length > 1 ? 'faktorerne til eksponenter' : 'faktoren til en eksponent'}: $p${name} u = ${name}(u^p)$.` : t`Brug $${name} u + ${name} v = ${name}(uv)$ og $${name} u - ${name} v = ${name}\frac{u}{v}$.`,
        factors.length ? t`Venstre side bliver $${moved}$. ${minus ? 'Et minus betyder, at der skal divideres.' : 'Et plus betyder, at der skal ganges.'}` : t`Venstre side bliver $${log(inside)}$.`,
      ],
      solution: [
        ...(factors.length ? [{
          title: factors.length > 1 ? 'Gør faktorerne til eksponenter' : 'Gør faktoren til en eksponent',
          latex: factors.map((x) => `${logSum([[Math.abs(x.c), log(String(x.arg))]])} = ${log(x.c === 0.5 ? t`\sqrt{${x.arg}}` : `${x.arg}^{${Math.abs(x.c)}}`)} = ${log(String(raised(x.c, x.arg)))}`).join(t`, \qquad `),
        }] : []),
        { title: 'Saml til én logaritme', text: minus ? 'Et led med minus havner i nævneren.' : 'En sum af logaritmer er logaritmen af produktet.', latex: `${moved} = ${log(inside)}${unlessSame(log(inside), log(L(a)))}` },
        { title: t`Aflæs $a$`, text: 'Logaritmen er voksende, så to logaritmer er kun ens, når tallene er ens.', latex: `a = ${L(a)}` },
      ],
      skills: ['log.rules'],
    };
  }
}

// ---------- Without a calculator ----------

interface Evaluation {
  /** The expression as displayed. */
  readonly given: string;
  readonly value: Ratio;
  readonly mistakes: readonly MistakePattern[];
  readonly hints: readonly RichText[];
  readonly solution: Task['solution'];
}

/** ln(e³·√e) and ln(e³/√e) */
function logOfRoots(rng: Rng): Evaluation {
  const n = rng.int(2, 6);
  const m = rng.weighted([[2, 3], [3, 1]] as const);
  const sign = rng.pick([1, -1]);
  const radical = pow(E, num(1, m));
  const inner = sign > 0 ? mul(exp(num(n)), radical) : div(exp(num(n)), radical);
  const value: Ratio = [n * m + sign, m];
  const exponent = L(num(...value));
  return {
    given: L(ln(inner)),
    value,
    mistakes: [
      ...when(sign > 0, 'expExponentsMultiplied', () => num(n, m)),
      { id: 'expRootAsSquare', expr: num(n + sign * m) },
      ...when(sign < 0, 'expLogMinusIgnored', () => num(n * m + 1, m)),
    ],
    hints: [
      t`Skriv det, der står i logaritmen, som én potens af $\mathrm{e}$.`,
      t`$${L(radical)} = \mathrm{e}^{\frac{1}{${m}}}$. ${sign > 0 ? 'I et produkt lægges eksponenterne sammen.' : 'I en brøk trækkes nævnerens eksponent fra.'}`,
      t`Du får $\ln\left(\mathrm{e}^{${n} ${sign > 0 ? '+' : '-'} \frac{1}{${m}}}\right)$. Brug nu $\ln(\mathrm{e}^u) = u$.`,
    ],
    solution: [
      { title: t`Skriv det hele som én potens af $\mathrm{e}$`, latex: t`${L(inner)} = \mathrm{e}^{${n} ${sign > 0 ? '+' : '-'} \frac{1}{${m}}} = \mathrm{e}^{${exponent}}` },
      { title: 'Logaritmen er eksponenten', latex: t`A = \ln\left(\mathrm{e}^{${exponent}}\right) = ${exponent}` },
    ],
  };
}

/** ln(1/e²) and ln(1/√e) */
function logOfReciprocal(rng: Rng): Evaluation {
  const [n, d] = rng.pick<Ratio>([[2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [1, 3]]);
  const below = d === 1 ? exp(num(n)) : pow(E, num(n, d));
  const value = L(num(-n, d));
  return {
    given: L(ln(div(num(1), below))),
    value: [-n, d],
    mistakes: [{ id: 'expReciprocalLog', expr: num(d, n) }, { id: 'expLogSignForgotten', expr: num(n, d) }, ...when(d > 1, 'expRootAsSquare', () => num(-d))],
    hints: [t`Skriv brøken som én potens af $\mathrm{e}$.`, t`Brug $\frac{1}{\mathrm{e}^u} = \mathrm{e}^{-u}$.`, t`${d === 1 ? '' : t`$${L(below)} = \mathrm{e}^{\frac{1}{${d}}}$, så `}${d === 1 ? 'Brøken' : 'brøken'} er $\mathrm{e}^{${value}}$. Hvad er logaritmen af den?`],
    solution: [
      { title: t`Skriv brøken som en potens af $\mathrm{e}$`, latex: t`${L(div(num(1), below))} = \mathrm{e}^{${value}}` },
      { title: 'Logaritmen er eksponenten', latex: t`A = \ln\left(\mathrm{e}^{${value}}\right) = ${value}` },
    ],
  };
}

/** e^(2 ln 3) and e^(−2 ln 3) */
function powerOfMultiple(rng: Rng): Evaluation {
  const p = rng.pick([2, 3, -1, -2]);
  const q = rng.pick(p === 3 ? [2, 3, 4, 5] : p === 2 ? [3, 5, 6, 7, 8, 9, 10] : [2, 3, 4, 5, 6, 7]);
  const size = q ** Math.abs(p);
  const exponent = scale([p, 1], ln(num(q)));
  const value: Ratio = p < 0 ? [1, size] : [size, 1];
  return {
    given: L(exp(exponent)),
    value,
    mistakes: powerMistakes(p, q),
    hints: [
      t`$\mathrm{e}^x$ og $\ln x$ ophæver hinanden, men kun når $\ln$ står alene i eksponenten.`,
      t`Gør $${p}$ til en eksponent inde i logaritmen: $p\ln u = \ln(u^p)$.`,
      t`$${L(exponent)} = \ln(${q}^{${p}})$. Brug nu $\mathrm{e}^{\ln u} = u$.`,
    ],
    solution: [
      { title: 'Gør faktoren til en eksponent', latex: t`${L(exponent)} = \ln(${q}^{${p}}) = ${L(ln(num(...value)))}` },
      { title: t`Brug $\mathrm{e}^{\ln u} = u$`, latex: t`A = \mathrm{e}^{${L(ln(num(...value)))}} = ${L(num(...value))}` },
    ],
  };
}

/** e^(½ ln 9) */
function powerOfHalf(rng: Rng): Evaluation {
  const q = rng.int(3, 10);
  return {
    given: L(exp(mul(num(1, 2), ln(num(q * q))))),
    value: [q, 1],
    mistakes: [{ id: 'expCoefficientAsFactor', expr: num(q * q, 2) }, { id: 'expCoefficientIgnored', expr: num(q * q) }],
    hints: [t`Gør $\frac{1}{2}$ til en eksponent inde i logaritmen.`, t`$\frac{1}{2}\ln u = \ln(u^{1/2}) = \ln\sqrt{u}$.`, t`Hvad er $\sqrt{${q * q}}$? Brug derefter $\mathrm{e}^{\ln u} = u$.`],
    solution: [
      { title: 'Gør faktoren til en eksponent', latex: t`\frac{1}{2}\ln(${q * q}) = \ln\left(\sqrt{${q * q}}\right) = \ln(${q})` },
      { title: t`Brug $\mathrm{e}^{\ln u} = u$`, latex: t`A = \mathrm{e}^{\ln(${q})} = ${q}` },
    ],
  };
}

/** e^(ln 3 + ln 4) and e^(ln 5 − ln 2) */
function powerOfSum(rng: Rng): Evaluation {
  const plus = rng.chance(0.4);
  const [u, v, value] = rng.pick<readonly [number, number, Ratio]>(
    plus
      ? [[3, 4, [12, 1]], [2, 7, [14, 1]], [3, 5, [15, 1]], [5, 6, [30, 1]], [4, 7, [28, 1]]]
      : [[5, 2, [5, 2]], [3, 4, [3, 4]], [7, 3, [7, 3]], [2, 5, [2, 5]], [12, 4, [3, 1]], [18, 3, [6, 1]]],
  );
  const exponent = plus ? add(ln(num(u)), ln(num(v))) : sub(ln(num(u)), ln(num(v)));
  const result = plus ? t`${u}\cdot ${v}` : t`\frac{${u}}{${v}}`;
  return {
    given: L(exp(exponent)),
    value,
    mistakes: [{ id: 'expPowerSum', expr: num(plus ? u + v : u - v) }, ...when(!plus, 'expLogOrder', () => num(v, u))],
    hints: [t`Der står en ${plus ? 'sum' : 'forskel'} i eksponenten. Hvilken potensregel hører til?`, plus ? t`$\mathrm{e}^{u + v} = \mathrm{e}^u\cdot \mathrm{e}^v$.` : t`$\mathrm{e}^{u - v} = \frac{\mathrm{e}^u}{\mathrm{e}^v}$.`, t`$\mathrm{e}^{\ln(${u})} = ${u}$ og $\mathrm{e}^{\ln(${v})} = ${v}$.`],
    solution: [
      { title: 'Del potensen op', latex: `${L(exp(exponent))} = ${plus ? t`\mathrm{e}^{\ln(${u})}\cdot \mathrm{e}^{\ln(${v})}` : t`\frac{\mathrm{e}^{\ln(${u})}}{\mathrm{e}^{\ln(${v})}}`}` },
      { title: t`Brug $\mathrm{e}^{\ln u} = u$`, latex: `A = ${result}${unlessSame(result, L(num(...value)))}` },
    ],
  };
}

/** 10ⁿ for n ≥ 0, with a thin space from 10 000 and up. */
const powerOfTen = (n: number): string => (n < 4 ? String(10 ** n) : t`${10 ** (n - 3)}\,000`);

/** log 1000 and log 0,01 */
function logOfPowerOfTen(rng: Rng): Evaluation {
  const n = rng.pick([2, 3, 4, 5, -2, -3, -4]);
  const number = n < 0 ? `0{,}${'0'.repeat(-n - 1)}1` : powerOfTen(n);
  return {
    given: t`\log(${number})`,
    value: [n, 1],
    mistakes: [
      ...when(n > 0, 'expLogAsDivision', () => num(10 ** (n - 1))),
      ...when(n < 0, 'expLogSignForgotten', () => num(-n)),
      { id: 'expDigitsCounted', expr: num(n > 0 ? n + 1 : n - 1) },
    ],
    hints: [
      'Titalslogaritmen svarer på et spørgsmål: Hvilken eksponent skal $10$ have for at give tallet?',
      t`Skriv $${number}$ som en potens af $10$.`,
      n > 0 ? t`Tæl nullerne: $10^1 = 10$, $10^2 = 100$ og så videre.` : t`Tæl pladserne efter kommaet: $10^{-1} = 0{,}1$, $10^{-2} = 0{,}01$ og så videre.`,
    ],
    solution: [
      { title: t`Skriv tallet som en potens af $10$`, latex: `${number} = 10^{${n}}` },
      { title: 'Logaritmen er eksponenten', latex: t`A = \log(10^{${n}}) = ${n}` },
    ],
  };
}

/** log 20 + log 5 and log 300 − log 3 */
function sumOfLogs(rng: Rng): Evaluation {
  const plus = rng.chance(0.6);
  const [u, v, n] = rng.pick<readonly [number, number, number]>(
    plus
      ? [[20, 5, 2], [4, 25, 2], [50, 2, 2], [40, 25, 3], [200, 5, 3], [125, 8, 3], [500, 20, 4]]
      : [[300, 3, 2], [700, 7, 2], [6, 600, -2], [5000, 5, 3], [3, 300, -2], [40, 4000, -2]],
  );
  const power = n < 0 ? L(num(1, 10 ** -n)) : powerOfTen(n);
  const inside = plus ? t`${u}\cdot ${v}` : t`\frac{${u}}{${v}}`;
  const log = (x: string): string => (x.includes(t`\frac`) ? t`\log\left(${x}\right)` : t`\log(${x})`);
  return {
    given: t`\log(${u}) ${plus ? '+' : '-'} \log(${v})`,
    value: [n, 1],
    mistakes: plus
      ? [{ id: 'expLogSum', expr: log10(num(u + v)) }]
      : [...when(u > v, 'expLogDifference', () => log10(num(u - v))), { id: 'expLogOrder', expr: num(-n) }],
    hints: [
      'De to logaritmer er ikke pæne hver for sig, så saml dem til én.',
      plus ? 'En sum af logaritmer er logaritmen af et produkt.' : 'En forskel mellem to logaritmer er logaritmen af en brøk.',
      t`$${inside} = ${power}$. Hvilken potens af $10$ er det?`,
    ],
    solution: [
      { title: 'Saml til én logaritme', latex: t`\log(${u}) ${plus ? '+' : '-'} \log(${v}) = ${log(inside)} = ${log(power)}` },
      { title: t`Skriv tallet som en potens af $10$`, latex: t`A = \log(10^{${n}}) = ${n}` },
    ],
  };
}

/** ln 8 / ln 2 */
function quotientOfLogs(rng: Rng): Evaluation {
  const [c, i, j] = rng.pick<readonly [number, number, number]>([[2, 3, 1], [2, 4, 1], [2, 5, 1], [3, 3, 1], [3, 4, 1], [5, 3, 1], [2, 3, 2], [2, 2, 3], [2, 5, 2], [3, 3, 2], [3, 2, 3], [2, 1, 3], [2, 1, 4], [3, 1, 2], [5, 2, 3]]);
  const [u, v] = [c ** i, c ** j];
  const lnC = ln(num(c));
  const rewrite = (x: number, k: number): string => t`\ln(${x}) = \ln(${c}^{${k}}) = ${k}\ln(${c})`;
  const powers = [[u, i], [v, j]].filter(([, k]) => k !== 1) as Array<[number, number]>;
  return {
    given: L(div(ln(num(u)), ln(num(v)))),
    value: [i, j],
    mistakes: [{ id: 'expLogQuotient', expr: num(u, v) }, { id: 'expLogQuotient', expr: ln(num(u, v)) }, { id: 'expQuotientInverted', expr: num(j, i) }],
    hints: [
      t`$\ln$ kan ikke forkortes væk. Men $${u}$ og $${v}$ er potenser af det samme tal.`,
      t`Skriv ${powers.map(([x]) => `$${x}$`).join(' og ')} som ${powers.length > 1 ? 'potenser' : 'en potens'} af $${c}$.`,
      t`$${rewrite(...powers[0]!)}$. Til sidst kan $\ln(${c})$ forkortes væk.`,
    ],
    solution: [
      { title: t`Brug $\ln(u^p) = p\ln u$`, latex: powers.map((x) => rewrite(...x)).join(t`, \qquad `) },
      { title: t`Forkort med $\ln(${c})$`, latex: t`A = \frac{${L(scale([i, 1], lnC))}}{${L(scale([j, 1], lnC))}} = ${L(num(i, j))}` },
    ],
  };
}

function evaluateLog(rng: Rng): Task {
  const v = rng.weighted([[logOfRoots, 4], [powerOfMultiple, 5], [quotientOfLogs, 4], [logOfReciprocal, 3], [sumOfLogs, 3], [logOfPowerOfTen, 2], [powerOfHalf, 2], [powerOfSum, 2]])(rng);
  const value = num(...v.value);
  return {
    prompt: t`Beregn $A$ uden lommeregner${v.given.includes(t`\log`) ? t`, hvor $\log$ er titalslogaritmen` : ''}. Skriv resultatet som et helt tal eller en uforkortelig brøk.`,
    given: `A = ${v.given}`,
    answers: buildAnswers([{ ...exactNumber(value), label: 'A =', name: 'Værdien A', expected: value }], v.mistakes),
    hints: v.hints,
    solution: v.solution,
    skills: ['log.rules'],
  };
}

// ---------- With a variable ----------

/** c·ln(m·xᵉ) */
interface PowerTerm {
  readonly c: number;
  readonly m: number;
  readonly e: number;
}

/** Families chosen so the exponent n is never 0 or 1. */
const LOG_PRODUCTS: ReadonlyArray<(rng: Rng) => PowerTerm[]> = [
  // 3 ln x + ln(2x)
  (rng) => rng.shuffle([{ c: rng.int(2, 4), m: 1, e: 1 }, { c: 1, m: rng.int(2, 9), e: 1 }]),
  // 2 ln(3x) + ln x
  (rng) => rng.shuffle([{ c: 2, m: rng.int(3, 6), e: 1 }, { c: 1, m: 1, e: rng.pick([1, 2, 3]) }]),
  // 3 ln(2x) + ln x and 3 ln(2x) − ln x
  (rng) => [{ c: 3, m: rng.int(2, 5), e: 1 }, { c: rng.pick([1, -1]), m: 1, e: 1 }],
  // ln(6x⁵) − ln(2x²)
  (rng) => {
    const [m, ratio, e, n] = [rng.int(2, 5), rng.int(2, 6), rng.int(1, 3), rng.int(2, 4)];
    return [{ c: 1, m: m * ratio, e: e + n }, { c: -1, m, e }];
  },
  // ½ ln(9x⁴) + ln x
  (rng) => [{ c: 0.5, m: rng.int(3, 8) ** 2, e: rng.pick([2, 4, 6]) }, { c: rng.pick([1, 2]), m: 1, e: 1 }],
  // ln(4/x) + 3 ln x
  (rng) => [{ c: 1, m: rng.int(2, 9), e: -1 }, { c: rng.int(3, 5), m: 1, e: 1 }],
  // ln(5x) − 3 ln x
  (rng) => [{ c: 1, m: rng.int(2, 9), e: 1 }, { c: -rng.int(3, 5), m: 1, e: 1 }],
  // ln(18x⁵) − 2 ln(3x)
  (rng) => {
    const [M, m] = rng.pick([[18, 3], [27, 3], [45, 3], [48, 4], [50, 5], [75, 5], [3, 3], [2, 4]] as const);
    return [{ c: 1, m: M, e: rng.int(4, 6) }, { c: -2, m, e: 1 }];
  },
];

function logWithVariable(rng: Rng): Task {
  const terms = rng.pick(LOG_PRODUCTS)(rng);
  /** The factor m·xᵉ, with x in the denominator for a negative exponent. */
  const factor = (m: number, e: number): string => (e < 0 ? t`\frac{${m}}{x}` : `${m === 1 ? '' : m}x${e === 1 ? '' : `^{${e}}`}`);
  const log = (inside: string): string => (inside.startsWith(t`\frac`) || inside.startsWith(t`\sqrt`) ? t`\ln\left(${inside}\right)` : t`\ln(${inside})`);
  const parts = terms.map(({ c, m, e }) => ({ sign: Math.sign(c), m: raised(c, m), e: Math.abs(c) * e }));
  const sum = (list: ReadonlyArray<{ readonly sign: number; readonly e: number }>): number => list.reduce((acc, x) => acc + x.sign * x.e, 0);
  const k = productOf(parts.map((x) => [x.sign, x.m]));
  const n = sum(parts);
  const minus = parts.some((x) => x.sign < 0);
  const moving = terms.filter((x) => Math.abs(x.c) !== 1);
  const several = moving.length > 1;
  // Is there a number in front of x that must be raised to a power?
  const raises = moving.some((x) => x.m > 1);
  const moved = logSum(parts.map((x) => [x.sign, log(factor(x.m, x.e))]));
  const inside = fractionOf(parts.map((x) => [x.sign, factor(x.m, x.e)]));
  /** 2 ln(3x) = ln((3x)²) = ln(9x²) */
  const move = ({ c, m, e }: PowerTerm): string => {
    const before = factor(m, e);
    const power = c === 0.5 ? t`\sqrt{${before}}` : `${before === 'x' ? 'x' : `(${before})`}^{${Math.abs(c)}}`;
    const after = log(factor(raised(c, m), Math.abs(c) * e));
    return `${logSum([[Math.abs(c), log(before)]])} = ${log(power)}${unlessSame(log(power), after)}`;
  };
  return {
    prompt: t`For $x > 0$ kan udtrykket skrives som $\ln(k\cdot x^n)$. Bestem $k$ og $n$. Skriv hvert tal som et helt tal eller en uforkortelig brøk.`,
    given: logSum(terms.map((x) => [x.c, log(factor(x.m, x.e))])),
    answers: [
      ...buildAnswers(
        [{ ...exactNumber(k), label: 'k =', name: 'Tallet k', expected: k }],
        [
          ...when(raises, 'expFactorNotRaised', () => productOf(terms.map((x) => [Math.sign(x.c), x.m]))),
          ...when(raises, 'expLogCoefficient', () => productOf(terms.map((x) => [Math.sign(x.c), x.m === 1 ? 1 : Math.abs(x.c) * x.m]))),
          ...when(minus, 'expLogMinusIgnored', () => productOf(parts.map((x) => [1, x.m]))),
          ...when(minus, 'expLogOrder', () => productOf(parts.map((x) => [-x.sign, x.m]))),
        ],
      ),
      ...buildAnswers(
        [{ ...exactNumber(num(n)), label: 'n =', name: 'Eksponenten n', expected: num(n) }],
        [
          ...when(minus, 'expLogMinusIgnored', () => num(parts.reduce((acc, x) => acc + x.e, 0))),
          ...when(minus, 'expLogOrder', () => num(-n)),
          ...when(!minus, 'expExponentsMultiplied', () => num(parts.reduce((acc, x) => acc * x.e, 1))),
          ...when(moving.length > 0, 'expFactorForgotten', () => num(sum(terms.map((x) => ({ sign: Math.sign(x.c), e: x.e }))))),
        ],
      ),
    ],
    hints: [
      moving.length ? `Gør først ${several ? 'tallene foran logaritmerne til eksponenter' : 'tallet foran logaritmen til en eksponent'} på hele det, der står i parentesen.` : 'Saml de to logaritmer til én. Et minus mellem logaritmer bliver til en brøk.',
      minus ? t`${moving.length ? 'Et minus mellem logaritmer bliver til en brøk. ' : ''}Potenser af $x$ divideres ved at trække eksponenterne fra hinanden.` : t`Et plus mellem logaritmer bliver til et produkt. Potenser af $x$ ganges ved at lægge eksponenterne sammen.`,
      moving.length ? t`$${moving.map(move).join('$, og $')}$.` : t`Du får $${log(inside)}$. Forkort tallene for sig og potenserne af $x$ for sig.`,
    ],
    solution: [
      ...(moving.length ? [{ title: several ? 'Gør tallene foran til eksponenter' : 'Gør tallet foran til en eksponent', latex: moving.map(move).join(t`, \qquad `) }] : []),
      { title: 'Saml til én logaritme', latex: t`${moved} = ${log(inside)} = ${log(`${L(k)}x^{${n}}`)}` },
      { title: t`Aflæs $k$ og $n$`, latex: t`k = ${L(k)}, \qquad n = ${n}` },
    ],
    skills: ['log.rules'],
  };
}

export const ruleLevels: Levels = { 1: collectLogs, 2: evaluateLog, 3: logWithVariable };
