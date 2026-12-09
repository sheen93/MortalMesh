'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { HybridLayerSnapshots } from '@/components/codex-carnis/HybridWebGLCanvas';
import type { XRayGoggleState } from '@/types/codexCarnis';

interface AetherGogglesOverlayProps {
  goggle: XRayGoggleState;
  snapshots: HybridLayerSnapshots | null;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onChange: (next: XRayGoggleState) => void;
}

type DragZone = 'none' | 'lens' | 'depth' | 'zoom';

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
 * Aether-Peel Goggles (Phase 5 Vintage Optical Instrument):
 * - Concentric brushed-brass interior rotary collar for 3D WebGL Layer Peel (-142°..-38°)
 * - Left outside riveted vintage Leica shutter Tri-Layer Inspection push-button (180°)
 * - Right outside riveted curved brass & cobalt Knurled Zoom Thumb-Wheel pod (-38°..+38°)
 * - Bottom rim Pin Lock medallion & dynamic top Crown telemetry pill
 */
export function AetherGogglesOverlay({
  goggle,
  snapshots,
  svgRef,
  onChange,
}: AetherGogglesOverlayProps) {
  const uid = useId();
  const clipId = `${uid}-aether-clip`;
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

  // Reset active drags cleanly if focus leaves the tab or window while dragging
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

  if (!goggle.active) return null;

  const d = clamp01(goggle.depth);
  const skinWeight = d < 0.5 ? 1 - d * 2 : 0;
  const muscleWeight = d <= 0.5 ? d * 2 : 1 - (d - 0.5) * 2;
  const skelWeight = d > 0.5 ? (d - 0.5) * 2 : 0;

  const activeLayer: 'SKIN' | 'MUSCLE' | 'BONE' =
    d < 0.25 ? 'SKIN' : d < 0.75 ? 'MUSCLE' : 'BONE';

  // Physical concentric & outer attachment radii
  const rGlass = goggle.radius;
  const rAperture = Math.max(48, rGlass - 20);
  const rInner = rGlass - 10;
  const rBezelMid = rGlass + 5;
  const rBezelOuter = rGlass + 10;

  // Outside attachments flush with outer bezel edge
  const rAttachIn = rGlass + 9.5;
  const rAttachOut = rGlass + 36;
  const rZoomWheel = rGlass + 22;

  // Dial angles & handle coordinates
  const depthDeg = DEPTH_START_DEG + d * (DEPTH_END_DEG - DEPTH_START_DEG);
  const depthThumb = polarPoint(goggle.x, goggle.y, rInner, depthDeg);

  const zoomRatio = clamp01((goggle.opticZoom - 1.0) / 2.0);
  const zoomDeg = ZOOM_START_DEG + zoomRatio * (ZOOM_END_DEG - ZOOM_START_DEG);
  const zoomThumb = polarPoint(goggle.x, goggle.y, rZoomWheel, zoomDeg);

  const pinPos = polarPoint(goggle.x, goggle.y, rGlass + 12, 90);
  const crownY = Math.max(-188, goggle.y - rGlass - 30);

  // Vintage left Tri-Layer shutter button geometry (180° outer left rim)
  const plungerRestX = goggle.x - rGlass - 28;
  const plungerShiftX = goggle.triLayerMode ? 5 : 0;

  function clientToSvgRaw(clientX: number, clientY: number): { x: number; y: number } | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    }
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * 1048 - 24,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * 1045 - 218,
    };
  }

  function getPointerAngleRad(clientX: number, clientY: number): number | null {
    const raw = clientToSvgRaw(clientX, clientY);
    if (!raw) return null;
    return Math.atan2(raw.y - goggle.y, raw.x - goggle.x);
  }

  function commitDepthRatio(ratio: number) {
    const nextDepth = Number(clamp01(ratio).toFixed(2));
    const notch = Math.round(nextDepth * 20);
    if (notch !== lastDepthNotchRef.current || nextDepth === 0 || nextDepth === 0.5 || nextDepth === 1) {
      lastDepthNotchRef.current = notch;
      studioFoley.playLayerPeelTick(nextDepth);
    }
    // Turning the inside rotary dial automatically pops the vintage Tri-Layer button back out
    onChange({ ...goggle, depth: nextDepth, triLayerMode: false });
  }

  function commitZoomRatio(ratio: number) {
    const nextZoom = Math.max(1.0, Math.min(3.0, Number((1.0 + clamp01(ratio) * 2.0).toFixed(2))));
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
      // Ignore synthetic events without active pointer capture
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
      // Ignore stale capture release
    }
    setDragZone('none');
  }

  const clearDragZone = () => setDragZone('none');

  const telemetryText = goggle.triLayerMode
    ? dragZone === 'zoom'
      ? `ALL 3 · ${goggle.opticZoom.toFixed(1)}×`
      : 'ALL 3 LAYERS · TRI-VIEW'
    : dragZone === 'depth'
      ? `PEEL · ${activeLayer} ${Math.round(d * 100)}%`
      : dragZone === 'zoom'
        ? `ZOOM · ${goggle.opticZoom.toFixed(1)}×`
        : `${activeLayer} LAYER`;

  const vernierAngles = Array.from({ length: 72 }, (_, i) => i * 5);
  const collarKnurlAngles = Array.from({ length: 48 }, (_, i) => i * 7.5 + (d - 0.5) * 40);
  const zoomKnurlAngles = Array.from({ length: 13 }, (_, i) => -27 + i * 4.5);

  return (
    <g
      data-testid="aether-goggle"
      data-x={goggle.x}
      data-y={goggle.y}
      data-depth={goggle.depth.toFixed(2)}
      data-trilayer={goggle.triLayerMode ? 'true' : 'false'}
      data-optic-zoom={goggle.opticZoom.toFixed(2)}
      className="select-none"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx={goggle.x} cy={goggle.y} r={rAperture} />
        </clipPath>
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
          <stop offset="0%" stopColor={goggle.triLayerMode ? '#FFD29E' : '#B64B41'} />
          <stop offset="45%" stopColor={goggle.triLayerMode ? '#E87A3E' : '#7D2A24'} />
          <stop offset="100%" stopColor={goggle.triLayerMode ? '#9E371E' : '#461511'} />
        </radialGradient>
      </defs>

      {/* =================================================================
       * APERTURE COMPOSITING (100% Pixel-Locked 3D WebGL Layer Captures)
       * ================================================================= */}
      <g clipPath={`url(#${clipId})`} pointerEvents="none">
        <circle cx={goggle.x} cy={goggle.y} r={rAperture + 4} fill="#F5EEDD" />

        <g
          transform={`translate(${goggle.x}, ${goggle.y}) scale(${goggle.opticZoom}) translate(${-goggle.x}, ${-goggle.y})`}
        >
          {goggle.triLayerMode && snapshots?.triLayerUrl ? (
            <image
              href={snapshots.triLayerUrl}
              x={-24}
              y={-218}
              width={1048}
              height={1045}
              opacity={1}
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <>
              {skinWeight > 0.02 && snapshots?.skinUrl && (
                <image
                  href={snapshots.skinUrl}
                  x={-24}
                  y={-218}
                  width={1048}
                  height={1045}
                  opacity={skinWeight}
                  preserveAspectRatio="xMidYMid meet"
                />
              )}

              {muscleWeight > 0.02 && snapshots?.muscleUrl && (
                <image
                  href={snapshots.muscleUrl}
                  x={-24}
                  y={-218}
                  width={1048}
                  height={1045}
                  opacity={muscleWeight}
                  preserveAspectRatio="xMidYMid meet"
                />
              )}

              {skelWeight > 0.02 && snapshots?.skeletonUrl && (
                <image
                  href={snapshots.skeletonUrl}
                  x={-24}
                  y={-218}
                  width={1048}
                  height={1045}
                  opacity={skelWeight}
                  preserveAspectRatio="xMidYMid meet"
                />
              )}
            </>
          )}
        </g>

        {/* Optical reticle & arched lens highlight inside aperture */}
        <line
          x1={goggle.x - rAperture + 12}
          y1={goggle.y}
          x2={goggle.x - 14}
          y2={goggle.y}
          stroke="rgba(140, 111, 62, 0.22)"
          strokeWidth={0.9}
        />
        <line
          x1={goggle.x + 14}
          y1={goggle.y}
          x2={goggle.x + rAperture - 12}
          y2={goggle.y}
          stroke="rgba(140, 111, 62, 0.22)"
          strokeWidth={0.9}
        />
        <line
          x1={goggle.x}
          y1={goggle.y - rAperture + 12}
          x2={goggle.x}
          y2={goggle.y - 14}
          stroke="rgba(140, 111, 62, 0.22)"
          strokeWidth={0.9}
        />
        <line
          x1={goggle.x}
          y1={goggle.y + 14}
          x2={goggle.x}
          y2={goggle.y + rAperture - 12}
          stroke="rgba(140, 111, 62, 0.22)"
          strokeWidth={0.9}
        />
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={9}
          fill="none"
          stroke={goggle.triLayerMode ? 'rgba(232, 122, 62, 0.42)' : 'rgba(184, 59, 75, 0.25)'}
          strokeWidth={0.9}
        />
        <path
          d={`M ${goggle.x - rAperture * 0.68} ${goggle.y - rAperture * 0.32} A ${rAperture * 0.8} ${rAperture * 0.8} 0 0 1 ${goggle.x - rAperture * 0.14} ${goggle.y - rAperture * 0.74}`}
          fill="none"
          stroke="rgba(255,255,255,0.48)"
          strokeWidth={2.8}
          strokeLinecap="round"
        />
      </g>

      {/* =================================================================
       * LEFT OUTSIDE VINTAGE MECHANICAL SHUTTER BUTTON: TRI-LAYER INSPECTION (180°)
       * Riveted antiqued-brass mounting lug + knurled brass plunger + crimson/amber enamel jewel
       * ================================================================= */}
      <g
        data-testid="aether-trilayer-btn"
        data-pressed={goggle.triLayerMode ? 'true' : 'false'}
        role="button"
        aria-label="Toggle simultaneous 3-layer inspection (T)"
        style={{ touchAction: 'none', cursor: 'pointer' }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          const nextActive = !goggle.triLayerMode;
          studioFoley.playTriLayerShutterClick(nextActive);
          onChange({ ...goggle, triLayerMode: nextActive });
        }}
      >
        {/* Riveted antiqued brass mounting lug welded flush to outer-left rim (158°..202°) */}
        <path
          d={describeHousingSector(goggle.x, goggle.y, rAttachIn, rGlass + 23.5, 158, 202)}
          fill={`url(#${leftLugGradId})`}
          stroke="#231D18"
          strokeWidth={1.35}
        />
        {[162.5, 197.5].map((rDeg) => {
          const rivet = polarPoint(goggle.x, goggle.y, rGlass + 16, rDeg);
          return (
            <circle
              key={`tri-rivet-${rDeg}`}
              cx={rivet.x}
              cy={rivet.y}
              r={2.3}
              fill="#FAF4E6"
              stroke="#231D18"
              strokeWidth={1}
            />
          );
        })}

        {/* Recessed dark mechanical collar bushing */}
        <rect
          x={goggle.x - rGlass - 25}
          y={goggle.y - 16}
          width={9}
          height={32}
          rx={2.5}
          fill={goggle.triLayerMode ? '#1F1812' : '#3C3024'}
          stroke="#231D18"
          strokeWidth={1.1}
        />

        {/* Depressible Vintage Brass & Crimson Enamel Shutter Plunger */}
        <g transform={`translate(${plungerShiftX}, 0)`}>
          {/* Machined stem */}
          <rect
            x={plungerRestX + 6}
            y={goggle.y - 10}
            width={11}
            height={20}
            fill="#8D6E3D"
            stroke="#231D18"
            strokeWidth={1.1}
          />
          {/* Knurled outer brass plunger barrel */}
          <rect
            x={plungerRestX - 18}
            y={goggle.y - 22}
            width={26}
            height={44}
            rx={6.5}
            fill={`url(#${brassGradId})`}
            stroke="#231D18"
            strokeWidth={1.4}
          />
          {/* Subtle knurl grip lines on outer cap rim */}
          {[-15, -10, -5, 0, 5, 10, 15].map((dy) => (
            <line
              key={`plunger-knurl-${dy}`}
              x1={plungerRestX - 16.5}
              y1={goggle.y + dy}
              x2={plungerRestX - 13}
              y2={goggle.y + dy}
              stroke="#4D391F"
              strokeWidth={1.15}
              opacity={0.78}
            />
          ))}

          {/* Recessed enamel indicator jewel (muted crimson OFF -> glowing amber-vermilion ON) */}
          {goggle.triLayerMode && (
            <circle
              cx={plungerRestX - 4}
              cy={goggle.y}
              r={14.5}
              fill="rgba(232, 122, 62, 0.28)"
            />
          )}
          <circle
            cx={plungerRestX - 4}
            cy={goggle.y}
            r={11.5}
            fill={`url(#${jewelGlowId})`}
            stroke="#231D18"
            strokeWidth={1.2}
          />
          {/* Specular enamel dot */}
          <circle
            cx={plungerRestX - 7.5}
            cy={goggle.y - 4}
            r={goggle.triLayerMode ? 2.2 : 1.5}
            fill="#FFF7E6"
            opacity={goggle.triLayerMode ? 0.92 : 0.55}
          />

          {/* Clean etched 3-stacked isometric diamond emblem (≡ 3 concentric layers) */}
          <g
            transform={`translate(${plungerRestX - 4}, ${goggle.y})`}
            fill="none"
            stroke="#FAF4E6"
            strokeWidth={1.2}
            strokeLinejoin="round"
            opacity={goggle.triLayerMode ? 0.98 : 0.85}
          >
            <polygon points="0,-6.5 6,-3.5 0,-0.5 -6,-3.5" fill={goggle.triLayerMode ? 'rgba(255,244,226,0.22)' : 'none'} />
            <polyline points="-5.8,0.2 0,3.1 5.8,0.2" />
            <polyline points="-5.8,3.6 0,6.5 5.8,3.6" />
          </g>
        </g>

        {/* Crisp tiny vertical engraved "3L" mark on the brass lug */}
        <text
          x={goggle.x - rGlass - 16}
          y={goggle.y + 30}
          textAnchor="middle"
          fill="#231D18"
          fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
          fontSize="7.5"
          fontWeight="800"
          letterSpacing="0.04em"
          opacity={0.82}
        >
          3L
        </text>

        {/* Generous invisible hit pad for effortless touch/mouse shutter click */}
        <rect
          x={plungerRestX - 24}
          y={goggle.y - 32}
          width={56}
          height={64}
          rx={10}
          fill="transparent"
        />
      </g>

      {/* =================================================================
       * RIGHT OUTSIDE ATTACHED ZOOM THUMB-WHEEL POD (-38°..+38°, flush on bezel)
       * ================================================================= */}
      <g>
        <path
          d={describeHousingSector(goggle.x, goggle.y, rAttachIn, rAttachOut, -38, 38)}
          fill={`url(#${rightPodGradId})`}
          stroke="#231D18"
          strokeWidth={1.35}
          pointerEvents="none"
        />
        <path
          d={describeArc(goggle.x, goggle.y, rAttachOut - 2, -36, 36, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={2.6}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {[-33, 33].map((rDeg) => {
          const rivet = polarPoint(goggle.x, goggle.y, rAttachIn + 5.5, rDeg);
          return (
            <circle
              key={`zm-rivet-${rDeg}`}
              cx={rivet.x}
              cy={rivet.y}
              r={2.4}
              fill="#FAF4E6"
              stroke="#231D18"
              strokeWidth={1}
              pointerEvents="none"
            />
          );
        })}

        {/* Dark recessed wheel well & curved knurled cobalt/brass thumb-wheel strip */}
        <path
          d={describeArc(goggle.x, goggle.y, rZoomWheel, -30, 30, 1)}
          fill="none"
          stroke="#1E2733"
          strokeWidth={12}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(goggle.x, goggle.y, rZoomWheel, -28, 28, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={8.5}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {zoomKnurlAngles.map((baseDeg, idx) => {
          const offset = (zoomRatio * 18) % 4.5;
          const kDeg = baseDeg - offset;
          if (kDeg < -27 || kDeg > 27) return null;
          const k1 = polarPoint(goggle.x, goggle.y, rZoomWheel - 4, kDeg);
          const k2 = polarPoint(goggle.x, goggle.y, rZoomWheel + 4, kDeg);
          return (
            <line
              key={`knurl-${idx}`}
              x1={k1.x}
              y1={k1.y}
              x2={k2.x}
              y2={k2.y}
              stroke="#EAD9B7"
              strokeWidth={1.3}
              opacity={0.78}
              pointerEvents="none"
            />
          );
        })}

        {/* Active zoom telemetry indicator arc */}
        <path
          d={describeArc(goggle.x, goggle.y, rZoomWheel - 7, zoomDeg, 30, 1)}
          fill="none"
          stroke="#355E8C"
          strokeWidth={2.5}
          strokeLinecap="round"
          pointerEvents="none"
        />

        {/* Wide invisible hit arc for Right Zoom Pod */}
        <path
          data-testid="aether-zoom-arc"
          d={describeArc(goggle.x, goggle.y, rZoomWheel, -38, 38, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={40}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) =>
            beginRotaryDrag('zoom', ZOOM_MID_RAD, ZOOM_SPAN_RAD, zoomRatio, false, e)
          }
          onPointerMove={(e) => moveRotaryDrag('zoom', ZOOM_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        />

        {/* Physical cobalt-and-brass zoom pointer lug moving along thumb-wheel */}
        <g
          data-testid="aether-zoom-thumb"
          transform={`translate(${zoomThumb.x}, ${zoomThumb.y}) rotate(${zoomDeg})`}
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) =>
            beginRotaryDrag('zoom', ZOOM_MID_RAD, ZOOM_SPAN_RAD, zoomRatio, true, e)
          }
          onPointerMove={(e) => moveRotaryDrag('zoom', ZOOM_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        >
          <rect
            x={-5.5}
            y={-5}
            width={13}
            height={10}
            rx={3}
            fill="#FAF4E6"
            stroke="#355E8C"
            strokeWidth={2.2}
          />
          <circle cx={1} cy={0} r={2} fill="#355E8C" />
        </g>
      </g>

      {/* =================================================================
       * OUTER BRUSHED-BRASS ASTROLABE BEZEL & 72 VERNIER TICKS
       * ================================================================= */}
      <g pointerEvents="none">
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={rBezelMid}
          fill="none"
          stroke={`url(#${brassGradId})`}
          strokeWidth={10}
        />
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={rBezelOuter}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.72}
          strokeWidth={1.35}
        />
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={rGlass}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.65}
          strokeWidth={1.2}
        />
        {vernierAngles.map((deg) => {
          const isMajor = deg % 45 === 0;
          const isMid = deg % 15 === 0;
          const p1 = polarPoint(goggle.x, goggle.y, rGlass + 1.5, deg);
          const p2 = polarPoint(
            goggle.x,
            goggle.y,
            rGlass + (isMajor ? 9.5 : isMid ? 6.5 : 4),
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
              strokeWidth={isMajor ? 1.3 : isMid ? 0.85 : 0.55}
              opacity={isMajor ? 0.78 : 0.44}
            />
          );
        })}
      </g>

      {/* =================================================================
       * DRAG ZONE 0: INNER CLEAR GLASS APERTURE (rAperture - 4, isolated from inner dial)
       * ================================================================= */}
      <circle
        data-testid="aether-glass-drag"
        cx={goggle.x}
        cy={goggle.y}
        r={rAperture - 4}
        fill="transparent"
        style={{
          touchAction: 'none',
          cursor: goggle.pinned ? 'default' : dragZone === 'lens' ? 'grabbing' : 'grab',
        }}
        onPointerDown={(e) => {
          if (goggle.pinned) return;
          e.stopPropagation();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore headless synthetic event limitations
          }
          const raw = clientToSvgRaw(e.clientX, e.clientY);
          grabOffsetRef.current = raw
            ? { dx: raw.x - goggle.x, dy: raw.y - goggle.y }
            : { dx: 0, dy: 0 };
          setDragZone('lens');
        }}
        onPointerMove={(e) => {
          if (dragZone !== 'lens' || goggle.pinned) return;
          e.stopPropagation();
          const raw = clientToSvgRaw(e.clientX, e.clientY);
          if (!raw) return;
          const nextX = Math.max(70, Math.min(930, Math.round(raw.x - grabOffsetRef.current.dx)));
          const nextY = Math.max(-125, Math.min(735, Math.round(raw.y - grabOffsetRef.current.dy)));
          onChange({ ...goggle, x: nextX, y: nextY });
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={clearDragZone}
      />

      {/* =================================================================
       * DRAG ZONE 1: INSIDE CONCENTRIC ROTARY LAYER COLLAR (rInner = rGlass - 10)
       * Rotating pops the vintage Tri-Layer button out & peels Skin <-> Muscle <-> Bone
       * ================================================================= */}
      <g>
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={rInner}
          fill="none"
          stroke={`url(#${innerCollarGradId})`}
          strokeOpacity={0.86}
          strokeWidth={19}
          pointerEvents="none"
        />
        <circle
          cx={goggle.x}
          cy={goggle.y}
          r={rAperture}
          fill="none"
          stroke="#231D18"
          strokeOpacity={0.72}
          strokeWidth={1.3}
          pointerEvents="none"
        />
        {collarKnurlAngles.map((deg, idx) => {
          const p1 = polarPoint(goggle.x, goggle.y, rAperture + 2, deg);
          const p2 = polarPoint(goggle.x, goggle.y, rGlass - 2.5, deg);
          return (
            <line
              key={`collar-knurl-${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#5A452A"
              strokeWidth={idx % 2 === 0 ? 1.15 : 0.75}
              opacity={idx % 2 === 0 ? 0.52 : 0.34}
              pointerEvents="none"
            />
          );
        })}

        {/* Recessed vermilion active peel track inside the collar (-142° .. depthDeg) */}
        <path
          d={describeArc(goggle.x, goggle.y, rInner, DEPTH_START_DEG, DEPTH_END_DEG, 1)}
          fill="none"
          stroke="rgba(35, 29, 24, 0.25)"
          strokeWidth={4.5}
          strokeLinecap="round"
          pointerEvents="none"
        />
        <path
          d={describeArc(goggle.x, goggle.y, rInner, DEPTH_START_DEG, depthDeg, 1)}
          fill="none"
          stroke={goggle.triLayerMode ? '#8C6F3E' : '#9B2C3B'}
          strokeWidth={3.6}
          strokeLinecap="round"
          pointerEvents="none"
        />

        {/* Wide invisible hit arc for inside layer rotary dial */}
        <path
          data-testid="aether-depth-ring"
          d={describeArc(goggle.x, goggle.y, rInner, DEPTH_START_DEG - 4, DEPTH_END_DEG + 4, 1)}
          fill="none"
          stroke="transparent"
          strokeWidth={30}
          strokeLinecap="round"
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) =>
            beginRotaryDrag('depth', DEPTH_MID_RAD, DEPTH_SPAN_RAD, d, false, e)
          }
          onPointerMove={(e) => moveRotaryDrag('depth', DEPTH_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        />

        {/* Cardinal detent pips: Skin (0.0), Muscle (0.5), Bone (1.0) */}
        {(
          [
            { id: 'skin', deg: DEPTH_START_DEG, depth: 0.0, active: !goggle.triLayerMode && d < 0.25 },
            { id: 'muscle', deg: -90, depth: 0.5, active: !goggle.triLayerMode && d >= 0.25 && d < 0.75 },
            { id: 'bone', deg: DEPTH_END_DEG, depth: 1.0, active: !goggle.triLayerMode && d >= 0.75 },
          ] as const
        ).map((pip) => {
          const pt = polarPoint(goggle.x, goggle.y, rInner, pip.deg);
          return (
            <circle
              key={pip.id}
              data-testid={`aether-depth-${pip.id}`}
              cx={pt.x}
              cy={pt.y}
              r={pip.active ? 5.8 : 4.6}
              fill={pip.active ? '#231D18' : '#FAF4E6'}
              stroke="#231D18"
              strokeWidth={1.35}
              style={{ touchAction: 'none', cursor: 'pointer' }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                commitDepthRatio(pip.depth);
              }}
            />
          );
        })}

        {/* Chunky brushed-brass & vermilion tactile thumb lug on the inside rotary dial */}
        <g
          data-testid="aether-depth-thumb"
          transform={`translate(${depthThumb.x}, ${depthThumb.y}) rotate(${depthDeg + 90})`}
          style={{ touchAction: 'none', cursor: 'grab' }}
          onPointerDown={(e) =>
            beginRotaryDrag('depth', DEPTH_MID_RAD, DEPTH_SPAN_RAD, d, true, e)
          }
          onPointerMove={(e) => moveRotaryDrag('depth', DEPTH_SPAN_RAD, e)}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={clearDragZone}
        >
          <rect
            x={-11}
            y={-11}
            width={22}
            height={22}
            rx={5}
            fill="#E8D2A4"
            stroke={goggle.triLayerMode ? '#6B5636' : '#9B2C3B'}
            strokeWidth={2.2}
          />
          <line x1={-6} y1={-4.5} x2={6} y2={-4.5} stroke="#231D18" strokeWidth={1.25} />
          <line x1={-6} y1={4.5} x2={6} y2={4.5} stroke="#231D18" strokeWidth={1.25} />
          <circle cx={0} cy={0} r={2.8} fill={goggle.triLayerMode ? '#6B5636' : '#9B2C3B'} />
        </g>
      </g>

      {/* =================================================================
       * SINGLE DYNAMIC CROWN TELEMETRY PILL (Pure SVG above top rim)
       * ================================================================= */}
      <g
        data-testid="aether-crown-pill"
        transform={`translate(${goggle.x}, ${crownY})`}
        pointerEvents="none"
      >
        <rect
          x={goggle.triLayerMode ? -96 : -74}
          y={-11}
          width={goggle.triLayerMode ? 192 : 148}
          height={22}
          rx={11}
          fill={goggle.triLayerMode ? 'rgba(252, 240, 224, 0.98)' : 'rgba(248, 242, 229, 0.96)'}
          stroke={goggle.triLayerMode ? 'rgba(184, 59, 75, 0.85)' : 'rgba(140, 111, 62, 0.78)'}
          strokeWidth={1.25}
        />
        <text
          x={0}
          y={3.5}
          textAnchor="middle"
          fill={
            dragZone === 'zoom'
              ? '#355E8C'
              : goggle.triLayerMode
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

      {/* =================================================================
       * BOTTOM RIM PIN LOCK LUG (Pure SVG, 90°)
       * ================================================================= */}
      <g
        data-testid="aether-pin-btn"
        transform={`translate(${pinPos.x}, ${pinPos.y})`}
        style={{ touchAction: 'none', cursor: 'pointer' }}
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
          r={13}
          fill={goggle.pinned ? '#B83B4B' : '#FAF4E6'}
          stroke="#231D18"
          strokeWidth={1.35}
        />
        <rect
          x={-4.2}
          y={-1}
          width={8.4}
          height={6.4}
          rx={1.4}
          fill="none"
          stroke={goggle.pinned ? '#FAF4E6' : '#231D18'}
          strokeWidth={1.35}
        />
        <path
          d={
            goggle.pinned
              ? 'M -2.5,-1 V -4 A 2.5,2.5 0 0 1 2.5,-4 V -1'
              : 'M -2.5,-1 V -4.5 A 2.5,2.5 0 0 1 2.3,-5.4'
          }
          fill="none"
          stroke={goggle.pinned ? '#FAF4E6' : '#231D18'}
          strokeWidth={1.35}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
