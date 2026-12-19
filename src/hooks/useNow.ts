import { useEffect, useState } from 'react';

/**
 * The current time, refreshed every `intervalMs`. Components that compare
 * against "now" (due reviews, last 7 days) read it from here so rendering
 * stays pure and the value updates on a slow timer instead of on every render.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
