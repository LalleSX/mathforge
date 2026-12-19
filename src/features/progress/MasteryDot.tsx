import type { MasteryLevel } from '@/engine/assessment/mastery.ts';

export const LEVEL_TEXT: Record<MasteryLevel, string> = {
  new: 'Ikke øvet endnu',
  learning: 'Under indlæring',
  practised: 'Øvet',
  secure: 'Sikker',
};

/** Four-step mastery marker; the fill encodes the level, the title names it. */
export function MasteryDot({ level, title }: { level: MasteryLevel; title: string }) {
  const style =
    level === 'secure' ? 'bg-tangent border-tangent' : level === 'practised' ? 'bg-tangent/45 border-tangent' : level === 'learning' ? 'bg-transparent border-tangent' : 'bg-transparent border-line-strong';
  return <span role="img" aria-label={`${title}: ${LEVEL_TEXT[level]}`} title={`${title}: ${LEVEL_TEXT[level]}`} className={`inline-block size-2.5 rounded-full border ${style}`} />;
}
