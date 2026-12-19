import { describe, expect, it } from 'vitest';
import { sub } from '../expressions/expr.ts';
import { parseText } from '../expressions/text.ts';
import { isIdenticallyZero } from './normalForm.ts';

const same = (a: string, b: string): boolean => isIdenticallyZero(sub(parseText(a), parseText(b))).status === 'zero';

it('returns unknown for powers outside the expansion budget', () => {
  for (const source of ['7^(100000001/2)', 'x^(-100000001/2)', '((3^40)^40)^40']) {
    expect(isIdenticallyZero(parseText(source))).toEqual({ status: 'unknown', reason: 'limit' });
  }
});

describe('normal form: proves identities that hold on the common domain', () => {
  it.each([
    ['(x+1)^2', 'x^2+2x+1'],
    ['2x*3', '6x'],
    ['x/x', '1'],
    ['1/(x+1) + 1/(x-1)', '2x/(x^2-1)'],
    ['(x^2-1)/(x-1)', 'x+1'],
    ['sqrt(x)*sqrt(x)', 'x'],
    ['sqrt(-x)*sqrt(-x)', '-x'],
    ['((x+1)^(1/3))^2', '(x+1)^(2/3)'],
    ['sqrt(sqrt(x+1))', '(x+1)^(1/4)'],
    ['x^(3/2)', 'x*sqrt(x)'],
    ['1/(2sqrt(x))', 'x^(-1/2)/2'],
    ['sqrt(8)', '2sqrt(2)'],
    ['sqrt(2)/2', '1/sqrt(2)'],
    ['e^(2x)', 'e^x*e^x'],
    ['e^(x+1)', 'e*e^x'],
    ['exp(x)', 'e^x'],
    ['2^x', 'e^(x ln(2))'],
    ['ln(4)', '2ln(2)'],
    ['ln(2x)', 'ln(2)+ln(x)'],
    ['ln(x^3)', '3ln(x)'],
    ['ln(e^x)', 'x'],
    ['e^(ln(x))', 'x'],
    ['e^(2ln(x))', 'x^2'],
    ['sin(x)^2+cos(x)^2', '1'],
    ['sin(2x)', '2sin(x)cos(x)'],
    ['cos(2x)', '1-2sin(x)^2'],
    ['cos(2x)', 'cos(x)^2-sin(x)^2'],
    ['tan(x)', 'sin(x)/cos(x)'],
    ['1+tan(x)^2', '1/cos(x)^2'],
    ['sin(x+pi/2)', 'cos(x)'],
    ['sin(pi/3)', 'sqrt(3)/2'],
    ['cos(pi)', '-1'],
    ['sin(-x)', '-sin(x)'],
    ['sin(x/2)*cos(x/2)', 'sin(x)/2'],
    ['|x|^2', 'x^2'],
    ['|-3x|', '3|x|'],
    ['log(100)', '2'],
    ['x^(1/3)*x^(2/3)', 'x'],
    ['sqrt(x^2+1)^2', 'x^2+1'],
    ['2sqrt(x+1)', 'sqrt(4x+4)'],
    ['cos(x^2)*2x', '2x*cos(x^2)'],
  ])('%s ≡ %s', (a, b) => {
    expect(same(a, b)).toBe(true);
  });
});

describe('normal form: never proves false identities', () => {
  it.each([
    ['x+1', 'x'],
    ['sqrt(x^2)', 'x'],
    ['sqrt((x+1)^(2/3))', '(x+1)^(1/3)'],
    ['sqrt((1+x)^(1/3)*(1+x)^(1/3))', '(1+x)^(1/3)'],
    ['ln(x^2)', '2ln(x)'],
    ['sin(2x)', '2sin(x)'],
    ['e^(2x)', '2e^x'],
    ['ln(-x)', 'ln(x)'],
    ['(x+1)^2', 'x^2+1'],
    ['|x|', 'x'],
    ['x^(2/3)', 'x^(1/3)^2*2'],
    ['cos(x)', 'sin(x)'],
    ['1/(x+1)', '1/x+1'],
  ])('%s ≢ %s', (a, b) => {
    expect(same(a, b)).toBe(false);
  });
});
