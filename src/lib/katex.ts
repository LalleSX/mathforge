import katex from 'katex';

const cache = new Map<string, string>();
const MAX = 2000;

/** Render LaTeX to HTML with a small cache. Errors render as highlighted source instead of throwing. */
export function renderLatex(latex: string, display = false): string {
  const key = `${display ? 'D' : 'I'}${latex}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const html = katex.renderToString(latex, {
    displayMode: display,
    throwOnError: false,
    strict: 'ignore',
    output: 'htmlAndMathml',
    trust: (ctx) => ctx.command === '\\htmlClass',
  });
  if (cache.size > MAX) cache.clear();
  cache.set(key, html);
  return html;
}
