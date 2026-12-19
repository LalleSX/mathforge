import type { ReactNode } from 'react';
import { Fragment, memo } from 'react';
import { Tex } from './Tex.tsx';

/**
 * Renders content rich text: prose with `$…$` (inline) and `$$…$$` (display)
 * LaTeX, `**bold**` and `*italic*`. Deliberately tiny: content stays readable
 * as plain strings and needs no Markdown dependency.
 */
type Token = { t: 'text'; v: string } | { t: 'math'; v: string; display: boolean };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0;
  for (const m of src.matchAll(re)) {
    if (m.index > last) out.push({ t: 'text', v: src.slice(last, m.index) });
    out.push(m[1] !== undefined ? { t: 'math', v: m[1], display: true } : { t: 'math', v: m[2]!, display: false });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ t: 'text', v: src.slice(last) });
  return out;
}

function emphasis(text: string, keyBase: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(m[1] !== undefined ? <strong key={`${keyBase}-${i++}`}>{m[1]}</strong> : <em key={`${keyBase}-${i++}`}>{m[2]}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export const RichText = memo(function RichText({ text, as: Tag = 'span', className }: { text: string; as?: 'span' | 'p' | 'div'; className?: string }) {
  const tokens = tokenize(text);
  return (
    <Tag className={className}>
      {tokens.map((tok, i) =>
        tok.t === 'math' ? <Tex key={i} latex={tok.v} display={tok.display} /> : <Fragment key={i}>{emphasis(tok.v, String(i))}</Fragment>,
      )}
    </Tag>
  );
});

/** Strip markup for search indexes and accessible names. */
export function plainText(text: string): string {
  return text.replace(/\$\$?([^$]+)\$\$?/g, '$1').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}*]/g, '').replace(/\s+/g, ' ').trim();
}
