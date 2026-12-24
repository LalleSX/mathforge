import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  idea: [
    {
      type: 'text',
      body: t`Brøken $\frac{x^2 - 1}{x - 1}$ har ingen værdi for $x = 1$, for der er nævneren $0$. Alligevel kan du spørge, hvad den gør *lige ved siden af*. Det samme spørgsmål dukker op, når du vil finde hældningen i ét punkt af en graf eller farten i ét øjeblik.`,
    },
    {
      type: 'predict',
      id: 'gap-value',
      question: t`Hvad nærmer $\frac{x^2 - 1}{x - 1}$ sig, når $x$ nærmer sig $1$?`,
      options: [
        { text: t`$2$`, spoken: 'to', correct: true },
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`Tælleren går mod $0$, men det gør nævneren også. Prøv med $x = 1{,}1$: $\frac{0{,}21}{0{,}1} = 2{,}1$.` },
        { text: t`Den vokser uden grænse, for nævneren går mod $0$.`, spoken: 'Den vokser uden grænse, for nævneren går mod nul.', correct: false, feedback: t`Det kræver, at tælleren ikke også går mod $0$. Prøv med $x = 0{,}9$: $\frac{-0{,}19}{-0{,}1} = 1{,}9$.` },
        { text: t`Ingenting, for brøken er ikke defineret i $1$.`, spoken: 'Ingenting, for brøken er ikke defineret i en.', correct: false, feedback: t`Der mangler kun én værdi. Lige ved siden af $1$ kan du regne brøken ud.` },
      ],
      explanation: t`For $x \neq 1$ er $\frac{x^2 - 1}{x - 1} = \frac{(x - 1)(x + 1)}{x - 1} = x + 1$. Tæt på $1$ er brøken derfor tæt på $2$, både lidt til venstre og lidt til højre.`,
    },
    {
      type: 'widget',
      widget: 'limit',
      fn: '(x^2 - 1)/(x - 1)',
      x0: 1,
      view: { xMin: -1, xMax: 3, yMin: -0.5, yMax: 4.5 },
      caption: t`Grafen er en ret linje, der mangler ét punkt. Tabellen viser værdierne tættere og tættere på $x = 1$.`,
    },
    {
      type: 'text',
      body: t`Vi siger, at brøken har **grænseværdien** $2$, når $x$ går mod $1$, og skriver $\lim_{x \to 1} \frac{x^2 - 1}{x - 1} = 2$. Det handler kun om *naboerne* til punktet. Giver du funktionen værdien $5$ i $x = 1$, er grænseværdien stadig $2$, ligesom en enkelt fejlmåling ikke ændrer, hvad målingerne omkring den nærmer sig.`,
    },
  ],
  definition: [
    {
      type: 'definition',
      title: 'Grænseværdi',
      body: t`Lad $f$ være defineret tæt på $x_0$, men ikke nødvendigvis i $x_0$. Tallet $L$ er **grænseværdien** for $f(x)$, når $x$ går mod $x_0$, hvis alle værdierne $f(x)$ ligger så tæt på $L$, som du forlanger, blot $x \neq x_0$ er tæt nok på $x_0$.`,
      latex: t`\lim_{x \to x_0} f(x) = L`,
    },
    {
      type: 'text',
      body: t`Læs det som to tolerancer: Du vælger, hvor meget resultatet må afvige. Uanset hvor strengt kravet er, skal der findes en tolerance på $x$, som sikrer, at det holder.`,
    },
    {
      type: 'example',
      title: 'Tolerancer på en stålstang',
      problem: t`En stålstang er $2000$ mm lang ved $20\,°\mathrm{C}$ og bliver $0{,}024$ mm længere for hver grad, den varmes op: $\ell(T) = 2000 + 0{,}024\,(T - 20)$. Længden må højst afvige $0{,}06$ mm fra $2000$ mm. Hvor meget må temperaturen afvige fra $20\,°\mathrm{C}$?`,
      steps: [
        { text: 'Kravet til længden bliver til et krav til temperaturen:', latex: t`|\ell(T) - 2000| = 0{,}024\,|T - 20| \le 0{,}06 \quad\Leftrightarrow\quad |T - 20| \le 2{,}5` },
        { text: t`Skærpes kravet til $0{,}012$ mm, må temperaturen kun afvige $\frac{0{,}012}{0{,}024} = 0{,}5$ grader.` },
        { text: t`Enhver tolerance $\varepsilon$ på længden kan overholdes med temperaturtolerancen $\delta = \frac{\varepsilon}{0{,}024}$. Det er præcis, hvad $\lim_{T \to 20} \ell(T) = 2000$ betyder.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Med symboler',
      body: t`Til ethvert $\varepsilon > 0$ findes et $\delta > 0$, så $|f(x) - L| < \varepsilon$, når $0 < |x - x_0| < \delta$.`,
    },
    {
      type: 'predict',
      id: 'what-is-certain',
      question: t`Om en funktion ved du kun, at $\lim_{x \to 2} f(x) = 3$. Hvad kan du være sikker på?`,
      options: [
        { text: t`Når $x \neq 2$ er tæt nok på $2$, ligger $f(x)$ mellem $2{,}99$ og $3{,}01$.`, spoken: 'Når x er tæt nok på to, men ikke lig med to, ligger f af x mellem 2,99 og 3,01.', correct: true },
        { text: t`$f(2) = 3$`, spoken: 'f af to er tre.', correct: false, feedback: t`Grænseværdien siger intet om selve punktet. $f(2)$ kan være $3$, et andet tal eller slet ikke findes.` },
        { text: t`$f(x)$ kommer tættere og tættere på $3$, men når aldrig $3$.`, spoken: 'f af x kommer tættere og tættere på tre, men når aldrig tre.', correct: false, feedback: t`Værdierne må gerne ramme $3$. Den konstante funktion $f(x) = 3$ har også grænseværdien $3$.` },
        { text: t`$f(x) = 3$ for alle $x$ tæt på $2$.`, spoken: 'f af x er tre for alle x tæt på to.', correct: false, feedback: t`Værdierne skal være *tæt på* $3$, ikke lig med $3$. Tænk på $f(x) = x + 1$.` },
      ],
      explanation: t`Det er definitionen med tolerancen $0{,}01$. Med en mindre tolerance skal $x$ måske være endnu tættere på $2$, men kravet kan altid overholdes.`,
    },
  ],
  rules: [
    {
      type: 'theorem',
      title: 'Regneregler for grænseværdier',
      body: t`Lad $f(x) \to A$ og $g(x) \to B$ for $x \to x_0$, hvor $A$ og $B$ er tal. Så gælder`,
      latex: t`\begin{aligned} f(x) + g(x) &\to A + B \\ f(x)\,g(x) &\to A\,B \\ \frac{f(x)}{g(x)} &\to \frac{A}{B}, \quad \text{hvis } B \neq 0 \end{aligned}`,
      proofIntro: t`For produktet: Skriv afvigelsen, så hvert led har en faktor, der går mod $0$.`,
      proof: [
        { latex: t`f(x)\,g(x) - AB = \bigl(f(x) - A\bigr)\,g(x) + A\,\bigl(g(x) - B\bigr)`, note: t`Træk $A\,g(x)$ fra, og læg det til igen.` },
        { latex: t`\to 0\cdot B + A\cdot 0 = 0`, note: t`Tæt på $x_0$ er $g(x)$ tæt på $B$ og bliver ikke stor, så også det første led går mod $0$.` },
      ],
    },
    {
      type: 'text',
      body: t`Funktioner som $x^2$, $\sqrt{x}$, $\mathrm{e}^x$, $\ln x$ og $\sin x$ har hverken huller eller spring, hvor de er defineret. Dér er grænseværdien lig med funktionsværdien. Det samme gælder alt, hvad du bygger af dem, så længe ingen nævner bliver $0$. Derfor må du bare indsætte:`,
    },
    { type: 'math', latex: t`\lim_{x \to 2} \frac{x^2 + 2}{x + 1} = \frac{2^2 + 2}{2 + 1} = 2` },
    {
      type: 'derivation',
      title: 'Indsæt altid først',
      intro: 'Det, du får, fortæller, hvad du skal gøre bagefter.',
      lines: [
        { latex: t`\text{et tal}`, note: 'Det er grænseværdien, og du er færdig.' },
        { latex: t`\frac{k}{0}, \quad k \neq 0`, note: 'Brøken bliver numerisk større end ethvert tal, så der er ingen grænseværdi. Næste lektion ser på fortegnet.' },
        { latex: t`\frac{0}{0}, \quad \frac{\infty}{\infty} \quad \text{eller} \quad \infty - \infty`, note: 'Udtrykket er **ubestemt**. Det er ikke et resultat, men en besked om, at der skal mere arbejde til.' },
      ],
    },
    {
      type: 'predict',
      id: 'indeterminate',
      question: t`Tæller og nævner går begge mod $0$. Hvad ved du så om grænseværdien af brøken?`,
      options: [
        { text: 'Ingenting endnu. Den kan være et hvilket som helst tal, og måske findes den ikke.', correct: true },
        { text: t`Den er $0$, for $0$ divideret med noget er $0$.`, spoken: 'Den er nul, for nul divideret med noget er nul.', correct: false, feedback: t`$\frac{3x}{x}$ er $3$ for alle $x \neq 0$, også tæt på $0$.` },
        { text: t`Den er $1$, for tæller og nævner er ens.`, spoken: 'Den er en, for tæller og nævner er ens.', correct: false, feedback: t`De er ikke ens undervejs. I $\frac{3x}{x}$ er tælleren hele tiden tre gange så stor som nævneren.` },
        { text: t`Den findes ikke, for man må ikke dividere med $0$.`, spoken: 'Den findes ikke, for man må ikke dividere med nul.', correct: false, feedback: t`I en grænseværdi er $x \neq x_0$, så du dividerer aldrig med $0$.` },
      ],
      explanation: t`Alle tre er af typen $\frac{0}{0}$ for $x \to 0$: $\frac{x^2}{x}$ går mod $0$, $\frac{3x}{x}$ går mod $3$, og $\frac{x}{x^3} = \frac{1}{x^2}$ vokser uden grænse. Det afgørende er, hvor hurtigt tæller og nævner går mod $0$ i forhold til hinanden.`,
    },
  ],
  'zero-over-zero': [
    {
      type: 'text',
      body: t`Får du $\frac{0}{0}$, gemmer der sig som regel en fælles faktor, der går mod $0$. Få den frem, og forkort den væk. Det er tilladt, for i en grænseværdi er $x \neq x_0$. Der er tre måder: faktorisér, forlæng med den konjugerede, eller gang ud.`,
    },
    {
      type: 'example',
      title: 'Faktorisér, og forkort',
      problem: t`Bestem $\lim_{x \to 3} \dfrac{x^2 - x - 6}{x^2 - 9}$.`,
      steps: [
        { text: t`Både tæller og nævner er $0$ for $x = 3$. Så er $x - 3$ en faktor i dem begge:`, latex: t`\frac{x^2 - x - 6}{x^2 - 9} = \frac{(x - 3)(x + 2)}{(x - 3)(x + 3)} = \frac{x + 2}{x + 3}` },
        { text: t`Nu går nævneren ikke længere mod $0$, og du kan indsætte:`, latex: t`\lim_{x \to 3} \frac{x + 2}{x + 3} = \frac{5}{6}` },
        { text: t`Kontrollér med et tal: For $x = 3{,}001$ er den oprindelige brøk cirka $0{,}8334$, og $\frac{5}{6} \approx 0{,}8333$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Forkort faktorer, ikke led',
      wrong: t`\frac{x^2 - 4}{x - 2} = x - 2`,
      right: t`\frac{x^2 - 4}{x - 2} = \frac{(x - 2)(x + 2)}{x - 2} = x + 2`,
      explanation: t`Du må forkorte med noget, som *hele* tælleren og *hele* nævneren er ganget med. $x^2$ og $x$ er led, ikke faktorer. Et tal afslører fejlen: For $x = 3$ er brøken $\frac{5}{1} = 5$, men $x - 2$ er $1$.`,
    },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 1, seed: 174, title: 'Prøv selv' },
    {
      type: 'example',
      title: 'Forlæng med den konjugerede',
      problem: t`Bestem $\lim_{x \to 0} \dfrac{\sqrt{x + 4} - 2}{x}$.`,
      steps: [
        { text: t`Roden skjuler den fælles faktor. Reglen $(p - q)(p + q) = p^2 - q^2$ fjerner roden, så gang tæller og nævner med $\sqrt{x + 4} + 2$:`, latex: t`\frac{\left(\sqrt{x + 4} - 2\right)\left(\sqrt{x + 4} + 2\right)}{x\left(\sqrt{x + 4} + 2\right)} = \frac{(x + 4) - 4}{x\left(\sqrt{x + 4} + 2\right)}` },
        { text: t`Tælleren er $x$ og kan forkortes væk. Så kan du indsætte $0$:`, latex: t`\frac{1}{\sqrt{x + 4} + 2} \to \frac{1}{2 + 2} = \frac{1}{4}` },
        { text: t`Kontrollér med et tal: For $x = 0{,}01$ er den oprindelige brøk cirka $0{,}2498$.` },
      ],
    },
    {
      type: 'derivation',
      title: 'Gang ud: differenskvotienten',
      intro: t`Det er her, grænseværdier bruges mest. Når $h \to 0$, går både tilvæksten $f(x + h) - f(x)$ og $h$ mod $0$, og deres forhold går mod den afledte. For $f(x) = x^2$:`,
      lines: [
        { latex: t`\frac{(x + h)^2 - x^2}{h} = \frac{x^2 + 2xh + h^2 - x^2}{h}`, note: t`Glemmer du det dobbelte produkt $2xh$, ender du med $0$.` },
        { latex: t`= \frac{h\,(2x + h)}{h} = 2x + h`, note: t`$h$ er en faktor i hele tælleren.` },
        { latex: t`\to 2x \quad \text{for } h \to 0`, note: t`$x$ ligger fast. Det er kun $h$, der går mod $0$.` },
      ],
    },
    {
      type: 'text',
      body: t`Sådan bliver gennemsnitsfarter til farten i ét øjeblik: En sten, der falder $4{,}91\,t^2$ meter på $t$ sekunder, har efter $t$ sekunder farten $4{,}91\cdot 2t$ meter pr. sekund. Efter $2$ sekunder er det cirka $19{,}6$ meter pr. sekund.`,
    },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 2, seed: 100, title: 'Prøv selv' },
  ],
  standard: [
    {
      type: 'text',
      body: 'Med en sinus, en eksponentialfunktion eller en logaritme er der ingen faktor at forkorte med. Her bygger alt på fire grænseværdier, som er værd at kunne udenad.',
    },
    {
      type: 'theorem',
      title: 'Fire kendte grænseværdier',
      body: t`For $x \to 0$, med vinkler i radianer, gælder`,
      latex: t`\begin{aligned} \frac{\sin x}{x} &\to 1 & \quad \frac{\mathrm{e}^x - 1}{x} &\to 1 \\[4pt] \frac{\ln(1 + x)}{x} &\to 1 & \quad \frac{1 - \cos x}{x^2} &\to \frac{1}{2} \end{aligned}`,
    },
    {
      type: 'widget',
      widget: 'limit',
      fn: 'sin(x)/x',
      x0: 0,
      view: { xMin: -10, xMax: 10, yMin: -0.5, yMax: 1.3 },
      caption: t`$\frac{\sin x}{x}$ har ingen værdi i $0$, men på begge sider går værdierne mod $1$.`,
    },
    {
      type: 'derivation',
      title: 'Hvorfor netop de tal?',
      intro: t`De tre første er differenskvotienter, hvor $x$ spiller rollen som $h$. Den fjerde kan føres tilbage til den første.`,
      lines: [
        { latex: t`\frac{\sin x}{x} = \frac{\sin(0 + x) - \sin 0}{x} \to \cos 0 = 1`, note: t`Hældningen af $\sin x$ i $0$.` },
        { latex: t`\frac{\mathrm{e}^x - 1}{x} = \frac{\mathrm{e}^{0 + x} - \mathrm{e}^0}{x} \to \mathrm{e}^0 = 1`, note: t`Hældningen af $\mathrm{e}^x$ i $0$.` },
        { latex: t`\frac{\ln(1 + x)}{x} = \frac{\ln(1 + x) - \ln 1}{x} \to \frac{1}{1} = 1`, note: t`Hældningen af $\ln x$ i $1$.` },
        { latex: t`\frac{1 - \cos x}{x^2} = \frac{\sin^2 x}{x^2\,(1 + \cos x)} \to 1^2\cdot \frac{1}{1 + 1} = \frac{1}{2}`, note: t`Forlæng med $1 + \cos x$, og brug $1 - \cos^2 x = \sin^2 x$.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Går det ikke i ring?',
      body: t`Jo, for beviset for, at sinus har den afledte cosinus, bruger selv $\frac{\sin x}{x} \to 1$. Den grænseværdi må derfor vises uden differentialregning: Arealer i enhedscirklen giver $\cos x < \frac{\sin x}{x} < 1$ for små $x \neq 0$, så brøken bliver klemt ind mod $1$. Hældningen er til gengæld nem at huske.`,
    },
    {
      type: 'text',
      body: t`Taylorpolynomierne i $0$ giver de samme fire tal: $\sin x \approx x$, $\mathrm{e}^x \approx 1 + x$, $\ln(1 + x) \approx x$ og $\cos x \approx 1 - \frac{x^2}{2}$. Cosinus fjerner sig så langsomt fra $1$, at der skal stå $x^2$ i nævneren. Med $x$ alene bliver grænseværdien $0$.`,
    },
    {
      type: 'predict',
      id: 'inner-factor',
      question: t`Hvad går $\frac{\sin(3x)}{x}$ mod, når $x \to 0$?`,
      options: [
        { text: t`$3$`, spoken: 'tre', correct: true },
        { text: t`$1$`, spoken: 'en', correct: false, feedback: t`$\frac{\sin u}{u}$ går mod $1$, men kun når nævneren er præcis det, der står i sinus. Her er $u = 3x$, og nævneren er $x$.` },
        { text: t`$\frac{1}{3}$`, spoken: 'en tredjedel', correct: false, feedback: t`Det er omvendt. Tæt på $0$ er $\sin(3x) \approx 3x$, så tretallet hører til i tælleren.` },
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`Tælleren går mod $0$, men det gør nævneren også.` },
      ],
      explanation: t`Skab den nævner, der mangler: $\frac{\sin(3x)}{x} = 3\cdot\frac{\sin(3x)}{3x}$. Med $u = 3x$ går brøken mod $1$, så hele udtrykket går mod $3$.`,
    },
    {
      type: 'example',
      title: 'To kendte grænseværdier på én gang',
      problem: t`Bestem $\lim_{x \to 0} \dfrac{\mathrm{e}^{2x} - 1}{\sin(3x)}$.`,
      steps: [
        { text: t`Skab nævneren $2x$ under $\mathrm{e}^{2x} - 1$ og tælleren $3x$ over $\sin(3x)$. En ekstra brøk retter op på det:`, latex: t`\frac{\mathrm{e}^{2x} - 1}{\sin(3x)} = \frac{\mathrm{e}^{2x} - 1}{2x}\cdot\frac{3x}{\sin(3x)}\cdot\frac{2x}{3x}` },
        { text: t`De to første faktorer går mod $1$, og den sidste er $\frac{2}{3}$ for alle $x \neq 0$. Grænseværdien er derfor $\frac{2}{3}$.` },
        { text: t`Kontrollér med et tal: For $x = 0{,}001$ er brøken cirka $0{,}6673$.` },
      ],
    },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 3, seed: 174, title: 'Prøv selv' },
    {
      type: 'mistake',
      title: 'Vinklen skal være i radianer',
      wrong: t`\frac{\sin(x^\circ)}{x} \to 1`,
      right: t`\frac{\sin(x^\circ)}{x} \to \frac{\pi}{180} \approx 0{,}0175`,
      explanation: t`$x$ grader er $\frac{\pi}{180}\,x$ radianer, så der kommer en indre faktor med. Derfor gælder $(\sin x)' = \cos x$ også kun i radianer. Giver lommeregneren $\sin(0{,}01) \approx 0{,}000175$, er den indstillet til grader.`,
    },
    {
      type: 'text',
      body: t`Fordi $\frac{\sin x}{x} \to 1$, skriver man tit $x$ i stedet for $\sin x$ i modeller for penduler og små udbøjninger. Det koster en fejl, her regnet i procent af $\sin x$:`,
    },
    {
      type: 'math',
      latex: t`\begin{array}{c|c|c} x & \sin x & \text{fejl} \\ \hline 0{,}1 \;\;(5{,}7^\circ) & 0{,}0998 & 0{,}17\,\% \\ 0{,}2 \;\;(11{,}5^\circ) & 0{,}1987 & 0{,}67\,\% \\ 0{,}5 \;\;(28{,}6^\circ) & 0{,}4794 & 4{,}3\,\% \end{array}`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'L’Hôpitals regel',
      body: t`Giver indsættelse $\frac{0}{0}$ eller $\frac{\infty}{\infty}$, må du differentiere tæller og nævner hver for sig: $\lim \frac{f(x)}{g(x)} = \lim \frac{f'(x)}{g'(x)}$. Det kræver, at $g'(x) \neq 0$ tæt på $x_0$, og at den nye grænseværdi findes. Tjek altid typen først: For $x \to 0$ går $\frac{x + 1}{x + 2}$ mod $\frac{1}{2}$, men reglen ville give $\frac{1}{1} = 1$.`,
    },
  ],
  practice: [
    {
      type: 'text',
      body: t`Se først, hvilken slags $\frac{0}{0}$ du står med: polynomier, en rod, en differenskvotient eller en af de kendte grænseværdier. Så ved du, hvilken omskrivning der er brug for.`,
    },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 1, seed: 137 },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 2, seed: 211 },
    { type: 'exercise', generator: 'limit-at-point', difficulty: 3, seed: 285 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'continuity', text: 'Næste lektion: hvornår du bare må indsætte, og hvad der sker ved en pol og langt ude på aksen.' },
        { kind: 'lesson', id: 'derivative-concept', text: t`Differentialkvotienten er en grænseværdi af typen $\frac{0}{0}$, og $h$ forkortes væk på samme måde som her.` },
        { kind: 'lesson', id: 'taylor-polynomials', text: t`Taylorpolynomier viser, hvordan funktioner opfører sig tæt på et punkt. De giver også sværere grænseværdier som $\frac{x - \sin x}{x^3} \to \frac{1}{6}$.` },
        { kind: 'lesson', id: 'polynomial-division', text: t`Er $x_0$ rod i et polynomium, finder divisionen med $x - x_0$ den anden faktor, også når du ikke kan gætte den.` },
        { kind: 'formula', id: 'standard-limits', text: 'De fire kendte grænseværdier i formelsamlingen.' },
      ],
    },
  ],
};
