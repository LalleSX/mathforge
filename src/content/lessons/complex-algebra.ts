import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  why: [
    {
      type: 'text',
      body: t`Ligningen $x^2 = 4$ har to løsninger, og $x^2 = 0$ har én. Ligningen $x^2 = -4$ har ingen reelle løsninger, fordi et kvadrat aldrig er negativt. Alligevel dukker den slags ligninger op, når man regner på svingninger og elektriske kredsløb. Vi udvider derfor talområdet, så også $x^2 = -4$ kan løses.`,
    },
    {
      type: 'definition',
      title: 'Den imaginære enhed',
      body: t`Tallet $\mathrm{i}$ er defineret ved, at dets kvadrat er $-1$. Alle de sædvanlige regneregler for sum og produkt gælder stadig.`,
      latex: t`\mathrm{i}^2 = -1`,
    },
    {
      type: 'predict',
      id: 'powers-of-i',
      question: t`Hvad er $\mathrm{i}^{10}$? Prøv først at skrive $\mathrm{i}^3$ og $\mathrm{i}^4$ op.`,
      options: [
        { text: t`$-1$`, spoken: 'minus en', correct: true },
        { text: t`$1$`, spoken: 'en', correct: false, feedback: t`$\mathrm{i}^8 = 1$, men der mangler to faktorer.` },
        { text: t`$\mathrm{i}$`, spoken: 'i', correct: false, feedback: t`Det er $\mathrm{i}^9$. Der mangler én faktor.` },
        { text: t`$-10$`, spoken: 'minus ti', correct: false, feedback: t`Potensen er et gentaget produkt, ikke eksponenten gange $-1$.` },
      ],
      explanation: t`Potenserne gentager sig med perioden $4$: $\mathrm{i},\,-1,\,-\mathrm{i},\,1$. Da $10 = 2\cdot 4 + 2$, er $\mathrm{i}^{10} = \mathrm{i}^2 = -1$.`,
    },
  ],
  form: [
    {
      type: 'definition',
      title: 'Komplekst tal',
      body: t`Et **komplekst tal** er et tal på formen nedenfor, hvor $a$ og $b$ er reelle. Tallet $a$ er **realdelen**, og $b$ er **imaginærdelen**. Mængden af komplekse tal kaldes $\mathbb{C}$.`,
      latex: t`z = a + b\mathrm{i}, \qquad \operatorname{Re}(z) = a, \quad \operatorname{Im}(z) = b`,
    },
    {
      type: 'text',
      body: t`Læg mærke til, at imaginærdelen er et *reelt* tal: Imaginærdelen af $3 - 2\mathrm{i}$ er $-2$, ikke $-2\mathrm{i}$. Et reelt tal er et komplekst tal med imaginærdel $0$. To komplekse tal er ens, netop når både realdelene og imaginærdelene er ens.`,
    },
    {
      type: 'text',
      body: t`Et reelt tal svarer til et punkt på en tallinje. Et komplekst tal $a + b\mathrm{i}$ har to koordinater og svarer til punktet $(a, b)$ i **den komplekse talplan**. Førsteaksen kaldes den reelle akse, og andenaksen kaldes den imaginære akse.`,
    },
  ],
  arithmetic: [
    {
      type: 'text',
      body: t`Regn med $\mathrm{i}$ som med et bogstav, og erstat $\mathrm{i}^2$ med $-1$ til sidst. En sum giver ingen problemer: Læg realdelene sammen for sig og imaginærdelene for sig. Geometrisk er det vektoraddition.`,
    },
    {
      type: 'widget',
      widget: 'complex-plane',
      mode: 'sum',
      z: [2.5, 1],
      w: [-1, 2],
      caption: t`Flyt $z$ og $w$. Summen er det fjerde hjørne i parallelogrammet.`,
    },
    {
      type: 'derivation',
      title: 'Produktet af to komplekse tal',
      intro: t`Gang parenteserne ud led for led.`,
      lines: [
        { latex: t`(a + b\mathrm{i})(c + d\mathrm{i}) = ac + ad\,\mathrm{i} + bc\,\mathrm{i} + bd\,\mathrm{i}^2`, note: 'Fire led, ligesom med reelle tal.' },
        { latex: t`= ac + (ad + bc)\mathrm{i} - bd`, note: t`Brug $\mathrm{i}^2 = -1$.` },
        { latex: t`= (ac - bd) + (ad + bc)\mathrm{i}`, note: 'Saml realdel og imaginærdel.' },
      ],
    },
    {
      type: 'mistake',
      title: 'Realdele og imaginærdele kan ikke ganges hver for sig',
      wrong: t`(2 + 3\mathrm{i})(1 + 4\mathrm{i}) = 2 + 12\mathrm{i}`,
      right: t`(2 + 3\mathrm{i})(1 + 4\mathrm{i}) = -10 + 11\mathrm{i}`,
      explanation: t`Produktet har fire led. Leddet $3\mathrm{i}\cdot 4\mathrm{i} = -12$ hører til realdelen, og leddene $8\mathrm{i}$ og $3\mathrm{i}$ hører til imaginærdelen.`,
    },
    { type: 'exercise', generator: 'complex-arithmetic', difficulty: 1, seed: 4120, title: 'Prøv selv' },
  ],
  division: [
    {
      type: 'definition',
      title: 'Den konjugerede',
      body: t`Den **konjugerede** af $z = a + b\mathrm{i}$ fås ved at skifte fortegn på imaginærdelen. I talplanen er det en spejling i den reelle akse.`,
      latex: t`\overline{z} = a - b\mathrm{i}`,
    },
    {
      type: 'theorem',
      title: 'Et tal gange dets konjugerede',
      body: t`For $z = a + b\mathrm{i}$ er produktet $z\,\overline{z}$ reelt og ikke-negativt.`,
      latex: t`z\,\overline{z} = (a + b\mathrm{i})(a - b\mathrm{i}) = a^2 - b^2\mathrm{i}^2 = a^2 + b^2`,
    },
    {
      type: 'text',
      body: t`Det er nøglen til division. En brøk ændrer ikke værdi, når den forlænges. Forlænger vi med nævnerens konjugerede, bliver nævneren reel, og så kan realdel og imaginærdel divideres hver for sig.`,
    },
    {
      type: 'example',
      title: 'Division',
      problem: t`Skriv $\dfrac{5 + \mathrm{i}}{2 - 3\mathrm{i}}$ på formen $a + b\mathrm{i}$.`,
      steps: [
        { text: t`Forlæng med $2 + 3\mathrm{i}$, som er den konjugerede af nævneren:`, latex: t`\frac{5 + \mathrm{i}}{2 - 3\mathrm{i}} = \frac{(5 + \mathrm{i})(2 + 3\mathrm{i})}{(2 - 3\mathrm{i})(2 + 3\mathrm{i})}` },
        { text: 'Udregn tæller og nævner hver for sig:', latex: t`\frac{10 + 15\mathrm{i} + 2\mathrm{i} + 3\mathrm{i}^2}{4 + 9} = \frac{7 + 17\mathrm{i}}{13}` },
        { text: 'Del brøken op i realdel og imaginærdel:', latex: t`\frac{5 + \mathrm{i}}{2 - 3\mathrm{i}} = \frac{7}{13} + \frac{17}{13}\mathrm{i}` },
      ],
    },
    { type: 'exercise', generator: 'complex-arithmetic', difficulty: 2, seed: 905 },
  ],
  quadratic: [
    {
      type: 'text',
      body: t`Nu kan vi løse $z^2 = -4$: Både $2\mathrm{i}$ og $-2\mathrm{i}$ har kvadratet $-4$. På samme måde får enhver andengradsligning med reelle koefficienter løsninger, også når diskriminanten er negativ.`,
    },
    {
      type: 'theorem',
      title: 'Andengradsligning med negativ diskriminant',
      body: t`Lad $a$, $b$ og $c$ være reelle tal med $a \neq 0$ og $D = b^2 - 4ac < 0$. Så har $az^2 + bz + c = 0$ de to komplekst konjugerede løsninger`,
      latex: t`z = \frac{-b \pm \mathrm{i}\sqrt{-D}}{2a}.`,
    },
    {
      type: 'example',
      title: 'Negativ diskriminant',
      problem: t`Løs ligningen $z^2 - 6z + 13 = 0$.`,
      steps: [
        { text: 'Beregn diskriminanten:', latex: t`D = (-6)^2 - 4\cdot 1\cdot 13 = 36 - 52 = -16` },
        { text: t`Tallene med kvadratet $-16$ er $\pm 4\mathrm{i}$. Indsæt i løsningsformlen:`, latex: t`z = \frac{6 \pm 4\mathrm{i}}{2} = 3 \pm 2\mathrm{i}` },
        { text: 'Kontrollér med sum og produkt af løsningerne:', latex: t`(3 + 2\mathrm{i}) + (3 - 2\mathrm{i}) = 6, \qquad (3 + 2\mathrm{i})(3 - 2\mathrm{i}) = 9 + 4 = 13` },
      ],
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Undgå kvadratrødder af negative tal',
      body: t`Reglen $\sqrt{a}\sqrt{b} = \sqrt{ab}$ gælder kun for ikke-negative tal. Brugte man den på negative tal, ville $-1 = \sqrt{-1}\sqrt{-1} = \sqrt{1} = 1$. Skriv derfor $\pm 4\mathrm{i}$ og ikke $\pm\sqrt{-16}$.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'complex-equations', difficulty: 1, seed: 71 },
    { type: 'exercise', generator: 'complex-arithmetic', difficulty: 3, seed: 2210 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'complex-polar', text: 'Produktet har en enkel geometrisk betydning, når tallene beskrives ved længde og vinkel.' },
        { kind: 'lesson', id: 'polynomial-complex-roots', text: 'Med komplekse tal kan ethvert polynomium deles helt op i førstegradsfaktorer.' },
        { kind: 'lesson', id: 'ode-characteristic', text: 'Komplekse løsninger til en andengradsligning beskriver svingninger.' },
        { kind: 'formula', id: 'complex-division', text: 'Division i formelsamlingen.' },
      ],
    },
  ],
};
