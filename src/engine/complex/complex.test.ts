import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { toLatex } from '../expressions/latex.ts';
import { createLatexParser } from '../expressions/parseLatex.ts';
import { parseText } from '../expressions/text.ts';
import type { AnswerForm } from '../validation/answer.ts';
import { validateAnswer } from '../validation/answer.ts';
import { ComplexError, complexParts, evaluateComplex, exponentialForm, rectangular } from './complex.ts';

const parser = createLatexParser(new LatexSyntax());
const tex = (latex: string): Expr => {
  const r = parser.parse(latex, { complex: true });
  if (!r.ok) throw new Error(`${latex}: ${r.error} ${r.detail}`);
  return r.expr;
};
const check = (expected: string, latex: string, form?: AnswerForm) =>
  validateAnswer({ expected: parseText(expected), complex: true, exact: true, ...(form ? { form } : {}) }, tex(latex));

describe('complex arithmetic is proved exactly', () => {
  it.each([
    ['(1+i)(2-3i)', '5-i'],
    ['i^2', '-1'],
    ['i^(-1)', '-i'],
    ['(3+4i)/(1-2i)', '-1+2i'],
    ['(1+i)^8', '16'],
    ['(1+sqrt(3)i)^3', '-8'],
    ['e^(i pi)', '-1'],
    ['2e^(i pi/3)', '1+i\\sqrt{3}'],
    ['e^(i pi/4)', '\\frac{\\sqrt{2}}{2}+\\frac{\\sqrt{2}}{2}i'],
    ['4e^(-i pi/6)', '4\\left(\\cos\\left(\\frac{\\pi}{6}\\right)-i\\sin\\left(\\frac{\\pi}{6}\\right)\\right)'],
    ['e^(2+i pi/2)', 'i\\mathrm{e}^2'],
    ['|3-4i|', '5'],
    ['3-2i', '\\overline{3+2i}'],
    ['2^i', '\\mathrm{e}^{i\\ln 2}'],
  ])('%s = %s', (a, b) => {
    expect(check(a, b).status).toBe('correct');
  });

  it.each([
    ['(1+i)(2-3i)', '-1-i'],
    ['i^2', '1'],
    ['|1+i|', '2'],
    ['2e^(i pi/3)', '\\sqrt{3}+i'],
    // |z|² and z² differ for complex numbers, although they agree for real ones.
    ['|1+i|^2', '(1+i)^2'],
  ])('%s ≠ %s', (a, b) => {
    const r = check(a, b);
    expect(r.status).toBe('incorrect');
    expect(r.verdict.verdict).toBe('different');
  });

  it('never compares a number with its value on a different branch of a root', () => {
    expect(check('2i', '\\sqrt{-4}')).toMatchObject({ status: 'undetermined', issue: 'negative-root' });
    expect(() => complexParts(parseText('(1+i)^(1/2)'))).toThrow(ComplexError);
    expect(() => complexParts(parseText('1/(i^2+1)'))).toThrow(ComplexError);
  });

  it('agrees with floating-point arithmetic', () => {
    const z = evaluateComplex(parseText('(2-3i)^5/(1+4i)^2'));
    // (2−3i)^5 = 122 − 597i·… computed by repeated multiplication.
    let [re, im] = [1, 0];
    for (let k = 0; k < 5; k++) [re, im] = [re * 2 + im * 3, im * 2 - re * 3];
    const [c, d] = [-15, 8];
    expect(z.re).toBeCloseTo((re * c + im * d) / (c * c + d * d), 10);
    expect(z.im).toBeCloseTo((im * c - re * d) / (c * c + d * d), 10);
  });
});

describe('requested forms', () => {
  it('asks for a + bi when the value is right but the calculation is not finished', () => {
    for (const latex of ['(1+i)(2-3i)', '2-3i+2i+3', '\\frac{10-2i}{1+1}', '5+i-2i']) {
      expect(check('(1+i)(2-3i)', latex, 'rectangular'), latex).toMatchObject({ status: 'incomplete', issue: 'not-rectangular' });
    }
    for (const latex of ['5-i', '-i+5', '5-1i']) expect(check('(1+i)(2-3i)', latex, 'rectangular').status, latex).toBe('correct');
    for (const latex of ['\\frac{3+4i}{5}', '\\frac35+\\frac{4}{5}i', '\\frac{3}{5}+\\frac{4i}{5}']) expect(check('3/5+4i/5', latex, 'rectangular').status, latex).toBe('correct');
  });

  it('accepts r e^{iθ} with any angle for the same number, but not a negative modulus', () => {
    for (const latex of ['2\\mathrm{e}^{i\\frac{\\pi}{3}}', '2e^{i\\pi/3}', '2e^{-\\frac{5\\pi}{3}i}']) expect(check('1+sqrt(3)i', latex, 'exponential').status, latex).toBe('correct');
    expect(check('1+sqrt(3)i', '-2e^{i\\frac{4\\pi}{3}}', 'exponential')).toMatchObject({ status: 'incomplete', issue: 'not-exponential' });
    expect(check('1+sqrt(3)i', '1+i\\sqrt{3}', 'exponential')).toMatchObject({ status: 'incomplete', issue: 'not-exponential' });
  });

  it('treats a rounded value as rounded, never as exact', () => {
    expect(check('1/2+sqrt(3)/2*i', '0{,}5+0{,}87i', 'rectangular').status).toBe('approximate');
    expect(check('1/2+sqrt(3)/2*i', '0{,}5+0{,}81i', 'rectangular').status).toBe('incorrect');
  });
});

describe('printing', () => {
  it.each([
    [rectangular(parseText('3'), parseText('-1')), '3 - \\mathrm{i}'],
    [rectangular(parseText('0'), parseText('2')), '2\\mathrm{i}'],
    [rectangular(parseText('-3/2'), parseText('sqrt(3)/2')), '-\\frac{3}{2} + \\frac{1}{2}\\sqrt{3}\\mathrm{i}'],
    [exponentialForm(parseText('2'), parseText('-3pi/4')), '2\\mathrm{e}^{-\\frac{3}{4}\\mathrm{i}\\pi}'],
    [exponentialForm(parseText('1'), parseText('pi')), '\\mathrm{e}^{\\mathrm{i}\\pi}'],
  ])('%#', (e, latex) => {
    expect(toLatex(e)).toBe(latex);
  });
});

it('keeps i out of real answers', () => {
  expect(parser.parse('2i')).toMatchObject({ ok: false, error: 'unknown-symbol', detail: 'i' });
  expect(validateAnswer({ expected: parseText('-1') }, parseText('i^2+0x')).status).not.toBe('incorrect');
});
