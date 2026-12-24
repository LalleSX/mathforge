import { complexParts, exponentialForm } from '@/engine/complex/complex.ts';
import type { Expr } from '@/engine/expressions/expr.ts';
import { add, div, exp, I, mul, neg, num, PI, pow, sqrt, sub } from '@/engine/expressions/expr.ts';
import { conjugate } from '@/engine/expressions/mathjson.ts';
import { simplify } from '@/engine/expressions/simplify.ts';
import type { Rng } from '@/engine/generation/random.ts';
import { createRng } from '@/engine/generation/random.ts';
import type { ExerciseGenerator, RichText, SolutionStep } from '@/engine/generation/types.ts';
import type { MistakePattern } from '@/engine/validation/answer.ts';
import { buildAnswers, complexValue, explanations, L, P } from './build.ts';
import { exerciseType } from './catalog.ts';

const t = String.raw;
const i = t`\mathrm{i}`;

export const COMPLEX_MISTAKES: Readonly<Record<string, RichText>> = {
  iSquaredPlus: t`Det ligner, at $\mathrm{i}^2$ er regnet som $1$. Husk, at $\mathrm{i}^2 = -1$, så leddet skifter fortegn.`,
  partwiseProduct: t`Realdele og imaginærdele kan ikke ganges hver for sig. Gang parenteserne ud: $(a+b${i})(c+d${i}) = ac - bd + (ad + bc)${i}$.`,
  partwiseQuotient: t`Realdele og imaginærdele kan ikke divideres hver for sig. Forlæng brøken med nævnerens konjugerede.`,
  noConjugate: t`Brøken skal forlænges med nævnerens *konjugerede*. Kun $w\overline{w} = |w|^2$ er et reelt tal.`,
  normDifference: t`Nævneren er $w\overline{w} = c^2 + d^2$, ikke $c^2 - d^2$: $(c+d${i})(c-d${i}) = c^2 - d^2${i}^2 = c^2 + d^2$.`,
  conjugateForgotten: t`Du har brugt tallet selv i stedet for dets konjugerede. Konjugering skifter fortegn på imaginærdelen.`,
  modulusNoRoot: t`Det er $|z|^2$. Husk kvadratroden: $|z| = \sqrt{a^2 + b^2}$.`,
  modulusSum: t`Modulus er afstanden til $0$. Den findes med Pythagoras, ikke ved at lægge $a$ og $b$ sammen.`,
  argumentQuadrant: t`Vinklen passer med $\frac{b}{a}$, men peger i den modsatte kvadrant. Tegn tallet, og tjek fortegnene på $a$ og $b$.`,
  sinCosSwap: t`Sinus og cosinus er byttet om. Realdelen er $r\cos\theta$, og imaginærdelen er $r\sin\theta$.`,
  modulusTimesN: t`Modulus skal *opløftes* til $n$: $|z^n| = |z|^n$. Det er argumentet, der ganges med $n$.`,
  argumentNotMultiplied: t`Argumentet skal ganges med $n$: $\left(r\,\mathrm{e}^{${i}\theta}\right)^n = r^n\,\mathrm{e}^{${i}n\theta}$.`,
  argumentNotDivided: t`Modulus er rigtig, men argumentet skal divideres med $n$: $\theta = \frac{\operatorname{Arg}(w) + 2\pi p}{n}$.`,
  quadraticSign: t`Tjek fortegnet: Løsningsformlen begynder med $-b$.`,
  quadraticNoHalf: t`Hele tælleren skal divideres med $2a$, også leddet med $${i}$.`,
  realRootOnly: t`Et komplekst tal opløftes ikke ved at opløfte realdel og imaginærdel hver for sig. Skriv højresiden på polær form.`,
};

const complexNumber = (a: number, b: number): Expr => complexValue(add(num(a), mul(num(b), I)));

/** Written with parentheses, as a factor or base. */
const factor = (e: Expr): string => `(${L(e)})`;

function gaussian(rng: Rng, max = 5): [number, number] {
  return [rng.nonZero(-max, max), rng.nonZero(-max, max)];
}

const RECTANGULAR = { kind: 'number', complex: true, exact: true, form: 'rectangular' } as const;

// ---------- Arithmetic ----------

