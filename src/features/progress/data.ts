import { orderedLessons } from '@/content/index.ts';
import type { LessonInfo, LessonState } from '@/engine/assessment/recommend.ts';
import { useLiveQuery, useStorageFailure } from '@/hooks/useLiveQuery.ts';
import { dayStart, localDay } from '@/storage/activity.ts';
import { db } from '@/storage/db.ts';

export const lessonInfos: LessonInfo[] = orderedLessons.map((l) => ({
  id: l.id,
  prerequisites: l.prerequisites,
  skills: [...new Set(l.objectives.flatMap((o) => o.skills))],
  sectionCount: l.sections.length,
}));

export const HISTORY_LIMIT = 2000;

/** The dashboard needs every attempt this week. History includes older exercises too. */
export function useProgressData(now: number, view: 'dashboard' | 'progress') {
  const failed = useStorageFailure();
  const start = dayStart(now, view === 'dashboard' ? -6 : -29);
  const end = dayStart(now, 1);
  const attempts = useLiveQuery(() => view === 'dashboard'
    ? db.attempts.where('at').between(start, end).reverse().toArray()
    : db.attempts.orderBy('at').reverse().limit(HISTORY_LIMIT).toArray(), [view, start, end]);
  const mastery = useLiveQuery(() => db.mastery.toArray(), []);
  const lessons = useLiveQuery(() => db.lessons.toArray(), []);
  const activity = useLiveQuery(() => db.activity.where('day').between(localDay(start), localDay(end)).toArray(), [start, end]);
  const loaded = attempts !== undefined && mastery !== undefined && lessons !== undefined && activity !== undefined;
  const lessonState = new Map<string, LessonState>((lessons ?? []).map((l) => [l.lessonId, { completed: l.completed, sectionsSeen: l.sectionsSeen.length, updatedAt: l.updatedAt }]));
  return { loaded, failed, attempts: attempts ?? [], mastery: mastery ?? [], lessons: lessons ?? [], activity: activity ?? [], lessonState };
}
