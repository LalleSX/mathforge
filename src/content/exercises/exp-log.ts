/** The generators of the chapter about exponential functions and logarithms. */
import type { ExerciseGenerator } from '@/engine/generation/types.ts';
import { exerciseType } from './catalog.ts';
import { equationLevels } from './exp-log-equations.ts';
import { growthLevels } from './exp-log-growth.ts';
import { ruleLevels } from './exp-log-rules.ts';
import { fromLevels } from './exp-log-shared.ts';

export { EXP_LOG_MISTAKES } from './exp-log-shared.ts';

export const exponentialGrowthGenerator: ExerciseGenerator = {
  ...exerciseType('exponential-growth'),
  generate: fromLevels('exponential-growth', growthLevels),
};

export const logarithmRulesGenerator: ExerciseGenerator = {
  ...exerciseType('logarithm-rules'),
  generate: fromLevels('logarithm-rules', ruleLevels),
};

export const exponentialEquationGenerator: ExerciseGenerator = {
  ...exerciseType('exponential-equation'),
  generate: fromLevels('exponential-equation', equationLevels),
};
