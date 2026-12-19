import type { Lesson } from '@/types/content.ts';

const t = String.raw;

export const differentiationRules: Lesson = {
  id: 'differentiation-rules',
  chapter: 'differential-calculus',
  title: 'Regneregler for differentiation',
  summary: 'Potensreglen, standardfunktionerne og reglerne for produkt, kvotient og sammensatte funktioner.',
  estimatedMinutes: 45,
  prerequisites: ['derivative-concept'],
  objectives: [
    { id: 'lin', text: 'Differentiere summer, konstante faktorer og potenser, herunder rødder og brøker.', skills: ['diff.linearity', 'diff.power'] },
    { id: 'std', text: 'Kende de afledte af $\\mathrm{e}^x$, $\\ln x$, $\\sin x$, $\\cos x$ og $\\tan x$.', skills: ['diff.elementary'] },
    { id: 'pq', text: 'Bruge produkt- og kvotientreglen.', skills: ['diff.product', 'diff.quotient'] },
    { id: 'chain', text: 'Identificere indre og ydre funktion og bruge kædereglen.', skills: ['diff.chain'] },
  ],
  sections: [
    {
      id: 'linearity',
      title: 'Sum, konstant faktor og potenser',
      blocks: [
        {
          type: 'text',
          body: t`I forrige lektion fandt vi $f'(x)$ direkte fra definitionen. Det er besværligt for hver ny funktion. I stedet udleder man nogle få regler én gang for alle og kombinerer dem bagefter.`,
        },
        {
          type: 'theorem',
          title: 'Sum og konstant faktor',
          body: t`Hvis $f$ og $g$ er differentiable, og $k$ er en konstant, gælder`,
          latex: t`(f \pm g)' = f' \pm g', \qquad (k \cdot f)' = k\cdot f'.`,
        },
        {
          type: 'theorem',
          title: 'Potensreglen',
          body: t`For ethvert reelt tal $n$ gælder på det område, hvor $x^n$ er defineret (for ikke-heltallige $n$ kræves $x > 0$):`,
          latex: t`(x^n)' = n\,x^{n-1}.`,
          proofIntro: t`For heltallige $n \geq 1$ følger reglen af binomialformlen:`,
          proof: [
            { latex: t`\frac{(x+h)^n - x^n}{h} = \frac{n x^{n-1}h + \binom{n}{2}x^{n-2}h^2 + \dots + h^n}{h}` },
            { latex: t`= n x^{n-1} + \binom{n}{2}x^{n-2}h + \dots + h^{n-1} \to n x^{n-1}`, note: t`Alle led med $h$ forsvinder for $h \to 0$.` },
          ],
        },
        {
          type: 'example',
          title: 'Rødder og brøker er potenser',
          problem: t`Differentiér $f(x) = 3x^4 - \frac{2}{x^3} + 6\sqrt{x}$ for $x > 0$.`,
          steps: [
            { text: 'Skriv alle led som potenser:', latex: t`f(x) = 3x^4 - 2x^{-3} + 6x^{1/2}` },
            { text: 'Brug potensreglen på hvert led:', latex: t`f'(x) = 12x^3 + 6x^{-4} + 3x^{-1/2}` },
            { text: 'Skriv tilbage med brøker og rødder:', latex: t`f'(x) = 12x^3 + \frac{6}{x^4} + \frac{3}{\sqrt{x}}` },
          ],
        },
      ],
    },
    {
      id: 'standard',
      title: 'Standardfunktionerne',
      blocks: [
        {
          type: 'math',
          latex: t`\begin{array}{c|c} f(x) & f'(x) \\ \hline \mathrm{e}^x & \mathrm{e}^x \\ a^x & a^x \ln a \\ \ln x & \frac{1}{x} \\ \sin x & \cos x \\ \cos x & -\sin x \\ \tan x & 1 + \tan^2 x = \frac{1}{\cos^2 x} \end{array}`,
        },
        {
          type: 'note',
          tone: 'warning',
          title: 'Radianer',
          body: t`$(\sin x)' = \cos x$ gælder kun, når $x$ måles i radianer. I grader ville der optræde en faktor $\frac{\pi}{180}$.`,
        },
        {
          type: 'mistake',
          title: 'Potensreglen gælder ikke for eksponentialfunktioner',
          wrong: t`(\mathrm{e}^x)' = x\,\mathrm{e}^{x-1}`,
          right: t`(\mathrm{e}^x)' = \mathrm{e}^x`,
          explanation: t`I $x^n$ er eksponenten konstant, og grundtallet varierer. I $\mathrm{e}^x$ er det omvendt, og potensreglen kan ikke bruges.`,
        },
      ],
    },
    {
      id: 'product',
      title: 'Produktreglen',
      blocks: [
        {
          type: 'theorem',
          title: 'Produktreglen',
          body: t`Hvis $u$ og $v$ er differentiable, er`,
          latex: t`(u\cdot v)' = u'\cdot v + u\cdot v'.`,
          proofIntro: t`Læg $u(x)\,v(x+h)$ til og træk det fra i tælleren:`,
          proof: [
            { latex: t`\frac{u(x+h)v(x+h) - u(x)v(x)}{h} = \frac{u(x+h) - u(x)}{h}\,v(x+h) + u(x)\,\frac{v(x+h) - v(x)}{h}` },
            { latex: t`\to u'(x)\,v(x) + u(x)\,v'(x) \quad \text{for } h \to 0`, note: t`$v$ er differentiabel og dermed kontinuert, så $v(x+h) \to v(x)$.` },
          ],
        },
        {
          type: 'example',
          title: t`$f(x) = x^2\,\mathrm{e}^x$`,
          problem: t`Differentiér $f(x) = x^2\,\mathrm{e}^x$.`,
          steps: [
            { text: t`Sæt $u(x) = x^2$ og $v(x) = \mathrm{e}^x$. Så er $u'(x) = 2x$ og $v'(x) = \mathrm{e}^x$.` },
            { text: 'Produktreglen giver:', latex: t`f'(x) = 2x\,\mathrm{e}^x + x^2\,\mathrm{e}^x = x(x + 2)\,\mathrm{e}^x` },
          ],
        },
        {
          type: 'mistake',
          title: 'Den afledte af et produkt er ikke produktet af de afledte',
          wrong: t`(x^2 \sin x)' = 2x\cos x`,
          right: t`(x^2 \sin x)' = 2x\sin x + x^2\cos x`,
          explanation: t`Prøv med $u = v = x$: $(x\cdot x)' = (x^2)' = 2x$, mens $u'\cdot v' = 1$. Begge faktorer skal differentieres på skift.`,
        },
      ],
    },
    {
      id: 'quotient',
      title: 'Kvotientreglen',
      blocks: [
        {
          type: 'theorem',
          title: 'Kvotientreglen',
          body: t`Hvis $u$ og $v$ er differentiable, og $v(x) \neq 0$, er`,
          latex: t`\left(\frac{u}{v}\right)' = \frac{u'\cdot v - u\cdot v'}{v^2}.`,
        },
        {
          type: 'example',
          title: t`$f(x) = \dfrac{x}{x^2 + 1}$`,
          problem: t`Differentiér $f(x) = \frac{x}{x^2+1}$.`,
          steps: [
            { text: t`$u(x) = x$, $v(x) = x^2 + 1$, $u'(x) = 1$ og $v'(x) = 2x$.` },
            { text: 'Kvotientreglen:', latex: t`f'(x) = \frac{1\cdot(x^2+1) - x\cdot 2x}{(x^2+1)^2} = \frac{1 - x^2}{(x^2+1)^2}` },
          ],
        },
        {
          type: 'note',
          tone: 'tip',
          body: t`Er tælleren en konstant, er det ofte lettere at skrive brøken som en potens: $\frac{5}{x^2} = 5x^{-2}$ giver $-10x^{-3}$ uden kvotientreglen.`,
        },
      ],
    },
    {
      id: 'chain',
      title: 'Kædereglen',
      blocks: [
        {
          type: 'text',
          body: t`Mange funktioner er **sammensatte**: $\sin(3x + 1)$ fås ved først at beregne $g(x) = 3x + 1$ (den **indre funktion**) og derefter tage sinus af resultatet (den **ydre funktion**).`,
        },
        {
          type: 'theorem',
          title: 'Kædereglen',
          body: t`Hvis $g$ er differentiabel i $x$, og $f$ er differentiabel i $g(x)$, er`,
          latex: t`\bigl(f(g(x))\bigr)' = f'\bigl(g(x)\bigr)\cdot g'(x).`,
        },
        {
          type: 'predict',
          id: 'chain-exp',
          question: t`Hvad er $\bigl(\mathrm{e}^{3x}\bigr)'$?`,
          options: [
            { text: t`$3\,\mathrm{e}^{3x}$`, spoken: 'Tre gange e opløftet til tre x', correct: true },
            { text: t`$\mathrm{e}^{3x}$`, spoken: 'e opløftet til tre x', correct: false, feedback: t`Den ydre funktions afledte er rigtig, men den indre funktions afledte, $(3x)' = 3$, mangler.` },
            { text: t`$3x\,\mathrm{e}^{3x-1}$`, spoken: 'Tre x gange e opløftet til parentesen tre x minus én', correct: false, feedback: t`Det er potensreglen, men eksponenten er ikke konstant.` },
            { text: t`$\mathrm{e}^{3}$`, spoken: 'e i tredje', correct: false, feedback: t`Både den ydre og den indre funktion skal differentieres. Ingen af dem bliver konstant.` },
          ],
          explanation: t`Indre funktion $g(x) = 3x$ med $g'(x) = 3$. Ydre funktion $\mathrm{e}^u$ med afledt $\mathrm{e}^u$. Kædereglen giver $\mathrm{e}^{3x}\cdot 3$.`,
        },
        {
          type: 'example',
          title: 'Tre sammensatte funktioner',
          problem: t`Differentiér $\sin(3x+1)$, $\mathrm{e}^{-x^2}$ og $\sqrt{x^2+1}$.`,
          steps: [
            { text: t`Indre $3x+1$, ydre $\sin$:`, latex: t`\bigl(\sin(3x+1)\bigr)' = \cos(3x+1)\cdot 3` },
            { text: t`Indre $-x^2$, ydre $\mathrm{e}^u$:`, latex: t`\bigl(\mathrm{e}^{-x^2}\bigr)' = \mathrm{e}^{-x^2}\cdot(-2x) = -2x\,\mathrm{e}^{-x^2}` },
            { text: t`Indre $x^2 + 1$, ydre $\sqrt{u}$:`, latex: t`\bigl(\sqrt{x^2+1}\bigr)' = \frac{1}{2\sqrt{x^2+1}}\cdot 2x = \frac{x}{\sqrt{x^2+1}}` },
          ],
        },
        {
          type: 'mistake',
          title: 'Den indre funktions afledte mangler',
          wrong: t`\bigl(\sin(x^2)\bigr)' = \cos(x^2)`,
          right: t`\bigl(\sin(x^2)\bigr)' = 2x\cos(x^2)`,
          explanation: t`Den ydre funktions afledte, $\cos$, skal evalueres i den indre funktion og derefter ganges med den indre funktions afledte, $(x^2)' = 2x$.`,
        },
        { type: 'exercise', generator: 'derivative', difficulty: 4, seed: 777, title: 'Prøv selv' },
      ],
    },
    {
      id: 'strategy',
      title: 'Strategi: find den yderste struktur',
      blocks: [
        {
          type: 'text',
          body: t`Når reglerne skal kombineres, så spørg: *Hvad er den sidste regneoperation, hvis man udregner $f(x)$ for et bestemt tal?* Den bestemmer den første regel. For $f(x) = x\,\mathrm{e}^{-x}$ er den sidste operation en multiplikation, så man starter med produktreglen. Undervejs skal faktoren $\mathrm{e}^{-x}$ differentieres med kædereglen.`,
        },
        {
          type: 'example',
          title: t`$f(x) = x\,\mathrm{e}^{-x}$`,
          problem: t`Differentiér $f(x) = x\,\mathrm{e}^{-x}$, og bestem, hvor $f$ har vandret tangent.`,
          steps: [
            { text: t`Produktreglen med $u = x$ og $v = \mathrm{e}^{-x}$, hvor $v' = -\mathrm{e}^{-x}$ (kædereglen):`, latex: t`f'(x) = \mathrm{e}^{-x} - x\,\mathrm{e}^{-x} = (1 - x)\,\mathrm{e}^{-x}` },
            { text: t`Da $\mathrm{e}^{-x} > 0$ for alle $x$, er $f'(x) = 0$ netop for $x = 1$.`, latex: t`f(1) = \mathrm{e}^{-1}` },
          ],
        },
        {
          type: 'widget',
          widget: 'derivative-graph',
          fn: 'x*e^(-x)',
          x0: 0.4,
          view: { xMin: -1, xMax: 5, yMin: -1.2, yMax: 1.2 },
          caption: t`Grafen for $f(x) = x\,\mathrm{e}^{-x}$ og $f'(x) = (1-x)\,\mathrm{e}^{-x}$. Flyt punktet hen til $x = 1$.`,
        },
      ],
    },
    {
      id: 'practice',
      title: 'Øvelse',
      blocks: [
        { type: 'exercise', generator: 'derivative', difficulty: 3, seed: 4242, title: 'Produkt eller kvotient' },
        { type: 'exercise', generator: 'derivative', difficulty: 5, seed: 9001, title: 'Kombinerede regler' },
      ],
    },
    {
      id: 'connections',
      title: 'Sammenhænge',
      blocks: [
        {
          type: 'connections',
          items: [
            { kind: 'lesson', id: 'derivative-concept', text: 'Definitionen, som alle reglerne bygger på.' },
            { kind: 'chapter', id: 'integral-calculus', text: 'Kædereglen baglæns er integration ved substitution. Produktreglen baglæns er partiel integration.' },
            { kind: 'chapter', id: 'taylor', text: t`Taylorpolynomier kræver gentagen differentiation: $f''$, $f'''$, …` },
            { kind: 'formula', id: 'chain-rule', text: 'Kædereglen i formelsamlingen.' },
          ],
        },
      ],
    },
  ],
};
