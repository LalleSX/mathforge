import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  kinds: [
    {
      type: 'text',
      body: t`Ligningen $x^2 = 2$ har den positive løsning $\sqrt{2}$. Det er et **eksakt** svar. Skriver du $1{,}4142$, er det en **afrunding** af det eksakte tal. Ligningen $\cos x = x$ har også præcis én løsning, men den kan ikke skrives med de sædvanlige funktioner. Her må vi nøjes med en **numerisk tilnærmelse**: et tal, der er beregnet skridt for skridt til en ønsket nøjagtighed.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Skriv, hvad du mener',
      body: t`Brug $=$ om eksakte resultater og $\approx$ om afrundede og numeriske. Gem afrundingen til sidst: Regner du videre med $1{,}41$, vokser fejlen undervejs.`,
    },
    {
      type: 'text',
      body: t`Hvilken slags svar der passer, afhænger af to spørgsmål. Kan løsningen skrives med de sædvanlige funktioner? Og skal den bruges til at regne videre med eller til at måle og aflæse?`,
    },
    { type: 'exercise', generator: 'answer-kind', difficulty: 1, seed: 6, title: 'Prøv selv' },
  ],
  method: [
    {
      type: 'text',
      body: t`Vi vil løse $f(x) = 0$ og har et gæt $x_0$. Tæt på $x_0$ ligner $f$ sin tangent, og tangentens skæring med førsteaksen er nem at finde. Den bruges som næste gæt.`,
    },
    {
      type: 'derivation',
      title: 'Fra tangent til formel',
      lines: [
        { latex: t`y = f(x_0) + f'(x_0)\,(x - x_0)`, note: 'Tangentens ligning.' },
        { latex: t`0 = f(x_0) + f'(x_0)\,(x_1 - x_0)`, note: t`Skæring med førsteaksen i $x_1$.` },
        { latex: t`x_1 = x_0 - \frac{f(x_0)}{f'(x_0)}`, note: t`Isolér $x_1$. Det kræver $f'(x_0) \neq 0$.` },
      ],
    },
    {
      type: 'definition',
      title: 'Newtons metode',
      body: t`Vælg en startværdi $x_0$, og gentag, indtil to på hinanden følgende værdier stemmer overens med den ønskede nøjagtighed:`,
      latex: t`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}, \qquad n = 0, 1, 2, \dots`,
    },
    {
      type: 'widget',
      widget: 'newton',
      fn: 'x^2 - 2',
      x0: 3,
      view: { xMin: -0.5, xMax: 3.6, yMin: -3, yMax: 9 },
      caption: t`Newtons metode for $x^2 - 2 = 0$. Tag ét skridt ad gangen, og flyt startværdien.`,
    },
    {
      type: 'example',
      title: t`Løs $\cos x = x$`,
      problem: t`Bestem løsningen med seks decimaler. Brug startværdien $x_0 = 1$.`,
      steps: [
        { text: t`Saml alt på den ene side, så ligningen får formen $f(x) = 0$:`, latex: t`f(x) = \cos x - x, \qquad f'(x) = -\sin x - 1` },
        { text: 'Første skridt (husk, at vinklen er i radianer):', latex: t`x_1 = 1 - \frac{\cos 1 - 1}{-\sin 1 - 1} \approx 0{,}750364` },
        { text: 'Fortsæt på samme måde:', latex: t`x_2 \approx 0{,}739113, \qquad x_3 \approx 0{,}739085, \qquad x_4 \approx 0{,}739085` },
        { text: t`De seks første decimaler ændrer sig ikke længere, så løsningen er $x \approx 0{,}739085$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Brøken skal vende rigtigt og trækkes fra',
      wrong: t`x_1 = x_0 + \frac{f'(x_0)}{f(x_0)}`,
      right: t`x_1 = x_0 - \frac{f(x_0)}{f'(x_0)}`,
      explanation: t`Tjek med en enkel situation: Er $f(x_0) > 0$ og hældningen positiv, ligger nulpunktet til venstre for $x_0$. Så skal $x_1$ være mindre end $x_0$.`,
    },
    { type: 'exercise', generator: 'newton-method', difficulty: 1, seed: 19, title: 'Prøv selv' },
  ],
  speed: [
    {
      type: 'text',
      body: t`Tæt på en løsning med $f'(x) \neq 0$ bliver antallet af rigtige decimaler omtrent *fordoblet* i hvert skridt. Det skyldes, at fejlen i den lineære approksimation er proportional med kvadratet på afstanden: En fejl på $10^{-3}$ bliver til omtrent $10^{-6}$ og derefter $10^{-12}$.`,
    },
    {
      type: 'widget',
      widget: 'newton',
      fn: 'cos(x) - x',
      x0: 0.1,
      view: { xMin: -1, xMax: 2, yMin: -2.5, yMax: 2 },
      caption: t`Se på søjlen med $f(x_n)$. Eksponenten bliver omtrent fordoblet fra skridt til skridt.`,
    },
  ],
  failure: [
    {
      type: 'predict',
      id: 'cycle',
      question: t`Lad $f(x) = x^3 - 5x$ og $x_0 = 1$. Så er $f(1) = -4$ og $f'(1) = -2$. Hvad sker der?`,
      options: [
        { text: t`Værdierne hopper mellem $1$ og $-1$ for evigt.`, spoken: 'Værdierne hopper mellem en og minus en for evigt.', correct: true },
        { text: t`Metoden finder $\sqrt{5}$.`, spoken: 'Metoden finder kvadratroden af fem.', correct: false, feedback: t`$\sqrt{5}$ er et nulpunkt, men beregn $x_1 = 1 - \frac{-4}{-2}$.` },
        { text: t`Metoden finder $0$.`, spoken: 'Metoden finder nul.', correct: false, feedback: t`$0$ er et nulpunkt, men beregn $x_1 = 1 - \frac{-4}{-2}$.` },
      ],
      explanation: t`$x_1 = 1 - 2 = -1$. Funktionen er ulige, så næste skridt går lige så langt den anden vej: $x_2 = 1$. Metoden går i ring.`,
    },
    {
      type: 'widget',
      widget: 'newton',
      fn: 'x^3 - 5x',
      x0: 1,
      view: { xMin: -3.2, xMax: 3.2, yMin: -7, yMax: 7 },
      caption: t`Begynd i $x_0 = 1$, og tag nogle skridt. Flyt derefter startværdien en smule. Hvilket nulpunkt ender du i?`,
    },
    {
      type: 'text',
      body: t`Metoden kan også slå fejl, hvis tangenten er næsten vandret, for så ligger skæringspunktet langt væk. Tegn derfor grafen først, vælg $x_0$ tæt på det nulpunkt, du søger, og kontrollér til sidst, at $f(x_n)$ virkelig er tæt på $0$.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'newton-method', difficulty: 2, seed: 71 },
    { type: 'exercise', generator: 'newton-method', difficulty: 3, seed: 410 },
    { type: 'exercise', generator: 'answer-kind', difficulty: 2, seed: 4 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'linearisation', text: 'Hvert skridt løser den lineære approksimation i stedet for selve ligningen.' },
        { kind: 'lesson', id: 'polynomial-division', text: 'Når et polynomium ikke har en rod, du kan gætte, kan du finde den numerisk og dividere videre.' },
        { kind: 'formula', id: 'newton-iteration', text: 'Iterationsformlen i formelsamlingen.' },
      ],
    },
  ],
};
