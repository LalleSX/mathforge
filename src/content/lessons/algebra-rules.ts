import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  fractions: [
    {
      type: 'predict',
      id: 'parallel-resistors',
      question: t`To modstande på $6$ og $3$ ohm er parallelforbundet. Den samlede modstand $R$, målt i ohm, er bestemt ved $\frac{1}{R} = \frac{1}{6} + \frac{1}{3}$. Hvor stor er $R$?`,
      options: [
        { text: t`$2$ ohm`, spoken: 'to ohm', correct: true },
        { text: t`$9$ ohm`, spoken: 'ni ohm', correct: false, feedback: t`Her er hver brøk vendt om for sig. Saml først højre side til én brøk, og vend den om bagefter. Strømmen kan løbe ad to veje, så den samlede modstand er mindre end hver af de to.` },
        { text: t`$4{,}5$ ohm`, spoken: 'fire en halv ohm', correct: false, feedback: t`Det svarer til $\frac{1}{6} + \frac{1}{3} = \frac{2}{9}$. Men $\frac{2}{9}$ er mindre end $\frac{1}{3}$, selv om der er lagt noget til. Tællere og nævnere kan ikke lægges sammen hver for sig.` },
        { text: t`$\frac{1}{2}$ ohm`, spoken: 'en halv ohm', correct: false, feedback: t`Det er værdien af $\frac{1}{R}$. Vend brøken om til sidst.` },
      ],
      explanation: t`Med fællesnævneren $6$ er $\frac{1}{6} + \frac{1}{3} = \frac{1}{6} + \frac{2}{6} = \frac{3}{6} = \frac{1}{2}$. Når $\frac{1}{R} = \frac{1}{2}$, er $R = 2$.`,
    },
    {
      type: 'text',
      body: t`Al brøkregning bygger på én egenskab: En brøk ændrer ikke værdi, når tæller og nævner ganges med det samme tal, bare tallet ikke er $0$. Fra $\frac{1}{3}$ til $\frac{2}{6}$ **forlænger** du brøken, og den anden vej **forkorter** du den. Når to brøker har samme nævner, tæller de stykker af samme størrelse, f.eks. sjettedele, og så kan tællerne lægges sammen.`,
    },
    {
      type: 'theorem',
      title: 'Regneregler for brøker',
      body: t`Reglerne gælder, når ingen nævner er $0$. I den sidste skal også $c \neq 0$. Minus regnes på samme måde, med $ad - bc$ i tælleren.`,
      latex: t`\frac{a}{b} + \frac{c}{d} = \frac{ad + bc}{bd}, \qquad \frac{a}{b}\cdot\frac{c}{d} = \frac{ac}{bd}, \qquad \frac{\dfrac{a}{b}}{\dfrac{c}{d}} = \frac{a}{b}\cdot\frac{d}{c}`,
      proofIntro: t`Den første fås ved at forlænge de to brøker med henholdsvis $d$ og $b$. Den anden passer, fordi venstre side ganget med $bd$ giver $ac$. I den sidste divideres der med en brøk. Forlæng den store brøk med $\frac{d}{c}$:`,
      proof: [
        { latex: t`\frac{\dfrac{a}{b}}{\dfrac{c}{d}} = \frac{\dfrac{a}{b}\cdot\dfrac{d}{c}}{\dfrac{c}{d}\cdot\dfrac{d}{c}}` },
        { latex: t`= \frac{a}{b}\cdot\frac{d}{c}`, note: t`Den store brøks nævner er $\frac{cd}{dc} = 1$.` },
      ],
    },
    {
      type: 'text',
      body: t`Produktet $bd$ er altid en fællesnævner, men ikke altid den mindste. For $\frac{5}{8}$ og $\frac{1}{6}$ er $24$ nok. Det giver mindre tal og mindre at forkorte til sidst.`,
    },
    {
      type: 'example',
      title: 'En brøk i en brøk',
      problem: t`Differenskvotienten for $f(x) = \frac{1}{x}$ er $\dfrac{\frac{1}{x + h} - \frac{1}{x}}{h}$. Reducér den, så faktoren $h$ forsvinder fra nævneren.`,
      steps: [
        { text: t`Den lange brøkstreg virker som en parentes, så saml først tælleren. Fællesnævneren er $x(x + h)$:`, latex: t`\frac{1}{x + h} - \frac{1}{x} = \frac{x - (x + h)}{x(x + h)} = \frac{-h}{x(x + h)}` },
        { text: t`At dividere med $h$ er at gange med $\frac{1}{h}$. Nu er $h$ en faktor både over og under stregen og kan forkortes væk:`, latex: t`\frac{-h}{x(x + h)}\cdot\frac{1}{h} = -\frac{1}{x(x + h)}` },
        { text: t`For $h \to 0$ går udtrykket mod $-\frac{1}{x^2}$. Det er den afledte af $\frac{1}{x}$.` },
      ],
    },
    {
      type: 'predict',
      id: 'cancel-terms',
      question: t`Hvad er $\frac{x + 6}{6}$ det samme som?`,
      options: [
        { text: t`$\frac{x}{6} + 1$`, spoken: 'x over seks, plus en', correct: true },
        { text: t`$x$`, spoken: 'x', correct: false, feedback: t`Her er $6$ strøget over og under stregen. Prøv med $x = 6$: Brøken er $\frac{12}{6} = 2$ og ikke $6$.` },
        { text: t`$x + 1$`, spoken: 'x plus en', correct: false, feedback: t`Kun det ene led i tælleren er divideret med $6$. Prøv med $x = 6$: Brøken er $\frac{12}{6} = 2$ og ikke $7$.` },
        { text: t`$\frac{x}{6}$`, spoken: 'x over seks', correct: false, feedback: t`$6$ divideret med $6$ er $1$ og ikke $0$, så der mangler et led.` },
      ],
      explanation: t`Tælleren er en sum, og *hvert* led skal divideres med $6$: $\frac{x + 6}{6} = \frac{x}{6} + \frac{6}{6} = \frac{x}{6} + 1$. I nævneren er $6$ en faktor, men i tælleren er det kun et led.`,
    },
    {
      type: 'mistake',
      title: 'Forkort faktorer, ikke led',
      wrong: t`\frac{x^2 + 3x}{3x} = x^2`,
      right: t`\frac{x(x + 3)}{3x} = \frac{x + 3}{3}`,
      explanation: t`Det ser ud, som om $3x$ kan stryges, men $3x$ er kun et led i tælleren. Sæt først uden for parentes, og forkort derefter den fælles faktor $x$. Er du i tvivl, så indsæt et tal: For $x = 3$ er brøken $\frac{18}{9} = 2$, og det er $\frac{3 + 3}{3}$ også.`,
    },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 1, seed: 14, title: 'Prøv selv' },
  ],
  expanding: [
    {
      type: 'predict',
      id: 'plate-area',
      question: t`En kvadratisk plade skal måle $100$ gange $100$ mm, men begge mål er blevet $1$ mm for store. Hvor mange procent er arealet for stort?`,
      options: [
        { text: t`$2{,}01\,\%$`, spoken: 'to komma nul en procent', correct: true },
        { text: t`$0{,}01\,\%$`, spoken: 'nul komma nul en procent', correct: false, feedback: t`Det svarer til $(100 + 1)^2 = 100^2 + 1^2$. Tegn pladen: Ud over hjørnet på $1\,\mathrm{mm}^2$ er der to strimler på hver $100\,\mathrm{mm}^2$.` },
        { text: t`$1\,\%$`, spoken: 'en procent', correct: false, feedback: t`Så meget er hver *side* for lang. Men pladen er blevet større i begge retninger.` },
        { text: t`$2\,\%$`, spoken: 'to procent', correct: false, feedback: t`Næsten. De to strimler giver $2\,\%$, men hjørnet, hvor de mødes, mangler.` },
      ],
      explanation: t`$101^2 = 100^2 + 2\cdot 100\cdot 1 + 1^2 = 10\,201$, så arealet er $201\,\mathrm{mm}^2$ for stort. Næsten det hele kommer fra det dobbelte produkt.`,
    },
    {
      type: 'theorem',
      title: 'Kvadratsætningerne',
      body: t`For alle tal $a$ og $b$ gælder`,
      latex: t`\begin{aligned} (a + b)^2 &= a^2 + 2ab + b^2 \\ (a - b)^2 &= a^2 - 2ab + b^2 \\ (a + b)(a - b) &= a^2 - b^2 \end{aligned}`,
      proofIntro: 'Hvert led i den ene parentes ganges med hvert led i den anden. Det er den distributive lov, brugt to gange.',
      proof: [
        { latex: t`(a + b)(a + b) = a^2 + ab + ba + b^2`, note: t`$ab$ og $ba$ er ens, så der er $2ab$ i alt.` },
        { latex: t`(a - b)(a - b) = a^2 - ab - ba + b^2`, note: t`Det sidste led er $(-b)\cdot(-b) = b^2$.` },
        { latex: t`(a + b)(a - b) = a^2 - ab + ba - b^2`, note: t`Her går $-ab$ og $ba$ ud mod hinanden.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Et minus foran en parentes gælder alle led',
      wrong: t`5 - (x - 2) = 3 - x`,
      right: t`5 - (x - 2) = 7 - x`,
      explanation: t`Minusset er en faktor $-1$, der skal ganges på begge led: $5 - (x - 2) = 5 - x + 2$. Fejlen opstår, når parentesen bare slettes. Det må man kun, når der står plus foran. Sæt altid parentes om et udtryk med flere led, før du trækker det fra, f.eks. når du indsætter grænserne i et integral.`,
    },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 2, seed: 6 },
    {
      type: 'text',
      body: t`Den modsatte vej gør en sum til et produkt. Det hedder at **sætte uden for parentes** eller at **faktorisere**, og det er den vej, du får mest brug for: Et produkt kan du forkorte, og du kan se, hvornår det er $0$.`,
    },
    {
      type: 'derivation',
      title: 'Fra sum til produkt',
      lines: [
        { latex: t`6x^2 - 9x = 3x(2x - 3)`, note: 'Find den største fælles faktor, og divider hvert led med den. Kontrollér ved at gange ud igen.' },
        { latex: t`x^2 - 9 = (x + 3)(x - 3)`, note: 'Tredje kvadratsætning, læst fra højre mod venstre.' },
        { latex: t`x^2 - 6x + 9 = (x - 3)^2`, note: t`Anden kvadratsætning. Tjek midterleddet: Det dobbelte produkt er $2\cdot x\cdot 3 = 6x$.` },
        { latex: t`\mathrm{e}^{-2x} - 2x\,\mathrm{e}^{-2x} = (1 - 2x)\,\mathrm{e}^{-2x}`, note: t`Den fælles faktor kan også være en funktion. Udtrykket er den afledte af $x\,\mathrm{e}^{-2x}$, og nu kan du se, at den er $0$ for $x = \frac{1}{2}$.` },
      ],
    },
    {
      type: 'text',
      body: t`Faktorerne viser også, hvad der gemmer sig bag $\frac{0}{0}$. Brøken $\frac{x^2 - 9}{x - 3}$ er ikke defineret for $x = 3$. Men tælleren er $(x + 3)(x - 3)$, så for alle andre $x$ er brøken lig med $x + 3$.`,
    },
    {
      type: 'widget',
      widget: 'limit',
      fn: '(x^2 - 9)/(x - 3)',
      x0: 3,
      view: { xMin: -1, xMax: 6, yMin: -1, yMax: 10 },
      caption: t`Grafen er linjen $y = x + 3$ med et hul i $x = 3$. Følg tabellen, når $x$ nærmer sig $3$ fra begge sider: Værdierne nærmer sig $6$.`,
    },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 4, seed: 4 },
  ],
  powers: [
    {
      type: 'text',
      body: t`Er $x^2\cdot x^3$ lig med $x^5$ eller $x^6$? Du behøver ikke at kunne reglen udenad. En potens med en hel, positiv eksponent er en kort skrivemåde for gentagne faktorer, så du kan skrive dem op og tælle.`,
    },
    {
      type: 'derivation',
      title: 'Tæl faktorerne',
      lines: [
        { latex: t`x^2\cdot x^3 = (x\cdot x)\cdot(x\cdot x\cdot x) = x^5`, note: t`Produkt med samme grundtal: *Læg* eksponenterne *sammen*.` },
        { latex: t`\left(x^2\right)^3 = x^2\cdot x^2\cdot x^2 = x^6`, note: 'Potens af en potens: *Gang* eksponenterne.' },
        { latex: t`\frac{x^5}{x^2} = \frac{x\cdot x\cdot x\cdot x\cdot x}{x\cdot x} = x^3`, note: 'Kvotient med samme grundtal: *Træk* nævnerens eksponent *fra*.' },
        { latex: t`(2x)^3 = 2x\cdot 2x\cdot 2x = 8x^3`, note: t`Hver faktor i parentesen får eksponenten, også $2$.` },
      ],
    },
    {
      type: 'text',
      body: t`Men hvad er $x^0$ eller $x^{-2}$? Man kan ikke skrive nul eller minus to faktorer op. Her skal potensen *defineres*, og det gøres, så reglen $a^m\cdot a^n = a^{m+n}$ stadig gælder. Det kan kun lade sig gøre på én måde.`,
    },
    {
      type: 'derivation',
      title: 'Nul og negative eksponenter',
      intro: t`Lad $a \neq 0$.`,
      lines: [
        { latex: t`a^0\cdot a^n = a^{0 + n} = a^n`, note: t`Reglen skal gælde for $m = 0$.` },
        { latex: t`a^0 = 1`, note: t`Divider med $a^n$.` },
        { latex: t`a^{-n}\cdot a^n = a^{-n + n} = a^0 = 1`, note: t`Reglen skal gælde for $m = -n$.` },
        { latex: t`a^{-n} = \frac{1}{a^n}`, note: t`Divider igen med $a^n$. Et minus i eksponenten gør altså ikke tallet negativt: $2^{-3} = \frac{1}{8}$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Potensregler',
      body: t`Lad $a \neq 0$ og $b \neq 0$. For alle hele tal $m$ og $n$ gælder`,
      latex: t`\begin{aligned} a^m\cdot a^n &= a^{m+n} & \qquad \left(a^m\right)^n &= a^{mn} \\ \frac{a^m}{a^n} &= a^{m-n} & \qquad (ab)^n &= a^nb^n \end{aligned}`,
    },
    {
      type: 'example',
      title: 'Tidskonstanten i et RC-led',
      problem: t`En modstand på $47\,\mathrm{k\Omega}$ er forbundet i serie med en kondensator på $2{,}2\,\mathrm{\mu F}$. Beregn tidskonstanten $\tau = RC$ i sekunder.`,
      steps: [
        { text: t`Præfikserne er potenser af $10$: Kilo er $10^3$, og mikro er $10^{-6}$. Ohm gange farad giver sekunder.`, latex: t`\tau = 47\cdot 10^3\cdot 2{,}2\cdot 10^{-6}` },
        { text: 'Gang tallene for sig og potenserne for sig:', latex: t`\tau = 47\cdot 2{,}2\cdot 10^{3 + (-6)} = 103{,}4\cdot 10^{-3}` },
        { text: t`$10^{-3}$ flytter kommaet tre pladser mod venstre:`, latex: t`\tau = 0{,}1034 \approx 0{,}10 \text{ sekunder}` },
      ],
    },
    {
      type: 'mistake',
      title: 'Der er ingen regel for en sum af potenser',
      wrong: t`x^2 + x^3 = x^5`,
      right: t`x^2 + x^3 = x^2(1 + x)`,
      explanation: t`Eksponenterne lægges sammen, når potenserne *ganges*. Prøv med $x = 2$: $4 + 8 = 12$, men $2^5 = 32$. I en sum af potenser kan du kun sætte en fælles faktor uden for parentes.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Parentes om negative tal',
      body: t`Eksponenten gælder kun det, den står på: $-3^2 = -9$, men $(-3)^2 = 9$. Indsætter du $x = -3$ i $x^2$, skal der parentes om tallet, også på lommeregneren.`,
    },
  ],
  roots: [
    {
      type: 'definition',
      title: 'Kvadratrod',
      body: t`Lad $a \ge 0$. **Kvadratroden** af $a$ er det tal, der *ikke er negativt*, og hvis kvadrat er $a$.`,
      latex: t`\left(\sqrt{a}\right)^2 = a, \qquad \sqrt{a} \ge 0`,
    },
    {
      type: 'text',
      body: t`Hvilken potens er det? Kald eksponenten $r$. Så skal $\left(a^r\right)^2 = a^{2r}$ være lig med $a^1$, og det kræver $r = \frac{1}{2}$. Kvadratroden er altså $a^{\frac{1}{2}}$. Samme argument giver $\sqrt[3]{a} = a^{\frac{1}{3}}$ og så videre.`,
    },
    {
      type: 'definition',
      title: 'Brudne eksponenter',
      body: t`Lad $a > 0$, lad $n$ være et positivt helt tal, og lad $m$ være et helt tal. Potensen med eksponenten $\frac{m}{n}$ defineres som nedenfor. Potensreglerne gælder uændret, når grundtallene er positive.`,
      latex: t`a^{\frac{m}{n}} = \sqrt[n]{a^m}`,
    },
    {
      type: 'predict',
      id: 'root-of-square',
      question: t`Hvad er $\sqrt{(-5)^2}$?`,
      options: [
        { text: t`$5$`, spoken: 'fem', correct: true },
        { text: t`$-5$`, spoken: 'minus fem', correct: false, feedback: t`Roden og kvadratet ophæver kun hinanden, når tallet ikke er negativt. Regn indefra: $(-5)^2 = 25$.` },
        { text: t`$5$ og $-5$`, spoken: 'fem og minus fem', correct: false, feedback: t`Det er løsningerne til *ligningen* $x^2 = 25$. Men $\sqrt{25}$ er ét tal, og det er ikke negativt.` },
        { text: 'Den er ikke defineret, fordi tallet er negativt.', correct: false, feedback: t`Det er ikke $-5$, der står under rodtegnet, men kvadratet $25$.` },
      ],
      explanation: t`$\sqrt{(-5)^2} = \sqrt{25} = 5$. Tallene $5$ og $-5$ har samme kvadrat, og roden giver altid det af dem, der ikke er negativt. Derfor er $\sqrt{a^2} = |a|$ og ikke bare $a$.`,
    },
    {
      type: 'theorem',
      title: 'Regneregler for kvadratrødder',
      body: t`De to første er potensregler med eksponenten $\frac{1}{2}$, og de gælder for $a \ge 0$ og $b > 0$. Den tredje gælder for alle reelle tal $a$.`,
      latex: t`\sqrt{ab} = \sqrt{a}\,\sqrt{b}, \qquad \sqrt{\frac{a}{b}} = \frac{\sqrt{a}}{\sqrt{b}}, \qquad \sqrt{a^2} = |a|`,
    },
    {
      type: 'mistake',
      title: 'Roden af en sum kan ikke deles',
      wrong: t`\sqrt{3^2 + 4^2} = 3 + 4 = 7`,
      right: t`\sqrt{3^2 + 4^2} = \sqrt{25} = 5`,
      explanation: t`To kræfter på $3$ og $4$ kN vinkelret på hinanden har en resultant på $5$ kN og ikke $7$ kN. Fejlen er fristende, fordi roden af et *produkt* godt kan deles. Men kvadrerer du $\sqrt{a} + \sqrt{b}$, får du ikke $a + b$. Det dobbelte produkt $2\sqrt{ab}$ kommer med.`,
    },
    {
      type: 'text',
      body: t`Den største gevinst får du, når du differentierer. Potensreglen $\left(x^r\right)' = r\,x^{r - 1}$ gælder for alle reelle eksponenter, når $x > 0$. Med $\sqrt{x} = x^{\frac{1}{2}}$ og $\frac{1}{x^2} = x^{-2}$ er der derfor hverken brug for en særlig regel for rødder eller for kvotientreglen.`,
    },
    {
      type: 'example',
      title: 'Omskriv, før du differentierer',
      problem: t`Differentiér $f(x) = x\sqrt{x} + \dfrac{1}{x^2}$ for $x > 0$ uden at bruge produkt- eller kvotientreglen.`,
      steps: [
        { text: 'Skriv hvert led som én potens:', latex: t`f(x) = x^1\cdot x^{\frac{1}{2}} + x^{-2} = x^{\frac{3}{2}} + x^{-2}` },
        { text: 'Brug potensreglen på begge led:', latex: t`f'(x) = \tfrac{3}{2}x^{\frac{1}{2}} - 2x^{-3}` },
        { text: 'Skriv om igen, hvis det gør resultatet lettere at læse:', latex: t`f'(x) = \tfrac{3}{2}\sqrt{x} - \frac{2}{x^3}` },
      ],
    },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 3, seed: 101 },
  ],
  practice: [
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 2, seed: 5 },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 4, seed: 3 },
    { type: 'exercise', generator: 'algebra-reduce', difficulty: 3, seed: 107 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'equations', text: 'Løsningsformlen for andengradsligningen og nulreglen bygger på at skrive en sum som et kvadrat eller et produkt.' },
        { kind: 'lesson', id: 'differentiation-rules', text: 'Potensreglen klarer også rødder og brøker, når de er skrevet som potenser.' },
        { kind: 'lesson', id: 'polynomial-division', text: 'Når et polynomium er delt op i faktorer, kan du aflæse rødderne og forkorte brøker.' },
        { kind: 'lesson', id: 'limit-concept', text: t`Når en brøk bliver til $\frac{0}{0}$, kan faktorisering og forkortning vise grænseværdien.` },
        { kind: 'formula', id: 'exponent-rules', text: 'Potensreglerne i formelsamlingen.' },
      ],
    },
  ],
};
