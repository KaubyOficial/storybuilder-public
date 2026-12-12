import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';
import type { ButtonVariant } from './Button';

type IconButtonSize = 'sm' | 'md' | 'lg';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: IconButtonSize;
  /** Required — icon-only buttons MUST have an accessible name. */
  'aria-label': string;
  children: ReactNode;
};

const SIZE: Record<IconButtonSize, string> = {
  sm: 'h-8 w-8 text-base',
  md: 'h-10 w-10 text-lg',
  lg: 'h-12 w-12 text-xl',
};

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-accent)] text-[var(--color-ink-inverse)] hover:bg-[var(--color-accent-hover)]',
  secondary:
    'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)]',
  ghost: 'bg-transparent text-[var(--color-ink-muted)] hover:bg-[var(--color-accent-subtle)]',
  danger: 'bg-[var(--color-danger)] text-[var(--color-ink-inverse)] hover:opacity-90',
  link: 'bg-transparent text-[var(--color-accent)] hover:underline',
};

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { variant = 'ghost', size = 'md', className, type = 'button', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-md',
        'transition-colors duration-fast ease-out',
        'focus-visible:outline-none focus-visible:shadow-focus',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'active:scale-[0.96] motion-reduce:active:scale-100',
        SIZE[size],
        VARIANT[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
