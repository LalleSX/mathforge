import Dexie, { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import { create } from 'zustand';

/** Without IndexedDB, Dexie skips live queries without emitting an error. */
export const useStorageFailure = create<boolean>(() => !Dexie.dependencies.indexedDB);
export function reportStorageFailure(): void {
  useStorageFailure.setState(true);
}

/**
 * Subscribe to an IndexedDB query; re-runs only when the tables it read change.
 * `undefined` while the first result is loading.
 */
export function useLiveQuery<T>(query: () => Promise<T> | T, deps: readonly unknown[]): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue(() => v),
      error: reportStorageFailure,
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
