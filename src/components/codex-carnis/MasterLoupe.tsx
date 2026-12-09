'use client';

import React, { useRef, useState } from 'react';
import { Lock, Unlock, Crosshair, Layers, Contrast, Scissors } from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { CrossSectionSlice, LoupeMode, LoupeState } from '@/types/codexCarnis';

interface MasterLoupeProps {
  loupe: LoupeState;
  onChange: (next: LoupeState) => void;
  crossSections: CrossSectionSlice[];
  stageRectRef: React.RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  is3DMode?: boolean;
}

const MODE_OPTIONS: Array<{ id: LoupeMode; label: string; short: string; icon: React.ReactNode }> = [
  { id: 'xray', label: 'X-Ray Depth', short: 'X-Ray', icon: <Layers className="h-3.5 w-3.5" /> },
  {
    id: 'edge-hierarchy',
    label: 'Edge Scanner',
    short: 'Edges',
    icon: <Crosshair className="h-3.5 w-3.5" />,
  },
  { id: 'notan', label: '2-Value Notan', short: 'Notan', icon: <Contrast className="h-3.5 w-3.5" /> },
  {
    id: 'caliper',
    label: 'Cross-Section Caliper',
    short: 'Slice',
    icon: <Scissors className="h-3.5 w-3.5" />,
  },
];

