/** Equations, systems and inequalities. The rest of the chapter is in algebra.ts. */
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, mul, num, pow, ratNum, sqrt, sub, substitute, sym, X } from '@/engine/expressions/expr.ts';
import type { Rational } from '@/engine/expressions/rational.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { evaluatePoly, fromRoots, mulPoly, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import type { Task } from './algebra.ts';
import { ALGEBRA_MISTAKES, clean, int, lcm, linear, mistake, N, paren, PL, sumLatex, times } from './algebra.ts';
import { buildAnswers, buildChoice, explanations, L, P, signed } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

const equation = (left: Expr, right: Expr): string => `${L(left)} = ${L(right)}`;
const orList = (parts: readonly string[]): string => parts.join(t` \quad\text{eller}\quad `);
const solutions = (roots: readonly Rational[]): string => orList(roots.map((r) => `x = ${N(r)}`));

// ---------- Equations: first degree ----------

interface EquationTask extends Task {
  readonly roots: readonly Rational[];
  readonly skills: readonly string[];
}

/** k(px + a), a term of a linear equation. A constant has p = 0. */
interface LinearTerm {
  readonly k: number;
  readonly p: number;
  readonly a: number;
}

const sumOf = (terms: readonly LinearTerm[], part: (x: LinearTerm) => number): number => terms.reduce((s, x) => s + part(x), 0);
const slopeOf = (terms: readonly LinearTerm[]): number => sumOf(terms, (x) => x.k * x.p);
const constantOf = (terms: readonly LinearTerm[]): number => sumOf(terms, (x) => x.k * x.a);
const bracketSum = (terms: readonly LinearTerm[]): Expr => add(...terms.map(({ k, p, a }) => times(k, linear(p, a))));
const expandedSum = (terms: readonly LinearTerm[]): Expr =>
  add(...terms.flatMap(({ k, p, a }) => [...(p === 0 ? [] : [times(k * p, X)]), ...(a === 0 ? [] : [num(k * a)])]));
/** The greatest whole number that divides all of them. */
const divisorOf = (...numbers: readonly number[]): number => Number(numbers.map((n) => BigInt(Math.abs(n))).reduce(Q.gcd));
/** The same bracket twice, as in 3(x − 2) − (x − 2), or up to a sign: then the solution can be seen at once. */
const sameBracket = (x: LinearTerm, y: LinearTerm): boolean => x.p * y.a === y.p * x.a;

/** An equation of first degree, with the terms left when every fraction has been removed. */
interface LinearEquation {
  readonly given: string;
  readonly left: readonly LinearTerm[];
  readonly right: readonly LinearTerm[];
  /** Both sides are multiplied by this number to remove the fractions. */
  readonly common: number;
  readonly cleared: string;
  /** The mistake of letting a minus reach only the first term. */
  readonly minus: string;
  readonly hints: readonly RichText[];
}

/** 3(x + 2) − 2(x − 1) = x + 5 */
function equationWithBrackets(rng: Rng): LinearEquation | null {
  const first = { k: rng.int(2, 5), p: rng.pick([1, 1, 2]), a: rng.nonZero(-5, 5) };
  const second = { k: -rng.int(1, 4), p: 1, a: rng.nonZero(-6, 6) };
  const left = [first, second];
  const right = [{ k: 1, p: rng.int(-3, 3), a: rng.nonZero(-9, 9) }];
  // No bracket with a common factor inside, such as 3(2x + 4), and an x on the left when it is reduced.
  if (divisorOf(first.p, first.a) > 1 || sameBracket(first, second) || slopeOf(left) === 0) return null;
  const given = equation(bracketSum(left), bracketSum(right));
  return {
    given,
    left,
    right,
    common: 1,
    cleared: given,
    minus: 'algMinusBracket',
    hints: [
      'Fjern parenteserne først. Saml derefter leddene med $x$ på den ene side og tallene på den anden.',
      'Faktoren foran en parentes ganges på alle led, og et minus foran skifter fortegn på alle led.',
    ],
  };
}

/** (x + 1)/2 − (x − 3)/5 = 2, or one fraction on each side. */
function equationWithFractions(rng: Rng): LinearEquation | null {
  const [b, d] = rng.pick([[2, 3], [2, 4], [2, 5], [3, 2], [3, 4], [3, 5], [4, 3], [4, 6], [5, 2], [6, 4]] as const);
  const common = Number(lcm(BigInt(b), BigInt(d)));
  const first = { k: common / b, p: rng.pick([1, 1, 2, 3]), a: rng.int(-5, 5) };
  const second = { k: common / d, p: rng.pick([1, 1, 2]), a: rng.nonZero(-6, 6) };
  // No numerator with a common factor, and no fraction such as 2x/4.
  if (divisorOf(first.p, first.a || b) > 1 || divisorOf(second.p, second.a) > 1 || sameBracket(first, second)) return null;
  const [one, two] = [div(linear(first.p, first.a), num(b)), div(linear(second.p, second.a), num(d))];
  const shared = {
    common,
    minus: 'algMinusFraction',
    hints: [
      'Fjern brøkerne først: Gang begge sider af ligningen med en fællesnævner.',
      t`Den mindste fællesnævner er $${common}$. Sæt parentes om hver tæller, når du ganger, så hele tælleren kommer med.`,
    ],
  };
  if (rng.chance(0.3)) return { ...shared, given: equation(one, two), left: [first], right: [second], cleared: equation(bracketSum([first]), bracketSum([second])) };
  const minus = rng.chance(0.65);
  const e = rng.nonZero(-3, 5);
  const left = [first, { ...second, k: minus ? -second.k : second.k }];
  return {
    ...shared,
    given: equation(minus ? sub(one, two) : add(one, two), num(e)),
    left,
    right: [{ k: common, p: 0, a: e }],
    cleared: t`${L(bracketSum(left))} = ${common}\cdot ${paren(int(e))}`,
  };
}

/** The solution when the constants of the brackets are treated wrongly. */
const withConstants = ({ left, right }: LinearEquation, slope: number, part: (x: LinearTerm) => number): Rational =>
  Q.rat(sumOf(right, part) - sumOf(left, part), slope);
/** The number in front of the bracket reaches only its first term. */
const firstTermOnly = (y: LinearTerm): number => (y.p === 0 ? y.k : Math.sign(y.k)) * y.a;

