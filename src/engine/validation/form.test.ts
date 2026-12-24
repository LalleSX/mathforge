import { LatexSyntax } from '@cortex-js/compute-engine/latex-syntax';
import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { createLatexParser } from '../expressions/parseLatex.ts';
import { parseText } from '../expressions/text.ts';
import type { AnswerForm } from './answer.ts';
import { validateAnswer } from './answer.ts';
import { isEvaluated, isExpanded, isRadical, isReducedFraction, isSinglePower } from './form.ts';

const parser = createLatexParser(new LatexSyntax());
/** As the learner writes it: the form is lost if the expression is built or simplified first. */
function written(latex: string): Expr {
  const r = parser.parse(latex, { variables: ['x'] });
  if (!r.ok) throw new Error(`${latex}: ${r.error}`);
  return r.expr;
}

describe.each<[string, (e: Expr) => boolean, string[], string[]]>([
  ['a reduced fraction', isReducedFraction,
    ['7', '-7', '0', '\\frac{3}{4}', '-\\frac{3}{4}', '\\frac{-3}{4}', '\\frac{1}{6}', '0{,}75'],
    ['\\frac{6}{8}', '\\frac{8}{4}', '\\frac{5}{1}', '2\\cdot 3', '1+\\frac{1}{2}', '\\frac{1}{2}\\cdot\\frac{1}{3}', '\\sqrt{4}', '\\frac{2+1}{4}', '2^3', '\\frac{1}{4}\\cdot 3', '3\\cdot\\frac{1}{4}', '-\\frac{1}{4}\\cdot 3']],
  ['a reduced multiple of π', isReducedFraction,
    ['\\pi', '-\\pi', '2\\pi', '\\frac{\\pi}{6}', '-\\frac{\\pi}{4}', '\\frac{-3\\pi}{4}', '\\frac{5\\pi}{6}', '\\frac{5}{6}\\pi', '5\\pi/6', '\\pi\\cdot\\frac{2}{3}', '0{,}5\\pi'],
    ['\\frac{150\\pi}{180}', '150\\cdot\\frac{\\pi}{180}', '\\pi-\\frac{\\pi}{6}', '\\frac{\\pi}{2\\pi}', '\\pi\\cdot\\pi', '\\frac{1}{\\pi}', '\\frac{2\\pi}{\\frac{\\pi}{3}}', '2\\pi\\cdot 50']],
  ['a collected polynomial', (e) => isExpanded(e, 'x'),
    ['x', '5', '3x^2-2x+1', '-x^2', '\\frac{x^2}{3}+x', '\\frac{3x}{4}', 'x^3-\\frac{1}{2}'],
    ['(x+1)^2', 'x(x+2)', 'x^2+x^2', '3x+2x+1', '2\\cdot 3x', 'x\\cdot x^2', '4+x-1', 'x^{-1}+1', '\\sqrt{x}', '\\sin(x)']],
  ['a single power', (e) => isSinglePower(e, 'x'),
    ['x', 'x^{\\frac{5}{6}}', 'x^{-\\frac{3}{2}}', 'x^{\\frac{-3}{2}}', '\\sqrt{x}', '\\sqrt[3]{x^2}', '\\left(\\sqrt{x}\\right)^3', '\\frac{1}{x^2}', '\\frac{2}{\\sqrt{x}}', '\\frac{1}{\\sqrt[3]{x^2}}', '-3x^4', '\\frac{x^3}{2}'],
    ['x\\cdot x^2', '\\frac{x^3}{x}', '\\sqrt{x}\\cdot x', 'x+1', '(2x)^2', '5', '2\\cdot 3x', 'e^{x}', 'x^{x}',
      'x^{\\frac{13}{6}-2}', 'x^{2\\cdot 3}', '(x^2)^3', '(x^{\\frac{3}{2}})^2', '\\sqrt{x^6}', '\\sqrt[4]{x^2}', '\\sqrt{\\sqrt{x}}', '\\frac{1}{x^{-2}}']],
  ['numbers and roots only', isRadical,
    ['\\frac{1}{2}', '\\frac{\\sqrt{3}}{2}', '-\\frac{\\sqrt{2}}{2}', '\\frac{1}{\\sqrt{2}}', '1-\\sqrt{3}', '\\sqrt[3]{2}'],
    ['\\sin(\\frac{\\pi}{6})', '\\frac{\\pi}{4}', 'e', '\\ln(2)', '2\\cos(0)']],
  ['a value with nothing left to work out', isEvaluated,
    ['3', '\\frac{\\pi}{4}+1', '\\mathrm{e}^2-1', '\\frac{\\mathrm{e}-1}{2}', '\\ln 6-\\ln 2', '2\\ln 8', '\\sqrt{2}\\pi', '\\sqrt{\\mathrm{e}}'],
    ['3-\\mathrm{e}^0', '\\cos\\pi', '2\\sin\\frac{\\pi}{2}+\\pi', '\\ln 1+2', '\\ln\\mathrm{e}', '\\mathrm{e}^{\\ln 2}', '\\ln\\mathrm{e}^2', '\\arctan(1)']],
])('%s', (_name, test, positive, negative) => {
  it.each(positive)('accepts %s', (latex) => expect(test(written(latex))).toBe(true));
  it.each(negative)('rejects %s', (latex) => expect(test(written(latex))).toBe(false));
});

describe('an answer that repeats the question', () => {
  it.each<[AnswerForm, string, string, string]>([
    ['fraction', '7/12', '\\frac{1}{3}+\\frac{1}{4}', '\\frac{7}{12}'],
    ['expanded', 'x^2+2x+1', '(x+1)^2', 'x^2+2x+1'],
    ['power', 'x^(5/2)', 'x^2\\sqrt{x}', 'x^{\\frac{5}{2}}'],
    ['radical', '1/2', '\\sin(\\frac{\\pi}{6})', '\\frac{1}{2}'],
  ])('is right but unfinished when the form is %s', (form, expected, question, answer) => {
    const spec = { expected: parseText(expected), form, exact: true };
    expect(validateAnswer(spec, written(question))).toMatchObject({ status: 'incomplete', issue: `not-${form}` });
    expect(validateAnswer(spec, written(answer)).status).toBe('correct');
  });
  it('is not excused when it is wrong', () => {
    expect(validateAnswer({ expected: parseText('7/12'), form: 'fraction' }, written('\\frac{1}{3}+\\frac{1}{3}')).status).toBe('incorrect');
  });
  it('still tells a decimal from a fraction', () => {
    expect(validateAnswer({ expected: parseText('3/4'), form: 'fraction', exact: true }, written('0{,}75')).status).toBe('approximate');
  });
});
