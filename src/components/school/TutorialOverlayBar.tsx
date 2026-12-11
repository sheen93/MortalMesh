'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  RotateCcwIcon,
  SparklesIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import {
  TUTORIAL_DRILLS,
  type TutorialDrillSpec,
  type TutorialTelemetry,
} from '@/data/appTutorialCurriculum';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type { PadStrokeTelemetry } from '@/types/pad';
import type { PadBridge } from '@/types/padBridge';

const EMPTY_PAD_TELEMETRY: PadStrokeTelemetry = {
  totalStrokes: 0,
  countsByLayer: { construction: 0, ink: 0, value: 0 },
  straightLineCount: 0,
  curvedStrokeCount: 0,
  activeLayersDrawn: [],
  boundingBox: null,
  recentPoints: [],
  hasDrawn: false,
};

interface TutorialOverlayBarProps {
  drill: TutorialDrillSpec;
  studioTheme: StudioThemeId;
  topOffsetPx: number;
  barHeightPx: number;
  isCompact?: boolean;
  padBridge: PadBridge | null;
  telemetryBase: Omit<TutorialTelemetry, 'padTelemetry'>;
  onTriggerHelper: (variant: 'primary' | 'secondary') => void;
  onResetDrill: () => void;
  onNextDrill: () => void;
  onExitTutorial: () => void;
  onDrillCompleted: () => void;
  onOpenTutorialMenu?: () => void;
}

