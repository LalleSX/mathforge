import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  definition: [
    {
      type: 'text',
      body: t`Du kaster en bold lodret op med farten $12$ m/s og slipper den $1{,}5$ m over jorden. Når der ses bort fra luftmodstanden, er højden i meter efter $t$ sekunder $h(t) = 1{,}5 + 12t - 4{,}91t^2$. Sæt $t = 5$ ind, og du får $h(5) = -61{,}25$. Bolden er selvfølgelig ikke $61$ m nede i jorden. Den landede efter $2{,}56$ sekunder, og derefter gælder formlen ikke længere. En funktion er altså mere end en forskrift: Den har også en mængde af tal, som forskriften må bruges på.`,
    },
    {
      type: 'definition',
      title: 'Funktion',
      body: t`En **funktion** $f$ knytter præcis ét tal $f(x)$ til hvert tal $x$ i **definitionsmængden** $\operatorname{Dm}(f)$. De værdier, $f(x)$ kan antage, udgør **værdimængden** $\operatorname{Vm}(f)$.`,
    },
    {
      type: 'text',
      body: t`At der er *præcis ét* tal, kan ses på grafen: En lodret linje rammer den højst én gang. Cirklen $x^2 + y^2 = 1$ er derfor ikke graf for en funktion, men dens øverste halvdel er graf for $f(x) = \sqrt{1 - x^2}$. I modellen for bolden er det situationen, der bestemmer definitionsmængden: $0 \le t \le 2{,}56$. Er der ikke sagt andet, består definitionsmængden af alle de $x$, som forskriften kan regnes ud for. Det er næsten altid en af tre ting, der sætter grænsen.`,
    },
    {
      type: 'derivation',
      title: 'Tre krav',
      intro: t`Her står $u$ for *hele* udtrykket på pladsen, også når det er langt.`,
      lines: [
        { latex: t`\frac{1}{u}\colon\quad u \neq 0`, note: t`Var $\frac{1}{0}$ et tal, skulle det give $1$, når det blev ganget med $0$. Det gør intet tal.` },
        { latex: t`\sqrt{u}\colon\quad u \ge 0`, note: t`Kvadratet på et reelt tal er aldrig negativt. Kravet gælder alle lige rødder, men $\sqrt[3]{-8} = -2$ er i orden.` },
        { latex: t`\ln(u)\colon\quad u > 0`, note: t`$\ln(u)$ er den eksponent $y$, der gør $\mathrm{e}^y$ lig med $u$, og $\mathrm{e}^y$ er altid positiv.` },
      ],
    },
    {
      type: 'predict',
      id: 'domain-of-root',
      question: t`Hvad er definitionsmængden for $f(x) = \sqrt{6 - 2x}$?`,
      options: [
        { text: t`$x \le 3$`, spoken: 'x er mindre end eller lig med tre', correct: true },
        { text: t`$x \ge 3$`, spoken: 'x er større end eller lig med tre', correct: false, feedback: t`Når du dividerer $-2x \ge -6$ med $-2$, skal ulighedstegnet vendes. Prøv med $x = 4$: Så står der $\sqrt{-2}$.` },
        { text: t`$x \ge 0$`, spoken: 'x er større end eller lig med nul', correct: false, feedback: t`Kravet gælder hele udtrykket under rodtegnet, ikke $x$ alene. $x = -5$ er tilladt, for $\sqrt{16} = 4$.` },
        { text: t`$x < 3$`, spoken: 'x er mindre end tre', correct: false, feedback: t`$x = 3$ giver $\sqrt{0} = 0$, og det er defineret. Kun negative tal *under rodtegnet* er udelukket.` },
      ],
      explanation: t`Kravet er $6 - 2x \ge 0$. Læg $2x$ til på begge sider i stedet for at dividere med et negativt tal: $6 \ge 2x$, altså $x \le 3$.`,
    },
    {
      type: 'example',
      title: 'To krav på én gang',
      problem: t`Bestem definitionsmængden for $f(x) = \dfrac{\sqrt{x + 1}}{x - 3}$.`,
      steps: [
        { text: 'Skriv et krav op for roden og et for nævneren:', latex: t`x + 1 \ge 0 \qquad\text{og}\qquad x - 3 \neq 0` },
        { text: 'Løs dem hver for sig:', latex: t`x \ge -1 \qquad\text{og}\qquad x \neq 3` },
        { text: t`Begge skal være opfyldt. Tallet $3$ ligger i det område, roden tillader, og skal tages ud igen:`, latex: t`\operatorname{Dm}(f) = \left[-1; 3\right[ \cup \left]3; \infty\right[` },
      ],
    },
    {
      type: 'mistake',
      title: 'Et forkortet udtryk er ikke den samme funktion',
      wrong: t`\frac{x^2 - 1}{x - 1} = x + 1`,
      right: t`\frac{x^2 - 1}{x - 1} = x + 1 \quad\text{for } x \neq 1`,
      explanation: t`Forkortningen er rigtig, men den skjuler kravet til nævneren. Venstresiden er ikke defineret i $x = 1$, så grafen er en ret linje med et hul i $(1, 2)$. Find derfor definitionsmængden, *før* du reducerer. Den slags huller er udgangspunktet for grænseværdier.`,
    },
    { type: 'exercise', generator: 'function-domain', difficulty: 3, seed: 1, title: 'Prøv selv' },
  ],
  lines: [
    {
      type: 'text',
      body: t`En tryktransmitter sender en strøm, der fortæller, hvor stort trykket er: $4$ mA ved $0$ bar, $20$ mA ved $10$ bar og en ret linje derimellem. Strømmen vokser altså $16$ mA på $10$ bar. Det er $1{,}6$ mA for hver bar, uanset hvor på linjen du måler.`,
    },
    {
      type: 'definition',
      title: 'Hældning',
      body: t`Lad $(x_1, y_1)$ og $(x_2, y_2)$ være to forskellige punkter på en ret linje, der ikke er lodret. Linjens **hældning** er ændringen i $y$ divideret med ændringen i $x$. Den er den samme, uanset hvilke to punkter du vælger.`,
      latex: t`a = \frac{\Delta y}{\Delta x} = \frac{y_2 - y_1}{x_2 - x_1}`,
    },
    {
      type: 'theorem',
      title: 'Linjens ligning',
      body: t`Linjen gennem punktet $(x_0, y_0)$ med hældningen $a$ har ligningen`,
      latex: t`y = a(x - x_0) + y_0.`,
      proofIntro: t`Lad $(x, y)$ være et andet punkt på linjen. Hældningen mellem de to punkter er $a$:`,
      proof: [
        { latex: t`\frac{y - y_0}{x - x_0} = a` },
        { latex: t`y - y_0 = a(x - x_0)`, note: t`Gang med $x - x_0$. Nu passer ligningen også i $(x_0, y_0)$ selv, hvor begge sider er $0$.` },
      ],
    },
    {
      type: 'predict',
      id: 'read-line',
      question: t`Hvad kan du aflæse af $y = 3(x - 2) + 5$ uden at regne?`,
      options: [
        { text: t`Linjen går gennem $(2, 5)$ og har hældningen $3$.`, spoken: 'Linjen går gennem punktet to, fem og har hældningen tre.', correct: true },
        { text: t`Linjen går gennem $(-2, 5)$ og har hældningen $3$.`, spoken: 'Linjen går gennem punktet minus to, fem og har hældningen tre.', correct: false, feedback: t`Hvornår er parentesen $0$? Det er den for $x = 2$, og det er dér, $y$ er $5$.` },
        { text: t`Linjen skærer $y$-aksen i $5$.`, spoken: 'Linjen skærer y-aksen i fem.', correct: false, feedback: t`På $y$-aksen er $x = 0$, og her giver ligningen $y = 3\cdot (-2) + 5 = -1$. $5$ er højden i $x = 2$.` },
        { text: t`Linjen går gennem $(2, 3)$ og har hældningen $5$.`, spoken: 'Linjen går gennem punktet to, tre og har hældningen fem.', correct: false, feedback: t`Det er tallet foran parentesen, der er hældningen: Når $x$ vokser med $1$, vokser $y$ med $3$.` },
      ],
      explanation: t`For $x = 2$ er parentesen $0$ og $y = 5$. Hvert skridt til højre giver derefter $3$ mere.`,
    },
    {
      type: 'text',
      body: t`Formen $y = a(x - x_0) + y_0$ er den bedste at huske. Den kan skrives op direkte ud fra et punkt og en hældning, og den viser, hvad der sker, når $x$ bevæger sig væk fra $x_0$: Begynd i $y_0$, og læg $a$ til, hver gang $x$ vokser med $1$. Med $a = f'(x_0)$ og $y_0 = f(x_0)$ er det tangentens ligning, og tangenten er den linje, du senere erstatter en krum graf med. Ganger du ud, får du $y = ax + b$ med $b = y_0 - ax_0$. Her er $b$ værdien for $x = 0$.`,
    },
    {
      type: 'example',
      title: 'Hældningen har en enhed',
      problem: t`En elbil har $44{,}4$ kWh tilbage på batteriet efter $80$ km og $37{,}6$ kWh efter $120$ km. Opstil en lineær model for energien $E$ som funktion af strækningen $s$, og fortolk tallene.`,
      steps: [
        { text: 'Beregn hældningen med enheder:', latex: t`a = \frac{37{,}6 - 44{,}4}{120 - 80} = \frac{-6{,}8}{40} = -0{,}17\,\mathrm{kWh/km}` },
        { text: 'Brug det første punkt, og gang ud:', latex: t`E(s) = -0{,}17(s - 80) + 44{,}4 = 58 - 0{,}17s` },
        { text: t`Bilen bruger $0{,}17$ kWh pr. km, og der var $58$ kWh på batteriet ved start. Startværdien har samme enhed som $E$. Hældningens enhed er enheden for $E$ divideret med enheden for $s$.` },
        { text: t`Modellen gælder kun, til batteriet er tomt, altså for $0 \le s \le 341$:`, latex: t`58 - 0{,}17s = 0 \;\Leftrightarrow\; s = \frac{58}{0{,}17} \approx 341` },
      ],
    },
    {
      type: 'derivation',
      title: 'Vinkelrette linjer',
      intro: t`Parallelle linjer har samme hældning. For vinkelrette linjer er produktet af hældningerne $-1$. Drej en retning $90^\circ$, og se hvorfor.`,
      lines: [
        { latex: t`(1,\, a)`, note: t`På en linje med hældningen $a$ går du $1$ hen og $a$ op.` },
        { latex: t`(1,\, a) \;\to\; (-a,\, 1)`, note: t`Drej $90^\circ$ mod uret. Det, der pegede hen, peger nu op. Det, der pegede op, peger nu mod venstre.` },
        { latex: t`a_2 = \frac{1}{-a} \;\Leftrightarrow\; a\cdot a_2 = -1`, note: t`Den nye retnings hældning, når $a \neq 0$.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      body: t`I den komplekse talplan svarer den samme drejning til at gange med $\mathrm{i}$: $\mathrm{i}(1 + a\mathrm{i}) = -a + \mathrm{i}$.`,
    },
    {
      type: 'mistake',
      title: 'Brøken på hovedet',
      wrong: t`a = \frac{x_2 - x_1}{y_2 - y_1}`,
      right: t`a = \frac{y_2 - y_1}{x_2 - x_1}`,
      explanation: t`Fejlen ligger lige for, fordi $x$ nævnes først i et punkt. Enhederne afslører den: Transmitterens hældning skal være i mA pr. bar, altså strøm divideret med tryk. Den omvendte brøk giver $0{,}625$ bar pr. mA.`,
    },
    { type: 'exercise', generator: 'line-through-points', difficulty: 3, seed: 1 },
  ],
  parabolas: [
    {
      type: 'text',
      body: t`Hvor højt kom bolden op? Grafen for $h$ er en parabel. Dens grene vender nedad, og det højeste punkt er **toppunktet**. Vender grenene opad, er toppunktet i stedet det laveste punkt. Du kan finde det uden at differentiere, hvis du skriver forskriften om, så den variable kun står ét sted. Her er metoden på et eksempel, hvor grenene vender opad.`,
    },
    {
      type: 'derivation',
      title: t`Kvadratkomplettering af $2x^2 - 12x + 13$`,
      lines: [
        { latex: t`2x^2 - 12x + 13 = 2(x^2 - 6x) + 13`, note: t`Sæt $2$ uden for parentes i de to led med $x$.` },
        { latex: t`= 2\bigl((x - 3)^2 - 9\bigr) + 13`, note: t`Halvdelen af $-6$ er $-3$. Kvadratet $(x - 3)^2 = x^2 - 6x + 9$ giver $9$ for meget, så $9$ skal trækkes fra igen.` },
        { latex: t`= 2(x - 3)^2 - 5`, note: t`Gang $2$ ind på $-9$: $-18 + 13 = -5$.` },
      ],
    },
    {
      type: 'text',
      body: t`Nu kan toppunktet aflæses. Kvadratet er $0$ for $x = 3$ og ellers positivt, så $-5$ er den mindste værdi, og toppunktet er $(3, -5)$.`,
    },
    {
      type: 'theorem',
      title: 'Toppunktet',
      body: t`Lad $f(x) = ax^2 + bx + c$ med $a \neq 0$ og $D = b^2 - 4ac$. Funktionsværdien i toppunktet $(x_T, y_T)$ er den mindste, når $a > 0$, og den største, når $a < 0$. Koordinaterne er`,
      latex: t`x_T = -\frac{b}{2a}, \qquad y_T = f(x_T) = -\frac{D}{4a}.`,
      proofIntro: 'Samme omskrivning med bogstaver:',
      proof: [
        { latex: t`ax^2 + bx + c = a\left(\left(x + \frac{b}{2a}\right)^2 - \frac{b^2}{4a^2}\right) + c`, note: t`Halvdelen af $\frac{b}{a}$ er $\frac{b}{2a}$.` },
        { latex: t`= a\left(x + \frac{b}{2a}\right)^2 - \frac{b^2 - 4ac}{4a}`, note: t`Kvadratet er $0$ for $x = -\frac{b}{2a}$.` },
      ],
    },
    {
      type: 'text',
      body: t`For bolden er $a = -4{,}91$ og $b = 12$. Den er højest efter $\frac{12}{2\cdot 4{,}91} \approx 1{,}22$ sekunder, og højden er da $h(1{,}22) \approx 8{,}83$ m. Dermed kender du også værdimængden: $0 \le h \le 8{,}83$.`,
    },
    {
      type: 'predict',
      id: 'vertex-from-roots',
      question: t`Hvad er den største værdi af $f(x) = -2(x - 1)(x - 5)$?`,
      options: [
        { text: t`$8$`, spoken: 'otte', correct: true },
        { text: t`$3$`, spoken: 'tre', correct: false, feedback: t`Det er toppunktets $x$-koordinat. Den største *værdi* er $f(3)$.` },
        { text: t`$-10$`, spoken: 'minus ti', correct: false, feedback: t`Det er $f(0)$, altså skæringen med $y$-aksen. Den ligger ikke i toppunktet.` },
        { text: 'Den har ingen største værdi.', correct: false, feedback: t`Det gælder, når grenene vender opad. Her er tallet foran negativt, så de vender nedad.` },
      ],
      explanation: t`Du behøver ikke gange ud. $f$ er $0$ for $x = 1$ og $x = 5$, og parablen er symmetrisk, så toppunktet ligger midt imellem i $x = 3$. Værdien er $f(3) = -2\cdot 2\cdot (-2) = 8$.`,
    },
    {
      type: 'text',
      body: t`Løsningsformlen viser det samme. Rødderne $x = -\frac{b}{2a} \pm \frac{\sqrt{D}}{2a}$ ligger på hver sin side af $x_T = -\frac{b}{2a}$ og lige langt fra det. Formlen siger også noget, når $D < 0$. Parablen rammer da aldrig $x$-aksen, og rødderne er komplekse, men $x_T$ er stadig deres fælles realdel.`,
    },
    {
      type: 'example',
      title: 'Den største effekt',
      problem: t`Et slidt $12$ V-batteri har den indre modstand $0{,}5\,\Omega$. Trækker du strømmen $I$ (i ampere), falder spændingen til $12 - 0{,}5I$, og batteriet leverer effekten $P(I) = (12 - 0{,}5I)\cdot I$ (i watt). Hvilken strøm giver den største effekt?`,
      steps: [
        { text: 'Effekten står allerede som et produkt. Den er nul, når en af faktorerne er nul:', latex: t`I = 0 \qquad\text{eller}\qquad 12 - 0{,}5I = 0 \;\Leftrightarrow\; I = 24` },
        { text: 'Toppunktet ligger midt imellem dem:', latex: t`I_T = \frac{0 + 24}{2} = 12, \qquad P(12) = (12 - 6)\cdot 12 = 72` },
        { text: t`Leddet med $I^2$ er $-0{,}5I^2$. Grenene vender altså nedad, og den største effekt er $72$ W ved $12$ A. Ved $24$ A er batteriet kortsluttet: Spændingen er faldet til $0$, og al effekten bliver til varme inde i batteriet.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Faktoren foran gælder også det, du trækker fra',
      wrong: t`2x^2 - 12x + 13 = 2(x - 3)^2 - 9 + 13`,
      right: t`2x^2 - 12x + 13 = 2(x - 3)^2 - 18 + 13`,
      explanation: t`De $9$ står inde i en parentes med $2$ foran. Kontrollér med $x = 0$: Venstresiden er $13$, og $2\cdot 9 - 18 + 13$ er også $13$. Den forkerte udgave giver $22$.`,
    },
    { type: 'exercise', generator: 'parabola-vertex', difficulty: 2, seed: 12 },
  ],
  transformations: [
    {
      type: 'predict',
      id: 'shift-direction',
      question: t`Ved indløbet til et vandrør er temperaturen $f(t)$ til tiden $t$. Vandet er $2$ sekunder om at nå hen til en føler, som derfor måler $g(t) = f(t - 2)$. Hvordan ligger grafen for $g$ i forhold til grafen for $f$?`,
      options: [
        { text: t`$2$ længere til højre`, spoken: 'to længere til højre', correct: true },
        { text: t`$2$ længere til venstre`, spoken: 'to længere til venstre', correct: false, feedback: t`Minusset frister, men se på et bestemt tidspunkt: $g(5) = f(3)$. Det, der skete ved indløbet til tiden $3$, når først føleren til tiden $5$.` },
        { text: t`$2$ længere nede`, spoken: 'to længere nede', correct: false, feedback: t`Det ville være $f(t) - 2$, altså en temperatur, der er $2$ grader lavere. Her trækkes der fra *tiden*, før $f$ bruges.` },
      ],
      explanation: t`Alt, hvad der sker ved indløbet, sker $2$ sekunder senere ved føleren. Senere er til højre på tidsaksen.`,
    },
    {
      type: 'widget',
      widget: 'transform',
      fn: 'e^(-x^2)',
      c: 2,
      sliders: ['c'],
      view: { xMin: -6, xMax: 6, yMin: -0.5, yMax: 1.5 },
      caption: t`$f(x) = \mathrm{e}^{-x^2}$ og $f(x - c)$. Toppen ligger dér, hvor $x - c$ er $0$, altså i $x = c$.`,
    },
    {
      type: 'text',
      body: t`Spørg altid: Hvilket $x$ giver $f$ det samme tal ind som før? I $f(x - 2)$ er det et $x$, der er $2$ større. I $f(2x)$ er det et $x$, der er halvt så stort. Det, der før skete i $x = 6$, sker nu allerede i $x = 3$, så grafen bliver presset sammen mod $y$-aksen. Tallene uden for $f$ er lettere, for de ændrer kun den færdige funktionsværdi.`,
    },
    {
      type: 'derivation',
      title: 'Hvad gør hvert tal?',
      lines: [
        { latex: t`f(x) + d`, note: t`Grafen flyttes $d$ op. Er $d$ negativ, flyttes den ned.` },
        { latex: t`a\cdot f(x)`, note: t`Alle afstande til $x$-aksen ganges med $|a|$. Er $a$ negativ, spejles grafen også i $x$-aksen.` },
        { latex: t`f(x - c)`, note: t`Grafen flyttes $c$ til *højre*. Er $c$ negativ, flyttes den til venstre.` },
        { latex: t`f(bx)`, note: t`Alle afstande til $y$-aksen *divideres* med $|b|$. Er $b$ negativ, spejles grafen også i $y$-aksen.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Alle fire på én gang',
      body: t`Lad $a \neq 0$ og $b \neq 0$. Punktet $(x_0, y_0)$ på grafen for $f$ svarer til punktet $\left(\frac{x_0}{b} + c,\; ay_0 + d\right)$ på grafen for`,
      latex: t`g(x) = a\cdot f\bigl(b(x - c)\bigr) + d.`,
      proofIntro: t`Kravet er, at $f$ skal have $x_0$ ind igen:`,
      proof: [
        { latex: t`b(x - c) = x_0 \;\Leftrightarrow\; x = \frac{x_0}{b} + c`, note: 'Ligningen løses baglæns. Derfor virker tallene i parentesen modsat af, hvad man venter.' },
        { latex: t`g(x) = a\cdot f(x_0) + d = ay_0 + d`, note: 'Uden for parentesen regnes der lige ud.' },
      ],
    },
    {
      type: 'widget',
      widget: 'transform',
      fn: 'sin(x)',
      a: 2,
      b: 2,
      c: 1,
      d: 0,
      view: { xMin: -4, xMax: 7, yMin: -4, yMax: 4 },
      caption: t`Skru på ét tal ad gangen. Læg mærke til, at $c$ flytter kurven lige langt, uanset hvor meget $b$ har presset den sammen.`,
    },
    {
      type: 'mistake',
      title: 'Sæt faktoren uden for parentes først',
      wrong: t`f(2x + 6)\colon\ 6 \text{ til venstre}`,
      right: t`f(2x + 6) = f\bigl(2(x + 3)\bigr)\colon\ 3 \text{ til venstre}`,
      explanation: t`Forskydningen kan først aflæses, når $x$ står alene i parentesen. Kontrollér med det sted, hvor $f$ får $0$ ind: $2x + 6 = 0$ giver $x = -3$, ikke $-6$.`,
    },
    {
      type: 'example',
      title: 'Hvor meget er kurven forsinket?',
      problem: t`Spændingen i den ene fase af et trefaset net er $u(t) = 325\sin(100\pi t)$ volt. Den næste fase er $v(t) = 325\sin\left(100\pi t - \frac{2\pi}{3}\right)$. Hvor meget er $v$ forsinket i forhold til $u$?`,
      steps: [
        { text: t`Sæt faktoren foran $t$ uden for parentes:`, latex: t`100\pi t - \frac{2\pi}{3} = 100\pi\left(t - \frac{1}{150}\right)` },
        { text: t`Forsinkelsen er $\frac{1}{150}$ s. Sammenlign med perioden, altså den tid, det tager $100\pi t$ at vokse med $2\pi$:`, latex: t`T = \frac{2\pi}{100\pi} = \frac{1}{50}\,\mathrm{s} = 20\,\mathrm{ms}, \qquad \frac{1}{150}\,\mathrm{s} \approx 6{,}67\,\mathrm{ms} = \frac{T}{3}` },
        { text: t`Fasen $v$ ligger altså en tredjedel periode efter $u$. Den tredje fase ligger en tredjedel periode efter $v$, så de tre faser er fordelt jævnt over perioden.` },
      ],
    },
    {
      type: 'text',
      body: t`Enhver svingning $A\sin(\omega t + \varphi)$ kan læses på samme måde: Amplituden er $|A|$, perioden er $\frac{2\pi}{\omega}$, og kurven er flyttet $\frac{\varphi}{\omega}$ til venstre, når $\varphi$ og $\omega$ er positive.`,
    },
    { type: 'exercise', generator: 'graph-transformation', difficulty: 2, seed: 12 },
  ],
  practice: [
    {
      type: 'text',
      body: t`Tegn en hurtig skitse, før du regner. Den afslører de fleste fortegnsfejl.`,
    },
    { type: 'exercise', generator: 'function-domain', difficulty: 2, seed: 2 },
    { type: 'exercise', generator: 'line-through-points', difficulty: 2, seed: 20 },
    { type: 'exercise', generator: 'parabola-vertex', difficulty: 3, seed: 14 },
    { type: 'exercise', generator: 'graph-transformation', difficulty: 3, seed: 1 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'composite-inverse', text: 'Næste skridt er at sætte funktioner ind i hinanden og at gå baglæns fra funktionsværdien.' },
        { kind: 'lesson', id: 'derivative-concept', text: t`Tangenten er linjen $y = a(x - x_0) + y_0$ med $a = f'(x_0)$.` },
        { kind: 'lesson', id: 'linearisation', text: 'Tæt ved et punkt kan en krum graf erstattes af en ret linje. Der er brug for linjens ligning igen.' },
        { kind: 'lesson', id: 'complex-algebra', text: t`Når $D < 0$, rammer parablen ikke $x$-aksen. Rødderne er komplekse, og toppunktets $x$-koordinat er deres realdel.` },
        { kind: 'lesson', id: 'trigonometric-graphs', text: t`En harmonisk svingning er grafen for sinus, der er strakt og flyttet. Frekvensen og fasen aflæses i parentesen.` },
      ],
    },
  ],
};
