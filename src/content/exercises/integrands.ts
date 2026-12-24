/**
 * Integrands for the exercises on integration, with what the typical mistakes
 * give instead of an antiderivative. The numbers are chosen so the
 * antiderivatives have clean coefficients. The answers themselves come from
 * the engine; the antiderivatives here only serve to work out the mistakes.
 */
import { derivative } from '@/engine/calculus/differentiate.ts';
import { integrate } from '@/engine/calculus/integrate.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, dependsOn, div, exp, fn, ln, mul, neg, num, pow, sin, sqrt, sub, substitute, tan, X } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { L } from './build.ts';

const t = String.raw;

/** What each typical mistake gives in place of the antiderivative. Some can be made in more than one way. */
type Mistakes = Readonly<Record<string, readonly Expr[]>>;

/** Something that is integrated on its own, such as one term of a sum. */
export interface Part {
  readonly f: Expr;
  /** An antiderivative of f. */
  readonly F: Expr;
  readonly wrong: Mistakes;
}

/** An interval that is not the whole line, and a number in it. */
export interface Domain {
  readonly latex: string;
  readonly inside: number;
}

export interface Integrand {
  readonly f: Expr;
  readonly F: Expr;
  /** Where f is considered. Absent when f is defined for all x. */
  readonly domain?: Domain;
  readonly wrong: readonly MistakePattern[];
  /** The mistakes made in only one of several terms. A function shows them, but a single number could match them by chance. */
  readonly wrongTerm?: readonly MistakePattern[];
}

export const POSITIVE: Domain = { latex: 'x > 0', inside: 1 };
const AROUND_ZERO: Domain = { latex: t`-\frac{\pi}{2} < x < \frac{\pi}{2}`, inside: 0 };
/** Where ax + b > 0, for a > 0. */
const above = (a: number, b: number): Domain => ({ latex: `x > ${L(num(-b, a))}`, inside: (1 - b) / a });

const times = (...factors: Expr[]): Expr => simplify(mul(...factors));
/** x^(p/q). */
const xTo = (p: number, q = 1): Expr => simplify(pow(X, num(p, q)));
const antiderivative = (e: Expr): Expr => integrate(e)!.result;
const mapMistakes = (wrong: Mistakes, change: (e: Expr) => Expr): Mistakes => Object.fromEntries(Object.entries(wrong).map(([id, es]) => [id, es.map(change)]));

const negated = ({ f, F, wrong }: Part): Part => {
  const minus = (e: Expr): Expr => simplify(neg(e));
  return { f: minus(f), F: minus(F), wrong: mapMistakes(wrong, minus) };
};

// ---------- Terms ----------

/** c·x^(p/q). */
export function power(coefficient: number | Expr, p: number, q = 1): Part {
  const c = typeof coefficient === 'number' ? num(coefficient) : coefficient;
  const of = (n: number, d: number, e: Expr): Expr => times(c, num(n, d), e);
  const f = of(1, 1, xTo(p, q));
  if (p === -q) {
    const derived = [of(-1, 1, xTo(-2))];
    return { f, F: of(1, 1, ln(X)), wrong: { intReciprocal: derived, intDifferentiated: derived } };
  }
  const raised = xTo(p + q, q);
  const F = of(q, p + q, raised);
  if (p === 0) return { f, F, wrong: { intConstantTerm: [num(0)], intDifferentiated: [num(0)] } };
  return {
    f,
    F,
    wrong: {
      intNotDivided: [of(1, 1, raised)],
      intOldExponent: [of(q, p, raised)],
      intNoRaise: [of(q, p + q, xTo(p, q))],
      ...(p < -1 && q === 1 ? { intLogOfPower: [of(1, 1, ln(xTo(-p)))] } : {}),
      intDifferentiated: [of(p, q, xTo(p - q, q))],
    },
  };
}

const NEXT = add(X, num(1));

