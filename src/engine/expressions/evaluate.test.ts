import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import { derivative } from '../calculus/differentiate.ts';
import { compile, evaluate, hasNonFiniteConstant, restrictToDomain } from './evaluate.ts';
import { num, pow, X } from './expr.ts';
import { createLatexParser } from './parseLatex.ts';
import { parseText } from './text.ts';

const latex = createLatexParser(new LatexSyntax());

describe('domains in the calculator and plot', () => {
  it.each(['1/0', '0^0', 'x/0', 'x + ln(0)', 'sqrt(-1)*sin(x)'])('detects an undefined constant in %s', (source) => {
    expect(hasNonFiniteConstant(parseText(source))).toBe(true);
  });

  it.each(['ln(x)', 'x/x', 'sqrt(x)', 'exp(-3*x)', 'x^(1/3)'])('leaves the domain of %s to runtime', (source) => {
    expect(hasNonFiniteConstant(parseText(source))).toBe(false);
  });

  it('only plots the derivative of ln on the positive half-line', () => {
    const expr = parseText('ln(x)');
    const df = restrictToDomain(compile(derivative(expr)), compile(expr));
    expect(df(-1)).toBeNaN();
    expect(df(0)).toBeNaN();
    expect(df(2)).toBeCloseTo(0.5);
  });
});

describe('real rational powers on the negative half-line', () => {
  it.each([
    ['x^(1/3)', '\\sqrt[3]{x}', -2],
    ['x^(2/3)', 'x^{\\frac{2}{3}}', 4],
    ['x^(4/6)', 'x^{4/6}', 4],
    ['x^(-2/3)', 'x^{-\\frac{2}{3}}', 1 / 4],
    ['x^(-1/3)', 'x^{\\frac{-1}{3}}', -1 / 2],
    ['x^(1-1/3)', 'x^{1-\\frac{1}{3}}', 4],
  ] as const)('evaluates and plots %s', (source, tex, value) => {
    const parsed = latex.parse(tex);
    if (!parsed.ok) throw new Error(parsed.error);
    for (const e of [parsed.expr, parseText(source)]) {
      expect(evaluate(e, { x: -8 })).toBeCloseTo(value);
      expect(compile(e)(-8)).toBeCloseTo(value);
    }
  });

  it('uses the parity of the reduced numerator in the derivative too', () => {
    const f = pow(X, num(1, 3));
    expect(compile(derivative(f))(-8)).toBeCloseTo(1 / 12);
    expect(compile(derivative(f))(0)).toBeNaN();
  });

  it.each(['x^(1/2)', 'x^(3/4)', 'x^(2/4)', 'x^pi', 'x^(1/0)'])('keeps %s undefined', (source) => {
    const e = parseText(source);
    expect(evaluate(e, { x: -8 })).toBeNaN();
    expect(compile(e)(-8)).toBeNaN();
  });
});
