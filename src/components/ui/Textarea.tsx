import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(function Textarea(
  { label, hint, error, id, className, rows = 3, disabled, ...rest },
  ref,
) {
  const autoId = useId();
  const taId = id ?? autoId;
  const hintId = hint ? `${taId}-hint` : undefined;
  const errorId = error ? `${taId}-error` : undefined;
  const described = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1">
      {label ? (
        <label htmlFor={taId} className="text-sm font-medium text-[var(--color-ink-muted)]">
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={taId}
        rows={rows}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        className={cn(
          'w-full rounded-md bg-[var(--color-surface)] px-3 py-2 text-base outline-none',
          'border border-[var(--color-border)] hover:border-[var(--color-border-strong)]',
          'focus:border-[var(--color-accent)] focus:shadow-focus',
          'transition-colors duration-fast ease-out',
          'placeholder:text-[var(--color-ink-faint)]',
          error && 'border-[var(--color-danger)]',
          disabled && 'cursor-not-allowed bg-[var(--color-surface-sunken)] opacity-60',
          className,
        )}
        {...rest}
      />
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
