import type { ExamTiming, Mark } from '@/engine/assessment/exam.ts';
import type { AttemptEvidence } from '@/engine/assessment/mastery.ts';
import { attemptQuality, emptyRecord, updateMastery } from '@/engine/assessment/mastery.ts';
import type { DailyActivity } from './activity.ts';
import type { Backup } from './backup.ts';
import { BACKUP_FORMAT } from './backup.ts';
import type { ActivityRow, AttemptRow, ExamPartRow, ExamRow } from './db.ts';
import { db } from './db.ts';

type NewAttempt = Omit<AttemptRow, 'id' | 'quality'>;

/** Store an attempt and update the mastery of every skill it practised, atomically. */
export async function recordAttempt(row: NewAttempt): Promise<void> {
  const evidence: AttemptEvidence = {
    outcome: row.outcome,
    hintsUsed: row.hintsUsed,
    hintsAvailable: row.hintsAvailable,
    retries: row.retries,
    at: row.at,
  };
  const quality = attemptQuality(evidence);
  await db.transaction('rw', db.attempts, db.mastery, async () => {
    await db.attempts.add({ ...row, quality });
    if (quality === null) return;
    for (const skillId of row.skills) {
      const current = (await db.mastery.get(skillId)) ?? emptyRecord(skillId);
      await db.mastery.put(updateMastery(current, evidence));
    }
  });
}

export async function markSectionSeen(lessonId: string, sectionId: string): Promise<void> {
  await db.transaction('rw', db.lessons, async () => {
    const row = (await db.lessons.get(lessonId)) ?? { lessonId, sectionsSeen: [], lastSection: null, completed: false, timeMs: 0, updatedAt: 0 };
    if (!row.sectionsSeen.includes(sectionId)) row.sectionsSeen = [...row.sectionsSeen, sectionId];
    row.lastSection = sectionId;
    row.updatedAt = Date.now();
    await db.lessons.put(row);
  });
}

export async function setLessonCompleted(lessonId: string, completed: boolean): Promise<void> {
  await db.transaction('rw', db.lessons, async () => {
    const row = (await db.lessons.get(lessonId)) ?? { lessonId, sectionsSeen: [], lastSection: null, completed: false, timeMs: 0, updatedAt: 0 };
    await db.lessons.put({ ...row, completed, updatedAt: Date.now() });
  });
}

export async function addActiveTime(kind: ActivityRow['kind'], elapsed: readonly DailyActivity[], lessonId?: string): Promise<void> {
  await db.transaction('rw', db.activity, db.lessons, async () => {
    for (const { day, ms } of elapsed) {
      const existing = await db.activity.get([day, kind]);
      await db.activity.put({ day, kind, ms: (existing?.ms ?? 0) + ms });
    }
    if (lessonId) {
      const ms = elapsed.reduce((sum, entry) => sum + entry.ms, 0);
      const row = await db.lessons.get(lessonId);
      if (row) await db.lessons.put({ ...row, timeMs: row.timeMs + ms });
      else await db.lessons.put({ lessonId, sectionsSeen: [], lastSection: null, completed: false, timeMs: ms, updatedAt: Date.now() });
    }
  });
}

export async function toggleBookmark(formulaId: string): Promise<boolean> {
  return db.transaction('rw', db.bookmarks, async () => {
    if (await db.bookmarks.get(formulaId)) {
      await db.bookmarks.delete(formulaId);
      return false;
    }
    await db.bookmarks.put({ formulaId, createdAt: Date.now() });
    return true;
  });
}

export async function savePrediction(key: string, choice: number, correct: boolean): Promise<void> {
  await db.predictions.put({ key, choice, correct, at: Date.now() });
}

export async function clearPrediction(key: string): Promise<void> {
  await db.predictions.delete(key);
}

// ---------- Mock exams ----------

/** Change one open exam. An exam that has been marked, or deleted in another tab, is left alone. */
async function changeExam(startedAt: number, change: (exam: ExamRow) => void): Promise<void> {
  await db.transaction('rw', db.exams, async () => {
    const exam = await db.exams.get(startedAt);
    if (!exam || exam.markedAt !== null) return;
    change(exam);
    await db.exams.put(exam);
  });
}

/** Create an exam and start the clock of its first part. The start time identifies it from then on. */
export async function startExam(exam: string, set: number, timing: ExamTiming, parts: readonly ExamPartRow[]): Promise<number> {
  const startedAt = Date.now();
  await db.exams.add({ startedAt, exam, set, timing, markedAt: null, parts: parts.map((p, i) => ({ ...p, startedAt: i === 0 ? startedAt : null })) });
  return startedAt;
}

