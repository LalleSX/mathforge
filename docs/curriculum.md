# Curriculum

MathForge covers mathematical analysis and modelling. The first lessons introduce differential calculus because Taylor polynomials, linearisation, slope fields and Newton's method all rely on derivatives.

The core chapters cover complex numbers, polynomials, Taylor polynomials, differential equations, numerical methods and modelling. All of them are available.

The chapters on algebra, functions, exponentials and logarithms, trigonometry, limits and integrals are review material. They repeat what the core chapters take for granted, and they aim at the places where learners lose points later: signs, domains, radians, false solutions and forgotten constants. The app lists them after the course under *Repetition*, and they never hold back a core lesson. See the [roadmap](../ROADMAP.md) for what comes next.

Exercises should distinguish exact results, decimal approximations and numerical evidence. The [mathematics engine](mathematics-engine.md) tracks these distinctions, and the exercise type `answer-kind` asks about them directly. Modelling tasks should give learners a way to check hand calculations numerically in Explore.

## Chapter map

The chapters are defined in `src/content/courses/mam.ts`. Roles:

| Role | Meaning |
| --- | --- |
| *foundation* | Prerequisite material. All of it is review material except differential calculus, which opens the course. |
| *core* | Main curriculum. |
| *extension* | Further topics. |

| # | Chapter | Role | Prerequisites | Status |
| --- | --- | --- | --- | --- |
| 1 | **Algebra og ligninger** | foundation | | **available: 2 lessons, 4 generators** |
| 2 | **Funktioner** | foundation | 1 | **available: 2 lessons, 6 generators** |
| 3 | **Eksponential- og logaritmefunktioner** | foundation | 2 | **available: 2 lessons, 3 generators** |
| 4 | **Trigonometriske funktioner** | foundation | 2 | **available: 2 lessons, 4 generators** |
| 5 | **Grænseværdier og kontinuitet** | foundation | 2 | **available: 2 lessons, 4 generators** |
| 6 | **Differentialregning** | foundation | 2, 5 | **available: 2 lessons, 4 generators** |
| 7 | **Integralregning** | foundation | 6 | **available: 3 lessons, 4 generators** |
| 8 | **Komplekse tal** | core | 1, 4 | **available: 3 lessons, 3 generators** |
| 9 | **Polynomier** | core | 8 | **available: 2 lessons, 3 generators** |
| 10 | **Taylorpolynomier** | core | 6 | **available: 2 lessons, 2 generators** |
| 11 | **Førsteordens differentialligninger** | core | 6, 7 | **available: 2 lessons, 1 generator** |
| 12 | **Andenordens differentialligninger** | core | 11, 8 | **available: 2 lessons, 1 generator** |
| 13 | **Approksimation og numeriske metoder** | core | 10, 11 | **available: 2 lessons, 3 generators** |
| 14 | **Matematisk modellering** | core | 11, 12 | **available: 2 lessons, 2 generators** |
| 15 | Vektorer, matricer og lineære ligningssystemer | extension | 1 | planned |
| 16 | Funktioner af flere variable | extension | 6 | planned |
| 17 | Regression og approksimation | extension | 15 | planned |

Planned chapters are listed in the app (Learn and the knowledge map) and marked as planned. They have no placeholder lessons or exercises.

## Skills

The skills are defined in `src/content/skills.ts`. Mastery is tracked per skill.

### Differential calculus

| Skill | Taught in | Practised by |
| --- | --- | --- |
| `diff.concept`: difference quotient and slope of the tangent | Differentialkvotient og tangent | `difference-quotient` |
| `diff.linearity`: sum and constant factor | Regneregler | `derivative` level 1 |
| `diff.power`: power rule | Regneregler | `derivative` level 1 |
| `diff.elementary`: derivatives of the standard functions | Regneregler | `derivative` level 2 |
| `diff.product`: product rule | Regneregler | `derivative` level 3 |
| `diff.quotient`: quotient rule | Regneregler | `derivative` level 3 |
| `diff.chain`: chain rule | Regneregler | `derivative` level 4 |
| `diff.value`: derivative at a point | Differentialkvotient og tangent | `derivative-value` |
| `diff.tangent`: equation of the tangent | Differentialkvotient og tangent | `tangent-line` |

### Core chapters

| Skill | Practised by |
| --- | --- |
| `complex.arithmetic`, `complex.division` | `complex-arithmetic` levels 1 and 2 |
| `complex.modulus`, `complex.exponential`, `complex.powers` | `complex-polar` levels 1, 2 and 4 |
| `complex.quadratic`, `complex.roots` | `complex-equations` levels 1 and 2 |
| `poly.division` | `polynomial-division` |
| `poly.factor` | `polynomial-factor` |
| `poly.roots` | `polynomial-roots` |
| `taylor.linear`, `taylor.remainder` | `taylor-estimate` levels 1 and 3 |
| `taylor.polynomial` | `taylor-polynomial` |
| `ode1.linear`, `ode1.separable`, `ode1.initial` | `ode-first-order` levels 1, 2 and 4 |
| `ode2.characteristic`, `ode2.complex`, `ode2.initial`, `ode2.inhomogeneous` | `ode-second-order` levels 1 to 4 |
| `num.newton` | `newton-method` |
| `num.euler`, `num.exact` | `euler-method` levels 1 and 3 |
| `num.kind`: exact, rounded or numerical, and what a calculation shows | `answer-kind` |
| `model.setup`, `model.interpret` | `first-order-model` levels 1 and 3 |
| `model.oscillation` | `oscillator-model` |

### Review chapters

