import katex from 'katex';
import { formulaParts, keepTogether } from './formulaParts.ts';

const cache = new Map<string, string>();
const MAX = 2000;

function render(latex: string, displayMode: boolean): string {
  const html = katex.renderToString(keepTogether(latex), {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    output: 'htmlAndMathml',
    trust: (ctx) => ctx.command === '\\htmlClass',
  });
  // The formula's source is part of the markup. There it reads as it was written.
  return html.replaceAll('\\nobreak ', '');
}

function renderDisplay(latex: string): string {
  const parts = formulaParts(latex);
  if (parts.length < 2) return render(latex, true);
  const boxes = parts.map((part, i) => {
    const gap = i === 0 ? '' : `<span class="math-gap" style="word-spacing:${part.gap}em"> </span>`;
    return `${gap}<span class="math-part">${render(`\\displaystyle ${part.latex}`, false)}</span>`;
  });
  return `<span class="katex-display">${boxes.join('')}</span>`;
}

/** Render LaTeX to HTML with a small cache. Errors render as highlighted source instead of throwing. */
export function renderLatex(latex: string, display = false): string {
  const key = `${display ? 'D' : 'I'}${latex}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const html = display ? renderDisplay(latex) : render(latex, false);
  if (cache.size > MAX) cache.clear();
  cache.set(key, html);
  return html;
}
