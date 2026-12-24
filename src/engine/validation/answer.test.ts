import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { add, exp, mul, num, sym } from '../expressions/expr.ts';
import { createLatexParser, parseAnswer } from '../expressions/parseLatex.ts';
import { parseText } from '../expressions/text.ts';
import { derivative } from '../calculus/differentiate.ts';
import { parseOptions, validateAnswer, validateDerivation } from './answer.ts';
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
    expect(parseAnswer(parser, 'x_{1}=3', 'x_1 =').ok).toBe(true);
    expect(parseAnswer(parser, 'x_{2}=3', 'x_1 =').ok).toBe(false);
    expect(parseAnswer(parser, 'x=3', 'x_{1} =').ok).toBe(true);
    expect(parseAnswer(parser, 'a=3', 'x_{1} =').ok).toBe(false);
    expect(parseAnswer(parser, 'x_1=3', 'x =').ok).toBe(false);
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
    ['x\\,\\mathrm{e}^{x}', 'x e^x'],
    ['2\\cdot\\;x\\ln x', '2x ln(x)'],
    ['10\\,000x', '10000x'],
    ['\\cos x^2', 'cos(x^2)'],
    ['\\log(100)', '2'],
    ['2\\pi', '2pi'],
    ['-\\frac{\\sin x}{x^2}+\\frac{\\cos x}{x}', '(x cos(x) - sin(x))/x^2'],
    ['2e-1', '2*e - 1'],
    ['0{,}5e-0{,}5', '(e - 1)/2'],
    ['2e^{-1}', '2/e'],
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

  it.each([
    ['2\\frac{1}{2}', '2 1/2'],
    ['-11\\frac12', '−11 1/2'],
    ['x-3\\frac{1}{4}', '3 1/4'],
    ['2\\frac{1}{2}x', '2 1/2'],
  ])('asks what is meant by the mixed number in %s', (source, detail) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'mixed-number', detail });
  });

  it.each([
    ['2\\cdot\\frac{1}{2}', '1'],
    ['2\\left(\\frac{1}{2}\\right)', '1'],
    ['2\\frac{3}{2}', '3'],
    ['2\\frac{x}{3}', '2x/3'],
    ['\\frac{1}{2}\\frac{1}{3}', '1/6'],
  ])('reads %s as a product', (source, text) => {
    expect(checkEquivalence(parseText(text), tex(source)).result.verdict).toBe('equivalent');
  });

  it.each(['4\\pm\\sqrt{2}', '\\pm2', '\\frac{-3\\mp1}{2}'])('does not take the two numbers in %s for one', (source) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'plus-minus' });
  });

  it.each(['\\sin^{-1}\\left(x\\right)', '2\\tan^{-1}x'])('asks whether %s is an inverse function or a power', (source) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'inverse-notation' });
  });

  it.each([
    ['\\left(\\sin x\\right)^{-1}', '1/sin(x)'],
    ['\\sin^{-2}x', '1/sin(x)^2'],
    ['\\sin x^{-1}', 'sin(1/x)'],
    ['\\arcsin x', 'arcsin(x)'],
    ['x-\\frac{x^3}{3!}+\\frac{x^5}{5!}', 'x-x^3/6+x^5/120'],
    ['0!+1!', '2'],
  ])('reads %s', (source, text) => {
    expect(checkEquivalence(parseText(text), tex(source)).result.verdict).toBe('equivalent');
  });

  it.each(['\\frac{1}{\\placeholder{}}', '\\sqrt{\\placeholder{}}', 'x^{\\placeholder{}}', '2\\cdot', '\\left(2', '\\sin', '-'])('calls %s unfinished', (source) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'syntax' });
  });

  it.each([['6:2', 'Colon'], ['30°', 'Degrees'], ['x!', 'Factorial'], ['21!', 'Factorial'], ['x<3', 'Less']])('says what is unsupported in %s', (source, detail) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'unsupported-function', detail });
  });

  it.each(['x+y=2x', '2f(x)=x', 'f(x)+y=0', "2f'(x)=x", "f'(x)+1=x", "f'(x+2)=2x", "f'(y)=x"])('keeps the entire equation when the left side is not a label: %s', (source) => {
    expect(parser.parse(source)).toMatchObject({ ok: false, error: 'not-an-expression' });
  });
});

