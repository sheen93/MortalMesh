'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PwaStatusFooter, type PwaState } from '@/components/PwaManager';
import type { ViewportProfile } from '@/hooks/useViewportProfile';
import type {
  BodyMassMorphs,
  FigureProportions,
  LayerVisibility,
  StudioThemeId,
} from '@/types/anatomy';
import {
  BODY_MASS_PRESET_ORDER,
  BODY_MASS_PRESETS,
  clampBodyMass,
  detectMatchingBodyMassPreset,
  detectMatchingProportionPreset,
  PROPORTION_LIMITS,
  PROPORTION_PRESET_ORDER,
  PROPORTION_PRESETS,
  type BodyMassPresetId,
  type ProportionPresetId,
} from '@/data/proportions';
import {
  MAX_STUDIO_PROPS,
  STUDIO_PROP_CATALOG,
  STUDIO_PROP_ORDER,
  type StudioProp,
  type StudioPropType,
} from '@/types/props';
import {
  clampZAnatomyLayers,
  MANNEQUIN_FINISHES,
  MANNEQUIN_FINISH_ORDER,
  MAX_MANNEQUINS,
  type MannequinFinish,
  type MannequinRecord,
  type ZAnatomyLayerState,
} from '@/types/scene';
import {
  MODEL_CATALOG,
  MODEL_ORDER,
  type MannequinModelId,
} from '@/data/modelCatalog';
import {
  filterPosePresets,
  POSE_CATEGORIES,
  POSE_PRESETS,
  type PoseCategory,
} from '@/data/poses';
import { STUDIO_THEMES } from '@/data/studioThemes';
import {
  AccordionSection,
  BoxIcon,
  CameraIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  ExpandGalleryIcon,
  EyeIcon,
  EyeOffIcon,
  FilePlusIcon,
  FlipHorizontalIcon,
  FolderOpenIcon,
  LayersIcon,
  LockIcon,
  LogoMarkIcon,
  PanelToggleIcon,
  PlusIcon,
  PrecisionSlider,
  RotateCcwIcon,
  SaveIcon,
  SearchIcon,
  Share2Icon,
  SparklesIcon,
  ToggleSwitch,
  TrashIcon,
  UnlockIcon,
  UploadIcon,
  UsersIcon,
  XIcon,
} from '@/components/StudioPrimitives';

interface FloatingSidebarProps {
  studioTheme: StudioThemeId;
  viewport: ViewportProfile;
  isHudMinimized?: boolean;
  containInPane?: boolean;
  paneTopOffsetPx?: number;
  hideCollapsedTrigger?: boolean;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  mannequins: readonly MannequinRecord[];
  activeMannequinId: string;
  onSelectMannequin: (id: string) => void;
  onAddMannequin: () => void;
  onDuplicateMannequin: () => void;
  onToggleLockMannequin: (id: string) => void;
  onToggleVisibleMannequin: (id: string) => void;
  onChangeMannequinFinish: (id: string, finish: MannequinFinish) => void;
  onChangeMannequinModel: (id: string, modelId: MannequinModelId) => void;
  onChangeMannequinProportions: (
    id: string,
    patch: Partial<FigureProportions>
  ) => void;
  onApplyProportionPreset: (id: string, presetId: ProportionPresetId) => void;
  onChangeBodyMass: (id: string, patch: Partial<BodyMassMorphs>) => void;
  onApplyBodyMassPreset: (id: string, presetId: BodyMassPresetId) => void;
  onCommitSliderHistory: () => void;
  onToggleSkeletonMode: () => void;
  onTogglePlanarHead: () => void;
  onFrameBust: () => void;
  onToggleMuscleLayer: () => void;
  onActivateSkeletonMuscles: () => void;
  onChangeMuscleOpacity: (opacity: number) => void;
  onChangeZAnatomyLayers: (patch: Partial<ZAnatomyLayerState>) => void;
  onSwitchToSculptedEcorche: () => void;
  muscleInspectEnabled: boolean;
  onToggleMuscleInspect: () => void;
  onDeleteMannequin: (id: string) => void;
  layers: LayerVisibility;
  onToggleLayer: (layer: keyof LayerVisibility) => void;
  activePosePresetId: string | null;
  onSelectPosePreset: (presetId: string) => void;
  onOpenPoseLibrary: () => void;
  onOpenPhotoToPose: () => void;
  aiCacheReady: boolean;
  onMirrorPose: () => void;
  onExportPoseJson: () => void;
  onImportSceneOrPoseJson: (file: File) => void;
  onExportSceneJson: () => void;
  onSharePoseLink: () => void;
  onNewBlankScene: () => void;
  studioProps: readonly StudioProp[];
  selectedPropId: string | null;
  onSelectProp: (id: string | null) => void;
  onAddProp: (type: StudioPropType) => void;
  onToggleLockProp: (id: string) => void;
  onToggleVisibleProp: (id: string) => void;
  onDeleteProp: (id: string) => void;
  pwa: PwaState;
  onInstallApp: () => void;
}

