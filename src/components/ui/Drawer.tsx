import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from './cn';

export type DrawerSize = 'sm' | 'md' | 'lg' | 'full';
export type DrawerSide = 'right' | 'left' | 'bottom';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Width alias kept for back-compat with legacy `width` prop. */
  width?: Exclude<DrawerSize, 'full'>;
  size?: DrawerSize;
  side?: DrawerSide;
};

const SIZE_RIGHT_LEFT: Record<DrawerSize, string> = {
  sm: 'w-full sm:max-w-[360px]',
  md: 'w-full sm:max-w-[480px]',
  lg: 'w-full sm:max-w-[640px]',
  full: 'w-full sm:max-w-[720px]',
};

const SIZE_BOTTOM: Record<DrawerSize, string> = {
  sm: 'h-[50vh]',
  md: 'h-[65vh]',
  lg: 'h-[85vh]',
  full: 'h-[100vh]',
};

const ANIM: Record<DrawerSide, string> = {
  right: 'animate-sb-slide-in-right',
  left: 'animate-sb-slide-in-left',
  bottom: 'animate-sb-slide-in-bottom',
};

const POSITION: Record<DrawerSide, string> = {
  right: 'justify-end',
  left: 'justify-start',
  bottom: 'items-end',
};

const RADIUS: Record<DrawerSide, string> = {
  right: 'rounded-l-xl',
  left: 'rounded-r-xl',
  bottom: 'rounded-t-xl',
};

export function Drawer({
  open,
  title,
  onClose,
  children,
  footer,
  width,
  size,
  side = 'right',
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const resolvedSize: DrawerSize = size ?? width ?? 'md';

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const node = ref.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !node) return;
      const focusables = node.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!node.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  const isBottom = side === 'bottom';
  const sizeClass = isBottom ? SIZE_BOTTOM[resolvedSize] : SIZE_RIGHT_LEFT[resolvedSize];

  return (
    <div
      className={cn(
        'fixed inset-0 z-modal flex bg-black/30 backdrop-blur-[2px] animate-sb-fade-in',
        POSITION[side],
      )}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className={cn(
          'flex flex-col overflow-hidden outline-none',
          'bg-[var(--color-surface)] shadow-xl',
          ANIM[side],
          isBottom ? 'w-full' : 'h-full',
          sizeClass,
          RADIUS[side],
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-5 py-4">
          <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">{title}</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--color-ink-subtle)] hover:bg-[var(--color-surface-sunken)] focus-visible:shadow-focus focus-visible:outline-none"
          >
            ✕
          </button>
        </header>
        <div className="flex-1 overflow-auto px-5 py-4 text-sm text-[var(--color-ink-muted)]">
          {children}
        </div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-[var(--color-border)] px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
