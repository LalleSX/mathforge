import type { Formula } from '@/types/content.ts';

const t = String.raw;
const G_EQ = 'Ligninger';
const G_ODE = 'Differentialligninger';

export const numericalFormulas: readonly Formula[] = [
  {
    id: 'newton-iteration',
    title: 'Newtons metode',
    group: G_EQ,
    latex: t`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}`,
    description: t`Finder et nulpunkt for $f$ numerisk. Det næste gæt er tangentens skæring med førsteaksen.`,
    conditions: [t`$f'(x_n) \neq 0$ i hvert skridt.`, 'Startværdien skal ligge tilstrækkeligt tæt på nulpunktet. Ellers kan metoden gå i ring eller finde et andet.'],
    derivation: [
      { latex: t`0 = f(x_n) + f'(x_n)(x_{n+1} - x_n)`, note: 'Tangenten skærer førsteaksen.' },
      { latex: t`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}` },
    ],
    example: { text: t`$x^2 - 2 = 0$ med $x_0 = 1$:`, latex: t`x_1 = 1{,}5, \quad x_2 \approx 1{,}41667, \quad x_3 \approx 1{,}41422` },
    related: ['linear-approximation', 'tangent-line'],
    lessons: ['newton-method'],
    skills: ['num.newton'],
    keywords: ['Newton-Raphson', 'nulpunkt', 'iteration', 'numerisk'],
  },
  {
    id: 'euler-method',
    title: 'Eulers metode',
    group: G_ODE,
    latex: t`x_{n+1} = x_n + h, \qquad y_{n+1} = y_n + h\,f(x_n, y_n)`,
    description: t`Tilnærmet løsning af $y' = f(x, y)$, $y(x_0) = y_0$. Hvert skridt følger tangenten et stykke $h$.`,
    variables: [
      { symbol: 'h', meaning: 'skridtlængden' },
      { symbol: 'y_n', meaning: 'tilnærmelse til $y(x_n)$' },
    ],
    conditions: ['Beregn hældningen på ny i hvert punkt.'],
    example: { text: t`$y' = x + y$, $y(0) = 1$, $h = 0{,}5$:`, latex: t`y_1 = 1 + 0{,}5\cdot 1 = 1{,}5, \quad y_2 = 1{,}5 + 0{,}5\cdot 2 = 2{,}5` },
    related: ['linear-approximation', 'euler-error', 'riemann-sums'],
    lessons: ['euler-method'],
    skills: ['num.euler'],
    keywords: ['skridt', 'numerisk løsning', 'step size'],
  },
  {
    id: 'euler-error',
    title: 'Fejlen i Eulers metode',
    group: G_ODE,
    latex: t`|y(x_N) - y_N| \approx K\,h`,
    description: t`Metoden har orden $1$: Halveres skridtlængden, halveres den samlede fejl omtrent. Til gengæld skal der dobbelt så mange skridt til.`,
    variables: [{ symbol: 'K', meaning: 'en konstant, der afhænger af ligningen og intervallet, men ikke af $h$' }],
    conditions: ['Gælder for små $h$ og en tilstrækkeligt pæn højreside.'],
    related: ['euler-method', 'taylor-remainder'],
    lessons: ['euler-method'],
    skills: ['num.exact'],
    keywords: ['global fejl', 'orden', 'konvergens', 'nøjagtighed'],
  },
];
