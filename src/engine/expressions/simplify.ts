import type { Expr } from './expr.ts';
import { add, exprEquals, fn, mul, num, pow, ratNum } from './expr.ts';
import type { Rational } from './rational.ts';
import { ONE, ZERO, add as radd, canExpandPower, exactRationalPower, isInteger, isZero, mul as rmul, powInt, ratToString, isOne } from './rational.ts';

/**
 * Light, presentation-oriented simplification: constant folding, flattening,
 * collecting like terms and equal bases, removing neutral elements and ordering
 * terms. It applies only identities that hold wherever the input is defined
 * (it may enlarge the domain, e.g. x·x^(-1) → 1, never shrink it).
 *
 * It is NOT a canonical form; equivalence is decided by `validation/normalForm`.
 */
export function simplify(e: Expr): Expr {
  let current = e;
  for (let i = 0; i < 6; i++) {
    const next = step(current);
    if (exprEquals(next, current)) {
      finished.add(next);
      return next;
    }
    current = next;
  }
  return current;
}

/** Expressions that simplification leaves as they are. They are often parts of the next one, which then need no second look. */
const finished = new WeakSet<Expr>();

/** A structural key used for sorting and for collecting like terms. */
export function exprKey(e: Expr): string {
  switch (e.kind) {
    case 'num':
      return `#${ratToString(e.value)}`;
    case 'const':
      return `@${e.name}`;
    case 'sym':
      return `$${e.name}`;
    case 'add':
      return `+(${e.terms.map(exprKey).join(',')})`;
    case 'mul':
      return `*(${e.factors.map(exprKey).join(',')})`;
    case 'pow':
      return `^(${exprKey(e.base)},${exprKey(e.exp)})`;
    case 'fn':
      return `${e.name}(${exprKey(e.arg)})`;
  }
}

function step(e: Expr): Expr {
  if (finished.has(e)) return e;
  switch (e.kind) {
    case 'num':
    case 'const':
    case 'sym':
      return e;
    case 'add':
      return simplifyAdd(e.terms.map(step));
    case 'mul':
      return simplifyMul(e.factors.map(step));
    case 'pow':
      return simplifyPow(step(e.base), step(e.exp));
    case 'fn':
      return simplifyFn(e.name, step(e.arg));
  }
}

/** Split a term into numeric coefficient and the rest. */
function coefficientOf(e: Expr): { c: Rational; rest: Expr[] } {
  if (e.kind === 'num') return { c: e.value, rest: [] };
  if (e.kind === 'mul') {
    let c = ONE;
    const rest: Expr[] = [];
    for (const f of e.factors) {
      if (f.kind === 'num') c = rmul(c, f.value);
      else rest.push(f);
    }
    return { c, rest };
  }
  return { c: ONE, rest: [e] };
}

/** Degree-like sort key: polynomial terms by descending degree in the variable, constants last. */
function degreeOf(rest: Expr[]): number {
  let d = 0;
  for (const f of rest) {
    if (f.kind === 'sym') d += 1;
    else if (f.kind === 'pow' && f.base.kind === 'sym' && f.exp.kind === 'num') d += Number(f.exp.value.n) / Number(f.exp.value.d);
    else if (f.kind !== 'const' && f.kind !== 'num') d += 0.5; // functions after pure powers of the same degree
  }
  return d;
}

function simplifyAdd(terms: Expr[]): Expr {
  const flat = terms.flatMap((t) => (t.kind === 'add' ? t.terms : [t]));
  const groups = new Map<string, { c: Rational; rest: Expr[]; order: number }>();
  let constant = ZERO;
  flat.forEach((t, order) => {
    const { c, rest } = coefficientOf(t);
    if (rest.length === 0) {
      constant = radd(constant, c);
      return;
    }
    const key = rest.map(exprKey).join('*');
    const g = groups.get(key);
    if (g) g.c = radd(g.c, c);
    else groups.set(key, { c, rest, order });
  });
  const out: Array<{ e: Expr; deg: number; order: number }> = [];
  for (const g of groups.values()) {
    if (isZero(g.c)) continue;
    const e = isOne(g.c) ? mul(...g.rest) : mul(ratNum(g.c), ...g.rest);
    out.push({ e, deg: degreeOf(g.rest), order: g.order });
  }
  // Polynomials are ordered by descending degree; other sums keep the order of the rule that produced them.
  const polynomial = [...groups.values()].every((g) => g.rest.every((f) => f.kind === 'sym' || (f.kind === 'pow' && f.base.kind === 'sym' && f.exp.kind === 'num')));
  out.sort((a, b) => (polynomial ? b.deg - a.deg : 0) || a.order - b.order);
  const result = out.map((o) => o.e);
  if (!isZero(constant)) result.push(ratNum(constant));
  if (result.length === 0) return num(0);
  return add(...result);
}

