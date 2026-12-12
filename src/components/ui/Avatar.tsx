import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  size?: AvatarSize;
  src?: string;
  name?: string;
  color?: string;
  fallback?: ReactNode;
};

const SIZE: Record<AvatarSize, string> = {
  xs: 'h-5 w-5 text-2xs',
  sm: 'h-6 w-6 text-xs',
  md: 'h-8 w-8 text-sm',
  lg: 'h-10 w-10 text-base',
  xl: 'h-14 w-14 text-xl',
  '2xl': 'h-20 w-20 text-3xl',
};

function initialsOf(name?: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 1).toUpperCase();
  return (parts[0]![0] + parts[parts.length - 1]![0]).toUpperCase();
}

export function Avatar({ size = 'md', src, name, color, fallback, className, ...rest }: Props) {
  const initials = initialsOf(name);
  const style = color ? { backgroundColor: `${color}26`, color: color } : undefined;

  return (
    <span
      className={cn(
        'inline-grid place-items-center overflow-hidden rounded-full font-semibold',
        'bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]',
        SIZE[size],
        className,
      )}
      style={style}
      role="img"
      aria-label={name || 'Avatar'}
      {...rest}
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : initials ? (
        <span aria-hidden>{initials}</span>
      ) : (
        (fallback ?? <span aria-hidden>?</span>)
      )}
    </span>
  );
}
