import { taylorSum, taylorTerms } from '@/engine/calculus/taylor.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, cos, exp, isZeroExpr, ln, mul, num, PI, pow, ratNum, sin, sqrt, sub, substitute, X } from '@/engine/expressions/expr.ts';
import { compile } from '@/engine/expressions/evaluate.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText } from '@/engine/generation/types.ts';
import { buildAnswers, explanations, L, P } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const TAYLOR_MISTAKES: Readonly<Record<string, RichText>> = {
  noFactorial: t`Fakulteten mangler. Koefficienten til $(x - x_0)^k$ er $\frac{f^{(k)}(x_0)}{k!}$, ikke $f^{(k)}(x_0)$.`,
  noShift: t`Polynomiet skal skrives i potenser af $x - x_0$, ikke af $x$, når udviklingspunktet ikke er $0$.`,
  wrongOrder: t`Tjek ordenen. $T_n$ går til og med leddet med $(x - x_0)^n$.`,
  incrementIsX: t`Indsæt afstanden $x - x_0$ i polynomiet, ikke $x$ selv.`,
  remainderFactorial: t`Restleddet har fakulteten af $n + 1$, ikke af $n$.`,
  remainderPower: t`Potensen af afstanden er $n + 1$: Restleddet har samme form som det *næste* led i polynomiet.`,
};

const primes = (k: number): string => (k === 0 ? '' : k <= 3 ? "'".repeat(k) : `^{(${k})}`);

function pickFunction(rng: Rng, difficulty: number): { f: Expr; x0: Expr; n: number } {
  const k = rng.pick([1, 2, 3, -1, -2]);
  const kx = simplify(mul(num(k), X));
  const zero = num(0);
  if (difficulty === 1) {
    return {
      f: rng.pick([exp(kx), sin(simplify(mul(num(Math.abs(k)), X))), cos(simplify(mul(num(Math.abs(k)), X))), ln(simplify(add(num(1), kx)))]),
      x0: zero,
      n: rng.pick([2, 3]),
    };
  }
  if (difficulty === 2) {
    const a = rng.int(1, 3);
    return {
      f: rng.pick([
        mul(X, exp(kx)),
        sqrt(simplify(add(num(1), mul(num(2 * k), X)))),
        pow(simplify(add(num(1), kx)), num(-1)),
        add(mul(num(a), exp(X)), sin(simplify(mul(num(Math.abs(k)), X)))),
        mul(exp(X), rng.pick([sin, cos])(X)),
        ln(simplify(add(num(1), pow(X, num(2))))),
      ]),
      x0: zero,
      n: rng.pick([2, 3]),
    };
  }
  const square = rng.pick([1, 4, 9]);
  const a = rng.int(1, 3);
  return rng.pick([
    { f: ln(X), x0: num(a), n: rng.pick([2, 3]) },
    { f: sqrt(X), x0: num(square), n: 2 },
    { f: pow(X, num(-1)), x0: num(rng.pick([1, 2, -1])), n: rng.pick([2, 3]) },
    { f: exp(simplify(mul(num(rng.pick([1, 2])), X))), x0: num(rng.pick([1, -1])), n: 2 },
    { f: rng.pick([sin, cos])(X), x0: simplify(mul(num(1, rng.pick([2, 3, 6])), PI)), n: 2 },
    { f: mul(X, ln(X)), x0: num(1), n: 3 },
  ]);
}

export const taylorPolynomialGenerator: ExerciseGenerator = {
  ...exerciseType('taylor-polynomial'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const { f, x0, n } = pickFunction(rng, difficulty);
    const terms = taylorTerms(f, x0, n);
    const expected = taylorSum(terms, x0);
    const shifted = !isZeroExpr(x0);
    const answers = buildAnswers(
      [{ kind: 'expression', label: t`T_{${n}}(x) =`, name: `Taylorpolynomiet af orden ${n}`, expected }],
      [
        { id: 'noFactorial', expr: taylorSum(terms.map((c) => ({ ...c, coefficient: c.value })), x0) },
        ...(shifted ? [{ id: 'noShift', expr: taylorSum(terms, num(0)) }] : []),
        { id: 'wrongOrder', expr: taylorSum(terms.slice(0, -1), x0) },
      ],
    );
    const at = L(x0);
    return {
      key: { generator: 'taylor-polynomial', difficulty, seed },
      prompt: t`Bestem Taylorpolynomiet af orden $${n}$ for $f$ med udviklingspunkt $x_0 = ${at}$.`,
      given: `f(x) = ${L(f)}`,
      answers,
      hints: [
        t`$T_n(x) = \sum_{k=0}^{n} \frac{f^{(k)}(x_0)}{k!}(x - x_0)^k$. Du skal bruge de afledede til og med orden $${n}$.`,
        t`Begyndelsen er $f(${at}) = ${L(terms[0]!.value)}$ og $f'(${at}) = ${L(terms[1]!.value)}$.`,
        t`Koefficienten til $${shifted ? `(${L(simplify(sub(X, x0)))})` : 'x'}^2$ er $\frac{f''(${at})}{2!} = ${L(terms[2]!.coefficient)}$.`,
      ],
      solution: [
        {
          title: 'Differentiér',
          children: terms.slice(1).map((c) => ({ title: t`$f${primes(c.order)}(x) = ${L(c.derivative)}$` })),
        },
        {
          title: t`Indsæt $x_0 = ${at}$, og divider med $k!$`,
          children: terms.map((c) => ({ title: t`$k = ${c.order}$: $\quad \frac{f${primes(c.order)}(${at})}{${c.order}!} = ${c.order < 2 ? '' : t`\frac{${L(c.value)}}{${factorial(c.order)}} = `}${L(c.coefficient)}$` })),
        },
        { title: 'Saml polynomiet', latex: t`T_{${n}}(x) = ${L(expected)}` },
      ],
      skills: ['taylor.polynomial'],
      mistakeExplanations: explanations(answers, TAYLOR_MISTAKES),
    };
  },
};

