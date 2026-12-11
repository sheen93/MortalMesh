'use client';

import { useRef, useState } from 'react';
import {
  ArrowDownToLineIcon,
  ContrastIcon,
  FlipHorizontalIcon,
  FrameGuidesIcon,
  GridFloorIcon,
  ImageIcon,
  LayersIcon,
  LightbulbIcon,
  LockIcon,
  MoonIcon,
  PenToolIcon,
  PinIcon,
  PrecisionSlider,
  RotateCcwIcon,
  RulerIcon,
  SegmentedControl,
  SparklesIcon,
  SunIcon,
  ToggleSwitch,
  TrashIcon,
  XIcon,
  type SegmentedOption,
} from '@/components/StudioPrimitives';
import {
  LIGHTING_PRESET_ORDER,
  LIGHTING_PRESETS,
} from '@/data/lightingPresets';
import { STUDIO_THEME_ORDER, STUDIO_THEMES } from '@/data/studioThemes';
import type { ViewportProfile } from '@/hooks/useViewportProfile';
import type {
  CompositionCropRatio,
  CompositionGridType,
  DampingPreset,
  KeyLightSettings,
  LightingPresetId,
  ReferenceOverlayMode,
  ReferenceOverlayState,
  StudioThemeId,
} from '@/types/anatomy';
import {
  CONSTRUCTIVE_MODE_OPTIONS,
  DRAWING_STYLE_META,
  DRAWING_STYLE_ORDER,
  isDrawingActive,
  type ConstructiveMode,
  type DrawingStyleId,
  type StudioDrawingConfig,
} from '@/types/drawing';

export type RightRailTab = 'physics' | 'lighting' | 'guides' | 'theme';

interface StudioRightRailProps {
  studioTheme: StudioThemeId;
  activeTab: RightRailTab | null;
  viewport: ViewportProfile;
  isHudMinimized?: boolean;
  containInPane?: boolean;
  paneTopOffsetPx?: number;
  rightInsetPx?: number;
  isLocked: boolean;
  gravityEnabled: boolean;
  kineticCouplingEnabled: boolean;
  dampingPreset: DampingPreset;
  pinnedBonesCount: number;
  groundEnabled: boolean;
  groundSnapEnabled: boolean;
  elevationY: number;
  keyLight: KeyLightSettings;
  drawing: StudioDrawingConfig;
  showHeadRuler: boolean;
  compositionCrop: CompositionCropRatio;
  compositionGrid: CompositionGridType;
  goldenSpiralFlip: boolean;
  referenceImage: ReferenceOverlayState | null;
  onToggleTab: (tab: RightRailTab) => void;
  onCloseTab: () => void;
  onSelectStudioTheme: (theme: StudioThemeId) => void;
  onToggleGravity: () => void;
  onToggleKineticCoupling: () => void;
  onChangeDampingPreset: (preset: DampingPreset) => void;
  onClearAllPins: () => void;
  onToggleGround: () => void;
  onToggleGroundSnap: () => void;
  onChangeElevation: (elevationY: number) => void;
  onCommitSliderHistory: () => void;
  onDropToFloor: () => void;
  onChangeKeyLight: (patch: Partial<KeyLightSettings>) => void;
  onSelectLightingPreset: (presetId: LightingPresetId) => void;
  onResetKeyLight: () => void;
  onChangeDrawing: (patch: Partial<StudioDrawingConfig>) => void;
  onResetDrawing: () => void;
  onOpenSnapshotSvg: () => void;
  onToggleHeadRuler: () => void;
  onChangeCompositionCrop: (crop: CompositionCropRatio) => void;
  onChangeCompositionGrid: (grid: CompositionGridType) => void;
  onToggleGoldenSpiralFlip: () => void;
  onImportReferenceImage: (file: File) => void;
  onUpdateReferenceImage: (patch: Partial<ReferenceOverlayState>) => void;
  onRemoveReferenceImage: () => void;
  canExtractPoseFromReference?: boolean;
  onExtractPoseFromReference?: () => void;
}

