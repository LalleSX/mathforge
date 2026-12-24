import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  initial: [
    {
      type: 'text',
      body: t`Den fuldstændige løsning til en andenordens ligning har to konstanter. Der skal derfor to oplysninger til at udpege én løsning. I en svingningsmodel er de naturlige oplysninger startposition og startfart, altså $y(x_0)$ og $y'(x_0)$.`,
    },
    {
      type: 'example',
      title: 'To ligninger med to ubekendte',
      problem: t`Bestem den løsning til $y'' + 2y' + 5y = 0$, der opfylder $y(0) = 2$ og $y'(0) = 0$.`,
      steps: [
        { text: 'Den fuldstændige løsning fra sidste lektion:', latex: t`y = \mathrm{e}^{-x}\left(C_1\cos(2x) + C_2\sin(2x)\right)` },
        { text: t`Indsæt $x = 0$ i $y$:`, latex: t`y(0) = C_1 = 2` },
        { text: 'Differentiér med produktreglen, og indsæt derefter:', latex: t`y'(0) = -C_1 + 2C_2 = 0 \quad\Rightarrow\quad C_2 = 1` },
        { text: 'Løsningen:', latex: t`y = \mathrm{e}^{-x}\left(2\cos(2x) + \sin(2x)\right)` },
      ],
    },
    {
      type: 'mistake',
      title: 'Differentiér også eksponentialfunktionen',
      wrong: t`y'(0) = 2C_2`,
      right: t`y'(0) = \alpha C_1 + \beta C_2 = -C_1 + 2C_2`,
      explanation: t`Løsningen er et produkt, så $y'$ får også et led fra $\mathrm{e}^{\alpha x}$. Det forsvinder ikke for $x = 0$.`,
    },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 3, seed: 58, title: 'Prøv selv' },
  ],
  structure: [
    {
      type: 'text',
      body: t`I $y'' + by' + cy = q(x)$ beskriver $q$ en ydre påvirkning, for eksempel en kraft. Ligningen er **inhomogen**, når $q$ ikke er nul. Struktursætningen fra de lineære førsteordens ligninger gælder uændret:`,
    },
    { type: 'math', latex: t`y = y_p + y_h` },
    {
      type: 'text',
      body: t`Arbejdet falder altså i to dele. $y_h$ er den fuldstændige løsning til den homogene ligning og findes med karakterligningen. $y_p$ er *én* løsning til den inhomogene ligning. Hvilken, er ligegyldigt, så vi tager den nemmeste.`,
    },
  ],
  guessing: [
    {
      type: 'text',
      body: t`En partikulær løsning har ofte samme form som højresiden. Skriv et gæt med ukendte koefficienter, sæt det ind i ligningen, og bestem koefficienterne ved at sammenligne de to sider.`,
    },
    {
      type: 'derivation',
      title: 'Gæt efter højresidens type',
      lines: [
        { latex: t`q(x) = k: \quad y_p = A`, note: 'En konstant giver en konstant.' },
        { latex: t`q(x) = kx + m: \quad y_p = Ax + B`, note: t`Tag alle lavere grader med, også når $m = 0$.` },
        { latex: t`q(x) = k\,\mathrm{e}^{rx}: \quad y_p = A\,\mathrm{e}^{rx}`, note: t`Samme eksponent $r$.` },
        { latex: t`q(x) = k\cos(\omega x): \quad y_p = A\cos(\omega x) + B\sin(\omega x)`, note: 'Begge funktioner skal med, også når kun den ene optræder i højresiden.' },
      ],
    },
    {
      type: 'example',
      title: 'Lineær højreside',
      problem: t`Løs $y'' - y' - 6y = 12x$.`,
      steps: [
        { text: t`Den homogene ligning har rødderne $3$ og $-2$:`, latex: t`y_h = C_1\mathrm{e}^{3x} + C_2\mathrm{e}^{-2x}` },
        { text: t`Gæt $y_p = Ax + B$. Så er $y_p' = A$ og $y_p'' = 0$. Indsæt:`, latex: t`-A - 6(Ax + B) = 12x` },
        { text: t`Sammenlign koefficienterne til $x$ og konstantleddene:`, latex: t`-6A = 12, \quad -A - 6B = 0 \quad\Rightarrow\quad A = -2, \quad B = \frac{1}{3}` },
        { text: 'Den fuldstændige løsning:', latex: t`y = -2x + \frac{1}{3} + C_1\mathrm{e}^{3x} + C_2\mathrm{e}^{-2x}` },
      ],
    },
    {
      type: 'example',
      title: 'Svingende højreside',
      problem: t`Find en partikulær løsning til $y'' + 3y' + 2y = 10\cos x$.`,
      steps: [
        { text: t`Gæt $y_p = A\cos x + B\sin x$. De afledte er`, latex: t`y_p' = -A\sin x + B\cos x, \qquad y_p'' = -A\cos x - B\sin x` },
        { text: t`Indsæt, og saml leddene med $\cos x$ og $\sin x$:`, latex: t`(A + 3B)\cos x + (B - 3A)\sin x = 10\cos x` },
        { text: 'Det giver to ligninger:', latex: t`A + 3B = 10, \quad B = 3A \quad\Rightarrow\quad A = 1, \quad B = 3` },
        { text: 'Altså er', latex: t`y_p = \cos x + 3\sin x` },
      ],
    },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 4, seed: 333 },
  ],
  resonance: [
    {
      type: 'predict',
      id: 'resonant-guess',
      question: t`Hvad sker der, hvis du gætter $y_p = A\mathrm{e}^{3x}$ i ligningen $y'' - y' - 6y = 5\mathrm{e}^{3x}$?`,
      options: [
        { text: t`Venstresiden bliver $0$, uanset $A$.`, spoken: 'Venstresiden bliver nul, uanset A.', correct: true },
        { text: t`Du finder $A = 5$.`, spoken: 'Du finder A lig med fem.', correct: false, feedback: t`Beregn venstresiden: $(9 - 3 - 6)\,A\mathrm{e}^{3x}$.` },
        { text: t`Du finder $A = 1$.`, spoken: 'Du finder A lig med en.', correct: false, feedback: t`Beregn venstresiden: $(9 - 3 - 6)\,A\mathrm{e}^{3x}$.` },
      ],
      explanation: t`Tallet $3$ er rod i karakterligningen, så $\mathrm{e}^{3x}$ løser den *homogene* ligning. Venstresiden bliver $0$ og kan aldrig give $5\mathrm{e}^{3x}$.`,
    },
    {
      type: 'text',
      body: t`Når gættet allerede løser den homogene ligning, ganges det med $x$, ligesom ved en dobbeltrod. (Er tallet selv en dobbeltrod, ganges med $x^2$.) Med $y_p = Ax\,\mathrm{e}^{3x}$ forsvinder leddene med $x$, og tilbage er $(2\cdot 3 - 1)A\,\mathrm{e}^{3x} = 5A\,\mathrm{e}^{3x}$. Så $A = 1$ og $y_p = x\,\mathrm{e}^{3x}$.`,
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Resonans',
      body: t`Det samme sker fysisk, når et udæmpet system påvirkes i takt med sin egen svingning. Ligningen $y'' + 4y = \cos(2x)$ har den partikulære løsning $\frac{x}{4}\sin(2x)$, hvis udsving vokser uden grænse.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'ode-second-order', difficulty: 3, seed: 1777 },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 4, seed: 12 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'modelling-oscillation', text: 'Brug begyndelsesbetingelser og dæmpning på en støddæmper.' },
        { kind: 'lesson', id: 'ode-linear', text: 'Struktursætningen blev bevist her for ligninger af første orden.' },
        { kind: 'formula', id: 'particular-solution', text: 'Oversigt over gæt i formelsamlingen.' },
      ],
    },
  ],
};
