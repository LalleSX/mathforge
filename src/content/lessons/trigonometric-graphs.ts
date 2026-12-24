import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  graphs: [
    {
      type: 'text',
      body: t`Et lod i en fjeder, spændingen i en stikkontakt og vandstanden i en havn giver den samme slags graf. Den kommer fra enhedscirklen: Lad punktet løbe rundt, og tegn dets højde som funktion af vinklen.`,
    },
    {
      type: 'predict',
      id: 'steepest',
      question: t`Hvor er grafen for $\sin x$ stejlest?`,
      options: [
        { text: 'Lige før den når toppen.', correct: false, feedback: t`Tæt på toppen bevæger punktet på cirklen sig næsten vandret, så højden ændrer sig kun lidt.` },
        { text: 'Dér, hvor den skærer førsteaksen.', correct: true },
        { text: 'Den er lige stejl hele vejen mellem bund og top.', correct: false, feedback: t`Så var grafen en zigzaglinje. Sammenlign, hvor meget $\sin x$ vokser fra $0$ til $\frac{\pi}{6}$ og fra $\frac{\pi}{3}$ til $\frac{\pi}{2}$.` },
      ],
      explanation: t`Når punktet passerer førsteaksen, bevæger det sig lodret, og højden ændrer sig hurtigst. På toppen bevæger det sig vandret, og grafen flader ud. Det er det, $(\sin x)' = \cos x$ siger: Hældningen er $\pm 1$ i nulpunkterne og $0$ i toppen.`,
    },
    {
      type: 'widget',
      widget: 'unit-circle',
      theta: 0.8,
      caption: t`Træk punktet en omgang rundt, og følg de to grafer. Cosinus gør det samme som sinus, blot en kvart omgang tidligere.`,
    },
    {
      type: 'definition',
      title: 'Periode',
      body: t`En funktion $f$ har **perioden** $T > 0$, hvis $f(x + T) = f(x)$ for alle $x$, og $T$ er det mindste positive tal med den egenskab.`,
    },
    {
      type: 'text',
      body: t`Alt andet kan aflæses på cirklen. I tabellen er $p$ et vilkårligt helt tal, og de to nederste linjer viser, hvor funktionen har sin største værdi $1$ og sin mindste værdi $-1$.`,
    },
    {
      type: 'math',
      latex: t`\def\arraystretch{1.5}\begin{array}{l|ccc} & \sin x & \cos x & \tan x \\ \hline \text{periode} & 2\pi & 2\pi & \pi \\ \text{nulpunkter} & \pi p & \frac{\pi}{2} + \pi p & \pi p \\ \text{størst i} & \frac{\pi}{2} + 2\pi p & 2\pi p & \text{–} \\ \text{mindst i} & -\frac{\pi}{2} + 2\pi p & \pi + 2\pi p & \text{–} \end{array}`,
    },
    {
      type: 'text',
      body: t`Tangens har hverken en største eller en mindste værdi. Når $x$ nærmer sig $\frac{\pi}{2}$ nedefra, bliver linjen fra $(0, 0)$ til punktet stejlere og stejlere: $\tan 1{,}5 \approx 14$ og $\tan 1{,}57 \approx 1256$. Grafen har en lodret asymptote i hvert af tallene $\frac{\pi}{2} + \pi p$.`,
    },
  ],
  harmonic: [
    {
      type: 'text',
      body: t`Virkelige svingninger har sjældent højden $1$ og perioden $2\pi$. Fire tal tilpasser sinuskurven til det, du måler.`,
    },
    {
      type: 'definition',
      title: 'Harmonisk svingning',
      body: t`Lad $A > 0$ og $\omega > 0$. Funktionen $f$ nedenfor er en **harmonisk svingning** omkring **midterlinjen** $y = k$. **Amplituden** $A$ er det største udsving fra midterlinjen. **Vinkelfrekvensen** $\omega$ fortæller, hvor mange radianer vinklen vokser pr. tidsenhed. **Fasen** $\varphi$ er vinklen til tiden $0$.`,
      latex: t`f(t) = A\sin(\omega t + \varphi) + k`,
    },
    {
      type: 'derivation',
      title: 'Perioden',
      lines: [
        { latex: t`\omega T = 2\pi`, note: t`En svingning er færdig, når vinklen er vokset med $2\pi$.` },
        { latex: t`T = \frac{2\pi}{\omega}`, note: t`**Frekvensen** er antallet af svingninger pr. tidsenhed, altså $\frac{1}{T}$. Er tiden i sekunder, er enheden $\mathrm{Hz}$.` },
      ],
    },
    {
      type: 'example',
      title: 'Spændingen i en stikkontakt',
      problem: t`Spændingen er $u(t) = 325\sin(100\pi t)\,\mathrm{V}$, når $t$ er i sekunder. Bestem amplitude, periode og frekvens.`,
      steps: [
        { text: t`Amplituden er faktoren foran sinus, altså $325\,\mathrm{V}$. Vinkelfrekvensen er tallet foran $t$:`, latex: t`\omega = 100\pi \approx 314\,\mathrm{rad/s}` },
        { text: 'Perioden:', latex: t`T = \frac{2\pi}{100\pi} = \frac{1}{50} = 0{,}02\,\mathrm{s}` },
        { text: 'Frekvensen:', latex: t`\frac{1}{T} = 50\,\mathrm{Hz}` },
      ],
    },
    {
      type: 'mistake',
      title: 'Vinkelfrekvensen er ikke frekvensen',
      wrong: t`T = \frac{1}{\omega} = \frac{1}{100\pi}`,
      right: t`T = \frac{2\pi}{\omega} = \frac{1}{50}`,
      explanation: t`Begge tal fortæller, hvor hurtigt det svinger, og navnene ligner hinanden. Men $\omega$ tæller *radianer* pr. sekund, og frekvensen tæller *hele svingninger* pr. sekund. På en svingning går der $2\pi$ radianer. Enheden afslører, hvad du har: $\mathrm{rad/s}$ eller $\mathrm{Hz}$.`,
    },
    { type: 'exercise', generator: 'harmonic-oscillation', difficulty: 1, seed: 6, title: 'Prøv selv' },
    {
      type: 'predict',
      id: 'shift',
      question: t`Hvordan ligger grafen for $\sin\left(2t + \frac{\pi}{3}\right)$ i forhold til grafen for $\sin(2t)$?`,
      options: [
        { text: t`Den er forskudt $\frac{\pi}{3}$ mod venstre.`, spoken: 'Den er forskudt pi tredjedele mod venstre.', correct: false, feedback: t`$\frac{\pi}{3}$ er en *vinkel*. Vinklen vokser med $2$ pr. tidsenhed, så forspringet svarer kun til tiden $\frac{\pi}{6}$.` },
        { text: t`Den er forskudt $\frac{\pi}{6}$ mod højre.`, spoken: 'Den er forskudt pi sjettedele mod højre.', correct: false, feedback: t`Størrelsen er rigtig. Men vinklen har fået et forspring, så hver top kommer *tidligere*.` },
        { text: t`Den er forskudt $\frac{\pi}{6}$ mod venstre.`, spoken: 'Den er forskudt pi sjettedele mod venstre.', correct: true },
      ],
      explanation: t`$2t + \frac{\pi}{3} = 2\left(t + \frac{\pi}{6}\right)$. Vinklen er $0$ allerede for $t = -\frac{\pi}{6}$, og hele grafen er rykket med.`,
    },
    {
      type: 'theorem',
      title: 'Forskydningen',
      body: t`Grafen for $\sin(\omega t + \varphi)$ er grafen for $\sin(\omega t)$ forskudt $\frac{\varphi}{\omega}$ mod venstre, når $\varphi > 0$. Er $\varphi$ negativ, er den forskudt mod højre. Det ses, når $\omega$ sættes uden for parentes:`,
      latex: t`\omega t + \varphi = \omega\left(t + \frac{\varphi}{\omega}\right)`,
    },
    {
      type: 'widget',
      widget: 'transform',
      fn: 'sin(x)',
      a: 1,
      b: 2,
      c: -0.5,
      d: 0,
      view: { xMin: -2, xMax: 7, yMin: -4, yMax: 4 },
      caption: t`Her er $y = a\sin(b(x - c)) + d$. Amplituden er $a$, vinkelfrekvensen er $b$, midterlinjen er $y = d$, og forskydningen mod højre er $c = -\frac{\varphi}{\omega}$. Hvad sker der med perioden, når du fordobler $b$? Og hvad gør et negativt $a$?`,
    },
    {
      type: 'text',
      body: t`Ofte går du den anden vej, fra målinger til udtryk. Så skal du bruge den største værdi, den mindste værdi og tiden mellem dem. Pas på med tiden: Fra top til bund er der kun en *halv* periode.`,
    },
    {
      type: 'math',
      latex: t`A = \frac{f_{\max} - f_{\min}}{2}, \qquad k = \frac{f_{\max} + f_{\min}}{2}, \qquad \omega = \frac{2\pi}{T}`,
    },
    {
      type: 'example',
      title: 'Dagens længde i København',
      problem: t`I København er årets længste dag, den 21. juni, ca. $17{,}5$ timer, og den korteste, den 21. december, er ca. $7$ timer. Opstil en harmonisk model $L(t)$ for dagens længde i timer, når $t$ er antallet af døgn efter den 21. marts.`,
      steps: [
        { text: 'Amplituden er den halve forskel, og midterlinjen er gennemsnittet:', latex: t`A = \frac{17{,}5 - 7}{2} = 5{,}25, \qquad k = \frac{17{,}5 + 7}{2} = 12{,}25` },
        { text: 'Fra den længste til den korteste dag går der et halvt år, så perioden er et helt år:', latex: t`T = 365 \quad\Rightarrow\quad \omega = \frac{2\pi}{365} \approx 0{,}0172` },
        { text: t`Den 21. marts er næsten jævndøgn. Dagen har omtrent sin gennemsnitlige længde og bliver længere, så vinklen er $0$ til tiden $0$, og $\varphi = 0$:`, latex: t`L(t) = 5{,}25\sin\left(\frac{2\pi}{365}\,t\right) + 12{,}25` },
        { text: t`Kontrol: Modellen er størst, når vinklen er $\frac{\pi}{2}$, altså efter $\frac{365}{4} \approx 91$ døgn. Det er den 20. juni.` },
      ],
    },
    { type: 'exercise', generator: 'harmonic-oscillation', difficulty: 3, seed: 30 },
  ],
  equations: [
    {
      type: 'text',
      body: t`Hvor længe ad gangen er spændingen $325\sin(100\pi t)\,\mathrm{V}$ over $162{,}5\,\mathrm{V}$? For at svare skal du kende to tidspunkter: Hvornår kommer den over, og hvornår kommer den under igen? Lommeregneren giver kun det ene.`,
    },
    {
      type: 'text',
      body: t`Tegn spørgsmålet på enhedscirklen. $\sin x = c$ er den vandrette linje i højden $c$, og $\cos x = c$ er den lodrette linje gennem $c$ på førsteaksen. Når $-1 < c < 1$, skærer linjen cirklen i *to* punkter, og de er hinandens spejlbilleder.`,
    },
    {
      type: 'theorem',
      title: 'Alle løsninger',
      body: t`Lad $v$ være én løsning, f.eks. den fra lommeregneren, og lad $p$ være et vilkårligt helt tal. Så er alle løsningerne`,
      latex: t`\begin{aligned} \sin x = c: &\quad x = v + 2\pi p \ \text{ eller} \\ &\quad x = \pi - v + 2\pi p \\ \cos x = c: &\quad x = \pm v + 2\pi p \\ \tan x = c: &\quad x = v + \pi p \end{aligned}`,
      proof: [
        { latex: t`\sin(\pi - v) = \sin v`, note: 'De to punkter ligger lige højt. De er hinandens spejlbilleder i andenaksen.' },
        { latex: t`\cos(-v) = \cos v`, note: 'De to punkter ligger lige over hinanden. De er hinandens spejlbilleder i førsteaksen.' },
        { latex: t`\tan(v + \pi) = \tan v`, note: t`De to punkter ligger i hver sin ende af en linje gennem $(0, 0)$.` },
      ],
    },
    {
      type: 'text',
      body: t`For $c = \pm 1$ rører linjen cirklen i ét punkt, og de to løsninger falder sammen. For $|c| > 1$ har $\sin x = c$ og $\cos x = c$ ingen reelle løsninger. $\arcsin$ kan give en negativ vinkel. Skal $x$ ligge i $[0; 2\pi[$, så læg $2\pi$ til.`,
    },
    {
      type: 'example',
      title: t`Hvornår er spændingen over $162{,}5\,\mathrm{V}$?`,
      problem: t`Løs $325\sin(100\pi t) = 162{,}5$ i den første periode, altså for $0 \le t < 0{,}02$.`,
      steps: [
        { text: t`Isolér sinus, og kald vinklen $x$. Når $t$ løber gennem en periode, løber $x$ gennem $[0; 2\pi[$:`, latex: t`\sin x = \frac{162{,}5}{325} = \frac{1}{2}, \qquad x = 100\pi t` },
        { text: 'Der er to vinkler på cirklen:', latex: t`x = \frac{\pi}{6} \quad\text{eller}\quad x = \pi - \frac{\pi}{6} = \frac{5\pi}{6}` },
        { text: t`Divider med $100\pi$ for at få tiden i sekunder:`, latex: t`t = \frac{1}{600} \approx 0{,}0017 \quad\text{eller}\quad t = \frac{5}{600} \approx 0{,}0083` },
        { text: t`Mellem de to tidspunkter er spændingen over $162{,}5\,\mathrm{V}$. Det varer $\frac{4}{600}\,\mathrm{s} \approx 6{,}7\,\mathrm{ms}$, en tredjedel af perioden.` },
      ],
    },
    { type: 'exercise', generator: 'trig-equation', difficulty: 1, seed: 15, title: 'Prøv selv' },
    {
      type: 'predict',
      id: 'how-many',
      question: t`Hvor mange løsninger har $\sin(2x) = \frac{1}{2}$ i intervallet $[0; 2\pi[$?`,
      options: [
        { text: 'Én', correct: false, feedback: t`Det er den, lommeregneren giver. Der er mindst én mere i samme højde på cirklen.` },
        { text: 'To', correct: false, feedback: t`Det gælder for $\sin x = \frac{1}{2}$. Men hvor langt løber vinklen $2x$, når $x$ løber én omgang?` },
        { text: 'Fire', correct: true },
        { text: 'Uendelig mange', correct: false, feedback: t`Det er rigtigt, når $x$ kan være et hvilket som helst reelt tal. Her er $x$ begrænset til én omgang.` },
      ],
      explanation: t`Når $x$ løber fra $0$ til $2\pi$, løber $2x$ fra $0$ til $4\pi$. Det er to omgange med to løsninger i hver.`,
    },
    {
      type: 'example',
      title: 'Den dobbelte vinkel',
      problem: t`Løs $\sin(2x) = \frac{1}{2}$ for $x \in [0; 2\pi[$.`,
      steps: [
        { text: t`Regn med $u = 2x$ som ubekendt. Den løber gennem $[0; 4\pi[$. På første omgang er`, latex: t`u = \frac{\pi}{6} \quad\text{eller}\quad u = \frac{5\pi}{6}` },
        { text: t`Læg $2\pi$ til for at få anden omgang:`, latex: t`u = \frac{13\pi}{6} \quad\text{eller}\quad u = \frac{17\pi}{6}` },
        { text: t`Divider til allersidst med $2$:`, latex: t`x = \frac{\pi}{12}, \quad x = \frac{5\pi}{12}, \quad x = \frac{13\pi}{12}, \quad x = \frac{17\pi}{12}` },
        { text: t`Symmetrien $\pi - u$ hører til hele vinklen $u = 2x$. Bruger du den på $x$ i stedet, får du $\pi - \frac{\pi}{12} = \frac{11\pi}{12}$. Den passer ikke, for $\sin\frac{11\pi}{6} = -\frac{1}{2}$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Divider ikke med cos x',
      wrong: t`\sin x\cos x = \tfrac{1}{2}\cos x \;\Rightarrow\; \sin x = \tfrac{1}{2}`,
      right: t`\cos x\left(\sin x - \tfrac{1}{2}\right) = 0`,
      explanation: t`Division med $\cos x$ er kun tilladt, når $\cos x \neq 0$. Den ser uskyldig ud, men den smider løsningerne $\frac{\pi}{2}$ og $\frac{3\pi}{2}$ væk. Saml i stedet leddene på den ene side, sæt $\cos x$ uden for parentes, og brug nulreglen: $\cos x = 0$ eller $\sin x = \frac{1}{2}$.`,
    },
    {
      type: 'text',
      body: t`Indeholder ligningen både $\sin^2 x$ og $\sin x$, er den en andengradsligning i $s = \sin x$. Løs den, kassér de værdier af $s$, der ligger uden for $[-1; 1]$, og find til sidst vinklerne.`,
    },
    {
      type: 'example',
      title: 'En andengradsligning i sinus',
      problem: t`Løs $2\sin^2 x + 3\sin x - 2 = 0$ for $x \in [0; 2\pi[$.`,
      steps: [
        { text: t`Sæt $s = \sin x$, og løs andengradsligningen $2s^2 + 3s - 2 = 0$:`, latex: t`D = 3^2 - 4\cdot 2\cdot(-2) = 25, \qquad s = \frac{-3 \pm 5}{4} \quad\Leftrightarrow\quad s = \frac{1}{2} \quad\text{eller}\quad s = -2` },
        { text: t`$\sin x = -2$ har ingen løsninger. Tilbage er $\sin x = \frac{1}{2}$, som giver to vinkler:`, latex: t`x = \frac{\pi}{6} \quad\text{eller}\quad x = \frac{5\pi}{6}` },
      ],
    },
    { type: 'exercise', generator: 'trig-equation', difficulty: 3, seed: 12 },
  ],
  addition: [
    {
      type: 'text',
      body: t`Hvad er $\sin(a + b)$? Det er fristende at svare $\sin a + \sin b$. Prøv med $a = b = \frac{\pi}{2}$: Så er $\sin(a + b) = \sin\pi = 0$, mens $\sin a + \sin b = 1 + 1 = 2$. Vinkler lægges sammen ved at *dreje*, og en drejning blander de to koordinater.`,
    },
    {
      type: 'derivation',
      title: 'Drej punktet',
      intro: t`Begynd med punktet, der har vinklen $b$, og drej hele figuren vinklen $a$. Så har punktet vinklen $a + b$.`,
      lines: [
        { latex: t`(\cos b, \sin b) = \cos b\cdot(1, 0) + \sin b\cdot(0, 1)`, note: 'Del punktet op i et vandret og et lodret stykke.' },
        { latex: t`(1, 0) \to (\cos a, \sin a), \qquad (0, 1) \to (-\sin a, \cos a)`, note: t`Drej de to enhedsvektorer. Den anden er en kvart omgang foran den første.` },
        { latex: t`\cos b\cdot(\cos a, \sin a) + \sin b\cdot(-\sin a, \cos a)`, note: 'Det drejede punkt er sat sammen af de samme to stykker, nu drejet.' },
        { latex: t`(\cos a\cos b - \sin a\sin b, \; \sin a\cos b + \cos a\sin b)`, note: t`Læg sammen. De to koordinater er $\cos(a + b)$ og $\sin(a + b)$.` },
      ],
    },
    {
      type: 'theorem',
      title: 'Additionsformlerne',
      body: t`For alle vinkler $a$ og $b$ gælder`,
      latex: t`\begin{aligned} \sin(a + b) &= \sin a\cos b + \cos a\sin b, \\ \cos(a + b) &= \cos a\cos b - \sin a\sin b. \end{aligned}`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Den korte form',
      body: t`Med Eulers formel er de to formler realdel og imaginærdel af én ligning: $\mathrm{e}^{\mathrm{i}(a + b)} = \mathrm{e}^{\mathrm{i}a}\,\mathrm{e}^{\mathrm{i}b}$. Har du glemt dem, så gang $(\cos a + \mathrm{i}\sin a)(\cos b + \mathrm{i}\sin b)$ ud.`,
    },
    {
      type: 'derivation',
      title: t`Fra dobbelt vinkel til $\cos^2 x$`,
      lines: [
        { latex: t`\sin 2x = 2\sin x\cos x, \qquad \cos 2x = \cos^2 x - \sin^2 x`, note: t`Sæt $a = b = x$ i additionsformlerne.` },
        { latex: t`\cos 2x = 2\cos^2 x - 1`, note: t`Grundrelationen: $\sin^2 x = 1 - \cos^2 x$.` },
        { latex: t`\cos^2 x = \tfrac{1}{2}(1 + \cos 2x)`, note: t`Isolér $\cos^2 x$. På samme måde er $\sin^2 x = \frac{1}{2}(1 - \cos 2x)$.` },
      ],
    },
    {
      type: 'text',
      body: t`Den sidste linje er nyttig, fordi kvadratet er væk. Det er svært at gætte en stamfunktion til $\cos^2 x$, men $\frac{1}{2}(1 + \cos 2x)$ kan integreres led for led og giver $\frac{x}{2} + \frac{\sin 2x}{4} + C$.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Hvorfor siger man 230 V?',
      body: t`Effekten i en modstand er proportional med $u^2 = 325^2\sin^2(100\pi t)$. Her er $\sin^2 x = \frac{1}{2}(1 - \cos 2x)$, og cosinus er i gennemsnit $0$ over en periode. Så er $\sin^2 x$ i gennemsnit $\frac{1}{2}$. En jævnspænding på $\frac{325}{\sqrt{2}}\,\mathrm{V} \approx 230\,\mathrm{V}$ giver derfor den samme effekt i gennemsnit.`,
    },
    {
      type: 'text',
      body: t`Formlerne kan også samle to svingninger til én. Det får du brug for, når løsningen til $y'' + \omega^2 y = 0$ kommer ud som $a\cos(\omega t) + b\sin(\omega t)$. Hvor langt svinger den ud?`,
    },
    {
      type: 'predict',
      id: 'sum-amplitude',
      question: t`Hvad er den største værdi af $3\cos t + 4\sin t$?`,
      options: [
        { text: t`$4$`, spoken: 'fire', correct: false, feedback: t`Det er værdien for $t = \frac{\pi}{2}$. Lidt før er $4\sin t$ næsten lige så stor, og $3\cos t$ lægger noget til.` },
        { text: t`$5$`, spoken: 'fem', correct: true },
        { text: t`$7$`, spoken: 'syv', correct: false, feedback: t`Så skulle $\cos t$ og $\sin t$ være $1$ på samme tid. Det er umuligt, når $\cos^2 t + \sin^2 t = 1$.` },
      ],
      explanation: t`Summen er én svingning med amplituden $\sqrt{3^2 + 4^2} = 5$. Den når $5$, når $\cos t = \frac{3}{5}$ og $\sin t = \frac{4}{5}$: $3\cdot\frac{3}{5} + 4\cdot\frac{4}{5} = \frac{25}{5}$.`,
    },
    {
      type: 'theorem',
      title: 'Sinus plus cosinus er én svingning',
      body: t`Lad $a$ og $b$ være reelle tal, der ikke begge er $0$. Så er`,
      latex: t`a\cos(\omega t) + b\sin(\omega t) = A\sin(\omega t + \varphi), \qquad A = \sqrt{a^2 + b^2}, \quad \sin\varphi = \frac{a}{A}, \quad \cos\varphi = \frac{b}{A}.`,
      proofIntro: t`Punktet $\left(\frac{b}{A}, \frac{a}{A}\right)$ ligger på enhedscirklen, så der findes en vinkel $\varphi$ med netop den cosinus og den sinus.`,
      proof: [
        { latex: t`A\sin(\omega t + \varphi) = A\sin\varphi\,\cos(\omega t) + A\cos\varphi\,\sin(\omega t)`, note: 'Additionsformlen for sinus.' },
        { latex: t`= a\cos(\omega t) + b\sin(\omega t)`, note: t`$A\sin\varphi = a$ og $A\cos\varphi = b$.` },
      ],
    },
    {
      type: 'example',
      title: 'Et lod, der bliver skubbet i gang',
      problem: t`Et lod i en fjeder trækkes $2\,\mathrm{cm}$ ned og får et skub opad. Udsvinget fra ligevægten, regnet positivt opad, er $y(t) = -2\cos(10t) + 2\sin(10t)$, målt i cm, når $t$ er i sekunder. Hvor langt når loddet ud?`,
      steps: [
        { text: t`$a = -2$ står foran cosinus, og $b = 2$ står foran sinus:`, latex: t`A = \sqrt{(-2)^2 + 2^2} = \sqrt{8} = 2\sqrt{2} \approx 2{,}83` },
        { text: 'Fasen skal passe med begge fortegn. Sinus er negativ, og cosinus er positiv, så den ligger i fjerde kvadrant:', latex: t`\sin\varphi = \frac{-2}{2\sqrt{2}} = -\frac{\sqrt{2}}{2}, \quad \cos\varphi = \frac{2}{2\sqrt{2}} = \frac{\sqrt{2}}{2} \quad\Rightarrow\quad \varphi = -\frac{\pi}{4}` },
        { text: 'Svingningen er', latex: t`y(t) = 2\sqrt{2}\,\sin\left(10t - \frac{\pi}{4}\right)` },
        { text: t`Kontrol: $y(0) = 2\sqrt{2}\cdot\left(-\frac{\sqrt{2}}{2}\right) = -2$. Loddet når $2{,}83\,\mathrm{cm}$ ud og ikke kun $2\,\mathrm{cm}$, fordi det fik et skub.` },
      ],
    },
    { type: 'exercise', generator: 'harmonic-oscillation', difficulty: 4, seed: 7 },
  ],
  practice: [
    { type: 'exercise', generator: 'trig-equation', difficulty: 2, seed: 12 },
    { type: 'exercise', generator: 'trig-equation', difficulty: 3, seed: 3 },
    { type: 'exercise', generator: 'harmonic-oscillation', difficulty: 2, seed: 13 },
    { type: 'exercise', generator: 'harmonic-oscillation', difficulty: 4, seed: 1 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-characteristic', text: t`Komplekse rødder giver løsninger med $C_1\cos(\beta x) + C_2\sin(\beta x)$. Det er én svingning med amplituden $\sqrt{C_1^2 + C_2^2}$.` },
        { kind: 'lesson', id: 'modelling-oscillation', text: t`Massen og fjederen bestemmer $\omega$. Startposition og startfart bestemmer amplituden og fasen.` },
        { kind: 'lesson', id: 'complex-polar', text: 'Når komplekse tal ganges, lægges vinklerne sammen. Det er additionsformlerne på kort form.' },
        { kind: 'lesson', id: 'definite-integral', text: t`Middelværdien af $\sin^2$ over en periode forklarer, hvorfor netspændingen hedder 230 volt, når toppen er 325 volt.` },
        { kind: 'formula', id: 'harmonic-oscillation', text: 'Amplitude, periode, fase og midterlinje samlet på ét sted.' },
      ],
    },
  ],
};
