import { add, div, mul, neg, num, pow, sub, substitute, X } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator } from '@/engine/generation/types.ts';
import { checkEquivalence } from '@/engine/validation/equivalence.ts';
import { L, MISTAKE_TEXT } from './derivative-text.ts';

const t = String.raw;

/** Practise the ratio of two increments before moving on to the limit. */
export const differenceQuotientGenerator: ExerciseGenerator = {
  id: 'difference-quotient',
  title: 'Differenskvotient',
  description: 'Bestem sekantens hældning ud fra to punkter på grafen.',
  topic: 'differential-calculus',
  skills: ['diff.concept'],
  difficulties: [1, 2, 3],
  levels: { 1: 'Hele tilvækster', 2: 'Brøker og fortegn', 3: 'Rationale funktioner' },
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const reciprocal = difficulty === 3;
    const a = num(rng.pick([1, 3, 5]));
    const b = num(rng.int(1, 4));
    const c = num(rng.nonZero(-5, 5));
    const f = reciprocal ? add(div(a, X), c) : add(mul(a, pow(X, num(2))), mul(b, X), c);

    // Keep x₀ and x₀ + h positive for the reciprocal, and use h ≠ 0, ±1.
    const x0 = num(reciprocal ? rng.int(4, 6) : rng.int(1, 3));
    const h = difficulty === 2 ? num(rng.pick([-3, -1, 1, 3]), 2) : num(reciprocal ? rng.pick([-3, -2, 2, 3]) : rng.int(2, 4));
    const x1 = simplify(add(x0, h));
    const y0 = substitute(f, 'x', x0);
    const y1 = substitute(f, 'x', x1);
    const dy = sub(y1, y0);
    const expected = div(dy, h);
    const mistakes = [
      { id: 'differenceNoDivision', expr: dy },
      { id: 'differenceReversed', expr: neg(expected) },
    ].filter((m) => checkEquivalence(expected, m.expr).result.verdict === 'different');
    const answerLabel = t`\frac{\Delta y}{\Delta x} =`;
    const answerLatex = `${answerLabel} ${L(simplify(expected))}`;
    return {
      key: { generator: 'difference-quotient', seed, difficulty },
      prompt: 'Bestem differenskvotienten eksakt for den angivne tilvækst $h$.',
      given: t`{f(x) = ${L(simplify(f))}},\allowbreak\quad{x_0 = ${L(x0)},\quad h = ${L(h)}}`,
      answerLabel,
      answerName: 'Differenskvotienten for den angivne tilvækst',
      answer: { kind: 'number', expected, exact: true, mistakes },
      answerLatex,
      hints: [
        'Du skal finde hældningen af sekanten gennem to punkter på grafen.',
        t`Brug $\frac{f(x_0+h)-f(x_0)}{h}$. Hold samme rækkefølge i tæller og nævner.`,
        `De to førstekoordinater er $${L(x0)}$ og $${L(x1)}$. Beregn funktionsværdien i hvert punkt.`,
      ],
      solution: [
        { title: 'Find den anden førstekoordinat', latex: `x_0+h = ${L(add(x0, h))} = ${L(x1)}` },
        { title: 'Beregn funktionsværdierne', latex: t`f(${L(x0)}) = ${L(simplify(y0))},\quad f(${L(x1)}) = ${L(simplify(y1))}` },
        { title: 'Beregn ændringen i funktionsværdien', latex: t`\Delta y = f(${L(x1)}) - f(${L(x0)}) = ${L(simplify(dy))}` },
        { title: 'Dividér med tilvæksten $h$', latex: t`${answerLabel} \frac{${L(simplify(dy))}}{${L(h)}} = ${L(simplify(expected))}` },
      ],
      skills: ['diff.concept'],
      mistakeExplanations: Object.fromEntries(mistakes.map((m) => [m.id, MISTAKE_TEXT[m.id]!])),
    };
  },
};
