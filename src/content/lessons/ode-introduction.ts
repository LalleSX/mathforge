import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  meaning: [
    {
      type: 'text',
      body: t`Mange naturlove siger ikke, hvor stor en størrelse er, men hvor hurtigt den ændrer sig. En **differentialligning** er en ligning, hvor den ubekendte er en funktion, og hvor funktionens afledte indgår. Den er af **første orden**, når den højeste afledte er $y'$.`,
    },
    {
      type: 'definition',
      title: 'Løsning',
      body: t`En funktion $y$ er en løsning til $y' = f(x, y)$ på et interval, hvis ligningen er opfyldt for alle $x$ i intervallet, når $y(x)$ og $y'(x)$ sættes ind.`,
    },
    {
      type: 'example',
      title: 'Kontrollér en løsning',
      problem: t`Vis, at $y = x - 1 + C\mathrm{e}^{-x}$ er en løsning til $y' = x - y$ for ethvert tal $C$.`,
      steps: [
        { text: 'Venstre side er den afledte:', latex: t`y' = 1 - C\mathrm{e}^{-x}` },
        { text: t`Højre side fås ved at indsætte $y$:`, latex: t`x - y = x - (x - 1 + C\mathrm{e}^{-x}) = 1 - C\mathrm{e}^{-x}` },
        { text: t`De to sider er ens for alle $x$, så $y$ er en løsning.` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Du kan altid kontrollere dit svar',
      body: t`At *finde* en løsning kan være svært, men at *kontrollere* den er blot differentiation og indsættelse. Sådan retter MathForge også dine svar her: Alle korrekte skrivemåder bliver godkendt.`,
    },
  ],
  'slope-field': [
    {
      type: 'text',
      body: t`Ligningen $y' = f(x, y)$ fortæller, hvilken hældning en løsningskurve har, hvis den går gennem punktet $(x, y)$. Tegner man et lille linjestykke med den hældning i mange punkter, får man et **hældningsfelt**. Løsningskurverne følger linjestykkerne.`,
    },
    {
      type: 'widget',
      widget: 'slope-field',
      fn: 'x - y',
      x0: 0,
      y0: 2,
      view: { xMin: -2, xMax: 6, yMin: -3, yMax: 5 },
      caption: t`Hældningsfeltet for $y' = x - y$. Flyt punktet. Uanset hvor du starter, nærmer kurven sig linjen $y = x - 1$.`,
    },
    {
      type: 'predict',
      id: 'logistic',
      question: t`For ligningen $y' = y\,(2 - y)$ starter en løsning i $y(0) = 0{,}5$. Hvad sker der for store $x$?`,
      options: [
        { text: t`Den vokser og nærmer sig $2$.`, spoken: 'Den vokser og nærmer sig to.', correct: true },
        { text: 'Den vokser uden grænse.', correct: false, feedback: t`Se på hældningen, når $y$ kommer tæt på $2$.` },
        { text: t`Den aftager mod $0$.`, spoken: 'Den aftager mod nul.', correct: false, feedback: t`For $0 < y < 2$ er $y\,(2 - y)$ positiv, så løsningen vokser.` },
        { text: t`Den svinger omkring $2$.`, spoken: 'Den svinger omkring to.', correct: false, feedback: t`Den konstante funktion $y = 2$ er selv en løsning, og to løsningskurver kan ikke krydse hinanden her.` },
      ],
      explanation: t`Hældningen er positiv for $0 < y < 2$ og går mod $0$, når $y$ nærmer sig $2$. De konstante funktioner $y = 0$ og $y = 2$ er løsninger, og de afgrænser de andre.`,
    },
    {
      type: 'widget',
      widget: 'slope-field',
      fn: 'y*(2-y)',
      x0: 0,
      y0: 0.5,
      view: { xMin: -2, xMax: 5, yMin: -1, yMax: 3.5 },
      caption: t`Logistisk vækst. Prøv også et startpunkt over $2$ og et under $0$.`,
    },
  ],
  initial: [
    {
      type: 'text',
      body: t`Differentialligningen alene har uendelig mange løsninger. Mængden af dem alle kaldes **den fuldstændige løsning**, og den indeholder en vilkårlig konstant. En **begyndelsesbetingelse** $y(x_0) = y_0$ udpeger den kurve, der går gennem punktet $(x_0, y_0)$.`,
    },
    {
      type: 'example',
      title: 'Bestem konstanten',
      problem: t`Bestem den løsning til $y' = x - y$, der opfylder $y(0) = 2$.`,
      steps: [
        { text: 'Den fuldstændige løsning er kendt fra før:', latex: t`y = x - 1 + C\mathrm{e}^{-x}` },
        { text: t`Indsæt $x = 0$ og $y = 2$:`, latex: t`2 = 0 - 1 + C \quad\Leftrightarrow\quad C = 3` },
        { text: 'Løsningen er', latex: t`y = x - 1 + 3\mathrm{e}^{-x}` },
      ],
    },
    {
      type: 'mistake',
      title: 'Konstanten er ikke begyndelsesværdien',
      wrong: t`y(0) = 2 \;\Rightarrow\; C = 2`,
      right: t`y(0) = -1 + C = 2 \;\Rightarrow\; C = 3`,
      explanation: t`Det er kun for ligninger som $y' = ky$, at $C = y(0)$. Indsæt altid i hele løsningen.`,
    },
  ],
  separation: [
    {
      type: 'definition',
      title: 'Separabel ligning',
      body: t`En differentialligning er **separabel**, hvis højresiden er et produkt af en funktion af $x$ og en funktion af $y$.`,
      latex: t`y' = g(x)\,h(y)`,
    },
    {
      type: 'theorem',
      title: 'Separation af de variable',
      body: t`Lad $g$ og $h$ være kontinuerte, og lad $h(y) \neq 0$ i det betragtede område. Så er $y$ en løsning til $y' = g(x)\,h(y)$, netop når`,
      latex: t`\int \frac{1}{h(y)}\,\mathrm{d}y = \int g(x)\,\mathrm{d}x.`,
      proofIntro: t`Divider med $h(y)$, og integrér med hensyn til $x$. Lad $H$ være en stamfunktion til $\frac{1}{h}$.`,
      proof: [
        { latex: t`\frac{1}{h(y(x))}\,y'(x) = g(x)` },
        { latex: t`\frac{\mathrm{d}}{\mathrm{d}x}H(y(x)) = g(x)`, note: 'Venstre side er kædereglen læst baglæns.' },
        { latex: t`H(y(x)) = \int g(x)\,\mathrm{d}x` },
      ],
    },
    {
      type: 'example',
      title: 'Proportional vækst med variabel rate',
      problem: t`Løs $y' = 2x\,y$.`,
      steps: [
        { text: t`Antag, at $y \neq 0$, og separér:`, latex: t`\frac{1}{y}\,\mathrm{d}y = 2x\,\mathrm{d}x` },
        { text: 'Integrér begge sider:', latex: t`\ln|y| = x^2 + k` },
        { text: t`Isolér $y$. Tallet $\pm\mathrm{e}^{k}$ kaldes $C$:`, latex: t`|y| = \mathrm{e}^{x^2 + k} = \mathrm{e}^{k}\,\mathrm{e}^{x^2} \quad\Rightarrow\quad y = C\,\mathrm{e}^{x^2}` },
        { text: t`$y = 0$ er også en løsning. Den svarer til $C = 0$, så $C$ kan være ethvert reelt tal.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Konstanten skal med, når du integrerer',
      wrong: t`\ln|y| = x^2 \;\Rightarrow\; y = \mathrm{e}^{x^2} + C`,
      right: t`\ln|y| = x^2 + k \;\Rightarrow\; y = C\,\mathrm{e}^{x^2}`,
      explanation: t`Konstanten opstår ved integrationen og følger med gennem resten af udregningen. Lægger du den til bagefter, er resultatet ikke en løsning.`,
    },
    {
      type: 'example',
      title: 'En ikke-lineær ligning',
      problem: t`Bestem den løsning til $y' = \dfrac{x}{y}$, der opfylder $y(0) = 2$.`,
      steps: [
        { text: 'Separér, og integrér:', latex: t`y\,\mathrm{d}y = x\,\mathrm{d}x \quad\Rightarrow\quad \frac{y^2}{2} = \frac{x^2}{2} + k` },
        { text: 'Begyndelsesbetingelsen giver konstanten:', latex: t`\frac{2^2}{2} = 0 + k \quad\Rightarrow\quad k = 2` },
        { text: t`Løs med hensyn til $y$. Da $y(0) = 2 > 0$, vælges den positive rod:`, latex: t`y = \sqrt{x^2 + 4}` },
      ],
    },
    { type: 'exercise', generator: 'ode-first-order', difficulty: 2, seed: 145, title: 'Prøv selv' },
  ],
  practice: [
    { type: 'exercise', generator: 'ode-first-order', difficulty: 2, seed: 900 },
    { type: 'exercise', generator: 'ode-first-order', difficulty: 4, seed: 37 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-linear', text: t`Ligningen $y' = x - y$ er ikke separabel. Den løses med panserformlen.` },
        { kind: 'lesson', id: 'euler-method', text: 'Følg hældningsfeltet i små skridt, og du får en numerisk løsning.' },
        { kind: 'lesson', id: 'integration-methods', text: 'Separation af de variable ender med to integraler. Her kan du genopfriske, hvordan du finder dem.' },
        { kind: 'formula', id: 'separation-of-variables', text: 'Metoden i formelsamlingen.' },
      ],
    },
  ],
};
