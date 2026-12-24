import type { Expr } from '@/engine/expressions/expr.ts';
import { add, I, mul, num, pow, ratNum, sub, X } from '@/engine/expressions/expr.ts';
import * as Q from '@/engine/expressions/rational.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText } from '@/engine/generation/types.ts';
import type { Polynomial } from '@/engine/polynomials/polynomial.ts';
import { addPoly, divide, evaluatePoly, fromRoots, mulPoly, poly, polyToExpr } from '@/engine/polynomials/polynomial.ts';
import { buildAnswers, complexValue, explanations, L } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;

export const POLYNOMIAL_MISTAKES: Readonly<Record<string, RichText>> = {
  divisorSign: t`Tjek fortegnet i divisoren. $x - a$ svarer til roden $a$, og $x + a$ svarer til roden $-a$.`,
  remainderSign: t`Tjek subtraktionerne: Hele produktet skal trækkes fra, så alle dets led skifter fortegn.`,
  factorSign: t`Fortegnene er vendt om. Roden $a$ giver faktoren $x - a$.`,
  leadingForgotten: t`Koefficienten til højestegradsleddet mangler: $ax^2 + bx + c = a(x - x_1)(x - x_2)$.`,
  notConjugate: t`Tjek fortegnene. Til roden $a + b\mathrm{i}$ hører den konjugerede rod $a - b\mathrm{i}$.`,
};

const linear = (a: number): Expr => simplify(sub(X, num(a)));
const PL = (p: Polynomial): string => (p.length ? L(polyToExpr(p)) : '0');

/** Factored form a(x − r₁)(x − r₂)…, with repeated roots as powers. */
function factored(lead: number, roots: readonly number[]): Expr {
  const counts = new Map<number, number>();
  for (const r of roots) counts.set(r, (counts.get(r) ?? 0) + 1);
  const factors = [...counts].map(([r, n]) => (n === 1 ? linear(r) : pow(linear(r), num(n))));
  return lead === 1 ? mul(...factors) : mul(num(lead), ...factors);
}

function distinct(rng: Rng, n: number, min: number, max: number): number[] {
  return rng.shuffle(Array.from({ length: max - min + 1 }, (_, k) => min + k).filter((k) => k !== 0)).slice(0, n);
}

export const polynomialDivisionGenerator: ExerciseGenerator = {
  ...exerciseType('polynomial-division'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const a = rng.nonZero(-3, 3);
    const d = difficulty === 3 ? poly(1, rng.int(-2, 2), rng.nonZero(-3, 3)) : poly(1, -a);
    const q = difficulty === 1 ? poly(rng.int(1, 2), rng.nonZero(-4, 4), rng.nonZero(-5, 5)) : poly(rng.int(1, 2), rng.int(-3, 3), rng.nonZero(-4, 4));
    const r = difficulty === 3 ? poly(rng.int(-4, 4), rng.nonZero(-6, 6)) : poly(rng.pick([0, 0, 1, 2, -1, -3, 4, 5]));
    let p = addPoly(mulPoly(q, d), r);
    // Level 2 drops the x² term, the classic source of misaligned columns.
    if (difficulty === 2) p = p.map((c, k) => (k === 2 ? Q.ZERO : c));
    const result = divide(p, d);
    const wrongDivisor = difficulty === 3 ? null : divide(p, poly(1, a));
    const quotient = buildAnswers(
      [{ kind: 'expression', form: 'polynomial', label: 'q(x) =', name: 'Kvotienten q(x)', expected: polyToExpr(result.quotient) }],
      wrongDivisor ? [{ id: 'divisorSign', expr: polyToExpr(wrongDivisor.quotient) }] : [],
    );
    const remainder = buildAnswers(
      [{ kind: 'expression', form: 'polynomial', label: 'r(x) =', name: 'Resten r(x)', expected: result.remainder.length ? polyToExpr(result.remainder) : num(0) }],
      wrongDivisor
        ? [{ id: 'divisorSign', expr: wrongDivisor.remainder.length ? polyToExpr(wrongDivisor.remainder) : num(0) }]
        : [{ id: 'remainderSign', expr: result.remainder.length ? polyToExpr(result.remainder.map(Q.neg)) : num(0) }],
    );
    const answers = [...quotient, ...remainder];
    const first = result.steps[0]!;
    return {
      key: { generator: 'polynomial-division', difficulty, seed },
      prompt: t`Divider $p(x)$ med $d(x)$. Bestem kvotienten $q(x)$ og resten $r(x)$.`,
      given: t`p(x) = ${PL(p)},\allowbreak\quad d(x) = ${PL(d)}`,
      answers,
      hints: [
        t`Divider højestegradsleddet i $p(x)$ med højestegradsleddet i $d(x)$: Det giver første led i kvotienten, $${PL(first.term)}$.`,
        t`Gang $${PL(first.term)}$ med $d(x)$, og træk resultatet fra $p(x)$. Fortsæt med det, der er tilbage, til graden er mindre end divisorens.`,
        difficulty === 3 ? t`Resten har højst grad $1$.` : t`Resten er et tal, og den er lig med $p(${L(num(a))}) = ${L(ratNum(evaluatePoly(p, Q.rat(a))))}$.`,
      ],
      solution: [
        ...result.steps.map((s, k) => ({
          title: t`${k + 1}. led i kvotienten: $${PL(s.term)}$`,
          text: t`Træk $${PL(s.term)}\cdot(${PL(d)}) = ${PL(s.product)}$ fra. Tilbage er $${PL(s.remainder)}$.`,
        })),
        { title: 'Kvotient og rest', latex: t`q(x) = ${PL(result.quotient)}, \qquad r(x) = ${PL(result.remainder)}` },
        { title: 'Kontrol', latex: t`${PL(p)} = (${PL(result.quotient)})(${PL(d)})${result.remainder.length ? ` + (${PL(result.remainder)})` : ''}` },
      ],
      skills: ['poly.division'],
      mistakeExplanations: explanations(answers, POLYNOMIAL_MISTAKES),
    };
  },
};