function linearTask(rng: Rng): EquationTask {
  const draw = rng.chance(0.6) ? equationWithFractions : equationWithBrackets;
  const whole = rng.chance(0.6);
  const drawnEquation = clean(() => {
    const drawn = draw(rng);
    if (!drawn) return null;
    const [slope, constant] = [slopeOf(drawn.left) - slopeOf(drawn.right), constantOf(drawn.right) - constantOf(drawn.left)];
    if (Math.abs(slope) < 2 || constant === 0 || constant === slope) return null;
    const x = Q.rat(constant, slope);
    // A typical mistake must not lead to the right solution.
    if (Q.ratEquals(withConstants(drawn, slope, firstTermOnly), x)) return null;
    return Q.isInteger(x) === whole && x.d <= 4n && Math.abs(Q.toNumber(x)) <= 8 ? { ...drawn, x, slope, constant } : null;
  });
  const { x, slope, constant, given, cleared, left, right, common, minus, hints } = drawnEquation;
  const rightSlope = slopeOf(right);
  const slopeUnmoved = slopeOf(left) + rightSlope;
  const value = Q.div(Q.add(Q.mul(int(slopeOf(left)), x), int(constantOf(left))), int(common));
  const expanded = equation(expandedSum(left), expandedSum(right));
  const reduced = equation(linear(slopeOf(left), constantOf(left)), linear(rightSlope, constantOf(right)));
  const isolated = equation(times(slope, X), num(constant));
  return {
    given,
    roots: [x],
    skills: ['alg.equations'],
    mistakes: [
      mistake(minus, withConstants(drawnEquation, slope, (y) => Math.abs(y.k) * y.a)),
      mistake('algFirstTermOnly', withConstants(drawnEquation, slope, firstTermOnly)),
      ...(rightSlope === 0 && common > 1 ? [mistake('algRightSideNotMultiplied', Q.rat(constantOf(right) / common - constantOf(left), slope))] : []),
      ...(rightSlope === 0
        ? [mistake('algMovedWithoutSign', Q.rat(constantOf(right) + constantOf(left), slope))]
        : slopeUnmoved === 0 ? [] : [mistake('algMovedWithoutSign', Q.rat(constant, slopeUnmoved))]),
      mistake('algDividedWrongWay', Q.div(Q.ONE, x)),
    ],
    hints: [...hints, common > 1 ? t`Uden brøker står der $${cleared}$.` : t`Uden parenteser står der $${expanded}$.`],
    solution: [
      ...(common > 1 ? [{ title: t`Gang begge sider med fællesnævneren $${common}$`, latex: cleared }] : []),
      { title: 'Gang parenteserne ud', latex: expanded },
      ...(reduced === expanded || reduced === isolated ? [] : [{ title: 'Reducér hver side', latex: reduced }]),
      { title: 'Saml leddene med $x$ på venstre side og tallene på højre side', latex: isolated },
      { title: t`Divider med $${slope}$`, latex: `x = ${N(x)}` },
      { title: 'Kontrol', text: t`Indsæt $x = ${N(x)}$ i den oprindelige ligning. Begge sider giver $${N(value)}$.` },
    ],
  };
}

// ---------- Equations: second degree ----------

const integer = (r: Rational | undefined): number => Number((r ?? Q.ZERO).n);

/** The formula for ax² + bx + c = 0 step by step, when the square root of D is a whole number. */
function quadraticSteps(a: number, b: number, c: number): SolutionStep[] {
  const D = b * b - 4 * a * c;
  return [
    { title: 'Beregn diskriminanten', text: t`Her er $a = ${a}$, $b = ${b}$ og $c = ${c}$.`, latex: t`D = b^2 - 4ac = ${P(num(b))}^2 - 4\cdot ${P(num(a))}\cdot ${P(num(c))} = ${D}` },
    { title: 'Brug løsningsformlen', latex: t`x = \frac{-b \pm \sqrt{D}}{2a} = \frac{${-b} \pm \sqrt{${D}}}{2\cdot ${P(num(a))}} = \frac{${-b} \pm ${Math.sqrt(D)}}{${2 * a}}` },
  ];
}

/** (−b ± √D)/(2a) for the mistaken coefficients, when the roots are real. */
function wrongRoots(id: string, a: number, b: number, c: number): MistakePattern[] {
  const D = b * b - 4 * a * c;
  if (D < 0) return [];
  return [1, -1].map((s) => ({ id, expr: simplify(div(add(num(-b), times(s, sqrt(num(D)))), num(2 * a))) }));
}

const descending = (roots: readonly Rational[]): Rational[] => [...roots].sort((a, b) => Q.compare(b, a));

function quadraticTask(rng: Rng): EquationTask {
  const a = rng.weighted([[1, 3], [2, 2], [3, 1]] as const);
  // With a leading coefficient one root is a fraction, so the equation cannot be divided by a number first.
  const roots = clean(() => {
    const pair = [a === 1 ? int(rng.nonZero(-6, 6)) : Q.rat(rng.nonZero(-7, 7), a), int(rng.nonZero(-6, 6))] as const;
    const [sum, product, distance] = [Q.add(...pair), Q.mul(...pair), Q.sub(...pair)].map((r) => Math.abs(a * Q.toNumber(r)));
    const clear = pair[0].d === BigInt(a) && sum! > 0 && product! <= 36 && distance! > 0 && distance! <= 13;
    return clear ? descending(pair) : null;
  });
  const p = fromRoots(roots, int(a));
  const [c, b] = [integer(p[0]), integer(p[1])];
  const form = rng.pick(['standard', 'moved', 'moved-term', 'product'] as const);
  // x(ax + b) = −c, or (x + u)(x + b − u) = u(b − u) − c when a = 1.
  const u = a === 1 && rng.chance(0.5) ? clean(() => { const v = rng.nonZero(-5, 5); return v !== b - v && b !== v && v * (b - v) !== c ? v : null; }) : 0;
  const w = u * (b - u) - c;
  const given = {
    standard: equation(polyToExpr(p), num(0)),
    moved: equation(polyToExpr(poly(a, 0, 0)), polyToExpr(poly(-b, -c))),
    'moved-term': equation(polyToExpr(poly(a, 0, c)), polyToExpr(poly(-b, 0))),
    product: equation(mul(linear(1, u), linear(a, b - u)), num(w)),
  }[form];
  const notCollected = {
    standard: [],
    moved: wrongRoots('algNotCollected', a, -b, -c),
    'moved-term': wrongRoots('algNotCollected', a, -b, c),
    product: [-u, w - u].map((v) => mistake('algZeroRuleNonZero', int(v))).concat([u - b, w - b + u].map((v) => mistake('algZeroRuleNonZero', Q.rat(v, a)))),
  }[form];
  const collected = `${PL(p)} = 0`;
  const D = b * b - 4 * a * c;
  const insert = (x: Rational): Rational => (form === 'moved' ? Q.mul(int(a), Q.mul(x, x)) : Q.mul(int(-b), x));
  return {
    given,
    roots,
    skills: ['alg.quadratic'],
    mistakes: [
      ...notCollected,
      ...roots.map((x) => mistake('algQuadraticSign', Q.neg(x))),
      ...(a > 1 ? roots.map((x) => mistake('algQuadraticDenominator', Q.mul(x, int(a)))) : []),
      ...[1, -1].map((s) => mistake('algQuadraticDenominator', Q.add(int(-b), Q.rat(s * Math.sqrt(D), 2 * a)))),
    ],
    hints: [
      form === 'standard' ? 'Højre side er $0$, så koefficienterne $a$, $b$ og $c$ kan aflæses direkte.' : form === 'product' ? 'Højre side er ikke $0$, så nulreglen kan ikke bruges endnu. Gang ud, og saml alt på venstre side.' : 'Saml først alle led på venstre side, så højre side bliver $0$.',
      t`Ligningen $ax^2 + bx + c = 0$ har løsningerne $x = \frac{-b \pm \sqrt{D}}{2a}$, hvor $D = b^2 - 4ac$.`,
      form === 'standard' ? t`$a = ${a}$, $b = ${b}$ og $c = ${c}$ giver $D = ${D}$.` : t`Ligningen bliver $${collected}$, og $D = ${D}$.`,
    ],
    solution: [
      ...(form === 'standard' ? [] : [{ title: form === 'product' ? 'Gang ud, og saml på venstre side' : 'Saml alle led på venstre side', latex: form === 'product' ? t`${equation(polyToExpr(mulPoly(poly(1, u), poly(a, b - u))), num(w))} \quad\Leftrightarrow\quad ${collected}` : collected }]),
      ...quadraticSteps(a, b, c),
      { title: 'Løsninger', latex: solutions(roots) },
      form === 'standard'
        ? { title: 'Kontrol', text: t`Løsningernes sum skal være $-\frac{b}{a}$, og deres produkt skal være $\frac{c}{a}$.`, latex: t`${N(roots[0]!)} + ${paren(roots[1]!)} = ${N(Q.rat(-b, a))}, \qquad ${N(roots[0]!)}\cdot ${paren(roots[1]!)} = ${N(Q.rat(c, a))}` }
        : { title: 'Kontrol', text: form === 'product' ? t`Indsæt i den oprindelige ligning. Begge løsninger giver $${w}$ på venstre side.` : t`Indsæt i den oprindelige ligning. $x = ${N(roots[0]!)}$ giver $${N(insert(roots[0]!))}$ på begge sider, og $x = ${N(roots[1]!)}$ giver $${N(insert(roots[1]!))}$.` },
    ],
  };
}

