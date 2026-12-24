import type { Formula } from '@/types/content.ts';

const t = String.raw;
const G_DIV = 'Division';
const G_ROOTS = 'Rødder og faktorer';

export const polynomialFormulas: readonly Formula[] = [
  {
    id: 'polynomial-division',
    title: 'Division med rest',
    group: G_DIV,
    latex: t`P(x) = Q(x)\,D(x) + R(x), \qquad \operatorname{grad} R < \operatorname{grad} D`,
    description: 'Polynomiers division følger samme mønster som hele tals. Kvotienten og resten er entydigt bestemt.',
    variables: [
      { symbol: 'Q', meaning: 'kvotienten' },
      { symbol: 'D', meaning: 'divisoren' },
      { symbol: 'R', meaning: 'resten' },
    ],
    conditions: ['$D$ er ikke nulpolynomiet. Resten kan være $0$.'],
    example: { text: '', latex: t`x^2 + 3x + 5 = (x + 2)(x + 1) + 3` },
    related: ['remainder-theorem'],
    lessons: ['polynomial-division'],
    skills: ['poly.division'],
    keywords: ['lang division', 'kvotient', 'rest', 'long division'],
  },
  {
    id: 'remainder-theorem',
    title: 'Rest og rod',
    group: G_DIV,
    latex: t`P(x) = Q(x)\,(x - r) + P(r), \qquad P(r) = 0 \;\Leftrightarrow\; (x - r) \text{ går op i } P(x)`,
    description: t`Resten ved division med $x - r$ er funktionsværdien i $r$. Derfor er $r$ en rod, netop når divisionen går op.`,
    derivation: [
      { latex: t`P(x) = Q(x)\,(x - r) + R`, note: 'Divisoren har grad 1, så resten er en konstant.' },
      { latex: t`P(r) = Q(r)\cdot 0 + R = R`, note: t`Indsæt $x = r$.` },
    ],
    related: ['polynomial-division', 'polynomial-factorisation'],
    lessons: ['polynomial-division'],
    skills: ['poly.division', 'poly.factor'],
    keywords: ['restsætningen', 'faktorsætningen', 'remainder theorem', 'factor theorem'],
  },
  {
    id: 'rational-root-candidates',
    title: 'Kandidater til heltallige rødder',
    group: G_ROOTS,
    latex: t`x^n + a_{n-1}x^{n-1} + \dots + a_1x + a_0 = 0, \quad x \in \mathbb{Z} \;\Rightarrow\; x \text{ går op i } a_0`,
    description: 'Er koefficienterne hele tal, skal en heltallig rod gå op i konstantleddet. Prøv derfor divisorerne med begge fortegn.',
    conditions: [t`Koefficienterne er hele tal, og $a_0 \neq 0$.`],
    derivation: [{ latex: t`a_0 = -x\left(x^{n-1} + a_{n-1}x^{n-2} + \dots + a_1\right)`, note: t`Parentesen er et helt tal, så $x$ går op i $a_0$.` }],
    example: { text: t`For $x^3 - 4x^2 + x + 6$ er kandidaterne $\pm1, \pm2, \pm3, \pm6$:`, latex: t`P(-1) = -1 - 4 - 1 + 6 = 0` },
    related: ['remainder-theorem'],
    lessons: ['polynomial-division'],
    skills: ['poly.factor'],
    keywords: ['gæt en rod', 'heltalsrod', 'divisor', 'rational root'],
  },
  {
    id: 'polynomial-factorisation',
    title: 'Algebraens fundamentalsætning',
    group: G_ROOTS,
    latex: t`P(z) = a_n(z - z_1)(z - z_2)\cdots(z - z_n)`,
    description: t`Et polynomium af grad $n \ge 1$ har præcis $n$ komplekse rødder, når de tælles med **multiplicitet**.`,
    variables: [
      { symbol: 'a_n', meaning: 'koefficienten til højestegradsleddet' },
      { symbol: 'z_1, \\dots, z_n', meaning: 'rødderne, eventuelt med gentagelser' },
    ],
    example: { text: '', latex: t`2z^2 + 8 = 2(z - 2\mathrm{i})(z + 2\mathrm{i})` },
    related: ['conjugate-roots', 'remainder-theorem', 'zero-product-rule'],
    lessons: ['polynomial-complex-roots'],
    skills: ['poly.roots'],
    keywords: ['faktorisering', 'multiplicitet', 'dobbeltrod', 'fundamental theorem of algebra'],
  },
  {
    id: 'conjugate-roots',
    title: 'Komplekst konjugerede rødder',
    group: G_ROOTS,
    latex: t`P(z_0) = 0 \;\Rightarrow\; P(\overline{z_0}) = 0, \qquad (z - z_0)(z - \overline{z_0}) = z^2 - 2\operatorname{Re}(z_0)\,z + |z_0|^2`,
    description: 'I et polynomium med reelle koefficienter kommer ikke-reelle rødder i konjugerede par. Hvert par giver en reel andengradsfaktor.',
    conditions: ['Alle koefficienter i $P$ er reelle.'],
    example: { text: t`Parret $1 \pm 2\mathrm{i}$ giver`, latex: t`z^2 - 2z + 5` },
    related: ['polynomial-factorisation', 'complex-quadratic'],
    lessons: ['polynomial-complex-roots'],
    skills: ['poly.roots'],
    keywords: ['konjugeret', 'rodpar', 'conjugate pair'],
  },
];
