import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export type ChipVariant = 'default' | 'filled' | 'colored';
export type ChipSize = 'sm' | 'md' | 'lg';

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> & {
  variant?: ChipVariant;
  size?: ChipSize;
  selected?: boolean;
  /** Background tint colour when variant="colored". */
  color?: string;
  iconLeft?: ReactNode;
  onClick?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  children: ReactNode;
};

const SIZE: Record<ChipSize, string> = {
  sm: 'h-6 px-2 text-xs gap-1.5',
  md: 'h-7 px-2.5 text-sm gap-1.5',
  lg: 'h-8 px-3 text-sm gap-2',
};

const BASE_VARIANT: Record<ChipVariant, string> = {
  default: 'bg-[var(--color-surface)] border border-[var(--color-border)]',
  filled: 'bg-[var(--color-surface-sunken)] border border-transparent',
  colored: 'border border-transparent',
};

export function Chip({
  variant = 'default',
  size = 'md',
  selected = false,
  color,
  iconLeft,
  onClick,
  onRemove,
  removeLabel,
  children,
  className,
  ...rest
}: Props) {
  const colored = variant === 'colored' && color;
  const style = colored
    ? {
        backgroundColor: `${color}26` /* ~15% alpha */,
        color: 'var(--color-ink)',
      }
    : undefined;
  const interactive = !!onClick;

  return (
    <span
      role={interactive ? 'button' : undefined}
      aria-pressed={interactive ? selected : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        'inline-flex select-none items-center rounded-full',
        'transition-colors duration-fast ease-out',
        BASE_VARIANT[variant],
        SIZE[size],
        selected && 'bg-[var(--color-accent-subtle)] border-[var(--color-accent)]',
        interactive &&
          'cursor-pointer focus-visible:outline-none focus-visible:shadow-focus hover:border-[var(--color-border-strong)]',
        className,
      )}
      style={style}
      {...rest}
    >
      {iconLeft ? <span aria-hidden>{iconLeft}</span> : null}
      <span>{children}</span>
      {onRemove ? (
        <button
          type="button"
          aria-label={removeLabel ?? 'Remover'}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-0.5 inline-grid h-5 w-5 place-items-center rounded-full text-[var(--color-ink-subtle)] hover:bg-[var(--color-surface-sunken)] focus-visible:shadow-focus focus-visible:outline-none"
        >
          ×
        </button>
      ) : null}
    </span>
  );
}
