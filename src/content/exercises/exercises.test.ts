import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { skills } from '../skills.ts';
import { exerciseTypes, practiceForSkill } from './catalog.ts';
import { generatorById, generators, mistakeRecords, mistakeText, seedForSkill } from './index.ts';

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

it('has one generator for every entry in the catalogue, in the same order', () => {
  expect(generators.map((g) => g.id)).toEqual(exerciseTypes.map((e) => e.id));
});

it.each([...new Set(generators.map((g) => g.topic))])('the generators of %s have a test file', (topic) => {
  expect(existsSync(new URL(`./${topic}.test.ts`, import.meta.url))).toBe(true);
});

it('gives every generator and every mistake its own id', () => {
  expect(generatorById.size).toBe(generators.length);
  // A shared id would replace the explanation of another chapter's mistake.
  expect(Object.keys(mistakeText)).toHaveLength(mistakeRecords.reduce((n, r) => n + Object.keys(r).length, 0));
});
