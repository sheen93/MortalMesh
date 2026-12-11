'use client';

import { useState } from 'react';
import type { StudioHelpTab } from '@/components/ShortcutsModal';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { ViewportProfile } from '@/hooks/useViewportProfile';
import type {
  JointsDisplayMode,
  PoseControlMode,
  SnapshotOptions,
  StudioThemeId,
  SvgExportOptions,
} from '@/types/anatomy';
import {
  CameraIcon,
  ChevronDownIcon,
  CompassIcon,
  HelpCircleIcon,
  JointNodesIcon,
  LayersIcon,
  LockIcon,
  Move3dIcon,
  RedoIcon,
  RotateCcwIcon,
  SegmentedControl,
  ToggleSwitch,
  UndoIcon,
  UnlockIcon,
  XIcon,
  type SegmentedOption,
} from '@/components/StudioPrimitives';

interface StudioDockProps {
  studioTheme: StudioThemeId;
  jointsDisplay: JointsDisplayMode;
  onChangeJointsDisplay: (mode: JointsDisplayMode) => void;
  jointLimitsEnabled: boolean;
  onToggleJointLimits: () => void;
  isJointsPopoverOpen: boolean;
  onToggleJointsPopover: () => void;
  onCloseJointsPopover: () => void;
  controlMode: PoseControlMode;
  onChangeControlMode: (mode: PoseControlMode) => void;
  ikLockBody?: boolean;
  onToggleIKLockBody?: () => void;
  showIKQuickBar?: boolean;
  moveBodyEnabled: boolean;
  onSetMoveBody: (enabled: boolean) => void;
  activeMannequinLocked: boolean;
  onToggleLockActive: () => void;
  onResetPose: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isSnapshotOpen: boolean;
  snapshotFormat: 'png' | 'svg';
  onChangeSnapshotFormat: (fmt: 'png' | 'svg') => void;
  drawingActive?: boolean;
  onToggleSnapshot: () => void;
  onCaptureSnapshot: (options: SnapshotOptions) => void;
  onExportBlueprintSvg: (options: SvgExportOptions) => void;
  isStudioHelpOpen: boolean;
  studioHelpTab: StudioHelpTab;
  completedTutorialCount: number;
  totalTutorialCount: number;
  onOpenStudioHelp: (tab: StudioHelpTab) => void;
  viewport: ViewportProfile;
  isHudMinimized?: boolean;
  containInPane?: boolean;
  bottomOffsetPx?: number;
}

const SNAPSHOT_BG_OPTIONS: ReadonlyArray<
  SegmentedOption<'transparent' | 'studio'>
> = [
  { id: 'transparent', label: 'Transparent' },
  { id: 'studio', label: 'Studio' },
];

const SVG_BG_OPTIONS: ReadonlyArray<
  SegmentedOption<'transparent' | 'paper'>
> = [
  { id: 'transparent', label: 'Transparent' },
  { id: 'paper', label: 'Paper Backdrop' },
];

const SNAPSHOT_SCALE_OPTIONS: ReadonlyArray<SegmentedOption<'1' | '2'>> = [
  { id: '1', label: '1x' },
  { id: '2', label: '2x HD' },
];

const JOINTS_DISPLAY_OPTIONS: ReadonlyArray<
  SegmentedOption<JointsDisplayMode>
> = [
  { id: 'core', label: 'Core', title: '22 core posing joints' },
  { id: 'all', label: 'All', title: 'All 52 poseable bones incl. fingers' },
  { id: 'hidden', label: 'Off', title: 'Hide joint handles' },
];

const CONTROL_MODE_PILLS: ReadonlyArray<{
  id: PoseControlMode;
  label: string;
  title: string;
}> = [
  { id: 'fk', label: 'FK', title: 'FK Joint Rotation Mode (I)' },
  { id: 'ik', label: 'IK', title: 'IK End-Effector Target Mode (I)' },
];