function factorial(n: number): number {
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

const decimal = (q: Q.Rational): string => Q.toNumber(q).toFixed(6).replace(/0+$/, '').replace(/\.$/, '').replace('.', '{,}');
const DECIMALS = 4;

export const taylorEstimateGenerator: ExerciseGenerator = {
  ...exerciseType('taylor-estimate'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'taylor-estimate', difficulty, seed };
    const h = Q.rat(rng.nonZero(-3, 3), 10);

    if (difficulty === 3) {
      const n = rng.int(2, 5);
      const h3 = Q.rat(rng.pick([1, 2, 3, 5]), 10);
      const variant = rng.pick([
        { f: sin(X), M: 1, reason: t`Alle afledede af $\sin$ er $\pm\sin$ eller $\pm\cos$, så de er numerisk højst $1$.` },
        { f: cos(X), M: 1, reason: t`Alle afledede af $\cos$ er $\pm\sin$ eller $\pm\cos$, så de er numerisk højst $1$.` },
        { f: exp(X), M: 2, reason: t`Alle afledede af $\mathrm{e}^x$ er $\mathrm{e}^x$, og $\mathrm{e}^t \le \mathrm{e}^{${decimal(h3)}} < 2$ i intervallet.` },
        { f: sin(mul(num(2), X)), M: 2 ** (n + 1), reason: t`Hver differentiation af $\sin(2x)$ giver en faktor $2$, så den afledede af orden $${n + 1}$ er numerisk højst $2^{${n + 1}} = ${2 ** (n + 1)}$.` },
      ]);
      const bound = (power: number, fact: number): Expr => ratNum(Q.mul(Q.rat(variant.M, fact), Q.powInt(h3, BigInt(power))));
      const expected = bound(n + 1, factorial(n + 1));
      const answers = buildAnswers(
        [{ kind: 'number', exact: true, label: 'K =', name: 'Øvre grænse K for fejlen', expected }],
        [
          { id: 'remainderFactorial', expr: bound(n + 1, factorial(n)) },
          { id: 'remainderPower', expr: bound(n, factorial(n + 1)) },
        ],
      );
      return {
        key,
        prompt: t`Funktionen $f$ erstattes af sit Taylorpolynomium $T_{${n}}$ med udviklingspunkt $0$ for $0 \le x \le ${decimal(h3)}$. Det oplyses, at $|f^{(${n + 1})}(t)| \le ${variant.M}$ i intervallet. Hvilken øvre grænse $K$ for fejlen $|f(x) - T_{${n}}(x)|$ giver Taylors formel? Skriv tallet eksakt, gerne som et produkt eller en brøk.`,
        given: t`f(x) = ${L(variant.f)}`,
        answers,
        hints: [
          t`Restleddet er $R_n(x) = \frac{f^{(n+1)}(\xi)}{(n+1)!}(x - x_0)^{n+1}$ for et $\xi$ mellem $x_0$ og $x$.`,
          t`Erstat $|f^{(${n + 1})}(\xi)|$ med $${variant.M}$ og $|x - x_0|$ med den største afstand, $${decimal(h3)}$.`,
          t`$(n+1)! = ${n + 1}! = ${factorial(n + 1)}$.`,
        ],
        solution: [
          { title: t`Vurdér den afledede af orden $${n + 1}$`, text: variant.reason, latex: t`|f^{(${n + 1})}(\xi)| \le ${variant.M}` },
          { title: 'Vurdér afstanden', latex: t`|x - 0|^{${n + 1}} \le ${decimal(h3)}^{${n + 1}}` },
          { title: 'Sæt sammen', latex: t`|R_{${n}}(x)| \le \frac{${variant.M}}{${n + 1}!}\cdot ${decimal(h3)}^{${n + 1}} = ${L(expected)} \approx ${scientific(Q.toNumber((expected as Extract<Expr, { kind: 'num' }>).value))}` },
        ],
        skills: ['taylor.remainder'],
        mistakeExplanations: explanations(answers, TAYLOR_MISTAKES),
      };
    }

    const n = difficulty === 1 ? 1 : rng.pick([2, 3]);
    const root = rng.pick([2, 3, 4, 5]);
    const variant = rng.pick(
      difficulty === 1
        ? [
            { f: sqrt(X), x0: root * root },
            { f: pow(X, num(-1)), x0: rng.pick([1, 2]) },
            { f: ln(X), x0: 1 },
            { f: exp(X), x0: 0 },
            { f: pow(X, num(rng.int(3, 5))), x0: rng.pick([1, 2]) },
            { f: pow(X, num(1, 3)), x0: rng.pick([1, 8]) },
          ]
        : [
            { f: exp(X), x0: 0 },
            { f: ln(X), x0: 1 },
            { f: sqrt(X), x0: rng.pick([1, 4]) },
            { f: rng.pick([sin, cos])(X), x0: 0 },
            { f: pow(X, num(-1)), x0: 1 },
          ],
    );
    const x0 = num(variant.x0);
    const at = Q.add(Q.rat(variant.x0), h);
    const terms = taylorTerms(variant.f, x0, n);
    const T = taylorSum(terms, x0);
    const value = (p: Expr, x: Q.Rational): Expr => simplify(substitute(p, 'x', ratNum(x)));
    const expected = value(T, at);
    const exactValue = compile(variant.f)(Q.toNumber(at));
    const answers = buildAnswers(
      [{ kind: 'number', label: t`T_{${n}}(${decimal(at)}) =`, name: `Værdien af Taylorpolynomiet i ${decimal(at).replace('{,}', ',')}`, expected, decimals: DECIMALS }],
      [
        ...(variant.x0 !== 0 ? [{ id: 'incrementIsX', expr: value(taylorSum(terms, num(0)), at) }] : []),
        { id: 'wrongOrder', expr: value(taylorSum(terms.slice(0, -1), x0), at) },
        ...(n > 1 ? [{ id: 'noFactorial', expr: value(taylorSum(terms.map((c) => ({ ...c, coefficient: c.value })), x0), at) }] : []),
      ],
    );
    const target = L(variant.f).replaceAll('x', decimal(at));
    return {
      key,
      prompt: t`Brug ${n === 1 ? 'den lineære approksimation $T_1$' : `Taylorpolynomiet $T_{${n}}$`} for $f$ i $x_0 = ${variant.x0}$ til at beregne en tilnærmet værdi af $${target}$. Skriv værdien eksakt eller med mindst ${DECIMALS} decimaler.`,
      given: `f(x) = ${L(variant.f)}`,
      answers,
      hints: [
        n === 1 ? t`$T_1(x) = f(x_0) + f'(x_0)(x - x_0)$, altså tangenten i $x_0$.` : t`Bestem først koefficienterne $\frac{f^{(k)}(x_0)}{k!}$ for $k = 0, \dots, ${n}$.`,
        t`$T_{${n}}(x) = ${L(T)}$.`,
        t`Afstanden er $x - x_0 = ${decimal(h)}$.`,
      ],
      solution: [
        { title: t`Opstil $T_{${n}}$`, latex: t`T_{${n}}(x) = ${L(T)}` },
        { title: t`Indsæt $x = ${decimal(at)}$`, text: t`Afstanden til udviklingspunktet er $x - x_0 = ${decimal(h)}$.`, latex: t`T_{${n}}(${decimal(at)}) = ${terms.filter((c) => !isZeroExpr(c.coefficient)).map((c) => (c.order === 0 ? L(c.coefficient) : t`${P(c.coefficient)}\cdot ${Q.isNegative(h) ? `(${decimal(h)})` : decimal(h)}${c.order > 1 ? `^{${c.order}}` : ''}`)).join(' + ')} = ${L(expected)}` },
        { title: 'Sammenlign med den rigtige værdi', latex: t`T_{${n}}(${decimal(at)}) \approx ${fixed(numeric(expected))}, \qquad ${target} \approx ${fixed(exactValue)}` },
      ],
      skills: difficulty === 1 ? ['taylor.linear'] : ['taylor.polynomial'],
      mistakeExplanations: explanations(answers, TAYLOR_MISTAKES),
    };
  },
};

const numeric = (e: Expr): number => (e.kind === 'num' ? Q.toNumber(e.value) : NaN);
const fixed = (v: number): string => v.toFixed(6).replace('.', '{,}');
function scientific(v: number): string {
  const [m, e] = v.toExponential(1).split('e') as [string, string];
  return t`${m.replace('.', '{,}')}\cdot 10^{${Number(e)}}`;
}
