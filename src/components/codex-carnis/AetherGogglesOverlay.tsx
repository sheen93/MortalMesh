'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { AetherGoggle3DState } from '@/types/codexCarnis';

interface AetherGogglesOverlayProps {
  goggle: AetherGoggle3DState;
  stageWidth: number;
  stageHeight: number;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onChange: (next: AetherGoggle3DState) => void;
  onDragActiveChange?: (dragging: boolean) => void;
}

type DragZone = 'none' | 'lens' | 'depth' | 'zoom';

export function computeGoggleRadii(stageWidth: number, stageHeight: number): {
  rGlass: number;
  rAperture: number;
  rInner: number;
} {
  const minDim = Math.max(240, Math.min(stageWidth, stageHeight));
  const rGlass = Math.min(112, Math.max(66, Math.round(minDim * 0.145)));
  const rAperture = Math.max(44, rGlass - 19);
  const rInner = rGlass - 9.5;
  return { rGlass, rAperture, rInner };
}

function polarPoint(
  cx: number,
  cy: number,
  r: number,
  deg: number,
): { x: number; y: number } {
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

function describeHousingSector(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startDeg: number,
  endDeg: number,
): string {
  const p1 = polarPoint(cx, cy, rOut, startDeg);
  const p2 = polarPoint(cx, cy, rOut, endDeg);
  const p3 = polarPoint(cx, cy, rIn, endDeg);
  const p4 = polarPoint(cx, cy, rIn, startDeg);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function normalizeAngleDelta(deltaRad: number): number {
  let d = deltaRad;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// Track geometry constants (SVG degrees: 0° = right, 90° = bottom, ±180° = left, -90° = top)
const DEPTH_START_DEG = -142;
const DEPTH_END_DEG = -38;
const DEPTH_MID_RAD = (-90 * Math.PI) / 180;
const DEPTH_SPAN_RAD = ((DEPTH_END_DEG - DEPTH_START_DEG) * Math.PI) / 180; // +104°

const ZOOM_START_DEG = 30; // 1.0x bottom-right
const ZOOM_END_DEG = -30; // 3.0x top-right
const ZOOM_MID_RAD = 0;
const ZOOM_SPAN_RAD = ((ZOOM_END_DEG - ZOOM_START_DEG) * Math.PI) / 180; // -60°

/**
 * Aether-Peel Goggles (Live 3D GPU WebGL Brass Astrolabe):
 * - Transparent central optical aperture aligned pixel-for-pixel with Pass 2 GPU Stencil Render
 * - Concentric brushed-brass interior rotary collar for 2-Layer Peel (0.0 MUSCLE -> 0.5 PRIME -> 1.0 BONE)
 * - Left riveted Leica crimson/brass shutter plunger toggling X-Ray Study Mode (`T`)
 * - Right riveted curved cobalt & brass Knurled Zoom Thumb-Wheel pod (1.0x -> 3.0x optical camera zoom)
 * - Bottom Pin Lock lug & dynamic top Crown telemetry pill
 */
export function AetherGogglesOverlay({
  goggle,
  stageWidth,
  stageHeight,
  svgRef,
  onChange,
  onDragActiveChange,
}: AetherGogglesOverlayProps) {
  const uid = useId();
  const brassGradId = `${uid}-aether-brass`;
  const innerCollarGradId = `${uid}-aether-inner-collar`;
  const leftLugGradId = `${uid}-aether-left-lug`;
  const rightPodGradId = `${uid}-aether-right-pod`;
  const jewelGlowId = `${uid}-aether-jewel-glow`;

  const [dragZone, setDragZone] = useState<DragZone>('none');

  const lastPointerAngleRef = useRef<number>(0);
  const unwrappedRatioRef = useRef<number>(0.5);
  const grabOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const lastDepthNotchRef = useRef<number>(Math.round(goggle.depth * 20));
  const lastZoomNotchRef = useRef<number>(Math.floor(goggle.opticZoom / 0.15));

  useEffect(() => {
    onDragActiveChange?.(dragZone !== 'none');
  }, [dragZone, onDragActiveChange]);

  useEffect(() => {
    const clearDrag = () => setDragZone('none');
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') clearDrag();
    };
    window.addEventListener('blur', clearDrag);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', clearDrag);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  if (!goggle.active || stageWidth < 40 || stageHeight < 40) return null;

  const d = clamp01(goggle.depth);
  const activeLayer: 'MUSCLE' | 'PRIME' | 'BONE' =
    d < 0.25 ? 'MUSCLE' : d < 0.75 ? 'PRIME' : 'BONE';

  const { rGlass, rAperture, rInner } = computeGoggleRadii(stageWidth, stageHeight);
  const gx = Math.round(goggle.nx * stageWidth);
  const gy = Math.round(goggle.ny * stageHeight);

  const rBezelMid = rGlass + 5;
  const rBezelOuter = rGlass + 10;
  const rAttachIn = rGlass + 9.5;
  const rAttachOut = rGlass + 34;
  const rZoomWheel = rGlass + 21;

  const depthDeg = DEPTH_START_DEG + d * (DEPTH_END_DEG - DEPTH_START_DEG);
  const depthThumb = polarPoint(gx, gy, rInner, depthDeg);

  const zoomRatio = clamp01((goggle.opticZoom - 1.0) / 2.0);
  const zoomDeg = ZOOM_START_DEG + zoomRatio * (ZOOM_END_DEG - ZOOM_START_DEG);
  const zoomThumb = polarPoint(gx, gy, rZoomWheel, zoomDeg);

  const pinPos = polarPoint(gx, gy, rGlass + 12, 90);
  const crownY = Math.max(22, gy - rGlass - 26);

  const plungerRestX = gx - rGlass - 26;
  const plungerShiftX = goggle.xrayMode ? 5 : 0;

  function clientToStagePx(clientX: number, clientY: number): { x: number; y: number } | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function getPointerAngleRad(clientX: number, clientY: number): number | null {
    const pt = clientToStagePx(clientX, clientY);
    if (!pt) return null;
    return Math.atan2(pt.y - gy, pt.x - gx);
  }

  function commitDepthRatio(ratio: number) {
    const nextDepth = Number(clamp01(ratio).toFixed(2));
    const notch = Math.round(nextDepth * 20);
    if (
      notch !== lastDepthNotchRef.current ||
      nextDepth === 0 ||
      nextDepth === 0.5 ||
      nextDepth === 1
    ) {
      lastDepthNotchRef.current = notch;
      studioFoley.playLayerPeelTick(nextDepth);
    }
    onChange({ ...goggle, depth: nextDepth, xrayMode: false });
  }

  function commitZoomRatio(ratio: number) {
    const nextZoom = Math.max(
      1.0,
      Math.min(3.0, Number((1.0 + clamp01(ratio) * 2.0).toFixed(2))),
    );
    const notch = Math.floor(nextZoom / 0.15);
    if (notch !== lastZoomNotchRef.current) {
      lastZoomNotchRef.current = notch;
      studioFoley.playOpticZoomTick(nextZoom);
    }
    onChange({ ...goggle, opticZoom: nextZoom });
  }

  function beginRotaryDrag(
    zone: Exclude<DragZone, 'none' | 'lens'>,
    midRad: number,
    spanRad: number,
    currentRatio: number,
    isThumbGrab: boolean,
    e: React.PointerEvent<Element>,
  ) {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    setDragZone(zone);

    const ang = getPointerAngleRad(e.clientX, e.clientY);
    if (ang === null) return;
    lastPointerAngleRef.current = ang;

    if (isThumbGrab) {
      unwrappedRatioRef.current = clamp01(currentRatio);
    } else {
      const offsetFromMid = normalizeAngleDelta(ang - midRad);
      const t0 = clamp01(0.5 + offsetFromMid / spanRad);
      unwrappedRatioRef.current = t0;
      if (zone === 'depth') commitDepthRatio(t0);
      if (zone === 'zoom') commitZoomRatio(t0);
    }
  }

  function moveRotaryDrag(
    zone: Exclude<DragZone, 'none' | 'lens'>,
    spanRad: number,
    e: React.PointerEvent<Element>,
  ) {
    if (dragZone !== zone) return;
    e.stopPropagation();
    const ang = getPointerAngleRad(e.clientX, e.clientY);
    if (ang === null) return;
    const delta = normalizeAngleDelta(ang - lastPointerAngleRef.current);
    lastPointerAngleRef.current = ang;

    const nextRatio = clamp01(unwrappedRatioRef.current + delta / spanRad);
    unwrappedRatioRef.current = nextRatio;

    if (zone === 'depth') commitDepthRatio(nextRatio);
    if (zone === 'zoom') commitZoomRatio(nextRatio);
  }

  function endDrag(e: React.PointerEvent<Element>) {
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore stale release
    }
    setDragZone('none');
  }

  const clearDragZone = () => setDragZone('none');

  const telemetryText = goggle.xrayMode
    ? `X-RAY · ${goggle.opticZoom.toFixed(1)}×`
    : dragZone === 'depth'
      ? `PEEL · ${activeLayer} ${Math.round(d * 100)}%`
      : dragZone === 'zoom'
        ? `ZOOM · ${goggle.opticZoom.toFixed(1)}×`
        : `${activeLayer} · ${goggle.opticZoom.toFixed(1)}×`;

  const vernierAngles = Array.from({ length: 72 }, (_, i) => i * 5);
  const collarKnurlAngles = Array.from(
    { length: 48 },
    (_, i) => i * 7.5 + (d - 0.5) * 40,
  );
  const zoomKnurlAngles = Array.from({ length: 13 }, (_, i) => -27 + i * 4.5);

  return (
    <g
      data-testid="aether-goggle"
      data-nx={goggle.nx.toFixed(3)}
      data-ny={goggle.ny.toFixed(3)}
      data-depth={goggle.depth.toFixed(2)}
      data-xray={goggle.xrayMode ? 'true' : 'false'}
      data-optic-zoom={goggle.opticZoom.toFixed(2)}
      className="select-none"
    >
      <defs>
        <linearGradient id={brassGradId} x1="10%" y1="5%" x2="90%" y2="95%">
          <stop offset="0%" stopColor="#EFE0BC" />
          <stop offset="35%" stopColor="#B89457" />
          <stop offset="72%" stopColor="#7C5C2E" />
          <stop offset="100%" stopColor="#E1C996" />
        </linearGradient>
        <linearGradient id={innerCollarGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EBD9B2" />
          <stop offset="48%" stopColor="#C19E62" />
          <stop offset="100%" stopColor="#947441" />
        </linearGradient>
        <linearGradient id={leftLugGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EFE1C2" />
          <stop offset="52%" stopColor="#BC985D" />
          <stop offset="100%" stopColor="#7B5B2D" />
        </linearGradient>
        <linearGradient id={rightPodGradId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#EFE1C2" />
          <stop offset="55%" stopColor="#C5A36A" />
          <stop offset="100%" stopColor="#355E8C" stopOpacity="0.42" />
        </linearGradient>
        <radialGradient id={jewelGlowId} cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor={goggle.xrayMode ? '#FFD29E' : '#B64B41'} />
          <stop offset="45%" stopColor={goggle.xrayMode ? '#E87A3E' : '#7D2A24'} />
          <stop offset="100%" stopColor={goggle.xrayMode ? '#9E371E' : '#461511'} />
        </radialGradient>
      </defs>

      {/* Transparent Optical Reticle & Glass Reflection (Live 3D GPU WebGL shows right through!) */}
      <g pointerEvents="none">
        <line
          x1={gx - rAperture + 12}
          y1={gy}
          x2={gx - 12}
          y2={gy}
          stroke="rgba(181, 148, 91, 0.35)"
          strokeWidth={0.9}
        />
        <line
          x1={gx + 12}
          y1={gy}
          x2={gx + rAperture - 12}
          y2={gy}
          stroke="rgba(181, 148, 91, 0.35)"
          strokeWidth={0.9}
        />
        <line
          x1={gx}
          y1={gy - rAperture + 12}
          x2={gx}
          y2={gy - 12}
          stroke="rgba(181, 148, 91, 0.35)"
          strokeWidth={0.9}
        />
        <line
          x1={gx}
          y1={gy + 12}
          x2={gx}
          y2={gy + rAperture - 12}
          stroke="rgba(181, 148, 91, 0.35)"
          strokeWidth={0.9}
        />
        <circle
          cx={gx}
          cy={gy}
          r={8.5}
          fill="none"
          stroke={goggle.xrayMode ? 'rgba(232, 122, 62, 0.55)' : 'rgba(184, 59, 75, 0.35)'}
          strokeWidth={0.95}
        />
        <path
          d={`M ${gx - rAperture * 0.68} ${gy - rAperture * 0.32} A ${rAperture * 0.8} ${rAperture * 0.8} 0 0 1 ${gx - rAperture * 0.14} ${gy - rAperture * 0.74}`}
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>

      {/* Left Vintage Leica Mechanical Shutter Button: X-Ray Tri-View (180°) */}
      <g
        data-testid="aether-xray-btn"
        data-pressed={goggle.xrayMode ? 'true' : 'false'}
        role="button"
        aria-label="Toggle 2-Layer X-Ray Study View (T)"
        style={{ touchAction: 'none', cursor: 'pointer', pointerEvents: 'all' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          const nextActive = !goggle.xrayMode;
          studioFoley.playTriLayerShutterClick(nextActive);
          onChange({ ...goggle, xrayMode: nextActive });
        }}
      >
        <path
          d={describeHousingSector(gx, gy, rAttachIn, rGlass + 22, 158, 202)}
          fill={`url(#${leftLugGradId})`}
          stroke="#231D18"
          strokeWidth={1.35}
        />
        {[162.5, 197.5].map((rDeg) => {
          const rivet = polarPoint(gx, gy, rGlass + 15, rDeg);
          return (
            <circle
              key={`xr-rivet-${rDeg}`}
              cx={rivet.x}
              cy={rivet.y}
              r={2.2}
              fill="#FAF4E6"
              stroke="#231D18"
              strokeWidth={1}
            />
          );
        })}

        <rect
          x={gx - rGlass - 23}
          y={gy - 15}
          width={8.5}
          height={30}
          rx={2.5}
          fill={goggle.xrayMode ? '#1F1812' : '#3C3024'}
          stroke="#231D18"
          strokeWidth={1.1}
        />

        <g transform={`translate(${plungerShiftX}, 0)`}>
          <rect
            x={plungerRestX + 6}
            y={gy - 9}
            width={10}
            height={18}
            fill="#8D6E3D"
            stroke="#231D18"
            strokeWidth={1.1}
          />
          <rect
            x={plungerRestX - 17}
            y={gy - 20}
            width={24}
            height={40}
            rx={6}
            fill={`url(#${brassGradId})`}
            stroke="#231D18"
            strokeWidth={1.35}
          />
          {[-14, -9, -4, 1, 6, 11].map((dy) => (
            <line
              key={`plunger-knurl-${dy}`}
              x1={plungerRestX - 15.5}
              y1={gy + dy}
              x2={plungerRestX - 12}
              y2={gy + dy}
              stroke="#4D391F"
              strokeWidth={1.1}
              opacity={0.78}
            />
          ))}
          {goggle.xrayMode && (
            <circle
              cx={plungerRestX - 4}
              cy={gy}
              r={13.5}
              fill="rgba(232, 122, 62, 0.28)"
            />
          )}
          <circle
            cx={plungerRestX - 4}
            cy={gy}
            r={10.5}
            fill={`url(#${jewelGlowId})`}
            stroke="#231D18"
            strokeWidth={1.15}
          />
          <circle
            cx={plungerRestX - 7}
            cy={gy - 3.5}
            r={goggle.xrayMode ? 2 : 1.4}
            fill="#FFF7E6"
            opacity={goggle.xrayMode ? 0.92 : 0.55}
          />
          <g
            transform={`translate(${plungerRestX - 4}, ${gy})`}
            fill="none"
            stroke="#FAF4E6"
            strokeWidth={1.15}
            strokeLinejoin="round"
            opacity={0.92}
          >
            <polygon
              points="0,-5.5 5.5,-2.5 0,0.5 -5.5,-2.5"
              fill={goggle.xrayMode ? 'rgba(255,244,226,0.22)' : 'none'}
            />
            <polyline points="-5.2,2.2 0,4.8 5.2,2.2" />
          </g>
        </g>

        <text
          x={gx - rGlass - 15}
          y={gy + 28}
          textAnchor="middle"
          fill="#231D18"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="7"
          fontWeight="800"
        >
          XR
        </text>
        <rect
          x={plungerRestX - 22}
          y={gy - 30}
          width={52}
          height={60}
          rx={10}
          fill="transparent"
        />
      </g>

      {/* Right Outside Attached Cobalt Zoom Thumb-Wheel Pod (-38°..+38°) */}
      <g>
        <path
          d={describeHousingSector(gx, gy, rAttachIn, rAttachOut, -38, 38)}
          fill={`url(#${rightPodGradId})`}
          stroke="#231D18"
          strokeWidth={1.35}
          pointerEvents="none"
        />
        <path
          d={describeArc(gx, gy, rAttachOut - 2, -36, 36, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={2.4}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {[-33, 33].map((rDeg) => {
          const rivet = polarPoint(gx, gy, rAttachIn + 5, rDeg);
          return (
            <circle
              key={`zm-rivet-${rDeg}`}
              cx={rivet.x}
              cy={rivet.y}
              r={2.2}
              fill="#FAF4E6"
              stroke="#231D18"
              strokeWidth={1}
              pointerEvents="none"
            />
          );
        })}

        <path
          d={describeArc(gx, gy, rZoomWheel, -30, 30, 1)}
          fill="none"
          stroke="#1E2733"
          strokeWidth={11}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(gx, gy, rZoomWheel, -28, 28, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={8}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {zoomKnurlAngles.map((baseDeg, idx) => {
          const offset = (zoomRatio * 18) % 4.5;
          const kDeg = baseDeg - offset;
          if (kDeg < -27 || kDeg > 27) return null;
          const k1 = polarPoint(gx, gy, rZoomWheel - 3.5, kDeg);
          const k2 = polarPoint(gx, gy, rZoomWheel + 3.5, kDeg);
          return (
            <line
              key={`knurl-${idx}`}
              x1={k1.x}
              y1={k1.y}
              x2={k2.x}
              y2={k2.y}
              stroke="#EAD9B7"
              strokeWidth={1.2}
              opacity={0.78}
              pointerEvents="none"
            />
          );
        })}

        <path
          d={describeArc(gx, gy, rZoomWheel - 6.5, zoomDeg, 30, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={2.2}
          strokeLinecap="round"
          pointerEvents="none"
        />

        <path
          data-testid="aether-zoom-arc"
          d={describeArc(gx, gy, rZoomWheel, -38, 38, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={36}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'grab', pointerEvents: 'all' }}
          onPointerDown={(e) =>
            beginRotaryDrag('zoom', ZOOM_MID_RAD, ZOOM_SPAN_RAD, zoomRatio, false, e)
          }
          onPointerMove={(e) => moveRotaryDrag('zoom', ZOOM_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        />

        <g
          data-testid="aether-zoom-thumb"
          transform={`translate(${zoomThumb.x}, ${zoomThumb.y}) rotate(${zoomDeg})`}
          style={{ touchAction: 'none', cursor: 'grab', pointerEvents: 'all' }}
          onPointerDown={(e) =>
            beginRotaryDrag('zoom', ZOOM_MID_RAD, ZOOM_SPAN_RAD, zoomRatio, true, e)
          }
          onPointerMove={(e) => moveRotaryDrag('zoom', ZOOM_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        >
          <rect
            x={-5}
            y={-4.5}
            width={12}
            height={9}
            rx={2.8}
            fill="#FAF4E6"
            stroke="#355E8C"
            strokeWidth={2}
          />
          <circle cx={1} cy={0} r={1.8} fill="#355E8C" />
        </g>
      </g>

      {/* Outer Brushed-Brass Astrolabe Bezel & 72 Vernier Ticks */}
      <g pointerEvents="none">
        <circle
          cx={gx}
          cy={gy}
          r={rBezelMid}
          fill="none"
          stroke={`url(#${brassGradId})`}
          strokeWidth={10}
        />
        <circle
          cx={gx}
          cy={gy}
          r={rBezelOuter}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.72}
          strokeWidth={1.35}
        />
        <circle
          cx={gx}
          cy={gy}
          r={rGlass}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.65}
          strokeWidth={1.2}
        />
        {vernierAngles.map((deg) => {
          const isMajor = deg % 45 === 0;
          const isMid = deg % 15 === 0;
          const p1 = polarPoint(gx, gy, rGlass + 1.5, deg);
          const p2 = polarPoint(
            gx,
            gy,
            rGlass + (isMajor ? 9 : isMid ? 6 : 3.8),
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
              strokeWidth={isMajor ? 1.25 : isMid ? 0.85 : 0.55}
              opacity={isMajor ? 0.78 : 0.44}
            />
          );
        })}
      </g>

      {/* Drag Zone 0: Clear Inner Lens Aperture */}
      <circle
        data-testid="aether-glass-drag"
        cx={gx}
        cy={gy}
        r={rAperture - 4}
        fill="transparent"
        style={{
          touchAction: 'none',
          pointerEvents: 'all',
          cursor: goggle.pinned ? 'default' : dragZone === 'lens' ? 'grabbing' : 'grab',
        }}
        onPointerDown={(e) => {
          if (goggle.pinned) return;
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore headless synthetic capture limits
          }
          const pt = clientToStagePx(e.clientX, e.clientY);
          grabOffsetRef.current = pt
            ? { dx: pt.x - gx, dy: pt.y - gy }
            : { dx: 0, dy: 0 };
          setDragZone('lens');
        }}
        onPointerMove={(e) => {
          if (dragZone !== 'lens' || goggle.pinned) return;
          e.stopPropagation();
          const pt = clientToStagePx(e.clientX, e.clientY);
          if (!pt) return;
          const nextPx = pt.x - grabOffsetRef.current.dx;
          const nextPy = pt.y - grabOffsetRef.current.dy;
          const nextNx = Math.max(0.12, Math.min(0.88, nextPx / Math.max(1, stageWidth)));
          const nextNy = Math.max(0.14, Math.min(0.86, nextPy / Math.max(1, stageHeight)));
          onChange({
            ...goggle,
            nx: Number(nextNx.toFixed(4)),
            ny: Number(nextNy.toFixed(4)),
          });
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={clearDragZone}
      />

      {/* Drag Zone 1: Inside Concentric Rotary 2-Layer Peel Collar (Muscle -> Prime -> Bone) */}
      <g>
        <circle
          cx={gx}
          cy={gy}
          r={rInner}
          fill="none"
          stroke={`url(#${innerCollarGradId})`}
          strokeOpacity={0.86}
          strokeWidth={18}
          pointerEvents="none"
        />
        <circle
          cx={gx}
          cy={gy}
          r={rAperture}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.72}
          strokeWidth={1.3}
          pointerEvents="none"
        />
        {collarKnurlAngles.map((deg, idx) => {
          const p1 = polarPoint(gx, gy, rAperture + 2, deg);
          const p2 = polarPoint(gx, gy, rGlass - 2.5, deg);
          return (
            <line
              key={`collar-knurl-${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#5A452A"
              strokeWidth={idx % 2 === 0 ? 1.1 : 0.75}
              opacity={idx % 2 === 0 ? 0.52 : 0.34}
              pointerEvents="none"
            />
          );
        })}

        <path
          d={describeArc(gx, gy, rInner, DEPTH_START_DEG, DEPTH_END_DEG, 1)}
          fill="none"
          stroke="rgba(35, 29, 24, 0.25)"
          strokeWidth={4.2}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(gx, gy, rInner, DEPTH_START_DEG, depthDeg, 1)}
          fill="none"
          stroke={goggle.xrayMode ? '#8C6F3E' : '#9B2C3B'}
          strokeWidth={3.4}
          strokeLinecap="round"
          pointerEvents="none"
        />

        <path
          data-testid="aether-depth-ring"
          d={describeArc(gx, gy, rInner, DEPTH_START_DEG - 4, DEPTH_END_DEG + 4, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={28}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'grab', pointerEvents: 'all' }}
          onPointerDown={(e) =>
            beginRotaryDrag('depth', DEPTH_MID_RAD, DEPTH_SPAN_RAD, d, false, e)
          }
          onPointerMove={(e) => moveRotaryDrag('depth', DEPTH_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        />

        {/* Cardinal detents: Muscle (0.0), Prime Movers (0.5), Skeleton (1.0) */}
        {(
          [
            {
              id: 'muscle',
              deg: DEPTH_START_DEG,
              depth: 0.0,
              active: !goggle.xrayMode && d < 0.25,
            },
            {
              id: 'prime',
              deg: -90,
              depth: 0.5,
              active: !goggle.xrayMode && d >= 0.25 && d < 0.75,
            },
            {
              id: 'bone',
              deg: DEPTH_END_DEG,
              depth: 1.0,
              active: !goggle.xrayMode && d >= 0.75,
            },
          ] as const
        ).map((pip) => {
          const pt = polarPoint(gx, gy, rInner, pip.deg);
          return (
            <circle
              key={pip.id}
              data-testid={`aether-depth-${pip.id}`}
              cx={pt.x}
              cy={pt.y}
              r={pip.active ? 5.4 : 4.2}
              fill={pip.active ? '#231D18' : '#FAF4E6'}
              stroke="#231D18"
              strokeWidth={1.3}
              style={{ touchAction: 'none', cursor: 'pointer', pointerEvents: 'all' }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                commitDepthRatio(pip.depth);
              }}
            />
          );
        })}

        <g
          data-testid="aether-depth-thumb"
          transform={`translate(${depthThumb.x}, ${depthThumb.y}) rotate(${depthDeg + 90})`}
          style={{ touchAction: 'none', cursor: 'grab', pointerEvents: 'all' }}
          onPointerDown={(e) =>
            beginRotaryDrag('depth', DEPTH_MID_RAD, DEPTH_SPAN_RAD, d, true, e)
          }
          onPointerMove={(e) => moveRotaryDrag('depth', DEPTH_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        >
          <rect
            x={-10}
            y={-10}
            width={20}
            height={20}
            rx={4.5}
            fill="#E8D2A4"
            stroke={goggle.xrayMode ? '#6B5636' : '#9B2C3B'}
            strokeWidth={2}
          />
          <line x1={-5.5} y1={-4} x2={5.5} y2={-4} stroke="#231D18" strokeWidth={1.2} />
          <line x1={-5.5} y1={4} x2={5.5} y2={4} stroke="#231D18" strokeWidth={1.2} />
          <circle cx={0} cy={0} r={2.5} fill={goggle.xrayMode ? '#6B5636' : '#9B2C3B'} />
        </g>
      </g>

      {/* Crown Telemetry Pill */}
      <g
        data-testid="aether-crown-pill"
        transform={`translate(${gx}, ${crownY})`}
        pointerEvents="none"
      >
        <rect
          x={-76}
          y={-11}
          width={152}
          height={22}
          rx={11}
          fill={goggle.xrayMode ? 'rgba(252, 240, 224, 0.98)' : 'rgba(248, 242, 229, 0.96)'}
          stroke={goggle.xrayMode ? 'rgba(184, 59, 75, 0.85)' : 'rgba(140, 111, 62, 0.78)'}
          strokeWidth={1.25}
        />
        <text
          x={0}
          y={3.5}
          textAnchor="middle"
          fill={
            dragZone === 'zoom'
              ? '#355E8C'
              : goggle.xrayMode
                ? '#9B2C3B'
                : '#231D18'
          }
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="0.06em"
        >
          {telemetryText}
        </text>
      </g>

      {/* Bottom Rim Pin Lock Lug (90°) */}
      <g
        data-testid="aether-pin-btn"
        transform={`translate(${pinPos.x}, ${pinPos.y})`}
        style={{ touchAction: 'none', cursor: 'pointer', pointerEvents: 'all' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          studioFoley.playBrassClick();
          onChange({ ...goggle, pinned: !goggle.pinned });
        }}
      >
        <circle
          cx={0}
          cy={0}
          r={12}
          fill={goggle.pinned ? '#B83B4B' : '#FAF4E6'}
          stroke="#231D18"
          strokeWidth={1.35}
        />
        <rect
          x={-4}
          y={-1}
          width={8}
          height={6}
          rx={1.3}
          fill="none"
          stroke={goggle.pinned ? '#FAF4E6' : '#231D18'}
          strokeWidth={1.3}
        />
        <path
          d={
            goggle.pinned
              ? 'M -2.2,-1 V -3.8 A 2.2,2.2 0 0 1 2.2,-3.8 V -1'
              : 'M -2.2,-1 V -4.2 A 2.2,2.2 0 0 1 2.1,-5.1'
          }
          fill="none"
          stroke={goggle.pinned ? '#FAF4E6' : '#231D18'}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
