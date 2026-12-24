import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  count: [
    {
      type: 'predict',
      id: 'fourth-roots',
      question: t`Hvor mange komplekse tal opfylder $z^4 = 16$?`,
      options: [
        { text: 'Fire', correct: true },
        { text: 'To', correct: false, feedback: t`Det er rigtigt, at $2$ og $-2$ er de eneste *reelle* løsninger. Hvad er $(2\mathrm{i})^4$?` },
        { text: 'Et', correct: false, feedback: t`Både $2$ og $-2$ er løsninger, og der er flere.` },
        { text: 'Uendelig mange', correct: false, feedback: t`Alle løsninger har modulus $2$, men kun bestemte vinkler passer.` },
      ],
      explanation: t`Løsningerne er $2$, $2\mathrm{i}$, $-2$ og $-2\mathrm{i}$. De ligger på en cirkel med radius $2$ og med en kvart omdrejning mellem naboer.`,
    },
    {
      type: 'text',
      body: t`Med eksponentiel form kan vi forklare antallet. Et tal opløftes til $n$ ved at gange dets argument med $n$. Flere forskellige vinkler kan derfor ende samme sted: Efter multiplikation med $n$ skal de blot afvige med hele omdrejninger.`,
    },
  ],
  method: [
    {
      type: 'theorem',
      title: t`Løsningerne til zⁿ = w`,
      body: t`Lad $w = R\,\mathrm{e}^{\mathrm{i}\varphi}$ med $R > 0$, og lad $n \geq 1$ være et helt tal. Ligningen $z^n = w$ har præcis $n$ løsninger:`,
      latex: t`z_p = \sqrt[n]{R}\;\mathrm{e}^{\mathrm{i}\left(\frac{\varphi}{n} + \frac{2\pi}{n}p\right)}, \qquad p = 0, 1, \dots, n - 1.`,
      proofIntro: t`Sæt $z = r\,\mathrm{e}^{\mathrm{i}\theta}$, og sammenlign modulus og argument på de to sider.`,
      proof: [
        { latex: t`r^n\,\mathrm{e}^{\mathrm{i}n\theta} = R\,\mathrm{e}^{\mathrm{i}\varphi}`, note: 'Potensreglen på venstre side.' },
        { latex: t`r^n = R \quad\text{og}\quad n\theta = \varphi + 2\pi p`, note: t`Moduli er ens, og argumenterne afviger med et helt antal omdrejninger $p$.` },
        { latex: t`r = \sqrt[n]{R}, \qquad \theta = \frac{\varphi}{n} + \frac{2\pi}{n}p`, note: t`$p = n$ giver samme punkt som $p = 0$, så der er netop $n$ forskellige løsninger.` },
      ],
    },
    {
      type: 'example',
      title: 'En tredjegradsligning',
      problem: t`Løs $z^3 = -8$, og skriv løsningerne på formen $a + b\mathrm{i}$.`,
      steps: [
        { text: 'Skriv højresiden på eksponentiel form:', latex: t`-8 = 8\,\mathrm{e}^{\mathrm{i}\pi}` },
        { text: 'Modulus og argumenter:', latex: t`r = \sqrt[3]{8} = 2, \qquad \theta = \frac{\pi}{3} + \frac{2\pi}{3}p, \quad p = 0, 1, 2` },
        { text: t`Vinklerne er $\frac{\pi}{3}$, $\pi$ og $\frac{5\pi}{3}$:`, latex: t`z_1 = 1 + \sqrt{3}\,\mathrm{i}, \qquad z_2 = -2, \qquad z_3 = 1 - \sqrt{3}\,\mathrm{i}` },
      ],
    },
    {
      type: 'mistake',
      title: 'Glem ikke de andre omdrejninger',
      wrong: t`z^3 = 8\,\mathrm{e}^{\mathrm{i}\pi} \;\Rightarrow\; z = 2\,\mathrm{e}^{\mathrm{i}\frac{\pi}{3}}`,
      right: t`z = 2\,\mathrm{e}^{\mathrm{i}\left(\frac{\pi}{3} + \frac{2\pi}{3}p\right)}, \quad p = 0, 1, 2`,
      explanation: t`Læg $2\pi p$ til argumentet, *før* du dividerer med $n$. Ellers finder du kun én af løsningerne.`,
    },
  ],
  geometry: [
    {
      type: 'text',
      body: t`Alle løsninger har samme modulus, så de ligger på en cirkel med centrum i $0$. Naboer er adskilt af vinklen $\frac{2\pi}{n}$. For $n \geq 3$ er de derfor hjørnerne i en regulær $n$-kant.`,
    },
    {
      type: 'widget',
      widget: 'complex-roots',
      w: [-4, 0],
      n: 4,
      caption: t`Flyt $w$, og skift $n$. Hvad sker der med løsningerne, når $w$ bevæger sig én gang rundt om $0$?`,
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Find én løsning, og drej',
      body: t`Kender du én løsning, får du resten ved gentagne gange at gange med $\mathrm{e}^{\mathrm{i}\frac{2\pi}{n}}$. For $n = 4$ er det tallet $\mathrm{i}$: Hvis $1 + \mathrm{i}$ er en løsning, er $-1 + \mathrm{i}$, $-1 - \mathrm{i}$ og $1 - \mathrm{i}$ det også.`,
    },
    { type: 'exercise', generator: 'complex-equations', difficulty: 2, seed: 61, title: 'Prøv selv' },
  ],
  quadratic: [
    {
      type: 'text',
      body: t`For $n = 2$ er der to løsninger, som er hinandens modsatte tal. Er $w$ ikke et pænt tal på eksponentiel form, kan man i stedet sætte $z = a + b\mathrm{i}$ og sammenligne realdel og imaginærdel.`,
    },
    {
      type: 'example',
      title: 'Kvadratrødder på rektangulær form',
      problem: t`Løs $z^2 = 3 + 4\mathrm{i}$.`,
      steps: [
        { text: t`Sæt $z = a + b\mathrm{i}$ med reelle $a$ og $b$:`, latex: t`a^2 - b^2 + 2ab\,\mathrm{i} = 3 + 4\mathrm{i}` },
        { text: 'Realdelene, imaginærdelene og moduli skal være ens:', latex: t`a^2 - b^2 = 3, \qquad 2ab = 4, \qquad a^2 + b^2 = |3 + 4\mathrm{i}| = 5` },
        { text: 'Læg den første og den tredje ligning sammen:', latex: t`2a^2 = 8 \quad\Rightarrow\quad a = \pm 2, \qquad b = \frac{4}{2a} = \pm 1` },
        { text: t`$a$ og $b$ har samme fortegn, fordi $ab > 0$:`, latex: t`z = 2 + \mathrm{i} \quad\text{eller}\quad z = -2 - \mathrm{i}` },
      ],
    },
    {
      type: 'text',
      body: t`Andengradsligninger med *komplekse* koefficienter løses med den sædvanlige formel. Man skal blot finde et tal, hvis kvadrat er diskriminanten, på samme måde som i eksemplet.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'complex-equations', difficulty: 3, seed: 15 },
    { type: 'exercise', generator: 'complex-equations', difficulty: 2, seed: 820 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'polynomial-complex-roots', text: t`$z^n - w$ er et polynomium af grad $n$ med $n$ rødder. Det gælder ethvert polynomium.` },
        { kind: 'formula', id: 'complex-nth-roots', text: 'Løsningsformlen i formelsamlingen.' },
      ],
    },
  ],
};
