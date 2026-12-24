import { describe, expect, it } from 'vitest';
import { parseText } from '../expressions/text.ts';
import { isDefinedOn } from './domain.ts';

const isDefined = (f: string, a: string, b: string): boolean => isDefinedOn(parseText(f), parseText(a), parseText(b));

describe('isDefinedOn', () => {
  it.each([
    ['1/x', '1', '2'],
    ['1/x', '-1', '-2'],
    ['1/x', '1/10^10', '1'],
    ['1/(x^2 - 3x + 3)', '-5', '5'],
    ['ln(1 + x^3)', '-1/2', '1000'],
    ['tan(x)', '-3/2', '3/2'],
    ['x^(1/3)', '-8', '8'],
    ['1/(2 + sin(x))', '0', '100'],
    ['ln(abs(x^2 - 1))', '-1/2', '1/2'],
    // The least value 0 is taken at an end, or in between.
    ['sqrt(x)', '0', '1'],
    ['sqrt(2 - x^2)', '-sqrt(2)', 'sqrt(2)'],
    ['sqrt(2x - x^2)', '0', '2'],
    ['sqrt(sin(x))', '0', 'pi'],
    ['arcsin(x/pi)', '-pi', 'pi'],
    ['sqrt(1 + cos(x))', '0', '10'],
    ['sqrt(x^2 - 2x + 1)', '0', '3'],
  ])('%s from %s to %s', (f, a, b) => expect(isDefined(f, a, b)).toBe(true));

  it.each([
    ['1/x', '-1', '2'],
    ['1/x', '0', '1'],
    ['1/(x - 1/3)^2', '0', '1'],
    ['1/(x^2 - 2)', '1', '2'],
    ['ln(x)', '0', '1'],
    ['sqrt(x)', '-1/10^9', '1'],
    ['tan(x)', '1', '2'],
    ['arccos(x)', '0', '1.0001'],
    ['1/(sin(x) - cos(x))', '0', '1'],
    ['x^pi', '-1', '1'],
    ['x^(-pi)', '0', '1'],
    // Narrow gaps that samples would step over.
    ['1/(e^(-9x^2) - 1/2)^2', '-1000', '1007'],
    ['sqrt(x^2 - 1/10^10)', '-1/3', '2'],
    // No numbers to work with.
    ['a x', '0', '1'],
    ['x', '0', 'a'],
    ['x', '0', '1/0'],
  ])('not %s from %s to %s', (f, a, b) => expect(isDefined(f, a, b)).toBe(false));

  it('gives up when it takes too many pieces', () => expect(isDefined('1/(sin(x) + cos(x) + 3/2)', '0', '10^6')).toBe(false));
});
