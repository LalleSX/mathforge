import { describe, expect, it } from 'vitest';
import type { WidgetSpec } from '@/types/content.ts';
import { widgetProblems } from './widgetChecks.ts';

const view = { xMin: -2, xMax: 2, yMin: -1, yMax: 4 };

describe('widgetProblems', () => {
  it.each<[WidgetSpec, string]>([
    [{ widget: 'area', fn: 'x', a: 2, b: 1 }, 'a is not less than b'],
    [{ widget: 'riemann', fn: 'x', a: 0, b: 1, n: 2.5 }, 'n is not a number of strips'],
    [{ widget: 'riemann', fn: 'x', a: -2, b: 1, n: 4, view }, 'a or b is not inside the view'],
    [{ widget: 'limit', fn: 'x^2', x0: 5, view }, 'x0 is not inside the view'],
    [{ widget: 'limit', fn: 'x^2', x0: 0, view: { ...view, yMax: -1 } }, 'the view is empty'],
    [{ widget: 'unit-circle', theta: 7 }, 'theta is not from −π to 2π'],
    [{ widget: 'inverse', fn: '1/x', x0: 0 }, 'f is not defined at x0'],
    [{ widget: 'inverse', fn: 'x^2', x0: 1 }, 'f is not one-to-one on the domain'],
    [{ widget: 'inverse', fn: 'tan(x)', x0: 1 }, 'f is not one-to-one on the domain'],
    [{ widget: 'inverse', fn: '2', x0: 1 }, 'f is not one-to-one on the domain'],
  ])('finds what is wrong with %j', (w, problem) => expect(widgetProblems(w)).toEqual([problem]));

  it.each<WidgetSpec>([
    { widget: 'riemann', fn: 'x^2', a: 0, b: 1, n: 4, view },
    { widget: 'area', fn: 'ln(x)', a: 1, b: 3 },
    { widget: 'unit-circle', theta: -Math.PI / 4 },
    { widget: 'inverse', fn: 'x^2', x0: 1, domain: [0, 3] },
    { widget: 'inverse', fn: 'sin(x)', x0: 1, domain: [-Math.PI / 2, Math.PI / 2] },
    { widget: 'inverse', fn: '1/x', x0: 2 },
    { widget: 'inverse', fn: 'exp(x)', x0: 1 },
    { widget: 'inverse', fn: 'x^3', x0: 1 },
    { widget: 'transform', fn: 'x^2' },
  ])('accepts %j', (w) => expect(widgetProblems(w)).toEqual([]));
});
