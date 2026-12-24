/**
 * Skill mastery and spaced repetition. Pure functions over plain records so
 * they can be tested and stored anywhere.
 */

export type AttemptOutcome = 'correct' | 'correct-unverified' | 'approximate' | 'incomplete' | 'incorrect' | 'undetermined' | 'revealed';

export interface AttemptEvidence {
  readonly outcome: AttemptOutcome;
  readonly hintsUsed: number;
  readonly hintsAvailable: number;
  /** Checks that were incorrect before the final outcome. */
  readonly retries?: number;
  readonly at: number; // epoch ms
}

export interface MasteryRecord {
  readonly skillId: string;
  readonly attempts: number;
  readonly correct: number;
  /** Exponentially weighted performance in [0, 1]. */
  readonly score: number;
  /** Leitner box 1–5; 0 = not yet scheduled. */
  readonly box: number;
  /** Epoch ms when the skill is due for repetition. */
  readonly dueAt: number;
  readonly lastPracticedAt: number;
}

export const ALPHA = 0.3;
/** Days until the next review per Leitner box (index = box). */
export const BOX_INTERVAL_DAYS = [0, 1, 2, 4, 8, 16] as const;
const DAY = 24 * 60 * 60 * 1000;

/** Quality of one attempt in [0, 1]; null means "no evidence" (e.g. undetermined). */
export function attemptQuality(e: AttemptEvidence): number | null {
  const hintPenalty = e.hintsAvailable > 0 ? (0.4 * Math.min(e.hintsUsed, e.hintsAvailable)) / e.hintsAvailable : 0;
  switch (e.outcome) {
    case 'correct':
    case 'correct-unverified':
      return Math.max(0.3, 1 - hintPenalty - 0.25 * (e.retries ?? 0));
    case 'approximate':
    case 'incomplete':
      return 0.5 - hintPenalty / 2;
    case 'incorrect':
    case 'revealed':
      return 0;
    case 'undetermined':
      return null;
  }
}

export function emptyRecord(skillId: string): MasteryRecord {
  return { skillId, attempts: 0, correct: 0, score: 0, box: 0, dueAt: 0, lastPracticedAt: 0 };
}

export function updateMastery(record: MasteryRecord, evidence: AttemptEvidence): MasteryRecord {
  const q = attemptQuality(evidence);
  if (q === null) return record;
  const score = record.attempts === 0 ? q * 0.6 : record.score * (1 - ALPHA) + q * ALPHA;
  let box = record.box;
  if (q >= 0.8) box = Math.min(5, box + 1);
  else if (q < 0.5) box = 1;
  else box = Math.max(1, box);
  return {
    skillId: record.skillId,
    attempts: record.attempts + 1,
    correct: record.correct + (q >= 0.8 ? 1 : 0),
    score,
    box,
    dueAt: evidence.at + BOX_INTERVAL_DAYS[box as 0 | 1 | 2 | 3 | 4 | 5] * DAY,
    lastPracticedAt: evidence.at,
  };
}

export type MasteryLevel = 'new' | 'learning' | 'practised' | 'secure';

export function masteryLevel(r: MasteryRecord | undefined): MasteryLevel {
  if (!r || r.attempts === 0) return 'new';
  if (r.score >= 0.75 && r.attempts >= 5 && r.box >= 3) return 'secure';
  if (r.score >= 0.45) return 'practised';
  return 'learning';
}

export function isDue(r: MasteryRecord, now: number): boolean {
  return r.attempts > 0 && r.dueAt <= now;
}
