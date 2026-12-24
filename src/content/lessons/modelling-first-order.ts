import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  cycle: [
    {
      type: 'text',
      body: t`En matematisk model er en forenklet beskrivelse, som man kan regne på. Regnearbejdet er kun en del af opgaven. Arbejdsgangen har fem trin, og ofte må man rundt i den mere end én gang.`,
    },
    {
      type: 'derivation',
      title: 'Fem trin',
      lines: [
        { latex: t`\text{1. Antagelser}`, note: 'Hvad tager du med, og hvad ser du bort fra? Giv størrelserne navne og enheder.' },
        { latex: t`\text{2. Ligning}`, note: 'Oversæt antagelserne til en ligning og en begyndelsesbetingelse.' },
        { latex: t`\text{3. Løsning}`, note: 'Løs ligningen eksakt eller numerisk.' },
        { latex: t`\text{4. Fortolkning}`, note: 'Svar på det oprindelige spørgsmål med ord og enhed.' },
        { latex: t`\text{5. Kontrol}`, note: 'Passer enheder, grænsetilfælde og målinger? Hvis ikke, så ret antagelserne.' },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Ord, der bliver til ligninger',
      body: t`"Hastigheden, hvormed $y$ ændrer sig" er $y'$. "Proportional med" er en konstant gange. "Ændring" er det, der kommer ind, minus det, der går ud.`,
    },
  ],
  cooling: [
    {
      type: 'text',
      body: t`En kop kaffe på $82\,°\mathrm{C}$ stilles i et rum på $22\,°\mathrm{C}$. **Antagelser:** Rummets temperatur er konstant, kaffen har samme temperatur overalt i koppen, og varmetabet er proportionalt med temperaturforskellen.`,
    },
    {
      type: 'definition',
      title: 'Newtons afkølingslov',
      body: t`Lad $T(t)$ være temperaturen til tiden $t$ og $T_r$ omgivelsernes temperatur. Med en konstant $k > 0$ er`,
      latex: t`T' = -k\,(T - T_r).`,
    },
    {
      type: 'predict',
      id: 'sign',
      question: t`Hvorfor er der et minustegn foran $k$?`,
      options: [
        { text: 'En genstand, der er varmere end rummet, skal blive koldere.', correct: true },
        { text: 'Fordi temperaturen kan være negativ.', correct: false, feedback: t`Fortegnet på $T$ er ligegyldigt. Det er forskellen til rummet, der tæller.` },
        { text: 'Fordi tiden går baglæns.', correct: false, feedback: t`Tiden vokser. Tænk over fortegnet på $T'$, når $T > T_r$.` },
      ],
      explanation: t`Når $T > T_r$, er parentesen positiv, og $T'$ skal være negativ. Er genstanden koldere end rummet, er parentesen negativ, så $T' > 0$, og genstanden varmes op. Én ligning dækker begge tilfælde.`,
    },
    {
      type: 'derivation',
      title: 'Løsningen',
      intro: t`Ligningen er lineær med konstante koefficienter: $T' + kT = kT_r$.`,
      lines: [
        { latex: t`T(t) = T_r + C\mathrm{e}^{-kt}`, note: t`Konstant løsning $T_r$ plus den homogene løsning.` },
        { latex: t`T(0) = T_r + C \quad\Rightarrow\quad C = T(0) - T_r`, note: 'Begyndelsesbetingelsen.' },
        { latex: t`T(t) = 22 + 60\,\mathrm{e}^{-kt}`, note: t`For kaffen er $T(0) - T_r = 82 - 22 = 60$.` },
      ],
    },
    { type: 'exercise', generator: 'first-order-model', difficulty: 1, seed: 42, title: 'Prøv selv' },
  ],
  calibration: [
    {
      type: 'text',
      body: t`Konstanten $k$ afhænger af koppen, mængden af kaffe og luftens bevægelse. Den er svær at beregne, men nem at måle: Én temperaturmåling er nok.`,
    },
    {
      type: 'example',
      title: 'Fra måling til forudsigelse',
      problem: t`Efter $10$ minutter er kaffen $62\,°\mathrm{C}$. Hvornår er den $40\,°\mathrm{C}$?`,
      steps: [
        { text: t`Brug målingen til at bestemme $k$:`, latex: t`22 + 60\,\mathrm{e}^{-10k} = 62 \quad\Leftrightarrow\quad \mathrm{e}^{-10k} = \frac{2}{3} \quad\Leftrightarrow\quad k = \frac{\ln 1{,}5}{10} \approx 0{,}0405` },
        { text: t`Løs ligningen $T(t) = 40$:`, latex: t`60\,\mathrm{e}^{-kt} = 18 \quad\Leftrightarrow\quad t = \frac{1}{k}\ln\frac{60}{18} \approx 29{,}7` },
        { text: t`Kaffen er $40\,°\mathrm{C}$ efter ca. $30$ minutter. Læg mærke til, at de første $20$ grader tog $10$ minutter, mens de næste $22$ grader tager næsten $20$.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Brug forskellen til rummet',
      wrong: t`\mathrm{e}^{-10k} = \frac{62}{82}`,
      right: t`\mathrm{e}^{-10k} = \frac{62 - 22}{82 - 22} = \frac{2}{3}`,
      explanation: t`Det er temperatur*forskellen*, der aftager eksponentielt. Kaffen ender på $22\,°\mathrm{C}$, ikke på $0$.`,
    },
    { type: 'exercise', generator: 'first-order-model', difficulty: 3, seed: 64 },
  ],
  tank: [
    {
      type: 'text',
      body: t`En tank indeholder $300$ liter rent vand. En saltopløsning med $4$ gram pr. liter løber ind med $6$ liter pr. minut, og blandingen løber ud med samme hastighed. Hvor meget salt $m(t)$, målt i gram, er der i tanken? **Antagelse:** Blandingen er hele tiden godt omrørt, så udløbet har samme koncentration som tanken.`,
    },
    {
      type: 'derivation',
      title: 'Ændring = ind − ud',
      lines: [
        { latex: t`\text{ind} = 4\,\tfrac{\mathrm{g}}{\mathrm{L}}\cdot 6\,\tfrac{\mathrm{L}}{\mathrm{min}} = 24\,\tfrac{\mathrm{g}}{\mathrm{min}}`, note: 'Koncentration gange strømning.' },
        { latex: t`\text{ud} = \frac{m}{300}\,\tfrac{\mathrm{g}}{\mathrm{L}}\cdot 6\,\tfrac{\mathrm{L}}{\mathrm{min}} = 0{,}02\,m\,\tfrac{\mathrm{g}}{\mathrm{min}}`, note: 'Koncentrationen i tanken er saltmængden divideret med volumenet.' },
        { latex: t`m' = 24 - 0{,}02\,m, \qquad m(0) = 0`, note: 'Differentialligning og begyndelsesbetingelse.' },
        { latex: t`m(t) = 1200\left(1 - \mathrm{e}^{-0{,}02t}\right)`, note: t`Den konstante løsning er $\frac{24}{0{,}02} = 1200$.` },
      ],
    },
    {
      type: 'text',
      body: t`Enhederne hjælper: Hvert led skal være gram pr. minut. Og ligevægten er rimelig, for $1200$ gram i $300$ liter er netop $4$ gram pr. liter, altså den koncentration, der løber ind.`,
    },
    { type: 'exercise', generator: 'first-order-model', difficulty: 2, seed: 9 },
  ],
  validation: [
    {
      type: 'text',
      body: t`En model er aldrig sand, men den kan være god nok til formålet. Tre spørgsmål afslører de fleste fejl.`,
    },
    {
      type: 'derivation',
      title: 'Hurtig kontrol',
      lines: [
        { latex: t`t = 0`, note: 'Giver løsningen den rigtige begyndelsesværdi?' },
        { latex: t`t \to \infty`, note: 'Nærmer den sig noget, der giver mening?' },
        { latex: t`\text{enheder}`, note: t`$kt$ skal være uden enhed. Er $t$ i minutter, er $k$ pr. minut.` },
      ],
    },
    {
      type: 'note',
      tone: 'warning',
      title: 'Modellens grænser',
      body: t`Den meget varme kaffe afgiver også varme ved fordampning, så i begyndelsen falder temperaturen hurtigere, end modellen siger. Derfor afhænger den målte $k$ af, *hvornår* du måler. Brug en model forsigtigt uden for det område, hvor den er kontrolleret.`,
    },
  ],
  practice: [
    { type: 'exercise', generator: 'first-order-model', difficulty: 3, seed: 201 },
    { type: 'exercise', generator: 'first-order-model', difficulty: 2, seed: 77 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'modelling-oscillation', text: 'En model af anden orden: en masse i en fjeder.' },
        { kind: 'lesson', id: 'euler-method', text: 'Afhænger rumtemperaturen eller strømningen af tiden på en indviklet måde, kan modellen løses numerisk.' },
        { kind: 'formula', id: 'newton-cooling', text: 'Afkølingsloven i formelsamlingen.' },
      ],
    },
  ],
};
