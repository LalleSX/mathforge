import { describe, expect, it } from 'vitest';
import { nextDifficulty } from './adaptive.ts';
import type { AttemptEvidence } from './mastery.ts';
import { attemptQuality, emptyRecord, isDue, masteryLevel, updateMastery } from './mastery.ts';
import { recommend } from './recommend.ts';

const DAY = 86_400_000;
const ev = (outcome: AttemptEvidence['outcome'], at = 0, hintsUsed = 0): AttemptEvidence => ({ outcome, hintsUsed, hintsAvailable: 3, at });

describe('mastery', () => {
  it('rates attempts', () => {
    expect(attemptQuality(ev('correct'))).toBe(1);
    expect(attemptQuality(ev('correct', 0, 3))).toBeCloseTo(0.6);
    expect(attemptQuality({ ...ev('correct'), retries: 1 })).toBeCloseTo(0.75);
    expect(attemptQuality(ev('incorrect'))).toBe(0);
    expect(attemptQuality(ev('undetermined'))).toBeNull();
  });

  it('does not change on undetermined evidence', () => {
    const r = emptyRecord('s');
    expect(updateMastery(r, ev('undetermined'))).toBe(r);
  });

  it('moves through Leitner boxes and schedules reviews', () => {
    let r = emptyRecord('s');
    for (let i = 0; i < 6; i++) r = updateMastery(r, ev('correct', i * DAY));
    expect(r.box).toBe(5);
    expect(r.dueAt).toBe(5 * DAY + 16 * DAY);
    expect(masteryLevel(r)).toBe('secure');
    r = updateMastery(r, ev('incorrect', 6 * DAY));
    expect(r.box).toBe(1);
    expect(isDue(r, 6 * DAY + DAY)).toBe(true);
    expect(masteryLevel(emptyRecord('x'))).toBe('new');
  });
});

describe('adaptive difficulty', () => {
  it('moves up after three strong answers and down after two failures', () => {
    expect(nextDifficulty([], [1, 2, 3])).toBe(1);
    const strong = [1, 1, 1].map(() => ({ difficulty: 2 as const, quality: 1 }));
    expect(nextDifficulty(strong, [1, 2, 3])).toBe(3);
    expect(nextDifficulty(strong, [1, 2])).toBe(2);
    const weak = [{ difficulty: 3 as const, quality: 0 }, { difficulty: 3 as const, quality: 0 }];
    expect(nextDifficulty(weak, [1, 2, 3])).toBe(2);
    expect(nextDifficulty([{ difficulty: 2 as const, quality: 1 }, { difficulty: 2 as const, quality: 0 }], [1, 2, 3])).toBe(2);
  });
});

describe('recommendations', () => {
  const lessons = [
    { id: 'a', prerequisites: [], skills: ['s1'], sectionCount: 4 },
    { id: 'b', prerequisites: ['a'], skills: ['s2'], sectionCount: 5 },
  ];
  it('starts with the first lesson for a new learner', () => {
    expect(recommend(lessons, new Map(), [], 0)).toEqual([{ kind: 'start-lesson', lessonId: 'a' }]);
  });
  it('leads around review material until the main path is done', () => {
    const withReview = [{ id: 'r', prerequisites: [], skills: ['s0'], sectionCount: 3, review: true }, ...lessons];
    expect(recommend(withReview, new Map(), [], 0)).toEqual([{ kind: 'start-lesson', lessonId: 'a' }]);
    const finished = new Map(['a', 'b'].map((id) => [id, { completed: true, sectionsSeen: 4, updatedAt: 1 }]));
    expect(recommend(withReview, finished, [], 0)).toContainEqual({ kind: 'start-lesson', lessonId: 'r' });
    const reading = new Map([['r', { completed: false, sectionsSeen: 1, updatedAt: 1 }]]);
    expect(recommend(withReview, reading, [], 0)[0]).toMatchObject({ kind: 'continue-lesson', lessonId: 'r' });
  });
  it('still recommends a skill whose only stored record has no evidence', () => {
    const progress = new Map([['a', { completed: true, sectionsSeen: 4, updatedAt: 1 }]]);
    expect(recommend(lessons, progress, [emptyRecord('s1')], 1)).toContainEqual({ kind: 'practice-skill', skillId: 's1', reason: 'new' });
  });
  it('prioritises due reviews, then the lesson in progress', () => {
    const progress = new Map([
      ['a', { completed: true, sectionsSeen: 4, updatedAt: 1 }],
      ['b', { completed: false, sectionsSeen: 2, updatedAt: 2 }],
    ]);
    const m = { ...emptyRecord('s1'), attempts: 3, score: 0.9, box: 2, dueAt: 10 };
    const recs = recommend(lessons, progress, [m], 20);
    expect(recs[0]).toEqual({ kind: 'review', skills: ['s1'] });
    expect(recs[1]).toMatchObject({ kind: 'continue-lesson', lessonId: 'b' });
  });
});
