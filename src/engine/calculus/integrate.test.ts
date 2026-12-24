import { describe, expect, it } from 'vitest';
import type { Expr } from '../expressions/expr.ts';
import { add, div, fn, I, mul, num, pow, sin, sub, substitute, sym, X } from '../expressions/expr.ts';
import { compile, evaluate } from '../expressions/evaluate.ts';
import { toLatex } from '../expressions/latex.ts';
import { parseText } from '../expressions/text.ts';
import type { Rng } from '../generation/random.ts';
import { createRng } from '../generation/random.ts';
import { quadrature } from '../numerics/quadrature.ts';
import { isIdenticallyZero } from '../validation/normalForm.ts';
import { derivative } from './differentiate.ts';
import type { Integration, IntRuleId, IntStep } from './integrate.ts';
import { definiteIntegral, integrate, intRulesUsed } from './integrate.ts';

const t = String.raw;

const integral = (f: string): Integration => {
  const found = integrate(parseText(f));
  if (!found) throw new Error(`no antiderivative of ${f}`);
  return found;
};

/** Every line of a derivation must be true by itself, in its own variable. */
function checkTrace({ rule, expr, result, parts, children }: IntStep, variable = 'x'): void {
  const d = (e: Expr): Expr => derivative(e, { variable });
  const same = (a: Expr, b: Expr): void => expect(isIdenticallyZero(sub(a, b), [variable]).status, `${rule}: ${toLatex(a)} = ${toLatex(b)}`).toBe('zero');
  const { t: name, inner, rewritten, u, dv, du, v } = parts;
  same(d(result), expr);
  if (rewritten) same(rewritten, expr);
  if (parts.factorised) same(parts.factorised, parts.denominator!);
  if (u && dv && du && v) {
    same(mul(u, dv), expr);
    same(d(u), du);
    same(d(v), dv);
    if (rule === 'parts') same(children[0]!.expr, mul(du, v));
  }
  if (rule === 'cyclicParts') same(expr, sub(d(parts.boundary!), mul(parts.k!, expr)));
  if (name?.kind === 'sym' && inner) {
    const back = (e: Expr): Expr => substitute(e, name.name, inner);
    same(d(inner), parts.derivative!);
    same(mul(back(parts.integrand!), rule === 'linear' ? num(1) : parts.derivative!), expr);
    if (parts.replaced) same(back(parts.replacement!), parts.replaced);
  }
  children.forEach((c) => checkTrace(c, name?.kind === 'sym' ? name.name : variable));
}

/** F' by central differences wherever f is defined. Uses nothing of the symbolic engine but evaluation. */
function checkNumerically(f: Expr, F: Expr): void {
  const [g, G] = [compile(f), compile(F)];
  let points = 0;
  for (let x = -5.03; x < 5; x += 0.1731) {
    if (!Number.isFinite(g(x))) continue;
    expect(G(x), `antiderivative of ${toLatex(f)} at ${x}`).not.toBeNaN();
    const slope = (h: number): number => (G(x + h) - G(x - h)) / (2 * h);
    const [coarse, fine] = [slope(1e-4), slope(5e-5)];
    const tolerance = 1e-6 * Math.max(1, Math.abs(g(x)), Math.abs(G(x)));
    // Next to a pole or the edge of the domain the differences do not settle.
    if (!(Math.abs(fine - coarse) < tolerance)) continue;
    points++;
    expect(Math.abs((4 * fine - coarse) / 3 - g(x)), `${toLatex(f)} at ${x}`).toBeLessThan(tolerance);
  }
  expect(points, toLatex(f)).toBeGreaterThanOrEqual(3);
}

/** The integration, and the shortest time it took: a slow run is repeated, since other programs may have taken the CPU. */
function timed(f: Expr, enough = 20): { found: Integration | null; ms: number } {
  let found: Integration | null = null;
  let ms = Infinity;
  for (let i = 0; i < 5 && ms > enough; i++) {
    const start = performance.now();
    found = integrate(f);
    ms = Math.min(ms, performance.now() - start);
  }
  return { found, ms };
}

