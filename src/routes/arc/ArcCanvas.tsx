import { useEffect, useMemo, useRef, useState } from 'react';
import type { Arc, Character, OpenLoop, Scene } from '@/types';

type Props = {
  scenes: Scene[];
  arcs: Arc[];
  openLoops: OpenLoop[];
  characters: Character[];
  zoom: number;
  highlightedArcId: string | null;
  highlightedLoopId: string | null;
  showCharacterDensity: boolean;
  showOnlyOpenLoops: boolean;
  /** Scenes that are targets of an arc/loop via Scene.textAnchor — get an accent ring. */
  anchorTargetSceneIds?: Set<string>;
  onSelectScene: (sceneId: string) => void;
  onZoomDelta: (delta: number) => void;
};

const PADDING_X = 60;
const BOTTOM_PAD = 80;
const HEIGHT = 420;
const AXIS_Y = HEIGHT - BOTTOM_PAD;
const SCENE_RADIUS = 7;
const ARC_BASE_PEAK = 90;
const ARC_PEAK_STEP = 28;
const LOOP_BASE_Y = AXIS_Y + 30;
const LOOP_STEP = 14;

function arcPath(x1: number, x2: number, peak: number): string {
  const cy = AXIS_Y - peak;
  const c1x = x1 + (x2 - x1) * 0.25;
  const c2x = x1 + (x2 - x1) * 0.75;
  return `M ${x1} ${AXIS_Y} C ${c1x} ${cy}, ${c2x} ${cy}, ${x2} ${AXIS_Y}`;
}

