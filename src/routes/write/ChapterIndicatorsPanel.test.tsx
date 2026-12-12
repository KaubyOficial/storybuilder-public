import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChapterIndicatorsPanel } from './ChapterIndicatorsPanel';
import { useArcsStore } from '@/stores/useArcsStore';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { useScenesStore } from '@/stores/useScenesStore';

const PROJECT = 'p1';
const CHAPTER = 'c1';
const OTHER_CHAPTER = 'c2';

const navigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

function setStores({
  arcs = [],
  loops = [],
  scenes = [],
}: {
  arcs?: ReturnType<typeof useArcsStore.getState>['byProject'][string];
  loops?: ReturnType<typeof useOpenLoopsStore.getState>['byProject'][string];
  scenes?: ReturnType<typeof useScenesStore.getState>['byProject'][string];
}) {
  useArcsStore.setState({ byProject: { [PROJECT]: arcs ?? [] }, loadingProject: null });
  useOpenLoopsStore.setState({ byProject: { [PROJECT]: loops ?? [] }, loadingProject: null });
  useScenesStore.setState({ byProject: { [PROJECT]: scenes ?? [] }, loadingProject: null });
}

function renderPanel(activeChapterId: string | undefined = CHAPTER) {
  return render(
    <MemoryRouter>
      <ChapterIndicatorsPanel projectId={PROJECT} activeChapterId={activeChapterId} />
    </MemoryRouter>,
  );
}

describe('ChapterIndicatorsPanel', () => {
  beforeEach(() => {
    navigate.mockReset();
    useArcsStore.setState({ byProject: {}, loadingProject: null });
    useOpenLoopsStore.setState({ byProject: {}, loadingProject: null });
    useScenesStore.setState({ byProject: {}, loadingProject: null });
  });

  it('renders the section header', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: /neste capítulo/i })).toBeInTheDocument();
  });

  it('shows empty state when there are no arcs or loops', () => {
    renderPanel();
    expect(screen.getByText(/sem arcos ou loops neste capítulo/i)).toBeInTheDocument();
  });

  it('renders one row per arc start/end and loop start/end and labels them', () => {
    setStores({
      arcs: [
        {
          id: 'a-start',
          projectId: PROJECT,
          type: 'main',
          name: 'Redemption',
          startSceneId: 's1',
          color: '#000',
          description: '',
        },
        {
          id: 'a-end',
          projectId: PROJECT,
          type: 'subplot',
          name: 'Side Arc',
          endSceneId: 's1',
          color: '#000',
          description: '',
        },
      ],
      loops: [
        {
          id: 'l-start',
          projectId: PROJECT,
          name: 'Fast Mystery',
          introducedSceneId: 's1',
          description: '',
        },
      ],
      scenes: [
        {
          id: 's1',
          projectId: PROJECT,
          chapterId: CHAPTER,
          order: 0,
          title: 's1',
          whatHappens: '',
          objective: '',
          context: '',
          charactersPresent: [],
          mcguffinLocations: [],
        },
      ],
    });

    renderPanel();

    expect(screen.getByRole('button', { name: /Redemption início/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Side Arc fim/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Fast Mystery introdução/ })).toBeInTheDocument();
  });

  it('navigates to /arc with tab=arcs on arc click', () => {
    setStores({
      arcs: [
        {
          id: 'a1',
          projectId: PROJECT,
          type: 'main',
          name: 'A',
          startSceneId: 's1',
          color: '#000',
          description: '',
        },
      ],
      scenes: [
        {
          id: 's1',
          projectId: PROJECT,
          chapterId: CHAPTER,
          order: 0,
          title: 's1',
          whatHappens: '',
          objective: '',
          context: '',
          charactersPresent: [],
          mcguffinLocations: [],
        },
      ],
    });

    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /A início/ }));
    expect(navigate).toHaveBeenCalledWith(`/p/${PROJECT}/arc?tab=arcs&focus=a1`);
  });

  it('navigates to /arc with tab=loops on loop click', () => {
    setStores({
      loops: [
        {
          id: 'l1',
          projectId: PROJECT,
          name: 'L',
          introducedSceneId: 's1',
          description: '',
        },
      ],
      scenes: [
        {
          id: 's1',
          projectId: PROJECT,
          chapterId: CHAPTER,
          order: 0,
          title: 's1',
          whatHappens: '',
          objective: '',
          context: '',
          charactersPresent: [],
          mcguffinLocations: [],
        },
      ],
    });

    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /L introdução/ }));
    expect(navigate).toHaveBeenCalledWith(`/p/${PROJECT}/arc?tab=loops&focus=l1`);
  });

  it('ignores arcs/loops from other chapters', () => {
    setStores({
      arcs: [
        {
          id: 'a-other',
          projectId: PROJECT,
          type: 'main',
          name: 'Other Chapter Arc',
          startSceneId: 's2',
          color: '#000',
          description: '',
        },
      ],
      scenes: [
        {
          id: 's2',
          projectId: PROJECT,
          chapterId: OTHER_CHAPTER,
          order: 0,
          title: 's2',
          whatHappens: '',
          objective: '',
          context: '',
          charactersPresent: [],
          mcguffinLocations: [],
        },
      ],
    });

    renderPanel();
    expect(screen.queryByText(/Other Chapter Arc/)).not.toBeInTheDocument();
    expect(screen.getByText(/sem arcos ou loops neste capítulo/i)).toBeInTheDocument();
  });

  it('shows empty state when no chapter is selected', () => {
    renderPanel(undefined);
    expect(screen.getByText(/sem arcos ou loops neste capítulo/i)).toBeInTheDocument();
  });
});
