import { describe, expect, it } from 'vitest';
import { drawExam } from '@/engine/assessment/exam.ts';
import type { ExerciseAnswer } from '@/engine/generation/types.ts';
import { exams } from './exams.ts';
import { generatorById } from './exercises/index.ts';
import { richTextRenders } from './latexChecks.ts';

/** 0,5 for 1/2 is exact, so a level may accept it without asking anyone to round. */
const needsRounding = ({ decimals, expected }: ExerciseAnswer): boolean =>
  decimals !== undefined && !(expected.kind === 'num' && 10n ** BigInt(decimals) % expected.value.d === 0n);

describe('mock exams', () => {
  it('have unique ids that do not collide with the page of a running exam', () => {
    const ids = exams.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('session');
  });

  describe.each(exams.map((e) => [e.id, e] as const))('%s', (_id, exam) => {
    it('draws from levels that exist and has readable text', () => {
      richTextRenders([exam.description]);
      for (const part of exam.parts) {
        expect(part.slots.length).toBeGreaterThan(0);
        for (const [generator, difficulty] of part.slots.flat()) expect(generatorById.get(generator)?.difficulties, generator).toContain(difficulty);
      }
    });

    it('asks only for exact answers without aids and leaves time to think', () => {
      for (let set = 1; set <= 20; set++) {
        const parts = drawExam(exam, set);
        parts.forEach((keys, p) => {
          const { aids, minutes } = exam.parts[p]!;
          const exercises = keys.map((k) => generatorById.get(k.generator)!.generate(k.seed, k.difficulty));
          if (!aids) for (const ex of exercises) expect(ex.answers.some(needsRounding), `${ex.key.generator} ${ex.key.difficulty}`).toBe(false);
          expect(minutes / exercises.length).toBeGreaterThanOrEqual(4);
          // A question that turns up twice in one set tests nothing new.
          expect(new Set(exercises.map((ex) => `${ex.prompt}${ex.given ?? ''}`)).size).toBe(exercises.length);
        });
      }
    });
  });
});
