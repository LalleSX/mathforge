import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  growth: [
    {
      type: 'text',
      body: t`Et datacenter bruger hvert år $7\,\%$ mere strøm end året før. Et solcelleanlæg producerer hvert år $0{,}5\,\%$ mindre. Ændringen er ikke et fast antal kWh, men en fast *andel* af det, der er i forvejen. Derfor skal du gange og ikke lægge til: $7\,\%$ mere er $107\,\%$ af det gamle, altså $1{,}07$ gange så meget.`,
    },
    {
      type: 'predict',
      id: 'up-and-down',
      question: t`En pumpe yder $80$ liter i minuttet. Ydelsen bliver først sat $50\,\%$ op og derefter $50\,\%$ ned. Hvad er den nu?`,
      options: [
        { text: t`$80$ liter i minuttet`, spoken: 'firs liter i minuttet', correct: false, feedback: t`Op er $50\,\%$ af $80$, men ned er $50\,\%$ af $120$. Der bliver altså trukket mere fra, end der blev lagt til.` },
        { text: t`$60$ liter i minuttet`, spoken: 'tres liter i minuttet', correct: true },
        { text: 'Det kommer an på, hvilken ændring der sker først.', correct: false, feedback: t`Begge ændringer er en faktor, og faktorernes orden er ligegyldig: $1{,}5\cdot 0{,}5 = 0{,}5\cdot 1{,}5$.` },
      ],
      explanation: t`Når ydelsen bliver sat op, skal du gange med $1{,}5$, og når den bliver sat ned, skal du gange med $0{,}5$. Tilsammen er det $1{,}5\cdot 0{,}5 = 0{,}75$, så ydelsen er faldet med $25\,\%$, fra $80$ til $60$ liter i minuttet.`,
    },
    {
      type: 'definition',
      title: 'Eksponentiel udvikling',
      body: t`En **eksponentiel udvikling** er en funktion på formen herunder. Hver gang $x$ vokser med $1$, ændrer den sig med samme procent. Tallet $b = f(0)$ er **begyndelsesværdien**, $a$ er **fremskrivningsfaktoren**, og $r$ er **vækstraten** skrevet som decimaltal, negativ ved et fald.`,
      latex: t`f(x) = b\cdot a^x, \qquad a = 1 + r > 0`,
    },
    {
      type: 'text',
      body: t`Hvert skridt ganger med $a$, så efter $x$ skridt er $b$ ganget med $a^x$. Det passer også med brøkdele af et skridt: To halve skridt skal tilsammen gange med $a$, så hvert af dem ganger med $\sqrt{a} = a^{1/2}$.`,
    },
    {
      type: 'text',
      body: t`Ved lineær vækst bliver der *lagt* det samme til hver gang. Her begynder begge med $100$, og begge vokser med $7$ i det første skridt:`,
    },
    {
      type: 'math',
      latex: t`\begin{array}{c|ccccc} x & 0 & 1 & 10 & 20 & 30 \\ \hline 100 + 7x & 100 & 107 & 170 & 240 & 310 \\ 100\cdot 1{,}07^x & 100 & 107 & 197 & 387 & 761 \end{array}`,
    },
    {
      type: 'text',
      body: t`I begyndelsen er de svære at skelne. Senere løber den eksponentielle vækst fra den lineære, for de $7\,\%$ bliver regnet af et større og større tal.`,
    },
    {
      type: 'example',
      title: 'Solceller efter 25 år',
      problem: t`Et solcelleanlæg producerer $6{,}0$ MWh det første år, og derefter falder produktionen med $0{,}5\,\%$ om året. Hvor meget producerer anlægget om året, når det er $25$ år gammelt, og hvor stort er det samlede fald i procent?`,
      steps: [
        { text: t`Et fald på $0{,}5\,\%$ betyder $r = -0{,}005$. Når $x$ er anlæggets alder i år, er`, latex: t`a = 1 - 0{,}005 = 0{,}995, \qquad f(x) = 6{,}0\cdot 0{,}995^x` },
        { text: t`Indsæt $x = 25$:`, latex: t`f(25) = 6{,}0\cdot 0{,}995^{25} \approx 6{,}0\cdot 0{,}882 \approx 5{,}29` },
        { text: t`Anlægget producerer altså ca. $5{,}3$ MWh om året. Faktoren for alle $25$ år er $0{,}882$, så det samlede fald er ca. $11{,}8\,\%$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Procenter kan ikke lægges sammen',
      wrong: t`1{,}3^3 = 1 + 3\cdot 0{,}3 = 1{,}9`,
      right: t`1{,}3^3 = 1{,}3\cdot 1{,}3\cdot 1{,}3 = 2{,}197`,
      explanation: t`Tre stigninger på $30\,\%$ giver $119{,}7\,\%$ i alt og ikke $90\,\%$, for den anden og den tredje bliver regnet af et større tal end den første. Gang derfor faktorerne. Når procenterne er små og skridtene få, er summen næsten rigtig, og netop derfor er fejlen svær at opdage.`,
    },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 1, seed: 14, title: 'Prøv selv' },
  ],
  'two-points': [
    {
      type: 'text',
      body: t`Ofte kender du ikke fremskrivningsfaktoren. Du har to målinger og en grund til at tro, at udviklingen er eksponentiel. To målinger giver to ligninger, og der er netop to ukendte: $a$ og $b$.`,
    },
    {
      type: 'predict',
      id: 'midpoint',
      question: t`En bakteriekultur vokser eksponentielt. Kl. 8 vejer den $100$ mg, og kl. 10 vejer den $144$ mg. Hvad vejede den kl. 9?`,
      options: [
        { text: t`$122$ mg`, spoken: 'hundrede og toogtyve milligram', correct: false, feedback: t`Det er midt imellem $100$ og $144$, og sådan går det ved lineær vækst. Her skal hver time gange med *det samme* tal, men $\frac{122}{100} = 1{,}22$, og $\frac{144}{122} \approx 1{,}18$.` },
        { text: 'Det kan ikke afgøres uden vækstraten.', correct: false, feedback: t`Vækstraten kan findes ud fra de to målinger: Tilsammen ganger de to timer med $1{,}44$.` },
        { text: t`$120$ mg`, spoken: 'hundrede og tyve milligram', correct: true },
      ],
      explanation: t`De to timer ganger tilsammen med $\frac{144}{100} = 1{,}44$. Hver time ganger med det samme tal $a$, så $a^2 = 1{,}44$ og $a = 1{,}2$. Kl. 9 vejede kulturen derfor $120$ mg.`,
    },
    {
      type: 'derivation',
      title: 'Divider de to ligninger',
      intro: t`Grafen for $f(x) = b\cdot a^x$ går gennem $(x_1, y_1)$ og $(x_2, y_2)$, hvor $x_1 \neq x_2$, og hvor $y_1$ og $y_2$ er positive.`,
      lines: [
        { latex: t`\frac{y_2}{y_1} = \frac{b\cdot a^{x_2}}{b\cdot a^{x_1}} = a^{x_2 - x_1}`, note: t`$b$ går ud, og eksponenterne trækkes fra hinanden.` },
        { latex: t`a = \left(\frac{y_2}{y_1}\right)^{\frac{1}{x_2 - x_1}}`, note: t`Tag roden. Da $a > 0$, er der kun én mulighed.` },
        { latex: t`b = \frac{y_1}{a^{x_1}}`, note: t`Indsæt $a$ i den første ligning.` },
      ],
    },
    {
      type: 'example',
      title: 'Lys under vand',
      problem: t`Lys bliver svækket eksponentielt med dybden i vand. En måler viser $120\,\mathrm{W/m^2}$ i $2$ meters dybde og $15\,\mathrm{W/m^2}$ i $5$ meters dybde. Bestem forskriften $f(x) = b\cdot a^x$, hvor $x$ er dybden i meter. Hvor stor er lysintensiteten lige under overfladen?`,
      steps: [
        { text: t`Divider målingerne. Der er $3$ meter mellem dem:`, latex: t`a^3 = \frac{15}{120} = \frac{1}{8} \quad\Leftrightarrow\quad a = \sqrt[3]{\frac{1}{8}} = \frac{1}{2}` },
        { text: t`Indsæt $a$ i den første måling:`, latex: t`b\cdot\left(\frac{1}{2}\right)^2 = 120 \quad\Leftrightarrow\quad b = 480` },
        { text: 'Kontrollér med den anden måling:', latex: t`f(5) = 480\cdot\left(\frac{1}{2}\right)^5 = \frac{480}{32} = 15` },
        { text: t`Lige under overfladen er intensiteten $f(0) = b = 480\,\mathrm{W/m^2}$, og den halveres for hver meter.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Glem ikke roden',
      wrong: t`a = \frac{y_2}{y_1}`,
      right: t`a = \left(\frac{y_2}{y_1}\right)^{\frac{1}{x_2 - x_1}}`,
      explanation: t`Forholdet $\frac{y_2}{y_1}$ er faktoren for hele strækningen mellem målingerne, mens $a$ er faktoren for ét skridt. De to er kun ens, når $x_2 - x_1 = 1$. Uden roden ville lyset i eksemplet falde til en ottendedel for hver meter.`,
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'To målinger beviser ikke noget',
      body: t`Er begge værdier positive, går der *altid* en eksponentiel udvikling gennem de to punkter, også når den virkelige udvikling er en helt anden. Først en tredje måling kan afsløre, at modellen ikke passer.`,
    },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 2, seed: 8, title: 'Prøv selv' },
  ],
  e: [
    {
      type: 'text',
      body: t`Ethvert positivt grundtal på nær $1$ kan beskrive en vækst eller et fald. Men ét af dem gør regningen lettere, når du vil vide, hvor *hurtigt* noget ændrer sig. Begynd med $2^x$. Hvor stejl er grafen i $x = 0$?`,
    },
    {
      type: 'widget',
      widget: 'difference-quotient',
      fn: '2^x',
      x0: 0,
      h: 1,
      view: { xMin: -2.5, xMax: 3, yMin: -1, yMax: 6 },
      caption: t`Sekanter til grafen for $2^x$ gennem $P = (0, 1)$. Lad $h$ nærme sig $0$, både fra højre og fra venstre: Hældningen nærmer sig ca. $0{,}693$.`,
    },
    {
      type: 'predict',
      id: 'slope-of-power',
      question: t`I $x = 0$ er hældningen af grafen for $2^x$ altså ca. $0{,}693$. Hvad er den i $x = 3$?`,
      options: [
        { text: t`Ca. $0{,}7$`, spoken: 'Cirka nul komma syv', correct: false, feedback: t`Så stejl er grafen i $x = 0$. Mod højre bliver den stejlere og stejlere.` },
        { text: t`Ca. $5{,}5$`, spoken: 'Cirka fem komma fem', correct: true },
        { text: t`$8$`, spoken: 'otte', correct: false, feedback: t`$8$ er funktionsværdien $2^3$. Var hældningen altid lig med funktionsværdien, skulle den være $1$ i $x = 0$.` },
        { text: t`$12$`, spoken: 'tolv', correct: false, feedback: t`$3\cdot 2^2$ kommer fra potensreglen. Den gælder for $x^n$, hvor $x$ er grundtallet. Her står $x$ i eksponenten.` },
      ],
      explanation: t`Går du $3$ til højre, er alle funktionsværdier $8$ gange så store, for $2^{x+3} = 8\cdot 2^x$. Så er forskellene mellem dem det også, og hældningen er $8\cdot 0{,}693 \approx 5{,}5$.`,
    },
    {
      type: 'derivation',
      title: 'Hældningen følger funktionsværdien',
      intro: t`Det samme gælder for alle grundtal $a > 0$ og i alle punkter. Se på differenskvotienten:`,
      lines: [
        { latex: t`\frac{a^{x+h} - a^x}{h} = \frac{a^x\cdot a^h - a^x}{h}`, note: t`Potensreglen $a^{x+h} = a^x\cdot a^h$.` },
        { latex: t`= a^x\cdot\frac{a^h - 1}{h}`, note: t`Sæt $a^x$ uden for parentes. Brøken, der er tilbage, afhænger ikke af $x$.` },
        { latex: t`\to a^x\cdot k \quad\text{for } h \to 0`, note: t`Brøken er sekantens hældning i $x = 0$. Den nærmer sig grafens hældning i $x = 0$, som vi kalder $k$.` },
      ],
    },
    {
      type: 'text',
      body: t`Hældningen er altså altid $k$ gange funktionsværdien, og $k$ afhænger kun af grundtallet:`,
    },
    {
      type: 'math',
      latex: t`\begin{array}{c|cccc} a & 2 & 2{,}5 & 3 & 4 \\ \hline k & 0{,}693 & 0{,}916 & 1{,}099 & 1{,}386 \end{array}`,
    },
    {
      type: 'text',
      body: t`Et sted mellem $2{,}5$ og $3$ må der være et grundtal, hvor $k$ er præcis $1$. Så er hældningen lig med funktionsværdien.`,
    },
    {
      type: 'definition',
      title: 'Tallet e',
      body: t`Tallet $\mathrm{e} \approx 2{,}718$ er det grundtal $a$, hvor grafen for $a^x$ har hældningen $1$ i $x = 0$. Funktionen $\mathrm{e}^x$ kaldes **den naturlige eksponentialfunktion**. Den er sin egen afledte:`,
      latex: t`\left(\mathrm{e}^x\right)' = \mathrm{e}^x`,
    },
    {
      type: 'widget',
      widget: 'derivative-graph',
      fn: 'exp(x)',
      x0: 1,
      view: { xMin: -3, xMax: 2.5, yMin: -1, yMax: 10 },
      caption: t`Øverst $\mathrm{e}^x$ med tangent, nederst den afledte. Flyt punktet, og sammenlign $f(x_0)$ med $f'(x_0)$.`,
    },
    {
      type: 'derivation',
      title: t`Fra $a^x$ til $\mathrm{e}^{kx}$`,
      intro: t`De andre grundtal kan vi oversætte til $\mathrm{e}$.`,
      lines: [
        { latex: t`a = \mathrm{e}^{\ln a}`, note: t`$\ln a$ er den eksponent, der gør $\mathrm{e}$ til $a$. Den findes for alle $a > 0$ (mere i næste lektion).` },
        { latex: t`a^x = \left(\mathrm{e}^{\ln a}\right)^x = \mathrm{e}^{x\ln a}`, note: 'Potens af en potens: Gang eksponenterne.' },
        { latex: t`b\cdot a^x = b\,\mathrm{e}^{kx}, \qquad k = \ln a`, note: t`Det er tallet $k$ fra tabellen, for ifølge kædereglen har $\mathrm{e}^{kx}$ hældningen $k$ i $x = 0$: $\ln 2 \approx 0{,}693$. Altså er $\left(a^x\right)' = a^x\ln a$. Ved vækst er $k > 0$, og ved fald er $k < 0$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Hastigheden er proportional med størrelsen',
      body: t`Lad $k$ være en konstant. En funktion $f$ opfylder $f' = k\,f$ på et interval, netop når der findes et tal $b$, så`,
      latex: t`f(x) = b\,\mathrm{e}^{kx}.`,
      proofIntro: t`Differentiation viser, at $b\,\mathrm{e}^{kx}$ opfylder ligningen. Omvendt: Lad $f' = k\,f$, og se på $u(x) = f(x)\,\mathrm{e}^{-kx}$.`,
      proof: [
        { latex: t`u'(x) = f'(x)\,\mathrm{e}^{-kx} - k\,f(x)\,\mathrm{e}^{-kx}`, note: 'Produktreglen.' },
        { latex: t`= k\,f(x)\,\mathrm{e}^{-kx} - k\,f(x)\,\mathrm{e}^{-kx} = 0`, note: t`Indsæt $f' = k\,f$.` },
        { latex: t`u(x) = b \quad\Rightarrow\quad f(x) = b\,\mathrm{e}^{kx}`, note: t`Når hældningen er $0$ overalt, er $u$ konstant. Gang til sidst med $\mathrm{e}^{kx}$.` },
      ],
    },
    {
      type: 'text',
      body: t`$f' = k\,f$ er den enkleste **differentialligning**, altså en ligning, hvor den ubekendte er en funktion, og hvor dens afledte indgår. Radioaktivt henfald, afladning af en kondensator og udskillelse af medicin følger den, fordi det, der forsvinder pr. sekund, er proportionalt med det, der er tilbage.`,
    },
    {
      type: 'mistake',
      title: 'Procenten pr. skridt er ikke k',
      wrong: t`1{,}05^x = \mathrm{e}^{0{,}05x}`,
      right: t`1{,}05^x = \mathrm{e}^{x\ln 1{,}05} \approx \mathrm{e}^{0{,}0488x}`,
      explanation: t`$5\,\%$ er ændringen over et *helt* skridt. $k$ er hastigheden i forhold til værdien *lige nu*, og værdien vokser undervejs i skridtet. Med $k = 0{,}05$ bliver faktoren $\mathrm{e}^{0{,}05} \approx 1{,}0513$, altså $5{,}13\,\%$ pr. skridt. Efter $50$ skridt er værdien så $12{,}2$ gange så stor i stedet for $11{,}5$ gange. Fejlen er fristende, fordi $\ln(1 + r) \approx r$, når $r$ er lille.`,
    },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 4, seed: 7, title: 'Prøv selv' },
  ],
  doubling: [
    {
      type: 'predict',
      id: 'next-doubling',
      question: t`En bakteriekultur er $5$ timer om at vokse fra $100$ mg til $200$ mg. Hvor lang tid er den om at vokse videre til $400$ mg?`,
      options: [
        { text: t`$10$ timer`, spoken: 'ti timer', correct: false, feedback: t`Der skal ganske vist dobbelt så mange milligram til, men en dobbelt så stor kultur vokser også dobbelt så hurtigt.` },
        { text: t`$5$ timer`, spoken: 'fem timer', correct: true },
        { text: t`$2{,}5$ timer`, spoken: 'to en halv time', correct: false, feedback: t`Kulturen vokser ganske vist dobbelt så hurtigt, men der skal også dobbelt så mange milligram til.` },
      ],
      explanation: t`Begge gange skal mængden ganges med $2$. Hvor lang tid det tager, afhænger kun af fremskrivningsfaktoren og ikke af, hvor meget der er fra begyndelsen.`,
    },
    {
      type: 'theorem',
      title: 'Fordobling og halvering',
      body: t`Lad $f(x) = b\,\mathrm{e}^{kx}$. Er $k > 0$, bliver $f(x)$ fordoblet, hver gang $x$ vokser med **fordoblingskonstanten** $T_2$. Er $k < 0$, bliver $f(x)$ halveret, hver gang $x$ vokser med **halveringskonstanten** $T_{1/2}$. De to konstanter er`,
      latex: t`T_2 = \frac{\ln 2}{k}, \qquad T_{1/2} = -\frac{\ln 2}{k} = \frac{\ln 2}{|k|}.`,
      proofIntro: t`Se på, hvad et skridt af længden $T$ gør ved funktionsværdien:`,
      proof: [
        { latex: t`f(x + T) = b\,\mathrm{e}^{k(x + T)} = f(x)\cdot\mathrm{e}^{kT}`, note: t`Skridtet ganger med $\mathrm{e}^{kT}$, uanset hvad $x$ er. Derfor er startstedet ligegyldigt.` },
        { latex: t`\mathrm{e}^{kT} = 2 \quad\Leftrightarrow\quad T = \frac{\ln 2}{k}`, note: t`Fordobling. $T$ er positiv, når $k > 0$.` },
        { latex: t`\mathrm{e}^{kT} = \frac{1}{2} \quad\Leftrightarrow\quad T = \frac{\ln\frac{1}{2}}{k} = -\frac{\ln 2}{k}`, note: t`Halvering. $\ln\frac{1}{2} = -\ln 2$, for $\mathrm{e}^{-\ln 2} = \frac{1}{\mathrm{e}^{\ln 2}} = \frac{1}{2}$. $T$ er positiv, når $k < 0$.` },
      ],
    },
    {
      type: 'text',
      body: t`Er $x$ en tid, siger man **fordoblingstid** og **halveringstid**. Kender du $a$ i stedet for $k$, så brug $k = \ln a$. For eksempel er $T_2 = \frac{\ln 2}{\ln a}$.`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: '70-reglen',
      body: t`For små procenter er $\ln(1 + r) \approx r$, og $\ln 2 \approx 0{,}7$. Fordoblingstiden er derfor omtrent $70$ divideret med procenten: ca. $35$ år ved $2\,\%$ om året og ca. $10$ år ved $7\,\%$.`,
    },
    {
      type: 'example',
      title: 'En kondensator bliver afladet',
      problem: t`En kondensator på $100\,\mathrm{\mu F}$ er ladet op til $12$ V og bliver afladet gennem en modstand på $47\,\mathrm{k\Omega}$. Spændingen er $U(t) = 12\,\mathrm{e}^{-\frac{t}{RC}}$ volt efter $t$ sekunder. Bestem halveringstiden. Hvornår er der $1$ V tilbage?`,
      steps: [
        { text: t`Beregn først $RC$:`, latex: t`RC = 47\cdot 10^3\,\Omega\cdot 100\cdot 10^{-6}\,\mathrm{F} = 4{,}7\,\mathrm{s}` },
        { text: t`Så er $k = -\frac{1}{4{,}7}$, og halveringstiden er`, latex: t`T_{1/2} = \frac{\ln 2}{|k|} = 4{,}7\cdot\ln 2 \approx 3{,}26` },
        { text: t`Løs $U(t) = 1$ ved at tage $\ln$ på begge sider:`, latex: t`\mathrm{e}^{-\frac{t}{4{,}7}} = \frac{1}{12} \quad\Leftrightarrow\quad -\frac{t}{4{,}7} = \ln\frac{1}{12} = -\ln 12 \quad\Leftrightarrow\quad t = 4{,}7\cdot\ln 12 \approx 11{,}7` },
        { text: t`Halveringstiden er ca. $3{,}3$ s, og der er $1$ V tilbage efter ca. $11{,}7$ s. Det passer: Efter tre halveringer ($9{,}8$ s) er der $1{,}5$ V, og efter fire ($13{,}0$ s) er der $0{,}75$ V.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Tidskonstant',
      body: t`I elektronik angiver man ofte **tidskonstanten** $\tau = \frac{1}{|k|}$ i stedet for halveringstiden. For kondensatoren er $\tau = RC$. Efter tiden $\tau$ er der $\mathrm{e}^{-1} \approx 37\,\%$ tilbage, og efter $5\tau$ er der under $1\,\%$.`,
    },
    {
      type: 'widget',
      widget: 'tangent',
      fn: '12*exp(-x/4.7)',
      x0: 0,
      view: { xMin: -1, xMax: 20, yMin: -1.5, yMax: 14 },
      caption: t`Afladningen med tangenten i $0$. Den rammer førsteaksen i $\tau = 4{,}7$. Flyt røringspunktet: Afstanden hen til skæringen er altid $4{,}7$, for hældningen er $-\frac{1}{\tau}$ gange højden.`,
    },
    {
      type: 'mistake',
      title: 'To halveringstider fjerner ikke det hele',
      wrong: t`f\left(2T_{1/2}\right) = f(0) - 2\cdot\frac{1}{2}f(0) = 0`,
      right: t`f\left(2T_{1/2}\right) = \left(\frac{1}{2}\right)^2 f(0) = \frac{1}{4}f(0)`,
      explanation: t`Den anden halvering fjerner halvdelen af det, der er *tilbage*, og ikke halvdelen af det, der var fra begyndelsen. Derfor når udviklingen aldrig helt ned på $0$. Technetium-99m, som bruges ved skanninger på hospitaler, har halveringstiden $6$ timer. Efter et døgn er der stadig $\left(\frac{1}{2}\right)^4 = \frac{1}{16} \approx 6\,\%$ tilbage.`,
    },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 3, seed: 7, title: 'Prøv selv' },
  ],
  practice: [
    {
      type: 'text',
      body: t`Spørg dig selv, før du regner: Kender du $a$, $k$ eller procenten, og hvilken af dem bliver der spurgt om? De tre fortæller det samme, men de er ikke det samme tal.`,
    },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 1, seed: 26 },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 3, seed: 5 },
    { type: 'exercise', generator: 'exponential-growth', difficulty: 4, seed: 26 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'logarithms', text: 'Hvornår når en udvikling en bestemt værdi? Så står den ukendte i eksponenten, og logaritmen henter den ned.' },
        { kind: 'lesson', id: 'ode-introduction', text: t`I $f' = k\,f$ er $k$ et fast tal. Her lærer du at løse ligninger som $y' = 2x\,y$, hvor det ikke er tilfældet.` },
        { kind: 'lesson', id: 'modelling-first-order', text: 'Når kaffe køler af, er det forskellen til rummets temperatur, der aftager eksponentielt.' },
        { kind: 'lesson', id: 'complex-polar', text: t`Er eksponenten imaginær, giver $\mathrm{e}^{\mathrm{i}\theta}$ en drejning i stedet for vækst. Potensreglerne er de samme.` },
        { kind: 'formula', id: 'exponential-base-e', text: t`Oversættelsen mellem $a$ og $k$ i formelsamlingen.` },
      ],
    },
  ],
};
