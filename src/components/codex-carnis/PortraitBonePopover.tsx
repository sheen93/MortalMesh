'use client';

import React, { useState } from 'react';
import {
  Eye,
  Layers,
  Compass,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from '@/components/codex-carnis/CodexIcons';
import { JointDofMiniDiagram } from '@/components/codex-carnis/JointDofMiniDiagram';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  BaseAnatomyLayer,
  BoneGroupSpec,
  DetailLevel,
  SkeletonViewAngle,
  TechniqueKey,
} from '@/types/codexCarnis';

interface PortraitTopBarProps {
  angle: SkeletonViewAngle;
  xrayActive: boolean;
  onAngleChange: (next: SkeletonViewAngle) => void;
  onToggleXRay: () => void;
}

export function PortraitTopBar({
  angle,
  xrayActive,
  onAngleChange,
  onToggleXRay,
}: PortraitTopBarProps) {
  return (
    <header
      data-testid="portrait-top-bar"
      className="z-20 flex w-full shrink-0 items-center justify-between gap-1.5 px-2.5 pt-2.5 pb-1 lg:hidden"
    >
      <div className="parchment-pill flex shrink-0 items-center rounded-full px-2.5 sm:px-3.5 py-1">
        <span
          data-testid="brand-title"
          className="font-serif text-[15px] sm:text-base font-semibold tracking-wide whitespace-nowrap text-[#231D18]"
        >
          Codex Carnis
        </span>
      </div>

      <div className="flex min-w-0 items-center gap-1">
        <div className="parchment-pill flex shrink-0 rounded-full p-0.5 font-mono text-[9.5px] sm:text-[10px]">
          {(['front', 'side', 'back'] as const).map((v) => (
            <button
              key={v}
              type="button"
              data-testid={`portrait-angle-${v}`}
              onClick={() => {
                studioFoley.playBrassClick();
                onAngleChange(v);
              }}
              className={`rounded-full px-2 sm:px-2.5 py-1 capitalize transition ${
                angle === v
                  ? 'bg-[#231D18] font-semibold text-[#FAF4E6]'
                  : 'text-[#4A3F33]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="portrait-aether-toggle-btn"
          title="Aether-Peel Goggles (G)"
          onClick={() => {
            studioFoley.playBrassClick();
            onToggleXRay();
          }}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 sm:px-2.5 py-1.5 font-mono text-[9.5px] sm:text-[10px] font-semibold transition ${
            xrayActive
              ? 'border-[#B83B4B] bg-[#B83B4B] text-[#FAF4E6]'
              : 'parchment-pill text-[#231D18]'
          }`}
        >
          <Eye className="h-3 w-3 shrink-0" />
          <span>Aether Goggles</span>
        </button>
      </div>
    </header>
  );
}

interface PortraitBonePopoverProps {
  bone: BoneGroupSpec | null;
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  onDetailLevelChange: (next: DetailLevel) => void;
  onClose: () => void;
}

export function PortraitBonePopover({
  bone,
  angle,
  detailLevel,
  onDetailLevelChange,
  onClose,
}: PortraitBonePopoverProps) {
  if (!bone) return null;

  const anchor =
    angle === 'side'
      ? bone.calloutAnchorSide
      : angle === 'back'
        ? bone.calloutAnchorBack
        : bone.calloutAnchorFront;
  const placeOnRight = anchor.x < 500;
  const placeBelow = anchor.y < 360;

  return (
    <div
      data-testid="portrait-bone-popover"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={`animate-popover-in parchment-popover fixed inset-x-3 bottom-16 z-30 max-h-[39dvh] overflow-y-auto rounded-2xl border border-[#3A2E21]/25 p-3 shadow-[0_12px_32px_rgba(35,29,24,0.14)] sm:w-80 lg:hidden ${
        placeOnRight ? 'sm:left-auto sm:right-4' : 'sm:left-4 sm:right-auto'
      } ${placeBelow ? 'sm:top-auto sm:bottom-[4.5rem]' : 'sm:top-16 sm:bottom-auto'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-[9px] uppercase tracking-widest text-[#9B2C3B]">
            {bone.regionLabel}
          </div>
          <h3 className="font-serif text-lg font-semibold leading-snug text-[#231D18]">
            {detailLevel === 'detailed' ? bone.detailedName : bone.simplifiedName}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              studioFoley.playBrassClick();
              onDetailLevelChange(detailLevel === 'simplified' ? 'detailed' : 'simplified');
            }}
            className="rounded-full border border-[#3A2E21]/20 px-2 py-0.5 font-mono text-[9px] text-[#4A3F33]"
          >
            {detailLevel === 'simplified' ? 'Simple' : 'Detailed'}
          </button>
          <button
            type="button"
            aria-label="Close bone details"
            onClick={() => {
              studioFoley.playBrassClick();
              onClose();
            }}
            className="rounded-full p-1 text-[#4A3F33] hover:bg-[#3A2E21]/10 hover:text-[#231D18]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <p className="mt-1.5 text-xs leading-snug text-[#231D18]">
        {angle === 'back' ? bone.posteriorNote : bone.shapeCue}
      </p>

      <div className="mt-2">
        <JointDofMiniDiagram bone={bone} compact />
      </div>

      <p className="mt-2 text-[11px] leading-snug text-[#4A3F33]">
        <strong className="text-[#9B2C3B]">Feel It Yourself: </strong>
        {bone.palpationCue}
      </p>

      <p className="mt-2 border-t border-[#3A2E21]/12 pt-1.5 font-mono text-[9px] text-[#4A3F33]/75">
        Anatomy Mesh: Z-Anatomy / BodyParts3D (CC BY-SA 4.0)
      </p>
    </div>
  );
}

interface PortraitBottomDockProps {
  baseLayer: BaseAnatomyLayer;
  technique: TechniqueKey | null;
  showVitruvian: boolean;
  showEightHeadGrid: boolean;
  showJoints: boolean;
  foleyOn: boolean;
  onBaseLayerChange: (next: BaseAnatomyLayer) => void;
  onTechniqueChange: (next: TechniqueKey | null) => void;
  onToggleVitruvian: () => void;
  onToggleEightHeadGrid: () => void;
  onToggleJoints: () => void;
  onToggleFoley: () => void;
  onResetView: () => void;
}

type DockTray = 'none' | 'layer' | 'guides' | 'technique';

const METHOD_DISPLAY: Record<TechniqueKey, string> = {
  loomis: 'Loomis',
  bridgman: 'Bridgman',
  vilppu: 'Vilppu',
};

export function PortraitBottomDock({
  baseLayer,
  technique,
  showVitruvian,
  showEightHeadGrid,
  showJoints,
  foleyOn,
  onBaseLayerChange,
  onTechniqueChange,
  onToggleVitruvian,
  onToggleEightHeadGrid,
  onToggleJoints,
  onToggleFoley,
  onResetView,
}: PortraitBottomDockProps) {
  const [tray, setTray] = useState<DockTray>('none');
  const activeMethodLabel = technique ? METHOD_DISPLAY[technique] : 'Method';

  return (
    <footer
      data-testid="portrait-bottom-dock"
      className="relative z-20 flex h-14 w-full shrink-0 items-center justify-center px-2 lg:hidden"
    >
      {/* Floating Sub-Menu Trays (position: absolute — ZERO vertical layout shift!) */}
      {tray === 'layer' && (
        <div
          data-testid="portrait-tray-layer"
          className="animate-popover-in parchment-pill absolute bottom-[calc(100%+6px)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full p-1 font-mono text-[10px]"
        >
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
              data-testid={`portrait-layer-${id}`}
              onClick={() => {
                if (id === 'all3') {
                  studioFoley.playTriLayerShutterClick(true);
                } else {
                  studioFoley.playLayerDetentClick();
                }
                onBaseLayerChange(id);
                setTray('none');
              }}
              className={`whitespace-nowrap rounded-full px-3 py-1 ${
                baseLayer === id
                  ? id === 'all3'
                    ? 'bg-[#B83B4B] font-semibold text-[#FAF4E6]'
                    : 'bg-[#231D18] text-[#FAF4E6]'
                  : 'text-[#4A3F33]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tray === 'guides' && (
        <div
          data-testid="portrait-tray-guides"
          className="animate-popover-in parchment-pill absolute bottom-[calc(100%+6px)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full p-1 font-mono text-[10px]"
        >
          <button
            type="button"
            data-testid="portrait-guide-vitruvian"
            onClick={() => {
              studioFoley.playBrassClick();
              onToggleVitruvian();
            }}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
              showVitruvian ? 'bg-[#231D18] text-[#FAF4E6]' : 'text-[#4A3F33]'
            }`}
          >
            Vitruvian
          </button>
          <button
            type="button"
            onClick={() => {
              studioFoley.playBrassClick();
              onToggleEightHeadGrid();
            }}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
              showEightHeadGrid ? 'bg-[#231D18] text-[#FAF4E6]' : 'text-[#4A3F33]'
            }`}
          >
            8-Head
          </button>
          <button
            type="button"
            onClick={() => {
              studioFoley.playBrassClick();
              onToggleJoints();
            }}
            className={`whitespace-nowrap rounded-full px-2.5 py-1 ${
              showJoints ? 'bg-[#B83B4B] text-[#FAF4E6]' : 'text-[#4A3F33]'
            }`}
          >
            Joints
          </button>
        </div>
      )}

      {tray === 'technique' && (
        <div
          data-testid="portrait-tray-method"
          className="animate-popover-in parchment-pill absolute bottom-[calc(100%+6px)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full p-1 font-mono text-[10px]"
        >
          {([null, 'loomis', 'bridgman', 'vilppu'] as const).map((t) => (
            <button
              key={t ?? 'off'}
              type="button"
              data-testid={`portrait-method-opt-${t ?? 'off'}`}
              onClick={() => {
                studioFoley.playGraphiteScratch(0.14);
                onTechniqueChange(t);
                setTray('none');
              }}
              className={`whitespace-nowrap rounded-full px-2.5 py-1 capitalize ${
                technique === t ? 'bg-[#355E8C] text-[#FAF4E6]' : 'text-[#4A3F33]'
              }`}
            >
              {t ?? 'Off'}
            </button>
          ))}
        </div>
      )}

      {/* Single-line zero-wrap bottom dock (NO duplicate X-Ray!) */}
      <div className="parchment-pill flex max-w-full items-center gap-1 overflow-x-auto whitespace-nowrap rounded-full px-2 py-1 font-mono text-[10px]">
        <button
          type="button"
          data-testid="portrait-layer-btn"
          onClick={() => setTray((t) => (t === 'layer' ? 'none' : 'layer'))}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 ${
            tray === 'layer' ? 'bg-[#231D18] text-[#FAF4E6]' : 'text-[#4A3F33]'
          }`}
        >
          <Layers className="h-3 w-3" /> Layer
        </button>

        <button
          type="button"
          data-testid="portrait-guides-btn"
          onClick={() => setTray((t) => (t === 'guides' ? 'none' : 'guides'))}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 ${
            tray === 'guides' ? 'bg-[#231D18] text-[#FAF4E6]' : 'text-[#4A3F33]'
          }`}
        >
          <Compass className="h-3 w-3" /> Guides
        </button>

        <button
          type="button"
          data-testid="portrait-method-btn"
          onClick={() => setTray((t) => (t === 'technique' ? 'none' : 'technique'))}
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 ${
            tray === 'technique' || technique ? 'bg-[#355E8C] text-[#FAF4E6]' : 'text-[#4A3F33]'
          }`}
        >
          <Sparkles className="h-3 w-3" /> {activeMethodLabel}
        </button>

        <button
          type="button"
          aria-label={foleyOn ? 'Mute sound' : 'Enable sound'}
          onClick={onToggleFoley}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[#4A3F33] hover:text-[#231D18]"
        >
          {foleyOn ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
        </button>

        <button
          type="button"
          aria-label="Reset view"
          onClick={() => {
            setTray('none');
            onResetView();
          }}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[#4A3F33] hover:text-[#231D18]"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>
    </footer>
  );
}
