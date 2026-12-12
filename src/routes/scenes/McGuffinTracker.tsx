import { useMemo, useState } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useScenesStore } from '@/stores/useScenesStore';
import { useMcGuffinsStore } from '@/stores/useMcGuffinsStore';
import { useAutosave } from '@/lib/useAutosave';
import { toast } from '@/stores/useToastStore';
import type { McGuffin, Scene } from '@/types';

const EMPTY_SCENES: Scene[] = [];
const EMPTY_MCS: McGuffin[] = [];

export function McGuffinTracker() {
  const { projectId } = useActiveProject();
  const scenesStored = useScenesStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const scenes = scenesStored ?? EMPTY_SCENES;
  const mcsStored = useMcGuffinsStore((s) => (projectId ? s.byProject[projectId] : undefined));
  const mcguffins = mcsStored ?? EMPTY_MCS;

  const sortedScenes = useMemo(() => [...scenes].sort((a, b) => a.order - b.order), [scenes]);

  if (!projectId) return null;

  if (mcguffins.length === 0) {
    return (
      <div className="rounded border border-dashed border-neutral-300 px-6 py-16 text-center text-sm text-neutral-500">
        Nenhum McGuffin ainda. Crie em <strong>Guia → McGuffins</strong> para ver o rastreamento.
      </div>
    );
  }

  if (sortedScenes.length === 0) {
    return (
      <div className="rounded border border-dashed border-neutral-300 px-6 py-16 text-center text-sm text-neutral-500">
        Nenhuma cena ainda. Adicione cenas para rastrear seus McGuffins ao longo da história.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-xs text-neutral-500">
        Onde está cada McGuffin em cada cena (na ordem da história). Edite inline; cenas em cinza
        ainda não têm localização registrada.
      </p>

      {mcguffins.map((m) => (
        <McGuffinRow key={m.id} mcguffin={m} scenes={sortedScenes} />
      ))}
    </div>
  );
}

function McGuffinRow({ mcguffin, scenes }: { mcguffin: McGuffin; scenes: Scene[] }) {
  return (
    <section className="rounded border border-neutral-200 bg-white">
      <header className="border-b border-neutral-200 px-3 py-2">
        <h3 className="text-sm font-semibold text-neutral-900">
          🗝️ {mcguffin.name || '(sem nome)'}
        </h3>
        {mcguffin.description ? (
          <p className="mt-0.5 text-xs text-neutral-500">{mcguffin.description}</p>
        ) : null}
      </header>
      <div className="overflow-x-auto">
        <div className="flex min-w-full gap-2 p-3">
          {scenes.map((s, idx) => (
            <TrackerCell key={s.id} mcguffinId={mcguffin.id} scene={s} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TrackerCell({
  mcguffinId,
  scene,
  index,
}: {
  mcguffinId: string;
  scene: Scene;
  index: number;
}) {
  const updateScene = useScenesStore((s) => s.updateScene);
  const existing = scene.mcguffinLocations.find((l) => l.mcguffinId === mcguffinId);
  const [value, setValue] = useState(existing?.location ?? '');

  const { schedule, flush, status } = useAutosave<string>(async (next) => {
    const others = scene.mcguffinLocations.filter((l) => l.mcguffinId !== mcguffinId);
    const trimmed = next.trim();
    const nextLocs = trimmed ? [...others, { mcguffinId, location: trimmed }] : others;
    try {
      await updateScene(scene.id, { mcguffinLocations: nextLocs });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar localização');
      throw err;
    }
  });

  const hasValue = value.trim().length > 0;

  return (
    <div
      className={`flex w-44 shrink-0 flex-col gap-1 rounded border p-2 ${
        hasValue ? 'border-neutral-300 bg-white' : 'border-dashed border-neutral-200 bg-neutral-50'
      }`}
    >
      <div className="flex items-center justify-between text-[10px] text-neutral-400">
        <span>#{index + 1}</span>
        {status === 'saving' ? <span>…</span> : null}
        {status === 'error' ? <span className="text-red-600">erro</span> : null}
      </div>
      <div className="truncate text-xs font-medium text-neutral-700" title={scene.title}>
        {scene.title || '(sem título)'}
      </div>
      <input
        id={`tracker-${scene.id}-${mcguffinId}`}
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          schedule(e.target.value);
        }}
        onBlur={() => void flush()}
        placeholder="Localização…"
        maxLength={120}
        className={`w-full rounded border px-2 py-1 text-xs focus:border-neutral-900 focus:outline-none ${
          hasValue
            ? 'border-neutral-300 bg-white'
            : 'border-transparent bg-transparent text-neutral-400 placeholder:text-neutral-300'
        }`}
      />
    </div>
  );
}
