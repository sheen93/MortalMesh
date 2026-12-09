'use client';

import React, { useState } from 'react';
import { Link2, Dumbbell, UserCheck, AlertTriangle } from '@/components/codex-carnis/CodexIcons';
import { computeScapulohumeralRhythm } from '@/data/codex-carnis/shoulderArmPack';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  AngleId,
  BonyLandmarkPin,
  DofState,
  GravityLoad,
  LoupeState,
  PhysiqueMorph,
  PlateSpec,
} from '@/types/codexCarnis';

interface JointControlsOverlayProps {
  plate: PlateSpec;
  angle: AngleId;
  dof: DofState;
  loupe: LoupeState;
  physique: PhysiqueMorph;
  gravity: GravityLoad;
  showJointCascade: boolean;
  hideLandmarks?: boolean;
  is3DMode?: boolean;
  onDofChange: (next: DofState) => void;
  onPhysiqueChange: (next: PhysiqueMorph) => void;
  onGravityChange: (next: GravityLoad) => void;
  onToggleCascade: () => void;
}

export function JointControlsOverlay({
  plate,
  angle,
  dof,
  loupe,
  physique,
  gravity,
  showJointCascade,
  hideLandmarks = false,
  is3DMode = false,
  onDofChange,
  onPhysiqueChange,
  onGravityChange,
  onToggleCascade,
}: JointControlsOverlayProps) {
  const [hoveredPin, setHoveredPin] = useState<BonyLandmarkPin | null>(null);
  const [boneStopAlert, setBoneStopAlert] = useState<string | null>(null);
  const [harpDragging, setHarpDragging] = useState<'biceps' | 'triceps' | null>(null);

  const visibleLandmarks = plate.landmarks.filter((l) => l.angles.includes(angle));
  const kin = computeScapulohumeralRhythm(dof.elevationDeg);
  const muscleVisible = loupe.depth >= 0.22 && loupe.depth <= 0.85;

  function triggerBoneStop(msg: string) {
    studioFoley.playBoneStopClack();
    setBoneStopAlert(msg);
    setTimeout(() => {
      setBoneStopAlert((curr) => (curr === msg ? null : curr));
    }, 2400);
  }

  function handleElevationChange(val: number) {
    if (val >= 180) {
      triggerBoneStop(
        'Acromial Bone-Stop at 180° — greater tubercle locks against coracoacromial arch.',
      );
      onDofChange({ ...dof, elevationDeg: 180 });
      return;
    }
    onDofChange({ ...dof, elevationDeg: val });
  }

  function handleElbowChange(val: number) {
    if (val <= 0) {
      triggerBoneStop(
        'Olecranon Hard-Lock at 0° — ulnar beak seats solidly in the humeral olecranon fossa.',
      );
      onDofChange({ ...dof, elbowDeg: 0 });
      return;
    }
    onDofChange({ ...dof, elbowDeg: val });
  }

  function handleHarpPointerMove(e: React.PointerEvent<SVGCircleElement>) {
    if (!harpDragging) return;
    e.stopPropagation();
    const dy = -e.movementY;
    const delta = harpDragging === 'biceps' ? dy * 1.4 : -dy * 1.4;
    const nextElbow = Math.max(0, Math.min(145, Math.round(dof.elbowDeg + delta)));
    handleElbowChange(nextElbow);
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* SVG Layer: Contextual DoF Degree Arcs, Self-Palpation Pins & Tendon Harp (2.5D Plate only) */}
      {!is3DMode && (
        <svg viewBox="0 0 1000 1000" className="pointer-events-none absolute inset-0 h-full w-full">
        {/* Plate I Contextual Elevation Degree Arc */}
        {plate.id === 'plate-1' && (
          <g opacity={0.82}>
            <path
              d="M560,465 A155,155 0 0,0 560,155"
              fill="none"
              stroke="#B5945B"
              strokeWidth={1.6}
              strokeDasharray="5 5"
            />
            <circle cx={560} cy={310} r={5} fill="#B93A32" />
            <text
              x={728}
              y={308}
              fill="#B5945B"
              fontFamily="ui-monospace, monospace"
              fontSize="16"
              fontWeight="600"
            >
              {dof.elevationDeg}°
            </text>
          </g>
        )}

        {/* Plate II Contextual Elbow & Pronation Arcs + Interactive Tendon Harp */}
        {plate.id === 'plate-2' && (
          <g>
            <path
              d="M472,610 A132,132 0 0,0 604,478"
              fill="none"
              stroke="#B5945B"
              strokeWidth={1.6}
              strokeDasharray="5 5"
            />
            {/* Tendon Harp Interactive Muscle Belly Pull Handles (Active when Muscle layer visible) */}
            {plate.supportsTendonHarp && muscleVisible && (
              <g>
                {/* Biceps Pull Cable */}
                <line
                  x1={452}
                  y1={200}
                  x2={466}
                  y2={495}
                  stroke="#C76743"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                />
                <circle
                  cx={436}
                  cy={338}
                  r={18}
                  fill="#C76743"
                  fillOpacity={0.88}
                  stroke="#F3ECE0"
                  strokeWidth={2.5}
                  className="pointer-events-auto cursor-ns-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setHarpDragging('biceps');
                    studioFoley.playBrassClick();
                  }}
                  onPointerMove={handleHarpPointerMove}
                  onPointerUp={(e) => {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                    setHarpDragging(null);
                  }}
                />
                <text
                  x={354}
                  y={342}
                  fill="#C76743"
                  fontFamily="ui-monospace, monospace"
                  fontSize="13"
                  fontWeight="700"
                >
                  PULL BICEPS ↑
                </text>

                {/* Triceps Pull Cable */}
                <line
                  x1={492}
                  y1={200}
                  x2={498}
                  y2={488}
                  stroke="#3E638C"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                />
                <circle
                  cx={508}
                  cy={338}
                  r={18}
                  fill="#3E638C"
                  fillOpacity={0.88}
                  stroke="#F3ECE0"
                  strokeWidth={2.5}
                  className="pointer-events-auto cursor-ns-resize"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setHarpDragging('triceps');
                    studioFoley.playBrassClick();
                  }}
                  onPointerMove={handleHarpPointerMove}
                  onPointerUp={(e) => {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                    setHarpDragging(null);
                  }}
                />
                <text
                  x={534}
                  y={342}
                  fill="#3E638C"
                  fontFamily="ui-monospace, monospace"
                  fontSize="13"
                  fontWeight="700"
                >
                  PULL TRICEPS ↓
                </text>
              </g>
            )}
          </g>
        )}

        {/* Quiet Self-Palpation Bony Landmark Pins */}
        {!hideLandmarks &&
          visibleLandmarks.map((pin) => {
            const active = hoveredPin?.id === pin.id;
            return (
              <g key={pin.id} className="pointer-events-auto cursor-pointer">
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={active ? 14 : 9}
                  fill="#B93A32"
                  fillOpacity={active ? 0.28 : 0.14}
                  onPointerEnter={() => setHoveredPin(pin)}
                  onPointerLeave={() => setHoveredPin(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    studioFoley.playBrassClick();
                    setHoveredPin(active ? null : pin);
                  }}
                />
                <circle
                  cx={pin.x}
                  cy={pin.y}
                  r={4.2}
                  fill={pin.invariant ? '#B93A32' : '#C76743'}
                  stroke="#F3ECE0"
                  strokeWidth={1.4}
                  pointerEvents="none"
                />
              </g>
            );
          })}
        </svg>
      )}

      {/* Self-Palpation Tooltip Card */}
      {hoveredPin && !hideLandmarks && !is3DMode && (
        <div
          className="glass-pill pointer-events-none absolute z-30 max-w-xs -translate-x-1/2 -translate-y-full rounded-xl p-2.5 text-vellum-warm shadow-xl"
          style={{
            left: `${hoveredPin.x / 10}%`,
            top: `${Math.max(14, hoveredPin.y / 10 - 2.5)}%`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-serif text-sm font-semibold">
              {loupe.formDial < 45 ? hoveredPin.groupName : hoveredPin.name}
            </span>
            <span className="rounded bg-vermilion-bone/30 px-1.5 py-0.5 font-mono text-[9px] uppercase text-apricot-fat">
              {hoveredPin.invariant ? 'Invariant Bone' : 'Soft Landmark'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-vellum-warm/85">
            {hoveredPin.palpationCue}
          </p>
        </div>
      )}

      {/* Crimson Bone-Stop Hard-Lock Banner */}
      {boneStopAlert && (
        <div className="bone-stop-pulse pointer-events-none absolute left-1/2 top-4 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-vermilion-bone bg-vermilion-bone/90 px-4 py-1.5 font-mono text-[11px] font-medium text-white shadow-xl">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{boneStopAlert}</span>
        </div>
      )}

      {/* Compact Bottom-Right Contextual Biomechanics Dock */}
      {(plate.joints.length > 0 || (!is3DMode && (plate.supportsFleshMorph || plate.supportsGravityLoad))) && (
        <div
          data-testid="dof-controls-dock"
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="glass-pill pointer-events-auto absolute bottom-3 right-3 z-20 w-64 max-w-[60vw] space-y-2 rounded-xl p-3 text-vellum-warm shadow-2xl"
        >
          {/* Plate I: Arm Elevation 0-180° + 2:1 Rhythm Readout */}
          {plate.id === 'plate-1' && (
            <>
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
                  <span className="uppercase tracking-wider text-brass-aged">Arm Elevation</span>
                  <span className={dof.elevationDeg >= 180 ? 'text-vermilion-bone font-bold' : ''}>
                    {dof.elevationDeg}° {dof.elevationDeg >= 180 ? '· LOCK' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="dof-elevation-slider"
                  min={0}
                  max={185}
                  value={dof.elevationDeg}
                  onChange={(e) => handleElevationChange(Number(e.target.value))}
                  className="h-1.5 w-full accent-vermilion-bone"
                />
                <div className="mt-1 grid grid-cols-3 gap-1 rounded bg-black/30 p-1.5 font-mono text-[9px] text-vellum-warm/80">
                  <div>GH {kin.glenohumeralDeg}°</div>
                  <div>SCAP {kin.scapularUpwardDeg}°</div>
                  <div>CLAV {kin.clavicleElevationDeg}°</div>
                </div>
              </div>

              {/* Joint Connection Cascade + Flesh-Shifter Morph (2.5D Plate only) */}
              {!is3DMode && (
                <div className="flex items-center justify-between gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onToggleCascade();
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                      showJointCascade
                        ? 'border-vermilion-bone bg-vermilion-bone/30 text-white'
                        : 'border-white/15 text-vellum-warm/75 hover:bg-white/10'
                    }`}
                  >
                    <Link2 className="h-3 w-3" /> SC→GH
                  </button>

                  <div className="flex items-center gap-0.5 rounded-md border border-white/15 p-0.5 font-mono text-[9px]">
                    <UserCheck className="mx-1 h-3 w-3 text-brass-aged" />
                    {(['lean', 'fuller', 'aging'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          studioFoley.playBrassClick();
                          onPhysiqueChange(m);
                        }}
                        className={`rounded px-1.5 py-0.5 capitalize ${
                          physique === m
                            ? 'bg-brass-aged text-walnut-deep font-semibold'
                            : 'text-vellum-warm/70 hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Plate II: Elbow Hinge (0-145°) + Radioulnar Cross-Over (0-90°) + Gravity/Load */}
          {plate.id === 'plate-2' && (
            <>
              <div>
                <div className="mb-0.5 flex items-center justify-between font-mono text-[10px]">
                  <span className="uppercase tracking-wider text-brass-aged">Elbow Hinge</span>
                  <span className={dof.elbowDeg <= 0 ? 'text-vermilion-bone font-bold' : ''}>
                    {dof.elbowDeg}° {dof.elbowDeg <= 0 ? '· STOP' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="dof-elbow-slider"
                  min={-4}
                  max={145}
                  value={dof.elbowDeg}
                  onChange={(e) => handleElbowChange(Number(e.target.value))}
                  className="h-1.5 w-full accent-terracotta-flex"
                />
              </div>

              <div>
                <div className="mb-0.5 flex items-center justify-between font-mono text-[10px]">
                  <span className="uppercase tracking-wider text-amber-spiral">Radioulnar</span>
                  <span>
                    {dof.pronationDeg}° ·{' '}
                    {dof.pronationDeg < 25
                      ? 'Supinated'
                      : dof.pronationDeg < 65
                        ? 'Mid-Hammer'
                        : 'Pronated'}
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="dof-pronation-slider"
                  min={0}
                  max={90}
                  value={dof.pronationDeg}
                  onChange={(e) =>
                    onDofChange({ ...dof, pronationDeg: Number(e.target.value) })
                  }
                  className="h-1.5 w-full accent-amber-spiral"
                />
              </div>

              {!is3DMode && (
                <div className="flex items-center justify-between border-t border-white/10 pt-1.5">
                  <span className="font-mono text-[9px] text-vellum-warm/70">
                    {muscleVisible ? 'Tendon Harp Ready' : 'Peel to Muscle for Harp'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onGravityChange(gravity === 'relaxed' ? 'heavy' : 'relaxed');
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] ${
                      gravity === 'heavy'
                        ? 'border-amber-spiral bg-amber-spiral/30 text-white'
                        : 'border-white/15 text-vellum-warm/75'
                    }`}
                  >
                    <Dumbbell className="h-3 w-3" />
                    {gravity === 'heavy' ? 'Heavy Load' : 'Relaxed'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
