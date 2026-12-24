/** Checks on LaTeX and markup in content, shared by the content tests. */
import katex from 'katex';
import { expect } from 'vitest';
import { renderLatex } from '@/lib/katex.ts';

/** Every LaTeX fragment in rich text ($…$ and $$…$$). */
export function latexIn(text: string): string[] {
  return [...text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)].map((m) => (m[1] ?? m[2])!);
}

export function renders(latex: string): void {
  expect(() => katex.renderToString(latex, { throwOnError: true, displayMode: true }), latex).not.toThrow();
  // The app divides a display formula into parts, and each of them must be valid too.
  expect(renderLatex(latex, true), latex).not.toContain('katex-error');
}

/** Emphasis is parsed between formulas, so **bold $x$** would show its asterisks. */
export function hasStrayAsterisk(text: string): boolean {
  return text.split(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/).some((part) => part.replace(/\*\*[^*]+\*\*|\*[^*]+\*/g, '').includes('*'));
}

/** Rich text renders in full: its formulas are valid and its emphasis is closed. */
export function richTextRenders(texts: readonly string[]): void {
  texts.flatMap(latexIn).forEach(renders);
  expect(texts.filter(hasStrayAsterisk)).toEqual([]);
}
