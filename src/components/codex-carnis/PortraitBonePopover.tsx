'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Compass,
  Eye,
  EyeOff,
  Layers,
  Link2,
  RotateCcw,
  Send,
  Sun,
  Volume2,
  VolumeX,
  X,
} from '@/components/codex-carnis/CodexIcons';
import { JointDofMiniDiagram } from '@/components/codex-carnis/JointDofMiniDiagram';
import {
  FINISH_MODES,
  LAYER_PRESETS,
  PAPER_THEMES,
  SUBGROUP_META,
} from '@/components/codex-carnis/LandscapeWings';
import {
  WHOLE_BODY_JOINT_ATLAS,
  WHOLE_BODY_JOINT_LIST,
} from '@/data/codex-carnis/wholeBodyJointAtlas';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  AllJointDofMap,
  CameraControlMode,
  PaperThemeId,
  Preset3DId,
  StudyLightState,
  TechniqueKey,
  TwoLayerEcorcheState,
  VisualGuidesState,
  WholeBodyJointId,
} from '@/types/codexCarnis';

interface PortraitTopBarProps {
  paperTheme: PaperThemeId;
  onPaperThemeChange: (next: PaperThemeId) => void;
  cameraMode: CameraControlMode;
  onToggleCameraMode: () => void;
  onRotateStep: (deltaDeg: number) => void;
  goggleActive: boolean;
  onToggleGoggle: () => void;
}

