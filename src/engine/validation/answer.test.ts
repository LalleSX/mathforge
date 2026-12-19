import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { createLatexParser, parseAnswer } from '../expressions/parseLatex.ts';
import { parseText } from '../expressions/text.ts';
import { derivative } from '../calculus/differentiate.ts';
import { validateAnswer, validateDerivation } from './answer.ts';
import { checkEquivalence } from './equivalence.ts';

const parser = createLatexParser(new LatexSyntax());
const tex = (latex: string): Expr => {
  const r = parser.parse(latex);
  if (!r.ok) throw new Error(`${latex}: ${r.error} ${r.detail}`);
  return r.expr;
};

describe('LaTeX input from MathLive', () => {
  it('accepts a pasted point-specific label only for the given point', () => {
    const label = "f'(-2) =";
    expect(parseAnswer(parser, "f'\\left(-2\\right) = -4", label).ok).toBe(true);
    for (const equation of ["f'(2) = -4", "xf'(-2) = -4", "f'(-2) = y = -4"]) {
      expect(parseAnswer(parser, equation, label).ok).toBe(false);
    }
  });

  it.each([
    ['2x\\sin x', '2x sin(x)'],
    ['\\sin^2 x', 'sin(x)^2'],
    ['xe^x', 'x e^x'],
    ['\\mathrm{e}^{2x}', 'e^(2x)'],
    ['\\frac{1}{2\\sqrt{x}}', '1/(2sqrt(x))'],
    ['\\sqrt[3]{x}', 'x^(1/3)'],
    ['\\ln\\left(x^2+1\\right)', 'ln(x^2+1)'],
    ["f'(x)=3x^2", '3x^2'],
    ["f'=3x^2", '3x^2'],
    ['f(x)=3x^2', '3x^2'],
    ['y=3x-2', '3x-2'],
    ['0{,}5x', 'x/2'],
    ['\\cos x^2', 'cos(x^2)'],
    ['\\log(100)', '2'],
    ['2\\pi', '2pi'],
    ['-\\frac{\\sin x}{x^2}+\\frac{\\cos x}{x}', '(x cos(x) - sin(x))/x^2'],
  ])('%s', (latex, text) => {
    expect(checkEquivalence(parseText(text), tex(latex)).result.verdict).toBe('equivalent');
  });

  it('marks Danish decimal input as approximate', () => {
    const e = tex('0{,}5x');
    expect(e.kind === 'mul' && e.factors[0]!.kind === 'num' && e.factors[0]!.approx).toBe(true);
  });

  it('reports unsupported input precisely', () => {
    expect(parser.parse('2x+a')).toMatchObject({ ok: false, error: 'unknown-symbol', detail: 'a' });
    expect(parser.parse('')).toMatchObject({ ok: false, error: 'empty' });
    expect(parser.parse('2x(')).toMatchObject({ ok: false, error: 'syntax' });
  });

  it.each(['x+y=2x', '2f(x)=x', 'f(x)+y=0', "2f'(x)=x", "f'(x)+1=x", "f'(x+2)=2x", "f'(y)=x"])('keeps the entire equation when the left side is not a label: %s', (source) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'not-an-expression' });
  });
});

describe('validateAnswer', () => {
  const f = parseText('x^2 sin(x)');
  const spec = {
    expected: derivative(f),
    mistakes: [{ id: 'productOfDerivatives', expr: derivative(f, { bug: 'productOfDerivatives' }) }],
  };

  it('accepts equivalent forms, proved', () => {
    expect(validateAnswer(spec, tex('x(2\\sin x+x\\cos x)')).status).toBe('correct');
    expect(validateAnswer(spec, tex('x^2\\cos(x)+2x\\sin(x)')).status).toBe('correct');
  });

  it('rejects with a counterexample and names a typical mistake', () => {
    const r = validateAnswer(spec, tex('2x\\cos x'));
    expect(r.status).toBe('incorrect');
    expect(r.mistakeId).toBe('productOfDerivatives');
    expect(r.verdict.verdict).toBe('different');
  });

  it('distinguishes exact from approximate answers', () => {
    const exact = { expected: parseText('e^2'), exact: true };
    expect(validateAnswer(exact, tex('\\mathrm{e}^2')).status).toBe('correct');
    expect(validateAnswer(exact, tex('7{,}389')).status).toBe('approximate');
    expect(validateAnswer(exact, tex('7{,}2')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('1/3'), exact: true }, tex('0{,}333')).status).toBe('approximate');
  });

  it('does not call an answer wrong because of a removable singularity', () => {
    const r = validateAnswer({ expected: parseText('2') }, tex('\\frac{2x}{x}'));
    expect(r.status).toBe('correct');
    expect(r.domain.candidateUndefinedAt).toBe(0);
    const extended = validateAnswer({ expected: parseText('(x^2-1)/(x-1)') }, tex('x+1'));
    expect(extended.status).toBe('correct');
    expect(extended.domain.candidateDefinedOutsideAt).toBe(1);
  });

  it('respects written decimal places, including trailing zeros', () => {
    const expected = parseText('7249/1000');
    expect(validateAnswer({ expected }, tex('7{,}2')).status).toBe('correct-unverified');
    expect(validateAnswer({ expected }, tex('7{,}20')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('145/100') }, tex('1{,}0')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('-1/3'), exact: true }, tex('-0{,}33')).status).toBe('approximate');
  });

  it('only scales a rounding allowance with the factors of the decimal coefficient', () => {
    expect(validateAnswer({ expected: parseText('x/3') }, tex('0{,}333x')).status).toBe('correct-unverified');
    expect(validateAnswer({ expected: parseText('x+1') }, tex('0{,}0x+x+1{,}4')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('x') }, tex('0{,}1\\cdot 0+1{,}04x')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('x') }, tex('1{,}0011x')).status).toBe('incorrect');
  });

  it('reports a smaller domain without rejecting the answer on the common domain', () => {
    const r = validateAnswer({ expected: parseText('ln(x^2)') }, tex('2\\ln x'));
    expect(r.status).not.toBe('incorrect');
    expect(r.domain.candidateUndefinedAt).not.toBeNull();
  });

  it('rejects answers that differ on part of the common domain', () => {
    expect(validateAnswer({ expected: parseText('x') }, tex('\\sqrt{x^2}')).status).toBe('incorrect');
    const root = validateAnswer({ expected: parseText('sqrt((x+1)^(2/3))') }, tex('\\sqrt[3]{x+1}'));
    expect(root).toMatchObject({ status: 'incorrect', verdict: { verdict: 'different' } });
  });

  it('does not award credit for a constant with no real value', () => {
    for (const input of ['0^0', '0/0', '1/0', '\\sqrt{-1}']) {
      expect(validateAnswer({ expected: parseText('1') }, tex(input)).status, input).toBe('undetermined');
    }
  });
});

describe('validateDerivation', () => {
  it('finds the first invalid transformation', () => {
    const spec = { expected: parseText('2x sin(x) + x^2 cos(x)') };
    const lines = ['2x\\sin x+x^2\\cos x', 'x(2\\sin x+x\\cos x)', 'x(2\\sin x+\\cos x)'].map(tex);
    const check = validateDerivation(spec, lines);
    expect(check.firstInvalid).toBe(2);
    expect(check.lines[1]!.verdict.verdict).toBe('equivalent');
    expect(check.finalStatus).toBe('incorrect');
  });
});
