import { describe, expect, it } from 'vitest';
import { ActivityClock, dailyActivity, dayStart, localDay } from './activity.ts';

const now = new Date(2026, 11, 19, 10).getTime();

describe('active study time', () => {
  it('saves the visible tail when hidden and excludes time in the background', () => {
    const clock = new ActivityClock(now, true);
    expect(clock.flush(now + 12_500, false)).toEqual([{ day: '2026-12-19', ms: 12_500 }]);
    clock.input(now + 20_000);
    expect(clock.flush(now + 50_000, true)).toEqual([]);
    expect(clock.flush(now + 55_000, true)).toEqual([{ day: '2026-12-19', ms: 5000 }]);
  });

  it('counts exactly 90 seconds of inactivity even when a flush is late', () => {
    const clock = new ActivityClock(now, true);
    expect(clock.flush(now + 60_000, true)[0]?.ms).toBe(60_000);
    expect(clock.flush(now + 100_000, true)[0]?.ms).toBe(30_000);
    expect(clock.flush(now + 180_000, true)).toEqual([]);
    clock.input(now + 181_000);
    expect(clock.flush(now + 184_000, true)[0]?.ms).toBe(3000);
  });

  it('extends the active window on input and splits time at local midnight', () => {
    const start = new Date(2026, 11, 31, 23, 58, 45).getTime();
    const clock = new ActivityClock(start, true);
    clock.input(start + 60_000);
    expect(clock.flush(start + 120_000, true)).toEqual([
      { day: '2026-12-31', ms: 75_000 },
      { day: '2027-01-01', ms: 45_000 },
    ]);
  });

  it('skips empty visits and never counts a page opened in the background', () => {
    const clock = new ActivityClock(now, false);
    expect(clock.flush(now + 8000, true)).toEqual([]);
    expect(clock.flush(now + 8100, false)).toEqual([]);
  });
});

describe('calendar windows', () => {
  it('aggregates study modes and excludes days outside the window', () => {
    const rows = [
      { day: '2026-12-16', ms: 3000 }, { day: '2026-12-18', ms: 1000 },
      { day: '2026-12-18', ms: 2000 }, { day: '2026-12-19', ms: 800 },
    ];
    expect(dailyActivity(rows, 3, now)).toEqual([
      { day: '2026-12-17', ms: 0 }, { day: '2026-12-18', ms: 3000 }, { day: '2026-12-19', ms: 800 },
    ]);
    expect(localDay(dayStart(now, -29))).toBe('2026-11-20');
  });

  it('keeps the dates around Danish spring and autumn clock changes consecutive', () => {
    for (const [month, day] of [[2, 29], [9, 25]] as const) {
      const t = new Date(2026, month, day + 1, 0, 15).getTime();
      expect(dailyActivity([], 3, t).map((entry) => entry.day)).toEqual(
        [-1, 0, 1].map((offset) => localDay(new Date(2026, month, day + offset, 12).getTime())),
      );
    }
  });
});
