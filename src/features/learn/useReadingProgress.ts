import { useEffect, useState } from 'react';
import { reportStorageFailure } from '@/hooks/useLiveQuery.ts';
import { markSectionSeen } from '@/storage/progress.ts';
import type { Lesson } from '@/types/content.ts';

const SEEN_AFTER_MS = 6000;

/** Only credit uninterrupted reading time in the visible part of the lesson. */
export function useReadingProgress(lesson: Lesson | undefined): string | undefined {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    if (!lesson) return;
    const visible = new Set<string>();
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const start = (id: string): void => {
      if (document.hidden || timers.has(id)) return;
      timers.set(id, setTimeout(() => {
        if (!document.hidden && visible.has(id)) void markSectionSeen(lesson.id, id).catch(reportStorageFailure);
        // Keep the entry until the section leaves the reading area.
      }, SEEN_AFTER_MS));
    };
    const stop = (id: string): void => {
      clearTimeout(timers.get(id));
      timers.delete(id);
    };
    const syncVisibility = (): void => visible.forEach(document.hidden ? stop : start);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const id = entry.target.id;
        if (entry.isIntersecting) {
          visible.add(id);
          start(id);
        } else {
          visible.delete(id);
          stop(id);
        }
      }
      setActive(lesson.sections.find((s) => visible.has(s.id))?.id);
    }, { rootMargin: '-80px 0px -100px 0px' });
    lesson.sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, [lesson]);
  return active;
}
