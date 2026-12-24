import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { add, div, I, mul, num, sqrt } from '../expressions/expr.ts';
import { createLatexParser } from '../expressions/parseLatex.ts';
import type { ExerciseAnswer, ExerciseInstance } from '../generation/types.ts';
import type { ExamBlueprint } from './exam.ts';
import { allowedMinutes, deadline, drawExam, examStage, isSetNumber, markExercise, MAX_SET, total } from './exam.ts';

const parser = createLatexParser(new LatexSyntax());

const exercise = (answers: Partial<ExerciseAnswer>[], unordered = false): ExerciseInstance => ({
  key: { generator: 'test', difficulty: 1, seed: 1 },
  prompt: '',
  answers: answers.map((a, i) => ({ kind: 'number', label: `x_{${i + 1}} =`, name: `Løsning ${i + 1}`, latex: '', expected: num(0), ...a })),
  unordered,
  hints: [],
  solution: [],
  skills: [],
  mistakeExplanations: {},
});

describe('drawing a set', () => {
  const blueprint: ExamBlueprint = {
    id: 'test',
    title: 'Test',
    description: '',
    parts: [
      { aids: false, minutes: 10, slots: [[['a', 1], ['a', 2]], [['a', 1], ['a', 2]]] },
      { aids: true, minutes: 20, slots: [[['b', 1]], [['b', 1]], [['a', 1], ['c', 3]]] },
    ],
  };

  it('gives the same exercises for the same number and other exercises for other numbers', () => {
    expect(drawExam(blueprint, 17)).toEqual(drawExam(blueprint, 17));
    const sets = Array.from({ length: 200 }, (_, i) => JSON.stringify(drawExam(blueprint, i + 1)));
    expect(new Set(sets).size).toBe(200);
  });

  it('takes one exercise from each slot and avoids repeating a type when it can', () => {
    for (let set = 1; set <= 50; set++) {
      const [first, second] = drawExam(blueprint, set);
      expect(first!.map((k) => k.difficulty).sort()).toEqual([1, 2]);
      expect(second!.map((k) => k.generator)).toEqual(['b', 'b', 'c']);
      // The only choice in the second slot is a repetition, but with other numbers.
      expect(second![0]!.seed).not.toBe(second![1]!.seed);
    }
  });

  it('accepts whole set numbers in range', () => {
    expect([1, 17, MAX_SET].every(isSetNumber)).toBe(true);
    expect([0, -1, 1.5, MAX_SET + 1, NaN].some(isSetNumber)).toBe(false);
  });
});

describe('time', () => {
  const part = { minutes: 40, startedAt: 1_000_000, finishedAt: null };
  it('adds the minutes of the part, with extra time or none at all', () => {
    expect(deadline(part, 'normal')).toBe(1_000_000 + 40 * 60_000);
    expect(deadline(part, 'extra')).toBe(1_000_000 + 50 * 60_000);
    expect(deadline(part, 'none')).toBeNull();
    expect(deadline({ ...part, startedAt: null }, 'normal')).toBeNull();
    // 25 % of 15 minutes is rounded up to whole minutes.
    expect(allowedMinutes(15, 'extra')).toBe(19);
  });
  it('goes through the parts one at a time', () => {
    const waiting = { ...part, startedAt: null };
    const done = { ...part, finishedAt: 2_000_000 };
    expect(examStage([part, waiting])).toEqual({ kind: 'running', part: 0 });
    expect(examStage([done, waiting])).toEqual({ kind: 'ready', part: 1 });
    expect(examStage([done, part])).toEqual({ kind: 'running', part: 1 });
    expect(examStage([done, done])).toEqual({ kind: 'handed-in' });
  });
});

