import type { Skill } from '@/types/content.ts';

export const skills: readonly Skill[] = [
  // ---------- Algebra og ligninger ----------
  { id: 'alg.fractions', title: 'Brøker', description: 'Lægge sammen, gange og dividere brøker og forkorte resultatet.', chapter: 'algebra' },
  { id: 'alg.expand', title: 'Gang ud og faktorisér', description: 'Gange parenteser ud, bruge kvadratsætningerne og sætte uden for en parentes.', chapter: 'algebra' },
  { id: 'alg.powers', title: 'Potenser og rødder', description: 'Skrive produkter, brøker og rødder som én potens $x^r$.', chapter: 'algebra', prerequisites: ['alg.fractions'] },
  { id: 'alg.equations', title: 'Ligninger', description: 'Løse ligninger uden at miste løsninger og kontrollere for falske løsninger.', chapter: 'algebra', prerequisites: ['alg.fractions', 'alg.expand'] },
  { id: 'alg.quadratic', title: 'Andengradsligningen', description: 'Finde løsningerne med diskriminanten og løsningsformlen.', chapter: 'algebra', prerequisites: ['alg.expand'] },
  { id: 'alg.inequalities', title: 'Uligheder', description: 'Løse uligheder af første og anden grad og læse $|x - a| < r$ som en afstand.', chapter: 'algebra', prerequisites: ['alg.equations', 'alg.quadratic'] },
  { id: 'alg.systems', title: 'To ligninger med to ubekendte', description: 'Finde to ubekendte ved substitution eller med lige store koefficienter.', chapter: 'algebra', prerequisites: ['alg.equations'] },
  // ---------- Funktioner ----------
  { id: 'func.domain', title: 'Definitionsmængde', description: 'Finde de $x$, som en forskrift er defineret for.', chapter: 'functions' },
  { id: 'func.linear', title: 'Rette linjer', description: 'Opstille $y = a(x - x_0) + y_0$ ud fra punkter og hældninger.', chapter: 'functions' },
  { id: 'func.graph', title: 'Parabler og transformationer', description: 'Bestemme toppunktet og flytte eller strække en graf ved at ændre forskriften.', chapter: 'functions', prerequisites: ['func.linear'] },
  { id: 'func.composite', title: 'Sammensatte funktioner', description: 'Sætte en funktion ind i en anden og genkende den indre og den ydre.', chapter: 'functions' },
  { id: 'func.inverse', title: 'Omvendte funktioner', description: 'Løse $y = f(x)$ med hensyn til $x$ og holde styr på definitionsmængden.', chapter: 'functions', prerequisites: ['func.composite', 'func.domain'] },
  // ---------- Eksponential- og logaritmefunktioner ----------
  { id: 'exp.growth', title: 'Eksponentiel udvikling', description: 'Opstille $b\\cdot a^x$ ud fra en ændring i procent eller to målinger og skifte til $b\\,\\mathrm{e}^{kx}$.', chapter: 'exp-log' },
  { id: 'exp.doubling', title: 'Fordoblings- og halveringstid', description: 'Bestemme, hvor lang tid en eksponentiel udvikling er om at fordobles eller halveres.', chapter: 'exp-log', prerequisites: ['exp.growth'] },
  { id: 'log.rules', title: 'Regneregler for logaritmer', description: 'Samle og beregne logaritmer med $\\ln(ab) = \\ln a + \\ln b$ og de andre regler.', chapter: 'exp-log' },
  { id: 'log.equations', title: 'Eksponentielle og logaritmiske ligninger', description: 'Løse ligninger, hvor den ukendte står i en eksponent eller en logaritme, og sortere falske løsninger fra.', chapter: 'exp-log', prerequisites: ['log.rules'] },
  // ---------- Trigonometriske funktioner ----------
  { id: 'trig.radians', title: 'Radianer', description: 'Regne om mellem grader og radianer og bruge dem til buelængder og vinkelhastigheder.', chapter: 'trigonometry' },
  { id: 'trig.values', title: 'Eksakte værdier og identiteter', description: 'Finde sinus, cosinus og tangens på enhedscirklen med det rigtige fortegn.', chapter: 'trigonometry', prerequisites: ['trig.radians'] },
  { id: 'trig.equations', title: 'Trigonometriske ligninger', description: 'Finde alle løsninger i et interval, ikke kun den, lommeregneren giver.', chapter: 'trigonometry', prerequisites: ['trig.values'] },
  { id: 'trig.oscillation', title: 'Harmoniske svingninger', description: 'Forbinde amplitude, periode og fase med udtrykket $A\\sin(\\omega t + \\varphi) + k$.', chapter: 'trigonometry', prerequisites: ['trig.radians'] },
  // ---------- Grænseværdier og kontinuitet ----------
  {
    id: 'lim.algebraic',
    title: 'Grænseværdier ved omskrivning',
    description: 'Bestemme en grænseværdi af typen $\\frac{0}{0}$ ved at faktorisere, forkorte og forlænge med den konjugerede.',
    chapter: 'limits',
  },
  {
    id: 'lim.standard',
    title: 'Kendte grænseværdier',
    description: 'Bruge grænseværdierne af $\\frac{\\sin x}{x}$, $\\frac{\\mathrm{e}^x - 1}{x}$, $\\frac{\\ln(1 + x)}{x}$ og $\\frac{1 - \\cos x}{x^2}$ i $0$.',
    chapter: 'limits',
    prerequisites: ['lim.algebraic'],
  },
  {
    id: 'lim.one-sided',
    title: 'Ensidige grænseværdier',
    description: 'Afgøre, hvad en funktion gør lige til venstre og lige til højre for et punkt, også ved en pol.',
    chapter: 'limits',
  },
  {
    id: 'lim.continuity',
    title: 'Kontinuitet',
    description: 'Afgøre, om en funktion er kontinuert, og vælge konstanter, så dens stykker passer sammen.',
    chapter: 'limits',
    prerequisites: ['lim.one-sided'],
  },
  {
    id: 'lim.infinity',
    title: 'Grænseværdier i det uendelige',
    description: 'Sammenligne, hvor hurtigt leddene vokser, og finde den værdi, en funktion nærmer sig for $x \\to \\pm\\infty$.',
    chapter: 'limits',
  },
  // ---------- Differentialregning ----------
  {
    id: 'diff.concept',
    title: 'Differenskvotient og tangenthældning',
    description: 'Forklare differentialkvotienten som grænseværdien af sekanthældninger.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.linearity',
    title: 'Sum og konstant faktor',
    description: 'Differentiere ledvis og sætte konstante faktorer uden for.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.power',
    title: 'Potensreglen',
    description: 'Differentiere $x^n$ for reelle eksponenter, herunder rødder og brøker.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.elementary',
    title: 'Standardfunktioner',
    description: 'Kende de afledte af $\\sin$, $\\cos$, $\\tan$, $\\mathrm{e}^x$, $a^x$ og $\\ln$.',
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.product',
    title: 'Produktreglen',
    description: 'Differentiere et produkt af to funktioner.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.power', 'diff.elementary'],
  },
  {
    id: 'diff.quotient',
    title: 'Kvotientreglen',
    description: 'Differentiere en brøk af to funktioner.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.product'],
  },
  {
    id: 'diff.chain',
    title: 'Kædereglen',
    description: 'Differentiere sammensatte funktioner ved at identificere indre og ydre funktion.',
    chapter: 'differential-calculus',
    prerequisites: ['diff.power', 'diff.elementary'],
  },
  {
    id: 'diff.value',
    title: 'Differentialkvotient i et punkt',
    description: "Beregne $f'(x_0)$ eksakt.",
    chapter: 'differential-calculus',
  },
  {
    id: 'diff.tangent',
    title: 'Tangentens ligning',
    description: "Opstille $y = f'(x_0)(x - x_0) + f(x_0)$.",
    chapter: 'differential-calculus',
    prerequisites: ['diff.value'],
  },
  // ---------- Integralregning ----------
  { id: 'int.antiderivative', title: 'Stamfunktioner', description: 'Finde stamfunktioner til potenser og standardfunktioner, og kontrollere dem ved differentiation.', chapter: 'integral-calculus', prerequisites: ['diff.power', 'diff.elementary'] },
  { id: 'int.initial', title: 'Stamfunktion gennem et punkt', description: 'Bestemme konstanten ud fra en kendt værdi, f.eks. en position ud fra en fart og et startsted.', chapter: 'integral-calculus', prerequisites: ['int.antiderivative'] },
  { id: 'int.definite', title: 'Bestemte integraler', description: 'Beregne $\\int_a^b f(x)\\,\\mathrm{d}x$ som $F(b) - F(a)$, og bruge det til f.eks. en middelværdi.', chapter: 'integral-calculus', prerequisites: ['int.antiderivative'] },
  { id: 'int.area', title: 'Arealer', description: 'Bestemme arealet mellem en graf og $x$-aksen og mellem to grafer, også når de krydser hinanden.', chapter: 'integral-calculus', prerequisites: ['int.definite'] },
  { id: 'int.substitution', title: 'Integration ved substitution', description: 'Bruge kædereglen baglæns med $t = g(x)$, også når den indre funktion er lineær.', chapter: 'integral-calculus', prerequisites: ['int.antiderivative', 'diff.chain'] },
  { id: 'int.parts', title: 'Partiel integration', description: "Bruge produktreglen baglæns, og vælge $u$ og $v'$, så det sidste integral bliver enklere.", chapter: 'integral-calculus', prerequisites: ['int.antiderivative', 'diff.product'] },
  // ---------- Komplekse tal ----------
  { id: 'complex.arithmetic', title: 'Regning med komplekse tal', description: 'Lægge sammen, gange og konjugere på formen $a + b\\mathrm{i}$.', chapter: 'complex-numbers' },
  { id: 'complex.division', title: 'Division af komplekse tal', description: 'Forlænge en brøk med nævnerens konjugerede.', chapter: 'complex-numbers', prerequisites: ['complex.arithmetic'] },
  { id: 'complex.modulus', title: 'Modulus og argument', description: 'Beskrive et komplekst tal ved afstand og vinkel.', chapter: 'complex-numbers' },
  { id: 'complex.exponential', title: 'Eksponentiel form', description: 'Skifte mellem $a + b\\mathrm{i}$ og $r\\,\\mathrm{e}^{\\mathrm{i}\\theta}$ med Eulers formel.', chapter: 'complex-numbers', prerequisites: ['complex.modulus'] },
  { id: 'complex.powers', title: 'Potenser på eksponentiel form', description: 'Beregne $z^n$ ved at opløfte modulus og gange argumentet.', chapter: 'complex-numbers', prerequisites: ['complex.exponential'] },
  { id: 'complex.quadratic', title: 'Andengradsligninger med komplekse løsninger', description: 'Løse andengradsligninger med negativ diskriminant.', chapter: 'complex-numbers', prerequisites: ['complex.arithmetic'] },
  { id: 'complex.roots', title: 'Ligningen zⁿ = w', description: 'Finde alle $n$ løsninger og beskrive deres placering i den komplekse talplan.', chapter: 'complex-numbers', prerequisites: ['complex.powers'] },
  // ---------- Polynomier ----------
  { id: 'poly.division', title: 'Polynomiers division', description: 'Bestemme kvotient og rest.', chapter: 'polynomials' },
  { id: 'poly.factor', title: 'Faktorisering', description: 'Skrive et polynomium som et produkt ved hjælp af dets rødder.', chapter: 'polynomials', prerequisites: ['poly.division'] },
  { id: 'poly.roots', title: 'Komplekse rødder', description: 'Udnytte, at komplekse rødder i reelle polynomier optræder i konjugerede par.', chapter: 'polynomials', prerequisites: ['poly.division', 'complex.quadratic'] },
  // ---------- Taylorpolynomier ----------
  { id: 'taylor.linear', title: 'Lineær approksimation', description: 'Beregne en tilnærmet funktionsværdi med tangenten.', chapter: 'taylor', prerequisites: ['diff.tangent'] },
  { id: 'taylor.polynomial', title: 'Taylorpolynomier', description: 'Bestemme $T_n$ ud fra de afledede i udviklingspunktet.', chapter: 'taylor', prerequisites: ['diff.chain'] },
  { id: 'taylor.remainder', title: 'Restled og fejlvurdering', description: 'Give en øvre grænse for fejlen $|f(x) - T_n(x)|$.', chapter: 'taylor', prerequisites: ['taylor.polynomial'] },
  // ---------- Førsteordens differentialligninger ----------
  { id: 'ode1.linear', title: 'Lineære ligninger og panserformlen', description: "Løse $y' + p(x)\\,y = q(x)$.", chapter: 'ode-first-order' },
  { id: 'ode1.separable', title: 'Separable differentialligninger', description: 'Løse en ligning ved at separere de variable.', chapter: 'ode-first-order' },
  { id: 'ode1.initial', title: 'Begyndelsesværdiproblemer', description: 'Bestemme konstanten ud fra en begyndelsesbetingelse.', chapter: 'ode-first-order', prerequisites: ['ode1.linear', 'ode1.separable'] },
  // ---------- Andenordens differentialligninger ----------
  { id: 'ode2.characteristic', title: 'Karakterligningen', description: 'Løse en homogen ligning, når karakterligningen har reelle rødder.', chapter: 'ode-second-order' },
  { id: 'ode2.complex', title: 'Komplekse rødder og svingninger', description: 'Omsætte komplekse rødder $\\alpha \\pm \\beta\\mathrm{i}$ til reelle løsninger.', chapter: 'ode-second-order', prerequisites: ['ode2.characteristic', 'complex.quadratic'] },
  { id: 'ode2.initial', title: 'Begyndelsesbetingelser af anden orden', description: "Bestemme to konstanter ud fra $y(0)$ og $y'(0)$.", chapter: 'ode-second-order', prerequisites: ['ode2.characteristic'] },
  { id: 'ode2.inhomogeneous', title: 'Inhomogene ligninger', description: 'Gætte en partikulær løsning og lægge den homogene løsning til.', chapter: 'ode-second-order', prerequisites: ['ode2.characteristic'] },
  // ---------- Numeriske metoder ----------
  { id: 'num.kind', title: 'Slags svar', description: 'Vurdere, om et spørgsmål kalder på et eksakt, et afrundet eller et numerisk svar, og hvad en beregning viser.', chapter: 'numerical-methods' },
  { id: 'num.newton', title: 'Newtons metode', description: 'Tilnærme en løsning til $f(x) = 0$ med tangenter.', chapter: 'numerical-methods', prerequisites: ['diff.tangent'] },
  { id: 'num.euler', title: 'Eulers metode', description: 'Tilnærme løsningen til et begyndelsesværdiproblem skridt for skridt.', chapter: 'numerical-methods' },
  { id: 'num.exact', title: 'Eksakt og numerisk løsning', description: 'Sammenligne en tilnærmelse med den eksakte værdi og vurdere fejlen.', chapter: 'numerical-methods', prerequisites: ['num.euler', 'ode1.initial'] },
  // ---------- Modellering ----------
  { id: 'model.setup', title: 'Opstil og løs en model', description: 'Oversætte en tekst til en differentialligning og løse den.', chapter: 'modelling', prerequisites: ['ode1.initial'] },
  { id: 'model.interpret', title: 'Brug en model', description: 'Bestemme tidspunkter og konstanter ud fra en løst model.', chapter: 'modelling', prerequisites: ['model.setup'] },
  { id: 'model.oscillation', title: 'Svingninger og dæmpning', description: 'Forbinde masse, fjederkonstant og dæmpning med løsningens form.', chapter: 'modelling', prerequisites: ['ode2.complex'] },
];

export const skillById = new Map(skills.map((s) => [s.id, s]));
