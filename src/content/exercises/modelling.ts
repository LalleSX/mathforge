import { add, div, exp, ln, mul, num, PI, pow, sqrt, sym } from '@/engine/expressions/expr.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, ExerciseInstance, RichText } from '@/engine/generation/types.ts';
import { buildAnswers, explanations, L } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;
const T = sym('t');
const DECIMALS = 2;

export const MODEL_MISTAKES: Readonly<Record<string, RichText>> = {
  growthSign: t`Med dette fortegn vokser afvigelsen fra ligevægten i stedet for at aftage. Eksponenten skal være negativ.`,
  roomForgotten: t`Det er forskellen til omgivelserne, der aftager eksponentielt, ikke selve temperaturen. Løsningen skal nærme sig rumtemperaturen.`,
  initialForgotten: t`Konstanten foran eksponentialfunktionen er $T(0) - T_r$, ikke $T(0)$. Tjek, at din løsning giver den rigtige værdi for $t = 0$.`,
  concentrationOnly: t`Ligevægten er en saltmængde: koncentrationen gange volumenet.`,
  rateUndivided: t`Udstrømningen fjerner andelen $\frac{r}{V}$ af saltet pr. minut, ikke $r$.`,
  ratioInverted: t`Brøken i logaritmen er vendt om. Tiden skal være positiv.`,
  temperatureRatio: t`Brug forskellene til rumtemperaturen i brøken, ikke temperaturerne selv.`,
  frequencyNotPeriod: t`Det er vinkelfrekvensen $\omega_0$. Svingningstiden er $\frac{2\pi}{\omega_0}$.`,
  massStiffnessSwap: t`Masse og fjederkonstant er byttet om: $\omega_0 = \sqrt{\frac{k}{m}}$. En stivere fjeder svinger hurtigere.`,
  dampingNoFactor: t`Kritisk dæmpning svarer til, at diskriminanten $c^2 - 4mk$ er $0$.`,
};

const OBJECTS = [
  { name: 'En kop te', verb: 'stilles', hot: [80, 85, 90, 95], room: [18, 20, 22] },
  { name: 'Et nybagt brød', verb: 'lægges', hot: [95, 98], room: [18, 20, 23] },
  { name: 'En metalplade', verb: 'lægges', hot: [120, 150, 180, 200], room: [15, 20, 25] },
  { name: 'En flaske vand fra køleskabet', verb: 'stilles', hot: [4, 5, 6], room: [20, 22, 25] },
] as const;

export const firstOrderModelGenerator: ExerciseGenerator = {
  ...exerciseType('first-order-model'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    return difficulty === 1 ? cooling(rng, seed) : difficulty === 2 ? tank(rng, seed) : question(rng, seed);
  },
};

const decay = (k: Expr, sign = -1): Expr => exp(simplify(mul(num(sign), k, T)));

function cooling(rng: Rng, seed: number): ExerciseInstance {
  const o = rng.pick(OBJECTS);
  const [start, room] = [rng.pick(o.hot), rng.pick(o.room)];
  const k = num(1, rng.pick([5, 8, 10, 12, 20, 25]));
  const solution = (amplitude: number, sign = -1): Expr => add(num(room), mul(num(amplitude), decay(k, sign)));
  const answers = buildAnswers(
    [{ kind: 'expression', variable: 't', label: 'T(t) =', name: 'Temperaturen T(t)', expected: solution(start - room) }],
    [
      { id: 'growthSign', expr: solution(start - room, 1) },
      { id: 'roomForgotten', expr: mul(num(start), decay(k)) },
      { id: 'initialForgotten', expr: solution(start) },
    ],
  );
  return {
    key: { generator: 'first-order-model', difficulty: 1, seed },
    prompt: t`${o.name} har temperaturen $${start}\,°\mathrm{C}$ og ${o.verb} i et rum, hvor der er $${room}\,°\mathrm{C}$. Temperaturen $T(t)$ ændrer sig med en hastighed, der er proportional med forskellen til rumtemperaturen. Proportionalitetskonstanten er $${L(k)}$ pr. minut. Bestem $T(t)$, når $t$ er tiden i minutter.`,
    answers,
    hints: [
      t`Oversæt teksten: $T' = -k\,(T - T_r)$ med $k = ${L(k)}$ og $T_r = ${room}$.`,
      t`Forskellen $T - ${room}$ aftager eksponentielt: $T(t) = ${room} + C\,${L(decay(k))}$.`,
      t`Begyndelsesværdien $T(0) = ${start}$ giver $C$.`,
    ],
    solution: [
      { title: 'Opstil modellen', latex: t`T' = -${L(k)}\,(T - ${room}), \qquad T(0) = ${start}` },
      { title: 'Løs differentialligningen', latex: t`T(t) = ${room} + C\,${L(decay(k))}` },
      { title: 'Indsæt begyndelsesværdien', latex: t`${room} + C = ${start} \quad\Leftrightarrow\quad C = ${start - room}` },
      { title: 'Løsning og rimelighedstjek', text: t`$T(0) = ${start}$, og $T(t) \to ${room}$ for $t \to \infty$, som forventet.`, latex: `T(t) = ${L(solution(start - room))}` },
    ],
    skills: ['model.setup'],
    mistakeExplanations: explanations(answers, MODEL_MISTAKES),
  };
}

