import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from './cn';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  /** When false, the backdrop click does not dismiss (e.g. destructive confirmations). */
  dismissOnBackdrop?: boolean;
  /** Custom class for the dialog panel. */
  className?: string;
};

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: 'max-w-[400px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[720px]',
  xl: 'max-w-[920px]',
};

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  size = 'md',
  dismissOnBackdrop = true,
  className,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className={cn(
        'fixed inset-0 z-modal flex items-center justify-center px-4',
        'bg-black/40 backdrop-blur-sm animate-sb-fade-in',
      )}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (dismissOnBackdrop && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        className={cn(
          'flex w-full flex-col overflow-hidden outline-none animate-sb-zoom-in',
          'bg-[var(--color-surface)] rounded-xl shadow-xl',
          'max-h-[90vh]',
          SIZE_CLASS[size],
          className,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-6 py-4">
          <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">{title}</h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--color-ink-subtle)] hover:bg-[var(--color-surface-sunken)] focus-visible:shadow-focus focus-visible:outline-none"
          >
            ✕
          </button>
        </header>
        <div className="flex-1 overflow-auto px-6 py-5 text-sm text-[var(--color-ink-muted)]">
          {children}
        </div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-[var(--color-border)] px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
