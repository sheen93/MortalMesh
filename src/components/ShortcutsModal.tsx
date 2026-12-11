'use client';

import { useEffect } from 'react';
import { BookOpenIcon, XIcon } from '@/components/StudioPrimitives';
import { TutorialSchematicIcon } from '@/components/school/TutorialSchematicIcon';
import {
  TUTORIAL_DRILLS,
  TUTORIAL_DRILL_BY_ID,
  TUTORIAL_TRACKS,
  type TutorialDrillId,
} from '@/data/appTutorialCurriculum';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';

export type StudioHelpTab = 'tutorial' | 'shortcuts';

export interface ShortcutsModalProps {
  isOpen: boolean;
  activeTab: StudioHelpTab;
  onChangeTab: (tab: StudioHelpTab) => void;
  onClose: () => void;
  studioTheme: StudioThemeId;
  completedDrillIds: readonly TutorialDrillId[];
  highlightedDrillId?: TutorialDrillId | null;
  onStartDrill: (drillId: TutorialDrillId) => void;
  onResetProgress: () => void;
  onOpenCodex: () => void;
}

const SHORTCUT_ITEMS: ReadonlyArray<{ keys: string; description: string }> = [
  { keys: 'Ctrl / ⌘ + Z', description: 'Undo pose edit' },
  { keys: 'Ctrl / ⌘ + Shift + Z', description: 'Redo pose edit' },
  { keys: 'Ctrl + Y', description: 'Redo pose edit' },
  { keys: 'R', description: 'Joint Rotate mode' },
  { keys: 'I', description: 'Toggle FK ↔ IK posing' },
  { keys: 'G', description: 'Toggle Move Body mode' },
  { keys: 'H', description: 'Toggle Joint handles / Flip Pad' },
  { keys: '0', description: 'Reset camera to Home' },
  { keys: 'Esc', description: 'Close modal / deselect' },
  { keys: '?', description: 'Toggle Studio Manual' },
];

const TOUCH_SHORTCUT_ITEMS: ReadonlyArray<{ keys: string; description: string }> = [
  { keys: '1-Finger Orbit', description: 'Orbit 3D Studio camera' },
  { keys: 'Pinch', description: 'Zoom 3D Studio or 1:1 Pad Vellum' },
  { keys: '2-Finger Tap', description: 'Undo stroke in Pad' },
  { keys: '3-Finger Tap', description: 'Redo stroke in Pad' },
  { keys: 'Hold Pen', description: 'Snap straight construction line in Pad' },
];