const DAMPING_OPTIONS: ReadonlyArray<SegmentedOption<DampingPreset>> = [
  { id: 'soft', label: 'Soft', title: 'Loose ragdoll damping' },
  { id: 'natural', label: 'Natural', title: 'Balanced biomechanical damping' },
  { id: 'heavy', label: 'Heavy', title: 'Thick viscous damping' },
];

const CROP_RATIO_OPTIONS: readonly CompositionCropRatio[] = [
  'off',
  '4:5',
  '16:9',
  '1:1',
  '9:16',
];

const COMP_GRID_OPTIONS: ReadonlyArray<{
  id: CompositionGridType;
  label: string;
}> = [
  { id: 'off', label: 'Off' },
  { id: 'thirds', label: 'Thirds' },
  { id: 'cross', label: 'Cross' },
  { id: 'golden', label: 'Golden' },
];

const REF_MODE_OPTIONS: ReadonlyArray<SegmentedOption<ReferenceOverlayMode>> = [
  { id: 'backdrop', label: 'Backdrop', title: 'Overlay behind/over canvas for tracing' },
  { id: 'pip', label: 'Corner PiP', title: 'Compact floating corner viewer' },
];

function ThemeIcon({
  id,
  className = 'w-4 h-4',
}: {
  id: StudioThemeId;
  className?: string;
}) {
  if (id === 'light') return <SunIcon className={className} />;
  if (id === 'gray') return <ContrastIcon className={className} />;
  return <MoonIcon className={className} />;
}