export function StudioDock({
  studioTheme,
  jointsDisplay,
  onChangeJointsDisplay,
  jointLimitsEnabled,
  onToggleJointLimits,
  isJointsPopoverOpen,
  onToggleJointsPopover,
  onCloseJointsPopover,
  controlMode,
  onChangeControlMode,
  ikLockBody = false,
  onToggleIKLockBody,
  showIKQuickBar = false,
  moveBodyEnabled,
  onSetMoveBody,
  activeMannequinLocked,
  onToggleLockActive,
  onResetPose,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isSnapshotOpen,
  snapshotFormat,
  onChangeSnapshotFormat,
  drawingActive = false,
  onToggleSnapshot,
  onCaptureSnapshot,
  onExportBlueprintSvg,
  isStudioHelpOpen,
  studioHelpTab,
  completedTutorialCount,
  totalTutorialCount,
  onOpenStudioHelp,
  viewport,
  isHudMinimized = false,
  containInPane = false,
  bottomOffsetPx,
}: StudioDockProps) {
  const [snapshotBg, setSnapshotBg] = useState<'transparent' | 'studio'>(
    'transparent'
  );
  const [svgBackdrop, setSvgBackdrop] = useState<'transparent' | 'paper'>(
    'transparent'
  );
  const [snapshotScale, setSnapshotScale] = useState<'1' | '2'>('2');

  const theme = STUDIO_THEMES[studioTheme];
  const { ui } = theme;
  const jointsVisible = jointsDisplay !== 'hidden';
  const touchSized = viewport.isMobile || viewport.isCoarsePointer;
  const tightPaneDock = viewport.isMobile || containInPane;
  const dockBtnHeight = viewport.isMobile
    ? 'h-8'
    : touchSized
      ? 'min-h-[36px]'
      : '';
  const dockBtnPad = tightPaneDock ? 'px-1.5 py-1' : 'px-2.5 py-1.5';
  const dockIconBox = viewport.isMobile
    ? 'h-8 w-7'
    : touchSized
      ? 'h-9 w-8 sm:h-9 sm:w-9'
      : 'h-7 w-7';
  const dockPointerClass = isHudMinimized
    ? 'pointer-events-none'
    : 'pointer-events-auto';

  return (
    <div
      aria-hidden={isHudMinimized}
      className={`${
        containInPane ? 'absolute max-w-[calc(100%-1rem)]' : 'fixed max-w-[calc(100vw-env(safe-area-inset-left,0px)-env(safe-area-inset-right,0px)-1rem)]'
      } left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none select-none transition-all duration-200 ${
        isHudMinimized ? 'opacity-0 translate-y-4' : 'opacity-100 translate-y-0'
      }`}
      style={{
        bottom:
          bottomOffsetPx !== undefined
            ? `${bottomOffsetPx}px`
            : 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      {/* Joint Display Options Popover anchored above the dock */}
      {isJointsPopoverOpen && !isHudMinimized && (
        <div
          role="dialog"
          aria-label="Joint Display Options"
          onPointerDown={(event) => event.stopPropagation()}
          className={`pointer-events-auto w-[244px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-160px)] overflow-y-auto studio-scroll rounded-2xl p-3 space-y-2.5 ${ui.panel}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <JointNodesIcon className={`h-3.5 w-3.5 shrink-0 ${ui.textMuted}`} />
              <span
                className={`text-[11px] font-semibold uppercase tracking-[0.11em] ${ui.textPrimary}`}
              >
                Joint Display Options
              </span>
            </span>
            <button
              type="button"
              onClick={onCloseJointsPopover}
              aria-label="Close joint display options"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${ui.iconButton}`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <SegmentedControl
            label="Visible Joints"
            options={JOINTS_DISPLAY_OPTIONS}
            value={jointsDisplay}
            onChange={onChangeJointsDisplay}
            theme={theme}
          />

          <ToggleSwitch
            id="dock-joint-limits-toggle"
            label="Joint Limits"
            description="Anatomical ROM clamping"
            checked={jointLimitsEnabled}
            disabled={activeMannequinLocked}
            onChange={onToggleJointLimits}
            theme={theme}
          />
        </div>
      )}

      {/* Frosted Snapshot Popover anchored above the dock */}
      {isSnapshotOpen && !isHudMinimized && (
        <div
          role="dialog"
          aria-label="Export Snapshot"
          onPointerDown={(event) => event.stopPropagation()}
          className={`pointer-events-auto w-[274px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-160px)] overflow-y-auto studio-scroll rounded-2xl p-3 space-y-2.5 ${ui.panel}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <CameraIcon className={`h-3.5 w-3.5 shrink-0 ${ui.textMuted}`} />
              <span
                className={`text-[11px] font-semibold uppercase tracking-[0.11em] ${ui.textPrimary}`}
              >
                Export Snapshot
              </span>
            </span>
            <button
              type="button"
              onClick={onToggleSnapshot}
              aria-label="Close snapshot exporter"
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${ui.iconButton}`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            role="group"
            aria-label="Export Format"
            className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${ui.segmentedTrack}`}
          >
            <button
              type="button"
              data-export-format="png"
              aria-pressed={snapshotFormat === 'png'}
              onClick={() => onChangeSnapshotFormat('png')}
              className={`rounded-[7px] px-2 py-1 text-[11px] font-medium transition-all ${
                snapshotFormat === 'png'
                  ? ui.segmentedItemActive
                  : ui.segmentedItem
              }`}
            >
              PNG
            </button>
            <button
              type="button"
              data-export-format="svg"
              aria-pressed={snapshotFormat === 'svg'}
              onClick={() => onChangeSnapshotFormat('svg')}
              className={`rounded-[7px] px-2 py-1 text-[11px] font-medium transition-all ${
                snapshotFormat === 'svg'
                  ? ui.segmentedItemActive
                  : ui.segmentedItem
              }`}
            >
              Layered SVG
            </button>
          </div>

          {snapshotFormat === 'png' ? (
            <>
              <SegmentedControl
                label="Background"
                options={SNAPSHOT_BG_OPTIONS}
                value={snapshotBg}
                onChange={setSnapshotBg}
                theme={theme}
              />

              <SegmentedControl
                label="Resolution"
                options={SNAPSHOT_SCALE_OPTIONS}
                value={snapshotScale}
                onChange={setSnapshotScale}
                theme={theme}
              />

              {drawingActive && (
                <p className={`text-[10px] leading-snug ${ui.textMuted}`}>
                  Captures active drawing shader / Notan &amp; Fisheye lens.
                </p>
              )}

              <button
                type="button"
                data-testid="export-png-btn"
                onClick={() =>
                  onCaptureSnapshot({
                    transparent: snapshotBg === 'transparent',
                    scale: snapshotScale === '2' ? 2 : 1,
                  })
                }
                className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11.5px] font-medium transition-colors ${ui.pillButtonActive}`}
              >
                <CameraIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Export PNG</span>
              </button>
            </>
          ) : (
            <>
              <SegmentedControl
                label="Backdrop"
                options={SVG_BG_OPTIONS}
                value={svgBackdrop}
                onChange={setSvgBackdrop}
                theme={theme}
              />

              <div className={`rounded-lg px-2 py-1.5 text-[10px] leading-snug ${ui.card} ${ui.textMuted}`}>
                Editable &lt;g&gt; layers: Silhouette, Construction, Cross-Contours, Line of Action &amp; Plumb.
              </div>

              <button
                type="button"
                data-testid="export-layered-svg-btn"
                onClick={() =>
                  onExportBlueprintSvg({
                    transparent: svgBackdrop === 'transparent',
                  })
                }
                className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11.5px] font-medium transition-colors ${ui.pillButtonActive}`}
              >
                <LayersIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Export Layered SVG</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Contextual IK Quick Bar when in IK mode without an open handle popover */}
      {showIKQuickBar && onToggleIKLockBody && !isHudMinimized && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className={`pointer-events-auto flex items-center gap-1.5 rounded-full px-2 py-1 backdrop-blur-xl ${ui.panel}`}
        >
          <span className={`text-[9.5px] font-mono uppercase tracking-[0.08em] px-1 ${ui.textMuted}`}>
            7-Pt IK
          </span>
          <button
            type="button"
            data-testid="ik-lock-body-toggle"
            data-tour="dock-lock-body"
            aria-pressed={ikLockBody}
            title={
              ikLockBody
                ? 'Body Locked (click to unlock pelvis & root)'
                : 'Lock Body (anchor core/pelvis while posing limbs & head)'
            }
            onClick={onToggleIKLockBody}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
              ikLockBody ? ui.pillButtonActive : ui.pillButton
            }`}
          >
            {ikLockBody ? (
              <LockIcon className="h-3 w-3 shrink-0" />
            ) : (
              <UnlockIcon className="h-3 w-3 shrink-0" />
            )}
            <span>{ikLockBody ? 'Body Locked' : 'Lock Body'}</span>
          </button>
        </div>
      )}

      {/* Main Dock Pill Bar */}
      <nav
        aria-label="Studio quick dock"
        onPointerDown={(event) => event.stopPropagation()}
        className={`studio-scroll ${dockPointerClass} flex max-w-full items-center overflow-x-auto rounded-2xl transition-colors duration-200 ${
          tightPaneDock ? 'gap-0.5 px-1.5 py-1' : 'gap-1.5 px-2 py-1.5'
        } ${ui.dock}`}
      >
        {/* FK / IK Mode Segmented Pill */}
        <div
          role="group"
          aria-label="Posing control mode"
          className={`flex shrink-0 items-center gap-0.5 rounded-xl p-0.5 ${ui.segmentedTrack}`}
        >
          {CONTROL_MODE_PILLS.map((modeOpt) => {
            const isSelected = controlMode === modeOpt.id;
            return (
              <button
                key={modeOpt.id}
                type="button"
                data-tour={`dock-mode-${modeOpt.id}`}
                aria-pressed={isSelected}
                title={modeOpt.title}
                onClick={() => onChangeControlMode(modeOpt.id)}
                className={`flex ${dockBtnHeight} items-center justify-center rounded-[9px] py-1 font-mono text-[10.5px] font-semibold whitespace-nowrap transition-all duration-150 ${
                  tightPaneDock ? 'px-1.5' : 'px-2.5'
                } ${
                  isSelected ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                {modeOpt.label}
              </button>
            );
          })}
        </div>

        <span
          className={`h-5 w-px shrink-0 ${ui.verticalDivider}`}
          aria-hidden="true"
        />

        {/* Quick Posing Toggles */}
        <div
          className={`flex shrink-0 items-center ${
            viewport.isMobile ? 'gap-0.5' : 'gap-1'
          }`}
        >
          {/* Split Joints Control: Toggle Core<->Off + Chevron Popover (Core|All|Off + Joint Limits) */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              aria-pressed={jointsVisible}
              title={
                jointsVisible
                  ? 'Hide joint handles (H)'
                  : 'Show core joints (H)'
              }
              onClick={() =>
                onChangeJointsDisplay(jointsVisible ? 'hidden' : 'core')
              }
              className={`flex ${dockBtnHeight} ${dockBtnPad} items-center gap-1.5 rounded-l-xl text-[11px] font-medium whitespace-nowrap transition-all duration-150 ${
                jointsVisible ? ui.dockButtonActive : ui.dockButton
              }`}
            >
              <JointNodesIcon className="h-3.5 w-3.5 shrink-0" />
              <span className={containInPane ? 'hidden' : 'hidden lg:inline'}>
                {jointsDisplay === 'all' ? 'Joints (All)' : 'Joints'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Joint Display Options"
              aria-expanded={isJointsPopoverOpen}
              title="Joint Display Options (Core / All / Off & Limits)"
              onClick={onToggleJointsPopover}
              className={`flex ${dockBtnHeight} items-center justify-center rounded-r-xl border-l px-1 py-1 transition-all duration-150 ${ui.hairline} ${
                isJointsPopoverOpen || jointsVisible
                  ? ui.dockButtonActive
                  : ui.dockButton
              }`}
            >
              <ChevronDownIcon
                className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                  isJointsPopoverOpen ? '' : 'rotate-180'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            data-tour="dock-move"
            disabled={activeMannequinLocked}
            aria-pressed={!activeMannequinLocked && moveBodyEnabled}
            title="Toggle world body translation gizmo (G)"
            onClick={() => {
              if (!activeMannequinLocked) onSetMoveBody(!moveBodyEnabled);
            }}
            className={`flex ${dockBtnHeight} ${dockBtnPad} items-center gap-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all duration-150 ${
              activeMannequinLocked
                ? `opacity-35 cursor-not-allowed ${ui.textMuted}`
                : moveBodyEnabled
                  ? ui.dockButtonActive
                  : ui.dockButton
            }`}
          >
            <Move3dIcon className="h-3.5 w-3.5 shrink-0" />
            <span className={containInPane ? 'hidden' : 'hidden lg:inline'}>Move</span>
          </button>

          <button
            type="button"
            aria-pressed={activeMannequinLocked}
            title={
              activeMannequinLocked
                ? 'Unlock active figure'
                : 'Lock active figure (freeze edits & gravity)'
            }
            onClick={onToggleLockActive}
            className={`flex ${dockBtnHeight} ${dockBtnPad} items-center gap-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all duration-150 ${
              activeMannequinLocked ? ui.dockButtonActive : ui.dockButton
            }`}
          >
            {activeMannequinLocked ? (
              <LockIcon className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <UnlockIcon className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className={containInPane ? 'hidden' : 'hidden lg:inline'}>
              {activeMannequinLocked ? 'Locked' : 'Lock'}
            </span>
          </button>
        </div>

        <span
          className={`h-5 w-px shrink-0 ${ui.verticalDivider}`}
          aria-hidden="true"
        />

        {/* History Undo / Redo & Reset */}
        <div
          className={`flex shrink-0 items-center ${
            viewport.isMobile ? 'gap-0.5' : 'gap-1'
          }`}
        >
          <button
            type="button"
            data-tour="dock-undo"
            disabled={!canUndo}
            aria-label="Undo pose edit"
            title="Undo (Ctrl+Z)"
            onClick={onUndo}
            className={`flex ${dockIconBox} items-center justify-center rounded-xl transition-all duration-150 ${
              canUndo
                ? ui.dockButton
                : `opacity-35 cursor-not-allowed ${ui.textMuted}`
            }`}
          >
            <UndoIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={!canRedo}
            aria-label="Redo pose edit"
            title="Redo (Ctrl+Shift+Z)"
            onClick={onRedo}
            className={`flex ${dockIconBox} items-center justify-center rounded-xl transition-all duration-150 ${
              canRedo
                ? ui.dockButton
                : `opacity-35 cursor-not-allowed ${ui.textMuted}`
            }`}
          >
            <RedoIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            data-tour="dock-reset"
            disabled={activeMannequinLocked}
            title="Reset active figure to T-Pose"
            onClick={() => {
              if (!activeMannequinLocked) onResetPose();
            }}
            className={`flex shrink-0 ${dockBtnHeight} ${dockBtnPad} items-center gap-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all duration-150 ${
              activeMannequinLocked
                ? `opacity-35 cursor-not-allowed ${ui.textMuted}`
                : ui.dockButton
            }`}
          >
            <RotateCcwIcon className="h-3.5 w-3.5 shrink-0" />
            <span className={containInPane ? 'hidden' : 'hidden md:inline'}>Reset</span>
          </button>
        </div>

        <span
          className={`h-5 w-px shrink-0 ${ui.verticalDivider}`}
          aria-hidden="true"
        />

        {/* Snapshot Exporter, Interactive Tutorial & Shortcuts Reference */}
        <div
          className={`flex shrink-0 items-center ${
            viewport.isMobile ? 'gap-0.5' : 'gap-1'
          }`}
        >
          <button
            type="button"
            data-tour="dock-snapshot"
            aria-expanded={isSnapshotOpen}
            title="Export PNG Snapshot"
            onClick={onToggleSnapshot}
            className={`flex ${dockBtnHeight} ${dockBtnPad} items-center gap-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap transition-all duration-150 ${
              isSnapshotOpen ? ui.dockButtonActive : ui.dockButton
            }`}
          >
            <CameraIcon className="h-3.5 w-3.5 shrink-0" />
            <span className={containInPane ? 'hidden' : 'hidden md:inline'}>Snapshot</span>
          </button>

          <button
            type="button"
            data-testid="dock-tutorial-btn"
            data-tour="dock-help"
            aria-label="Studio Manual and Interactive Tour"
            aria-expanded={isStudioHelpOpen && studioHelpTab === 'tutorial'}
            title={`Studio Manual & Tour (${completedTutorialCount}/${totalTutorialCount})`}
            onClick={() => onOpenStudioHelp('tutorial')}
            className={`relative hidden sm:flex ${dockIconBox} items-center justify-center rounded-xl transition-all duration-150 ${
              isStudioHelpOpen && studioHelpTab === 'tutorial'
                ? ui.dockButtonActive
                : ui.dockButton
            }`}
          >
            <CompassIcon className="h-3.5 w-3.5" />
            {completedTutorialCount < totalTutorialCount && (
              <span
                aria-hidden="true"
                className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${
                  studioTheme === 'light' ? 'bg-[#B45309]' : 'bg-[#E5A93C]'
                }`}
              />
            )}
          </button>

          <button
            type="button"
            data-testid="dock-shortcuts-btn"
            data-tour={viewport.isMobile ? 'dock-help' : undefined}
            aria-label={
              viewport.isMobile
                ? 'Studio Manual and keyboard shortcuts'
                : 'Keyboard shortcuts'
            }
            aria-expanded={
              isStudioHelpOpen &&
              (viewport.isMobile || studioHelpTab === 'shortcuts')
            }
            title={
              viewport.isMobile
                ? 'Studio Manual & Shortcuts (?)'
                : 'Keyboard Shortcuts (?)'
            }
            onClick={() => onOpenStudioHelp('shortcuts')}
            className={`relative flex ${dockIconBox} items-center justify-center rounded-xl transition-all duration-150 ${
              isStudioHelpOpen && studioHelpTab === 'shortcuts'
                ? ui.dockButtonActive
                : ui.dockButton
            }`}
          >
            <HelpCircleIcon className="h-3.5 w-3.5" />
            {completedTutorialCount < totalTutorialCount && (
              <span
                data-testid="dock-tutorial-dot"
                aria-hidden="true"
                className={`sm:hidden absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${
                  studioTheme === 'light' ? 'bg-[#B45309]' : 'bg-[#E5A93C]'
                }`}
              />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
}
