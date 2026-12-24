import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  idea: [
    {
      type: 'text',
      body: t`Zoom ind på grafen for en differentiabel funktion. Jo tættere på du kommer, jo mere ligner grafen en ret linje, og linjen er tangenten. Tæt på $x_0$ kan vi derfor regne med tangenten i stedet for med funktionen.`,
    },
    {
      type: 'definition',
      title: 'Lineær approksimation',
      body: t`Lad $f$ være differentiabel i $x_0$. Funktionen $T_1$ kaldes **den lineære approksimation** af $f$ i **udviklingspunktet** $x_0$. Dens graf er tangenten i $(x_0, f(x_0))$.`,
      latex: t`T_1(x) = f(x_0) + f'(x_0)\,(x - x_0)`,
    },
    {
      type: 'widget',
      widget: 'taylor',
      fn: 'sqrt(x)',
      x0: 4,
      n: 1,
      maxOrder: 1,
      view: { xMin: -0.5, xMax: 10, yMin: -0.5, yMax: 4 },
      caption: t`$f(x) = \sqrt{x}$ med tangenten i $x_0 = 4$. Flyt $x$ tættere på $x_0$, og hold øje med fejlen.`,
    },
  ],
  estimates: [
    {
      type: 'text',
      body: t`Metoden er nyttig, når $f(x_0)$ og $f'(x_0)$ er nemme at regne ud, men $f(x)$ ikke er. Vælg derfor $x_0$ tæt på $x$ og samtidig så pænt, at du kan regne i hovedet.`,
    },
    {
      type: 'example',
      title: t`Overslag over $\sqrt{4{,}1}$`,
      problem: t`Bestem en tilnærmet værdi for $\sqrt{4{,}1}$ uden lommeregner.`,
      steps: [
        { text: t`Vælg $f(x) = \sqrt{x}$ og $x_0 = 4$, fordi $\sqrt{4}$ er kendt:`, latex: t`f(4) = 2, \qquad f'(x) = \frac{1}{2\sqrt{x}}, \qquad f'(4) = \frac{1}{4}` },
        { text: 'Opstil den lineære approksimation:', latex: t`T_1(x) = 2 + \frac{1}{4}(x - 4)` },
        { text: t`Indsæt $x = 4{,}1$. Afstanden til udviklingspunktet er $0{,}1$:`, latex: t`\sqrt{4{,}1} \approx 2 + \frac{1}{4}\cdot 0{,}1 = 2{,}025` },
      ],
    },
    {
      type: 'mistake',
      title: 'Indsæt afstanden, ikke x',
      wrong: t`\sqrt{4{,}1} \approx 2 + \tfrac{1}{4}\cdot 4{,}1`,
      right: t`\sqrt{4{,}1} \approx 2 + \tfrac{1}{4}\cdot (4{,}1 - 4)`,
      explanation: t`Hældningen ganges med ændringen $x - x_0$. Et godt tjek er, at $T_1(x_0)$ skal give $f(x_0)$.`,
    },
    { type: 'exercise', generator: 'taylor-estimate', difficulty: 1, seed: 640, title: 'Prøv selv' },
  ],
  error: [
    {
      type: 'predict',
      id: 'halving',
      question: t`Fejlen i $\sqrt{4{,}2} \approx 2{,}05$ er ca. $0{,}00061$. Hvor stor er fejlen omtrent for $\sqrt{4{,}1} \approx 2{,}025$, hvor afstanden er halvt så stor?`,
      options: [
        { text: t`Ca. $0{,}00015$, en fjerdedel`, spoken: 'cirka 0,00015, en fjerdedel', correct: true },
        { text: t`Ca. $0{,}0003$, det halve`, spoken: 'cirka 0,0003, det halve', correct: false, feedback: t`Så ville fejlen være proportional med afstanden. Den aftager hurtigere.` },
        { text: 'Den samme', correct: false, feedback: t`Tættere på $x_0$ ligger tangenten tættere på grafen.` },
        { text: 'Den er nul', correct: false, feedback: t`Grafen krummer, så tangenten rammer kun præcis i $x_0$.` },
      ],
      explanation: t`Fejlen er omtrent proportional med *kvadratet* på afstanden. Halveres afstanden, bliver fejlen ca. fire gange mindre: $0{,}00061 / 4 \approx 0{,}00015$.`,
    },
    {
      type: 'text',
      body: t`Kvadratet kommer fra krumningen. Den anden afledede $f''(x_0)$ fortæller, hvor hurtigt grafen bøjer væk fra tangenten, og det første led, som tangenten mangler, er $\frac{1}{2}f''(x_0)(x - x_0)^2$. Tager vi det led med, får vi et andengradspolynomium, der følger grafen endnu bedre. Det er emnet for næste lektion.`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'For højt eller for lavt?',
      body: t`Når $f''(x_0) < 0$, ligger tangenten over grafen, og overslaget er for stort. Det gælder $\sqrt{x}$: $2{,}025$ er lidt større end $\sqrt{4{,}1}$. Når $f''(x_0) > 0$, er overslaget for lille.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'taylor-estimate', difficulty: 1, seed: 77 },
    { type: 'exercise', generator: 'taylor-estimate', difficulty: 1, seed: 1892 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'taylor-polynomials', text: 'Flere led giver en bedre tilnærmelse.' },
        { kind: 'lesson', id: 'newton-method', text: 'Newtons metode løser ligninger ved at erstatte funktionen med dens lineære approksimation igen og igen.' },
        { kind: 'lesson', id: 'derivative-concept', text: 'Tangentens ligning blev udledt her.' },
      ],
    },
  ],
};
