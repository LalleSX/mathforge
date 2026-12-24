/** Equations with the unknown in an exponent or inside a logarithm. */
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, exp, ln, mul, neg, num, pow, sym, X } from '@/engine/expressions/expr.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { buildAnswers, L, signed } from './build.ts';
import type { Levels, Ratio, Task } from './exp-log-shared.ts';
import { decimal, exactNumber, inverse, rounded, scale, when } from './exp-log-shared.ts';

const t = String.raw;

// ---------- The unknown in an exponent ----------

const SOLVE_WITH_LN = t`Løs ligningen. Skriv løsningen eksakt med $\ln$ og uden decimaltal.`;
const X_FIELD = { kind: 'number', label: 'x =', name: 'Løsningen x' } as const;
/** "Læg 4 til" or "Træk 4 fra", to move a constant. */
const removeConstant = (c: number): string => (c < 0 ? t`Læg $${-c}$ til` : t`Træk $${c}$ fra`);

/** A sum written term by term: no 1x, no + −3 and no vanishing terms. */
const sumOf = (...terms: ReadonlyArray<readonly [c: number, e: Expr | null]>): string =>
  L(add(...terms.filter(([c]) => c !== 0).map(([c, e]) => (e === null ? num(c) : scale([c, 1], e)))));

/** A·e^(kx) + c = B */
function exponentialEquation(rng: Rng): Task {
  for (;;) {
    const A = rng.int(2, 6);
    const q: Ratio = rng.chance(0.8) ? [rng.pick([2, 3, 5, 6, 7, 10, 11]), 1] : rng.pick<Ratio>([[1, 2], [1, 3], [2, 3], [3, 2], [5, 2], [1, 4]]);
    const isolated = (A * q[0]) / q[1];
    if (!Number.isInteger(isolated)) continue;
    const k = rng.pick<Ratio>([[2, 1], [3, 1], [4, 1], [5, 1], [-1, 1], [-2, 1], [-3, 1], [1, 2], [1, 3], [1, 4], [-1, 2], [-1, 5], [2, 3]]);
    const c = rng.chance(0.65) ? rng.nonZero(-12, 12) : 0;
    const B = isolated + c;
    const power = exp(scale(k, X));
    const Q = num(...q);
    const solve = (value: Expr): Expr => scale(inverse(k), ln(value));
    // ln(1/n) is written as −ln n.
    const unit = q[0] === 1;
    const x = unit ? scale(inverse([-k[0], k[1]]), ln(num(q[1]))) : solve(Q);
    return {
      prompt: SOLVE_WITH_LN,
      given: `${sumOf([A, power], [c, null])} = ${B}`,
      answers: buildAnswers(
        [{ ...X_FIELD, exact: true, expected: x }],
        [
          { id: 'expNoLog', expr: scale(inverse(k), Q) },
          { id: 'expKNotDivided', expr: ln(Q) },
          { id: 'expKWrongWay', expr: scale(k, ln(Q)) },
          { id: 'expLogTooSoon', expr: div(ln(num(isolated)), num(A * k[0], k[1])) },
          ...when(c !== 0 && B > 0, 'expConstantIgnored', () => solve(num(B, A))),
          ...when(c !== 0 && B + c > 0, 'expSignMoved', () => solve(num(B + c, A))),
          ...when(c > 0 && B > 0, 'expTermwiseLog', () => solve(num(B, A * c))),
        ],
      ),
      hints: [
        t`Få $${L(power)}$ til at stå alene på venstre side.`,
        c ? t`${removeConstant(c)} på begge sider, og divider derefter med $${A}$.` : t`Divider med $${A}$ på begge sider.`,
        t`Nu er $${L(power)} = ${L(Q)}$. Tag den naturlige logaritme på begge sider, og brug $\ln(\mathrm{e}^u) = u$.`,
      ],
      solution: [
        { title: 'Isolér eksponentialfunktionen', latex: `${c ? t`${sumOf([A, power])} = ${isolated} \quad\Leftrightarrow\quad ` : ''}${L(power)} = ${L(Q)}` },
        { title: 'Tag den naturlige logaritme på begge sider', latex: `${L(scale(k, X))} = ${L(ln(Q))}${unit ? ` = ${L(neg(ln(num(q[1]))))}` : ''}` },
        { title: t`Isolér $x$`, latex: t`x = ${L(x)} \approx ${rounded((Math.log(q[0] / q[1]) * k[1]) / k[0])}` },
        { title: 'Kontrol', text: t`Med denne værdi er $${L(power)} = ${L(Q)}$.`, latex: t`${A}\cdot ${L(Q)}${c ? ` ${signed(String(c))}` : ''} = ${B}` },
      ],
      skills: ['log.equations'],
    };
  }
}

