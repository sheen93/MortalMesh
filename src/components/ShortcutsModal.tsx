'use client';

import { useEffect } from 'react';
import {
  BookOpenIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  KeyboardIcon,
  PlayIcon,
  SparklesIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import {
  TUTORIAL_DRILLS,
  TUTORIAL_DRILL_BY_ID,
  TUTORIAL_SECTIONS,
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
  { keys: '?', description: 'Toggle shortcuts guide' },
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

  return (
    <div
      role="presentation"
      onClick={onClose}
      onPointerDown={(event) => event.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-2.5 backdrop-blur-sm sm:p-5"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 48px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          activeTab === 'tutorial'
            ? 'Interactive App Walkthrough'
            : 'Keyboard and Touch Shortcuts'
        }
        data-testid="studio-help-modal"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        className={`flex flex-col overflow-hidden rounded-2xl select-none transition-[max-width] duration-150 ${
          activeTab === 'tutorial'
            ? 'w-full max-w-2xl max-h-[min(86dvh,760px)]'
            : 'w-full max-w-md max-h-[min(82dvh,640px)]'
        } ${ui.panel}`}
      >
        {/* Modal Header with Segmented Tabs */}
        <header
          className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4 ${ui.header}`}
        >
          <div
            role="tablist"
            aria-label="Studio Help & Walkthrough"
            className={`inline-flex min-w-0 items-center gap-0.5 rounded-xl p-0.5 ${ui.segmentedTrack}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tutorial'}
              data-testid="help-tab-tutorial"
              onClick={() => onChangeTab('tutorial')}
              className={`flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'tutorial'
                  ? ui.segmentedItemActive
                  : ui.segmentedItem
              }`}
            >
              <SparklesIcon className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>Tutorial</span>
              <span
                data-testid="tutorial-progress-badge"
                className={`rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                  completedCount >= totalCount
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : ui.monoPill
                }`}
              >
                {completedCount}/{totalCount} Complete
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shortcuts'}
              data-testid="help-tab-shortcuts"
              onClick={() => onChangeTab('shortcuts')}
              className={`flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                activeTab === 'shortcuts'
                  ? ui.segmentedItemActive
                  : ui.segmentedItem
              }`}
            >
              <KeyboardIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Shortcuts</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="studio-help-close-btn"
            onClick={onClose}
            aria-label="Close studio help"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${ui.iconButton}`}
          >
            <XIcon className="h-4 w-4" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="studio-scroll flex-1 overflow-y-auto p-3.5 sm:p-4">
          {activeTab === 'tutorial' ? (
            <div data-testid="studio-help-tutorial-pane" className="space-y-4">
              {/* Top Progress Banner + Continue CTA */}
              <div
                className={`flex flex-col justify-between gap-3 rounded-xl p-3 sm:flex-row sm:items-center ${ui.card}`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-semibold ${ui.textPrimary}`}>
                      Interactive App Walkthrough
                    </span>
                    <span className={`font-mono text-[10px] ${ui.textMuted}`}>
                      {completedCount}/{totalCount} Complete ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-500/20">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className={`text-[10.5px] leading-snug ${ui.textSecondary}`}>
                    5 hands-on sections teaching 3D rigging, optics, anatomy layers, Pad 2.0, and pro export. Your live Studio &amp; Pad WIP are sandboxed and restored automatically on exit.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="tutorial-continue-btn"
                  onClick={() => onStartDrill(nextIncompleteDrill.id)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
                >
                  <PlayIcon className="h-3.5 w-3.5" />
                  <span>
                    {completedCount >= totalCount
                      ? 'Replay Step 1'
                      : `Continue Next Step (${nextIncompleteDrill.index}/10)`}
                  </span>
                </button>
              </div>

              {/* 5 Sections / 10 Interactive Micro-Drills */}
              <div className="space-y-3.5">
                {TUTORIAL_SECTIONS.map((sec) => {
                  const drills = sec.drillIds.map(
                    (id) => TUTORIAL_DRILL_BY_ID[id]
                  );
                  const secDone = drills.filter((d) =>
                    completedSet.has(d.id)
                  ).length;

                  return (
                    <section
                      key={sec.id}
                      data-testid={`tutorial-section-${sec.id}`}
                      className="space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div className="min-w-0">
                          <h3
                            className={`text-[11.5px] font-semibold tracking-tight ${ui.textPrimary}`}
                          >
                            Section {sec.index} — {sec.title}
                          </h3>
                          <p className={`text-[10.5px] ${ui.textMuted}`}>
                            {sec.subtitle}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                            secDone === drills.length
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : ui.monoPill
                          }`}
                        >
                          {secDone}/{drills.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {drills.map((drill) => {
                          const isDone = completedSet.has(drill.id);
                          const isHighlighted = highlightedDrillId === drill.id;
                          return (
                            <button
                              key={drill.id}
                              type="button"
                              data-testid={`tutorial-drill-card-${drill.id}`}
                              onClick={() => onStartDrill(drill.id)}
                              className={`group flex flex-col justify-between gap-2 rounded-xl p-3 text-left transition-all ${
                                isHighlighted
                                  ? `ring-2 ring-emerald-400 ${ui.card}`
                                  : `${ui.card} hover:border-zinc-400/50`
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5">
                                    <span
                                      className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${ui.monoPill}`}
                                    >
                                      {drill.index}/10 ·{' '}
                                      {drill.surface === 'pad' ? 'Pad' : 'Studio'}
                                    </span>
                                    <span
                                      className={`font-mono text-[9.5px] ${ui.textMuted}`}
                                    >
                                      {drill.durationLabel}
                                    </span>
                                  </span>
                                  {isDone && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                                      <CheckCircleIcon className="h-3.5 w-3.5" />
                                      <span>Done</span>
                                    </span>
                                  )}
                                </div>

                                <div
                                  className={`text-[12px] font-semibold leading-snug ${ui.textPrimary}`}
                                >
                                  {drill.title}
                                </div>
                                <p
                                  className={`text-[10.5px] leading-snug ${ui.textSecondary}`}
                                >
                                  {drill.summary}
                                </p>
                              </div>

                              <div className="flex items-center justify-between pt-0.5 text-[10.5px] font-medium">
                                <span className="text-emerald-400">
                                  {isDone ? 'Replay Step' : 'Try Live'}
                                </span>
                                <ChevronRightIcon className="h-3.5 w-3.5 opacity-75 transition-transform group-hover:translate-x-0.5" />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Clean Codex Separation Pointer */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${ui.card}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <BookOpenIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className={`text-[11px] ${ui.textSecondary}`}>
                    Want the 15-chapter anatomy Codex, Gesture Gym &amp; Studies?
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="tutorial-open-codex-btn"
                  onClick={onOpenCodex}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-semibold ${ui.pillButtonActive}`}
                >
                  <span>Open Codex →</span>
                </button>
              </div>
            </div>
          ) : (
            <div data-testid="studio-help-shortcuts-pane" className="space-y-4">
              <div className="space-y-2">
                <h3
                  className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${ui.textMuted}`}
                >
                  Keyboard Controls
                </h3>
                <ul className="space-y-1.5">
                  {SHORTCUT_ITEMS.map((item) => (
                    <li
                      key={item.keys}
                      className="flex items-center justify-between gap-3 text-[11.5px]"
                    >
                      <span className={ui.textSecondary}>
                        {item.description}
                      </span>
                      <kbd
                        className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium ${ui.monoPill}`}
                      >
                        {item.keys}
                      </kbd>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`border-t pt-3 space-y-2 ${ui.hairline}`}>
                <h3
                  className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${ui.textMuted}`}
                >
                  Touch &amp; Stylus
                </h3>
                <ul className="space-y-1.5">
                  {TOUCH_SHORTCUT_ITEMS.map((item) => (
                    <li
                      key={item.keys}
                      className="flex items-center justify-between gap-3 text-[11.5px]"
                    >
                      <span className={ui.textSecondary}>
                        {item.description}
                      </span>
                      <kbd
                        className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium ${ui.monoPill}`}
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
