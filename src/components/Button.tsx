import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { IconName } from './Icon.tsx';
import { Icon } from './Icon.tsx';

type Variant = 'primary' | 'secondary' | 'ghost';

const styles: Record<Variant, string> = {
  primary: 'bg-tangent text-accent-ink hover:brightness-110 font-medium',
  secondary: 'border border-line-strong text-ink hover:bg-raised',
  ghost: 'text-ink-muted hover:text-ink hover:bg-raised',
};

export function Button({
  variant = 'secondary',
  icon,
  shortcut,
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: IconName; shortcut?: string; children?: ReactNode }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm pointer-coarse:min-h-11 disabled:pointer-events-none disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={17} className="shrink-0" />}
      {children}
      {shortcut && <Kbd className="ml-0.5 hidden sm:inline pointer-coarse:hidden" onAccent={variant === 'primary'}>{shortcut}</Kbd>}
    </button>
  );
}

export function Kbd({ children, className = '', onAccent = false }: { children: ReactNode; className?: string; onAccent?: boolean }) {
  const tone = onAccent ? 'border-current/40 text-current' : 'border-line-strong text-ink-faint';
  return <kbd className={`rounded border px-1.5 py-px font-mono text-[0.7rem] leading-4 whitespace-nowrap ${tone} ${className}`}>{children}</kbd>;
}
