import { describe, expect, it } from 'vitest';
import { num } from '../expressions/expr.ts';
import { parseText } from '../expressions/text.ts';
import type { Expr } from '../expressions/expr.ts';
import { sym, substitute } from '../expressions/expr.ts';
import { euler, rungeKutta, solutionCurve } from '../numerics/ode.ts';
import { newtonIterations } from '../numerics/newton.ts';
import { validateAnswer } from '../validation/answer.ts';
import type { OdeProblem } from './verify.ts';
import { antiderivativeProblem, verifySolution } from './verify.ts';

/** p, q and r stand for y, y' and y'', which the text parser cannot spell. */
const residual = (s: string): Expr => substitute(substitute(substitute(parseText(s), 'p', sym('y')), 'q', sym('dy')), 'r', sym('ddy'));
const verdict = (p: OdeProblem, y: string) => verifySolution(p, parseText(y)).verdict;

describe('first order', () => {
  const growth: OdeProblem = { residual: residual('q-2x*p'), order: 1 };
  it('accepts every way of writing the general solution', () => {
    for (const y of ['C*e^(x^2)', 'e^(x^2)*k', '-3C*e^(x^2)', 'C*e^(x^2+1)']) expect(verifySolution(growth, parseText(y)), y).toMatchObject({ verdict: 'solution', proved: true });
  });
  it('notices a missing constant, a wrong function and a constant that is not free', () => {
    expect(verdict(growth, 'e^(x^2)')).toBe('missing-constant');
    expect(verdict(growth, 'e^(x^2)+C')).toBe('not-a-solution');
    expect(verdict(growth, 'C*e^x')).toBe('not-a-solution');
    // C² only gives non-negative multiples, so completeness is not claimed.
    expect(verdict(growth, 'C^2*e^(x^2)')).toBe('undetermined');
  });
  it('separates the equation from the initial condition', () => {
    const ivp: OdeProblem = { residual: residual('q+3p-6'), order: 1, initial: { x0: num(0), values: [num(5)] } };
    expect(verdict(ivp, '2+3e^(-3x)')).toBe('solution');
    expect(verifySolution(ivp, parseText('2+e^(-3x)'))).toMatchObject({ verdict: 'initial-condition', expected: 5, actual: 3, at: 0 });
    expect(verdict(ivp, '5e^(-3x)')).toBe('not-a-solution');
  });
  it('does not mistake rounding for a counterexample when large terms cancel', () => {
    const stiff: OdeProblem = { residual: residual('q-5p'), order: 1 };
    // Not provable by the normal form, so the check is numerical, at values near e^45.
    const r = verifySolution(stiff, parseText('C*e^(5x)*sqrt(3+2sqrt(2))-C*e^(5x)*sqrt(2)'));
    expect(r.verdict).toBe('solution');
  });
});

describe('antiderivatives', () => {
  it('accepts any form with a free constant, and one curve through a point', () => {
    const f = antiderivativeProblem(parseText('2x+cos(x)'));
    expect(verifySolution(f, parseText('x^2+sin(x)+C'))).toMatchObject({ verdict: 'solution', proved: true });
    expect(verdict(f, 'x^2+sin(x)')).toBe('missing-constant');
    expect(verdict(f, 'x^2-sin(x)+C')).toBe('not-a-solution');
    const through = antiderivativeProblem(parseText('2x'), { x0: num(1), y0: num(5) });
    expect(verdict(through, 'x^2+4')).toBe('solution');
    expect(verdict(through, 'x^2+5')).toBe('initial-condition');
  });
  it('holds back an answer that is not defined where the solution is asked for', () => {
    const f = antiderivativeProblem(parseText('3/(4-x)'), undefined, 3);
    expect(verdict(f, '-3ln(4-x)+C')).toBe('solution');
    expect(verdict(f, '-3ln(abs(x-4))+C')).toBe('solution');
    expect(verifySolution(f, parseText('-3ln(x-4)+C'))).toEqual({ verdict: 'undetermined', outside: true });
  });
  it('lets a proof overrule a small difference that is only rounding', () => {
    // The numbers cancel inside one term, so sampling sees differences of about 10⁻⁴.
    const f = antiderivativeProblem(parseText('x'));
    expect(verifySolution(f, parseText('((10^12+x)^2-2*10^12*x)/2+C'))).toMatchObject({ verdict: 'solution', proved: true });
  });
  it('takes roots apart when x is positive', () => {
    const f = antiderivativeProblem(parseText('3x^2'));
    expect(verifySolution(f, parseText('sqrt(x^6)+C'), true)).toMatchObject({ verdict: 'solution', proved: true });
    expect(verdict(f, 'sqrt(x^6)+C')).toBe('not-a-solution');
  });
});

