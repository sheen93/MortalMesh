'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Grid,
  Link2,
  RotateCcw,
  Send,
  Sun,
  Volume2,
  VolumeX,
} from '@/components/codex-carnis/CodexIcons';
import { JointDofMiniDiagram } from '@/components/codex-carnis/JointDofMiniDiagram';
import {
  CONSTRUCTION_STEPS,
  WHOLE_BODY_JOINT_ATLAS,
  WHOLE_BODY_JOINT_LIST,
} from '@/data/codex-carnis/wholeBodyJointAtlas';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  AllJointDofMap,
  CameraControlMode,
  MuscleSubgroupKey,
  PaperThemeId,
  Preset3DId,
  StudyLightState,
  SurfaceFinish3D,
  TechniqueKey,
  TwoLayerEcorcheState,
  VisualGuidesState,
  WholeBodyJointId,
} from '@/types/codexCarnis';

export const PAPER_THEMES: Array<{
  id: PaperThemeId;
  label: string;
  swatch: string;
}> = [
  { id: 'aged-parchment', label: 'Aged Parchment', swatch: '#EFE5CE' },
  { id: 'indigo-plate', label: 'Indigo Plate', swatch: '#10233B' },
  { id: 'warm-graphite', label: 'Warm Graphite', swatch: '#2B2926' },
];

export const SUBGROUP_META: Array<{
  key: MuscleSubgroupKey;
  label: string;
  color: string;
}> = [
  { key: 'flexor', label: 'Flexors', color: '#C76743' },
  { key: 'extensor', label: 'Extensors', color: '#3E638C' },
  { key: 'stabilizer', label: 'Stabilizers', color: '#4E7B61' },
  { key: 'spiral', label: 'Spirals', color: '#C98B32' },
  { key: 'tendon', label: 'Tendons', color: '#7E9A9A' },
];

export const LAYER_PRESETS: Array<{
  id: Exclude<Preset3DId, 'custom'>;
  label: string;
}> = [
  { id: 'full-ecorche', label: 'Full Écorché' },
  { id: 'skeleton-only', label: 'Skeleton Only' },
  { id: 'xray-study', label: 'X-Ray Study' },
  { id: 'prime-movers', label: 'Prime Movers' },
];

export const FINISH_MODES: Array<{ id: SurfaceFinish3D; label: string }> = [
  { id: 'functional-ink', label: 'Functional Ink' },
  { id: 'archival-clay', label: 'Archival Clay' },
  { id: 'notan', label: '2-Value Notan' },
];

function StepMiniDiagram({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <svg viewBox="0 0 64 72" className="h-11 w-10 shrink-0">
      <rect
        x="10"
        y="6"
        width="44"
        height="60"
        fill="#FAF4E6"
        stroke="#4E7B61"
        strokeWidth="1.2"
      />
      {step >= 2 && (
        <>
          {[13.5, 21, 28.5, 36, 43.5, 51, 58.5].map((y) => (
            <line
              key={y}
              x1="10"
              y1={y}
              x2="54"
              y2={y}
              stroke="rgba(53,94,140,0.45)"
              strokeWidth="0.8"
            />
          ))}
          <ellipse
            cx="32"
            cy="10"
            rx="5"
            ry="4"
            fill="rgba(53,94,140,0.22)"
            stroke="#355E8C"
            strokeWidth="1"
          />
        </>
      )}
      {step >= 3 && (
        <>
          <ellipse
            cx="32"
            cy="24"
            rx="9"
            ry="10"
            fill="rgba(199,103,67,0.22)"
            stroke="#355E8C"
            strokeWidth="1.1"
          />
          <polygon
            points="24,36 40,36 37,43 27,43"
            fill="rgba(184,59,75,0.22)"
            stroke="#B83B4B"
            strokeWidth="1.1"
          />
        </>
      )}
      {step === 4 && (
        <>
          <line x1="21" y1="18" x2="18" y2="43" stroke="#231D18" strokeWidth="1.3" />
          <line x1="43" y1="18" x2="46" y2="43" stroke="#231D18" strokeWidth="1.3" />
          <line x1="27" y1="43" x2="28" y2="64" stroke="#231D18" strokeWidth="1.4" />
          <line x1="37" y1="43" x2="36" y2="64" stroke="#231D18" strokeWidth="1.4" />
          <circle cx="21" cy="18" r="1.7" fill="#B83B4B" />
          <circle cx="43" cy="18" r="1.7" fill="#B83B4B" />
          <circle cx="28" cy="53" r="1.7" fill="#B83B4B" />
          <circle cx="36" cy="53" r="1.7" fill="#B83B4B" />
        </>
      )}
    </svg>
  );
}

