import { formatDuration, formatNumber } from '@/app/i18n.ts';
import { href } from '@/app/router.ts';
import { generatorById } from '@/content/exercises/index.ts';
import { examById } from '@/content/index.ts';
import type { ExamBlueprint, ExamStage, ExamTiming, Score } from '@/engine/assessment/exam.ts';
import { drawExam, markExercise, MAX_SET, total } from '@/engine/assessment/exam.ts';
import type { LatexParser } from '@/engine/expressions/parseLatex.ts';
import { randomSeed } from '@/engine/generation/random.ts';
import type { ExerciseInstance } from '@/engine/generation/types.ts';
import type { ExamItemRow, ExamPartRow, ExamRow } from '@/storage/db.ts';
import type { ExamItemResult } from '@/storage/progress.ts';

export const examHref = (exam: string, set?: number): string => href(`/exam/${exam}`, { set });
export const sessionHref = (startedAt: number): string => href(`/exam/session/${startedAt}`);
export const randomSet = (): number => 1 + (randomSeed() % MAX_SET);

export const TIMING_TEXT: Readonly<Record<ExamTiming, string>> = { normal: 'Normal tid', extra: '25 % ekstra tid', none: 'Uden tidsgrænse' };
export const examTitle = (id: string): string => examById.get(id)?.title ?? 'Prøve';
/** Exams with one part need no part number. */
export const partTitle = (exam: { readonly parts: readonly unknown[] }, i: number): string => (exam.parts.length > 1 ? `Del ${i + 1}` : 'Prøven');
export const aidsText = (aids: boolean): string => (aids ? 'med hjælpemidler' : 'uden hjælpemidler');
export const points = ({ points: p, possible }: Score): string => `${formatNumber(p)} af ${possible} point`;
export const percent = ({ points: p, possible }: Score): string => (possible > 0 ? `${Math.round((100 * p) / possible)} %` : '–');

/** The exercise behind a stored question, or null if its type no longer exists. */
export function exerciseOf(item: Pick<ExamItemRow, 'generator' | 'difficulty' | 'seed'>): ExerciseInstance | null {
  return generatorById.get(item.generator)?.generate(item.seed, item.difficulty) ?? null;
}

/** The parts of a new exam, with one empty answer per field. */
export function newParts(exam: ExamBlueprint, set: number): ExamPartRow[] {
  return drawExam(exam, set).map((keys, p) => ({
    aids: exam.parts[p]!.aids,
    minutes: exam.parts[p]!.minutes,
    startedAt: null,
    finishedAt: null,
    items: keys.map((key) => ({ ...key, answers: exerciseOf(key)!.answers.map(() => ''), ms: 0 })),
  }));
}

/** Mark every answer. A question whose exercise type no longer exists is left out. */
export function markItems(parser: LatexParser, exam: ExamRow): Array<Array<ExamItemResult | null>> {
  return exam.parts.map((part) => part.items.map((item) => {
    const exercise = exerciseOf(item);
    return exercise && { mark: markExercise(parser, exercise, item.answers), skills: exercise.skills, hintsAvailable: exercise.hints.length };
  }));
}

export const scoreOf = (exam: ExamRow): Score => total(exam.parts.flatMap((p) => p.items.flatMap((item) => item.mark ?? [])));

/** Time from start to hand-in, over all parts. The breaks between parts do not count. */
export const timeSpent = (parts: readonly ExamPartRow[]): number => parts.reduce((sum, p) => sum + (p.startedAt !== null && p.finishedAt !== null ? p.finishedAt - p.startedAt : 0), 0);

/** A clock reading: 42:07 or 1:12:07. */
export function clockText(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number): string => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

export function stageText(exam: ExamRow, stage: ExamStage, left: number | null): string {
  if (stage.kind === 'handed-in') return 'Afleveret. Åbn prøven for at se resultatet';
  const part = partTitle(exam, stage.part);
  if (stage.kind === 'ready') return `${part} er klar til at starte`;
  if (left === null) return `${part} er i gang uden tidsgrænse`;
  return left > 0 ? `${part} er i gang, ${formatDuration(left)} tilbage` : 'Tiden er gået. Åbn prøven for at se resultatet';
}