describe('second order', () => {
  const oscillation: OdeProblem = { residual: residual('r+2q+5p'), order: 2 };
  it('needs two independent constants', () => {
    expect(verdict(oscillation, 'e^(-x)*(A*cos(2x)+B*sin(2x))')).toBe('solution');
    expect(verdict(oscillation, 'A*e^(-x)*cos(2x)')).toBe('missing-constant');
    expect(verdict(oscillation, '(A+B)*e^(-x)*cos(2x)')).toBe('missing-constant');
    expect(verdict(oscillation, 'e^(-x)*(A*cos(x)+B*sin(x))')).toBe('not-a-solution');
  });
  it('checks both initial conditions', () => {
    const ivp: OdeProblem = { ...oscillation, initial: { x0: num(0), values: [num(1), num(3)] } };
    expect(verdict(ivp, 'e^(-x)*(cos(2x)+2sin(2x))')).toBe('solution');
    expect(verifySolution(ivp, parseText('e^(-x)*cos(2x)'))).toMatchObject({ verdict: 'initial-condition', derivativeOrder: 1, expected: 3, actual: -1 });
  });
  it('reports through the answer validator', () => {
    const spec = { expected: parseText('A*e^x+B*e^(-x)'), ode: { residual: residual('r-p'), order: 2 as const } };
    expect(validateAnswer(spec, parseText('A*e^x+B*e^(-x)')).status).toBe('correct');
    expect(validateAnswer(spec, parseText('A*e^x'))).toMatchObject({ status: 'incomplete', issue: 'missing-constant' });
    expect(validateAnswer(spec, parseText('A*x+B'))).toMatchObject({ status: 'incorrect', issue: 'not-a-solution' });
  });
});

describe('numerical methods', () => {
  it('Euler takes the steps of a hand calculation', () => {
    expect(euler((_x, y) => y, 0, 1, 0.5, 2)).toEqual([[0, 1], [0.5, 1.5], [1, 2.25]]);
  });
  it('halving the step halves the error of Euler and divides that of Runge–Kutta by about 16', () => {
    const error = (method: typeof euler, h: number): number => Math.abs(method((_x, y) => y, 0, 1, h, Math.round(1 / h)).at(-1)![1] - Math.E);
    expect(error(euler, 0.01) / error(euler, 0.005)).toBeCloseTo(2, 1);
    const ratio = error(rungeKutta, 0.1) / error(rungeKutta, 0.05);
    expect(ratio).toBeGreaterThan(14);
    expect(ratio).toBeLessThan(18);
  });
  it('follows a solution in both directions and stops where it escapes', () => {
    const curve = solutionCurve((x) => 2 * x, 1, 1, -2, 2, 100);
    for (const [x, y] of curve) expect(y).toBeCloseTo(x * x, 8);
    expect(curve[0]![0]).toBeCloseTo(-2);
    expect(solutionCurve((_x, y) => y * y, 0, 1, 0, 3, 100).at(-1)![0]).toBeLessThan(1.01);
  });
  it('Newton converges to √2 and stops at a horizontal tangent', () => {
    const steps = newtonIterations((x) => x * x - 2, (x) => 2 * x, 1, 8);
    expect(steps[1]!.x).toBe(1.5);
    expect(steps.at(-1)!.x).toBeCloseTo(Math.SQRT2, 12);
    expect(newtonIterations((x) => x * x - 2, (x) => 2 * x, 0, 8)).toHaveLength(1);
  });
});

describe('validateAnswers', () => {
  it('matches a set of roots in any order and notices repeats', async () => {
    const { validateAnswers } = await import('../validation/answer.ts');
    const roots = ['1+2i', '1-2i'].map((s) => ({ expected: parseText(s), complex: true }));
    const status = (...xs: string[]) => validateAnswers(roots, xs.map(parseText), true).map((r) => r.issue ?? r.status);
    expect(status('1-2i', '1+2i')).toEqual(['correct', 'correct']);
    expect(status('1-2i', '1-2i')).toEqual(['correct', 'duplicate']);
    expect(status('2+i', '1+2i')).toEqual(['not-in-set', 'correct']);
  });
});
