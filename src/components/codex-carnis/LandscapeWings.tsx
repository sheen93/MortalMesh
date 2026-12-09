'use client';

import React from 'react';
import Link from 'next/link';
import {
  Eye,
  Grid,
  Link2,
  Compass,
  RotateCcw,
  Volume2,
  VolumeX,
  Send,
  Wrench,
  ZoomIn,
  ZoomOut,
  Layers,
} from '@/components/codex-carnis/CodexIcons';
import { CONSTRUCTION_STEPS, FULL_BODY_BONE_LIST } from '@/data/codex-carnis/fullBodySkeletonPack';
import { JointDofMiniDiagram } from '@/components/codex-carnis/JointDofMiniDiagram';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  BaseAnatomyLayer,
  BoneGroupId,
  BoneGroupSpec,
  DetailLevel,
  SkeletonViewAngle,
  TechniqueKey,
  XRayGoggleState,
} from '@/types/codexCarnis';

interface LandscapeLeftWingProps {
  angle: SkeletonViewAngle;
  activeBone: BoneGroupSpec;
  selectedBoneId: BoneGroupId | null;
  hoveredBoneId: BoneGroupId | null;
  detailLevel: DetailLevel;
  onHoverBone: (id: BoneGroupId | null) => void;
  onSelectBone: (id: BoneGroupId) => void;
}