// ---------- Equations: the zero-product rule ----------

function zeroRuleTask(rng: Rng): EquationTask {
  const variant = rng.weighted([['cubic', 3], ['common-factor', 2], ['square', 2]] as const);
  const check = (roots: readonly Rational[], side: Polynomial): SolutionStep => {
    const values = roots.map((r) => t`$${N(evaluatePoly(side, r))}$ for $x = ${N(r)}$`);
    return { title: 'Kontrol', text: t`Indsæt i den oprindelige ligning. Begge sider giver ${values.slice(0, -1).join(', ')} og ${values.slice(-1).join('')}.` };
  };

  if (variant === 'common-factor') {
    const a = rng.int(2, 6);
    const p = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((v) => Math.abs(v) !== a));
    const factor = linear(1, -p);
    const roots = descending([int(a), int(-a), int(p)]);
    return {
      given: equation(mul(pow(X, num(2)), factor), mul(num(a * a), factor)),
      roots,
      skills: ['alg.equations'],
      mistakes: [mistake('algFactorRootSign', int(-p)), mistake('algSquareRootNotTaken', int(a * a)), mistake('algSquareRootNotTaken', Q.rat(a * a, 2))],
      hints: [
        t`Begge sider har faktoren $${L(factor)}$. Divider ikke med den, for den kan være $0$. Saml i stedet på venstre side.`,
        t`Sæt den fælles faktor $(${L(factor)})$ uden for en ny parentes, og brug nulreglen: Et produkt er $0$, når mindst én af faktorerne er $0$.`,
        t`Ligningen bliver $(x^2 - ${a * a})(${L(factor)}) = 0$.`,
      ],
      solution: [
        { title: 'Saml på venstre side', latex: t`${L(mul(pow(X, num(2)), factor))} - ${L(mul(num(a * a), factor))} = 0` },
        { title: t`Sæt $(${L(factor)})$ uden for en ny parentes`, latex: t`(x^{2} - ${a * a})(${L(factor)}) = 0` },
        { title: 'Faktorisér med kvadratsætningen', latex: t`(x - ${a})(x + ${a})(${L(factor)}) = 0` },
        { title: 'Brug nulreglen', text: 'Produktet er $0$, når mindst én af faktorerne er $0$.', latex: solutions(roots) },
        check(roots, mulPoly(poly(1, 0, 0), poly(1, -p))),
      ],
    };
  }

  if (variant === 'square') {
    // k·p²x³ = k·a²x has the solutions 0 and ±a/p.
    const { k, p, a } = clean(() => {
      const drawn = { k: rng.pick([1, 2, 3]), p: rng.pick([1, 1, 2, 3]), a: rng.int(1, 7) };
      const clear = Q.gcd(BigInt(drawn.p), BigInt(drawn.a)) === 1n && drawn.p * drawn.a > 1 && drawn.k * drawn.p ** 2 <= 12 && drawn.k * drawn.a ** 2 <= 75;
      return clear ? drawn : null;
    });
    const r = Q.rat(a, p);
    const roots = [r, Q.ZERO, Q.neg(r)];
    const [left, right] = [poly(k * p * p, 0, 0, 0), poly(k * a * a, 0)];
    const front = L(times(k, X));
    const [minus, plus] = [L(linear(p, -a)), L(linear(p, a))];
    return {
      given: `${PL(left)} = ${PL(right)}`,
      roots,
      skills: ['alg.equations'],
      mistakes: [
        mistake('algSquareRootNotTaken', Q.mul(r, r)),
        mistake('algSquareRootNotTaken', Q.div(Q.mul(r, r), int(2))),
        ...(p > 1 ? [int(a), int(-a), Q.rat(p, a), Q.rat(-p, a)].map((v) => mistake('algLinearFactor', v)) : []),
      ],
      hints: [
        'Divider ikke med $x$, for $x$ kan være $0$. Saml i stedet alle led på venstre side.',
        t`Sæt $${front}$ uden for en parentes, og brug nulreglen: Et produkt er $0$, når mindst én af faktorerne er $0$.`,
        t`Ligningen bliver $${front}(${PL(poly(p * p, 0, -a * a))}) = 0$.`,
      ],
      solution: [
        { title: 'Saml på venstre side', latex: t`${PL(left)} - ${PL(right)} = 0` },
        { title: t`Sæt $${front}$ uden for en parentes`, latex: t`${front}(${PL(poly(p * p, 0, -a * a))}) = 0` },
        { title: 'Faktorisér med kvadratsætningen', latex: t`${front}(${minus})(${plus}) = 0` },
        { title: 'Brug nulreglen', text: 'Produktet er $0$, når mindst én af faktorerne er $0$.', latex: orList([`${front} = 0`, `${minus} = 0`, `${plus} = 0`]) },
        { title: 'Løsninger', latex: solutions(roots) },
        check(roots, left),
      ],
    };
  }

  const k = rng.pick([1, 1, 2, 3]);
  const [r1, r2] = clean(() => {
    const pair = [rng.nonZero(-5, 5), rng.nonZero(-5, 5)] as const;
    return pair[0] === pair[1] || pair[0] + pair[1] === 0 ? null : pair;
  });
  const [b, c] = [-(r1 + r2), r1 * r2];
  const roots = descending([Q.ZERO, int(r1), int(r2)]);
  const front = L(times(k, X));
  const inner = PL(poly(1, b, c));
  // The x term, or both lower terms, start on the right-hand side.
  const [left, right] = rng.chance(0.5) ? [poly(k, k * b, 0, 0), poly(-k * c, 0)] : [poly(k, 0, 0, 0), poly(-k * b, -k * c, 0)];
  return {
    given: `${PL(left)} = ${PL(right)}`,
    roots,
    skills: ['alg.equations', 'alg.quadratic'],
    mistakes: [
      ...[r1, r2].map((r) => mistake('algFactorRootSign', int(-r))),
      ...wrongRoots('algMovedWithoutSign', 1, left.length === right.length + 2 ? b : -b, -c),
    ],
    hints: [
      'Divider ikke med $x$, for $x$ kan være $0$. Saml i stedet alle led på venstre side.',
      t`Sæt $${front}$ uden for en parentes, og brug nulreglen: Et produkt er $0$, når mindst én af faktorerne er $0$.`,
      t`Ligningen bliver $${front}(${inner}) = 0$. Løs andengradsligningen for sig.`,
    ],
    solution: [
      { title: 'Saml på venstre side', latex: `${PL(poly(k, k * b, k * c, 0))} = 0` },
      { title: t`Sæt $${front}$ uden for en parentes`, latex: `${front}(${inner}) = 0` },
      { title: 'Brug nulreglen', text: 'Produktet er $0$, når mindst én af faktorerne er $0$.', latex: orList([`${front} = 0`, `${inner} = 0`]) },
      { title: 'Løs andengradsligningen', children: quadraticSteps(1, b, c) },
      { title: 'Løsninger', latex: solutions(roots) },
      check(roots, left),
    ],
  };
}

