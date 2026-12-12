import { useEffect, useMemo, useState } from 'react';
import { diffWords } from 'diff';
import { Button, Modal } from '@/components/ui';
import { useDocumentHistoryStore } from '@/stores/useDocumentHistoryStore';
import { proseMirrorToPlainText } from '@/lib/scriptConverter';
import type { DocumentHistoryEntry } from '@/types';

type Props = {
  open: boolean;
  chapterId: string;
  currentContent: object | null;
  onClose: () => void;
  onRestore: (entry: DocumentHistoryEntry) => Promise<void> | void;
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR');
  } catch {
    return iso;
  }
}

export function HistoryModal({ open, chapterId, currentContent, onClose, onRestore }: Props) {
  const entries = useDocumentHistoryStore((s) => s.byChapter[chapterId]);
  const list = useMemo(() => entries ?? [], [entries]);
  const loadForChapter = useDocumentHistoryStore((s) => s.loadForChapter);
  const removeEntry = useDocumentHistoryStore((s) => s.remove);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    void loadForChapter(chapterId);
  }, [open, chapterId, loadForChapter]);

  useEffect(() => {
    if (!open) {
      setSelectedId(null);
      setConfirming(false);
    }
  }, [open]);

  const selected = useMemo(
    () => list.find((e) => e.id === selectedId) ?? list[0] ?? null,
    [list, selectedId],
  );

  const currentText = useMemo(
    () => (currentContent ? proseMirrorToPlainText(currentContent) : ''),
    [currentContent],
  );
  const selectedText = useMemo(
    () => (selected ? proseMirrorToPlainText(selected.content) : ''),
    [selected],
  );
  const diffParts = useMemo(
    () => (selected ? diffWords(selectedText, currentText) : []),
    [selected, selectedText, currentText],
  );

  return (
    <Modal open={open} onClose={onClose} title="Histórico do capítulo" size="xl">
      {list.length === 0 ? (
        <p className="text-sm text-[var(--color-ink-subtle)]">
          Sem snapshots ainda. O StoryBuilder grava versões automaticamente a cada 30 min de edição
          e ao trocar de capítulo.
        </p>
      ) : (
        <div className="grid h-[60vh] grid-cols-[240px_minmax(0,1fr)] gap-4">
          <aside className="overflow-auto border-r border-[var(--color-border)] pr-2">
            <ul className="space-y-1">
              {list.map((e) => {
                const active = (selected?.id ?? null) === e.id;
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(e.id)}
                      className={`w-full rounded px-2 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-[var(--color-accent-subtle)] text-[var(--color-accent-ink)]'
                          : 'hover:bg-[var(--color-surface-sunken)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      <div className="font-medium">{formatDate(e.createdAt)}</div>
                      <div className="text-[10px] text-[var(--color-ink-subtle)]">
                        {e.wordCount.toLocaleString('pt-BR')} palavras
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section className="flex min-h-0 flex-col">
            {selected ? (
              <>
                <header className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-xs text-[var(--color-ink-subtle)]">
                    Comparando snapshot ({formatDate(selected.createdAt)}) com o conteúdo atual.
                    Vermelho saiu, verde entrou.
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void removeEntry(chapterId, selected.id)}
                    >
                      Remover
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => setConfirming(true)}>
                      Restaurar
                    </Button>
                  </div>
                </header>
                <div className="min-h-0 flex-1 overflow-auto rounded border border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-3 py-2 font-mono text-xs leading-relaxed">
                  {diffParts.length === 0 ? (
                    <span className="text-[var(--color-ink-subtle)]">(vazio)</span>
                  ) : (
                    diffParts.map((part, i) => {
                      if (part.added) {
                        return (
                          <span
                            key={i}
                            className="bg-green-100 text-green-900 dark:bg-green-900/30 dark:text-green-200"
                          >
                            {part.value}
                          </span>
                        );
                      }
                      if (part.removed) {
                        return (
                          <span
                            key={i}
                            className="bg-red-100 text-red-900 line-through dark:bg-red-900/30 dark:text-red-200"
                          >
                            {part.value}
                          </span>
                        );
                      }
                      return <span key={i}>{part.value}</span>;
                    })
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-[var(--color-ink-subtle)]">
                Selecione uma versão à esquerda.
              </p>
            )}
          </section>
        </div>
      )}

      {selected && confirming ? (
        <Modal
          open={confirming}
          title="Restaurar snapshot?"
          size="sm"
          onClose={() => setConfirming(false)}
          dismissOnBackdrop={false}
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  await onRestore(selected);
                  setConfirming(false);
                  onClose();
                }}
              >
                Substituir conteúdo
              </Button>
            </>
          }
        >
          <p>
            O conteúdo atual do capítulo será substituído pelo snapshot de{' '}
            <strong>{formatDate(selected.createdAt)}</strong>. Essa ação não pode ser desfeita; um
            novo snapshot do estado atual <em>não</em> é gerado automaticamente — exporte o projeto
            antes se quiser preservar.
          </p>
        </Modal>
      ) : null}
    </Modal>
  );
}
