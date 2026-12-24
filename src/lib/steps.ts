/** Round numbers from min to max, spread evenly on a logarithmic scale: …, 0.1, 0.15, 0.2, 0.3, … */
export function logSteps(min: number, max: number): number[] {
  const out: number[] = [];
  for (let k = Math.floor(Math.log10(min)); 10 ** k <= max; k++) {
    for (const digits of [1, 1.5, 2, 3, 4, 5, 6, 8]) {
      const value = Number(`${digits}e${k}`);
      if (value >= min && value <= max) out.push(value);
    }
  }
  return out;
}

/** The position of the step closest to `value`. */
export const nearestStep = (steps: readonly number[], value: number): number =>
  steps.reduce((best, s, i) => (Math.abs(s - value) < Math.abs(steps[best]! - value) ? i : best), 0);
