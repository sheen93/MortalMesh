'use client';

import React, { useState } from 'react';
import { Sun, RotateCcw } from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { LampState } from '@/types/codexCarnis';

interface BrassLampProps {
  lamp: LampState;
  onChange: (next: LampState) => void;
  stageRectRef: React.RefObject<HTMLDivElement | null>;
}

const PARKED_POS = { x: 890, y: 110 };

export function BrassLamp({ lamp, onChange, stageRectRef }: BrassLampProps) {
  const [dragging, setDragging] = useState(false);

  function updateFromClient(clientX: number, clientY: number) {
    const el = stageRectRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(40, Math.min(960, ((clientX - rect.left) / rect.width) * 1000));
    const ny = Math.max(40, Math.min(960, ((clientY - rect.top) / rect.height) * 1000));
    const nearCorner = Math.hypot(nx - PARKED_POS.x, ny - PARKED_POS.y) < 55;
    onChange({
      x: nearCorner ? PARKED_POS.x : Math.round(nx),
      y: nearCorner ? PARKED_POS.y : Math.round(ny),
      active: !nearCorner,
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    if (!lamp.active) {
      studioFoley.playBrassClick();
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    e.stopPropagation();
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
    if (!lamp.active) {
      studioFoley.playBrassClick();
    }
  }

  function handlePark() {
    studioFoley.playBrassClick();
    onChange({ x: PARKED_POS.x, y: PARKED_POS.y, active: false });
  }

  const azDeg = Math.round((Math.atan2(lamp.y - 500, lamp.x - 500) * 180) / Math.PI);

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Subtle raking-light direction ray when active */}
      {lamp.active && (
        <svg viewBox="0 0 1000 1000" className="pointer-events-none absolute inset-0 h-full w-full">
          <line
            x1={lamp.x}
            y1={lamp.y}
            x2={500}
            y2={500}
            stroke="rgba(181, 148, 91, 0.42)"
            strokeWidth={1.6}
            strokeDasharray="6 6"
          />
        </svg>
      )}

      {/* Draggable Brass Sun Handle */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handlePark}
        title="Drag Brass Lamp to sweep raking light. Double-click or drag to corner magnet for neutral study light."
        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-shadow ${
          dragging ? 'cursor-grabbing scale-110' : 'cursor-grab'
        }`}
        style={{
          left: `${lamp.x / 10}%`,
          top: `${lamp.y / 10}%`,
        }}
      >
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-xl transition ${
            lamp.active
              ? 'border-amber-spiral bg-brass-aged text-walnut-deep shadow-[0_0_24px_rgba(201,139,50,0.65)]'
              : 'border-brass-aged/80 bg-walnut-deep/90 text-brass-aged hover:bg-walnut-deep'
          }`}
        >
          <Sun className="h-5 w-5" />
        </div>

        <div className="glass-pill mt-1 flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9px] text-vellum-warm">
          <span>{lamp.active ? `RAKE ${azDeg}°` : 'STUDY LIGHT'}</span>
          {lamp.active && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handlePark}
              title="Return to corner magnet"
              className="text-brass-aged hover:text-vellum-warm"
            >
              <RotateCcw className="h-2.5 w-2.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
