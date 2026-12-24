import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  constant: [
    {
      type: 'text',
      body: t`En førsteordens differentialligning er **lineær**, når den kan skrives som $y' + p(x)\,y = q(x)$. Den er **homogen**, hvis $q(x) = 0$. Vi begynder med det enkleste tilfælde, hvor $p$ og $q$ er konstanter.`,
    },
    {
      type: 'predict',
      id: 'equilibrium',
      question: t`Alle løsninger til $y' + 2y = 6$ nærmer sig det samme tal, når $x \to \infty$. Hvilket?`,
      options: [
        { text: t`$3$`, spoken: 'tre', correct: true },
        { text: t`$6$`, spoken: 'seks', correct: false, feedback: t`Prøv at sætte $y = 6$ ind: Så er $y' = 6 - 12 = -6$, og løsningen aftager stadig.` },
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`For $y = 0$ er $y' = 6$, så løsningen vokser væk fra $0$.` },
        { text: 'Det afhænger af begyndelsesværdien.', correct: false, feedback: t`Begyndelsesværdien bestemmer vejen derhen, men ikke grænseværdien. Prøv i figuren.` },
      ],
      explanation: t`En konstant løsning har $y' = 0$, så $2y = 6$ og $y = 3$. Ligger løsningen over $3$, er $y'$ negativ, og ligger den under, er $y'$ positiv.`,
    },
    {
      type: 'widget',
      widget: 'slope-field',
      fn: '6 - 2y',
      x0: 0,
      y0: 0,
      view: { xMin: -0.5, xMax: 4, yMin: -1, yMax: 7 },
      caption: t`Hældningsfeltet for $y' = 6 - 2y$. Den konstante løsning $y = 3$ tiltrækker alle andre.`,
    },
    {
      type: 'theorem',
      title: 'Konstante koefficienter',
      body: t`Lad $a \neq 0$. Den fuldstændige løsning til $y' + ay = b$ er`,
      latex: t`y = \frac{b}{a} + C\mathrm{e}^{-ax}, \qquad C \in \mathbb{R}.`,
    },
    { type: 'exercise', generator: 'ode-first-order', difficulty: 1, seed: 62, title: 'Prøv selv' },
  ],
  panzer: [
    {
      type: 'text',
      body: t`Når $p$ og $q$ afhænger af $x$, kan ligningen normalt ikke separeres. Men der er et trick: Gang ligningen med en funktion, så venstresiden bliver den afledte af et produkt.`,
    },
    {
      type: 'derivation',
      title: 'Udledning af panserformlen',
      intro: t`Lad $P$ være en stamfunktion til $p$. Faktoren $\mathrm{e}^{P(x)}$ kaldes en **integrerende faktor**.`,
      lines: [
        { latex: t`y'\,\mathrm{e}^{P(x)} + p(x)\,\mathrm{e}^{P(x)}\,y = q(x)\,\mathrm{e}^{P(x)}`, note: t`Gang ligningen med $\mathrm{e}^{P(x)}$, som aldrig er $0$.` },
        { latex: t`\left(y\,\mathrm{e}^{P(x)}\right)' = q(x)\,\mathrm{e}^{P(x)}`, note: t`Produktreglen, for $\left(\mathrm{e}^{P(x)}\right)' = p(x)\,\mathrm{e}^{P(x)}$.` },
        { latex: t`y\,\mathrm{e}^{P(x)} = \int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x + C`, note: 'Integrér begge sider.' },
        { latex: t`y = \mathrm{e}^{-P(x)}\int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x + C\,\mathrm{e}^{-P(x)}`, note: t`Gang med $\mathrm{e}^{-P(x)}$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Panserformlen',
      body: t`Lad $p$ og $q$ være kontinuerte på et interval, og lad $P$ være en stamfunktion til $p$. Den fuldstændige løsning til $y' + p(x)\,y = q(x)$ er`,
      latex: t`y = \mathrm{e}^{-P(x)}\int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x + C\,\mathrm{e}^{-P(x)}, \qquad C \in \mathbb{R}.`,
    },
  ],
  example: [
    {
      type: 'example',
      title: 'Konstant koefficient, variabel højreside',
      problem: t`Løs $y' + 2y = 4x$.`,
      steps: [
        { text: 'Aflæs funktionerne, og find en stamfunktion:', latex: t`p(x) = 2, \qquad q(x) = 4x, \qquad P(x) = 2x` },
        { text: 'Beregn integralet med partiel integration:', latex: t`\int 4x\,\mathrm{e}^{2x}\,\mathrm{d}x = 2x\,\mathrm{e}^{2x} - \int 2\,\mathrm{e}^{2x}\,\mathrm{d}x = (2x - 1)\,\mathrm{e}^{2x}` },
        { text: t`Gang med $\mathrm{e}^{-2x}$, og læg leddet med $C$ til:`, latex: t`y = 2x - 1 + C\mathrm{e}^{-2x}` },
        { text: 'Kontrollér ved indsættelse:', latex: t`y' + 2y = (2 - 2C\mathrm{e}^{-2x}) + (4x - 2 + 2C\mathrm{e}^{-2x}) = 4x` },
      ],
    },
    {
      type: 'example',
      title: 'Variabel koefficient',
      problem: t`Bestem den løsning til $y' + \dfrac{2}{x}\,y = 5x^2$ for $x > 0$, der opfylder $y(1) = 3$.`,
      steps: [
        { text: t`$P(x) = 2\ln x$, så den integrerende faktor er en potens:`, latex: t`\mathrm{e}^{P(x)} = \mathrm{e}^{2\ln x} = x^2, \qquad \mathrm{e}^{-P(x)} = \frac{1}{x^2}` },
        { text: 'Beregn integralet:', latex: t`\int 5x^2\cdot x^2\,\mathrm{d}x = x^5` },
        { text: 'Den fuldstændige løsning:', latex: t`y = \frac{x^5 + C}{x^2} = x^3 + \frac{C}{x^2}` },
        { text: 'Begyndelsesbetingelsen:', latex: t`y(1) = 1 + C = 3 \quad\Rightarrow\quad C = 2, \qquad y = x^3 + \frac{2}{x^2}` },
      ],
    },
    {
      type: 'mistake',
      title: 'Konstanten skal ganges med eksponentialfunktionen',
      wrong: t`y = \mathrm{e}^{-2x}\cdot(2x - 1)\,\mathrm{e}^{2x} + C`,
      right: t`y = \mathrm{e}^{-2x}\left((2x - 1)\,\mathrm{e}^{2x} + C\right)`,
      explanation: t`$C$ hører til integralet. Den ganges med $\mathrm{e}^{-P(x)}$ ligesom resten.`,
    },
    {
      type: 'note',
      tone: 'warning',
      body: t`Skriv ligningen på formen $y' + p(x)\,y = q(x)$, før du aflæser $p$. I $y' = 3y + x$ er $p(x) = -3$, og i $2y' + 6y = x$ er $p(x) = 3$.`,
    },
    { type: 'exercise', generator: 'ode-first-order', difficulty: 3, seed: 214 },
  ],
  structure: [
    {
      type: 'text',
      body: t`Panserformlen har to led. Det første er én bestemt løsning, og det andet, $C\,\mathrm{e}^{-P(x)}$, er den fuldstændige løsning til den homogene ligning. Den opdeling gælder alle lineære differentialligninger, også af højere orden.`,
    },
    {
      type: 'theorem',
      title: 'Struktursætningen',
      body: t`Lad $y_p$ være en løsning til en inhomogen lineær differentialligning. Så er den fuldstændige løsning summen af $y_p$ og den fuldstændige løsning til den tilhørende homogene ligning.`,
      latex: t`y = y_p + y_h`,
      proofIntro: t`Lad $y$ og $y_p$ være løsninger til $y' + p(x)\,y = q(x)$, og se på forskellen $u = y - y_p$.`,
      proof: [
        { latex: t`u' + p(x)\,u = \left(y' + p(x)\,y\right) - \left(y_p' + p(x)\,y_p\right)` },
        { latex: t`= q(x) - q(x) = 0`, note: t`Så $u$ løser den homogene ligning. Omvendt giver $y_p + u$ altid en løsning.` },
      ],
    },
  ],
  strategy: [
    {
      type: 'text',
      body: t`Se på ligningen, før du regner. Rækkefølgen herunder giver som regel den korteste vej.`,
    },
    {
      type: 'derivation',
      title: 'Vælg metode',
      lines: [
        { latex: t`y' + ay = b`, note: t`Konstante koefficienter: Find den konstante løsning $\frac{b}{a}$, og læg $C\mathrm{e}^{-ax}$ til.` },
        { latex: t`y' + p(x)\,y = q(x)`, note: 'Lineær: Brug panserformlen.' },
        { latex: t`y' = g(x)\,h(y)`, note: t`Separabel: Nødvendig, når $y$ indgår ikke-lineært, f.eks. som $y^2$ eller $\frac{1}{y}$.` },
        { latex: t`y' = f(x, y)`, note: 'Ingen af delene: Brug hældningsfeltet og en numerisk metode.' },
      ],
    },
  ],
  practice: [
    { type: 'exercise', generator: 'ode-first-order', difficulty: 3, seed: 1021 },
    { type: 'exercise', generator: 'ode-first-order', difficulty: 4, seed: 5 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'modelling-first-order', text: 'Afkøling og blandingstanke er lineære ligninger med konstante koefficienter.' },
        { kind: 'lesson', id: 'ode-characteristic', text: 'Næste skridt er ligninger, hvor også den anden afledte indgår.' },
        { kind: 'formula', id: 'panzer-formula', text: 'Panserformlen i formelsamlingen.' },
      ],
    },
  ],
};
