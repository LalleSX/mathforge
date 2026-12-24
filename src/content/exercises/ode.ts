import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, exp, isOneExpr, isZeroExpr, ln, mul, neg, num, pow, sin, sub, substitute, sym, X } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { OdeProblem } from '@/engine/ode/verify.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, explanations, L, P } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;
const C = sym('C');
const C1 = sym('C_1');
const C2 = sym('C_2');
const Y = sym('y');
const DY = sym('dy');
const DDY = sym('ddy');

export const ODE_MISTAKES: Readonly<Record<string, RichText>> = {
  exponentSign: t`Tjek fortegnet i eksponenten. Differentiér dit svar, og sæt det ind i ligningen: Leddene med konstanten skal gå ud mod hinanden.`,
  constantOutside: t`Konstanten er lagt til til sidst. Den opstår ved integrationen og skal derfor ganges med $\mathrm{e}^{-P(x)}$ ligesom resten.`,
  forgotDivision: t`Den konstante løsning findes ved at sætte $y' = 0$. Så skal højresiden divideres med koefficienten til $y$.`,
  initialAsConstant: t`$C$ er ikke det samme som begyndelsesværdien. Sæt $x_0$ ind i den fuldstændige løsning, og løs ligningen med hensyn til $C$.`,
  notIntegrated: t`Eksponenten skal være en *stamfunktion* til koefficienten, ikke koefficienten selv gange $x$.`,
  characteristicSign: t`Fortegnene er vendt om. $\lambda$ er rødderne i karakterligningen, og løsningerne er $\mathrm{e}^{\lambda x}$ med samme fortegn.`,
  alphaBetaSwap: t`Realdel og imaginærdel er byttet om. Med $\lambda = \alpha \pm \beta\mathrm{i}$ hører $\alpha$ til i eksponentialfunktionen og $\beta$ i sinus og cosinus.`,
  noDamping: t`Faktoren $\mathrm{e}^{\alpha x}$ fra realdelen mangler.`,
  slopeProductRule: t`Når $y'(0)$ beregnes, skal produktreglen bruges: Faktoren $\mathrm{e}^{\alpha x}$ skal også differentieres.`,
  particularMissing: t`Det er løsningen til den homogene ligning. Læg en partikulær løsning til, som giver højresiden.`,
  particularUndivided: t`Den partikulære løsning passer ikke. Sæt dit gæt ind i venstresiden, og sammenlign koefficienterne med højresiden.`,
};

/** Coefficient in front of a symbol: "", "-" or the number. */
const coef = (e: Expr): string => (isOneExpr(e) ? '' : isOneExpr(simplify(neg(e))) ? '-' : P(e).replace(/^\((.*)\)$/, e.kind === 'add' ? '($1)' : '$1'));

/** A sum written from [coefficient, symbol] pairs, skipping zeros. */
function terms(...pairs: ReadonlyArray<readonly [Expr, string]>): string {
  let out = '';
  for (const [c, symbol] of pairs) {
    if (isZeroExpr(c)) continue;
    const s = symbol === '' ? L(c) : `${coef(c)}${symbol}`;
    if (out === '') out = s;
    else out += s.startsWith('-') ? ` - ${s.slice(1)}` : ` + ${s}`;
  }
  return out || '0';
}

// ---------- First order ----------

interface FirstOrder {
  readonly equation: string;
  readonly residual: Expr;
  readonly general: Expr;
  /** The solution as written in the steps, with C in the place it arises. */
  readonly mistakes: readonly MistakePattern[];
  readonly hints: readonly RichText[];
  readonly solution: readonly SolutionStep[];
  readonly skill: 'ode1.separable' | 'ode1.linear';
  readonly note?: string;
}