/** A·aˣ = B, where the base is not e. */
function powerEquation(rng: Rng): Task {
  const A = rng.pick([1, 2, 3, 4, 5]);
  const a = rng.pick([2, 3, 4, 5, 7]);
  // Not a power of a, so the solution is not a whole number.
  const q = rng.pick([3, 5, 6, 7, 10, 11, 12, 20, 40].filter((v) => v !== a));
  const power = pow(num(a), X);
  const x = div(ln(num(q)), ln(num(a)));
  const value = Math.log(q) / Math.log(a);
  const [low, high] = [Math.floor(value), Math.ceil(value)];
  const powerOf = (n: number): string => (n === 0 ? '1' : n === 1 ? String(a) : `${a}^{${n}} = ${a ** n}`);
  return {
    prompt: SOLVE_WITH_LN,
    given: `${sumOf([A, power])} = ${A * q}`.replace(new RegExp(`^${A}${a}`), t`${A}\cdot ${a}`),
    answers: buildAnswers(
      [{ ...X_FIELD, exact: true, expected: x }],
      [
        { id: 'expPowerAsProduct', expr: num(q, a) },
        { id: 'expLogQuotient', expr: ln(num(q, a)) },
        { id: 'expQuotientInverted', expr: div(ln(num(a)), ln(num(q))) },
        ...when(A > 1, 'expFactorMerged', () => div(ln(num(A * q)), ln(num(A * a)))),
      ],
    ),
    hints: [
      A > 1 ? t`Få potensen $${L(power)}$ til at stå alene på venstre side.` : 'Den ukendte står i eksponenten. Hvilken funktion kan hente den ned?',
      A > 1 ? t`Divider med $${A}$, og tag den naturlige logaritme på begge sider.` : 'Tag den naturlige logaritme på begge sider.',
      t`$\ln(${a}^x) = x\ln(${a})$, og $\ln(${a})$ er bare et tal.`,
    ],
    solution: [
      ...(A > 1 ? [{ title: 'Isolér potensen', latex: `${L(power)} = ${q}` }] : []),
      { title: 'Tag den naturlige logaritme på begge sider', latex: t`x\ln(${a}) = \ln(${q})` },
      { title: t`Isolér $x$`, text: t`Overslag: $${q}$ ligger mellem $${powerOf(low)}$ og $${powerOf(high)}$, så $x$ skal ligge mellem $${low}$ og $${high}$.`, latex: t`x = ${L(x)} \approx ${rounded(value)}` },
    ],
    skills: ['log.equations'],
  };
}

// ---------- The unknown inside a logarithm ----------

/** The solution of a·x + b = v, with a positive number below the fraction line. */
function solveLinear(a: number, b: number, v: Expr): Expr {
  const top = a > 0 ? add(v, ...(b ? [num(-b)] : [])) : add(num(b), neg(v));
  return Math.abs(a) === 1 ? top : div(top, num(Math.abs(a)));
}

