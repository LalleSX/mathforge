import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  forces: [
    {
      type: 'text',
      body: t`Et lod med massen $m$ hænger i en fjeder. Lad $y(t)$ være udsvinget fra ligevægtsstillingen. **Antagelser:** Fjederkraften er proportional med udsvinget og rettet tilbage mod ligevægten. Dæmpningen er proportional med farten og rettet mod bevægelsen.`,
    },
    {
      type: 'derivation',
      title: 'Fra Newtons anden lov til differentialligning',
      lines: [
        { latex: t`F_{\text{fjeder}} = -ky, \qquad F_{\text{dæmp}} = -cy'`, note: t`$k$ er fjederkonstanten i $\mathrm{N/m}$, og $c$ er dæmpningskonstanten i $\mathrm{kg/s}$.` },
        { latex: t`my'' = -ky - cy'`, note: 'Masse gange acceleration er den samlede kraft.' },
        { latex: t`my'' + cy' + ky = 0`, note: 'Saml leddene på venstre side.' },
      ],
    },
    {
      type: 'text',
      body: t`Tyngdekraften mangler ikke. Den strækker fjederen til en ny ligevægt, og når $y$ måles derfra, går de to kræfter ud mod hinanden. Startposition $y(0)$ og startfart $y'(0)$ er begyndelsesbetingelserne.`,
    },
  ],
  undamped: [
    {
      type: 'text',
      body: t`Uden dæmpning er $c = 0$. Divider med $m$, og kald $\frac{k}{m}$ for $\omega_0^2$. Karakterligningen $\lambda^2 + \omega_0^2 = 0$ har de rent imaginære rødder $\pm\omega_0\mathrm{i}$.`,
    },
    {
      type: 'theorem',
      title: 'Udæmpet svingning',
      body: t`Løsningerne til $my'' + ky = 0$ er svingninger med **vinkelfrekvensen** $\omega_0$ og **svingningstiden** $T$:`,
      latex: t`y = C_1\cos(\omega_0t) + C_2\sin(\omega_0t), \qquad \omega_0 = \sqrt{\frac{k}{m}}, \qquad T = \frac{2\pi}{\omega_0}`,
    },
    {
      type: 'predict',
      id: 'mass',
      question: t`Massen gøres fire gange så stor. Hvad sker der med svingningstiden?`,
      options: [
        { text: 'Den bliver dobbelt så lang.', correct: true },
        { text: 'Den bliver fire gange så lang.', correct: false, feedback: t`$T$ er proportional med kvadratroden af $m$.` },
        { text: 'Den bliver halvt så lang.', correct: false, feedback: t`En tungere masse er sværere at accelerere, så svingningen bliver langsommere.` },
        { text: 'Den ændrer sig ikke.', correct: false, feedback: t`For et *pendul* er svingningstiden uafhængig af massen, men ikke for en fjeder.` },
      ],
      explanation: t`$T = 2\pi\sqrt{\frac{m}{k}}$, og $\sqrt{4} = 2$. Læg mærke til, at udsvingets størrelse slet ikke indgår i formlen.`,
    },
    { type: 'exercise', generator: 'oscillator-model', difficulty: 1, seed: 3, title: 'Prøv selv' },
  ],
  damped: [
    {
      type: 'text',
      body: t`Med dæmpning er karakterligningen $m\lambda^2 + c\lambda + k = 0$ med diskriminanten $D = c^2 - 4mk$. Fortegnet på $D$ deler systemerne i tre typer.`,
    },
    {
      type: 'widget',
      widget: 'oscillator',
      b: 1,
      c: 4,
      y0: 2,
      v0: 0,
      caption: t`Her er $m = 1$, så $b$ er dæmpningen og $c$ er fjederkonstanten. Tryk på **Kritisk dæmpning**, og sammenlign med lidt mindre og meget større $b$.`,
    },
    {
      type: 'derivation',
      title: 'Tre slags dæmpning',
      lines: [
        { latex: t`c^2 < 4mk`, note: '**Underdæmpet:** Komplekse rødder. Systemet svinger, og udsvinget aftager eksponentielt.' },
        { latex: t`c^2 = 4mk`, note: '**Kritisk dæmpet:** Dobbeltrod. Den mindste dæmpning uden svingninger.' },
        { latex: t`c^2 > 4mk`, note: '**Overdæmpet:** To reelle rødder. Ingen svingninger, men en langsom tilbagevenden.' },
      ],
    },
  ],
  design: [
    {
      type: 'example',
      title: 'En støddæmper',
      problem: t`Et system har $m = 2\,\mathrm{kg}$ og $k = 50\,\mathrm{N/m}$. Undersøg dæmpningerne $c = 4$, $c = 20$ og $c = 40$ (i $\mathrm{kg/s}$).`,
      steps: [
        { text: t`Grænsen for svingninger er $c = 2\sqrt{mk}$:`, latex: t`c = 2\sqrt{2\cdot 50} = 20` },
        { text: t`$c = 4$ er underdæmpet. Rødderne er`, latex: t`2\lambda^2 + 4\lambda + 50 = 0 \quad\Leftrightarrow\quad \lambda = -1 \pm \sqrt{24}\,\mathrm{i} \approx -1 \pm 4{,}90\,\mathrm{i}` },
        { text: t`$c = 20$ er kritisk dæmpet. Dobbeltroden er`, latex: t`\lambda = -\frac{20}{2\cdot 2} = -5` },
        { text: t`$c = 40$ er overdæmpet. Rødderne er`, latex: t`2\lambda^2 + 40\lambda + 50 = 0 \quad\Leftrightarrow\quad \lambda = -10 \pm \sqrt{75} \approx \begin{cases} -1{,}34 \\ -18{,}66 \end{cases}` },
        { text: t`Leddet med den rod, der er tættest på $0$, dør langsomst ud. For $c = 40$ er det $\mathrm{e}^{-1{,}34t}$, som er meget langsommere end $\mathrm{e}^{-5t}$. Mere dæmpning er altså ikke altid bedre.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Valget afhænger af formålet',
      body: t`En dørpumpe skal lukke hurtigt uden at smække og ligger tæt på kritisk dæmpning. En guitarstreng skal have så lidt dæmpning som muligt.`,
    },
    { type: 'exercise', generator: 'oscillator-model', difficulty: 2, seed: 14 },
  ],
  pendulum: [
    {
      type: 'text',
      body: t`Et lod i en snor af længden $L$ svinger frem og tilbage. Lad $\theta(t)$ være vinklen fra lodret, målt i radianer. Tyngdekraftens komponent langs cirkelbuen er $-mg\sin\theta$, og accelerationen langs buen er $L\theta''$. Massen går ud, og vi får`,
    },
    { type: 'math', latex: t`\theta'' + \frac{g}{L}\sin\theta = 0.` },
    {
      type: 'text',
      body: t`Ligningen er ikke lineær, fordi $\theta$ står inde i en sinus. Karakterligningen kan derfor ikke bruges, og løsningen kan ikke skrives med de sædvanlige funktioner. Men for små vinkler kan $\sin\theta$ erstattes af sit Taylorpolynomium af første orden.`,
    },
    {
      type: 'derivation',
      title: 'Små udsving',
      lines: [
        { latex: t`\sin\theta \approx \theta`, note: t`Lineær approksimation i $0$. Fejlen er højst $\frac{|\theta|^3}{6}$.` },
        { latex: t`\theta'' + \frac{g}{L}\,\theta = 0`, note: 'Nu er ligningen lineær og af samme type som den udæmpede fjeder.' },
        { latex: t`\omega_0 = \sqrt{\frac{g}{L}}, \qquad T = 2\pi\sqrt{\frac{L}{g}}`, note: 'Svingningstiden afhænger hverken af massen eller af udsvinget.' },
      ],
    },
    {
      type: 'example',
      title: 'Hvor god er tilnærmelsen?',
      problem: t`Et pendul med $L = 1\,\mathrm{m}$ slippes fra $\theta = 0{,}2$, som er ca. $11°$. Bestem svingningstiden, og vurdér fejlen i $\sin\theta \approx \theta$. Brug $g = 9{,}82\,\mathrm{m/s^2}$.`,
      steps: [
        { text: 'Svingningstiden i den lineære model:', latex: t`T = 2\pi\sqrt{\frac{1}{9{,}82}} \approx 2{,}01\,\mathrm{s}` },
        { text: 'Fejlen er størst ved det største udsving:', latex: t`|\sin 0{,}2 - 0{,}2| \le \frac{0{,}2^3}{6} \approx 0{,}0013` },
        { text: t`Det er under $1\,\%$ af $\sin 0{,}2 \approx 0{,}199$, så modellen er god her. Ved $\theta = 1$ (ca. $57°$) er grænsen $\frac{1}{6} \approx 0{,}17$. Så skal den oprindelige ligning løses numerisk.` },
      ],
    },
  ],
  practice: [
    { type: 'exercise', generator: 'oscillator-model', difficulty: 1, seed: 250 },
    { type: 'exercise', generator: 'ode-second-order', difficulty: 3, seed: 602 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'ode-characteristic', text: 'De tre tilfælde i karakterligningen er de tre slags dæmpning.' },
        { kind: 'lesson', id: 'linearisation', text: 'Tilnærmelsen for små udsving er en lineær approksimation.' },
        { kind: 'lesson', id: 'ode-inhomogeneous', text: 'En ydre kraft i takt med systemets egen svingning giver resonans.' },
        { kind: 'formula', id: 'oscillator', text: 'Svingningstid og kritisk dæmpning i formelsamlingen.' },
      ],
    },
  ],
};
