'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  FULL_BODY_BONE_LIST,
  VITRUVIAN_JOINT_MARKERS,
  getBoneCalloutAnchor,
  type LimbGroupKey,
} from '@/data/codex-carnis/fullBodySkeletonPack';
import {
  AnatomicalSvgDefs,
  LimbPivotGroup,
  SimplifiedSkeletonSVG,
  VITRUVIAN_PIVOTS,
} from '@/components/codex-carnis/SimplifiedSkeletonSVG';
import { XRayGoggleOverlay } from '@/components/codex-carnis/XRayGoggleOverlay';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  BaseAnatomyLayer,
  BoneGroupId,
  DetailLevel,
  LoadedPlateAssets,
  SkeletonViewAngle,
  TechniqueKey,
  XRayGoggleState,
} from '@/types/codexCarnis';

interface VitruvianStageProps {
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
  xray: XRayGoggleState;
  zoom: number;
  pan: { x: number; y: number };
  portraitAutoPanY?: number;
  spaceHeld: boolean;
  assets?: LoadedPlateAssets;
  onHoverBone: (id: BoneGroupId | null) => void;
  onSelectBone: (id: BoneGroupId) => void;
  onDismissSelection: () => void;
  onXRayChange: (next: XRayGoggleState) => void;
  onZoomChange: (next: number) => void;
  onPanChange: (next: { x: number; y: number }) => void;
  onResetView: () => void;
}

const EIGHT_HEAD_Y = [0, 100, 200, 300, 400, 500, 600, 700, 800];

