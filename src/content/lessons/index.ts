import type { Lesson, LessonBody } from '@/types/content.ts';
import { lessonOutlines } from './outlines.ts';

export const lessons: readonly Lesson[] = lessonOutlines;

/** Lesson bodies are separate chunks, so the app starts without the text of every chapter. */
const bodies: Readonly<Record<string, () => Promise<{ body: LessonBody }>>> = {
  'algebra-rules': () => import('./algebra-rules.ts'),
  equations: () => import('./equations.ts'),
  'function-graphs': () => import('./function-graphs.ts'),
  'composite-inverse': () => import('./composite-inverse.ts'),
  'exponential-functions': () => import('./exponential-functions.ts'),
  logarithms: () => import('./logarithms.ts'),
  'unit-circle': () => import('./unit-circle.ts'),
  'trigonometric-graphs': () => import('./trigonometric-graphs.ts'),
  'limit-concept': () => import('./limit-concept.ts'),
  continuity: () => import('./continuity.ts'),
  'derivative-concept': () => import('./derivative-concept.ts'),
  'differentiation-rules': () => import('./differentiation-rules.ts'),
  antiderivatives: () => import('./antiderivatives.ts'),
  'definite-integral': () => import('./definite-integral.ts'),
  'integration-methods': () => import('./integration-methods.ts'),
  'complex-algebra': () => import('./complex-algebra.ts'),
  'complex-polar': () => import('./complex-polar.ts'),
  'complex-equations': () => import('./complex-equations.ts'),
  'polynomial-division': () => import('./polynomial-division.ts'),
  'polynomial-complex-roots': () => import('./polynomial-complex-roots.ts'),
  linearisation: () => import('./linearisation.ts'),
  'taylor-polynomials': () => import('./taylor-polynomials.ts'),
  'ode-introduction': () => import('./ode-introduction.ts'),
  'ode-linear': () => import('./ode-linear.ts'),
  'ode-characteristic': () => import('./ode-characteristic.ts'),
  'ode-inhomogeneous': () => import('./ode-inhomogeneous.ts'),
  'newton-method': () => import('./newton-method.ts'),
  'euler-method': () => import('./euler-method.ts'),
  'modelling-first-order': () => import('./modelling-first-order.ts'),
  'modelling-oscillation': () => import('./modelling-oscillation.ts'),
};

export async function loadLessonBody(id: string): Promise<LessonBody> {
  const load = bodies[id];
  if (!load) throw new Error(`No body registered for lesson "${id}"`);
  return (await load()).body;
}
