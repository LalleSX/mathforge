import { describe, expect, it } from 'vitest';
import { parseBackup } from './backup.ts';

const attempt = {
  id: 7, at: 1_750_000_000_000, generator: 'derivative', difficulty: 2, seed: 7, skills: ['diff.power'], outcome: 'correct', quality: 1,
  hintsUsed: 0, hintsAvailable: 3, retries: 0, durationMs: 12_000, answer: '2x', context: 'practice',
};
const item = { generator: 'derivative', difficulty: 4, seed: 99, answers: ['2x', ''], ms: 61_000 };
const exam = {
  startedAt: 1_750_000_000_000, exam: 'short', set: 17, timing: 'extra', markedAt: 1_750_001_000_000,
  parts: [
    { aids: false, minutes: 20, startedAt: 1_750_000_000_000, finishedAt: 1_750_000_900_000, items: [{ ...item, mark: { points: 0.5, possible: 2 } }] },
    { aids: true, minutes: 20, startedAt: null, finishedAt: null, items: [item] },
  ],
};
const withItem = (patch: object) => ({ exams: [{ ...exam, parts: [{ ...exam.parts[0], items: [{ ...item, ...patch }] }] }] });
const valid = {
  format: 'mathforge-v1',
  exportedAt: '2026-01-01T12:00:00.000Z',
  attempts: [attempt],
  mastery: [{ skillId: 'diff.power', attempts: 1, correct: 1, score: 0.6, box: 1, dueAt: 1_750_086_400_000, lastPracticedAt: 1_750_000_000_000 }],
  lessons: [{ lessonId: 'derivative-concept', sectionsSeen: ['secant'], lastSection: 'secant', completed: false, timeMs: 6000, updatedAt: 1 }],
  activity: [{ day: '2026-01-01', kind: 'learn', ms: 6000 }],
  bookmarks: [{ formulaId: 'chain-rule', createdAt: 1 }],
  predictions: [{ key: 'derivative-concept:slope', choice: 0, correct: true, at: 1 }],
  exams: [exam],
};
const read = (patch: object) => parseBackup(JSON.stringify({ ...valid, ...patch }));

describe('parseBackup', () => {
  it('reads an exported file and drops row ids and unknown fields', () => {
    const backup = read({ attempts: [{ ...attempt, extra: '<script>' }] })!;
    const { id: _id, ...row } = attempt;
    expect(backup.attempts).toEqual([row]);
    expect(backup.mastery).toEqual(valid.mastery);
    expect(backup.lessons).toEqual(valid.lessons);
    expect(backup.activity).toEqual(valid.activity);
    expect(backup.bookmarks).toEqual(valid.bookmarks);
    expect(backup.predictions).toEqual(valid.predictions);
    expect(backup.exams).toEqual(valid.exams);
  });
  it('reads a file from before the mock exams', () => {
    expect(read({ exams: undefined })!.exams).toEqual([]);
  });
  it('keeps attempts without evidence and recognised mistakes', () => {
    const backup = read({ attempts: [{ ...attempt, quality: null, outcome: 'undetermined' }, { ...attempt, outcome: 'incorrect', quality: 0, mistakeId: 'power-kept' }] })!;
    expect(backup.attempts[0]!.quality).toBeNull();
    expect(backup.attempts[1]!.mistakeId).toBe('power-kept');
  });
  it.each([
    ['text that is not JSON', 'hej'],
    ['JSON that is not an object', '42'],
    ['null', 'null'],
    ['another format', JSON.stringify({ ...valid, format: 'something-else' })],
  ])('rejects %s', (_name, json) => expect(parseBackup(json)).toBeNull());
  it.each([
    ['a missing table', { lessons: undefined }],
    ['a row that is not an object', { attempts: [null] }],
    ['an unknown outcome', { attempts: [{ ...attempt, outcome: 'great' }] }],
    ['an impossible level', { attempts: [{ ...attempt, difficulty: 9 }] }],
    ['a time that is text', { attempts: [{ ...attempt, at: 'yesterday' }] }],
    ['a score above one', { mastery: [{ ...valid.mastery[0], score: 2 }] }],
    ['a malformed day', { activity: [{ day: '1/1', kind: 'learn', ms: 1 }] }],
    ['an exam without parts', { exams: [{ ...exam, parts: undefined }] }],
    ['an unknown time limit', { exams: [{ ...exam, timing: 'double' }] }],
    ['more points than possible', withItem({ mark: { points: 3, possible: 2 } })],
    ['an answer that is not text', withItem({ answers: [2] })],
    ['two rows with the same key', { bookmarks: [valid.bookmarks[0], valid.bookmarks[0]] }],
  ])('rejects %s', (_name, patch) => expect(read(patch)).toBeNull());
});
