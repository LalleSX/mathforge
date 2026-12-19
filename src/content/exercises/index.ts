import type { Difficulty, ExerciseGenerator } from '@/engine/generation/types.ts';
import { differenceQuotientGenerator } from './difference-quotient.ts';
import { derivativeGenerator, derivativeValueGenerator, tangentGenerator } from './derivatives.ts';

/** All exercise generators, by id. Adding a generator here makes it available everywhere. */
export const generators: readonly ExerciseGenerator[] = [derivativeGenerator, derivativeValueGenerator, tangentGenerator, differenceQuotientGenerator];

export const generatorById = new Map(generators.map((g) => [g.id, g]));

/** Where to practise a skill: the generator and the level where it first appears. */
export const practiceForSkill: Readonly<Record<string, { generator: string; difficulty: Difficulty }>> = {
  'diff.concept': { generator: 'difference-quotient', difficulty: 1 },
  'diff.linearity': { generator: 'derivative', difficulty: 1 },
  'diff.power': { generator: 'derivative', difficulty: 1 },
  'diff.elementary': { generator: 'derivative', difficulty: 2 },
  'diff.product': { generator: 'derivative', difficulty: 3 },
  'diff.quotient': { generator: 'derivative', difficulty: 3 },
  'diff.chain': { generator: 'derivative', difficulty: 4 },
  'diff.value': { generator: 'derivative-value', difficulty: 2 },
  'diff.tangent': { generator: 'tangent-line', difficulty: 2 },
};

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
