import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  idea: [
    {
      type: 'text',
      body: t`De fleste differentialligninger kan ikke løses med en formel. Men hældningsfeltet fortæller i hvert punkt, hvilken vej løsningen går. Start i begyndelsespunktet, gå et lille skridt i den retning, aflæs den nye hældning, og fortsæt.`,
    },
    {
      type: 'widget',
      widget: 'slope-field',
      fn: 'x + y',
      x0: 0,
      y0: 1,
      h: 0.5,
      view: { xMin: -0.5, xMax: 2, yMin: -1, yMax: 12 },
      caption: t`Eulers metode (punkterne) og løsningskurven for $y' = x + y$ med $y(0) = 1$. Gør skridtlængden $h$ mindre.`,
    },
  ],
  algorithm: [
    {
      type: 'definition',
      title: 'Eulers metode',
      body: t`For begyndelsesværdiproblemet $y' = f(x, y)$, $y(x_0) = y_0$ og en **skridtlængde** $h$ beregnes`,
      latex: t`x_{n+1} = x_n + h, \qquad y_{n+1} = y_n + h\,f(x_n, y_n).`,
    },
    {
      type: 'text',
      body: t`Tallet $y_n$ er en tilnærmelse til $y(x_n)$. Hvert skridt er en lineær approksimation: Ændringen i $y$ er hældningen gange ændringen i $x$.`,
    },
    {
      type: 'example',
      title: 'To skridt i hånden',
      problem: t`Beregn en tilnærmet værdi af $y(1)$ for $y' = x + y$, $y(0) = 1$ med $h = 0{,}5$.`,
      steps: [
        { text: t`Hældningen i $(0, 1)$ er $0 + 1 = 1$:`, latex: t`y_1 = 1 + 0{,}5\cdot 1 = 1{,}5` },
        { text: t`Hældningen i $(0{,}5;\, 1{,}5)$ er $0{,}5 + 1{,}5 = 2$:`, latex: t`y_2 = 1{,}5 + 0{,}5\cdot 2 = 2{,}5` },
        { text: t`Den eksakte løsning er $y = 2\mathrm{e}^x - x - 1$, så $y(1) = 2\mathrm{e} - 2 \approx 3{,}44$. Tilnærmelsen er altså en del for lav, fordi hældningen hele tiden vokser undervejs i skridtet.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Beregn hældningen på ny i hvert punkt',
      wrong: t`y_2 = 1{,}5 + 0{,}5\cdot 1 = 2`,
      right: t`y_2 = 1{,}5 + 0{,}5\cdot 2 = 2{,}5`,
      explanation: t`Hældningen fra det første punkt gælder kun i det første skridt. Det er lettest at holde styr på i et skema med $x_n$, $y_n$ og $f(x_n, y_n)$.`,
    },
    { type: 'exercise', generator: 'euler-method', difficulty: 1, seed: 83, title: 'Prøv selv' },
  ],
  error: [
    {
      type: 'text',
      body: t`For $y' = y$ med $y(0) = 1$ kan vi regne alt ud. Hvert skridt ganger med $1 + h$, så $n$ skridt af længden $h = \frac{1}{n}$ giver $y_n = \left(1 + \frac{1}{n}\right)^n$. Den eksakte værdi er $y(1) = \mathrm{e} \approx 2{,}71828$.`,
    },
    {
      type: 'derivation',
      title: 'Halvér skridtlængden to gange',
      lines: [
        { latex: t`n = 10: \quad y_{10} \approx 2{,}5937`, note: t`Fejl ca. $0{,}125$.` },
        { latex: t`n = 20: \quad y_{20} \approx 2{,}6533`, note: t`Fejl ca. $0{,}065$.` },
        { latex: t`n = 40: \quad y_{40} \approx 2{,}6851`, note: t`Fejl ca. $0{,}033$.` },
      ],
    },
    {
      type: 'predict',
      id: 'euler-order',
      question: t`Omtrent hvor mange skridt kræver det at få en fejl på $0{,}001$ i samme opgave?`,
      options: [
        { text: t`Ca. $1300$`, spoken: 'cirka 1300', correct: true },
        { text: t`Ca. $80$`, spoken: 'cirka 80', correct: false, feedback: t`En fordobling fra $40$ til $80$ halverer kun fejlen, til ca. $0{,}017$.` },
        { text: t`Ca. $200$`, spoken: 'cirka 200', correct: false, feedback: t`Fejlen er omvendt proportional med antallet af skridt. Brug, at $40$ skridt giver $0{,}033$.` },
      ],
      explanation: t`Fejlen er omtrent $\frac{1{,}3}{n}$. For at gøre den ca. $33$ gange mindre end ved $40$ skridt skal der ca. $33$ gange så mange skridt til.`,
    },
    {
      type: 'text',
      body: t`Forklaringen kommer fra Taylors formel. I ét skridt er fejlen omtrent $\frac{1}{2}y''h^2$. Men halveres $h$, skal der dobbelt så mange skridt til, så den samlede fejl er proportional med $h$, ikke med $h^2$. Man siger, at Eulers metode er en **førsteordensmetode**. I praksis bruger computere metoder af højere orden, der når langt med få skridt.`,
    },
  ],
  choice: [
    {
      type: 'text',
      body: t`Et numerisk svar er et tal med en fejl. Et eksakt svar er en formel. Hvilket der er bedst, afhænger af spørgsmålet:`,
    },
    {
      type: 'derivation',
      title: 'Eksakt eller numerisk?',
      lines: [
        { latex: t`y = 2\mathrm{e}^x - x - 1`, note: 'Eksakt: viser løsningens forløb for alle x og kan kontrolleres ved indsættelse.' },
        { latex: t`y(1) \approx 3{,}4366`, note: 'Afrundet: nemt at bruge, men uden oplysning om, hvordan tallet er fundet.' },
        { latex: t`y(1) \approx y_2 = 2{,}5`, note: t`Numerisk: afhænger af metode og skridtlængde, så begge dele skal oplyses.` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Kontrol uden facit',
      body: t`Kender du ikke den eksakte løsning, så gentag beregningen med den halve skridtlængde. Ændrer resultatet sig meget, var skridtene for lange. De decimaler, der ikke ændrer sig, kan du bedre stole på.`,
    },
    { type: 'exercise', generator: 'answer-kind', difficulty: 2, seed: 10 },
    {
      type: 'example',
      title: 'Hvor mange decimaler er sikre?',
      problem: t`En beregning giver $y \approx 1{,}38263$, og fejlen er højst $0{,}004$. Rund af, så alle decimalerne er sikre.`,
      steps: [
        { text: 'Fejlen kan gå begge veje, så den rigtige værdi ligger i et interval:', latex: t`1{,}37863 \le y \le 1{,}38663` },
        { text: 'Rund begge ender af. Med én decimal giver de det samme tal. Det gør de ikke med to:', latex: t`1{,}4 \text{ og } 1{,}4, \qquad 1{,}38 \text{ og } 1{,}39` },
        { text: t`Skriv derfor $y \approx 1{,}4$. De sidste decimaler på skærmen er ikke til at stole på.` },
      ],
    },
    { type: 'exercise', generator: 'answer-kind', difficulty: 3, seed: 5 },
  ],
  practice: [
    { type: 'exercise', generator: 'euler-method', difficulty: 2, seed: 118 },
    { type: 'exercise', generator: 'euler-method', difficulty: 3, seed: 26 },
    { type: 'exercise', generator: 'euler-method', difficulty: 3, seed: 700 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-introduction', text: 'Hældningsfeltet, som metoden bevæger sig i.' },
        { kind: 'lesson', id: 'taylor-polynomials', text: 'Restleddet giver fejlen i det enkelte skridt.' },
        { kind: 'formula', id: 'euler-method', text: 'Metoden i formelsamlingen.' },
      ],
    },
  ],
};
