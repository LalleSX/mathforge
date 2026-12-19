import { useSyncExternalStore } from 'react';

/**
 * Minimal hash router: the app is a static site, so routes live in the hash
 * (#/learn/derivative-concept/tangent?x=1). No dependency needed.
 */
export interface Route {
  readonly path: readonly string[];
  readonly query: URLSearchParams;
  readonly raw: string;
}

export function parse(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const separator = raw.indexOf('?');
  const pathPart = separator < 0 ? raw : raw.slice(0, separator);
  const path = pathPart.split('/').filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      // Malformed pasted links can still reach the normal "not found" page.
      return part;
    }
  });
  return { path, query: new URLSearchParams(separator < 0 ? '' : raw.slice(separator + 1)), raw };
}

let current = parse(typeof location === 'undefined' ? '' : location.hash);
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    current = parse(location.hash);
    listeners.forEach((l) => l());
  });
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

export function href(path: string, query?: Record<string, string | number | undefined>): string {
  const q = query ? Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`) : [];
  return `#${path}${q.length ? `?${q.join('&')}` : ''}`;
}

export function navigate(path: string, query?: Record<string, string | number | undefined>, options: { replace?: boolean } = {}): void {
  const target = href(path, query);
  if (options.replace) {
    history.replaceState(null, '', target);
    current = parse(target);
    listeners.forEach((l) => l());
  } else location.hash = target;
}
