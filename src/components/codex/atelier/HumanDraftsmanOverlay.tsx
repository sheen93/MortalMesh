'use client';

import { useEffect, useMemo, useState } from 'react';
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

function renderInkLines(
  strokes: readonly HumanDraftsmanStroke[],
  progress: number,
  opacityMultiplier: number,
  keyPrefix: string
) {
  return strokes.map((st) => {
    const t = interpolateProgress(progress, [st.t0, st.t1], [0, 1]);
    if (t <= 0.01) return null;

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
      </g>
    );
  });
}

function renderPinRings(
  strokes: readonly HumanDraftsmanStroke[],
  palette: AtelierDraftsmanFrame['palette'],
  progress: number,
  opacityMultiplier: number,
  keyPrefix: string
) {
  return strokes.map((st) => {
    if (!st.pinPt) return null;
    const t = interpolateProgress(progress, [st.t0, st.t1], [0, 1]);
    if (t <= 0.01) return null;
    const pinOpacity =
      st.opacity * opacityMultiplier * (st.kind === 'tick' ? Math.min(1, t * 1.35) : t > 0.2 ? 1 : t / 0.2);
    return (
      <circle
        key={`${keyPrefix}-pin-${st.id}`}
        cx={st.pinPt.x.toFixed(1)}
        cy={st.pinPt.y.toFixed(1)}
        r={(st.pinPt.r ?? 2.5).toFixed(1)}
        fill={st.pinPt.fill ?? palette.labelBg}
        stroke={st.color}
        strokeWidth={Math.max(0.85, st.strokeWidth).toFixed(2)}
        style={{ opacity: pinOpacity }}
      />
    );
  });
}

function renderLabels(
  strokes: readonly HumanDraftsmanStroke[],
  palette: AtelierDraftsmanFrame['palette'],
  progress: number,
  opacityMultiplier: number,
  keyPrefix: string
) {
  return strokes.map((st) => {
    if (!st.text || !st.textPos) return null;
    const t = interpolateProgress(progress, [st.t0, st.t1], [0, 1]);
    if (t <= 0.01) return null;

    if (st.kind === 'arrow') {
      if (t <= 0.55) return null;
      return (
        <text
          key={`${keyPrefix}-lbl-${st.id}`}
          x={st.textPos.x.toFixed(1)}
          y={st.textPos.y.toFixed(1)}
          textAnchor={st.textAnchor ?? 'start'}
          fill={st.color}
          fillOpacity={
            st.opacity *
            opacityMultiplier *
            interpolateProgress(t, [0.55, 0.9], [0, 1])
          }
          stroke={palette.labelBg}
          strokeWidth="3.2"
          strokeLinejoin="round"
          paintOrder="stroke"
          fontSize={st.fontSize ?? 8}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontWeight="700"
          letterSpacing="0.06em"
        >
          {st.text}
        </text>
      );
    }

    const anchor = st.textAnchor ?? 'start';
    const fontSize = st.fontSize ?? 8.5;
    const ruleW = Math.min(118, Math.max(24, st.text.length * fontSize * 0.58));
    const ruleX1 =
      anchor === 'end'
        ? st.textPos.x - ruleW
        : anchor === 'middle'
          ? st.textPos.x - ruleW * 0.5
          : st.textPos.x;
    const ruleX2 = ruleX1 + ruleW;
    const ruleY = st.textPos.y + 3;
    return (
      <g
        key={`${keyPrefix}-lbl-${st.id}`}
        style={{ opacity: t * st.opacity * opacityMultiplier }}
      >
        <text
          x={st.textPos.x.toFixed(1)}
          y={st.textPos.y.toFixed(1)}
          textAnchor={anchor}
          fill={st.color}
          stroke={palette.labelBg}
          strokeWidth="3.5"
          strokeLinejoin="round"
          paintOrder="stroke"
          fontSize={fontSize}
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontWeight="600"
          letterSpacing="0.06em"
        >
          {st.text}
        </text>
        {anchor !== 'middle' && (
          <line
            x1={ruleX1.toFixed(1)}
            y1={ruleY.toFixed(1)}
            x2={ruleX2.toFixed(1)}
            y2={ruleY.toFixed(1)}
            stroke={st.color}
            strokeOpacity={0.32}
            strokeWidth="0.75"
          />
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

  const multiplyLines = frame.strokes.filter(
    (st) =>
      st.pigment !== 'white-chalk' && st.kind !== 'label' && st.kind !== 'tick'
  );
  const pinRingStrokes = frame.strokes.filter((st) => Boolean(st.pinPt));
  const crosshairStrokes = frame.strokes.filter(
    (st) => st.kind === 'tick' && !st.pinPt
  );
  const labelStrokes = frame.strokes.filter(
    (st) =>
      (st.kind === 'label' || st.kind === 'arrow') &&
      Boolean(st.text && st.textPos)
  );
  const chalkStrokes = frame.strokes.filter(
    (st) => st.pigment === 'white-chalk'
  );
  const prevMultiplyLines = prevFrame
    ? prevFrame.strokes.filter(
        (st) =>
          st.pigment !== 'white-chalk' &&
          st.kind !== 'label' &&
          st.kind !== 'tick'
      )
    : [];

  // Anchor Coach Card cleanly at top-left below header so figure, 0..8 ruler, ViewCube & margins stay 100% clear
  const anchor = frame.anchorScreenPt;
  const isCompact = viewportWidth < 520;
  const targetBoxW = Math.min(
    isCompact ? 236 : 264,
    Math.max(160, viewportWidth - 24)
  );
  const cardX = isCompact ? 12 : 16;
  const cardY = isCompact ? 48 : 52;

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
        {prevMultiplyLines.length > 0 && prevFrame && (
          <g
            style={{
              opacity: 0.16,
              mixBlendMode: frame.palette.useMultiplyBlend
                ? 'multiply'
                : 'normal',
            }}
          >
            {renderInkLines(prevMultiplyLines, 1, 0.9, 'prev-stroke')}
          </g>
        )}

        <g
          style={{
            mixBlendMode: frame.palette.useMultiplyBlend
              ? 'multiply'
              : 'normal',
          }}
        >
          {renderInkLines(
            multiplyLines,
            effectiveProgress,
            1,
            'cur-stroke-ink'
          )}
        </g>

        <g style={{ mixBlendMode: 'normal' }}>
          {renderPinRings(
            pinRingStrokes,
            frame.palette,
            effectiveProgress,
            1,
            'cur-pin'
          )}
          {crosshairStrokes.length > 0 &&
            renderInkLines(
              crosshairStrokes,
              effectiveProgress,
              1,
              'cur-cross'
            )}
          {chalkStrokes.length > 0 &&
            renderInkLines(
              chalkStrokes,
              effectiveProgress,
              1,
              'cur-stroke-chalk'
            )}
          {renderLabels(
            labelStrokes,
            frame.palette,
            effectiveProgress,
            1,
            'cur-lbl'
          )}
        </g>
      </svg>

      {coachCallout && anchor && viewportHeight >= 300 && (
        <div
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