export function ShortcutsModal({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  studioTheme,
  completedDrillIds,
  highlightedDrillId = null,
  onStartDrill,
  onResetProgress,
  onOpenCodex,
}: ShortcutsModalProps) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { ui } = STUDIO_THEMES[studioTheme];
  const isLight = studioTheme === 'light';
  const accentHex = isLight ? '#B45309' : '#E5A93C';
  const shellBg = isLight ? '#F4F4F2' : '#111214';
  const cardBg = isLight ? '#FFFFFF' : '#18191D';
  const trackBg = isLight ? 'rgba(24,24,27,0.06)' : 'rgba(255,255,255,0.06)';
  const borderClass = isLight ? 'border-black/15' : 'border-white/15';
  const textPrimary = isLight ? '#18181B' : '#F4F4F2';
  const textSecondary = isLight ? '#52525B' : '#A1A1AA';
  const textMuted = isLight ? '#71717A' : '#71717A';

  const completedSet = new Set(completedDrillIds);
  const totalCount = TUTORIAL_DRILLS.length;
  const completedCount = TUTORIAL_DRILLS.filter((d) =>
    completedSet.has(d.id)
  ).length;
  const progressPct = Math.round(
    (completedCount / Math.max(1, totalCount)) * 100
  );
  const nextIncompleteDrill =
    TUTORIAL_DRILLS.find((d) => !completedSet.has(d.id)) ?? TUTORIAL_DRILLS[0];
  const paddedCount = String(completedCount).padStart(2, '0');
  const paddedTotal = String(totalCount).padStart(2, '0');

  const primaryCtaLabel =
    completedCount >= totalCount
      ? 'Replay 01 →'
      : completedCount === 0
        ? 'Start 01 →'
        : `Resume ${nextIncompleteDrill.code} →`;

  return (
    <div
      role="presentation"
      onClick={onClose}
      onPointerDown={(event) => event.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 backdrop-blur-sm sm:p-5"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 44px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          activeTab === 'tutorial'
            ? 'Studio Manual Interactive Tour'
            : 'Studio Manual Shortcuts and Gestures'
        }
        data-testid="studio-help-modal"
        data-theme={studioTheme}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          backgroundColor: shellBg,
          color: textPrimary,
        }}
        className={`flex flex-col overflow-hidden rounded-xl border shadow-2xl select-none transition-[max-width] duration-150 ${borderClass} ${
          activeTab === 'tutorial'
            ? 'w-full max-w-3xl max-h-[min(88dvh,780px)]'
            : 'w-full max-w-md max-h-[min(82dvh,640px)]'
        }`}
      >
        {/* Architectural CAD Modal Header */}
        <header
          className={`flex shrink-0 flex-col gap-2 border-b px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 ${borderClass}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.18em]">
              STUDIO MANUAL
            </span>

            <button
              type="button"
              data-testid="studio-help-close-btn"
              onClick={onClose}
              aria-label="Close Studio Manual"
              style={{ color: textSecondary }}
              className={`sm:hidden flex h-7 w-7 shrink-0 items-center justify-center rounded border transition-colors hover:opacity-80 ${borderClass}`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 min-w-0">
            <div
              role="tablist"
              aria-label="Studio Manual sections"
              style={{ backgroundColor: trackBg }}
              className={`inline-flex max-w-full min-w-0 flex-1 sm:flex-none items-center gap-0.5 rounded-lg border p-0.5 ${borderClass}`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tutorial'}
                data-testid="help-tab-tutorial"
                onClick={() => onChangeTab('tutorial')}
                className={`flex-1 sm:flex-none truncate rounded-[5px] px-2.5 py-1 font-mono text-[10px] sm:text-[10.5px] font-semibold transition-colors ${
                  activeTab === 'tutorial'
                    ? ui.segmentedItemActive
                    : ui.segmentedItem
                }`}
              >
                Interactive Tour ({paddedCount}/{paddedTotal})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shortcuts'}
                data-testid="help-tab-shortcuts"
                onClick={() => onChangeTab('shortcuts')}
                className={`flex-1 sm:flex-none truncate rounded-[5px] px-2.5 py-1 font-mono text-[10px] sm:text-[10.5px] font-semibold transition-colors ${
                  activeTab === 'shortcuts'
                    ? ui.segmentedItemActive
                    : ui.segmentedItem
                }`}
              >
                Shortcuts &amp; Gestures
              </button>
            </div>

            <button
              type="button"
              data-testid="studio-help-close-btn-desktop"
              onClick={onClose}
              aria-label="Close Studio Manual"
              style={{ color: textSecondary }}
              className={`hidden sm:flex h-7 w-7 shrink-0 items-center justify-center rounded border transition-colors hover:opacity-80 ${borderClass}`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="studio-scroll flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-4">
          {activeTab === 'tutorial' ? (
            <div data-testid="studio-help-tutorial-pane" className="space-y-4">
              {/* Razor-Sharp Horizontal Command Strip */}
              <div
                style={{ backgroundColor: cardBg }}
                className={`flex flex-col gap-3 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between ${borderClass}`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold tracking-[0.12em] tabular-nums">
                      {paddedCount} / {paddedTotal} MASTERED
                    </span>
                    <span
                      style={{ color: textMuted }}
                      className="font-mono text-[9.5px] uppercase tracking-[0.08em]"
                    >
                      WIP SANDBOXED ON LAUNCH
                    </span>
                  </div>
                  <div
                    className="h-[2px] w-full overflow-hidden"
                    style={{
                      backgroundColor: isLight
                        ? 'rgba(24,24,27,0.14)'
                        : 'rgba(244,244,242,0.14)',
                    }}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${progressPct}%`,
                        backgroundColor: accentHex,
                      }}
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {completedCount > 0 && (
                    <button
                      type="button"
                      data-testid="tutorial-reset-progress-btn"
                      onClick={onResetProgress}
                      style={{ color: textSecondary }}
                      className={`rounded-md border px-2.5 py-1.5 font-mono text-[10.5px] font-medium transition-opacity hover:opacity-80 ${borderClass}`}
                    >
                      Reset
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="tutorial-continue-btn"
                    onClick={() => onStartDrill(nextIncompleteDrill.id)}
                    style={{
                      backgroundColor: isLight ? '#18181B' : '#F4F4F2',
                      color: isLight ? '#F4F4F2' : '#111214',
                    }}
                    className="inline-flex shrink-0 items-center justify-center rounded-md px-3 py-1.5 font-mono text-[10.5px] font-bold tracking-[0.04em] transition-opacity hover:opacity-90"
                  >
                    {primaryCtaLabel}
                  </button>
                </div>
              </div>

              {/* 4 Architectural Tracks / 10 Schematic Index Modules */}
              <div className="space-y-4">
                {TUTORIAL_TRACKS.map((track) => {
                  const drills = track.drillIds.map((id) => TUTORIAL_DRILL_BY_ID[id]);
                  const trackDone = drills.filter((d) => completedSet.has(d.id)).length;

                  return (
                    <section
                      key={track.id}
                      data-testid={`tutorial-section-${track.id}`}
                      className="space-y-2"
                    >
                      <div
                        className={`flex items-center justify-between gap-2 border-b pb-1 ${borderClass}`}
                      >
                        <h3
                          style={{ color: textSecondary }}
                          className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                        >
                          {track.title}
                        </h3>
                        <span
                          style={{ color: trackDone === drills.length ? accentHex : textMuted }}
                          className="font-mono text-[9.5px] font-semibold tabular-nums"
                        >
                          {String(trackDone).padStart(2, '0')}/{String(drills.length).padStart(2, '0')}
                        </span>
                      </div>

                      {/* Responsive: High-Density Index Rows on <640px, 2-Col Architectural Grid on >=640px */}
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
                        {drills.map((drill) => {
                          const isDone = completedSet.has(drill.id);
                          const isHighlighted = highlightedDrillId === drill.id;
                          return (
                            <button
                              key={drill.id}
                              type="button"
                              data-testid={`tutorial-drill-card-${drill.id}`}
                              onClick={() => onStartDrill(drill.id)}
                              style={{
                                backgroundColor: cardBg,
                                borderColor: isHighlighted ? accentHex : undefined,
                              }}
                              className={`group flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors ${borderClass} hover:border-current/40`}
                            >
                              <div
                                style={{ color: textPrimary }}
                                className={`flex h-10 w-12 shrink-0 items-center justify-center rounded border ${borderClass}`}
                              >
                                <TutorialSchematicIcon
                                  drillId={drill.id}
                                  accentHex={accentHex}
                                  className="h-9 w-11"
                                />
                              </div>

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center justify-between gap-1.5">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      style={{ color: accentHex }}
                                      className="font-mono text-[10px] font-bold tabular-nums shrink-0"
                                    >
                                      {drill.code}
                                    </span>
                                    <span
                                      style={{ color: textMuted }}
                                      className="font-mono text-[9px] uppercase tracking-[0.08em] shrink-0"
                                    >
                                      {drill.surfaceLabel}
                                    </span>
                                  </div>
                                  <span
                                    className="font-mono text-[10px] font-semibold shrink-0 transition-transform group-hover:translate-x-0.5"
                                    style={{ color: isDone ? accentHex : textSecondary }}
                                  >
                                    {isDone ? '✓' : 'Start →'}
                                  </span>
                                </div>

                                <div className="truncate text-[12px] font-semibold leading-tight">
                                  {drill.title}
                                </div>

                                <p
                                  style={{ color: textMuted }}
                                  className="truncate font-mono text-[9.5px] leading-tight"
                                >
                                  {drill.stepPreview.join(' · ')}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Clean Codex Reference Footer */}
              <div
                style={{ backgroundColor: cardBg }}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${borderClass}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <BookOpenIcon className="h-3.5 w-3.5 shrink-0" />
                  <span style={{ color: textSecondary }} className="text-[11px]">
                    15-chapter anatomy curriculum, Gesture Gym &amp; Studies live in Codex.
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="tutorial-open-codex-btn"
                  onClick={onOpenCodex}
                  className={`inline-flex shrink-0 items-center rounded border px-2.5 py-1 font-mono text-[10px] font-semibold transition-opacity hover:opacity-80 ${borderClass}`}
                >
                  Open Codex →
                </button>
              </div>
            </div>
          ) : (
            <div data-testid="studio-help-shortcuts-pane" className="space-y-4">
              <div className="space-y-1.5">
                <h3
                  style={{ color: textMuted }}
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                >
                  Keyboard Controls
                </h3>
                <ul className={`divide-y border-y ${borderClass}`}>
                  {SHORTCUT_ITEMS.map((item) => (
                    <li
                      key={item.keys}
                      className={`flex items-center justify-between gap-3 py-1.5 text-[11.5px] ${borderClass}`}
                    >
                      <span style={{ color: textSecondary }}>{item.description}</span>
                      <kbd
                        style={{ backgroundColor: cardBg }}
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${borderClass}`}
                      >
                        {item.keys}
                      </kbd>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <h3
                  style={{ color: textMuted }}
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                >
                  Touch &amp; Stylus
                </h3>
                <ul className={`divide-y border-y ${borderClass}`}>
                  {TOUCH_SHORTCUT_ITEMS.map((item) => (
                    <li
                      key={item.keys}
                      className={`flex items-center justify-between gap-3 py-1.5 text-[11.5px] ${borderClass}`}
                    >
                      <span style={{ color: textSecondary }}>{item.description}</span>
                      <kbd
                        style={{ backgroundColor: cardBg }}
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${borderClass}`}
                      >
                        {item.keys}
                      </kbd>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
