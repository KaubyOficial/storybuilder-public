import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md' | 'lg';
export type BadgeShape = 'pill' | 'square';

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  variant?: BadgeVariant;
  size?: BadgeSize;
  shape?: BadgeShape;
  /** Render a dot-only badge (no children). */
  dot?: boolean;
  children?: ReactNode;
};

const VARIANT: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]',
  accent: 'bg-[var(--color-accent-subtle)] text-[var(--color-accent-ink)]',
  success: 'bg-[var(--color-success-subtle)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-subtle)] text-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger-subtle)] text-[var(--color-danger)]',
  info: 'bg-[var(--color-info-subtle)] text-[var(--color-info)]',
};

const SIZE: Record<BadgeSize, string> = {
  sm: 'h-5 px-2 text-2xs',
  md: 'h-6 px-2.5 text-xs',
  lg: 'h-7 px-3 text-sm',
};

const DOT_VARIANT: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--color-ink-subtle)]',
  accent: 'bg-[var(--color-accent)]',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger)]',
  info: 'bg-[var(--color-info)]',
};

export function Badge({
  variant = 'neutral',
  size = 'md',
  shape = 'pill',
  dot = false,
  children,
  className,
  ...rest
}: Props) {
  if (dot) {
    return (
      <span
        className={cn('inline-block h-2 w-2 rounded-full', DOT_VARIANT[variant], className)}
        {...rest}
      />
    );
  }
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-medium',
        shape === 'pill' ? 'rounded-full' : 'rounded-md',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