// ---------- Equations: square roots ----------

function radicalTask(rng: Rng): EquationTask {
  // With y = x + c the squared equation is (y − u)(y − v) = 0, and only y = u > 0 is a square root.
  const { u, v, c } = clean(() => {
    const drawn = { u: rng.int(1, 7), v: -rng.int(1, 7), c: rng.int(-6, 6) };
    const a = drawn.u + drawn.v;
    const b = a * drawn.c - drawn.u * drawn.v;
    const clear = a !== 0 && Math.abs(a) <= 5 && (b > 0 || (a > 0 && b < 0)) && Math.abs(b) <= 40;
    // Neither candidate is 0, and they are not ±the same number.
    return clear && drawn.c !== drawn.u && drawn.c !== drawn.v && 2 * drawn.c !== a ? drawn : null;
  });
  const a = u + v;
  const b = a * c - u * v;
  const [x, lure] = [u - c, v - c];
  /** ax + b, written as b − x when a is negative. */
  const inside = a < 0 ? add(num(b), times(a, X)) : linear(a, b);
  const radical = sqrt(inside);
  const isolated = equation(radical, linear(1, c));
  // Sometimes the root has to be isolated first.
  const loose = c !== 0 && rng.chance(0.3);
  const quadratic = poly(1, 2 * c - a, c * c - b);
  /** Both sides of the isolated equation, where the right-hand side is y. */
  const compare = (value: number, y: number, word: string): RichText =>
    t`Venstre side er $\sqrt{${a * value + b}} = ${Math.abs(y)}$, ${word} højre side er $${c === 0 ? '' : `${value} ${signed(String(c))} = `}${y}$.`;
  return {
    given: loose ? equation(sub(X, radical), num(-c)) : isolated,
    roots: [int(x)],
    skills: ['alg.equations', 'alg.quadratic'],
    mistakes: [
      mistake('algFalseRoot', int(lure)),
      ...[-x, -lure].map((r) => mistake('algQuadraticSign', int(r))),
      ...(a === 1 ? [] : [mistake('algRightSideNotSquared', Q.rat(c - b, a - 1))]),
      ...(c === 0 ? [] : wrongRoots('algSquareNoMiddle', 1, -a, c * c - b)),
    ],
    hints: [
      loose ? 'Isolér kvadratroden på den ene side, før du gør noget andet.' : 'Kvadratroden står alene, så den forsvinder, når du kvadrerer begge sider.',
      'Kvadrering kan give en falsk løsning. Løs andengradsligningen, og indsæt begge tal i den oprindelige ligning.',
      t`Kvadreringen giver $${equation(inside, c === 0 ? pow(X, num(2)) : pow(linear(1, c), num(2)))}$, altså $${PL(quadratic)} = 0$.`,
    ],
    solution: [
      ...(loose ? [{ title: 'Isolér kvadratroden', latex: isolated }] : []),
      { title: 'Kvadrér begge sider', text: 'Det kan give falske løsninger, så resultatet skal kontrolleres til sidst.', latex: c === 0 ? equation(inside, pow(X, num(2))) : t`${equation(inside, pow(linear(1, c), num(2)))} = ${PL(poly(1, 2 * c, c * c))}` },
      { title: 'Saml på én side', latex: `${PL(quadratic)} = 0` },
      { title: 'Løs andengradsligningen', children: [...quadraticSteps(1, 2 * c - a, c * c - b), { title: 'To kandidater', latex: solutions([int(x), int(lure)]) }] },
      {
        title: t`Indsæt begge tal i $${isolated}$`,
        children: [{ title: t`$x = ${x}$ er en løsning`, text: compare(x, u, 'og') }, { title: t`$x = ${lure}$ er en falsk løsning`, text: compare(lure, v, 'men') }],
      },
      { title: 'Løsningen', latex: `x = ${x}` },
    ],
  };
}

const EQUATIONS = [
  { task: linearTask, prompt: 'Løs ligningen. Skriv løsningen som et helt tal eller en uforkortelig brøk.' },
  { task: quadraticTask, prompt: 'Bestem begge løsninger til ligningen. Skriv dem som hele tal eller uforkortelige brøker.' },
  { task: zeroRuleTask, prompt: 'Bestem alle tre løsninger til ligningen. Skriv dem som hele tal eller uforkortelige brøker.' },
  { task: radicalTask, prompt: 'Ligningen har præcis én løsning. Bestem den, og kontrollér den ved at indsætte den i ligningen.' },
] as const;

