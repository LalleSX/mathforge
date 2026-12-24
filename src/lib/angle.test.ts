import { expect, it } from 'vitest';
import { texBothUnits, texExact } from './angle.ts';

it.each([
  [0, '= 0^\\circ = 0'],
  [30, '= 30^\\circ = \\frac{\\pi}{6}'],
  [180, '= 180^\\circ = \\pi'],
  [210, '= 210^\\circ = \\frac{7\\pi}{6}'],
  [360, '= 360^\\circ = 2\\pi'],
  [-30, '= -30^\\circ = -\\frac{\\pi}{6}'],
  [37, '= 37^\\circ = \\frac{37\\pi}{180}'],
  [(0.7 * 180) / Math.PI, '= 0{,}7 \\approx 40{,}11^\\circ'],
  [70.5, '\\approx 1{,}23 \\approx 70{,}5^\\circ'],
])('writes %d degrees in both units', (degrees, expected) => expect(texBothUnits(degrees)).toBe(expected));

it.each([
  ['cos', 0, '1'],
  ['cos', 30, '\\frac{\\sqrt{3}}{2}'],
  ['sin', 30, '\\frac{1}{2}'],
  ['sin', 45, '\\frac{\\sqrt{2}}{2}'],
  ['cos', 90, '0'],
  ['cos', 120, '-\\frac{1}{2}'],
  ['sin', 225, '-\\frac{\\sqrt{2}}{2}'],
  ['sin', 360, '0'],
  ['sin', -30, '-\\frac{1}{2}'],
  ['sin', 40, null],
] as const)('knows the exact %s of %d degrees', (name, degrees, expected) => expect(texExact(name, degrees)).toBe(expected));

it('has an exact value for every standard angle within reach', () => {
  for (const name of ['cos', 'sin'] as const) {
    for (let degrees = -210; degrees <= 390; degrees += 15) {
      if (degrees % 30 === 0 || degrees % 45 === 0) expect(texExact(name, degrees), `${name} ${degrees}`).not.toMatch(/cos|sin/);
    }
  }
});