/** Integrands of every family that is taught, with the antiderivative as it is printed. */
const families: Record<string, Array<[string, string]>> = {
  powers: [
    ['7', t`7x`],
    ['x^5', t`\frac{1}{6}x^{6}`],
    ['1/x', t`\ln|x|`],
    ['1/x^3', t`-\frac{1}{2x^{2}}`],
    ['sqrt(x)', t`\frac{2}{3}x^{\frac{3}{2}}`],
    ['1/sqrt(x)', t`2\sqrt{x}`],
    ['x^(-1/3)', t`\frac{3}{2}x^{\frac{2}{3}}`],
    ['x^pi', t`\frac{x^{\pi + 1}}{\pi + 1}`],
  ],
  'linear combinations': [
    ['5/x', t`5\ln|x|`],
    ['-4sin(x)', t`4\cos(x)`],
    ['3x^2 - 4x + 5', t`x^{3} - 2x^{2} + 5x`],
    ['4 - x^2', t`4x - \frac{1}{3}x^{3}`],
    ['2/x - 3e^x', t`2\ln|x| - 3\mathrm{e}^{x}`],
    ['pi*cos(x) + x/2', t`\frac{1}{4}x^{2} + \pi\sin(x)`],
    // √x is only defined for x ≥ 0, so no bars are needed.
    ['sqrt(x) + 1/x', t`\frac{2}{3}x^{\frac{3}{2}} + \ln(x)`],
  ],
  'elementary functions': [
    ['e^x', t`\mathrm{e}^{x}`],
    ['2^x', t`\frac{2^{x}}{\ln(2)}`],
    ['sin(x)', t`-\cos(x)`],
    ['cos(x)', t`\sin(x)`],
    ['tan(x)', t`-\ln\left|\cos(x)\right|`],
    ['1/cos(x)^2', t`\tan(x)`],
    ['1 + tan(x)^2', t`\tan(x)`],
    ['tan(x)^2', t`\tan(x) - x`],
  ],
  'arctan and arcsin': [
    ['1/(1 + x^2)', t`\arctan(x)`],
    ['1/(x^2 + 4)', t`\frac{1}{2}\arctan\left(\frac{x}{2}\right)`],
    ['2/(x^2 + 2)', t`\sqrt{2}\arctan\left(\frac{x}{\sqrt{2}}\right)`],
    ['1/(4x^2 + 9)', t`\frac{1}{6}\arctan\left(\frac{2x}{3}\right)`],
    ['1/sqrt(1 - x^2)', t`\arcsin(x)`],
    ['1/sqrt(9 - x^2)', t`\arcsin\left(\frac{x}{3}\right)`],
    ['3/sqrt(1 - 4x^2)', t`\frac{3}{2}\arcsin(2x)`],
  ],
  'linear inner functions': [
    ['e^(-x)', t`-\mathrm{e}^{-x}`],
    ['e^(2x + 1)', t`\frac{1}{2}\mathrm{e}^{2x + 1}`],
    ['3^(2x)', t`\frac{3^{2x}}{2\ln(3)}`],
    ['sin(1 - 2x)', t`\frac{1}{2}\cos(1 - 2x)`],
    ['cos(pi*x)', t`\frac{1}{\pi}\sin(\pi x)`],
    ['tan(2x)', t`-\frac{1}{2}\ln\left|\cos(2x)\right|`],
    ['1/(2x + 1)', t`\frac{1}{2}\ln|2x + 1|`],
    ['1/(3 - 2x)', t`-\frac{1}{2}\ln|2x - 3|`],
    ['1/(2x + 3)^2', t`-\frac{1}{2(2x + 3)}`],
    ['(3x - 1)^4', t`\frac{1}{15}(3x - 1)^{5}`],
    ['sqrt(2x + 1)', t`\frac{1}{3}(2x + 1)^{\frac{3}{2}}`],
  ],
  substitution: [
    ['x e^(x^2)', t`\frac{1}{2}\mathrm{e}^{x^{2}}`],
    ['x/(x^2 + 1)', t`\frac{1}{2}\ln(x^{2} + 1)`],
    ['x/(x^2 - 1)', t`\frac{1}{2}\ln|x^{2} - 1|`],
    ['x sqrt(x^2 + 1)', t`\frac{1}{3}(x^{2} + 1)^{\frac{3}{2}}`],
    ['x^2 (x^3 + 1)^4', t`\frac{1}{15}(x^{3} + 1)^{5}`],
    ['(2x + 1)/(x^2 + x + 1)', t`\ln(x^{2} + x + 1)`],
    ['cos(x) sin(x)^3', t`\frac{1}{4}\sin^{4}(x)`],
    ['sin(x)/cos(x)^2', t`\frac{1}{\cos(x)}`],
    ['ln(x)/x', t`\frac{1}{2}\ln^{2}(x)`],
    ['1/(x ln(x))', t`\ln\left|\ln(x)\right|`],
    ['e^x/(e^x + 1)', t`\ln(\mathrm{e}^{x} + 1)`],
    ['e^(sqrt(x))/sqrt(x)', t`2\mathrm{e}^{\sqrt{x}}`],
    ['e^(1/x)/x^2', t`-\mathrm{e}^{\frac{1}{x}}`],
    ['x sqrt(x + 1)', t`\frac{2}{5}(x + 1)^{\frac{5}{2}} - \frac{2}{3}(x + 1)^{\frac{3}{2}}`],
    ['1/(1 + sqrt(x))', t`2\sqrt{x} - 2\ln(\sqrt{x} + 1)`],
    ['sin(x)^3', t`\frac{1}{3}\cos^{3}(x) - \cos(x)`],
  ],
  'integration by parts': [
    ['ln(x)', t`x\ln(x) - x`],
    ['x ln(x)', t`\frac{1}{2}x^{2}\ln(x) - \frac{1}{4}x^{2}`],
    ['sqrt(x) ln(x)', t`\frac{2}{3}x^{\frac{3}{2}}\ln(x) - \frac{4}{9}x^{\frac{3}{2}}`],
    ['ln(x)/x^2', t`-\frac{\ln(x)}{x} - \frac{1}{x}`],
    ['ln(x)^2', t`x\ln^{2}(x) - 2x\ln(x) + 2x`],
    ['ln(2x + 1)', t`\frac{(2x + 1)\ln(2x + 1)}{2} - x`],
    ['x ln(x + 1)', t`\frac{(x^{2} - 1)\ln(x + 1)}{2} - \frac{1}{4}x^{2} + \frac{x}{2}`],
    ['ln(x^2 + 1)', t`x\ln(x^{2} + 1) - 2x + 2\arctan(x)`],
    ['x e^x', t`(x - 1)\mathrm{e}^{x}`],
    ['x^2 e^x', t`(x^{2} - 2x + 2)\mathrm{e}^{x}`],
    ['x e^(-x)', t`-(x + 1)\mathrm{e}^{-x}`],
    ['(x^2 - 3x + 1) e^(2x)', t`\frac{(x^{2} - 4x + 3)\mathrm{e}^{2x}}{2}`],
    ['x sin(x)', t`\sin(x) - x\cos(x)`],
    ['x^2 sin(x)', t`(2 - x^{2})\cos(x) + 2x\sin(x)`],
    ['(2x + 3) cos(x/2)', t`2(2x + 3)\sin\left(\frac{x}{2}\right) + 8\cos\left(\frac{x}{2}\right)`],
    ['arctan(x)', t`x\arctan(x) - \frac{1}{2}\ln(x^{2} + 1)`],
    ['x arctan(x)', t`\frac{(x^{2} + 1)\arctan(x)}{2} - \frac{x}{2}`],
    ['arcsin(x)', t`x\arcsin(x) + \sqrt{1 - x^{2}}`],
  ],
  'e^(ax) times sin(bx) or cos(bx)': [
    ['e^x sin(x)', t`\frac{\mathrm{e}^{x}(\sin(x) - \cos(x))}{2}`],
    ['e^x cos(x)', t`\frac{\mathrm{e}^{x}(\cos(x) + \sin(x))}{2}`],
    ['e^(2x) cos(3x)', t`\frac{\mathrm{e}^{2x}(2\cos(3x) + 3\sin(3x))}{13}`],
    ['e^(-x) sin(2x)', t`-\frac{\mathrm{e}^{-x}(\sin(2x) + 2\cos(2x))}{5}`],
  ],
  'even powers of sin and cos': [
    ['sin(x)^2', t`\frac{x}{2} - \frac{1}{4}\sin(2x)`],
    ['cos(x)^2', t`\frac{x}{2} + \frac{1}{4}\sin(2x)`],
    ['sin(3x)^2', t`\frac{x}{2} - \frac{1}{12}\sin(6x)`],
    ['sin(x)^2 cos(x)^2', t`\frac{x}{8} - \frac{1}{32}\sin(4x)`],
    ['sin(x)^4', t`\frac{3x}{8} - \frac{1}{4}\sin(2x) + \frac{1}{32}\sin(4x)`],
  ],
  'integrands to rewrite first': [
    ['(x + 1)(x - 2)', t`\frac{1}{3}x^{3} - \frac{1}{2}x^{2} - 2x`],
    ['(x + 1)^2/x', t`\frac{1}{2}x^{2} + 2x + \ln|x|`],
    ['(x^2 + 1)/x', t`\frac{1}{2}x^{2} + \ln|x|`],
    ['x sqrt(x)', t`\frac{2}{5}x^{\frac{5}{2}}`],
    ['(x + 1) sqrt(x)', t`\frac{2}{5}x^{\frac{5}{2}} + \frac{2}{3}x^{\frac{3}{2}}`],
    ['(x^2 - 1)/sqrt(x)', t`\frac{2}{5}x^{\frac{5}{2}} - 2\sqrt{x}`],
    ['e^x (e^x + 1)', t`\frac{1}{2}\mathrm{e}^{2x} + \mathrm{e}^{x}`],
  ],
  'rational functions': [
    ['1/(x^2 - 1)', t`\frac{1}{2}\ln|x - 1| - \frac{1}{2}\ln|x + 1|`],
    ['(2x + 3)/(x^2 - x - 2)', t`\frac{7}{3}\ln|x - 2| - \frac{1}{3}\ln|x + 1|`],
    ['1/(x (x + 1) (x + 2))', t`\frac{1}{2}\ln|x| - \ln|x + 1| + \frac{1}{2}\ln|x + 2|`],
    ['x/(x + 1)', t`x - \ln|x + 1|`],
    ['x^3/(x^2 + 1)', t`\frac{1}{2}x^{2} - \frac{1}{2}\ln(x^{2} + 1)`],
    ['x/(x + 1)^2', t`\ln|x + 1| + \frac{1}{x + 1}`],
    ['1/(x^2 (x + 1))', t`\ln|x + 1| - \ln|x| - \frac{1}{x}`],
    ['1/(x (x^2 + 1))', t`\ln|x| - \frac{1}{2}\ln(x^{2} + 1)`],
    ['1/(x^2 + 2x + 5)', t`\frac{1}{2}\arctan\left(\frac{x + 1}{2}\right)`],
    ['1/(x^2 + x + 1)', t`\frac{2\arctan\left(\frac{2x + 1}{\sqrt{3}}\right)}{\sqrt{3}}`],
    ['(x + 3)/(x^2 + 2x + 5)', t`\frac{1}{2}\ln(x^{2} + 2x + 5) + \arctan\left(\frac{x + 1}{2}\right)`],
    ['1/sqrt(2x - x^2)', t`\arcsin(x - 1)`],
  ],
};