export const equationGenerator: ExerciseGenerator = {
  ...exerciseType('equation-solving'),
  generate(seed, difficulty) {
    const { task: draw, prompt } = EQUATIONS[difficulty - 1]!;
    const { given, roots, mistakes, hints, solution, skills } = draw(createRng(seed));
    const several = roots.length > 1;
    const answers = buildAnswers(
      roots.map((r, k) => ({ kind: 'number', form: 'fraction', exact: true, label: several ? `x_{${k + 1}} =` : 'x =', name: several ? `Løsning ${k + 1}` : 'Løsningen x', expected: ratNum(r) })),
      mistakes,
    );
    return {
      key: { generator: 'equation-solving', difficulty, seed },
      prompt,
      given,
      answers,
      ...(several ? { unordered: true } : {}),
      hints,
      solution,
      skills,
      mistakeExplanations: explanations(answers, ALGEBRA_MISTAKES),
    };
  },
};

// ---------- Two equations with two unknowns ----------

/** ax + by = c */
type Row = readonly [number, number, number];
type Pair<T> = readonly [T, T];

const NAMES = ['x', 'y'] as const;
const ORDINAL = ['første', 'anden'] as const;
const system = (rows: Pair<Row>): string =>
  t`\begin{aligned} ${rows.map(([a, b, c]) => `${L(add(times(a, X), times(b, sym('y'))))} &= ${c}`).join(' \\\\ ')} \end{aligned}`;

/** Rows as they are normally written: no common factor, a plus somewhere on the left, and not a minus first in both. */
const tidy = (rows: Pair<Row>): boolean => rows.every((r) => divisorOf(...r) === 1 && (r[0] > 0 || r[1] > 0)) && rows.some(([a]) => a > 0);

/** The row with numbers in place of the unknowns, as two sides: "2·4 - 3" and "8 - 3 = 5". */
function inserted(row: Row, values: Pair<Rational>): Pair<string> {
  const term = (v: Rational, k: number): string => {
    const factor = row[k]!;
    if (Math.abs(factor) !== 1) return t`${factor}\cdot ${paren(v)}`;
    return factor < 0 ? `-${paren(v)}` : k === 0 ? N(v) : paren(v);
  };
  return [sumLatex(values.map(term)), `${sumLatex(values.map((v, k) => N(Q.mul(int(row[k]!), v))))} = ${row[2]}`];
}

interface SystemTask extends Omit<Task, 'mistakes' | 'given'> {
  readonly rows: Pair<Row>;
  readonly values: Pair<Rational>;
  /** Wrong pairs (x, y). */
  readonly wrong: ReadonlyArray<{ readonly id: string; readonly values: Pair<Rational> }>;
}

/** Something for the unknown in column u and for the other one, in the order (x, y). */
const asPair = <T>(u: number, inU: T, inOther: T): Pair<T> => (u === 0 ? [inU, inOther] : [inOther, inU]);

function substitutionTask(rng: Rng): SystemTask {
  // Row i can be solved for column u, because its coefficient there is s = ±1.
  const [i, u] = [rng.int(0, 1), rng.int(0, 1)];
  const other = 1 - u;
  const s = rng.pick([1, 1, -1]);
  const { rows, values, k, p, q, c, d, slope } = clean(() => {
    const values = [rng.nonZero(-6, 6), rng.nonZero(-6, 6)] as const;
    const [k, p, q] = [0, 1, 2].map(() => rng.pick([-5, -4, -3, -2, 2, 3, 4, 5])) as [number, number, number];
    const slope = q - p * s * k;
    const [c, d] = [s * values[u]! + k * values[other]!, p * values[u]! + q * values[other]!];
    const [solved, second]: Pair<Row> = [[...asPair(u, s, k), c], [...asPair(u, p, q), d]];
    const rows: Pair<Row> = i === 0 ? [solved, second] : [second, solved];
    return values[0] === values[1] || Math.abs(slope) < 2 || !tidy(rows) ? null : { rows, values, k, p, q, c, d, slope };
  });
  const [inU, inOther] = [values[u]!, values[other]!];
  const [U, W] = [NAMES[u]!, NAMES[other]!];
  const w = sym(W);
  /** The term and the constant of the isolated expression: 5x - 32, but 11 - 3x. */
  const inOrder = (term: string, constant: number): string => sumLatex(c === 0 ? [term] : s * c > 0 && s * k > 0 ? [String(constant), term] : [term, String(constant)]);
  const isolated = inOrder(L(times(-s * k, w)), s * c);
  /** The isolated expression in the other equation, before and after the bracket is multiplied out. */
  const inPlace = c === 0 && s * k < 0 ? t`${p}\cdot ${isolated}` : t`${p}${c === 0 ? t`\cdot ` : ''}(${isolated})`;
  const expanded = inOrder(L(times(-p * s * k, w)), p * s * c);
  const secondWith = (latex: string): string => `${sumLatex(asPair(u, latex, L(times(q, w))))} = ${d}`;
  const constant = d - p * s * c;
  /** The pair that follows from a wrong value of the other unknown. */
  const following = (value: Rational, front = -s * k): Pair<Rational> => asPair(u, Q.add(int(s * c), Q.mul(int(front), value)), value);
  const unturned = q + p * s * k;
  const firstOnly = q - s * k;
  const checks = rows.map((r) => inserted(r, [int(values[0]), int(values[1])]));
  return {
    rows,
    values: [int(values[0]), int(values[1])],
    wrong: [
      { id: 'algSwapped', values: [int(values[1]), int(values[0])] },
      ...(unturned === 0 ? [] : [{ id: 'algSubstitutionSign', values: following(Q.rat(constant, unturned)) }, { id: 'algSubstitutionSign', values: following(Q.rat(constant, unturned), s * k) }]),
      ...(firstOnly === 0 || c === 0 ? [] : [{ id: 'algFirstTermOnly', values: following(Q.rat(constant, firstOnly)) }]),
    ],
    hints: [
      t`Find en ubekendt med koefficienten $1$ eller $-1$. Den er let at isolere.`,
      t`Isolér $${U}$ i den ${ORDINAL[i]} ligning, og indsæt udtrykket i den ${ORDINAL[1 - i]}. Så er der kun én ubekendt tilbage.`,
      t`Den ${ORDINAL[i]} ligning giver $${U} = ${isolated}$.`,
    ],
    solution: [
      { title: t`Isolér $${U}$ i den ${ORDINAL[i]} ligning`, latex: `${U} = ${isolated}` },
      { title: t`Indsæt i den ${ORDINAL[1 - i]} ligning`, ...(inPlace.includes('(') ? { text: 'Sæt parentes om udtrykket.' } : {}), latex: secondWith(inPlace) },
      { title: t`Bestem $${W}$`, latex: t`${secondWith(expanded)} \quad\Leftrightarrow\quad ${equation(times(slope, w), num(constant))} \quad\Leftrightarrow\quad ${W} = ${inOther}` },
      { title: t`Beregn $${U}$`, latex: t`${U} = ${inOrder(t`${-s * k}\cdot ${P(num(inOther))}`, s * c)} = ${inU}` },
      { title: 'Kontrol i begge ligninger', latex: t`\begin{aligned} ${checks.map(([left, right]) => `${left} &= ${right}`).join(' \\\\ ')} \end{aligned}` },
    ],
  };
}