export const polynomialFactorGenerator: ExerciseGenerator = {
  ...exerciseType('polynomial-factor'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const lead = rng.pick([1, 1, 2, 3, -1]);
    const roots = difficulty === 1 ? distinct(rng, 2, -6, 6) : difficulty === 2 ? distinct(rng, 3, -4, 4) : rng.chance(0.3) ? [...distinct(rng, 2, -3, 3)].flatMap((r, k) => (k === 0 ? [r, r] : [r])) : distinct(rng, 3, -3, 3);
    const scale = difficulty === 1 ? lead : 1;
    const p = fromRoots(roots.map((r) => Q.rat(r)), Q.rat(scale));
    const expected = factored(scale, roots);
    const answers = buildAnswers(
      [{ kind: 'expression', form: 'factored', label: 'p(x) =', name: 'p(x) som et produkt', expected }],
      [
        { id: 'factorSign', expr: factored(scale, roots.map((r) => -r)) },
        { id: 'leadingForgotten', expr: factored(1, roots) },
      ],
    );
    const known = roots[0]!;
    const rest = divide(p, poly(1, -known)).quotient;
    const others = roots.slice(1);
    const divisors = t`${`\\pm 1, \\pm ${L(ratNum(Q.isNegative(p[0]!) ? Q.neg(p[0]!) : p[0]!))}`}`;
    return {
      key: { generator: 'polynomial-factor', difficulty, seed },
      prompt: difficulty === 2 ? t`Tallet $${L(num(known))}$ er rod i $p$. Skriv $p(x)$ som et produkt af førstegradspolynomier.` : t`Skriv $p(x)$ som et produkt af førstegradspolynomier.`,
      given: `p(x) = ${PL(p)}`,
      answers,
      hints:
        difficulty === 1
          ? [t`Find rødderne $x_1$ og $x_2$. Så er $p(x) = a(x - x_1)(x - x_2)$.`, t`Koefficienten til $x^2$ er $a = ${scale}$.`, t`Den ene rod er $${L(num(known))}$.`]
          : [
              difficulty === 2 ? t`Når $${L(num(known))}$ er rod, går $${L(linear(known))}$ op i $p(x)$.` : t`En heltallig rod skal gå op i konstantleddet. Prøv små divisorer, f.eks. $${divisors}$.`,
              ...(difficulty === 3 ? [t`$p(${L(num(known))}) = 0$, så $${L(linear(known))}$ er en faktor.`] : []),
              t`Divider: $p(x) = (${L(linear(known))})(${PL(rest)})$.`,
            ],
      solution:
        difficulty === 1
          ? [
              { title: 'Find rødderne med diskriminanten', latex: t`D = ${L(ratNum(Q.sub(Q.mul(p[1] ?? Q.ZERO, p[1] ?? Q.ZERO), Q.mul(Q.rat(4), Q.mul(p[2]!, p[0]!)))))}, \qquad x_1 = ${L(num(roots[0]!))}, \quad x_2 = ${L(num(roots[1]!))}` },
              { title: 'Indsæt i faktoriseringen', text: t`Husk koefficienten $a = ${scale}$ til $x^2$.`, latex: `p(x) = ${L(expected)}` },
            ]
          : [
              { title: difficulty === 2 ? 'Brug den kendte rod' : 'Gæt en rod', text: t`$p(${L(num(known))}) = 0$, så $${L(linear(known))}$ går op i $p(x)$.` },
              { title: 'Divider', latex: t`p(x) = (${L(linear(known))})(${PL(rest)})` },
              { title: 'Faktorisér andengradspolynomiet', latex: t`${PL(rest)} = ${L(factored(1, others))}` },
              { title: 'Resultat', latex: `p(x) = ${L(expected)}` },
            ],
      skills: difficulty === 1 ? ['poly.factor'] : ['poly.factor', 'poly.division'],
      mistakeExplanations: explanations(answers, POLYNOMIAL_MISTAKES),
    };
  },
};

