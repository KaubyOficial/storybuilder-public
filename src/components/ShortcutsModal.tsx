import { Modal } from './ui';
import { SHORTCUT_GROUPS } from '@/lib/shortcuts';

type Props = {
  open: boolean;
  onClose: () => void;
};

export function ShortcutsModal({ open, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Atalhos de teclado" size="lg">
      <p className="mb-4 text-xs text-[var(--color-ink-subtle)]">
        Pressione <Kbd>?</Kbd> em qualquer página para abrir esta tela. Em macOS, use <Kbd>⌘</Kbd>{' '}
        no lugar de <Kbd>Ctrl</Kbd>.
      </p>
      <div className="grid gap-6 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-subtle)]">
              {group.title}
            </h3>
            <ul className="space-y-1.5">
              {group.items.map((item) => (
                <li key={item.label} className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[var(--color-ink-muted)]">{item.label}</span>
                  <span className="flex shrink-0 gap-1">
                    {item.keys.map((k, i) => (
                      <Kbd key={`${item.label}-${i}`}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
      {children}
    </kbd>
  );
}
