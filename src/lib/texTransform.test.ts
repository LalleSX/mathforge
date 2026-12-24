import { describe, expect, it } from 'vitest';
import { substitute, sym } from '@/engine/expressions/expr.ts';
import { toLatex } from '@/engine/expressions/latex.ts';
import { parseText } from '@/engine/expressions/text.ts';
import { SLOT, texTransform } from './texTransform.ts';

const NONE = { a: 1, b: 1, c: 0, d: 0 };
const slot = (source: string): string => toLatex(substitute(parseText(source), 'x', sym(SLOT)), { decimalSeparator: ',' });

describe('texTransform', () => {
  it.each([
    [NONE, 'f(x)'],
    [{ a: 2, b: 3, c: 1, d: -1 }, '2f(3(x - 1)) - 1'],
    [{ a: -1, b: -1, c: 0, d: 2 }, '-f(-x) + 2'],
    [{ a: -1.5, b: -1, c: -2, d: 0 }, '-1{,}5f(-(x + 2))'],
    [{ a: 1, b: 0.5, c: 0, d: 0 }, 'f(0{,}5x)'],
    [{ a: 1, b: 0, c: 3, d: 1 }, 'f(0) + 1'],
    [{ a: 0, b: 2, c: 1, d: -2 }, '-2'],
    [{ a: 0, b: 1, c: 0, d: 0 }, '0'],
  ])('writes %j without needless ones, zeros and signs', (t, latex) => {
    expect(texTransform(`f(${SLOT})`, t)).toBe(latex);
  });

  it.each([
    ['x^2', { c: 1 }, '(x - 1)^{2}'],
    ['x^2', { b: 2 }, '(2x)^{2}'],
    ['x^2', { a: 2, d: 1 }, '2x^{2} + 1'],
    ['x', { b: 2, c: 1 }, '2(x - 1)'],
    ['x', { a: 3, b: 2 }, '3 \\cdot 2x'],
    ['x', { a: 3, c: -1 }, '3(x + 1)'],
    ['x^2 + 1', { a: -1, d: 1 }, '-(x^{2} + 1) + 1'],
    ['x^2 + 1', { a: 2 }, '2(x^{2} + 1)'],
    ['-x^2', { a: 2 }, '2(-x^{2})'],
    ['-x', { c: 2 }, '-(x - 2)'],
    ['1/x', { a: 2, c: 1 }, '2 \\cdot \\frac{1}{x - 1}'],
    ['sin(x)', { a: 0.5, b: 2 }, '0{,}5\\sin(2x)'],
    ['sqrt(x)', { a: -2, b: -1, c: 3 }, '-2\\sqrt{-(x - 3)}'],
    ['|x|', { a: 2, c: 1 }, '2\\left|x - 1\\right|'],
    ['exp(x)', { a: 3, b: -1 }, '3\\mathrm{e}^{-x}'],
    ['exp(-x^2)', { c: 1 }, '\\mathrm{e}^{-(x - 1)^{2}}'],
    ['x sin(x)', { b: 2 }, '(2x)\\sin(2x)'],
    ['3', { a: 2, d: 1 }, '2 \\cdot 3 + 1'],
    ['sin(pi x)', { a: 2 }, '2\\sin(\\pi\\cdot x)'],
    ['sin(pi x)', { b: 2, c: 1 }, '\\sin(\\pi(2(x - 1)))'],
    ['x^2', { a: 1.5, b: 0 }, '1{,}5 \\cdot 0^{2}'],
    ['x^2 - 2x', { b: 0 }, '0^{2} - 2(0)'],
  ])('transforms %s by %j', (source, t, latex) => {
    expect(texTransform(slot(source), { ...NONE, ...t })).toBe(latex);
  });

  it('keeps numbers apart when they are coloured', () => {
    const colour = (v: number) => `\\htmlClass{c-delta}{${v}}`;
    expect(texTransform(SLOT, { a: 3, b: 2, c: 0, d: 0 }, colour)).toBe('\\htmlClass{c-delta}{3} \\cdot \\htmlClass{c-delta}{2}x');
    expect(texTransform(slot('x^2'), { a: -2, b: 1, c: 1, d: 0 }, colour)).toBe('-\\htmlClass{c-delta}{2}(x - \\htmlClass{c-delta}{1})^{2}');
  });
});
