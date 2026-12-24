import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  matching: [
    {
      type: 'text',
      body: t`Tangenten har samme værdi og samme hældning som $f$ i $x_0$. Et andengradspolynomium kan også få samme anden afledede, et tredjegradspolynomium samme tredje afledede og så videre. Spørgsmålet er, hvilke koefficienter der skal til.`,
    },
    {
      type: 'derivation',
      title: 'Find koefficienterne',
      intro: t`Skriv polynomiet i potenser af $x - x_0$. Så er det nemt at differentiere og indsætte $x_0$, for næsten alle led forsvinder.`,
      lines: [
        { latex: t`p(x) = c_0 + c_1(x - x_0) + c_2(x - x_0)^2 + c_3(x - x_0)^3`, note: t`$p(x_0) = c_0$.` },
        { latex: t`p'(x) = c_1 + 2c_2(x - x_0) + 3c_3(x - x_0)^2`, note: t`$p'(x_0) = c_1$.` },
        { latex: t`p''(x) = 2c_2 + 3\cdot 2\,c_3(x - x_0)`, note: t`$p''(x_0) = 2c_2$.` },
        { latex: t`p'''(x) = 3\cdot 2\cdot 1\,c_3`, note: t`$p'''(x_0) = 3!\,c_3$.` },
      ],
    },
    {
      type: 'text',
      body: t`Mønsteret er, at den $k$-te afledede i $x_0$ er $k!\,c_k$. Skal den være lig med $f^{(k)}(x_0)$, må $c_k = \frac{f^{(k)}(x_0)}{k!}$. Fakulteten kommer altså fra de $k$ differentiationer af $(x - x_0)^k$.`,
    },
  ],
  definition: [
    {
      type: 'definition',
      title: 'Taylorpolynomium',
      body: t`Lad $f$ være $n$ gange differentiabel i $x_0$. **Taylorpolynomiet** af orden $n$ for $f$ med udviklingspunkt $x_0$ er`,
      latex: t`T_n(x) = \sum_{k=0}^{n} \frac{f^{(k)}(x_0)}{k!}\,(x - x_0)^k`,
    },
    {
      type: 'example',
      title: t`$\ln x$ i $x_0 = 1$`,
      problem: t`Bestem $T_3$ for $f(x) = \ln x$ med udviklingspunkt $x_0 = 1$.`,
      steps: [
        { text: 'Differentiér tre gange:', latex: t`f'(x) = \frac{1}{x}, \qquad f''(x) = -\frac{1}{x^2}, \qquad f'''(x) = \frac{2}{x^3}` },
        { text: t`Indsæt $x_0 = 1$:`, latex: t`f(1) = 0, \quad f'(1) = 1, \quad f''(1) = -1, \quad f'''(1) = 2` },
        { text: t`Divider med $k!$, og saml polynomiet:`, latex: t`T_3(x) = (x - 1) - \frac{1}{2}(x - 1)^2 + \frac{1}{3}(x - 1)^3` },
      ],
    },
    {
      type: 'mistake',
      title: 'Glem ikke fakulteten',
      wrong: t`T_3(x) = (x - 1) - (x - 1)^2 + 2(x - 1)^3`,
      right: t`T_3(x) = (x - 1) - \tfrac{1}{2!}(x - 1)^2 + \tfrac{2}{3!}(x - 1)^3`,
      explanation: t`Uden fakultet har polynomiet de forkerte afledede. Differentiér $-(x-1)^2$ to gange: Det giver $-2$, ikke $f''(1) = -1$.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Lad potenserne stå',
      body: t`Gang ikke $(x - x_0)^k$ ud. Formen viser, hvor polynomiet er godt, og afstanden $x - x_0$ er netop det, du skal indsætte.`,
    },
    { type: 'exercise', generator: 'taylor-polynomial', difficulty: 1, seed: 505, title: 'Prøv selv' },
  ],
  explore: [
    {
      type: 'predict',
      id: 'sine-order',
      question: t`Hvad sker der med $T_n$ for $\sin x$ i $x_0 = 0$, når $n$ går fra $3$ til $4$?`,
      options: [
        { text: t`Ingenting. $T_4 = T_3$.`, spoken: 'Ingenting. T4 er lig med T3.', correct: true },
        { text: 'Polynomiet får et led af fjerde grad.', correct: false, feedback: t`Beregn koefficienten: Den fjerde afledede af $\sin x$ er $\sin x$. Hvad er dens værdi i $0$?` },
        { text: 'Polynomiet følger grafen et større stykke.', correct: false, feedback: t`Det gør det først, når der kommer et nyt led til. Undersøg $n = 4$ i figuren.` },
      ],
      explanation: t`Den fjerde afledede af $\sin x$ er $\sin x$, som er $0$ i $x_0 = 0$. Sinus er en ulige funktion, så kun ulige potenser optræder.`,
    },
    {
      type: 'widget',
      widget: 'taylor',
      fn: 'sin(x)',
      x0: 0,
      n: 3,
      maxOrder: 13,
      view: { xMin: -9, xMax: 9, yMin: -2.5, yMax: 2.5 },
      caption: t`Øg ordenen $n$, og se, hvor langt polynomiet følger $\sin x$. Flyt også udviklingspunktet $x_0$.`,
    },
    {
      type: 'widget',
      widget: 'taylor',
      fn: 'ln(1+x)',
      x0: 0,
      n: 4,
      maxOrder: 13,
      view: { xMin: -1.5, xMax: 3, yMin: -3, yMax: 3 },
      caption: t`For $\ln(1 + x)$ hjælper det ikke at øge $n$, når $x > 1$. Fejlen bliver tværtimod større. Flere led er altså ikke altid bedre.`,
    },
  ],
  standard: [
    {
      type: 'text',
      body: t`Fire udviklinger i $x_0 = 0$ er så almindelige, at de er værd at kunne udenad. Prikkerne betyder, at mønsteret fortsætter.`,
    },
    {
      type: 'derivation',
      title: 'Standardudviklinger i 0',
      lines: [
        { latex: t`\mathrm{e}^x \approx 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \dots`, note: 'Alle afledede er 1 i 0.' },
        { latex: t`\sin x \approx x - \frac{x^3}{3!} + \frac{x^5}{5!} - \dots`, note: 'Ulige potenser med skiftende fortegn.' },
        { latex: t`\cos x \approx 1 - \frac{x^2}{2!} + \frac{x^4}{4!} - \dots`, note: 'Lige potenser med skiftende fortegn.' },
        { latex: t`\ln(1 + x) \approx x - \frac{x^2}{2} + \frac{x^3}{3} - \dots`, note: 'Ingen fakulteter. De er forkortet væk.' },
      ],
    },
    {
      type: 'text',
      body: t`Kender du én udvikling, får du andre ved at indsætte. Erstat $x$ med $-x^2$ i udviklingen for $\mathrm{e}^x$: Så er $\mathrm{e}^{-x^2} \approx 1 - x^2 + \frac{x^4}{2}$. Det er langt hurtigere end at differentiere $\mathrm{e}^{-x^2}$ fire gange.`,
    },
  ],
  remainder: [
    {
      type: 'text',
      body: t`En tilnærmelse er først rigtig brugbar, når man ved, hvor stor fejlen højst er. Forskellen $R_n(x) = f(x) - T_n(x)$ kaldes **restleddet**.`,
    },
    {
      type: 'theorem',
      title: 'Taylors formel med restled',
      body: t`Lad $f$ være $n + 1$ gange differentiabel i et interval, der indeholder $x_0$ og $x$. Så findes der et tal $\xi$ mellem $x_0$ og $x$, så`,
      latex: t`f(x) = T_n(x) + \frac{f^{(n+1)}(\xi)}{(n+1)!}\,(x - x_0)^{n+1}.`,
    },
    {
      type: 'text',
      body: t`Restleddet ligner det næste led i polynomiet, men den afledede er taget i et ukendt punkt $\xi$. Det gør ikke noget, når vi blot vil vurdere fejlen. Find et tal $M$, som $|f^{(n+1)}|$ ikke overstiger mellem $x_0$ og $x$. Så er`,
    },
    { type: 'math', latex: t`|f(x) - T_n(x)| \le \frac{M}{(n+1)!}\,|x - x_0|^{n+1}.` },
    {
      type: 'example',
      title: t`Vurdér fejlen for $\mathrm{e}^{0{,}5}$`,
      problem: t`Beregn $\mathrm{e}^{0{,}5}$ med $T_3$ i $x_0 = 0$, og giv en øvre grænse for fejlen.`,
      steps: [
        { text: 'Beregn tilnærmelsen:', latex: t`T_3(0{,}5) = 1 + 0{,}5 + \frac{0{,}5^2}{2} + \frac{0{,}5^3}{6} \approx 1{,}6458` },
        { text: t`Alle afledede er $\mathrm{e}^x$. Mellem $0$ og $0{,}5$ er de mindre end $\mathrm{e}^{0{,}5} < 2$, så vi kan bruge $M = 2$:`, latex: t`|R_3(0{,}5)| \le \frac{2}{4!}\cdot 0{,}5^4 \approx 0{,}0052` },
        { text: t`Værdien ligger altså højst $0{,}0052$ fra $1{,}6458$. Den virkelige fejl er ca. $0{,}0029$, så grænsen holder:`, latex: t`\mathrm{e}^{0{,}5} \approx 1{,}6487` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Vælg orden ud fra kravet',
      body: t`Du kan også gå den anden vej. Skal $\sin 0{,}5$ beregnes med en fejl under $10^{-5}$, er $M = 1$, og kravet er $\frac{0{,}5^{n+1}}{(n+1)!} < 10^{-5}$. Det er opfyldt for $n = 6$, og da $T_6 = T_5$ for sinus, er tre led nok.`,
    },
    { type: 'exercise', generator: 'taylor-estimate', difficulty: 3, seed: 31 },
  ],
  practice: [
    { type: 'exercise', generator: 'taylor-polynomial', difficulty: 3, seed: 92 },
    { type: 'exercise', generator: 'taylor-polynomial', difficulty: 2, seed: 1204 },
    { type: 'exercise', generator: 'taylor-estimate', difficulty: 2, seed: 8 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'complex-polar', text: t`Indsæt $\mathrm{i}\theta$ i udviklingen for $\mathrm{e}^x$, og saml de reelle og de imaginære led: Det giver udviklingerne for $\cos\theta$ og $\sin\theta$, altså Eulers formel.` },
        { kind: 'lesson', id: 'euler-method', text: 'Hvert skridt i Eulers metode er en lineær approksimation. Restleddet forklarer fejlen.' },
        { kind: 'formula', id: 'taylor-polynomial', text: 'Taylorpolynomiet i formelsamlingen.' },
      ],
    },
  ],
};
