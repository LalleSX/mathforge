import type { Difficulty, ExerciseGenerator, RichText } from '@/engine/generation/types.ts';
import { answerKindGenerator, KIND_MISTAKES } from './answer-kind.ts';
import { equationGenerator, inequalityGenerator, linearSystemGenerator } from './algebra-equations.ts';
import { ALGEBRA_MISTAKES, algebraReduceGenerator } from './algebra.ts';
import { practiceForSkill } from './catalog.ts';
import { COMPLEX_MISTAKES, complexArithmeticGenerator, complexEquationGenerator, complexPolarGenerator } from './complex.ts';
import { MISTAKE_TEXT } from './derivative-text.ts';
import { derivativeGenerator, derivativeValueGenerator, tangentGenerator } from './derivatives.ts';
import { differenceQuotientGenerator } from './difference-quotient.ts';
import { compositeGenerator, domainGenerator, FUNCTION_MISTAKES, inverseGenerator, lineGenerator, transformationGenerator, vertexGenerator } from './functions.ts';
import { EXP_LOG_MISTAKES, exponentialEquationGenerator, exponentialGrowthGenerator, logarithmRulesGenerator } from './exp-log.ts';
import { continuityParameterGenerator, LIMIT_MISTAKES, limitAtInfinityGenerator, limitAtPointGenerator, oneSidedLimitGenerator } from './limits.ts';
import { antiderivativeGenerator, antiderivativePointGenerator, areaGenerator, definiteIntegralGenerator, INTEGRAL_MISTAKES } from './integral-calculus.ts';
import { firstOrderModelGenerator, MODEL_MISTAKES, oscillatorModelGenerator } from './modelling.ts';
import { eulerGenerator, newtonGenerator, NUMERICAL_MISTAKES } from './numerical.ts';
import { firstOrderOdeGenerator, ODE_MISTAKES, secondOrderOdeGenerator } from './ode.ts';
import { POLYNOMIAL_MISTAKES, polynomialDivisionGenerator, polynomialFactorGenerator, polynomialRootsGenerator } from './polynomials.ts';
import { TAYLOR_MISTAKES, taylorEstimateGenerator, taylorPolynomialGenerator } from './taylor.ts';
import { angleConversionGenerator, harmonicOscillationGenerator, TRIG_MISTAKES, trigEquationGenerator, trigValuesGenerator } from './trigonometry.ts';

/** All exercise generators, in the order of the catalogue. */
export const generators: readonly ExerciseGenerator[] = [
  algebraReduceGenerator,
  equationGenerator,
  linearSystemGenerator,
  inequalityGenerator,
  domainGenerator,
  lineGenerator,
  vertexGenerator,
  transformationGenerator,
  compositeGenerator,
  inverseGenerator,
  exponentialGrowthGenerator,
  logarithmRulesGenerator,
  exponentialEquationGenerator,
  angleConversionGenerator,
  trigValuesGenerator,
  trigEquationGenerator,
  harmonicOscillationGenerator,
  limitAtPointGenerator,
  limitAtInfinityGenerator,
  oneSidedLimitGenerator,
  continuityParameterGenerator,
  derivativeGenerator,
  derivativeValueGenerator,
  tangentGenerator,
  differenceQuotientGenerator,
  antiderivativeGenerator,
  antiderivativePointGenerator,
  definiteIntegralGenerator,
  areaGenerator,
  complexArithmeticGenerator,
  complexPolarGenerator,
  complexEquationGenerator,
  polynomialDivisionGenerator,
  polynomialFactorGenerator,
  polynomialRootsGenerator,
  taylorPolynomialGenerator,
  taylorEstimateGenerator,
  firstOrderOdeGenerator,
  secondOrderOdeGenerator,
  answerKindGenerator,
  newtonGenerator,
  eulerGenerator,
  firstOrderModelGenerator,
  oscillatorModelGenerator,
];

export const generatorById = new Map(generators.map((g) => [g.id, g]));

/** Select a reproducible exercise that actually uses the requested rule.
 * A level may draw from several rules, e.g. both product and quotient.
 * Keep the chosen seed in the URL so sharing needs no special generator mode.
 */
export function seedForSkill(generator: ExerciseGenerator, difficulty: Difficulty, skill: string, seed: number): number {
  const target = practiceForSkill[skill];
  if (target?.generator !== generator.id || target.difficulty !== difficulty) return seed;
  // The content tests guarantee that the window starting at zero contains
  // a match for every registered skill, even after a run of unlucky draws.
  for (const start of [seed, 0]) {
    for (let offset = 0; offset < 16; offset++) {
      const candidate = (start + offset) >>> 0;
      if (generator.generate(candidate, difficulty).skills.includes(skill)) return candidate;
    }
  }
  // A bounded search protects the UI if a future skill is misconfigured.
  return seed;
}

/** The mistakes each chapter can recognise. The ids are unique across chapters. */
export const mistakeRecords: ReadonlyArray<Readonly<Record<string, RichText>>> = [
  ALGEBRA_MISTAKES,
  FUNCTION_MISTAKES,
  EXP_LOG_MISTAKES,
  TRIG_MISTAKES,
  LIMIT_MISTAKES,
  MISTAKE_TEXT,
  INTEGRAL_MISTAKES,
  COMPLEX_MISTAKES,
  POLYNOMIAL_MISTAKES,
  TAYLOR_MISTAKES,
  ODE_MISTAKES,
  NUMERICAL_MISTAKES,
  KIND_MISTAKES,
  MODEL_MISTAKES,
];

/** Explanations of recognised mistakes across all chapters, for the progress page. */
export const mistakeText: Readonly<Record<string, RichText>> = Object.assign({}, ...mistakeRecords);