describe('marking', () => {
  const half = exercise([{ expected: div(num(1), num(2)), exact: true }]);

  it('gives a point for a right answer and nothing for a wrong one', () => {
    expect(markExercise(parser, half, ['\\frac12'])).toMatchObject({ points: 1, possible: 1, outcome: 'correct' });
    expect(markExercise(parser, half, ['2'])).toMatchObject({ points: 0, possible: 1, outcome: 'incorrect' });
  });

  it('gives half a point when only the form is missing', () => {
    expect(markExercise(parser, half, ['0{,}5'])).toMatchObject({ points: 0.5, possible: 1, outcome: 'approximate' });
  });

  it('separates an empty field from one that cannot be read, and takes neither as evidence', () => {
    expect(markExercise(parser, half, [''])).toMatchObject({ answers: [{ state: 'blank' }], points: 0, possible: 1, outcome: null });
    expect(markExercise(parser, half, [])).toMatchObject({ answers: [{ state: 'blank' }], outcome: null });
    expect(markExercise(parser, half, ['\\frac{1}{'])).toMatchObject({ answers: [{ state: 'unreadable', problem: { error: 'syntax' } }], points: 0, possible: 1, outcome: null });
  });

  it('counts each answer, and never calls an exercise with a missing answer right', () => {
    const two = exercise([{ expected: num(3) }, { expected: num(4) }]);
    expect(markExercise(parser, two, ['3', '4'])).toMatchObject({ points: 2, possible: 2, outcome: 'correct' });
    expect(markExercise(parser, two, ['3', ''])).toMatchObject({ points: 1, possible: 2, outcome: 'incomplete' });
    expect(markExercise(parser, two, ['', '4'])).toMatchObject({ points: 1, possible: 2, answers: [{ state: 'blank' }, { state: 'checked' }] });
    expect(markExercise(parser, two, ['', '3'])).toMatchObject({ points: 0, possible: 2, outcome: 'incorrect' });
  });

  it('finds the solutions of a set in any order and in any field', () => {
    const roots = exercise([{ expected: mul(num(2), I), complex: true }, { expected: mul(num(-2), I), complex: true }, { expected: num(5), complex: true }], true);
    expect(markExercise(parser, roots, ['5', '2i', '-2i'])).toMatchObject({ points: 3, possible: 3, outcome: 'correct' });
    expect(markExercise(parser, roots, ['', '5', ''])).toMatchObject({ points: 1, possible: 3, outcome: 'incomplete' });
    // The same root twice is one answer.
    expect(markExercise(parser, roots, ['5', '5', '2i'])).toMatchObject({ points: 2, possible: 3, outcome: 'incomplete' });
  });

  it('leaves out an answer it cannot judge', () => {
    const complex = exercise([{ expected: add(num(1), mul(num(2), I)), complex: true }]);
    expect(markExercise(parser, complex, ['1+\\sqrt{-4}'])).toMatchObject({ points: 0, possible: 0, outcome: 'undetermined' });
  });

  it('marks a choice and passes on a recognised mistake', () => {
    const choice = exercise([{ kind: 'choice', expected: num(2), options: [{ text: 'A' }, { text: 'B' }, { text: 'C' }], mistakes: [{ id: 'mixedUp', expr: num(1) }] }]);
    expect(markExercise(parser, choice, ['2'])).toMatchObject({ points: 1, outcome: 'correct' });
    expect(markExercise(parser, choice, ['1'])).toMatchObject({ points: 0, outcome: 'incorrect', mistakeId: 'mixedUp' });
    expect(markExercise(parser, choice, ['7'])).toMatchObject({ points: 0, outcome: null, answers: [{ state: 'blank' }] });
  });

  it('keeps an exact root exact', () => {
    const root = exercise([{ expected: sqrt(num(2)), exact: true }]);
    expect(markExercise(parser, root, ['\\sqrt2'])).toMatchObject({ points: 1 });
    expect(markExercise(parser, root, ['1{,}414'])).toMatchObject({ points: 0.5, outcome: 'approximate' });
  });

  it('adds up scores', () => {
    expect(total([{ points: 1, possible: 2 }, { points: 0.5, possible: 1 }])).toEqual({ points: 1.5, possible: 3 });
    expect(total([])).toEqual({ points: 0, possible: 0 });
  });
});