describe.each(Object.entries(families))('integrate: %s', (_family, cases) => {
  it.each(cases)('%s', (f, expected) => {
    const { result, proved, step } = integral(f);
    expect(toLatex(result)).toBe(expected);
    expect(proved).toBe(true);
    checkTrace(step);
  });
});

/** Random members of the same families. */
const random: Record<string, (r: Rng) => string> = {
  polynomials: (r) => `${r.nonZero(-9, 9)}x^${r.int(2, 6)} + ${r.nonZero(-9, 9)}x + ${r.int(-9, 9)}`,
  'powers and roots': (r) => `${r.nonZero(-9, 9)}x^(${r.nonZero(-7, 7)}/${r.int(2, 5)})`,
  'linear inner functions': (r) => `${r.nonZero(-9, 9)}${r.pick(['e^(@)', 'sin(@)', 'cos(@)', 'tan(@)', '(@)^5', 'sqrt(@)', '/(@)', '/(@)^3', 'ln(@)'])}`.replace('@', `${r.nonZero(-5, 5)}x + ${r.int(-5, 5)}`),
  'an inner function of the second degree': (r) => {
    const inner = r.chance(0.5) ? `${r.int(1, 5)}x^2 + ${r.nonZero(-5, 5)}` : `${r.int(1, 5)} - ${r.int(1, 5)}x^2`;
    return r.pick(['x e^(@)', 'x sin(@)', 'x (@)^4', 'x sqrt(@)', 'x/(@)', 'x/(@)^2']).replace('@', inner);
  },
  'a function and its derivative': (r) =>
    r.pick(['cos(@x) sin(@x)^#', 'sin(@x)/cos(@x)^#', 'e^(@x)/(e^(@x) + #)', '@ln(x)^#/x', 'cos(x) e^(@sin(x))', '@/(x ln(x)^#)']).replaceAll('@', `${r.nonZero(-4, 4)}`).replace('#', `${r.int(2, 5)}`),
  'a polynomial times an exponential function, sin or cos': (r) => `(${r.nonZero(-5, 5)}x^${r.int(1, 2)} + ${r.int(-5, 5)}) ${r.pick(['e^(@)', 'sin(@)', 'cos(@)'])}`.replace('@', `${r.nonZero(-4, 4)}x + ${r.int(-2, 2)}`),
  'a power times a logarithm': (r) => `${r.nonZero(-5, 5)}x^(${r.nonZero(-7, 7)}/${r.int(2, 3)}) ln(x)^${r.int(1, 2)}`,
  'an exponential function times sin or cos': (r) => `${r.nonZero(-5, 5)}e^(${r.nonZero(-3, 3)}x) ${r.pick(['sin', 'cos'])}(${r.nonZero(-4, 4)}x)`,
  'squares of sin, cos and tan': (r) => `${r.nonZero(-5, 5)}${r.pick(['sin', 'cos', 'tan'])}(${r.nonZero(-4, 4)}x)^2`,
  'products to multiply out': (r) => `(${r.nonZero(-5, 5)}x + ${r.nonZero(-5, 5)}) ${r.pick([`(${r.nonZero(-5, 5)}x + ${r.nonZero(-5, 5)})`, 'sqrt(x)', '/x', '/x^3', '/sqrt(x)'])}`,
  'distinct rational roots': (r) => {
    const [a, b, c] = r.shuffle([-4, -3, -2, -1, 1, 2, 3, 4]);
    return `(${r.nonZero(-5, 5)}x + ${r.int(-5, 5)})/((x + ${a})(x + ${b})${r.chance(0.3) ? `(x + ${c})` : ''})`;
  },
  'no real roots': (r) => {
    const [b, c] = [r.int(-4, 4), r.int(1, 5)];
    return `(${r.int(-3, 3)}x + ${r.nonZero(-5, 5)})/(x^2 + ${2 * b}x + ${b * b + c * c})`;
  },
};

