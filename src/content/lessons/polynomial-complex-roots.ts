import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  fundamental: [
    {
      type: 'text',
      body: t`Polynomiet $x^2 + 1$ har ingen reelle rødder, men de to komplekse rødder $\mathrm{i}$ og $-\mathrm{i}$. Man kunne frygte, at polynomier af højere grad krævede endnu flere nye tal. Det gør de ikke.`,
    },
    {
      type: 'theorem',
      title: 'Algebraens fundamentalsætning',
      body: t`Ethvert polynomium af grad $n \geq 1$ med komplekse koefficienter har mindst én kompleks rod. Derfor kan det skrives som et produkt af $n$ førstegradsfaktorer, hvor $z_1, \dots, z_n$ er rødderne, og en rod optræder lige så mange gange, som dens multiplicitet angiver.`,
      latex: t`p(z) = a_n(z - z_1)(z - z_2)\cdots(z - z_n)`,
    },
    {
      type: 'text',
      body: t`Beviset kræver mere analyse, end vi har her. Men anden halvdel følger af den første: Find en rod, divider med den tilhørende faktor, og brug sætningen igen på kvotienten.`,
    },
    {
      type: 'predict',
      id: 'multiplicity',
      question: t`Polynomiet $p(z) = (z - 2)^3(z^2 + 9)$ har grad $5$. Hvor mange *forskellige* komplekse rødder har det?`,
      options: [
        { text: 'Tre', correct: true },
        { text: 'Fem', correct: false, feedback: t`Der er fem rødder regnet med multiplicitet. $2$ tæller tre gange, men er kun ét tal.` },
        { text: 'En', correct: false, feedback: t`$2$ er den eneste reelle rod. Hvad er rødderne i $z^2 + 9$?` },
        { text: 'To', correct: false, feedback: t`$z^2 + 9$ har to rødder, og $2$ er en tredje.` },
      ],
      explanation: t`Rødderne er $2$ (med multiplicitet $3$), $3\mathrm{i}$ og $-3\mathrm{i}$. Regnet med multiplicitet er der $3 + 1 + 1 = 5$, som er graden.`,
    },
  ],
  conjugate: [
    {
      type: 'theorem',
      title: 'Konjugerede rødder',
      body: t`Lad $p$ være et polynomium med **reelle** koefficienter. Hvis $z_0$ er rod i $p$, er den konjugerede $\overline{z_0}$ også rod.`,
      latex: t`p(z_0) = 0 \quad\Rightarrow\quad p(\overline{z_0}) = 0`,
      proofIntro: t`Konjugering kan udføres led for led og faktor for faktor: $\overline{z + w} = \overline{z} + \overline{w}$ og $\overline{zw} = \overline{z}\,\overline{w}$. Et reelt tal ændres ikke.`,
      proof: [
        { latex: t`p(\overline{z_0}) = a_n\overline{z_0}^{\,n} + \dots + a_1\overline{z_0} + a_0` },
        { latex: t`= \overline{a_nz_0^n + \dots + a_1z_0 + a_0}`, note: t`Her bruges, at $a_k = \overline{a_k}$.` },
        { latex: t`= \overline{p(z_0)} = \overline{0} = 0` },
      ],
    },
    {
      type: 'note',
      tone: 'warning',
      body: t`Forudsætningen om reelle koefficienter er nødvendig. Polynomiet $z - \mathrm{i}$ har roden $\mathrm{i}$, men ikke $-\mathrm{i}$.`,
    },
    {
      type: 'text',
      body: t`De ikke-reelle rødder kommer altså i par. Et reelt polynomium af *ulige* grad har derfor mindst én reel rod. Det kan man også se på grafen, der går fra $-\infty$ til $\infty$ eller omvendt.`,
    },
    {
      type: 'example',
      title: 'Én rod giver tre',
      problem: t`Det oplyses, at $z_1 = 1 + 2\mathrm{i}$ er rod i $p(z) = z^3 - 5z^2 + 11z - 15$. Find de øvrige rødder.`,
      steps: [
        { text: t`Koefficienterne er reelle, så $z_2 = 1 - 2\mathrm{i}$ er også rod. Gang de to faktorer:`, latex: t`(z - 1 - 2\mathrm{i})(z - 1 + 2\mathrm{i}) = (z - 1)^2 + 4 = z^2 - 2z + 5` },
        { text: t`Divider $p(z)$ med $z^2 - 2z + 5$:`, latex: t`z^3 - 5z^2 + 11z - 15 = (z^2 - 2z + 5)(z - 3)` },
        { text: 'Den tredje rod aflæses af den sidste faktor:', latex: t`z_3 = 3` },
      ],
    },
    { type: 'exercise', generator: 'polynomial-roots', difficulty: 2, seed: 55, title: 'Prøv selv' },
  ],
  'real-factors': [
    {
      type: 'text',
      body: t`Ganger man faktorerne fra et konjugeret par sammen, forsvinder $\mathrm{i}$. Resultatet er et reelt andengradspolynomium med negativ diskriminant.`,
    },
    { type: 'math', latex: t`(z - z_0)(z - \overline{z_0}) = z^2 - 2\operatorname{Re}(z_0)\,z + |z_0|^2` },
    {
      type: 'theorem',
      title: 'Reel faktorisering',
      body: t`Ethvert polynomium med reelle koefficienter kan skrives som et produkt af reelle førstegradspolynomier og reelle andengradspolynomier uden reelle rødder.`,
    },
    {
      type: 'example',
      title: t`Faktorisering af $x^4 + 4$`,
      problem: t`Skriv $x^4 + 4$ som et produkt af to reelle andengradspolynomier.`,
      steps: [
        { text: t`Rødderne er løsningerne til $z^4 = -4 = 4\,\mathrm{e}^{\mathrm{i}\pi}$. De har modulus $\sqrt[4]{4} = \sqrt{2}$ og argumenterne $\pm\frac{\pi}{4}$ og $\pm\frac{3\pi}{4}$:`, latex: t`z = 1 \pm \mathrm{i} \quad\text{og}\quad z = -1 \pm \mathrm{i}` },
        { text: 'Gang de konjugerede par sammen:', latex: t`(z - 1)^2 + 1 = z^2 - 2z + 2, \qquad (z + 1)^2 + 1 = z^2 + 2z + 2` },
        { text: 'Dermed er', latex: t`x^4 + 4 = (x^2 - 2x + 2)(x^2 + 2x + 2)` },
      ],
    },
  ],
  practice: [
    { type: 'exercise', generator: 'polynomial-roots', difficulty: 1, seed: 240 },
    { type: 'exercise', generator: 'polynomial-roots', difficulty: 2, seed: 1303 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-characteristic', text: 'Rødderne i karakterligningen bestemmer løsningerne til en differentialligning. Konjugerede par giver svingninger.' },
        { kind: 'lesson', id: 'complex-equations', text: t`Rødderne i $z^n - w$ ligger i en regulær polygon.` },
        { kind: 'formula', id: 'conjugate-roots', text: 'Sætningen om konjugerede rødder i formelsamlingen.' },
      ],
    },
  ],
};
