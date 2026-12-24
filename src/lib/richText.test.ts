import { describe, expect, it } from 'vitest';
import type { RichToken } from './richText.ts';
import { tokenizeRichText, visibleLength } from './richText.ts';

const math = (src: string) => tokenizeRichText(src).filter((tok): tok is Extract<RichToken, { t: 'math' }> => tok.t === 'math');
const prose = (src: string) => tokenizeRichText(src).flatMap((tok) => (tok.t === 'text' ? [tok.v] : []));

describe('tokenizeRichText', () => {
  it('keeps a short formula whole, with the punctuation around it', () => {
    expect(math(String.raw`For ($|c| > 1$), men`)).toEqual([{ t: 'math', v: '|c| > 1', display: false, whole: true, before: '(', after: '),' }]);
    expect(prose(String.raw`For ($|c| > 1$), men`)).toEqual(['For ', ' men']);
    expect(math(String.raw`når $\tan\frac{\pi}{6} = \frac{1}{\sqrt{3}}$, og`)[0]).toMatchObject({ whole: true, after: ',' });
  });

  it('gives each of two neighbours its own punctuation', () => {
    expect(math('$a$, ($b$)').map(({ before, after }) => [before, after])).toEqual([['', ','], ['(', ')']]);
    expect(prose('$a$, ($b$)')).toEqual([' ', '']);
  });

  it('lets a long formula break, but not before its punctuation', () => {
    const [tok] = math(String.raw`er $a\cos(\omega t) + b\sin(\omega t) = f(t)$. Så`);
    expect(tok).toEqual({ t: 'math', v: String.raw`a\cos(\omega t) + b\sin(\omega t) = f(t)\mathclose{\text{.}}`, display: false });
    expect(prose(String.raw`er $a\cos(\omega t) + b\sin(\omega t) = f(t)$. Så`)).toEqual(['er ', ' Så']);
  });

  it('keeps a unit with its number, but not the first letter of a word', () => {
    expect(math('en spænding på $12$ V, og')[0]?.after).toBe(' V,');
    expect(math('koster $14$ kr. pr. meter')[0]?.after).toBe(' kr.');
    expect(math('ved $0$ bar til')[0]?.after).toBe(' bar');
    expect(math('kører $90$ km/t.')[0]?.after).toBe(' km/t.');
    expect(math('$12$ omgange, $3$ meter, $x$ går, $5$ måneder, $2$ km/døgn').map((tok) => tok.after)).toEqual(['', '', '', '', '']);
  });

  it('keeps the day and the month together', () => {
    expect(prose('den 21. juni og den 3. gang')).toEqual(['den 21.\u00a0juni og den 3. gang']);
  });

  it('leaves display formulas and text without formulas alone', () => {
    expect(tokenizeRichText('Så er $$x = 2$$.')).toEqual([{ t: 'text', v: 'Så er ' }, { t: 'math', v: 'x = 2', display: true }, { t: 'text', v: '.' }]);
    expect(tokenizeRichText('(kun tekst).')).toEqual([{ t: 'text', v: '(kun tekst).' }]);
  });
});

describe('visibleLength', () => {
  it('counts what is shown, not the LaTeX source', () => {
    expect(visibleLength(String.raw`\frac{1}{2}`)).toBe(2);
    expect(visibleLength(String.raw`x \to \infty`)).toBe(4);
    expect(visibleLength(String.raw`0{,}5\,\mathrm{cm}`)).toBe(5);
    expect(visibleLength(String.raw`\sin x`)).toBe(4);
  });
});
