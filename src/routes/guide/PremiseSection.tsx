import { useEffect, useState } from 'react';
import { useActiveProject } from '@/lib/useActiveProject';
import { useAutosave } from '@/lib/useAutosave';
import { useProjectsStore } from '@/stores/useProjectsStore';
import { SaveStatusBadge } from './SaveStatusBadge';

export function PremiseSection() {
  const { project } = useActiveProject();
  const updateProject = useProjectsStore((s) => s.updateProject);

  const [premise, setPremise] = useState(project?.metadata.premise ?? '');
  const [synopsis, setSynopsis] = useState(project?.metadata.synopsis ?? '');

  useEffect(() => {
    setPremise(project?.metadata.premise ?? '');
    setSynopsis(project?.metadata.synopsis ?? '');
  }, [project?.id, project?.metadata.premise, project?.metadata.synopsis]);

  const { schedule, flush, status } = useAutosave<{ premise: string; synopsis: string }>(
    async (next) => {
      if (!project) return;
      await updateProject(project.id, {
        metadata: { ...project.metadata, premise: next.premise, synopsis: next.synopsis },
      });
    },
  );

  if (!project) return null;

  const onPremise = (v: string) => {
    setPremise(v);
    schedule({ premise: v, synopsis });
  };
  const onSynopsis = (v: string) => {
    setSynopsis(v);
    schedule({ premise, synopsis: v });
  };

  return (
    <div className="max-w-2xl">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl font-semibold text-neutral-900">Premissa</h2>
        <SaveStatusBadge status={status} />
      </header>

      <div className="space-y-5">
        <div>
          <label
            htmlFor="premise-input"
            className="mb-1 block text-xs font-medium text-neutral-700"
          >
            Pitch em uma linha
          </label>
          <input
            id="premise-input"
            type="text"
            value={premise}
            onChange={(e) => onPremise(e.target.value)}
            onBlur={() => void flush()}
            maxLength={240}
            placeholder="Ex: Uma detetive caça o irmão que ela mesma denunciou."
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="synopsis-input"
            className="mb-1 block text-xs font-medium text-neutral-700"
          >
            Sinopse longa
          </label>
          <textarea
            id="synopsis-input"
            value={synopsis}
            onChange={(e) => onSynopsis(e.target.value)}
            onBlur={() => void flush()}
            rows={14}
            placeholder="Desenvolva a história em alguns parágrafos…"
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm leading-relaxed focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