function tank(rng: Rng, seed: number): ExerciseInstance {
  const volume = rng.pick([100, 200, 400, 500]);
  const flow = rng.pick([5, 10, 20]);
  const concentration = rng.pick([0, 2, 3, 5]);
  const limit = concentration * volume;
  const start = rng.pick([0, 200, 300, 600, 900].filter((v) => v !== limit));
  const k = simplify(num(flow, volume));
  const solution = (level: number, amplitude: number, rate: Expr, sign = -1): Expr => simplify(add(num(level), mul(num(amplitude), decay(rate, sign))));
  const expected = solution(limit, start - limit, k);
  const answers = buildAnswers(
    [{ kind: 'expression', variable: 't', label: 'm(t) =', name: 'Saltmængden m(t)', expected }],
    [
      { id: 'growthSign', expr: solution(limit, start - limit, k, 1) },
      { id: 'concentrationOnly', expr: solution(concentration, start - concentration, k) },
      { id: 'rateUndivided', expr: solution(limit, start - limit, num(flow)) },
    ],
  );
  const inflow = concentration * flow;
  return {
    key: { generator: 'first-order-model', difficulty: 2, seed },
    prompt: t`En tank indeholder $${volume}$ liter vand med $${start}$ gram opløst salt. ${concentration === 0 ? t`Rent vand løber ind med $${flow}$ liter pr. minut` : t`En saltopløsning med $${concentration}$ gram pr. liter løber ind med $${flow}$ liter pr. minut`}, og den godt omrørte blanding løber ud med samme hastighed. Bestem saltmængden $m(t)$ i gram, når $t$ er tiden i minutter.`,
    answers,
    hints: [
      t`Ændringen pr. minut er det, der løber ind, minus det, der løber ud.`,
      t`Ind løber $${concentration}\cdot ${flow} = ${inflow}$ gram pr. minut. Koncentrationen i tanken er $\frac{m}{${volume}}$, så ud løber $\frac{m}{${volume}}\cdot ${flow} = ${L(k)}\,m$.`,
      t`Ligevægten, hvor $m' = 0$, er $m = ${limit}$ gram.`,
    ],
    solution: [
      { title: 'Opstil modellen', text: 'Ændring = ind − ud.', latex: t`m' = ${inflow} - ${L(k)}\,m, \qquad m(0) = ${start}` },
      { title: 'Find ligevægten', latex: t`m' = 0 \quad\Leftrightarrow\quad m = ${limit}` },
      { title: 'Den fuldstændige løsning', latex: t`m(t) = ${limit === 0 ? '' : `${limit} + `}C\,${L(decay(k))}` },
      { title: 'Indsæt begyndelsesværdien', latex: t`${limit === 0 ? '' : `${limit} + `}C = ${start} \quad\Leftrightarrow\quad C = ${start - limit}` },
      { title: 'Løsning og rimelighedstjek', text: t`Saltmængden nærmer sig $${limit}$ gram. Det svarer til den indstrømmende koncentration i hele tanken.`, latex: `m(t) = ${L(expected)}` },
    ],
    skills: ['model.setup'],
    mistakeExplanations: explanations(answers, MODEL_MISTAKES),
  };
}

