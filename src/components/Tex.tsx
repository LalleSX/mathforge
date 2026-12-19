import { memo } from 'react';
import { renderLatex } from '@/lib/katex.ts';

interface TexProps {
  readonly latex: string;
  readonly display?: boolean;
  readonly className?: string;
}

/** KaTeX-rendered mathematics. Re-renders only when the LaTeX changes. */
export const Tex = memo(function Tex({ latex, display = false, className }: TexProps) {
  const Tag = display ? 'div' : 'span';
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: renderLatex(latex, display) }} />;
});
