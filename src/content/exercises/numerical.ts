import type { Expr } from '@/engine/expressions/expr.ts';
import { exp, mul, num, ratNum } from '@/engine/expressions/expr.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { evaluatePoly, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import { buildAnswers, explanations, L } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;
const DECIMALS = 4;

export const NUMERICAL_MISTAKES: Readonly<Record<string, RichText>> = {
  newtonSign: t`Tjek fortegnet: $x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}$. Brøken skal *trækkes fra*.`,
  newtonInverted: t`Brøken er vendt om. Det er $f(x_n)$, der divideres med $f'(x_n)$.`,
  newtonNoStart: t`Du har beregnet $\frac{f(x_n)}{f'(x_n)}$. Det er ændringen, som skal trækkes fra $x_n$.`,
  eulerNoStep: t`Skridtlængden mangler: $y_{n+1} = y_n + h\,f(x_n, y_n)$.`,
  eulerImplicit: t`Hældningen skal beregnes i det gamle punkt $(x_n, y_n)$, ikke med det nye $x_{n+1}$.`,
  eulerFrozenSlope: t`Hældningen skal beregnes på ny i hvert punkt. Du har brugt den samme hældning i alle skridt.`,
  eulerNotExact: t`Det er Eulers tilnærmelse. Her spørges der efter den eksakte løsnings værdi.`,
};

const polyDerivative = (p: Polynomial): Polynomial => p.slice(1).map((c, k) => Q.mul(c, Q.rat(k + 1)));
const value = (q: Q.Rational): Expr => ratNum(q);
/** Up to six decimals, with ≈ when the number was rounded. */
function approx(q: Q.Rational): string {
  const s = Q.toNumber(q).toFixed(6);
  const short = s.replace(/0+$/, '').replace(/\.$/, '');
  const exact = Q.ratEquals(Q.fromDecimalString(s), q);
  return `${exact ? '=' : '\\approx'} ${(exact ? short : s).replace('.', '{,}')}`;
}
const paren = (q: Q.Rational): string => (Q.isNegative(q) ? `(${L(value(q))})` : L(value(q)));