function factorRank(f: Expr): number {
  if (f.kind === 'num') return 0;
  if (f.kind === 'const') return 1;
  if (f.kind === 'sym') return 2;
  if (f.kind === 'pow' && f.base.kind === 'sym') return 2;
  if (f.kind === 'pow' && f.exp.kind === 'num' && f.exp.value.n < 0n) return 6; // denominators last
  if (f.kind === 'fn' && f.name === 'exp') return 4;
  if (f.kind === 'pow' && f.base.kind === 'const') return 4;
  if (f.kind === 'add') return 5;
  return 3;
}

function simplifyMul(factors: Expr[]): Expr {
  const flat = factors.flatMap((f) => (f.kind === 'mul' ? f.factors : [f]));
  let c = ONE;
  // Collect equal bases with numeric exponents: x · x^2 → x^3.
  const bases = new Map<string, { base: Expr; exp: Rational | null; symExps: Expr[]; order: number }>();
  let order = 0;
  for (const f of flat) {
    if (f.kind === 'num') {
      c = rmul(c, f.value);
      continue;
    }
    let base: Expr = f;
    let exp: Expr = num(1);
    if (f.kind === 'pow') {
      base = f.base;
      exp = f.exp;
    }
    // e^a · e^b → e^(a+b)
    if (f.kind === 'fn' && f.name === 'exp') {
      base = { kind: 'const', name: 'e' };
      exp = f.arg;
    }
    const key = exprKey(base);
    const entry = bases.get(key) ?? { base, exp: ZERO, symExps: [], order: order++ };
    if (exp.kind === 'num' && entry.exp !== null) entry.exp = radd(entry.exp, exp.value);
    else entry.symExps.push(exp);
    bases.set(key, entry);
  }
  if (isZero(c)) return num(0);
  const out: Expr[] = [];
  for (const { base, exp, symExps } of [...bases.values()].sort((a, b) => a.order - b.order)) {
    const parts: Expr[] = [...symExps];
    if (exp !== null && !isZero(exp)) parts.unshift(ratNum(exp));
    if (parts.length === 0) continue; // x^0 (enlarges the domain only at isolated points)
    const totalExp = parts.length === 1 ? parts[0]! : simplifyAdd(parts);
    if (base.kind === 'const' && base.name === 'e') {
      out.push(fn('exp', totalExp));
      continue;
    }
    out.push(simplifyPow(base, totalExp));
  }
  const ranked = out.map((f, i) => ({ f, i })).sort((a, b) => factorRank(a.f) - factorRank(b.f) || a.i - b.i);
  const rest = ranked.map((r) => r.f).flatMap((f) => (f.kind === 'mul' ? f.factors : [f]));
  // A numeric factor may have appeared from simplifyPow (e.g. (2)^2).
  const restNums = rest.filter((f) => f.kind === 'num');
  const nonNums = rest.filter((f) => f.kind !== 'num');
  for (const n of restNums) c = rmul(c, (n as Extract<Expr, { kind: 'num' }>).value);
  if (isZero(c)) return num(0);
  if (nonNums.length === 0) return ratNum(c);
  // Distribute a numeric coefficient over a single sum factor only for −1: −(a+b) → −a − b.
  if (isOne(c)) return mul(...nonNums);
  if (c.n === -1n && c.d === 1n && nonNums.length === 1 && nonNums[0]!.kind === 'add')
    return simplifyAdd(nonNums[0]!.terms.map((t) => simplifyMul([num(-1), t])));
  return mul(ratNum(c), ...nonNums);
}

