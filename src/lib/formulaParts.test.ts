import { describe, expect, it } from 'vitest';
import { formulaParts, keepTogether } from './formulaParts.ts';
import { renderLatex } from './katex.ts';

const parts = (latex: string) => formulaParts(latex).map((p) => p.latex.trim());
/** The pieces KaTeX can put on separate lines, as text. */
const pieces = (latex: string) =>
  renderLatex(latex, true).split('<span class="katex-base">').slice(1).map((html) => html.replace(/<[^>]*>|\u200b/g, ''));

describe('formulaParts', () => {
  it('divides at quads and remembers the space', () => {
    expect(formulaParts(String.raw`a = 1,\qquad b = 2,\quad c = 3`)).toEqual([
      { gap: 0, latex: 'a = 1,' },
      { gap: 2, latex: ' b = 2,' },
      { gap: 1, latex: ' c = 3' },
    ]);
  });

  it('keeps an arrow or a word together with what follows it', () => {
    expect(parts(String.raw`(x - 3)(x + 2) = 0 \quad\Leftrightarrow\quad x = 3 \quad\text{eller}\quad x = -2`)).toEqual([
      '(x - 3)(x + 2) = 0',
      String.raw`\Leftrightarrow\quad x = 3`,
      String.raw`\text{eller}\quad x = -2`,
    ]);
  });

  it('divides before an implication arrow without quads, but not at other relations', () => {
    expect(parts(String.raw`1 + C = 3 \;\Rightarrow\; C = 2`)).toEqual([String.raw`1 + C = 3 \;`, String.raw`\Rightarrow\; C = 2`]);
    expect(parts(String.raw`f(x) \to 0 = b`)).toHaveLength(1);
    expect(parts(String.raw`\Rightarrow x = 2`)).toHaveLength(1);
  });

  it('leaves quads inside braces, environments, delimiters and parentheses alone', () => {
    for (const latex of [
      String.raw`\frac{a \quad b}{c}`,
      String.raw`\begin{aligned} a &\quad b \\ c &\quad d \end{aligned}`,
      String.raw`\left( a \quad b \right)`,
      String.raw`\left] a \quad b \right[`,
      String.raw`(a, \quad b)`,
    ]) expect(formulaParts(latex)).toEqual([{ gap: 0, latex }]);
    expect(parts(String.raw`\left(a\right) \quad (b) \quad \left\{ c \right.`)).toHaveLength(3);
  });

  it('is not confused by an open interval or a missing parenthesis', () => {
    expect(parts(String.raw`x \in ]0, 1[ \quad y \in [0, \infty[`)).toHaveLength(2);
    expect(parts(String.raw`(a \quad b`)).toHaveLength(2);
  });
});

describe('keepTogether', () => {
  it('never breaks inside a short parenthesis', () => {
    expect(pieces('f(x + h) - f(x)')).toEqual(['f(x+h)−', 'f(x)']);
    expect(pieces(String.raw`\bigl(u(x + h) - u(x)\bigr)v(x + h) + 1`)).toEqual(['(u(x+h)−u(x))v(x+h)+', '1']);
  });

  it('lets a long parenthesis break between its own terms, but not inside the ones it contains', () => {
    expect(pieces('(1 + 2 + 3 + 4 + f(x + 5))')).toEqual(['(1+', '2+', '3+', '4+', 'f(x+5))']);
  });

  it('keeps the factors of a product on one line', () => {
    expect(pieces(String.raw`16^2 - 4\cdot 1\cdot 3 = 244`)).toEqual(['162−', '4⋅1⋅3=', '244']);
  });

  it('changes neither the spacing nor the LaTeX source in the markup', () => {
    const latex = String.raw`f(x + h) = 2\cdot (-x)`;
    const html = renderLatex(latex, true);
    expect(html).not.toContain('nobreak ');
    expect(html).toContain(latex);
    expect(keepTogether('a + b = c')).toBe('a + b = c');
  });
});

describe('renderLatex', () => {
  it('puts the parts of a display formula in separate boxes and leaves inline formulas whole', () => {
    const latex = String.raw`a = 1 \qquad b = 2`;
    expect(renderLatex(latex, true).match(/class="math-part"/g)).toHaveLength(2);
    expect(renderLatex(latex)).not.toContain('math-part');
    expect(renderLatex('a = 1', true)).not.toContain('math-part');
  });
});
