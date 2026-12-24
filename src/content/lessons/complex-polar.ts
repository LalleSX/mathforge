import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  plane: [
    {
      type: 'text',
      body: t`Et punkt i planen kan beskrives med to koordinater, men også med en afstand til $0$ og en vinkel. For komplekse tal er den anden beskrivelse ofte den nemmeste at regne med.`,
    },
    {
      type: 'definition',
      title: 'Modulus og argument',
      body: t`Lad $z = a + b\mathrm{i}$. **Modulus** $|z|$ er afstanden fra $0$ til $z$. Hvis $z \neq 0$, er et **argument** for $z$ en vinkel $\theta$ fra den positive reelle akse til $z$, regnet mod uret. **Hovedargumentet** $\operatorname{Arg}(z)$ er det argument, der ligger i $]{-\pi}; \pi]$.`,
      latex: t`|z| = \sqrt{a^2 + b^2} = \sqrt{z\,\overline{z}}`,
    },
    {
      type: 'widget',
      widget: 'complex-plane',
      mode: 'polar',
      z: [2, 2],
      caption: t`Flyt $z$ rundt i alle fire kvadranter. Hvornår er argumentet negativt?`,
    },
    {
      type: 'text',
      body: t`Af den retvinklede trekant aflæses $a = |z|\cos\theta$ og $b = |z|\sin\theta$. Et komplekst tal har uendelig mange argumenter, for $\theta$ og $\theta + 2\pi$ peger samme vej.`,
    },
  ],
  argument: [
    {
      type: 'predict',
      id: 'quadrant',
      question: t`Hvad er hovedargumentet for $z = -1 + \mathrm{i}$?`,
      options: [
        { text: t`$\frac{3\pi}{4}$`, spoken: 'tre pi fjerdedele', correct: true },
        { text: t`$-\frac{\pi}{4}$`, spoken: 'minus pi fjerdedele', correct: false, feedback: t`Det er $\arctan\frac{b}{a}$, men den vinkel peger mod $1 - \mathrm{i}$ i fjerde kvadrant.` },
        { text: t`$\frac{\pi}{4}$`, spoken: 'pi fjerdedele', correct: false, feedback: t`Det er argumentet for $1 + \mathrm{i}$ i første kvadrant.` },
        { text: t`$\frac{5\pi}{4}$`, spoken: 'fem pi fjerdedele', correct: false, feedback: t`Den vinkel peger ned i tredje kvadrant.` },
      ],
      explanation: t`Tallet ligger i anden kvadrant med lige lange kateter. Vinklen til den negative reelle akse er $\frac{\pi}{4}$, så argumentet er $\pi - \frac{\pi}{4} = \frac{3\pi}{4}$.`,
    },
    {
      type: 'mistake',
      title: 'arctan kender ikke kvadranten',
      wrong: t`\operatorname{Arg}(-1 + \mathrm{i}) = \arctan\left(\tfrac{1}{-1}\right) = -\tfrac{\pi}{4}`,
      right: t`\operatorname{Arg}(-1 + \mathrm{i}) = \pi - \tfrac{\pi}{4} = \tfrac{3\pi}{4}`,
      explanation: t`Brøken $\frac{b}{a}$ er den samme for $z$ og $-z$. Tegn altid tallet først. Ligger det til venstre for den imaginære akse, skal der lægges $\pi$ til eller trækkes $\pi$ fra.`,
    },
    {
      type: 'text',
      body: t`Den sikre metode er at finde den vinkel, der opfylder *begge* ligninger $\cos\theta = \frac{a}{|z|}$ og $\sin\theta = \frac{b}{|z|}$. Kender du de eksakte værdier for $\frac{\pi}{6}$, $\frac{\pi}{4}$ og $\frac{\pi}{3}$, kan du klare de fleste opgaver uden hjælpemidler.`,
    },
    { type: 'exercise', generator: 'complex-polar', difficulty: 1, seed: 330, title: 'Prøv selv' },
  ],
  euler: [
    {
      type: 'definition',
      title: 'Den komplekse eksponentialfunktion',
      body: t`For et reelt tal $\theta$ defineres $\mathrm{e}^{\mathrm{i}\theta}$ ved **Eulers formel**. For $z = a + b\mathrm{i}$ sættes $\mathrm{e}^{z} = \mathrm{e}^{a}\,\mathrm{e}^{\mathrm{i}b}$.`,
      latex: t`\mathrm{e}^{\mathrm{i}\theta} = \cos\theta + \mathrm{i}\sin\theta`,
    },
    {
      type: 'text',
      body: t`Tallet $\mathrm{e}^{\mathrm{i}\theta}$ ligger altså på enhedscirklen i retningen $\theta$. Et vilkårligt komplekst tal $z \neq 0$ er en afstand gange en retning. Det giver **den eksponentielle form**`,
    },
    { type: 'math', latex: t`z = r\,\mathrm{e}^{\mathrm{i}\theta}, \qquad r = |z|, \quad \theta = \arg(z).` },
    {
      type: 'derivation',
      title: 'Hvorfor kalde det en eksponentialfunktion?',
      intro: t`Navnet er rimeligt, fordi potensreglen $\mathrm{e}^{\mathrm{i}\alpha}\,\mathrm{e}^{\mathrm{i}\beta} = \mathrm{e}^{\mathrm{i}(\alpha + \beta)}$ gælder. Vi ganger ud og bruger additionsformlerne.`,
      lines: [
        { latex: t`(\cos\alpha + \mathrm{i}\sin\alpha)(\cos\beta + \mathrm{i}\sin\beta)` },
        { latex: t`= (\cos\alpha\cos\beta - \sin\alpha\sin\beta) + \mathrm{i}(\sin\alpha\cos\beta + \cos\alpha\sin\beta)`, note: t`Gang ud, og brug $\mathrm{i}^2 = -1$.` },
        { latex: t`= \cos(\alpha + \beta) + \mathrm{i}\sin(\alpha + \beta) = \mathrm{e}^{\mathrm{i}(\alpha + \beta)}`, note: 'Additionsformlerne for cosinus og sinus.' },
      ],
    },
    {
      type: 'example',
      title: 'Fra rektangulær til eksponentiel form',
      problem: t`Skriv $z = -\sqrt{3} + \mathrm{i}$ på eksponentiel form.`,
      steps: [
        { text: 'Modulus:', latex: t`r = \sqrt{(-\sqrt{3})^2 + 1^2} = \sqrt{4} = 2` },
        { text: 'Argumentet opfylder', latex: t`\cos\theta = -\frac{\sqrt{3}}{2}, \quad \sin\theta = \frac{1}{2} \quad\Rightarrow\quad \theta = \frac{5\pi}{6}` },
        { text: 'Sæt sammen:', latex: t`z = 2\,\mathrm{e}^{\mathrm{i}\frac{5\pi}{6}}` },
      ],
    },
    { type: 'exercise', generator: 'complex-polar', difficulty: 2, seed: 18 },
  ],
  product: [
    {
      type: 'theorem',
      title: 'Produkt og brøk på eksponentiel form',
      body: t`Ved multiplikation ganges moduli, og argumenterne lægges sammen. Ved division divideres moduli, og argumenterne trækkes fra hinanden.`,
      latex: t`r_1\mathrm{e}^{\mathrm{i}\theta_1}\cdot r_2\mathrm{e}^{\mathrm{i}\theta_2} = r_1r_2\,\mathrm{e}^{\mathrm{i}(\theta_1 + \theta_2)}, \qquad \frac{r_1\mathrm{e}^{\mathrm{i}\theta_1}}{r_2\mathrm{e}^{\mathrm{i}\theta_2}} = \frac{r_1}{r_2}\,\mathrm{e}^{\mathrm{i}(\theta_1 - \theta_2)}`,
    },
    {
      type: 'text',
      body: t`At gange med $w$ er derfor at **dreje** vinklen $\arg(w)$ og **skalere** med $|w|$. Især er multiplikation med $\mathrm{i} = \mathrm{e}^{\mathrm{i}\frac{\pi}{2}}$ en kvart omdrejning, og to kvarte omdrejninger giver $-1$.`,
    },
    {
      type: 'widget',
      widget: 'complex-plane',
      mode: 'product',
      z: [1.5, 1],
      w: [0, 1],
      caption: t`Flyt $w$ rundt på enhedscirklen (stiplet). $zw$ har samme længde som $z$ og er blot drejet. Træk derefter $w$ længere ud.`,
    },
  ],
  powers: [
    {
      type: 'theorem',
      title: 'Potenser',
      body: t`For ethvert helt tal $n$ og $z = r\,\mathrm{e}^{\mathrm{i}\theta} \neq 0$ gælder`,
      latex: t`z^n = r^n\,\mathrm{e}^{\mathrm{i}n\theta}.`,
    },
    {
      type: 'example',
      title: 'En høj potens',
      problem: t`Beregn $(1 + \mathrm{i})^{10}$.`,
      steps: [
        { text: 'Skriv tallet på eksponentiel form:', latex: t`1 + \mathrm{i} = \sqrt{2}\,\mathrm{e}^{\mathrm{i}\frac{\pi}{4}}` },
        { text: 'Opløft modulus, og gang argumentet med 10:', latex: t`(1 + \mathrm{i})^{10} = (\sqrt{2})^{10}\,\mathrm{e}^{\mathrm{i}\frac{10\pi}{4}} = 32\,\mathrm{e}^{\mathrm{i}\frac{5\pi}{2}}` },
        { text: t`Vinklen $\frac{5\pi}{2}$ er en hel omdrejning plus $\frac{\pi}{2}$:`, latex: t`(1 + \mathrm{i})^{10} = 32\,\mathrm{e}^{\mathrm{i}\frac{\pi}{2}} = 32\mathrm{i}` },
      ],
    },
    { type: 'exercise', generator: 'complex-polar', difficulty: 4, seed: 512 },
  ],
  practice: [
    { type: 'exercise', generator: 'complex-polar', difficulty: 3, seed: 44 },
    { type: 'exercise', generator: 'complex-polar', difficulty: 2, seed: 9070 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'complex-equations', text: t`Potensreglen kan bruges baglæns: Hvilke tal har $n$-te potensen $w$?` },
        { kind: 'lesson', id: 'ode-characteristic', text: t`$\mathrm{e}^{(\alpha + \beta\mathrm{i})x}$ er en svingning, hvis udsving vokser eller aftager eksponentielt.` },
        { kind: 'formula', id: 'euler-formula', text: 'Eulers formel i formelsamlingen.' },
      ],
    },
  ],
};
