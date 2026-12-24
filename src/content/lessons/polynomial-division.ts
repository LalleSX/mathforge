import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  degree: [
    {
      type: 'definition',
      title: 'Polynomium, grad og rod',
      body: t`Et **polynomium** er en funktion på formen nedenfor med $a_n \neq 0$. Tallet $n$ er **graden**, og $a_n$ er koefficienten til højestegradsleddet. Et tal $x_0$ med $p(x_0) = 0$ er en **rod** i $p$.`,
      latex: t`p(x) = a_nx^n + a_{n-1}x^{n-1} + \dots + a_1x + a_0`,
    },
    {
      type: 'text',
      body: t`Andengradspolynomiets rødder findes med diskriminanten. For højere grader er der sjældent en brugbar formel. I stedet deler man polynomiet op i faktorer af lavere grad. Værktøjet er division, og den foregår næsten som division af hele tal.`,
    },
  ],
  division: [
    {
      type: 'text',
      body: t`Når $17$ divideres med $5$, er kvotienten $3$ og resten $2$: $17 = 3\cdot 5 + 2$. Resten er mindre end divisoren. For polynomier er det *graden*, der skal være mindre.`,
    },
    {
      type: 'theorem',
      title: 'Division med rest',
      body: t`Lad $p$ og $d$ være polynomier, hvor $d$ ikke er nulpolynomiet. Der findes netop ét par af polynomier $q$ (**kvotienten**) og $r$ (**resten**), så ligningen gælder, og $r$ er $0$ eller har lavere grad end $d$.`,
      latex: t`p(x) = q(x)\,d(x) + r(x)`,
    },
    {
      type: 'example',
      title: 'Division trin for trin',
      problem: t`Divider $p(x) = 2x^3 - 3x^2 - 5x + 9$ med $d(x) = x - 2$.`,
      steps: [
        { text: t`$2x^3$ divideret med $x$ er $2x^2$. Træk $2x^2(x - 2) = 2x^3 - 4x^2$ fra:`, latex: t`(2x^3 - 3x^2 - 5x + 9) - (2x^3 - 4x^2) = x^2 - 5x + 9` },
        { text: t`$x^2$ divideret med $x$ er $x$. Træk $x(x - 2) = x^2 - 2x$ fra:`, latex: t`(x^2 - 5x + 9) - (x^2 - 2x) = -3x + 9` },
        { text: t`$-3x$ divideret med $x$ er $-3$. Træk $-3(x - 2) = -3x + 6$ fra:`, latex: t`(-3x + 9) - (-3x + 6) = 3` },
        { text: 'Resten har lavere grad end divisoren, så divisionen er færdig:', latex: t`2x^3 - 3x^2 - 5x + 9 = (2x^2 + x - 3)(x - 2) + 3` },
      ],
    },
    {
      type: 'mistake',
      title: 'Træk hele produktet fra',
      wrong: t`(x^2 - 5x) - (x^2 - 2x) = -7x`,
      right: t`(x^2 - 5x) - (x^2 - 2x) = -3x`,
      explanation: t`Minustegnet foran parentesen skifter fortegn på *alle* led: $-5x + 2x = -3x$. Det er den hyppigste fejl ved polynomiers division.`,
    },
    {
      type: 'note',
      tone: 'tip',
      body: t`Mangler der en potens i polynomiet, så skriv den med koefficienten $0$. I $x^3 - 4x + 1$ er det nemt at komme til at blande $x^2$- og $x$-led, hvis du ikke skriver $x^3 + 0x^2 - 4x + 1$.`,
    },
    { type: 'exercise', generator: 'polynomial-division', difficulty: 1, seed: 73, title: 'Prøv selv' },
  ],
  'factor-theorem': [
    {
      type: 'predict',
      id: 'remainder',
      question: t`I eksemplet gav divisionen af $p(x)$ med $x - 2$ resten $3$. Hvad er $p(2)$?`,
      options: [
        { text: t`$3$`, spoken: 'tre', correct: true },
        { text: t`$0$`, spoken: 'nul', correct: false, feedback: t`Det ville gælde, hvis divisionen gik op.` },
        { text: t`$2$`, spoken: 'to', correct: false, feedback: t`$2$ er det tal, der indsættes. Sæt det ind i $(2x^2 + x - 3)(x - 2) + 3$.` },
        { text: 'Det kan ikke afgøres uden at regne på det oprindelige polynomium.', correct: false, feedback: t`Brug omskrivningen: Hvad bliver faktoren $x - 2$ for $x = 2$?` },
      ],
      explanation: t`For $x = 2$ er faktoren $x - 2$ lig med $0$, så kun resten er tilbage: $p(2) = 3$. Resten ved division med $x - a$ er altid $p(a)$.`,
    },
    {
      type: 'theorem',
      title: 'Rødder svarer til faktorer',
      body: t`Tallet $a$ er rod i polynomiet $p$, netop når $x - a$ går op i $p(x)$.`,
      latex: t`p(a) = 0 \quad\Leftrightarrow\quad p(x) = q(x)\,(x - a)`,
      proofIntro: t`Divider $p$ med $x - a$. Resten har lavere grad end $1$ og er derfor et tal $r$.`,
      proof: [
        { latex: t`p(x) = q(x)\,(x - a) + r` },
        { latex: t`p(a) = q(a)\cdot 0 + r = r`, note: t`Så $r = 0$, netop når $a$ er rod.` },
      ],
    },
    {
      type: 'text',
      body: t`Hver rod giver en førstegradsfaktor, og hver faktor bruger én grad. Et polynomium af grad $n$ har derfor højst $n$ rødder. Går $x - a$ op flere gange, er $a$ en **multipel rod**. I $(x - 1)^2(x + 3)$ er $1$ en dobbeltrod.`,
    },
  ],
  'finding-roots': [
    {
      type: 'text',
      body: t`Har du én rod, kan du dividere og fortsætte med et polynomium af lavere grad. Men hvor kommer den første rod fra? Har polynomiet hele koefficienter, er der en god måde at gætte på.`,
    },
    {
      type: 'theorem',
      title: 'Heltallige rødder',
      body: t`Lad $p$ have hele koefficienter og konstantleddet $a_0 \neq 0$. Hvis det hele tal $m$ er rod i $p$, så går $m$ op i $a_0$.`,
      proofIntro: t`Isolér konstantleddet i $p(m) = 0$:`,
      proof: [{ latex: t`a_0 = -m\left(a_nm^{n-1} + \dots + a_2m + a_1\right)`, note: t`Parentesen er et helt tal, så $m$ er en divisor i $a_0$.` }],
    },
    {
      type: 'example',
      title: 'Fuld faktorisering',
      problem: t`Faktorisér $p(x) = x^3 - 2x^2 - 5x + 6$.`,
      steps: [
        { text: t`En heltallig rod skal gå op i $6$: $\pm 1, \pm 2, \pm 3, \pm 6$. Prøv $x = 1$:`, latex: t`p(1) = 1 - 2 - 5 + 6 = 0` },
        { text: t`Så går $x - 1$ op. Divisionen giver`, latex: t`p(x) = (x - 1)(x^2 - x - 6)` },
        { text: t`Andengradspolynomiet har rødderne $3$ og $-2$:`, latex: t`p(x) = (x - 1)(x - 3)(x + 2)` },
      ],
    },
    {
      type: 'mistake',
      title: 'Husk koefficienten til højestegradsleddet',
      wrong: t`2x^2 - 2x - 12 = (x - 3)(x + 2)`,
      right: t`2x^2 - 2x - 12 = 2(x - 3)(x + 2)`,
      explanation: t`Rødderne bestemmer kun polynomiet op til en konstant faktor. Sammenlign altid højestegradsleddene til sidst.`,
    },
    { type: 'exercise', generator: 'polynomial-factor', difficulty: 2, seed: 401 },
  ],
  practice: [
    { type: 'exercise', generator: 'polynomial-factor', difficulty: 1, seed: 11 },
    { type: 'exercise', generator: 'polynomial-division', difficulty: 3, seed: 208 },
    { type: 'exercise', generator: 'polynomial-factor', difficulty: 3, seed: 97 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'polynomial-complex-roots', text: 'Nogle polynomier har ingen reelle rødder. Med komplekse tal er der altid rødder nok.' },
        { kind: 'lesson', id: 'newton-method', text: 'Når ingen rod kan gættes, kan den beregnes numerisk.' },
        { kind: 'formula', id: 'polynomial-division', text: 'Division med rest i formelsamlingen.' },
      ],
    },
  ],
};