/** k·eˣ. */
export const exponential = (k = 1): Part => ({
  f: times(num(k), exp(X)),
  F: times(num(k), exp(X)),
  wrong: { intExpPower: [times(num(k), exp(NEXT), pow(NEXT, num(-1))), times(num(k), exp(NEXT))] },
});

export const sine = (k = 1): Part => ({
  f: times(num(k), sin(X)),
  F: times(num(-k), cos(X)),
  wrong: { intTrigSign: [times(num(k), cos(X))], intDifferentiated: [times(num(k), cos(X))] },
});

export const cosine = (k = 1): Part => ({
  f: times(num(k), cos(X)),
  F: times(num(k), sin(X)),
  wrong: { intTrigSign: [times(num(-k), sin(X))], intDifferentiated: [times(num(-k), sin(X))] },
});

/** aˣ for a base other than e. */
export function otherBase(a: number): Part {
  const f = pow(num(a), X);
  return { f, F: div(f, ln(num(a))), wrong: { intBaseFactor: [mul(f, ln(num(a))), f], intExpPower: [div(pow(num(a), NEXT), NEXT)] } };
}

/** k/cos² x. */
export const tangent = (k = 1): Part => ({
  f: times(num(k), pow(cos(X), num(-2))),
  F: times(num(k), tan(X)),
  wrong: { intLogOfPower: [times(num(k), ln(pow(cos(X), num(2))))] },
});

/** k/(1 + x²). */
export function arctangent(k = 1): Part {
  const below = add(pow(X, num(2)), num(1));
  return { f: times(num(k), pow(below, num(-1))), F: times(num(k), fn('arctan', X)), wrong: { intLogOfPower: [times(num(k), ln(below))] } };
}

/** The parts added up. A mistake is made in every term where it can be made, or in only one of them. */
export function sumOf(parts: readonly Part[], domain?: Domain): Integrand {
  const ids = [...new Set(parts.flatMap((p) => Object.keys(p.wrong)))];
  const made = ids.flatMap((id) =>
    Array.from({ length: Math.max(...parts.map((p) => p.wrong[id]?.length ?? 0)) }, (_, i) => ({
      id,
      expr: simplify(add(...parts.map((p) => p.wrong[id]?.[i] ?? p.wrong[id]?.[0] ?? p.F))),
    })),
  );
  const once = (id: string): MistakePattern[] => {
    const possible = parts.filter((p) => p.wrong[id]);
    return possible.length < 2 ? [] : possible.map((part) => ({ id, expr: simplify(add(...parts.map((p) => (p === part ? p.wrong[id]![0]! : p.F)))) }));
  };
  // With both sine and cosine, the sign is usually wrong in only one of them.
  const wrong = [...made, ...once('intTrigSign')];
  const wrongTerm = ids.filter((id) => id !== 'intTrigSign').flatMap(once);
  return { f: simplify(add(...parts.map((p) => p.f))), F: simplify(add(...parts.map((p) => p.F))), wrong, wrongTerm, ...(domain ? { domain } : {}) };
}

// ---------- Level 1: powers ----------

/** c·xⁿ with a coefficient that the new exponent usually goes into. */
export const cleanPower = (rng: Rng, n: number, sign = 1): Part => power(sign * (rng.chance(0.75) ? (n + 1) * rng.int(1, n > 2 ? 2 : 3) : rng.int(1, 5)), n);