export function FloatingSidebar({
  studioTheme,
  viewport,
  isHudMinimized = false,
  containInPane = false,
  paneTopOffsetPx = 0,
  hideCollapsedTrigger,
  isOpen,
  onToggleOpen,
  mannequins,
  activeMannequinId,
  onSelectMannequin,
  onAddMannequin,
  onDuplicateMannequin,
  onToggleLockMannequin,
  onToggleVisibleMannequin,
  onChangeMannequinFinish,
  onChangeMannequinModel,
  onChangeMannequinProportions,
  onApplyProportionPreset,
  onChangeBodyMass,
  onApplyBodyMassPreset,
  onCommitSliderHistory,
  onToggleSkeletonMode,
  onTogglePlanarHead,
  onFrameBust,
  onToggleMuscleLayer,
  onActivateSkeletonMuscles,
  onChangeMuscleOpacity,
  onChangeZAnatomyLayers,
  onSwitchToSculptedEcorche,
  muscleInspectEnabled,
  onToggleMuscleInspect,
  onDeleteMannequin,
  layers,
  onToggleLayer,
  activePosePresetId,
  onSelectPosePreset,
  onOpenPoseLibrary,
  onOpenPhotoToPose,
  aiCacheReady,
  onMirrorPose,
  onExportPoseJson,
  onImportSceneOrPoseJson,
  onExportSceneJson,
  onSharePoseLink,
  onNewBlankScene,
  studioProps,
  selectedPropId,
  onSelectProp,
  onAddProp,
  onToggleLockProp,
  onToggleVisibleProp,
  onDeleteProp,
  pwa,
  onInstallApp,
}: FloatingSidebarProps) {
  const [poseQuery, setPoseQuery] = useState('');
  const [poseCategory, setPoseCategory] = useState<PoseCategory | 'all'>('all');
  const [isProportionsOpen, setIsProportionsOpen] = useState(false);
  const poseFileInputRef = useRef<HTMLInputElement>(null);
  const sceneFileInputRef = useRef<HTMLInputElement>(null);
  const [openSections, setOpenSections] = useState({
    figures: true,
    presets: true,
    props: false,
    files: false,
    layers: false,
  });

  const isDrawerOverlay = viewport.isMobile || viewport.isCompactLandscape;

  useEffect(() => {
    if (selectedPropId) {
      setOpenSections((prev) => (prev.props ? prev : { ...prev, props: true }));
    }
  }, [selectedPropId]);

  const filteredPoses = useMemo(
    () => filterPosePresets(poseQuery, poseCategory),
    [poseQuery, poseCategory]
  );

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeMannequin =
    mannequins.find((m) => m.id === activeMannequinId) ?? mannequins[0];
  const isLocked = activeMannequin?.locked ?? false;
  const atCapacity = mannequins.length >= MAX_MANNEQUINS;
  const canDeleteFigure = mannequins.length > 1;
  const propsAtCapacity = studioProps.length >= MAX_STUDIO_PROPS;

  const theme = STUDIO_THEMES[studioTheme];
  const { ui } = theme;

  const safeTopStyle = 'calc(env(safe-area-inset-top, 0px) + 12px)';
  const safeLeftStyle = 'calc(env(safe-area-inset-left, 0px) + 12px)';
  const compactSafeLeftStyle = 'calc(env(safe-area-inset-left, 0px) + 10px)';
  const useOverlayDrawer = isDrawerOverlay || containInPane;
  const clearTopModeBar =
    !containInPane && (useOverlayDrawer || viewport.width < 1100);

  const suppressCollapsedTrigger = hideCollapsedTrigger ?? containInPane;

  if (!isOpen) {
    // PadWorkspace's unified top header already includes the Stage drawer trigger.
    if (suppressCollapsedTrigger) return null;

    return (
      <aside
        aria-label="Viewport controls"
        aria-hidden={isHudMinimized}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          top:
            paneTopOffsetPx > 0
              ? `${paneTopOffsetPx + 8}px`
              : safeTopStyle,
          left: isDrawerOverlay ? compactSafeLeftStyle : safeLeftStyle,
        }}
        className={`fixed z-20 flex select-none transition-all duration-200 ${ui.panel} ${
          isDrawerOverlay
            ? 'h-[38px] w-[38px] items-center justify-center rounded-xl p-0'
            : 'min-h-[42px] items-center gap-2 rounded-2xl px-3 py-1.5'
        } ${
          isHudMinimized
            ? 'opacity-0 -translate-x-4 pointer-events-none'
            : 'opacity-100 translate-x-0 pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-expanded={false}
          aria-controls="sidebar-controls-panel"
          aria-label="Expand sidebar controls"
          title="Open Stage Inspector"
          className={`flex items-center justify-center rounded-lg transition-colors ${ui.textPrimary} ${
            isDrawerOverlay ? 'h-full w-full' : 'min-h-[30px] gap-2'
          }`}
        >
          {isDrawerOverlay ? (
            <PanelToggleIcon collapsed className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <LogoMarkIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.13em]">
                Mortal Mesh
              </span>
              <PanelToggleIcon collapsed className="h-3.5 w-3.5 shrink-0 opacity-80" />
            </>
          )}
        </button>
      </aside>
    );
  }

  return (
    <>
      {useOverlayDrawer && (
        <div
          aria-hidden="true"
          onClick={() => onToggleOpen(false)}
          onPointerDown={(event) => event.stopPropagation()}
          className="fixed inset-0 z-[25] bg-black/25 backdrop-blur-[1px]"
        />
      )}
      <aside
        aria-label="Viewport controls"
        aria-hidden={isHudMinimized}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          top:
            containInPane && paneTopOffsetPx > 0
              ? `${paneTopOffsetPx + 8}px`
              : clearTopModeBar
                ? 'calc(env(safe-area-inset-top, 0px) + 56px)'
                : safeTopStyle,
          left: safeLeftStyle,
          maxHeight:
            containInPane && paneTopOffsetPx > 0
              ? `calc(100dvh - ${paneTopOffsetPx + 20}px)`
              : clearTopModeBar
                ? 'calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 132px)'
                : 'calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 5.75rem)',
        }}
        className={`fixed flex flex-col overflow-hidden rounded-2xl select-none transition-all duration-200 ${ui.panel} ${
          isHudMinimized
            ? 'opacity-0 -translate-x-4 pointer-events-none'
            : 'opacity-100 translate-x-0 pointer-events-auto'
        } ${
          useOverlayDrawer
            ? 'z-40 w-[min(88vw,320px)]'
            : viewport.isTablet
              ? 'z-20 w-[264px]'
              : 'z-20 w-[276px]'
        }`}
      >
        {/* Header */}
        <header
          className={`flex shrink-0 items-center justify-between px-3.5 py-2.5 backdrop-blur-xl ${ui.header}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <LogoMarkIcon className={`h-3.5 w-3.5 shrink-0 ${ui.textPrimary}`} />
            <h1
              className={`text-[11px] font-semibold uppercase tracking-[0.14em] truncate ${ui.textPrimary}`}
            >
              Mortal Mesh
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onToggleOpen(false)}
            aria-expanded
            aria-controls="sidebar-controls-panel"
            aria-label="Collapse sidebar controls"
            title="Collapse Stage Inspector"
            className={`flex ${
              useOverlayDrawer || viewport.isCoarsePointer ? 'h-9 w-9' : 'h-6 w-6'
            } items-center justify-center rounded-lg transition-colors ${ui.iconButton}`}
          >
            <PanelToggleIcon collapsed={false} className="h-3.5 w-3.5" />
          </button>
        </header>

        {/* Scrollable Accordion Stack */}
        <div
          id="sidebar-controls-panel"
          className={`studio-scroll studio-modal-scroll flex-1 overflow-y-auto ${ui.divider}`}
        >
          {/* 1. Scene Figures */}
          <AccordionSection
            id="scene-figures"
            title="Scene Figures"
            icon={<UsersIcon className="h-3.5 w-3.5" />}
            badge={`${mannequins.length}/${MAX_MANNEQUINS}`}
            isOpen={openSections.figures}
            onToggle={() => toggleSection('figures')}
            theme={theme}
          >
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={atCapacity}
                onClick={onAddMannequin}
                title={
                  atCapacity
                    ? `Maximum ${MAX_MANNEQUINS} figures`
                    : 'Add another figure beside existing ones'
                }
                className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  atCapacity ? ui.pillButtonDisabled : ui.pillButton
                }`}
              >
                <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Add Figure</span>
              </button>
              <button
                type="button"
                disabled={atCapacity}
                onClick={onDuplicateMannequin}
                title={
                  atCapacity
                    ? `Maximum ${MAX_MANNEQUINS} figures`
                    : 'Duplicate active figure with its current pose'
                }
                className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors ${
                  atCapacity ? ui.pillButtonDisabled : ui.pillButton
                }`}
              >
                <CopyIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Duplicate</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {mannequins.map((fig) => {
                const isSelected = fig.id === activeMannequinId;
                const finishSpec = MANNEQUIN_FINISHES[fig.finish];
                return (
                  <div
                    key={fig.id}
                    className={`rounded-xl p-1.5 space-y-1.5 transition-colors ${
                      isSelected ? ui.card : 'border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSelectMannequin(fig.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex-1 min-w-0 flex items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors ${
                          isSelected
                            ? `${ui.textPrimary} font-semibold`
                            : `${ui.textSecondary} hover:bg-zinc-500/10`
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: finishSpec.swatchHex }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[11.5px]">{fig.name}</span>
                        {!isSelected && fig.modelId !== 'classic' && (
                          <span
                            className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-mono uppercase ${ui.monoPill}`}
                          >
                            {MODEL_CATALOG[fig.modelId].shortLabel}
                          </span>
                        )}
                        {!fig.visible && (
                          <span
                            className={`text-[9.5px] font-mono uppercase ${ui.textMuted}`}
                          >
                            Hidden
                          </span>
                        )}
                      </button>

                      {!isSelected && (
                        <button
                          type="button"
                          aria-pressed={fig.locked}
                          aria-label={
                            fig.locked ? `Unlock ${fig.name}` : `Lock ${fig.name}`
                          }
                          title={
                            fig.locked
                              ? 'Unlock figure'
                              : 'Lock figure (immune to edits & gravity)'
                          }
                          onClick={() => onToggleLockMannequin(fig.id)}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                            fig.locked ? ui.pillButtonActive : ui.iconButton
                          }`}
                        >
                          {fig.locked ? (
                            <LockIcon className="h-3 w-3" />
                          ) : (
                            <UnlockIcon className="h-3 w-3" />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        aria-pressed={!fig.visible}
                        aria-label={
                          fig.visible ? `Hide ${fig.name}` : `Show ${fig.name}`
                        }
                        title={fig.visible ? 'Hide figure' : 'Show figure'}
                        onClick={() => onToggleVisibleMannequin(fig.id)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                          !fig.visible ? ui.pillButtonActive : ui.iconButton
                        }`}
                      >
                        {fig.visible ? (
                          <EyeIcon className="h-3 w-3" />
                        ) : (
                          <EyeOffIcon className="h-3 w-3" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={!canDeleteFigure}
                        aria-label={`Delete ${fig.name}`}
                        title={
                          canDeleteFigure
                            ? `Delete ${fig.name}`
                            : 'At least one figure is required'
                        }
                        onClick={() => {
                          if (canDeleteFigure) onDeleteMannequin(fig.id);
                        }}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                          canDeleteFigure
                            ? ui.iconButton
                            : `opacity-30 cursor-not-allowed ${ui.textMuted}`
                        }`}
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>

                    {isSelected && (
                      <div className="space-y-1.5 px-2 pb-0.5">
                        <div className="space-y-1">
                          <span
                            className={`block text-[10px] font-medium ${ui.textMuted}`}
                          >
                            Model: {MODEL_CATALOG[fig.modelId].label}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {MODEL_ORDER.map((modelId) => {
                              const spec = MODEL_CATALOG[modelId];
                              const selectedModel = fig.modelId === modelId;
                              return (
                                <button
                                  key={modelId}
                                  type="button"
                                  data-model-id={modelId}
                                  disabled={fig.locked}
                                  aria-pressed={selectedModel}
                                  title={
                                    fig.locked
                                      ? `Unlock ${fig.name} to switch model`
                                      : `${spec.label} — ${spec.description}`
                                  }
                                  onClick={() =>
                                    onChangeMannequinModel(fig.id, modelId)
                                  }
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                                    fig.locked
                                      ? ui.pillButtonDisabled
                                      : selectedModel
                                        ? ui.pillButtonActive
                                        : ui.pillButton
                                  }`}
                                >
                                  {spec.shortLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {fig.modelId === 'z-anatomy' ? (
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-medium ${ui.textMuted}`}
                            >
                              Shading:{' '}
                              {clampZAnatomyLayers(fig.zAnatomyLayers)
                                .colorMode === 'studio'
                                ? 'Studio Clay'
                                : 'Functional 6-Color'}
                            </span>
                            <span
                              className={`text-[9.5px] font-medium ${ui.textMuted}`}
                            >
                              22-Bone Core Rig
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-medium ${ui.textMuted}`}
                            >
                              Finish:{' '}
                              {fig.finish === 'classic'
                                ? MODEL_CATALOG[fig.modelId].defaultFinishLabel
                                : finishSpec.label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {MANNEQUIN_FINISH_ORDER.map((finishId) => {
                                const opt = MANNEQUIN_FINISHES[finishId];
                                const selectedFinish = fig.finish === finishId;
                                const optLabel =
                                  finishId === 'classic'
                                    ? MODEL_CATALOG[fig.modelId]
                                        .defaultFinishLabel
                                    : opt.label;
                                return (
                                  <button
                                    key={finishId}
                                    type="button"
                                    aria-label={`${optLabel} finish`}
                                    aria-pressed={selectedFinish}
                                    title={optLabel}
                                    onClick={() =>
                                      onChangeMannequinFinish(fig.id, finishId)
                                    }
                                    className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                                      selectedFinish
                                        ? 'scale-115 ring-1 ring-offset-1 ring-current'
                                        : 'opacity-75 hover:opacity-100'
                                    }`}
                                    style={{
                                      backgroundColor: opt.swatchHex,
                                      borderColor: 'rgba(0,0,0,0.28)',
                                    }}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Collapsible Proportions Morph Sub-Drawer */}
                        {(() => {
                          const matchedCanon = detectMatchingProportionPreset(
                            fig.proportions
                          );
                          const badgeLabel = matchedCanon
                            ? PROPORTION_PRESETS[matchedCanon].shortLabel
                            : 'Custom';
                          return (
                            <div className={`border-t pt-1.5 ${ui.hairline}`}>
                              <button
                                type="button"
                                data-testid="proportions-toggle"
                                aria-expanded={isProportionsOpen}
                                onClick={() =>
                                  setIsProportionsOpen((prev) => !prev)
                                }
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-1 py-1 text-left text-[10.5px] font-medium transition-colors ${ui.textSecondary} hover:bg-zinc-500/10`}
                              >
                                <span>Proportions</span>
                                <span className="flex items-center gap-1">
                                  <span
                                    className={`rounded px-1 py-0.5 font-mono text-[9.5px] ${ui.monoPill}`}
                                  >
                                    {badgeLabel}
                                  </span>
                                  <ChevronDownIcon
                                    className={`h-3 w-3 transition-transform ${
                                      isProportionsOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </span>
                              </button>

                              {isProportionsOpen && (
                                <div className="mt-1.5 space-y-2 px-0.5 pb-1">
                                  <div className="flex items-center gap-1">
                                    {PROPORTION_PRESET_ORDER.map((presetId) => {
                                      const preset =
                                        PROPORTION_PRESETS[presetId];
                                      const isCanonActive =
                                        matchedCanon === presetId;
                                      return (
                                        <button
                                          key={presetId}
                                          type="button"
                                          data-proportion-preset={presetId}
                                          disabled={fig.locked}
                                          aria-pressed={isCanonActive}
                                          title={preset.description}
                                          onClick={() =>
                                            onApplyProportionPreset(
                                              fig.id,
                                              presetId
                                            )
                                          }
                                          className={`flex-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                                            fig.locked
                                              ? ui.pillButtonDisabled
                                              : isCanonActive
                                                ? ui.pillButtonActive
                                                : ui.pillButton
                                          }`}
                                        >
                                          {preset.shortLabel}
                                        </button>
                                      );
                                    })}
                                    <button
                                      type="button"
                                      disabled={fig.locked}
                                      title="Reset proportions to Natural (7.5H)"
                                      aria-label="Reset proportions"
                                      onClick={() =>
                                        onApplyProportionPreset(
                                          fig.id,
                                          'natural'
                                        )
                                      }
                                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                                        fig.locked
                                          ? ui.pillButtonDisabled
                                          : ui.pillButton
                                      }`}
                                    >
                                      <RotateCcwIcon className="h-3 w-3" />
                                    </button>
                                  </div>

                                  {(
                                    [
                                      'headScale',
                                      'shoulderWidth',
                                      'torsoLength',
                                      'hipWidth',
                                      'limbLength',
                                    ] as const
                                  ).map((key) => {
                                    const spec = PROPORTION_LIMITS[key];
                                    const val = fig.proportions[key];
                                    return (
                                      <PrecisionSlider
                                        key={key}
                                        id={`prop-${fig.id}-${key}`}
                                        label={spec.label}
                                        value={val}
                                        min={spec.min}
                                        max={spec.max}
                                        step={spec.step}
                                        disabled={fig.locked}
                                        displayValue={`${Math.round(val * 100)}%`}
                                        onChange={(nextVal) =>
                                          onChangeMannequinProportions(
                                            fig.id,
                                            { [key]: nextVal }
                                          )
                                        }
                                        onCommit={onCommitSliderHistory}
                                        theme={theme}
                                      />
                                    );
                                  })}

                                  {/* Runtime GPU Body-Mass Morphs (Surface mannequins only) */}
                                  <div className={`border-t pt-2 space-y-2 ${ui.hairline}`}>
                                    <div className="flex items-center justify-between gap-2">
                                      <span className={`text-[10.5px] font-medium ${ui.textSecondary}`}>
                                        Body Mass (GPU)
                                      </span>
                                      {!MODEL_CATALOG[fig.modelId]
                                        .supportsBodyMassMorphs && (
                                        <span
                                          data-testid="body-mass-na-badge"
                                          className={`text-[9.5px] ${ui.textMuted}`}
                                        >
                                          {fig.modelId === 'z-anatomy'
                                            ? 'N/A on Écorché'
                                            : 'Surface only'}
                                        </span>
                                      )}
                                    </div>
                                    {(() => {
                                      const bm = clampBodyMass(
                                        fig.proportions.bodyMass
                                      );
                                      const matchedMass =
                                        detectMatchingBodyMassPreset(bm);
                                      const bmDisabled =
                                        fig.locked ||
                                        !MODEL_CATALOG[fig.modelId]
                                          .supportsBodyMassMorphs;
                                      return (
                                        <>
                                          <div className="flex items-center gap-1">
                                            {BODY_MASS_PRESET_ORDER.map((presetId) => {
                                              const spec =
                                                BODY_MASS_PRESETS[presetId];
                                              const isActivePreset =
                                                matchedMass === presetId;
                                              return (
                                                <button
                                                  key={presetId}
                                                  type="button"
                                                  data-testid={`body-mass-preset-${presetId}`}
                                                  disabled={bmDisabled}
                                                  aria-pressed={isActivePreset}
                                                  title={spec.description}
                                                  onClick={() =>
                                                    onApplyBodyMassPreset(
                                                      fig.id,
                                                      presetId
                                                    )
                                                  }
                                                  className={`flex-1 rounded-md px-1 py-1 text-[9.5px] font-medium transition-colors ${
                                                    bmDisabled
                                                      ? ui.pillButtonDisabled
                                                      : isActivePreset
                                                        ? ui.pillButtonActive
                                                        : ui.pillButton
                                                  }`}
                                                >
                                                  {spec.label}
                                                </button>
                                              );
                                            })}
                                          </div>
                                          {(
                                            [
                                              { key: 'athletic', label: 'Athletic' },
                                              { key: 'soft', label: 'Soft' },
                                              { key: 'slender', label: 'Slender' },
                                            ] as const
                                          ).map((item) => {
                                            const mVal = bm[item.key];
                                            return (
                                              <PrecisionSlider
                                                key={item.key}
                                                id={`body-mass-${fig.id}-${item.key}`}
                                                testId={`body-mass-slider-${item.key}`}
                                                label={item.label}
                                                value={mVal}
                                                min={0}
                                                max={1}
                                                step={0.01}
                                                disabled={bmDisabled}
                                                displayValue={`${Math.round(mVal * 100)}%`}
                                                onChange={(nextVal) =>
                                                  onChangeBodyMass(fig.id, {
                                                    [item.key]: nextVal,
                                                  })
                                                }
                                                onCommit={onCommitSliderHistory}
                                                theme={theme}
                                              />
                                            );
                                          })}
                                        </>
                                      );
                                    })()}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AccordionSection>

          {/* Concise non-interactive lock notice for active figure */}
          {isLocked && activeMannequin && (
            <div
              role="status"
              className="px-3.5 py-2 flex items-center gap-2"
            >
              <LockIcon className={`h-3.5 w-3.5 shrink-0 ${ui.textPrimary}`} />
              <span
                className={`text-[11px] font-medium leading-tight ${ui.textPrimary}`}
              >
                Figure locked — unlock in bottom dock
              </span>
            </div>
          )}

          {/* 2. Pose Presets */}
          <AccordionSection
            id="pose-presets"
            title="Pose Presets"
            icon={<SparklesIcon className="h-3.5 w-3.5" />}
            badge={`${filteredPoses.length}/${POSE_PRESETS.length}`}
            isOpen={openSections.presets}
            onToggle={() => toggleSection('presets')}
            theme={theme}
          >
            {/* On-Device AI Photo-to-Pose Launch Button */}
            <button
              type="button"
              data-testid="open-photo-to-pose-btn"
              onClick={onOpenPhotoToPose}
              title="Reconstruct 3D pose & hand gestures directly from a reference photo (100% on-device)"
              className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${ui.pillButton}`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <CameraIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Photo → Pose</span>
              </span>
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${ui.monoPill}`}
              >
                {aiCacheReady ? 'AI · Offline' : 'AI'}
              </span>
            </button>

            {/* Search + Expand Gallery Row */}
            <div className="flex items-center gap-1.5">
              <div
                className={`flex flex-1 min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 ${ui.card}`}
              >
                <SearchIcon className={`h-3.5 w-3.5 shrink-0 ${ui.textMuted}`} />
                <input
                  type="text"
                  value={poseQuery}
                  onChange={(event) => setPoseQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && poseQuery.length > 0) {
                      event.stopPropagation();
                      setPoseQuery('');
                    }
                  }}
                  placeholder="Search 50 poses..."
                  aria-label="Search 50 poses"
                  className={`w-full min-w-0 bg-transparent text-[11px] outline-none placeholder:opacity-60 ${ui.textPrimary}`}
                />
                {poseQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPoseQuery('')}
                    aria-label="Clear pose search"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded ${ui.iconButton}`}
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenPoseLibrary}
                aria-label="Expand 50-pose gallery"
                title="Expand Gallery"
                className={`flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-lg transition-colors ${ui.pillButton}`}
              >
                <ExpandGalleryIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Horizontal Category Filter Pills */}
            <div className="studio-scroll flex items-center gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                aria-pressed={poseCategory === 'all'}
                onClick={() => {
                  setPoseCategory('all');
                  setPoseQuery('');
                }}
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                  poseCategory === 'all' ? ui.pillButtonActive : ui.pillButton
                }`}
              >
                All
              </button>
              {POSE_CATEGORIES.map((cat) => {
                const isSelected = poseCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setPoseCategory(cat.id);
                      if (
                        poseQuery.trim().length > 0 &&
                        filterPosePresets(poseQuery, cat.id).length === 0
                      ) {
                        setPoseQuery('');
                      }
                    }}
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                      isSelected ? ui.pillButtonActive : ui.pillButton
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Pose List */}
            <div className="studio-scroll max-h-[220px] space-y-1 overflow-y-auto pr-0.5">
              {filteredPoses.length > 0 ? (
                filteredPoses.map((preset) => {
                  const isSelected = activePosePresetId === preset.id;
                  const isAerial = !preset.groundSnap && preset.elevationY > 0;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-disabled={isLocked}
                      aria-pressed={isSelected}
                      title={
                        isLocked
                          ? 'Unlock figure to apply a pose'
                          : preset.description
                      }
                      onClick={() => onSelectPosePreset(preset.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-all duration-150 ${
                        isLocked
                          ? ui.pillButtonDisabled
                          : isSelected
                            ? ui.pillButtonActive
                            : ui.pillButton
                      }`}
                    >
                      <span className="truncate">{preset.name}</span>
                      {isAerial && (
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                            isSelected && !isLocked
                              ? 'border border-current opacity-80'
                              : ui.monoPill
                          }`}
                        >
                          AIR
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <div
                  className={`flex flex-col items-center gap-2 rounded-lg px-2.5 py-3 text-center text-[11px] ${ui.card} ${ui.textMuted}`}
                >
                  <span>No poses match your filter</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPoseQuery('');
                      setPoseCategory('all');
                    }}
                    className={`rounded-md px-2.5 py-1 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
                  >
                    Show all 50 poses
                  </button>
                </div>
              )}
            </div>

            <div className={`border-t pt-2.5 ${ui.hairline}`}>
              <button
                type="button"
                disabled={isLocked}
                onClick={onMirrorPose}
                title={
                  isLocked
                    ? 'Unlock figure to mirror pose'
                    : 'Mirror left and right limbs across the body midline'
                }
                className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  isLocked ? ui.pillButtonDisabled : ui.pillButton
                }`}
              >
                <FlipHorizontalIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Mirror L↔R</span>
              </button>
            </div>
          </AccordionSection>

          {/* 3. Studio Props */}
          <AccordionSection
            id="studio-props"
            title="Studio Props"
            icon={<BoxIcon className="h-3.5 w-3.5" />}
            badge={`${studioProps.length}/${MAX_STUDIO_PROPS}`}
            isOpen={openSections.props}
            onToggle={() => toggleSection('props')}
            theme={theme}
          >
            <div className="grid grid-cols-3 gap-1">
              {STUDIO_PROP_ORDER.map((type) => {
                const spec = STUDIO_PROP_CATALOG[type];
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={propsAtCapacity}
                    onClick={() => onAddProp(type)}
                    title={
                      propsAtCapacity
                        ? `Maximum ${MAX_STUDIO_PROPS} props reached`
                        : `Spawn ${spec.label}`
                    }
                    className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[10.5px] font-medium transition-colors ${
                      propsAtCapacity ? ui.pillButtonDisabled : ui.pillButton
                    }`}
                  >
                    <PlusIcon className="h-3 w-3 shrink-0" />
                    <span className="truncate">{spec.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {studioProps.length > 0 ? (
              <div className="studio-scroll max-h-[140px] space-y-1 overflow-y-auto pr-0.5">
                {studioProps.map((prop) => {
                  const isSelected = prop.id === selectedPropId;
                  return (
                    <div
                      key={prop.id}
                      className={`flex items-center gap-1 rounded-xl p-1 transition-colors ${
                        isSelected ? ui.card : 'border border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProp(isSelected ? null : prop.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`flex-1 min-w-0 rounded-lg px-2 py-1 text-left text-[11px] truncate transition-colors ${
                          isSelected
                            ? `${ui.textPrimary} font-semibold`
                            : `${ui.textSecondary} hover:bg-zinc-500/10`
                        }`}
                      >
                        {prop.name}
                      </button>
                      <button
                        type="button"
                        aria-pressed={prop.locked}
                        aria-label={
                          prop.locked
                            ? `Unlock ${prop.name}`
                            : `Lock ${prop.name}`
                        }
                        onClick={() => onToggleLockProp(prop.id)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                          prop.locked ? ui.pillButtonActive : ui.iconButton
                        }`}
                      >
                        {prop.locked ? (
                          <LockIcon className="h-3 w-3" />
                        ) : (
                          <UnlockIcon className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-pressed={!prop.visible}
                        aria-label={
                          prop.visible
                            ? `Hide ${prop.name}`
                            : `Show ${prop.name}`
                        }
                        onClick={() => onToggleVisibleProp(prop.id)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                          !prop.visible ? ui.pillButtonActive : ui.iconButton
                        }`}
                      >
                        {prop.visible ? (
                          <EyeIcon className="h-3 w-3" />
                        ) : (
                          <EyeOffIcon className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${prop.name}`}
                        onClick={() => onDeleteProp(prop.id)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${ui.iconButton}`}
                      >
                        <TrashIcon className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={`text-[10.5px] leading-snug ${ui.textMuted}`}>
                Spawn blocks, stools, or staffs — tap on canvas to move, rotate,
                or scale.
              </p>
            )}
          </AccordionSection>

          {/* 4. Scene & Files (Collapsed by default) */}
          <AccordionSection
            id="scene-files"
            title="Scene & Files"
            icon={<SaveIcon className="h-3.5 w-3.5" />}
            isOpen={openSections.files}
            onToggle={() => toggleSection('files')}
            theme={theme}
          >
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onExportSceneJson}
                  title="Save complete multi-figure scene, props, lighting, and bookmarks as JSON"
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
                >
                  <SaveIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Save Scene</span>
                </button>
                <button
                  type="button"
                  onClick={() => sceneFileInputRef.current?.click()}
                  title="Load a saved Mortal Mesh Scene or Pose JSON file"
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
                >
                  <FolderOpenIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Load Scene</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onExportPoseJson}
                  title="Download current figure pose as a versioned JSON file"
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
                >
                  <DownloadIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Save Pose</span>
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) poseFileInputRef.current?.click();
                  }}
                  title={
                    isLocked
                      ? 'Unlock figure to load pose JSON'
                      : 'Load a Pose JSON file onto the active figure'
                  }
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${
                    isLocked ? ui.pillButtonDisabled : ui.pillButton
                  }`}
                >
                  <UploadIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>Load Pose</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="share-3d-link-btn"
                onClick={onSharePoseLink}
                title="Copy compact shareable URL for this exact 3D pose, lighting, and camera"
                className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
              >
                <Share2Icon className="h-3.5 w-3.5 shrink-0" />
                <span>Share 3D Link</span>
              </button>

              <button
                type="button"
                onClick={onNewBlankScene}
                title="Reset workspace to a blank single-figure scene"
                className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
              >
                <FilePlusIcon className="h-3.5 w-3.5 shrink-0" />
                <span>New Blank Scene</span>
              </button>

              <input
                ref={sceneFileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Load Mortal Mesh Scene or Pose JSON file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) {
                    onImportSceneOrPoseJson(file);
                  }
                }}
              />
              <input
                ref={poseFileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="Load pose JSON file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) {
                    onImportSceneOrPoseJson(file);
                  }
                }}
              />
            </div>
          </AccordionSection>

          {/* 5. Anatomy Layers (Collapsed by default) */}
          <AccordionSection
            id="anatomy-layers"
            title="Anatomy Layers"
            icon={<LayersIcon className="h-3.5 w-3.5" />}
            badge={(() => {
              if (activeMannequin?.modelId === 'z-anatomy') {
                const za = clampZAnatomyLayers(activeMannequin.zAnatomyLayers);
                if (za.muscleOpacity <= 0.005) return 'Bones';
                if (za.muscleOpacity < 0.995) return 'X-Ray';
                return 'Écorché';
              }
              return activeMannequin?.muscleLayerEnabled
                ? 'Écorché'
                : activeMannequin?.modelId === 'skeleton'
                  ? 'Skeleton'
                  : activeMannequin?.planarHeadEnabled
                    ? 'Planar'
                    : undefined;
            })()}
            isOpen={openSections.layers}
            onToggle={() => toggleSection('layers')}
            theme={theme}
          >
            <div className="space-y-1.5">
              {activeMannequin?.modelId === 'z-anatomy' ? (
                (() => {
                  const za = clampZAnatomyLayers(
                    activeMannequin.zAnatomyLayers
                  );
                  const isBonesPreset = za.skeleton && za.muscleOpacity <= 0.005;
                  const isXRayPreset =
                    za.skeleton &&
                    za.muscleOpacity > 0.45 &&
                    za.muscleOpacity < 0.68;
                  const isSolidPreset = za.skeleton && za.muscleOpacity >= 0.995;
                  return (
                    <>
                      <div className="px-2 space-y-1.5">
                        <span
                          className={`block text-[10px] font-medium ${ui.textMuted}`}
                        >
                          Sculpted 2-Layer Quick Presets
                        </span>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            data-testid="z-anatomy-preset-bones"
                            disabled={isLocked}
                            aria-pressed={isBonesPreset}
                            onClick={() =>
                              onChangeZAnatomyLayers({
                                skeleton: true,
                                muscleOpacity: 0,
                              })
                            }
                            className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                              isLocked
                                ? ui.pillButtonDisabled
                                : isBonesPreset
                                  ? ui.pillButtonActive
                                  : ui.pillButton
                            }`}
                          >
                            Bones Only
                          </button>
                          <button
                            type="button"
                            data-testid="z-anatomy-preset-xray"
                            disabled={isLocked}
                            aria-pressed={isXRayPreset}
                            onClick={() =>
                              onChangeZAnatomyLayers({
                                skeleton: true,
                                muscleOpacity: 0.55,
                              })
                            }
                            className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                              isLocked
                                ? ui.pillButtonDisabled
                                : isXRayPreset
                                  ? ui.pillButtonActive
                                  : ui.pillButton
                            }`}
                          >
                            X-Ray
                          </button>
                          <button
                            type="button"
                            data-testid="z-anatomy-preset-solid"
                            disabled={isLocked}
                            aria-pressed={isSolidPreset}
                            onClick={() =>
                              onChangeZAnatomyLayers({
                                skeleton: true,
                                muscleOpacity: 1,
                              })
                            }
                            className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                              isLocked
                                ? ui.pillButtonDisabled
                                : isSolidPreset
                                  ? ui.pillButtonActive
                                  : ui.pillButton
                            }`}
                          >
                            Solid
                          </button>
                        </div>
                      </div>

                      <ToggleSwitch
                        id="z-anatomy-skeleton-toggle"
                        testId="z-anatomy-skeleton-toggle"
                        label="Skeleton Layer"
                        description="Concentric sculpted 206-bone inner chassis"
                        checked={za.skeleton}
                        disabled={isLocked}
                        onChange={() =>
                          onChangeZAnatomyLayers({ skeleton: !za.skeleton })
                        }
                        theme={theme}
                      />

                      <div className="px-2 pt-0.5 space-y-1">
                        <PrecisionSlider
                          id="z-anatomy-opacity-slider"
                          testId="z-anatomy-opacity-slider"
                          label="Muscle Opacity"
                          value={za.muscleOpacity}
                          min={0}
                          max={1}
                          step={0.01}
                          disabled={isLocked}
                          displayValue={`${Math.round(za.muscleOpacity * 100)}%`}
                          onChange={(nextOpacity) =>
                            onChangeZAnatomyLayers({
                              muscleOpacity: nextOpacity,
                            })
                          }
                          onCommit={onCommitSliderHistory}
                          theme={theme}
                        />
                        <div className="grid grid-cols-3 gap-1">
                          {[0, 0.5, 1].map((stopVal) => {
                            const pct = Math.round(stopVal * 100);
                            const isAtStop =
                              Math.abs(za.muscleOpacity - stopVal) <= 0.02;
                            return (
                              <button
                                key={pct}
                                type="button"
                                data-testid={`z-anatomy-opacity-chip-${pct}`}
                                disabled={isLocked}
                                aria-pressed={isAtStop}
                                onClick={() =>
                                  onChangeZAnatomyLayers({
                                    muscleOpacity: stopVal,
                                  })
                                }
                                className={`rounded-md px-1 py-0.5 font-mono text-[9.5px] font-medium transition-colors ${
                                  isLocked
                                    ? ui.pillButtonDisabled
                                    : isAtStop
                                      ? ui.pillButtonActive
                                      : ui.pillButton
                                }`}
                              >
                                {pct}%
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="px-2 pt-1 space-y-1">
                        <span
                          className={`block text-[10px] font-medium ${ui.textMuted}`}
                        >
                          Color Mode
                        </span>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            data-testid="z-anatomy-color-functional"
                            disabled={isLocked}
                            aria-pressed={za.colorMode === 'functional'}
                            onClick={() =>
                              onChangeZAnatomyLayers({
                                colorMode: 'functional',
                              })
                            }
                            className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                              isLocked
                                ? ui.pillButtonDisabled
                                : za.colorMode === 'functional'
                                  ? ui.pillButtonActive
                                  : ui.pillButton
                            }`}
                          >
                            Functional
                          </button>
                          <button
                            type="button"
                            data-testid="z-anatomy-color-studio"
                            disabled={isLocked}
                            aria-pressed={za.colorMode === 'studio'}
                            onClick={() =>
                              onChangeZAnatomyLayers({ colorMode: 'studio' })
                            }
                            className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                              isLocked
                                ? ui.pillButtonDisabled
                                : za.colorMode === 'studio'
                                  ? ui.pillButtonActive
                                  : ui.pillButton
                            }`}
                          >
                            Studio Clay
                          </button>
                        </div>
                      </div>

                      <p
                        className={`px-2 pt-0.5 text-[9.5px] leading-tight ${ui.textMuted}`}
                      >
                        Z-Anatomy · BodyParts3D (CC BY-SA 4.0)
                      </p>
                    </>
                  );
                })()
              ) : (
                <>
                  <ToggleSwitch
                    id="anatomy-skeleton-mode-toggle"
                    testId="anatomy-skeleton-mode-toggle"
                    label="Skeleton Mode"
                    description="Switch active figure to skeletal landmark rig"
                    checked={activeMannequin?.modelId === 'skeleton'}
                    disabled={isLocked}
                    onChange={onToggleSkeletonMode}
                    theme={theme}
                  />
                  <ToggleSwitch
                    id="anatomy-muscle-toggle"
                    testId="anatomy-muscle-toggle"
                    label="Muscle (Écorché)"
                    description="18 poseable Origin-to-Insertion muscle groups"
                    checked={Boolean(activeMannequin?.muscleLayerEnabled)}
                    disabled={isLocked}
                    onChange={onToggleMuscleLayer}
                    theme={theme}
                  />
                  <div className="px-2">
                    <button
                      type="button"
                      data-testid="anatomy-skeleton-muscles-btn"
                      disabled={isLocked}
                      onClick={onActivateSkeletonMuscles}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        isLocked
                          ? ui.pillButtonDisabled
                          : activeMannequin?.modelId === 'skeleton' &&
                              activeMannequin?.muscleLayerEnabled
                            ? ui.pillButtonActive
                            : ui.pillButton
                      }`}
                    >
                      Skeleton + Muscles (1-Tap Écorché)
                    </button>
                  </div>
                  <div className="px-2 pt-0.5">
                    <PrecisionSlider
                      id="anatomy-muscle-opacity"
                      testId="anatomy-muscle-opacity-slider"
                      label="Muscle Opacity"
                      value={activeMannequin?.muscleOpacity ?? 0.88}
                      min={0.25}
                      max={1}
                      step={0.05}
                      disabled={isLocked || !activeMannequin?.muscleLayerEnabled}
                      displayValue={`${Math.round((activeMannequin?.muscleOpacity ?? 0.88) * 100)}%`}
                      onChange={onChangeMuscleOpacity}
                      theme={theme}
                    />
                  </div>
                  <ToggleSwitch
                    id="anatomy-muscle-inspect-toggle"
                    testId="anatomy-muscle-inspect-toggle"
                    label="Inspect Origin / Insertion"
                    description="Tap any muscle belly in 3D for anatomy card & pins"
                    checked={
                      muscleInspectEnabled &&
                      Boolean(activeMannequin?.muscleLayerEnabled)
                    }
                    disabled={
                      !activeMannequin?.muscleLayerEnabled ||
                      !activeMannequin?.visible
                    }
                    onChange={onToggleMuscleInspect}
                    theme={theme}
                  />
                  <div className="px-2 pt-0.5">
                    <button
                      type="button"
                      data-testid="anatomy-switch-sculpted-ecorche-btn"
                      disabled={isLocked}
                      onClick={onSwitchToSculptedEcorche}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        isLocked ? ui.pillButtonDisabled : ui.pillButton
                      }`}
                    >
                      Switch to Sculpted Écorché
                    </button>
                  </div>
                </>
              )}
              <div className={`my-1 border-t ${ui.hairline}`} />
              <ToggleSwitch
                id="anatomy-planar-head-toggle"
                testId="anatomy-planar-head-toggle"
                label="Planar Head & Neck Bust"
                description="Asaro facial planes, SCM, trapezius & clavicles"
                checked={Boolean(activeMannequin?.planarHeadEnabled)}
                disabled={isLocked}
                onChange={onTogglePlanarHead}
                theme={theme}
              />
              <div className="px-2 pb-1">
                <button
                  type="button"
                  data-testid="anatomy-frame-bust-btn"
                  disabled={!activeMannequin?.visible}
                  onClick={onFrameBust}
                  className={`w-full rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    activeMannequin?.visible
                      ? ui.pillButton
                      : ui.pillButtonDisabled
                  }`}
                >
                  Frame Head &amp; Neck Bust
                </button>
              </div>
            </div>
          </AccordionSection>
        </div>

        <PwaStatusFooter
          pwa={pwa}
          theme={theme}
          onInstallApp={onInstallApp}
        />
      </aside>
    </>
  );
}
