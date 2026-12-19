import type { DetailedHTMLProps, HTMLAttributes } from 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'math-field': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        placeholder?: string;
        'math-virtual-keyboard-policy'?: 'auto' | 'manual' | 'sandboxed';
        'smart-fence'?: string;
        'default-mode'?: 'math' | 'inline-math' | 'text';
        'read-only'?: boolean;
      };
    }
  }
}