export function ArcCanvas({
  scenes,
  arcs,
  openLoops,
  characters,
  zoom,
  highlightedArcId,
  highlightedLoopId,
  showCharacterDensity,
  showOnlyOpenLoops,
  anchorTargetSceneIds,
  onSelectScene,
  onZoomDelta,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const onZoomDeltaRef = useRef(onZoomDelta);
  const [containerWidth, setContainerWidth] = useState(0);
  const [hoverScene, setHoverScene] = useState<{ id: string; x: number; y: number } | null>(null);

  useEffect(() => {
    onZoomDeltaRef.current = onZoomDelta;
  }, [onZoomDelta]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setContainerWidth(e.contentRect.width);
    });
    ro.observe(el);
    setContainerWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // React 18 attaches `onWheel` as a passive root listener, so preventDefault
  // is a no-op there. Bind manually with { passive: false } so Ctrl/Meta+wheel
  // zooms the canvas instead of the whole page.
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    const handler = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      onZoomDeltaRef.current(e.deltaY < 0 ? 0.1 : -0.1);
    };
    node.addEventListener('wheel', handler, { passive: false });
    return () => node.removeEventListener('wheel', handler);
  }, []);

  const characterById = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters]);

  const baseWidth = Math.max(containerWidth, 400);
  const svgWidth = Math.max(baseWidth * zoom, 400);
  // Story 9.5 — mobile simplified mode: drop tooltips/labels and reduce density
  // when the viewport is too narrow to read them comfortably.
  const isCompact = containerWidth > 0 && containerWidth < 768;

  const positions = useMemo(() => {
    const map = new Map<string, number>();
    if (scenes.length === 0) return map;
    const usable = svgWidth - PADDING_X * 2;
    if (scenes.length === 1) {
      map.set(scenes[0].id, svgWidth / 2);
      return map;
    }
    const step = usable / (scenes.length - 1);
    scenes.forEach((s, i) => {
      map.set(s.id, PADDING_X + i * step);
    });
    return map;
  }, [scenes, svgWidth]);

  const visibleArcs = useMemo(() => arcs.filter((a) => a.startSceneId && a.endSceneId), [arcs]);

  const visibleLoops = useMemo(
    () => (showOnlyOpenLoops ? openLoops.filter((l) => !l.resolvedSceneId) : openLoops),
    [openLoops, showOnlyOpenLoops],
  );

  const anyHighlight = highlightedArcId !== null || highlightedLoopId !== null;

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-auto bg-neutral-50">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgWidth} ${HEIGHT}`}
        width={svgWidth}
        height={HEIGHT}
        preserveAspectRatio="xMidYMid meet"
        className="block"
        role="img"
        aria-label="Visualização de arcos narrativos"
      >
        <line
          x1={PADDING_X}
          y1={AXIS_Y}
          x2={svgWidth - PADDING_X}
          y2={AXIS_Y}
          stroke="#d4d4d4"
          strokeWidth={1.5}
        />

        {visibleArcs.map((arc, idx) => {
          const x1 = positions.get(arc.startSceneId!);
          const x2 = positions.get(arc.endSceneId!);
          if (x1 === undefined || x2 === undefined) return null;
          const [a, b] = x1 <= x2 ? [x1, x2] : [x2, x1];
          const peak = ARC_BASE_PEAK + (idx % 5) * ARC_PEAK_STEP;
          const dim = anyHighlight && highlightedArcId !== arc.id ? 0.18 : 1;
          const emphasized = highlightedArcId === arc.id;
          return (
            <g key={arc.id} style={{ opacity: dim }}>
              <path
                d={arcPath(a, b, peak)}
                fill="none"
                stroke={arc.color || '#737373'}
                strokeWidth={emphasized ? 3.5 : 2}
                strokeDasharray={arc.type === 'subplot' ? '6 4' : undefined}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {visibleLoops.map((loop, idx) => {
          const xi = positions.get(loop.introducedSceneId);
          if (xi === undefined) return null;
          const resolved = !!loop.resolvedSceneId;
          const xr = loop.resolvedSceneId ? positions.get(loop.resolvedSceneId) : undefined;
          const y = LOOP_BASE_Y + (idx % 3) * LOOP_STEP;
          const color = resolved ? '#10b981' : '#f59e0b';
          const dim = anyHighlight && highlightedLoopId !== loop.id ? 0.18 : 1;
          const emphasized = highlightedLoopId === loop.id;
          return (
            <g key={loop.id} style={{ opacity: dim }}>
              {xr !== undefined ? (
                <line
                  x1={xi}
                  y1={y}
                  x2={xr}
                  y2={y}
                  stroke={color}
                  strokeWidth={emphasized ? 2.5 : 1.5}
                  strokeDasharray="5 4"
                />
              ) : null}
              <g transform={`translate(${xi}, ${y})`}>
                <circle r={6} fill={color} />
                <text
                  textAnchor="middle"
                  dy={3.5}
                  fontSize={9}
                  fill="white"
                  fontWeight="bold"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  ?
                </text>
              </g>
              {xr !== undefined ? (
                <g transform={`translate(${xr}, ${y})`}>
                  <circle r={5} fill={color} />
                  <text
                    textAnchor="middle"
                    dy={3.2}
                    fontSize={8}
                    fill="white"
                    fontWeight="bold"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    ✓
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}

        {scenes.map((scene, idx) => {
          const x = positions.get(scene.id);
          if (x === undefined) return null;
          const present = showCharacterDensity
            ? scene.charactersPresent
                .map((id) => characterById.get(id))
                .filter((c): c is Character => !!c)
            : [];
          const isAnchorTarget = anchorTargetSceneIds?.has(scene.id) ?? false;
          return (
            <g key={scene.id}>
              {isAnchorTarget ? (
                <circle
                  cx={x}
                  cy={AXIS_Y}
                  r={SCENE_RADIUS + 4}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth={1.5}
                  strokeDasharray="2 2"
                  style={{ pointerEvents: 'none' }}
                />
              ) : null}
              {present.length > 0 ? (
                <g>
                  {present.slice(0, 6).map((c, i) => (
                    <circle
                      key={c.id}
                      cx={x}
                      cy={AXIS_Y - 18 - i * 7}
                      r={3.2}
                      fill={c.color || '#737373'}
                      stroke="white"
                      strokeWidth={1}
                    />
                  ))}
                  {present.length > 6 ? (
                    <text x={x + 8} y={AXIS_Y - 18 - 6 * 7 + 3} fontSize={9} fill="#525252">
                      +{present.length - 6}
                    </text>
                  ) : null}
                </g>
              ) : null}
              <circle
                cx={x}
                cy={AXIS_Y}
                r={SCENE_RADIUS}
                fill="white"
                stroke="#171717"
                strokeWidth={2}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Cena ${idx + 1}: ${scene.title || 'sem título'}`}
                onMouseEnter={() => setHoverScene({ id: scene.id, x, y: AXIS_Y })}
                onMouseLeave={() => setHoverScene((h) => (h?.id === scene.id ? null : h))}
                onClick={() => onSelectScene(scene.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectScene(scene.id);
                  }
                }}
              >
                <title>{scene.title || `Cena ${idx + 1}`}</title>
              </circle>
              {isCompact ? null : (
                <text
                  x={x}
                  y={AXIS_Y + 18}
                  textAnchor="middle"
                  fontSize={9}
                  fill="#a3a3a3"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                  {idx + 1}
                </text>
              )}
            </g>
          );
        })}

        {hoverScene && !isCompact
          ? (() => {
              const scene = scenes.find((s) => s.id === hoverScene.id);
              if (!scene) return null;
              const label = scene.title || '(sem título)';
              const charW = 6.5;
              const w = Math.min(Math.max(label.length * charW + 16, 60), 240);
              const h = 22;
              const tx = Math.max(8, Math.min(hoverScene.x - w / 2, svgWidth - w - 8));
              const ty = hoverScene.y - SCENE_RADIUS - h - 6;
              return (
                <g pointerEvents="none">
                  <rect x={tx} y={ty} width={w} height={h} rx={4} fill="#171717" />
                  <text
                    x={tx + w / 2}
                    y={ty + h / 2 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fill="white"
                  >
                    {label.length > 36 ? `${label.slice(0, 34)}…` : label}
                  </text>
                </g>
              );
            })()
          : null}
      </svg>
    </div>
  );
}