/** A fraction with a single power of x below the line: a sum in disguise. */
function disguisedSum(rng: Rng): Integrand {
  const [a, b, even] = [rng.int(1, 4), rng.nonZero(-6, 6), 2 * rng.int(1, 3)];
  // Integrating the numerator and the denominator separately is the mistake to look for, so it comes first.
  const factorwise = (sum: Integrand, f: Expr, wrong: Expr): Integrand => ({ ...sum, f, wrong: [{ id: 'intFactorwise', expr: simplify(wrong) }, ...sum.wrong] });
  const fraction = (bottom: Expr, ...parts: readonly Part[]): Integrand => {
    const sum = sumOf(parts, POSITIVE);
    const top = simplify(add(...parts.map((p) => mul(p.f, bottom))));
    return factorwise(sum, simplify(div(top, bottom)), div(antiderivative(top), antiderivative(bottom)));
  };
  switch (rng.int(1, 5)) {
    case 1:
      return fraction(X, power(even, 1), power(b, -1));
    case 2:
      return fraction(xTo(2), power(even, 1), power(b, -2));
    case 3:
      return fraction(X, power(even, 1), power(a, 0), power(b, -1));
    case 4:
      return fraction(sqrt(X), power(3 * a, 1, 2), power(b, -1, 2));
    default:
      // 5x√x
      return factorwise(sumOf([power(5 * a, 3, 2)], POSITIVE), simplify(mul(num(5 * a), X, sqrt(X))), times(num(5 * a, 3), xTo(7, 2)));
  }
}

/** Sums of powers of x, also written as roots and fractions. */
export function powers(rng: Rng): Integrand {
  const sign = (): number => rng.pick([1, -1]);
  switch (rng.weighted([['polynomial', 3], ['root', 3], ['negative', 2], ['reciprocal', 3], ['disguised', 3]] as const)) {
    case 'polynomial': {
      const [first, ...others] = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).sort((a, b) => b - a);
      return sumOf([cleanPower(rng, first!), ...others.map((n) => cleanPower(rng, n, sign()))]);
    }
    case 'root':
      return sumOf([cleanPower(rng, rng.int(1, 3)), rng.chance(0.6) ? power(sign() * 3 * rng.int(1, 4), 1, 2) : power(sign() * rng.int(1, 6), -1, 2)], POSITIVE);
    case 'negative': {
      const m = rng.int(2, 3);
      return sumOf([cleanPower(rng, rng.int(0, 3)), power(sign() * (m - 1) * rng.int(1, 5), -m)], POSITIVE);
    }
    case 'reciprocal':
      return sumOf([cleanPower(rng, rng.int(1, 4)), power(sign() * rng.int(1, 6), -1)], POSITIVE);
    case 'disguised':
      return disguisedSum(rng);
  }
}

// ---------- Level 2: standard functions ----------

interface Named {
  readonly name: string;
  readonly part: Part;
  readonly domain?: Domain;
}

export function standardFunctions(rng: Rng): Integrand {
  const pool = (k: number): ReadonlyArray<readonly [Named, number]> => [
    [{ name: 'exp', part: exponential(k) }, 4],
    [{ name: 'sin', part: sine(k) }, 4],
    [{ name: 'cos', part: cosine(k) }, 4],
    [{ name: '1/x', part: power(k, -1), domain: POSITIVE }, 3],
    [{ name: 'a^x', part: otherBase(rng.pick([2, 3, 5, 10])) }, 2],
    [{ name: 'tan', part: tangent(k), domain: AROUND_ZERO }, 1],
    [{ name: 'arctan', part: arctangent(k) }, 1],
  ];
  const first = rng.weighted(pool(rng.int(1, 5)));
  const others = pool(rng.int(1, 5)).filter(([p]) => p.name !== first.name && !(p.domain && first.domain));
  // 1/x beside a power belongs to level 1.
  const second = rng.weighted([...others, [{ name: 'power', part: cleanPower(rng, rng.int(0, 2)) }, first.name === '1/x' ? 0 : 6]]);
  return sumOf([first.part, rng.chance(0.5) ? second.part : negated(second.part)], first.domain ?? second.domain);
}

// ---------- Level 3: a linear inner function ----------

