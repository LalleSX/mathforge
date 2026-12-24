import { describe, expect, it } from 'vitest';
import { evaluate } from '../expressions/evaluate.ts';
import { toLatex } from '../expressions/latex.ts';
import { parseText } from '../expressions/text.ts';
import { exactValue } from './exactValue.ts';

const t = String.raw;

describe('exactValue', () => {
  it.each([
    ['abs(-2)', '2'],
    ['abs(1 - pi)', t`\pi - 1`],
    ['abs(-1/10^10)', t`\frac{1}{10000000000}`],
    ['abs(ln(1))', '0'],
    ['arctan(1)', t`\frac{\pi}{4}`],
    ['arctan(1/sqrt(3))', t`\frac{\pi}{6}`],
    ['arcsin(-1/2)', t`-\frac{\pi}{6}`],
    ['arccos(-1)', t`\pi`],
    ['arctan(2)', t`\arctan(2)`],
    ['sin(-2)', t`-\sin(2)`],
    ['cos(-1)', t`\cos(1)`],
    ['cos(3pi/4)', t`-\frac{\sqrt{2}}{2}`],
    ['4^(3/2)', '8'],
    ['2^(3/2)', t`2\sqrt{2}`],
    ['sqrt(12)', t`2\sqrt{3}`],
    ['sqrt(2) sqrt(3)', t`\sqrt{6}`],
    ['(-8)^(1/3)', '-2'],
    ['(-8)^(2/3)', '4'],
    ['e^(2ln(3))', '9'],
    ['e^(-ln(2))', t`\frac{1}{2}`],
    ['ln(8)', t`3\ln(2)`],
    ['ln(6) - ln(2)', t`\ln(3)`],
    ['ln(1/2)', t`-\ln(2)`],
    ['ln(sqrt(2)/2)', t`-\frac{1}{2}\ln(2)`],
    ['ln(2)/2 - ln(3)/2', t`-\frac{1}{2}\ln\left(\frac{3}{2}\right)`],
    // One logarithm of a large number is harder to read than two of small ones.
    ['3ln(7) + 2ln(11)', t`3\ln(7) + 2\ln(11)`],
    ['2(ln(2) - 1)', t`2\ln(2) - 2`],
    ['-pi/4 + 1', t`1 - \frac{\pi}{4}`],
    ['sqrt(-pi + 5)', t`\sqrt{5 - \pi}`],
    ['e^2 - e^2', '0'],
  ])('%s', (src, expected) => {
    const e = parseText(src);
    const value = exactValue(e);
    expect(toLatex(value)).toBe(expected);
    expect(evaluate(value, {})).toBeCloseTo(evaluate(e, {}), 12);
  });
});
