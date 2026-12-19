import { useEffect } from 'react';
import { ActivityClock } from '@/storage/activity.ts';
import type { ActivityRow } from '@/storage/db.ts';
import { addActiveTime } from '@/storage/progress.ts';
import { reportStorageFailure } from './useLiveQuery.ts';

const FLUSH_MS = 30_000;

/** Track visible study time and save it periodically and when leaving the page. */
export function useActiveTime(kind: ActivityRow['kind'], lessonId?: string): void {
  useEffect(() => {
    const clock = new ActivityClock(Date.now(), !document.hidden);
    const onInput = (): void => clock.input(Date.now());
    const flush = (): void => {
      const elapsed = clock.flush(Date.now(), !document.hidden);
      if (elapsed.length) void addActiveTime(kind, elapsed, lessonId).catch(reportStorageFailure);
    };
    const events = ['pointerdown', 'keydown', 'wheel', 'scroll'] as const;
    events.forEach((e) => window.addEventListener(e, onInput, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    const interval = window.setInterval(flush, FLUSH_MS);
    return () => {
      flush();
      events.forEach((e) => window.removeEventListener(e, onInput, { capture: true }));
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
      window.clearInterval(interval);
    };
  }, [kind, lessonId]);
}
