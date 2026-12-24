import { describe, expect, it } from 'vitest';
import { parseText } from '@/engine/expressions/text.ts';
import { approach, valueAt } from '@/engine/numerics/limit.ts';
import { sayLimit } from './limitText.ts';

const say = (source: string, x0: number): string => {
  const f = parseText(source);
  return sayLimit(approach(f, x0, -1), approach(f, x0, 1), valueAt(f, x0), x0);
};

describe('sayLimit', () => {
  it.each([
    ['(x^2 - 1)/(x - 1)', 1, 'Fra begge sider nærmer $f(x)$ sig $2$. Grænseværdien findes, selv om $f$ ikke er defineret i $1$.'],
    ['x^2', 2, 'Fra begge sider nærmer $f(x)$ sig $4$. Det er også værdien $f(2)$, så $f$ er kontinuert i $2$.'],
    ['(1 + x)^(1/x)', 0, 'Fra begge sider nærmer $f(x)$ sig ca. $2{,}71828$. Grænseværdien findes, selv om $f$ ikke er defineret i $0$.'],
    ['(cos(x) - 1 + x^2/2)/x^4', 0, 'Fra begge sider nærmer $f(x)$ sig ca. $0{,}04167$. Grænseværdien findes, selv om $f$ ikke er defineret i $0$.'],
    ['x sin(1/x)', 0, 'Fra begge sider nærmer $f(x)$ sig $0$. Grænseværdien findes, selv om $f$ ikke er defineret i $0$.'],
    ['|x|/x', 0, 'Fra venstre nærmer $f(x)$ sig $-1$, og fra højre nærmer $f(x)$ sig $1$. De to tal er forskellige, så $f$ har ingen grænseværdi i $0$.'],
    ['1/x^2', 0, 'Fra begge sider går $f(x)$ mod $\\infty$. Der er ingen endelig grænseværdi.'],
    ['1/x', 0, 'Fra venstre går $f(x)$ mod $-\\infty$, og fra højre går $f(x)$ mod $\\infty$. Der er ingen grænseværdi.'],
    ['tan(x)', Math.PI / 2, 'Fra venstre går $f(x)$ mod $\\infty$, og fra højre går $f(x)$ mod $-\\infty$. Der er ingen grænseværdi.'],
    ['exp(1/x)', 0, 'Fra venstre nærmer $f(x)$ sig $0$, og fra højre går $f(x)$ mod $\\infty$. Der er ingen grænseværdi.'],
    ['ln(x)', 0, 'Til venstre for $0$ er $f$ ikke defineret. Fra højre går $f(x)$ mod $-\\infty$. Der er ingen endelig grænseværdi.'],
    ['sqrt(1 - x^2)', 1, 'Til højre for $1$ er $f$ ikke defineret. Fra venstre nærmer $f(x)$ sig $0$.'],
    ['sin(1/x)', 0, 'Fra begge sider bliver $f(x)$ ved med at svinge. Der er ingen grænseværdi.'],
    ['1/ln(x^2)', 0, 'Fra begge sider kan tallene ikke afgøre, hvad $f(x)$ nærmer sig.'],
    ['sqrt(x^2 - 1)', 0, '$f$ er ikke defineret tæt på $0$.'],
    ['sin(2x)/(x - pi)', Math.PI, 'Fra begge sider nærmer $f(x)$ sig $2$. Grænseværdien findes, selv om $f$ ikke er defineret i $\\pi$.'],
    ['cos(x)/sin(2x)', Math.PI / 2, 'Fra begge sider nærmer $f(x)$ sig $0{,}5$. Grænseværdien findes, selv om $f$ ikke er defineret i $\\frac{\\pi}{2}$.'],
    ['sqrt(1 - sin(x))', Math.PI / 2, 'Fra begge sider nærmer $f(x)$ sig $0$. Det er også værdien $f(\\frac{\\pi}{2})$, så $f$ er kontinuert i $\\frac{\\pi}{2}$.'],
    // π/2 = 1.570796…, so 1.5708 is rounded although it ends before the sixth digit.
    ['arctan(1/x^2)', 0, 'Fra begge sider nærmer $f(x)$ sig ca. $1{,}5708$. Grænseværdien findes, selv om $f$ ikke er defineret i $0$.'],
  ])('describes %s at %d', (source, x0, text) => {
    expect(say(source, x0)).toBe(text);
  });
});
