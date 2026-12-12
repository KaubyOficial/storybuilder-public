import type { SaveStatus } from '@/lib/useAutosave';

const LABEL: Record<SaveStatus, string> = {
  idle: '',
  saving: 'Salvando…',
  saved: 'Salvo',
  error: 'Erro ao salvar',
};

const CLASS: Record<SaveStatus, string> = {
  idle: 'text-neutral-400',
  saving: 'text-neutral-500',
  saved: 'text-emerald-600',
  error: 'text-red-600',
};

export function SaveStatusBadge({ status }: { status: SaveStatus }) {
  return (
    <span className={`text-xs ${CLASS[status]}`} role="status" aria-live="polite">
      {LABEL[status]}
    </span>
  );
}
