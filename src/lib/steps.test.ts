import { expect, it } from 'vitest';
import { logSteps, nearestStep } from './steps.ts';

it('covers several orders of magnitude with round numbers', () => {
  const steps = logSteps(1e-5, 2);
  expect(steps[0]).toBe(0.00001);
  expect(steps.at(-1)).toBe(2);
  for (const h of [0.1, 0.01, 0.001, 0.0015]) expect(steps).toContain(h);
  for (const [i, s] of steps.entries()) if (i > 0) expect(s / steps[i - 1]!).toBeLessThan(1.6);
});

it('finds the closest step', () => {
  const steps = logSteps(0.01, 1);
  expect(steps[nearestStep(steps, 0.5)]).toBe(0.5);
  expect(steps[nearestStep(steps, 7)]).toBe(1);
  expect(steps[nearestStep(steps, 0)]).toBe(0.01);
});
