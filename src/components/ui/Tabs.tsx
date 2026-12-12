import { useCallback, useId, type ReactNode } from 'react';
import { cn } from './cn';

export type TabsVariant = 'underline' | 'pills' | 'bordered';

export type TabItem<T extends string = string> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
};

type Props<T extends string> = {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  variant?: TabsVariant;
  /** Accessible label for the tablist. */
  ariaLabel?: string;
  className?: string;
};

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  variant = 'underline',
  ariaLabel,
  className,
}: Props<T>) {
  const baseId = useId();

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const enabled = items.map((it, i) => ({ it, i })).filter(({ it }) => !it.disabled);
      const pos = enabled.findIndex(({ i }) => i === idx);
      const nextEntry = enabled[(pos + dir + enabled.length) % enabled.length];
      if (!nextEntry) return;
      onChange(nextEntry.it.value);
      const sel = `[data-tabs-id="${baseId}"][data-tab-idx="${nextEntry.i}"]`;
      const el = document.querySelector<HTMLButtonElement>(sel);
      el?.focus();
    },
    [items, onChange, baseId],
  );

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'flex gap-1',
        variant === 'underline' && 'border-b border-[var(--color-border)]',
        className,
      )}
    >
      {items.map((it, idx) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-disabled={it.disabled || undefined}
            tabIndex={active ? 0 : -1}
            data-tabs-id={baseId}
            data-tab-idx={idx}
            disabled={it.disabled}
            onClick={() => !it.disabled && onChange(it.value)}
            onKeyDown={(e) => onKeyDown(e, idx)}
            className={cn(
              'inline-flex h-10 items-center px-4 text-base font-medium',
              'transition-colors duration-fast ease-out',
              'focus-visible:outline-none focus-visible:shadow-focus',
              'disabled:cursor-not-allowed disabled:opacity-40',
              variant === 'underline' && [
                'relative -mb-px border-b-2',
                active
                  ? 'border-[var(--color-accent)] text-[var(--color-ink)]'
                  : 'border-transparent text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
              ],
              variant === 'pills' && [
                'rounded-full',
                active
                  ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent-ink)]'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
              ],
              variant === 'bordered' && [
                'rounded-md border',
                active
                  ? 'border-[var(--color-accent)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                  : 'border-[var(--color-border)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]',
              ],
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
