import { describe, expect, it } from 'vitest';
import type { Point } from './plot.ts';
import { samplePlot, sampleRegion } from './plot.ts';

const view = { xMin: -2, xMax: 2, yMin: -2, yMax: 2, samples: 201 };
const zero = (): number => 0;
/** Signed area of a closed outline; its size is the area when the outline does not cross itself. */
const area = (outline: readonly Point[]): number =>
  outline.reduce((s, [x, y], i) => {
    const [u, v] = outline[(i + 1) % outline.length]!;
    return s + (x * v - u * y) / 2;
  }, 0);

describe('samplePlot', () => {
  it('ends exactly at the edge, where a root may have its last value', () => {
    const [segment] = samplePlot((x) => Math.sqrt(0.3 - x), { ...view, xMin: 0.1, xMax: 0.3, samples: 200 });
    expect(segment!.at(-1)).toEqual([0.3, 0]);
  });

  // No sample falls on 0 here.
  const uneven = { ...view, samples: 200 };
  it('starts a root on the axis', () => {
    const [segment] = samplePlot(Math.sqrt, uneven);
    expect(segment![0]![0]).toBeCloseTo(0, 9);
    expect(segment![0]![1]).toBeCloseTo(0, 5);
    const [mirrored] = samplePlot((x) => Math.sqrt(-x), uneven);
    expect(mirrored!.at(-1)![1]).toBeCloseTo(0, 5);
  });
  it('follows a logarithm out of the view', () => {
    const [segment] = samplePlot((x) => (x > 0 ? Math.log(x) : NaN), uneven);
    expect(segment![0]![1]).toBeLessThan(-10);
  });
  it.each<[string, (x: number) => number, number]>([
    ['a pole that is weak in this view', (x) => 0.005 / x, 0],
    ['a pole between two samples', (x) => 0.1 / (x - 0.303), 0.303],
    ['a pole of a function far from the axis', (x) => 1 + 0.01 * Math.tan(x), Math.PI / 2],
  ])('follows both branches out of the view at %s', (_name, f, pole) => {
    const branches = samplePlot(f, uneven).filter((s) => Math.abs(s.at(-1)![0] - pole) < 0.01 || Math.abs(s[0]![0] - pole) < 0.01);
    expect(branches).toHaveLength(2);
    expect(Math.abs(branches[0]!.at(-1)![1])).toBeGreaterThan(5);
    expect(Math.abs(branches[1]![0]![1])).toBeGreaterThan(5);
    expect(Math.sign(branches[0]!.at(-1)![1])).toBe(-Math.sign(branches[1]![0]![1]));
  });
  it('separates the two sides of a jump that is smaller than the view', () => {
    const segments = samplePlot((x) => Math.abs(x) / x, uneven);
    expect(segments.map((s) => [s[0]![1], s.at(-1)![1]])).toEqual([[-1, -1], [1, 1]]);
  });
  it.each<[string, (x: number) => number]>([
    ['a steep line', (x) => 1000 * x],
    ['a sudden rise', (x) => Math.atan(1e4 * (x - 0.1234))],
    ['a function that turns faster than the samples', (x) => Math.sin(1 / x)],
  ])('keeps %s together', (_name, f) => expect(samplePlot(f, uneven)).toHaveLength(1));
  it('leaves no gap around a single undefined point', () => {
    const segments = samplePlot((x) => (x === 0 ? NaN : Math.sin(x) / x), view);
    expect(segments).toHaveLength(2);
    expect(segments[0]!.at(-1)![0]).toBeCloseTo(0, 9);
    expect(segments[1]![0]![0]).toBeCloseTo(0, 9);
  });
});

describe('sampleRegion', () => {
  it('outlines the region between two graphs', () => {
    const regions = sampleRegion((x) => x + 2, (x) => x * x, { ...view, xMin: -1, xMax: 2 });
    expect(regions).toHaveLength(1);
    expect(Math.abs(area(regions[0]!))).toBeCloseTo(4.5, 3);
  });
  it('breaks where either function is undefined', () => {
    for (const region of [sampleRegion(Math.log, zero, view), sampleRegion(zero, Math.log, view)]) {
      expect(region).toHaveLength(1);
      expect(Math.min(...region[0]!.map(([x]) => x))).toBeGreaterThan(0);
    }
  });
  it('leaves the view at a pole and does not cross it', () => {
    const regions = sampleRegion((x) => 1 / x, zero, view);
    expect(regions).toHaveLength(2);
    for (const [i, side] of [-1, 1].entries()) {
      for (const [x, y] of regions[i]!) {
        expect(x * side).toBeGreaterThan(0);
        expect(y * side).toBeGreaterThanOrEqual(0);
        expect(Math.abs(y)).toBeLessThanOrEqual(18);
      }
    }
  });
});
