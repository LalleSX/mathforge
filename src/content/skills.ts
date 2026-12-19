import type { Skill } from '@/types/content.ts';

export const skills: readonly Skill[] = [
  {
    id: 'diff.concept',
    title: 'Differenskvotient og tangenthældning',
    description: 'Forklare differentialkvotienten som grænseværdien af sekanthældninger.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.linearity',
    title: 'Sum og konstant faktor',
    description: 'Differentiere ledvis og sætte konstante faktorer uden for.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.power',
    title: 'Potensreglen',
    description: 'Differentiere $x^n$ for reelle eksponenter, herunder rødder og brøker.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.elementary',
    title: 'Standardfunktioner',
    description: 'Kende de afledte af $\\sin$, $\\cos$, $\\tan$, $\\mathrm{e}^x$, $a^x$ og $\\ln$.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.product',
    title: 'Produktreglen',
    description: 'Differentiere et produkt af to funktioner.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.power', 'diff.elementary'],
  },
  {
    id: 'diff.quotient',
    title: 'Kvotientreglen',
    description: 'Differentiere en brøk af to funktioner.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.product'],
  },
  {
    id: 'diff.chain',
    title: 'Kædereglen',
    description: 'Differentiere sammensatte funktioner ved at identificere indre og ydre funktion.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.power', 'diff.elementary'],
  },
  {
    id: 'diff.value',
    title: 'Differentialkvotient i et punkt',
    description: "Beregne $f'(x_0)$ eksakt.",
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.tangent',
    title: 'Tangentens ligning',
    description: "Opstille $y = f'(x_0)(x - x_0) + f(x_0)$.",
    chapter: 'differential-calculus',
    prerequisites: ['diff.value'],
  },
];

export const skillById = new Map(skills.map((s) => [s.id, s]));
