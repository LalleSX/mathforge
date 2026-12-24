import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  guess: [
    {
      type: 'text',
      body: t`En lineær homogen differentialligning af **anden orden** med konstante koefficienter har formen $y'' + by' + cy = 0$. Vi leder altså efter en funktion, hvor en kombination af $y$, $y'$ og $y''$ er nul for alle $x$. Så må de tre funktioner ligne hinanden, og det gør de for $y = \mathrm{e}^{\lambda x}$.`,
    },
    {
      type: 'derivation',
      title: 'Indsæt gættet',
      lines: [
        { latex: t`y = \mathrm{e}^{\lambda x}, \quad y' = \lambda\mathrm{e}^{\lambda x}, \quad y'' = \lambda^2\mathrm{e}^{\lambda x}`, note: t`Hver differentiation giver en faktor $\lambda$.` },
        { latex: t`y'' + by' + cy = (\lambda^2 + b\lambda + c)\,\mathrm{e}^{\lambda x}`, note: 'Sæt eksponentialfunktionen uden for parentes.' },
        { latex: t`\lambda^2 + b\lambda + c = 0`, note: t`$\mathrm{e}^{\lambda x}$ er aldrig nul, så parentesen skal være det.` },
      ],
    },
    {
      type: 'definition',
      title: 'Karakterligningen',
      body: t`Andengradsligningen nedenfor kaldes **karakterligningen** for $y'' + by' + cy = 0$. Dens rødder bestemmer alle løsninger.`,
      latex: t`\lambda^2 + b\lambda + c = 0`,
    },
  ],
  cases: [
    {
      type: 'theorem',
      title: 'Den fuldstændige løsning',
      body: t`Lad $D = b^2 - 4c$ være diskriminanten i karakterligningen. Når $D < 0$, skrives rødderne $\lambda = \alpha \pm \beta\mathrm{i}$. Den fuldstændige løsning til $y'' + by' + cy = 0$ er, med vilkårlige $C_1, C_2 \in \mathbb{R}$,`,
      latex: t`y = \begin{cases} C_1\mathrm{e}^{\lambda_1x} + C_2\mathrm{e}^{\lambda_2x}, & D > 0 \\[2pt] C_1\mathrm{e}^{\lambda x} + C_2x\,\mathrm{e}^{\lambda x}, & D = 0 \\[2pt] \mathrm{e}^{\alpha x}\left(C_1\cos(\beta x) + C_2\sin(\beta x)\right), & D < 0 \end{cases}`,
    },
    {
      type: 'example',
      title: 'To reelle rødder',
      problem: t`Løs $y'' - y' - 6y = 0$.`,
      steps: [
        { text: 'Karakterligningen og dens rødder:', latex: t`\lambda^2 - \lambda - 6 = 0 \quad\Leftrightarrow\quad \lambda = 3 \ \text{ eller } \ \lambda = -2` },
        { text: 'Den fuldstændige løsning:', latex: t`y = C_1\mathrm{e}^{3x} + C_2\mathrm{e}^{-2x}` },
      ],
    },
    {
      type: 'predict',
      id: 'double-root',
      question: t`Karakterligningen for $y'' + 4y' + 4y = 0$ har dobbeltroden $\lambda = -2$. Hvorfor er $y = C_1\mathrm{e}^{-2x} + C_2\mathrm{e}^{-2x}$ ikke den fuldstændige løsning?`,
      options: [
        { text: 'De to led er ens, så der er reelt kun én konstant.', correct: true },
        { text: 'Udtrykket er ikke en løsning.', correct: false, feedback: t`Det er en løsning. Den er bare ikke *fuldstændig*.` },
        { text: 'Dobbeltrødder giver ingen løsninger.', correct: false, feedback: t`$\mathrm{e}^{-2x}$ er en løsning. Der mangler en til, der er forskellig fra den.` },
      ],
      explanation: t`Summen kan skrives $(C_1 + C_2)\,\mathrm{e}^{-2x}$. En andenordens ligning kræver to løsninger, der ikke er proportionale. Den anden er $x\,\mathrm{e}^{-2x}$.`,
    },
    {
      type: 'derivation',
      title: t`Hvorfor er $x\,\mathrm{e}^{\lambda x}$ en løsning ved dobbeltrod?`,
      lines: [
        { latex: t`y = x\,\mathrm{e}^{\lambda x}, \quad y' = (1 + \lambda x)\,\mathrm{e}^{\lambda x}, \quad y'' = (2\lambda + \lambda^2x)\,\mathrm{e}^{\lambda x}`, note: 'Produktreglen to gange.' },
        { latex: t`y'' + by' + cy = \left((\lambda^2 + b\lambda + c)\,x + 2\lambda + b\right)\mathrm{e}^{\lambda x}`, note: t`Saml leddene med $x$.` },
        { latex: t`= 0`, note: t`Den første parentes er $0$, fordi $\lambda$ er rod. Dobbeltroden er $\lambda = -\frac{b}{2}$, så $2\lambda + b = 0$.` },
      ],
    },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 1, seed: 480, title: 'Prøv selv' },
  ],
  'complex-case': [
    {
      type: 'text',
      body: t`Når $D < 0$, er rødderne komplekst konjugerede, $\lambda = \alpha \pm \beta\mathrm{i}$. Funktionen $\mathrm{e}^{\lambda x}$ løser stadig ligningen, men den har komplekse værdier. Eulers formel deler den i to reelle løsninger.`,
    },
    {
      type: 'derivation',
      title: 'Real- og imaginærdel',
      lines: [
        { latex: t`\mathrm{e}^{(\alpha + \beta\mathrm{i})x} = \mathrm{e}^{\alpha x}\,\mathrm{e}^{\mathrm{i}\beta x}` },
        { latex: t`= \mathrm{e}^{\alpha x}\cos(\beta x) + \mathrm{i}\,\mathrm{e}^{\alpha x}\sin(\beta x)`, note: 'Eulers formel.' },
      ],
    },
    {
      type: 'text',
      body: t`Koefficienterne $b$ og $c$ er reelle. Når hele udtrykket løser ligningen, gør realdelen og imaginærdelen det derfor hver for sig. De er ikke proportionale og giver tilsammen alle løsninger.`,
    },
    {
      type: 'example',
      title: 'Dæmpet svingning',
      problem: t`Løs $y'' + 2y' + 5y = 0$.`,
      steps: [
        { text: 'Karakterligningen har negativ diskriminant:', latex: t`\lambda^2 + 2\lambda + 5 = 0, \qquad D = 4 - 20 = -16` },
        { text: 'Rødderne:', latex: t`\lambda = \frac{-2 \pm 4\mathrm{i}}{2} = -1 \pm 2\mathrm{i}` },
        { text: t`$\alpha = -1$ kommer i eksponenten, og $\beta = 2$ kommer i sinus og cosinus:`, latex: t`y = \mathrm{e}^{-x}\left(C_1\cos(2x) + C_2\sin(2x)\right)` },
      ],
    },
    {
      type: 'mistake',
      title: 'Byt ikke om på realdel og imaginærdel',
      wrong: t`\lambda = -1 \pm 2\mathrm{i} \;\Rightarrow\; \mathrm{e}^{2x}\left(C_1\cos x + C_2\sin x\right)`,
      right: t`\lambda = -1 \pm 2\mathrm{i} \;\Rightarrow\; \mathrm{e}^{-x}\left(C_1\cos(2x) + C_2\sin(2x)\right)`,
      explanation: t`Realdelen giver vækst eller dæmpning, og imaginærdelen giver svingninger. En negativ realdel skal give en løsning, der dør ud.`,
    },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 2, seed: 29 },
  ],
  explore: [
    {
      type: 'widget',
      widget: 'oscillator',
      b: 0.6,
      c: 4,
      y0: 2,
      v0: 0,
      caption: t`Løsningen til $y'' + by' + cy = 0$ med $y(0) = 2$ og $y'(0) = 0$. Til venstre ligger rødderne i den komplekse talplan. Øg $b$, indtil rødderne mødes på den reelle akse.`,
    },
    {
      type: 'text',
      body: t`Røddernes placering fortæller det meste. Ligger de til venstre for den imaginære akse, dør alle løsninger ud. Ligger de til højre, vokser de. Afstanden til den reelle akse er vinkelfrekvensen, og på selve den imaginære akse fortsætter svingningen med samme udsving.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'ode-second-order', difficulty: 1, seed: 7 },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 2, seed: 660 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-inhomogeneous', text: 'Bestem konstanterne, og tilføj en ydre påvirkning.' },
        { kind: 'lesson', id: 'modelling-oscillation', text: 'En masse i en fjeder opfylder netop en ligning af denne type.' },
        { kind: 'lesson', id: 'complex-polar', text: 'Eulers formel, som giver svingningerne.' },
        { kind: 'formula', id: 'characteristic-equation', text: 'De tre tilfælde i formelsamlingen.' },
      ],
    },
  ],
};
