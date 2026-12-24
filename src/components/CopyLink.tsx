import { useState } from 'react';
import { Button } from './Button.tsx';

/** Copy the full address of a page in the app. Shows the link when the clipboard is not available. */
export function CopyLink({ hash }: { hash: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const url = new URL(hash, location.href).href;
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  };
  return (
    <>
      <Button icon={status === 'copied' ? 'check' : 'link'} onClick={() => void copy()}>
        {status === 'copied' ? 'Link kopieret' : 'Kopiér link'}
      </Button>
      <span className="sr-only" role="status" aria-label="Deling">{status === 'copied' && 'Link kopieret'}</span>
      {status === 'manual' && (
        <label className="mt-3 block text-sm text-ink-muted">
          Kopiér linket fra feltet
          <input readOnly value={url} onFocus={(event) => event.target.select()} className="mt-1 w-full rounded-md border border-line-strong bg-sunken p-2 text-ink" />
        </label>
      )}
    </>
  );
}
