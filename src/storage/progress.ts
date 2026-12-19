import type { AttemptEvidence } from '@/engine/assessment/mastery.ts';
import { attemptQuality, emptyRecord, updateMastery } from '@/engine/assessment/mastery.ts';
import type { DailyActivity } from './activity.ts';
import type { ActivityRow, AttemptRow } from './db.ts';
import { db } from './db.ts';

/** Store an attempt and update the mastery of every skill it practised, atomically. */
export async function recordAttempt(row: Omit<AttemptRow, 'id' | 'quality'>): Promise<void> {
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

/** Export all learning data as JSON (for backup or moving between browsers). */
export async function exportData(): Promise<string> {
  const [attempts, mastery, lessons, activity, bookmarks, predictions] = await Promise.all([
    db.attempts.toArray(),
    db.mastery.toArray(),
    db.lessons.toArray(),
    db.activity.toArray(),
    db.bookmarks.toArray(),
    db.predictions.toArray(),
  ]);
  return JSON.stringify({ format: 'mathforge-v1', exportedAt: new Date().toISOString(), attempts, mastery, lessons, activity, bookmarks, predictions }, null, 2);
}

export async function resetAllData(): Promise<void> {
  await db.transaction('rw', [db.attempts, db.mastery, db.lessons, db.activity, db.bookmarks, db.predictions], async () => {
    await Promise.all([db.attempts.clear(), db.mastery.clear(), db.lessons.clear(), db.activity.clear(), db.bookmarks.clear(), db.predictions.clear()]);
  });
}
