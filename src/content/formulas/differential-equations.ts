import type { Formula } from '@/types/content.ts';

const t = String.raw;
const G_FIRST = 'Første orden';
const G_HOM = 'Homogene ligninger af anden orden';
const G_INHOM = 'Inhomogene ligninger';

export const firstOrderOdeFormulas: readonly Formula[] = [
  {
    id: 'ode-constant-coefficients',
    title: 'Lineær ligning med konstante koefficienter',
    group: G_FIRST,
    latex: t`y' + ay = b: \qquad y = \frac{b}{a} + C\mathrm{e}^{-ax}`,
    description: t`$\frac{b}{a}$ er den konstante løsning. For $a > 0$ nærmer alle løsninger sig den.`,
    conditions: [t`$a \neq 0$. For $a = 0$ er løsningen $y = bx + C$.`],
    example: { text: t`$y' + 2y = 6$:`, latex: t`y = 3 + C\mathrm{e}^{-2x}` },
    related: ['panzer-formula', 'newton-cooling'],
    lessons: ['ode-linear'],
    skills: ['ode1.linear'],
    keywords: ['ligevægt', 'eksponentiel vækst', 'forskudt eksponentiel'],
  },
  {
    id: 'panzer-formula',
    title: 'Panserformlen',
    group: G_FIRST,
    latex: t`y' + p(x)\,y = q(x): \qquad y = \mathrm{e}^{-P(x)}\int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x + C\,\mathrm{e}^{-P(x)}`,
    description: 'Den fuldstændige løsning til en lineær differentialligning af første orden.',
    variables: [
      { symbol: 'P', meaning: 'en stamfunktion til $p$' },
      { symbol: 'C', meaning: 'en vilkårlig reel konstant' },
    ],
    conditions: ['$p$ og $q$ er kontinuerte på intervallet.', t`Koefficienten til $y'$ skal være $1$. Divider først, hvis den ikke er det.`],
    derivation: [
      { latex: t`\left(y\,\mathrm{e}^{P(x)}\right)' = \left(y' + p(x)\,y\right)\mathrm{e}^{P(x)} = q(x)\,\mathrm{e}^{P(x)}`, note: t`Gang ligningen med $\mathrm{e}^{P(x)}$, og brug produktreglen baglæns.` },
      { latex: t`y\,\mathrm{e}^{P(x)} = \int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x + C`, note: t`Integrér, og gang til sidst med $\mathrm{e}^{-P(x)}$.` },
    ],
    example: { text: t`$y' + 2y = 4x$:`, latex: t`y = 2x - 1 + C\mathrm{e}^{-2x}` },
    related: ['ode-constant-coefficients', 'ode-structure', 'integration-by-parts'],
    lessons: ['ode-linear'],
    skills: ['ode1.linear'],
    keywords: ['lineær differentialligning', 'integrerende faktor', 'integrating factor', 'panzerformlen'],
  },
  {
    id: 'separation-of-variables',
    title: 'Separation af de variable',
    group: G_FIRST,
    latex: t`y' = g(x)\,h(y): \qquad \int\frac{1}{h(y)}\,\mathrm{d}y = \int g(x)\,\mathrm{d}x`,
    description: t`Saml $y$ på den ene side og $x$ på den anden, integrér, og isolér $y$, hvis det er muligt.`,
    conditions: [t`$h(y) \neq 0$. Nulpunkter for $h$ giver konstante løsninger, som skal undersøges for sig.`, 'Husk integrationskonstanten, før du isolerer $y$.'],
    example: { text: t`$y' = 2xy$:`, latex: t`\ln|y| = x^2 + k \;\Rightarrow\; y = C\mathrm{e}^{x^2}` },
    related: ['panzer-formula', 'antiderivative-table'],
    lessons: ['ode-introduction'],
    skills: ['ode1.separable'],
    keywords: ['separabel', 'separable'],
  },
  {
    id: 'ode-structure',
    title: 'Struktursætningen',
    group: G_FIRST,
    latex: t`y = y_p + y_h`,
    description: 'Den fuldstændige løsning til en lineær inhomogen differentialligning er én partikulær løsning plus alle løsninger til den homogene ligning. Det gælder for alle ordener.',
    variables: [
      { symbol: 'y_p', meaning: 'en vilkårlig løsning til den inhomogene ligning' },
      { symbol: 'y_h', meaning: 'den fuldstændige løsning til den homogene ligning' },
    ],
    conditions: ['Differentialligningen er lineær.'],
    related: ['panzer-formula', 'particular-solution'],
    lessons: ['ode-linear', 'ode-inhomogeneous'],
    skills: ['ode1.linear', 'ode2.inhomogeneous'],
    keywords: ['partikulær', 'homogen', 'superposition'],
  },
];

