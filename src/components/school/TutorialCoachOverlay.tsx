'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { RotateCcwIcon, XIcon } from '@/components/StudioPrimitives';
import {
  TUTORIAL_DRILLS,
  type TutorialDrillId,
  type TutorialDrillSpec,
  type TutorialGestureHint,
  type TutorialMicroStep,
  type TutorialTelemetry,
} from '@/data/appTutorialCurriculum';
import type { StudioThemeId } from '@/types/anatomy';
import type { PadStrokeTelemetry, WorkspaceTier } from '@/types/pad';
import type { PadBridge } from '@/types/padBridge';

const EMPTY_PAD_TELEMETRY: PadStrokeTelemetry = {
  totalStrokes: 0,
  countsByLayer: { construction: 0, ink: 0, value: 0 },
  straightLineCount: 0,
  curvedStrokeCount: 0,
  activeLayersDrawn: [],
  boundingBox: null,
  recentPoints: [],
  hasDrawn: false,
};

export interface BoneViewportProjection {
  x: number;
  y: number;
  visible: boolean;
  inBounds: boolean;
}

interface TargetBox {
  left: number;
  top: number;
  width: number;
  height: number;
  kind: 'rect' | 'circle' | 'canvas';
  offscreenBone?: boolean;
}

interface TutorialCoachOverlayProps {
  drill: TutorialDrillSpec;
  studioTheme: StudioThemeId;
  completedDrillIds: readonly TutorialDrillId[];
  workspaceTier: WorkspaceTier;
  isCompact: boolean;
  padHeaderHeightPx: number;
  padBridge: PadBridge | null;
  telemetryBase: Omit<TutorialTelemetry, 'padTelemetry' | 'domPresence'>;
  cameraRestSeq: number;
  poseCommitVersion: number;
  sceneLoadId: number;
  bridgeReadyVersion: number;
  viewportWidth: number;
  viewportHeight: number;
  projectBoneToViewport: (boneName: string) => BoneViewportProjection | null;
  onCenterBoneView: (boneName: string) => void;
  onNextDrill: () => void;
  onExitTutorial: () => void;
  onDrillCompleted: () => void;
  onOpenTutorialMenu: () => void;
}

function overlapsArea(
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number }
): number {
  const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return xOverlap * yOverlap;
}

function getStepSelectors(step: TutorialMicroStep): string[] {
  const selectors: string[] = [];
  if (step.targetSelector) selectors.push(step.targetSelector);
  if (step.autoSkipIfSelectorPresent) selectors.push(step.autoSkipIfSelectorPresent);
  if (step.satisfyWhenSelectorPresent) selectors.push(step.satisfyWhenSelectorPresent);
  if (step.id === '01.C') selectors.push('[data-tour="gesture-peace"]');
  return selectors;
}

function readDomPresenceMap(step: TutorialMicroStep): Record<string, boolean> {
  if (typeof document === 'undefined') return {};
  const map: Record<string, boolean> = {};
  for (const sel of getStepSelectors(step)) {
    const el = document.querySelector(sel);
    if (!el) {
      map[sel] = false;
      continue;
    }
    const r = el.getBoundingClientRect();
    map[sel] = r.width > 0 && r.height > 0;
  }
  return map;
}

function computeGestureAnchorPoint(
  box: TargetBox,
  vw: number,
  vh: number
): { x: number; y: number } {
  if (box.kind === 'canvas') {
    return {
      x: Math.round(box.left + box.width * 0.5),
      y: Math.round(box.top + box.height * 0.5),
    };
  }
  const cx = box.left + box.width * 0.5;
  const cy = box.top + box.height * 0.5;
  if (box.kind === 'circle') {
    return { x: Math.round(cx), y: Math.round(cy) };
  }
  const preferRight = cx + box.width * 0.5 + 34 < vw - 16;
  const gx = preferRight ? box.left + box.width + 18 : box.left - 18;
  const gy = Math.max(24, Math.min(vh - 24, cy));
  return { x: Math.round(gx), y: Math.round(gy) };
}

