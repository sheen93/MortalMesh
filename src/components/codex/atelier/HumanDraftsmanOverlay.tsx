'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  interpolateProgress,
  projectAtelierSkeleton,
  synthesizeHumanDraftsmanStrokes,
  type AtelierExtendedProjection,
} from '@/lib/atelier/humanHairlineEngine';
import type {
  AtelierDraftsmanFrame,
  AtelierExaggerationStyle,
  AtelierFocusLandmark,
  AtelierStageNumber,
  HairlineOccludedSolid,
  HumanDraftsmanStroke,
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
  studioTheme: StudioThemeId;
  scrubberProgress: number;
  ghostPrevStage: boolean;
  femaleComparison: boolean;
  exaggerationStyle: AtelierExaggerationStyle;
  flipHorizontal?: boolean;
  coachCallout?: {
    text: string;
    stageLabel: string;
    focusAnchor: string;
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
          return (
            <g key={face.id}>
              <polygon
                points={ptsAttr}
                fill={fillColor}
                fillOpacity={fillOpacity}
                stroke={face.strokeColor}
                strokeWidth={face.strokeWidth}
                strokeLinejoin="round"
              />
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
  studioTheme,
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

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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
      studioTheme,
      focusLandmark,
      femaleComparison,
      exaggerationStyle,
    });
  }, [
    projection,
    stage,
    studioTheme,
    focusLandmark,
    femaleComparison,
    exaggerationStyle,
  ]);

  const prevFrame = useMemo(() => {
    if (!projection || !ghostPrevStage || stage <= 1) return null;
    return synthesizeHumanDraftsmanStrokes({
      ext: projection,
      stage: (stage - 1) as AtelierStageNumber,
      studioTheme,
      focusLandmark,
      femaleComparison,
      exaggerationStyle,
    });
  }, [
    projection,
    ghostPrevStage,
    stage,
    studioTheme,
    focusLandmark,
    femaleComparison,
    exaggerationStyle,
  ]);

  if (!frame || viewportWidth < 32 || viewportHeight < 32) {
    return null;
  }

  // Compute safe non-occluding CAD callout box corner
  const anchor = frame.anchorScreenPt;
  const isCompact = viewportWidth < 520;
  const boxW = isCompact ? 198 : 236;
  const boxH = isCompact ? 62 : 66;
  let cardX = 14;
  let cardY = 58;
  let elbowX = cardX + boxW + 24;
  let elbowY = cardY + boxH * 0.5;
  if (anchor) {
    const placeLeft = anchor.x > viewportWidth * 0.48;
    cardX = placeLeft
      ? Math.max(12, anchor.x - boxW - (isCompact ? 34 : 74))
      : Math.min(viewportWidth - boxW - 12, anchor.x + (isCompact ? 34 : 74));
    cardY = Math.max(
      54,
      Math.min(viewportHeight - boxH - 96, anchor.y - boxH * 0.5)
    );
    const edgeX = placeLeft ? cardX + boxW : cardX;
    const edgeY = cardY + boxH * 0.5;
    elbowX = edgeX + (placeLeft ? 18 : -18);
    elbowY = edgeY;
  }

  const isLightTheme = studioTheme === 'light';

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
        {prevFrame && (
          <g style={{ opacity: 0.16 }}>
            {renderStrokeList(
              prevFrame.strokes,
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
          stage === 2 ? 0.24 : 0.62,
          'cur-solid'
        )}

        {renderStrokeList(
          frame.strokes,
          frame.palette,
          effectiveProgress,
          1,
          'cur-stroke'
        )}

        {coachCallout && anchor && viewportHeight >= 300 && (
          <g>
            <polyline
              points={`${anchor.x.toFixed(1)},${anchor.y.toFixed(1)} ${elbowX.toFixed(
                1
              )},${elbowY.toFixed(1)} ${(cardX > anchor.x ? cardX : cardX + boxW).toFixed(
                1
              )},${elbowY.toFixed(1)}`}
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
          className={`pointer-events-none absolute rounded-lg border px-2.5 py-2 backdrop-blur-md transition-all duration-150 ${
            isLightTheme
              ? 'border-black/15 bg-[#FAF9F5]/95 text-zinc-900 shadow-sm'
              : 'border-white/15 bg-[#121418]/90 text-zinc-100 shadow-lg'
          }`}
          style={{
            left: `${cardX}px`,
            top: `${cardY}px`,
            width: `${boxW}px`,
          }}
        >
          <div className="flex items-center justify-between gap-2 text-[9px] font-mono uppercase tracking-wider">
            <span
              style={{ color: frame.palette.amberAccentHex }}
              className="font-semibold"
            >
              {coachCallout.stageLabel}
            </span>
            <span className={isLightTheme ? 'text-zinc-500' : 'text-zinc-400'}>
              {coachCallout.focusAnchor}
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