/** ln(ax + b) = c, possibly with a factor and a constant around the logarithm. */
function naturalLogEquation(rng: Rng): Task {
  // Now and then the number comes first: ln(5 − 2x).
  const reversed = rng.chance(0.2);
  const a = reversed ? -rng.int(1, 3) : rng.int(1, 5);
  const b = reversed ? rng.int(2, 9) : rng.nonZero(-9, 9);
  const c = rng.weighted([[2, 4], [3, 3], [1, 2], [4, 1], [-1, 1]]);
  const wrapped = rng.chance(0.5);
  const p = wrapped ? rng.int(2, 5) : 1;
  const d = wrapped && rng.chance(0.7) ? rng.nonZero(-7, 7) : 0;
  const inner = reversed ? add(num(b), scale([a, 1], X)) : add(scale([a, 1], X), num(b));
  const log = ln(inner);
  const e = exp(num(c));
  const x = solveLinear(a, b, e);
  return {
    prompt: t`Løs ligningen. Skriv løsningen eksakt med $\mathrm{e}$ og uden decimaltal.`,
    given: `${sumOf([p, log], [d, null])} = ${p * c + d}`,
    answers: buildAnswers(
      [{ ...X_FIELD, exact: true, expected: x }],
      [
        { id: 'expExpForgotten', expr: num(c - b, a) },
        { id: 'expSignMoved', expr: solveLinear(a, -b, e) },
        { id: 'expWrongBase', expr: solveLinear(a, b, pow(num(10), num(c))) },
        ...when(a > 1, 'expPartialDivision', () => add(div(e, num(a)), num(-b))),
        ...when(a > 0 && b > 0, 'expLogSplit', () => div(e, num(a * b))),
        ...when(p > 1, 'expLogFactorKept', () => solveLinear(a, b, exp(num(p * c)))),
      ],
    ),
    hints: [
      p > 1 ? t`Få $${L(log)}$ til at stå alene på venstre side.` : t`Hvad skal der stå inde i logaritmen, for at den giver $${c}$?`,
      p > 1 ? t`${d ? t`${removeConstant(d)} på begge sider, og divider med $${p}$` : t`Divider med $${p}$ på begge sider`}. Så er $${L(log)} = ${c}$.` : t`Brug eksponentialfunktionen på begge sider: $\mathrm{e}^{\ln u} = u$.`,
      t`Du får $${L(inner)} = ${L(e)}$. Det er en almindelig førstegradsligning, hvor $${L(e)}$ bare er et tal.`,
    ],
    solution: [
      ...(p > 1 ? [{ title: 'Isolér logaritmen', latex: t`${d ? `${sumOf([p, log])} = ${p * c} ${t`\quad\Leftrightarrow\quad`} ` : ''}${L(log)} = ${c}` }] : []),
      { title: 'Brug eksponentialfunktionen på begge sider', latex: t`\mathrm{e}^{${L(log)}} = ${L(e)} \quad\Leftrightarrow\quad ${L(inner)} = ${L(e)}` },
      { title: t`Isolér $x$`, latex: t`${Math.abs(a) === 1 ? '' : t`${L(scale([Math.abs(a), 1], X))} = ${L(solveLinear(Math.sign(a), b, e))} \quad\Leftrightarrow\quad `}x = ${L(x)} \approx ${rounded((Math.exp(c) - b) / a)}` },
      { title: 'Kontrol', text: t`Her er $${L(inner)} = ${L(e)}$. Det er positivt, så logaritmen er defineret, og den giver $${c}$.` },
    ],
    skills: ['log.equations'],
  };
}