/** y' + a·y = b with constant coefficients. */
function constantCoefficients(rng: Rng): FirstOrder {
  const a = rng.nonZero(-4, 4);
  const b = rng.chance(0.25) ? 0 : a * rng.nonZero(-3, 3) + (rng.chance(0.3) ? rng.pick([1, -1]) : 0);
  const level = simplify(num(b, a));
  const decay = exp(simplify(mul(num(-a), X)));
  const general = add(...(b === 0 ? [] : [level]), mul(C, decay));
  return {
    equation: `${terms([num(1), "y'"], [num(a), 'y'])} = ${b}`,
    residual: add(DY, mul(num(a), Y), num(-b)),
    general,
    mistakes: [
      { id: 'exponentSign', expr: add(level, mul(C, exp(simplify(mul(num(a), X))))) },
      { id: 'constantOutside', expr: add(decay, C) },
      { id: 'forgotDivision', expr: add(num(b), mul(C, decay)) },
    ],
    hints: [
      b === 0 ? t`Ligningen siger $y' = ${coef(num(-a))}y$: Den afledede er proportional med funktionen selv.` : t`Find først den konstante løsning ved at sætte $y' = 0$.`,
      t`Den homogene ligning $${terms([num(1), "y'"], [num(a), 'y'])} = 0$ har løsningerne $C${L(decay)}$.`,
      b === 0 ? 'Husk den vilkårlige konstant.' : t`Den fuldstændige løsning er den konstante løsning $${L(level)}$ plus løsningerne til den homogene ligning.`,
    ],
    solution: [
      { title: 'Løs den homogene ligning', latex: t`${terms([num(1), "y'"], [num(a), 'y'])} = 0 \quad\Leftrightarrow\quad y = C${L(decay)}` },
      ...(b === 0 ? [] : [{ title: 'Find den konstante løsning', text: t`For en konstant funktion er $y' = 0$.`, latex: t`${coef(num(a))}y = ${b} \quad\Leftrightarrow\quad y = ${L(level)}` }]),
      { title: 'Den fuldstændige løsning', latex: `y = ${L(general)}` },
    ],
    skill: 'ode1.linear',
  };
}

/** y' = g(x)·(y − m), solved by separation. */
function separable(rng: Rng): FirstOrder {
  const k = rng.nonZero(-3, 3);
  const [g, G] = rng.pick<readonly [Expr, Expr]>([
    [mul(num(2 * k), X), mul(num(k), pow(X, num(2)))],
    [mul(num(3 * k), pow(X, num(2))), mul(num(k), pow(X, num(3)))],
    [mul(num(k), X), mul(num(k, 2), pow(X, num(2)))],
    [mul(num(k), cos(X)), mul(num(k), sin(X))],
    [mul(num(k), sin(X)), mul(num(-k), cos(X))],
  ]).map((e) => simplify(e)) as [Expr, Expr];
  const m = rng.pick([0, 0, 1, -1, 2, -2, 3]);
  const general = add(...(m === 0 ? [] : [num(m)]), mul(C, exp(G)));
  const y = m === 0 ? 'y' : `(${L(simplify(add(Y, num(-m))))})`;
  const bare = m === 0 ? 'y' : L(add(Y, num(-m)));
  return {
    equation: `y' = ${L(g)}\\,${y}`,
    residual: sub(DY, mul(g, add(Y, num(-m)))),
    general,
    mistakes: [
      { id: 'exponentSign', expr: add(num(m), mul(C, exp(simplify(neg(G))))) },
      { id: 'constantOutside', expr: add(num(m), exp(G), C) },
      { id: 'notIntegrated', expr: add(num(m), mul(C, exp(simplify(mul(g, X))))) },
    ],
    hints: [
      t`Saml alt med $y$ på venstre side og alt med $x$ på højre side: $\frac{1}{${bare}}\,\mathrm{d}y = ${L(g)}\,\mathrm{d}x$.`,
      t`Integrér begge sider: $\ln|${bare}| = ${L(G)} + k$.`,
      t`Tag eksponentialfunktionen på begge sider, og kald $\pm\mathrm{e}^{k}$ for $C$.`,
    ],
    solution: [
      { title: 'Separér de variable', text: t`Antag, at $y \neq ${m}$.`, latex: t`\frac{1}{${bare}}\,\mathrm{d}y = ${L(g)}\,\mathrm{d}x` },
      { title: 'Integrér begge sider', latex: t`\ln|${bare}| = ${L(G)} + k` },
      { title: 'Isolér $y$', latex: t`${bare} = \pm\mathrm{e}^{k}\,${L(exp(G))} = C${L(exp(G))}` },
      { title: 'Den fuldstændige løsning', text: t`Den konstante løsning $y = ${m}$ svarer til $C = 0$, så $C$ kan være ethvert reelt tal.`, latex: `y = ${L(general)}` },
    ],
    skill: 'ode1.separable',
  };
}

