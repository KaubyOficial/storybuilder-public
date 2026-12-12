import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArcsStore } from '@/stores/useArcsStore';
import { useOpenLoopsStore } from '@/stores/useOpenLoopsStore';
import { useScenesStore } from '@/stores/useScenesStore';
import { getChapterIndicators } from '@/lib/chapterIndicators';
import type { Arc, OpenLoop, Scene } from '@/types';

const EMPTY_ARCS: Arc[] = [];
const EMPTY_LOOPS: OpenLoop[] = [];
const EMPTY_SCENES: Scene[] = [];

type Props = {
  projectId: string;
  activeChapterId?: string;
};

export function ChapterIndicatorsPanel({ projectId, activeChapterId }: Props) {
  const navigate = useNavigate();
  const arcsStored = useArcsStore((s) => s.byProject[projectId]);
  const loopsStored = useOpenLoopsStore((s) => s.byProject[projectId]);
  const scenesStored = useScenesStore((s) => s.byProject[projectId]);
  const arcs = arcsStored ?? EMPTY_ARCS;
  const loops = loopsStored ?? EMPTY_LOOPS;
  const scenes = scenesStored ?? EMPTY_SCENES;

  const indicators = useMemo(
    () => getChapterIndicators(activeChapterId, arcs, loops, scenes),
    [activeChapterId, arcs, loops, scenes],
  );

  const isEmpty =
    indicators.arcsStarting.length === 0 &&
    indicators.arcsEnding.length === 0 &&
    indicators.loopsStarting.length === 0 &&
    indicators.loopsEnding.length === 0;

  const goToArc = (focusId: string) => {
    navigate(`/p/${projectId}/arc?tab=arcs&focus=${focusId}`);
  };
  const goToLoop = (focusId: string) => {
    navigate(`/p/${projectId}/arc?tab=loops&focus=${focusId}`);
  };

  return (
    <div className="border-b border-neutral-200 px-3 py-2">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
        Neste capítulo
      </h2>
      {isEmpty ? (
        <p className="text-[11px] text-neutral-400">Sem arcos ou loops neste capítulo.</p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {indicators.arcsStarting.map((a) => (
            <li key={`as-${a.id}`}>
              <IndicatorRow
                icon="🌀"
                arrow="↗"
                label={a.name}
                meta="início"
                onClick={() => goToArc(a.id)}
              />
            </li>
          ))}
          {indicators.arcsEnding.map((a) => (
            <li key={`ae-${a.id}`}>
              <IndicatorRow
                icon="🌀"
                arrow="↘"
                label={a.name}
                meta="fim"
                onClick={() => goToArc(a.id)}
              />
            </li>
          ))}
          {indicators.loopsStarting.map((l) => (
            <li key={`ls-${l.id}`}>
              <IndicatorRow
                icon="🗝️"
                arrow="↗"
                label={l.name}
                meta="introdução"
                onClick={() => goToLoop(l.id)}
              />
            </li>
          ))}
          {indicators.loopsEnding.map((l) => (
            <li key={`le-${l.id}`}>
              <IndicatorRow
                icon="🗝️"
                arrow="↘"
                label={l.name}
                meta="resolução"
                onClick={() => goToLoop(l.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function IndicatorRow({
  icon,
  arrow,
  label,
  meta,
  onClick,
}: {
  icon: string;
  arrow: '↗' | '↘';
  label: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${label} — ${meta}`}
      className="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] text-neutral-700 hover:bg-neutral-50"
    >
      <span
        aria-hidden
        className="inline-flex shrink-0 items-center rounded-full bg-neutral-100 px-1.5 text-[10px]"
      >
        {icon}
        {arrow}
      </span>
      <span className="flex-1 truncate">{label}</span>
      <span className="shrink-0 text-[10px] text-neutral-400">{meta}</span>
    </button>
  );
}