function eliminationTask(rng: Rng): SystemTask {
  const { rows, values, v, m, terms, sign } = clean(() => {
    const whole = rng.chance(0.6);
    const [first, second] = [int(rng.nonZero(-5, 5)), whole ? int(rng.nonZero(-5, 5)) : Q.rat(rng.nonZero(-5, 5), rng.pick([2, 3]))];
    const values: Pair<Rational> = rng.chance(0.5) ? [first, second] : [second, first];
    const [a1, b1, a2, b2] = Array.from({ length: 4 }, () => rng.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6])) as [number, number, number, number];
    const right = (a: number, b: number): Rational => Q.add(Q.mul(int(a), values[0]), Q.mul(int(b), values[1]));
    const [c1, c2] = [right(a1, b1), right(a2, b2)];
    if (!Q.isInteger(c1) || !Q.isInteger(c2) || Q.ratEquals(...values) || a1 * b2 === a2 * b1) return null;
    const rows: Pair<Row> = [[a1, b1, Number(c1.n)], [a2, b2, Number(c2.n)]];
    if (!tidy(rows) || rows.some((r) => Math.abs(r[2]) > 40)) return null;
    /** Eliminate the unknown that needs the smallest numbers. */
    const common = [0, 1].map((k) => Number(lcm(BigInt(Math.abs(rows[0][k]!)), BigInt(Math.abs(rows[1][k]!)))));
    const v = common[0]! < common[1]! ? 0 : 1;
    const m = rows.map((r) => common[v]! / Math.abs(r[v]!)) as [number, number];
    const terms = rows.map((r, k) => r.map((n) => n * m[k]!)) as [number[], number[]];
    const sign = Math.sign(rows[0][v]!) === Math.sign(rows[1][v]!) ? -1 : 1;
    const slope = terms[0][1 - v]! + sign * terms[1][1 - v]!;
    return Math.abs(slope) > 1 && Math.abs(slope) <= 40 ? { rows, values, v, m, terms, sign } : null;
  });
  const w = 1 - v;
  const [V, W] = [NAMES[v]!, NAMES[w]!];
  const [c1, c2] = [terms[0][2]!, terms[1][2]!];
  const [k1, k2] = [terms[0][w]!, terms[1][w]!];
  const slope = k1 + sign * k2;
  const constant = c1 + sign * c2;
  /** The pair that follows from a wrong value of the first unknown found, inserted in the first equation. */
  const following = (value: Rational): Pair<Rational> => asPair(v, Q.div(Q.sub(int(rows[0][2]), Q.mul(int(rows[0][w]!), value)), int(rows[0][v]!)), value);
  const wrong = (id: string, top: number, bottom: number): SystemTask['wrong'] => (bottom === 0 ? [] : [{ id, values: following(Q.rat(top, bottom)) }]);
  const multiplied: Pair<Row> = [[terms[0][0]!, terms[0][1]!, c1], [terms[1][0]!, terms[1][1]!, c2]];
  const op = (latex: string): string => (sign < 0 ? `- ${latex.startsWith('-') ? `(${latex})` : latex}` : signed(latex));
  const factors = m.map((f, k) => (f === 1 ? '' : t`den ${ORDINAL[k]!} ligning med $${f}$`)).filter(Boolean);
  const inFirst = (value: Rational): string => sumLatex([0, 1].map((k) => (k === w ? t`${rows[0][k]!}\cdot ${paren(value)}` : L(times(rows[0][k]!, sym(V))))));
  const found = values[w]!;
  const rest = Q.sub(int(rows[0][2]), Q.mul(int(rows[0][w]!), found));
  const combined = t`${L(times(k1, sym(W)))} ${op(L(times(k2, sym(W))))} = ${c1 === 0 || c2 === 0 ? constant : `${c1} ${op(String(c2))}`}`;
  return {
    rows,
    values,
    wrong: [
      { id: 'algSwapped', values: [values[1], values[0]] },
      ...(sign < 0 ? [...wrong('algEliminationSign', c1 + c2, slope), ...wrong('algEliminationSign', c1 - c2, k1 + k2)] : wrong('algEliminationSign', c1 - c2, slope)),
      ...(m[0] === m[1] ? [] : wrong('algRightSideNotMultiplied', rows[0][2] + sign * rows[1][2], slope)),
    ],
    hints: [
      'Ingen af koefficienterne er $1$ eller $-1$, så substitution giver brøker. Gør i stedet koefficienterne til den ene ubekendte lige store.',
      factors.length ? t`Gang ${factors.join(' og ')}. Så er koefficienterne til $${V}$ lige store${sign > 0 ? ' med modsat fortegn' : ''}.` : t`Koefficienterne til $${V}$ er allerede lige store${sign > 0 ? ' med modsat fortegn' : ''}.`,
      t`${sign > 0 ? 'Læg ligningerne sammen' : 'Træk den anden ligning fra den første'}, så $${V}$ går ud: $${combined}$.`,
    ],
    solution: [
      ...(factors.length ? [{ title: t`Gør koefficienterne til $${V}$ lige store`, text: t`Gang ${factors.join(' og ')}. Husk højre side.`, latex: system(multiplied) }] : []),
      {
        title: sign > 0 ? t`Læg ligningerne sammen, så $${V}$ går ud` : t`Træk den anden ligning fra den første, så $${V}$ går ud`,
        latex: t`${combined} \quad\Leftrightarrow\quad ${equation(times(slope, sym(W)), num(constant))} \quad\Leftrightarrow\quad ${W} = ${N(found)}`,
      },
      { title: t`Indsæt $${W} = ${N(found)}$ i den første ligning`, latex: t`${inFirst(found)} = ${rows[0][2]} \quad\Leftrightarrow\quad ${L(times(rows[0][v]!, sym(V)))} = ${N(rest)} \quad\Leftrightarrow\quad ${V} = ${N(values[v]!)}` },
      { title: 'Kontrol i den anden ligning', latex: inserted(rows[1], values).join(' = ') },
    ],
  };
}

export const linearSystemGenerator: ExerciseGenerator = {
  ...exerciseType('linear-system'),
  generate(seed, difficulty) {
    const { rows, values, wrong, hints, solution } = (difficulty === 1 ? substitutionTask : eliminationTask)(createRng(seed));
    const answers = values.flatMap((value, k) =>
      buildAnswers(
        [{ kind: 'number', form: 'fraction', exact: true, label: `${NAMES[k]!} =`, name: `Værdien af ${NAMES[k]!}`, expected: ratNum(value) }],
        wrong.map((m) => mistake(m.id, m.values[k]!)),
      ),
    );
    return {
      key: { generator: 'linear-system', difficulty, seed },
      prompt: `Bestem $x$ og $y$, så begge ligninger er opfyldt.${difficulty === 1 ? '' : ' Skriv dem som hele tal eller uforkortelige brøker.'}`,
      given: system(rows),
      answers,
      hints,
      solution,
      skills: ['alg.systems'],
      mistakeExplanations: explanations(answers, ALGEBRA_MISTAKES),
    };
  },
};

