import { describe, expect, it } from 'vitest';
import { containsPoint, equalAspect, includePoint, pan, ticks, toScreenX, toScreenY, toWorldX, toWorldY, usableRange, zoomAt } from './viewport.ts';

const v = { xMin: -6, xMax: 6, yMin: -4, yMax: 4 };
const frame = { width: 310, height: 240 };

describe('plot coordinates', () => {
  it('can bring both secant points into view without dropping the previous range', () => {
    const expanded = includePoint(includePoint(v, 12, 144), -8, 64);
    for (const [x, y] of [[12, 144], [-8, 64], [6, -4], [-6, 4]] as const) {
      expect(containsPoint(expanded, x, y)).toBe(true);
    }
    expect(includePoint(v, 0, NaN)).toBe(v);
    expect(includePoint(v, 0, Infinity)).toBe(v);
    expect(includePoint(v, 6, 4)).toBe(v);
  });

  it('round-trips an anchored point through pan and zoom', () => {
    const moved = pan(v, 1, -2);
    const zoomed = zoomAt(moved, 2, 1, 0.8);
    const x = toScreenX(moved, frame, 2);
    const y = toScreenY(moved, frame, 1);
    expect(toWorldX(zoomed, frame, x)).toBeCloseTo(2);
    expect(toWorldY(zoomed, frame, y)).toBeCloseTo(1);
  });

  it('uses the rendered height to make one unit the same length on both axes', () => {
    const next = equalAspect(v, frame);
    const px = toScreenX(next, frame, 1) - toScreenX(next, frame, 0);
    const py = toScreenY(next, frame, 0) - toScreenY(next, frame, 1);
    expect(px).toBeCloseTo(py);
    expect(next.yMin + next.yMax).toBeCloseTo(0);
  });

  it('retains the last usable viewport at numeric limits', () => {
    expect(zoomAt(v, 0, 0, 0)).toBe(v);
    expect(zoomAt(v, 0, 0, Infinity)).toBe(v);
    expect(pan(v, 1e30, 0)).toBe(v);
    expect(equalAspect(v, { width: 0, height: 500 })).toBe(v);
    let next = v;
    for (let i = 0; i < 250; i++) next = zoomAt(next, 2, -1, 0.8);
    expect(usableRange(next.xMin, next.xMax)).toBe(true);
    expect(ticks(next.xMin, next.xMax).length).toBeGreaterThan(0);
  });
});

describe('axis ticks', () => {
  it('includes exact decimal endpoints and a single zero', () => {
    expect(ticks(-0.3, 0.3, 6)).toEqual([-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]);
    expect(ticks(0.3, 0.6, 3)).toEqual([0.3, 0.4, 0.5, 0.6]);
  });
  it('handles invalid and sub-pixel intervals without stalling', () => {
    for (const [a, b] of [[1, 1], [1, -1], [0, NaN], [0, Infinity], [1, 1 + Number.EPSILON]] as const) {
      expect(ticks(a, b)).toEqual([]);
    }
    const result = ticks(0, 1, 1e15);
    expect(result.length).toBeLessThan(1000);
    expect(new Set(result).size).toBe(result.length);
  });
});
