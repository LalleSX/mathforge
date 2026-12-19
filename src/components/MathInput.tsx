import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { Ref } from 'react';

/** Minimal surface of MathLive's MathfieldElement that we use. */
interface MathfieldLike extends HTMLElement {
  value: string;
  smartFence: boolean;
  smartSuperscript: boolean;
  inlineShortcuts: Record<string, string>;
  menuItems: unknown[];
  focus(): void;
}

let mathlivePromise: Promise<void> | null = null;

/** Load MathLive once, on first use. Fonts come from KaTeX's CSS, which is already loaded. */
function loadMathLive(): Promise<void> {
  mathlivePromise ??= import('mathlive').then(
    ({ MathfieldElement }) => {
      MathfieldElement.fontsDirectory = null;
      MathfieldElement.soundsDirectory = null;
      MathfieldElement.plonkSound = null;
    },
    (err: unknown) => {
      mathlivePromise = null;
      throw err;
    },
  );
  return mathlivePromise;
}

export interface MathInputHandle {
  focus(): void;
  clear(): void;
}

export function MathInput({
  value,
  onChange,
  onSubmit,
  label,
  placeholder = '',
  disabled = false,
  focusOnMount = false,
  errorId,
  ref,
}: {
  value: string;
  onChange: (latex: string) => void;
  onSubmit?: () => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  focusOnMount?: boolean;
  errorId?: string;
  ref?: Ref<MathInputHandle>;
}) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const el = useRef<MathfieldLike>(null);
  const callbacks = useRef({ onChange, onSubmit });
  // The last value the field itself reported. React's `value` can lag behind
  // fast typing, so only values that differ from it are written back.
  const emitted = useRef(value);
  const initialFocus = useRef(focusOnMount);
  useLayoutEffect(() => {
    callbacks.current = { onChange, onSubmit };
  });

  useEffect(() => {
    let alive = true;
    loadMathLive().then(
      () => alive && setReady(true),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  useImperativeHandle(ref, () => ({
    focus: () => {
      // MathLive cancels its deferred focus if the triggering button loses
      // focus during a render (e.g. Clear disables itself or Remove unmounts).
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
      if (el.current) el.current.focus();
      else initialFocus.current = true;
    },
    clear: () => {
      if (el.current) el.current.value = '';
      emitted.current = '';
      callbacks.current.onChange('');
    },
  }));

  useEffect(() => {
    const mf = el.current;
    if (!ready || !mf) return;
    mf.smartFence = true;
    mf.smartSuperscript = true;
    mf.menuItems = [];
    // Danish-friendly shortcuts on top of MathLive's defaults.
    mf.inlineShortcuts = { ...mf.inlineShortcuts, sqrt: '\\sqrt{#?}', kvrod: '\\sqrt{#?}', pi: '\\pi', ln: '\\ln', e: '\\mathrm{e}' };
    const onInput = (): void => {
      emitted.current = mf.value;
      callbacks.current.onChange(mf.value);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !e.repeat && callbacks.current.onSubmit) {
        e.preventDefault();
        e.stopPropagation();
        callbacks.current.onSubmit();
      }
    };
    mf.addEventListener('input', onInput);
    mf.addEventListener('keydown', onKey, { capture: true });
    if (initialFocus.current) {
      initialFocus.current = false;
      mf.focus();
    }
    return () => {
      mf.removeEventListener('input', onInput);
      mf.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [ready]);

  // Write the value into the field only when it was changed from outside
  // (initial value, reset), never as an echo of the field's own input.
  useEffect(() => {
    const mf = el.current;
    if (!ready || !mf) return;
    const external = value !== emitted.current;
    const missing = mf.value === '' && value !== '';
    if (external || missing) {
      mf.value = value;
      emitted.current = value;
    }
  }, [ready, value]);

  if (failed) {
    return (
      <div role="alert" className="flex h-11 items-center gap-3 rounded-md border border-bad/60 px-3 text-sm text-ink-muted">
        Indtastningsfeltet kunne ikke indlæses.
        <button
          type="button"
          className="text-tangent hover:underline"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          Prøv igen
        </button>
      </div>
    );
  }
  if (!ready) {
    return <div className="h-14 rounded-lg border border-line bg-sunken" role="status" aria-label={label} aria-busy="true" />;
  }
  return (
    <math-field
      ref={el as React.Ref<HTMLElement>}
      aria-label={label}
      aria-invalid={errorId ? true : undefined}
      aria-describedby={errorId}
      placeholder={placeholder}
      math-virtual-keyboard-policy="auto"
      read-only={disabled || undefined}
    />
  );
}