/** y' + p(x)·y = q(x), solved with the formula y = e^{−P}∫q·e^{P} dx + C·e^{−P}. */
function linear(rng: Rng): FirstOrder {
  const a = rng.nonZero(-3, 3);
  const kind = rng.pick(['exponential', 'resonance', 'polynomial', 'power'] as const);
  let p: Expr = num(a);
  let bigP: Expr = simplify(mul(num(a), X));
  let q: Expr;
  let integrand: Expr;
  let integral: Expr;
  let particular: Expr;
  let note: string | undefined;
  if (kind === 'exponential') {
    const c = rng.pick([-3, -2, -1, 1, 2, 3].filter((v) => v !== -a));
    const b = rng.chance(0.6) ? (a + c) * rng.nonZero(-2, 2) : rng.nonZero(-4, 4);
    q = simplify(mul(num(b), exp(mul(num(c), X))));
    integrand = simplify(mul(num(b), exp(mul(num(a + c), X))));
    integral = simplify(mul(num(b, a + c), exp(mul(num(a + c), X))));
    particular = simplify(mul(num(b, a + c), exp(mul(num(c), X))));
  } else if (kind === 'resonance') {
    const b = rng.nonZero(-4, 4);
    q = simplify(mul(num(b), exp(mul(num(-a), X))));
    integrand = num(b);
    integral = simplify(mul(num(b), X));
    particular = simplify(mul(num(b), X, exp(mul(num(-a), X))));
  } else if (kind === 'polynomial') {
    // Choose the particular solution αx + β and derive the right-hand side.
    const alpha = rng.nonZero(-3, 3);
    const beta = rng.int(-3, 3);
    particular = simplify(add(mul(num(alpha), X), num(beta)));
    q = simplify(add(mul(num(a * alpha), X), num(alpha + a * beta)));
    integrand = mul(q, exp(bigP));
    integral = mul(particular, exp(bigP));
  } else {
    const k = rng.pick([1, 2, 3, -1]);
    const n = rng.int(1, 3);
    const b = rng.chance(0.6) ? n + 1 + k : rng.nonZero(-3, 3);
    p = simplify(mul(num(k), pow(X, num(-1))));
    bigP = simplify(mul(num(k), ln(X)));
    q = simplify(mul(num(b), pow(X, num(n))));
    integrand = simplify(mul(num(b), pow(X, num(n + k))));
    integral = simplify(mul(num(b, n + 1 + k), pow(X, num(n + 1 + k))));
    particular = simplify(mul(num(b, n + 1 + k), pow(X, num(n + 1))));
    note = t`,\quad x > 0`;
    const homogeneous = simplify(pow(X, num(-k)));
    return assemble(p, bigP, q, integrand, integral, particular, homogeneous, simplify(pow(X, num(k))), note);
  }
  return assemble(p, bigP, q, integrand, integral, particular, exp(simplify(neg(bigP))), exp(bigP), note);
}

function assemble(p: Expr, bigP: Expr, q: Expr, integrand: Expr, integral: Expr, particular: Expr, homogeneous: Expr, factor: Expr, note?: string): FirstOrder {
  const general = add(...(particular.kind === 'add' ? particular.terms : [particular]), mul(C, homogeneous));
  return {
    equation: `${terms([num(1), "y'"], [p, 'y'])} = ${L(q)}${note ?? ''}`,
    residual: add(DY, mul(p, Y), neg(q)),
    general,
    mistakes: [
      { id: 'constantOutside', expr: add(particular, C) },
      { id: 'exponentSign', expr: add(particular, mul(C, factor)) },
    ],
    hints: [
      t`Ligningen har formen $y' + p(x)\,y = q(x)$ med $p(x) = ${L(p)}$ og $q(x) = ${L(q)}$. Brug panserformlen.`,
      t`$P(x) = ${L(bigP)}$, så $\mathrm{e}^{P(x)} = ${L(factor)}$.`,
      t`Du skal beregne $\int ${L(integrand)}\,\mathrm{d}x$ og derefter gange med $\mathrm{e}^{-P(x)} = ${L(homogeneous)}$.`,
    ],
    solution: [
      { title: 'Aflæs $p$ og $q$, og find en stamfunktion $P$', latex: t`p(x) = ${L(p)},\quad q(x) = ${L(q)},\quad P(x) = ${L(bigP)}` },
      { title: 'Beregn integralet i panserformlen', latex: t`\int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x = \int ${L(integrand)}\,\mathrm{d}x = ${L(integral)} + C` },
      { title: t`Gang med $\mathrm{e}^{-P(x)} = ${L(homogeneous)}$`, latex: t`y = ${L(homogeneous)}\left(${L(integral)} + C\right) = ${L(general)}` },
    ],
    skill: 'ode1.linear',
    ...(note ? { note } : {}),
  };
}

