export interface DailyActivity {
  readonly day: string;
  readonly ms: number;
}

export function localDay(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Calendar arithmetic keeps local dates consecutive through 23- and 25-hour days. */
export function dayStart(t: number, offset = 0): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
}

/** Merge activity kinds and include days with no sessions, oldest first. */
export function dailyActivity(activity: readonly DailyActivity[], days: number, now: number): DailyActivity[] {
  const totals = new Map<string, number>();
  for (const { day, ms } of activity) totals.set(day, (totals.get(day) ?? 0) + ms);
  return Array.from({ length: days }, (_, i) => {
    const day = localDay(dayStart(now, i - days + 1));
    return { day, ms: totals.get(day) ?? 0 };
  });
}

const IDLE_MS = 90_000;

/** Intersect each interval with its visible, active part before changing state. */
export class ActivityClock {
  private lastInput: number;
  private pending = new Map<string, number>();

  constructor(private tick: number, private visible: boolean) {
    this.lastInput = tick;
  }

  private accrue(now: number): void {
    const end = Math.min(now, this.lastInput + IDLE_MS);
    if (this.visible && this.tick < end) {
      // The active interval is at most 90 s, so it crosses at most one midnight.
      const day = localDay(this.tick);
      const split = Math.min(end, dayStart(this.tick, 1));
      this.pending.set(day, (this.pending.get(day) ?? 0) + split - this.tick);
      if (end > split) this.pending.set(localDay(split), (this.pending.get(localDay(split)) ?? 0) + end - split);
    }
    this.tick = now;
  }

  input(now: number): void {
    this.accrue(now);
    if (this.visible) this.lastInput = now;
  }

  flush(now: number, visible: boolean): DailyActivity[] {
    this.accrue(now);
    if (visible && !this.visible) this.lastInput = now;
    this.visible = visible;
    const entries = Array.from(this.pending, ([day, ms]) => ({ day, ms }));
    // Avoid creating a lesson record for an instant redirect or React's test mount.
    if (entries.reduce((sum, entry) => sum + entry.ms, 0) < 1000) return [];
    this.pending.clear();
    return entries;
  }
}
