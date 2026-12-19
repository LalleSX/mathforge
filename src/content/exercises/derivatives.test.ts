import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { compile } from '@/engine/expressions/evaluate.ts';
import { createLatexParser, parseAnswer } from '@/engine/expressions/parseLatex.ts';
import { DIFFICULTIES } from '@/engine/generation/types.ts';
import { validateAnswer } from '@/engine/validation/answer.ts';
import { checkEquivalence } from '@/engine/validation/equivalence.ts';
import { skills } from '../skills.ts';
import { generatorById, generators, practiceForSkill, seedForSkill } from './index.ts';

const SEEDS = Array.from({ length: 40 }, (_, i) => 1000 + i * 7919);
const parser = createLatexParser(new LatexSyntax());

it.each(skills)('opens an exercise using $id, including at the fallback seed', ({ id }) => {
  const target = practiceForSkill[id]!;
  const generator = generatorById.get(target.generator)!;
  expect(generator.skills).toContain(id);
  expect(generator.difficulties).toContain(target.difficulty);
  expect(seedForSkill(generator, target.difficulty, id, 0)).toBeLessThan(16);
  for (const startingSeed of [0, 7, 42, 812, 4095]) {
    const seed = seedForSkill(generator, target.difficulty, id, startingSeed);
    expect(generator.generate(seed, target.difficulty).skills).toContain(id);
  }
});

describe.each(generators.map((g) => [g.id, g] as const))('generator %s', (_id, generator) => {
  it('is deterministic in (seed, difficulty)', () => {
    for (const d of generator.difficulties) {
      const a = generator.generate(42, d);
      const b = generator.generate(42, d);
      expect(a.given).toBe(b.given);
      expect(a.answerLatex).toBe(b.answerLatex);
    }
  });

  it.each(DIFFICULTIES.filter((d) => generator.difficulties.includes(d)))('produces well-formed exercises at difficulty %i', (d) => {
    for (const seed of SEEDS) {
      const ex = generator.generate(seed, d);
      // The expected answer validates as correct against itself (proved, not sampled).
      expect(validateAnswer(ex.answer, ex.answer.expected).status, `${ex.given} → ${ex.answerLatex}`).toBe('correct');
      // The formula a learner can copy from the solution must also validate.
      expect(ex.answerName.trim()).toBeTruthy();
      const parsed = parseAnswer(parser, ex.answerLatex, ex.answerLabel);
      expect(parsed.ok ? validateAnswer(ex.answer, parsed.expr).status : parsed.error, ex.answerLatex).toBe('correct');
      // Every recorded mistake really is wrong, and is recognised as that mistake.
      for (const m of ex.answer.mistakes ?? []) {
        expect(checkEquivalence(ex.answer.expected, m.expr).result.verdict).toBe('different');
        expect(ex.mistakeExplanations[m.id], m.id).toBeTruthy();
      }
      // Numbers are finite where the exercise is posed.
      if (ex.answer.kind === 'number') expect(Number.isFinite(compile(ex.answer.expected)(0)), ex.answerLatex).toBe(true);
      expect(ex.hints.length).toBeGreaterThanOrEqual(2);
      expect(ex.skills.length).toBeGreaterThan(0);
      expect(ex.answerLatex).not.toMatch(/NaN|undefined/);
    }
  });

  it('varies with the seed', () => {
    const givens = new Set(SEEDS.map((s) => generator.generate(s, generator.difficulties[0]!).given));
    expect(givens.size).toBeGreaterThan(10);
  });
});
