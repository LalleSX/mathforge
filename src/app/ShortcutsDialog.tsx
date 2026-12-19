import { Kbd } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import { Icon } from '@/components/Icon.tsx';
import { ui } from './i18n.ts';
import { useUi } from './store.ts';

const ROWS: ReadonlyArray<[string, string]> = [
  ['Ctrl K', ui.shortcuts.palette],
  ['Ctrl B', ui.shortcuts.sidebar],
  ['?', ui.shortcuts.help],
  ['/', 'Søg i formler'],
  ['g o … g p', ui.shortcuts.goto],
  ['Enter', ui.shortcuts.check],
  ['H', ui.shortcuts.hint],
  ['N', ui.shortcuts.next],
  ['S', ui.shortcuts.solution],
  ['Esc', ui.shortcuts.close],
];

export function ShortcutsDialog() {
  const open = useUi((s) => s.shortcutsOpen);
  const setOpen = useUi((s) => s.setShortcutsOpen);
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label={ui.shortcuts.title} className="w-[min(32rem,92vw)]">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="section-title">{ui.shortcuts.title}</h2>
          <button type="button" className="rounded-md p-2 text-ink-muted hover:bg-raised" aria-label={ui.common.close} onClick={() => setOpen(false)}>
            <Icon name="cross" />
          </button>
        </div>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {ROWS.map(([k, d]) => (
              <tr key={k} className="border-t border-line">
                <th scope="row" className="py-2 pr-4 text-left font-normal whitespace-nowrap">
                  <Kbd>{k}</Kbd>
                </th>
                <td className="py-1.5 text-ink-muted">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-ink-faint">Genvejene med ét bogstav virker ikke, mens et indtastningsfelt har fokus.</p>
      </div>
    </Dialog>
  );
}
