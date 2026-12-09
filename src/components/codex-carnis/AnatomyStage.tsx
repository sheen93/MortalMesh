'use client';

import React, { useEffect, useRef } from 'react';
import { renderAnatomyStage } from '@/lib/codex-carnis/proceduralPlates';
import type {
  AngleId,
  DofState,
  GravityLoad,
  LampState,
  LoadedPlateAssets,
  LoupeState,
  PaperTheme,
  PhysiqueMorph,
  PlateId,
} from '@/types/codexCarnis';

interface AnatomyStageProps {
  plateId: PlateId;
  angle: AngleId;
  dof: DofState;
  loupe: LoupeState;
  lamp: LampState;
  physique: PhysiqueMorph;
  gravity: GravityLoad;
  paperTheme: PaperTheme;
  assets: LoadedPlateAssets;
  swingProgress: number;
  sabotageActive: boolean;
  blindXrayLocked: boolean;
  showJointCascade: boolean;
  zoom: number;
  pan: { x: number; y: number };
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onStageClickNormalized?: (pt: { x: number; y: number }) => void;
  children?: React.ReactNode;
}

/**
 * Demand-rendered 2.5D anatomy folio canvas (0% idle GPU).
 * Redraws strictly inside useEffect when visual inputs change — zero background rAF loop.
 */
export function AnatomyStage({
  plateId,
  angle,
  dof,
  loupe,
  lamp,
  physique,
  gravity,
  paperTheme,
  assets,
  swingProgress,
  sabotageActive,
  blindXrayLocked,
  showJointCascade,
  zoom,
  pan,
  onCanvasReady,
  onStageClickNormalized,
  children,
}: AnatomyStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
  }, [onCanvasReady]);

  // Demand-driven render: fires ONLY when inputs change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPx = Math.round(1000 * dpr);
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderAnatomyStage({
      ctx,
      size: targetPx,
      plateId,
      angle,
      dof,
      loupe,
      lamp,
      physique,
      gravity,
      paperTheme,
      assets,
      swingProgress,
      sabotageActive,
      blindXrayLocked,
      showJointCascade,
    });
  }, [
    plateId,
    angle,
    dof,
    loupe,
    lamp,
    physique,
    gravity,
    paperTheme,
    assets,
    swingProgress,
    sabotageActive,
    blindXrayLocked,
    showJointCascade,
  ]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!onStageClickNormalized) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 1000;
    const ny = ((e.clientY - rect.top) / rect.height) * 1000;
    if (nx >= 0 && nx <= 1000 && ny >= 0 && ny <= 1000) {
      onStageClickNormalized({ x: Math.round(nx), y: Math.round(ny) });
    }
  }

  return (
    <div
      className="relative aspect-square h-full max-h-[82vh] w-auto max-w-[92vw] select-none overflow-hidden rounded-[6px] shadow-[0_24px_70px_rgba(0,0,0,0.62)]"
      style={{
        backgroundColor: 'var(--paper-bg)',
        border: '1px solid var(--paper-border)',
      }}
    >
      {/* Zoom & Pan unified 1000x1000 stage */}
      <div
        onPointerDown={handlePointerDown}
        className="relative h-full w-full origin-center transition-transform duration-75 ease-out"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="Codex Carnis interactive anatomical folio"
        />

        {/* Unbaked Vellum subtle procedural paper tooth */}
        <div className="vellum-grain pointer-events-none absolute inset-0" />

        {/* Hairline brass inner drafting border */}
        <div className="pointer-events-none absolute inset-3 rounded-[2px] border border-brass-aged/25" />

        {/* Normalized 0..1000 vector/instrument overlays */}
        <div className="pointer-events-none absolute inset-0">{children}</div>
      </div>
    </div>
  );
}