export function PortraitTopBar({
  paperTheme,
  onPaperThemeChange,
  cameraMode,
  onToggleCameraMode,
  onRotateStep,
  goggleActive,
  onToggleGoggle,
}: PortraitTopBarProps) {
  return (
    <header
      data-testid="portrait-top-bar"
      className="z-20 flex w-full shrink-0 items-center justify-between gap-1 px-2 pt-2 pb-1 lg:hidden"
    >
      <div className="parchment-pill flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1">
        <span
          data-testid="brand-title"
          className="whitespace-nowrap font-serif text-sm font-semibold tracking-wide text-[var(--cc-ink)]"
        >
          Codex Carnis
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Paper theme">
          {PAPER_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`portrait-theme-${t.id}`}
              title={t.label}
              onClick={() => {
                studioFoley.playBrassClick();
                onPaperThemeChange(t.id);
              }}
              className={`h-3.5 w-3.5 rounded-full border transition ${
                paperTheme === t.id
                  ? 'scale-110 border-[var(--cc-accent)] ring-1 ring-[var(--cc-accent)]'
                  : 'border-black/30 opacity-80'
              }`}
              style={{ backgroundColor: t.swatch }}
            />
          ))}
        </div>
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <div className="parchment-pill flex shrink-0 items-center rounded-full p-0.5 font-mono text-[10px]">
          <button
            type="button"
            data-testid="portrait-rotate-left"
            title="Rotate Left -45°"
            onClick={() => {
              studioFoley.playBrassClick();
              onRotateStep(-45);
            }}
            className="rounded-full px-1.5 py-1 text-[var(--cc-ink)]"
          >
            ⟲
          </button>
          <button
            type="button"
            data-testid="portrait-rotate-right"
            title="Rotate Right +45°"
            onClick={() => {
              studioFoley.playBrassClick();
              onRotateStep(45);
            }}
            className="rounded-full px-1.5 py-1 text-[var(--cc-ink)]"
          >
            ⟳
          </button>
          <button
            type="button"
            data-testid="portrait-free-move"
            onClick={() => {
              studioFoley.playBrassClick();
              onToggleCameraMode();
            }}
            className={`rounded-full px-1.5 py-1 font-semibold transition ${
              cameraMode === 'free'
                ? 'bg-[var(--cc-active-bg)] text-[var(--cc-active-ink)]'
                : 'text-[var(--cc-muted)]'
            }`}
          >
            Free
          </button>
        </div>

        <button
          type="button"
          data-testid="portrait-aether-toggle-btn"
          title="Aether Goggles (G)"
          onClick={() => {
            studioFoley.playBrassClick();
            onToggleGoggle();
          }}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-1.5 font-mono text-[9.5px] font-semibold transition ${
            goggleActive
              ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] text-[#FAF4E6]'
              : 'parchment-pill text-[var(--cc-ink)]'
          }`}
        >
          <Eye className="h-3 w-3 shrink-0" />
          <span className="hidden min-[400px]:inline">Goggles</span>
        </button>
      </div>
    </header>
  );
}

interface PortraitBonePopoverProps {
  activeJointId: WholeBodyJointId | null;
  dofMap: AllJointDofMap;
  onChangeDof: (jointId: WholeBodyJointId, key: string, value: number) => void;
  onClose: () => void;
}

export function PortraitBonePopover({
  activeJointId,
  dofMap,
  onChangeDof,
  onClose,
}: PortraitBonePopoverProps) {
  if (!activeJointId) return null;

  const spec = WHOLE_BODY_JOINT_ATLAS[activeJointId];
  const dofValues = dofMap[activeJointId];

  return (
    <div
      data-testid="portrait-bone-popover"
      className="animate-popover-in parchment-popover pointer-events-auto absolute bottom-16 left-2.5 right-2.5 z-30 mx-auto max-h-[42dvh] max-w-md overflow-y-auto rounded-2xl p-3 text-[var(--cc-ink)] lg:hidden"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[var(--cc-accent)]">
            {spec.regionLabel}
          </div>
          <h3 className="truncate font-serif text-base font-semibold leading-tight text-[var(--cc-ink)]">
            {spec.detailedTitle}
          </h3>
        </div>
        <button
          type="button"
          data-testid="portrait-full-body-close"
          onClick={() => {
            studioFoley.playBrassClick();
            onClose();
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--cc-active-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--cc-active-ink)]"
        >
          <span>Full Body</span>
          <X className="h-3 w-3" />
        </button>
      </div>

      <p className="mt-1 text-[11px] leading-snug text-[var(--cc-muted)]">
        <strong className="text-[var(--cc-accent)]">Feel It Yourself:</strong>{' '}
        {spec.palpationCue}
      </p>

      <div className="mt-2">
        <JointDofMiniDiagram
          jointSpec={spec}
          dofValues={dofValues}
          onChangeDof={(key, val) => onChangeDof(activeJointId, key, val)}
          compact
        />
      </div>
    </div>
  );
}

interface PortraitBottomDockProps {
  layers: TwoLayerEcorcheState;
  onLayersChange: (next: TwoLayerEcorcheState) => void;
  onSelectPreset: (preset: Exclude<Preset3DId, 'custom'>) => void;
  technique: TechniqueKey | null;
  onTechniqueChange: (next: TechniqueKey | null) => void;
  guides: VisualGuidesState;
  onToggleGuide: (key: keyof VisualGuidesState) => void;
  activeJointId: WholeBodyJointId | null;
  onSelectJoint: (id: WholeBodyJointId | null) => void;
  lamp: StudyLightState;
  onToggleLamp: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onResetView: () => void;
  mortalMeshHref: string;
}

export function PortraitBottomDock({
  layers,
  onLayersChange,
  onSelectPreset,
  technique,
  onTechniqueChange,
  guides,
  onToggleGuide,
  activeJointId,
  onSelectJoint,
  lamp,
  onToggleLamp,
  soundEnabled,
  onToggleSound,
  onResetView,
  mortalMeshHref,
}: PortraitBottomDockProps) {
  const [drawer, setDrawer] = useState<'none' | 'joints' | 'layers' | 'guides'>('none');

  const toggleDrawer = (target: 'joints' | 'layers' | 'guides') => {
    studioFoley.playBrassClick();
    setDrawer((prev) => (prev === target ? 'none' : target));
  };

  return (
    <div
      data-testid="portrait-bottom-dock"
      className="pointer-events-none fixed inset-x-0 bottom-2 z-30 flex flex-col items-center px-2 lg:hidden"
    >
      {drawer !== 'none' && (
        <div className="animate-popover-in parchment-popover pointer-events-auto mb-2 max-h-[44dvh] w-full max-w-md overflow-y-auto rounded-2xl p-3 text-[var(--cc-ink)]">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-muted)]">
              {drawer === 'joints'
                ? '12 Joints & Landmarks'
                : drawer === 'layers'
                  ? '2-Layer 3D Anatomy & Finish'
                  : 'Guides & Construction'}
            </span>
            <button
              type="button"
              onClick={() => setDrawer('none')}
              className="rounded-full p-1 text-[var(--cc-muted)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {drawer === 'joints' && (
            <div className="grid grid-cols-2 gap-1.5">
              {WHOLE_BODY_JOINT_LIST.map((j) => {
                const active = activeJointId === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    data-testid={`portrait-joint-${j.id}`}
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onSelectJoint(active ? null : j.id);
                      setDrawer('none');
                    }}
                    className={`rounded-lg border px-2 py-1.5 text-left font-mono text-[10px] transition ${
                      active
                        ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] font-semibold text-[#FAF4E6]'
                        : 'border-[var(--cc-border)] bg-[var(--cc-surface)] text-[var(--cc-ink)]'
                    }`}
                  >
                    {j.label.replace(/\s*\(.*?\)/, '')}
                  </button>
                );
              })}
            </div>
          )}

          {drawer === 'layers' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1">
                {LAYER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onSelectPreset(p.id);
                    }}
                    className={`rounded-lg border px-2 py-1 font-mono text-[10px] ${
                      layers.activePreset === p.id
                        ? 'border-[var(--cc-active-bg)] bg-[var(--cc-active-bg)] font-semibold text-[var(--cc-active-ink)]'
                        : 'border-[var(--cc-border)] text-[var(--cc-ink)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 font-mono text-[10px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onLayersChange({
                        ...layers,
                        skeletonVisible: !layers.skeletonVisible,
                        activePreset: 'custom',
                      })
                    }
                    className="inline-flex w-20 items-center gap-1"
                  >
                    {layers.skeletonVisible ? (
                      <Eye className="h-3.5 w-3.5 text-[var(--cc-accent)]" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 opacity-50" />
                    )}
                    <span>Skeleton</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(layers.skeletonOpacity * 100)}
                    onChange={(e) =>
                      onLayersChange({
                        ...layers,
                        skeletonVisible: Number(e.target.value) > 0,
                        skeletonOpacity: Number(e.target.value) / 100,
                        activePreset: 'custom',
                      })
                    }
                    className="h-1.5 flex-1 accent-[var(--cc-accent)]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onLayersChange({
                        ...layers,
                        muscleVisible: !layers.muscleVisible,
                        activePreset: 'custom',
                      })
                    }
                    className="inline-flex w-20 items-center gap-1"
                  >
                    {layers.muscleVisible ? (
                      <Eye className="h-3.5 w-3.5 text-[var(--cc-accent)]" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 opacity-50" />
                    )}
                    <span>Muscles</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(layers.muscleOpacity * 100)}
                    onChange={(e) =>
                      onLayersChange({
                        ...layers,
                        muscleVisible: Number(e.target.value) > 0,
                        muscleOpacity: Number(e.target.value) / 100,
                        activePreset: 'custom',
                      })
                    }
                    className="h-1.5 flex-1 accent-[var(--cc-accent)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {SUBGROUP_META.map((sg) => {
                  const st = layers.subgroups[sg.key];
                  return (
                    <button
                      key={sg.key}
                      type="button"
                      onClick={() =>
                        onLayersChange({
                          ...layers,
                          activePreset: 'custom',
                          subgroups: {
                            ...layers.subgroups,
                            [sg.key]: { ...st, visible: !st.visible },
                          },
                        })
                      }
                      className={`flex flex-col items-center gap-0.5 rounded-lg border py-1 font-mono text-[8.5px] ${
                        st.visible
                          ? 'border-[var(--cc-border)] bg-[var(--cc-surface)]'
                          : 'border-transparent opacity-45'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: sg.color }}
                      />
                      <span className="truncate">{sg.label.slice(0, 5)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1">
                {FINISH_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onLayersChange({ ...layers, finish: m.id })}
                    className={`rounded-lg border py-1 font-mono text-[9.5px] ${
                      layers.finish === m.id
                        ? 'border-[var(--cc-active-bg)] bg-[var(--cc-active-bg)] font-semibold text-[var(--cc-active-ink)]'
                        : 'border-[var(--cc-border)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {drawer === 'guides' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { key: null, label: 'Off' },
                    { key: 'loomis', label: 'Loomis' },
                    { key: 'bridgman', label: 'Bridgman' },
                    { key: 'vilppu', label: 'Vilppu' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onTechniqueChange(t.key);
                    }}
                    className={`rounded-lg border py-1 font-mono text-[10px] ${
                      technique === t.key
                        ? 'border-[var(--cc-accent)] bg-[var(--cc-accent)] font-semibold text-[#FAF4E6]'
                        : 'border-[var(--cc-border)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { key: 'vitruvian', label: 'Vitruvian' },
                    { key: 'eightHead', label: '8-Head' },
                    { key: 'joints', label: 'Joints' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => onToggleGuide(g.key)}
                    className={`rounded-lg border py-1 font-mono text-[10px] ${
                      guides[g.key]
                        ? 'border-[var(--cc-accent)] bg-[var(--cc-surface)] font-semibold'
                        : 'border-[var(--cc-border)] opacity-60'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleSound}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--cc-border)] py-1 font-mono text-[10px] text-[var(--cc-ink)]"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Tactile Foley Sound: On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5 opacity-60" />
                    <span>Tactile Foley Sound: Muted</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Slim Bottom Pill Bar */}
      <div className="parchment-pill pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full px-1.5 py-1">
        <button
          type="button"
          data-testid="dock-joints-btn"
          onClick={() => toggleDrawer('joints')}
          className={`flex items-center gap-1 rounded-full px-2 py-1.5 font-mono text-[10px] font-medium ${
            drawer === 'joints'
              ? 'bg-[var(--cc-active-bg)] text-[var(--cc-active-ink)]'
              : 'text-[var(--cc-ink)]'
          }`}
        >
          <Link2 className="h-3 w-3" />
          <span>Joints</span>
        </button>

        <button
          type="button"
          data-testid="dock-layers-btn"
          onClick={() => toggleDrawer('layers')}
          className={`flex items-center gap-1 rounded-full px-2 py-1.5 font-mono text-[10px] font-medium ${
            drawer === 'layers'
              ? 'bg-[var(--cc-active-bg)] text-[var(--cc-active-ink)]'
              : 'text-[var(--cc-ink)]'
          }`}
        >
          <Layers className="h-3 w-3" />
          <span>Layers</span>
        </button>

        <button
          type="button"
          data-testid="dock-guides-btn"
          onClick={() => toggleDrawer('guides')}
          className={`flex items-center gap-1 rounded-full px-2 py-1.5 font-mono text-[10px] font-medium ${
            drawer === 'guides' || technique
              ? 'bg-[var(--cc-active-bg)] text-[var(--cc-active-ink)]'
              : 'text-[var(--cc-ink)]'
          }`}
        >
          <Compass className="h-3 w-3" />
          <span>{technique ? technique : 'Guides'}</span>
        </button>

        <button
          type="button"
          data-testid="dock-light-btn"
          onClick={() => {
            studioFoley.playBrassClick();
            onToggleLamp();
          }}
          title="Study Light"
          className={`flex items-center gap-1 rounded-full px-1.5 py-1.5 font-mono text-[10px] font-medium ${
            lamp.active ? 'bg-[#C98B32] text-[#1E1710]' : 'text-[var(--cc-ink)]'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onResetView}
          title="Reset View"
          className="rounded-full px-1.5 py-1.5 text-[var(--cc-ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <Link
          href={mortalMeshHref}
          data-testid="portrait-beam-link"
          onClick={() => studioFoley.playBrassClick()}
          className="flex items-center gap-1 rounded-full bg-[var(--cc-accent)] px-2.5 py-1.5 font-mono text-[10px] font-semibold text-[#FAF4E6]"
        >
          <Send className="h-3 w-3" />
          <span>Beam</span>
        </Link>
      </div>
    </div>
  );
}
