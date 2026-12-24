import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  equivalent: [
    {
      type: 'text',
      body: t`En varmepumpe koster $120\,000$ kr. og derefter $11\,000$ kr. om året i drift. Et gasfyr koster $50\,000$ kr. og derefter $21\,000$ kr. om året. Efter $t$ år har de kostet det samme, når`,
    },
    { type: 'math', latex: t`120\,000 + 11\,000t = 50\,000 + 21\,000t.` },
    {
      type: 'text',
      body: t`Træk $50\,000$ og $11\,000t$ fra på begge sider. Så står der $70\,000 = 10\,000t$. Divider med $10\,000$, og du har svaret: $t = 7$ år. Hvert skridt gav en ny ligning, men løsningen var den samme hele vejen.`,
    },
    {
      type: 'definition',
      title: 'Ensbetydende ligninger',
      body: t`To ligninger er **ensbetydende**, når de har præcis de samme løsninger. Det skrives med tegnet $\Leftrightarrow$. At løse en ligning er at lave en kæde af ensbetydende ligninger, indtil løsningen kan aflæses.`,
    },
    {
      type: 'theorem',
      title: 'Skridt, der bevarer løsningerne',
      body: t`Du må lægge det samme til på begge sider, og du må gange begge sider med det samme tal, når tallet *ikke er* $0$. At trække fra og at dividere er de samme to skridt med $-c$ og $\frac{1}{k}$.`,
      latex: t`\begin{aligned} A = B \;&\Leftrightarrow\; A + c = B + c \\ A = B \;&\Leftrightarrow\; kA = kB \qquad (k \neq 0) \end{aligned}`,
    },
    {
      type: 'text',
      body: t`Skridtene er sikre, fordi du kan gå tilbage igen: Har du lagt $c$ til, kan du trække $c$ fra. Ganger du med $0$, står der $0 = 0$, og så er der ingen vej tilbage.`,
    },
    {
      type: 'predict',
      id: 'unsafe-step',
      question: t`Ligningen $2x = 6$ har kun løsningen $3$. Et af skridtene her giver en ligning med *flere* løsninger. Hvilket?`,
      options: [
        { text: t`Gang begge sider med $x$.`, spoken: 'Gang begge sider med x.', correct: true },
        { text: t`Træk $6$ fra på begge sider.`, spoken: 'Træk seks fra på begge sider.', correct: false, feedback: t`$2x - 6 = 0$ har stadig kun løsningen $3$. Du kan komme tilbage ved at lægge $6$ til.` },
        { text: t`Divider begge sider med $-2$.`, spoken: 'Divider begge sider med minus to.', correct: false, feedback: t`$-x = -3$ har stadig kun løsningen $3$. Det afgørende er, at $-2$ ikke er $0$.` },
        { text: t`Læg $x^2$ til på begge sider.`, spoken: 'Læg x i anden til på begge sider.', correct: false, feedback: t`Uanset hvad $x$ er, bliver der lagt det samme tal til på begge sider, og det kan trækkes fra igen.` },
      ],
      explanation: t`$2x^2 = 6x$ har løsningerne $3$ og $0$. For $x = 0$ er der nemlig ganget med $0$. At kvadrere begge sider kan også give flere løsninger: $x = 3$ har én løsning, men $x^2 = 9$ har to.`,
    },
    {
      type: 'example',
      title: 'En ligning med brøker',
      problem: t`Løs ligningen $\dfrac{x + 1}{2} - \dfrac{x - 3}{5} = 2$.`,
      steps: [
        { text: t`Gang begge sider med fællesnævneren $10$. Sæt parentes om hver tæller:`, latex: t`5(x + 1) - 2(x - 3) = 20` },
        { text: 'Gang parenteserne ud. Minus gælder begge led i den sidste:', latex: t`5x + 5 - 2x + 6 = 20` },
        { text: t`Saml leddene med $x$ på venstre side og tallene på højre side:`, latex: t`3x = 9 \quad\Leftrightarrow\quad x = 3` },
        { text: 'Kontrollér i den oprindelige ligning:', latex: t`\frac{3 + 1}{2} - \frac{3 - 3}{5} = 2 - 0 = 2` },
      ],
    },
    { type: 'exercise', generator: 'equation-solving', difficulty: 1, seed: 8, title: 'Prøv selv' },
  ],
  quadratic: [
    {
      type: 'text',
      body: t`Ligningen $(x - 1)^2 = 4$ kan løses i hovedet: $x - 1$ er enten $2$ eller $-2$, så $x = 3$ eller $x = -1$. Ligningen $x^2 - 2x - 3 = 0$ ser sværere ud, for her står $x$ to steder. Men det er den samme ligning, ganget ud. Idéen er derfor at gå den anden vej og samle $x$ i ét kvadrat. Det kaldes **kvadratkomplettering**.`,
    },
    {
      type: 'predict',
      id: 'number-of-solutions',
      question: t`Parablen $y = (x - 1)^2 + d$ kan flyttes op og ned ved at ændre $d$. For hvilke $d$ har ligningen $(x - 1)^2 + d = 0$ to løsninger?`,
      options: [
        { text: t`$d < 0$`, spoken: 'd mindre end nul', correct: true },
        { text: t`$d > 0$`, spoken: 'd større end nul', correct: false, feedback: t`Så er venstre side altid positiv, for et kvadrat er aldrig negativt. Parablen ligger helt over $x$-aksen.` },
        { text: t`$d = 0$`, spoken: 'd lig med nul', correct: false, feedback: t`Så rører parablen kun $x$-aksen i ét punkt, $x = 1$.` },
        { text: t`Alle $d$, for det er en andengradsligning.`, spoken: 'Alle d, for det er en andengradsligning.', correct: false, feedback: t`En andengradsligning har *højst* to reelle løsninger. Prøv at flytte parablen op i figuren.` },
      ],
      explanation: t`Ligningen er $(x - 1)^2 = -d$. Den har to løsninger, når højre side er positiv, én, når den er $0$, og ingen, når den er negativ.`,
    },
    {
      type: 'widget',
      widget: 'transform',
      fn: 'x^2',
      c: 1,
      d: -4,
      sliders: ['d'],
      view: { xMin: -4, xMax: 6, yMin: -6, yMax: 9 },
      caption: t`Parablen $y = (x - 1)^2 + d$ sammen med $y = x^2$. Løsningerne er skæringerne med $x$-aksen. Øg $d$ fra $-4$, og se dem nærme sig hinanden, mødes i $x = 1$ og forsvinde.`,
    },
    {
      type: 'derivation',
      title: 'Udledning af løsningsformlen',
      intro: t`Lad $a \neq 0$. Vi omskriver $ax^2 + bx + c = 0$, så $x$ kun står ét sted.`,
      lines: [
        { latex: t`4a^2x^2 + 4abx + 4ac = 0`, note: t`Gang med $4a$. Så er første led et kvadrat, $(2ax)^2$, og vi undgår brøker.` },
        { latex: t`(2ax)^2 + 2\cdot 2ax\cdot b + b^2 = b^2 - 4ac`, note: t`Træk $4ac$ fra, og læg $b^2$ til. Så passer venstre side med første kvadratsætning.` },
        { latex: t`(2ax + b)^2 = b^2 - 4ac`, note: t`Nu står $x$ kun ét sted. Kald højre side $D$.` },
        { latex: t`2ax + b = \pm\sqrt{D}`, note: t`Kræver $D \ge 0$.` },
        { latex: t`x = \frac{-b \pm \sqrt{D}}{2a}`, note: t`Isolér $x$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Andengradsligningen',
      body: t`Lad $a \neq 0$. Tallet $D = b^2 - 4ac$ kaldes **diskriminanten** for ligningen $ax^2 + bx + c = 0$. Den har to reelle løsninger, når $D > 0$, én, når $D = 0$, og ingen, når $D < 0$. For $D \ge 0$ er løsningerne`,
      latex: t`x = \frac{-b \pm \sqrt{D}}{2a}, \qquad D = b^2 - 4ac.`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Kontrol på få sekunder',
      body: t`Er $x_1$ og $x_2$ løsningerne, så er $ax^2 + bx + c = a(x - x_1)(x - x_2)$. Gang ud, og sammenlign koefficienterne: $x_1 + x_2 = -\frac{b}{a}$ og $x_1x_2 = \frac{c}{a}$.`,
    },
    {
      type: 'example',
      title: 'Saml først, aflæs bagefter',
      problem: t`Løs ligningen $2x^2 = 5x + 3$.`,
      steps: [
        { text: t`Koefficienterne kan først aflæses, når højre side er $0$:`, latex: t`2x^2 - 5x - 3 = 0, \qquad a = 2, \quad b = -5, \quad c = -3` },
        { text: 'Beregn diskriminanten med parentes om de negative tal:', latex: t`D = (-5)^2 - 4\cdot 2\cdot(-3) = 25 + 24 = 49` },
        { text: 'Indsæt i formlen:', latex: t`x = \frac{5 \pm 7}{4} \quad\Leftrightarrow\quad x = 3 \quad\text{eller}\quad x = -\tfrac{1}{2}` },
        { text: 'Kontrollér med summen og produktet af løsningerne:', latex: t`3 + \left(-\tfrac{1}{2}\right) = \tfrac{5}{2} = -\frac{b}{a}, \qquad 3\cdot\left(-\tfrac{1}{2}\right) = -\tfrac{3}{2} = \frac{c}{a}` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Negativ diskriminant',
      body: t`Når $D < 0$, rammer parablen ikke $x$-aksen. Med komplekse tal har ligningen alligevel to løsninger, og i differentialligninger er det dem, der giver svingninger.`,
    },
    { type: 'exercise', generator: 'equation-solving', difficulty: 2, seed: 5 },
  ],
  'zero-product': [
    {
      type: 'predict',
      id: 'divide-by-x',
      question: t`Hvor mange løsninger har ligningen $x^3 = 4x$?`,
      options: [
        { text: 'Tre', correct: true },
        { text: 'To', correct: false, feedback: t`Dividerer du med $x$, får du $x^2 = 4$ med løsningerne $2$ og $-2$. Men du har kun lov til at dividere, når $x \neq 0$. Hvad sker der for $x = 0$?` },
        { text: 'Én', correct: false, feedback: t`$x = 2$ er en løsning. Prøv også med $x = -2$ og $x = 0$.` },
      ],
      explanation: t`Saml på venstre side, og faktorisér: $x^3 - 4x = x(x^2 - 4) = x(x + 2)(x - 2)$. Det er $0$ for $x = 0$, $x = -2$ og $x = 2$.`,
    },
    {
      type: 'theorem',
      title: 'Nulreglen',
      body: t`Et produkt er $0$, netop når mindst én af faktorerne er $0$.`,
      latex: t`A\cdot B = 0 \quad\Leftrightarrow\quad A = 0 \ \text{ eller } \ B = 0`,
      proofIntro: t`Er en af faktorerne $0$, er produktet også $0$. Antag omvendt, at $A\cdot B = 0$, og at $A$ *ikke* er $0$. Så må vi dividere med $A$:`,
      proof: [{ latex: t`B = \frac{0}{A} = 0` }],
    },
    {
      type: 'text',
      body: t`Fremgangsmåden er altid den samme: Få $0$ på højre side, faktorisér venstre side, og sæt hver faktor lig med $0$. Divider aldrig med den ubekendte, for så kan en løsning forsvinde uden varsel.`,
    },
    {
      type: 'example',
      title: 'En faktor, der aldrig er 0',
      problem: t`Løs ligningen $(x^2 - 3x)\,\mathrm{e}^{-x} = 0$.`,
      steps: [
        { text: t`Sæt $x$ uden for parentes i den første faktor:`, latex: t`x(x - 3)\,\mathrm{e}^{-x} = 0` },
        { text: t`$\mathrm{e}^{-x}$ er positiv for alle $x$, så den faktor giver ingen løsninger. De to andre giver`, latex: t`x = 0 \quad\text{eller}\quad x = 3` },
        { text: t`Du møder det samme argument, når en differentialligning bliver til en karakterligning: Eksponentialfunktionen er aldrig $0$, så den anden faktor må være det.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Reglen virker kun med nul',
      wrong: t`x(x - 3) = 10 \;\Rightarrow\; x = 10`,
      right: t`x(x - 3) = 10 \;\Leftrightarrow\; x^2 - 3x - 10 = 0`,
      explanation: t`Tallet $10$ kan være et produkt på uendelig mange måder, f.eks. $5\cdot 2$ og $(-2)\cdot(-5)$. Kun $0$ tvinger en af faktorerne til at være $0$. Få derfor $0$ på højre side, før du bruger reglen. Her er løsningerne $5$ og $-2$.`,
    },
    { type: 'exercise', generator: 'equation-solving', difficulty: 3, seed: 5 },
  ],
  'false-solutions': [
    {
      type: 'text',
      body: t`Nulreglen hjælper dig med ikke at *miste* løsninger. Det modsatte kan også ske. Af $A = B$ følger $A^2 = B^2$, men $A^2 = B^2$ gælder også, når $A = -B$. Når du kvadrerer, kan der altså komme **falske løsninger** til. Til gengæld forsvinder der ingen, så du kan sortere bagefter: Indsæt hvert tal i den *oprindelige* ligning.`,
    },
    {
      type: 'example',
      title: 'En ligning med kvadratrod',
      problem: t`Løs ligningen $\sqrt{x + 6} = x$.`,
      steps: [
        { text: 'Kvadrér begge sider, og saml leddene:', latex: t`x + 6 = x^2 \quad\Leftrightarrow\quad x^2 - x - 6 = 0` },
        { text: 'Løs andengradsligningen:', latex: t`(x - 3)(x + 2) = 0 \quad\Leftrightarrow\quad x = 3 \quad\text{eller}\quad x = -2` },
        { text: t`Indsæt $x = 3$ i den oprindelige ligning. Den er en løsning:`, latex: t`\sqrt{3 + 6} = \sqrt{9} = 3` },
        { text: t`Indsæt $x = -2$. Den er falsk, for venstre side er $2$, og højre side er $-2$:`, latex: t`\sqrt{-2 + 6} = \sqrt{4} = 2 \neq -2` },
        { text: t`Ligningen har kun løsningen $x = 3$. Tallet $-2$ løser $-\sqrt{x + 6} = x$, som giver den samme ligning, når den kvadreres.` },
      ],
    },
    {
      type: 'predict',
      id: 'zero-denominator',
      question: t`Ganger du $\dfrac{x^2}{x - 3} = \dfrac{9}{x - 3}$ med $x - 3$, får du $x^2 = 9$. Hvilke løsninger har den oprindelige ligning?`,
      options: [
        { text: t`Kun $-3$`, spoken: 'Kun minus tre', correct: true },
        { text: t`$3$ og $-3$`, spoken: 'tre og minus tre', correct: false, feedback: t`Begge løser $x^2 = 9$. Men indsæt $x = 3$ i den oprindelige ligning: Hvad bliver nævneren?` },
        { text: t`Kun $3$`, spoken: 'Kun tre', correct: false, feedback: t`For $x = 3$ er nævneren $0$, og så er ingen af siderne defineret.` },
        { text: 'Ingen', correct: false, feedback: t`Prøv $x = -3$: Begge sider er $\frac{9}{-6}$.` },
      ],
      explanation: t`For $x = 3$ ganger du med $0$, og det er ikke et ensbetydende skridt. Skriv betingelsen $x \neq 3$ ned, *før* du ganger brøken væk.`,
    },
    {
      type: 'example',
      title: 'Når modellen vælger',
      problem: t`En bil kører med farten $v$, målt i $\mathrm{m/s}$. Reaktionstiden er $1$ sekund, og bilen kan bremse med $8\,\mathrm{m/s^2}$. Så er standselængden $v + \frac{v^2}{16}$ meter. Hvor hurtigt må bilen køre, når den skal kunne standse på $45$ meter?`,
      steps: [
        { text: t`Sæt standselængden lig med $45$, og gang med $16$:`, latex: t`v + \frac{v^2}{16} = 45 \quad\Leftrightarrow\quad v^2 + 16v - 720 = 0` },
        { text: 'Løs andengradsligningen:', latex: t`D = 16^2 - 4\cdot 1\cdot(-720) = 3136 = 56^2, \qquad v = \frac{-16 \pm 56}{2}` },
        { text: t`Løsningerne er $20$ og $-36$. Begge opfylder ligningen, men en negativ fart giver ingen mening i modellen. Bilen må altså højst køre`, latex: t`v = 20\,\mathrm{m/s} = 72\,\mathrm{km/h}` },
      ],
    },
    { type: 'exercise', generator: 'equation-solving', difficulty: 4, seed: 3 },
  ],
  inequalities: [
    {
      type: 'text',
      body: t`En ulighed løses næsten som en ligning. Forskellen kan ses på tallinjen: $2 < 5$, men $-2 > -5$. Når to tal skifter fortegn, bytter de rækkefølge.`,
    },
    {
      type: 'theorem',
      title: 'Regneregler for uligheder',
      body: t`Du må lægge det samme til på begge sider og gange med et *positivt* tal. Ganger eller dividerer du med et *negativt* tal, vender ulighedstegnet. Gang derfor ikke med et udtryk, der indeholder $x$, før du kender dets fortegn.`,
      latex: t`\begin{aligned} a < b \;&\Leftrightarrow\; a + c < b + c \\ a < b \;&\Leftrightarrow\; ka < kb \qquad (k > 0) \\ a < b \;&\Leftrightarrow\; ka > kb \qquad (k < 0) \end{aligned}`,
    },
    {
      type: 'derivation',
      title: t`Eksempel: $3 - 2x < 11$`,
      lines: [
        { latex: t`-2x < 8`, note: t`Træk $3$ fra. Tegnet bliver, som det er.` },
        { latex: t`x > -4`, note: t`Divider med $-2$. Tegnet vender. Prøv med $x = 0$: $3 < 11$ er sandt, og $0 > -4$ er også sandt.` },
      ],
    },
    { type: 'exercise', generator: 'inequality', difficulty: 1, seed: 22, title: 'Prøv selv' },
    {
      type: 'predict',
      id: 'square-greater-than-nine',
      question: t`Hvilke $x$ opfylder $x^2 > 9$?`,
      options: [
        { text: t`$x < -3$ eller $x > 3$`, spoken: 'x mindre end minus tre, eller x større end tre', correct: true },
        { text: t`$x > 3$`, spoken: 'x større end tre', correct: false, feedback: t`Prøv med $x = -5$: $(-5)^2 = 25$ er også større end $9$.` },
        { text: t`$x > -3$ eller $x > 3$`, spoken: 'x større end minus tre, eller x større end tre', correct: false, feedback: t`Prøv med $x = 0$, som er større end $-3$: $0 > 9$ er falsk. Skrivemåden $x > \pm 3$ er en fælde.` },
        { text: t`$-3 < x < 3$`, spoken: 'x mellem minus tre og tre', correct: false, feedback: t`Prøv med $x = 0$: $0 > 9$ er falsk. Det er de tal, der *ikke* opfylder uligheden.` },
      ],
      explanation: t`Skriv uligheden som $x^2 - 9 > 0$. Parablen $y = x^2 - 9$ skærer $x$-aksen i $-3$ og $3$ og ligger over aksen uden for de to tal.`,
    },
    {
      type: 'text',
      body: t`Sådan løses enhver ulighed af anden grad: Få $0$ på højre side, og find rødderne. Et polynomium kan kun skifte fortegn ved en rod. Når der er to rødder, er det $a(x - x_1)(x - x_2)$, og hver faktor skifter fortegn ved sin egen rod. Derfor har det ét fortegn mellem rødderne og det modsatte uden for dem. Vender grenene opad, er det negativt mellem dem. Uden rødder har det samme fortegn overalt, og med kun én rod har det samme fortegn på begge sider af den.`,
    },
    {
      type: 'example',
      title: 'En ulighed af anden grad',
      problem: t`Løs uligheden $x^2 < x + 6$.`,
      steps: [
        { text: t`Få $0$ på højre side:`, latex: t`x^2 - x - 6 < 0` },
        { text: 'Find rødderne:', latex: t`(x + 2)(x - 3) = 0 \quad\Leftrightarrow\quad x = -2 \quad\text{eller}\quad x = 3` },
        { text: 'Grenene vender opad, så polynomiet er negativt mellem rødderne:', latex: t`-2 < x < 3` },
        { text: t`Kontrollér med et tal mellem rødderne, f.eks. $x = 0$, i den oprindelige ulighed: $0 < 6$ er sandt.` },
      ],
    },
    {
      type: 'definition',
      title: 'Numerisk værdi som afstand',
      body: t`**Den numeriske værdi** $|u|$ er afstanden fra $u$ til $0$. Derfor er $|x - a|$ afstanden mellem $x$ og $a$, og for $r > 0$ kan uligheden herunder læses direkte: $x$ ligger mindre end $r$ fra $a$.`,
      latex: t`|x - a| < r \quad\Leftrightarrow\quad a - r < x < a + r`,
    },
    {
      type: 'text',
      body: t`Sådan skrives tolerancer og fejlgrænser. En aksel med diameteren $25 \pm 0{,}02$ mm opfylder $|d - 25| \le 0{,}02$, altså $24{,}98 \le d \le 25{,}02$. Og når et Taylorpolynomium skal ramme en funktion med en fejl på højst $10^{-3}$, skrives kravet $|f(x) - T_n(x)| \le 10^{-3}$.`,
    },
    { type: 'exercise', generator: 'inequality', difficulty: 3, seed: 42 },
  ],
  systems: [
    {
      type: 'text',
      body: t`Den fuldstændige løsning til en differentialligning af anden orden har to konstanter, $C_1$ og $C_2$, og begyndelsesbetingelserne giver to ligninger, der bestemmer dem. Kaldes de ubekendte $x$ og $y$, er hver ligning en ret linje, og løsningen er skæringspunktet. Derfor er der normalt præcis én løsning. Er linjerne parallelle, er der ingen, og falder de sammen, er der uendelig mange.`,
    },
    {
      type: 'example',
      title: 'Substitution',
      problem: t`Funktionen $y = C_1\mathrm{e}^{3x} + C_2\mathrm{e}^{-2x}$ skal opfylde $y(0) = 5$ og $y'(0) = 0$. Bestem $C_1$ og $C_2$.`,
      steps: [
        { text: t`$y' = 3C_1\mathrm{e}^{3x} - 2C_2\mathrm{e}^{-2x}$. Indsæt $x = 0$, hvor begge eksponentialfunktioner er $1$:`, latex: t`\begin{aligned} C_1 + C_2 &= 5 \\ 3C_1 - 2C_2 &= 0 \end{aligned}` },
        { text: 'Isolér en ubekendt i den ene ligning, og indsæt udtrykket i den anden med parentes om:', latex: t`C_2 = 5 - C_1, \qquad 3C_1 - 2(5 - C_1) = 0` },
        { text: 'Nu er der kun én ubekendt:', latex: t`5C_1 = 10 \quad\Leftrightarrow\quad C_1 = 2, \qquad C_2 = 5 - 2 = 3` },
        { text: 'Kontrollér i den ligning, du ikke isolerede i:', latex: t`3\cdot 2 - 2\cdot 3 = 0` },
      ],
    },
    {
      type: 'text',
      body: t`Substitution er hurtig, når en ubekendt har koefficienten $1$ eller $-1$. Ellers får du brøker med det samme. Så er **lige store koefficienters metode** bedre: Gang ligningerne, så den ene ubekendte får samme koefficient i begge, og træk dem fra hinanden. Er koefficienterne modsatte, lægger du sammen.`,
    },
    {
      type: 'example',
      title: 'Lige store koefficienter',
      problem: t`Et solvarmeanlæg skal fyldes med $12$ liter væske med $40\,\%$ glykol. Du har væsker med $20\,\%$ og $50\,\%$. Hvor meget skal du bruge af hver?`,
      steps: [
        { text: t`Lad $x$ være antal liter med $20\,\%$ og $y$ antal liter med $50\,\%$. Den ene ligning gælder væsken i alt og den anden den rene glykol:`, latex: t`\begin{aligned} x + y &= 12 \\ 0{,}2x + 0{,}5y &= 0{,}4\cdot 12 = 4{,}8 \end{aligned}` },
        { text: t`Gang den første med $2$ og den anden med $10$, så $x$ har koefficienten $2$ i begge:`, latex: t`\begin{aligned} 2x + 2y &= 24 \\ 2x + 5y &= 48 \end{aligned}` },
        { text: t`Træk den første fra den anden, så $x$ går ud:`, latex: t`3y = 24 \quad\Leftrightarrow\quad y = 8, \qquad x = 12 - 8 = 4` },
        { text: t`Du skal altså bruge $4$ liter med $20\,\%$ og $8$ liter med $50\,\%$. Kontrollér mængden af glykol:`, latex: t`0{,}2\cdot 4 + 0{,}5\cdot 8 = 0{,}8 + 4 = 4{,}8` },
      ],
    },
    {
      type: 'mistake',
      title: 'Hele ligningen skal trækkes fra',
      wrong: t`\begin{aligned} 2x + 5y &= 16 \\ 2x - 3y &= 0 \\ \Rightarrow\; 2y &= 16 \end{aligned}`,
      right: t`\begin{aligned} 2x + 5y &= 16 \\ 2x - 3y &= 0 \\ \Rightarrow\; 8y &= 16 \end{aligned}`,
      explanation: t`Minus gælder alle led i den ligning, der trækkes fra: $5y - (-3y) = 8y$. Er du usikker på fortegnene, så gang den ene ligning med $-1$, og læg sammen i stedet.`,
    },
    { type: 'exercise', generator: 'linear-system', difficulty: 2, seed: 27 },
  ],
  practice: [
    { type: 'exercise', generator: 'equation-solving', difficulty: 2, seed: 7 },
    { type: 'exercise', generator: 'inequality', difficulty: 2, seed: 45 },
    { type: 'exercise', generator: 'linear-system', difficulty: 1, seed: 9 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'complex-algebra', text: 'Når diskriminanten er negativ, giver de komplekse tal de to løsninger, der mangler på tallinjen.' },
        { kind: 'lesson', id: 'function-graphs', text: t`Løsningerne til $f(x) = 0$ er de steder, hvor grafen skærer $x$-aksen. En parabels toppunkt ligger midt imellem dem.` },
        { kind: 'lesson', id: 'ode-characteristic', text: t`En differentialligning af anden orden løses med en andengradsligning, og $C_1$ og $C_2$ findes af to ligninger.` },
        { kind: 'lesson', id: 'newton-method', text: 'Kan en ligning ikke løses med regneregler, kan løsningen beregnes numerisk.' },
        { kind: 'formula', id: 'quadratic-formula', text: 'Løsningsformlen i formelsamlingen, med udledning.' },
      ],
    },
  ],
};