export function MasterLoupe({
  loupe,
  onChange,
  crossSections,
  stageRectRef,
  disabled = false,
  is3DMode = false,
}: MasterLoupeProps) {
  const [dragging, setDragging] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  const dragOffset = useRef({ dx: 0, dy: 0 });

  if (disabled) return null;

  if (is3DMode) {
    const label3d =
      loupe.depth <= 0.04 ? 'MUSCLE' : loupe.depth >= 0.96 ? 'SKELETON' : 'X-RAY PEEL';
    const effectiveMode3d: 'xray' | 'notan' = loupe.mode === 'notan' ? 'notan' : 'xray';

    return (
      <div
        data-testid="master-loupe-3d"
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="glass-pill pointer-events-auto absolute bottom-3 left-3 z-20 w-56 max-w-[60vw] rounded-xl p-2.5 text-[11px] text-vellum-warm shadow-2xl"
      >
        <div className="mb-1.5 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="loupe-mode-xray"
              onClick={() => {
                studioFoley.playBrassClick();
                onChange({ ...loupe, mode: 'xray' });
              }}
              className={`flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] transition ${
                effectiveMode3d === 'xray'
                  ? 'bg-brass-aged font-semibold text-walnut-deep'
                  : 'text-vellum-warm/75 hover:bg-white/10'
              }`}
            >
              <Layers className="h-3 w-3" />
              <span>X-Ray</span>
            </button>
            <button
              type="button"
              data-testid="loupe-mode-notan"
              onClick={() => {
                studioFoley.playBrassClick();
                onChange({ ...loupe, mode: 'notan' });
              }}
              className={`flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[10px] transition ${
                effectiveMode3d === 'notan'
                  ? 'bg-brass-aged font-semibold text-walnut-deep'
                  : 'text-vellum-warm/75 hover:bg-white/10'
              }`}
            >
              <Contrast className="h-3 w-3" />
              <span>Notan</span>
            </button>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-wider text-brass-aged">
            {label3d}
          </span>
        </div>

        <label className="block">
          <div className="flex justify-between font-mono text-[9px] text-vellum-warm/80">
            <span>Muscle → Skeleton</span>
            <span className="text-brass-aged">{Math.round(loupe.depth * 100)}%</span>
          </div>
          <input
            type="range"
            data-testid="loupe-depth-slider"
            min={0}
            max={100}
            value={Math.round(loupe.depth * 100)}
            onChange={(e) => onChange({ ...loupe, depth: Number(e.target.value) / 100 })}
            className="h-1 w-full accent-brass-aged"
          />
        </label>
      </div>
    );
  }

  const activeSlice =
    loupe.mode === 'caliper'
      ? crossSections.find((s) => s.id === loupe.activeSliceId) ?? crossSections[0] ?? null
      : null;

  function toNormalized(clientX: number, clientY: number): { x: number; y: number } {
    const el = stageRectRef.current;
    if (!el) return { x: loupe.x, y: loupe.y };
    const rect = el.getBoundingClientRect();
    const x = Math.max(80, Math.min(920, ((clientX - rect.left) / rect.width) * 1000));
    const y = Math.max(80, Math.min(920, ((clientY - rect.top) / rect.height) * 1000));
    return { x, y };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (loupe.pinned) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormalized(e.clientX, e.clientY);
    dragOffset.current = { dx: loupe.x - pt.x, dy: loupe.y - pt.y };
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || loupe.pinned) return;
    e.stopPropagation();
    const pt = toNormalized(e.clientX, e.clientY);
    let nx = Math.max(80, Math.min(920, pt.x + dragOffset.current.dx));
    let ny = Math.max(80, Math.min(920, pt.y + dragOffset.current.dy));

    // In Caliper mode, snap smoothly to nearest cross-section checkpoint
    let nextSliceId = loupe.activeSliceId;
    if (loupe.mode === 'caliper' && crossSections.length > 0) {
      let nearest = crossSections[0]!;
      let bestDist = Math.abs(ny - nearest.yNormalized);
      for (const s of crossSections) {
        const d = Math.abs(ny - s.yNormalized);
        if (d < bestDist) {
          bestDist = d;
          nearest = s;
        }
      }
      if (bestDist < 90) {
        ny = nearest.yNormalized;
        nx = (nearest.xStart + nearest.xEnd) / 2;
        if (nextSliceId !== nearest.id) {
          studioFoley.playBrassClick();
          nextSliceId = nearest.id;
        }
      }
    }

    onChange({ ...loupe, x: Math.round(nx), y: Math.round(ny), activeSliceId: nextSliceId });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    e.stopPropagation();
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.stopPropagation();
    const delta = e.deltaY > 0 ? 0.06 : -0.06;
    const nextDepth = Math.max(0, Math.min(1, Number((loupe.depth + delta).toFixed(2))));
    if (
      (loupe.depth < 0.5 && nextDepth >= 0.5) ||
      (loupe.depth > 0.5 && nextDepth <= 0.5) ||
      nextDepth === 0 ||
      nextDepth === 1
    ) {
      studioFoley.playBrassClick();
    }
    onChange({ ...loupe, depth: nextDepth });
  }

  const depthLabel =
    loupe.depth < 0.25 ? 'SKIN' : loupe.depth < 0.75 ? 'MUSCLE' : 'SKELETON';
  const formLabel = loupe.formDial < 45 ? 'GROUP FORMS' : 'ANATOMICAL DETAIL';

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Horizontal Brass Caliper Slice Beam */}
      {loupe.mode === 'caliper' && activeSlice && (
        <svg viewBox="0 0 1000 1000" className="pointer-events-none absolute inset-0 h-full w-full">
          <line
            x1={activeSlice.xStart - 50}
            y1={activeSlice.yNormalized}
            x2={activeSlice.xEnd + 50}
            y2={activeSlice.yNormalized}
            stroke="#B5945B"
            strokeWidth={3}
            strokeDasharray="10 5"
          />
          <circle cx={activeSlice.xStart - 50} cy={activeSlice.yNormalized} r={6} fill="#B5945B" />
          <circle cx={activeSlice.xEnd + 50} cy={activeSlice.yNormalized} r={6} fill="#B5945B" />
        </svg>
      )}

      {/* Draggable Brass Optical Ring */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-shadow ${
          loupe.pinned ? 'cursor-default' : dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          left: `${loupe.x / 10}%`,
          top: `${loupe.y / 10}%`,
          width: `${(loupe.radius * 2) / 10}%`,
          height: `${(loupe.radius * 2) / 10}%`,
          boxShadow:
            '0 0 0 4px rgba(181, 148, 91, 0.92), 0 0 0 7px rgba(28, 23, 20, 0.78), 0 14px 36px rgba(0,0,0,0.45)',
        }}
      >
        {/* Subtle engraved brass calibration ticks */}
        <svg viewBox="0 0 200 200" className="pointer-events-none h-full w-full">
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke="rgba(181, 148, 91, 0.55)"
            strokeWidth="1.2"
            strokeDasharray="3 9"
          />
          {/* Form Dial progress arc on outer brass rim */}
          <circle
            cx="100"
            cy="100"
            r="98"
            fill="none"
            stroke="#B5945B"
            strokeWidth="3"
            strokeDasharray={`${(loupe.formDial / 100) * 615} 615`}
            transform="rotate(-90 100 100)"
          />
          {/* Subtle glass glint */}
          <path
            d="M36,64 A78,78 0 0,1 82,26"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>

        {/* Top Micro-Telemetry Badge */}
        <div className="glass-pill absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-vellum-warm">
          <span className="text-brass-aged">{depthLabel}</span>
          <span className="opacity-40">·</span>
          <span>{Math.round(loupe.depth * 100)}%</span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              studioFoley.playBrassClick();
              onChange({ ...loupe, pinned: !loupe.pinned });
            }}
            title={loupe.pinned ? 'Unpin Loupe' : 'Pin Loupe for stylus DoF scrubbing'}
            className="ml-1 text-brass-aged transition hover:text-vellum-warm"
          >
            {loupe.pinned ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
          </button>
        </div>

        {/* Attached On-Ring Tactile Dial Cluster */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="glass-pill absolute -bottom-2 left-1/2 z-20 w-56 -translate-x-1/2 translate-y-full rounded-xl p-2.5 text-[11px] text-vellum-warm shadow-2xl"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1">
              {MODE_OPTIONS.map((m) => {
                const disabledCaliper = m.id === 'caliper' && crossSections.length === 0;
                const active = loupe.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={disabledCaliper}
                    title={disabledCaliper ? 'Available on Plate II checkpoints' : m.label}
                    onClick={() => {
                      studioFoley.playBrassClick();
                      const firstSlice = crossSections[0];
                      onChange({
                        ...loupe,
                        mode: m.id,
                        activeSliceId: m.id === 'caliper' ? (firstSlice?.id ?? null) : null,
                        y: m.id === 'caliper' && firstSlice ? firstSlice.yNormalized : loupe.y,
                      });
                    }}
                    className={`flex items-center gap-1 rounded-md px-1.5 py-1 font-mono text-[10px] transition ${
                      active
                        ? 'bg-brass-aged text-walnut-deep font-semibold'
                        : 'text-vellum-warm/75 hover:bg-white/10'
                    } disabled:opacity-30`}
                  >
                    {m.icon}
                    <span>{m.short}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className="font-mono text-[10px] text-brass-aged hover:underline"
            >
              {controlsOpen ? '−' : '+'}
            </button>
          </div>

          {controlsOpen && (
            <div className="space-y-1.5 pt-1">
              {/* Inner Depth Dial */}
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-vellum-warm/80">
                  <span>Depth Peel</span>
                  <span className="text-brass-aged">{depthLabel}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(loupe.depth * 100)}
                  onChange={(e) =>
                    onChange({ ...loupe, depth: Number(e.target.value) / 100 })
                  }
                  className="h-1 w-full accent-brass-aged"
                />
              </label>

              {/* Outer Brass Rim Form Dial */}
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-vellum-warm/80">
                  <span>Form Dial</span>
                  <span className="text-brass-aged">{Math.round(loupe.formDial)}% · {formLabel}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={loupe.formDial}
                  onChange={(e) =>
                    onChange({ ...loupe, formDial: Number(e.target.value) })
                  }
                  className="h-1 w-full accent-brass-aged"
                />
              </label>

              {/* Opacity Feathering */}
              <label className="block">
                <div className="flex justify-between font-mono text-[10px] text-vellum-warm/70">
                  <span>Opacity Feather</span>
                  <span>{Math.round(loupe.feather * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(loupe.feather * 100)}
                  onChange={(e) =>
                    onChange({ ...loupe, feather: Number(e.target.value) / 100 })
                  }
                  className="h-1 w-full accent-silver-teal"
                />
              </label>

              {/* Cross-Section Slice Switcher when in Caliper Mode */}
              {loupe.mode === 'caliper' && crossSections.length > 0 && (
                <div className="flex gap-1 pt-1">
                  {crossSections.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        studioFoley.playBrassClick();
                        onChange({
                          ...loupe,
                          activeSliceId: s.id,
                          y: s.yNormalized,
                          x: Math.round((s.xStart + s.xEnd) / 2),
                        });
                      }}
                      className={`flex-1 rounded border px-1.5 py-1 font-mono text-[10px] ${
                        activeSlice?.id === s.id
                          ? 'border-brass-aged bg-brass-aged/20 text-vellum-warm'
                          : 'border-white/15 text-vellum-warm/70'
                      }`}
                    >
                      {s.label.replace(' Slice', '')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Attached Circular Schematic MRI-Style Cross-Section Popup */}
        {loupe.mode === 'caliper' && activeSlice && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="glass-pill absolute left-full top-1/2 ml-4 w-56 -translate-y-1/2 rounded-2xl p-3 shadow-2xl"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-serif text-sm font-semibold text-vellum-warm">
                {activeSlice.label}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-widest text-brass-aged">
                Caliper MRI
              </span>
            </div>
            <svg viewBox="0 0 200 200" className="mx-auto my-1 h-36 w-36 rounded-full bg-vellum-warm/95 p-1">
              {activeSlice.compartments.map((c) => (
                <path
                  key={c.id}
                  d={c.path}
                  fill={c.color}
                  fillOpacity={c.isFat ? 0.35 : c.isBone ? 0.92 : 0.72}
                  stroke="#1E1B18"
                  strokeWidth={c.isBone ? 2 : 1.2}
                >
                  <title>{loupe.formDial < 45 ? c.groupName : c.name}</title>
                </path>
              ))}
            </svg>
            <p className="mt-1.5 text-[11px] leading-snug text-vellum-warm/85">
              {activeSlice.clinicalNote}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {activeSlice.compartments.slice(0, 4).map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px]"
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {loupe.formDial < 45 ? c.groupName : c.name.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
