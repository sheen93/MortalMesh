'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { BONE_GROUPS } from '@/data/codex-carnis/fullBodySkeletonPack';
import {
  createFallbackProjectedLandmarks,
  HYBRID_STAGE_VIEWBOX,
  type ProjectedPoint,
  type ProjectedRigLandmarks,
} from '@/lib/codex-carnis/threeRigCalibration';
import type { HybridLayerSnapshots } from '@/components/codex-carnis/HybridWebGLCanvas';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import { ProjectedBoneHitboxes } from '@/components/codex-carnis/TightMuscleVectorLayer';
import { MasterGuidelinesOverlay } from '@/components/codex-carnis/MasterGuidelinesOverlay';
import type {
  BaseAnatomyLayer,
  BoneGroupId,
  DetailLevel,
  SkeletonViewAngle,
  TechniqueKey,
  XRayGoggleState,
} from '@/types/codexCarnis';

const HybridWebGLCanvas = dynamic(
  () => import('@/components/codex-carnis/HybridWebGLCanvas').then((mod) => mod.HybridWebGLCanvas),
  { ssr: false },
);

export interface HybridAnatomyStageProps {
  angle: SkeletonViewAngle;
  baseLayer: BaseAnatomyLayer;
  detailLevel: DetailLevel;
  technique: TechniqueKey | null;
  showVitruvian: boolean;
  showEightHeadGrid: boolean;
  showJoints: boolean;
  showLeaderLines?: boolean;
  activeBoneId: BoneGroupId | null;
  hoveredBoneId: BoneGroupId | null;
  goggle: XRayGoggleState;
  zoom: number;
  pan: { x: number; y: number };
  portraitAutoPanY?: number;
  spaceHeld: boolean;
  onHoverBone: (id: BoneGroupId | null) => void;
  onSelectBone: (id: BoneGroupId) => void;
  onDismissSelection: () => void;
  onGoggleChange: (next: XRayGoggleState) => void;
  onZoomChange: (next: number) => void;
  onPanChange: (next: { x: number; y: number }) => void;
  onResetView: () => void;
  renderSvgLayers?: (ctx: {
    projected: ProjectedRigLandmarks;
    snapshots: HybridLayerSnapshots | null;
    svgRef: React.RefObject<SVGSVGElement | null>;
  }) => React.ReactNode;
}

const EIGHT_HEAD_Y = [0, 100, 200, 300, 400, 500, 600, 700, 800];
const STAGE_ASPECT = HYBRID_STAGE_VIEWBOX.width / HYBRID_STAGE_VIEWBOX.height;

function getProjectedBoneAnchor(
  boneId: BoneGroupId,
  p: ProjectedRigLandmarks,
): ProjectedPoint {
  switch (boneId) {
    case 'cranium':
      return p.headCenter;
    case 'clavicle':
      return p.clavicleL;
    case 'ribcage':
      return p.chestCenter;
    case 'spine':
      return p.waist;
    case 'humerus':
      return { x: (p.shoulderL.x + p.elbowL.x) * 0.5, y: (p.shoulderL.y + p.elbowL.y) * 0.5, z: 0 };
    case 'radius-ulna':
      return { x: (p.elbowL.x + p.wristL.x) * 0.5, y: (p.elbowL.y + p.wristL.y) * 0.5, z: 0 };
    case 'hands':
      return { x: (p.wristL.x + p.handTipL.x) * 0.5, y: (p.wristL.y + p.handTipL.y) * 0.5, z: 0 };
    case 'pelvis':
      return p.pelvisCenter;
    case 'femur':
      return { x: (p.hipL.x + p.kneeL.x) * 0.5, y: (p.hipL.y + p.kneeL.y) * 0.5, z: 0 };
    case 'patella':
      return p.kneeL;
    case 'tibia-fibula':
      return { x: (p.kneeL.x + p.ankleL.x) * 0.5, y: (p.kneeL.y + p.ankleL.y) * 0.5, z: 0 };
    case 'feet':
      return { x: (p.ankleL.x + p.footTipL.x) * 0.5, y: (p.ankleL.y + p.footTipL.y) * 0.5, z: 0 };
    default:
      return p.chestCenter;
  }
}

