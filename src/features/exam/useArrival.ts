import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';

/** Focus the heading when an exam moves on to a new page, so the change is noticed without a mouse. */
export function useArrival(): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return heading;
}