export const secondOrderOdeFormulas: readonly Formula[] = [
  {
    id: 'characteristic-equation',
    title: 'Karakterligningen',
    group: G_HOM,
    latex: t`y'' + by' + cy = 0: \qquad \lambda^2 + b\lambda + c = 0`,
    description: t`Ligningen fremkommer ved at indsætte $y = \mathrm{e}^{\lambda x}$. Diskriminanten $D = b^2 - 4c$ afgør løsningens form.`,
    conditions: ['$b$ og $c$ er reelle konstanter.'],
    related: ['homogeneous-solutions', 'complex-quadratic', 'quadratic-formula'],
    lessons: ['ode-characteristic'],
    skills: ['ode2.characteristic'],
    keywords: ['karakteristisk ligning', 'karakterpolynomium', 'characteristic equation'],
  },
  {
    id: 'homogeneous-solutions',
    title: 'De tre løsningstyper',
    group: G_HOM,
    latex: t`\begin{aligned} D > 0: &\quad y = C_1\mathrm{e}^{\lambda_1x} + C_2\mathrm{e}^{\lambda_2x} \\ D = 0: &\quad y = (C_1 + C_2x)\,\mathrm{e}^{\lambda x} \\ D < 0: &\quad y = \mathrm{e}^{\alpha x}\left(C_1\cos(\beta x) + C_2\sin(\beta x)\right) \end{aligned}`,
    description: 'Konstanterne $C_1$ og $C_2$ er vilkårlige reelle tal. To begyndelsesbetingelser bestemmer dem.',
    variables: [
      { symbol: t`\lambda`, meaning: 'rod i karakterligningen' },
      { symbol: t`\alpha \pm \beta\mathrm{i}`, meaning: 'de komplekse rødder' },
    ],
    example: { text: t`$y'' + 2y' + 5y = 0$ har $\lambda = -1 \pm 2\mathrm{i}$:`, latex: t`y = \mathrm{e}^{-x}\left(C_1\cos 2x + C_2\sin 2x\right)` },
    related: ['characteristic-equation', 'euler-formula', 'linear-system-2x2'],
    lessons: ['ode-characteristic'],
    skills: ['ode2.characteristic', 'ode2.complex', 'ode2.initial'],
    keywords: ['dobbeltrod', 'svingning', 'dæmpet', 'fuldstændig løsning'],
  },
  {
    id: 'particular-solution',
    title: 'Gæt på en partikulær løsning',
    group: G_INHOM,
    latex: t`\begin{array}{ll} q(x) & \text{gæt på } y_p \\ \hline k & A \\ kx + m & Ax + B \\ k\,\mathrm{e}^{rx} & A\,\mathrm{e}^{rx} \\ k\cos(\omega x) \text{ eller } k\sin(\omega x) & A\cos(\omega x) + B\sin(\omega x) \end{array}`,
    description: t`Indsæt gættet i $y'' + by' + cy = q(x)$, og bestem $A$ og $B$ ved at sammenligne koefficienter.`,
    conditions: [t`Løser gættet allerede den homogene ligning, ganges det med $x$, og ved dobbeltrod med $x^2$.`],
    example: { text: t`$y'' - y' - 6y = 5\mathrm{e}^{3x}$, hvor $3$ er rod:`, latex: t`y_p = x\,\mathrm{e}^{3x}` },
    related: ['ode-structure', 'homogeneous-solutions'],
    lessons: ['ode-inhomogeneous'],
    skills: ['ode2.inhomogeneous'],
    keywords: ['gættemetoden', 'inhomogen', 'resonans', 'undetermined coefficients'],
  },
];