/** log(ax + b) = c and ln(ax + b) = 0, whose solutions are whole numbers. */
function wholeLogEquation(rng: Rng): Task {
  for (;;) {
    const zero = rng.chance(0.3);
    const c = zero ? 0 : rng.int(1, 3);
    const v = 10 ** c;
    const a = rng.int(2, 5);
    const b = rng.nonZero(-20, 20);
    const x = (v - b) / a;
    // b = v would give the solution 0, and x = v is a number already on the page.
    if (!Number.isInteger(x) || x < 2 || x === v) continue;
    const inner = add(mul(num(a), X), num(b));
    const name = zero ? t`\ln` : t`\log`;
    return {
      prompt: t`Løs ligningen${zero ? '' : t`, hvor $\log$ er titalslogaritmen`}. Skriv løsningen som et helt tal.`,
      given: `${name}(${L(inner)}) = ${c}`,
      answers: buildAnswers(
        [{ ...X_FIELD, ...exactNumber(num(x)), expected: num(x) }],
        [
          { id: zero ? 'expLogOfOne' : 'expExpForgotten', expr: num(c - b, a) },
          ...when(!zero, 'expWrongBase', () => solveLinear(a, b, exp(num(c)))),
          { id: 'expSignMoved', expr: num(v + b, a) },
          { id: 'expPartialDivision', expr: num(v - a * b, a) },
        ],
      ),
      hints: zero
        ? [t`Hvilket tal har logaritmen $0$?`, t`$\mathrm{e}^0 = 1$, så $\ln(1) = 0$.`, t`Løs $${L(inner)} = 1$.`]
        : [t`Hvad skal der stå inde i logaritmen, for at den giver $${c}$?`, t`$\log u = c$ betyder, at $u = 10^c$.`, t`Løs $${L(inner)} = ${v}$.`],
      solution: [
        { title: 'Fjern logaritmen', text: zero ? t`Kun tallet $1$ har logaritmen $0$.` : t`Titalslogaritmen er eksponenten på $10$.`, latex: `${L(inner)} = ${zero ? t`\mathrm{e}^{0}` : c === 1 ? '10' : `10^{${c}}`}${c === 1 ? '' : ` = ${v}`}` },
        { title: 'Løs førstegradsligningen', latex: t`${a}x = ${a * x} \quad\Leftrightarrow\quad x = ${x}` },
        { title: 'Kontrol', latex: t`${name}(${a}\cdot ${x} ${signed(String(b))}) = ${name}(${v}) = ${c}` },
      ],
      skills: ['log.equations'],
    };
  }
}

// ---------- A quadratic in e^x ----------

const U = sym('u');
const EITHER = t` \;\text{ eller }\; `;

/** Roots of 2u² + bu + c with halves among them. */
const HALF_ROOTS: ReadonlyArray<readonly [Ratio, Ratio]> = [
  [[1, 2], [2, 1]], [[1, 2], [3, 1]], [[1, 2], [4, 1]], [[3, 2], [2, 1]], [[3, 2], [4, 1]], [[3, 2], [5, 1]], [[2, 1], [5, 2]], [[5, 2], [3, 1]], [[5, 2], [4, 1]],
];

/** The roots in u, in rising order: both positive, or the first one negative. */
function quadraticRoots(rng: Rng, two: boolean, lead: 1 | 2): readonly [Ratio, Ratio] {
  if (lead === 2) return rng.pick(HALF_ROOTS);
  const n = rng.int(two ? 3 : 2, 7);
  if (two) return [[rng.int(2, n - 1), 1], [n, 1]];
  // −1 is left out, since n would then be the constant term, and −n, where the middle term vanishes.
  return [[-rng.pick([2, 3, 4, 5, 6, 7].filter((v) => v !== n)), 1], [n, 1]];
}

