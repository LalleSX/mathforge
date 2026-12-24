import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  riemann: [
    {
      type: 'text',
      body: t`Et tog forlader en station, og farten aflæses hvert tiende sekund. Der er ingen formel, kun syv tal. Hvor langt kører toget på det minut?`,
    },
    {
      type: 'math',
      latex: t`\begin{array}{l|ccccccc} t \text{ (s)} & 0 & 10 & 20 & 30 & 40 & 50 & 60 \\ \hline v \text{ (m/s)} & 0 & 8 & 14 & 18 & 20 & 21 & 22 \end{array}`,
    },
    {
      type: 'example',
      title: 'Strækningen ud fra aflæsninger',
      problem: t`Giv en nedre og en øvre grænse for strækningen, når farten vokser hele vejen.`,
      steps: [
        { text: t`Regn med, at toget i hvert tidsrum beholder den fart, det *begynder* med. Så får du for lidt:`, latex: t`10\cdot(0 + 8 + 14 + 18 + 20 + 21) = 810` },
        { text: t`Brug i stedet farten ved *slutningen* af hvert tidsrum. Så får du for meget:`, latex: t`10\cdot(8 + 14 + 18 + 20 + 21 + 22) = 1030` },
        { text: t`Toget kører altså mellem $810$ og $1030$ meter. De to summer har alle led til fælles undtagen $0$ og $22$, så forskellen er $10\cdot(22 - 0) = 220$ meter. Med en aflæsning hvert femte sekund bliver den halveret.` },
      ],
    },
    {
      type: 'text',
      body: t`Hvert led er en fart gange et tidsrum, og på en graf er det arealet af en smal, lodret strimmel. Summen af strimlerne nærmer sig arealet under grafen, når strimlerne bliver smallere. Den idé giver definitionen.`,
    },
    {
      type: 'definition',
      title: 'Det bestemte integral',
      body: t`Lad $f$ være kontinuert på $[a, b]$. Del intervallet i $n$ lige store delintervaller med bredden $\Delta x = \frac{b - a}{n}$, og vælg et tal $x_i$ i hvert af dem. Når $n \to \infty$, nærmer summerne sig ét bestemt tal, uanset hvordan tallene $x_i$ er valgt. Det tal er **det bestemte integral** af $f$ fra $a$ til $b$.`,
      latex: t`\int_a^b f(x)\,\mathrm{d}x = \lim_{n \to \infty} \sum_{i=1}^{n} f(x_i)\,\Delta x`,
    },
    {
      type: 'text',
      body: t`Tallene $a$ og $b$ er den nedre og den øvre **grænse**. Integraltegnet er et langt S for sum, og $\mathrm{d}x$ minder om bredden $\Delta x$. Vælger du venstre endepunkt i hvert delinterval, får du en **venstresum**. Med det højre får du en **højresum** og med midtpunktet en **midtpunktssum**.`,
    },
    {
      type: 'predict',
      id: 'doubling',
      question: t`Integralet $\int_0^3 x^2\,\mathrm{d}x$ er præcis $9$. Med $n = 10$ er venstresummen ca. $1{,}31$ for lille, og midtpunktssummen er $0{,}0225$ for lille. Hvad sker der omtrent med de to fejl, når $n$ fordobles til $20$?`,
      options: [
        { text: 'Begge fejl halveres.', correct: false, feedback: t`Det passer for venstresummen. I midtpunktssummen er strimlen for høj i den ene halvdel og for lav i den anden, så det meste går ud. Prøv i figuren.` },
        { text: 'Venstresummens fejl halveres, og midtpunktssummens bliver fire gange mindre.', correct: true },
        { text: 'Begge fejl bliver fire gange mindre.', correct: false, feedback: t`I venstresummen mangler der en lille trekant over hver strimmel. Halv bredde og halv højde giver en fjerdedel af arealet, men der er også dobbelt så mange trekanter.` },
        { text: 'Fejlene bliver næsten ikke mindre, for de fleste strimler er allerede smalle.', correct: false, feedback: t`Der er stadig en mærkbar fejl på $1{,}31$ i venstresummen. Skift $n$ fra $10$ til $20$ i figuren.` },
      ],
      explanation: t`Venstresummens fejl går fra $1{,}305$ til ca. $0{,}664$ og midtpunktssummens fra $0{,}0225$ til ca. $0{,}0056$.`,
    },
    {
      type: 'widget',
      widget: 'riemann',
      fn: 'x^2',
      a: 0,
      b: 3,
      n: 10,
      rule: 'left',
      view: { xMin: -0.5, xMax: 3.5, yMin: -1.5, yMax: 10 },
      caption: t`Arealet under $f(x) = x^2$ fra $0$ til $3$. Skift mellem $n = 10$ og $n = 20$, og sammenlign forskellene i tabellen. Vælg også midtpunkt og trapez.`,
    },
    {
      type: 'text',
      body: t`Fejlen i venstre- og højresummen er altså omtrent proportional med $\frac{1}{n}$. For midtpunktssummen og **trapezsummen**, som er gennemsnittet af venstre- og højresummen, er den proportional med $\frac{1}{n^2}$. Én decimal mere koster ti gange så mange strimler i en venstresum, men kun godt tre gange så mange i en midtpunktssum.`,
    },
  ],
  fundamental: [
    {
      type: 'text',
      body: t`Definitionen forklarer, hvad integralet *er*, men den er besværlig at regne med. Der er en genvej, som bruger stamfunktioner. For at se, hvorfor den virker, holder vi den nedre grænse fast og lader den øvre variere. Så får vi en ny funktion, **arealfunktionen**: $A(x) = \int_a^x f(u)\,\mathrm{d}u$.`,
    },
    {
      type: 'widget',
      widget: 'area',
      fn: 'x^2/4 + 1',
      a: 0,
      b: 2,
      view: { xMin: -0.5, xMax: 3.5, yMin: -0.6, yMax: 4 },
      caption: t`Her er $f(2) = 2$. Flyt den øvre grænse $b$ fra $2$ til $2{,}1$. Arealet vokser med ca. $0{,}205$, altså næsten med en strimmel, der har bredden $0{,}1$ og højden $f(2)$: $2\cdot 0{,}1 = 0{,}2$.`,
    },
    {
      type: 'text',
      body: t`Når $x$ vokser med et lille stykke $h$, vokser arealet med omtrent $f(x)\cdot h$. Differenskvotienten $\frac{A(x + h) - A(x)}{h}$ er derfor omtrent $f(x)$, og tilnærmelsen bliver bedre, jo mindre $h$ er. Arealfunktionens afledte er altså $f(x)$, så arealfunktionen er en stamfunktion til $f$.`,
    },
    {
      type: 'theorem',
      title: 'Analysens hovedsætning',
      body: t`Lad $f$ være kontinuert på et interval, der indeholder $a$ og $b$. Så er $A(x) = \int_a^x f(u)\,\mathrm{d}u$ en stamfunktion til $f$ på intervallet, og for *enhver* stamfunktion $F$ til $f$ er`,
      latex: t`\int_a^b f(x)\,\mathrm{d}x = F(b) - F(a).`,
      proofIntro: t`Lad $h > 0$, og lad $m$ og $M$ være den mindste og den største værdi af $f$ mellem $x$ og $x + h$. De findes, fordi $f$ er kontinuert. Den nye strimmel har bredden $h$ og ligger mellem to rektangler med højderne $m$ og $M$:`,
      proof: [
        { latex: t`m\cdot h \le A(x + h) - A(x) \le M\cdot h` },
        { latex: t`m \le \frac{A(x + h) - A(x)}{h} \le M`, note: t`Når $h \to 0$, går både $m$ og $M$ mod $f(x)$, igen fordi $f$ er kontinuert. For $h < 0$ går det på samme måde.` },
        { latex: t`A'(x) = f(x)`, note: t`Så $A$ er en stamfunktion til $f$.` },
        { latex: t`A(x) = F(x) + C`, note: t`To stamfunktioner på et interval afviger kun med en konstant.` },
        { latex: t`A(a) = 0 \quad\Rightarrow\quad C = -F(a)`, note: t`Fra $a$ til $a$ er der intet areal.` },
        { latex: t`\int_a^b f(x)\,\mathrm{d}x = A(b) = F(b) - F(a)` },
      ],
    },
    {
      type: 'text',
      body: t`Du kan frit vælge stamfunktion, for konstanten går ud: $\bigl(F(b) + C\bigr) - \bigl(F(a) + C\bigr) = F(b) - F(a)$. Et ubestemt integral er en samling af funktioner og skal have $+\,C$. Et bestemt integral er et tal og skal ikke have det.`,
    },
    {
      type: 'predict',
      id: 'area-derivative',
      question: t`Funktionen $A$ er givet ved $A(x) = \int_0^x \mathrm{e}^{-u^2}\,\mathrm{d}u$. Hvad er $A'(x)$?`,
      options: [
        { text: t`$\mathrm{e}^{-x^2}$`, spoken: 'e opløftet til minus x i anden', correct: true },
        { text: t`$-2x\,\mathrm{e}^{-x^2}$`, spoken: 'minus to x gange e opløftet til minus x i anden', correct: false, feedback: t`Det er integrandens afledte. Vi søger den afledte af arealet, og den er integranden selv.` },
        { text: t`$\mathrm{e}^{-x^2} - 1$`, spoken: 'e opløftet til minus x i anden minus en', correct: false, feedback: t`Du har indsat begge grænser i integranden. $A(x) = F(x) - F(0)$, og tallet $F(0)$ forsvinder, når du differentierer.` },
        { text: 'Det kan ikke afgøres, for integranden har ingen stamfunktion, der kan skrives op.', correct: false, feedback: t`Du behøver ikke at kunne skrive den op. $A$ *er* en stamfunktion, og det fortæller, hvad dens afledte er.` },
      ],
      explanation: t`Integranden er kontinuert, så hovedsætningen giver $A'(x) = \mathrm{e}^{-x^2}$ direkte.`,
    },
  ],
  computing: [
    {
      type: 'text',
      body: t`Forskellen $F(b) - F(a)$ skrives med kantede parenteser, så du kan notere stamfunktionen, før du indsætter: $\bigl[F(x)\bigr]_a^b = F(b) - F(a)$. Rækkefølgen er altid den øvre grænse først.`,
    },
    {
      type: 'example',
      title: 'Stamfunktion, øvre, nedre',
      problem: t`Beregn $\int_0^1 (6x^2 + \mathrm{e}^x)\,\mathrm{d}x$.`,
      steps: [
        { text: 'Find en stamfunktion, og sæt den i kantet parentes:', latex: t`\int_0^1 (6x^2 + \mathrm{e}^x)\,\mathrm{d}x = \left[2x^3 + \mathrm{e}^x\right]_0^1` },
        { text: 'Indsæt begge grænser. Sæt parentes om den nedre:', latex: t`= (2 + \mathrm{e}) - (0 + \mathrm{e}^0) = 2 + \mathrm{e} - 1` },
        { text: t`Skriv det eksakte resultat først og decimaltallet bagefter:`, latex: t`= 1 + \mathrm{e} \approx 3{,}72` },
      ],
    },
    {
      type: 'predict',
      id: 'sine-quarter',
      question: t`Hvad er $\int_0^{\pi/2} \sin x\,\mathrm{d}x$?`,
      options: [
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`Det får du, hvis du tror, at den nedre grænse $0$ ikke bidrager. Men $-\cos 0 = -1$.` },
        { text: t`$-1$`, spoken: 'minus en', correct: false, feedback: t`Enten er grænserne byttet om, eller også mangler minusset i $-\cos x$. Og $\sin x$ er ikke negativ her, så integralet kan ikke være det.` },
        { text: t`$1$`, spoken: 'en', correct: true },
        { text: t`$\frac{\pi}{2}$`, spoken: 'pi halve', correct: false, feedback: t`Det er arealet af et rektangel med højden $1$. Grafen ligger under det det meste af vejen.` },
      ],
      explanation: t`$\left[-\cos x\right]_0^{\pi/2} = -\cos\frac{\pi}{2} - (-\cos 0) = 0 + 1 = 1$.`,
    },
    {
      type: 'mistake',
      title: 'Grænsen 0 giver ikke altid 0',
      wrong: t`\int_0^1 \mathrm{e}^{2x}\,\mathrm{d}x = \frac{1}{2}\mathrm{e}^2`,
      right: t`\int_0^1 \mathrm{e}^{2x}\,\mathrm{d}x = \frac{1}{2}\mathrm{e}^2 - \frac{1}{2}\mathrm{e}^0 = \frac{1}{2}(\mathrm{e}^2 - 1)`,
      explanation: t`Efter mange polynomier er det blevet en vane, at $F(0) = 0$. Men $\mathrm{e}^0 = 1$ og $\cos 0 = 1$. Indsæt den nedre grænse hver gang, også når den er $0$.`,
    },
    {
      type: 'theorem',
      title: 'Regler for grænserne',
      body: t`Lad $f$ være kontinuert på et interval, der indeholder $a$, $b$ og $c$. Så gælder`,
      latex: t`\begin{aligned} \int_b^a f(x)\,\mathrm{d}x &= -\int_a^b f(x)\,\mathrm{d}x \\ \int_a^c f(x)\,\mathrm{d}x &= \int_a^b f(x)\,\mathrm{d}x + \int_b^c f(x)\,\mathrm{d}x \end{aligned}`,
      proofIntro: t`Den sidste regel hedder **indskudsreglen**. Begge følger af hovedsætningen:`,
      proof: [
        { latex: t`F(a) - F(b) = -\bigl(F(b) - F(a)\bigr)` },
        { latex: t`\bigl(F(b) - F(a)\bigr) + \bigl(F(c) - F(b)\bigr) = F(c) - F(a)`, note: t`$F(b)$ går ud. Tallet $b$ behøver ikke at ligge mellem $a$ og $c$.` },
      ],
    },
    {
      type: 'example',
      title: 'Del, hvor forskriften skifter',
      problem: t`Beregn $\int_0^3 |x - 1|\,\mathrm{d}x$.`,
      steps: [
        { text: t`$|x - 1|$ er $1 - x$ for $x \le 1$ og $x - 1$ for $x \ge 1$. Del ved $x = 1$:`, latex: t`\int_0^1 (1 - x)\,\mathrm{d}x + \int_1^3 (x - 1)\,\mathrm{d}x` },
        { text: 'Beregn hvert stykke for sig:', latex: t`\left[x - \frac{1}{2}x^2\right]_0^1 + \left[\frac{1}{2}x^2 - x\right]_1^3 = \frac{1}{2} + \left(\frac{3}{2} + \frac{1}{2}\right) = \frac{5}{2}` },
        { text: t`Kontrol: Arealet består af to trekanter, $\frac{1}{2}\cdot 1\cdot 1 + \frac{1}{2}\cdot 2\cdot 2 = \frac{5}{2}$.` },
      ],
    },
    { type: 'exercise', generator: 'definite-integral', difficulty: 1, seed: 1, title: 'Prøv selv' },
    { type: 'exercise', generator: 'definite-integral', difficulty: 2, seed: 4, title: 'Prøv selv' },
  ],
  signed: [
    {
      type: 'predict',
      id: 'full-sine',
      question: t`Se på $\sin x$ over en hel periode, fra $0$ til $2\pi$. Hvad er integralet, og hvad er arealet mellem grafen og $x$-aksen?`,
      options: [
        { text: t`Begge er $4$.`, spoken: 'Begge er fire.', correct: false, feedback: t`Arealet er rigtigt. Men for $\pi < x < 2\pi$ er $\sin x$ negativ, og så er leddene $f(x_i)\,\Delta x$ i summen det også.` },
        { text: t`Begge er $0$.`, spoken: 'Begge er nul.', correct: false, feedback: t`Integralet er rigtigt. Men et areal kan ikke være $0$, når der tydeligvis er et område.` },
        { text: t`Integralet er $0$, og arealet er $4$.`, spoken: 'Integralet er nul, og arealet er fire.', correct: true },
        { text: t`Begge er $2$.`, spoken: 'Begge er to.', correct: false, feedback: t`$2$ er arealet af den første bue alene. Hvad sker der fra $\pi$ til $2\pi$?` },
      ],
      explanation: t`Hver bue har arealet $\left[-\cos x\right]_0^{\pi} = 1 + 1 = 2$. Den første tæller positivt i integralet og den anden negativt: $2 - 2 = 0$. Arealet er $2 + 2 = 4$.`,
    },
    {
      type: 'widget',
      widget: 'area',
      fn: 'sin(x)',
      a: 0,
      b: 2 * Math.PI,
      view: { xMin: -0.5, xMax: 7, yMin: -1.6, yMax: 1.6 },
      caption: t`Det, der ligger under aksen, trækkes fra i integralet, men lægges til i arealet. Find de to øvre grænser, hvor integralet er ca. $1$.`,
    },
    {
      type: 'theorem',
      title: 'Integral og areal',
      body: t`Lad $f$ være kontinuert på $[a, b]$, og lad $A$ være arealet mellem grafen og $x$-aksen. Hvis $f$ ikke skifter fortegn i intervallet, er`,
      latex: t`A = \begin{cases} \int_a^b f(x)\,\mathrm{d}x & \text{når } f(x) \ge 0 \\ -\int_a^b f(x)\,\mathrm{d}x & \text{når } f(x) \le 0 \end{cases}`,
    },
    {
      type: 'text',
      body: t`Skifter $f$ fortegn, så find nulpunkterne, del intervallet dér, og læg arealerne af stykkerne sammen. Er $f$ en hastighed, er integralet forskydningen, mens arealet er den vej, der er tilbagelagt.`,
    },
    {
      type: 'example',
      title: 'Forskydning og tilbagelagt vej',
      problem: t`En slæde kører frem og tilbage på en skinne med hastigheden $v(t) = 3t^2 - 12t + 9$ (cm/s) for $0 \le t \le 4$ (s). Hvor langt er den fra sit udgangspunkt til sidst, og hvor langt har den kørt i alt?`,
      steps: [
        { text: t`Forskydningen er integralet af hastigheden, for ture tilbage tæller negativt:`, latex: t`\int_0^4 v(t)\,\mathrm{d}t = \left[t^3 - 6t^2 + 9t\right]_0^4 = 4` },
        { text: 'Slæden vender, hvor hastigheden er nul:', latex: t`3t^2 - 12t + 9 = 3(t - 1)(t - 3) = 0 \quad\Leftrightarrow\quad t = 1 \text{ eller } t = 3` },
        { text: t`Med $s(t) = t^3 - 6t^2 + 9t$ er $s(0) = 0$, $s(1) = 4$, $s(3) = 0$ og $s(4) = 4$. De tre stykker er derfor`, latex: t`s(1) - s(0) = 4, \qquad s(3) - s(1) = -4, \qquad s(4) - s(3) = 4` },
        { text: t`Slæden ender $4$ cm fra udgangspunktet, men har kørt $4 + 4 + 4 = 12$ cm.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Numerisk værdi til sidst er for sent',
      wrong: t`A = \left|\int_0^4 v(t)\,\mathrm{d}t\right| = 4`,
      right: t`A = 4 + |-4| + 4 = 12`,
      explanation: t`Når integralet er regnet ud, er de positive og negative stykker allerede gået ud mod hinanden. Tag den numeriske værdi af hvert stykke, før du lægger sammen.`,
    },
    { type: 'exercise', generator: 'area-between-graphs', difficulty: 1, seed: 1, title: 'Prøv selv' },
  ],
  between: [
    {
      type: 'text',
      body: t`Området mellem to grafer kan også deles i smalle strimler. En strimmel når fra den nederste graf til den øverste, så dens højde er $f(x) - g(x)$. Det gælder også, når en af graferne ligger under $x$-aksen, for højden er stadig forskellen på de to funktionsværdier.`,
    },
    {
      type: 'theorem',
      title: 'Areal mellem to grafer',
      body: t`Lad $f$ og $g$ være kontinuerte, og lad $f(x) \ge g(x)$ for alle $x$ i $[a, b]$. Området mellem graferne fra $a$ til $b$ har arealet`,
      latex: t`A = \int_a^b \bigl(f(x) - g(x)\bigr)\,\mathrm{d}x.`,
    },
    {
      type: 'widget',
      widget: 'area',
      fn: '4 - x^2',
      lower: 'x^2 - 2x',
      a: -1,
      b: 2,
      view: { xMin: -2.5, xMax: 3.5, yMin: -2.5, yMax: 5 },
      caption: t`Graferne for $f(x) = 4 - x^2$ og $g(x) = x^2 - 2x$ mødes i $x = -1$ og $x = 2$. Flyt den øvre grænse forbi $2$, og se, hvad der sker, når $g$ kommer øverst.`,
    },
    {
      type: 'example',
      title: 'Et område mellem to parabler',
      problem: t`Graferne for $f(x) = 4 - x^2$ og $g(x) = x^2 - 2x$ afgrænser et område. Bestem dets areal.`,
      steps: [
        { text: 'Skæringspunkterne er grænserne:', latex: t`4 - x^2 = x^2 - 2x \quad\Leftrightarrow\quad x^2 - x - 2 = 0 \quad\Leftrightarrow\quad x = -1 \text{ eller } x = 2` },
        { text: t`Find ud af, hvilken graf der ligger øverst. For $x = 0$ er $f(0) = 4$ og $g(0) = 0$, så det er $f$ hele vejen mellem skæringspunkterne.` },
        { text: 'Træk den nederste fra den øverste:', latex: t`f(x) - g(x) = 4 - x^2 - (x^2 - 2x) = 4 + 2x - 2x^2` },
        { text: 'Integrér:', latex: t`A = \left[4x + x^2 - \frac{2}{3}x^3\right]_{-1}^{2} = \frac{20}{3} - \left(-\frac{7}{3}\right) = 9` },
      ],
    },
    {
      type: 'mistake',
      title: 'Glem ikke parentesen om den nederste funktion',
      wrong: t`f(x) - g(x) = 4 - x^2 - x^2 - 2x`,
      right: t`\begin{aligned} f(x) - g(x) &= 4 - x^2 - (x^2 - 2x) \\ &= 4 - x^2 - x^2 + 2x \end{aligned}`,
      explanation: t`Minusset gælder begge led i $g(x)$. Uden parentesen bliver resultatet $3$ i stedet for $9$. Kontrollér differensen ved skæringspunkterne: Dér skal den være $0$.`,
    },
    {
      type: 'text',
      body: t`Krydser graferne hinanden inde i intervallet, bytter de plads, og $f(x) - g(x)$ skifter fortegn. For $x^3$ og $x$ er $\int_{-1}^{1} (x^3 - x)\,\mathrm{d}x = 0$, selv om de to områder tilsammen har arealet $\frac{1}{4} + \frac{1}{4} = \frac{1}{2}$. Del derfor ved hvert skæringspunkt, ligesom du deler ved nulpunkterne, når den ene graf er $x$-aksen.`,
    },
    { type: 'exercise', generator: 'area-between-graphs', difficulty: 2, seed: 4, title: 'Prøv selv' },
  ],
  mean: [
    {
      type: 'text',
      body: t`Gennemsnittet af $n$ målinger er deres sum divideret med $n$. Hvad er gennemsnittet af en størrelse, der ændrer sig hele tiden? Tag $n$ værdier med afstanden $\Delta x = \frac{b - a}{n}$. Så er $\frac{1}{n} = \frac{\Delta x}{b - a}$, og gennemsnittet er $\frac{1}{b - a}\sum f(x_i)\,\Delta x$. Når $n \to \infty$, bliver summen til et integral.`,
    },
    {
      type: 'definition',
      title: 'Middelværdi',
      body: t`Lad $f$ være kontinuert på $[a, b]$. Tallet $m$ er **middelværdien** af $f$ på intervallet.`,
      latex: t`m = \frac{1}{b - a}\int_a^b f(x)\,\mathrm{d}x`,
    },
    {
      type: 'text',
      body: t`Ganger du med $b - a$, står der $m\cdot(b - a) = \int_a^b f(x)\,\mathrm{d}x$. Et rektangel med højden $m$ dækker altså lige så stort et areal som grafen.`,
    },
    {
      type: 'example',
      title: 'Energi fra et solpanel',
      problem: t`På en skyfri dag leverer et solpanel effekten $P(t) = 300\sin\left(\frac{\pi t}{12}\right)$ (W), hvor $t$ er antallet af timer efter solopgang, og $0 \le t \le 12$. Bestem energien og middeleffekten.`,
      steps: [
        { text: t`Hvert led i summen er en effekt gange et tidsrum. Integralets enhed er derfor watt gange timer, altså en energi i wattimer:`, latex: t`E = \int_0^{12} 300\sin\left(\frac{\pi t}{12}\right)\mathrm{d}t = \left[-\frac{3600}{\pi}\cos\left(\frac{\pi t}{12}\right)\right]_0^{12}` },
        { text: t`$\cos\pi = -1$ og $\cos 0 = 1$. Resultatet er ca. $2{,}3$ kWh:`, latex: t`E = \frac{3600}{\pi} + \frac{3600}{\pi} = \frac{7200}{\pi} \approx 2292` },
        { text: t`Divider med de $12$ timer for at få middeleffekten i watt:`, latex: t`m = \frac{1}{12}\cdot\frac{7200}{\pi} = \frac{600}{\pi} \approx 191` },
        { text: t`Kontrol: $191$ W ligger mellem $0$ W og topværdien $300$ W. Gennemsnittet af de to endeværdier ville derimod give $0$ W.` },
      ],
    },
    {
      type: 'predict',
      id: 'mean-sine-squared',
      question: t`Middelværdien af $\sin x$ over en hel periode er $0$. Hvad er middelværdien af $\sin^2 x$?`,
      options: [
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`Et kvadrat er aldrig negativt, og $\sin^2 x$ er kun $0$ i enkelte punkter. Så er middelværdien positiv.` },
        { text: t`$\frac{1}{2}$`, spoken: 'en halv', correct: true },
        { text: t`$\frac{1}{\sqrt{2}}$`, spoken: 'en divideret med kvadratroden af to', correct: false, feedback: t`Det er kvadratroden af middelværdien. Den får du brug for om lidt.` },
        { text: t`$1$`, spoken: 'en', correct: false, feedback: t`Det er den største værdi. Middelværdien ligger under den, for $\sin^2 x$ er mindre end $1$ næsten overalt.` },
      ],
      explanation: t`$\sin^2 x = \frac{1}{2}\bigl(1 - \cos(2x)\bigr)$. Leddet med cosinus har middelværdien $0$ over en hel periode, så der er $\frac{1}{2}$ tilbage.`,
    },
    {
      type: 'widget',
      widget: 'area',
      fn: 'sin(x)^2',
      lower: '1/2',
      a: 0,
      b: Math.PI,
      view: { xMin: -0.4, xMax: 3.6, yMin: -0.3, yMax: 1.3 },
      caption: t`$f(x) = \sin^2 x$ og linjen $y = \frac{1}{2}$. Toppen over linjen fylder præcis lige så meget som hullerne under den. Derfor er $\frac{1}{2}$ middelværdien.`,
    },
    {
      type: 'example',
      title: 'Hvorfor netspændingen hedder 230 volt',
      problem: t`Spændingen i en stikkontakt er $u(t) = 325\sin(100\pi t)$ (V). Hvilken jævnspænding $U$ afsætter i gennemsnit lige så stor effekt i en modstand $R$?`,
      steps: [
        { text: t`Effekten er $\frac{u^2}{R}$. Perioden er $T = \frac{2\pi}{100\pi} = 0{,}02$ s, så middeleffekten er`, latex: t`\frac{1}{0{,}02}\int_0^{0{,}02} \frac{325^2\sin^2(100\pi t)}{R}\,\mathrm{d}t` },
        { text: t`Konstanterne kan sættes uden for integralet, og middelværdien af $\sin^2$ over en periode er $\frac{1}{2}$:`, latex: t`\frac{325^2}{R}\cdot\frac{1}{2}` },
        { text: t`Jævnspændingen $U$ afsætter effekten $\frac{U^2}{R}$. Sæt de to lig hinanden:`, latex: t`\frac{U^2}{R} = \frac{325^2}{2R} \quad\Rightarrow\quad U = \frac{325}{\sqrt{2}} \approx 230` },
        { text: t`$U$ kaldes **effektivværdien**. Den er kvadratroden af middelværdien af kvadratet, på engelsk *root mean square* (RMS).` },
      ],
    },
    { type: 'exercise', generator: 'definite-integral', difficulty: 4, seed: 4, title: 'Prøv selv' },
  ],
  practice: [
    { type: 'exercise', generator: 'definite-integral', difficulty: 2, seed: 1 },
    { type: 'exercise', generator: 'area-between-graphs', difficulty: 3, seed: 29 },
    { type: 'exercise', generator: 'definite-integral', difficulty: 4, seed: 9 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'integration-methods', text: 'Næste skridt er de integraler, hvor stamfunktionen ikke kan aflæses i tabellen.' },
        { kind: 'lesson', id: 'euler-method', text: t`Bruger du Eulers metode på $y' = f(x)$, lægger hvert skridt $f(x_n)\cdot h$ til. Resultatet er præcis en venstresum, og derfor halveres fejlen også dér, når skridtlængden halveres.` },
        { kind: 'lesson', id: 'newton-method', text: t`Er arealet kendt og grænsen ukendt, står grænsen i en ligning som $F(b) - F(0) = 5$. Den må du ofte løse numerisk.` },
        { kind: 'lesson', id: 'modelling-oscillation', text: t`Farten i en udæmpet svingning er en sinusfunktion. Den gennemsnitlige bevægelsesenergi findes derfor med middelværdien af $\sin^2$, ligesom middeleffekten fra en stikkontakt.` },
        { kind: 'formula', id: 'fundamental-theorem', text: 'Analysens hovedsætning i formelsamlingen.' },
      ],
    },
  ],
};
