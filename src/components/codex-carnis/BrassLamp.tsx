'use client';

import React, { useState } from 'react';
import { RotateCcw, Sun } from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { StudyLightState } from '@/types/codexCarnis';

interface BrassLampProps {
  lamp: StudyLightState;
  onChange: (next: StudyLightState) => void;
  stageRectRef: React.RefObject<HTMLDivElement | null>;
  onDragActiveChange?: (dragging: boolean) => void;
}

export const DEFAULT_STUDY_LIGHT_POS = { nx: 0.82, ny: 0.16 };

export function BrassLamp({
  lamp,
  onChange,
  stageRectRef,
  onDragActiveChange,
}: BrassLampProps) {
  const [dragging, setDragging] = useState(false);

  if (!lamp.active) return null;

  function updateFromClient(clientX: number, clientY: number) {
    const el = stageRectRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0.06, Math.min(0.94, (clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.06, Math.min(0.92, (clientY - rect.top) / Math.max(1, rect.height)));
    onChange({
      active: true,
      nx: Number(nx.toFixed(3)),
      ny: Number(ny.toFixed(3)),
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events in headless environments
    }
    setDragging(true);
    onDragActiveChange?.(true);
    studioFoley.playBrassClick();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore stale release
    }
    setDragging(false);
    onDragActiveChange?.(false);
  }

  function handlePark() {
    studioFoley.playBrassClick();
    onChange({
      active: true,
      nx: DEFAULT_STUDY_LIGHT_POS.nx,
      ny: DEFAULT_STUDY_LIGHT_POS.ny,
    });
  }

  const azDeg = Math.round(
    (Math.atan2(lamp.ny - 0.5, lamp.nx - 0.5) * 180) / Math.PI,
  );

  return (
    <div
      data-testid="study-light-overlay"
      className="pointer-events-none absolute inset-0 z-20"
    >
      {/* Subtle raking-light direction ray */}
      <svg
        data-testid="study-light-ray"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <line
          x1={lamp.nx * 1000}
          y1={lamp.ny * 1000}
          x2={500}
          y2={500}
          stroke="var(--cc-brass)"
          strokeOpacity={0.48}
          strokeWidth={1.6}
          strokeDasharray="6 6"
        />
      </svg>

      {/* Draggable Antiqued Brass Sun Puck */}
      <div
        data-testid="study-light-puck"
        data-nx={lamp.nx}
        data-ny={lamp.ny}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={handlePark}
        title="Drag Study Light puck to sweep 3D raking key light & Notan shadow terminator. Double-click to reset."
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 select-none transition-transform ${
          dragging ? 'scale-110 cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          left: `${lamp.nx * 100}%`,
          top: `${lamp.ny * 100}%`,
          touchAction: 'none',
        }}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#D4AF6A] bg-[#C98B32] text-[#1E1710] shadow-[0_0_24px_rgba(201,139,50,0.65)]">
          <Sun className="h-5 w-5" />
        </div>

        <div className="glass-pill mt-1 flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#F5EEDD] shadow-md">
          <span>RAKE {azDeg}°</span>
          <button
            type="button"
            data-testid="study-light-reset-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              handlePark();
            }}
            title="Reset Study Light to neutral studio rake"
            className="text-[#E6C584] hover:text-white"
          >
            <RotateCcw className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
