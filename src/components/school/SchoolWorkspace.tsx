'use client';

import { useEffect, useState } from 'react';
import {
  GestureGymSetupView,
  type GymDurationOption,
  type GymSessionConfig,
} from '@/components/school/GestureGym';
import { StudyGalleryView } from '@/components/school/StudyGalleryModal';
import {
  BookOpenIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  GraduationCapIcon,
  PencilIcon,
  PlayIcon,
  SparklesIcon,
  TimerIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import {
  TUTORIAL_DRILLS,
  TUTORIAL_DRILL_BY_ID,
  TUTORIAL_SECTIONS,
  type TutorialDrillId,
} from '@/data/appTutorialCurriculum';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { SnapshotBridge, StudioThemeId } from '@/types/anatomy';
import type { PadDocumentV1 } from '@/types/pad';

export type SchoolTabId = 'tutorial' | 'gym' | 'studies';

interface SchoolWorkspaceProps {
  studioTheme: StudioThemeId;
  initialTab?: SchoolTabId;
  highlightedDrillId?: TutorialDrillId | null;
  gymInitialInterval?: GymDurationOption | null;
  completedDrillIds: readonly TutorialDrillId[];
  snapshotBridge: SnapshotBridge | null;
  studyRefreshToken: number;
  onSelectTab?: (tab: SchoolTabId) => void;
  onStartDrill: (drillId: TutorialDrillId) => void;
  onStartGymSession: (config: GymSessionConfig) => void;
  onReopenStudyInPad: (doc: PadDocumentV1) => void;
  onOpenCodex: () => void;
  onJumpToPad: () => void;
  onCloseToStudio: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function SchoolWorkspace({
  studioTheme,
  initialTab = 'tutorial',
  highlightedDrillId = null,
  gymInitialInterval = null,
  completedDrillIds,
  snapshotBridge,
  studyRefreshToken,
  onSelectTab,
  onStartDrill,
  onStartGymSession,
  onReopenStudyInPad,
  onOpenCodex,
  onJumpToPad,
  onCloseToStudio,
  onToast,
}: SchoolWorkspaceProps) {
  const [tab, setTab] = useState<SchoolTabId>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseToStudio();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onCloseToStudio]);

  const switchTab = (next: SchoolTabId) => {
    setTab(next);
    onSelectTab?.(next);
  };

  const { ui } = STUDIO_THEMES[studioTheme];
  const completedSet = new Set(completedDrillIds);
  const totalCount = TUTORIAL_DRILLS.length;
  const completedCount = TUTORIAL_DRILLS.filter((d) =>
    completedSet.has(d.id)
  ).length;
  const progressPct = Math.round((completedCount / Math.max(1, totalCount)) * 100);
  const nextIncompleteDrill =
    TUTORIAL_DRILLS.find((d) => !completedSet.has(d.id)) ?? TUTORIAL_DRILLS[0];

  return (
    <div
      role="presentation"
      onClick={onCloseToStudio}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-2.5 backdrop-blur-sm sm:p-6"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 54px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mortal Mesh Interactive School"
        data-testid="school-workspace-slot"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`flex max-h-[calc(100dvh-70px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl select-none ${ui.panel}`}
      >
        {/* Header */}
        <header
          className={`flex shrink-0 items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 ${ui.header}`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <GraduationCapIcon className={`h-4 w-4 shrink-0 ${ui.textPrimary}`} />
            <h2
              className={`truncate text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] ${ui.textPrimary}`}
            >
              <span className="sm:hidden">School</span>
              <span className="hidden sm:inline">Mortal Mesh School</span>
            </h2>
            <span
              data-testid="school-tutorial-progress-badge"
              className={`shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${ui.monoPill}`}
            >
              {completedCount}/{totalCount} Complete
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="school-jump-to-pad-btn"
              onClick={onJumpToPad}
              className={`hidden sm:flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-semibold ${ui.pillButton}`}
            >
              <PencilIcon className="h-3 w-3" />
              <span>Study Pad</span>
            </button>
            <button
              type="button"
              aria-label="Close school panel"
              data-testid="school-close-btn"
              onClick={onCloseToStudio}
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${ui.iconButton}`}
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Internal 3-Tab Switcher */}
        <div
          className={`studio-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-3.5 py-2 sm:px-4 ${ui.divider}`}
        >
          {(
            [
              {
                id: 'tutorial',
                shortLabel: 'Tutorial',
                label: 'Tutorial (10)',
                icon: <SparklesIcon className="h-3.5 w-3.5 shrink-0" />,
              },
              {
                id: 'gym',
                shortLabel: 'Gesture Gym',
                label: 'Gesture Gym',
                icon: <TimerIcon className="h-3.5 w-3.5 shrink-0" />,
              },
              {
                id: 'studies',
                shortLabel: 'Studies',
                label: 'Studies',
                icon: <PencilIcon className="h-3.5 w-3.5 shrink-0" />,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              data-testid={`school-tab-${t.id}`}
              onClick={() => switchTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 ${
                tab === t.id ? ui.pillButtonActive : ui.pillButton
              }`}
            >
              {t.icon}
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content Body */}
        <div className="studio-scroll flex-1 overflow-y-auto p-3.5 sm:p-4">
          {tab === 'tutorial' && (
            <div className="space-y-4">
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
                    5 hands-on sections teaching 3D rigging, optics, anatomy layers, Pad 2.0, and pro export. Your live Studio &amp; Pad WIP are automatically sandboxed and restored on exit.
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
                                  ? 'ring-2 ring-emerald-400 ' + ui.card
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
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpenIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span className={`text-[11px] ${ui.textSecondary}`}>
                    Want the structured 15-chapter anatomy &amp; figure-drawing curriculum?
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="school-open-codex-btn"
                  onClick={onOpenCodex}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[10.5px] font-semibold ${ui.pillButtonActive}`}
                >
                  <span>Open Codex →</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'gym' && (
            <GestureGymSetupView
              studioTheme={studioTheme}
              initialInterval={gymInitialInterval}
              onStartSession={onStartGymSession}
            />
          )}

          {tab === 'studies' && (
            <StudyGalleryView
              studioTheme={studioTheme}
              snapshotBridge={snapshotBridge}
              refreshToken={studyRefreshToken}
              onReopenInPad={onReopenStudyInPad}
              onToast={onToast}
            />
          )}
        </div>
      </div>
    </div>
  );
}
