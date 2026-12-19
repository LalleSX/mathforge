import { formatRelativeDay } from '@/app/i18n.ts';
import { Icon } from '@/components/Icon.tsx';
import { practiceForSkill, skills } from '@/content/index.ts';
import type { MasteryRecord } from '@/engine/assessment/mastery.ts';
import { isDue, masteryLevel } from '@/engine/assessment/mastery.ts';
import { practiceHref } from '@/features/practice/links.ts';
import { LEVEL_TEXT, MasteryDot } from './MasteryDot.tsx';

export function SkillTable({ mastery, now, detailed = false }: { mastery: readonly MasteryRecord[]; now: number; detailed?: boolean }) {
  const byId = new Map(mastery.map((m) => [m.skillId, m]));
  return (
    <div className="@container">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Færdigheder og næste repetition</caption>
        <thead>
          <tr className="text-xs text-ink-muted">
            <th scope="col" className="py-2 font-normal">Færdighed</th>
            <th scope="col" className="hidden py-2 font-normal @min-[32rem]:table-cell">Niveau</th>
            {detailed && <th scope="col" className="hidden py-2 text-right font-normal whitespace-nowrap @min-[32rem]:table-cell">Sikre svar</th>}
            <th scope="col" className="py-2 pl-4 text-right font-normal">Repetition</th>
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => {
            const m = byId.get(s.id);
            const level = masteryLevel(m);
            const due = m && isDue(m, now);
            const evidence = m && m.attempts > 0;
            const score = evidence ? `${m.correct} af ${m.attempts}` : '–';
            const marker = (
              <span className="inline-flex items-center gap-2 whitespace-nowrap text-ink-muted">
                <span aria-hidden="true" className="inline-flex"><MasteryDot level={level} title={s.title} /></span>
                {LEVEL_TEXT[level]}
              </span>
            );
            return (
              <tr key={s.id} className="group border-t border-line">
                <th scope="row" className="py-2.5 pr-3 font-normal">
                  {practiceForSkill[s.id] ? (
                    <a href={practiceHref(s.id)} className="inline-flex items-center gap-1.5 font-medium group-hover:text-tangent hover:underline underline-offset-4">
                      {s.title}
                      <Icon name="chevron" size={14} className="shrink-0 text-ink-faint group-hover:text-tangent" />
                    </a>
                  ) : s.title}
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted @min-[32rem]:hidden">
                    {marker}
                    {detailed && evidence && <span>{score} sikre svar</span>}
                  </span>
                </th>
                <td className="hidden py-2.5 pr-2 @min-[32rem]:table-cell">
                  <div className="flex items-center gap-3">
                    {marker}
                    {evidence && (
                      <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-raised @3xl:inline-block" aria-hidden="true">
                        <span className="block h-full bg-tangent" style={{ width: `${Math.round(m.score * 100)}%` }} />
                      </span>
                    )}
                  </div>
                </td>
                {detailed && <td className="hidden py-2.5 text-right whitespace-nowrap tabular-nums @min-[32rem]:table-cell">{score}</td>}
                <td className={`py-2.5 pl-4 text-right whitespace-nowrap ${due ? 'font-medium text-tangent' : 'text-ink-muted'}`}>
                  {evidence ? due ? 'Nu' : formatRelativeDay(m.dueAt, now) : '–'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