function question(rng: Rng, seed: number): ExerciseInstance {
  const key = { generator: 'first-order-model', difficulty: 3, seed } as const;
  const room = rng.pick([18, 20, 22]);
  // Integer differences D₀ > D₁ to the room temperature.
  const d1 = rng.pick([10, 15, 20, 25, 30]);
  const d0 = rng.pick([60, 65, 70, 75]);
  const [start, end] = [room + d0, room + d1];
  const logRatio = ln(simplify(num(d0, d1)));
  if (rng.chance(0.5)) {
    const k = num(1, rng.pick([10, 15, 20, 25]));
    const time = (log: Expr): Expr => simplify(div(log, k));
    const answers = buildAnswers(
      [{ kind: 'number', label: 't =', name: 'Tidspunktet i minutter', expected: time(logRatio), decimals: DECIMALS }],
      [
        { id: 'ratioInverted', expr: time(ln(simplify(num(d1, d0)))) },
        { id: 'temperatureRatio', expr: time(ln(simplify(num(start, end)))) },
      ],
    );
    return {
      key,
      prompt: t`Temperaturen i en kop kaffe er $T(t) = ${room} + ${d0}\,${L(decay(k))}$, målt i $°\mathrm{C}$ efter $t$ minutter. Hvornår er kaffen $${end}\,°\mathrm{C}$? Skriv tiden i minutter, eksakt eller med mindst ${DECIMALS} decimaler.`,
      answers,
      hints: [t`Løs ligningen $${room} + ${d0}\,${L(decay(k))} = ${end}$.`, t`Isolér eksponentialfunktionen: $${L(decay(k))} = ${L(simplify(num(d1, d0)))}$.`, 'Tag den naturlige logaritme på begge sider.'],
      solution: [
        { title: 'Isolér eksponentialfunktionen', latex: t`${room} + ${d0}\,${L(decay(k))} = ${end} \quad\Leftrightarrow\quad ${L(decay(k))} = ${L(simplify(num(d1, d0)))}` },
        { title: 'Tag logaritmen', latex: t`-${L(k)}\,t = \ln\left(${L(simplify(num(d1, d0)))}\right) \quad\Leftrightarrow\quad t = ${L(time(logRatio))}` },
        { title: 'Fortolk', text: t`Kaffen er $${end}\,°\mathrm{C}$ efter ca. $${decimal(Math.log(d0 / d1) / value(k), 1)}$ minutter.` },
      ],
      skills: ['model.interpret'],
      mistakeExplanations: explanations(answers, MODEL_MISTAKES),
    };
  }
  const minutes = rng.pick([5, 10, 15, 20]);
  const constant = (log: Expr): Expr => simplify(div(log, num(minutes)));
  const answers = buildAnswers(
    [{ kind: 'number', label: 'k =', name: 'Konstanten k', expected: constant(logRatio), decimals: 4 }],
    [
      { id: 'ratioInverted', expr: constant(ln(simplify(num(d1, d0)))) },
      { id: 'temperatureRatio', expr: constant(ln(simplify(num(start, end)))) },
    ],
  );
  return {
    key,
    prompt: t`En genstand på $${start}\,°\mathrm{C}$ afkøles i et rum på $${room}\,°\mathrm{C}$ efter modellen $T' = -k\,(T - ${room})$. Efter $${minutes}$ minutter måles temperaturen til $${end}\,°\mathrm{C}$. Bestem $k$ (pr. minut), eksakt eller med mindst 4 decimaler.`,
    answers,
    hints: [t`Løsningen er $T(t) = ${room} + ${d0}\,\mathrm{e}^{-kt}$.`, t`Målingen giver ligningen $${room} + ${d0}\,\mathrm{e}^{-${minutes}k} = ${end}$.`, t`Isolér eksponentialfunktionen: $\mathrm{e}^{-${minutes}k} = ${L(simplify(num(d1, d0)))}$.`],
    solution: [
      { title: 'Løs modellen med ukendt $k$', latex: t`T(t) = ${room} + ${d0}\,\mathrm{e}^{-kt}` },
      { title: 'Indsæt målingen', latex: t`${room} + ${d0}\,\mathrm{e}^{-${minutes}k} = ${end} \quad\Leftrightarrow\quad \mathrm{e}^{-${minutes}k} = ${L(simplify(num(d1, d0)))}` },
      { title: 'Tag logaritmen', latex: t`k = ${L(constant(logRatio))} \approx ${decimal(Math.log(d0 / d1) / minutes, 4)}` },
    ],
    skills: ['model.interpret'],
    mistakeExplanations: explanations(answers, MODEL_MISTAKES),
  };
}

const value = (e: Expr): number => (e.kind === 'num' ? Number(e.value.n) / Number(e.value.d) : NaN);
const decimal = (x: number, digits: number): string => x.toFixed(digits).replace('.', '{,}');