/** k·h(ax + b), where `outer` is h: the antiderivative is H(ax + b) divided by a. */
export function withLinear(outer: Part, k: number, a: Expr, b: number): Part {
  const u = simplify(add(mul(a, X), num(b)));
  const at = (c: Expr, e: Expr): Expr => times(c, substitute(e, 'x', u));
  const c = div(num(k), a);
  const { intDifferentiated, ...wrong } = outer.wrong;
  return {
    f: at(num(k), outer.f),
    F: at(c, outer.F),
    wrong: {
      intInnerForgotten: [at(num(k), outer.F)],
      intInnerMultiplied: [at(mul(num(k), a), outer.F)],
      ...mapMistakes(wrong, (e) => at(c, e)),
      ...(intDifferentiated ? { intDifferentiated: intDifferentiated.map((e) => at(mul(num(k), a), e)) } : {}),
    },
  };
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function linearInner(rng: Rng): Integrand {
  const a = rng.int(2, 5);
  /** A constant term that has no factor in common with a. */
  const b = rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].filter((n) => gcd(a, n) === 1));
  /** 1, or a multiple of the number the antiderivative is divided by. */
  const factor = (divisor: number): number => (rng.chance(0.4) ? 1 : divisor * rng.int(1, divisor > 5 ? 1 : 3));
  const wave = (slope: number): Part => {
    const outer = rng.pick([exponential, sine, cosine]);
    const signed = outer === exponential && rng.chance(0.5) ? -slope : slope;
    return withLinear(outer(), factor(slope), num(signed), rng.chance(0.7) ? 0 : rng.nonZero(-4, 4));
  };
  switch (rng.weighted([['wave', 4], ['slow', 1], ['power', 3], ['root', 2], ['reciprocal', 3], ['mirrored', 1], ['negative', 2], ['two', 2]] as const)) {
    case 'wave':
      return sumOf([wave(a)]);
    case 'slow':
      return sumOf([withLinear(rng.pick([exponential, sine, cosine])(), rng.int(1, 3), num(1, a), 0)]);
    case 'power': {
      const n = rng.int(2, 6);
      return sumOf([rng.chance(0.2) ? withLinear(power(1, n), factor(n + 1), num(-1), rng.int(1, 5)) : withLinear(power(1, n), rng.pick([1, a * (n + 1)]), num(a), b)]);
    }
    case 'root':
      return sumOf([withLinear(rng.chance(0.6) ? power(1, 1, 2) : power(1, -1, 2), factor(a), num(a), b)], above(a, b));
    case 'reciprocal':
      return sumOf([withLinear(power(1, -1), factor(a), num(a), b)], above(a, b));
    case 'mirrored': {
      // 1/(3 − x) for x < 3, where the sign of the inner derivative matters.
      const end = rng.int(1, 6);
      return sumOf([withLinear(power(1, -1), rng.int(1, 4), num(-1), end)], { latex: `x < ${end}`, inside: end - 1 });
    }
    case 'negative':
      return sumOf([withLinear(power(1, -2), factor(a), num(a), b)], above(a, b));
    case 'two': {
      const other = rng.chance(0.5) ? withLinear(exponential(), rng.int(1, 3), num(-1), 0) : cleanPower(rng, rng.int(1, 2));
      return sumOf([withLinear(rng.pick([sine, cosine])(), factor(a), num(a), 0), rng.chance(0.5) ? other : negated(other)]);
    }
  }
}

// ---------- Level 4: substitution ----------

/** An inner function g with the derivative c·p(x), where p can stand beside h(g(x)). */
export interface Inner {
  readonly g: Expr;
  readonly p: Expr;
  readonly c: Expr;
  readonly domain?: Domain;
}

export const square = (b: number, sign = 1): Inner => ({ g: simplify(add(mul(num(sign), pow(X, num(2))), num(b))), p: X, c: num(2 * sign) });
export const cube = (b: number): Inner => ({ g: simplify(add(pow(X, num(3)), num(b))), p: pow(X, num(2)), c: num(3) });
export const SINE: Inner = { g: sin(X), p: cos(X), c: num(1) };
export const COSINE: Inner = { g: cos(X), p: sin(X), c: num(-1) };
export const LOGARITHM: Inner = { g: ln(X), p: pow(X, num(-1)), c: num(1), domain: POSITIVE };
export const growth = (b: number): Inner => ({ g: add(exp(X), num(b)), p: exp(X), c: num(1) });
const ROOT: Inner = { g: sqrt(X), p: pow(X, num(-1, 2)), c: num(1, 2), domain: POSITIVE };