export function TutorialOverlayBar({
  drill,
  studioTheme,
  topOffsetPx,
  barHeightPx,
  isCompact = false,
  padBridge,
  telemetryBase,
  onTriggerHelper,
  onResetDrill,
  onNextDrill,
  onExitTutorial,
  onDrillCompleted,
  onOpenTutorialMenu,
}: TutorialOverlayBarProps) {
  const [padTelemetry, setPadTelemetry] = useState<PadStrokeTelemetry>(
    EMPTY_PAD_TELEMETRY
  );
  const [drawerOpen, setDrawerOpen] = useState(!isCompact);
  const completedReportedRef = useRef<string | null>(null);

  useEffect(() => {
    completedReportedRef.current = null;
    setDrawerOpen(!isCompact);
  }, [drill.id, isCompact]);

  useEffect(() => {
    if (!padBridge) {
      setPadTelemetry(EMPTY_PAD_TELEMETRY);
      return;
    }
    return padBridge.subscribeTelemetry((snap) => {
      setPadTelemetry(snap);
    });
  }, [padBridge, drill.id]);

  const telemetry = useMemo<TutorialTelemetry>(
    () => ({
      ...telemetryBase,
      padTelemetry,
    }),
    [telemetryBase, padTelemetry]
  );

  const objectiveStates = useMemo(
    () =>
      drill.objectives.map((obj) => ({
        id: obj.id,
        label: obj.label,
        done: obj.check(telemetry),
      })),
    [drill.objectives, telemetry]
  );

  const doneCount = objectiveStates.filter((o) => o.done).length;
  const allComplete = doneCount === objectiveStates.length;

  useEffect(() => {
    if (allComplete && completedReportedRef.current !== drill.id) {
      completedReportedRef.current = drill.id;
      onDrillCompleted();
    }
  }, [allComplete, drill.id, onDrillCompleted]);

  const { ui } = STUDIO_THEMES[studioTheme];

  return (
    <>
      <div
        data-testid="tutorial-overlay-bar"
        style={{
          top: topOffsetPx,
          height: barHeightPx,
          zIndex: topOffsetPx === 0 ? 38 : 35,
        }}
        className={`fixed left-0 right-0 flex items-center justify-between gap-1.5 border-b px-2 select-none sm:px-3 ${ui.header}`}
      >
        {/* Left: Step badge + Title + Checklist toggle */}
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 rounded-md bg-emerald-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-950">
            {drill.index}/{TUTORIAL_DRILLS.length}
          </span>
          <span
            className={`hidden truncate text-[11px] font-semibold sm:inline ${ui.textPrimary}`}
          >
            {drill.title}
          </span>
          <button
            type="button"
            data-testid="tutorial-checklist-toggle"
            onClick={() => setDrawerOpen((p) => !p)}
            aria-expanded={drawerOpen}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${
              allComplete ? 'bg-emerald-500/20 text-emerald-400' : ui.pillButton
            }`}
          >
            <CheckCircleIcon className="h-3 w-3 shrink-0" />
            <span className="font-mono">
              {doneCount}/{objectiveStates.length}
            </span>
            <ChevronDownIcon
              className={`h-3 w-3 shrink-0 transition-transform ${
                drawerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Right: Primary Helper + Secondary Helper (md+) + All Drills + Reset + Next + Exit */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-testid="tutorial-helper-btn"
            onClick={() => onTriggerHelper('primary')}
            className={`inline-flex max-w-[96px] min-[400px]:max-w-[126px] items-center gap-1 truncate rounded-lg px-2 py-1 text-[10px] font-semibold sm:max-w-none ${ui.pillButtonActive}`}
          >
            <SparklesIcon className="h-3 w-3 shrink-0" />
            <span className="truncate">{drill.helperActionLabel}</span>
          </button>

          {drill.secondaryHelperLabel && (
            <button
              type="button"
              data-testid="tutorial-secondary-helper-btn"
              onClick={() => onTriggerHelper('secondary')}
              className={`hidden md:inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${ui.pillButton}`}
            >
              <span>{drill.secondaryHelperLabel}</span>
            </button>
          )}

          {onOpenTutorialMenu && (
            <button
              type="button"
              data-testid="tutorial-all-drills-btn"
              aria-label="All tutorial drills"
              title="Open all tutorial drills"
              onClick={onOpenTutorialMenu}
              className={`flex h-7 w-7 sm:w-auto sm:px-2 items-center justify-center gap-1 rounded-lg text-[10px] font-semibold whitespace-nowrap ${ui.pillButton}`}
            >
              <BookOpenIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">All Drills</span>
            </button>
          )}

          <button
            type="button"
            data-testid="tutorial-reset-btn"
            aria-label="Reset drill stage"
            title="Reset drill stage"
            onClick={onResetDrill}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${ui.iconButton}`}
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            data-testid="tutorial-next-btn"
            onClick={onNextDrill}
            className={`rounded-lg px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${
              allComplete
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                : ui.pillButton
            }`}
          >
            {drill.index >= TUTORIAL_DRILLS.length ? 'Finish ✓' : 'Next →'}
          </button>

          <button
            type="button"
            data-testid="tutorial-exit-btn"
            aria-label="Exit tutorial and restore WIP"
            title="Exit tutorial (restores WIP)"
            onClick={onExitTutorial}
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${ui.iconButton}`}
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Objective Checklist Drawer */}
      {drawerOpen && (
        <div
          data-testid="tutorial-checklist-drawer"
          style={{
            top: topOffsetPx + barHeightPx + 58,
            left: 10,
            maxWidth: 'min(360px, calc(100vw - 20px))',
            zIndex: 34,
          }}
          className={`fixed space-y-2 rounded-2xl p-3 shadow-xl select-none ${ui.panel}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className={`text-[11px] font-semibold ${ui.textPrimary}`}>
                Step {drill.index}: {drill.title}
              </div>
              <p className={`mt-0.5 text-[10.5px] leading-snug ${ui.textSecondary}`}>
                {drill.summary}
              </p>
            </div>
            <button
              type="button"
              aria-label="Hide drill checklist"
              onClick={() => setDrawerOpen(false)}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ui.iconButton}`}
            >
              <XIcon className="h-3 w-3" />
            </button>
          </div>

          <ul className="space-y-1.5">
            {objectiveStates.map((obj) => (
              <li
                key={obj.id}
                className="flex items-start gap-2 text-[10.5px] leading-snug"
              >
                <CheckCircleIcon
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    obj.done ? 'text-emerald-400' : 'opacity-35'
                  }`}
                />
                <span
                  className={
                    obj.done
                      ? 'text-emerald-400 line-through opacity-90'
                      : ui.textPrimary
                  }
                >
                  {obj.label}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => onTriggerHelper('primary')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${ui.pillButtonActive}`}
            >
              <SparklesIcon className="h-3 w-3" />
              <span>{drill.helperActionLabel}</span>
            </button>
            {drill.secondaryHelperLabel && (
              <button
                type="button"
                onClick={() => onTriggerHelper('secondary')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${ui.pillButton}`}
              >
                <span>{drill.secondaryHelperLabel}</span>
              </button>
            )}
            {onOpenTutorialMenu && (
              <button
                type="button"
                data-testid="tutorial-drawer-all-drills-btn"
                onClick={onOpenTutorialMenu}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${ui.pillButton}`}
              >
                <BookOpenIcon className="h-3 w-3" />
                <span>All Drills</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
