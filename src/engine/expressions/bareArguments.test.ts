import { beforeAll, describe, expect, it } from 'vitest';
import { bracketArguments } from './bareArguments.ts';
import type { LatexParser } from './parseLatex.ts';
import { loadLatexParser } from './parseLatex.ts';
import { toLatex } from './latex.ts';

const r = String.raw;
let parser: LatexParser;
beforeAll(async () => {
  parser = await loadLatexParser();
});

/** How the learner's LaTeX is read, written back as LaTeX. */
const reading = (latex: string) => {
  const parsed = parser.parse(latex, { variables: ['x', 't', 'k'] });
  return parsed.ok ? toLatex(parsed.expr) : parsed.error;
};

describe('functions without parentheses', () => {
  it('end their argument at a multiplication sign', () => {
    expect(reading(r`\cos x\cdot 4 - 4`)).toBe(r`4\cos(x) - 4`);
    expect(reading(r`2\ln x\cdot x`)).toBe(r`2\ln(x)x`);
    expect(reading(r`\sin^2 x\times 3`)).toBe(r`3\sin^{2}(x)`);
    expect(reading(r`\operatorname{arctan}x\cdot 2`)).toBe(r`2\arctan(x)`);
    expect(reading(r`\ln\sqrt{x}\,\cdot\,3`)).toBe(r`3\ln(\sqrt{x})`);
    expect(reading(r`\frac{\ln x\cdot 3}{2}`)).toBe(r`\frac{3\ln(x)}{2}`);
  });

  it('end their argument at the next function', () => {
    expect(reading(r`\ln x\ln x`)).toBe(r`\ln(x)\ln(x)`);
    expect(reading(r`\sin 2x\cos x`)).toBe(r`\sin(2x)\cos(x)`);
    expect(reading(r`\ln 2\cdot\ln x`)).toBe(r`\ln(2)\ln(x)`);
  });

  it('take the numbers and letters that stand right after them', () => {
    expect(reading(r`\sin 2x + 1`)).toBe(r`\sin(2x) + 1`);
    expect(bracketArguments(r`\cos\omega_{d}t\cdot 2`)).toBe(r`\cos\left(\omega_{d}t\right)\cdot 2`);
    expect(bracketArguments(r`\sin2\pi x`)).toBe(r`\sin\left(2\pi x\right)`);
    expect(bracketArguments(r`\sin -x^2`)).toBe(r`\sin\left(-x^2\right)`);
    expect(bracketArguments(r`\cos 2(x+1)`)).toBe(r`\cos\left(2(x+1)\right)`);
    expect(bracketArguments(r`\sin\frac{\pi}2x`)).toBe(r`\sin\left(\frac{\pi}2x\right)`);
  });

  it('can stand inside each other and inside bars', () => {
    expect(reading(r`\ln\sin x\cdot 2`)).toBe(r`2\ln(\sin(x))`);
    expect(reading(r`\ln\sin(x)\cdot 2`)).toBe(r`2\ln(\sin(x))`);
    expect(reading(r`|\ln x|\cdot 2`)).toBe(r`2\left|\ln(x)\right|`);
    expect(reading(r`\ln|x|\cdot 2`)).toBe(r`2\ln|x|`);
  });

  it('are left alone when they have parentheses', () => {
    for (const latex of [r`\ln(x)\cdot 2`, r`\sin^{2}\left(x\right)x`, r`\log_{2}(x) + 1`, r`2^{x}\cdot 3`]) expect(bracketArguments(latex)).toBe(latex);
  });

  it('ask for parentheses when there are two readings', () => {
    for (const latex of [r`\sin 2\cdot x`, r`\ln 2\cdot 2^{x}`, r`\ln x(x+1)`, r`\ln x\left(x+1\right)`, r`\ln xe^{x}`, r`\ln x/2`, r`\sin\frac{x}{2}x`, r`\cos x\pi`, r`\frac{\ln 2\cdot x}{3}`]) {
      expect(reading(latex), latex).toBe('function-argument');
    }
  });

  it('are incomplete without an argument', () => {
    for (const latex of [r`\ln`, r`\ln+1`, r`2\sin\cdot x`]) expect(reading(latex), latex).toBe('syntax');
  });
});