// ---------- Inequalities ----------

type Relation = '<' | '\\le' | '>' | '\\ge';

const RELATIONS: Readonly<Record<Relation, { readonly turned: Relation; readonly less: boolean; readonly strict: boolean; readonly spoken: string; readonly distance: string }>> = {
  '<': { turned: '>', less: true, strict: true, spoken: 'mindre end', distance: 'mindre end' },
  '\\le': { turned: '\\ge', less: true, strict: false, spoken: 'mindre end eller lig med', distance: 'højst' },
  '>': { turned: '<', less: false, strict: true, spoken: 'større end', distance: 'større end' },
  '\\ge': { turned: '\\le', less: false, strict: false, spoken: 'større end eller lig med', distance: 'mindst' },
};
const RELATION_LIST = Object.keys(RELATIONS) as Relation[];
const relationOf = (less: boolean, strict: boolean): Relation => (less ? (strict ? '<' : '\\le') : strict ? '>' : '\\ge');

const holds = (left: Rational, relation: Relation, right: Rational): boolean => {
  const order = Q.compare(left, right);
  return order === 0 ? !RELATIONS[relation].strict : order < 0 === RELATIONS[relation].less;
};

/** A whole number or a decimal in LaTeX, and as it is read aloud. */
const decimal = (r: Rational): string => L(ratNum(r, true));
const spokenNumber = (r: Rational): string => decimal(r).replace('{,}', ',').replace('-', 'minus ');

/** A set of numbers as an option in a choice. */
interface Region {
  readonly text: RichText;
  readonly spoken: string;
}

const halfLine = (relation: Relation, bound: Rational): Region => ({
  text: `$x ${relation} ${decimal(bound)}$`,
  spoken: `x er ${RELATIONS[relation].spoken} ${spokenNumber(bound)}`,
});

function between(low: Rational, high: Rational, strict: boolean): Region {
  const less = relationOf(true, strict);
  return {
    text: `$${decimal(low)} ${less} x ${less} ${decimal(high)}$`,
    spoken: `${halfLine(relationOf(false, strict), low).spoken} og ${RELATIONS[less].spoken} ${spokenNumber(high)}`,
  };
}

function outside(low: Rational, high: Rational, strict: boolean): Region {
  const [below, above] = [halfLine(relationOf(true, strict), low), halfLine(relationOf(false, strict), high)];
  return { text: `${below.text} eller ${above.text}`, spoken: `${below.spoken}, eller ${above.spoken}` };
}

interface InequalityTask extends Omit<Task, 'mistakes'> {
  readonly right: Region;
  readonly wrong: ReadonlyArray<Region & { readonly mistake: string }>;
}

function linearInequalityTask(rng: Rng): InequalityTask {
  const relation = rng.pick(RELATION_LIST);
  const { turned } = RELATIONS[relation];
  const variant = rng.pick(['one-side', 'both-sides', 'bracket', 'fraction'] as const);
  // Every variant can be collected as −kx REL −k·bound.
  const k = variant === 'fraction' ? 1 : rng.int(2, 6);
  const bound = rng.nonZero(-7, 7);
  const a = clean(() => { const drawn = rng.int(1, 9); return drawn === bound || drawn === k * bound ? null : drawn; });
  // The numerator keeps its number. In −x/3 there would be nothing to collect.
  const [p, divisor] = clean(() => { const drawn = [rng.int(1, 4), rng.int(2, 5)] as const; return variant === 'fraction' && bound + drawn[0] * drawn[1] === 0 ? null : drawn; });
  const top = bound + divisor * p;
  const [left, right]: readonly [Expr, Expr] = {
    'one-side': [add(num(a), times(-k, X)), num(a - k * bound)] as const,
    'both-sides': [linear(p, a), linear(p + k, a - k * bound)] as const,
    bracket: [mul(num(k), sub(num(a), X)), num(k * (a - bound))] as const,
    fraction: [div(sub(num(top), X), num(divisor)), num(p)] as const,
  }[variant];
  const first: Partial<Record<typeof variant, SolutionStep>> = {
    bracket: { title: 'Gang parentesen ud', latex: `${k * a} - ${k}x ${relation} ${k * (a - bound)}` },
    fraction: { title: t`Gang begge sider med $${divisor}$`, text: t`$${divisor}$ er positiv, så ulighedstegnet vender ikke her.`, latex: `${top} - x ${relation} ${divisor * p}` },
  };
  const opening = variant === 'bracket' ? 'Gang parentesen ud, og saml' : variant === 'fraction' ? 'Fjern brøken, og saml' : 'Saml';
  const collected = `${L(times(-k, X))} ${relation} ${-k * bound}`;
  const at = holds(Q.ZERO, turned, int(bound)) ? 0 : bound + (RELATIONS[turned].less ? -1 : 1);
  const value = (e: Expr): string => L(simplify(substitute(e, 'x', num(at))));
  return {
    given: `${L(left)} ${relation} ${L(right)}`,
    right: halfLine(turned, int(bound)),
    wrong: [
      { ...halfLine(relation, int(bound)), mistake: 'algNotTurned' },
      { ...halfLine(relation, int(-bound)), mistake: 'algMinusIgnored' },
      { ...halfLine(turned, int(-bound)), mistake: 'algBoundarySign' },
    ],
    hints: [
      `Regn som med en ligning: ${opening} $x$ på venstre side og tallene på højre side.`,
      'Du må lægge til og trække fra på begge sider. Ulighedstegnet vender kun, når du ganger eller dividerer med et negativt tal.',
      t`Uligheden kan skrives som $${collected}$. Nu mangler divisionen med $${-k}$.`,
    ],
    solution: [
      ...(first[variant] ? [first[variant]] : []),
      { title: 'Saml $x$ på venstre side og tallene på højre side', latex: collected },
      {
        title: t`Divider med $${-k}$, og vend ulighedstegnet`,
        ...(variant === 'both-sides' ? { text: 'Du kan også samle $x$ på højre side. Så er tallet foran $x$ positivt, og tegnet skal ikke vende. Løsningen er den samme.' } : {}),
        latex: `x ${turned} ${bound}`,
      },
      { title: 'Kontrol', text: t`$x = ${at}$ skal være en løsning. Indsat i den oprindelige ulighed giver det $${value(left)} ${relation} ${value(right)}$, og det er sandt.` },
    ],
  };
}

