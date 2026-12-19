/**
 * The content registry: the single place the app reads curriculum content
 * from. Adding a lesson means adding a data file and listing it here.
 */
import type { Chapter, Formula, Lesson } from '@/types/content.ts';
import { mamCourse } from './courses/mam.ts';
import { generatorById, generators } from './exercises/index.ts';
import { differentialCalculusFormulas } from './formulas/differential-calculus.ts';
import { derivativeConcept } from './lessons/derivative-concept.ts';
import { differentiationRules } from './lessons/differentiation-rules.ts';
import { skillById, skills } from './skills.ts';

export const course = mamCourse;
export const lessons: readonly Lesson[] = [derivativeConcept, differentiationRules];
export const lessonById = new Map(lessons.map((l) => [l.id, l]));
export const chapterById = new Map<string, Chapter>(course.chapters.map((c) => [c.id, c]));
export const formulas: readonly Formula[] = [...differentialCalculusFormulas];
export const formulaById = new Map(formulas.map((f) => [f.id, f]));
export { generators, generatorById, skills, skillById };
export { practiceForSkill } from './exercises/index.ts';

/** Lessons in course order. */
export const orderedLessons: readonly Lesson[] = course.chapters.flatMap((c) => c.lessons.map((id) => lessonById.get(id)).filter((l): l is Lesson => l !== undefined));