function StepMiniDiagram({ step }: { step: 1 | 2 | 3 | 4 }) {
  return (
    <svg viewBox="0 0 64 72" className="h-12 w-11 shrink-0">
      <rect x="10" y="6" width="44" height="60" fill="#FAF4E6" stroke="#4E7B61" strokeWidth="1.2" />
      {step >= 2 && (
        <>
          {[13.5, 21, 28.5, 36, 43.5, 51, 58.5].map((y) => (
            <line key={y} x1="10" y1={y} x2="54" y2={y} stroke="rgba(53,94,140,0.45)" strokeWidth="0.8" />
          ))}
          <ellipse cx="32" cy="10" rx="5" ry="4" fill="rgba(53,94,140,0.22)" stroke="#355E8C" strokeWidth="1" />
        </>
      )}
      {step >= 3 && (
        <>
          <ellipse cx="32" cy="24" rx="9" ry="10" fill="rgba(199,103,67,0.22)" stroke="#355E8C" strokeWidth="1.1" />
          <polygon points="24,36 40,36 37,43 27,43" fill="rgba(184,59,75,0.22)" stroke="#B83B4B" strokeWidth="1.1" />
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

/**
 * Left Open-Parchment Marginalia Wing (Landscape >= 1024px)
 */
export function LandscapeLeftWing({
  angle,
  activeBone,
  selectedBoneId,
  hoveredBoneId,
  detailLevel,
  onHoverBone,
  onSelectBone,
}: LandscapeLeftWingProps) {
  const highlightedId = hoveredBoneId ?? selectedBoneId ?? activeBone.id;

  return (
    <aside
      data-testid="landscape-left-wing"
      className="hidden lg:flex h-full min-h-0 flex-col justify-between gap-2.5 overflow-y-auto px-4 py-3 text-[#231D18]"
    >
      {/* Archival Folio Wordmark */}
      <header className="border-b border-[#3A2E21]/18 pb-2">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-serif text-2xl font-semibold tracking-wide text-[#231D18]">
            CODEX CARNIS
          </h1>
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#9B2C3B]">
            Folio I
          </span>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4A3F33]">
          Vitruvian Canon · Simplified Anatomy
        </p>
      </header>

      {/* Interactive 12-Bone Callout Index (Syncs with Leader Lines on Stage) */}
      <section aria-label="12 Anatomical Bone Groups">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#4A3F33]">
          <span>Skeletal Callouts</span>
          <span className="text-[#9B2C3B]">Hover or Click</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {FULL_BODY_BONE_LIST.map((bone) => {
            const active = highlightedId === bone.id;
            return (
              <button
                key={bone.id}
                type="button"
                onMouseEnter={() => onHoverBone(bone.id)}
                onMouseLeave={() => onHoverBone(null)}
                onClick={() => {
                  studioFoley.playBrassClick();
                  onSelectBone(bone.id);
                }}
                className={`group flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1 text-left transition ${
                  active
                    ? 'border-[#B83B4B] bg-[#FAF4E6]/90 text-[#231D18] shadow-sm'
                    : 'border-transparent hover:border-[#3A2E21]/18 hover:bg-[#FAF4E6]/50 text-[#4A3F33]'
                }`}
              >
                <span className="truncate text-[11px] font-medium">
                  {bone.simplifiedName.replace(/\s*\(.*?\)/, '')}
                </span>
                <span
                  className={`h-1.5 w-3 shrink-0 rounded-full transition ${
                    active ? 'bg-[#B83B4B]' : 'bg-[#B83B4B]/35 group-hover:bg-[#B83B4B]/75'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Bone / Joint Marginalia Card */}
      <section className="rounded-xl border border-[#3A2E21]/18 bg-[#FAF4E6]/75 p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-widest text-[#9B2C3B]">
              {activeBone.regionLabel}
            </p>
            <h2 className="font-serif text-lg font-semibold leading-tight text-[#231D18]">
              {detailLevel === 'detailed'
                ? activeBone.detailedName
                : activeBone.simplifiedName}
            </h2>
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-snug text-[#231D18]">
          {angle === 'back' ? activeBone.posteriorNote : activeBone.shapeCue}
        </p>

        <div className="mt-2 border-t border-[#3A2E21]/12 pt-1.5 text-[11px] leading-snug text-[#4A3F33]">
          <strong className="font-semibold text-[#9B2C3B]">Feel It Yourself: </strong>
          {activeBone.palpationCue}
        </div>
      </section>

      {/* 4-Step Mini Construction Strip */}
      <section aria-label="4-Step Proportion Construction">
        <div className="mb-1 font-mono text-[9px] uppercase tracking-widest text-[#4A3F33]">
          Proportion Construction
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {CONSTRUCTION_STEPS.map((s) => (
            <div
              key={s.step}
              className="flex items-center gap-1.5 rounded-lg border border-[#3A2E21]/14 bg-[#FAF4E6]/60 p-1.5"
            >
              <StepMiniDiagram step={s.step} />
              <div className="min-w-0">
                <div className="font-mono text-[9px] font-semibold text-[#9B2C3B]">
                  {s.step}. {s.title}
                </div>
                <div className="text-[10px] leading-tight text-[#4A3F33]">
                  {s.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}

interface LandscapeRightWingProps {
  angle: SkeletonViewAngle;
  baseLayer: BaseAnatomyLayer;
  detailLevel: DetailLevel;
  technique: TechniqueKey | null;
  showVitruvian: boolean;
  showEightHeadGrid: boolean;
  showJoints: boolean;
  xray: XRayGoggleState;
  activeBone: BoneGroupSpec;
  zoom: number;
  foleyOn: boolean;
  onAngleChange: (next: SkeletonViewAngle) => void;
  onBaseLayerChange: (next: BaseAnatomyLayer) => void;
  onDetailLevelChange: (next: DetailLevel) => void;
  onTechniqueChange: (next: TechniqueKey | null) => void;
  onToggleVitruvian: () => void;
  onToggleEightHeadGrid: () => void;
  onToggleJoints: () => void;
  onXRayChange: (next: XRayGoggleState) => void;
  onZoomChange: (next: number) => void;
  onResetView: () => void;
  onToggleFoley: () => void;
  onBeamToMortalMesh: () => void;
}

const TECHNIQUES: Array<{ id: TechniqueKey | null; label: string }> = [
  { id: null, label: 'Off' },
  { id: 'loomis', label: 'Loomis' },
  { id: 'bridgman', label: 'Bridgman' },
  { id: 'vilppu', label: 'Vilppu' },
];

/**
 * Right Open-Parchment Studio Wing (Landscape >= 1024px)
 */
export function LandscapeRightWing({
  angle,
  baseLayer,
  detailLevel,
  technique,
  showVitruvian,
  showEightHeadGrid,
  showJoints,
  xray,
  activeBone,
  zoom,
  foleyOn,
  onAngleChange,
  onBaseLayerChange,
  onDetailLevelChange,
  onTechniqueChange,
  onToggleVitruvian,
  onToggleEightHeadGrid,
  onToggleJoints,
  onXRayChange,
  onZoomChange,
  onResetView,
  onToggleFoley,
  onBeamToMortalMesh,
}: LandscapeRightWingProps) {
  const xrayLayerLabel =
    xray.depth < 0.25 ? 'Skin' : xray.depth < 0.75 ? 'Muscle' : 'Bone';

  return (
    <aside
      data-testid="landscape-right-wing"
      className="hidden lg:flex h-full min-h-0 flex-col justify-between gap-2.5 overflow-y-auto px-4 py-3 text-[#231D18]"
    >
      {/* Top Controls: Front / Side / Back + X-Ray Goggle */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 rounded-full border border-[#3A2E21]/20 bg-[#FAF4E6]/75 p-0.5 font-mono text-[11px]">
            {(['front', 'side', 'back'] as const).map((v) => (
              <button
                key={v}
                type="button"
                data-testid={`angle-${v}-btn`}
                onClick={() => {
                  studioFoley.playBrassClick();
                  onAngleChange(v);
                }}
                className={`flex-1 rounded-full px-2.5 py-1 capitalize transition ${
                  angle === v
                    ? 'bg-[#231D18] font-semibold text-[#FAF4E6]'
                    : 'text-[#4A3F33] hover:text-[#231D18]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="aether-toggle-btn"
            title="Aether-Peel Goggles (G)"
            onClick={() => {
              studioFoley.playBrassClick();
              onXRayChange({ ...xray, active: !xray.active });
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
              xray.active
                ? 'border-[#B83B4B] bg-[#B83B4B] text-[#FAF4E6] shadow-sm'
                : 'border-[#3A2E21]/25 bg-[#FAF4E6]/80 text-[#231D18] hover:border-[#B83B4B]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Aether Goggles</span>
            <kbd className="rounded border border-current/30 px-1 text-[9px] opacity-80">G</kbd>
          </button>
        </div>

        {/* Slim Archival Optical Status Pill while Aether-Peel Goggles are active */}
        {xray.active && (
          <div
            data-testid="landscape-aether-controls"
            className="animate-popover-in flex items-center justify-between gap-2 rounded-full border border-[#B83B4B]/40 bg-[#FAF4E6]/85 px-3 py-1.5 font-mono text-[10px]"
          >
            <span className="font-semibold text-[#9B2C3B]">
              {xray.triLayerMode ? 'All 3 Layers' : xrayLayerLabel} · {xray.opticZoom.toFixed(1)}×
            </span>
            <span className="text-[9px] text-[#4A3F33]">3L button (T) · inner ring · zoom</span>
          </div>
        )}

        {/* Base Layer + Detail Mode */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-[#4A3F33]">
              <Layers className="h-3 w-3" /> Base Layer
            </div>
            <div className="flex rounded-lg border border-[#3A2E21]/18 bg-[#FAF4E6]/70 p-0.5 font-mono text-[9.5px]">
              {(
                [
                  { id: 'skeleton', label: 'Bone' },
                  { id: 'muscle', label: 'Muscle' },
                  { id: 'skin', label: 'Skin' },
                  { id: 'all3', label: 'All 3' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`layer-${id}-btn`}
                  onClick={() => {
                    if (id === 'all3') {
                      studioFoley.playTriLayerShutterClick(true);
                    } else {
                      studioFoley.playLayerDetentClick();
                    }
                    onBaseLayerChange(id);
                  }}
                  className={`flex-1 whitespace-nowrap rounded-md py-1 transition ${
                    baseLayer === id
                      ? id === 'all3'
                        ? 'bg-[#B83B4B] font-semibold text-[#FAF4E6]'
                        : 'bg-[#231D18] font-semibold text-[#FAF4E6]'
                      : 'text-[#4A3F33] hover:text-[#231D18]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-[#4A3F33]">
              Detail Mode
            </div>
            <div className="flex rounded-lg border border-[#3A2E21]/18 bg-[#FAF4E6]/70 p-0.5 font-mono text-[10px]">
              {(['simplified', 'detailed'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    studioFoley.playBrassClick();
                    onDetailLevelChange(lvl);
                  }}
                  className={`flex-1 rounded-md py-1 capitalize transition ${
                    detailLevel === lvl
                      ? 'bg-[#231D18] font-semibold text-[#FAF4E6]'
                      : 'text-[#4A3F33] hover:text-[#231D18]'
                  }`}
                >
                  {lvl === 'simplified' ? 'Simple' : 'Detail'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Technique Construction Overlay */}
        <div>
          <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-[#4A3F33]">
            Construction Method
          </div>
          <div className="flex rounded-lg border border-[#3A2E21]/18 bg-[#FAF4E6]/70 p-0.5 font-mono text-[10px]">
            {TECHNIQUES.map((t) => (
              <button
                key={t.label}
                type="button"
                data-testid={`technique-${t.id ?? 'off'}-btn`}
                onClick={() => {
                  studioFoley.playGraphiteScratch(0.16);
                  onTechniqueChange(t.id);
                }}
                className={`flex-1 rounded-md py-1 transition ${
                  technique === t.id
                    ? 'bg-[#355E8C] font-semibold text-[#FAF4E6]'
                    : 'text-[#4A3F33] hover:text-[#231D18]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Guides */}
        <div>
          <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-[#4A3F33]">
            Visual Guides
          </div>
          <div className="flex gap-1.5 font-mono text-[10px]">
            <button
              type="button"
              data-testid="guide-vitruvian-btn"
              onClick={() => {
                studioFoley.playBrassClick();
                onToggleVitruvian();
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 transition ${
                showVitruvian
                  ? 'border-[#3A2E21]/40 bg-[#FAF4E6]/90 font-semibold text-[#231D18]'
                  : 'border-[#3A2E21]/15 text-[#4A3F33]'
              }`}
            >
              <Compass className="h-3 w-3" /> Vitruvian
            </button>
            <button
              type="button"
              onClick={() => {
                studioFoley.playBrassClick();
                onToggleEightHeadGrid();
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 transition ${
                showEightHeadGrid
                  ? 'border-[#3A2E21]/40 bg-[#FAF4E6]/90 font-semibold text-[#231D18]'
                  : 'border-[#3A2E21]/15 text-[#4A3F33]'
              }`}
            >
              <Grid className="h-3 w-3" /> 8-Head
            </button>
            <button
              type="button"
              onClick={() => {
                studioFoley.playBrassClick();
                onToggleJoints();
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 transition ${
                showJoints
                  ? 'border-[#B83B4B]/50 bg-[#FAF4E6]/90 font-semibold text-[#9B2C3B]'
                  : 'border-[#3A2E21]/15 text-[#4A3F33]'
              }`}
            >
              <Link2 className="h-3 w-3" /> Joints
            </button>
          </div>
        </div>
      </div>

      {/* Live Archival Bone-Silhouette Joint Mini-Diagram */}
      <JointDofMiniDiagram bone={activeBone} />

      {/* Bottom Zoom & Studio Utilities */}
      <div className="space-y-2 border-t border-[#3A2E21]/18 pt-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center rounded-full border border-[#3A2E21]/20 bg-[#FAF4E6]/75 px-1.5 py-0.5 font-mono text-[10px]">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => onZoomChange(Math.max(1, Number((zoom - 0.5).toFixed(2))))}
              className="p-1 text-[#4A3F33] hover:text-[#231D18]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center font-semibold">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              data-testid="zoom-in-btn"
              onClick={() => onZoomChange(Math.min(4.0, Number((zoom + 0.5).toFixed(2))))}
              className="p-1 text-[#4A3F33] hover:text-[#231D18]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Reset view"
              title="Reset zoom & pan (R)"
              onClick={onResetView}
              className="ml-0.5 border-l border-[#3A2E21]/18 pl-1.5 pr-1 text-[#4A3F33] hover:text-[#231D18]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleFoley}
              title={foleyOn ? 'Mute Studio Foley' : 'Enable Studio Foley'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#3A2E21]/20 bg-[#FAF4E6]/75 text-[#4A3F33] hover:text-[#231D18]"
            >
              {foleyOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <Link
              href="/codex-carnis/studio-editor"
              title="Studio Pack & Coordinate Verifier"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#3A2E21]/20 bg-[#FAF4E6]/75 text-[#4A3F33] hover:text-[#231D18]"
            >
              <Wrench className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              studioFoley.playBrassClick();
              onBeamToMortalMesh();
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#B83B4B]/45 bg-[#B83B4B]/10 px-3 py-1.5 font-mono text-[10px] font-semibold text-[#9B2C3B] transition hover:bg-[#B83B4B] hover:text-[#FAF4E6]"
          >
            <Send className="h-3 w-3" /> Beam to Mortal Mesh
          </button>
          <Link
            href="/codex-carnis?region=shoulder-arm"
            className="rounded-full border border-[#3A2E21]/20 bg-[#FAF4E6]/70 px-2.5 py-1.5 font-mono text-[10px] text-[#4A3F33] transition hover:text-[#231D18]"
          >
            Shoulder Study →
          </Link>
        </div>

        <p
          data-testid="z-anatomy-attribution"
          className="pt-0.5 text-center font-mono text-[9px] tracking-tight text-[#4A3F33]/75"
        >
          Anatomy Mesh: Z-Anatomy / BodyParts3D (CC BY-SA 4.0)
        </p>
      </div>
    </aside>
  );
}