function quadraticInequalityTask(rng: Rng): InequalityTask {
  const relation = rng.pick(RELATION_LIST);
  const { less, strict } = RELATIONS[relation];
  const symmetric = rng.chance(0.2);
  // At least one whole number lies between the roots.
  const [low, high] = clean(() => {
    const r = rng.int(2, 9);
    const pair = symmetric ? ([-r, r] as const) : ([rng.nonZero(-7, 5), rng.nonZero(-5, 7)] as const);
    return pair[1] - pair[0] >= 2 && (symmetric || pair[0] + pair[1] !== 0) ? pair : null;
  });
  const lead = symmetric ? 1 : rng.pick([1, 1, 1, 2, -1]);
  const monic = fromRoots([int(low), int(high)], Q.ONE);
  const p = monic.map((q) => Q.mul(int(lead), q));
  const [c, b] = [integer(p[0]), integer(p[1])];
  const moved = symmetric || (lead > 0 && rng.chance(0.4));
  const [left, right] = moved ? [poly(lead, 0, 0), poly(-b, -c)] : [p, []];
  // Between the roots a parabola with its branches up is below the x-axis.
  const inside = less === lead > 0;
  const region = inside ? between : outside;
  const [r1, r2] = [int(low), int(high)];
  const oneSided = halfLine(relationOf(inside, strict), r2);
  const at = low < 0 && high > 0 ? 0 : low + 1;
  const test = `${N(evaluatePoly(left, int(at)))} ${relation} ${N(evaluatePoly(right, int(at)))}`;
  return {
    given: `${PL(left)} ${relation} ${PL(right)}`,
    right: region(r1, r2, strict),
    wrong: [
      { ...(inside ? outside : between)(r1, r2, strict), mistake: 'algRegionSwapped' },
      { ...oneSided, mistake: 'algOneSided' },
      symmetric
        ? { ...region(int(-high * high), int(high * high), strict), mistake: 'algSquareRootNotTaken' }
        : { ...region(int(-high), int(-low), strict), mistake: 'algIntervalRootSign' },
    ],
    hints: [
      moved ? 'Saml alle led på venstre side. Så handler det om fortegnet for et andengradspolynomium.' : 'Det handler om fortegnet for et andengradspolynomium. Hvor er det $0$?',
      'Find rødderne. Mellem to rødder har polynomiet det ene fortegn og uden for dem det andet.',
      t`Rødderne er $${low}$ og $${high}$. Grenene vender ${lead > 0 ? 'opad' : 'nedad'}.`,
    ],
    solution: [
      ...(moved ? [{ title: 'Saml på venstre side', latex: `${PL(p)} ${relation} 0` }] : []),
      ...(lead > 1 ? [{ title: t`Divider med $${lead}$`, text: t`$${lead}$ er positiv, så ulighedstegnet vender ikke.`, latex: `${PL(monic)} ${relation} 0` }] : []),
      symmetric
        ? { title: 'Find rødderne', latex: t`x^{2} = ${high * high} \quad\Leftrightarrow\quad ${solutions([r1, r2])}` }
        : { title: 'Find rødderne', children: [...(lead > 1 ? quadraticSteps(1, b / lead, c / lead) : quadraticSteps(lead, b, c)), { title: 'Rødder', latex: solutions([r1, r2]) }] },
      {
        title: 'Se på parablen',
        text: t`Koefficienten til $x^2$ er ${lead > 0 ? 'positiv, så grenene vender opad. Parablen ligger under' : 'negativ, så grenene vender nedad. Parablen ligger over'} $x$-aksen mellem rødderne og ${lead > 0 ? 'over' : 'under'} den uden for rødderne.`,
      },
      { title: 'Aflæs løsningen', text: `${region(r1, r2, strict).text}.` },
      { title: 'Kontrol', text: t`$x = ${at}$ ligger mellem rødderne. Indsat i den oprindelige ulighed giver det $${test}$, og det er ${inside ? 'sandt. Tallene mellem rødderne skal altså være med' : 'falsk. Tallene mellem rødderne skal altså ikke være med'}.` },
    ],
  };
}

function absoluteInequalityTask(rng: Rng): InequalityTask {
  // A third of the questions look like a tolerance, such as |x − 2,5| ≤ 0,1.
  const tolerance = rng.chance(0.35);
  const relation = rng.pick(tolerance ? (['<', '\\le'] as const) : RELATION_LIST);
  const { less, strict, distance } = RELATIONS[relation];
  const centre = tolerance ? Q.rat(rng.pick([12, 15, 18, 24, 25, 32, 36, 45, 48]), 10) : int(rng.nonZero(-6, 6));
  const radius = tolerance ? Q.rat(rng.pick([5, 10, 20]), 100) : int(rng.int(1, 7));
  const [low, high] = [Q.sub(centre, radius), Q.add(centre, radius)];
  const region = less ? between : outside;
  const inner = L(add(X, ratNum(Q.neg(centre), true)));
  return {
    given: `|${inner}| ${relation} ${decimal(radius)}`,
    right: region(low, high, strict),
    wrong: [
      { ...(less ? outside : between)(low, high, strict), mistake: 'algRegionSwapped' },
      { ...region(Q.neg(high), Q.neg(low), strict), mistake: 'algAbsCentre' },
      { ...halfLine(relation, high), mistake: 'algAbsOneSided' },
    ],
    hints: [
      'Læs den numeriske værdi som en afstand på tallinjen.',
      t`$|x - a|$ er afstanden fra $x$ til $a$. Her er midtpunktet $a = ${decimal(centre)}$.`,
      t`Afstanden skal være ${distance} $${decimal(radius)}$. Gå $${decimal(radius)}$ til hver side fra $${decimal(centre)}$.`,
    ],
    solution: [
      { title: 'Læs uligheden som en afstand', text: t`${Q.isNegative(centre) ? t`$|${inner}| = |x - (${decimal(centre)})|$` : t`$|${inner}|$`} er afstanden fra $x$ til $${decimal(centre)}$. Den skal være ${distance} $${decimal(radius)}$.` },
      { title: 'Find de to grænser', latex: t`${decimal(centre)} - ${decimal(radius)} = ${decimal(low)} \quad\text{og}\quad ${decimal(centre)} + ${decimal(radius)} = ${decimal(high)}` },
      { title: 'Aflæs løsningen', text: t`Tallene ${less ? 'mellem grænserne ligger tættest på midtpunktet' : 'uden for grænserne ligger længst væk'}: ${region(low, high, strict).text}.` },
      { title: 'Kontrol', text: t`Midtpunktet $x = ${decimal(centre)}$ har afstanden $0$, og $0 ${relation} ${decimal(radius)}$ er ${less ? 'sandt. Midtpunktet skal altså være med' : 'falsk. Midtpunktet skal altså ikke være med'}.` },
    ],
  };
}

export const inequalityGenerator: ExerciseGenerator = {
  ...exerciseType('inequality'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const { given, right, wrong, hints, solution } = [linearInequalityTask, quadraticInequalityTask, absoluteInequalityTask][difficulty - 1]!(rng);
    const answers = buildChoice('Løsningen til uligheden', [{ ...right, correct: true }, ...wrong], rng);
    return {
      key: { generator: 'inequality', difficulty, seed },
      prompt: 'Hvilke $x$ opfylder uligheden?',
      given,
      answers,
      hints,
      solution,
      skills: ['alg.inequalities'],
      mistakeExplanations: explanations(answers, ALGEBRA_MISTAKES),
    };
  },
};
