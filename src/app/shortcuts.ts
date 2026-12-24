import { useEffect } from 'react';
import { navigate } from './router.ts';
import { useUi } from './store.ts';

/** True when typing in a field, where single-key shortcuts must not fire. */
export function isTyping(e: KeyboardEvent): boolean {
  const el = e.composedPath()[0] as HTMLElement | undefined;
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  // A letter does nothing in a radio button or checkbox, so the shortcuts still apply there.
  if (el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox')) return false;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable || tag === 'MATH-FIELD' || el.closest('math-field') !== null;
}

const GOTO: Record<string, string> = { o: '/', l: '/learn', ø: '/practice', e: '/exam', u: '/explore', f: '/formulas', p: '/progress' };

/** Global keyboard shortcuts: Ctrl/⌘ K palette, Ctrl/⌘ B sidebar, ? help, g + key navigation. */
export function useGlobalShortcuts(): void {
  useEffect(() => {
    let gPressed = 0;
    const onKey = (e: KeyboardEvent): void => {
      const ui = useUi.getState();
      const mod = e.ctrlKey || e.metaKey;
      if (e.defaultPrevented || e.isComposing || (document.querySelector('dialog[open]') && !ui.paletteOpen)) return;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (mod && !ui.paletteOpen && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        ui.toggleSidebar();
        return;
      }
      if (mod || e.altKey || isTyping(e) || ui.paletteOpen) return;
      if (e.key === '?') {
        e.preventDefault();
        ui.setShortcutsOpen(true);
        return;
      }
      if (e.key === 'g') {
        gPressed = Date.now();
        return;
      }
      if (Date.now() - gPressed < 1200 && GOTO[e.key.toLowerCase()]) {
        e.preventDefault();
        gPressed = 0;
        navigate(GOTO[e.key.toLowerCase()]!);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