interface LandscapeLeftWingProps {
  activeJointId: WholeBodyJointId | null;
  activeStep: number | null;
  onSelectJoint: (id: WholeBodyJointId | null) => void;
  onToggleStep: (step: number) => void;
}

export function LandscapeLeftWing({
  activeJointId,
  activeStep,
  onSelectJoint,
  onToggleStep,
}: LandscapeLeftWingProps) {
  const [hoveredId, setHoveredId] = useState<WholeBodyJointId | null>(null);
  const marginaliaSpec =
    WHOLE_BODY_JOINT_ATLAS[hoveredId ?? activeJointId ?? 'ribcage'];

  return (
    <aside
      data-testid="landscape-left-wing"
      className="hidden h-full min-h-0 flex-col justify-between gap-2.5 overflow-y-auto px-4 py-3 text-[var(--cc-ink)] lg:flex"
    >
      {/* Archival Folio Wordmark */}
      <header className="border-b border-[var(--cc-border)] pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-serif text-2xl font-semibold tracking-wide text-[var(--cc-ink)]">
            CODEX CARNIS
          </h1>
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--cc-accent)]">
            Folio II
          </span>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-[var(--cc-muted)]">
          Vitruvian Canon · Live 52-Bone Écorché
        </p>
      </header>

      {/* 12 Skeletal & Joint Callouts */}
      <section aria-label="12 Anatomical Joint Studies">
        <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--cc-muted)]">
          <span>Skeletal &amp; Joint Callouts</span>
          <span className="text-[var(--cc-accent)]">Click to Focus 3D</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {WHOLE_BODY_JOINT_LIST.map((joint) => {
            const isSelected = activeJointId === joint.id;
            const isHighlighted = (hoveredId ?? activeJointId) === joint.id;
            return (
              <button
                key={joint.id}
                type="button"
                data-testid={`callout-${joint.id}`}
                aria-pressed={isSelected}
                onMouseEnter={() => setHoveredId(joint.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  studioFoley.playBrassClick();
                  onSelectJoint(isSelected ? null : joint.id);
                }}
                className={`group flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-left transition ${
                  isHighlighted
                    ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-strong)] text-[var(--cc-ink)] shadow-sm'
                    : 'border-transparent text-[var(--cc-muted)] hover:border-[var(--cc-border)] hover:bg-[var(--cc-surface)]'
                }`}
              >
                <span className="truncate text-[11px] font-medium">
                  {joint.label.replace(/\s*\(.*?\)/, '')}
                </span>
                <span
                  className={`h-1.5 w-3 shrink-0 rounded-full transition ${
                    isSelected
                      ? 'bg-[var(--cc-accent)]'
                      : 'bg-[var(--cc-accent)]/35 group-hover:bg-[var(--cc-accent)]/75'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Regional Marginalia & Palpation Note */}
      <section
        data-testid="region-marginalia-card"
        className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-strong)] p-3 shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-accent)]">
            {marginaliaSpec.regionLabel}
          </div>
          {activeJointId !== null && (
            <button
              type="button"
              data-testid="left-full-body-btn"
              onClick={() => {
                studioFoley.playBrassClick();
                onSelectJoint(null);
              }}
              className="rounded-full bg-[var(--cc-active-bg)] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--cc-active-ink)]"
            >
              Full Body
            </button>
          )}
        </div>
        <h2 className="mt-0.5 font-serif text-lg font-semibold leading-tight text-[var(--cc-ink)]">
          {marginaliaSpec.detailedTitle}
        </h2>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--cc-muted)]">
          {marginaliaSpec.shapeCue}
        </p>
        <p className="mt-2 border-t border-[var(--cc-border)] pt-1.5 text-[11px] leading-relaxed text-[var(--cc-muted)]">
          <strong className="text-[var(--cc-accent)]">Feel It Yourself:</strong>{' '}
          {marginaliaSpec.palpationCue}
        </p>
        <p className="mt-1.5 font-mono text-[9.5px] leading-snug text-[var(--cc-muted)] opacity-90">
          {marginaliaSpec.studyPoseNote}
        </p>
      </section>

      {/* 4-Step Proportion Construction Cards */}
      <section aria-label="4-Step Proportion Construction">
        <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--cc-muted)]">
          Proportion Construction
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {CONSTRUCTION_STEPS.map((c) => {
            const isStepActive = activeStep === c.step;
            return (
              <button
                key={c.step}
                type="button"
                data-testid={`construction-step-${c.step}`}
                onClick={() => {
                  studioFoley.playBrassClick();
                  onToggleStep(c.step);
                }}
                className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-left transition ${
                  isStepActive
                    ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-strong)] shadow-sm'
                    : 'border-[var(--cc-border)] bg-[var(--cc-surface)] hover:bg-[var(--cc-surface-strong)]'
                }`}
              >
                <StepMiniDiagram step={c.step as 1 | 2 | 3 | 4} />
                <div className="min-w-0">
                  <div className="font-mono text-[9.5px] font-semibold text-[var(--cc-ink)]">
                    {c.step}. {c.title}
                  </div>
                  <div className="text-[9.5px] leading-tight text-[var(--cc-muted)]">
                    {c.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}

interface LandscapeRightWingProps {
  paperTheme: PaperThemeId;
  onPaperThemeChange: (next: PaperThemeId) => void;
  layers: TwoLayerEcorcheState;
  onLayersChange: (next: TwoLayerEcorcheState) => void;
  onSelectPreset: (preset: Exclude<Preset3DId, 'custom'>) => void;
  cameraMode: CameraControlMode;
  onToggleCameraMode: () => void;
  onRotateStep: (deltaDeg: number) => void;
  onStartHoldOrbit: (dir: -1 | 1) => void;
  onStopHoldOrbit: () => void;
  onResetView: () => void;
  goggleActive: boolean;
  onToggleGoggle: () => void;
  technique: TechniqueKey | null;
  onTechniqueChange: (next: TechniqueKey | null) => void;
  guides: VisualGuidesState;
  onToggleGuide: (key: keyof VisualGuidesState) => void;
  activeJointId: WholeBodyJointId | null;
  onSelectJoint: (id: WholeBodyJointId | null) => void;
  dofMap: AllJointDofMap;
  onChangeDof: (jointId: WholeBodyJointId, key: string, value: number) => void;
  lamp: StudyLightState;
  onToggleLamp: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  mortalMeshHref: string;
}

export function LandscapeRightWing({
  paperTheme,
  onPaperThemeChange,
  layers,
  onLayersChange,
  onSelectPreset,
  cameraMode,
  onToggleCameraMode,
  onRotateStep,
  onStartHoldOrbit,
  onStopHoldOrbit,
  onResetView,
  goggleActive,
  onToggleGoggle,
  technique,
  onTechniqueChange,
  guides,
  onToggleGuide,
  activeJointId,
  onSelectJoint,
  dofMap,
  onChangeDof,
  lamp,
  onToggleLamp,
  soundEnabled,
  onToggleSound,
  mortalMeshHref,
}: LandscapeRightWingProps) {
  const [subgroupsOpen, setSubgroupsOpen] = useState(false);

  const focusedJointId: WholeBodyJointId = activeJointId ?? 'clavicle';
  const focusedSpec = WHOLE_BODY_JOINT_ATLAS[focusedJointId];
  const focusedDof = dofMap[focusedJointId];

  const holdTimerRef = React.useRef<number | null>(null);
  const heldOrbitRef = React.useRef(false);

  const beginRotatePress = (dir: -1 | 1) => {
    heldOrbitRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      heldOrbitRef.current = true;
      onStartHoldOrbit(dir);
    }, 220);
  };

  const endRotatePress = (deltaDeg: number) => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (heldOrbitRef.current) {
      onStopHoldOrbit();
      heldOrbitRef.current = false;
    } else {
      studioFoley.playBrassClick();
      onRotateStep(deltaDeg);
    }
  };

  return (
    <aside
      data-testid="landscape-right-wing"
      className="hidden h-full min-h-0 flex-col justify-between gap-2 overflow-y-auto px-4 py-3 text-[var(--cc-ink)] lg:flex"
    >
      <div className="space-y-2.5">
        {/* 1. Turntable Orbit / Free Move / Reset + Aether Goggles */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              data-testid="cam-rotate-left"
              title="Rotate turntable left -45° (hold for continuous orbit)"
              onPointerDown={() => beginRotatePress(-1)}
              onPointerUp={() => endRotatePress(-45)}
              onPointerCancel={() => {
                if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                onStopHoldOrbit();
              }}
              className="parchment-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold transition hover:border-[var(--cc-accent)]"
            >
              <span>⟲</span>
              <span>Left</span>
            </button>

            <button
              type="button"
              data-testid="cam-rotate-right"
              title="Rotate turntable right +45° (hold for continuous orbit)"
              onPointerDown={() => beginRotatePress(1)}
              onPointerUp={() => endRotatePress(45)}
              onPointerCancel={() => {
                if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                onStopHoldOrbit();
              }}
              className="parchment-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold transition hover:border-[var(--cc-accent)]"
            >
              <span>⟳</span>
              <span>Right</span>
            </button>

            <button
              type="button"
              data-testid="cam-free-move-toggle"
              aria-pressed={cameraMode === 'free'}
              onClick={() => {
                studioFoley.playBrassClick();
                onToggleCameraMode();
              }}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                cameraMode === 'free'
                  ? 'border-[var(--cc-active-bg)] bg-[var(--cc-active-bg)] text-[var(--cc-active-ink)]'
                  : 'border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-muted)]'
              }`}
            >
              Free Move
            </button>

            <button
              type="button"
              data-testid="cam-reset-btn"
              title="Reset view (R)"
              onClick={() => {
                studioFoley.playBrassClick();
                onResetView();
              }}
              className="parchment-pill inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10.5px] font-medium"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="aether-goggles-toggle"
              aria-pressed={goggleActive}
              onClick={() => {
                studioFoley.playBrassClick();
                onToggleGoggle();
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold transition ${
                goggleActive
                  ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] text-[#FAF4E6]'
                  : 'parchment-pill text-[var(--cc-ink)] hover:border-[var(--cc-accent)]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Aether Goggles [G]</span>
            </button>

            {activeJointId !== null && (
              <button
                type="button"
                data-testid="right-full-body-btn"
                onClick={() => {
                  studioFoley.playBrassClick();
                  onSelectJoint(null);
                }}
                className="rounded-full bg-[var(--cc-active-bg)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--cc-active-ink)]"
              >
                ← Full Body
              </button>
            )}
          </div>
        </div>

        {/* 2. 3-Color Background Switcher + Surface Finish */}
        <div className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[var(--cc-muted)]">
              <span>Paper Backdrop</span>
              <span>{PAPER_THEMES.find((t) => t.id === paperTheme)?.label}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {PAPER_THEMES.map((theme) => {
                const active = paperTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    data-testid={`paper-theme-${theme.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onPaperThemeChange(theme.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-1.5 py-1 font-mono text-[9.5px] transition ${
                      active
                        ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-strong)] font-semibold text-[var(--cc-ink)] shadow-sm'
                        : 'border-[var(--cc-border)] text-[var(--cc-muted)] hover:bg-[var(--cc-surface-strong)]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/25"
                      style={{ backgroundColor: theme.swatch }}
                    />
                    <span className="truncate">{theme.label.split(' ')[1]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1 font-mono text-[9.5px] uppercase tracking-wider text-[var(--cc-muted)]">
              3D Surface Finish
            </div>
            <div className="grid grid-cols-3 gap-1">
              {FINISH_MODES.map((m) => {
                const active = layers.finish === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`finish-${m.id}`}
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onLayersChange({ ...layers, finish: m.id });
                    }}
                    className={`rounded-lg border px-1.5 py-1 font-mono text-[9.5px] transition ${
                      active
                        ? 'border-[var(--cc-active-bg)] bg-[var(--cc-active-bg)] font-semibold text-[var(--cc-active-ink)]'
                        : 'border-[var(--cc-border)] bg-[var(--cc-surface-strong)] text-[var(--cc-muted)]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Strict 2-Layer Controls (Skeleton + Muscles + 5 Functional Subgroups) */}
        <div
          data-testid="two-layer-controls"
          className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] p-2 space-y-2"
        >
          <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-wider text-[var(--cc-muted)]">
            <span>2-Layer Écorché</span>
            <span>Skel + Muscles</span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {LAYER_PRESETS.map((p) => {
              const active = layers.activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`layer-preset-${p.id}`}
                  onClick={() => {
                    studioFoley.playBrassClick();
                    onSelectPreset(p.id);
                  }}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10px] transition ${
                    active
                      ? 'border-[var(--cc-active-bg)] bg-[var(--cc-active-bg)] font-semibold text-[var(--cc-active-ink)]'
                      : 'border-[var(--cc-border)] bg-[var(--cc-surface-strong)] text-[var(--cc-muted)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Skeleton Row */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <button
                type="button"
                data-testid="layer-skeleton-eye"
                onClick={() => {
                  studioFoley.playBrassClick();
                  onLayersChange({
                    ...layers,
                    skeletonVisible: !layers.skeletonVisible,
                    activePreset: 'custom',
                  });
                }}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--cc-ink)]"
              >
                {layers.skeletonVisible ? (
                  <Eye className="h-3.5 w-3.5 text-[var(--cc-accent)]" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 opacity-50" />
                )}
                <span>Skeleton</span>
              </button>
              <span className="text-[var(--cc-muted)]">
                {Math.round((layers.skeletonVisible ? layers.skeletonOpacity : 0) * 100)}%
              </span>
            </div>
            <input
              type="range"
              data-testid="layer-skeleton-slider"
              aria-label="Skeleton layer opacity"
              min={0}
              max={100}
              value={Math.round(layers.skeletonOpacity * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                onLayersChange({
                  ...layers,
                  skeletonVisible: v > 0.01,
                  skeletonOpacity: v,
                  activePreset: 'custom',
                });
              }}
              className="h-1.5 w-full cursor-pointer accent-[var(--cc-accent)]"
            />
          </div>

          {/* Muscles Row */}
          <div className="space-y-0.5">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <button
                type="button"
                data-testid="layer-muscle-eye"
                onClick={() => {
                  studioFoley.playBrassClick();
                  onLayersChange({
                    ...layers,
                    muscleVisible: !layers.muscleVisible,
                    activePreset: 'custom',
                  });
                }}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--cc-ink)]"
              >
                {layers.muscleVisible ? (
                  <Eye className="h-3.5 w-3.5 text-[var(--cc-accent)]" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 opacity-50" />
                )}
                <span>Muscles</span>
              </button>
              <span className="text-[var(--cc-muted)]">
                {Math.round((layers.muscleVisible ? layers.muscleOpacity : 0) * 100)}%
              </span>
            </div>
            <input
              type="range"
              data-testid="layer-muscle-slider"
              aria-label="Muscles layer opacity"
              min={0}
              max={100}
              value={Math.round(layers.muscleOpacity * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                onLayersChange({
                  ...layers,
                  muscleVisible: v > 0.01,
                  muscleOpacity: v,
                  activePreset: 'custom',
                });
              }}
              className="h-1.5 w-full cursor-pointer accent-[var(--cc-accent)]"
            />
          </div>

          {/* Collapsible 5 Functional Subgroups */}
          <div className="border-t border-[var(--cc-border)] pt-1.5">
            <button
              type="button"
              data-testid="toggle-muscle-subgroups"
              onClick={() => setSubgroupsOpen((o) => !o)}
              className="flex w-full items-center justify-between font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[var(--cc-muted)] hover:text-[var(--cc-ink)]"
            >
              <span>5 Functional Subgroups</span>
              {subgroupsOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
            {subgroupsOpen && (
              <div className="mt-1.5 space-y-1">
                {SUBGROUP_META.map((sg) => {
                  const state = layers.subgroups[sg.key];
                  return (
                    <div key={sg.key} className="flex items-center gap-2 font-mono text-[9.5px]">
                      <button
                        type="button"
                        data-testid={`subgroup-eye-${sg.key}`}
                        onClick={() =>
                          onLayersChange({
                            ...layers,
                            activePreset: 'custom',
                            subgroups: {
                              ...layers.subgroups,
                              [sg.key]: { ...state, visible: !state.visible },
                            },
                          })
                        }
                        className="flex w-20 items-center gap-1 truncate text-left"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: sg.color,
                            opacity: state.visible ? 1 : 0.28,
                          }}
                        />
                        <span className={state.visible ? 'text-[var(--cc-ink)]' : 'opacity-45'}>
                          {sg.label}
                        </span>
                      </button>
                      <input
                        type="range"
                        data-testid={`subgroup-slider-${sg.key}`}
                        min={0}
                        max={100}
                        value={Math.round(state.opacity * 100)}
                        onChange={(e) =>
                          onLayersChange({
                            ...layers,
                            activePreset: 'custom',
                            subgroups: {
                              ...layers.subgroups,
                              [sg.key]: {
                                visible: Number(e.target.value) > 0,
                                opacity: Number(e.target.value) / 100,
                              },
                            },
                          })
                        }
                        className="h-1 flex-1 cursor-pointer accent-[var(--cc-accent)]"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4. Construction Method & Visual Guides */}
        <div className="space-y-1.5">
          <div>
            <div className="mb-1 font-mono text-[9.5px] uppercase tracking-wider text-[var(--cc-muted)]">
              Construction Method
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { key: null, label: 'Off' },
                  { key: 'loomis', label: 'Loomis' },
                  { key: 'bridgman', label: 'Bridgman' },
                  { key: 'vilppu', label: 'Vilppu' },
                ] as const
              ).map((t) => {
                const active = technique === t.key;
                return (
                  <button
                    key={t.label}
                    type="button"
                    data-testid={`technique-${t.key ?? 'off'}`}
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onTechniqueChange(t.key);
                    }}
                    className={`rounded-lg border py-1 font-mono text-[10px] transition ${
                      active
                        ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] font-semibold text-[#FAF4E6]'
                        : 'border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { key: 'vitruvian', label: 'Vitruvian', Icon: Compass },
                { key: 'eightHead', label: '8-Head', Icon: Grid },
                { key: 'joints', label: 'Joints', Icon: Link2 },
              ] as const
            ).map(({ key, label, Icon }) => {
              const active = guides[key];
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`guide-${key}`}
                  onClick={() => {
                    studioFoley.playBrassClick();
                    onToggleGuide(key);
                  }}
                  className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1 font-mono text-[10px] transition ${
                    active
                      ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-strong)] font-semibold text-[var(--cc-ink)]'
                      : 'border-[var(--cc-border)] text-[var(--cc-muted)]'
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Live 3D Articulated Joint Mechanics Mini-Diagram */}
        <JointDofMiniDiagram
          jointSpec={focusedSpec}
          dofValues={focusedDof}
          compact
          onChangeDof={(key, val) => {
            if (activeJointId === null) {
              onSelectJoint(focusedJointId);
            }
            onChangeDof(focusedJointId, key, val);
          }}
        />
      </div>

      {/* 6. Bottom Study Light + Sound + Beam to Mortal Mesh + Attribution */}
      <div className="space-y-1.5 border-t border-[var(--cc-border)] pt-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="study-light-toggle"
            aria-pressed={lamp.active}
            onClick={() => {
              studioFoley.playBrassClick();
              onToggleLamp();
            }}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
              lamp.active
                ? 'border-[#C98B32] bg-[#C98B32] text-[#1E1710]'
                : 'parchment-pill text-[var(--cc-ink)]'
            }`}
          >
            <Sun className="h-3 w-3" />
            <span>Study Light</span>
          </button>

          <button
            type="button"
            data-testid="sound-toggle"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute tactile audio foley' : 'Enable tactile audio foley'}
            className="parchment-pill rounded-full p-1.5"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 opacity-55" />
            )}
          </button>

          <Link
            href={mortalMeshHref}
            data-testid="beam-to-mortal-mesh"
            onClick={() => studioFoley.playBrassClick()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--cc-accent)]/45 bg-[var(--cc-accent-soft)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--cc-accent)] transition hover:bg-[var(--cc-accent)] hover:text-[#FAF4E6]"
          >
            <Send className="h-3 w-3" />
            <span>Beam to Mortal Mesh</span>
          </Link>
        </div>

        <div className="flex items-center justify-between font-mono text-[8.5px] text-[var(--cc-muted)]">
          <span>Anatomy Mesh: Z-Anatomy (CC BY-SA 4.0)</span>
          <Link
            href="/codex-carnis/studio-editor"
            className="underline decoration-[var(--cc-border)] underline-offset-2 hover:text-[var(--cc-ink)]"
          >
            Atlas Specs
          </Link>
        </div>
      </div>
    </aside>
  );
}
