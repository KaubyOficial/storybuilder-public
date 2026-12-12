import { createElement, forwardRef, type HTMLAttributes, type ElementType, type Ref } from 'react';
import { cn } from './cn';

export type CardVariant = 'flat' | 'raised' | 'interactive';
export type CardPadding = 'compact' | 'default' | 'comfortable' | 'generous';

type Props = HTMLAttributes<HTMLElement> & {
  variant?: CardVariant;
  padding?: CardPadding;
  as?: ElementType;
};

const VARIANT: Record<CardVariant, string> = {
  flat: 'bg-[var(--color-surface)] border border-[var(--color-border)]',
  raised: 'bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm',
  interactive: cn(
    'bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm',
    'transition-shadow duration-fast ease-out',
    'hover:shadow-md hover:border-[var(--color-border-strong)]',
    'focus-visible:outline-none focus-visible:shadow-focus',
    'cursor-pointer active:scale-[0.99] motion-reduce:active:scale-100',
  ),
};

const PADDING: Record<CardPadding, string> = {
  compact: 'p-3',
  default: 'p-4',
  comfortable: 'p-6',
  generous: 'p-8',
};

export const Card = forwardRef<HTMLElement, Props>(function Card(
  { variant = 'raised', padding = 'default', as: As = 'div', className, ...rest },
  ref,
) {
  return createElement(As, {
    ref: ref as Ref<HTMLElement>,
    className: cn('rounded-lg', VARIANT[variant], PADDING[padding], className),
    ...rest,
  });
});
