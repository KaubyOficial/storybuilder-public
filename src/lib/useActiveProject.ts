import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useProjectsStore } from '@/stores/useProjectsStore';
import type { Project } from '@/types';

export function useActiveProject(): {
  projectId: string | undefined;
  project: Project | undefined;
} {
  const { projectId } = useParams();
  const project = useProjectsStore(
    useMemo(
      () => (s: { projects: Project[] }) => s.projects.find((p) => p.id === projectId),
      [projectId],
    ),
  );
  return { projectId, project };
}
