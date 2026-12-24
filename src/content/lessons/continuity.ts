import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  'one-sided': [
    {
      type: 'text',
      body: t`Et kabel koster $14$ kr. pr. meter. Køber du mindst $100$ meter, betaler du kun $11$ kr. pr. meter for *hele* købet. Prisen for $x$ meter er altså $P(x) = 14x$ for $x < 100$ og $P(x) = 11x$ for $x \ge 100$.`,
    },
    {
      type: 'predict',
      id: 'price-jump',
      question: t`Hvilken grænseværdi har prisen $P(x)$ for $x \to 100$?`,
      options: [
        { text: 'Ingen. Prisen nærmer sig to forskellige tal fra de to sider.', correct: true },
        { text: t`$1100$ kr., for det er prisen for $100$ meter.`, spoken: '1100 kroner, for det er prisen for 100 meter.', correct: false, feedback: t`$P(100)$ er funktionsværdien. Lige under $100$ meter er prisen tæt på $1400$ kr.` },
        { text: t`$1400$ kr., for det nærmer prisen sig nedefra.`, spoken: '1400 kroner, for det nærmer prisen sig nedefra.', correct: false, feedback: t`Lige over $100$ meter er prisen tæt på $1100$ kr., og grænseværdien skal passe på begge sider.` },
        { text: t`$1250$ kr., midt imellem.`, spoken: '1250 kroner, midt imellem.', correct: false, feedback: t`Tæt på $100$ meter er der ingen længder, der koster omkring $1250$ kr.` },
      ],
      explanation: t`Fra venstre nærmer prisen sig $14\cdot 100 = 1400$ kr. og fra højre $11\cdot 100 = 1100$ kr. Intet tal er tæt på begge. Springet kan mærkes: Skal du bruge mere end $\frac{1100}{14} \approx 78{,}6$ meter, er det billigere at købe $100$.`,
    },
    {
      type: 'definition',
      title: 'Ensidige grænseværdier',
      body: t`Ser du kun på $x < x_0$, får du **grænseværdien fra venstre**. Ser du kun på $x > x_0$, får du **grænseværdien fra højre**.`,
      latex: t`\lim_{x \to x_0^-} f(x) \qquad\text{og}\qquad \lim_{x \to x_0^+} f(x)`,
    },
    {
      type: 'theorem',
      title: 'De to sider skal være enige',
      body: t`Grænseværdien $\lim_{x \to x_0} f(x)$ findes, netop når de to ensidige grænseværdier findes og er samme tal.`,
    },
    {
      type: 'widget',
      widget: 'limit',
      fn: '|x|/x',
      x0: 0,
      view: { xMin: -3, xMax: 3, yMin: -1.6, yMax: 1.6 },
      caption: t`$\frac{|x|}{x}$ er $-1$ for $x < 0$ og $1$ for $x > 0$. Uanset hvor tæt på $0$ du kommer, bliver de to sider ikke enige.`,
    },
    {
      type: 'text',
      body: t`I modeller er et spring tit en forenkling. Tændes en spænding på $12$ V til tiden $t = 0$, regner man med $0$ V fra venstre og $12$ V fra højre, selv om det i virkeligheden tager et øjeblik.`,
    },
    {
      type: 'text',
      body: t`Se altid på én side ad gangen, når der står en numerisk værdi, for den skjuler to forskrifter: $|x - 2|$ er $-(x - 2)$ til venstre for $2$ og $x - 2$ til højre.`,
    },
    { type: 'exercise', generator: 'one-sided-limit', difficulty: 2, seed: 692, title: 'Prøv selv' },
  ],
  continuity: [
    {
      type: 'definition',
      title: 'Kontinuitet',
      body: t`$f$ er **kontinuert i et punkt** $x_0$, hvis grænseværdien findes og er lig med funktionsværdien. $f$ er **kontinuert**, hvis det gælder i alle punkter, hvor $f$ er defineret. I et endepunkt, f.eks. $0$ for $\sqrt{x}$, ser du kun på den side, hvor $f$ er defineret.`,
      latex: t`\lim_{x \to x_0} f(x) = f(x_0)`,
    },
    {
      type: 'text',
      body: t`Går det galt, er det som regel på en af tre måder. Ved et *hul* findes grænseværdien, men $f(x_0)$ mangler eller er et andet tal. Ved et *spring* er de to sider ikke enige. Ved en *pol* vokser værdierne numerisk uden grænse. Kun hullet kan repareres: Giv $f$ grænseværdien som værdi i $x_0$.`,
    },
    {
      type: 'theorem',
      title: 'Hvilke funktioner er kontinuerte?',
      body: t`Polynomier, rødder, $\mathrm{e}^x$, $\ln x$, $\sin x$ og $\cos x$ er kontinuerte, hvor de er defineret. Det samme gælder summer, produkter, kvotienter og sammensætninger af dem.`,
    },
    {
      type: 'text',
      body: t`For summer, produkter og kvotienter følger det af regnereglerne for grænseværdier. For en sammensætning $f(g(x))$ går $g(x)$ mod $g(x_0)$, og derfor går $f(g(x))$ mod $f(g(x_0))$. Du behøver altså kun undersøge de steder, hvor forskriften skifter, eller hvor en nævner er $0$.`,
    },
    {
      type: 'example',
      title: 'Vælg konstanten, så grafen hænger sammen',
      problem: t`Lad $f(x) = ax + 1$ for $x < 2$ og $f(x) = x^2 + 3$ for $x \ge 2$. Bestem $a$, så $f$ er kontinuert.`,
      steps: [
        { text: t`Begge forskrifter er kontinuerte, så kun $x = 2$ kan give et problem. Grænseværdien fra venstre er $2a + 1$. Fra højre er den lig med funktionsværdien $f(2) = 2^2 + 3 = 7$.` },
        { text: 'De to sider skal være enige:', latex: t`2a + 1 = 7 \quad\Leftrightarrow\quad a = 3` },
      ],
    },
    { type: 'exercise', generator: 'continuity-parameter', difficulty: 1, seed: 285, title: 'Prøv selv' },
    {
      type: 'text',
      body: t`Hvad kan du bruge en sammenhængende graf til? Tag ligningen $x^3 + x - 4 = 0$. Funktionen $f(x) = x^3 + x - 4$ har $f(1) = -2$ og $f(2) = 6$. Grafen går altså fra den ene side af førsteaksen til den anden, og uden et spring må den skære aksen undervejs.`,
    },
    {
      type: 'theorem',
      title: 'Skæringssætningen',
      body: t`Hvis $f$ er kontinuert på intervallet $[a; b]$, og $f(a)$ og $f(b)$ har hvert sit fortegn, så har $f$ mindst ét nulpunkt mellem $a$ og $b$.`,
    },
    {
      type: 'text',
      body: t`Flere værdier fører dig tættere på: $f(1{,}3) \approx -0{,}50$ og $f(1{,}4) \approx 0{,}14$, så der er en løsning mellem $1{,}3$ og $1{,}4$. Sådan finder du en startværdi til Newtons metode. Fra $x_0 = 1{,}4$ når den $x \approx 1{,}3788$ på to skridt.`,
    },
    {
      type: 'predict',
      id: 'sign-change',
      question: t`Funktionen $g(x) = \frac{1}{x}$ har $g(-1) = -1$ og $g(1) = 1$. Hvad kan du slutte om nulpunkter mellem $-1$ og $1$?`,
      options: [
        { text: t`Ingenting, for $g$ er ikke defineret i $0$.`, spoken: 'Ingenting, for g er ikke defineret i nul.', correct: true },
        { text: 'Der er et nulpunkt, for fortegnet skifter.', correct: false, feedback: t`Fortegnet skifter ved, at grafen springer hen over aksen i $x = 0$. En brøk er kun $0$, når tælleren er $0$, og her er den $1$.` },
        { text: t`Der er et nulpunkt i $x = 0$, midt imellem.`, spoken: 'Der er et nulpunkt i x er nul, midt imellem.', correct: false, feedback: t`$g(0)$ findes ikke, og tæt på $0$ er værdierne alt andet end små: $g(0{,}01) = 100$.` },
      ],
      explanation: t`Skæringssætningen kræver, at funktionen er kontinuert på *hele* intervallet. Husk det, når du leder efter nulpunkter i en tabel: Et fortegnsskift hen over en pol giver ikke et nulpunkt.`,
    },
    {
      type: 'note',
      tone: 'tip',
      body: t`Sætningen lover mindst ét nulpunkt, ikke præcis ét. Og ens fortegn udelukker ikke nulpunkter: $x^2 - 1$ er $3$ i både $-2$ og $2$, men har to nulpunkter imellem.`,
    },
    {
      type: 'text',
      body: t`En differentiabel funktion er altid kontinuert, men det omvendte gælder ikke: $|x|$ er kontinuert i $0$, men hældningen springer fra $-1$ til $1$, så grafen har et knæk. Skal to stykker skinne passe sammen, må både værdien og hældningen stemme, så der hverken er et trin eller et knæk.`,
    },
  ],
  infinity: [
    {
      type: 'predict',
      id: 'highest-power',
      question: t`Hvad går $\frac{3x^2 + 5x}{2x^2 + 1}$ mod, når $x \to \infty$?`,
      options: [
        { text: t`$\frac{3}{2}$`, spoken: 'tre halve', correct: true },
        { text: t`$1$, for både tæller og nævner går mod $\infty$.`, spoken: 'En, for både tæller og nævner går mod uendelig.', correct: false, feedback: t`$\frac{\infty}{\infty}$ er ubestemt. Det afgørende er, hvor hurtigt de vokser i forhold til hinanden.` },
        { text: t`Den vokser uden grænse, for $5x$ får tælleren til at løbe fra nævneren.`, spoken: 'Den vokser uden grænse, for 5 x får tælleren til at løbe fra nævneren.', correct: false, feedback: t`I forhold til $3x^2$ betyder $5x$ mindre og mindre. For $x = 1000$ er det under $0{,}2\,\%$.` },
        { text: t`$\frac{8}{3}$`, spoken: 'otte tredjedele', correct: false, feedback: t`Det er værdien for $x = 1$, hvor $x^2$ og $x$ er lige store. For store $x$ er $x^2$ langt størst.` },
      ],
      explanation: t`Langt ude overdøver $x^2$ de andre led, så brøken ligner $\frac{3x^2}{2x^2} = \frac{3}{2}$. For $x = 10$, $100$ og $1000$ er værdierne cirka $1{,}741$, $1{,}525$ og $1{,}502$.`,
    },
    {
      type: 'derivation',
      title: 'Divider med den højeste potens i nævneren',
      lines: [
        { latex: t`\frac{3x^2 + 5x}{2x^2 + 1} = \frac{3 + \frac{5}{x}}{2 + \frac{1}{x^2}}`, note: t`Divider alle led med $x^2$.` },
        { latex: t`\to \frac{3 + 0}{2 + 0} = \frac{3}{2} \quad \text{for } x \to \infty`, note: t`Et tal divideret med en potens af $x$ går mod $0$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Graderne afgør det',
      body: t`Lad $ax^n$ være leddet af højeste grad i polynomiet $p$ og $bx^m$ det tilsvarende led i $q$. For $x \to \infty$ og for $x \to -\infty$ gælder`,
      latex: t`\frac{p(x)}{q(x)} \to \begin{cases} 0, & n < m \\[2pt] \dfrac{a}{b}, & n = m \end{cases}`,
    },
    {
      type: 'text',
      body: t`Er graden størst i tælleren, vokser brøken numerisk uden grænse. Går $f(x)$ derimod mod et tal $L$, nærmer grafen sig den vandrette linje $y = L$, som kaldes en **vandret asymptote**. Grafen må gerne skære den undervejs.`,
    },
    { type: 'exercise', generator: 'limit-at-infinity', difficulty: 1, seed: 433, title: 'Prøv selv' },
    {
      type: 'example',
      title: 'En rod, når x går mod minus uendelig',
      problem: t`Bestem $\lim_{x \to -\infty} \dfrac{\sqrt{4x^2 + 1}}{x + 3}$.`,
      steps: [
        { text: t`Sæt $x^2$ uden for rodtegnet. Her er $x$ negativ, så $\sqrt{x^2} = |x| = -x$:`, latex: t`\sqrt{4x^2 + 1} = |x|\,\sqrt{4 + \frac{1}{x^2}} = -x\,\sqrt{4 + \frac{1}{x^2}}` },
        { text: t`Forkort med $x$, og lad $x \to -\infty$:`, latex: t`\frac{-x\,\sqrt{4 + \frac{1}{x^2}}}{x\left(1 + \frac{3}{x}\right)} = -\frac{\sqrt{4 + \frac{1}{x^2}}}{1 + \frac{3}{x}} \to -\frac{\sqrt{4}}{1} = -2` },
        { text: t`Fortegnet passer: Roden er positiv, og $x + 3$ er negativ. For $x = -1000$ er brøken cirka $-2{,}006$. For $x \to \infty$ er $|x| = x$, og grænseværdien er $2$, så grafen har en vandret asymptote i hver ende.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Kvadratroden af et kvadrat',
      wrong: t`\sqrt{x^2} = x`,
      right: t`\sqrt{x^2} = |x|`,
      explanation: t`En kvadratrod er aldrig negativ: For $x = -3$ er $\sqrt{(-3)^2} = 3$. Fejlen kan ikke ses, så længe $x$ er positiv, men for $x \to -\infty$ giver den det forkerte fortegn.`,
    },
    {
      type: 'derivation',
      title: 'Uendelig minus uendelig',
      intro: t`I $\sqrt{x^2 + 6x} - x$ vokser begge led uden grænse. Den konjugerede afslører, hvad der er tilbage.`,
      lines: [
        { latex: t`\sqrt{x^2 + 6x} - x = \frac{(x^2 + 6x) - x^2}{\sqrt{x^2 + 6x} + x}`, note: t`Gang og divider med $\sqrt{x^2 + 6x} + x$.` },
        { latex: t`= \frac{6x}{x\left(\sqrt{1 + \frac{6}{x}} + 1\right)}`, note: t`For $x > 0$ er $\sqrt{x^2} = x$.` },
        { latex: t`\to \frac{6}{1 + 1} = 3 \quad \text{for } x \to \infty`, note: t`For $x = 1000$ er forskellen cirka $2{,}996$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Logaritme, potens og eksponentialfunktion',
      body: t`For alle $n > 0$ vokser $\ln x$ langsommere end $x^n$, og $\mathrm{e}^x$ vokser hurtigere:`,
      latex: t`\frac{\ln x}{x^n} \to 0 \quad\text{og}\quad \frac{x^n}{\mathrm{e}^x} \to 0 \quad\text{for } x \to \infty`,
      proofIntro: t`Lad først $n$ være et helt tal. Ellers kan du runde op, for det gør kun $x^n$ større, når $x > 1$.`,
      proof: [
        { latex: t`\mathrm{e}^x > \frac{x^{n+1}}{(n+1)!} \quad \text{for } x > 0`, note: t`Taylorpolynomiet for $\mathrm{e}^x$ har kun positive led, og restleddet er også positivt.` },
        { latex: t`\frac{x^n}{\mathrm{e}^x} < \frac{(n+1)!}{x} \to 0`, note: 'Fakulteten kan være stor, men den er et fast tal.' },
        { latex: t`\frac{\ln x}{x^n} = \frac{u}{\mathrm{e}^{nu}} = \frac{1}{n}\cdot\frac{nu}{\mathrm{e}^{nu}} \to 0`, note: t`Sæt $x = \mathrm{e}^u$, så $\ln x = u$. Så er det igen eksponentialfunktionen, der vinder.` },
      ],
    },
    {
      type: 'text',
      body: t`For $x = 100$ er $\ln x \approx 4{,}6$ og $x^2 = 10^4$, mens $\mathrm{e}^x \approx 2{,}7\cdot 10^{43}$. Også $\mathrm{e}^{0{,}1x}$ vinder over $x^2$, men først langt ude: For $x = 50$ er den meget mindre, og den overhaler først ved $x \approx 90$.`,
    },
    {
      type: 'text',
      body: t`I brøker er metoden derfor den samme som for polynomier: Divider tæller og nævner med det led, der vokser hurtigst.`,
    },
    { type: 'math', latex: t`\frac{2\mathrm{e}^x + x^2}{\mathrm{e}^x + 5} = \frac{2 + \frac{x^2}{\mathrm{e}^x}}{1 + \frac{5}{\mathrm{e}^x}} \to 2 \quad \text{for } x \to \infty` },
    {
      type: 'text',
      body: t`For $x \to -\infty$ er det omvendt. Her går $\mathrm{e}^x$ mod $0$, og det er de andre led, der bestemmer resultatet.`,
    },
    {
      type: 'text',
      body: t`I en model fortæller grænseværdien for $t \to \infty$, hvor det hele ender. Et emne tages ud af en ovn ved $180\,°\mathrm{C}$ og køler af i et værksted på $20\,°\mathrm{C}$. Efter $t$ minutter er temperaturen`,
    },
    { type: 'math', latex: t`T(t) = 20 + 160\,\mathrm{e}^{-0{,}05t} \to 20 \quad \text{for } t \to \infty` },
    {
      type: 'text',
      body: t`Tallet $0{,}05$ bestemmer, hvor hurtigt det går, men ikke hvor det ender. I praksis tager det ikke uendelig lang tid: Efter $100$ minutter er kun $\mathrm{e}^{-5} \approx 0{,}7\,\%$ af temperaturforskellen tilbage, og emnet er cirka $21\,°\mathrm{C}$.`,
    },
    { type: 'exercise', generator: 'limit-at-infinity', difficulty: 2, seed: 692 },
  ],
  vertical: [
    {
      type: 'text',
      body: t`Går nævneren mod $0$, mens tælleren går mod et andet tal, bliver brøken numerisk større end ethvert tal. Så mangler du kun fortegnet, og det kan være forskelligt på de to sider.`,
    },
    {
      type: 'predict',
      id: 'pole-sign',
      question: t`Hvad gør $f(x) = \frac{x - 5}{x - 2}$, når $x$ nærmer sig $2$ fra venstre?`,
      options: [
        { text: t`$f(x)$ går mod $\infty$.`, spoken: 'f af x går mod uendelig.', correct: true },
        { text: t`$f(x)$ går mod $-\infty$, for nævneren er negativ.`, spoken: 'f af x går mod minus uendelig, for nævneren er negativ.', correct: false, feedback: t`Nævneren er ganske rigtigt negativ til venstre for $2$. Men hvilket fortegn har tælleren?` },
        { text: t`$f(x)$ går mod $0$, for nævneren bliver $0$.`, spoken: 'f af x går mod nul, for nævneren bliver nul.', correct: false, feedback: t`Prøv med $x = 1{,}99$. At dividere med et lille tal giver et stort resultat.` },
        { text: t`$f(x)$ går mod $1$, for $x$ går ud mod $x$.`, spoken: 'f af x går mod en, for x går ud mod x.', correct: false, feedback: t`Sådan er det for $x \to \infty$. Her går $x$ mod $2$, hvor tælleren er tæt på $-3$.` },
      ],
      explanation: t`Prøv et tal lige ved siden af. For $x = 1{,}99$ er brøken $\frac{-3{,}01}{-0{,}01} = 301$, og for $x = 2{,}01$ er den $\frac{-2{,}99}{0{,}01} = -299$.`,
    },
    {
      type: 'widget',
      widget: 'limit',
      fn: '(x - 5)/(x - 2)',
      x0: 2,
      view: { xMin: -4, xMax: 8, yMin: -10, yMax: 10 },
      caption: t`Til venstre for $2$ vokser værdierne uden grænse, til højre falder de uden grænse. Langt ude nærmer grafen sig $y = 1$.`,
    },
    {
      type: 'definition',
      title: 'Lodret asymptote',
      body: t`Går $f(x)$ mod $\infty$ eller $-\infty$ fra mindst én af siderne, når $x$ nærmer sig $x_0$, er linjen $x = x_0$ en **lodret asymptote** for grafen. Skyldes det en nævner, der bliver $0$, kaldes $x_0$ en **pol**.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Uendelig er ikke et tal',
      body: t`$\lim f(x) = \infty$ er en kort måde at sige, at værdierne vokser uden grænse. Regnereglerne gælder ikke, for $\infty - \infty$ og $\frac{\infty}{\infty}$ kan ende hvor som helst.`,
    },
    {
      type: 'example',
      title: 'Pol eller hul?',
      problem: t`Undersøg $f(x) = \dfrac{x^2 - x - 2}{x^2 - 4}$ i de punkter, hvor nævneren er $0$.`,
      steps: [
        { text: t`Nævneren er $0$ for $x = 2$ og $x = -2$, men de to punkter er kun *kandidater* til poler. Faktorisér, og forkort for $x \neq 2$:`, latex: t`f(x) = \frac{(x - 2)(x + 1)}{(x - 2)(x + 2)} = \frac{x + 1}{x + 2}` },
        { text: t`I $x = 2$ er der kun et hul, for grænseværdien findes. Sætter man $f(2) = \frac{3}{4}$, er funktionen kontinuert der:`, latex: t`\lim_{x \to 2} f(x) = \frac{2 + 1}{2 + 2} = \frac{3}{4}` },
        { text: t`I $x = -2$ er der en pol, for her går tælleren $x + 1$ mod $-1$. Find fortegnet på hver side:`, latex: t`f(-2{,}01) = \frac{-1{,}01}{-0{,}01} = 101, \qquad f(-1{,}99) = \frac{-0{,}99}{0{,}01} = -99` },
        { text: t`$f(x)$ går altså mod $\infty$ fra venstre og mod $-\infty$ fra højre, og $x = -2$ er den eneste lodrette asymptote.` },
      ],
    },
    { type: 'exercise', generator: 'one-sided-limit', difficulty: 1, seed: 507, title: 'Prøv selv' },
    {
      type: 'text',
      body: t`Der behøver ikke være en brøk: $\ln x$ går mod $-\infty$ for $x \to 0^+$, så andenaksen er lodret asymptote for logaritmen. Og sidder polen i en eksponent, er de to sider vidt forskellige: Fra højre vokser $\mathrm{e}^{1/x}$ uden grænse, men fra venstre går eksponenten mod $-\infty$, og funktionen går mod $0$.`,
    },
  ],
  practice: [
    {
      type: 'text',
      body: 'I den sidste opgave skal to stykker passe sammen både i værdi og i hældning. Begynd med hældningen, for der indgår kun den ene konstant.',
    },
    { type: 'exercise', generator: 'one-sided-limit', difficulty: 2, seed: 174 },
    { type: 'exercise', generator: 'limit-at-infinity', difficulty: 3, seed: 10 },
    { type: 'exercise', generator: 'continuity-parameter', difficulty: 2, seed: 174 },
    { type: 'exercise', generator: 'continuity-parameter', difficulty: 3, seed: 507 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'newton-method', text: 'Et fortegnsskift i en tabel giver den startværdi tæt på nulpunktet, som metoden har brug for.' },
        { kind: 'lesson', id: 'modelling-first-order', text: t`Afkøling og blandingstanke ender i en ligevægt, som er grænseværdien for $t \to \infty$.` },
        { kind: 'lesson', id: 'derivative-concept', text: t`Her bevises det, at en differentiabel funktion er kontinuert, og at $|x|$ ikke er differentiabel i $0$.` },
        { kind: 'lesson', id: 'definite-integral', text: t`Analysens hovedsætning kræver, at integranden er kontinuert i hele intervallet.` },
        { kind: 'formula', id: 'intermediate-value', text: 'Skæringssætningen i formelsamlingen, også i den generelle form, der kaldes mellemværdisætningen.' },
      ],
    },
  ],
};
