import { forwardRef, useId, type SelectHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export type SelectSize = 'sm' | 'md' | 'lg';

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  size?: SelectSize;
  label?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
};

const SIZE: Record<SelectSize, string> = {
  sm: 'h-8 text-sm pl-3 pr-8',
  md: 'h-10 text-base pl-3 pr-9',
  lg: 'h-12 text-base pl-4 pr-10',
};

/** Native `<select>` styled to match the design system. */
export const Select = forwardRef<HTMLSelectElement, Props>(function Select(
  { size = 'md', label, hint, error, id, className, children, disabled, ...rest },
  ref,
) {
  const autoId = useId();
  const selId = id ?? autoId;
  const hintId = hint ? `${selId}-hint` : undefined;
  const errorId = error ? `${selId}-error` : undefined;
  const described = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label ? (
        <label htmlFor={selId} className="text-sm font-medium text-[var(--color-ink-muted)]">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={selId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          className={cn(
            'w-full appearance-none rounded-md bg-[var(--color-surface)] outline-none',
            'border border-[var(--color-border)] hover:border-[var(--color-border-strong)]',
            'focus:border-[var(--color-accent)] focus:shadow-focus',
            'transition-colors duration-fast ease-out',
            error && 'border-[var(--color-danger)]',
            disabled && 'cursor-not-allowed bg-[var(--color-surface-sunken)] opacity-60',
            SIZE[size],
          )}
          {...rest}
        >
          {children}
        </select>
        <span
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[var(--color-ink-subtle)]"
          aria-hidden
        >
          ▾
        </span>
      </div>
      {error ? (
        <p id={errorId} className="text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-[var(--color-ink-subtle)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