export const newtonGenerator: ExerciseGenerator = {
  ...exerciseType('newton-method'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    // Small coefficients, but no rational root at the starting point.
    let p: Polynomial;
    let x0: Q.Rational;
    for (;;) {
      p = difficulty === 1 && rng.chance(0.5) ? poly(1, 0, -rng.pick([2, 3, 5, 6, 7, 10, 11, 13])) : poly(1, difficulty === 1 ? 0 : rng.int(-1, 1), rng.int(-3, 4), rng.nonZero(-7, 7));
      x0 = Q.rat(rng.int(1, 3));
      const f = evaluatePoly(p, x0);
      const slope = evaluatePoly(polyDerivative(p), x0);
      if (Q.isZero(f) || Q.isZero(slope)) continue;
      const step = Math.abs(Q.toNumber(Q.div(f, slope)));
      const next = Q.sub(x0, Q.div(f, slope));
      const slope1 = evaluatePoly(polyDerivative(p), next);
      if (step < 1.2 && !Q.isZero(slope1) && !Q.isZero(evaluatePoly(p, next))) break;
    }
    const dp = polyDerivative(p);
    const steps = difficulty === 1 ? 1 : 2;
    const xs = [x0];
    for (let k = 0; k < steps; k++) xs.push(Q.sub(xs[k]!, Q.div(evaluatePoly(p, xs[k]!), evaluatePoly(dp, xs[k]!))));
    const ratio = Q.div(evaluatePoly(p, x0), evaluatePoly(dp, x0));
    const answers = xs.slice(1).flatMap((x, k) =>
      buildAnswers(
        [{ kind: 'number', label: `x_{${k + 1}} =`, name: `Iteration ${k + 1}`, expected: value(x), decimals: DECIMALS }],
        k > 0
          ? []
          : [
              { id: 'newtonSign', expr: value(Q.add(x0, ratio)) },
              { id: 'newtonInverted', expr: value(Q.sub(x0, Q.div(Q.ONE, ratio))) },
              { id: 'newtonNoStart', expr: value(ratio) },
            ],
      ),
    );
    // Level 3 states the equation with terms on both sides.
    const [lhs, rhs] = [poly(1, 0, 0, 0).map((c, k) => (k === p.length - 1 ? c : Q.ZERO)), p.slice(0, -1).map(Q.neg)];
    const f = L(polyToExpr(p));
    return {
      key: { generator: 'newton-method', difficulty, seed },
      prompt:
        difficulty === 3
          ? t`Løs ligningen med Newtons metode. Omskriv den til $f(x) = 0$ ved at samle alle led på venstre side, og beregn $x_1$ og $x_2$ med startværdien $x_0 = ${L(value(x0))}$. Skriv tallene eksakt eller med mindst ${DECIMALS} decimaler.`
          : t`Brug Newtons metode på ligningen $f(x) = 0$ med startværdien $x_0 = ${L(value(x0))}$. Beregn ${steps === 1 ? '$x_1$' : '$x_1$ og $x_2$'}. Skriv ${steps === 1 ? 'tallet' : 'tallene'} eksakt eller med mindst ${DECIMALS} decimaler.`,
      given: difficulty === 3 ? `${L(polyToExpr(lhs))} = ${L(polyToExpr(rhs))}` : `f(x) = ${f}`,
      answers,
      hints: [
        t`$x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}$.`,
        t`${difficulty === 3 ? t`$f(x) = ${f}$, og ` : ''}$f'(x) = ${L(polyToExpr(dp))}$.`,
        t`$f(${L(value(x0))}) = ${L(value(evaluatePoly(p, x0)))}$ og $f'(${L(value(x0))}) = ${L(value(evaluatePoly(dp, x0)))}$.`,
      ],
      solution: [
        { title: 'Differentiér', latex: t`f(x) = ${f}, \qquad f'(x) = ${L(polyToExpr(dp))}` },
        ...xs.slice(0, -1).map((x, k) => {
          const fx = evaluatePoly(p, x);
          const slope = evaluatePoly(dp, x);
          return k === 0
            ? { title: `Skridt ${k + 1}`, latex: t`x_{1} = ${L(value(x))} - \frac{${L(value(fx))}}{${L(value(slope))}} = ${L(value(xs[1]!))} ${approx(xs[1]!)}` }
            : { title: `Skridt ${k + 1}`, text: t`$f(x_1) ${approx(fx)}$ og $f'(x_1) ${approx(slope)}$.`, latex: t`x_{2} = x_1 - \frac{f(x_1)}{f'(x_1)} ${approx(xs[2]!)}` };
        }),
        { title: 'Kontrol', text: t`Funktionsværdien skal nærme sig $0$: $f(x_0) = ${L(value(evaluatePoly(p, x0)))}$, og $f(x_{${steps}}) ${approx(evaluatePoly(p, xs[steps]!))}$.` },
      ],
      skills: ['num.newton'],
      mistakeExplanations: explanations(answers, NUMERICAL_MISTAKES),
    };
  },
};