function GestureGhostSvg({
  hint,
  x,
  y,
  accentColor,
}: {
  hint: TutorialGestureHint;
  x: number;
  y: number;
  accentColor: string;
}) {
  if (hint === 'tap') {
    return (
      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
        <circle
          cx="0"
          cy="0"
          r="6"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.25"
          className="tutorial-tap-ring"
        />
        <circle cx="0" cy="0" r="2.5" fill={accentColor} />
      </g>
    );
  }

  if (hint === 'drag-arc') {
    return (
      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
        <path
          d="M -22 -14 A 26 26 0 0 1 22 -14"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.35"
          strokeDasharray="3 3"
        />
        <path
          d="M 18 -17 L 24 -13 L 18 -9"
          fill="none"
          stroke={accentColor}
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="-16"
          cy="-18"
          r="3"
          fill={accentColor}
          className="tutorial-ik-pull"
        />
      </g>
    );
  }

  if (hint === 'drag-ik') {
    return (
      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
        <g className="tutorial-ik-pull">
          <path
            d="M 0 0 L 22 -14"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.35"
            strokeDasharray="3 2.5"
          />
          <path
            d="M 16 -16 L 23 -15 L 20 -8"
            fill="none"
            stroke={accentColor}
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="0" r="3" fill={accentColor} />
        </g>
      </g>
    );
  }

  if (hint === 'drag-slider') {
    return (
      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
        <line
          x1="-16"
          y1="0"
          x2="16"
          y2="0"
          stroke={accentColor}
          strokeWidth="1.1"
          strokeOpacity="0.55"
        />
        <g className="tutorial-slider-glide">
          <circle cx="0" cy="0" r="3.5" fill={accentColor} />
        </g>
      </g>
    );
  }

  // 'draw-stroke' S-curve construction flow over Pad
  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      <path
        d="M -26 22 C -14 -8, 12 -22, 26 -10 C 16 6, 8 18, 22 26"
        fill="none"
        stroke={accentColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        className="tutorial-stroke-flow"
      />
      <circle cx="-26" cy="22" r="2.2" fill={accentColor} />
    </g>
  );
}

