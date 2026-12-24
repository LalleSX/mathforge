import type { MasteryRecord } from './mastery.ts';
import { isDue } from './mastery.ts';

export interface LessonInfo {
  readonly id: string;
  readonly prerequisites: readonly string[];
  /** Skills the lesson's objectives teach. */
  readonly skills: readonly string[];
  readonly sectionCount: number;
  /** Review material: started only when the learner chooses to, or when the main path is done. */
  readonly review?: boolean;
}

export interface LessonState {
  readonly completed: boolean;
  readonly sectionsSeen: number;
  readonly updatedAt: number;
}

export type Recommendation =
  | { readonly kind: 'review'; readonly skills: readonly string[] }
  | { readonly kind: 'continue-lesson'; readonly lessonId: string; readonly sectionsSeen: number; readonly sectionCount: number }
  | { readonly kind: 'start-lesson'; readonly lessonId: string }
  | { readonly kind: 'practice-skill'; readonly skillId: string; readonly reason: 'weak' | 'new' };

/**
 * Next activities from local data only: due repetitions first, then the
 * lesson in progress, the next lesson whose prerequisites are done, the
 * weakest practised skill and finally skills taught but not yet practised.
 */
export function recommend(
  lessons: readonly LessonInfo[],
  progress: ReadonlyMap<string, LessonState>,
  mastery: readonly MasteryRecord[],
  now: number,
  limit = 4,
): Recommendation[] {
  const out: Recommendation[] = [];
  const byId = new Map(mastery.map((m) => [m.skillId, m]));

  const due = mastery.filter((m) => isDue(m, now)).sort((a, b) => a.dueAt - b.dueAt);
  if (due.length > 0) out.push({ kind: 'review', skills: due.slice(0, 3).map((m) => m.skillId) });

  const inProgress = lessons
    .filter((l) => {
      const p = progress.get(l.id);
      return p && !p.completed && p.sectionsSeen > 0;
    })
    .sort((a, b) => progress.get(b.id)!.updatedAt - progress.get(a.id)!.updatedAt)[0];
  if (inProgress) {
    out.push({ kind: 'continue-lesson', lessonId: inProgress.id, sectionsSeen: progress.get(inProgress.id)!.sectionsSeen, sectionCount: inProgress.sectionCount });
  }

  const done = (id: string): boolean => progress.get(id)?.completed === true;
  const open = lessons.filter((l) => !done(l.id) && l.id !== inProgress?.id && l.prerequisites.every(done));
  const next = open.find((l) => !l.review) ?? open[0];
  if (next) out.push({ kind: 'start-lesson', lessonId: next.id });

  const weak = mastery.filter((m) => m.attempts >= 2 && m.score < 0.6 && !isDue(m, now)).sort((a, b) => a.score - b.score)[0];
  if (weak) out.push({ kind: 'practice-skill', skillId: weak.skillId, reason: 'weak' });

  const taught = lessons.filter((l) => done(l.id)).flatMap((l) => l.skills);
  const fresh = taught.find((s) => !byId.get(s)?.attempts);
  if (fresh) out.push({ kind: 'practice-skill', skillId: fresh, reason: 'new' });

  return out.slice(0, limit);
}
