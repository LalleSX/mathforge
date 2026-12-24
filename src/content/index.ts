/**
 * The content registry: the single place the app reads curriculum content
 * from. Adding a lesson means adding its outline and body in `lessons/` and
 * listing it under its chapter in `courses/mam.ts`.
 */
import type { Chapter, Formula, Lesson } from '@/types/content.ts';
import { mamCourse } from './courses/mam.ts';
import { examById, exams } from './exams.ts';
import { exerciseTypeById, exerciseTypes, practiceForSkill } from './exercises/catalog.ts';
import { formulaChapters } from './formulas/index.ts';
import { lessons } from './lessons/index.ts';
import { skillById, skills } from './skills.ts';

export const course = mamCourse;
export const lessonById = new Map(lessons.map((l) => [l.id, l]));
export const chapterById = new Map<string, Chapter>(course.chapters.map((c) => [c.id, c]));
export const formulas: readonly Formula[] = formulaChapters.flatMap((c) => c.formulas);
export const formulaById = new Map(formulas.map((f) => [f.id, f]));
export { examById, exams, exerciseTypeById, exerciseTypes, formulaChapters, lessons, practiceForSkill, skills, skillById };

/** Chapters with content: the course from first to last, and after it the review chapters, which are looked up when they are needed. */
export const availableChapters: readonly Chapter[] = [false, true].flatMap((review) => course.chapters.filter((c) => c.status === 'available' && (c.review ?? false) === review));
/** Lessons in the order of the chapters. */
export const orderedLessons: readonly Lesson[] = availableChapters.flatMap((c) => c.lessons.map((id) => lessonById.get(id)).filter((l): l is Lesson => l !== undefined));