export function TutorialCoachOverlay({
  drill,
  studioTheme,
  completedDrillIds,
  workspaceTier,
  isCompact,
  padHeaderHeightPx,
  padBridge,
  telemetryBase,
  cameraRestSeq,
  poseCommitVersion,
  sceneLoadId,
  bridgeReadyVersion,
  viewportWidth,
  viewportHeight,
  projectBoneToViewport,
  onCenterBoneView,
  onNextDrill,
  onExitTutorial,
  onDrillCompleted,
  onOpenTutorialMenu,
}: TutorialCoachOverlayProps) {
  const maskId = useId().replace(/:/g, '');
  const [substepIndex, setSubstepIndex] = useState(0);
  const [lockedInFlash, setLockedInFlash] = useState(false);
  const [moduleComplete, setModuleComplete] = useState(false);
  const [padTelemetry, setPadTelemetry] = useState<PadStrokeTelemetry>(
    EMPTY_PAD_TELEMETRY
  );
  const [domPresence, setDomPresence] = useState<Record<string, boolean>>({});
  const [targetBox, setTargetBox] = useState<TargetBox | null>(null);
  const [pillRect, setPillRect] = useState<{
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null>(null);

  const pillRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reportedModuleRef = useRef<string | null>(null);
  const entryAutoSkipDoneForRef = useRef<string | null>(null);

  // Reset state cleanly when switching modules
  useEffect(() => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    entryAutoSkipDoneForRef.current = null;
    setSubstepIndex(0);
    setLockedInFlash(false);
    setModuleComplete(false);
    reportedModuleRef.current = null;
  }, [drill.id]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    };
  }, []);

  // Subscribe to Pad strokes
  useEffect(() => {
    if (!padBridge) {
      setPadTelemetry(EMPTY_PAD_TELEMETRY);
      return;
    }
    return padBridge.subscribeTelemetry((snap) => {
      setPadTelemetry(snap);
    });
  }, [padBridge, drill.id]);

  const currentStep =
    drill.substeps[Math.min(substepIndex, drill.substeps.length - 1)];

  // Lightweight MutationObserver for DOM-based substeps/auto-skips
  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const syncPresence = () => {
      setDomPresence(readDomPresenceMap(currentStep));
    };
    syncPresence();

    const observer = new MutationObserver(() => {
      if (timerId) return;
      timerId = setTimeout(() => {
        timerId = null;
        syncPresence();
      }, 36);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-tour', 'data-testid', 'style', 'class'],
    });

    return () => {
      observer.disconnect();
      if (timerId) clearTimeout(timerId);
    };
  }, [currentStep, drill.id, substepIndex, workspaceTier]);

  const telemetry = useMemo<TutorialTelemetry>(
    () => ({
      ...telemetryBase,
      padTelemetry,
      domPresence,
    }),
    [telemetryBase, padTelemetry, domPresence]
  );

  // Evaluate auto-skip ONCE upon entering a substep (never double-advance when current step completes)
  useEffect(() => {
    if (moduleComplete || lockedInFlash) return;
    const stepKey = `${drill.id}:${currentStep.id}`;
    if (entryAutoSkipDoneForRef.current === stepKey) return;
    entryAutoSkipDoneForRef.current = stepKey;

    if (substepIndex >= drill.substeps.length - 1) return;

    const skipBySelector = Boolean(
      currentStep.autoSkipIfSelectorPresent &&
        typeof document !== 'undefined' &&
        (() => {
          const el = document.querySelector(currentStep.autoSkipIfSelectorPresent!);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        })()
    );
    const skipByPredicate = Boolean(currentStep.autoSkip?.(telemetry));

    if (skipBySelector || skipByPredicate) {
      setSubstepIndex(substepIndex + 1);
    }
  }, [
    currentStep,
    drill.id,
    drill.substeps.length,
    lockedInFlash,
    moduleComplete,
    substepIndex,
    telemetry,
  ]);

  // Evaluate completion of active micro-step
  useEffect(() => {
    if (moduleComplete || lockedInFlash) return;
    if (currentStep.isFinalInfoStep) return;

    const satisfiedBySelector = Boolean(
      currentStep.satisfyWhenSelectorPresent &&
        domPresence[currentStep.satisfyWhenSelectorPresent]
    );
    const satisfiedByPredicate = currentStep.isSatisfied(telemetry);

    if (!satisfiedBySelector && !satisfiedByPredicate) return;

    const targetNextIndex = substepIndex + 1;
    setLockedInFlash(true);
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);

    advanceTimerRef.current = setTimeout(() => {
      advanceTimerRef.current = null;
      setLockedInFlash(false);
      if (targetNextIndex < drill.substeps.length) {
        setSubstepIndex(targetNextIndex);
      } else {
        setModuleComplete(true);
        if (reportedModuleRef.current !== drill.id) {
          reportedModuleRef.current = drill.id;
          onDrillCompleted();
        }
      }
    }, 260);
  }, [
    currentStep,
    domPresence,
    drill.id,
    drill.substeps.length,
    lockedInFlash,
    moduleComplete,
    onDrillCompleted,
    substepIndex,
    telemetry,
  ]);

  // Measure target rect strictly on discrete events (ZERO idle WebGL draw calls)
  const measureTarget = useCallback(() => {
    if (pillRef.current) {
      const pr = pillRef.current.getBoundingClientRect();
      setPillRect({
        left: pr.left,
        top: pr.top,
        right: pr.right,
        bottom: pr.bottom,
      });
    }

    if (currentStep.targetKind === 'bone-3d' && currentStep.boneName) {
      const proj = projectBoneToViewport(currentStep.boneName);
      if (!proj) {
        setTargetBox(null);
        return;
      }
      const r = 30;
      const clampedX = Math.max(36, Math.min(viewportWidth - 36, proj.x));
      const clampedY = Math.max(64, Math.min(viewportHeight - 84, proj.y));
      setTargetBox({
        left: clampedX - r,
        top: clampedY - r,
        width: r * 2,
        height: r * 2,
        kind: 'circle',
        offscreenBone: !proj.visible || !proj.inBounds,
      });
      return;
    }

    if (currentStep.targetSelector) {
      const el = document.querySelector(currentStep.targetSelector);
      if (!el) {
        setTargetBox(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        setTargetBox(null);
        return;
      }
      if (currentStep.targetKind === 'canvas-gesture') {
        const padW = Math.min(rect.width - 28, Math.max(120, rect.width * 0.62));
        const padH = Math.min(rect.height - 28, Math.max(120, rect.height * 0.56));
        setTargetBox({
          left: rect.left + (rect.width - padW) * 0.5,
          top: rect.top + (rect.height - padH) * 0.5,
          width: padW,
          height: padH,
          kind: 'canvas',
        });
        return;
      }

      const margin = 6;
      setTargetBox({
        left: Math.max(4, rect.left - margin),
        top: Math.max(4, rect.top - margin),
        width: rect.width + margin * 2,
        height: rect.height + margin * 2,
        kind: 'rect',
      });
      return;
    }

    setTargetBox(null);
  }, [
    currentStep.boneName,
    currentStep.targetKind,
    currentStep.targetSelector,
    projectBoneToViewport,
    viewportHeight,
    viewportWidth,
  ]);

  useEffect(() => {
    if (
      currentStep.targetKind === 'dom' &&
      currentStep.targetSelector
    ) {
      const el = document.querySelector(currentStep.targetSelector);
      if (el) {
        try {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        } catch {
          // Ignore scroll errors on detached elements
        }
      }
    }

    measureTarget();
    const rafId = requestAnimationFrame(measureTarget);
    const t1 = setTimeout(measureTarget, 180);
    const t2 = setTimeout(measureTarget, 420);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && currentStep.targetSelector) {
      const el = document.querySelector(currentStep.targetSelector);
      if (el) {
        ro = new ResizeObserver(measureTarget);
        ro.observe(el);
      }
    }

    const onScrollOrResize = () => measureTarget();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      ro?.disconnect();
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [
    bridgeReadyVersion,
    cameraRestSeq,
    currentStep.boneName,
    currentStep.id,
    currentStep.targetKind,
    currentStep.targetSelector,
    domPresence,
    measureTarget,
    poseCommitVersion,
    sceneLoadId,
    telemetryBase.activeRightRailTab,
    telemetryBase.isSidebarOpen,
    telemetryBase.selectedBoneName,
    telemetryBase.selectedIKHandle,
    workspaceTier,
  ]);

  // Theme tokens: strictly Dieter Rams / CAD Atelier
  const isLight = studioTheme === 'light';
  const accentHex = isLight ? '#B45309' : '#E5A93C';
  const surfaceBg = isLight ? '#F4F4F2' : '#111214';
  const textPrimary = isLight ? '#18181B' : '#F4F4F2';
  const textMuted = isLight ? '#52525B' : '#A1A1AA';
  const borderClass = isLight ? 'border-black/15' : 'border-white/15';
  const scrimFill = isLight ? 'rgba(17, 18, 20, 0.20)' : 'rgba(10, 11, 14, 0.38)';

  const completedSet = useMemo(() => new Set(completedDrillIds), [completedDrillIds]);
  const cardWidth = isCompact
    ? Math.min(268, Math.max(210, viewportWidth - 24))
    : Math.min(300, Math.max(240, viewportWidth - 32));
  const cardEstHeight = currentStep.targetKind === 'bone-3d' && targetBox?.offscreenBone ? 132 : 104;

  // Smart 4-quadrant auto-placement avoiding target, pill, popover, and figure center band
  const cardLayout = useMemo(() => {
    const safeTop = workspaceTier === 'pad' ? padHeaderHeightPx + 12 : 94;
    const safeBottom = viewportHeight - 78;
    const margin = 12;

    const obstacles: Array<{
      rect: { left: number; top: number; right: number; bottom: number };
      weight: number;
    }> = [];

    if (targetBox) {
      obstacles.push({
        rect: {
          left: targetBox.left - 14,
          top: targetBox.top - 14,
          right: targetBox.left + targetBox.width + 14,
          bottom: targetBox.top + targetBox.height + 14,
        },
        weight: 100,
      });
    }
    if (pillRect) {
      obstacles.push({
        rect: {
          left: pillRect.left - 8,
          top: pillRect.top - 8,
          right: pillRect.right + 8,
          bottom: pillRect.bottom + 8,
        },
        weight: 60,
      });
    }
    if (typeof document !== 'undefined') {
      const pop = document.querySelector('[data-testid="joint-control-popover"]');
      if (pop) {
        const r = pop.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          obstacles.push({
            rect: {
              left: r.left - 8,
              top: r.top - 8,
              right: r.right + 8,
              bottom: r.bottom + 8,
            },
            weight: 85,
          });
        }
      }
    }
    if (workspaceTier === 'studio') {
      const bandHalf = viewportWidth >= 900 ? 0.085 : 0.14;
      obstacles.push({
        rect: {
          left: viewportWidth * (0.5 - bandHalf),
          top: viewportHeight * 0.14,
          right: viewportWidth * (0.5 + bandHalf),
          bottom: viewportHeight * 0.56,
        },
        weight: 18,
      });
    }

    const clampCard = (x: number, y: number) => ({
      left: Math.round(Math.max(margin, Math.min(viewportWidth - cardWidth - margin, x))),
      top: Math.round(Math.max(safeTop, Math.min(safeBottom - cardEstHeight, y))),
    });

    if (!targetBox) {
      const fallback = clampCard((viewportWidth - cardWidth) * 0.5, safeBottom - cardEstHeight);
      return { ...fallback, width: cardWidth };
    }

    const tcx = targetBox.left + targetBox.width * 0.5;
    const tcy = targetBox.top + targetBox.height * 0.5;
    const gap = 22;

    const rawCandidates = [
      // Bottom of target
      clampCard(tcx - cardWidth * 0.5, targetBox.top + targetBox.height + gap),
      // Top of target
      clampCard(tcx - cardWidth * 0.5, targetBox.top - gap - cardEstHeight),
      // Right of target
      clampCard(targetBox.left + targetBox.width + gap, tcy - cardEstHeight * 0.5),
      // Left of target
      clampCard(targetBox.left - gap - cardWidth, tcy - cardEstHeight * 0.5),
      // Bottom corner corners as clean fallbacks
      clampCard(margin, safeBottom - cardEstHeight),
      clampCard(viewportWidth - cardWidth - margin, safeBottom - cardEstHeight),
    ];

    let best = rawCandidates[0];
    let bestScore = Infinity;

    for (let i = 0; i < rawCandidates.length; i += 1) {
      const cand = rawCandidates[i];
      const box = {
        left: cand.left,
        top: cand.top,
        right: cand.left + cardWidth,
        bottom: cand.top + cardEstHeight,
      };
      let score = i * 25;
      for (const obs of obstacles) {
        score += overlapsArea(box, obs.rect) * obs.weight;
      }
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    return { ...best, width: cardWidth };
  }, [
    cardEstHeight,
    cardWidth,
    padHeaderHeightPx,
    pillRect,
    targetBox,
    viewportHeight,
    viewportWidth,
    workspaceTier,
  ]);

  // Compute 45° chamfered CAD leader line endpoints from spotlight rim to callout edge
  const leaderGeometry = useMemo(() => {
    if (!targetBox) return null;
    const tcx = targetBox.left + targetBox.width * 0.5;
    const tcy = targetBox.top + targetBox.height * 0.5;
    const ccx = cardLayout.left + cardLayout.width * 0.5;
    const ccy = cardLayout.top + cardEstHeight * 0.5;

    // Anchor on spotlight perimeter toward card center
    const dx = ccx - tcx;
    const dy = ccy - tcy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    const sx =
      targetBox.kind === 'circle'
        ? tcx + ux * (targetBox.width * 0.5)
        : Math.max(targetBox.left, Math.min(targetBox.left + targetBox.width, tcx + ux * (targetBox.width * 0.55)));
    const sy =
      targetBox.kind === 'circle'
        ? tcy + uy * (targetBox.height * 0.5)
        : Math.max(targetBox.top, Math.min(targetBox.top + targetBox.height, tcy + uy * (targetBox.height * 0.55)));

    // Closest point on callout rectangle toward target
    const ex = Math.max(cardLayout.left, Math.min(cardLayout.left + cardLayout.width, sx));
    const ey = Math.max(cardLayout.top, Math.min(cardLayout.top + cardEstHeight, sy));

    // 45° chamfered elbow point
    const ax = sx - ex;
    const ay = sy - ey;
    const elbowDist = Math.min(Math.abs(ax), Math.abs(ay));
    const elbowX = sx - Math.sign(ax || 1) * elbowDist;
    const elbowY = sy - Math.sign(ay || 1) * elbowDist;

    return {
      sx: Math.round(sx),
      sy: Math.round(sy),
      elbowX: Math.round(elbowX),
      elbowY: Math.round(elbowY),
      ex: Math.round(ex),
      ey: Math.round(ey),
    };
  }, [cardEstHeight, cardLayout.left, cardLayout.top, cardLayout.width, targetBox]);

  const targetCenter = targetBox
    ? {
        x: Math.round(targetBox.left + targetBox.width * 0.5),
        y: Math.round(targetBox.top + targetBox.height * 0.5),
      }
    : { x: 0, y: 0 };

  const gesturePoint = targetBox
    ? computeGestureAnchorPoint(targetBox, viewportWidth, viewportHeight)
    : null;

  const isLastModule = drill.index >= TUTORIAL_DRILLS.length;

  const pillPlacementClass =
    workspaceTier === 'codex'
      ? 'left-1/2 -translate-x-1/2 bottom-3'
      : workspaceTier === 'pad'
        ? 'right-2.5 sm:right-3'
        : 'left-1/2 -translate-x-1/2';

  const pillTopStyle =
    workspaceTier === 'codex'
      ? { bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }
      : workspaceTier === 'pad'
        ? { top: `${padHeaderHeightPx + 8}px` }
        : { top: 'calc(env(safe-area-inset-top, 0px) + 52px)' };

  const handleStepBack = () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    const prevIdx = Math.max(0, substepIndex - 1);
    entryAutoSkipDoneForRef.current = `${drill.id}:${drill.substeps[prevIdx].id}`;
    setLockedInFlash(false);
    setModuleComplete(false);
    setSubstepIndex(prevIdx);
  };

  const handleStepSkip = () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setLockedInFlash(false);
    if (substepIndex < drill.substeps.length - 1) {
      setSubstepIndex((prev) => prev + 1);
      return;
    }
    setModuleComplete(true);
    if (reportedModuleRef.current !== drill.id) {
      reportedModuleRef.current = drill.id;
      onDrillCompleted();
    }
  };

  const handleFinishTour = () => {
    if (reportedModuleRef.current !== drill.id) {
      reportedModuleRef.current = drill.id;
      onDrillCompleted();
    }
    onNextDrill();
  };

  return (
    <div
      data-testid="tutorial-coach-overlay"
      data-drill-id={drill.id}
      data-substep-id={currentStep.id}
      data-target-kind={currentStep.targetKind}
      data-target-x={targetCenter.x}
      data-target-y={targetCenter.y}
      data-target-found={targetBox ? 'true' : 'false'}
      data-module-complete={moduleComplete ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-[44] select-none"
    >
      {/* Layer 1: Ultra-Slim Architectural Top Pill (<= 30px height) */}
      <div
        ref={pillRef}
        data-testid="tutorial-top-pill"
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          ...pillTopStyle,
          backgroundColor: surfaceBg,
          color: textPrimary,
        }}
        className={`pointer-events-auto fixed z-[45] flex h-[30px] items-center gap-2 whitespace-nowrap rounded-lg border px-2.5 shadow-lg backdrop-blur-md ${borderClass} ${pillPlacementClass}`}
      >
        <span className="shrink-0 whitespace-nowrap font-mono text-[10px] font-semibold tabular-nums tracking-[0.06em]">
          {drill.code} / 10
        </span>

        <div
          aria-hidden="true"
          className="hidden min-[380px]:flex shrink-0 items-center gap-0.5"
        >
          {TUTORIAL_DRILLS.map((d) => {
            const isCurrent = d.id === drill.id;
            const isDone = completedSet.has(d.id);
            return (
              <span
                key={d.id}
                className="h-[2px] w-1.5 sm:w-2 rounded-none transition-colors"
                style={{
                  backgroundColor: isCurrent
                    ? textPrimary
                    : isDone
                      ? accentHex
                      : isLight
                        ? 'rgba(24,24,27,0.18)'
                        : 'rgba(244,244,242,0.2)',
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          data-testid="tutorial-index-btn"
          onClick={onOpenTutorialMenu}
          className="shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] transition-opacity hover:opacity-80"
          style={{ color: accentHex }}
        >
          Index
        </button>

        <button
          type="button"
          data-testid="tutorial-exit-btn"
          aria-label="Exit tutorial and restore WIP"
          title="Exit tour (restores workspace)"
          onClick={onExitTutorial}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded transition-opacity hover:opacity-75"
          style={{ color: textMuted }}
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Layer 2: Pass-Through Full-Viewport SVG Spotlight, Reticle, 45° Leader Line & Gesture Ghost */}
      <svg
        width={viewportWidth}
        height={viewportHeight}
        viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[44] h-full w-full"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewportWidth} height={viewportHeight} fill="white" />
            {targetBox &&
              (targetBox.kind === 'circle' ? (
                <circle
                  cx={targetBox.left + targetBox.width * 0.5}
                  cy={targetBox.top + targetBox.height * 0.5}
                  r={targetBox.width * 0.5 + 8}
                  fill="black"
                />
              ) : (
                <rect
                  x={Math.max(0, targetBox.left - 4)}
                  y={Math.max(0, targetBox.top - 4)}
                  width={targetBox.width + 8}
                  height={targetBox.height + 8}
                  rx={targetBox.kind === 'canvas' ? 14 : 8}
                  fill="black"
                />
              ))}
          </mask>
        </defs>

        {/* Subtly dimmed surround with zero pointer capture */}
        <rect
          x="0"
          y="0"
          width={viewportWidth}
          height={viewportHeight}
          fill={scrimFill}
          mask={`url(#${maskId})`}
        />

        {targetBox && (
          <>
            {/* Corner bracket reticle (DOM/canvas) or Crosshair radar ring (3D bone) */}
            {targetBox.kind === 'circle' ? (
              <g
                transform={`translate(${targetBox.left + targetBox.width * 0.5}, ${
                  targetBox.top + targetBox.height * 0.5
                })`}
              >
                <g className="tutorial-reticle-pulse">
                  <circle
                    cx="0"
                    cy="0"
                    r={targetBox.width * 0.5 + 2}
                    fill="none"
                    stroke={accentHex}
                    strokeWidth="1.25"
                    strokeDasharray="6 4"
                  />
                  <line x1="-10" y1="0" x2="-4" y2="0" stroke={accentHex} strokeWidth="1.25" />
                  <line x1="4" y1="0" x2="10" y2="0" stroke={accentHex} strokeWidth="1.25" />
                  <line x1="0" y1="-10" x2="0" y2="-4" stroke={accentHex} strokeWidth="1.25" />
                  <line x1="0" y1="4" x2="0" y2="10" stroke={accentHex} strokeWidth="1.25" />
                </g>
              </g>
            ) : (
              <g className="tutorial-reticle-pulse">
                {/* Architectural 4-corner precision brackets */}
                <path
                  d={`M ${targetBox.left} ${targetBox.top + 9} L ${targetBox.left} ${
                    targetBox.top
                  } L ${targetBox.left + 9} ${targetBox.top}`}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="1.5"
                />
                <path
                  d={`M ${targetBox.left + targetBox.width - 9} ${targetBox.top} L ${
                    targetBox.left + targetBox.width
                  } ${targetBox.top} L ${targetBox.left + targetBox.width} ${targetBox.top + 9}`}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="1.5"
                />
                <path
                  d={`M ${targetBox.left} ${targetBox.top + targetBox.height - 9} L ${
                    targetBox.left
                  } ${targetBox.top + targetBox.height} L ${targetBox.left + 9} ${
                    targetBox.top + targetBox.height
                  }`}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="1.5"
                />
                <path
                  d={`M ${targetBox.left + targetBox.width - 9} ${
                    targetBox.top + targetBox.height
                  } L ${targetBox.left + targetBox.width} ${
                    targetBox.top + targetBox.height
                  } L ${targetBox.left + targetBox.width} ${
                    targetBox.top + targetBox.height - 9
                  }`}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* 45° Chamfered Technical CAD Leader Line */}
            {leaderGeometry && (
              <g>
                <polyline
                  points={`${leaderGeometry.sx},${leaderGeometry.sy} ${leaderGeometry.elbowX},${leaderGeometry.elbowY} ${leaderGeometry.ex},${leaderGeometry.ey}`}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={leaderGeometry.sx}
                  cy={leaderGeometry.sy}
                  r="3"
                  fill={accentHex}
                />
                <circle
                  cx={leaderGeometry.ex}
                  cy={leaderGeometry.ey}
                  r="2.2"
                  fill={surfaceBg}
                  stroke={accentHex}
                  strokeWidth="1.25"
                />
              </g>
            )}

            {/* Animated SVG Gesture Ghost */}
            {gesturePoint && !moduleComplete && (
              <GestureGhostSvg
                hint={currentStep.gestureHint}
                x={gesturePoint.x}
                y={gesturePoint.y}
                accentColor={accentHex}
              />
            )}
          </>
        )}
      </svg>

      {/* Layer 3: Smart Auto-Dodging Micro Callout Card */}
      <aside
        data-testid="tutorial-callout-card"
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          left: cardLayout.left,
          top: cardLayout.top,
          width: cardLayout.width,
          backgroundColor: surfaceBg,
          color: textPrimary,
        }}
        className={`pointer-events-auto fixed z-[46] rounded-xl border p-2.5 shadow-2xl backdrop-blur-md transition-[left,top] duration-150 ${borderClass}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="shrink-0 whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase tracking-[0.09em]"
            style={{ color: accentHex }}
          >
            {moduleComplete
              ? `STEP ${drill.code} · COMPLETE`
              : `STEP ${drill.code} · ${currentStep.code} / ${
                  drill.substeps[drill.substeps.length - 1].code
                }`}
          </span>
          {lockedInFlash ? (
            <span
              data-testid="tutorial-locked-in-flash"
              className="font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
              style={{ color: accentHex }}
            >
              ✓ Locked in
            </span>
          ) : (
            <span
              className="font-mono text-[9.5px] truncate max-w-[140px]"
              style={{ color: textMuted }}
            >
              {drill.title}
            </span>
          )}
        </div>

        <p
          data-testid="tutorial-callout-prompt"
          className="mt-1.5 text-[12px] font-medium leading-snug"
        >
          {moduleComplete
            ? `${drill.title} calibrated.`
            : currentStep.prompt}
        </p>

        {currentStep.targetKind === 'bone-3d' &&
          targetBox?.offscreenBone &&
          currentStep.boneName && (
            <button
              type="button"
              data-testid="tutorial-center-view-btn"
              onClick={() => onCenterBoneView(currentStep.boneName!)}
              className={`mt-2 inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold transition-opacity hover:opacity-80 ${borderClass}`}
              style={{ color: accentHex }}
            >
              <RotateCcwIcon className="h-3 w-3" />
              <span>Center View</span>
            </button>
          )}

        <div
          className={`mt-2.5 flex items-center justify-between gap-2 border-t pt-2 ${borderClass}`}
        >
          <button
            type="button"
            data-testid="tutorial-back-btn"
            disabled={substepIndex === 0 && !moduleComplete}
            onClick={handleStepBack}
            className="font-mono text-[10px] font-medium transition-opacity disabled:opacity-30"
            style={{ color: textMuted }}
          >
            ← Back
          </button>

          {moduleComplete ? (
            <button
              type="button"
              data-testid="tutorial-next-btn"
              onClick={onNextDrill}
              className="rounded px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: isLight ? '#18181B' : '#F4F4F2',
                color: isLight ? '#F4F4F2' : '#111214',
              }}
            >
              {isLastModule
                ? 'Finish Tour ✓'
                : `Next ${String(drill.index + 1).padStart(2, '0')} →`}
            </button>
          ) : currentStep.isFinalInfoStep ? (
            <button
              type="button"
              data-testid="tutorial-finish-tour-btn"
              onClick={handleFinishTour}
              className="rounded px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: isLight ? '#18181B' : '#F4F4F2',
                color: isLight ? '#F4F4F2' : '#111214',
              }}
            >
              Finish Tour →
            </button>
          ) : (
            <button
              type="button"
              data-testid="tutorial-skip-btn"
              onClick={handleStepSkip}
              className="font-mono text-[10px] font-semibold transition-opacity hover:opacity-80"
              style={{ color: accentHex }}
            >
              Skip →
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
