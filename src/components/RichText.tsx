import type { ReactNode } from 'react';
import { Fragment, memo } from 'react';
import { tokenizeRichText } from '@/lib/richText.ts';
import { Tex } from './Tex.tsx';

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

/** Renders content rich text: prose with LaTeX (see lib/richText.ts), `**bold**` and `*italic*`. Deliberately tiny: content stays readable as plain strings and needs no Markdown dependency. */
export const RichText = memo(function RichText({ text, as: Tag = 'span', className }: { text: string; as?: 'span' | 'p' | 'div'; className?: string }) {
  const tokens = tokenizeRichText(text);
  return (
    <Tag className={className}>
      {tokens.map((tok, i) => {
        if (tok.t === 'text') return <Fragment key={i}>{emphasis(tok.v, String(i))}</Fragment>;
        const math = <Tex key={i} latex={tok.v} display={tok.display} />;
        return tok.whole ? <span key={i} className="whitespace-nowrap">{tok.before}{math}{tok.after}</span> : math;
      })}
    </Tag>
  );
});

/** Strip markup for search indexes and accessible names. */
export function plainText(text: string): string {
  return text.replace(/\$\$?([^$]+)\$\$?/g, '$1').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}*]/g, '').replace(/\s+/g, ' ').trim();
}
