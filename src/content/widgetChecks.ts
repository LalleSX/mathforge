/** Checks on the parameters of a figure that its type cannot express. */
import { compile } from '@/engine/expressions/evaluate.ts';
import { parseText } from '@/engine/expressions/text.ts';
import type { WidgetSpec } from '@/types/content.ts';

/** Whether f takes every value once at most on the interval, judged from samples. */
function isOneToOne(f: (x: number) => number, from: number, to: number): boolean {
  const steps = 300;
  const at = (i: number): number => f(from + ((to - from) * i) / steps);
  // Between two neighbouring points, the graph rises or falls through the value halfway. It does neither at a pole.
  const pieces = Array.from({ length: steps }, (_, i) => ({ start: at(i), level: at(i + 0.5), end: at(i + 1) }));
  const slopes = pieces.filter((p) => (p.start < p.level && p.level < p.end) || (p.start > p.level && p.level > p.end));
  const crossings = (level: number): number => slopes.filter((p) => p.start < level !== p.end < level).length;
  return slopes.length > 0 && slopes.every((p) => crossings(p.level) === 1);
}

/** What is wrong with the parameters, in words. A good figure gives an empty list. */
export function widgetProblems(w: WidgetSpec): string[] {
  const view = 'view' in w ? w.view : undefined;
  const inView = (x: number): boolean => !view || (view.xMin < x && x < view.xMax);
  const rules: [ok: boolean, problem: string][] = [[!view || (view.xMin < view.xMax && view.yMin < view.yMax), 'the view is empty']];
  if ('x0' in w) rules.push([inView(w.x0), 'x0 is not inside the view']);
  switch (w.widget) {
    case 'riemann':
    case 'area':
      rules.push([w.a < w.b, 'a is not less than b'], [inView(w.a) && inView(w.b), 'a or b is not inside the view']);
      if (w.widget === 'riemann') rules.push([Number.isInteger(w.n) && w.n >= 1, 'n is not a number of strips']);
      break;
    case 'unit-circle':
      rules.push([w.theta >= -Math.PI && w.theta <= 2 * Math.PI, 'theta is not from −π to 2π']);
      break;
    case 'inverse': {
      const f = compile(parseText(w.fn));
      const [from, to] = w.domain ?? (view ? [view.xMin, view.xMax] : [-4, 4]);
      rules.push([from <= w.x0 && w.x0 <= to && Number.isFinite(f(w.x0)), 'f is not defined at x0'], [isOneToOne(f, from, to), 'f is not one-to-one on the domain']);
      break;
    }
  }
  return rules.flatMap(([ok, problem]) => (ok ? [] : [problem]));
}
