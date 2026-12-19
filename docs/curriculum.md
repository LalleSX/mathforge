# Curriculum

MathForge covers mathematical analysis and modelling. The first lessons introduce differential calculus because Taylor polynomials, linearisation, slope fields and Newton's method all rely on derivatives.

The core chapters cover complex numbers, polynomials, Taylor polynomials, differential equations, numerical methods and modelling. See the [roadmap](../ROADMAP.md) for the planned sequence.

Exercises should distinguish exact results, decimal approximations and numerical evidence. The [mathematics engine](mathematics-engine.md) tracks these distinctions. Modelling tasks should give learners a way to check hand calculations numerically in Explore.

## Chapter map

The chapters are defined in `src/content/courses/mam.ts`. Roles:

| Role | Meaning |
| --- | --- |
| *foundation* | Prerequisite material. |
| *core* | Main curriculum. |
| *extension* | Further topics. |

| # | Chapter | Role | Prerequisites | Status |
| --- | --- | --- | --- | --- |
| 1 | Algebra og ligninger | foundation | | planned |
| 2 | Funktioner | foundation | 1 | planned |
| 3 | Eksponential- og logaritmefunktioner | foundation | 2 | planned |
| 4 | Trigonometriske funktioner | foundation | 2 | planned |
| 5 | Grænseværdier og kontinuitet | foundation | 2 | planned |
| 6 | **Differentialregning** | foundation | 2, 5 | **available: 2 lessons, 4 generators** |
| 7 | Integralregning | foundation | 6 | planned |
| 8 | Komplekse tal | core | 1, 4 | planned |
| 9 | Polynomier | core | 8 | planned |
| 10 | Taylorpolynomier | core | 6 | planned |
| 11 | Førsteordens differentialligninger | core | 6, 7 | planned |
| 12 | Andenordens differentialligninger | core | 11, 8 | planned |
| 13 | Approksimation og numeriske metoder | core | 10, 11 | planned |
| 14 | Matematisk modellering | core | 11 | planned |
| 15 | Vektorer, matricer og lineære ligningssystemer | extension | 1 | planned |
| 16 | Funktioner af flere variable | extension | 6 | planned |
| 17 | Regression og approksimation | extension | 15 | planned |

Planned chapters are listed in the app (Learn and the knowledge map) and marked as planned. They have no placeholder lessons or exercises.

## Differential calculus: skills

The skills are defined in `src/content/skills.ts`. Mastery is tracked per skill.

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

## Terminology

The Danish terms follow common Danish university and upper-secondary usage:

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

Decimal comma and Danish number formatting are used throughout the UI and in rendered LaTeX.
