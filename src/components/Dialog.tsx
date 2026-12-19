import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';

/** Modal dialog on the native <dialog> element (focus trap and Escape built in). */
export function Dialog({ open, onClose, label, children, className = '' }: { open: boolean; onClose: () => void; label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto rounded-lg border border-line-strong bg-panel p-0 text-ink backdrop:bg-black/60 ${className}`}
    >
      {open && children}
    </dialog>
  );
}