/** A quadratic in e^(sx). A root that is not positive gives no solution. */
function quadraticInExp(rng: Rng): Task {
  const two = rng.chance(0.55);
  const lead = two && rng.chance(0.3) ? 2 : 1;
  const [r1, r2] = quadraticRoots(rng, two, lead);
  const [u1, u2] = [r1[0] / r1[1], r2[0] / r2[1]];
  const [b, c] = [-lead * (u1 + u2), lead * u1 * u2];
  const s = lead === 1 ? rng.weighted([[1, 4], [2, 1]]) : 1;
  // e^x + 6e^(−x) = 5 becomes the same quadratic after multiplication by e^x.
  const reciprocal = lead === 1 && s === 1 && rng.chance(0.3);
  const power = exp(scale([s, 1], X));
  const quadratic = `${sumOf([lead, exp(scale([2 * s, 1], X))], [b, power], [c, null])} = 0`;
  const inU = `${sumOf([lead, pow(U, num(2))], [b, U], [c, null])} = 0`;
  const solution = (q: Expr): Expr => scale([1, s], ln(q));
  const roots = [r1, r2].map((r) => num(...r));
  const positive = roots.slice(two ? 0 : 1);
  const root = Math.round(Math.sqrt(b * b - 4 * lead * c));
  const check = ([n, d]: Ratio): string => t`$u = ${L(num(n, d))}$ giver $${L(num(lead * n * n, d * d))} ${signed(L(num(b * n, d)))} ${signed(String(c))} = 0$`;
  return {
    prompt: two
      ? t`Ligningen har to løsninger. Bestem dem begge, og skriv dem eksakt med $\ln$ og uden decimaltal.`
      : t`Ligningen har netop én løsning. Bestem den, og skriv den eksakt med $\ln$ og uden decimaltal.`,
    given: reciprocal ? `${sumOf([1, power], [c, exp(neg(X))])} = ${-b}` : quadratic,
    answers: buildAnswers(
      positive.map((q, i) => ({ kind: 'number', exact: true, label: two ? `x_{${i + 1}} =` : 'x =', name: two ? `Løsning ${i + 1}` : 'Løsningen x', expected: solution(q) })),
      [
        ...roots.map((q) => ({ id: 'expStoppedAtU', expr: q })),
        ...when(!two, 'expNegativeLog', () => neg(solution(num(-u1)))),
        ...when(!two, 'expNegativeLog', () => solution(num(-u1))),
        ...(s > 1 ? positive.map((q) => ({ id: 'expKNotDivided', expr: ln(q) })) : []),
        ...positive.map((q) => ({ id: 'expDenominatorForgotten', expr: solution(mul(num(2 * lead), q)) })),
        ...when(two && -b !== 2 * lead, 'expTermwiseLog', () => div(ln(num(c)), num(s * (-b - 2)))),
      ],
    ),
    unordered: two,
    hints: [
      reciprocal ? t`Gang med $\mathrm{e}^x$ på begge sider, så den negative eksponent forsvinder.` : t`$${L(exp(scale([2 * s, 1], X)))} = \left(${L(power)}\right)^2$. Hvilken slags ligning er det?`,
      t`Sæt $u = ${L(power)}$. Så er $${inU}$.`,
      t`Løs andengradsligningen, og find $x$ ud fra $${L(power)} = u$. Husk, at $${L(power)}$ altid er positiv.`,
    ],
    solution: [
      ...(reciprocal ? [{ title: t`Gang med $\mathrm{e}^x$ på begge sider`, text: t`$\mathrm{e}^x\cdot\mathrm{e}^{-x} = 1$.`, latex: quadratic }] : []),
      { title: t`Sæt $u = ${L(power)}$`, latex: inU },
      { title: 'Løs andengradsligningen', latex: t`u = \frac{${decimal(-b)} \pm \sqrt{${root * root}}}{${2 * lead}} = \frac{${decimal(-b)} \pm ${root}}{${2 * lead}} \quad\Leftrightarrow\quad ${roots.map((q) => `u = ${L(q)}`).join(EITHER)}` },
      {
        title: t`Gå tilbage til $x$`,
        text: `${two ? '' : t`$${L(power)}$ er altid positiv, så $u = ${u1}$ giver ingen løsning. `}${positive.map((q) => t`$${L(power)} = ${L(q)}$ giver $${L(scale([s, 1], X))} = ${L(ln(q))}$`).join(', og ')}.`,
        latex: positive.map((q) => `x = ${L(solution(q))}`).join(EITHER),
      },
      { title: 'Kontrol i andengradsligningen', text: `${(two ? [r1, r2] : [r2]).map(check).join(', og ')}.` },
    ],
    skills: ['log.equations'],
  };
}

// ---------- Several logarithms ----------

