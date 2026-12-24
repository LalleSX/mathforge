import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  inverse: [
    {
      type: 'text',
      body: t`$\mathrm{e}^x$ svarer på spørgsmålet: Hvad bliver resultatet, når eksponenten er $x$? I praksis er det ofte omvendt. Du kender resultatet og mangler eksponenten: Hvornår er der $1$ V tilbage på kondensatoren? Hvor lang tid går der, før forbruget er fordoblet? Det spørgsmål svarer logaritmen på.`,
    },
    {
      type: 'definition',
      title: 'Den naturlige logaritme',
      body: t`Lad $x > 0$. **Den naturlige logaritme** $\ln x$ er den eksponent, som $\mathrm{e}$ skal opløftes i for at give $x$.`,
      latex: t`y = \ln x \quad\Leftrightarrow\quad \mathrm{e}^y = x`,
    },
    {
      type: 'derivation',
      title: 'Følger direkte af definitionen',
      lines: [
        { latex: t`\ln 1 = 0, \qquad \ln\mathrm{e} = 1`, note: t`For $\mathrm{e}^0 = 1$, og $\mathrm{e}^1 = \mathrm{e}$.` },
        { latex: t`\ln\left(\mathrm{e}^x\right) = x`, note: t`Hvilken eksponent giver $\mathrm{e}^x$? Det gør $x$. Det gælder for alle $x$.` },
        { latex: t`\mathrm{e}^{\ln x} = x`, note: t`Her står netop den eksponent, der giver $x$. Det gælder kun for $x > 0$.` },
      ],
    },
    {
      type: 'widget',
      widget: 'inverse',
      fn: 'exp(x)',
      x0: 1,
      view: { xMin: -3, xMax: 5, yMin: -3, yMax: 5 },
      caption: t`$\ln x$ er den omvendte funktion til $\mathrm{e}^x$. De bytter om på $x$ og $y$, så graferne er hinandens spejlbilleder i linjen $y = x$. Flyt punktet mod venstre: $\mathrm{e}^x$ kommer tæt på $0$, men bliver aldrig $0$ eller negativ. Derfor findes $\ln x$ kun for $x > 0$.`,
    },
    {
      type: 'mistake',
      title: 'Et minus kan ikke flyttes ud af logaritmen',
      wrong: t`\ln(-2) = -\ln 2`,
      right: t`\ln\frac{1}{2} = -\ln 2`,
      explanation: t`$\ln(-2)$ findes ikke, for ingen eksponent gør $\mathrm{e}^y$ negativ. Det er eksponenten *selv*, der kan være negativ, og så er resultatet mindre end $1$: $\mathrm{e}^{-0{,}693} \approx \frac{1}{2}$.`,
    },
    {
      type: 'predict',
      id: 'slow-growth',
      question: t`Tegn grafen for $\ln x$ med $1$ cm som enhed på begge akser, og følg den $1$ km mod højre. Hvor højt over førsteaksen er du så?`,
      options: [
        { text: t`Ca. $3$ m`, spoken: 'Cirka tre meter', correct: false, feedback: t`Så højt når grafen for $\sqrt{x}$. Logaritmen vokser langsommere end enhver rod.` },
        { text: 'Grafen flader ud og når aldrig over 10 cm.', correct: false, feedback: t`Den bliver fladere og fladere, men den har ingen øvre grænse. $\ln x = 10$ for $x = \mathrm{e}^{10} \approx 22\,000$, altså efter ca. $220$ m.` },
        { text: t`Ca. $5$ cm`, spoken: 'Cirka fem centimeter', correct: false, feedback: t`$5$ er eksponenten, når grundtallet er $10$. $\mathrm{e}$ er mindre end $10$, så eksponenten skal være større.` },
        { text: t`Ca. $12$ cm`, spoken: 'Cirka tolv centimeter', correct: true },
      ],
      explanation: t`$1$ km er $100\,000$ cm, og $\ln 100\,000 \approx 11{,}5$. Fortsætter du til $1000$ km, er højden kun vokset til ca. $18{,}4$ cm. Logaritmen vokser uden grænse, men meget langsomt.`,
    },
    { type: 'exercise', generator: 'logarithm-rules', difficulty: 2, seed: 6, title: 'Prøv selv' },
  ],
  rules: [
    {
      type: 'text',
      body: t`Når du ganger to potenser, lægger du eksponenterne sammen: $\mathrm{e}^p\cdot\mathrm{e}^q = \mathrm{e}^{p+q}$. En logaritme *er* en eksponent, så logaritmerne arver reglerne fra potenserne.`,
    },
    {
      type: 'predict',
      id: 'quotient',
      question: t`Hvad er $\dfrac{\ln 8}{\ln 2}$?`,
      options: [
        { text: t`$3$`, spoken: 'tre', correct: true },
        { text: t`$4$`, spoken: 'fire', correct: false, feedback: t`$\ln$ er navnet på en funktion og ikke en faktor, så den kan ikke forkortes væk.` },
        { text: t`$\ln 4$`, spoken: 'logaritmen af fire', correct: false, feedback: t`$\ln\frac{8}{2} = \ln 4$ er logaritmen *af* en brøk. Her står en brøk *af* logaritmer.` },
      ],
      explanation: t`$8 = 2^3 = \left(\mathrm{e}^{\ln 2}\right)^3 = \mathrm{e}^{3\ln 2}$, så $\ln 8 = 3\ln 2$, og brøken er $3$. Den svarer på spørgsmålet: Hvilken eksponent skal $2$ have for at give $8$?`,
    },
    {
      type: 'theorem',
      title: 'Regneregler for logaritmer',
      body: t`Lad $a$ og $b$ være positive, og lad $r$ være et vilkårligt tal. Så er`,
      latex: t`\begin{aligned} \ln(a\cdot b) &= \ln a + \ln b \\ \ln\frac{a}{b} &= \ln a - \ln b \\ \ln\left(a^r\right) &= r\cdot\ln a \end{aligned}`,
      proofIntro: t`Skriv tallene som potenser: $a = \mathrm{e}^p$ og $b = \mathrm{e}^q$ med $p = \ln a$ og $q = \ln b$. Brug potensreglerne, og aflæs eksponenten.`,
      proof: [
        { latex: t`a\cdot b = \mathrm{e}^p\cdot\mathrm{e}^q = \mathrm{e}^{p+q}`, note: t`Altså er $\ln(a\cdot b) = p + q = \ln a + \ln b$.` },
        { latex: t`\frac{a}{b} = \frac{\mathrm{e}^p}{\mathrm{e}^q} = \mathrm{e}^{p-q}`, note: t`Altså er $\ln\frac{a}{b} = p - q = \ln a - \ln b$.` },
        { latex: t`a^r = \left(\mathrm{e}^p\right)^r = \mathrm{e}^{r\cdot p}`, note: t`Altså er $\ln\left(a^r\right) = r\cdot p = r\cdot\ln a$.` },
      ],
    },
    {
      type: 'example',
      title: 'Saml til én logaritme',
      problem: t`Skriv $3\ln 2 - \ln 6 + \frac{1}{2}\ln 9$ som logaritmen af ét tal.`,
      steps: [
        { text: 'Flyt tallene foran logaritmerne op som eksponenter:', latex: t`\ln\left(2^3\right) - \ln 6 + \ln\left(9^{1/2}\right) = \ln 8 - \ln 6 + \ln 3` },
        { text: 'Plus bliver til gange, og minus bliver til en brøk:', latex: t`\ln\frac{8\cdot 3}{6} = \ln 4` },
      ],
    },
    {
      type: 'mistake',
      title: 'Tallet foran logaritmen skal op som eksponent',
      wrong: t`\mathrm{e}^{2\ln x} = 2x`,
      right: t`\mathrm{e}^{2\ln x} = \mathrm{e}^{\ln(x^2)} = x^2`,
      explanation: t`$\mathrm{e}$ og $\ln$ ophæver kun hinanden, når der ikke står noget imellem dem. Udtrykket møder du igen i differentialligninger: For $y' + \frac{2}{x}\,y = 5x^2$ med $x > 0$ er den integrerende faktor netop $\mathrm{e}^{2\ln x} = x^2$.`,
    },
    {
      type: 'mistake',
      title: 'Der er ingen regel for logaritmen af en sum',
      wrong: t`\ln(x + 3) = \ln x + \ln 3`,
      right: t`\ln(3x) = \ln x + \ln 3`,
      explanation: t`Det er *produktet*, der bliver til en sum, og ikke omvendt. Man kan ikke aflæse en fælles eksponent i $\mathrm{e}^p + \mathrm{e}^q$, så $\ln(x + 3)$ må blive stående. Er du i tvivl, så prøv med tal: $\ln(1 + 1) \approx 0{,}69$, men $\ln 1 + \ln 1 = 0$.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Kun for positive tal',
      body: t`$\ln\left(x^2\right) = 2\ln x$ gælder kun for $x > 0$. For negative $x$ findes venstre side, men ikke højre. Når du samler logaritmer i en ligning, kan der derfor komme løsninger til, som ikke hører med.`,
    },
    { type: 'exercise', generator: 'logarithm-rules', difficulty: 1, seed: 24, title: 'Prøv selv' },
  ],
  equations: [
    {
      type: 'text',
      body: t`En ukendt i eksponenten kan ikke isoleres med plus, minus, gange og division. Men $\ln$ henter den ned, for $\ln\left(\mathrm{e}^u\right) = u$. Isolér først potensen, og tag så $\ln$ på begge sider. Det ændrer ikke løsningerne, for to positive tal er ens, netop når deres logaritmer er ens.`,
    },
    {
      type: 'example',
      title: 'Hvornår er kondensatoren ladet op til 9 V?',
      problem: t`En kondensator bliver ladet op fra en strømforsyning på $12$ V. Spændingen over den er $U(t) = 12\left(1 - \mathrm{e}^{-\frac{t}{4{,}7}}\right)$ volt efter $t$ sekunder. Hvornår er den $9$ V?`,
      steps: [
        { text: 'Isolér potensen:', latex: t`1 - \mathrm{e}^{-\frac{t}{4{,}7}} = \frac{9}{12} \quad\Leftrightarrow\quad \mathrm{e}^{-\frac{t}{4{,}7}} = \frac{1}{4}` },
        { text: t`Tag $\ln$ på begge sider:`, latex: t`-\frac{t}{4{,}7} = \ln\frac{1}{4} = -\ln 4` },
        { text: t`Isolér $t$:`, latex: t`t = 4{,}7\cdot\ln 4 \approx 6{,}5` },
        { text: t`Spændingen er $9$ V efter ca. $6{,}5$ s. Det er to halveringstider: Der mangler først $12$ V, så $6$ V og så $3$ V.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Potensen skal stå alene først',
      wrong: t`\ln\left(2\mathrm{e}^{3x} + 5\right) = \ln 2 + 3x + \ln 5`,
      right: t`2\mathrm{e}^{3x} + 5 = 17 \;\Rightarrow\; \mathrm{e}^{3x} = 6`,
      explanation: t`Du må gerne tage $\ln$ på begge sider med det samme, men så er det $\ln$ af *hele* siden, og en sum kan ikke deles op. Får du potensen til at stå alene, er resten nem: $3x = \ln 6$, så $x = \frac{\ln 6}{3}$.`,
    },
    { type: 'exercise', generator: 'exponential-equation', difficulty: 1, seed: 10, title: 'Prøv selv' },
    {
      type: 'text',
      body: t`I ligningen $\mathrm{e}^{2x} - 3\mathrm{e}^x + 2 = 0$ er der to forskellige potenser, så ingen af dem kan stå alene. Men $\mathrm{e}^{2x} = \left(\mathrm{e}^x\right)^2$. Det er altså en andengradsligning, hvor $\mathrm{e}^x$ er den ukendte.`,
    },
    {
      type: 'example',
      title: 'En skjult andengradsligning',
      problem: t`Løs $\mathrm{e}^{2x} - 3\mathrm{e}^x + 2 = 0$.`,
      steps: [
        { text: t`Sæt $u = \mathrm{e}^x$, og løs andengradsligningen:`, latex: t`u^2 - 3u + 2 = 0 \quad\Leftrightarrow\quad u = 1 \ \text{ eller } \ u = 2` },
        { text: t`Gå tilbage til $x$. Begge tal er positive, så begge giver en løsning:`, latex: t`x = \ln 1 = 0 \ \text{ eller } \ x = \ln 2` },
        { text: t`Kontrollér $x = \ln 2$:`, latex: t`\mathrm{e}^{2\ln 2} - 3\mathrm{e}^{\ln 2} + 2 = 4 - 6 + 2 = 0` },
      ],
    },
    {
      type: 'predict',
      id: 'solution-count',
      question: t`Hvor mange løsninger har $\mathrm{e}^{2x} - \mathrm{e}^x - 6 = 0$?`,
      options: [
        { text: 'Ingen', correct: false, feedback: t`$u^2 - u - 6 = 0$ har diskriminanten $25$ og dermed to rødder. Undersøg, om en af dem er positiv.` },
        { text: 'Én', correct: true },
        { text: 'To', correct: false, feedback: t`$u^2 - u - 6 = 0$ har ganske vist to rødder, men $u = \mathrm{e}^x$ kan ikke være et hvilket som helst tal.` },
      ],
      explanation: t`Med $u = \mathrm{e}^x$ er rødderne $u = 3$ og $u = -2$. Den første giver $x = \ln 3$. Den anden giver ingen løsning, for $\mathrm{e}^x$ er altid positiv.`,
    },
    {
      type: 'text',
      body: t`Står den ukendte inde *i* logaritmen, går du den modsatte vej. $\ln u = c$ betyder, at $u = \mathrm{e}^c$. Er der flere logaritmer, så saml dem først, og brug, at $\ln u = \ln v$ kun er muligt, når $u = v$.`,
    },
    {
      type: 'example',
      title: 'En falsk løsning',
      problem: t`Løs $\ln x + \ln(x - 2) = \ln 3$.`,
      steps: [
        { text: t`Begge logaritmer skal være defineret. Det kræver $x > 0$ og $x - 2 > 0$, altså $x > 2$.` },
        { text: 'Saml venstre side til én logaritme:', latex: t`\ln\bigl(x(x - 2)\bigr) = \ln 3 \quad\Rightarrow\quad x^2 - 2x - 3 = 0` },
        { text: 'Løs andengradsligningen:', latex: t`x = 3 \ \text{ eller } \ x = -1` },
        { text: t`Kun $x = 3$ opfylder $x > 2$, så det er den eneste løsning. Kontrollér i den oprindelige ligning:`, latex: t`\ln 3 + \ln(3 - 2) = \ln 3 + 0 = \ln 3` },
      ],
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Hvor kommer den falske løsning fra?',
      body: t`$\ln x + \ln(x - 2)$ kræver, at *begge* faktorer er positive. $\ln\bigl(x(x - 2)\bigr)$ kræver kun, at *produktet* er positivt, og det er det også, når begge faktorer er negative. Det er de for $x = -1$. Når du samler logaritmer, udvider du altså definitionsmængden. Kontrollér derfor altid i den oprindelige ligning.`,
    },
    { type: 'exercise', generator: 'exponential-equation', difficulty: 4, seed: 7 },
  ],
  log10: [
    {
      type: 'text',
      body: t`Den svageste lyd, et menneske kan høre, har intensiteten ca. $10^{-12}\,\mathrm{W/m^2}$. Ved smertegrænsen er den ca. $1\,\mathrm{W/m^2}$, altså tusind milliarder gange så stor. På en almindelig akse kan du ikke vise begge dele. Det kan du, hvis du i stedet tæller *tierpotenser*.`,
    },
    {
      type: 'definition',
      title: 'Titalslogaritmen',
      body: t`Lad $x > 0$. **Titalslogaritmen** $\log x$ er den eksponent, som $10$ skal opløftes i for at give $x$. For eksempel er $\log 1000 = 3$ og $\log 0{,}01 = -2$.`,
      latex: t`y = \log x \quad\Leftrightarrow\quad 10^y = x`,
    },
    {
      type: 'text',
      body: t`Tag $\ln$ på begge sider af $10^y = x$. Så er $y\ln 10 = \ln x$, altså $\log x = \frac{\ln x}{\ln 10}$. De to logaritmer er proportionale, og derfor følger $\log$ de samme regneregler som $\ln$.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'log i programmer',
      body: t`I Python og MATLAB er *log* den naturlige logaritme, og titalslogaritmen hedder *log10*. I regneark er *LOG* derimod titalslogaritmen. Test med $\log 10$: Får du $1$, er grundtallet $10$. Får du ca. $2{,}303$, er det $\mathrm{e}$.`,
    },
    {
      type: 'definition',
      title: 'Decibel',
      body: t`Niveauet $L$ i **decibel** (dB) er ti gange titalslogaritmen af forholdet mellem en effekt $P$ og en reference $P_0$.`,
      latex: t`L = 10\log\frac{P}{P_0}`,
    },
    {
      type: 'text',
      body: t`For lyd bruger man intensiteter, og referencen er den svageste hørbare lyd. Smertegrænsen ligger derfor ved $10\log\left(10^{12}\right) = 120$ dB.`,
    },
    {
      type: 'predict',
      id: 'two-machines',
      question: t`En maskine giver et lydniveau på $80$ dB ved din arbejdsplads. Nu bliver en maskine magen til startet lige ved siden af. Hvad er niveauet så?`,
      options: [
        { text: t`Ca. $83$ dB`, spoken: 'Cirka treogfirs decibel', correct: true },
        { text: t`$160$ dB`, spoken: 'hundrede og tres decibel', correct: false, feedback: t`Det er intensiteterne, der lægges sammen, og ikke niveauerne. $80$ dB mere ville betyde, at intensiteten var $10^8$ gange så stor.` },
        { text: t`$80$ dB`, spoken: 'firs decibel', correct: false, feedback: t`Intensiteten er blevet dobbelt så stor, og så bliver logaritmen også lidt større.` },
      ],
      explanation: t`Intensiteten bliver ganget med $2$. Et produkt bliver til en sum, så niveauet *vokser* med $10\log 2 \approx 3{,}0$ dB, uanset om du begynder ved $80$ eller $40$ dB.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Hvorfor nogle gange 10 og andre gange 20?',
      body: t`Effekten er proportional med *kvadratet* på spændingen. Måler du en spænding, er $10\log\frac{U^2}{U_0^2} = 20\log\frac{U}{U_0}$. Tallet $20$ er altså potensreglen for logaritmer. Det samme gælder for lydtryk.`,
    },
    {
      type: 'text',
      body: t`Også pH tæller tierpotenser: $\mathrm{pH} = -\log c$, hvor $c$ er koncentrationen af $\mathrm{H_3O^+}$ i mol pr. liter. Er $c = 2{,}5\cdot 10^{-4}$, er $\mathrm{pH} \approx 3{,}6$. Bliver koncentrationen ti gange mindre, vokser pH med præcis $1$.`,
    },
    {
      type: 'derivation',
      title: 'En eksponentiel udvikling bliver til en ret linje',
      intro: t`Lad $f(x) = b\cdot a^x$ med $b > 0$, og afsæt $\log f(x)$ i stedet for $f(x)$.`,
      lines: [
        { latex: t`\log f(x) = \log b + \log\left(a^x\right)`, note: 'Et produkt bliver til en sum.' },
        { latex: t`= \log b + x\cdot\log a`, note: t`En eksponent bliver til en faktor. Det er en ret linje med hældningen $\log a$, der skærer andenaksen i $\log b$.` },
      ],
    },
    {
      type: 'math',
      latex: t`\begin{array}{c|cccc} x & 0 & 2 & 4 & 6 \\ \hline 5\cdot 2^x & 5 & 20 & 80 & 320 \\ \log\left(5\cdot 2^x\right) & 0{,}699 & 1{,}301 & 1{,}903 & 2{,}505 \end{array}`,
    },
    {
      type: 'text',
      body: t`Den nederste række vokser med $2\log 2 \approx 0{,}602$ hver gang. Et koordinatsystem med logaritmisk andenakse kaldes et **enkeltlogaritmisk koordinatsystem**. Ligger dine målinger på en ret linje i det, er udviklingen eksponentiel. Linjens hældning er ændringen i $\log f(x)$, når $x$ vokser med $1$, og $a$ er $10$ opløftet i den.`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Aflæs en logaritmisk akse rigtigt',
      body: t`Midt mellem $10$ og $100$ på aksen står ikke $55$, men $10^{1{,}5} \approx 31{,}6$. Lige store afstande betyder, at der bliver *ganget* med det samme tal.`,
    },
    { type: 'exercise', generator: 'logarithm-rules', difficulty: 2, seed: 27, title: 'Prøv selv' },
  ],
  practice: [
    {
      type: 'text',
      body: t`Kontrollér dine løsninger i den oprindelige ligning. Det tager et øjeblik og afslører både falske løsninger og regnefejl.`,
    },
    { type: 'exercise', generator: 'logarithm-rules', difficulty: 3, seed: 26 },
    { type: 'exercise', generator: 'exponential-equation', difficulty: 2, seed: 3 },
    { type: 'exercise', generator: 'exponential-equation', difficulty: 3, seed: 6 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'modelling-first-order', text: t`Én temperaturmåling og en logaritme er nok til at bestemme konstanten $k$ i Newtons afkølingslov.` },
        { kind: 'lesson', id: 'ode-introduction', text: t`Når de variable er separeret i $y' = 2x\,y$, giver integrationen $\ln|y| = x^2 + k$. Så skal $y$ hentes ud af logaritmen.` },
        { kind: 'lesson', id: 'ode-linear', text: t`I panserformlen bliver faktorer som $\mathrm{e}^{2\ln x}$ til potenser, når du bruger reglerne herfra.` },
        { kind: 'lesson', id: 'taylor-polynomials', text: t`$\ln(1 + x) \approx x$ er kun begyndelsen. Flere led giver en bedre tilnærmelse, men ikke for $x > 1$.` },
        { kind: 'formula', id: 'logarithm-rules', text: 'De tre regneregler i formelsamlingen.' },
      ],
    },
  ],
};
