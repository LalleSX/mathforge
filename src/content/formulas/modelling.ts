import type { Formula } from '@/types/content.ts';

const t = String.raw;
const G_FIRST = 'Modeller af første orden';
const G_OSC = 'Svingninger';

export const modellingFormulas: readonly Formula[] = [
  {
    id: 'newton-cooling',
    title: 'Newtons afkølingslov',
    group: G_FIRST,
    latex: t`T' = -k\,(T - T_r): \qquad T(t) = T_r + (T_0 - T_r)\,\mathrm{e}^{-kt}`,
    description: 'Varmetabet er proportionalt med forskellen til omgivelserne. Modellen dækker også opvarmning.',
    variables: [
      { symbol: 'T_r', meaning: 'omgivelsernes temperatur' },
      { symbol: 'T_0', meaning: 'temperaturen til tiden $0$' },
      { symbol: 'k', meaning: 'afkølingskonstanten, med enheden $1/\\text{tid}$' },
    ],
    conditions: ['Omgivelsernes temperatur er konstant, og genstanden har samme temperatur overalt.'],
    example: { text: t`Bestem $k$ ud fra en måling $T(t_1) = T_1$:`, latex: t`k = \frac{1}{t_1}\ln\frac{T_0 - T_r}{T_1 - T_r}` },
    related: ['ode-constant-coefficients', 'mixing-tank', 'half-life'],
    lessons: ['modelling-first-order'],
    skills: ['model.setup', 'model.interpret'],
    keywords: ['temperatur', 'afkøling', 'opvarmning', 'cooling'],
  },
  {
    id: 'mixing-tank',
    title: 'Blandingstank',
    group: G_FIRST,
    latex: t`m' = c_{\text{ind}}\,s - \frac{s}{V}\,m: \qquad m(t) = c_{\text{ind}}V + \left(m_0 - c_{\text{ind}}V\right)\mathrm{e}^{-\frac{s}{V}t}`,
    description: 'Ændringen i stofmængden er det, der løber ind, minus det, der løber ud.',
    variables: [
      { symbol: 'm', meaning: 'stofmængden i tanken' },
      { symbol: t`c_{\text{ind}}`, meaning: 'koncentrationen i indløbet' },
      { symbol: 's', meaning: 'strømningen (samme ind og ud)' },
      { symbol: 'V', meaning: 'tankens volumen' },
    ],
    conditions: ['Tanken er godt omrørt, og volumenet er konstant.'],
    related: ['ode-constant-coefficients', 'newton-cooling'],
    lessons: ['modelling-first-order'],
    skills: ['model.setup'],
    keywords: ['koncentration', 'salt', 'ind minus ud', 'compartment'],
  },
  {
    id: 'oscillator',
    title: 'Masse i fjeder',
    group: G_OSC,
    latex: t`my'' + cy' + ky = 0, \qquad \omega_0 = \sqrt{\frac{k}{m}}, \qquad T = 2\pi\sqrt{\frac{m}{k}}`,
    description: t`$\omega_0$ og $T$ er vinkelfrekvens og svingningstid for det udæmpede system ($c = 0$).`,
    variables: [
      { symbol: 'm', meaning: 'massen' },
      { symbol: 'c', meaning: 'dæmpningskonstanten' },
      { symbol: 'k', meaning: 'fjederkonstanten' },
      { symbol: 'y', meaning: 'udsvinget fra ligevægt' },
    ],
    conditions: ['Fjederkraften er proportional med udsvinget, og dæmpningen er proportional med farten.'],
    related: ['damping', 'homogeneous-solutions', 'harmonic-oscillation'],
    lessons: ['modelling-oscillation'],
    skills: ['model.oscillation'],
    keywords: ['svingning', 'fjeder', 'harmonisk oscillator', 'periode', 'frekvens'],
  },
  {
    id: 'damping',
    title: 'Dæmpningstyper',
    group: G_OSC,
    latex: t`\begin{aligned} c < 2\sqrt{mk}: &\quad \text{underdæmpet (svinger)} \\ c = 2\sqrt{mk}: &\quad \text{kritisk dæmpet} \\ c > 2\sqrt{mk}: &\quad \text{overdæmpet (svinger ikke)} \end{aligned}`,
    description: t`Grænsen svarer til diskriminanten $c^2 - 4mk = 0$ i karakterligningen.`,
    conditions: [t`$m, k > 0$ og $c \ge 0$.`],
    example: { text: t`$m = 2$ og $k = 50$:`, latex: t`c = 2\sqrt{2\cdot 50} = 20` },
    related: ['oscillator', 'characteristic-equation'],
    lessons: ['modelling-oscillation'],
    skills: ['model.oscillation'],
    keywords: ['støddæmper', 'kritisk dæmpning', 'damping'],
  },
];