/** k·p(x)·h(g(x)), where `outer` is h: the antiderivative is H(g(x)) divided by c. */
export function besideInner(outer: Part, { g, p, c }: Inner, k: number): Part {
  const at = (factor: Expr, e: Expr): Expr => times(factor, substitute(e, 'x', g));
  const ratio = div(num(k), c);
  const { intDifferentiated: _, ...wrong } = outer.wrong;
  return {
    f: simplify(mul(num(k), p, substitute(outer.f, 'x', g))),
    F: at(ratio, outer.F),
    wrong: {
      intInnerForgotten: [at(num(k), outer.F)],
      intInnerMultiplied: [at(mul(num(k), c), outer.F)],
      intFactorLeft: [at(mul(ratio, p), outer.F)],
      intFactorwise: [at(mul(num(k), antiderivative(p)), outer.F)],
      ...mapMistakes(wrong, (e) => at(ratio, e)),
    },
  };
}

export function substitution(rng: Rng): Integrand {
  const wave = (): Part => rng.pick([exponential, sine, cosine])();
  const n = rng.int(2, 4);
  const choices: ReadonlyArray<readonly [() => readonly [Part, Inner, number], number]> = [
    [() => [rng.pick([sine, cosine])(), square(0), rng.pick([1, 2, 4, 6])], 2],
    [() => [exponential(), square(0, rng.pick([1, -1])), rng.pick([1, 2, 4, 6])], 2],
    [() => [wave(), cube(0), rng.pick([1, 6, 9])], 2],
    [() => [power(1, n), square(rng.nonZero(-4, 4)), rng.pick([1, 2, 2 * (n + 1)])], 4],
    [() => [power(1, 1, 2), square(rng.int(1, 9)), rng.pick([1, 3, 6])], 2],
    [() => [power(1, -1), square(rng.int(1, 9)), rng.pick([1, 2, 4, 6])], 3],
    [() => [power(1, -1, 2), square(rng.int(1, 9)), rng.pick([1, 2, 3])], 1],
    [() => [power(1, -2), square(rng.int(1, 5)), rng.pick([2, 4, 6])], 1],
    [() => [power(1, n), rng.pick([SINE, COSINE]), rng.pick([1, n + 1])], 3],
    [() => [exponential(), rng.pick([SINE, COSINE]), rng.int(1, 3)], 1],
    [() => [power(1, n - 1), LOGARITHM, rng.pick([1, n])], 3],
    [() => [rng.pick([power(1, -1), power(1, 1, 2), power(1, 2)]), growth(rng.int(1, 5)), rng.pick([1, 3])], 2],
    [() => [wave(), ROOT, rng.int(1, 3)], 2],
  ];
  const [outer, inner, k] = rng.weighted(choices)();
  return sumOf([besideInner(outer, inner, k)], inner.domain);
}

// ---------- Level 5: integration by parts ----------

/** A product u·v' where v' is h(ax), or a power of x beside a logarithm. */
export interface Product {
  readonly u: Expr;
  readonly dv: Expr;
  readonly outer?: Part;
  readonly a?: Expr;
  readonly domain?: Domain;
}

/** u·h(ax), where `outer` is h. */
export const productWith = (u: Expr, outer: Part, a: Expr = num(1)): Product => ({ u, dv: simplify(substitute(outer.f, 'x', mul(a, X))), outer, a });
/** c·x^(p/q)·ln x. */
export const withLogarithm = (c: number, p: number, q = 1): Product => ({ u: ln(X), dv: times(num(c), xTo(p, q)), domain: POSITIVE });