export function StudioRightRail({
  studioTheme,
  activeTab,
  viewport,
  isHudMinimized = false,
  containInPane = false,
  paneTopOffsetPx = 0,
  rightInsetPx = 0,
  isLocked,
  gravityEnabled,
  kineticCouplingEnabled,
  dampingPreset,
  pinnedBonesCount,
  groundEnabled,
  groundSnapEnabled,
  elevationY,
  keyLight,
  drawing,
  showHeadRuler,
  compositionCrop,
  compositionGrid,
  goldenSpiralFlip,
  referenceImage,
  onToggleTab,
  onCloseTab,
  onSelectStudioTheme,
  onToggleGravity,
  onToggleKineticCoupling,
  onChangeDampingPreset,
  onClearAllPins,
  onToggleGround,
  onToggleGroundSnap,
  onChangeElevation,
  onCommitSliderHistory,
  onDropToFloor,
  onChangeKeyLight,
  onSelectLightingPreset,
  onResetKeyLight,
  onChangeDrawing,
  onResetDrawing,
  onOpenSnapshotSvg,
  onToggleHeadRuler,
  onChangeCompositionCrop,
  onChangeCompositionGrid,
  onToggleGoldenSpiralFlip,
  onImportReferenceImage,
  onUpdateReferenceImage,
  onRemoveReferenceImage,
  canExtractPoseFromReference = false,
  onExtractPoseFromReference,
}: StudioRightRailProps) {
  const refFileInputRef = useRef<HTMLInputElement>(null);
  const [lightingSubTab, setLightingSubTab] = useState<'lighting' | 'drawing'>(
    'lighting'
  );
  const theme = STUDIO_THEMES[studioTheme];
  const { ui } = theme;
  const minElevation = groundEnabled ? 0 : -2;
  const hasActivePhysicsOrFloor = gravityEnabled || !groundEnabled;
  const hasActiveLightOrDrawing =
    keyLight.notanEnabled || isDrawingActive(drawing);
  const hasActiveGuidesOrRef =
    showHeadRuler ||
    compositionCrop !== 'off' ||
    compositionGrid !== 'off' ||
    referenceImage !== null;

  const posType = containInPane ? 'absolute' : 'fixed';
  const topLeftHorizontalRail =
    containInPane && (viewport.isMobile || viewport.isCompactLandscape);
  const compactGridRail = !topLeftHorizontalRail && viewport.isCompactLandscape;
  const railWrapperClass = topLeftHorizontalRail
    ? 'absolute z-30 top-2 left-2 flex items-start'
    : compactGridRail
      ? `${posType} z-30 right-2 bottom-[68px] flex items-end`
      : `${posType} z-30 right-3 sm:right-4 top-1/2 -translate-y-1/2 flex items-center`;

  const asidePositionClass = topLeftHorizontalRail
    ? 'fixed z-40 left-2 w-[min(calc(100vw-16px),260px)]'
    : compactGridRail
      ? 'relative mr-2.5 w-[248px] max-w-[calc(100vw-4.5rem)] max-h-[calc(100dvh-232px)]'
      : 'relative mr-2.5 w-[248px] max-w-[calc(100vw-4.5rem)] max-h-[min(470px,calc(100dvh-8.5rem))]';

  const asideStyle = topLeftHorizontalRail
    ? {
        top: `${paneTopOffsetPx + 48}px`,
        maxHeight: `calc(100dvh - ${paneTopOffsetPx + 60}px)`,
      }
    : containInPane && paneTopOffsetPx > 0
      ? { maxHeight: `calc(100dvh - ${paneTopOffsetPx + 36}px)` }
      : undefined;

  const dialogTitle =
    activeTab === 'physics'
      ? 'Physics & Floor'
      : activeTab === 'lighting'
        ? lightingSubTab === 'drawing'
          ? 'Drawing & Blueprint'
          : 'Lighting & Value'
        : activeTab === 'guides'
          ? 'Guides & Ref'
          : 'Studio Theme';

  const dialogAriaLabel =
    activeTab === 'physics'
      ? 'Physics & Floor'
      : activeTab === 'lighting'
        ? 'Studio Lighting'
        : activeTab === 'guides'
          ? 'Guides & Ref'
          : 'Studio Theme';

  return (
    <div
      data-testid="studio-right-rail"
      aria-hidden={isHudMinimized}
      onPointerDown={(e) => {
        if (!isHudMinimized) e.stopPropagation();
      }}
      style={
        !topLeftHorizontalRail && rightInsetPx > 0
          ? { right: `${12 + rightInsetPx}px` }
          : undefined
      }
      className={`${railWrapperClass} transition-all duration-200 ${
        isHudMinimized
          ? 'opacity-0 translate-x-4 pointer-events-none'
          : 'opacity-100 translate-x-0'
      }`}
    >
      {activeTab !== null && !isHudMinimized && (
        <aside
          role="dialog"
          aria-label={dialogAriaLabel}
          style={asideStyle}
          className={`rounded-2xl border backdrop-blur-xl transition-colors duration-200 overflow-hidden flex flex-col ${asidePositionClass} ${ui.panel}`}
        >
          <div
            className={`flex shrink-0 items-center justify-between border-b px-3 py-2 ${ui.header}`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${ui.textSecondary}`}
            >
              {dialogTitle}
            </span>
            <button
              type="button"
              onClick={onCloseTab}
              title="Close panel"
              aria-label="Close panel"
              className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${ui.iconButton}`}
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="studio-scroll flex-1 min-h-0 overflow-y-auto px-3 py-2.5 space-y-2.5">
            {activeTab === 'physics' && (
              <>
                <div className="space-y-2">
                  <ToggleSwitch
                    id="rail-gravity-toggle"
                    label="Gravity Physics"
                    checked={gravityEnabled}
                    onChange={onToggleGravity}
                    theme={theme}
                  />

                  <div data-testid="rail-kinetic-coupling-toggle">
                    <ToggleSwitch
                      id="rail-kinetic-coupling-switch"
                      label="Shoulder 2:1 Coupling"
                      checked={kineticCouplingEnabled}
                      onChange={onToggleKineticCoupling}
                      theme={theme}
                    />
                  </div>

                  <SegmentedControl
                    label="Joint Damping"
                    options={DAMPING_OPTIONS}
                    value={dampingPreset}
                    onChange={onChangeDampingPreset}
                    theme={theme}
                  />

                  {pinnedBonesCount > 0 && (
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={onClearAllPins}
                      className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                        isLocked ? ui.pillButtonDisabled : ui.pillButton
                      }`}
                    >
                      <PinIcon className="h-3 w-3 shrink-0" />
                      <span>Clear All Pins ({pinnedBonesCount})</span>
                    </button>
                  )}
                </div>

                <div className={`border-t pt-2.5 space-y-2 ${ui.hairline}`}>
                  <ToggleSwitch
                    id="rail-ground-floor-toggle"
                    label="Ground Floor"
                    checked={groundEnabled}
                    onChange={onToggleGround}
                    theme={theme}
                  />

                  <ToggleSwitch
                    id="rail-ground-snap-toggle"
                    label="Ground Snap"
                    checked={groundSnapEnabled}
                    disabled={isLocked}
                    onChange={onToggleGroundSnap}
                    theme={theme}
                  />

                  <PrecisionSlider
                    id="rail-elevation-y-slider"
                    label="Elevation (Y)"
                    value={elevationY}
                    min={minElevation}
                    max={2}
                    step={0.01}
                    disabled={isLocked}
                    displayValue={`${elevationY.toFixed(2)}m`}
                    onChange={onChangeElevation}
                    onCommit={onCommitSliderHistory}
                    theme={theme}
                  />

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={onDropToFloor}
                    className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      isLocked ? ui.pillButtonDisabled : ui.pillButton
                    }`}
                  >
                    <ArrowDownToLineIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>Drop</span>
                  </button>
                </div>
              </>
            )}

            {activeTab === 'lighting' && (
              <div className="space-y-2.5">
                <div
                  role="group"
                  aria-label="Lighting or Drawing Mode"
                  className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${ui.segmentedTrack}`}
                >
                  <button
                    type="button"
                    data-lighting-subtab="lighting"
                    data-tour="lighting-subtab-lighting"
                    aria-pressed={lightingSubTab === 'lighting'}
                    onClick={() => setLightingSubTab('lighting')}
                    className={`flex items-center justify-center gap-1 rounded-[7px] px-2 py-1 text-[10.5px] font-medium transition-all ${
                      lightingSubTab === 'lighting'
                        ? ui.segmentedItemActive
                        : ui.segmentedItem
                    }`}
                  >
                    <LightbulbIcon className="h-3 w-3 shrink-0" />
                    <span>Lighting</span>
                  </button>
                  <button
                    type="button"
                    data-lighting-subtab="drawing"
                    data-tour="lighting-subtab-drawing"
                    aria-pressed={lightingSubTab === 'drawing'}
                    onClick={() => setLightingSubTab('drawing')}
                    className={`flex items-center justify-center gap-1 rounded-[7px] px-2 py-1 text-[10.5px] font-medium transition-all ${
                      lightingSubTab === 'drawing'
                        ? ui.segmentedItemActive
                        : ui.segmentedItem
                    }`}
                  >
                    <PenToolIcon className="h-3 w-3 shrink-0" />
                    <span>Drawing</span>
                  </button>
                </div>

                {lightingSubTab === 'lighting' ? (
                  <>
                    <div className="space-y-1">
                      <span className={`block text-[10.5px] font-medium ${ui.textSecondary}`}>
                        Lighting Presets
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        {LIGHTING_PRESET_ORDER.map((presetId) => {
                          const preset = LIGHTING_PRESETS[presetId];
                          const isActive = keyLight.presetId === presetId;
                          return (
                            <button
                              key={presetId}
                              type="button"
                              data-lighting-preset={presetId}
                              aria-pressed={isActive}
                              title={preset.description}
                              onClick={() => onSelectLightingPreset(presetId)}
                              className={`rounded-lg px-2 py-1 text-[10.5px] font-medium transition-colors ${
                                isActive ? ui.pillButtonActive : ui.pillButton
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={`border-t pt-2 space-y-2 ${ui.hairline}`}>
                      <ToggleSwitch
                        id="rail-notan-toggle"
                        dataTour="toggle-notan"
                        label="2-Value Shadow (Notan)"
                        checked={keyLight.notanEnabled}
                        onChange={() =>
                          onChangeKeyLight({ notanEnabled: !keyLight.notanEnabled })
                        }
                        theme={theme}
                      />

                      {keyLight.notanEnabled && (
                        <PrecisionSlider
                          id="rail-notan-split"
                          label="Shadow Split"
                          value={keyLight.notanSplit}
                          min={0.2}
                          max={0.8}
                          step={0.02}
                          displayValue={`${Math.round(keyLight.notanSplit * 100)}%`}
                          onChange={(notanSplit) =>
                            onChangeKeyLight({ notanSplit })
                          }
                          theme={theme}
                        />
                      )}
                    </div>

                    <div className={`border-t pt-2 space-y-2 ${ui.hairline}`}>
                      <PrecisionSlider
                        id="rail-key-light-azimuth"
                        label="Key Azimuth"
                        value={keyLight.azimuth}
                        min={0}
                        max={360}
                        step={1}
                        displayValue={`${keyLight.azimuth}°`}
                        onChange={(azimuth) => onChangeKeyLight({ azimuth })}
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-key-light-elevation"
                        label="Key Elevation"
                        value={keyLight.elevation}
                        min={15}
                        max={85}
                        step={1}
                        displayValue={`${keyLight.elevation}°`}
                        onChange={(elevation) => onChangeKeyLight({ elevation })}
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-key-light-intensity"
                        label="Key Intensity"
                        value={keyLight.intensity}
                        min={0.4}
                        max={2.8}
                        step={0.05}
                        displayValue={keyLight.intensity.toFixed(2)}
                        onChange={(intensity) => onChangeKeyLight({ intensity })}
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-rim-light-intensity"
                        label="Rim Intensity"
                        value={keyLight.rimIntensity}
                        min={0}
                        max={2.4}
                        step={0.05}
                        displayValue={keyLight.rimIntensity.toFixed(2)}
                        onChange={(rimIntensity) =>
                          onChangeKeyLight({ rimIntensity })
                        }
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-rim-light-angle"
                        label="Rim Angle"
                        value={keyLight.rimAzimuthOffset}
                        min={90}
                        max={270}
                        step={1}
                        displayValue={`${keyLight.rimAzimuthOffset}°`}
                        onChange={(rimAzimuthOffset) =>
                          onChangeKeyLight({ rimAzimuthOffset })
                        }
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-fill-light-intensity"
                        label="Fill / Bounce"
                        value={keyLight.fillIntensity}
                        min={0.05}
                        max={1.2}
                        step={0.02}
                        displayValue={keyLight.fillIntensity.toFixed(2)}
                        onChange={(fillIntensity) =>
                          onChangeKeyLight({ fillIntensity })
                        }
                        theme={theme}
                      />

                      <button
                        type="button"
                        onClick={onResetKeyLight}
                        className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${ui.pillButton}`}
                      >
                        <RotateCcwIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Reset Light</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <span className={`block text-[10.5px] font-medium ${ui.textSecondary}`}>
                        Drawing Style
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {DRAWING_STYLE_ORDER.map((styleId: DrawingStyleId) => {
                          const meta = DRAWING_STYLE_META[styleId];
                          const active = drawing.drawingStyle === styleId;
                          return (
                            <button
                              key={styleId}
                              type="button"
                              data-drawing-style={styleId}
                              data-tour={
                                styleId === 'comic-ink' ? 'shader-comic-ink' : undefined
                              }
                              aria-pressed={active}
                              title={meta.description}
                              onClick={() =>
                                onChangeDrawing({ drawingStyle: styleId })
                              }
                              className={`flex-1 min-w-[68px] rounded-lg px-1.5 py-1 text-[10.5px] font-medium transition-colors ${
                                active ? ui.pillButtonActive : ui.pillButton
                              }`}
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={`border-t pt-2 space-y-1 ${ui.hairline}`}>
                      <span className={`block text-[10.5px] font-medium ${ui.textSecondary}`}>
                        Constructive Rig
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {CONSTRUCTIVE_MODE_OPTIONS.map((opt) => {
                          const active = drawing.constructiveMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-constructive-mode={opt.id}
                              data-tour={
                                opt.id === 'overlay' ? 'toggle-constructive' : undefined
                              }
                              aria-pressed={active}
                              title={opt.title}
                              onClick={() =>
                                onChangeDrawing({
                                  constructiveMode: opt.id as ConstructiveMode,
                                })
                              }
                              className={`rounded-lg px-1.5 py-1 text-[10.5px] font-medium transition-colors ${
                                active ? ui.pillButtonActive : ui.pillButton
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className={`border-t pt-2 space-y-1.5 ${ui.hairline}`}>
                      <ToggleSwitch
                        id="rail-drawing-loa"
                        label="Line of Action"
                        checked={drawing.showLineOfAction}
                        onChange={() =>
                          onChangeDrawing({
                            showLineOfAction: !drawing.showLineOfAction,
                          })
                        }
                        theme={theme}
                      />
                      <ToggleSwitch
                        id="rail-drawing-plumb"
                        label="Plumb Line"
                        checked={drawing.showPlumbLine}
                        onChange={() =>
                          onChangeDrawing({
                            showPlumbLine: !drawing.showPlumbLine,
                          })
                        }
                        theme={theme}
                      />
                      <ToggleSwitch
                        id="rail-drawing-contours"
                        label="Cross-Contours"
                        checked={drawing.showCrossContours}
                        onChange={() =>
                          onChangeDrawing({
                            showCrossContours: !drawing.showCrossContours,
                          })
                        }
                        theme={theme}
                      />
                      <ToggleSwitch
                        id="rail-drawing-landmarks"
                        label="Bony Landmarks"
                        checked={
                          drawing.showLandmarks ||
                          drawing.drawingStyle === 'skeleton-sheet'
                        }
                        disabled={drawing.drawingStyle === 'skeleton-sheet'}
                        onChange={() =>
                          onChangeDrawing({
                            showLandmarks: !drawing.showLandmarks,
                          })
                        }
                        theme={theme}
                      />
                      <ToggleSwitch
                        id="rail-drawing-hatch"
                        label="Shadow Hatch"
                        checked={drawing.drawingHatching}
                        disabled={drawing.drawingStyle === 'off'}
                        onChange={() =>
                          onChangeDrawing({
                            drawingHatching: !drawing.drawingHatching,
                          })
                        }
                        theme={theme}
                      />
                    </div>

                    <div className={`border-t pt-2 space-y-2 ${ui.hairline}`}>
                      <PrecisionSlider
                        id="rail-drawing-ink-weight"
                        label="Ink Weight"
                        value={drawing.inkWeight}
                        min={0.6}
                        max={2.0}
                        step={0.05}
                        disabled={drawing.drawingStyle === 'off'}
                        displayValue={`${drawing.inkWeight.toFixed(1)}x`}
                        onChange={(inkWeight) =>
                          onChangeDrawing({ inkWeight })
                        }
                        theme={theme}
                      />

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={onResetDrawing}
                          className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButton}`}
                        >
                          <RotateCcwIcon className="h-3 w-3 shrink-0" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          data-testid="rail-open-svg-snapshot-btn"
                          onClick={onOpenSnapshotSvg}
                          className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[10.5px] font-medium transition-colors ${ui.pillButtonActive}`}
                        >
                          <LayersIcon className="h-3 w-3 shrink-0" />
                          <span>SVG Export</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'guides' && (
              <div className="space-y-2.5">
                <ToggleSwitch
                  id="rail-head-ruler-toggle"
                  dataTour="toggle-head-ruler"
                  label="Head-Unit Ruler"
                  checked={showHeadRuler}
                  onChange={onToggleHeadRuler}
                  theme={theme}
                />

                <div className={`border-t pt-2 space-y-1.5 ${ui.hairline}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-medium ${ui.textSecondary}`}>
                      Composition Frame
                    </span>
                    <RulerIcon className={`h-3 w-3 ${ui.textMuted}`} />
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {CROP_RATIO_OPTIONS.map((ratio) => {
                      const active = compositionCrop === ratio;
                      return (
                        <button
                          key={ratio}
                          type="button"
                          data-crop-ratio={ratio}
                          aria-pressed={active}
                          onClick={() => onChangeCompositionCrop(ratio)}
                          className={`rounded-md px-1 py-1 font-mono text-[10px] font-medium transition-colors ${
                            active ? ui.pillButtonActive : ui.pillButton
                          }`}
                        >
                          {ratio === 'off' ? 'Off' : ratio}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`border-t pt-2 space-y-1.5 ${ui.hairline}`}>
                  <span className={`block text-[10.5px] font-medium ${ui.textSecondary}`}>
                    Composition Grid
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {COMP_GRID_OPTIONS.map((opt) => {
                      const active = compositionGrid === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-comp-grid={opt.id}
                          aria-pressed={active}
                          onClick={() => onChangeCompositionGrid(opt.id)}
                          className={`rounded-md px-1 py-1 text-[10px] font-medium transition-colors ${
                            active ? ui.pillButtonActive : ui.pillButton
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {compositionGrid === 'golden' && (
                    <ToggleSwitch
                      id="rail-golden-flip-toggle"
                      label="Flip Spiral"
                      checked={goldenSpiralFlip}
                      onChange={onToggleGoldenSpiralFlip}
                      theme={theme}
                    />
                  )}
                </div>

                <div className={`border-t pt-2 space-y-2 ${ui.hairline}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-medium ${ui.textSecondary}`}>
                      Reference Image
                    </span>
                    <ImageIcon className={`h-3.5 w-3.5 ${ui.textMuted}`} />
                  </div>

                  <input
                    ref={refFileInputRef}
                    type="file"
                    accept="image/*"
                    data-testid="reference-image-input"
                    aria-label="Import local reference image"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = '';
                      if (file) {
                        onImportReferenceImage(file);
                      }
                    }}
                  />

                  <button
                    type="button"
                    data-testid="import-reference-btn"
                    onClick={() => refFileInputRef.current?.click()}
                    className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${ui.pillButton}`}
                  >
                    <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {referenceImage ? 'Replace Image' : 'Import Image'}
                    </span>
                  </button>

                  {referenceImage && (
                    <div className="space-y-2">
                      <SegmentedControl
                        label="Display Mode"
                        options={REF_MODE_OPTIONS}
                        value={referenceImage.mode}
                        onChange={(mode) =>
                          onUpdateReferenceImage({
                            mode,
                            opacity: mode === 'backdrop' ? 0.35 : 0.95,
                            offsetX: 0,
                            offsetY: 0,
                          })
                        }
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-ref-opacity"
                        label="Opacity"
                        value={referenceImage.opacity}
                        min={0.1}
                        max={0.95}
                        step={0.05}
                        displayValue={`${Math.round(referenceImage.opacity * 100)}%`}
                        onChange={(opacity) =>
                          onUpdateReferenceImage({ opacity })
                        }
                        theme={theme}
                      />

                      <PrecisionSlider
                        id="rail-ref-scale"
                        label="Scale"
                        value={referenceImage.scale}
                        min={0.25}
                        max={1.8}
                        step={0.05}
                        displayValue={`${Math.round(referenceImage.scale * 100)}%`}
                        onChange={(scale) => onUpdateReferenceImage({ scale })}
                        theme={theme}
                      />

                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          aria-pressed={referenceImage.flipH}
                          onClick={() =>
                            onUpdateReferenceImage({
                              flipH: !referenceImage.flipH,
                            })
                          }
                          className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                            referenceImage.flipH
                              ? ui.pillButtonActive
                              : ui.pillButton
                          }`}
                        >
                          <FlipHorizontalIcon className="h-3 w-3 shrink-0" />
                          <span>Flip H</span>
                        </button>

                        <button
                          type="button"
                          data-testid="reference-lock-toggle"
                          aria-pressed={referenceImage.locked}
                          onClick={() =>
                            onUpdateReferenceImage({
                              locked: !referenceImage.locked,
                            })
                          }
                          className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${
                            referenceImage.locked
                              ? ui.pillButtonActive
                              : ui.pillButton
                          }`}
                        >
                          <LockIcon className="h-3 w-3 shrink-0" />
                          <span>Lock</span>
                        </button>

                        <button
                          type="button"
                          data-testid="reference-remove-btn"
                          onClick={onRemoveReferenceImage}
                          className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium transition-colors ${ui.pillButton}`}
                        >
                          <TrashIcon className="h-3 w-3 shrink-0" />
                          <span>Remove</span>
                        </button>
                      </div>

                      {canExtractPoseFromReference && onExtractPoseFromReference && (
                        <button
                          type="button"
                          data-testid="extract-pose-from-ref-btn"
                          onClick={onExtractPoseFromReference}
                          title="Detect 3D pose & hand gestures from this reference image (on-device AI)"
                          className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${ui.pillButtonActive}`}
                        >
                          <SparklesIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>Extract 3D Pose</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'theme' && (
              <div
                role="radiogroup"
                aria-label="Studio Theme"
                className="grid grid-cols-3 gap-1.5"
              >
                {STUDIO_THEME_ORDER.map((id) => {
                  const spec = STUDIO_THEMES[id];
                  const isActive = studioTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => onSelectStudioTheme(id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors ${
                        isActive ? ui.pillButtonActive : ui.pillButton
                      }`}
                    >
                      <ThemeIcon id={id} className="w-4 h-4 shrink-0" />
                      <span>{spec.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}

      <div
        className={`${
          topLeftHorizontalRail
            ? 'flex flex-row items-center gap-0.5 rounded-xl p-1'
            : compactGridRail
              ? 'grid grid-cols-2 place-items-center gap-1 rounded-2xl p-1'
              : 'flex flex-col items-center gap-1 rounded-2xl p-1'
        } border backdrop-blur-xl transition-colors duration-200 ${ui.dock}`}
      >
        <button
          type="button"
          data-tour="rail-physics"
          onClick={() => onToggleTab('physics')}
          title="Physics & Floor"
          aria-label="Physics & Floor"
          aria-expanded={activeTab === 'physics'}
          className={`relative flex items-center justify-center rounded-xl transition-colors ${
            topLeftHorizontalRail
              ? 'h-7 w-7'
              : compactGridRail
                ? 'h-8 w-8'
                : 'h-9 w-9'
          } ${activeTab === 'physics' ? ui.dockButtonActive : ui.dockButton}`}
        >
          <GridFloorIcon className="w-4 h-4" />
          {hasActivePhysicsOrFloor && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500"
            />
          )}
        </button>

        <button
          type="button"
          data-tour="rail-lighting"
          onClick={() => onToggleTab('lighting')}
          title="Lighting & Value"
          aria-label="Studio Lighting"
          aria-expanded={activeTab === 'lighting'}
          className={`relative flex items-center justify-center rounded-xl transition-colors ${
            topLeftHorizontalRail
              ? 'h-7 w-7'
              : compactGridRail
                ? 'h-8 w-8'
                : 'h-9 w-9'
          } ${activeTab === 'lighting' ? ui.dockButtonActive : ui.dockButton}`}
        >
          <LightbulbIcon className="w-4 h-4" />
          {hasActiveLightOrDrawing && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-400"
            />
          )}
        </button>

        <button
          type="button"
          data-tour="rail-guides"
          onClick={() => onToggleTab('guides')}
          title="Guides & Ref"
          aria-label="Guides & Ref"
          aria-expanded={activeTab === 'guides'}
          className={`relative flex items-center justify-center rounded-xl transition-colors ${
            topLeftHorizontalRail
              ? 'h-7 w-7'
              : compactGridRail
                ? 'h-8 w-8'
                : 'h-9 w-9'
          } ${activeTab === 'guides' ? ui.dockButtonActive : ui.dockButton}`}
        >
          <FrameGuidesIcon className="w-4 h-4" />
          {hasActiveGuidesOrRef && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-sky-400"
            />
          )}
        </button>

        <button
          type="button"
          data-tour="rail-theme"
          onClick={() => onToggleTab('theme')}
          title={`Studio Theme (${theme.label})`}
          aria-label="Studio Theme"
          aria-expanded={activeTab === 'theme'}
          className={`flex items-center justify-center rounded-xl transition-colors ${
            topLeftHorizontalRail
              ? 'h-7 w-7'
              : compactGridRail
                ? 'h-8 w-8'
                : 'h-9 w-9'
          } ${activeTab === 'theme' ? ui.dockButtonActive : ui.dockButton}`}
        >
          <ThemeIcon id={studioTheme} className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
