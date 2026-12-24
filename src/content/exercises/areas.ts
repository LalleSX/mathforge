/**
 * Areas between a graph and the x-axis, between two graphs, and below two
 * graphs that meet. The graphs cross at whole numbers, so the areas are
 * fractions, and the test values that show which graph is on top are easy.
 */
import { tidy } from '@/engine/calculus/antiderivativeForm.ts';
import { exactValue } from '@/engine/calculus/exactValue.ts';
import { integrate } from '@/engine/calculus/integrate.ts';
import { evaluate } from '@/engine/expressions/evaluate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, mul, neg, num, PI, pow, ratNum, sin, sqrt, sub, X } from '@/engine/expressions/expr.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { addPoly, fromRoots, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { L } from './build.ts';
import { W } from './derivative-text.ts';
import type { NumberTask } from './definite-integrals.ts';
import { exactAnswer } from './definite-integrals.ts';
import { at, equalities, evaluated, integralFrom, limitSteps, valueAt } from './integral-values.ts';
import type { Integrand } from './integrands.ts';
import { cosine, power, sine, sumOf } from './integrands.ts';

const t = String.raw;
const HALF_PI = simplify(mul(num(1, 2), PI));

const magnitude = (e: Expr): Expr => (evaluate(e, {}) < 0 ? exactValue(neg(e)) : e);
const total = (...parts: readonly Expr[]): Expr => exactValue(add(...parts));
const between = (F: Expr, a: Expr, b: Expr): Expr => exactValue(sub(valueAt(F, b), valueAt(F, a)));

// ---------- Regions ----------

interface Region {
  readonly f: Expr;
  /** The other graph. Absent when the region ends at the x-axis. */
  readonly g?: Expr;
  /** f − g and g − f, multiplied out. The mistakes belong to f − g. */
  readonly above: Integrand;
  readonly below: Expr;
  /** The ends of the interval and the crossings between them, from left to right. */
  readonly cuts: readonly Expr[];
  /** A number between each pair of neighbours in `cuts`. */
  readonly tests: readonly Expr[];
  /** The interval is part of the question. Otherwise its ends are crossings too. */
  readonly isGiven: boolean;
  /** The equations that lead to the crossings, and all of the crossings. */
  readonly equations: readonly string[];
  /** What to say about solving them, when they are not polynomials. */
  readonly note?: RichText;
  readonly crossings: readonly Expr[];
}

const or = (values: readonly Expr[]): string => values.map((v) => `x = ${L(v)}`).join(t` \quad\text{eller}\quad `);
const orInText = (values: readonly Expr[]): string => values.map((v) => `$x = ${L(v)}$`).join(', ').replace(/, (?=[^,]*$)/, ' eller ');

/** Equivalent equations, one below the other when there are more than two. */
const equivalences = (equations: readonly string[]): string =>
  equations.length > 2 ? t`\begin{aligned} &${equations.join(t` \\ \Leftrightarrow\quad &`)} \end{aligned}` : equations.join(t` \quad\Leftrightarrow\quad `);

const integrandOf = (p: Polynomial): Integrand => sumOf([...p.entries()].filter(([, c]) => !Q.isZero(c)).reverse().map(([k, c]) => power(ratNum(c), k)));

/** 0 when it lies between a and b, and otherwise a whole number near the middle. */
function testNumber(a: number, b: number): Expr {
  if (a < 0 && b > 0) return num(0);
  return b - a < 2 ? num(a + b, 2) : num(Math.floor((a + b) / 2));
}

/** 2(x − 1)(x + 3), for solving an equation with the roots in sight. */
function factorised(leading: number, roots: readonly number[]): string {
  const factors = roots.map((r) => (r === 0 ? 'x' : `(x ${r > 0 ? '-' : '+'} ${Math.abs(r)})`)).sort((a, b) => a.length - b.length);
  return `${leading === 1 ? '' : leading === -1 ? '-' : leading}${factors.join('')}`;
}

/** The region between the graph of g + s(x − r₁)(x − r₂)… and the graph of g, or the x-axis. */
function polynomialRegion(s: number, roots: readonly number[], g: Polynomial | null, ends?: readonly [number, number]): Region {
  const d = fromRoots(roots.map((r) => Q.rat(r)), Q.rat(s));
  const f = g ? addPoly(d, g) : d;
  const cuts = ends ? [ends[0], ...roots.filter((r) => ends[0] < r && r < ends[1]), ends[1]] : roots;
  /** 4 − x² and not −x² + 4. */
  const written = (p: Polynomial): Expr => tidy(polyToExpr(p), 'x');
  return {
    f: written(f),
    ...(g ? { g: written(g) } : {}),
    above: { ...integrandOf(d), f: written(d) },
    below: written(d.map(Q.neg)),
    cuts: cuts.map((r) => num(r)),
    tests: cuts.slice(1).map((b, i) => testNumber(cuts[i]!, b)),
    isGiven: ends !== undefined,
    equations: [...(g ? [`${L(written(f))} = ${L(written(g))}`] : []), `${L(written(d))} = 0`, `${factorised(s, roots)} = 0`],
    crossings: roots.map((r) => num(r)),
  };
}

/** Where one graph stays on top. */
interface Piece {
  readonly a: Expr;
  readonly b: Expr;
  readonly test: Expr;
  readonly isAbove: boolean;
  /** The integral of f − g. */
  readonly signed: Expr;
  readonly area: Expr;
}

function piecesOf({ above, cuts, tests }: Region): Piece[] {
  const F = integrate(above.f)!.result;
  return cuts.slice(1).map((b, i) => {
    const signed = between(F, cuts[i]!, b);
    return { a: cuts[i]!, b, test: tests[i]!, isAbove: evaluate(signed, {}) > 0, signed, area: magnitude(signed) };
  });
}

/** Which graph is on top, or on which side of the axis the graph is, judged by one value. */
function position({ f, g }: Region, { test, isAbove }: Piece): RichText {
  const value = (name: string, e: Expr): string => `$${at(name, test)} = ${L(valueAt(e, test))}$`;
  return g ? `${value('f', f)} og ${value('g', g)}, så grafen for $${isAbove ? 'f' : 'g'}$ ligger øverst` : `${value('f', f)}, så grafen ligger ${isAbove ? 'over' : 'under'} aksen`;
}

const upperMinusLower = (isAbove: boolean): string => (isAbove ? 'f(x) - g(x)' : 'g(x) - f(x)');

/** What the mistakes give for the area. */
function areaMistakes(region: Region, pieces: readonly Piece[]): MistakePattern[] {
  const { f, g, above, cuts } = region;
  const [a, b] = [cuts[0]!, cuts.at(-1)!];
  const signed = total(...pieces.map((p) => p.signed));
  const single = pieces.length === 1 ? pieces[0]! : null;
  const over = (e: Expr): Expr => between(integrate(e)!.result, a, b);
  const patterns: MistakePattern[] = [];
  if (single) patterns.push({ id: g ? 'intAreaReversed' : 'intAreaSigned', expr: neg(single.area) });
  else {
    patterns.push({ id: 'intAreaNotSplit', expr: signed }, { id: 'intAreaNotSplit', expr: magnitude(signed) });
    patterns.push(...pieces.map((p) => ({ id: 'intAreaPieces', expr: p.area })));
  }
  if (g && single) {
    const [upper, lower] = single.isAbove ? [f, g] : [g, f];
    // f − mx + n: only the first term of the lower function has changed its sign.
    if (lower.kind === 'add') patterns.push({ id: 'intAreaParentheses', expr: over(simplify(add(upper, neg(lower.terms[0]!), ...lower.terms.slice(1)))) });
    patterns.push({ id: 'intAreaOneGraph', expr: over(upper) }, { id: 'intAreaOneGraph', expr: over(lower) });
  }
  for (const { id, expr } of above.wrong) patterns.push({ id, expr: total(...pieces.map((p) => (p.isAbove ? between(expr, p.a, p.b) : neg(between(expr, p.a, p.b))))) });
  return patterns;
}

/** The steps for one of several pieces: its position and its integral. */
function pieceStep(region: Region, piece: Piece): SolutionStep {
  const { a, b, isAbove, area } = piece;
  const title = t`Fra $${L(a)}$ til $${L(b)}$`;
  if (region.g) {
    const D = integrate(isAbove ? region.above.f : region.below)!.result;
    return { title, text: `${position(region, piece)}.`, latex: equalities(integralFrom(a, b, t`\bigl(${upperMinusLower(isAbove)}\bigr)`), ...evaluated(D, a, b)) };
  }
  const F = integrate(region.above.f)!.result;
  return {
    title,
    text: `${position(region, piece)}. ${isAbove ? 'Arealet er lig med integralet.' : `Arealet er integralet med modsat fortegn, altså $${L(area)}$.`}`,
    latex: equalities(integralFrom(a, b, 'f(x)'), ...evaluated(F, a, b)),
  };
}

function regionTask(region: Region, question: RichText): NumberTask {
  const { f, g, above, below, cuts, crossings, isGiven, equations, note } = region;
  const pieces = piecesOf(region);
  const area = total(...pieces.map((p) => p.area));
  const [a, b] = [cuts[0]!, cuts.at(-1)!];
  const single = pieces.length === 1 ? pieces[0]! : null;
  const inside = cuts.slice(1, -1);
  const { text, spec } = exactAnswer(area);
  const zeros = g ? 'skæringspunkterne' : 'nulpunkterne';
  const signed = total(...pieces.map((p) => p.signed));
  const whichInside = isGiven && inside.length < crossings.length ? ` Mellem grænserne ligger kun ${orInText(inside)}.` : '';
  const steps: SolutionStep[] = [{ title: g ? 'Find skæringspunkterne' : 'Find nulpunkterne', text: `${g ? 'Graferne mødes, hvor $f(x) = g(x)$.' : 'Grafen skærer aksen, hvor $f(x) = 0$.'}${note ? ` ${note}` : ''}${whichInside}`, latex: equivalences([...equations, or(crossings)]) }];
  const antiderivative = (F: Expr): SolutionStep => ({ title: 'Find en stamfunktion', latex: `F(x) = ${L(F)}` });
  if (single && g) {
    const D = integrate(single.isAbove ? above.f : below)!.result;
    steps.push(
      { title: 'Find den øverste graf', text: `Prøv et tal mellem skæringspunkterne: ${position(region, single)}.` },
      { title: 'Opstil integralet', text: 'Træk den nederste funktion fra den øverste.', latex: `A = ${integralFrom(a, b, t`\bigl(${upperMinusLower(single.isAbove)}\bigr)`)} = ${integralFrom(a, b, W(single.isAbove ? above.f : below))}` },
      antiderivative(D),
      ...limitSteps(D, a, b, { name: 'A' }),
    );
  } else if (single) {
    const F = integrate(above.f)!.result;
    steps.push(
      { title: 'Find fortegnet', text: `Prøv et tal mellem nulpunkterne: ${position(region, single)}. Integralet bliver derfor negativt.` },
      antiderivative(F),
      ...limitSteps(F, a, b),
      { title: 'Skift fortegn', text: 'Et areal er positivt.', latex: `A = -I = ${L(area)}` },
    );
  } else {
    steps.push(...pieces.map((p) => pieceStep(region, p)), {
      title: 'Læg arealerne sammen',
      text: `Integralet af $${g ? 'f(x) - g(x)' : 'f(x)'}$ over hele intervallet er $${L(signed)}$. Det er ikke arealet, fordi stykkerne tæller med hvert sit fortegn.`,
      latex: `A = ${equalities(pieces.map((p) => L(p.area)).join(' + '), L(area))}`,
    });
  }
  return {
    prompt: `${question} ${text}`,
    given: `f(x) = ${L(f)}${g ? t`,\quad g(x) = ${L(g)}` : ''}`,
    answer: { label: 'A =', name: 'Arealet', expected: area, ...spec },
    mistakes: areaMistakes(region, pieces),
    hints: [
      g
        ? `Arealet mellem to grafer er integralet af den øverste funktion minus den nederste. Find først ${zeros}${isGiven || !single ? ', så du ved, hvor graferne bytter plads' : ', for de er grænserne'}.`
        : `Et integral regner det, der ligger under $x$-aksen, negativt. Find først ${zeros}, så du ved, hvor grafen ligger over og under aksen.`,
      `$${g ? 'f(x) = g(x)' : 'f(x) = 0'}$ giver ${orInText(crossings)}.${whichInside}`,
      `Mellem $${L(pieces[0]!.a)}$ og $${L(pieces[0]!.b)}$: ${position(region, pieces[0]!)}.`,
      single
        ? g
          ? `Opstil $A = ${integralFrom(a, b, W(single.isAbove ? above.f : below))}$.`
          : `Arealet er $-${integralFrom(a, b, 'f(x)')}$.`
        : `Beregn et integral for hvert stykke, og læg arealerne sammen. Det første stykke har arealet $${L(pieces[0]!.area)}$.`,
    ],
    solution: steps,
    skills: ['int.area', 'int.definite'],
  };
}

const AXIS = 'Grafen for $f$ og $x$-aksen afgrænser';
const inInterval = (ends: readonly [Expr, Expr], g: boolean): RichText => `Bestem det samlede areal $A$ mellem ${g ? 'graferne for $f$ og $g$' : 'grafen for $f$ og $x$-aksen'} fra $x = ${L(ends[0])}$ til $x = ${L(ends[1])}$.`;

/** A parabola and a straight line, or the axis: |a|(x₂ − x₁)³/6. */
function parabolaCheck(s: number, [a, b]: readonly [number, number], area: Expr, isAxis: boolean): SolutionStep {
  return {
    title: 'Kontrol',
    text: t`Mellem en parabel og ${isAxis ? '$x$-aksen' : 'en ret linje'} er arealet altid $\frac{|a|}{6}(x_2 - x_1)^3$, hvor $a$ er koefficienten til $x^2$, og $x_1$ og $x_2$ er skæringerne.`,
    latex: t`\frac{${Math.abs(s)}}{6}\cdot ${b - a}^{3} = ${L(area)}`,
  };
}

const withCheck = (task: NumberTask, step: SolutionStep): NumberTask => ({ ...task, solution: [...task.solution, step] });

// ---------- Level 1: one graph and the axis ----------

export function axisTask(rng: Rng): NumberTask {
  const s = rng.pick([1, 1, 2, 3]);
  switch (rng.weighted([['below', 4], ['crossing', 5], ['cubic', 3], ['wave', 1]] as const)) {
    case 'below': {
      const [p, width] = [rng.int(-3, 2), rng.int(2, 4)];
      const region = polynomialRegion(s, [p, p + width], null);
      const task = regionTask(region, `${AXIS} et område. Bestem områdets areal $A$.`);
      return withCheck(task, parabolaCheck(s, [p, p + width], task.answer.expected, true));
    }
    case 'crossing': {
      // One zero inside the interval, and the other one at its left end or outside it.
      const [p, width] = [rng.int(-3, 0), rng.int(2, 4)];
      const q = p + width;
      const ends = [Math.max(p, q - rng.int(1, 3)), q + rng.int(1, 2)] as const;
      return regionTask(polynomialRegion(s, [p, q], null, ends), inInterval([num(ends[0]), num(ends[1])], false));
    }
    case 'cubic': {
      const roots = rng.pick([[-1, 0, 1], [-2, 0, 2], [0, 1, 2], [0, 1, 3], [-1, 0, 2], [-2, 0, 1], [-3, 0, 1], [0, 2, 3]]);
      const region = polynomialRegion(rng.pick([1, 1, 2, -1]), roots, null);
      return regionTask(region, `${AXIS} to områder. Bestem deres samlede areal $A$.`);
    }
    case 'wave': {
      const k = rng.int(1, 4);
      const isSine = rng.chance(0.5);
      const [middle, end] = isSine ? [PI, simplify(mul(num(rng.pick([3, 4]), 2), PI))] : [HALF_PI, PI];
      const f = simplify(mul(num(k), isSine ? sin(X) : cos(X)));
      const part = (isSine ? sine : cosine)(k);
      return regionTask(
        {
          f,
          above: sumOf([part]),
          below: simplify(neg(f)),
          cuts: [num(0), middle, end],
          tests: [isSine ? HALF_PI : simplify(mul(num(1, 3), PI)), isSine ? simplify(mul(num(3, 2), PI)) : simplify(mul(num(2, 3), PI))],
          isGiven: true,
          equations: [`${L(f)} = 0`],
          note: 'Ligningen har uendelig mange løsninger, men her er kun dem i intervallet taget med.',
          crossings: isSine && L(end) === L(simplify(mul(num(2), PI))) ? [num(0), middle, end] : isSine ? [num(0), middle] : [middle],
        },
        inInterval([num(0), end], false),
      );
    }
  }
}

// ---------- Level 2: a line and a parabola ----------

/** A line with small coefficients that is not the x-axis. */
function drawLine(rng: Rng): Polynomial {
  const slope = rng.int(-3, 3);
  return poly(slope, slope === 0 ? rng.nonZero(-4, 6) : rng.int(-4, 5));
}

/** The other graph has small coefficients too, and more than one term. */
const isTidy = (s: number, roots: readonly number[], line: Polynomial): boolean => {
  const f = addPoly(fromRoots(roots.map((r) => Q.rat(r)), Q.rat(s)), line);
  return f.filter((c) => !Q.isZero(c)).length > 1 && f.every((c) => Math.abs(Q.toNumber(c)) <= 9);
};

/** A line that gives the other graph small coefficients. */
function lineFor(rng: Rng, s: number, roots: readonly number[]): Polynomial {
  for (;;) {
    const line = drawLine(rng);
    if (isTidy(s, roots, line)) return line;
  }
}

export function lineAndParabolaTask(rng: Rng): NumberTask {
  const s = rng.pick([1, 1, -1, -1, 2, -2]);
  const p = rng.int(-3, 1);
  const q = p + rng.int(1, Math.abs(s) === 1 ? 5 : 3);
  const task = regionTask(polynomialRegion(s, [p, q], lineFor(rng, s, [p, q])), 'Graferne for $f$ og $g$ afgrænser et område. Bestem områdets areal $A$.');
  return withCheck(task, parabolaCheck(s, [p, q], task.answer.expected, false));
}

// ---------- Level 3: more than one piece ----------

function crossingTask(rng: Rng): NumberTask {
  const s = rng.pick([1, -1]);
  const [p, width] = [rng.int(-2, 1), rng.int(2, 3)];
  const q = p + width;
  const ends = rng.chance(0.5) ? ([Math.max(p, q - rng.int(1, 2)), q + rng.int(1, 2)] as const) : ([p - rng.int(1, 2), Math.min(q, p + rng.int(1, 2))] as const);
  return regionTask(polynomialRegion(s, [p, q], lineFor(rng, s, [p, q]), ends), inInterval([num(ends[0]), num(ends[1])], true));
}

function cubicAndLineTask(rng: Rng): NumberTask {
  const roots = rng.pick([[-1, 0, 1], [-2, 0, 2], [0, 1, 2], [0, 1, 3], [-1, 0, 2], [-2, 0, 1], [-1, 1, 2], [-2, -1, 1]]);
  const s = rng.pick([1, 1, -1]);
  return regionTask(polynomialRegion(s, roots, lineFor(rng, s, roots)), 'Graferne for $f$ og $g$ afgrænser to områder. Bestem deres samlede areal $A$.');
}

function sineAndCosineTask(rng: Rng): NumberTask {
  const k = rng.int(1, 4);
  const [f, g] = [sin(X), cos(X)].map((e) => simplify(mul(num(k), e))) as [Expr, Expr];
  const quarter = simplify(mul(num(1, 4), PI));
  return regionTask(
    {
      f,
      g,
      above: { f: simplify(sub(f, g)), F: simplify(neg(add(f, g))), wrong: [{ id: 'intTrigSign', expr: add(f, g) }] },
      below: simplify(sub(g, f)),
      cuts: [num(0), quarter, HALF_PI],
      tests: [num(0), HALF_PI],
      isGiven: true,
      equations: [`${L(f)} = ${L(g)}`, t`\tan(x) = 1`],
      note: t`I intervallet er $\cos(x)$ kun $0$ for $x = \frac{\pi}{2}$, og der er $\sin(x) = 1$, så du kan dividere med $\cos(x)$ uden at miste en løsning.`,
      crossings: [quarter],
    },
    inInterval([num(0), HALF_PI], true),
  );
}

/** Below y = f(x) as far as x = c, and from there below a line that meets the axis at x = d. */
function threeCurvesTask(rng: Rng): NumberTask {
  const isRoot = rng.chance(0.6);
  // f(c) = height, and the line falls with a whole slope.
  const [k, c, height] = isRoot ? rng.pick([[1, 4, 2], [2, 1, 2], [2, 4, 4], [1, 9, 3], [3, 1, 3], [3, 4, 6]] as const) : rng.pick([[1, 1, 1], [1, 2, 4], [2, 1, 2], [3, 1, 3], [1, 3, 9]] as const);
  const base = rng.pick([1, 2, 3, 4, 6].filter((w) => height % w === 0));
  const slope = height / base;
  const d = c + base;
  const [C, D] = [num(c), num(d)];
  const f = simplify(mul(num(k), isRoot ? sqrt(X) : pow(X, num(2))));
  const g = simplify(add(num(slope * d), mul(num(-slope), X)));
  const [F, G] = [f, g].map((e) => integrate(e)!.result) as [Expr, Expr];
  const [first, second] = [between(F, num(0), C), between(G, C, D)];
  const area = total(first, second);
  const { text, spec } = exactAnswer(area);
  const line = add(num(slope * d), mul(num(-slope), X));
  return {
    prompt: `Graferne for $f$ og $g$ afgrænser sammen med $x$-aksen et område i første kvadrant. Bestem områdets areal $A$. ${text}`,
    given: t`f(x) = ${L(f)},\quad g(x) = ${L(line)}`,
    answer: { label: 'A =', name: 'Arealet', expected: area, ...spec },
    mistakes: [
      { id: 'intAreaWrongRegion', expr: sub(between(G, num(0), C), first) },
      { id: 'intAreaPieces', expr: first },
      { id: 'intAreaPieces', expr: second },
      { id: 'intAreaOneGraph', expr: between(F, num(0), D) },
      { id: 'intAreaOneGraph', expr: between(G, num(0), D) },
    ],
    hints: [
      'Lav en skitse. Området ligger under begge grafer, og dets øverste rand består af to forskellige grafer.',
      `Find ud af, hvor graferne mødes, og hvor grafen for $g$ rammer $x$-aksen. Graferne mødes for $x = ${c}$.`,
      `Grafen for $g$ rammer aksen for $x = ${d}$. Del området ved $x = ${c}$.`,
      `$A = ${integralFrom(num(0), C, 'f(x)')} + ${integralFrom(C, D, 'g(x)')}$, og det første integral er $${L(first)}$.`,
    ],
    solution: [
      {
        title: 'Find hjørnerne',
        text: t`$f(${c}) = ${height}$ og $g(${c}) = ${L(add(num(slope * d), num(-slope * c)))} = ${height}$, så graferne mødes for $x = ${c}$. Der er ikke flere skæringspunkter for $x \ge 0$, fordi $f$ vokser, og $g$ aftager. Grafen for $f$ starter i $(0,\,0)$, og $g(x) = 0$ giver $x = ${d}$.`,
      },
      { title: 'Del området', text: `Den øverste rand er grafen for $f$ indtil $x = ${c}$ og derefter grafen for $g$.`, latex: `A = ${integralFrom(num(0), C, W(f))} + ${integralFrom(C, D, W(line))}` },
      { title: 'Det første stykke', latex: equalities(integralFrom(num(0), C, W(f)), ...evaluated(F, num(0), C)) },
      { title: 'Det andet stykke', text: t`Det er en trekant, så resultatet kan kontrolleres: $\frac{1}{2}\cdot ${base}\cdot ${height} = ${L(second)}$.`, latex: equalities(integralFrom(C, D, W(line)), ...evaluated(G, C, D)) },
      { title: 'Læg arealerne sammen', latex: `A = ${equalities(`${L(first)} + ${L(second)}`, L(area))}` },
    ],
    skills: ['int.area', 'int.definite'],
  };
}

export const severalPiecesTask = (rng: Rng): NumberTask =>
  rng.weighted([
    [crossingTask, 4],
    [cubicAndLineTask, 3],
    [threeCurvesTask, 4],
    [sineAndCosineTask, 1],
  ])(rng);
