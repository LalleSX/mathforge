import { href } from '@/app/router.ts';
import { practiceForSkill } from '@/content/index.ts';

/** Keep the requested skill when a link opens a level with several exercise types. */
export function practiceHref(skill: string): string {
  const target = practiceForSkill[skill];
  return target ? href(`/practice/${target.generator}`, { d: target.difficulty, mode: 'fixed', skill }) : '#/practice';
}
