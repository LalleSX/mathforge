import type { ExamBlueprint } from '@/engine/assessment/exam.ts';

/**
 * The mock exams. Each slot lists the exercises one question can be drawn
 * from, in the order the questions appear. A part without aids may only use
 * exercises with exact answers, and the content tests check that.
 *
 * The division into two parts is MathForge's own. It trains exact calculation
 * and the use of tools separately and does not describe a particular exam.
 */
export const exams: readonly ExamBlueprint[] = [
  {
    id: 'full',
    title: 'Hele pensum',
    description: 'Opgaver fra alle kernekapitler. Del 1 kræver, at du regner eksakt uden hjælpemidler. I del 2 må du bruge formler, graftegner og lommeregner.',
    parts: [
      {
        aids: false,
        minutes: 60,
        slots: [
          [['derivative', 4], ['derivative', 5]],
          [['tangent-line', 2], ['tangent-line', 3], ['derivative-value', 5]],
          [['complex-arithmetic', 2], ['complex-arithmetic', 3]],
          [['complex-polar', 2], ['complex-polar', 4]],
          [['complex-equations', 1], ['complex-equations', 2]],
          [['polynomial-factor', 3], ['polynomial-division', 3], ['polynomial-roots', 2]],
          [['taylor-polynomial', 2], ['taylor-polynomial', 3]],
          [['ode-first-order', 2], ['ode-first-order', 3]],
          [['ode-second-order', 1], ['ode-second-order', 2]],
        ],
      },
      {
        aids: true,
        minutes: 60,
        slots: [
          [['ode-first-order', 4]],
          [['ode-second-order', 3], ['ode-second-order', 4]],
          [['taylor-estimate', 2], ['taylor-estimate', 3]],
          [['newton-method', 2], ['newton-method', 3]],
          [['euler-method', 2], ['euler-method', 3]],
          [['answer-kind', 2], ['answer-kind', 3]],
          [['first-order-model', 1], ['first-order-model', 2], ['first-order-model', 3]],
          [['oscillator-model', 1], ['oscillator-model', 2]],
        ],
      },
    ],
  },
  {
    id: 'short',
    title: 'Kort prøve',
    description: 'Et hurtigt overblik på tværs af pensum. God at tage med jævne mellemrum og sammenligne med sidst.',
    parts: [
      {
        aids: false,
        minutes: 20,
        slots: [
          [['derivative', 3], ['derivative', 4], ['derivative', 5]],
          [['complex-arithmetic', 2], ['complex-polar', 2], ['complex-equations', 1]],
          [['polynomial-factor', 2], ['taylor-polynomial', 1], ['taylor-polynomial', 2]],
          [['ode-first-order', 1], ['ode-first-order', 2], ['ode-second-order', 1], ['ode-second-order', 2]],
        ],
      },
      {
        aids: true,
        minutes: 20,
        slots: [
          [['newton-method', 1], ['newton-method', 2], ['euler-method', 1]],
          [['taylor-estimate', 1], ['taylor-estimate', 2]],
          [['first-order-model', 1], ['first-order-model', 3], ['oscillator-model', 1]],
        ],
      },
    ],
  },
  {
    id: 'complex-polynomials',
    title: 'Komplekse tal og polynomier',
    description: 'Rektangulær og eksponentiel form, potenser, ligninger, polynomiers division og komplekse rødder.',
    parts: [
      {
        aids: false,
        minutes: 45,
        slots: [
          [['complex-arithmetic', 2], ['complex-arithmetic', 3]],
          [['complex-polar', 1], ['complex-polar', 2]],
          [['complex-polar', 4]],
          [['complex-equations', 1]],
          [['complex-equations', 2], ['complex-equations', 3]],
          [['polynomial-division', 2], ['polynomial-division', 3]],
          [['polynomial-factor', 2], ['polynomial-factor', 3]],
          [['polynomial-roots', 1], ['polynomial-roots', 2]],
        ],
      },
    ],
  },
  {
    id: 'differential-equations',
    title: 'Differentialligninger',
    description: 'Fuldstændige løsninger, begyndelsesbetingelser, inhomogene ligninger og modeller med differentialligninger.',
    parts: [
      {
        aids: false,
        minutes: 30,
        slots: [
          [['ode-first-order', 1]],
          [['ode-first-order', 2], ['ode-first-order', 3]],
          [['ode-second-order', 1]],
          [['ode-second-order', 2]],
        ],
      },
      {
        aids: true,
        minutes: 40,
        slots: [
          [['ode-first-order', 4]],
          [['ode-second-order', 3]],
          [['ode-second-order', 4]],
          [['first-order-model', 1], ['first-order-model', 2]],
          [['oscillator-model', 1], ['oscillator-model', 2]],
        ],
      },
    ],
  },
  {
    id: 'approximation',
    title: 'Taylor og numeriske metoder',
    description: 'Taylorpolynomier, fejlvurdering, Newtons metode, Eulers metode og valget mellem et eksakt og et numerisk svar.',
    parts: [
      {
        aids: false,
        minutes: 15,
        slots: [
          [['taylor-polynomial', 1], ['taylor-polynomial', 2]],
          [['taylor-polynomial', 3]],
          [['answer-kind', 1], ['answer-kind', 2]],
        ],
      },
      {
        aids: true,
        minutes: 40,
        slots: [
          [['taylor-estimate', 1], ['taylor-estimate', 2]],
          [['taylor-estimate', 3]],
          [['newton-method', 2], ['newton-method', 3]],
          [['euler-method', 1], ['euler-method', 2]],
          [['euler-method', 3]],
        ],
      },
    ],
  },
  {
    id: 'foundations',
    title: 'Forudsætninger',
    description: 'Det, kernekapitlerne bygger på: algebra, funktioner, logaritmer, trigonometri, grænseværdier og integraler. Brug den til at finde ud af, hvad du skal repetere.',
    parts: [
      {
        aids: false,
        minutes: 50,
        slots: [
          [['algebra-reduce', 2], ['algebra-reduce', 4]],
          [['equation-solving', 2], ['equation-solving', 3]],
          [['function-domain', 2], ['composite-function', 2]],
          [['logarithm-rules', 1], ['logarithm-rules', 2]],
          [['exponential-equation', 1], ['exponential-equation', 2]],
          [['trig-values', 2]],
          [['trig-equation', 1], ['trig-equation', 2]],
          [['limit-at-point', 1], ['limit-at-point', 2]],
          [['antiderivative', 2], ['antiderivative', 3]],
          [['definite-integral', 1], ['definite-integral', 2]],
        ],
      },
    ],
  },
];

export const examById = new Map(exams.map((e) => [e.id, e]));