export const oscillatorModelGenerator: ExerciseGenerator = {
  ...exerciseType('oscillator-model'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'oscillator-model', difficulty, seed };
    const m = rng.pick([1, 2, 3, 4, 5]);
    if (difficulty === 1) {
      const k = m * rng.pick([2, 3, 4, 5, 9, 16, 25]);
      const omega = simplify(sqrt(num(k, m)));
      const period = simplify(mul(num(2), PI, pow(omega, num(-1))));
      const answers = [
        ...buildAnswers(
          [{ kind: 'number', exact: true, label: t`\omega_0 =`, name: 'Vinkelfrekvensen', expected: omega }],
          k === m ? [] : [{ id: 'massStiffnessSwap', expr: simplify(sqrt(num(m, k))) }],
        ),
        ...buildAnswers(
          [{ kind: 'number', exact: true, label: 'T =', name: 'Svingningstiden', expected: period }],
          [
            { id: 'frequencyNotPeriod', expr: omega },
            { id: 'massStiffnessSwap', expr: simplify(mul(num(2), PI, omega)) },
          ],
        ),
      ];
      return {
        key,
        prompt: t`Et lod på $${m}\,\mathrm{kg}$ hænger i en fjeder med fjederkonstanten $${k}\,\mathrm{N/m}$. Se bort fra dæmpning. Udsvinget opfylder ligningen nedenfor. Bestem vinkelfrekvensen $\omega_0$ i $\mathrm{s}^{-1}$ og svingningstiden $T$ i sekunder eksakt.`,
        given: t`${m === 1 ? '' : m}y'' + ${k}y = 0`,
        answers,
        hints: [t`Divider med massen, så ligningen får formen $y'' + \omega_0^2\,y = 0$.`, t`$\omega_0^2 = \frac{k}{m} = ${k / m}$.`, t`En hel svingning svarer til, at $\omega_0 t$ vokser med $2\pi$.`],
        solution: [
          { title: 'Skriv ligningen på standardform', latex: t`y'' + ${k / m}\,y = 0` },
          { title: 'Aflæs vinkelfrekvensen', latex: t`\omega_0 = \sqrt{\frac{k}{m}} = ${L(omega)}` },
          { title: 'Beregn svingningstiden', latex: t`T = \frac{2\pi}{\omega_0} = ${L(period)} \approx ${decimal((2 * Math.PI) / Math.sqrt(k / m), 2)}` },
        ],
        skills: ['model.oscillation'],
        mistakeExplanations: explanations(answers, MODEL_MISTAKES),
      };
    }
    const ratio = rng.pick([1, 4, 9, 16, 25, 2, 5]);
    const k = m * ratio;
    // √(km) = m√(k/m) keeps the root free of square factors.
    const critical = simplify(mul(num(2 * m), sqrt(num(ratio))));
    const answers = buildAnswers(
      [{ kind: 'number', exact: true, label: 'c =', name: 'Den kritiske dæmpning c', expected: critical }],
      [
        { id: 'dampingNoFactor', expr: simplify(mul(num(m), sqrt(num(ratio)))) },
        { id: 'dampingNoFactor', expr: num(4 * k * m) },
        { id: 'massStiffnessSwap', expr: simplify(mul(num(2), sqrt(num(k, m)))) },
      ],
    );
    return {
      key,
      prompt: t`En støddæmper beskrives af ligningen nedenfor, hvor $c > 0$ er dæmpningskonstanten i $\mathrm{kg/s}$. Bestem den *mindste* værdi af $c$, så systemet vender tilbage til ligevægt uden at svinge.`,
      given: t`${m === 1 ? '' : m}y'' + cy' + ${k === 1 ? '' : k}y = 0`,
      answers,
      hints: [t`Systemet svinger, når karakterligningen har komplekse rødder.`, t`Karakterligningen er $${m === 1 ? '' : m}\lambda^2 + c\lambda + ${k} = 0$.`, t`Grænsen er, hvor diskriminanten er $0$: $c^2 - 4\cdot ${m}\cdot ${k} = 0$.`],
      solution: [
        { title: 'Opstil karakterligningen', latex: t`${m === 1 ? '' : m}\lambda^2 + c\lambda + ${k} = 0` },
        { title: 'Undersøg diskriminanten', text: t`Systemet svinger, når $D < 0$. Den mindste $c$ uden svingninger giver $D = 0$.`, latex: t`D = c^2 - 4\cdot ${m}\cdot ${k} = c^2 - ${4 * m * k} = 0` },
        { title: t`Løs med hensyn til $c > 0$`, latex: t`c = \sqrt{${4 * m * k}} = ${L(critical)}${Number.isInteger(Math.sqrt(m * k)) ? '' : t` \approx ${decimal(2 * Math.sqrt(m * k), 2)}`}` },
      ],
      skills: ['model.oscillation'],
      mistakeExplanations: explanations(answers, MODEL_MISTAKES),
    };
  },
};