describe('an upright e that MathLive has extended over what follows', () => {
  // Each string is what the field contains after typing the expression from left to right.
  it.each([
    ['\\mathrm{e^{x}\\left(x+1\\right)}', 'e^x*(x+1)'],
    ['2\\mathrm{e^{x}x}', '2x e^x'],
    ['\\mathrm{e^{x}x}+\\mathrm{e^{-x}x}', 'x e^x + x e^(-x)'],
    ['\\left(1+x\\right)\\mathrm{e^{x}\\left(2+x\\right)}', '(1+x)*(2+x)*e^x'],
    ['\\mathrm{e^{x}\\cos\\left(x\\right)}', 'e^x*cos(x)'],
    ['\\mathrm{e\\cdot x}', 'e*x'],
    ['\\mathrm{ex}', 'e*x'],
    ['2\\mathrm{e\\pi}x', '2*e*pi*x'],
    ['\\mathrm{e^{x}e^{x}}', 'e^(2x)'],
    ['\\frac{\\mathrm{e^{x}x}}{2}', 'x e^x/2'],
  ])('%s', (latex, text) => {
    expect(checkEquivalence(parseText(text), tex(latex)).result.verdict).toBe('equivalent');
  });
  it('survives an unfinished group', () => {
    expect(parser.parse('\\mathrm{e^{x').ok).toBe(false);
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

  it('asks for the exact form even when the decimal has the same value', () => {
    expect(validateAnswer({ expected: parseText('15/2'), exact: true }, tex('7{,}5')).status).toBe('approximate');
    expect(validateAnswer({ expected: parseText('15/2'), exact: true }, tex('\\frac{15}{2}')).status).toBe('correct');
    expect(validateAnswer({ expected: parseText('15/2') }, tex('7{,}5')).status).toBe('correct');
  });
  it('asks for more decimals only when a correct rounding is too coarse', () => {
    const spec = { expected: parseText('11/7'), decimals: 4 };
    expect(validateAnswer(spec, tex('1{,}5714')).status).toBe('correct-unverified');
    expect(validateAnswer(spec, tex('1{,}571429')).status).toBe('correct-unverified');
    expect(validateAnswer(spec, tex('1{,}57'))).toMatchObject({ status: 'incomplete', issue: 'too-few-decimals' });
    expect(validateAnswer(spec, tex('1{,}58')).status).toBe('incorrect');
    expect(validateAnswer(spec, tex('\\frac{11}{7}')).status).toBe('correct');
  });
  it('respects written decimal places, including trailing zeros', () => {
    const expected = parseText('7249/1000');
    expect(validateAnswer({ expected }, tex('7{,}2')).status).toBe('correct-unverified');
    expect(validateAnswer({ expected }, tex('7{,}20')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('145/100') }, tex('1{,}0')).status).toBe('incorrect');
    expect(validateAnswer({ expected: parseText('-1/3'), exact: true }, tex('-0{,}33')).status).toBe('approximate');
  });

  it('tells two numbers apart when they are close', () => {
    expect(validateAnswer({ expected: parseText('1200') }, tex('1201'))).toMatchObject({ status: 'incorrect', verdict: { verdict: 'different' } });
    expect(validateAnswer({ expected: parseText('sqrt(2)') }, tex('\\frac{1414}{1000}')).status).toBe('incorrect');
    // (√2 − 1)¹⁰ and 3363 − 2378√2 are equal, but the last one loses most of its digits.
    expect(validateAnswer({ expected: parseText('(sqrt(2)-1)^10') }, tex('3363-2378\\sqrt{2}')).status).toBe('correct');
    expect(validateAnswer({ expected: parseText('10^9*(sqrt(2)-1)^10') }, tex('10^9\\left(3363-2378\\sqrt{2}\\right)')).status).not.toBe('incorrect');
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

describe('an exercise that says x > 0', () => {
  const written = (latex: string) => {
    const r = parser.parse(latex, { variables: ['x'] });
    if (!r.ok) throw new Error(`${latex}: ${r.error}`);
    return r.expr;
  };
  const statusOf = (expected: string, answer: string, positive: boolean) => validateAnswer({ expected: parseText(expected), positive }, written(answer)).status;
  it.each([
    ['x^3', '\\sqrt{x^6}'],
    ['x', '|x|'],
    ['2*ln(x)', '\\ln(x^2)'],
    ['x^(-7/2)', '\\frac{1}{\\sqrt{x^7}}'],
    ['x^(1/6)', '\\sqrt{\\sqrt[3]{x}}'],
  ])('proves that %s is %s', (expected, answer) => {
    expect(statusOf(expected, answer, true)).toBe('correct');
  });
  it('does not excuse the same answers when x can be negative', () => {
    expect(statusOf('x^3', '\\sqrt{x^6}', false)).toBe('incorrect');
    expect(statusOf('x', '|x|', false)).toBe('incorrect');
  });
  it.each([
    ['x^3', '\\sqrt{x^5}'],
    ['x^3', '-\\sqrt{x^6}'],
    ['x', 'x^2'],
    ['ln(x)', '\\ln(2x)'],
  ])('still tells %s from %s', (expected, answer) => {
    expect(statusOf(expected, answer, true)).toBe('incorrect');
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

describe('answers to differential equations', () => {
  // y' + 2y = 6
  const residual = add(sym('dy'), mul(num(2), sym('y')), num(-6));
  const family = (k: number): Expr => add(num(3), mul(sym('C'), exp(mul(num(k), sym('x')))));
  const general = { expected: family(-2), ode: { residual, order: 1 as const }, mistakes: [{ id: 'exponentSign', expr: family(2) }] };
  const read = (latex: string): Expr => {
    const r = parser.parse(latex, parseOptions(general));
    if (!r.ok) throw new Error(r.error);
    return r.expr;
  };
  it('accepts any way of writing the family of solutions', () => {
    for (const latex of ['3+C\\mathrm{e}^{-2x}', 'C_1\\mathrm{e}^{-2x}+3', '\\frac{6+k\\mathrm{e}^{-2x}}{2}']) expect(validateAnswer(general, read(latex)).status, latex).toBe('correct');
  });
  it('asks for the constant when only one solution is given', () => {
    expect(validateAnswer(general, read('3+\\mathrm{e}^{-2x}'))).toMatchObject({ status: 'incomplete', issue: 'missing-constant' });
  });
  it('recognises a typical mistake whatever the constant is called', () => {
    expect(validateAnswer(general, read('3+A\\mathrm{e}^{2x}'))).toMatchObject({ status: 'incorrect', issue: 'not-a-solution', mistakeId: 'exponentSign' });
    expect(validateAnswer(general, read('5+A\\mathrm{e}^{2x}')).mistakeId).toBeUndefined();
  });
});
