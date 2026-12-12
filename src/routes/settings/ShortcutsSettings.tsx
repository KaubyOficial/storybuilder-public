import { SHORTCUT_GROUPS } from '@/lib/shortcuts';

export function ShortcutsSettings() {
  return (
    <section>
      <div className="mb-3">
        <h2 className="font-serif text-lg font-semibold text-[var(--color-ink)]">
          Atalhos de teclado
        </h2>
        <p className="mt-1 text-xs text-[var(--color-ink-subtle)]">
          Lista completa dos atalhos. Pressione <Kbd>?</Kbd> em qualquer página para abrir uma tela
          de ajuda equivalente. Os atalhos das cores de revisão são configurados em &quot;Cores de
          revisão&quot; acima.
        </p>
      </div>
      <div className="grid gap-6 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.title}>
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
          </div>
        ))}
      </div>
    </section>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink-muted)]">
      {children}
    </kbd>
  );
}
