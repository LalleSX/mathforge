import { useEffect, useState } from 'react';
import type { LatexParser } from '@/engine/expressions/parseLatex.ts';
import { loadLatexParser } from '@/engine/expressions/parseLatex.ts';

/** Live tools need the parser on mount. A failed chunk download can be retried. */
export function useLatexParser() {
  const [parser, setParser] = useState<LatexParser | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    void loadLatexParser().then(
      (value) => { if (current) setParser(value); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [attempt]);

  const retry = (): void => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };
  return { parser, failed, retry };
}