/** Two logarithms collected to one quadratic, whose other root is outside the domain. */
function severalLogs(rng: Rng): Task {
  for (;;) {
    const variant = rng.weighted([['product', 5], ['shifted', 3], ['square', 3]] as const);
    // r solves (r)(r + g) = b, and so does s = −(r + g). With s = −1 the number b would be the answer.
    const r = rng.int(2, 8);
    const s = -rng.int(2, 7);
    const g = -(r + s);
    const b = -r * s;
    const shift = variant === 'shifted' ? rng.nonZero(-3, 6) : 0;
    // ln(x + p) + ln(x + q) = ln b, moved `shift` to the right.
    const [p, q] = [-shift, g - shift];
    const [x, wrong] = [r + shift, s + shift];
    if (g === 0 || x < 1 || wrong === 0 || (variant === 'shifted' && (q === 0 || x + wrong === 0))) continue;
    const square = variant === 'square';
    // 2² = 2·2, so 2 ln x = ln(2x) would lead to the right answer.
    if (square && x === 2) continue;

    // The right-hand side mx + b, with the number first when m is negative.
    const m = r + s;
    const sum = m > 0 ? add(scale([m, 1], X), num(b)) : add(num(b), scale([m, 1], X));
    const times = Math.abs(m) === 1 ? String(x) : t`${Math.abs(m)}\cdot ${x}`;
    const factor = (c: number): string => (c === 0 ? 'x' : t`(x ${signed(String(c))})`);
    const argument = (c: number): Expr => (c === 0 ? X : add(X, num(c)));
    const equation = square ? `x^{2} = ${L(sum)}` : `${factor(p)}${factor(q)} = ${b}`;
    const domain = square ? 0 : Math.max(-p, -q);
    const quadratic = `${sumOf([1, pow(X, num(2))], [-(x + wrong), X], [x * wrong, null])} = 0`;
    return {
      prompt: 'Ligningen har netop én løsning. Bestem den, og skriv den som et helt tal.',
      given: square ? t`2\ln(x) = ${L(ln(sum))}` : t`${L(ln(argument(p)))} + ${L(ln(argument(q)))} = \ln(${b})`,
      answers: buildAnswers(
        [{ ...X_FIELD, ...exactNumber(num(x)), expected: num(x) }],
        [
          { id: 'expFalseSolution', expr: num(wrong) },
          ...(square ? when(m !== 2, 'expLogCoefficient', () => num(b, 2 - m)) : when(true, 'expLogSum', () => num(b - p - q, 2))),
        ],
      ),
      hints: [
        t`Skriv hver side som én logaritme. ${square ? t`Gør $2$-tallet til en eksponent.` : 'En sum af logaritmer er logaritmen af et produkt.'}`,
        t`Når to logaritmer er ens, er tallene i dem ens: $${equation}$.`,
        t`Andengradsligningen har to rødder, men logaritmerne kræver $x > ${domain}$.`,
      ],
      solution: [
        { title: t`Find kravet til $x$`, text: square ? t`$\ln(x)$ kræver $x > 0$. Højre side volder ingen problemer, for i en løsning er $${L(sum)} = x^2 > 0$.` : t`Begge logaritmer skal tages af et positivt tal, så $x > ${domain}$.` },
        { title: 'Saml til én logaritme på hver side', latex: t`${square ? t`\ln(x^{2}) = ${L(ln(sum))}` : t`\ln(${factor(p)}${factor(q)}) = \ln(${b})`} \quad\Rightarrow\quad ${equation}` },
        { title: 'Løs andengradsligningen', latex: t`${quadratic} \quad\Leftrightarrow\quad x = ${x}${EITHER}x = ${wrong}` },
        {
          title: 'Sammenlign med kravet',
          text: t`$x = ${wrong}$ opfylder ikke $x > ${domain}$, så det er en falsk løsning. Kontrol af $x = ${x}$: ${square ? t`Begge sider er $\ln(${x * x})$, for $${m > 0 ? `${times} + ${b}` : `${b} - ${times}`} = ${x * x}$` : t`$\ln(${x + p}) + \ln(${x + q}) = \ln(${b})$, for $${x + p}\cdot ${x + q} = ${b}$`}.`,
          latex: `x = ${x}`,
        },
      ],
      skills: ['log.equations', 'log.rules'],
    };
  }
}

export const equationLevels: Levels = {
  1: (rng) => rng.weighted([[exponentialEquation, 3], [powerEquation, 1]])(rng),
  2: (rng) => rng.weighted([[naturalLogEquation, 3], [wholeLogEquation, 1]])(rng),
  3: quadraticInExp,
  4: severalLogs,
};