export function byParts({ u, dv, outer, a }: Product): Part {
  const v = antiderivative(dv);
  const du = derivative(u);
  const uv = simplify(mul(u, v));
  const rest = antiderivative(simplify(mul(du, v)));
  const F = simplify(sub(uv, rest));
  const isLogarithm = u.kind === 'fn';
  const inner = simplify(mul(a ?? num(1), X));
  /** v and its antiderivative without the division by a. */
  const undivided = outer && !dependsOn(du, 'x') ? [outer.F, antiderivative(outer.F)].map((e) => substitute(e, 'x', inner)) : null;
  return {
    f: simplify(mul(u, dv)),
    F,
    wrong: {
      intPartsMissing: [uv],
      intPartsSign: [simplify(add(uv, rest))],
      // Both factors integrated, with ln x "integrated" to 1/x. Alone, c·ln x has only been differentiated.
      ...(isLogarithm && !dependsOn(dv, 'x') ? { intDifferentiated: [simplify(mul(du, dv))] } : { intFactorwise: [simplify(mul(isLogarithm ? du : antiderivative(u), v))] }),
      ...(!isLogarithm && dependsOn(du, 'x') ? { intPartsOnce: [simplify(sub(uv, mul(du, v)))] } : {}),
      ...(outer?.wrong.intTrigSign ? { intTrigSign: [simplify(neg(F))] } : {}),
      ...(undivided ? { intInnerForgotten: [simplify(sub(mul(u, undivided[0]!), mul(du, undivided[1]!)))] } : {}),
    },
  };
}

const lineOf = (slope: number, b: number): Expr => simplify(add(mul(num(slope), X), num(b)));

export function productIntegrand(rng: Rng): Integrand {
  const kind = rng.weighted([['linear', 6], ['square', 2], ['logarithm', 4]] as const);
  if (kind === 'logarithm') {
    const product = rng.weighted<() => Product>([
      [() => withLogarithm(rng.int(1, 5), 0), 3],
      [() => withLogarithm(rng.pick([1, 2, 4]), 1), 2],
      [() => withLogarithm(rng.pick([1, 3, 9]), 2), 2],
      [() => withLogarithm(rng.pick([1, 4, 16]), 3), 1],
      [() => withLogarithm(rng.int(1, 3), -2), 1],
      [() => withLogarithm(rng.pick([1, 9]), 1, 2), 1],
      [() => ({ u: ln(X), dv: lineOf(2 * rng.int(1, 3), rng.nonZero(-3, 3)), domain: POSITIVE }), 2],
    ])();
    return sumOf([byParts(product)], product.domain);
  }
  const outer = rng.pick([exponential, sine, cosine]);
  const isExp = outer === exponential;
  if (kind === 'square') {
    const [k, a] = isExp ? rng.pick([[1, 1], [2, 1], [1, -1], [3, -1], [4, 2], [4, -2]] as const) : ([rng.int(1, 3), 1] as const);
    return sumOf([byParts(productWith(times(num(k), xTo(2)), outer(), num(a)))]);
  }
  // u is a multiple of a, so the division by a leaves whole numbers, or x alone.
  const [n, d] = rng.weighted<readonly [number, number]>([[[1, 1], 3], [[2, 1], 2], [[3, 1], 2], [[1, 2], 1], [[-1, 1], isExp ? 2 : 0], [[-2, 1], isExp ? 1 : 0], [[-1, 2], isExp ? 1 : 0]]);
  const size = Math.abs(n);
  const slope = size === 1 ? rng.int(1, 3) : rng.pick([1, size, 2 * size, size * size]);
  const b = slope % size === 0 && rng.chance(size === 1 ? 0.6 : 0.4) ? rng.nonZero(-4, 4) : 0;
  return sumOf([byParts(productWith(lineOf(slope, b), outer(), num(n, d)))]);
}