describe('integrate: random integrands', () => {
  it.each(Object.entries(random))('%s', (_family, build) => {
    const r = createRng(20260);
    for (let i = 0; i < 25; i++) {
      const src = i % 5 === 4 ? `${build(r)} + ${r.pick(Object.values(random))(r)}` : build(r);
      const f = parseText(src);
      const { found, ms } = timed(f, 60);
      expect(found?.proved, src).toBe(true);
      checkNumerically(f, found!.result);
      expect(ms, src).toBeLessThan(150);
    }
  }, 30_000);
});

describe('integrate: derivation trace', () => {
  const latexOf = (parts: IntStep['parts']): Record<string, string> => Object.fromEntries(Object.entries(parts).map(([name, e]) => [name, toLatex(e)]));

  it('records the new variable, its derivative and the integral in it', () => {
    const { step } = integral('x e^(x^2)');
    expect(step.rule).toBe('substitution');
    expect(latexOf(step.parts)).toEqual({ t: 't', inner: 'x^{2}', derivative: '2x', integrand: t`\frac{1}{2}\mathrm{e}^{t}` });
    expect(toLatex(step.children[0]!.result)).toBe(t`\frac{1}{2}\mathrm{e}^{t}`);
  });
  it('records what is left of x when the inner function alone is not enough', () => {
    expect(latexOf(integral('x sqrt(x + 1)').step.parts)).toMatchObject({ inner: 'x + 1', replaced: 'x', replacement: 't - 1' });
    expect(latexOf(integral('sin(x)^3').step.parts)).toMatchObject({ inner: t`\cos(x)`, replaced: t`\sin^{2}(x)`, replacement: '1 - t^{2}' });
  });
  it("records u, v', u' and v with the remaining integral", () => {
    const { step } = integral('x ln(x)');
    expect(step.rule).toBe('parts');
    expect(latexOf(step.parts)).toEqual({ u: t`\ln(x)`, dv: 'x', du: t`\frac{1}{x}`, v: t`\frac{1}{2}x^{2}` });
    expect(step.children.map((c) => toLatex(c.expr))).toEqual([t`\frac{x}{2}`]);
  });
  it('records the equation for an integral that comes back', () => {
    const { step } = integral('e^(2x) sin(x)');
    expect(step.rule).toBe('cyclicParts');
    expect(latexOf(step.parts)).toMatchObject({ u: t`\sin(x)`, dv: t`\mathrm{e}^{2x}`, boundary: t`\frac{1}{2}\mathrm{e}^{2x}\sin(x) - \frac{1}{4}\mathrm{e}^{2x}\cos(x)`, k: t`\frac{1}{4}` });
  });
  it('records a constant term that is left out', () => {
    expect(latexOf(integral('1/(1 + sqrt(x))').step.parts).constant).toBe('2');
  });
  it('names a new variable that is not in use', () => {
    const [step, name] = [integral('1/(1 + e^x)').step, sym('t')];
    expect(step.parts.t).toEqual(name);
    expect(step.children[0]!.children[0]!.children[0]!.parts.t).toEqual(sym('s'));
    expect(integrate(mul(name, fn('exp', mul(num(2), X))))!.step.children[0]!.parts.t).toEqual(sym('s'));
  });

  it.each<[string, IntRuleId, IntRuleId[]]>([
    ['3x^2 + 1/x', 'sum', ['constantMultiple', 'power', 'reciprocal']],
    ['sin(3x + 1)', 'linear', ['sin']],
    ['1/(3x + 1)', 'linear', ['reciprocal']],
    ['(2x + 1)^3', 'linear', ['power']],
    ['(x + 1)(x + 2)', 'rewrite', ['sum', 'power', 'constantMultiple', 'constant']],
    ['x/(x^2 + 1)', 'substitution', ['constantMultiple', 'reciprocal']],
    ['x^2 e^x', 'parts', ['constantMultiple', 'exp']],
    ['1/(x^2 + 2x + 2)', 'completeSquare', ['linear', 'arctan']],
    ['1/(x^2 - 4)', 'partialFractions', ['sum', 'constantMultiple', 'linear', 'reciprocal']],
    ['1/(x^2 - 4x + 4)', 'rewrite', ['linear', 'power']],
    ['(x^2 + 3)/(x^2 + 1)', 'polynomialDivision', ['sum', 'constant', 'constantMultiple', 'arctan']],
    ['cos(x)^2', 'doubleAngle', ['sum', 'constant', 'constantMultiple', 'linear', 'cos']],
  ])('takes the simplest route for %s', (f, rule, others) => {
    const { step } = integral(f);
    expect(step.rule).toBe(rule);
    expect(intRulesUsed(step)).toEqual(new Set([rule, ...others]));
  });
});

