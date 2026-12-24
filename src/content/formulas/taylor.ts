import type { Formula } from '@/types/content.ts';

const t = String.raw;
const G_POLY = 'Taylorpolynomier';
const G_STD = 'Standardudviklinger';
const G_ERR = 'Fejlvurdering';

export const taylorFormulas: readonly Formula[] = [
  {
    id: 'taylor-polynomial',
    title: 'Taylorpolynomium',
    group: G_POLY,
    latex: t`T_n(x) = \sum_{k=0}^{n}\frac{f^{(k)}(x_0)}{k!}(x - x_0)^k = f(x_0) + f'(x_0)(x - x_0) + \frac{f''(x_0)}{2!}(x - x_0)^2 + \dots`,
    description: t`Det polynomium af højst grad $n$, der har samme værdi og samme $n$ første afledede som $f$ i $x_0$.`,
    variables: [
      { symbol: 'x_0', meaning: 'udviklingspunktet' },
      { symbol: 'n', meaning: 'ordenen' },
    ],
    conditions: ['$f$ er $n$ gange differentiabel i $x_0$.'],
    example: { text: t`For $\ln x$ i $x_0 = 1$:`, latex: t`T_2(x) = (x - 1) - \tfrac{1}{2}(x - 1)^2` },
    related: ['linear-approximation', 'taylor-remainder', 'standard-expansions'],
    lessons: ['taylor-polynomials'],
    skills: ['taylor.polynomial'],
    keywords: ['Maclaurin', 'udvikling', 'tilnærmelse', 'approksimation', 'Taylor polynomial'],
  },
  {
    id: 'standard-expansions',
    title: 'Udviklinger i 0',
    group: G_STD,
    latex: t`\begin{aligned} \mathrm{e}^x &\approx 1 + x + \tfrac{x^2}{2!} + \tfrac{x^3}{3!} + \dots \\ \sin x &\approx x - \tfrac{x^3}{3!} + \tfrac{x^5}{5!} - \dots \\ \cos x &\approx 1 - \tfrac{x^2}{2!} + \tfrac{x^4}{4!} - \dots \\ \ln(1 + x) &\approx x - \tfrac{x^2}{2} + \tfrac{x^3}{3} - \dots \end{aligned}`,
    description: t`Afbryd efter leddet af grad $n$ for at få $T_n$. Nye udviklinger fås ofte ved at indsætte, f.eks. $-x^2$ i stedet for $x$.`,
    conditions: [t`For $\ln(1 + x)$ bliver tilnærmelsen kun bedre med flere led, når $-1 < x \le 1$.`],
    example: { text: '', latex: t`\mathrm{e}^{-x^2} \approx 1 - x^2 + \tfrac{x^4}{2}` },
    related: ['taylor-polynomial', 'euler-formula'],
    lessons: ['taylor-polynomials'],
    skills: ['taylor.polynomial'],
    keywords: ['eksponentialfunktion', 'sinus', 'cosinus', 'logaritme', 'rækkeudvikling', 'series'],
  },
  {
    id: 'taylor-remainder',
    title: 'Taylors formel med restled',
    group: G_ERR,
    latex: t`f(x) = T_n(x) + \frac{f^{(n+1)}(\xi)}{(n+1)!}(x - x_0)^{n+1}`,
    description: t`Restleddet er den nøjagtige fejl. Tallet $\xi$ ligger mellem $x_0$ og $x$, men er normalt ukendt.`,
    conditions: [t`$f$ er $n + 1$ gange differentiabel i et interval, der indeholder $x_0$ og $x$.`],
    related: ['taylor-error-bound', 'taylor-polynomial'],
    lessons: ['taylor-polynomials'],
    skills: ['taylor.remainder'],
    keywords: ['restled', 'Lagrange', 'fejl', 'remainder'],
  },
  {
    id: 'taylor-error-bound',
    title: 'Øvre grænse for fejlen',
    group: G_ERR,
    latex: t`|f(x) - T_n(x)| \le \frac{M}{(n+1)!}\,|x - x_0|^{n+1}`,
    variables: [{ symbol: 'M', meaning: t`et tal, så $|f^{(n+1)}(t)| \le M$ for alle $t$ mellem $x_0$ og $x$` }],
    description: 'Vurderingen kræver ikke, at den eksakte værdi er kendt. Den kan derfor bruges til at vælge orden, før du regner.',
    example: { text: t`$\sin 0{,}5$ med $T_4$ og $M = 1$:`, latex: t`\frac{0{,}5^5}{5!} \approx 0{,}00026` },
    related: ['taylor-remainder', 'absolute-value-distance'],
    lessons: ['taylor-polynomials', 'linearisation'],
    skills: ['taylor.remainder'],
    keywords: ['fejlvurdering', 'nøjagtighed', 'error bound'],
  },
];
