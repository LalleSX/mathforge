import type { LessonBody } from '@/types/content.ts';

const t = String.raw;

export const body: LessonBody = {
  radians: [
    {
      type: 'text',
      body: t`En hel omgang er $360°$, men det tal er en gammel aftale og har ikke noget med cirklen at gøre. Du kan i stedet måle en vinkel med cirklen selv: Hvor lang en bue skærer den ud?`,
    },
    {
      type: 'definition',
      title: 'Radianer',
      body: t`Tegn en cirkel med radius $1$ og centrum i vinklens toppunkt. Vinklens størrelse i **radianer** er længden af den bue, den skærer ud. Omkredsen er $2\pi$, så en hel omgang er $2\pi$ radianer, og en halv omgang er $\pi$.`,
      latex: t`180° = \pi, \qquad 1° = \frac{\pi}{180}, \qquad 1\,\mathrm{rad} = \frac{180°}{\pi} \approx 57{,}3°`,
    },
    {
      type: 'text',
      body: t`Fra grader til radianer ganger du med $\frac{\pi}{180}$, f.eks. $150° = \frac{150\pi}{180} = \frac{5\pi}{6}$. Den anden vej er det nemmest at erstatte $\pi$ med $180°$: $\frac{5\pi}{6} = \frac{5\cdot 180°}{6} = 150°$.`,
    },
    {
      type: 'predict',
      id: 'arc',
      question: t`En skive med radius $10\,\mathrm{cm}$ drejer en vinkel på $2$ radianer. Hvor langt flytter et punkt på kanten sig?`,
      options: [
        { text: t`Ca. $126\,\mathrm{cm}$`, spoken: 'Cirka hundrede og seksogtyve centimeter', correct: false, feedback: t`Det svarer til to hele *omgange*, $2\cdot 2\pi\cdot 10\,\mathrm{cm}$. Men én omgang er $2\pi \approx 6{,}28$ radianer, så $2$ radianer er knap en tredjedel af en omgang.` },
        { text: t`$20\,\mathrm{cm}$`, spoken: 'tyve centimeter', correct: true },
        { text: t`Ca. $0{,}35\,\mathrm{cm}$`, spoken: 'Cirka nul komma femogtredive centimeter', correct: false, feedback: t`Så er $2$ læst som grader og regnet om med $\frac{\pi}{180}$. $2$ radianer er ca. $115°$.` },
        { text: t`Det kan ikke afgøres, for en vinkel i radianer skal indeholde $\pi$.`, spoken: 'Det kan ikke afgøres, for en vinkel i radianer skal indeholde pi.', correct: false, feedback: t`En vinkel i radianer er et almindeligt tal. $\pi$ kommer kun ind, når vinklen er givet som en del af en omgang.` },
      ],
      explanation: t`På en cirkel med radius $1$ er buen $2$. Med radius $10\,\mathrm{cm}$ er alt $10$ gange så stort, så buen er $2\cdot 10\,\mathrm{cm} = 20\,\mathrm{cm}$.`,
    },
    {
      type: 'theorem',
      title: 'Buelængde og fart',
      body: t`Et punkt sidder i afstanden $r$ fra en akse. Drejer det vinklen $\theta$ i radianer, bevæger det sig stykket $s$ langs cirklen. Er **vinkelhastigheden** $\omega$ radianer pr. sekund, er farten langs cirklen $v$:`,
      latex: t`s = r\theta, \qquad v = r\omega`,
      proof: [
        { latex: t`s = r\cdot\theta`, note: t`Cirklen med radius $1$ forstørres $r$ gange. Det gør buen $\theta$ også.` },
        { latex: t`\frac{s}{t} = r\cdot\frac{\theta}{t} \quad\Leftrightarrow\quad v = r\omega`, note: t`Divider med tiden $t$, når farten er konstant.` },
      ],
    },
    {
      type: 'example',
      title: 'Spidsen af en vindmøllevinge',
      problem: t`Rotoren på en vindmølle drejer $12$ omgange i minuttet. Der er $70\,\mathrm{m}$ fra navet til vingespidsen. Hvor hurtigt bevæger spidsen sig?`,
      steps: [
        { text: 'Find antallet af omgange pr. sekund:', latex: t`\frac{12}{60} = 0{,}2` },
        { text: t`Hver omgang er $2\pi$ radianer:`, latex: t`\omega = 0{,}2\cdot 2\pi = 0{,}4\pi \approx 1{,}26\,\mathrm{rad/s}` },
        { text: 'Gang med radius:', latex: t`v = r\omega = 70\cdot 0{,}4\pi = 28\pi \approx 88\,\mathrm{m/s}` },
        { text: t`Det er over $300\,\mathrm{km/t}$, selv om rotoren ser langsom ud. Kontrol: Omkredsen er $2\pi\cdot 70\,\mathrm{m} \approx 440\,\mathrm{m}$. På et minut bliver det $12\cdot 440\,\mathrm{m} = 5280\,\mathrm{m}$, og $\frac{5280}{60} = 88$.` },
      ],
    },
    {
      type: 'note',
      tone: 'info',
      title: 'Hvor blev enheden af?',
      body: t`Vinklen $\theta = \frac{s}{r}$ er en længde divideret med en længde, så den har ingen enhed. Betegnelsen $\mathrm{rad}$ er kun en påmindelse. Derfor bliver meter gange $\mathrm{rad/s}$ til $\mathrm{m/s}$.`,
    },
    {
      type: 'text',
      body: t`Den vigtigste grund til at bruge radianer kommer i differentialregningen. Tegn en lille vinkel i cirklen med radius $1$. Buen $\theta$ er næsten lige så lang som den lodrette katete $\sin\theta$, så $\sin\theta \approx \theta$, og grafen for sinus begynder med hældningen $1$. Derfor er $(\sin x)' = \cos x$ uden nogen faktor foran. Målt i grader er hældningen kun $\frac{\pi}{180} \approx 0{,}0175$, og den faktor skulle med, hver gang du differentierer.`,
    },
    {
      type: 'mistake',
      title: 'Lommeregneren står i grader',
      wrong: t`\sin\tfrac{\pi}{6} \approx 0{,}0091`,
      right: t`\sin\tfrac{\pi}{6} = 0{,}5`,
      explanation: t`$\frac{\pi}{6}$ er ca. $0{,}52$, og en lommeregner i grader finder sinus til $0{,}52°$. Resultatet ligner et almindeligt tal, så fejlen er svær at få øje på. Omvendt giver $\sin 30$ i radianer $-0{,}99$, for $30$ radianer er næsten fem omgange. Test med $\sin\frac{\pi}{6}$, før du går i gang. Den skal give $0{,}5$.`,
    },
    { type: 'exercise', generator: 'angle-conversion', difficulty: 3, seed: 51, title: 'Prøv selv' },
  ],
  circle: [
    {
      type: 'text',
      body: t`I en retvinklet trekant er sinus den modstående katete divideret med hypotenusen. Den definition rækker kun til $90°$, men et hjul standser ikke efter en kvart omgang. Derfor flytter vi vinklen ind i et koordinatsystem, hvor den kan have en hvilken som helst størrelse og også være negativ.`,
    },
    {
      type: 'definition',
      title: 'Cosinus og sinus',
      body: t`**Enhedscirklen** har centrum i $(0, 0)$ og radius $1$. Start i $(1, 0)$, og gå stykket $\theta$ langs cirklen: mod uret, hvis $\theta$ er positiv, og med uret, hvis $\theta$ er negativ. **Cosinus** er førstekoordinaten til det punkt, du når, og **sinus** er andenkoordinaten.`,
      latex: t`P = (\cos\theta, \sin\theta)`,
    },
    {
      type: 'text',
      body: t`Mellem $0$ og $\frac{\pi}{2}$ passer det med trekanten, for så er radius en hypotenuse med længden $1$. Resten af vejen rundt er det koordinaterne, der gælder, også når de er negative.`,
    },
    {
      type: 'predict',
      id: 'past-the-top',
      question: t`Vinklen $\theta$ vokser fra $\frac{\pi}{2}$ til $\pi$. Hvad sker der med $\cos\theta$?`,
      options: [
        { text: t`Den vokser fra $0$ til $1$.`, spoken: 'Den vokser fra nul til en.', correct: false, feedback: t`Afstanden til andenaksen vokser, men punktet er kommet over på venstre side. Dér er førstekoordinaten negativ.` },
        { text: t`Den falder fra $0$ til $-1$.`, spoken: 'Den falder fra nul til minus en.', correct: true },
        { text: t`Den falder fra $1$ til $0$.`, spoken: 'Den falder fra en til nul.', correct: false, feedback: t`Det gør $\sin\theta$. Punktet synker fra toppen $(0, 1)$ ned mod $(-1, 0)$.` },
      ],
      explanation: t`Punktet går fra toppen $(0, 1)$ til $(-1, 0)$ yderst til venstre, så førstekoordinaten falder fra $0$ til $-1$. Prøv det i figuren herunder.`,
    },
    {
      type: 'widget',
      widget: 'unit-circle',
      theta: 2.1,
      caption: t`Træk punktet rundt på cirklen. Førstekoordinaten er cosinus, og andenkoordinaten er sinus. I hvilke kvadranter har de samme fortegn?`,
    },
    {
      type: 'text',
      body: t`Akserne deler planen i fire **kvadranter**, som nummereres mod uret med start øverst til højre. Cosinus er negativ til venstre for andenaksen, og sinus er negativ under førsteaksen:`,
    },
    {
      type: 'math',
      latex: t`\begin{array}{l|cccc} \text{kvadrant} & 1 & 2 & 3 & 4 \\ \hline \cos\theta & + & - & - & + \\ \sin\theta & + & + & - & - \end{array}`,
    },
    {
      type: 'theorem',
      title: 'Hele omgange og negative vinkler',
      body: t`For alle vinkler $\theta$ og alle hele tal $p$ gælder`,
      latex: t`\begin{aligned} \cos(\theta + 2\pi p) &= \cos\theta \\ \cos(-\theta) &= \cos\theta \end{aligned} \qquad \begin{aligned} \sin(\theta + 2\pi p) &= \sin\theta \\ \sin(-\theta) &= -\sin\theta \end{aligned}`,
    },
    {
      type: 'text',
      body: t`En hel omgang fører tilbage til det samme punkt. Vinklen $-\theta$ giver spejlbilledet i førsteaksen: Førstekoordinaten er den samme, og andenkoordinaten skifter fortegn.`,
    },
    {
      type: 'mistake',
      title: 'Minusset kan ikke flyttes ud af cosinus',
      wrong: t`\cos\left(-\tfrac{\pi}{3}\right) = -\cos\tfrac{\pi}{3}`,
      right: t`\cos\left(-\tfrac{\pi}{3}\right) = \cos\tfrac{\pi}{3}`,
      explanation: t`For sinus er det rigtigt at flytte minusset ud, og derfor er det nærliggende at gøre det samme her. Men punkterne med vinklerne $\frac{\pi}{3}$ og $-\frac{\pi}{3}$ ligger lige over hinanden til højre for andenaksen. De har den samme positive førstekoordinat.`,
    },
  ],
  exact: [
    {
      type: 'text',
      body: t`Lommeregneren siger $\cos\frac{\pi}{6} \approx 0{,}8660$. Skal du regne videre, er det eksakte $\frac{\sqrt{3}}{2}$ bedre, for det kan forkortes, og der er ingen afrundingsfejl at slæbe med. De eksakte værdier kræver kun to trekanter og lidt symmetri.`,
    },
    {
      type: 'predict',
      id: 'double-angle',
      question: t`Du ved, at $\sin\frac{\pi}{6} = \frac{1}{2}$. Hvad er $\sin\frac{\pi}{3}$?`,
      options: [
        { text: t`$\frac{1}{2}$`, spoken: 'en halv', correct: false, feedback: t`Det er *cosinus* til $\frac{\pi}{3}$. Punktet er nu tættere på andenaksen end på førsteaksen.` },
        { text: t`$\frac{\sqrt{2}}{2} \approx 0{,}71$`, spoken: 'kvadratroden af to divideret med to, cirka nul komma enoghalvfjerds', correct: false, feedback: t`Det er $\sin\frac{\pi}{4}$, hvor punktet ligger midt mellem akserne.` },
        { text: t`$\frac{\sqrt{3}}{2} \approx 0{,}87$`, spoken: 'kvadratroden af tre divideret med to, cirka nul komma syvogfirs', correct: true },
        { text: t`$1$`, spoken: 'en', correct: false, feedback: t`Vinklen er dobbelt så stor, men det er højden ikke. Sinus når først $1$ helt oppe ved $\frac{\pi}{2}$.` },
      ],
      explanation: t`Punktet stiger hurtigt i begyndelsen og langsomt op mod toppen. På de tre lige store buer fra $0$ til $\frac{\pi}{2}$ vokser højden med $0{,}50$, $0{,}37$ og $0{,}13$.`,
    },
    {
      type: 'derivation',
      title: 'To trekanter er nok',
      lines: [
        { latex: t`a^2 + a^2 = 1 \quad\Rightarrow\quad a = \frac{1}{\sqrt{2}} = \frac{\sqrt{2}}{2}`, note: t`$\frac{\pi}{4}$: Punktet ligger midt mellem akserne, så koordinaterne er ens. Kald dem $a$, og brug Pythagoras.` },
        { latex: t`\cos\frac{\pi}{3} = \frac{1}{2}`, note: t`$\frac{\pi}{3}$ er $60°$: $(0, 0)$, $(1, 0)$ og punktet på cirklen er hjørner i en ligesidet trekant med siden $1$. Punktet ligger lige over midten af grundlinjen.` },
        { latex: t`\sin\frac{\pi}{3} = \sqrt{1 - \frac{1}{4}} = \frac{\sqrt{3}}{2}`, note: 'Højden i trekanten fås med Pythagoras.' },
        { latex: t`\cos\frac{\pi}{6} = \frac{\sqrt{3}}{2}, \qquad \sin\frac{\pi}{6} = \frac{1}{2}`, note: t`$\frac{\pi}{6}$: Spejl punktet i linjen $y = x$. Så bytter koordinaterne plads.` },
      ],
    },
    {
      type: 'theorem',
      title: 'De eksakte værdier',
      body: t`Tabellen gælder i første kvadrant. Rækken for sinus kan huskes som $\frac{\sqrt{0}}{2}, \frac{\sqrt{1}}{2}, \frac{\sqrt{2}}{2}, \frac{\sqrt{3}}{2}, \frac{\sqrt{4}}{2}$, og cosinus er den samme række baglæns.`,
      latex: t`\def\arraystretch{1.6}\begin{array}{c|ccccc} \theta & 0 & \frac{\pi}{6} & \frac{\pi}{4} & \frac{\pi}{3} & \frac{\pi}{2} \\ \hline \sin\theta & 0 & \frac{1}{2} & \frac{\sqrt{2}}{2} & \frac{\sqrt{3}}{2} & 1 \\ \cos\theta & 1 & \frac{\sqrt{3}}{2} & \frac{\sqrt{2}}{2} & \frac{1}{2} & 0 \end{array}`,
    },
    {
      type: 'text',
      body: t`I de andre kvadranter går de samme størrelser igen, for cirklen er symmetrisk. Fremgangsmåden er altid den samme: Find kvadranten, find vinklen til førsteaksen, slå størrelsen op, og sæt fortegn.`,
    },
    {
      type: 'example',
      title: 'En vinkel i fjerde kvadrant',
      problem: t`Bestem $\cos\frac{5\pi}{3}$ og $\sin\frac{5\pi}{3}$ uden lommeregner.`,
      steps: [
        { text: t`$\frac{5\pi}{3}$ mangler $\frac{\pi}{3}$ i en hel omgang. Punktet ligger derfor i fjerde kvadrant, og vinklen til førsteaksen er $\frac{\pi}{3}$:`, latex: t`\frac{5\pi}{3} = 2\pi - \frac{\pi}{3}` },
        { text: t`Størrelserne er de samme som for $\frac{\pi}{3}$. Til højre for andenaksen er cosinus positiv, og under førsteaksen er sinus negativ:`, latex: t`\cos\frac{5\pi}{3} = \frac{1}{2}, \qquad \sin\frac{5\pi}{3} = -\frac{\sqrt{3}}{2}` },
      ],
    },
    {
      type: 'example',
      title: 'Fra komplekst tal til vinkel',
      problem: t`Skriv $1 + \mathrm{i}\sqrt{3}$ på formen $r\,\mathrm{e}^{\mathrm{i}\theta}$.`,
      steps: [
        { text: t`Tallet er punktet $(1, \sqrt{3})$. Afstanden til $0$ er`, latex: t`r = \sqrt{1^2 + (\sqrt{3})^2} = 2` },
        { text: t`Sæt $2$ uden for parentes, så der står et punkt på enhedscirklen:`, latex: t`1 + \mathrm{i}\sqrt{3} = 2\left(\frac{1}{2} + \mathrm{i}\,\frac{\sqrt{3}}{2}\right)` },
        { text: t`I tabellen er $\frac{\pi}{3}$ den vinkel, der har cosinus $\frac{1}{2}$ og sinus $\frac{\sqrt{3}}{2}$:`, latex: t`1 + \mathrm{i}\sqrt{3} = 2\left(\cos\frac{\pi}{3} + \mathrm{i}\sin\frac{\pi}{3}\right) = 2\,\mathrm{e}^{\mathrm{i}\pi/3}` },
        { text: t`Lommeregneren ville give $\theta \approx 1{,}0472$. Ud fra det tal kan du ikke se, at $(1 + \mathrm{i}\sqrt{3})^3 = 8\,\mathrm{e}^{\mathrm{i}\pi}$ er præcis $-8$.` },
      ],
    },
    { type: 'exercise', generator: 'trig-values', difficulty: 2, seed: 8, title: 'Prøv selv' },
  ],
  tangent: [
    {
      type: 'text',
      body: t`Et vejskilt med $10\,\%$ betyder, at vejen stiger $10\,\mathrm{m}$, hver gang du kommer $100\,\mathrm{m}$ frem *vandret*. Skiltet viser altså en hældning og ikke en vinkel. Tangens oversætter mellem de to.`,
    },
    {
      type: 'definition',
      title: 'Tangens',
      body: t`Lad $\cos\theta \neq 0$. **Tangens** til $\theta$ er hældningen af linjen gennem $(0, 0)$ og punktet $(\cos\theta, \sin\theta)$ på enhedscirklen.`,
      latex: t`\tan\theta = \frac{\sin\theta}{\cos\theta}`,
    },
    {
      type: 'text',
      body: t`Vejens vinkel opfylder $\tan\theta = 0{,}1$, og det giver $\theta \approx 5{,}7°$. Af tabellen får du $\tan\frac{\pi}{6} = \frac{1}{\sqrt{3}}$, $\tan\frac{\pi}{4} = 1$ og $\tan\frac{\pi}{3} = \sqrt{3}$. For $\theta = \frac{\pi}{2}$ er linjen lodret. Den har ingen hældning, og tangens er ikke defineret.`,
    },
    {
      type: 'text',
      body: t`Drejer du en halv omgang, ender punktet i den modsatte ende af den *samme* linje. Derfor er $\tan(\theta + \pi) = \tan\theta$, og perioden er $\pi$ i stedet for $2\pi$.`,
    },
    {
      type: 'text',
      body: t`Vejen tilbage fra hældning til vinkel hedder $\arctan$. Ud fra en hældning kan lommeregneren ikke vide, hvilken ende af linjen du mener. Den svarer altid med en vinkel i $]{-\frac{\pi}{2}}; \frac{\pi}{2}[$, altså til højre for andenaksen.`,
    },
    {
      type: 'predict',
      id: 'other-end',
      question: t`Tallet $-1 - \mathrm{i}$ er punktet $(-1, -1)$. Lommeregneren giver $\arctan\frac{-1}{-1} = \frac{\pi}{4}$. Hvad er vinklen til punktet, når den skal ligge i $]{-\pi}; \pi]$?`,
      options: [
        { text: t`$\frac{\pi}{4}$`, spoken: 'pi fjerdedele', correct: false, feedback: t`Den vinkel peger mod $(1, 1)$ i første kvadrant. De to minusser gik ud mod hinanden i brøken.` },
        { text: t`$-\frac{\pi}{4}$`, spoken: 'minus pi fjerdedele', correct: false, feedback: t`Den vinkel peger mod $(1, -1)$ i fjerde kvadrant.` },
        { text: t`$\frac{5\pi}{4}$`, spoken: 'fem pi fjerdedele', correct: false, feedback: t`Retningen er rigtig, men tallet er større end $\pi$. Træk en hel omgang fra.` },
        { text: t`$-\frac{3\pi}{4}$`, spoken: 'minus tre pi fjerdedele', correct: true },
      ],
      explanation: t`$(-1, -1)$ ligger i tredje kvadrant, i den modsatte ende af linjen i forhold til $\frac{\pi}{4}$. Træk derfor en halv omgang fra: $\frac{\pi}{4} - \pi = -\frac{3\pi}{4}$.`,
    },
    {
      type: 'theorem',
      title: 'Vinklen til et punkt',
      body: t`Et punkt $(a, b)$ med $a \neq 0$ har vinklen $\theta$ nedenfor. Vælg $+\pi$ eller $-\pi$, så $\theta$ havner i det interval, du skal bruge. Er $a = 0$, ligger punktet på andenaksen. Så er vinklen $\frac{\pi}{2}$ for $b > 0$ og $-\frac{\pi}{2}$ for $b < 0$.`,
      latex: t`\theta = \begin{cases} \arctan\dfrac{b}{a}, & a > 0 \\[8pt] \arctan\dfrac{b}{a} \pm \pi, & a < 0 \end{cases}`,
    },
    {
      type: 'example',
      title: 'Retningen af en kraft',
      problem: t`En kraft har komposanterne $F_x = -30\,\mathrm{N}$ og $F_y = 40\,\mathrm{N}$. Bestem dens størrelse og dens vinkel med førsteaksen.`,
      steps: [
        { text: 'Størrelsen fås med Pythagoras:', latex: t`F = \sqrt{(-30)^2 + 40^2}\,\mathrm{N} = 50\,\mathrm{N}` },
        { text: 'Lommeregneren giver', latex: t`\arctan\frac{40}{-30} \approx -53{,}1°` },
        { text: t`Den vinkel peger ned til højre, men $(-30, 40)$ ligger i anden kvadrant. Læg en halv omgang til:`, latex: t`\theta \approx -53{,}1° + 180° = 126{,}9° \approx 2{,}21\,\mathrm{rad}` },
      ],
    },
    {
      type: 'note',
      tone: 'tip',
      title: 'Når du programmerer',
      body: t`De fleste programmeringssprog har funktionen atan2(y, x). Den får de to koordinater hver for sig og finder derfor selv den rigtige kvadrant. Læg mærke til, at $y$ står først. I regneark er rækkefølgen omvendt.`,
    },
    { type: 'exercise', generator: 'trig-values', difficulty: 2, seed: 29 },
  ],
  identities: [
    {
      type: 'text',
      body: t`Cosinus og sinus er de to koordinater til *samme* punkt på cirklen. Derfor kan de ikke variere frit: Er den ene tæt på $1$ eller $-1$, må den anden være tæt på $0$.`,
    },
    {
      type: 'theorem',
      title: 'Grundrelationen',
      body: t`For alle vinkler $\theta$ gælder`,
      latex: t`\cos^2\theta + \sin^2\theta = 1.`,
      proof: [
        { latex: t`x^2 + y^2 = 1`, note: t`Pythagoras: Et punkt $(x, y)$ på enhedscirklen har afstanden $1$ til $(0, 0)$.` },
        { latex: t`\cos^2\theta + \sin^2\theta = 1`, note: t`Koordinaterne er $x = \cos\theta$ og $y = \sin\theta$.` },
      ],
    },
    {
      type: 'text',
      body: t`$\cos^2\theta$ betyder $(\cos\theta)^2$. Kender du den ene af de to værdier, giver relationen *størrelsen* af den anden. Fortegnet må du hente et andet sted, nemlig i kvadranten.`,
    },
    {
      type: 'example',
      title: 'Fra cosinus til sinus og tangens',
      problem: t`Det oplyses, at $\cos\theta = -\frac{5}{13}$ og $\pi < \theta < \frac{3\pi}{2}$. Bestem $\sin\theta$ og $\tan\theta$.`,
      steps: [
        { text: 'Grundrelationen giver kvadratet på sinus:', latex: t`\sin^2\theta = 1 - \frac{25}{169} = \frac{144}{169}` },
        { text: 'Vinklen ligger i tredje kvadrant, hvor sinus er negativ:', latex: t`\sin\theta = -\frac{12}{13}` },
        { text: t`Tangens er forholdet mellem de to. Nævneren $13$ går ud:`, latex: t`\tan\theta = \frac{\sin\theta}{\cos\theta} = \frac{-12}{-5} = \frac{12}{5}` },
        { text: t`Kontrol: Linjen gennem $(0, 0)$ og et punkt i tredje kvadrant går opad, så tangens skal være positiv.` },
      ],
    },
    {
      type: 'mistake',
      title: 'Kvadratroden kender ikke fortegnet',
      wrong: t`\sin\theta = \sqrt{1 - \cos^2\theta}`,
      right: t`\sin\theta = \pm\sqrt{1 - \cos^2\theta}`,
      explanation: t`Formlen uden $\pm$ ser ud til at følge direkte af grundrelationen, men en kvadratrod er aldrig negativ. Når cosinus ligger mellem $-1$ og $1$, er der to mulige punkter på cirklen, ét over og ét under førsteaksen. Kvadranten afgør, hvilket af dem du har.`,
    },
    {
      type: 'theorem',
      title: 'Symmetrier i cirklen',
      body: t`For alle vinkler $\theta$ gælder`,
      latex: t`\begin{aligned} \sin(\pi - \theta) &= \sin\theta \\ \sin\left(\theta + \tfrac{\pi}{2}\right) &= \cos\theta \end{aligned} \quad \begin{aligned} \cos(\pi - \theta) &= -\cos\theta \\ \cos\left(\theta + \tfrac{\pi}{2}\right) &= -\sin\theta \end{aligned}`,
      proof: [
        { latex: t`(x, y) \to (-x, y)`, note: t`$\pi - \theta$ er spejlingen i andenaksen: Punktet ligger lige så højt, men på den anden side.` },
        { latex: t`(x, y) \to (-y, x)`, note: t`$\theta + \frac{\pi}{2}$ er en kvart omgang mere. Det vandrette stykke $x$ bliver lodret, og det lodrette stykke $y$ kommer til at pege mod venstre.` },
      ],
    },
    {
      type: 'text',
      body: t`Lær ikke formlerne udenad. Tegn en vinkel i første kvadrant, og se, hvor punktet havner. Den første linje giver den anden løsning til en ligning som $\sin x = \frac{1}{2}$. Den anden linje siger, at cosinus altid er en kvart omgang foran sinus. De to funktioner beskriver derfor den samme slags svingning.`,
    },
    { type: 'exercise', generator: 'trig-values', difficulty: 3, seed: 6 },
  ],
  practice: [
    { type: 'exercise', generator: 'angle-conversion', difficulty: 2, seed: 14 },
    { type: 'exercise', generator: 'trig-values', difficulty: 2, seed: 1 },
    { type: 'exercise', generator: 'trig-values', difficulty: 3, seed: 9 },
  ],
  connections: [
    {
      type: 'connections',
      items: [
        { kind: 'lesson', id: 'trigonometric-graphs', text: 'Når punktet løber rundt med konstant fart, bliver dets højde til en svingning.' },
        { kind: 'lesson', id: 'complex-polar', text: 'Polær form er et punkt på enhedscirklen ganget med en længde. Dér skal du bruge både de eksakte værdier og kvadranten.' },
        { kind: 'lesson', id: 'differentiation-rules', text: t`$(\sin x)' = \cos x$ gælder kun, når $x$ er i radianer.` },
        { kind: 'formula', id: 'exact-trig-values', text: 'Den samme tabel med tangens, når du skal slå en værdi op.' },
        { kind: 'lesson', id: 'composite-inverse', text: t`$\arcsin$, $\arccos$ og $\arctan$ er omvendte funktioner på et begrænset interval. Derfor giver de kun én vinkel.` },
      ],
    },
  ],
};