export const firstOrderOdeGenerator: ExerciseGenerator = {
  ...exerciseType('ode-first-order'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'ode-first-order', difficulty, seed };
    if (difficulty !== 4) {
      const p = difficulty === 1 ? constantCoefficients(rng) : difficulty === 2 ? separable(rng) : linear(rng);
      const answers = buildAnswers([{ kind: 'expression', label: 'y(x) =', name: 'Den fuldstændige løsning y(x)', expected: p.general, ode: { residual: p.residual, order: 1 } }], p.mistakes);
      return {
        key,
        prompt: t`Bestem den fuldstændige løsning til differentialligningen. Kald konstanten $C$.`,
        given: p.equation,
        answers,
        hints: p.hints,
        solution: p.solution,
        skills: [p.skill],
        mistakeExplanations: explanations(answers, ODE_MISTAKES),
      };
    }

    const p = rng.chance(0.5) ? constantCoefficients(rng) : separable(rng);
    const c = rng.nonZero(-4, 4);
    const expected = simplify(substitute(p.general, 'C', num(c)));
    const y0 = simplify(substitute(expected, 'x', num(0)));
    const ode: OdeProblem = { residual: p.residual, order: 1, initial: { x0: num(0), values: [y0] } };
    const answers = buildAnswers(
      [{ kind: 'expression', label: 'y(x) =', name: 'Løsningen y(x)', expected, ode }],
      [
        { id: 'initialAsConstant', expr: simplify(substitute(p.general, 'C', y0)) },
        ...p.mistakes.filter((m) => m.id === 'exponentSign').map((m) => ({ id: m.id, expr: simplify(substitute(m.expr, 'C', num(c))) })),
      ],
    );
    const inserted = simplify(substitute(p.general, 'x', num(0)));
    return {
      key,
      prompt: 'Bestem den løsning, der opfylder begyndelsesbetingelsen.',
      given: t`${p.equation},\allowbreak\quad y(0) = ${L(y0)}`,
      answers,
      hints: [t`Find først den fuldstændige løsning med en konstant $C$.`, t`Den fuldstændige løsning er $y = ${L(p.general)}$.`, t`Sæt $x = 0$ og $y = ${L(y0)}$ ind, og løs ligningen $${L(inserted)} = ${L(y0)}$.`],
      solution: [
        { title: 'Find den fuldstændige løsning', children: p.solution },
        { title: 'Indsæt begyndelsesbetingelsen', latex: t`y(0) = ${L(inserted)} = ${L(y0)} \quad\Leftrightarrow\quad C = ${c}` },
        { title: 'Løsningen', latex: `y = ${L(expected)}` },
      ],
      skills: ['ode1.initial', p.skill],
      mistakeExplanations: explanations(answers, ODE_MISTAKES),
    };
  },
};

// ---------- Second order ----------

interface Homogeneous {
  readonly b: number;
  readonly c: number;
  readonly kind: 'distinct' | 'double' | 'complex';
  readonly basis: readonly [Expr, Expr];
  readonly mistakes: readonly MistakePattern[];
  readonly rootsLatex: string;
  readonly discriminant: number;
}

const e = (r: number): Expr => (r === 0 ? num(1) : exp(simplify(mul(num(r), X))));
const combine = (y1: Expr, y2: Expr): Expr => add(isOneExpr(y1) ? C1 : mul(C1, y1), isOneExpr(y2) ? C2 : mul(C2, y2));

