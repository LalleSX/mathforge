import { formatDuration } from '@/app/i18n.ts';
import type { DailyActivity } from '@/storage/activity.ts';

function label(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' });
}

/** Keep short visits visible, with daily totals available without hovering. */
export function ActivityChart({ data }: { data: readonly DailyActivity[] }) {
  const active = data.filter((d) => d.ms > 0);
  if (!active.length) {
    return (
      <p className="text-sm leading-relaxed text-ink-muted">
        Når du læser, øver dig eller bruger værktøjerne, kan du følge din tid her.
      </p>
    );
  }
  const max = Math.max(5 * 60_000, ...active.map((d) => d.ms));
  return (
    <figure className="m-0">
      <div aria-hidden="true">
        <div className="flex h-24 items-end gap-[1%] border-b border-line-strong">
          {data.map(({ day, ms }) => (
            <span key={day} className="flex h-full flex-1 items-end" title={`${label(day)} · ${formatDuration(ms)}`}>
              <span className={ms ? 'block w-full rounded-t-sm bg-tangent' : 'block h-0.5 w-full bg-line-strong'}
                style={ms ? { height: `max(4px, ${(ms / max) * 100}%)` } : undefined} />
            </span>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-ink-faint tabular-nums">
          <span>{label(data[0]!.day)}</span>
          <span>I dag</span>
        </div>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer py-1 text-ink-muted hover:text-ink">
          {active.length} {active.length === 1 ? 'aktiv dag' : 'aktive dage'}
        </summary>
        <table className="mt-1 w-full text-sm">
          <caption className="sr-only">Tid pr. aktiv dag</caption>
          <tbody>
            {active.reverse().map(({ day, ms }) => (
              <tr key={day} className="border-t border-line">
                <th scope="row" className="py-1 text-left font-normal">{label(day)}</th>
                <td className="text-right tabular-nums">{formatDuration(ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
