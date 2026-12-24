import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  reverse: [
    {
      type: 'text',
      body: t`En bil accelererer fra stilstand, så farten efter $t$ sekunder er $v(t) = 3t$ (m/s). Hvor langt er den kørt? Farten er den afledte af strækningen, så vi leder efter en funktion $s$ med $s'(t) = 3t$. Den afledte af $t^2$ er $2t$, og derfor passer $s(t) = \frac{3}{2}t^2$. Efter $6$ sekunder er bilen kørt $\frac{3}{2}\cdot 6^2 = 54$ meter.`,
    },
    {
      type: 'definition',
      title: 'Stamfunktion',
      body: t`Funktionen $F$ er en **stamfunktion** til $f$ på et interval $I$, hvis $F$ er differentiabel på $I$, og`,
      latex: t`F'(x) = f(x) \quad \text{for alle } x \in I.`,
    },
    {
      type: 'text',
      body: t`Definitionen siger ikke, hvordan du finder $F$. Til gengæld siger den, hvordan du afgør, om et forslag er rigtigt: Differentiér det, og se, om du får $f$. Det kaldes **integrationsprøven**.`,
    },
    {
      type: 'predict',
      id: 'candidate',
      question: t`En af disse funktioner er en stamfunktion til $f(x) = x\cos x$. Hvilken? Du behøver ikke at kunne finde den selv. Brug integrationsprøven.`,
      options: [
        { text: t`$x\sin x$`, spoken: 'x gange sinus x', correct: false, feedback: t`Produktreglen giver $(x\sin x)' = \sin x + x\cos x$. Leddet $\sin x$ er for meget.` },
        { text: t`$x\sin x + \cos x$`, spoken: 'x gange sinus x plus cosinus x', correct: true },
        { text: t`$\frac{1}{2}x^2\sin x$`, spoken: 'en halv x i anden gange sinus x', correct: false, feedback: t`De to faktorer er integreret hver for sig. Produktreglen giver $x\sin x + \frac{1}{2}x^2\cos x$, og det er ikke $f(x)$.` },
        { text: t`$\cos x - x\sin x$`, spoken: 'cosinus x minus x gange sinus x', correct: false, feedback: t`Det er den afledte af $f$. Her er retningen den modsatte.` },
      ],
      explanation: t`$(x\sin x + \cos x)' = \sin x + x\cos x - \sin x = x\cos x$. I lektionen om substitution og partiel integration ser du, hvordan man finder den uden at gætte.`,
    },
    {
      type: 'example',
      title: t`En stamfunktion til $\ln x$`,
      problem: t`Vis, at $F(x) = x\ln x - x$ er en stamfunktion til $f(x) = \ln x$ for $x > 0$.`,
      steps: [
        { text: t`Brug produktreglen på det første led:`, latex: t`F'(x) = 1\cdot\ln x + x\cdot\frac{1}{x} - 1` },
        { text: t`Brøken forkortes til $1$ og går ud med det sidste led:`, latex: t`F'(x) = \ln x + 1 - 1 = \ln x` },
        { text: t`$F'(x) = f(x)$ for alle $x > 0$, så $F$ er en stamfunktion til $f$.` },
      ],
    },
  ],
  constant: [
    {
      type: 'text',
      body: t`Farten $v(t) = 3t$ passer også med $s(t) = \frac{3}{2}t^2 + 20$, for konstanten forsvinder, når du differentierer. Speedometeret kan ikke vide, om bilen startede ved kilometersten $0$ eller $20$ meter længere fremme. En funktion med én stamfunktion har derfor uendelig mange. Spørgsmålet er, om der findes andre end dem, du får ved at lægge en konstant til.`,
    },
    {
      type: 'widget',
      widget: 'slope-field',
      fn: 'x^2 - 1',
      x0: 0,
      y0: 1,
      view: { xMin: -2.5, xMax: 2.5, yMin: -3, yMax: 3 },
      caption: t`Hvert linjestykke har hældningen $x^2 - 1$, og kurven er grafen for den stamfunktion, der går gennem punktet. Træk punktet op og ned. Kurven flytter med, men den ændrer ikke form, for hældningen afhænger kun af $x$.`,
    },
    {
      type: 'theorem',
      title: 'Stamfunktionerne på et interval',
      body: t`Lad $F$ være en stamfunktion til $f$ på et interval $I$. Så er samtlige stamfunktioner til $f$ på $I$ givet ved`,
      latex: t`F(x) + C, \qquad C \in \mathbb{R}.`,
      proofIntro: t`Lad $G$ være en vilkårlig stamfunktion til $f$ på $I$, og se på forskellen $G - F$.`,
      proof: [
        { latex: t`\bigl(G(x) - F(x)\bigr)' = f(x) - f(x) = 0`, note: t`Hældningen er $0$ overalt på intervallet, så $G - F$ hverken vokser eller aftager.` },
        { latex: t`G(x) - F(x) = C`, note: t`Forskellen er altså konstant, og $G(x) = F(x) + C$.` },
      ],
    },
    {
      type: 'text',
      body: t`Alle stamfunktionerne under ét kaldes det **ubestemte integral** af $f$. Funktionen $f$ under integraltegnet er **integranden**, og $\mathrm{d}x$ fortæller, hvilken variabel der integreres efter: $\int kt\,\mathrm{d}t = \frac{1}{2}kt^2 + C$, men $\int kt\,\mathrm{d}k = \frac{1}{2}k^2t + C$.`,
    },
    { type: 'math', latex: t`\int f(x)\,\mathrm{d}x = F(x) + C` },
    {
      type: 'predict',
      id: 'two-answers',
      question: t`To studerende beregner $\int 2(x + 1)\,\mathrm{d}x$. Den ene får $(x + 1)^2 + C$, og den anden får $x^2 + 2x + C$. Hvem har ret?`,
      options: [
        { text: 'Begge', correct: true },
        { text: 'Kun den første', correct: false, feedback: t`Differentiér det andet svar: $(x^2 + 2x)' = 2x + 2$. Det er også integranden.` },
        { text: 'Kun den anden', correct: false, feedback: t`Differentiér det første svar med kædereglen: $\bigl((x + 1)^2\bigr)' = 2(x + 1)$. Det er også integranden.` },
        { text: 'Ingen af dem, for svarene er forskellige', correct: false, feedback: t`Gang parentesen ud: $(x + 1)^2 = x^2 + 2x + 1$. Hvor stor er forskellen på de to svar?` },
      ],
      explanation: t`$(x + 1)^2 = x^2 + 2x + 1$, så udtrykkene afviger kun med konstanten $1$, og den er en del af $C$. Afviger dit svar fra facit, så undersøg, om forskellen er konstant, før du leder efter en fejl.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Hvorfor der står interval',
      body: t`$f(x) = \frac{1}{x}$ er ikke defineret i $0$, så definitionsmængden består af to intervaller. Konstanten kan vælges frit på hvert af dem: Både $\ln|x|$ og den funktion, der er $\ln x + 2$ for $x > 0$ og $\ln(-x) - 5$ for $x < 0$, har den afledte $\frac{1}{x}$. Forskellen på de to er konstant på hver side af $0$, men det er ikke den samme konstant.`,
    },
  ],
  rules: [
    {
      type: 'text',
      body: t`Enhver afledt funktion, du kender, giver også en stamfunktion. Læs tabellen over afledte fra højre mod venstre: $(\sin x)' = \cos x$ betyder, at $\sin x$ er en stamfunktion til $\cos x$. I tabellen er $k$, $n$ og $a$ konstanter med $a > 0$ og $a \neq 1$.`,
    },
    {
      type: 'math',
      latex: t`\def\arraystretch{1.5}\begin{array}{c|c} f(x) & \int f(x)\,\mathrm{d}x \\ \hline k & kx + C \\ x^n,\ n \neq -1 & \frac{1}{n+1}\,x^{n+1} + C \\ \frac{1}{x} & \ln|x| + C \\ \mathrm{e}^x & \mathrm{e}^x + C \\ a^x & \frac{1}{\ln a}\,a^x + C \\ \cos x & \sin x + C \\ \sin x & -\cos x + C \\ \frac{1}{\cos^2 x} & \tan x + C \\ \frac{1}{1 + x^2} & \arctan x + C \end{array}`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Fortegnet for sinus og cosinus',
      body: t`Prøv efter, hver gang du er i tvivl: $(\cos x)' = -\sin x$, så $\cos x$ er stamfunktion til $-\sin x$ og ikke til $\sin x$. Derfor er minusset i $\int \sin x\,\mathrm{d}x = -\cos x + C$ nødvendigt.`,
    },
    {
      type: 'theorem',
      title: 'Potensreglen baglæns',
      body: t`For $n \neq -1$ gælder på et interval, hvor $x^n$ er defineret:`,
      latex: t`\int x^n\,\mathrm{d}x = \frac{1}{n+1}\,x^{n+1} + C.`,
      proofIntro: t`Brug integrationsprøven:`,
      proof: [
        { latex: t`\left(\frac{1}{n+1}\,x^{n+1}\right)' = \frac{1}{n+1}\cdot(n+1)\,x^{n} = x^n`, note: t`Når du differentierer, ganger du med eksponenten og trækker $1$ fra. Baglæns lægger du først $1$ til og dividerer så med den nye eksponent.` },
      ],
    },
    {
      type: 'text',
      body: t`For $n = -1$ ville formlen dividere med $0$. Det er ikke kun formlen, der svigter: Ingen potens har den afledte $x^{-1}$, for $x^0$ er konstant og har den afledte $0$. I stedet er $(\ln x)' = \frac{1}{x}$ for $x > 0$. For $x < 0$ giver kædereglen $\bigl(\ln(-x)\bigr)' = \frac{1}{-x}\cdot(-1) = \frac{1}{x}$. De to tilfælde samles i $\ln|x|$.`,
    },
    {
      type: 'predict',
      id: 'reciprocal-square',
      question: t`Hvilken funktion er en stamfunktion til $f(x) = \frac{1}{x^2}$ for $x > 0$?`,
      options: [
        { text: t`$\ln(x^2)$`, spoken: 'den naturlige logaritme af x i anden', correct: false, feedback: t`Den afledte er $\frac{1}{x^2}\cdot 2x = \frac{2}{x}$. Logaritmen hører kun til eksponenten $-1$.` },
        { text: t`$-\frac{2}{x^3}$`, spoken: 'minus to divideret med x i tredje', correct: false, feedback: t`Det er den afledte af $f$. Her skal eksponenten vokse med $1$, ikke aftage.` },
        { text: t`$\frac{3}{x^3}$`, spoken: 'tre divideret med x i tredje', correct: false, feedback: t`Her er nævneren integreret for sig. Den afledte er $-\frac{9}{x^4}$. Skriv først brøken som en potens.` },
        { text: t`$-\frac{1}{x}$`, spoken: 'minus en divideret med x', correct: true },
      ],
      explanation: t`Skriv $\frac{1}{x^2} = x^{-2}$. Den nye eksponent er $-2 + 1 = -1$, så stamfunktionen er $\frac{1}{-1}\,x^{-1} = -\frac{1}{x}$.`,
    },
    {
      type: 'theorem',
      title: 'Sum og konstant faktor',
      body: t`Hvis $f$ og $g$ har stamfunktioner på et interval, og $k$ er en konstant, er`,
      latex: t`\int \bigl(f(x) \pm g(x)\bigr)\,\mathrm{d}x = \int f(x)\,\mathrm{d}x \pm \int g(x)\,\mathrm{d}x, \qquad \int k\,f(x)\,\mathrm{d}x = k\int f(x)\,\mathrm{d}x.`,
    },
    {
      type: 'example',
      title: 'Skriv om til potenser først',
      problem: t`Bestem $\int \left(6\sqrt{x} - \frac{4}{x^3} + \frac{3}{x}\right)\mathrm{d}x$ for $x > 0$.`,
      steps: [
        { text: t`Skriv roden og den første brøk som potenser. Lad $\frac{3}{x}$ stå, for den hører til logaritmen:`, latex: t`6x^{1/2} - 4x^{-3} + \frac{3}{x}` },
        { text: t`Integrér ledvis. De nye eksponenter er $\frac{1}{2} + 1 = \frac{3}{2}$ og $-3 + 1 = -2$:`, latex: t`6\cdot\frac{2}{3}\,x^{3/2} - 4\cdot\frac{1}{-2}\,x^{-2} + 3\ln x + C` },
        { text: t`Skriv tilbage, og brug, at $x^{3/2} = x\sqrt{x}$:`, latex: t`4x\sqrt{x} + \frac{2}{x^2} + 3\ln x + C` },
        { text: 'Integrationsprøven:', latex: t`4\cdot\frac{3}{2}\sqrt{x} - \frac{4}{x^3} + \frac{3}{x} = 6\sqrt{x} - \frac{4}{x^3} + \frac{3}{x}` },
      ],
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 1, seed: 3, title: 'Prøv selv' },
    {
      type: 'mistake',
      title: 'Der er ingen regel for et produkt',
      wrong: t`\int x\,\mathrm{e}^x\,\mathrm{d}x = \frac{1}{2}x^2\cdot\mathrm{e}^x + C`,
      right: t`\int x\,\mathrm{e}^x\,\mathrm{d}x = (x - 1)\,\mathrm{e}^x + C`,
      explanation: t`Summer kan integreres led for led, og det frister til at gøre det samme med faktorer. Men $\left(\frac{1}{2}x^2\,\mathrm{e}^x\right)' = x\,\mathrm{e}^x + \frac{1}{2}x^2\,\mathrm{e}^x$, som har et led for meget. For en brøk gælder det samme: Tæller og nævner kan ikke integreres hver for sig.`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Lav produktet om til en sum',
      body: t`Tit kan et produkt eller en brøk skrives som en sum, og så er reglerne nok: $\frac{x^2 + 1}{x} = x + \frac{1}{x}$ og $(x + 2)^2 = x^2 + 4x + 4$. Kan det ikke lade sig gøre, skal du bruge en metode fra lektionen om substitution og partiel integration.`,
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 2, seed: 12, title: 'Prøv selv' },
  ],
  linear: [
    {
      type: 'predict',
      id: 'exp-inner',
      question: t`Hvad er $\int \mathrm{e}^{3x}\,\mathrm{d}x$?`,
      options: [
        { text: t`$3\,\mathrm{e}^{3x} + C$`, spoken: 'tre gange e opløftet til tre x, plus C', correct: false, feedback: t`Du har ganget med $3$, som når man differentierer. Prøven giver $9\,\mathrm{e}^{3x}$, altså $9$ gange for meget.` },
        { text: t`$\mathrm{e}^{3x} + C$`, spoken: 'e opløftet til tre x, plus C', correct: false, feedback: t`Prøven giver $3\,\mathrm{e}^{3x}$ på grund af kædereglen. Hvad skal du gange med for at fjerne faktoren $3$ igen?` },
        { text: t`$\frac{1}{3}\,\mathrm{e}^{3x} + C$`, spoken: 'en tredjedel gange e opløftet til tre x, plus C', correct: true },
        { text: t`$\frac{1}{3x + 1}\,\mathrm{e}^{3x + 1} + C$`, spoken: 'e opløftet til tre x plus en, divideret med tre x plus en, plus C', correct: false, feedback: t`Potensreglen kræver, at det er grundtallet, der varierer. Her er det eksponenten.` },
      ],
      explanation: t`$\left(\frac{1}{3}\,\mathrm{e}^{3x}\right)' = \frac{1}{3}\cdot 3\,\mathrm{e}^{3x} = \mathrm{e}^{3x}$. Kædereglen ganger med $3$, så du dividerer med $3$ på forhånd.`,
    },
    {
      type: 'theorem',
      title: 'Lineær indre funktion',
      body: t`Lad $F$ være en stamfunktion til $f$, og lad $a \neq 0$. Så er`,
      latex: t`\int f(ax + b)\,\mathrm{d}x = \frac{1}{a}\,F(ax + b) + C.`,
      proofIntro: t`Differentiér højresiden med kædereglen. Den indre funktion $ax + b$ har den afledte $a$:`,
      proof: [
        { latex: t`\left(\frac{1}{a}\,F(ax + b)\right)' = \frac{1}{a}\cdot F'(ax + b)\cdot a = f(ax + b)`, note: t`Faktoren $\frac{1}{a}$ er valgt, så den ophæver den indre afledte.` },
      ],
    },
    {
      type: 'example',
      title: 'Tre integraler med samme regel',
      problem: t`Bestem $\int (2x + 3)^4\,\mathrm{d}x$, $\int \sin(50t)\,\mathrm{d}t$ og $\int \frac{1}{2x + 1}\,\mathrm{d}x$.`,
      steps: [
        { text: t`Den ydre funktion er $u^4$ med stamfunktionen $\frac{1}{5}u^5$, og $a = 2$:`, latex: t`\int (2x + 3)^4\,\mathrm{d}x = \frac{1}{2}\cdot\frac{1}{5}(2x + 3)^5 + C = \frac{1}{10}(2x + 3)^5 + C` },
        { text: t`En svingning med vinkelfrekvensen $50$. Den ydre funktion er $\sin u$, og $a = 50$:`, latex: t`\int \sin(50t)\,\mathrm{d}t = -\frac{1}{50}\cos(50t) + C` },
        { text: t`Den ydre funktion er $\frac{1}{u}$ med stamfunktionen $\ln|u|$, og $a = 2$:`, latex: t`\int \frac{1}{2x + 1}\,\mathrm{d}x = \frac{1}{2}\ln|2x + 1| + C` },
      ],
    },
    {
      type: 'mistake',
      title: 'Reglen gælder kun, når den indre funktion er lineær',
      wrong: t`\int \mathrm{e}^{x^2}\,\mathrm{d}x = \frac{\mathrm{e}^{x^2}}{2x} + C`,
      right: t`\left(\frac{\mathrm{e}^{x^2}}{2x}\right)' = \mathrm{e}^{x^2} - \frac{\mathrm{e}^{x^2}}{2x^2}`,
      explanation: t`Det ligner reglen: Den indre funktions afledte er $2x$, så hvorfor ikke dividere med den? Fordi $2x$ ikke er en konstant. Den skal selv differentieres i prøven, og så kommer der et ekstra led. $\mathrm{e}^{x^2}$ har faktisk ingen stamfunktion, der kan skrives med de kendte funktioner.`,
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 3, seed: 12, title: 'Prøv selv' },
  ],
  point: [
    {
      type: 'text',
      body: t`Kender du én værdi af stamfunktionen, ligger konstanten fast. Et startsted udpeger én bestemt bevægelse blandt alle dem med samme fart.`,
    },
    {
      type: 'theorem',
      title: 'Præcis én gennem hvert punkt',
      body: t`Lad $F$ være en stamfunktion til $f$ på et interval, der indeholder $x_0$. For ethvert tal $y_0$ er der præcis én stamfunktion $G$ med $G(x_0) = y_0$, nemlig`,
      latex: t`G(x) = F(x) + C, \qquad C = y_0 - F(x_0).`,
    },
    {
      type: 'example',
      title: 'En drone stiger',
      problem: t`En drone svæver $12$ meter over jorden. Fra $t = 0$ til $t = 6$ sekunder stiger den med farten $v(t) = 3t - \frac{1}{2}t^2$ (m/s). Bestem højden $h(t)$, og hvor højt den ender.`,
      steps: [
        { text: t`$h'(t) = v(t)$, så højden er en af stamfunktionerne til $v$:`, latex: t`h(t) = \frac{3}{2}t^2 - \frac{1}{6}t^3 + C` },
        { text: t`Brug starthøjden $h(0) = 12$:`, latex: t`0 - 0 + C = 12 \quad\Leftrightarrow\quad C = 12` },
        { text: t`Højden til tiden $6$ sekunder i meter:`, latex: t`h(6) = \frac{3}{2}\cdot 36 - \frac{1}{6}\cdot 216 + 12 = 54 - 36 + 12 = 30` },
      ],
    },
    {
      type: 'mistake',
      title: 'Konstanten er ikke altid startværdien',
      wrong: t`y' = 4\sin(2t),\ y(0) = 3: \quad y = -2\cos(2t) + 3`,
      right: t`-2\cos(0) + C = 3 \quad\Rightarrow\quad y = -2\cos(2t) + 5`,
      explanation: t`I droneeksemplet var $C$ lig med starthøjden, fordi de andre led er $0$ for $t = 0$. Det er de ikke her, for $\cos 0 = 1$. Indsæt altid punktet i hele udtrykket.`,
    },
    {
      type: 'text',
      body: t`Du har nu løst den enkleste slags **differentialligning**: $y' = f(x)$ med **begyndelsesbetingelsen** $y(x_0) = y_0$. Når højresiden kun afhænger af $x$, er en enkelt integration nok. I en ligning som $y' = x - y$ optræder den ukendte funktion på begge sider, og så skal der andre metoder til.`,
    },
    { type: 'exercise', generator: 'antiderivative-point', difficulty: 1, seed: 1, title: 'Prøv selv' },
  ],
  practice: [
    { type: 'exercise', generator: 'antiderivative', difficulty: 2, seed: 11 },
    { type: 'exercise', generator: 'antiderivative', difficulty: 3, seed: 4 },
    { type: 'exercise', generator: 'antiderivative-point', difficulty: 2, seed: 9 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'differentiation-rules', text: 'Alle reglerne her er regneregler for differentiation læst baglæns, og integrationsprøven kræver, at du kan bruge dem forlæns.' },
        { kind: 'lesson', id: 'definite-integral', text: 'En stamfunktion gør det muligt at beregne arealer, strækninger og middelværdier med to indsættelser.' },
        { kind: 'lesson', id: 'integration-methods', text: 'Produkter og sammensatte funktioner kræver substitution eller partiel integration.' },
        { kind: 'lesson', id: 'ode-introduction', text: t`Konstanten $C$ går igen i den fuldstændige løsning til en differentialligning, og begyndelsesbetingelsen bestemmer den på samme måde.` },
        { kind: 'formula', id: 'antiderivative-table', text: 'De kendte stamfunktioner i formelsamlingen.' },
      ],
    },
  ],
};
