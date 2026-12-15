'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ATELIER_PAPER_PALETTES } from '@/lib/atelier/atelierPaperShaders';
import {
  interpolateProgress,
  projectAtelierSkeleton,
  synthesizeHumanDraftsmanStrokes,
  type AtelierExtendedProjection,
} from '@/lib/atelier/humanHairlineEngine';
import {
  ATELIER_STAGE_DISCIPLINE_LABELS,
  type AtelierDraftsmanFrame,
  type AtelierExaggerationStyle,
  type AtelierFocusLandmark,
  type AtelierPaperThemeId,
  type AtelierStageNumber,
  type HairlineOccludedSolid,
  type HumanDraftsmanStroke,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';
import type { PoseBridge } from '@/types/poseIO';

interface HumanDraftsmanOverlayProps {
  poseBridge: PoseBridge | null;
  viewportWidth: number;
  viewportHeight: number;
  viewportLeft?: number;
  viewportTop?: number;
  cameraRestSeq: number;
  revisionKey: string;
  stage: AtelierStageNumber;
  focusLandmark: AtelierFocusLandmark;
  paperTheme?: AtelierPaperThemeId;
  studioTheme?: StudioThemeId;
  scrubberProgress: number;
  ghostPrevStage: boolean;
  femaleComparison: boolean;
  exaggerationStyle: AtelierExaggerationStyle;
  flipHorizontal?: boolean;
  coachCallout?: {
    text: string;
    stageLabel: string;
    focusAnchor?: string;
  } | null;
}

function renderSolidGroup(
  solids: readonly HairlineOccludedSolid[],
  palette: AtelierDraftsmanFrame['palette'],
  progress: number,
  opacityMultiplier: number,
  fillOpacity: number,
  keyPrefix: string
) {
  return solids.map((solid) => {
    const t = interpolateProgress(progress, [solid.t0, solid.t1], [0, 1]);
    if (t <= 0.01) return null;
    const solidOpacity = t * opacityMultiplier;
    return (
      <g key={`${keyPrefix}-${solid.id}`} style={{ opacity: solidOpacity }}>
        {solid.faces.map((face) => {
          const ptsAttr = face.points
            .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
            .join(' ');
          const fillColor =
            face.tone === 'plate-top'
              ? palette.plateTopFill
              : face.tone === 'plate-side'
                ? palette.plateSideFill
                : palette.plateFill;
          const isCylinder = face.tone === 'cylinder' && face.points.length >= 4;
          return (
            <g key={face.id}>
              <polygon
                points={ptsAttr}
                fill={fillColor}
                fillOpacity={fillOpacity}
                stroke={isCylinder ? 'none' : face.strokeColor}
                strokeWidth={isCylinder ? 0 : face.strokeWidth}
                strokeLinejoin="round"
              />
              {isCylinder && (
                <>
                  <line
                    x1={face.points[0].x.toFixed(1)}
                    y1={face.points[0].y.toFixed(1)}
                    x2={face.points[3].x.toFixed(1)}
                    y2={face.points[3].y.toFixed(1)}
                    stroke={face.strokeColor}
                    strokeWidth={face.strokeWidth}
                    strokeLinecap="round"
                  />
                  <line
                    x1={face.points[1].x.toFixed(1)}
                    y1={face.points[1].y.toFixed(1)}
                    x2={face.points[2].x.toFixed(1)}
                    y2={face.points[2].y.toFixed(1)}
                    stroke={face.strokeColor}
                    strokeWidth={face.strokeWidth}
                    strokeLinecap="round"
                  />
                </>
              )}
              {face.ticks?.map((tk, idx) => (
                <line
                  key={`${face.id}-tk-${idx}`}
                  x1={tk.x1.toFixed(1)}
                  y1={tk.y1.toFixed(1)}
                  x2={tk.x2.toFixed(1)}
                  y2={tk.y2.toFixed(1)}
                  stroke={face.strokeColor}
                  strokeOpacity={0.28}
                  strokeWidth={0.85}
                />
              ))}
            </g>
          );
        })}
      </g>
    );
  });
}

function renderStrokeList(
  strokes: readonly HumanDraftsmanStroke[],
  palette: AtelierDraftsmanFrame['palette'],
  progress: number,
  opacityMultiplier: number,
  keyPrefix: string
) {
  return strokes.map((st) => {
    const t = interpolateProgress(progress, [st.t0, st.t1], [0, 1]);
    if (t <= 0.01) return null;

    if (st.kind === 'label' && st.text && st.textPos) {
      return (
        <g
          key={`${keyPrefix}-${st.id}`}
          transform={`translate(${st.textPos.x.toFixed(1)}, ${st.textPos.y.toFixed(1)})`}
          style={{ opacity: t * st.opacity * opacityMultiplier }}
        >
          <rect
            x={-2}
            y={-9}
            width={Math.max(28, st.text.length * 6.2 + 8)}
            height={13}
            rx={2}
            fill={palette.labelBg}
            stroke={st.color}
            strokeOpacity={0.35}
            strokeWidth={0.75}
          />
          <text
            x={2}
            y={0.5}
            fill={st.color}
            fontSize="8.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="600"
            letterSpacing="0.04em"
          >
            {st.text}
          </text>
        </g>
      );
    }

    if (st.isFilledRibbon) {
      return (
        <path
          key={`${keyPrefix}-${st.id}`}
          d={st.d}
          fill={st.color}
          fillOpacity={st.opacity * opacityMultiplier * Math.min(1, t * 1.15)}
          stroke="none"
        />
      );
    }

    const totalLen = Math.max(8, st.approxLength);
    const dashArray = st.dashed
      ? '4 4'
      : t < 0.995
        ? `${(totalLen * t).toFixed(1)} ${totalLen.toFixed(1)}`
        : undefined;

    return (
      <g
        key={`${keyPrefix}-${st.id}`}
        style={{ opacity: st.opacity * opacityMultiplier }}
      >
        <path
          d={st.d}
          fill="none"
          stroke={st.color}
          strokeWidth={st.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashArray}
        />
        {st.arrowHeadD && t > 0.85 && (
          <path
            d={st.arrowHeadD}
            fill={st.color}
            fillOpacity={interpolateProgress(t, [0.85, 1], [0, 1])}
          />
        )}
        {st.text && st.textPos && t > 0.55 && (
          <text
            x={st.textPos.x.toFixed(1)}
            y={st.textPos.y.toFixed(1)}
            fill={st.color}
            fillOpacity={interpolateProgress(t, [0.55, 0.9], [0, 1])}
            fontSize="9"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight="700"
            letterSpacing="0.06em"
          >
            {st.text}
          </text>
        )}
      </g>
    );
  });
}

export function HumanDraftsmanOverlay({
  poseBridge,
  viewportWidth,
  viewportHeight,
  viewportLeft = 0,
  viewportTop = 0,
  cameraRestSeq,
  revisionKey,
  stage,
  focusLandmark,
  paperTheme = 'warm-vellum',
  scrubberProgress,
  ghostPrevStage,
  femaleComparison,
  exaggerationStyle,
  flipHorizontal = false,
  coachCallout = null,
}: HumanDraftsmanOverlayProps) {
  const [projection, setProjection] =
    useState<AtelierExtendedProjection | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: viewportWidth < 520 ? 204 : 244,
    height: 66,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Measure actual coach card dimensions so clamping preserves 16px safe viewport margins
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 20) {
        setCardSize((prev) =>
          Math.abs(prev.width - rect.width) < 1 &&
          Math.abs(prev.height - rect.height) < 1
            ? prev
            : { width: Math.ceil(rect.width), height: Math.ceil(rect.height) }
        );
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [coachCallout?.text, stage, paperTheme, viewportWidth]);

  // Re-project purely on CPU whenever pose/camera/stage settles (0 idle WebGL draws)
  useEffect(() => {
    if (!poseBridge || viewportWidth < 32 || viewportHeight < 32) {
      setProjection(null);
      return;
    }

    let cancelled = false;
    const runProject = () => {
      if (cancelled) return;
      const next = projectAtelierSkeleton({
        poseBridge,
        viewportWidth,
        viewportHeight,
        flipHorizontal,
      });
      if (next) {
        setProjection(next);
      }
    };

    const raf1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(runProject);
    });
    const settleTimer = window.setTimeout(runProject, 190);
    const settleTimer2 = window.setTimeout(runProject, 480);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(settleTimer);
      window.clearTimeout(settleTimer2);
    };
  }, [
    poseBridge,
    viewportWidth,
    viewportHeight,
    cameraRestSeq,
    revisionKey,
    flipHorizontal,
  ]);

  const effectiveProgress = reducedMotion
    ? Math.max(0.99, scrubberProgress)
    : scrubberProgress;

  const frame = useMemo(() => {
    if (!projection) return null;
    return synthesizeHumanDraftsmanStrokes({
      ext: projection,
      stage,
      paperTheme,
      focusLandmark,
      femaleComparison,
      exaggerationStyle,
    });
  }, [
    projection,
    stage,
    paperTheme,
    focusLandmark,
    femaleComparison,
    exaggerationStyle,
  ]);

  const prevFrame = useMemo(() => {
    if (!projection || !ghostPrevStage || stage <= 1) return null;
    return synthesizeHumanDraftsmanStrokes({
      ext: projection,
      stage: (stage - 1) as AtelierStageNumber,
      paperTheme,
      focusLandmark,
      femaleComparison,
      exaggerationStyle,
    });
  }, [
    projection,
    ghostPrevStage,
    stage,
    paperTheme,
    focusLandmark,
    femaleComparison,
    exaggerationStyle,
  ]);

  if (!frame || viewportWidth < 32 || viewportHeight < 32) {
    return null;
  }

  const inkStrokes = frame.strokes.filter(
    (st) => st.pigment !== 'white-chalk'
  );
  const chalkStrokes = frame.strokes.filter(
    (st) => st.pigment === 'white-chalk'
  );
  const prevInkStrokes = prevFrame
    ? prevFrame.strokes.filter((st) => st.pigment !== 'white-chalk')
    : [];

  // Compute non-occluding CAD callout box corner avoiding figure silhouette, Stage 2 ruler & ViewCube
  const anchor = frame.anchorScreenPt;
  const isCompact = viewportWidth < 520;
  const targetBoxW = Math.min(
    isCompact ? 264 : 268,
    Math.max(160, viewportWidth - 32)
  );
  const measuredW = Math.min(cardSize.width, viewportWidth - 32);
  const measuredH = Math.max(52, cardSize.height);
  const bottomSafePx = isCompact ? 168 : 148;

  let cardX = 16;
  let cardY = 56;
  let leaderStartX = cardX + measuredW;
  let leaderStartY = cardY + measuredH * 0.5;
  let elbowX = leaderStartX + 18;
  let elbowY = leaderStartY;

  if (anchor && projection) {
    const skel = projection.skeleton;
    const crownScreenY = skel.crownScreenY;
    if (isCompact && crownScreenY - 48 >= measuredH + 22) {
      // Mobile above-crown sky zone keeps 100% of mannequin & 0-8 ruler unobstructed
      cardX = 16;
      cardY = Math.max(48, crownScreenY - measuredH - 22);
      leaderStartX = Math.min(
        cardX + measuredW - 18,
        Math.max(cardX + 18, anchor.x)
      );
      leaderStartY = cardY + measuredH;
      elbowX = leaderStartX;
      elbowY = Math.min(anchor.y, leaderStartY + 18);
    } else {
      const envMinX = skel.envelope?.bboxMinX ?? anchor.x - 80;
      const envMaxX = skel.envelope?.bboxMaxX ?? anchor.x + 80;
      const reservedLeftX = stage === 2 ? envMinX - 118 : envMinX;
      const leftAvail = reservedLeftX - 16;
      const rightAvail = viewportWidth - envMaxX - 16;

      let rawX: number;
      if (isCompact) {
        rawX = 16;
      } else if (
        leftAvail >= measuredW + 24 ||
        (leftAvail >= rightAvail && leftAvail >= 180)
      ) {
        rawX = reservedLeftX - measuredW - 24;
      } else if (rightAvail >= measuredW + 24) {
        rawX = envMaxX + 24;
      } else {
        const placeLeft = anchor.x > viewportWidth * 0.48;
        rawX = placeLeft ? anchor.x - measuredW - 56 : anchor.x + 56;
      }

      cardX = Math.max(16, Math.min(viewportWidth - measuredW - 16, rawX));
      const overlapsTopRightGizmo = cardX + measuredW > viewportWidth - 156;
      const minTopY = overlapsTopRightGizmo ? 162 : 54;
      cardY = Math.max(
        minTopY,
        Math.min(
          Math.max(minTopY, viewportHeight - bottomSafePx - measuredH - 16),
          anchor.y - measuredH * 0.5
        )
      );
      const cardMidX = cardX + measuredW * 0.5;
      const attachOnRight = cardMidX <= anchor.x;
      leaderStartX = attachOnRight ? cardX + measuredW : cardX;
      leaderStartY = cardY + measuredH * 0.5;
      elbowY = leaderStartY;
      elbowX = attachOnRight
        ? Math.min(anchor.x, leaderStartX + 18)
        : Math.max(anchor.x, leaderStartX - 18);
    }
  }

  const disciplineLabel = ATELIER_STAGE_DISCIPLINE_LABELS[stage];
  const paperSpec = ATELIER_PAPER_PALETTES[paperTheme];
  const cardSurfaceClass =
    paperSpec.id === 'warm-vellum'
      ? 'border-black/15 bg-[#FAF4E6]/95 text-zinc-900 shadow-sm'
      : paperSpec.id === 'toned-tan'
        ? 'border-black/20 bg-[#E9DBC1]/95 text-zinc-900 shadow-sm'
        : 'border-white/15 bg-[#16181D]/90 text-zinc-100 shadow-lg';

  return (
    <div
      className="pointer-events-none fixed z-[25] overflow-hidden"
      style={{
        left: `${viewportLeft}px`,
        top: `${viewportTop}px`,
        width: `${viewportWidth}px`,
        height: `${viewportHeight}px`,
      }}
      aria-hidden="true"
      data-testid="atelier-draftsman-overlay"
    >
      <svg
        width={viewportWidth}
        height={viewportHeight}
        viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
        className="block h-full w-full"
      >
        {prevInkStrokes.length > 0 && prevFrame && (
          <g
            style={{
              opacity: 0.16,
              mixBlendMode: frame.palette.useMultiplyBlend
                ? 'multiply'
                : 'normal',
            }}
          >
            {renderStrokeList(
              prevInkStrokes,
              prevFrame.palette,
              1,
              0.9,
              'prev-stroke'
            )}
          </g>
        )}

        {renderSolidGroup(
          frame.solids,
          frame.palette,
          effectiveProgress,
          1,
          stage === 2 ? 0.36 : 0.88,
          'cur-solid'
        )}

        <g
          style={{
            mixBlendMode: frame.palette.useMultiplyBlend
              ? 'multiply'
              : 'normal',
          }}
        >
          {renderStrokeList(
            inkStrokes,
            frame.palette,
            effectiveProgress,
            1,
            'cur-stroke-ink'
          )}
        </g>

        {chalkStrokes.length > 0 && (
          <g style={{ mixBlendMode: 'normal' }}>
            {renderStrokeList(
              chalkStrokes,
              frame.palette,
              effectiveProgress,
              1,
              'cur-stroke-chalk'
            )}
          </g>
        )}

        {coachCallout && anchor && viewportHeight >= 300 && (
          <g>
            <polyline
              points={`${anchor.x.toFixed(1)},${anchor.y.toFixed(1)} ${elbowX.toFixed(
                1
              )},${elbowY.toFixed(1)} ${leaderStartX.toFixed(1)},${leaderStartY.toFixed(1)}`}
              fill="none"
              stroke={frame.palette.amberAccentHex}
              strokeWidth="1.25"
              strokeOpacity="0.88"
            />
            <circle
              cx={anchor.x.toFixed(1)}
              cy={anchor.y.toFixed(1)}
              r="3.2"
              fill={frame.palette.amberAccentHex}
            />
            <circle
              cx={anchor.x.toFixed(1)}
              cy={anchor.y.toFixed(1)}
              r="7.5"
              fill="none"
              stroke={frame.palette.amberAccentHex}
              strokeWidth="1"
              strokeOpacity="0.55"
            />
          </g>
        )}
      </svg>

      {coachCallout && anchor && viewportHeight >= 300 && (
        <div
          ref={cardRef}
          data-testid="atelier-coach-card"
          className={`pointer-events-none absolute rounded-lg border px-2.5 py-2 backdrop-blur-md transition-all duration-150 ${cardSurfaceClass}`}
          style={{
            left: `${cardX}px`,
            top: `${cardY}px`,
            width: `${targetBoxW}px`,
          }}
        >
          <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider">
            <span
              style={{ color: frame.palette.amberAccentHex }}
              className="shrink-0 font-semibold"
            >
              {coachCallout.stageLabel}
            </span>
            <span
              data-testid="atelier-coach-discipline"
              className={`truncate ${
                paperSpec.isLightPaper ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              {disciplineLabel}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-medium leading-snug">
            {coachCallout.text}
          </p>
        </div>
      )}
    </div>
  );
}
