import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  substitution: [
    {
      type: 'text',
      body: t`Kædereglen giver $\bigl(\mathrm{e}^{x^2}\bigr)' = \mathrm{e}^{x^2}\cdot 2x$. Læst baglæns er $\int \mathrm{e}^{x^2}\cdot 2x\,\mathrm{d}x = \mathrm{e}^{x^2} + C$. Uden faktoren $2x$ kunne integralet slet ikke skrives op med de kendte funktioner. Med den er det nemt, for den er netop den indre funktions afledte. Det er mønsteret, du skal lede efter: en indre funktion med sin afledte ved siden af.`,
    },
    {
      type: 'theorem',
      title: 'Integration ved substitution',
      body: t`Lad $g$ være differentiabel med kontinuert afledt på et interval, og lad $f$ være kontinuert på et interval, der indeholder værdierne af $g$. Hvis $F$ er en stamfunktion til $f$, er`,
      latex: t`\int f\bigl(g(x)\bigr)\,g'(x)\,\mathrm{d}x = F\bigl(g(x)\bigr) + C.`,
      proofIntro: t`Differentiér højresiden med kædereglen:`,
      proof: [{ latex: t`\Bigl(F\bigl(g(x)\bigr)\Bigr)' = F'\bigl(g(x)\bigr)\cdot g'(x) = f\bigl(g(x)\bigr)\,g'(x)` }],
    },
    {
      type: 'text',
      body: t`I praksis giver du den indre funktion et navn: $t = g(x)$. Af $\frac{\mathrm{d}t}{\mathrm{d}x} = g'(x)$ får du $\mathrm{d}t = g'(x)\,\mathrm{d}x$, og så kan integralet skrives med $t$ alene. Mangler der en konstant, er det ikke et problem, for den kan sættes uden for integralet. Mangler der derimod et $x$, må du finde en anden vej, for en variabel kan ikke sættes uden for integralet.`,
    },
    {
      type: 'example',
      title: 'Nævnerens afledte i tælleren',
      problem: t`Bestem $\int \frac{x}{x^2 + 4}\,\mathrm{d}x$.`,
      steps: [
        { text: t`Den afledte af $x^2 + 4$ er $2x$, og der står et $x$ i tælleren. Vælg derfor`, latex: t`t = x^2 + 4, \qquad \mathrm{d}t = 2x\,\mathrm{d}x, \qquad x\,\mathrm{d}x = \frac{1}{2}\,\mathrm{d}t` },
        { text: t`Udskift alt, så der ikke er noget $x$ tilbage:`, latex: t`\int \frac{x}{x^2 + 4}\,\mathrm{d}x = \int \frac{1}{t}\cdot\frac{1}{2}\,\mathrm{d}t = \frac{1}{2}\ln|t| + C` },
        { text: t`Skriv tilbage til $x$. Numerisktegnet kan udelades, fordi $x^2 + 4 > 0$:`, latex: t`\frac{1}{2}\ln(x^2 + 4) + C` },
        { text: 'Integrationsprøven:', latex: t`\left(\frac{1}{2}\ln(x^2 + 4)\right)' = \frac{1}{2}\cdot\frac{1}{x^2 + 4}\cdot 2x = \frac{x}{x^2 + 4}` },
      ],
    },
    {
      type: 'predict',
      id: 'inner-derivative',
      question: t`Hvilket af integralerne kan findes med substitutionen $t = x^3 + 1$?`,
      options: [
        { text: t`$\int \frac{x}{x^3 + 1}\,\mathrm{d}x$`, spoken: 'integralet af x over x i tredje plus en', correct: false, feedback: t`Her er $\mathrm{d}t = 3x^2\,\mathrm{d}x$, men der står kun $x$. Det manglende $x$ kan ikke sættes uden for integralet.` },
        { text: t`$\int \frac{x^2}{x^3 + 1}\,\mathrm{d}x$`, spoken: 'integralet af x i anden over x i tredje plus en', correct: true },
        { text: t`$\int \frac{x^3}{x^3 + 1}\,\mathrm{d}x$`, spoken: 'integralet af x i tredje over x i tredje plus en', correct: false, feedback: t`Tælleren skal passe med den *afledte* af nævneren, $3x^2$, og ikke med nævneren selv.` },
        { text: t`$\int \frac{1}{x^3 + 1}\,\mathrm{d}x$`, spoken: 'integralet af en over x i tredje plus en', correct: false, feedback: t`Der er intet $x^2\,\mathrm{d}x$ at lave $\mathrm{d}t$ af. Den indre funktion alene er ikke nok.` },
      ],
      explanation: t`$\mathrm{d}t = 3x^2\,\mathrm{d}x$, så $x^2\,\mathrm{d}x = \frac{1}{3}\,\mathrm{d}t$, og integralet er $\frac{1}{3}\ln|x^3 + 1| + C$.`,
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 4, seed: 6, title: 'Prøv selv' },
    {
      type: 'text',
      body: t`I et bestemt integral hører grænserne til $x$. Du kan enten regne dem om til $t$-værdier og blive ved $t$, eller du kan skrive stamfunktionen tilbage til $x$ og bruge de gamle grænser. Begge veje giver $F\bigl(g(b)\bigr) - F\bigl(g(a)\bigr)$. Blander du dem, bliver resultatet forkert.`,
    },
    {
      type: 'math',
      latex: t`\int_a^b f\bigl(g(x)\bigr)\,g'(x)\,\mathrm{d}x = \int_{g(a)}^{g(b)} f(t)\,\mathrm{d}t`,
    },
    {
      type: 'mistake',
      title: 'Gamle grænser på den nye variabel',
      wrong: t`\int_0^2 \frac{x}{x^2 + 4}\,\mathrm{d}x = \int_0^2 \frac{1}{2t}\,\mathrm{d}t`,
      right: t`\int_0^2 \frac{x}{x^2 + 4}\,\mathrm{d}x = \int_4^8 \frac{1}{2t}\,\mathrm{d}t = \frac{1}{2}(\ln 8 - \ln 4) = \frac{1}{2}\ln 2`,
      explanation: t`$x = 0$ giver $t = 4$, og $x = 2$ giver $t = 8$. Tallene $0$ og $2$ er værdier af $x$ og siger intet om $t$. Skriv de nye grænser i samme øjeblik, som du skifter $\mathrm{d}x$ ud med $\mathrm{d}t$.`,
    },
    { type: 'exercise', generator: 'definite-integral', difficulty: 3, seed: 4, title: 'Prøv selv' },
  ],
  parts: [
    {
      type: 'text',
      body: t`Substitution er kædereglen baglæns. Produktreglen kan også læses baglæns. Af $(u\cdot v)' = u'\cdot v + u\cdot v'$ følger, at $u\cdot v$ er en stamfunktion til summen på højre side. Kan du integrere det ene led, kender du derfor også det andet. Metoden hedder **partiel integration**, og nogle bøger kalder den *delvis integration*.`,
    },
    {
      type: 'theorem',
      title: 'Partiel integration',
      body: t`Lad $u$ og $v$ være differentiable med kontinuerte afledede på et interval. Så er`,
      latex: t`\begin{aligned} \int u\cdot v'\,\mathrm{d}x &= u\cdot v - \int u'\cdot v\,\mathrm{d}x \\ \int_a^b u\cdot v'\,\mathrm{d}x &= \bigl[u\cdot v\bigr]_a^b - \int_a^b u'\cdot v\,\mathrm{d}x \end{aligned}`,
      proofIntro: 'Isolér det ene led i produktreglen, og integrér:',
      proof: [
        { latex: t`u\cdot v' = (u\cdot v)' - u'\cdot v` },
        { latex: t`\int u\cdot v'\,\mathrm{d}x = u\cdot v - \int u'\cdot v\,\mathrm{d}x`, note: t`$u\cdot v$ er en stamfunktion til $(u\cdot v)'$. Med grænser på alle tre led får du den anden formel.` },
      ],
    },
    {
      type: 'text',
      body: t`Formlen fjerner ikke integralet. Den bytter det ud med et andet, hvor $u$ er blevet til $u'$ og $v'$ til $v$. Hele kunsten er at vælge, så det nye er lettere.`,
    },
    {
      type: 'predict',
      id: 'choose-u',
      question: t`Du vil finde $\int x\cos x\,\mathrm{d}x$. Hvilket valg fører til et lettere integral?`,
      options: [
        { text: t`$u = x$ og $v' = \cos x$`, spoken: 'u er x, og v mærke er cosinus x', correct: true },
        { text: t`$u = \cos x$ og $v' = x$`, spoken: 'u er cosinus x, og v mærke er x', correct: false, feedback: t`Så er $u' = -\sin x$ og $v = \frac{1}{2}x^2$, og du står tilbage med $\int \frac{1}{2}x^2\sin x\,\mathrm{d}x$. Potensen er vokset.` },
        { text: 'Det er lige meget, for formlen gælder i begge tilfælde.', correct: false, feedback: t`Formlen gælder, men det ene valg giver et sværere integral end det, du begyndte med. Prøv begge.` },
        { text: t`$u = x\cos x$ og $v' = 1$`, spoken: 'u er x gange cosinus x, og v mærke er en', correct: false, feedback: t`Så skal hele produktet differentieres, og det nye integral er $\int (x\cos x - x^2\sin x)\,\mathrm{d}x$. Det første led er det, du begyndte med, og det andet er sværere.` },
      ],
      explanation: t`Med $u = x$ bliver $u' = 1$, så $x$ forsvinder. Cosinus bliver ikke sværere af at blive integreret.`,
    },
    {
      type: 'example',
      title: t`$\int x\cos x\,\mathrm{d}x$`,
      problem: t`Bestem $\int x\cos x\,\mathrm{d}x$ med partiel integration.`,
      steps: [
        { text: 'Vælg, og skriv alle fire funktioner op:', latex: t`u = x, \qquad v' = \cos x, \qquad u' = 1, \qquad v = \sin x` },
        { text: 'Indsæt i formlen:', latex: t`\int x\cos x\,\mathrm{d}x = x\sin x - \int 1\cdot\sin x\,\mathrm{d}x` },
        { text: 'Det sidste integral er kendt. Pas på de to minusser:', latex: t`x\sin x - (-\cos x) + C = x\sin x + \cos x + C` },
        { text: t`Integrationsprøven udpegede den samme funktion i lektionen om stamfunktioner.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Et minus forsvinder undervejs',
      wrong: t`\int x\sin x\,\mathrm{d}x = -x\cos x - \int \cos x\,\mathrm{d}x`,
      right: t`\begin{aligned} \int x\sin x\,\mathrm{d}x &= -x\cos x + \int \cos x\,\mathrm{d}x \\ &= -x\cos x + \sin x + C \end{aligned}`,
      explanation: t`Her er $v = -\cos x$. Formlens minus møder minusset i $v$: $-\int 1\cdot(-\cos x)\,\mathrm{d}x = +\int \cos x\,\mathrm{d}x$. Skriv $u'$ og $v$ op med fortegn, før du indsætter.`,
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 5, seed: 14, title: 'Prøv selv' },
    {
      type: 'example',
      title: 'Når der kun er én faktor',
      problem: t`Bestem $\int \ln x\,\mathrm{d}x$ for $x > 0$.`,
      steps: [
        { text: t`Logaritmen er svær at integrere, men let at differentiere. Skriv integranden som $\ln x\cdot 1$, og vælg`, latex: t`u = \ln x, \qquad v' = 1, \qquad u' = \frac{1}{x}, \qquad v = x` },
        { text: t`I det nye integral går $x$ ud:`, latex: t`\int \ln x\,\mathrm{d}x = x\ln x - \int \frac{1}{x}\cdot x\,\mathrm{d}x = x\ln x - x + C` },
      ],
    },
    {
      type: 'example',
      title: 'To gange efter hinanden',
      problem: t`Bestem $\int x^2\,\mathrm{e}^x\,\mathrm{d}x$.`,
      steps: [
        { text: t`Med $u = x^2$ og $v' = \mathrm{e}^x$ falder potensen med $1$:`, latex: t`\int x^2\,\mathrm{e}^x\,\mathrm{d}x = x^2\,\mathrm{e}^x - 2\int x\,\mathrm{e}^x\,\mathrm{d}x` },
        { text: t`Gentag med $u = x$ og $v' = \mathrm{e}^x$:`, latex: t`\int x\,\mathrm{e}^x\,\mathrm{d}x = x\,\mathrm{e}^x - \int \mathrm{e}^x\,\mathrm{d}x = (x - 1)\,\mathrm{e}^x + C` },
        { text: t`Saml det hele. Husk, at faktoren $-2$ gælder begge led:`, latex: t`x^2\,\mathrm{e}^x - 2(x - 1)\,\mathrm{e}^x + C = (x^2 - 2x + 2)\,\mathrm{e}^x + C` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Hvad skal være u?',
      body: t`Er der en logaritme eller $\arctan x$, så lad den være $u$, for den bliver til en brøk eller en potens, når den differentieres. Er der ikke det, så lad polynomiet være $u$, for det falder i grad. Lad $\mathrm{e}^{kx}$, $\sin(kx)$ og $\cos(kx)$ være $v'$, for de bliver ikke sværere af at blive integreret.`,
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 5, seed: 2, title: 'Prøv selv' },
  ],
  choice: [
    {
      type: 'text',
      body: t`Ved en eksamen står der ikke, hvilken metode du skal bruge. Stil spørgsmålene i denne rækkefølge, og stop ved det første ja.`,
    },
    {
      type: 'derivation',
      title: 'Fem spørgsmål til integranden',
      lines: [
        { latex: t`\frac{x^2 + 1}{x} = x + \frac{1}{x}`, note: 'Kan den skrives om til en sum af kendte led? Gang ud, divider igennem, og skriv rødder som potenser.' },
        { latex: t`f(ax + b)`, note: t`Er den indre funktion lineær? Divider med $a$.` },
        { latex: t`f\bigl(g(x)\bigr)\cdot g'(x)`, note: 'Står den indre funktions afledte ved siden af, bortset fra en konstant? Brug substitution.' },
        { latex: t`x^n\,\mathrm{e}^{kx},\ x^n\cos(kx),\ x^n\ln x`, note: 'Er den et produkt af to forskellige slags funktioner? Brug partiel integration.' },
        { latex: t`\mathrm{e}^{-x^2},\ \frac{\sin x}{x}`, note: 'Ingen af delene? Så findes der måske ingen stamfunktion, du kan skrive op. Regn numerisk.' },
      ],
    },
    {
      type: 'predict',
      id: 'no-antiderivative',
      question: t`Kun tre af disse fire integraler kan skrives med de kendte funktioner. Hvilket kan ikke?`,
      options: [
        { text: t`$\int x\,\mathrm{e}^{x^2}\,\mathrm{d}x$`, spoken: 'integralet af x gange e opløftet til x i anden', correct: false, feedback: t`Den indre funktion $x^2$ har den afledte $2x$, og faktoren $x$ står der. Substitution giver $\frac{1}{2}\,\mathrm{e}^{x^2} + C$.` },
        { text: t`$\int x\,\mathrm{e}^{x}\,\mathrm{d}x$`, spoken: 'integralet af x gange e opløftet til x', correct: false, feedback: t`Partiel integration med $u = x$ giver $(x - 1)\,\mathrm{e}^x + C$.` },
        { text: t`$\int x^2\,\mathrm{e}^{x^3}\,\mathrm{d}x$`, spoken: 'integralet af x i anden gange e opløftet til x i tredje', correct: false, feedback: t`Den indre funktion $x^3$ har den afledte $3x^2$. Substitution giver $\frac{1}{3}\,\mathrm{e}^{x^3} + C$.` },
        { text: t`$\int \frac{\mathrm{e}^x}{x}\,\mathrm{d}x$`, spoken: 'integralet af e opløftet til x, divideret med x', correct: true },
      ],
      explanation: t`Med $u = \frac{1}{x}$ får du $\frac{1}{x^2}$ i det nye integral, og med $u = \mathrm{e}^x$ får du $\ln x$. Det bliver kun værre, og man kan bevise, at ingen omskrivning hjælper.`,
    },
    {
      type: 'example',
      title: 'Fire integraler med en logaritme',
      problem: t`Vælg metode til $\int \frac{\ln x}{x}\,\mathrm{d}x$, $\int x\ln x\,\mathrm{d}x$, $\int \frac{1}{x\ln x}\,\mathrm{d}x$ og $\int \ln(x^3)\,\mathrm{d}x$ for $x > 1$, og beregn dem.`,
      steps: [
        { text: t`Den afledte af $\ln x$ er $\frac{1}{x}$, og den er der. Substitution med $t = \ln x$ giver $\int t\,\mathrm{d}t$:`, latex: t`\int \frac{\ln x}{x}\,\mathrm{d}x = \frac{1}{2}(\ln x)^2 + C` },
        { text: t`Her står der $x$ og ikke $\frac{1}{x}$. Partiel integration med $u = \ln x$ og $v' = x$:`, latex: t`\int x\ln x\,\mathrm{d}x = \frac{1}{2}x^2\ln x - \int \frac{1}{2}x\,\mathrm{d}x = \frac{1}{2}x^2\ln x - \frac{1}{4}x^2 + C` },
        { text: t`Igen er $\frac{1}{x}$ til stede. Substitution med $t = \ln x$ giver $\int \frac{1}{t}\,\mathrm{d}t$:`, latex: t`\int \frac{1}{x\ln x}\,\mathrm{d}x = \ln(\ln x) + C` },
        { text: t`Omskriv først: $\ln(x^3) = 3\ln x$. Resten er integralet af $\ln x$, som er kendt fra før:`, latex: t`\int \ln(x^3)\,\mathrm{d}x = 3(x\ln x - x) + C` },
      ],
    },
    { type: 'exercise', generator: 'antiderivative', difficulty: 4, seed: 2, title: 'Prøv selv' },
  ],
  ode: [
    {
      type: 'text',
      body: t`De to vigtigste løsningsmetoder for differentialligninger af første orden ender begge i et integral. Det er oftest dér, metoderne herfra kommer i brug.`,
    },
    {
      type: 'example',
      title: 'Separation, der kræver substitution',
      problem: t`Bestem den løsning til $y' = \dfrac{x\,y}{x^2 + 1}$, der opfylder $y(0) = 3$.`,
      steps: [
        { text: t`Højresiden er et produkt af en funktion af $x$ og en funktion af $y$. Separér for $y > 0$:`, latex: t`\int \frac{1}{y}\,\mathrm{d}y = \int \frac{x}{x^2 + 1}\,\mathrm{d}x` },
        { text: t`På højre side er $x$ halvdelen af nævnerens afledte, $2x$. Substitution med $t = x^2 + 1$:`, latex: t`\ln y = \frac{1}{2}\ln(x^2 + 1) + k` },
        { text: t`Isolér $y$. Her er $\mathrm{e}^{\frac{1}{2}\ln(x^2 + 1)} = \sqrt{x^2 + 1}$ og $C = \mathrm{e}^k$:`, latex: t`y = C\sqrt{x^2 + 1}` },
        { text: t`Begyndelsesbetingelsen giver $C = 3$. Kontrollér ved indsættelse:`, latex: t`y = 3\sqrt{x^2 + 1}, \qquad y' = \frac{3x}{\sqrt{x^2 + 1}} = \frac{x\cdot 3\sqrt{x^2 + 1}}{x^2 + 1} = \frac{x\,y}{x^2 + 1}` },
      ],
    },
    {
      type: 'example',
      title: 'Panserformlen med partiel integration',
      problem: t`Bestem den fuldstændige løsning til $y' + \dfrac{1}{x}\,y = \mathrm{e}^x$ for $x > 0$.`,
      steps: [
        { text: t`Her er $p(x) = \frac{1}{x}$ og $q(x) = \mathrm{e}^x$. Det første integral er en kendt stamfunktion:`, latex: t`P(x) = \ln x, \qquad \mathrm{e}^{P(x)} = x, \qquad \mathrm{e}^{-P(x)} = \frac{1}{x}` },
        { text: t`Det andet integral er et produkt af en potens og en eksponentialfunktion. Partiel integration med $u = x$:`, latex: t`\int q(x)\,\mathrm{e}^{P(x)}\,\mathrm{d}x = \int x\,\mathrm{e}^x\,\mathrm{d}x = (x - 1)\,\mathrm{e}^x` },
        { text: t`Gang med $\mathrm{e}^{-P(x)}$, og læg leddet med $C$ til:`, latex: t`y = \frac{(x - 1)\,\mathrm{e}^x + C}{x}` },
        { text: t`Kontrol: Gang ligningen med $x$. Så står der $x\,y' + y = (x\,y)'$ på venstre side og $x\,\mathrm{e}^x$ på højre. Her er $x\,y = (x - 1)\,\mathrm{e}^x + C$, og den afledte er netop $x\,\mathrm{e}^x$.` },
      ],
    },
    {
      type: 'predict',
      id: 'panzer-method',
      question: t`I ligningen $y' + 2x\,y = x$ er $P(x) = x^2$. Hvilken metode kræver integralet i panserformlen?`,
      options: [
        { text: 'Partiel integration, for det er et produkt', correct: false, feedback: t`Se efter en indre funktion først. I $\int x\,\mathrm{e}^{x^2}\,\mathrm{d}x$ er $x$ næsten den afledte af $x^2$.` },
        { text: 'Substitution', correct: true },
        { text: t`Ingen, for $\mathrm{e}^{x^2}$ har ingen stamfunktion, der kan skrives op`, spoken: 'Ingen, for e opløftet til x i anden har ingen stamfunktion, der kan skrives op', correct: false, feedback: t`Det er rigtigt om $\mathrm{e}^{x^2}$ alene. Men her er integranden $x\,\mathrm{e}^{x^2}$, og faktoren $x$ gør hele forskellen.` },
      ],
      explanation: t`$\int x\,\mathrm{e}^{x^2}\,\mathrm{d}x = \frac{1}{2}\,\mathrm{e}^{x^2}$ med $t = x^2$, så $y = \frac{1}{2} + C\,\mathrm{e}^{-x^2}$. Var højresiden $1$ i stedet for $x$, ville integralet være $\int \mathrm{e}^{x^2}\,\mathrm{d}x$, og så måtte løsningen beregnes numerisk.`,
    },
  ],
  numerical: [
    {
      type: 'text',
      body: t`Funktionerne $\mathrm{e}^{-x^2}$ og $\frac{\sin x}{x}$ er kontinuerte (den sidste, når den får værdien $1$ i $0$). Ifølge analysens hovedsætning har de derfor stamfunktioner. De kan bare ikke skrives med potenser, rødder, eksponentialfunktioner, logaritmer og trigonometriske funktioner. Det skyldes ikke, at ingen har været dygtige nok: Man har bevist, at det er umuligt. Et bestemt integral som $\int_0^1 \mathrm{e}^{-x^2}\,\mathrm{d}x$ er stadig et helt almindeligt tal, og det kan beregnes så nøjagtigt, man vil.`,
    },
    {
      type: 'widget',
      widget: 'riemann',
      fn: 'exp(-x^2)',
      a: 0,
      b: 1,
      n: 4,
      rule: 'midpoint',
      view: { xMin: -0.2, xMax: 1.3, yMin: -0.2, yMax: 1.2 },
      caption: t`$f(x) = \mathrm{e}^{-x^2}$ med fire strimler. Skift til trapez: Den ene sum er for stor og den anden for lille, så integralet ligger imellem dem.`,
    },
    {
      type: 'example',
      title: 'Fire strimler i hånden',
      problem: t`Beregn $\int_0^1 \mathrm{e}^{-x^2}\,\mathrm{d}x$ med en midtpunktssum med $n = 4$, og vurdér fejlen.`,
      steps: [
        { text: t`Bredden er $\Delta x = 0{,}25$, og midtpunkterne er $0{,}125$, $0{,}375$, $0{,}625$ og $0{,}875$:`, latex: t`0{,}25\cdot(0{,}9845 + 0{,}8688 + 0{,}6766 + 0{,}4650) \approx 0{,}7487` },
        { text: t`Fordobl antallet af strimler for at vurdere fejlen. Med $n = 8$ bliver summen ca. $0{,}7473$.` },
        { text: t`Fejlen ved $n = 8$ er ca. en fjerdedel af fejlen ved $n = 4$. Ændringen mellem de to summer er derfor ca. tre gange den fejl, der er tilbage:`, latex: t`\frac{0{,}7487 - 0{,}7473}{3} \approx 0{,}0005` },
        { text: t`Integralet er altså ca. $0{,}7473 - 0{,}0005 = 0{,}7468$.` },
      ],
    },
    {
      type: 'predict',
      id: 'strips-needed',
      question: t`Midtpunktssummen med $n = 4$ rammer ca. $0{,}002$ ved siden af. Hvor mange strimler skal der omtrent til for at komme ned på $0{,}00002$?`,
      options: [
        { text: t`$8$`, spoken: 'otte', correct: false, feedback: t`En fordobling gør kun fejlen fire gange mindre. Den skal være $100$ gange mindre.` },
        { text: t`$400$`, spoken: 'fire hundrede', correct: false, feedback: t`Det ville være svaret, hvis fejlen aftog som $\frac{1}{n}$, som den gør i en venstresum.` },
        { text: t`$40$`, spoken: 'fyrre', correct: true },
      ],
      explanation: t`Fejlen er omtrent proportional med $\frac{1}{n^2}$, så ti gange så mange strimler gør den $100$ gange mindre. Kontrollér det i figuren.`,
    },
    {
      type: 'example',
      title: 'Integrér et Taylorpolynomium i stedet',
      problem: t`Beregn det samme integral ved at erstatte $\mathrm{e}^{-x^2}$ med et polynomium, og giv en grænse for fejlen.`,
      steps: [
        { text: t`Indsæt $-x^2$ i udviklingen $\mathrm{e}^s \approx 1 + s + \frac{s^2}{2} + \frac{s^3}{6}$:`, latex: t`\mathrm{e}^{-x^2} \approx 1 - x^2 + \frac{x^4}{2} - \frac{x^6}{6}` },
        { text: 'Et polynomium kan altid integreres led for led:', latex: t`\left[x - \frac{x^3}{3} + \frac{x^5}{10} - \frac{x^7}{42}\right]_0^1 = 1 - \frac{1}{3} + \frac{1}{10} - \frac{1}{42} \approx 0{,}7429` },
        { text: t`For $s \le 0$ er restleddet højst $\frac{s^4}{4!}$, fordi $\mathrm{e}^s$ og dens afledede ikke er større end $1$. Med $s = -x^2$ er fejlen i integranden højst $\frac{x^8}{24}$, og i integralet højst`, latex: t`\int_0^1 \frac{x^8}{24}\,\mathrm{d}x = \frac{1}{216} \approx 0{,}0046` },
        { text: t`Tættere på udviklingspunktet er polynomiet langt bedre. Fra $0$ til $0{,}5$ giver det $0{,}46127$, og grænsen for fejlen er under $0{,}00001$.` },
      ],
    },
    {
      type: 'text',
      body: t`På samme måde giver $\frac{\sin x}{x} \approx 1 - \frac{x^2}{6} + \frac{x^4}{120}$, at $\int_0^1 \frac{\sin x}{x}\,\mathrm{d}x \approx 1 - \frac{1}{18} + \frac{1}{600} \approx 0{,}9461$, og alle fire decimaler er rigtige.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Et numerisk resultat er ikke eksakt',
      body: t`Skriv $\approx$ og ikke $=$, og oplys metoden, antallet af strimler eller polynomiets orden, og hvor stor fejlen højst er. Find omvendt en stamfunktion, når den findes: $\frac{1}{2}\ln 2$ er et bedre svar end $0{,}3466$, for det kan altid afrundes senere.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'antiderivative', difficulty: 4, seed: 1 },
    { type: 'exercise', generator: 'antiderivative', difficulty: 5, seed: 3 },
    { type: 'exercise', generator: 'definite-integral', difficulty: 3, seed: 94 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'differentiation-rules', text: 'Kædereglen og produktreglen er det, begge metoder bygger på.' },
        { kind: 'lesson', id: 'ode-introduction', text: 'Separation af de variable giver et integral på hver side af lighedstegnet.' },
        { kind: 'lesson', id: 'ode-linear', text: 'Panserformlen kræver to integraler, og det sidste er tit et produkt.' },
        { kind: 'lesson', id: 'taylor-polynomials', text: 'Her finder du udviklingen og restleddet, som gjorde det muligt at beregne et integral uden at kende en stamfunktion.' },
        { kind: 'formula', id: 'integration-by-parts', text: 'Partiel integration i formelsamlingen.' },
      ],
    },
  ],
};
