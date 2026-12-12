import { useNavigate } from 'react-router-dom';
import type { Project } from '@/types';
import type { ProjectStats } from '@/lib/projectStats';
import { relativeTime } from '@/lib/relativeTime';
import { CardMenu } from './CardMenu';

type Props = {
  project: Project;
  stats?: ProjectStats;
  onRename: (p: Project) => void;
  onDuplicate: (p: Project) => void;
  onExport: (p: Project) => void;
  onDelete: (p: Project) => void;
};

export function ProjectCard({ project, stats, onRename, onDuplicate, onExport, onDelete }: Props) {
  const navigate = useNavigate();

  const open = () => navigate(`/p/${project.id}/guide`);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  const chapterCount = stats?.chapterCount ?? 0;
  const wordCount = stats?.wordCount ?? 0;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={onKey}
      className="group relative flex h-44 cursor-pointer flex-col justify-between rounded-lg border border-neutral-200 bg-white p-4 transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-neutral-900"
    >
      <div className="absolute right-2 top-2">
        <CardMenu
          ariaLabel={`Ações de ${project.title}`}
          items={[
            { label: 'Abrir', onClick: open },
            { label: 'Renomear', onClick: () => onRename(project) },
            { label: 'Duplicar', onClick: () => onDuplicate(project) },
            { label: 'Exportar', onClick: () => onExport(project) },
            { label: 'Deletar', onClick: () => onDelete(project), destructive: true },
          ]}
        />
      </div>

      <div className="pr-6">
        <h3 className="line-clamp-2 font-serif text-lg font-semibold text-neutral-900">
          {project.title}
        </h3>
        {project.metadata.genre ? (
          <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">
            {project.metadata.genre}
          </p>
        ) : null}
      </div>

      <div className="flex items-end justify-between text-xs text-neutral-600">
        <div className="space-x-3">
          <span>
            {chapterCount} {chapterCount === 1 ? 'capítulo' : 'capítulos'}
          </span>
          <span>{wordCount.toLocaleString('pt-BR')} palavras</span>
        </div>
        <span className="text-neutral-400">editado {relativeTime(project.updatedAt)}</span>
      </div>
    </article>
  );
}