describe('integrate: what is not found', () => {
  it.each([
    'e^(-x^2)', 'sin(x)/x', 'sqrt(1 + x^3)', 'e^x/x', '1/ln(x)', 'sin(x^2)', 'x^x', 'sqrt(sin(x))', 'x tan(x)', 'e^x ln(x)', 'ln(x)/(x + 1)', 'ln(sin(x))', 'arctan(x)/x', 'x^2 e^(x^2)',
    'x^3 e^(x^2) sin(x) ln(x)', 'ln(x)^3 sin(x)^2', '1/(x^5 + x + 1)', 'abs(x)', 'sqrt(x + sqrt(x))',
  ])('gives up quickly on %s', (src) => {
    const { found, ms } = timed(parseText(src));
    expect(found).toBeNull();
    expect(ms).toBeLessThan(50);
  });

  // Six levels of powers have millions of digits, and 735134400 has thousands of divisors.
  it.each(['((((((9^24+1)^24+1)^24+1)^24+1)^24+1)^24+1) x', '1/(x^2 + ((((9^9+1)^24+1)^24+1)^24+1)^24)', '(x+1)/(735134400x^3 + 7x + 735134400)', '1/(735134400x^4 + 735134400x^2 + 7x + 735134400)'])(
    'does not hang on %s',
    (src) => expect(integrate(parseText(src))).toBeNull(),
  );

  // Cancelling the constant in xⁿ/n gives the right derivative also when n is 0.
  it.each(['x^(-(sqrt(2) + 1)(sqrt(2) - 1))', 'x^(-2ln(2)/ln(4))', '((sqrt(2) + 1)(sqrt(2) - 1))^x', 'e^((ln(6) - ln(2) - ln(3)) x)', '1/((ln(6) - ln(2) - ln(3)) x + 1)'])(
    'does not divide by zero in disguise for %s',
    (src) => expect(integrate(parseText(src))).toBeNull(),
  );

  it('returns null for expressions without real values', () => {
    for (const f of [mul(I, X), fn('exp', mul(I, X)), div(X, num(0)), pow(num(-2), X), fn('ln', num(-1)), mul(fn('ln', num(-3)), X)]) expect(integrate(f)).toBeNull();
  });
  it('says when the result is not proved', () => {
    const { result, proved } = integral('sqrt(9/x)');
    expect(toLatex(result)).toBe(t`6\sqrt{x}`);
    expect(proved).toBe(false);
  });
});

