import type { Lesson } from '@/types/content.ts';

const t = String.raw;

export const derivativeConcept: Lesson = {
  id: 'derivative-concept',
  chapter: 'differential-calculus',
  title: 'Differentialkvotient og tangent',
  summary: 'Fra sekantens hældning til tangentens hældning: differenskvotienten, grænseværdien $h \\to 0$ og den afledte funktion.',
  estimatedMinutes: 35,
  prerequisites: [],
  objectives: [
    { id: 'dq', text: 'Beregne en differenskvotient og fortolke den som en sekants hældning.', skills: ['diff.concept'] },
    { id: 'def', text: "Forklare definitionen $f'(x_0) = \\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0)}{h}$ og bruge den på $x^2$.", skills: ['diff.concept'] },
    { id: 'tan', text: 'Opstille tangentens ligning i et punkt.', skills: ['diff.tangent', 'diff.value'] },
    { id: 'fn', text: "Aflæse sammenhængen mellem fortegnet for $f'$ og om $f$ vokser eller aftager.", skills: ['diff.concept'] },
  ],
  sections: [
    {
      id: 'secant',
      title: 'Fra sekant til tangent',
      blocks: [
        {
          type: 'text',
          body: t`Hvor stejl er grafen for en funktion i et bestemt punkt? For en ret linje er svaret hældningskoefficienten, og den er den samme overalt. En krum graf har en hældning, der ændrer sig fra punkt til punkt. Vi kan alligevel give spørgsmålet et præcist svar ved at se på rette linjer gennem to punkter på grafen og lade det ene punkt nærme sig det andet.`,
        },
        {
          type: 'predict',
          id: 'secant-limit',
          question: t`Betragt $f(x) = x^2$ og punktet $x_0 = 1$. Sekanten går gennem $(1, f(1))$ og $(1+h, f(1+h))$. Hvad sker der med sekantens hældning, når $h$ bliver mindre og mindre?`,
          options: [
            { text: t`Den nærmer sig $2$.`, spoken: 'Den nærmer sig to.', correct: true },
            { text: t`Den nærmer sig $0$, fordi både $\Delta y$ og $\Delta x$ går mod $0$.`, spoken: 'Den nærmer sig nul, fordi både delta y og delta x går mod nul.', correct: false, feedback: t`Både tæller og nævner går mod $0$, men deres forhold gør ikke. Det er netop forholdet, vi er interesserede i.` },
            { text: t`Den vokser uden grænse.`, correct: false, feedback: t`Grafen for $x^2$ har ingen lodret tangent. Prøv at gøre $h$ lille i figuren herunder.` },
            { text: t`Den er $2$ for alle værdier af $h$.`, spoken: 'Den er to for alle værdier af h.', correct: false, feedback: t`Sekanthældningen afhænger af $h$. Prøv for eksempel $h = 1$: så er hældningen $3$.` },
          ],
          explanation: t`Sekantens hældning er $\frac{(1+h)^2 - 1}{h} = \frac{2h + h^2}{h} = 2 + h$. Når $h \to 0$, går den mod $2$.`,
        },
        {
          type: 'widget',
          widget: 'difference-quotient',
          fn: 'x^2',
          x0: 1,
          h: 1,
          view: { xMin: -1.5, xMax: 3.5, yMin: -1, yMax: 10 },
          caption: t`Træk i punktet $Q$, brug skyderen for $h$ eller piletasterne. Tabellen viser differenskvotienten for faste værdier af $h$.`,
        },
      ],
    },
    {
      id: 'difference-quotient',
      title: 'Differenskvotienten',
      blocks: [
        {
          type: 'definition',
          title: 'Differenskvotient',
          body: t`Lad $f$ være defineret i $x_0$ og $x_0 + h$, hvor $h \neq 0$. Tallet nedenfor kaldes **differenskvotienten** for $f$ mellem $x_0$ og $x_0 + h$. Det er hældningen af sekanten gennem punkterne $(x_0, f(x_0))$ og $(x_0 + h, f(x_0 + h))$.`,
          latex: t`\frac{\Delta y}{\Delta x} = \frac{f(x_0 + h) - f(x_0)}{h}`,
        },
        {
          type: 'text',
          body: t`Differenskvotienten er en **gennemsnitlig** vækstrate: Hvis $f(t)$ er den tilbagelagte strækning til tiden $t$, er differenskvotienten gennemsnitsfarten i tidsrummet fra $t_0$ til $t_0 + h$. $h$ må gerne være negativ. Så ligger det andet punkt til venstre for $x_0$.`,
        },
      ],
    },
    {
      id: 'derivative',
      title: 'Differentialkvotienten',
      blocks: [
        {
          type: 'definition',
          title: 'Differentialkvotient',
          body: t`Funktionen $f$ er **differentiabel** i $x_0$, hvis differenskvotienten har en endelig grænseværdi for $h \to 0$. Grænseværdien kaldes **differentialkvotienten** og skrives $f'(x_0)$.`,
          latex: t`f'(x_0) = \lim_{h \to 0} \frac{f(x_0 + h) - f(x_0)}{h}`,
        },
        {
          type: 'derivation',
          title: t`Eksempel: $f(x) = x^2$ fra definitionen`,
          intro: t`Vi omskriver differenskvotienten, så $h$ kan forkortes væk, før vi lader $h \to 0$.`,
          lines: [
            { latex: t`\frac{f(x_0+h) - f(x_0)}{h} = \frac{(x_0+h)^2 - x_0^2}{h}`, note: 'Indsæt i differenskvotienten.' },
            { latex: t`= \frac{x_0^2 + 2x_0h + h^2 - x_0^2}{h}`, note: t`Kvadratsætningen $(a+b)^2 = a^2 + 2ab + b^2$.` },
            { latex: t`= \frac{2x_0h + h^2}{h} = 2x_0 + h`, note: t`Forkort med $h$. Det er tilladt, fordi $h \neq 0$.` },
            { latex: t`\to 2x_0 \quad \text{for } h \to 0`, note: t`Grænseværdien eksisterer, så $f'(x_0) = 2x_0$.` },
          ],
        },
        {
          type: 'mistake',
          title: 'Sæt ikke h = 0 for tidligt',
          wrong: t`\frac{(x_0+0)^2 - x_0^2}{0} = \frac{0}{0}`,
          right: t`\frac{(x_0+h)^2 - x_0^2}{h} = 2x_0 + h \to 2x_0`,
          explanation: t`Differenskvotienten er ikke defineret for $h = 0$. Man skal først omskrive udtrykket, så $h$ forsvinder fra nævneren, og derefter tage grænseværdien.`,
        },
        {
          type: 'note',
          tone: 'info',
          title: 'Notation',
          body: t`Differentialkvotienten skrives også $\frac{\mathrm{d}y}{\mathrm{d}x}$ (Leibniz' notation) eller $\frac{\mathrm{d}f}{\mathrm{d}x}(x_0)$. I fysik og mekanik bruges $\dot{x}$ for den afledte med hensyn til tiden.`,
        },
      ],
    },
    {
      id: 'tangent',
      title: 'Tangenten',
      blocks: [
        {
          type: 'text',
          body: t`Når $h \to 0$, drejer sekanterne sig ind mod en bestemt ret linje gennem $(x_0, f(x_0))$: **tangenten**. Dens hældning er $f'(x_0)$. Da tangenten går gennem punktet $(x_0, f(x_0))$, kan dens ligning skrives op med det samme.`,
        },
        {
          type: 'theorem',
          title: 'Tangentens ligning',
          body: t`Hvis $f$ er differentiabel i $x_0$, har tangenten til grafen for $f$ i punktet $(x_0, f(x_0))$ ligningen`,
          latex: t`y = f'(x_0)\,(x - x_0) + f(x_0).`,
        },
        {
          type: 'widget',
          widget: 'tangent',
          fn: 'x^3/4 - x + 1',
          x0: -0.5,
          view: { xMin: -3.5, xMax: 3.5, yMin: -2.5, yMax: 4 },
          caption: t`Flyt røringspunktet ved at trække i det, brug piletasterne eller skriv en værdi. Læg mærke til, hvor tangenten er vandret.`,
        },
        {
          type: 'example',
          title: t`Tangent til $f(x) = x^3 - 2x$ i $x_0 = 1$`,
          problem: t`Bestem en ligning for tangenten til grafen for $f(x) = x^3 - 2x$ i punktet $(1, f(1))$.`,
          steps: [
            { text: 'Funktionsværdien i røringspunktet:', latex: t`f(1) = 1^3 - 2\cdot 1 = -1` },
            { text: 'Den afledte funktion (potensreglen, se næste lektion) og hældningen:', latex: t`f'(x) = 3x^2 - 2, \qquad f'(1) = 1` },
            { text: 'Indsæt i tangentens ligning:', latex: t`y = 1\cdot(x - 1) + (-1) = x - 2` },
          ],
        },
        {
          type: 'mistake',
          title: 'Funktionsværdi og hældning er to forskellige tal',
          wrong: t`y = f(x_0)\,(x - x_0) + f'(x_0)`,
          right: t`y = f'(x_0)\,(x - x_0) + f(x_0)`,
          explanation: t`Hældningen er $f'(x_0)$. Punktet, som linjen går igennem, har andenkoordinaten $f(x_0)$. Kontrollér altid, at $x = x_0$ giver $y = f(x_0)$.`,
        },
        { type: 'exercise', generator: 'tangent-line', difficulty: 1, seed: 20261, title: 'Prøv selv' },
      ],
    },
    {
      id: 'derivative-function',
      title: 'Den afledte funktion',
      blocks: [
        {
          type: 'text',
          body: t`Udregner man $f'(x)$ i hvert punkt, hvor $f$ er differentiabel, får man en ny funktion $x \mapsto f'(x)$: **den afledte funktion**. Fra eksemplet med $x^2$ ved vi, at $f(x) = x^2$ har den afledte funktion $f'(x) = 2x$.`,
        },
        {
          type: 'widget',
          widget: 'derivative-graph',
          fn: 'x^3/4 - x + 1',
          x0: 1.5,
          view: { xMin: -3.5, xMax: 3.5, yMin: -3, yMax: 4 },
          caption: t`Øverst grafen for $f$ med tangent, nederst grafen for $f'$. Punktet på $f'$ har tangentens hældning som andenkoordinat.`,
        },
        {
          type: 'theorem',
          title: 'Monotoni',
          body: t`Lad $f$ være differentiabel på et interval $I$. Hvis $f'(x) > 0$ for alle $x \in I$, er $f$ voksende på $I$. Hvis $f'(x) < 0$ for alle $x \in I$, er $f$ aftagende på $I$. Hvis $f$ har et lokalt ekstremum i et indre punkt $x_0$, er $f'(x_0) = 0$.`,
        },
        {
          type: 'note',
          tone: 'warning',
          body: t`Det omvendte gælder ikke: $f'(x_0) = 0$ betyder ikke nødvendigvis et ekstremum. $f(x) = x^3$ har $f'(0) = 0$, men er voksende overalt.`,
        },
      ],
    },
    {
      id: 'differentiability',
      title: 'Hvornår findes differentialkvotienten?',
      blocks: [
        {
          type: 'text',
          body: t`Ikke alle funktioner er differentiable overalt. Grafen for $f(x) = |x|$ har et knæk i $0$. Differenskvotienten er $\frac{|h|}{h}$, som er $1$ for $h > 0$ og $-1$ for $h < 0$. Grænseværdien for $h \to 0$ findes derfor ikke, og $|x|$ er ikke differentiabel i $0$, selv om funktionen er kontinuert dér.`,
        },
        {
          type: 'theorem',
          title: 'Differentiabel medfører kontinuert',
          body: t`Hvis $f$ er differentiabel i $x_0$, er $f$ kontinuert i $x_0$.`,
          proofIntro: t`For $h \neq 0$ kan vi skrive tilvæksten som differenskvotient gange $h$:`,
          proof: [
            { latex: t`f(x_0 + h) - f(x_0) = \frac{f(x_0+h) - f(x_0)}{h}\cdot h` },
            { latex: t`\to f'(x_0)\cdot 0 = 0 \quad \text{for } h \to 0`, note: t`Så $f(x_0 + h) \to f(x_0)$.` },
          ],
        },
      ],
    },
    {
      id: 'practice',
      title: 'Øvelse',
      blocks: [
        {
          type: 'text',
          body: t`Opgaverne nedenfor genereres med tilfældige tal. Vælg **Ny variant** for at få en anden opgave af samme type. Mange flere opgaver findes under **Øv**.`,
        },
        { type: 'exercise', generator: 'difference-quotient', difficulty: 1, seed: 199 },
        { type: 'exercise', generator: 'derivative-value', difficulty: 1, seed: 3141 },
      ],
    },
    {
      id: 'connections',
      title: 'Sammenhænge',
      blocks: [
        {
          type: 'connections',
          items: [
            { kind: 'lesson', id: 'differentiation-rules', text: 'Regnereglerne gør det muligt at differentiere uden at gå via grænseværdien hver gang.' },
            { kind: 'chapter', id: 'taylor', text: 'Tangenten er førstegradstaylorpolynomiet. Polynomier af højere grad kan følge grafen tættere.' },
            { kind: 'chapter', id: 'ode-first-order', text: "En differentialligning sammenkæder en ukendt funktion og dens afledte, f.eks. $y' = ky$." },
            { kind: 'chapter', id: 'numerical-methods', text: 'Newtons metode finder nulpunkter ved at følge tangenter. Eulers metode følger hældninger skridt for skridt.' },
            { kind: 'formula', id: 'derivative-definition', text: 'Definitionen i formelsamlingen.' },
          ],
        },
      ],
    },
  ],
};
