import type { LatexParser, LatexParseResult } from '../expressions/parseLatex.ts';
import { createRng } from '../generation/random.ts';
import type { Difficulty, ExerciseInstance, ExerciseKey, RichText } from '../generation/types.ts';
import type { AnswerValidation } from '../validation/answer.ts';
import { statusRank, validateAnswers, weakest } from '../validation/answer.ts';
import { readAnswer } from '../validation/read.ts';
import type { AttemptOutcome } from './mastery.ts';

/**
 * Mock exams. A blueprint says what a set can contain and its number decides
 * which exercises are drawn, so the same number gives everyone the same set.
 * Everything here is pure; the app stores the clock and the answers.
 */

/** The exercises one question can be drawn from. */
export type ExamSlot = ReadonlyArray<readonly [generator: string, difficulty: Difficulty]>;

export interface ExamPart {
  /** Whether the learner may use a formula sheet and tools. Without them, every answer is exact. */
  readonly aids: boolean;
  readonly minutes: number;
  readonly slots: readonly ExamSlot[];
}

export interface ExamBlueprint {
  readonly id: string;
  readonly title: string;
  readonly description: RichText;
  readonly parts: readonly ExamPart[];
}

/** Set numbers are short enough to say aloud, so a study group can agree on one. */
export const MAX_SET = 9999;
export const isSetNumber = (n: number): boolean => Number.isInteger(n) && n >= 1 && n <= MAX_SET;

/** The exercises in one numbered set, part by part. */
export function drawExam(blueprint: ExamBlueprint, set: number): ExerciseKey[][] {
  const rng = createRng(set);
  const drawn = new Set<string>();
  return blueprint.parts.map((part) => part.slots.map((slot) => {
    // Slots may overlap. Prefer a type of exercise that is not in the set yet.
    const fresh = slot.filter(([generator, difficulty]) => !drawn.has(`${generator} ${difficulty}`));
    const [generator, difficulty] = rng.pick(fresh.length > 0 ? fresh : slot);
    drawn.add(`${generator} ${difficulty}`);
    return { generator, difficulty, seed: rng.int(0, 2 ** 31 - 1) };
  }));
}

// ---------- Time ----------

export type ExamTiming = 'normal' | 'extra' | 'none';
const TIME_FACTOR: Readonly<Record<ExamTiming, number>> = { normal: 1, extra: 1.25, none: Infinity };

export interface PartClock {
  readonly minutes: number;
  readonly startedAt: number | null;
  readonly finishedAt: number | null;
}

/** Whole minutes allowed for a part. Infinite without a time limit. */
export const allowedMinutes = (minutes: number, timing: ExamTiming): number => Math.ceil(minutes * TIME_FACTOR[timing]);

/** When a started part ends, or null when it has not started or has no time limit. */
export function deadline(part: PartClock, timing: ExamTiming): number | null {
  if (part.startedAt === null || timing === 'none') return null;
  return part.startedAt + allowedMinutes(part.minutes, timing) * 60_000;
}

export type ExamStage =
  /** The next part starts when the learner says so. */
  | { readonly kind: 'ready'; readonly part: number }
  | { readonly kind: 'running'; readonly part: number }
  | { readonly kind: 'handed-in' };

export function examStage(parts: readonly PartClock[]): ExamStage {
  const part = parts.findIndex((p) => p.finishedAt === null);
  if (part < 0) return { kind: 'handed-in' };
  return { kind: parts[part]!.startedAt === null ? 'ready' : 'running', part };
}

// ---------- Marking ----------

export type MarkedAnswer =
  | { readonly state: 'blank' }
  | { readonly state: 'unreadable'; readonly problem: Exclude<LatexParseResult, { readonly ok: true }> }
  | { readonly state: 'checked'; readonly validation: AnswerValidation };

export interface Mark {
  readonly answers: readonly MarkedAnswer[];
  readonly points: number;
  /** One point for each answer that could be judged. */
  readonly possible: number;
  /** What the answers say about the learner's skills. Null when there is nothing to go by. */
  readonly outcome: AttemptOutcome | null;
  readonly mistakeId?: string;
}

function points(v: AnswerValidation): number {
  switch (v.status) {
    case 'correct':
    case 'correct-unverified':
      return 1;
    case 'approximate':
    case 'incomplete':
      // Right, but not in the form asked for. The same root twice is not two answers.
      return v.issue === 'duplicate' ? 0 : 0.5;
    case 'incorrect':
    case 'undetermined':
      return 0;
  }
}

export function markExercise(parser: LatexParser, exercise: ExerciseInstance, entered: readonly string[]): Mark {
  const { answers, unordered = false } = exercise;
  const read = answers.map((answer, i) => readAnswer(parser, entered[i] ?? '', answer));
  const given = read.flatMap((r, i) => (r.ok ? [{ i, expr: r.expr }] : []));
  // An unordered answer may match any of the solutions, also when another field is empty.
  const results = validateAnswers(unordered ? answers : given.map(({ i }) => answers[i]!), given.map(({ expr }) => expr), unordered);
  const validations = new Map(given.map(({ i }, k) => [i, results[k]!]));
  const marked = read.map((r, i): MarkedAnswer => {
    if (r.ok) return { state: 'checked', validation: validations.get(i)! };
    return r.error === 'empty' ? { state: 'blank' } : { state: 'unreadable', problem: r };
  });

  let outcome: AttemptOutcome | null = null;
  if (results.length > 0) {
    const { status } = weakest(results);
    outcome = results.length < answers.length && statusRank(status) > statusRank('incomplete') ? 'incomplete' : status;
  }
  const mistakeId = results.find((r) => r.mistakeId)?.mistakeId;
  return {
    answers: marked,
    points: results.reduce((sum, r) => sum + points(r), 0),
    // An answer MathForge cannot judge counts neither for nor against the learner.
    possible: answers.length - results.filter((r) => r.status === 'undetermined').length,
    outcome,
    ...(mistakeId ? { mistakeId } : {}),
  };
}

export interface Score {
  readonly points: number;
  readonly possible: number;
}

export function total(scores: Iterable<Score>): Score {
  let points = 0;
  let possible = 0;
  for (const s of scores) {
    points += s.points;
    possible += s.possible;
  }
  return { points, possible };
}