const complexRoot = (a: number, b: number): Expr => complexValue(add(num(a), mul(num(b), I)));

export const polynomialRootsGenerator: ExerciseGenerator = {
  ...exerciseType('polynomial-roots'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const a = rng.int(-3, 3);
    const b = rng.int(1, 3);
    const s = rng.nonZero(-3, 3);
    const quadratic = poly(1, -2 * a, a * a + b * b);
    const p = mulPoly(quadratic, poly(1, -s));
    const z = complexRoot(a, b);
    const zBar = complexRoot(a, -b);
    const roots = difficulty === 1 ? [z, zBar] : [zBar, num(s)];
    const answers = buildAnswers(
      roots.map((expected, k) => ({ kind: 'number', complex: true, exact: true, form: 'rectangular', label: `z_{${k + 2}} =`, name: `Rod ${k + 2}`, expected })),
      [
        { id: 'notConjugate', expr: complexRoot(-a, b) },
        { id: 'notConjugate', expr: complexRoot(-a, -b) },
        { id: 'divisorSign', expr: num(-s) },
      ],
    );
    const asZ = (q: Polynomial): string => PL(q).replaceAll('x', 'z');
    return {
      key: { generator: 'polynomial-roots', difficulty, seed },
      prompt: t`Polynomiet har roden $z_1 = ${difficulty === 1 ? L(num(s)) : L(z)}$. Bestem de to øvrige rødder.`,
      given: `p(z) = ${asZ(p)}`,
      answers,
      unordered: true,
      hints:
        difficulty === 1
          ? [t`Divider $p(z)$ med $${asZ(poly(1, -s))}$.`, t`Kvotienten er $${asZ(quadratic)}$. Hvilke rødder har den?`, 'Diskriminanten er negativ, så rødderne er komplekst konjugerede.']
          : ['Alle koefficienter er reelle. Hvad ved du så om rødderne?', t`Den konjugerede $\overline{z_1}$ er også rod.`, t`$(z - z_1)(z - \overline{z_1}) = ${asZ(quadratic)}$ går op i $p(z)$.`],
      solution:
        difficulty === 1
          ? [
              { title: 'Divider med faktoren fra den kendte rod', latex: t`p(z) = (${asZ(poly(1, -s))})(${asZ(quadratic)})` },
              { title: 'Løs andengradsligningen', latex: t`D = ${L(num(4 * a * a))} - ${4 * (a * a + b * b)} = ${-4 * b * b}, \qquad z = \frac{${2 * a} \pm ${2 * b}\mathrm{i}}{2}` },
              { title: 'De øvrige rødder', latex: `z_2 = ${L(z)}, \\qquad z_3 = ${L(zBar)}` },
            ]
          : [
              { title: 'Koefficienterne er reelle', text: 'Derfor optræder komplekse rødder i konjugerede par.', latex: `z_2 = \\overline{z_1} = ${L(zBar)}` },
              { title: 'Gang de to faktorer', latex: t`(z - z_1)(z - \overline{z_1}) = z^2 - 2\operatorname{Re}(z_1)\,z + |z_1|^2 = ${asZ(quadratic)}` },
              { title: 'Divider for at finde den sidste faktor', latex: t`p(z) = (${asZ(quadratic)})(${asZ(poly(1, -s))}) \quad\Rightarrow\quad z_3 = ${L(num(s))}` },
            ],
      skills: ['poly.roots', 'poly.division'],
      mistakeExplanations: explanations(answers, POLYNOMIAL_MISTAKES),
    };
  },
};
