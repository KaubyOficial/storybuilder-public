import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export type InputSize = 'sm' | 'md' | 'lg';
export type InputVariant = 'default' | 'filled' | 'unstyled';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  size?: InputSize;
  variant?: InputVariant;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  label?: string;
  hint?: string;
  error?: string;
};

const SIZE: Record<InputSize, string> = {
  sm: 'h-8 text-sm px-3',
  md: 'h-10 text-base px-3',
  lg: 'h-12 text-base px-4',
};

const VARIANT: Record<InputVariant, string> = {
  default:
    'bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-strong)] focus:border-[var(--color-accent)] focus:shadow-focus',
  filled:
    'bg-[var(--color-surface-sunken)] border border-transparent focus:border-[var(--color-accent)] focus:bg-[var(--color-surface)]',
  unstyled: 'bg-transparent border-0',
};

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  {
    size = 'md',
    variant = 'default',
    iconLeft,
    iconRight,
    label,
    hint,
    error,
    id,
    className,
    type = 'text',
    disabled,
    ...rest
  },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const described = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-ink-muted)]">
          {label}
        </label>
      ) : null}
      <div
        className={cn(
          'relative flex items-center rounded-md transition-colors duration-fast ease-out',
          VARIANT[variant],
          error && variant === 'default'
            ? 'border-[var(--color-danger)] focus-within:border-[var(--color-danger)]'
            : '',
          disabled && 'cursor-not-allowed bg-[var(--color-surface-sunken)] opacity-60',
        )}
      >
        {iconLeft ? (
          <span className="pointer-events-none pl-3 text-[var(--color-ink-faint)]" aria-hidden>
            {iconLeft}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          className={cn(
            'w-full flex-1 bg-transparent outline-none placeholder:text-[var(--color-ink-faint)]',
            SIZE[size],
            iconLeft && 'pl-2',
            iconRight && 'pr-2',
          )}
          {...rest}
        />
        {iconRight ? (
          <span className="pointer-events-none pr-3 text-[var(--color-ink-faint)]" aria-hidden>
            {iconRight}
          </span>
        ) : null}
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