describe('integrate: other variables and constants', () => {
  it('integrates with respect to the given variable', () => {
    const [s, a] = [sym('s'), sym('a')];
    expect(toLatex(integrate(mul(s, fn('exp', s)), 's')!.result)).toBe(t`(s - 1)\mathrm{e}^{s}`);
    expect(toLatex(integrate(sin(add(mul(a, X), sym('b'))))!.result)).toBe(t`-\frac{\cos(a\cdot x + b)}{a}`);
    expect(toLatex(integrate(pow(X, num(2)), 't')!.result)).toBe(t`x^{2}t`);
  });
});

describe('definiteIntegral', () => {
  const definite = (f: string, a: string, b: string): Expr | null => definiteIntegral(parseText(f), parseText(a), parseText(b))?.value ?? null;

  it.each([
    ['x^2', '0', '1', t`\frac{1}{3}`],
    ['x^2', '1', '0', t`-\frac{1}{3}`],
    ['x^2', '3', '3', '0'],
    ['1/x', '1', 'e', '1'],
    ['1/x', '-2', '-1', t`-\ln(2)`],
    ['1/(x^2 - 1)', '2', '3', t`\frac{1}{2}\ln\left(\frac{3}{2}\right)`],
    ['1/(1 + x^2)', '0', '1', t`\frac{\pi}{4}`],
    ['1/sqrt(4 - x^2)', '0', '1', t`\frac{\pi}{6}`],
    ['e^x', '0', 'ln(2)', '1'],
    ['x e^x', '0', '1', '1'],
    ['x ln(x)', '1', '2', t`2\ln(2) - \frac{3}{4}`],
    ['sin(x)', '0', 'pi', '2'],
    ['sin(x)^2', '0', 'pi', t`\frac{\pi}{2}`],
    ['x sin(x)', '0', 'pi', t`\pi`],
    ['tan(x)', '0', 'pi/4', t`\frac{1}{2}\ln(2)`],
    ['tan(x)', '-1', '1', '0'],
    ['x sqrt(4 - x^2)', '0', '2', t`\frac{8}{3}`],
    ['x sqrt(2 - x^2)', '0', 'sqrt(2)', t`\frac{2\sqrt{2}}{3}`],
    ['(1 - x) sqrt(2x - x^2)', '0', '1', t`\frac{1}{3}`],
    ['x^(1/3)', '-1', '8', t`\frac{45}{4}`],
    ['1/(x (x + 1) (x + 2))', '1', '2', t`\frac{1}{2}\ln\left(\frac{32}{27}\right)`],
    // The integrand is almost 0 at the far end.
    ['1/(1 + x^2)', '0', '100000', t`\arctan(100000)`],
    ['1/x', '1/10^10', '1', t`10\ln(10)`],
  ])('%s from %s to %s', (f, a, b, expected) => {
    const value = definite(f, a, b);
    expect(value && toLatex(value)).toBe(expected);
    const [from, to] = [evaluate(parseText(a), {}), evaluate(parseText(b), {})];
    expect(evaluate(value!, {})).toBeCloseTo(quadrature(compile(parseText(f)), from, to).value, 9);
  });

  it.each([
    ['1/x^2', '-1', '1'],
    ['1/x', '-1', '1'],
    ['1/x', '0', '1'],
    ['1/x^(1/3)', '-1', '8'],
    ['1/(x - 1/3)^2', '0', '1'],
    ['1/(x^2 - 1)', '0', '2'],
    ['x/(x^2 - 2)', '0', '2'],
    ['tan(x)', '0', 'pi'],
    ['1/cos(x)^2', '0', 'pi'],
    ['1/cos(x)^2', '0', 'pi/2'],
    ['1/(x ln(x))', '1/2', '2'],
    ['e^(1/x)/x^2', '-1', '1'],
    ['ln(x)', '-1', '1'],
    ['sqrt(x)', '-1', '1'],
    // Two poles, and a gap in the domain, that points at a fixed distance step over.
    ['x e^(-9x^2)/(e^(-9x^2) - 1/2)^2', '-1000', '1007'],
    ['x sqrt(x^2 - 1/10^10)', '-1/3', '2'],
    // A pole too weak for the numerical integral to notice.
    ['x + 1/(10^12 (x - 1/3))', '0', '1'],
    // Undefined at one point only: the area exists, but F(b) − F(a) does not apply as it stands.
    ['ln(x)', '0', '1'],
    ['1/sqrt(x)', '0', '1'],
    ['(x^2 - 1)/(x - 1)', '0', '2'],
  ])('is null for %s from %s to %s', (f, a, b) => expect(definite(f, a, b)).toBeNull());

  it('is null without an antiderivative or without finite limits', () => {
    expect(definite('e^(-x^2)', '0', '1')).toBeNull();
    expect(definiteIntegral(X, num(0), sym('a'))).toBeNull();
    expect(definiteIntegral(X, num(0), div(num(1), num(0)))).toBeNull();
    expect(definiteIntegral(mul(sym('a'), X), num(0), num(1))).toBeNull();
  });
});
