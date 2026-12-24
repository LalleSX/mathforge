import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import { sub } from './expr.ts';
import { toLatex } from './latex.ts';
import { createLatexParser } from './parseLatex.ts';
import { simplify } from './simplify.ts';
import { parseText } from './text.ts';

const t = String.raw;
const parser = createLatexParser(new LatexSyntax());

describe('toLatex: an absolute value as the argument of a function', () => {
  const cases: Array<[string, string]> = [
    ['ln(abs(x))', t`\ln|x|`],
    ['2ln(abs(3x - 1))', t`2\ln|3x - 1|`],
    ['ln(abs(x^2 - 4))/2', t`\frac{\ln|x^{2} - 4|}{2}`],
    ['ln(abs(x))^2', t`\ln^{2}|x|`],
    ['cos(abs(x))', t`\cos|x|`],
    // Stretching bars around a fraction, and where the bar is followed by a sign or a function name.
    ['ln(abs(x/2))', t`\ln\left|\frac{x}{2}\right|`],
    ['ln(abs(cos(x)))', t`\ln\left|\cos(x)\right|`],
    ['ln(abs(-x))', t`\ln\left|-x\right|`],
  ];
  it.each(cases)('%s', (src, latex) => expect(toLatex(parseText(src))).toBe(latex));
  it.each(cases)('%s is read back as the same function', (src, latex) => {
    const read = parser.parse(latex);
    expect(read.ok && isIdenticallyZero(sub(read.expr, parseText(src))).status).toBe('zero');
  });

  it('keeps parentheses around everything else', () => {
    expect(toLatex(parseText('ln(x)'))).toBe(t`\ln(x)`);
    expect(toLatex(parseText('ln(2abs(x))'))).toBe(t`\ln(2\left|x\right|)`);
    expect(toLatex(parseText('sin(x/2)^2'))).toBe(t`\sin^{2}\left(\frac{x}{2}\right)`);
  });
  it('leaves an absolute value by itself unchanged', () => expect(toLatex(parseText('abs(x)'))).toBe(t`\left|x\right|`));
});

describe('toLatex: π and other commands before a letter, and π below the line', () => {
  it.each([
    ['sin(pi*x)', t`\sin(\pi x)`],
    ['2pi*x', t`2\pi x`],
    ['cos(pi*x)/pi', t`\frac{1}{\pi}\cos(\pi x)`],
    // Short numerators stay above the line.
    ['x/pi', t`\frac{x}{\pi}`],
    ['sqrt(3)/pi', t`\frac{\sqrt{3}}{\pi}`],
    ['ln(2)/pi', t`\frac{\ln(2)}{\pi}`],
  ])('%s', (src, latex) => {
    expect(toLatex(parseText(src))).toBe(latex);
    const read = parser.parse(latex);
    expect(read.ok && isIdenticallyZero(sub(read.expr, parseText(src))).status).toBe('zero');
  });
  it('puts the number and π in one fraction before a long factor', () => {
    expect(toLatex(simplify(parseText('2sin(3x)/(5pi)')))).toBe(t`\frac{2}{5\pi}\sin(3x)`);
  });
});