function simplifyPow(base: Expr, exp: Expr): Expr {
  if (exp.kind === 'num') {
    if (isZero(exp.value)) return base.kind === 'num' && isZero(base.value) ? pow(base, exp) : num(1);
    if (isOne(exp.value)) return base;
    // i^n cycles through 1, i, −1, −i.
    if (base.kind === 'const' && base.name === 'i' && isInteger(exp.value)) {
      const k = Number(((exp.value.n % 4n) + 4n) % 4n);
      return k === 0 ? num(1) : k === 1 ? base : k === 2 ? num(-1) : mul(num(-1), base);
    }
    if (base.kind === 'num' && isInteger(exp.value)) {
      if ((isZero(base.value) && exp.value.n < 0n) || !canExpandPower(base.value, exp.value.n)) return pow(base, exp);
      return ratNum(powInt(base.value, exp.value.n));
    }
    if (base.kind === 'num' && !isInteger(exp.value)) {
      const exact = exactRationalPower(base.value, exp.value);
      if (exact !== null) return ratNum(exact);
    }
    // (a^b)^n = a^(bn) for integer n.
    if (base.kind === 'pow' && base.exp.kind === 'num' && isInteger(exp.value)) return simplifyPow(base.base, ratNum(rmul(base.exp.value, exp.value)));
    // (c·u)^n = c^n·u^n for integer n.
    if (base.kind === 'mul' && isInteger(exp.value)) return simplifyMul(base.factors.map((f) => simplifyPow(f, exp)));
  }
  if (base.kind === 'const' && base.name === 'e') return simplifyFn('exp', exp);
  if (base.kind === 'num' && isOne(base.value)) return num(1);
  return pow(base, exp);
}

function simplifyFn(name: Extract<Expr, { kind: 'fn' }>['name'], arg: Expr): Expr {
  if (arg.kind === 'num' && isZero(arg.value)) {
    if (name === 'sin' || name === 'tan' || name === 'arcsin' || name === 'arctan') return num(0);
    if (name === 'cos' || name === 'exp') return num(1);
  }
  if (arg.kind === 'num' && isOne(arg.value) && (name === 'ln' || name === 'log10')) return num(0);
  if (name === 'sin' || name === 'cos' || name === 'tan') {
    const exact = exactTrig(name, arg);
    if (exact) return exact;
  }
  if (name === 'ln' && arg.kind === 'const' && arg.name === 'e') return num(1);
  if (name === 'ln' && arg.kind === 'fn' && arg.name === 'exp') return arg.arg;
  return fn(name, arg);
}

/** Rational multiple of π, if the expression is one (π, 2π, π/3·…). */
function piMultiple(e: Expr): Rational | null {
  if (e.kind === 'const' && e.name === 'pi') return ONE;
  if (e.kind === 'mul' && e.factors.length === 2) {
    const [a, b] = e.factors;
    if (a!.kind === 'num' && b!.kind === 'const' && b!.name === 'pi') return a!.value;
  }
  return null;
}

/** Exact sin, cos, tan at multiples of π/6 and π/4. */
function exactTrig(name: 'sin' | 'cos' | 'tan', arg: Expr): Expr | null {
  const r = piMultiple(arg);
  if (r === null || ![1n, 2n, 3n, 4n, 6n].includes(r.d)) return null;
  const twelfths = Number(((r.n * (12n / r.d)) % 24n + 24n) % 24n);
  const half = num(1, 2);
  const root = (n: number): Expr => mul(half, pow(num(n), half));
  // [sin, cos] for t ∈ {0, 2, 3, 4, 6} twelfths of π.
  const q1: Record<number, [Expr, Expr]> = { 0: [num(0), num(1)], 2: [half, root(3)], 3: [root(2), root(2)], 4: [root(3), half], 6: [num(1), num(0)] };
  const negate = (e: Expr): Expr => simplifyMul([num(-1), e]);
  let pair: [Expr, Expr] | undefined;
  if (twelfths <= 6) pair = q1[twelfths];
  else if (twelfths <= 12) pair = q1[12 - twelfths] && [q1[12 - twelfths]![0], negate(q1[12 - twelfths]![1])];
  else if (twelfths <= 18) pair = q1[twelfths - 12] && [negate(q1[twelfths - 12]![0]), negate(q1[twelfths - 12]![1])];
  else pair = q1[24 - twelfths] && [negate(q1[24 - twelfths]![0]), q1[24 - twelfths]![1]];
  if (!pair) return null;
  const [s, c] = pair;
  if (name === 'sin') return s;
  if (name === 'cos') return c;
  if (c.kind === 'num' && c.value.n === 0n) return null; // tan undefined
  return simplify(mul(s, pow(c, num(-1))));
}