export const eulerGenerator: ExerciseGenerator = {
  ...exerciseType('euler-method'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'euler-method', difficulty, seed };

    if (difficulty === 3) {
      const k = Q.rat(rng.pick([1, -1, 2, -2, 1, -1]), rng.pick([1, 2]));
      const n = rng.pick([2, 4, 5]);
      const h = Q.rat(1, n);
      const y0 = Q.rat(rng.int(1, 5));
      const factor = Q.add(Q.ONE, Q.mul(h, k));
      const yn = Q.mul(y0, Q.powInt(factor, BigInt(n)));
      const exact = simplify(mul(value(y0), exp(value(k))));
      const euler = buildAnswers(
        [{ kind: 'number', label: `y_{${n}} =`, name: `Eulers tilnærmelse efter ${n} skridt`, expected: value(yn), decimals: DECIMALS }],
        [
          { id: 'eulerNoStep', expr: value(Q.mul(y0, Q.powInt(Q.add(Q.ONE, k), BigInt(n)))) },
          { id: 'eulerFrozenSlope', expr: value(Q.mul(y0, Q.add(Q.ONE, k))) },
        ],
      );
      const solution = buildAnswers(
        [{ kind: 'number', exact: true, label: 'y(1) =', name: 'Den eksakte løsnings værdi i 1', expected: exact }],
        [{ id: 'eulerNotExact', expr: value(yn) }],
      );
      const answers = [...euler, ...solution];
      const error = Math.abs(Q.toNumber(yn) - Q.toNumber(y0) * Math.exp(Q.toNumber(k)));
      const kL = coefficient(k);
      const solutionL = t`${Q.isOne(y0) ? '' : t`${L(value(y0))}\,`}\mathrm{e}^{${kL}x}`;
      return {
        key,
        prompt: t`Beregn Eulers tilnærmelse til $y(1)$ med ${n} skridt af længden $h = ${L(value(h))}$, eksakt eller med mindst ${DECIMALS} decimaler. Bestem også den *eksakte* værdi $y(1)$ ved at løse differentialligningen.`,
        given: t`y' = ${kL}y,\quad y(0) = ${L(value(y0))}`,
        answers,
        hints: [
          t`I hvert skridt er $y_{n+1} = y_n + h\cdot ${kL.startsWith('-') ? `(${kL}y_n)` : `${kL}y_n`}$. Sæt $y_n$ uden for parentes.`,
          t`Hvert skridt ganger med $1 + h\cdot ${paren(k)} = ${L(value(factor))}$.`,
          t`Den eksakte løsning er $y = ${solutionL}$.`,
        ],
        solution: [
          { title: 'Ét skridt', latex: t`y_{n+1} = y_n + ${L(value(h))}\cdot ${paren(k)}\,y_n = ${L(value(factor))}\,y_n` },
          { title: `${n} skridt`, latex: t`y_{${n}} = ${L(value(y0))}\cdot\left(${L(value(factor))}\right)^{${n}} = ${L(value(yn))} ${approx(yn)}` },
          { title: 'Den eksakte løsning', latex: t`y(x) = ${solutionL}, \qquad y(1) = ${L(exact)} \approx ${(Q.toNumber(y0) * Math.exp(Q.toNumber(k))).toFixed(6).replace('.', '{,}')}` },
          { title: 'Fejlen', text: t`Forskellen er ca. $${error.toFixed(4).replace('.', '{,}')}$. Den bliver omtrent halveret, når skridtlængden halveres.` },
        ],
        skills: ['num.exact', 'num.euler'],
        mistakeExplanations: explanations(answers, NUMERICAL_MISTAKES),
      };
    }

    const steps = difficulty === 1 ? 2 : 3;
    const h = Q.rat(1, difficulty === 1 ? 2 : rng.pick([5, 10]));
    const x0 = Q.rat(rng.int(0, 1));
    const y0 = Q.rat(rng.nonZero(-2, 3));
    const a = rng.nonZero(-2, 2);
    const b = rng.nonZero(-2, 2);
    const variant = rng.pick([
      { latex: `${linear2(a, b)}`, f: (x: Q.Rational, y: Q.Rational) => Q.add(Q.mul(Q.rat(a), x), Q.mul(Q.rat(b), y)) },
      { latex: `${coefficient(Q.rat(a))}xy`, f: (x: Q.Rational, y: Q.Rational) => Q.mul(Q.rat(a), Q.mul(x, y)) },
      { latex: `${a} ${b < 0 ? '-' : '+'} ${coefficient(Q.rat(Math.abs(b)))}y`, f: (_x: Q.Rational, y: Q.Rational) => Q.add(Q.rat(a), Q.mul(Q.rat(b), y)) },
      { latex: `x^2 ${b < 0 ? '-' : '+'} ${coefficient(Q.rat(Math.abs(b)))}y`, f: (x: Q.Rational, y: Q.Rational) => Q.add(Q.mul(x, x), Q.mul(Q.rat(b), y)) },
    ]);
    const { f } = variant;
    const run = (next: (x: Q.Rational, y: Q.Rational) => Q.Rational): Q.Rational[] => {
      const ys = [y0];
      for (let k = 0; k < steps; k++) ys.push(next(Q.add(x0, Q.mul(Q.rat(k), h)), ys[k]!));
      return ys;
    };
    const ys = run((x, y) => Q.add(y, Q.mul(h, f(x, y))));
    const noStep = run((x, y) => Q.add(y, f(x, y)));
    const implicit = run((x, y) => Q.add(y, Q.mul(h, f(Q.add(x, h), y))));
    const frozen = run((_, y) => Q.add(y, Q.mul(h, f(x0, y0))));
    const xAt = (k: number): Q.Rational => Q.add(x0, Q.mul(Q.rat(k), h));
    const answers = ys.slice(1).flatMap((y, k) =>
      buildAnswers(
        [{ kind: 'number', label: `y_{${k + 1}} =`, name: `Tilnærmelsen y${k + 1}`, expected: value(y), decimals: DECIMALS }],
        [
          { id: 'eulerNoStep', expr: value(noStep[k + 1]!) },
          { id: 'eulerImplicit', expr: value(implicit[k + 1]!) },
          ...(k > 0 ? [{ id: 'eulerFrozenSlope', expr: value(frozen[k + 1]!) }] : []),
        ],
      ),
    );
    return {
      key,
      prompt: t`Brug Eulers metode med skridtlængden $h = ${L(value(h))}$ til at beregne ${answers.map((_, k) => `$y_${k + 1}$`).join(', ').replace(/, ([^,]*)$/, ' og $1')}. Skriv tallene eksakt eller med mindst ${DECIMALS} decimaler.`,
      given: t`y' = ${variant.latex},\quad y(${L(value(x0))}) = ${L(value(y0))}`,
      answers,
      hints: [
        t`$y_{n+1} = y_n + h\,f(x_n, y_n)$, hvor $f(x, y) = ${variant.latex}$.`,
        t`Hældningen i startpunktet er $f(${L(value(x0))}, ${L(value(y0))}) = ${L(value(f(x0, y0)))}$.`,
        t`Efter første skridt er $x_1 = ${L(value(xAt(1)))}$. Beregn hældningen på ny i $(x_1, y_1)$.`,
      ],
      solution: ys.slice(0, -1).map((y, k) => {
        const slope = f(xAt(k), y);
        return {
          title: t`Skridt ${k + 1}: $x_${k} = ${L(value(xAt(k)))}$`,
          text: t`Hældningen er $f(${L(value(xAt(k)))},\, ${L(value(y))}) = ${L(value(slope))}$.`,
          latex: t`y_${k + 1} = ${L(value(y))} + ${L(value(h))}\cdot ${paren(slope)} = ${L(value(ys[k + 1]!))} ${approx(ys[k + 1]!)}`,
        };
      }),
      skills: ['num.euler'],
      mistakeExplanations: explanations(answers, NUMERICAL_MISTAKES),
    };
  },
};

function coefficient(q: Q.Rational): string {
  if (Q.isOne(q)) return '';
  if (Q.isOne(Q.neg(q))) return '-';
  return L(num(q.n, q.d));
}

function linear2(a: number, b: number): string {
  const second = coefficient(Q.rat(Math.abs(b)));
  return `${coefficient(Q.rat(a))}x ${b < 0 ? '-' : '+'} ${second}y`;
}
