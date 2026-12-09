'use client';

import React, { useId, useRef, useState } from 'react';
import { Lock, Unlock } from '@/components/codex-carnis/CodexIcons';
import {
  MuscleLayerGroup,
  SkeletonLayerGroup,
  SkinLayerGroup,
} from '@/components/codex-carnis/SimplifiedSkeletonSVG';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { DetailLevel, SkeletonViewAngle, XRayGoggleState } from '@/types/codexCarnis';

interface XRayGoggleOverlayProps {
  xray: XRayGoggleState;
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  vitruvianPoseActive?: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onChange: (next: XRayGoggleState) => void;
}

function polarPoint(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + Math.cos(rad) * r,
    y: cy + Math.sin(rad) * r,
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  sweepFlag: 0 | 1,
): string {
  const start = polarPoint(cx, cy, r, startDeg);
  const end = polarPoint(cx, cy, r, endDeg);
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function XRayGoggleOverlay({
  xray,
  angle,
  detailLevel,
  vitruvianPoseActive = false,
  svgRef,
  onChange,
}: XRayGoggleOverlayProps) {
  const uid = useId();
  const clipId = `${uid}-clip`;
  const brassGradId = `${uid}-brass`;

  const [draggingMode, setDraggingMode] = useState<'none' | 'lens' | 'opacity' | 'zoom'>('none');
  const [legacyOpacity, setLegacyOpacity] = useState(0.94);
  const lastOpacityNotchRef = useRef<number>(Math.round(legacyOpacity * 20));
  const lastZoomNotchRef = useRef<number>(Math.floor(xray.opticZoom / 0.15));

  if (!xray.active) return null;

  const d = Math.max(0, Math.min(1, xray.depth));
  const skinWeight = d < 0.5 ? 1 - d * 2 : 0;
  const muscleWeight = d <= 0.5 ? d * 2 : 1 - (d - 0.5) * 2;
  const skelWeight = d > 0.5 ? (d - 0.5) * 2 : 0;

  const activeLayer: 'skin' | 'muscle' | 'bone' =
    d < 0.25 ? 'skin' : d < 0.75 ? 'muscle' : 'bone';

  const arcRadius = xray.radius + 26;

  // Left Opacity Arc: 135° (bottom-left = 0.20) -> 225° (top-left = 1.00)
  const opacityRatio = Math.max(0, Math.min(1, (legacyOpacity - 0.2) / 0.8));
  const opacityDeg = 135 + opacityRatio * 90;
  const opacityThumb = polarPoint(xray.x, xray.y, arcRadius, opacityDeg);

  // Right Optical Zoom Arc: +45° (bottom-right = 1.0x) -> -45° (top-right = 3.0x)
  const zoomRatio = Math.max(0, Math.min(1, (xray.opticZoom - 1.0) / 2.0));
  const zoomDeg = 45 - zoomRatio * 90;
  const zoomThumb = polarPoint(xray.x, xray.y, arcRadius, zoomDeg);

  function clientToSvgRaw(clientX: number, clientY: number): { x: number; y: number } | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const t = pt.matrixTransform(ctm.inverse());
      return { x: t.x, y: t.y };
    }
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1048 - 24,
      y: ((clientY - rect.top) / rect.height) * 1045 - 218,
    };
  }

  function handleLensPointerDown(e: React.PointerEvent<SVGCircleElement>) {
    if (xray.pinned) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingMode('lens');
  }

  function handleLensPointerMove(e: React.PointerEvent<SVGCircleElement>) {
    if (draggingMode !== 'lens' || xray.pinned) return;
    e.stopPropagation();
    const raw = clientToSvgRaw(e.clientX, e.clientY);
    if (!raw) return;
    onChange({
      ...xray,
      x: Math.max(60, Math.min(940, Math.round(raw.x))),
      y: Math.max(-135, Math.min(750, Math.round(raw.y))),
    });
  }

  function updateOpacityFromPointer(clientX: number, clientY: number) {
    const raw = clientToSvgRaw(clientX, clientY);
    if (!raw) return;
    let deg = (Math.atan2(raw.y - xray.y, raw.x - xray.x) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const clampedDeg = Math.max(135, Math.min(225, deg));
    const t = (clampedDeg - 135) / 90;
    const nextOpacity = Math.max(0.2, Math.min(1, Number((0.2 + t * 0.8).toFixed(2))));

    const notch = Math.round(nextOpacity * 20); // 5% increments
    if (notch !== lastOpacityNotchRef.current) {
      lastOpacityNotchRef.current = notch;
      studioFoley.playApertureOpacityTick(nextOpacity);
    }
    setLegacyOpacity(nextOpacity);
  }

  function updateZoomFromPointer(clientX: number, clientY: number) {
    const raw = clientToSvgRaw(clientX, clientY);
    if (!raw) return;
    const deg = (Math.atan2(raw.y - xray.y, raw.x - xray.x) * 180) / Math.PI;
    const clampedDeg = Math.max(-45, Math.min(45, deg));
    const t = (45 - clampedDeg) / 90;
    const nextZoom = Math.max(1.0, Math.min(3.0, Number((1.0 + t * 2.0).toFixed(2))));

    const notch = Math.floor(nextZoom / 0.15);
    if (notch !== lastZoomNotchRef.current) {
      lastZoomNotchRef.current = notch;
      studioFoley.playOpticZoomTick(nextZoom);
    }
    onChange({ ...xray, opticZoom: nextZoom });
  }

  function endDrag(e: React.PointerEvent<Element>) {
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingMode('none');
  }

  const topClusterY = Math.max(-180, xray.y - xray.radius - 38);
  const vernierAngles = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <g
      data-testid="xray-goggle"
      data-x={xray.x}
      data-y={xray.y}
      data-opacity={legacyOpacity.toFixed(2)}
      data-optic-zoom={xray.opticZoom.toFixed(2)}
      data-depth={xray.depth.toFixed(2)}
      className="select-none"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx={xray.x} cy={xray.y} r={xray.radius} />
        </clipPath>
        <linearGradient id={brassGradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#E4CE9F" />
          <stop offset="35%" stopColor="#B5945B" />
          <stop offset="70%" stopColor="#7E6133" />
          <stop offset="100%" stopColor="#D8C08F" />
        </linearGradient>
      </defs>

      {/* Clipped Optical Aperture with True Centered Magnifying-Glass Zoom */}
      <g clipPath={`url(#${clipId})`} pointerEvents="none">
        <circle cx={xray.x} cy={xray.y} r={xray.radius + 3} fill="#F5EEDD" />

        <g
          transform={`translate(${xray.x}, ${xray.y}) scale(${xray.opticZoom}) translate(${-xray.x}, ${-xray.y})`}
        >
          {skinWeight > 0.02 && (
            <g opacity={skinWeight * legacyOpacity}>
              <SkinLayerGroup
                angle={angle}
                detailLevel={detailLevel}
                vitruvianPoseActive={vitruvianPoseActive}
              />
            </g>
          )}

          {muscleWeight > 0.02 && (
            <g opacity={muscleWeight * legacyOpacity}>
              <MuscleLayerGroup
                angle={angle}
                detailLevel={detailLevel}
                vitruvianPoseActive={vitruvianPoseActive}
              />
            </g>
          )}

          {skelWeight > 0.02 && (
            <g opacity={skelWeight * legacyOpacity}>
              <SkeletonLayerGroup
                angle={angle}
                detailLevel={detailLevel}
                vitruvianPoseActive={vitruvianPoseActive}
              />
            </g>
          )}
        </g>

        {/* Faint optical reticle crosshairs inside aperture */}
        <line
          x1={xray.x - xray.radius + 14}
          y1={xray.y}
          x2={xray.x - 16}
          y2={xray.y}
          stroke="rgba(140, 111, 62, 0.24)"
          strokeWidth={0.9}
        />
        <line
          x1={xray.x + 16}
          y1={xray.y}
          x2={xray.x + xray.radius - 14}
          y2={xray.y}
          stroke="rgba(140, 111, 62, 0.24)"
          strokeWidth={0.9}
        />
        <line
          x1={xray.x}
          y1={xray.y - xray.radius + 14}
          x2={xray.x}
          y2={xray.y - 16}
          stroke="rgba(140, 111, 62, 0.24)"
          strokeWidth={0.9}
        />
        <line
          x1={xray.x}
          y1={xray.y + 16}
          x2={xray.x}
          y2={xray.y + xray.radius - 14}
          stroke="rgba(140, 111, 62, 0.24)"
          strokeWidth={0.9}
        />
        <circle
          cx={xray.x}
          cy={xray.y}
          r={10}
          fill="none"
          stroke="rgba(184, 59, 75, 0.28)"
          strokeWidth={0.9}
        />

        {/* Subtle optical glass glint crescent */}
        <path
          d={`M ${xray.x - xray.radius * 0.68} ${xray.y - xray.radius * 0.34} A ${xray.radius * 0.8} ${xray.radius * 0.8} 0 0 1 ${xray.x - xray.radius * 0.14} ${xray.y - xray.radius * 0.76}`}
          fill="none"
          stroke="rgba(255,255,255,0.58)"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>

      {/* Ornate Multi-Ring Brass Astrolabe Bezel */}
      <circle
        cx={xray.x}
        cy={xray.y}
        r={xray.radius + 9}
        fill="none"
        stroke="#231D18"
        strokeOpacity={0.45}
        strokeWidth={1.2}
        pointerEvents="none"
      />
      <circle
        cx={xray.x}
        cy={xray.y}
        r={xray.radius + 5}
        fill="none"
        stroke={`url(#${brassGradId})`}
        strokeWidth={7}
        pointerEvents="none"
      />
      <circle
        cx={xray.x}
        cy={xray.y}
        r={xray.radius}
        fill="none"
        stroke="#231D18"
        strokeOpacity={0.65}
        strokeWidth={1.4}
        pointerEvents="none"
      />

      {/* 72 Radial Vernier Degree Ticks (every 5°) */}
      <g pointerEvents="none">
        {vernierAngles.map((deg) => {
          const isMajor = deg % 45 === 0;
          const isMid = deg % 15 === 0;
          const p1 = polarPoint(xray.x, xray.y, xray.radius + 1.5, deg);
          const p2 = polarPoint(
            xray.x,
            xray.y,
            xray.radius + (isMajor ? 9.5 : isMid ? 7 : 4.5),
            deg,
          );
          return (
            <line
              key={deg}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#231D18"
              strokeWidth={isMajor ? 1.4 : isMid ? 1.0 : 0.65}
              opacity={isMajor ? 0.8 : 0.52}
            />
          );
        })}
        {/* Cardinal compass pips */}
        {[0, 90, 180, 270].map((deg) => {
          const c = polarPoint(xray.x, xray.y, xray.radius + 9, deg);
          return (
            <circle
              key={`pip-${deg}`}
              cx={c.x}
              cy={c.y}
              r={2.8}
              fill="#B83B4B"
              stroke="#FAF4E6"
              strokeWidth={0.9}
            />
          );
        })}
      </g>

      {/* Center Lens Drag Handle (strictly inside bezel so rim arcs remain unobstructed) */}
      <circle
        cx={xray.x}
        cy={xray.y}
        r={xray.radius - 2}
        fill="transparent"
        style={{
          touchAction: 'none',
          cursor: xray.pinned ? 'default' : draggingMode === 'lens' ? 'grabbing' : 'grab',
        }}
        onPointerDown={handleLensPointerDown}
        onPointerMove={handleLensPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />

      {/* =================================================================
       * LEFT CURVED RIM ARC: OPACITY (135° -> 225°, 20% -> 100%)
       * ================================================================= */}
      <g>
        <path
          d={describeArc(xray.x, xray.y, arcRadius, 135, 225, 1)}
          fill="none"
          stroke="rgba(58, 46, 33, 0.28)"
          strokeWidth={5}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(xray.x, xray.y, arcRadius, 135, opacityDeg, 1)}
          fill="none"
          stroke="#B83B4B"
          strokeWidth={4.2}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {[135, 157.5, 180, 202.5, 225].map((deg) => {
          const t1 = polarPoint(xray.x, xray.y, arcRadius - 5, deg);
          const t2 = polarPoint(xray.x, xray.y, arcRadius + 5, deg);
          return (
            <line
              key={`op-tick-${deg}`}
              x1={t1.x}
              y1={t1.y}
              x2={t2.x}
              y2={t2.y}
              stroke="#231D18"
              strokeWidth={1.1}
              opacity={0.55}
              pointerEvents="none"
            />
          );
        })}
        {/* Wide invisible touch hit arc */}
        <path
          data-testid="xray-opacity-arc"
          d={describeArc(xray.x, xray.y, arcRadius, 132, 228, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={36}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'pointer' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingMode('opacity');
            updateOpacityFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (draggingMode !== 'opacity') return;
            e.stopPropagation();
            updateOpacityFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {/* Engraved Brass Opacity Thumb Bead */}
        <circle
          data-testid="xray-opacity-thumb"
          cx={opacityThumb.x}
          cy={opacityThumb.y}
          r={10.5}
          fill="#FAF4E6"
          stroke="#B83B4B"
          strokeWidth={3}
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingMode('opacity');
          }}
          onPointerMove={(e) => {
            if (draggingMode !== 'opacity') return;
            e.stopPropagation();
            updateOpacityFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {/* Crisp Micro Readout */}
        <g
          transform={`translate(${xray.x - arcRadius - 22}, ${xray.y})`}
          pointerEvents="none"
        >
          <rect
            x={-44}
            y={-10}
            width={44}
            height={20}
            rx={10}
            fill="rgba(248, 242, 229, 0.92)"
            stroke="rgba(58, 46, 33, 0.24)"
            strokeWidth={1}
          />
          <text
            data-testid="xray-opacity-label"
            x={-22}
            y={3.5}
            textAnchor="middle"
            fill="#9B2C3B"
            fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            fontSize="9.5"
            fontWeight="700"
          >
            {Math.round(legacyOpacity * 100)}%
          </text>
        </g>
      </g>

      {/* =================================================================
       * RIGHT CURVED RIM ARC: OPTICAL ZOOM (+45° -> -45°, 1.0x -> 3.0x)
       * ================================================================= */}
      <g>
        <path
          d={describeArc(xray.x, xray.y, arcRadius, -45, 45, 1)}
          fill="none"
          stroke="rgba(58, 46, 33, 0.28)"
          strokeWidth={5}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(xray.x, xray.y, arcRadius, zoomDeg, 45, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={4.2}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {[-45, -22.5, 0, 22.5, 45].map((deg) => {
          const t1 = polarPoint(xray.x, xray.y, arcRadius - 5, deg);
          const t2 = polarPoint(xray.x, xray.y, arcRadius + 5, deg);
          return (
            <line
              key={`zm-tick-${deg}`}
              x1={t1.x}
              y1={t1.y}
              x2={t2.x}
              y2={t2.y}
              stroke="#231D18"
              strokeWidth={1.1}
              opacity={0.55}
              pointerEvents="none"
            />
          );
        })}
        {/* Wide invisible touch hit arc */}
        <path
          data-testid="xray-zoom-arc"
          d={describeArc(xray.x, xray.y, arcRadius, -48, 48, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={36}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'pointer' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingMode('zoom');
            updateZoomFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (draggingMode !== 'zoom') return;
            e.stopPropagation();
            updateZoomFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {/* Engraved Brass Optical Zoom Thumb Bead */}
        <circle
          data-testid="xray-zoom-thumb"
          cx={zoomThumb.x}
          cy={zoomThumb.y}
          r={10.5}
          fill="#FAF4E6"
          stroke="#355E8C"
          strokeWidth={3}
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingMode('zoom');
          }}
          onPointerMove={(e) => {
            if (draggingMode !== 'zoom') return;
            e.stopPropagation();
            updateZoomFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
        {/* Crisp Micro Readout */}
        <g
          transform={`translate(${xray.x + arcRadius + 22}, ${xray.y})`}
          pointerEvents="none"
        >
          <rect
            x={0}
            y={-10}
            width={44}
            height={20}
            rx={10}
            fill="rgba(248, 242, 229, 0.92)"
            stroke="rgba(58, 46, 33, 0.24)"
            strokeWidth={1}
          />
          <text
            data-testid="xray-zoom-label"
            x={22}
            y={3.5}
            textAnchor="middle"
            fill="#355E8C"
            fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
            fontSize="9.5"
            fontWeight="700"
          >
            {xray.opticZoom.toFixed(1)}×
          </text>
        </g>
      </g>

      {/* =================================================================
       * TOP-RIM CROWN CLUSTER: Skin · Muscle · Bone + Pin
       * ================================================================= */}
      <g
        transform={`translate(${xray.x}, ${topClusterY})`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <foreignObject x={-110} y={-15} width={220} height={32}>
          <div className="flex h-[30px] w-[220px] items-center justify-between gap-1 rounded-full border border-[#8C6F3E]/65 bg-[#F8F2E5]/95 px-1.5 shadow-md">
            {(
              [
                { id: 'skin', label: 'Skin', depth: 0.0 },
                { id: 'muscle', label: 'Muscle', depth: 0.5 },
                { id: 'bone', label: 'Bone', depth: 1.0 },
              ] as const
            ).map((opt) => {
              const selected = activeLayer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`xray-layer-${opt.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    studioFoley.playLayerDetentClick();
                    onChange({ ...xray, depth: opt.depth });
                  }}
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                    selected
                      ? 'bg-[#231D18] text-[#FAF4E6]'
                      : 'text-[#4A3F33] hover:text-[#231D18]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}

            <span className="h-3.5 w-px bg-[#3A2E21]/20" />

            <button
              type="button"
              data-testid="xray-pin-btn"
              aria-label={xray.pinned ? 'Unpin X-Ray lens' : 'Pin X-Ray lens'}
              title={xray.pinned ? 'Unpin lens' : 'Pin lens'}
              onClick={(e) => {
                e.stopPropagation();
                studioFoley.playBrassClick();
                onChange({ ...xray, pinned: !xray.pinned });
              }}
              className={`flex h-5 w-5 items-center justify-center rounded-full transition ${
                xray.pinned
                  ? 'bg-[#B83B4B] text-[#FAF4E6]'
                  : 'text-[#4A3F33] hover:bg-[#3A2E21]/10 hover:text-[#231D18]'
              }`}
            >
              {xray.pinned ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            </button>
          </div>
        </foreignObject>
      </g>
    </g>
  );
}