function distinctRoots(rng: Rng): Homogeneous {
  const r1 = rng.int(-4, 4);
  const r2 = rng.pick([-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((r) => r !== r1));
  const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
  return {
    b: -(r1 + r2),
    c: r1 * r2,
    kind: 'distinct',
    basis: [e(hi), e(lo)],
    mistakes: [{ id: 'characteristicSign', expr: combine(e(-hi), e(-lo)) }],
    rootsLatex: t`\lambda_1 = ${hi},\quad \lambda_2 = ${lo}`,
    discriminant: (r1 - r2) ** 2,
  };
}

function doubleRoot(rng: Rng): Homogeneous {
  const r = rng.nonZero(-4, 4);
  return {
    b: -2 * r,
    c: r * r,
    kind: 'double',
    basis: [e(r), mul(X, e(r))],
    mistakes: [{ id: 'characteristicSign', expr: combine(e(-r), mul(X, e(-r))) }],
    rootsLatex: t`\lambda = ${r}`,
    discriminant: 0,
  };
}

const wave = (alpha: number, beta: number): readonly [Expr, Expr] => {
  const bx = simplify(mul(num(beta), X));
  return alpha === 0 ? [cos(bx), sin(bx)] : [mul(e(alpha), cos(bx)), mul(e(alpha), sin(bx))];
};

function complexRoots(rng: Rng, alphaRange = 3): Homogeneous {
  const alpha = rng.int(-alphaRange, rng.chance(0.3) ? 2 : 0);
  const beta = rng.int(1, 4);
  return {
    b: -2 * alpha,
    c: alpha * alpha + beta * beta,
    kind: 'complex',
    basis: wave(alpha, beta),
    mistakes: [
      ...(alpha !== 0
        ? [
            { id: 'alphaBetaSwap', expr: combine(...wave(beta, Math.abs(alpha))) },
            { id: 'noDamping', expr: combine(...wave(0, beta)) },
            { id: 'characteristicSign', expr: combine(...wave(-alpha, beta)) },
          ]
        : []),
    ],
    rootsLatex: t`\lambda = ${alpha === 0 ? '' : `${alpha} `}\pm ${beta === 1 ? '' : beta}\mathrm{i}`,
    discriminant: -4 * beta * beta,
  };
}

const residual2 = (h: Homogeneous, rhs: Expr = num(0)): Expr => add(DDY, mul(num(h.b), DY), mul(num(h.c), Y), neg(rhs));
const left2 = (h: Homogeneous): string => terms([num(1), "y''"], [num(h.b), "y'"], [num(h.c), 'y']);
const characteristic = (h: Homogeneous): string => terms([num(1), t`\lambda^2`], [num(h.b), t`\lambda`], [num(h.c), '']);

const BASIS_TEXT: Record<Homogeneous['kind'], RichText> = {
  distinct: t`To forskellige reelle rødder giver $y = C_1\mathrm{e}^{\lambda_1 x} + C_2\mathrm{e}^{\lambda_2 x}$.`,
  double: t`En dobbeltrod giver $y = C_1\mathrm{e}^{\lambda x} + C_2x\,\mathrm{e}^{\lambda x}$.`,
  complex: t`Komplekse rødder $\alpha \pm \beta\mathrm{i}$ giver $y = \mathrm{e}^{\alpha x}\left(C_1\cos(\beta x) + C_2\sin(\beta x)\right)$.`,
};

function homogeneousSteps(h: Homogeneous): SolutionStep[] {
  return [
    { title: 'Opstil karakterligningen', latex: `${characteristic(h)} = 0` },
    { title: 'Løs den', text: h.discriminant < 0 ? t`$D = ${h.discriminant}$ er negativ, så rødderne er komplekst konjugerede.` : t`$D = ${h.discriminant}$.`, latex: h.rootsLatex },
    { title: 'Skriv løsningen op', text: BASIS_TEXT[h.kind], latex: `y = ${L(combine(...h.basis))}` },
  ];
}

export const secondOrderOdeGenerator: ExerciseGenerator = {
  ...exerciseType('ode-second-order'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'ode-second-order', difficulty, seed };
    const h =
      difficulty === 1
        ? distinctRoots(rng)
        : difficulty === 2
          ? rng.chance(0.4) ? doubleRoot(rng) : complexRoots(rng)
          : rng.weighted<(r: Rng) => Homogeneous>([[distinctRoots, 2], [doubleRoot, 1], [(r) => complexRoots(r, 2), 2]])(rng);
    const rootSkill = h.kind === 'complex' ? 'ode2.complex' : 'ode2.characteristic';
    const homogeneous = combine(...h.basis);
    const hints = [
      t`Karakterligningen er $${characteristic(h)} = 0$.`,
      t`Den har ${h.kind === 'double' ? 'dobbeltroden' : 'rødderne'} $${h.rootsLatex}$.`,
      BASIS_TEXT[h.kind],
    ];

    if (difficulty <= 2) {
      const answers = buildAnswers([{ kind: 'expression', label: 'y(x) =', name: 'Den fuldstændige løsning y(x)', expected: homogeneous, ode: { residual: residual2(h), order: 2 } }], h.mistakes);
      return {
        key,
        prompt: t`Bestem den fuldstændige løsning til differentialligningen. Kald konstanterne $C_1$ og $C_2$.`,
        given: `${left2(h)} = 0`,
        answers,
        hints,
        solution: homogeneousSteps(h),
        skills: [rootSkill],
        mistakeExplanations: explanations(answers, ODE_MISTAKES),
      };
    }

    if (difficulty === 3) {
      const [c1, c2] = [rng.nonZero(-3, 3), rng.nonZero(-3, 3)];
      const withConstants = (a: Expr, b: Expr): Expr => simplify(substitute(substitute(homogeneous, 'C_1', a), 'C_2', b));
      const expected = withConstants(num(c1), num(c2));
      // y(0) and y'(0) of each basis function: [1, r₁], [1, r₂] or [1, α], [0, β or 1].
      const data = basisAtZero(h);
      const y0 = c1 * data.values[0] + c2 * data.values[1];
      const v0 = c1 * data.slopes[0] + c2 * data.slopes[1];
      const ode: OdeProblem = { residual: residual2(h), order: 2, initial: { x0: num(0), values: [num(y0), num(v0)] } };
      const answers = buildAnswers(
        [{ kind: 'expression', label: 'y(x) =', name: 'Løsningen y(x)', expected, ode }],
        [
          ...(h.kind !== 'distinct' && data.slopes[0] !== 0 ? [{ id: 'slopeProductRule', expr: withConstants(num(y0), num(v0, data.slopes[1])) }] : []),
          ...h.mistakes.map((m) => ({ id: m.id, expr: simplify(substitute(substitute(m.expr, 'C_1', num(c1)), 'C_2', num(c2))) })),
        ],
      );
      const system = (row: readonly [number, number]): string => terms([num(row[0]), 'C_1'], [num(row[1]), 'C_2']);
      return {
        key,
        prompt: 'Bestem den løsning, der opfylder begyndelsesbetingelserne.',
        given: t`${left2(h)} = 0,\allowbreak\quad y(0) = ${y0},\quad y'(0) = ${v0}`,
        answers,
        hints: [
          t`Find først den fuldstændige løsning. Karakterligningen er $${characteristic(h)} = 0$.`,
          t`Den fuldstændige løsning er $y = ${L(homogeneous)}$.`,
          t`Begyndelsesbetingelserne giver ligningerne $${system(data.values)} = ${y0}$ og $${system(data.slopes)} = ${v0}$.`,
        ],
        solution: [
          { title: 'Find den fuldstændige løsning', children: homogeneousSteps(h) },
          { title: t`Indsæt $x = 0$ i $y$ og $y'$`, latex: t`\begin{aligned} y(0) &= ${system(data.values)} = ${y0} \\ y'(0) &= ${system(data.slopes)} = ${v0} \end{aligned}` },
          { title: 'Løs de to ligninger', latex: t`C_1 = ${c1},\quad C_2 = ${c2}` },
          { title: 'Løsningen', latex: `y = ${L(expected)}` },
        ],
        skills: ['ode2.initial', rootSkill],
        mistakeExplanations: explanations(answers, ODE_MISTAKES),
      };
    }

    // Choose a particular solution and derive the right-hand side from it. A
    // zero root would make the guess solve the homogeneous equation.
    const eq = h.c === 0 ? doubleRoot(rng) : h;
    const roots = eq.kind === 'complex' ? [] : [-4, -3, -2, -1, 1, 2, 3, 4].filter((r) => r * r + eq.b * r + eq.c === 0);
    const k = rng.pick([-3, -2, -1, 1, 2, 3].filter((r) => !roots.includes(r)));
    const [alpha, beta] = [rng.nonZero(-3, 3), rng.int(-3, 3)];
    const variant = rng.pick(['constant', 'linear', 'exponential'] as const);
    const factor = k * k + eq.b * k + eq.c;
    const particular = variant === 'constant' ? num(alpha) : variant === 'linear' ? simplify(add(mul(num(alpha), X), num(beta))) : simplify(mul(num(alpha), exp(mul(num(k), X))));
    const q = variant === 'constant' ? num(alpha * eq.c) : variant === 'linear' ? simplify(add(mul(num(alpha * eq.c), X), num(alpha * eq.b + beta * eq.c))) : simplify(mul(num(alpha * factor), exp(mul(num(k), X))));
    const guess = variant === 'constant' ? 'A' : variant === 'linear' ? 'Ax + B' : `A${L(exp(simplify(mul(num(k), X))))}`;
    const general = add(...(particular.kind === 'add' ? particular.terms : [particular]), ...(combine(...eq.basis) as Extract<Expr, { kind: 'add' }>).terms);
    const answers = buildAnswers(
      [{ kind: 'expression', label: 'y(x) =', name: 'Den fuldstændige løsning y(x)', expected: general, ode: { residual: residual2(eq, q), order: 2 } }],
      [
        { id: 'particularMissing', expr: combine(...eq.basis) },
        { id: 'particularUndivided', expr: add(q, combine(...eq.basis)) },
        ...eq.mistakes.map((m) => ({ id: m.id, expr: add(particular, m.expr) })),
      ],
    );
    const insertion =
      variant === 'constant'
        ? t`${coef(num(eq.c))}A = ${L(q)} \quad\Leftrightarrow\quad A = ${alpha}`
        : variant === 'linear'
          ? t`${terms([num(eq.b), 'A'], [num(eq.c), '(Ax + B)'])} = ${L(q)} \quad\Leftrightarrow\quad A = ${alpha},\; B = ${beta}`
          : t`\left(${terms([num(k * k), ''], [num(eq.b * k), ''], [num(eq.c), ''])}\right)A = ${alpha * factor} \quad\Leftrightarrow\quad A = ${alpha}`;
    return {
      key,
      prompt: t`Bestem den fuldstændige løsning til den inhomogene ligning. Kald konstanterne $C_1$ og $C_2$.`,
      given: `${left2(eq)} = ${L(q)}`,
      answers,
      hints: [
        'Den fuldstændige løsning er en partikulær løsning plus den fuldstændige løsning til den homogene ligning.',
        t`Karakterligningen $${characteristic(eq)} = 0$ giver $${eq.rootsLatex}$.`,
        t`Gæt en partikulær løsning af samme type som højresiden: $y_p = ${guess}$. Sæt den ind i ligningen.`,
      ],
      solution: [
        { title: 'Løs den homogene ligning', children: homogeneousSteps(eq) },
        { title: 'Gæt en partikulær løsning', text: 'Gættet har samme form som højresiden. Indsæt det, og sammenlign koefficienterne.', latex: t`y_p = ${guess}` },
        { title: 'Bestem koefficienterne', latex: insertion },
        { title: 'Læg løsningerne sammen', latex: `y = ${L(general)}` },
      ],
      skills: ['ode2.inhomogeneous', eq.kind === 'complex' ? 'ode2.complex' : 'ode2.characteristic'],
      mistakeExplanations: explanations(answers, ODE_MISTAKES),
    };
  },
};

function basisAtZero(h: Homogeneous): { values: [number, number]; slopes: [number, number] } {
  const alpha = -h.b / 2;
  const half = Math.sqrt(Math.abs(h.discriminant)) / 2;
  if (h.kind === 'distinct') return { values: [1, 1], slopes: [alpha + half, alpha - half] };
  return { values: [1, 0], slopes: [alpha, h.kind === 'double' ? 1 : half] };
}