| Skill | Practised by |
| --- | --- |
| `alg.fractions`, `alg.expand`, `alg.powers` | `algebra-reduce` levels 1 to 3 |
| `alg.equations`, `alg.quadratic` | `equation-solving` levels 1 and 2 |
| `alg.inequalities` | `inequality` |
| `alg.systems` | `linear-system` |
| `func.domain` | `function-domain` |
| `func.linear` | `line-through-points` |
| `func.graph` | `parabola-vertex`, `graph-transformation` |
| `func.composite` | `composite-function` |
| `func.inverse` | `inverse-function` |
| `exp.growth`, `exp.doubling` | `exponential-growth` levels 1 and 3 |
| `log.rules` | `logarithm-rules` |
| `log.equations` | `exponential-equation` |
| `trig.radians` | `angle-conversion` |
| `trig.values` | `trig-values` |
| `trig.equations` | `trig-equation` |
| `trig.oscillation` | `harmonic-oscillation` |
| `lim.algebraic`, `lim.standard` | `limit-at-point` levels 1 and 3 |
| `lim.one-sided` | `one-sided-limit` |
| `lim.infinity` | `limit-at-infinity` |
| `lim.continuity` | `continuity-parameter` |
| `int.antiderivative`, `int.substitution`, `int.parts` | `antiderivative` levels 1, 4 and 5 |
| `int.initial` | `antiderivative-point` |
| `int.definite` | `definite-integral` |
| `int.area` | `area-between-graphs` |

## Terminology

The Danish terms follow common Danish university and upper-secondary usage. Where two terms are in use, the lessons use the one listed first.

| Danish | English |
| --- | --- |
| differenskvotient | difference quotient |
| differentialkvotient | derivative at a point |
| afledt funktion | derivative function |
| tangentens ligning | equation of the tangent |
| sekant | secant |
| kædereglen | chain rule |
| produktreglen | product rule |
| kvotientreglen | quotient rule |
| differentiabel | differentiable |
| definitionsmængde | domain |
| grænseværdi | limit |
| den komplekse talplan | complex plane |
| konjugeret | conjugate |
| modulus, argument, hovedargument | modulus, argument, principal argument |
| eksponentiel form | exponential form |
| binom ligning | equation zⁿ = w |
| polynomiers division, kvotient, rest | polynomial division, quotient, remainder |
| udviklingspunkt | expansion point |
| restled | remainder term |
| den fuldstændige løsning | general solution |
| partikulær løsning | particular solution |
| begyndelsesbetingelse | initial condition |
| panserformlen | integrating-factor formula |
| separation af de variable | separation of variables |
| karakterligning | characteristic equation |
| hældningsfelt | slope field |
| skridtlængde | step size |
| svingningstid | period of an oscillation in time |
| fællesnævner | common denominator |
| forkorte, forlænge | cancel, expand (a fraction) |
| sætte uden for parentes, faktorisere | factor out, factorise |
| kvadratsætning | identity for the square of a sum or a difference, or for the difference of two squares |
| potens, grundtal, eksponent | power, base, exponent |
| ensbetydende | equivalent (same solutions) |
| kvadratkomplettering | completing the square |
| diskriminant | discriminant |
| nulreglen | zero-product rule |
| falsk løsning | extraneous solution |
| ulighed | inequality |
| numerisk værdi | absolute value |
| lige store koefficienters metode | elimination |
| værdimængde | range |
| forskrift | rule (formula) of a function |
| hældning | slope |
| toppunkt | vertex |
| parallelforskydning | translation, shift |
| sammensat funktion, indre og ydre funktion | composite function, inner and outer function |
| omvendt funktion | inverse function |
| injektiv | one-to-one |
| eksponentiel udvikling | exponential growth or decay |
| fremskrivningsfaktor, vækstrate | growth factor a = 1 + r, growth rate r |
| fordoblingskonstant, fordoblingstid | doubling constant, doubling time |
| halveringskonstant, halveringstid | halving constant, half-life |
| tidskonstant | time constant |
| den naturlige logaritme, titalslogaritmen | natural logarithm, common logarithm |
| enkeltlogaritmisk koordinatsystem | semi-log plot |
| enhedscirkel, kvadrant | unit circle, quadrant |
| radian, buelængde | radian, arc length |
| grundrelationen | Pythagorean identity |
| additionsformlerne | angle addition formulas |
| harmonisk svingning | harmonic oscillation |
| amplitude, fase, midterlinje | amplitude, phase, midline |
| periode, frekvens, vinkelfrekvens | period, frequency, angular frequency |
| effektivværdi | root-mean-square value |
| grænseværdi fra venstre, fra højre | left-hand limit, right-hand limit |
| ubestemt udtryk | indeterminate form |
| kontinuert | continuous |
| hul, spring, pol | removable discontinuity, jump, pole |
| vandret og lodret asymptote | horizontal and vertical asymptote |
| skæringssætningen, nulpunktssætningen | intermediate value theorem, for a zero |
| stamfunktion | antiderivative |
| ubestemt og bestemt integral | indefinite and definite integral |
| integrationsprøven | checking an antiderivative by differentiating it |
| analysens hovedsætning | fundamental theorem of calculus |
| indskudsreglen | splitting the interval of integration |
| integration ved substitution | integration by substitution |
| partiel integration, delvis integration | integration by parts |
| venstresum, højresum, midtpunktssum, trapezsum | left, right, midpoint and trapezoidal sum |
| middelværdi | mean value |

Decimal comma and Danish number formatting are used throughout the UI and in rendered LaTeX. Intervals are written with a semicolon and outward brackets, such as [0; 2π[.
