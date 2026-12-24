import { memo } from 'react';
import { renderLatex } from '@/lib/katex.ts';

interface TexProps {
  readonly latex: string;
  readonly display?: boolean;
  readonly className?: string;
}

/** KaTeX-rendered mathematics. Re-renders only when the LaTeX changes. Display math is a block, but still a span, since it may stand in a paragraph. */
export const Tex = memo(function Tex({ latex, display = false, className = '' }: TexProps) {
  return <span className={display ? `block ${className}` : className} dangerouslySetInnerHTML={{ __html: renderLatex(latex, display) }} />;
});
