import { ui } from '@/app/i18n.ts';
import { Icon } from '@/components/Icon.tsx';
import type { AttemptRow } from '@/storage/db.ts';

const OUTCOME_ICON: Record<AttemptRow['outcome'], { icon: 'check' | 'cross' | 'info' | 'eye'; cls: string; text: string }> = {
  correct: { icon: 'check', cls: 'text-good', text: ui.status.correct },
  'correct-unverified': { icon: 'check', cls: 'text-good', text: ui.status.correctUnverified },
  approximate: { icon: 'info', cls: 'text-warn', text: ui.status.notExact },
  incomplete: { icon: 'info', cls: 'text-warn', text: ui.status.incomplete },
  incorrect: { icon: 'cross', cls: 'text-bad', text: ui.status.incorrect },
  undetermined: { icon: 'info', cls: 'text-ink-muted', text: ui.status.undetermined },
  revealed: { icon: 'eye', cls: 'text-ink-muted', text: ui.status.revealed },
};

export function OutcomeIcon({ outcome }: { outcome: AttemptRow['outcome'] }) {
  const o = OUTCOME_ICON[outcome];
  return (
    <span className={o.cls} title={o.text}>
      <Icon name={o.icon} size={15} />
      <span className="sr-only">{o.text}</span>
    </span>
  );
}