export function VitruvianStage({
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
  xray,
  zoom,
  pan,
  portraitAutoPanY = 0,
  spaceHeld,
  assets,
  onHoverBone,
  onSelectBone,
  onDismissSelection,
  onXRayChange,
  onZoomChange,
  onPanChange,
  onResetView,
}: VitruvianStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Kinetic ~380ms angle flip state (zero idle rAF)
  const [renderedAngle, setRenderedAngle] = useState<SkeletonViewAngle>(angle);
  const [swingProgress, setSwingProgress] = useState(0);
  const prevAngleRef = useRef<SkeletonViewAngle>(angle);

  // Drag-to-pan + pinch-zoom tracking
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0, moved: false });
  const [isPanning, setIsPanning] = useState(false);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(zoom);

  useEffect(() => {
    if (angle === prevAngleRef.current) return;
    prevAngleRef.current = angle;

    const duration = 380;
    const start = performance.now();
    let swapped = false;
    let rafId = 0;

    function tick(now: number) {
      const p = Math.min(1, (now - start) / duration);
      setSwingProgress(p);
      if (p >= 0.5 && !swapped) {
        swapped = true;
        setRenderedAngle(angle);
      }
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setSwingProgress(0);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [angle]);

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
      return;
    }

    const canPan = zoom > 1 || spaceHeld;
    if (canPan) {
      e.currentTarget.setPointerCapture(e.pointerId);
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
        const nextZoom = Math.max(
          1,
          Math.min(4.5, Number((pinchStartZoomRef.current * (dist / pinchStartDistRef.current)).toFixed(2))),
        );
        onZoomChange(nextZoom);
      }
      return;
    }

    if (panStateRef.current.active) {
      const dx = e.clientX - panStateRef.current.startX;
      const dy = e.clientY - panStateRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        panStateRef.current.moved = true;
      }
      const maxOffset = Math.max(120, (zoom - 1) * 340);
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
    }

    const wasPanActive = panStateRef.current.active;
    const moved = panStateRef.current.moved;
    panStateRef.current.active = false;
    setIsPanning(false);

    if (wasPanActive && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (
      !moved &&
      !(e.target as HTMLElement | null)?.closest('[data-bone-id]') &&
      !(e.target as HTMLElement | null)?.closest('[data-testid="xray-goggle"]')
    ) {
      onDismissSelection();
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (xray.active) {
      if (e.shiftKey) {
        const zDelta = e.deltaY > 0 ? -0.15 : 0.15;
        const nextZoom = Math.max(1.0, Math.min(3.0, Number((xray.opticZoom + zDelta).toFixed(2))));
        studioFoley.playOpticZoomTick(nextZoom);
        onXRayChange({ ...xray, opticZoom: nextZoom });
      } else {
        const depthDelta = e.deltaY > 0 ? 0.06 : -0.06;
        const nextDepth = Math.max(0, Math.min(1, Number((xray.depth + depthDelta).toFixed(2))));
        if (
          (xray.depth < 0.5 && nextDepth >= 0.5) ||
          (xray.depth > 0.5 && nextDepth <= 0.5) ||
          nextDepth === 0 ||
          nextDepth === 1
        ) {
          studioFoley.playLayerDetentClick();
        }
        onXRayChange({ ...xray, depth: nextDepth });
      }
      return;
    }

    const zoomDelta = e.deltaY > 0 ? -0.18 : 0.18;
    const nextZoom = Math.max(1, Math.min(4.5, Number((zoom + zoomDelta).toFixed(2))));
    onZoomChange(nextZoom);
    if (nextZoom === 1) {
      onPanChange({ x: 0, y: 0 });
    }
  }

  const vitruvianPoseActive = showVitruvian && renderedAngle === 'front';
  const swingYawScale =
    swingProgress > 0 ? Math.max(0.14, Math.abs(Math.cos(swingProgress * Math.PI))) : 1;
  const swingCompassDeg = swingProgress * 180;
  const highlightedBone = activeBoneId ?? hoveredBoneId;

  function renderJointDot(jm: (typeof VITRUVIAN_JOINT_MARKERS)[number]) {
    const pt =
      renderedAngle === 'side' ? jm.side : renderedAngle === 'back' ? jm.back : jm.front;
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
          cx={pt.x}
          cy={pt.y}
          r={isActive ? 9 : 6}
          fill="rgba(184, 59, 75, 0.16)"
          stroke="#B83B4B"
          strokeWidth={isActive ? 1.8 : 1.15}
        />
        <circle cx={pt.x} cy={pt.y} r={2.8} fill="#B83B4B" />
      </g>
    );
  }

  const staticMarkers = VITRUVIAN_JOINT_MARKERS.filter((m) => !m.limbGroup || !vitruvianPoseActive);
  const limbMarkerGroups: LimbGroupKey[] = ['left-arm', 'right-arm', 'left-leg', 'right-leg'];

  return (
    <div
      ref={containerRef}
      data-testid="vitruvian-stage"
      data-angle={angle}
      data-vitruvian-pose={vitruvianPoseActive ? 'true' : 'false'}
      data-zoom={zoom.toFixed(2)}
      data-pan={`${pan.x},${pan.y}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      onDoubleClick={() => onResetView()}
      style={{
        touchAction: 'none',
        cursor: isPanning ? 'grabbing' : zoom > 1 || spaceHeld ? 'grab' : 'default',
      }}
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-2 sm:px-3 select-none"
    >
      <div
        data-testid="vitruvian-transform-layer"
        className={`flex h-full w-full items-center justify-center ease-out ${
          isPanning ? 'transition-none' : 'transition-transform duration-300'
        }`}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y + portraitAutoPanY}px, 0) scale(${zoom})`,
        }}
      >
        <svg
          ref={svgRef}
          viewBox="-24 -218 1048 1045"
          preserveAspectRatio="xMidYMid meet"
          className="h-full max-h-full w-full max-w-full"
          aria-label="Codex Carnis interactive full-body Vitruvian skeleton"
        >
          <AnatomicalSvgDefs />

          {/* Hand-Inked Vitruvian Circle (cx=500, cy=300, r=500) & Square (x=100, y=0, w=800, h=800) */}
          {showVitruvian && (
            <g data-testid="vitruvian-frame" pointerEvents="none">
              <circle
                cx={500}
                cy={300}
                r={500}
                fill="none"
                stroke="rgba(58, 46, 33, 0.42)"
                strokeWidth={1.8}
                transform={
                  swingProgress > 0 ? `rotate(${swingCompassDeg} 500 300)` : undefined
                }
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

          {/* Canonical 8-Head Horizontal Proportion Grid (y=0..800, labels inside viewBox at x=922) */}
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

          {/* Kinetic Plumb Axis Sweep during Front <-> Side <-> Back transitions */}
          {swingProgress > 0 && (
            <g pointerEvents="none" opacity={Math.sin(swingProgress * Math.PI) * 0.78}>
              <line
                x1={500}
                y1={-40}
                x2={500}
                y2={810}
                stroke="#355E8C"
                strokeWidth={2.2}
                strokeDasharray="7 5"
              />
              <ellipse
                cx={500}
                cy={210}
                rx={84 * swingYawScale}
                ry={24}
                fill="none"
                stroke="#355E8C"
                strokeWidth={1.6}
              />
              <ellipse
                cx={500}
                cy={380}
                rx={70 * swingYawScale}
                ry={20}
                fill="none"
                stroke="#B83B4B"
                strokeWidth={1.6}
              />
            </g>
          )}

          {/* Articulated Figure with Smooth Kinetic Pivot */}
          <g
            transform={
              swingProgress > 0
                ? `translate(500, 0) scale(${swingYawScale}, 1) translate(-500, 0)`
                : undefined
            }
          >
            <SimplifiedSkeletonSVG
              angle={renderedAngle}
              baseLayer={baseLayer}
              detailLevel={detailLevel}
              vitruvianPoseActive={vitruvianPoseActive}
              technique={technique}
              activeBoneId={activeBoneId}
              hoveredBoneId={hoveredBoneId}
              onHoverBone={onHoverBone}
              onSelectBone={(id) => {
                studioFoley.playBrassClick();
                onSelectBone(id);
              }}
              assets={assets}
            />

            {/* Interactive Joint Connection & DoF Node Dots (Syncs with Vitruvian Limb Pivots) */}
            {showJoints && (
              <g data-testid="joint-markers">
                {staticMarkers.map((jm) => renderJointDot(jm))}
                {vitruvianPoseActive &&
                  limbMarkerGroups.map((limbKey) => {
                    const markers = VITRUVIAN_JOINT_MARKERS.filter((m) => m.limbGroup === limbKey);
                    return (
                      <LimbPivotGroup
                        key={limbKey}
                        limb={limbKey}
                        deg={VITRUVIAN_PIVOTS[limbKey].vitruvianDeg}
                      >
                        {markers.map((jm) => renderJointDot(jm))}
                      </LimbPivotGroup>
                    );
                  })}
              </g>
            )}

            {/* Vermilion Callout Leader Line connecting active bone to Left Wing (Landscape only) */}
            {showLeaderLines &&
              highlightedBone &&
              (() => {
                const spec = FULL_BODY_BONE_LIST.find((b) => b.id === highlightedBone);
                if (!spec) return null;
                const anchor = getBoneCalloutAnchor(spec, renderedAngle);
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
          </g>

          {/* Intricate Brass-Astrolabe X-Ray Optical Goggle (Strictly OFF by default) */}
          <XRayGoggleOverlay
            xray={xray}
            angle={renderedAngle}
            detailLevel={detailLevel}
            vitruvianPoseActive={vitruvianPoseActive}
            svgRef={svgRef}
            onChange={onXRayChange}
          />
        </svg>
      </div>
    </div>
  );
}
