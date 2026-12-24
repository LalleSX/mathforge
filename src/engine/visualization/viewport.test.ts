import { describe, expect, it } from 'vitest';
import { containEqual, containsHandle, containsPoint, continueAngle, equalAspect, includePoint, multiples, pan, stretchAround, ticks, toScreenX, toScreenY, toWorldX, toWorldY, usableRange, viewAround, viewOver, withRoom, zoomAt } from './viewport.ts';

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

  it('has room for a whole handle away from the edge only', () => {
    expect(containsHandle(v, 5.5, -3.7)).toBe(true);
    for (const [x, y] of [[6, 0], [0, 4], [0, -3.9], [-5.8, 0], [0, NaN]] as const) expect(containsHandle(v, x, y)).toBe(false);
  });

  it('makes room around positions at the edge or outside, and only there', () => {
    expect(withRoom(v, [-1, 5], [0])).toEqual(v);
    expect(withRoom(v, [])).toEqual(v);
    const wider = withRoom(v, [-6, 9], [25]);
    for (const [x, y] of [[-6, 0], [9, 0], [0, 25]] as const) expect(containsHandle(wider, x, y)).toBe(true);
    expect(wider.yMax - 25).toBeGreaterThan(0.1 * (wider.yMax - wider.yMin));
    expect(wider.yMin).toBe(-4);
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

it('finds multiples of a step that is not a decimal', () => {
  const quarter = Math.PI / 2;
  expect(multiples(quarter, -0.5, 6.9).map((x) => Math.round(x / quarter))).toEqual([0, 1, 2, 3, 4]);
});

describe('views chosen from the graph', () => {
  it('contains the whole region with equal units, whatever the shape of the frame', () => {
    const region = { xMin: -1, xMax: 3, yMin: 0, yMax: 9 };
    for (const f of [frame, { width: 300, height: 700 }]) {
      const next = containEqual(region, f);
      for (const [x, y] of [[-1, 0], [3, 9]] as const) expect(containsPoint(next, x, y)).toBe(true);
      expect(toScreenX(next, f, 1) - toScreenX(next, f, 0)).toBeCloseTo(toScreenY(next, f, 0) - toScreenY(next, f, 1));
    }
  });

  it('shows an interval with the x-axis, but not all of a steep curve beside it', () => {
    const next = viewOver([(x) => x * x + 1], 0, 2);
    expect(next.xMin).toBeLessThan(0);
    expect(next.yMin).toBeLessThan(0);
    expect(next.yMax).toBeGreaterThan(5);
    expect(viewOver([Math.exp], 0, 5).yMax).toBeLessThan(1.7 * Math.exp(5));
    expect(viewOver([Math.log, (x) => -x], -1, 1)).toMatchObject({ xMin: -1.7, xMax: 1.7 });
    const { yMin, yMax } = viewOver([() => 0], 0, 1);
    expect(usableRange(yMin, yMax)).toBe(true);
  });

  it('is not stretched by a pole at the centre', () => {
    const next = viewAround((x) => 1 / x ** 2, 0);
    expect(next.yMin).toBeLessThan(0);
    expect(next.yMax).toBeLessThan(10);
    expect(viewAround((x) => 1 + 0.5 * x, 0, 1).yMin).toBeLessThan(0);
    expect(viewAround((x) => 10 + x, 0, 1).yMin).toBeGreaterThan(8);
    for (const f of [() => 2, () => NaN]) {
      const { yMin, yMax } = viewAround(f, 0);
      expect(usableRange(yMin, yMax)).toBe(true);
    }
  });

  it('is not flattened by a pole further away', () => {
    // The limits at the centre are e, 1 and 1/2, and there are poles at −1, ±π/2 and −1.
    for (const [f, x0] of [[(x: number) => (1 + x) ** (1 / x), 0], [(x: number) => Math.tan(x) / x, 0], [(x: number) => 1 / (x + 1), 1]] as const) {
      const next = viewAround(f, x0);
      expect(next.yMax - next.yMin).toBeLessThan(13);
    }
    // A graph without poles is shown from end to end.
    expect(viewAround((x) => x * x, 0).yMax).toBeGreaterThan(9);
  });

  it('is narrower around a point where a wide view would show a steep graph as level', () => {
    // The limits at the centre are 2 and 5, and e^5 = 148.4 at 1.
    for (const [f, x0, limit] of [[(x: number) => (Math.exp(2 * x) - 1) / x, 0, 2], [(x: number) => (Math.exp(5 * x) - 1) / x, 0, 5], [(x: number) => Math.exp(5 * x), 1, Math.exp(5)]] as const) {
      const next = viewAround(f, x0);
      expect(next.xMax - x0).toBeLessThan(3);
      expect(limit).toBeGreaterThan(next.yMin + 0.2 * (next.yMax - next.yMin));
    }
    // x⁴ looks the same at every scale, and a constant is level at every scale.
    for (const f of [(x: number) => x ** 4, Math.sin, () => 2]) expect(viewAround(f, 0)).toMatchObject({ xMin: -3, xMax: 3 });
  });

  it('follows a graph from a point as far as it stays inside', () => {
    const inside = (x: number) => Math.abs(Math.tan(x)) <= 1;
    // tan x stays between −1 and 1 for |x| ≤ π/4 = 0.785…
    expect(stretchAround(inside, 0.3, -4, 4)).toEqual([-0.78, 0.78]);
    expect(stretchAround(inside, 0.3, 0, 0.55)).toEqual([0, 0.55]);
    expect(stretchAround(() => true, 1, -4, 4.1)).toEqual([-4, 4.1]);
  });
});

it('continues an angle past a whole turn and stops at the ends', () => {
  expect(continueAngle(2, 358, -30, 390)).toBe(362);
  expect(continueAngle(-2, 1, -30, 390)).toBe(-2);
  expect(continueAngle(-179, 180, -30, 390)).toBe(181);
  expect(continueAngle(60, 385, -30, 390)).toBe(390);
  expect(continueAngle(-60, -25, -30, 390)).toBe(-30);
});
