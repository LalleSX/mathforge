import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  composition: [
    {
      type: 'text',
      body: t`Tryktransmitteren fra forrige lektion giver strømmen $I(p) = 1{,}6p + 4$ i mA, når trykket er $p$ bar. Strømmen løber gennem en modstand på $250\,\Omega$, og over den måles spændingen $U(I) = 0{,}25I$ i volt. Det ene resultat sættes ind i det næste: $U(I(p)) = 0{,}25(1{,}6p + 4) = 0{,}4p + 1$. Nu fører én funktion hele vejen fra tryk til spænding, fra $1$ V ved $0$ bar til $5$ V ved $10$ bar.`,
    },
    {
      type: 'definition',
      title: 'Sammensat funktion',
      body: t`I den **sammensatte funktion** $f \circ g$ (læses *f bolle g*) regner den **indre funktion** $g$ først, og den **ydre funktion** $f$ bruges på resultatet. $x$ skal ligge i $\operatorname{Dm}(g)$, og $g(x)$ skal ligge i $\operatorname{Dm}(f)$.`,
      latex: t`(f \circ g)(x) = f\bigl(g(x)\bigr)`,
    },
    {
      type: 'text',
      body: t`Rækkefølgen er altså indefra og ud, selv om $f$ står først. Ovenfor viser enhederne, at $I$ må være den indre: $U$ skal have en strøm ind, ikke et tryk. I ren matematik er der ingen enheder til at hjælpe, og så er det let at bytte om.`,
    },
    {
      type: 'predict',
      id: 'order',
      question: t`Lad $f(x) = x^2$ og $g(x) = x + 3$. Hvad er $f(g(x))$?`,
      options: [
        { text: t`$(x + 3)^2$`, spoken: 'parentesen x plus tre i anden', correct: true },
        { text: t`$x^2 + 3$`, spoken: 'x i anden plus tre', correct: false, feedback: t`Det er $g(f(x))$: Her er $x$ kvadreret, før der bliver lagt $3$ til.` },
        { text: t`$x^2(x + 3)$`, spoken: 'x i anden gange parentesen x plus tre', correct: false, feedback: t`Det er produktet $f(x)\cdot g(x)$. En sammensat funktion sætter ind i stedet for at gange.` },
        { text: t`$x^2 + 9$`, spoken: 'x i anden plus ni', correct: false, feedback: t`Indsættelsen er rigtig, men $(x + 3)^2 = x^2 + 6x + 9$. Det dobbelte produkt mangler.` },
      ],
      explanation: t`$g(x) = x + 3$ regner først, og $f$ kvadrerer resultatet. Prøv med $x = 1$: $f(g(1)) = 4^2 = 16$, mens $g(f(1)) = 1 + 3 = 4$. De to rækkefølger giver hver sin funktion.`,
    },
    {
      type: 'example',
      title: 'Definitionsmængden følger med',
      problem: t`Lad $f(x) = \sqrt{x}$ og $g(x) = 4 - x^2$. Bestem $f(g(x))$ og $g(f(x))$ med definitionsmængder.`,
      steps: [
        { text: t`Sæt $4 - x^2$ ind på pladsen under rodtegnet:`, latex: t`f(g(x)) = \sqrt{4 - x^2}` },
        { text: t`$g(x)$ må ikke være negativ:`, latex: t`4 - x^2 \ge 0 \;\Leftrightarrow\; -2 \le x \le 2` },
        { text: t`Sæt $\sqrt{x}$ ind i $g$:`, latex: t`g(f(x)) = 4 - \bigl(\sqrt{x}\bigr)^2 = 4 - x, \qquad x \ge 0` },
        { text: t`Udtrykket $4 - x$ kan regnes ud for alle $x$, men kravet $x \ge 0$ gælder stadig. Den indre funktion skal jo bruges først, og $\sqrt{x}$ findes ikke for negative $x$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Erstat hvert eneste x',
      wrong: t`f(x) = x^2 + 3x\colon\quad f(x + 1) = (x + 1)^2 + 3x`,
      right: t`f(x) = x^2 + 3x\colon\quad f(x + 1) = (x + 1)^2 + 3(x + 1)`,
      explanation: t`Når $x$ står flere steder, bliver det ene let overset. Skriv forskriften med tomme parenteser, $f(\;) = (\;)^2 + 3(\;)$, og fyld det samme i dem alle. Den indsættelse får du brug for i differenskvotienten, hvor $f(x_0 + h)$ skal regnes ud.`,
    },
    { type: 'exercise', generator: 'composite-function', difficulty: 1, seed: 13, title: 'Prøv selv' },
  ],
  decompose: [
    {
      type: 'text',
      body: t`Kædereglen og integration ved substitution begynder begge med den modsatte opgave: Du har den færdige funktion og skal finde de to, den er sat sammen af. Forestil dig, at du regner funktionsværdien ud for et bestemt tal, én operation ad gangen. Den *sidste* operation er den ydre funktion. Tallet, du har stående lige før, er værdien af den indre.`,
    },
    {
      type: 'predict',
      id: 'sine-squared',
      question: t`Hvad betyder $\sin^2 x$?`,
      options: [
        { text: t`$(\sin x)^2$`, spoken: 'parentesen sinus x i anden', correct: true },
        { text: t`$\sin(x^2)$`, spoken: 'sinus af x i anden', correct: false, feedback: t`Her er det *vinklen*, der er kvadreret. For $x = \frac{\pi}{2}$ giver det ca. $0{,}62$, mens $\sin^2 x$ giver $1$.` },
        { text: t`$\sin(\sin x)$`, spoken: 'sinus af sinus x', correct: false, feedback: t`Eksponenten betyder, at sinusværdien kvadreres, ikke at sinus bruges to gange i træk. For $x = \frac{\pi}{2}$ giver $\sin(\sin x)$ ca. $0{,}84$, mens $\sin^2 x$ giver $1$.` },
        { text: t`$2\sin x$`, spoken: 'to sinus x', correct: false, feedback: t`En eksponent er ikke en faktor. $2\sin x$ kan blive $2$, men kvadratet på en sinusværdi er højst $1$.` },
      ],
      explanation: t`Skrivemåden sparer en parentes. Sinusværdien regnes ud først og kvadreres til sidst, så $\sin$ er den indre funktion.`,
    },
    {
      type: 'example',
      title: 'Fire udtryk skilt ad',
      problem: t`Skriv $\mathrm{e}^{-x^2}$, $\sqrt{1 + x^2}$, $\sin^2 x$ og $\ln(3x)$ som $f(g(x))$.`,
      steps: [
        { text: t`I $\mathrm{e}^{-x^2}$ regnes hele eksponenten ud først:`, latex: t`f(u) = \mathrm{e}^u, \qquad g(x) = -x^2` },
        { text: t`I $\sqrt{1 + x^2}$ skal summen være færdig, før roden kan tages:`, latex: t`f(u) = \sqrt{u}, \qquad g(x) = 1 + x^2` },
        { text: t`I $\sin^2 x$ kommer kvadratet sidst:`, latex: t`f(u) = u^2, \qquad g(x) = \sin x` },
        { text: t`I $\ln(3x)$ ganges der med $3$, før logaritmen bruges:`, latex: t`f(u) = \ln u, \qquad g(x) = 3x` },
      ],
    },
    {
      type: 'note',
      tone: 'warning',
      body: t`$\cos^2 x$ og $\ln^2 x$ læses på samme måde. Men $\sin^{-1} x$ er en undtagelse: Det betyder den omvendte funktion $\arcsin x$ og ikke $\frac{1}{\sin x}$.`,
    },
    {
      type: 'example',
      title: 'Et lavpasfilter',
      problem: t`Et lavpasfilter med tidskonstanten $\tau$ ganger amplituden af en svingning med $G(\omega) = \dfrac{1}{\sqrt{1 + (\omega\tau)^2}}$, hvor $\omega$ er vinkelfrekvensen. Skil $G$ ad i en indre og en ydre funktion, og beregn $G$ for $\omega\tau = 1$.`,
      steps: [
        { text: 'De to sidste operationer, roden og brøken, kan samles i én potens:', latex: t`G(\omega) = \bigl(1 + (\omega\tau)^2\bigr)^{-1/2}` },
        { text: 'Nu er der kun én ydre funktion:', latex: t`f(u) = u^{-1/2}, \qquad g(\omega) = 1 + (\omega\tau)^2` },
        { text: t`For $\omega\tau = 1$ giver den indre funktion $2$:`, latex: t`f(2) = \frac{1}{\sqrt{2}} \approx 0{,}71` },
        { text: t`Ved den frekvens slipper altså $71\,\%$ af amplituden igennem. Jo større $\omega$ er, jo større bliver $g(\omega)$, og jo mindre bliver $G(\omega)$: Filteret dæmper de hurtige svingninger mest.` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      body: t`Der er tit flere rigtige svar. I $3\mathrm{e}^{-x^2}$ kan både $x^2$, $-x^2$ og $\mathrm{e}^{-x^2}$ være den indre funktion. Når du skal bruge kædereglen, vælger du den opdeling, der gør begge dele lette at differentiere: her $f(u) = 3\mathrm{e}^u$ og $g(x) = -x^2$.`,
    },
    { type: 'exercise', generator: 'composite-function', difficulty: 3, seed: 12 },
  ],
  inverse: [
    {
      type: 'text',
      body: t`Du måler $12$ mA fra tryktransmitteren. Hvad er trykket? Nu kender du funktionsværdien og skal finde det tal, den kommer fra. Af $I = 1{,}6p + 4$ får du $p = \frac{I - 4}{1{,}6}$, så $12$ mA svarer til $5$ bar. Det kan kun lade sig gøre, fordi hver strøm hører til ét bestemt tryk.`,
    },
    {
      type: 'definition',
      title: 'Omvendt funktion',
      body: t`$f$ er **injektiv**, når forskellige $x$ altid giver forskellige funktionsværdier. Så har $f$ en **omvendt funktion** $f^{-1}$ (også kaldet den inverse), der går fra $y$ tilbage til $x$. Dens definitionsmængde er $\operatorname{Vm}(f)$.`,
      latex: t`y = f(x) \;\Leftrightarrow\; x = f^{-1}(y)`,
    },
    {
      type: 'predict',
      id: 'inverse-value',
      question: t`Funktionen $f(x) = x^3 + x + 1$ er voksende. Hvad er $f^{-1}(3)$?`,
      options: [
        { text: t`$1$`, spoken: 'en', correct: true },
        { text: t`$31$`, spoken: 'enogtredive', correct: false, feedback: t`Det er $f(3)$. Du skal den anden vej: Hvilket $x$ *giver* $3$?` },
        { text: t`$\frac{1}{31}$`, spoken: 'en enogtredivtedel', correct: false, feedback: t`Det er $\frac{1}{f(3)}$. Minus én efter et funktionsnavn er ikke en eksponent.` },
        { text: t`Det kræver en forskrift for $f^{-1}$.`, spoken: 'Det kræver en forskrift for den omvendte funktion.', correct: false, feedback: t`En enkelt værdi kan du finde uden. Prøv dig frem med små hele tal, til $f(x)$ bliver $3$.` },
      ],
      explanation: t`$f^{-1}(3)$ er det $x$, der giver $f(x) = 3$, og $f(1) = 1 + 1 + 1 = 3$. Da $f$ er voksende, er der ikke andre.`,
    },
    {
      type: 'text',
      body: t`Punktet $(1, 3)$ på grafen for $f$ bliver til $(3, 1)$ på grafen for $f^{-1}$. At bytte om på koordinaterne er det samme som at spejle i linjen $y = x$. Det gælder alle punkterne, så hele grafen for $f^{-1}$ er et spejlbillede af grafen for $f$.`,
    },
    {
      type: 'widget',
      widget: 'inverse',
      fn: 'x^2',
      x0: 1.5,
      domain: [0, 2],
      view: { xMin: -2.5, xMax: 4.5, yMin: -1, yMax: 4.5 },
      caption: t`Den højre halvdel af grafen for $x^2$, her tegnet for $0 \le x \le 2$, og spejlbilledet, som er grafen for $\sqrt{x}$.`,
    },
    {
      type: 'text',
      body: t`Hvorfor kun den højre halvdel? Fordi $2^2$ og $(-2)^2$ begge er $4$, så ud fra $4$ alene kan du ikke se, hvor du kom fra. Når alle $x$ er tilladt, har $x^2$ derfor ingen omvendt funktion. Du må vælge en halvdel: For $x \ge 0$ er den omvendte $\sqrt{x}$, og for $x \le 0$ er den $-\sqrt{x}$. I en model er det situationen, der vælger. En sidelængde er for eksempel aldrig negativ.`,
    },
    {
      type: 'theorem',
      title: 'Voksende eller aftagende er nok',
      body: t`Hvis $f$ er voksende i hele $\operatorname{Dm}(f)$, eller aftagende i hele $\operatorname{Dm}(f)$, har $f$ en omvendt funktion.`,
      proofIntro: t`Tag to forskellige tal i $\operatorname{Dm}(f)$, og kald det mindste $x_1$ og det største $x_2$.`,
      proof: [
        { latex: t`x_1 < x_2 \;\Rightarrow\; f(x_1) < f(x_2)`, note: t`Når $f$ er voksende. Er $f$ aftagende, bliver det $f(x_1) > f(x_2)$.` },
        { latex: t`f(x_1) \neq f(x_2)`, note: t`Forskellige $x$ giver altså forskellige værdier, og så er $f$ injektiv.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Den omvendte er ikke den reciprokke',
      wrong: t`f(x) = 2x\colon\quad f^{-1}(x) = \frac{1}{2x}`,
      right: t`f(x) = 2x\colon\quad f^{-1}(x) = \frac{x}{2}`,
      explanation: t`Skrivemåden ligner $x^{-1} = \frac{1}{x}$, og derfor er fejlen så almindelig. Det modsatte af at gange med $2$ er at dividere med $2$. Sæt ind, hvis du er i tvivl: $f^{-1}(f(x))$ skal give $x$.`,
    },
    { type: 'exercise', generator: 'inverse-function', difficulty: 1, seed: 5 },
  ],
  finding: [
    {
      type: 'text',
      body: t`Forskriften for $f^{-1}$ finder du i tre skridt: Skriv $y = f(x)$, isolér $x$, og byt til sidst om på navnene $x$ og $y$. Det sidste skridt ændrer kun bogstaverne, så den nye funktion også får $x$ som variabel. Angiv også definitionsmængden for $f^{-1}$. Den er værdimængden for $f$.`,
    },
    {
      type: 'example',
      title: t`$x$ både i tæller og nævner`,
      problem: t`Bestem den omvendte funktion til $f(x) = \dfrac{3x - 1}{x + 2}$.`,
      steps: [
        { text: t`Skriv $y = f(x)$, og gang med nævneren:`, latex: t`y(x + 2) = 3x - 1` },
        { text: t`Saml leddene med $x$ på den ene side og resten på den anden:`, latex: t`2y + 1 = 3x - yx` },
        { text: t`Sæt $x$ uden for parentes. Det er det skridt, der får de to $x$ til at blive til ét:`, latex: t`2y + 1 = x(3 - y) \;\Leftrightarrow\; x = \frac{2y + 1}{3 - y}` },
        { text: t`Byt om på navnene. For $y = 3$ ville ligningen ovenfor sige $7 = 0$, så $3$ er ikke en funktionsværdi for $f$:`, latex: t`f^{-1}(x) = \frac{2x + 1}{3 - x}, \qquad x \neq 3` },
        { text: t`Kontrollér med et tal. $f(1) = \frac{2}{3}$, og den omvendte skal føre tilbage til $1$:`, latex: t`f^{-1}\left(\tfrac{2}{3}\right) = \frac{\frac{4}{3} + 1}{3 - \frac{2}{3}} = \frac{\frac{7}{3}}{\frac{7}{3}} = 1` },
      ],
    },
    {
      type: 'text',
      body: t`Står $x$ kun ét sted, kan du ophæve operationerne én for én. Den sidste skal ophæves først, ligesom skoene skal af før strømperne. $f(x) = 2x + 6$ ganger med $2$ og lægger så $6$ til. Den omvendte trækker $6$ fra og dividerer så med $2$, så resultatet er $\frac{x - 6}{2}$ og ikke $\frac{x}{2} - 6$. Til hver operation skal du kende den, der ophæver den:`,
    },
    {
      type: 'derivation',
      title: 'Funktioner, der ophæver hinanden',
      lines: [
        { latex: t`y = x^2,\; x \ge 0 \;\Leftrightarrow\; x = \sqrt{y},\; y \ge 0`, note: t`For $x \le 0$ er det $x = -\sqrt{y}$.` },
        { latex: t`y = \mathrm{e}^x \;\Leftrightarrow\; x = \ln y,\; y > 0`, note: t`Eksponentialfunktionen er altid positiv. Derfor har kun positive tal en logaritme.` },
        { latex: t`y = \tan x,\; -\tfrac{\pi}{2} < x < \tfrac{\pi}{2} \;\Leftrightarrow\; x = \arctan y`, note: t`Tangens gentager sig med perioden $\pi$. Man har valgt den gren, der går gennem $(0, 0)$.` },
      ],
    },
    {
      type: 'example',
      title: t`$x$ i eksponenten`,
      problem: t`Bestem den omvendte funktion til $f(x) = \mathrm{e}^{2x} - 3$.`,
      steps: [
        { text: t`Subtraktionen kom sidst, så den ophæves først:`, latex: t`y + 3 = \mathrm{e}^{2x}` },
        { text: t`Tag logaritmen på begge sider. Det kræver $y + 3 > 0$:`, latex: t`\ln(y + 3) = 2x` },
        { text: t`Divider med $2$, og byt om på navnene:`, latex: t`f^{-1}(x) = \tfrac{1}{2}\ln(x + 3), \qquad x > -3` },
        { text: t`Kontrol: $f(0) = 1 - 3 = -2$, og $f^{-1}(-2) = \tfrac{1}{2}\ln 1 = 0$. Kravet $x > -3$ passer også, for $\mathrm{e}^{2x} - 3$ er altid større end $-3$.` },
      ],
    },
    {
      type: 'predict',
      id: 'arctan-of-tan',
      question: t`Hvad er $\arctan\left(\tan\frac{3\pi}{4}\right)$?`,
      options: [
        { text: t`$-\frac{\pi}{4}$`, spoken: 'minus pi fjerdedele', correct: true },
        { text: t`$\frac{3\pi}{4}$`, spoken: 'tre pi fjerdedele', correct: false, feedback: t`Det ville passe, hvis $\frac{3\pi}{4}$ lå på den valgte gren. Men $\arctan$ giver altid et tal mellem $-\frac{\pi}{2}$ og $\frac{\pi}{2}$.` },
        { text: t`$\frac{\pi}{4}$`, spoken: 'pi fjerdedele', correct: false, feedback: t`Se på fortegnet: $\tan\frac{3\pi}{4} = -1$, mens $\tan\frac{\pi}{4} = 1$.` },
        { text: t`$-1$`, spoken: 'minus en', correct: false, feedback: t`Det er $\tan\frac{3\pi}{4}$. Du mangler at finde vinklen, der hører til.` },
      ],
      explanation: t`$\tan\frac{3\pi}{4} = -1$, og den vinkel på grenen, der har tangens $-1$, er $-\frac{\pi}{4}$. De to funktioner ophæver altså kun hinanden på den valgte gren. Det er vigtigt for komplekse tal: $-1 + \mathrm{i}$ har argumentet $\frac{3\pi}{4}$, men $\arctan\frac{1}{-1}$ giver $-\frac{\pi}{4}$.`,
    },
    {
      type: 'widget',
      widget: 'inverse',
      fn: 'tan(x)',
      x0: 1,
      domain: [-1.4, 1.4],
      view: { xMin: -4, xMax: 4, yMin: -4, yMax: 4 },
      caption: t`Grenen af $\tan x$ gennem $(0, 0)$ og spejlbilledet $\arctan x$. De lodrette asymptoter $x = \pm\frac{\pi}{2}$ bliver til vandrette, så $\arctan x$ aldrig når $\pm\frac{\pi}{2}$.`,
    },
    { type: 'exercise', generator: 'inverse-function', difficulty: 2, seed: 10 },
  ],
  practice: [
    {
      type: 'text',
      body: t`Kontrollér dine svar med et enkelt tal. Regn den sammensatte funktion ud indefra, og se, om dit svar giver det samme. En omvendt funktion skal føre dig tilbage til det tal, du begyndte med.`,
    },
    { type: 'exercise', generator: 'composite-function', difficulty: 2, seed: 6 },
    { type: 'exercise', generator: 'composite-function', difficulty: 3, seed: 10 },
    { type: 'exercise', generator: 'inverse-function', difficulty: 3, seed: 16 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'differentiation-rules', text: 'Kædereglen kan først bruges, når du har fundet den indre og den ydre funktion.' },
        { kind: 'lesson', id: 'integration-methods', text: t`Integration ved substitution er kædereglen baglæns. Den begynder også med at finde den indre funktion.` },
        { kind: 'lesson', id: 'complex-polar', text: t`Argumentet for et komplekst tal kan ligge uden for den gren, $\arctan$ hører til. Derfor skal du kende kvadranten.` },
        { kind: 'lesson', id: 'logarithms', text: t`$\ln x$ er den omvendte funktion til $\mathrm{e}^x$. Det forklarer både definitionsmængden og regnereglerne.` },
        { kind: 'formula', id: 'inverse-derivative', text: t`Spejlingen bytter om på $\Delta x$ og $\Delta y$. Derfor er hældningen $\frac{1}{f'(x_0)}$ i det spejlede punkt, og det giver $(\ln x)' = \frac{1}{x}$.` },
      ],
    },
  ],
};