export function startExamPart(startedAt: number, part: number): Promise<void> {
  return changeExam(startedAt, (exam) => {
    const p = exam.parts[part];
    if (p) p.startedAt ??= Date.now();
  });
}

/** Save the answers to one question and add the time spent on it. A part that is handed in cannot change. */
export function saveExamItem(startedAt: number, part: number, item: number, update: { answers?: readonly string[]; ms?: number }): Promise<void> {
  return changeExam(startedAt, (exam) => {
    const p = exam.parts[part];
    const row = p?.items[item];
    if (!p || !row || p.finishedAt !== null) return;
    if (update.answers) row.answers = [...update.answers];
    row.ms += update.ms ?? 0;
  });
}

export function handInExamPart(startedAt: number, part: number, at: number): Promise<void> {
  return changeExam(startedAt, (exam) => {
    const p = exam.parts[part];
    if (p) p.finishedAt ??= at;
  });
}

/** Drop the parts that were never started, so the exam can be marked as it is. */
export function endExamEarly(startedAt: number): Promise<void> {
  return changeExam(startedAt, (exam) => {
    exam.parts = exam.parts.filter((p) => p.startedAt !== null);
  });
}

/** A marked question, with what the skill records need to know about the exercise. */
export interface ExamItemResult {
  readonly mark: Mark;
  readonly skills: readonly string[];
  readonly hintsAvailable: number;
}

/**
 * Save the marks and let every answered question count as an attempt. Either
 * all of it is saved or nothing is, and only once, also with two tabs open.
 */
export async function recordExam(startedAt: number, results: ReadonlyArray<ReadonlyArray<ExamItemResult | null>>): Promise<void> {
  await db.transaction('rw', db.exams, db.attempts, db.mastery, async () => {
    const exam = await db.exams.get(startedAt);
    if (!exam || exam.markedAt !== null) return;
    const markedAt = Date.now();
    for (const [p, part] of exam.parts.entries()) {
      for (const [i, item] of part.items.entries()) {
        const result = results[p]?.[i];
        if (!result) continue;
        const { mark } = result;
        item.mark = { points: mark.points, possible: mark.possible };
        if (mark.outcome === null) continue;
        await recordAttempt({
          at: markedAt,
          generator: item.generator,
          difficulty: item.difficulty,
          seed: item.seed,
          skills: [...result.skills],
          outcome: mark.outcome,
          hintsUsed: 0,
          hintsAvailable: result.hintsAvailable,
          retries: 0,
          ...(mark.mistakeId ? { mistakeId: mark.mistakeId } : {}),
          durationMs: item.ms,
          answer: item.answers.filter(Boolean).join(' ,\\quad '),
          context: 'exam',
        });
      }
    }
    await db.exams.put({ ...exam, markedAt });
  });
}

export async function deleteExam(startedAt: number): Promise<void> {
  await db.exams.delete(startedAt);
}

/** Export all learning data as JSON (for backup or moving between browsers). */
export async function exportData(): Promise<string> {
  const [attempts, mastery, lessons, activity, bookmarks, predictions, exams] = await Promise.all([
    db.attempts.toArray(),
    db.mastery.toArray(),
    db.lessons.toArray(),
    db.activity.toArray(),
    db.bookmarks.toArray(),
    db.predictions.toArray(),
    db.exams.toArray(),
  ]);
  return JSON.stringify({ format: BACKUP_FORMAT, exportedAt: new Date().toISOString(), attempts, mastery, lessons, activity, bookmarks, predictions, exams }, null, 2);
}

const allTables = [db.attempts, db.mastery, db.lessons, db.activity, db.bookmarks, db.predictions, db.exams];

export async function resetAllData(): Promise<void> {
  await db.transaction('rw', allTables, async () => {
    await Promise.all(allTables.map((table) => table.clear()));
  });
}

/** Replace all learning data with a checked backup. Either everything is replaced or nothing is. */
export async function restoreBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', allTables, async () => {
    await Promise.all(allTables.map((table) => table.clear()));
    await Promise.all([
      db.attempts.bulkAdd([...backup.attempts]),
      db.mastery.bulkAdd([...backup.mastery]),
      db.lessons.bulkAdd([...backup.lessons]),
      db.activity.bulkAdd([...backup.activity]),
      db.bookmarks.bulkAdd([...backup.bookmarks]),
      db.predictions.bulkAdd([...backup.predictions]),
      db.exams.bulkAdd([...backup.exams]),
    ]);
  });
}