export const complexArithmeticGenerator: ExerciseGenerator = {
  ...exerciseType('complex-arithmetic'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'complex-arithmetic', difficulty, seed };
    const [a, b] = gaussian(rng);
    const z = complexNumber(a, b);
    const prompt = t`Beregn tallet, og skriv det på formen $a + b${i}$.`;

    if (difficulty === 1) {
      const [c, d] = gaussian(rng);
      const w = complexNumber(c, d);
      const expected = complexNumber(a * c - b * d, a * d + b * c);
      const answers = buildAnswers(
        [{ ...RECTANGULAR, label: 'zw =', name: 'Produktet z gange w', expected }],
        [
          { id: 'iSquaredPlus', expr: complexNumber(a * c + b * d, a * d + b * c) },
          { id: 'partwiseProduct', expr: complexNumber(a * c, b * d) },
        ],
      );
      return {
        key,
        prompt: t`Beregn $zw$, og skriv resultatet på formen $a + b${i}$.`,
        given: t`z = ${L(z)},\quad w = ${L(w)}`,
        answers,
        hints: [t`Gang parenteserne ud led for led, som du plejer.`, t`Der kommer et led med ${`$${i}^2$`}. Brug, at $${i}^2 = -1$.`, t`Leddene med $${i}$ giver tilsammen $${L(complexNumber(0, a * d + b * c))}$.`],
        solution: [
          { title: 'Gang ud', latex: t`zw = ${factor(z)}${factor(w)} = ${L(num(a * c))} ${sgn(a * d)}${i} ${sgn(b * c)}${i} ${sgn(b * d)}${i}^2` },
          { title: t`Brug $${i}^2 = -1$, og saml leddene`, latex: t`zw = ${`(${a * c} ${sgn(-b * d)})`} + ${`(${a * d} ${sgn(b * c)})`}${i} = ${L(expected)}` },
        ],
        skills: ['complex.arithmetic'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    if (difficulty === 2) {
      // Denominators with a small norm keep the fractions readable.
      const [c, d] = rng.pick([[1, 1], [1, -1], [2, 1], [2, -1], [1, 2], [1, -2], [3, 1], [3, -1], [1, 3], [3, 2], [2, -3]] as const);
      const w = complexNumber(c, d);
      const integral = rng.chance(0.6);
      const top = integral ? complexNumber(a * c - b * d, a * d + b * c) : z;
      const expected = complexValue(div(top, w));
      const norm = c * c + d * d;
      const product = complexValue(mul(top, conjugate(w)));
      const parts = complexParts(top);
      const answers = buildAnswers(
        [{ ...RECTANGULAR, label: t`\frac{z}{w} =`, name: 'Brøken z divideret med w', expected }],
        [
          { id: 'partwiseQuotient', expr: complexValue(add(div(parts.re, num(c)), mul(div(parts.im, num(d)), I))) },
          { id: 'noConjugate', expr: complexValue(div(mul(top, w), num(norm))) },
          ...(c * c !== d * d ? [{ id: 'normDifference', expr: complexValue(div(product, num(c * c - d * d))) }] : []),
        ],
      );
      return {
        key,
        prompt: t`Beregn $\frac{z}{w}$, og skriv resultatet på formen $a + b${i}$.`,
        given: t`z = ${L(top)},\quad w = ${L(w)}`,
        answers,
        hints: [t`Gør nævneren reel, før du dividerer.`, t`Forlæng brøken med $\overline{w} = ${L(complexValue(conjugate(w)))}$.`, t`Nævneren bliver $w\overline{w} = |w|^2 = ${norm}$.`],
        solution: [
          { title: 'Forlæng med den konjugerede nævner', latex: t`\frac{z}{w} = \frac{z\,\overline{w}}{w\,\overline{w}} = \frac{${factor(top)}${factor(complexValue(conjugate(w)))}}{${factor(w)}${factor(complexValue(conjugate(w)))}}` },
          { title: 'Udregn tæller og nævner', latex: t`z\,\overline{w} = ${L(product)}, \qquad w\,\overline{w} = ${P(num(c))}^2 + ${P(num(d))}^2 = ${norm}` },
          { title: 'Del realdel og imaginærdel med nævneren', latex: t`\frac{z}{w} = \frac{${L(product)}}{${norm}} = ${L(expected)}` },
        ],
        skills: ['complex.division', 'complex.arithmetic'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    const [c, d] = gaussian(rng, 4);
    const w = complexNumber(c, d);
    const wBar = complexValue(conjugate(w));
    const square = complexNumber(a * a - b * b, 2 * a * b);
    const k = rng.int(2, 3);
    const variants: Array<{ label: string; name: string; expr: Expr; mistakes: MistakePattern[]; steps: SolutionStep[]; hint: string }> = [
      {
        label: t`z\,\overline{w} =`,
        name: 'z gange den konjugerede af w',
        expr: mul(z, conjugate(w)),
        mistakes: [{ id: 'conjugateForgotten', expr: complexValue(mul(z, w)) }],
        hint: t`$\overline{w} = ${L(wBar)}$.`,
        steps: [
          { title: 'Konjugér $w$', latex: t`\overline{w} = ${L(wBar)}` },
          { title: 'Gang ud', latex: t`z\,\overline{w} = ${factor(z)}${factor(wBar)} = ${L(complexValue(mul(z, conjugate(w))))}` },
        ],
      },
      {
        label: t`z^2 - ${k}\overline{w} =`,
        name: `z i anden minus ${k} gange den konjugerede af w`,
        expr: sub(pow(z, num(2)), mul(num(k), conjugate(w))),
        mistakes: [
          { id: 'conjugateForgotten', expr: complexValue(sub(pow(z, num(2)), mul(num(k), w))) },
          { id: 'iSquaredPlus', expr: complexValue(sub(complexNumber(a * a + b * b, 2 * a * b), mul(num(k), conjugate(w)))) },
        ],
        hint: t`$z^2 = ${L(square)}$.`,
        steps: [
          { title: t`Beregn $z^2$ med kvadratsætningen`, latex: t`z^2 = ${P(num(a))}^2 + 2\cdot ${P(num(a))}\cdot ${P(num(b))}${i} + ${P(num(b))}^2${i}^2 = ${L(square)}` },
          { title: 'Konjugér $w$, og træk fra', latex: t`z^2 - ${k}\overline{w} = ${L(square)} - ${k}${factor(wBar)} = ${L(complexValue(sub(square, mul(num(k), conjugate(w)))))}` },
        ],
      },
      {
        label: t`|z|^2 + zw =`,
        name: 'modulus af z i anden plus z gange w',
        expr: add(num(a * a + b * b), mul(z, w)),
        mistakes: [{ id: 'iSquaredPlus', expr: complexNumber(a * a + b * b + a * c + b * d, a * d + b * c) }],
        hint: t`$|z|^2 = a^2 + b^2 = ${a * a + b * b}$.`,
        steps: [
          { title: t`Beregn $|z|^2$`, latex: t`|z|^2 = ${P(num(a))}^2 + ${P(num(b))}^2 = ${a * a + b * b}` },
          { title: 'Beregn $zw$', latex: t`zw = ${factor(z)}${factor(w)} = ${L(complexValue(mul(z, w)))}` },
          { title: 'Læg sammen', latex: t`|z|^2 + zw = ${L(complexValue(add(num(a * a + b * b), mul(z, w))))}` },
        ],
      },
    ];
    const v = rng.pick(variants);
    const answers = buildAnswers([{ ...RECTANGULAR, label: v.label, name: v.name, expected: complexValue(v.expr) }], v.mistakes);
    return {
      key,
      prompt,
      given: t`z = ${L(z)},\quad w = ${L(w)}`,
      answers,
      hints: [t`$\overline{a + b${i}} = a - b${i}$ og $|a + b${i}|^2 = a^2 + b^2$.`, v.hint, 'Saml til sidst realdelene for sig og imaginærdelene for sig.'],
      solution: v.steps,
      skills: ['complex.arithmetic', 'complex.division'],
      mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
    };
  },
};

const sgn = (n: number): string => (n < 0 ? `- ${-n}` : `+ ${n}`);

// ---------- Polar form ----------

interface PolarNumber {
  readonly r: Expr;
  /** Principal argument in ]−π, π]. */
  readonly theta: Expr;
  readonly z: Expr;
}

/** Numbers with an exact argument: twelfths of a full turn and odd multiples of π/4. */
function polarNumber(rng: Rng, options: { axes?: boolean; max?: number } = {}): PolarNumber {
  const k = rng.int(1, options.max ?? 3);
  const families: Array<[number, Expr]> = [
    [6, num(2 * k)],
    [4, mul(num(k), sqrt(num(2)))],
    [3, num(2 * k)],
    ...(options.axes ? ([[2, num(k)]] as Array<[number, Expr]>) : []),
  ];
  const [d, r] = rng.pick(families);
  const n = d === 2 ? rng.pick([1, -1]) : rng.pick([1, d - 1, -1, 1 - d]);
  const theta = simplify(mul(num(n, d), PI));
  return { r: simplify(r), theta, z: complexValue(mul(r, exp(mul(I, theta)))) };
}

const oppositeAngle = (theta: Expr): Expr => simplify(add(theta, L(theta).startsWith('-') ? PI : neg(PI)));

function polarSolution({ r, theta, z }: PolarNumber): SolutionStep[] {
  const { re, im } = complexParts(z);
  const a = simplify(re);
  const b = simplify(im);
  return [
    { title: 'Modulus', latex: t`|z| = \sqrt{${P(a)}^2 + ${P(b)}^2} = ${L(r)}` },
    {
      title: 'Argument',
      text: t`Vinklen $\theta$ opfylder $\cos\theta = \frac{a}{|z|}$ og $\sin\theta = \frac{b}{|z|}$. Fortegnene bestemmer kvadranten.`,
      latex: t`\cos\theta = ${L(simplify(div(a, r)))},\quad \sin\theta = ${L(simplify(div(b, r)))} \quad\Rightarrow\quad \theta = ${L(theta)}`,
    },
  ];
}

export const complexPolarGenerator: ExerciseGenerator = {
  ...exerciseType('complex-polar'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'complex-polar', difficulty, seed };
    const p = polarNumber(rng, { axes: difficulty === 3, max: difficulty === 4 ? 1 : 3 });
    const { r, theta, z } = p;
    const { re, im } = complexParts(z);
    const reading: RichText = t`Tegn tallet i den komplekse talplan. Hvilken kvadrant ligger det i?`;

    if (difficulty === 1) {
      const mod = buildAnswers(
        [{ kind: 'number', exact: true, label: '|z| =', name: 'Modulus af z', expected: r }],
        [
          { id: 'modulusNoRoot', expr: simplify(pow(r, num(2))) },
          { id: 'modulusSum', expr: simplify(add(re, im)) },
        ],
      );
      const arg = buildAnswers(
        [{ kind: 'number', exact: true, label: t`\operatorname{Arg}(z) =`, name: 'Hovedargumentet af z', expected: theta }],
        [{ id: 'argumentQuadrant', expr: oppositeAngle(theta) }],
      );
      const answers = [...mod, ...arg];
      return {
        key,
        prompt: t`Bestem modulus $|z|$ og hovedargumentet $\operatorname{Arg}(z) \in {]{-\pi}; \pi]}$ eksakt.`,
        given: `z = ${L(z)}`,
        answers,
        hints: [t`$|a + b${i}| = \sqrt{a^2 + b^2}$.`, reading, t`Find en vinkel med $\cos\theta = ${L(simplify(div(re, r)))}$ og $\sin\theta = ${L(simplify(div(im, r)))}$.`],
        solution: polarSolution(p),
        skills: ['complex.modulus'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    if (difficulty === 2) {
      const expected = exponentialForm(r, theta);
      const answers = buildAnswers(
        [{ kind: 'number', complex: true, exact: true, form: 'exponential', label: 'z =', name: 'z på eksponentiel form', expected }],
        [
          { id: 'argumentQuadrant', expr: exponentialForm(r, oppositeAngle(theta)) },
          { id: 'modulusNoRoot', expr: exponentialForm(simplify(pow(r, num(2))), theta) },
        ],
      );
      return {
        key,
        prompt: t`Skriv $z$ på eksponentiel form $r\,\mathrm{e}^{${i}\theta}$ med $r > 0$.`,
        given: `z = ${L(z)}`,
        answers,
        hints: [t`Find først modulus $r = |z|$ og derefter argumentet $\theta$.`, t`$r = ${L(r)}$.`, reading],
        solution: [...polarSolution(p), { title: 'Eksponentiel form', latex: t`z = ${L(expected)}` }],
        skills: ['complex.exponential', 'complex.modulus'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    const cosine = simplify(div(re, r));
    const sine = simplify(div(im, r));
    if (difficulty === 3) {
      const answers = buildAnswers(
        [{ ...RECTANGULAR, label: 'z =', name: 'z på rektangulær form', expected: z }],
        [{ id: 'sinCosSwap', expr: complexValue(add(im, mul(re, I))) }],
      );
      return {
        key,
        prompt: t`Skriv $z$ på rektangulær form $a + b${i}$ med eksakte værdier.`,
        given: `z = ${L(exponentialForm(r, theta))}`,
        answers,
        hints: [t`Eulers formel: $\mathrm{e}^{${i}\theta} = \cos\theta + ${i}\sin\theta$.`, t`Her er $r = ${L(r)}$ og $\theta = ${L(theta)}$.`, t`$\cos\theta = ${L(cosine)}$ og $\sin\theta = ${L(sine)}$.`],
        solution: [
          { title: 'Brug Eulers formel', latex: t`z = ${L(r)}\left(\cos\left(${L(theta)}\right) + ${i}\sin\left(${L(theta)}\right)\right)` },
          { title: 'Indsæt de eksakte værdier', latex: t`\cos\left(${L(theta)}\right) = ${L(cosine)},\quad \sin\left(${L(theta)}\right) = ${L(sine)}` },
          { title: 'Gang ind', latex: `z = ${L(z)}` },
        ],
        skills: ['complex.exponential'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    const n = rng.int(4, 8);
    const rn = simplify(pow(r, num(n)));
    const angle = simplify(mul(num(n), theta));
    const expected = complexValue(mul(rn, exp(mul(I, angle))));
    const answers = buildAnswers(
      [{ ...RECTANGULAR, label: `z^{${n}} =`, name: `z i ${n}. potens`, expected }],
      [
        { id: 'modulusTimesN', expr: complexValue(mul(num(n), r, exp(mul(I, angle)))) },
        { id: 'argumentNotMultiplied', expr: complexValue(mul(rn, exp(mul(I, theta)))) },
        { id: 'realRootOnly', expr: complexValue(add(pow(re, num(n)), mul(pow(im, num(n)), I))) },
      ],
    );
    return {
      key,
      prompt: t`Beregn $z^{${n}}$, og skriv resultatet på formen $a + b${i}$.`,
      given: `z = ${L(z)}`,
      answers,
      hints: [t`Det er meget arbejde at gange ud. Skriv først $z$ på eksponentiel form.`, t`$z = ${L(exponentialForm(r, theta))}$.`, t`$\left(r\,\mathrm{e}^{${i}\theta}\right)^n = r^n\,\mathrm{e}^{${i}n\theta}$.`],
      solution: [
        ...polarSolution(p),
        { title: 'Opløft modulus, og gang argumentet', latex: t`z^{${n}} = ${P(r)}^{${n}}\,\mathrm{e}^{${n}\cdot\left(${L(theta)}\right)${i}} = ${L(exponentialForm(rn, angle))}` },
        { title: 'Skriv på rektangulær form', latex: `z^{${n}} = ${L(expected)}` },
      ],
      skills: ['complex.powers', 'complex.exponential'],
      mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
    };
  },
};

// ---------- Equations ----------

export const complexEquationGenerator: ExerciseGenerator = {
  ...exerciseType('complex-equations'),
  generate(seed, difficulty) {
    const rng = createRng(seed);
    const key = { generator: 'complex-equations', difficulty, seed };
    const field = (k: number) => ({ label: `z_{${k + 1}} =`, name: `Løsning ${k + 1}` });

    if (difficulty === 1) {
      const a = rng.nonZero(-5, 5);
      const b = rng.int(1, 5);
      const lead = rng.pick([1, 1, 2]);
      const p = -2 * a * lead;
      const q = (a * a + b * b) * lead;
      const roots = [complexNumber(a, b), complexNumber(a, -b)];
      const disc = p * p - 4 * lead * q;
      const answers = buildAnswers(
        roots.map((expected, k) => ({ ...RECTANGULAR, ...field(k), expected })),
        [
          { id: 'quadraticSign', expr: complexNumber(-a, b) },
          { id: 'quadraticSign', expr: complexNumber(-a, -b) },
          { id: 'quadraticNoHalf', expr: complexNumber(a, 2 * lead * b) },
          { id: 'quadraticNoHalf', expr: complexNumber(a, -2 * lead * b) },
        ],
      );
      const z = t`z`;
      const equation = t`${lead === 1 ? '' : lead}${z}^2 ${p < 0 ? '-' : '+'} ${Math.abs(p)}${z} + ${q} = 0`;
      return {
        key,
        prompt: 'Bestem alle komplekse løsninger til ligningen.',
        given: equation,
        answers,
        unordered: true,
        hints: ['Beregn diskriminanten. Hvad betyder det, at den er negativ?', t`$D = b^2 - 4ac = ${disc}$, og $\left(${2 * lead * b}${i}\right)^2 = ${disc}$.`, t`$z = \frac{-b \pm ${i}\sqrt{|D|}}{2a}$.`],
        solution: [
          { title: 'Diskriminanten', latex: t`D = ${P(num(p))}^2 - 4\cdot ${lead}\cdot ${q} = ${disc}` },
          { title: 'Diskriminanten er negativ', text: t`Der er to komplekst konjugerede løsninger, fordi $${disc} = \left(${2 * lead * b}${i}\right)^2$.`, latex: t`z = \frac{${-p} \pm ${2 * lead * b}${i}}{${2 * lead}}` },
          { title: 'Løsninger', latex: t`z = ${L(roots[0]!)} \quad\text{eller}\quad z = ${L(roots[1]!)}` },
        ],
        skills: ['complex.quadratic'],
        mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
      };
    }

    // Level 2 chooses the first root so every root is exact on the form a + bi.
    // Level 3 chooses w, and the roots are left on exponential form.
    const n = difficulty === 2 ? rng.pick([2, 3, 4]) : rng.pick([3, 4]);
    const modulus = difficulty === 2 ? rng.int(1, n === 4 ? 2 : 3) : 2;
    const [num1, den] =
      difficulty === 2
        ? rng.pick(n === 2 ? [[1, 4], [1, 6], [1, 3], [-1, 4], [1, 2]] : n === 3 ? [[0, 1], [1, 3], [1, 6], [-1, 6]] : [[0, 1], [1, 4]])
        : rng.pick(n === 3 ? [[1, 9], [2, 9], [-1, 9], [1, 12]] : [[1, 12], [1, 8], [-1, 12], [1, 24]]);
    const theta0 = simplify(mul(num(num1!, den!), PI));
    const phi = simplify(mul(num(n), theta0));
    const r = num(modulus);
    const rn = num(modulus ** n);
    const w = complexValue(mul(rn, exp(mul(I, phi))));
    const angles = Array.from({ length: n }, (_, k) => simplify(add(theta0, mul(num(2 * k, n), PI))));
    const exponential = angles.map((a) => exponentialForm(r, a));
    const roots = difficulty === 2 ? exponential.map(complexValue) : exponential;
    const spec = difficulty === 2 ? RECTANGULAR : ({ ...RECTANGULAR, form: 'exponential' } as const);
    const answers = buildAnswers(
      roots.map((expected, k) => ({ ...spec, ...field(k), expected })),
      // Taking the root of the modulus but leaving the argument unchanged.
      [{ id: 'argumentNotDivided', expr: difficulty === 2 ? complexValue(mul(r, exp(mul(I, phi)))) : exponentialForm(r, phi) }],
    );
    return {
      key,
      prompt: t`Bestem alle løsninger til ligningen, og skriv dem på ${difficulty === 2 ? t`formen $a + b${i}$` : t`eksponentiel form $r\,\mathrm{e}^{${i}\theta}$`}.`,
      given: t`z^{${n}} = ${L(w)}`,
      answers,
      unordered: true,
      hints: [t`En ligning $z^n = w$ med $w \neq 0$ har præcis $n$ løsninger. Skriv $w$ på eksponentiel form.`, t`$${L(w)} = ${L(exponentialForm(rn, phi))}$.`, t`Løsningerne har modulus $\sqrt[${n}]{${modulus ** n}} = ${modulus}$, og deres argumenter ligger med afstanden $\frac{2\pi}{${n}}$.`],
      solution: [
        { title: 'Skriv højresiden på eksponentiel form', latex: t`w = ${L(w)} = ${L(exponentialForm(rn, phi))}` },
        {
          title: 'Sammenlign modulus og argument',
          text: t`Med $z = r\,\mathrm{e}^{${i}\theta}$ er $z^{${n}} = r^{${n}}\,\mathrm{e}^{${n}${i}\theta}$.`,
          latex: t`r^{${n}} = ${modulus ** n}, \qquad ${n}\theta = ${L(phi)} + 2\pi p`,
        },
        { title: 'Modulus og argumenter', latex: t`r = ${modulus}, \qquad \theta_p = ${L(theta0)} + \frac{2\pi}{${n}}p, \quad p = 0, \dots, ${n - 1}` },
        ...exponential.map((e, k) => ({ title: t`$p = ${k}$`, latex: `z_{${k + 1}} = ${L(e)}${difficulty === 2 ? ` = ${L(roots[k]!)}` : ''}` })),
      ],
      skills: ['complex.roots', 'complex.exponential'],
      mistakeExplanations: explanations(answers, COMPLEX_MISTAKES),
    };
  },
};
