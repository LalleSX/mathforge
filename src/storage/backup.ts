import type { ExamTiming } from '@/engine/assessment/exam.ts';
import type { AttemptOutcome, MasteryRecord } from '@/engine/assessment/mastery.ts';
import type { Difficulty } from '@/engine/generation/types.ts';
import type { ActivityRow, AttemptRow, BookmarkRow, ExamItemRow, ExamPartRow, ExamRow, LessonProgressRow, PredictionRow } from './db.ts';

/**
 * Reading an exported file back. The file comes from outside the app, so every
 * field is checked and copied; anything unexpected rejects the whole file
 * rather than leaving the learner with half of their history.
 */
export interface Backup {
  readonly attempts: readonly Omit<AttemptRow, 'id'>[];
  readonly mastery: readonly MasteryRecord[];
  readonly lessons: readonly LessonProgressRow[];
  readonly activity: readonly ActivityRow[];
  readonly bookmarks: readonly BookmarkRow[];
  readonly predictions: readonly PredictionRow[];
  readonly exams: readonly ExamRow[];
}

export const BACKUP_FORMAT = 'mathforge-v1';

type Json = Record<string, unknown>;
class InvalidBackup extends Error {}

const OUTCOMES: readonly AttemptOutcome[] = ['correct', 'correct-unverified', 'approximate', 'incomplete', 'incorrect', 'undetermined', 'revealed'];
const KINDS: readonly ActivityRow['kind'][] = ['learn', 'practice', 'exam', 'explore', 'formulas'];
const CONTEXTS: readonly AttemptRow['context'][] = ['practice', 'lesson', 'exam'];
const DIFFICULTIES: readonly Difficulty[] = [1, 2, 3, 4, 5];
const TIMINGS: readonly ExamTiming[] = ['normal', 'extra', 'none'];

function fail(): never {
  throw new InvalidBackup();
}

const text = (v: unknown): string => (typeof v === 'string' ? v : fail());
const flag = (v: unknown): boolean => (typeof v === 'boolean' ? v : fail());
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(text) : fail());
/** Times, counts and scores are never negative. */
const amount = (v: unknown, max = Number.MAX_SAFE_INTEGER): number => (typeof v === 'number' && v >= 0 && v <= max ? v : fail());
const count = (v: unknown, max?: number): number => (Number.isInteger(v) ? amount(v, max) : fail());
const oneOf = <T>(options: readonly T[], v: unknown): T => options.find((o) => o === v) ?? fail();
const optional = <T>(v: unknown, read: (v: unknown) => T): T | null => (v === null || v === undefined ? null : read(v));

function rows<T>(source: Json, key: string, read: (row: Json) => T, id?: (row: T) => string): T[] {
  const list = source[key];
  if (!Array.isArray(list)) return fail();
  const out = list.map((row: unknown) => (typeof row === 'object' && row !== null ? read(row as Json) : fail()));
  if (id && new Set(out.map(id)).size !== out.length) fail();
  return out;
}

const examItem = (r: Json): ExamItemRow => {
  const mark = optional(r.mark, (v) => (typeof v === 'object' && v !== null ? (v as Json) : fail()));
  return {
    generator: text(r.generator),
    difficulty: oneOf(DIFFICULTIES, r.difficulty),
    seed: count(r.seed),
    answers: strings(r.answers),
    ms: amount(r.ms),
    ...(mark === null ? {} : { mark: { points: amount(mark.points, count(mark.possible)), possible: count(mark.possible) } }),
  };
};

const examPart = (r: Json): ExamPartRow => ({
  aids: flag(r.aids),
  minutes: amount(r.minutes),
  startedAt: optional(r.startedAt, amount),
  finishedAt: optional(r.finishedAt, amount),
  items: rows(r, 'items', examItem),
});

export function parseBackup(json: string): Backup | null {
  try {
    const source = JSON.parse(json) as Json | null;
    if (typeof source !== 'object' || source === null || source.format !== BACKUP_FORMAT) return null;
    return {
      attempts: rows(source, 'attempts', (r) => {
        const mistakeId = optional(r.mistakeId, text);
        return {
          at: amount(r.at),
          generator: text(r.generator),
          difficulty: oneOf(DIFFICULTIES, r.difficulty),
          seed: count(r.seed),
          skills: strings(r.skills),
          outcome: oneOf(OUTCOMES, r.outcome),
          quality: optional(r.quality, (v) => amount(v, 1)),
          hintsUsed: count(r.hintsUsed),
          hintsAvailable: count(r.hintsAvailable),
          retries: count(r.retries),
          ...(mistakeId === null ? {} : { mistakeId }),
          durationMs: amount(r.durationMs),
          answer: text(r.answer),
          context: oneOf(CONTEXTS, r.context),
        };
      }),
      mastery: rows(source, 'mastery', (r) => ({
        skillId: text(r.skillId),
        attempts: count(r.attempts),
        correct: count(r.correct),
        score: amount(r.score, 1),
        box: count(r.box, 5),
        dueAt: amount(r.dueAt),
        lastPracticedAt: amount(r.lastPracticedAt),
      }), (r) => r.skillId),
      lessons: rows(source, 'lessons', (r) => ({
        lessonId: text(r.lessonId),
        sectionsSeen: strings(r.sectionsSeen),
        lastSection: optional(r.lastSection, text),
        completed: flag(r.completed),
        timeMs: amount(r.timeMs),
        updatedAt: amount(r.updatedAt),
      }), (r) => r.lessonId),
      activity: rows(source, 'activity', (r) => ({
        day: /^\d{4}-\d\d-\d\d$/.test(text(r.day)) ? text(r.day) : fail(),
        kind: oneOf(KINDS, r.kind),
        ms: amount(r.ms),
      }), (r) => `${r.day} ${r.kind}`),
      bookmarks: rows(source, 'bookmarks', (r) => ({ formulaId: text(r.formulaId), createdAt: amount(r.createdAt) }), (r) => r.formulaId),
      predictions: rows(source, 'predictions', (r) => ({ key: text(r.key), choice: count(r.choice), correct: flag(r.correct), at: amount(r.at) }), (r) => r.key),
      // Files exported before the mock exams have no such table.
      exams: source.exams === undefined ? [] : rows(source, 'exams', (r): ExamRow => ({
        startedAt: amount(r.startedAt),
        exam: text(r.exam),
        set: count(r.set),
        timing: oneOf(TIMINGS, r.timing),
        markedAt: optional(r.markedAt, amount),
        parts: rows(r, 'parts', examPart),
      }), (r) => String(r.startedAt)),
    };
  } catch (err) {
    if (err instanceof InvalidBackup || err instanceof SyntaxError) return null;
    throw err;
  }
}