export function HybridAnatomyStage({
  angle,
  baseLayer,
  detailLevel,
  technique,
  showVitruvian,
  showEightHeadGrid,
  showJoints,
  showLeaderLines = false,
  activeBoneId,
  hoveredBoneId,
  goggle,
  zoom,
  pan,
  portraitAutoPanY = 0,
  spaceHeld,
  onHoverBone,
  onSelectBone,
  onDismissSelection,
  onGoggleChange,
  onZoomChange,
  onPanChange,
  onResetView,
  renderSvgLayers,
}: HybridAnatomyStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const vitruvianPoseActive = showVitruvian;

  const [frameBox, setFrameBox] = useState<{ w: number; h: number } | null>(null);
  const [liveProjected, setLiveProjected] = useState<ProjectedRigLandmarks | null>(null);
  const [snapshots, setSnapshots] = useState<HybridLayerSnapshots | null>(null);
  const [recoveryTick, setRecoveryTick] = useState(0);

  const fallbackProjected = useMemo(
    () => createFallbackProjectedLandmarks(angle, vitruvianPoseActive),
    [angle, vitruvianPoseActive],
  );
  const projected = liveProjected ?? fallbackProjected;

  const activeGhostUrl =
    vitruvianPoseActive && snapshots
      ? baseLayer === 'skin'
        ? snapshots.ghostSkinUrl
        : baseLayer === 'all3'
          ? snapshots.ghostTriLayerUrl ?? snapshots.ghostSkinUrl
          : baseLayer === 'muscle'
            ? snapshots.ghostMuscleUrl ?? snapshots.ghostSkeletonUrl
            : snapshots.ghostSkeletonUrl
      : null;

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const updateSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return;

    const padX = 12;
    const padY = 8;
    const availW = Math.max(160, rect.width - padX);
    const availH = Math.max(160, rect.height - padY);
    let w = availW;
    let h = w / STAGE_ASPECT;
    if (h > availH) {
      h = availH;
      w = h * STAGE_ASPECT;
    }
    const nextW = Math.round(w);
    const nextH = Math.round(h);
    setFrameBox((prev) => (prev && prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }));
  }, []);

  // Measure viewport box so WebGL Canvas and SVG share exact pixel-locked aspect framing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
      vv?.removeEventListener('resize', updateSize);
    };
  }, [updateSize]);

  const handleCalibratedUpdate = useCallback(
    (nextProjected: ProjectedRigLandmarks, nextSnapshots: HybridLayerSnapshots | null) => {
      setLiveProjected(nextProjected);
      if (nextSnapshots) {
        setSnapshots(nextSnapshots);
      }
    },
    [],
  );

  // Drag-to-pan + two-finger pinch-zoom tracking
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0, moved: false });
  const [isPanning, setIsPanning] = useState(false);
  const [isPinching, setIsPinching] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(zoom);

  const clearAllGestures = useCallback(() => {
    activePointersRef.current.clear();
    pinchStartDistRef.current = null;
    panStateRef.current.active = false;
    panStateRef.current.moved = false;
    setIsPanning(false);
    setIsPinching(false);

    if (zoomRef.current <= 1.01) {
      if (zoomRef.current !== 1) onZoomChange(1);
      if (panRef.current.x !== 0 || panRef.current.y !== 0) {
        onPanChange({ x: 0, y: 0 });
      }
    }
  }, [onPanChange, onZoomChange]);

  useEffect(() => {
    const handleGlobalPointerEnd = (ev: PointerEvent) => {
      if (activePointersRef.current.has(ev.pointerId)) {
        activePointersRef.current.delete(ev.pointerId);
      }
      if (activePointersRef.current.size < 2) {
        pinchStartDistRef.current = null;
        setIsPinching(false);
      }
      if (activePointersRef.current.size === 0) {
        panStateRef.current.active = false;
        setIsPanning(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearAllGestures();
        updateSize();
        setRecoveryTick((t) => t + 1);
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerEnd);
    window.addEventListener('pointercancel', handleGlobalPointerEnd);
    window.addEventListener('blur', clearAllGestures);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerEnd);
      window.removeEventListener('pointercancel', handleGlobalPointerEnd);
      window.removeEventListener('blur', clearAllGestures);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [clearAllGestures, updateSize]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1) {
        pinchStartDistRef.current = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        pinchStartZoomRef.current = zoom;
      }
      panStateRef.current.active = false;
      setIsPanning(false);
      setIsPinching(true);
      return;
    }

    const canPan = zoom > 1.01 || spaceHeld;
    if (canPan) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      panStateRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
        moved: false,
      };
      setIsPanning(true);
    } else {
      panStateRef.current.active = false;
      panStateRef.current.moved = false;
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartDistRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const p0 = pts[0];
      const p1 = pts[1];
      if (p0 && p1) {
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const rawZoom = Math.max(
          1,
          Math.min(4, Number((pinchStartZoomRef.current * (dist / pinchStartDistRef.current)).toFixed(2))),
        );
        const nextZoom = rawZoom <= 1.01 ? 1 : rawZoom;
        onZoomChange(nextZoom);
        if (nextZoom === 1) {
          onPanChange({ x: 0, y: 0 });
        }
      }
      return;
    }

    if (panStateRef.current.active) {
      const dx = e.clientX - panStateRef.current.startX;
      const dy = e.clientY - panStateRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        panStateRef.current.moved = true;
      }
      if (zoom <= 1.01) {
        onPanChange({ x: 0, y: 0 });
        return;
      }
      const maxOffset = Math.max(80, Math.round((zoom - 1) * 320));
      onPanChange({
        x: Math.max(-maxOffset, Math.min(maxOffset, Math.round(panStateRef.current.origPanX + dx))),
        y: Math.max(-maxOffset, Math.min(maxOffset, Math.round(panStateRef.current.origPanY + dy))),
      });
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartDistRef.current = null;
      setIsPinching(false);
    }

    const wasPanActive = panStateRef.current.active;
    const moved = panStateRef.current.moved;
    panStateRef.current.active = false;
    setIsPanning(false);

    if (wasPanActive) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore stale capture release
      }
    }

    const targetEl = e.target as HTMLElement | null;
    if (
      !moved &&
      !targetEl?.closest('[data-bone-id]') &&
      !targetEl?.closest('[data-testid="aether-goggle"]') &&
      !targetEl?.closest('[data-testid="xray-goggle"]')
    ) {
      onDismissSelection();
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (goggle.active) {
      if (e.shiftKey) {
        const zDelta = e.deltaY > 0 ? -0.15 : 0.15;
        const nextOptic = Math.max(1.0, Math.min(3.0, Number((goggle.opticZoom + zDelta).toFixed(2))));
        studioFoley.playOpticZoomTick(nextOptic);
        onGoggleChange({ ...goggle, opticZoom: nextOptic });
      } else {
        const depthDelta = e.deltaY > 0 ? 0.06 : -0.06;
        const nextDepth = Math.max(0, Math.min(1, Number((goggle.depth + depthDelta).toFixed(2))));
        if (
          (goggle.depth < 0.5 && nextDepth >= 0.5) ||
          (goggle.depth > 0.5 && nextDepth <= 0.5) ||
          nextDepth === 0 ||
          nextDepth === 1
        ) {
          studioFoley.playLayerDetentClick();
        }
        onGoggleChange({ ...goggle, depth: nextDepth, triLayerMode: false });
      }
      return;
    }

    const zoomDelta = e.deltaY > 0 ? -0.18 : 0.18;
    const rawZoom = Math.max(1, Math.min(4, Number((zoom + zoomDelta).toFixed(2))));
    const nextZoom = rawZoom <= 1.01 ? 1 : rawZoom;
    onZoomChange(nextZoom);
    if (nextZoom === 1) {
      onPanChange({ x: 0, y: 0 });
    }
  }

  const jointNodes: Array<{ id: string; boneId: BoneGroupId; pt: ProjectedPoint }> = [
    { id: 'jm-neck', boneId: 'cranium', pt: projected.neck },
    { id: 'jm-shoulder-l', boneId: 'clavicle', pt: projected.shoulderL },
    { id: 'jm-shoulder-r', boneId: 'humerus', pt: projected.shoulderR },
    { id: 'jm-elbow-l', boneId: 'radius-ulna', pt: projected.elbowL },
    { id: 'jm-elbow-r', boneId: 'radius-ulna', pt: projected.elbowR },
    { id: 'jm-wrist-l', boneId: 'hands', pt: projected.wristL },
    { id: 'jm-wrist-r', boneId: 'hands', pt: projected.wristR },
    { id: 'jm-hip-l', boneId: 'pelvis', pt: projected.hipL },
    { id: 'jm-hip-r', boneId: 'femur', pt: projected.hipR },
    { id: 'jm-knee-l', boneId: 'patella', pt: projected.kneeL },
    { id: 'jm-knee-r', boneId: 'patella', pt: projected.kneeR },
    { id: 'jm-ankle-l', boneId: 'feet', pt: projected.ankleL },
    { id: 'jm-ankle-r', boneId: 'feet', pt: projected.ankleR },
  ];

  const highlightedBone = activeBoneId ?? hoveredBoneId;

  return (
    <div
      ref={containerRef}
      data-testid="vitruvian-stage"
      data-angle={angle}
      data-layer={baseLayer}
      data-vitruvian-pose={vitruvianPoseActive ? 'true' : 'false'}
      data-zoom={zoom.toFixed(2)}
      data-pan={`${pan.x},${pan.y}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={clearAllGestures}
      onWheel={handleWheel}
      onDoubleClick={() => onResetView()}
      style={{
        touchAction: 'none',
        cursor: isPanning ? 'grabbing' : zoom > 1.01 || spaceHeld ? 'grab' : 'default',
      }}
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-1.5 sm:px-3 select-none"
    >
      <div
        data-testid="vitruvian-transform-layer"
        className={`flex h-full w-full items-center justify-center ease-out ${
          isPanning || isPinching ? 'transition-none' : 'transition-transform duration-300'
        }`}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y + portraitAutoPanY}px, 0) scale(${zoom})`,
        }}
      >
        <div
          data-testid="hybrid-stage-frame"
          className="relative shrink-0"
          style={
            frameBox
              ? { width: `${frameBox.w}px`, height: `${frameBox.h}px` }
              : { width: 'min(100%, 72vh)', aspectRatio: '1048 / 1045' }
          }
        >
          {/* Persistent Low-Opacity Neutral Standing Ghost behind Vitruvian Raised Pose */}
          {activeGhostUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeGhostUrl}
              alt=""
              data-testid="vitruvian-standing-ghost"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-contain opacity-[0.22]"
            />
          )}

          {/* Unified 3D Z-Anatomy Stage (Bone / Sculpted Chiaroscuro Muscle / Skin / All 3) */}
          <div className="pointer-events-none absolute inset-0 z-[5]">
            <HybridWebGLCanvas
              angle={angle}
              baseLayer={baseLayer}
              detailLevel={detailLevel}
              vitruvianPoseActive={vitruvianPoseActive}
              recoveryTick={recoveryTick}
              onCalibratedUpdate={handleCalibratedUpdate}
            />
          </div>

          {/* 1:1 Aligned Interactive Vector & Instrument SVG Plane */}
          <svg
            ref={svgRef}
            viewBox={`${HYBRID_STAGE_VIEWBOX.x} ${HYBRID_STAGE_VIEWBOX.y} ${HYBRID_STAGE_VIEWBOX.width} ${HYBRID_STAGE_VIEWBOX.height}`}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 z-10 h-full w-full"
            aria-label="Codex Carnis hybrid 3D and vector interactive anatomical rig"
          >
            {/* Hand-Inked Vitruvian Circle (cx=500, cy=300, r=500) & Square (100..900, 0..800) */}
            {showVitruvian && (
              <g data-testid="vitruvian-frame" pointerEvents="none">
                <circle
                  cx={500}
                  cy={300}
                  r={500}
                  fill="none"
                  stroke="rgba(58, 46, 33, 0.42)"
                  strokeWidth={1.8}
                />
                <circle
                  cx={500}
                  cy={300}
                  r={494}
                  fill="none"
                  stroke="rgba(140, 111, 62, 0.25)"
                  strokeWidth={1}
                  strokeDasharray="4 9"
                />
                <rect
                  x={100}
                  y={0}
                  width={800}
                  height={800}
                  fill="none"
                  stroke="rgba(58, 46, 33, 0.36)"
                  strokeWidth={1.6}
                />
                <line x1={500} y1={-208} x2={500} y2={-186} stroke="rgba(58, 46, 33, 0.45)" strokeWidth={1.4} />
                <line x1={500} y1={792} x2={500} y2={812} stroke="rgba(58, 46, 33, 0.45)" strokeWidth={1.4} />
              </g>
            )}

            {/* Canonical 8-Head Horizontal Proportion Grid */}
            {showEightHeadGrid && (
              <g data-testid="eight-head-grid" pointerEvents="none">
                {EIGHT_HEAD_Y.map((y, idx) => (
                  <g key={y}>
                    <line
                      x1={108}
                      y1={y}
                      x2={894}
                      y2={y}
                      stroke={
                        idx === 0 || idx === 8
                          ? 'rgba(53, 94, 140, 0.42)'
                          : 'rgba(53, 94, 140, 0.24)'
                      }
                      strokeWidth={idx === 0 || idx === 8 ? 1.3 : 1}
                      strokeDasharray={idx === 4 ? '6 5' : undefined}
                    />
                    {idx > 0 && (
                      <text
                        x={922}
                        y={y - 44}
                        fill="#4A3F33"
                        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                        fontSize="14"
                        fontWeight="600"
                        opacity={0.82}
                      >
                        {idx}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            )}

            {/* Complete Loomis / Bridgman / Vilppu Master Construction Overlays synced to 3D rig */}
            <MasterGuidelinesOverlay
              projected={projected}
              angle={angle}
              technique={technique}
            />

            {/* 12 Clickable / Hoverable Anatomical Region Hitboxes anchored to 3D rig */}
            <ProjectedBoneHitboxes
              projected={projected}
              activeBoneId={activeBoneId}
              hoveredBoneId={hoveredBoneId}
              onHoverBone={onHoverBone}
              onSelectBone={(id) => {
                studioFoley.playBrassClick();
                onSelectBone(id);
              }}
            />

            {/* Live 3D-Projected Interactive Joint Dots */}
            {showJoints && (
              <g data-testid="joint-markers">
                {jointNodes.map((jm) => {
                  const isActive = activeBoneId === jm.boneId || hoveredBoneId === jm.boneId;
                  return (
                    <g
                      key={jm.id}
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        studioFoley.playBrassClick();
                        onSelectBone(jm.boneId);
                      }}
                      onPointerEnter={() => onHoverBone(jm.boneId)}
                      onPointerLeave={() => onHoverBone(null)}
                    >
                      <circle
                        cx={jm.pt.x}
                        cy={jm.pt.y}
                        r={isActive ? 9 : 6}
                        fill="rgba(184, 59, 75, 0.18)"
                        stroke="#B83B4B"
                        strokeWidth={isActive ? 1.8 : 1.15}
                      />
                      <circle cx={jm.pt.x} cy={jm.pt.y} r={2.8} fill="#B83B4B" />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Vermilion Callout Leader Line anchored directly to live 3D bone coords (Landscape) */}
            {showLeaderLines &&
              highlightedBone &&
              BONE_GROUPS[highlightedBone] &&
              (() => {
                const anchor = getProjectedBoneAnchor(highlightedBone, projected);
                const elbowX = Math.max(46, anchor.x - 56);
                return (
                  <g
                    pointerEvents="none"
                    data-testid="active-leader-line"
                    className="hidden lg:block"
                  >
                    <polyline
                      points={`${anchor.x},${anchor.y} ${elbowX},${anchor.y} -6,${anchor.y}`}
                      fill="none"
                      stroke="#B83B4B"
                      strokeWidth={1.9}
                    />
                    <circle
                      cx={anchor.x}
                      cy={anchor.y}
                      r={4.5}
                      fill="#B83B4B"
                      stroke="#FAF4E6"
                      strokeWidth={1.6}
                    />
                    <circle cx={-6} cy={anchor.y} r={3.5} fill="#B83B4B" />
                  </g>
                );
              })()}

            {/* Topmost Aether-Peel Goggles optical dial overlays above joint markers */}
            {renderSvgLayers?.({ projected, snapshots, svgRef })}
          </svg>
        </div>
      </div>
    </div>
  );
}
