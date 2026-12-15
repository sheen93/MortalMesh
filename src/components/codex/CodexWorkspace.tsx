'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { CodexChapterThumbSVG } from '@/components/codex/CodexChapterThumbSVG';
import { DeskDeckPanel } from '@/components/codex/DeskDeckPanel';
import { CodexCarnisLaunchButton } from '@/components/CodexCarnisLaunchButton';
import {
  GestureGymSetupView,
  type GymDurationOption,
  type GymSessionConfig,
} from '@/components/school/GestureGym';
import { StudyGalleryView } from '@/components/school/StudyGalleryModal';
import {
  BookOpenIcon,
  LayersIcon,
  LockIcon,
  PencilIcon,
  PenNibIcon,
  TimerIcon,
} from '@/components/StudioPrimitives';
import {
  CODEX_CHAPTERS,
  CODEX_STUDIO_SHEETS,
} from '@/data/livingMachine/chapters';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { SnapshotBridge, StudioThemeId } from '@/types/anatomy';
import type {
  AtelierMode,
  AtelierProgressState,
  AtelierSessionSpec,
  AtelierStageNumber,
} from '@/types/atelier';
import type {
  CodexChapterMode,
  CodexChapterSpec,
  CodexEntitlementRecord,
  CodexLanguageMode,
  CodexPartId,
  CodexProgressState,
  CodexStudioSheetSpec,
  RouletteMode,
} from '@/types/codex';
import type { PadDocumentV1, PadStudyRecord } from '@/types/pad';
import { isChapterUnlocked } from '@/utils/codexEntitlement';
import {
  getChapterProgressSummary,
  getCodexMasterySummary,
  getRouletteDailySummary,
  getTodaysRecallDrill,
} from '@/utils/codexProgress';

const AtelierHubView = dynamic(
  () =>
    import('@/components/codex/atelier/AtelierHubView').then(
      (m) => m.AtelierHubView
    ),
  { ssr: false }
);

const FALLBACK_ATELIER_PROGRESS: AtelierProgressState = {
  completedStages: {},
  lastSessionId: 'atelier-01',
  lastStage: 1,
  lastMode: 'watch',
  streakDays: 0,
  lastPracticedDay: null,
};

export type CodexSubTab = 'chapters' | 'atelier' | 'gym' | 'studies';

type CodexInternalView = CodexSubTab | 'sheets' | 'deck';

export interface CodexWorkspaceProps {
  studioTheme: StudioThemeId;
  isCompact: boolean;
  topOffsetPx?: number;
  activeSubTab?: CodexSubTab;
  onSelectSubTab?: (tab: CodexSubTab) => void;
  gymInitialInterval?: GymDurationOption | null;
  snapshotBridge: SnapshotBridge | null;
  studyRefreshToken: number;
  entitlement: CodexEntitlementRecord | null;
  progress: CodexProgressState;
  atelierProgress?: AtelierProgressState;
  languageMode?: CodexLanguageMode;
  onChangeLanguageMode?: (mode: CodexLanguageMode) => void;
  onLaunchAtelierSession?: (
    session: AtelierSessionSpec,
    stage?: AtelierStageNumber,
    mode?: AtelierMode
  ) => void;
  onLaunchChapter: (
    chapter: CodexChapterSpec,
    initialMode?: CodexChapterMode
  ) => void;
  onLaunchSheet: (
    sheet: CodexStudioSheetSpec,
    pocketSurface?: 'studio' | 'pad'
  ) => void;
  onLaunchRoulette?: (mode: RouletteMode) => void;
  onOpenStudyCard?: (study: PadStudyRecord) => void;
  onStartGymSession: (config: GymSessionConfig) => void;
  onReopenStudyInPad: (doc: PadDocumentV1) => void;
  onOpenUnlockModal: (targetTitle?: string) => void;
  onCloseToStudio: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const PART_TRACKS: ReadonlyArray<{ id: CodexPartId; code: string; title: string }> = [
  { id: 'I', code: '01', title: 'FOUNDATIONS · 6-LAYER ÉCORCHÉ & LANDMARKS' },
  { id: 'II', code: '02', title: 'AXIAL CORE · SPINE, ROBO-BEAN & CRANIUM' },
  { id: 'III', code: '03', title: 'UPPER EXTREMITY · 2:1 SHOULDER & FOREARM X' },
  { id: 'IV', code: '04', title: 'LOWER EXTREMITY · Q-ANGLE, KNEE & ANKLE SLANT' },
  { id: 'V', code: '05', title: 'SYNTHESIS · SLINGS, COIN-STACKS & RULE OF 30%' },
];

export function CodexWorkspace({
  studioTheme,
  isCompact,
  topOffsetPx = 58,
  activeSubTab = 'chapters',
  onSelectSubTab,
  gymInitialInterval = null,
  snapshotBridge,
  studyRefreshToken,
  entitlement,
  progress,
  atelierProgress,
  languageMode = 'plain',
  onChangeLanguageMode,
  onLaunchAtelierSession,
  onLaunchChapter,
  onLaunchSheet,
  onLaunchRoulette,
  onOpenStudyCard,
  onStartGymSession,
  onReopenStudyInPad,
  onOpenUnlockModal,
  onCloseToStudio,
  onToast,
}: CodexWorkspaceProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const isLightTheme = studioTheme === 'light';
  const [activeView, setActiveView] = useState<CodexInternalView>(activeSubTab);

  useEffect(() => {
    setActiveView(activeSubTab);
  }, [activeSubTab]);

  const selectPrimarySubTab = (tab: CodexSubTab) => {
    setActiveView(tab);
    onSelectSubTab?.(tab);
  };

  const unlocked = Boolean(entitlement?.unlocked);
  const mastery = useMemo(() => getCodexMasterySummary(progress), [progress]);
  const rouletteSummary = useMemo(
    () => getRouletteDailySummary(progress),
    [progress]
  );
  const nextReel = useMemo(
    () => getTodaysRecallDrill(progress, CODEX_CHAPTERS, unlocked),
    [progress, unlocked]
  );

  const handleAttemptChapter = (
    chapter: CodexChapterSpec,
    initialMode: CodexChapterMode = 'learn'
  ) => {
    if (!isChapterUnlocked(chapter, entitlement)) {
      onOpenUnlockModal(`Ch. ${chapter.number} · ${chapter.title}`);
      return;
    }
    onLaunchChapter(chapter, initialMode);
  };

  const handleAttemptSheet = (
    sheet: CodexStudioSheetSpec,
    pocketSurface?: 'studio' | 'pad'
  ) => {
    if (!unlocked) {
      onOpenUnlockModal(sheet.title);
      return;
    }
    onLaunchSheet(sheet, pocketSurface);
  };

  const accentText = isLightTheme ? 'text-[#B45309]' : 'text-[#E5A93C]';
  const surfaceCard = isLightTheme
    ? 'border-black/15 bg-white/85 text-[#18181B]'
    : 'border-white/15 bg-[#16181D]/90 text-[#F2EAD8]';
  const subBtn = isLightTheme
    ? 'border-black/15 bg-black/[0.04] text-[#18181B] hover:bg-black/[0.08]'
    : 'border-white/15 bg-white/[0.05] text-[#F2EAD8] hover:bg-white/[0.11]';
  const primaryCta = isLightTheme
    ? 'bg-[#18181B] text-[#F4F4F2] hover:bg-[#27272A]'
    : 'bg-[#F2EAD8] text-[#111214] hover:bg-white';

  return (
    <section
      data-testid="codex-workspace"
      style={{ top: `${topOffsetPx}px` }}
      className={`fixed inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden border-t backdrop-blur-2xl ${ui.panel}`}
    >
      {/* Architectural CAD Sub-Navigation & Utility Bar */}
      <div className={`shrink-0 border-b px-2.5 py-2 sm:px-6 ${ui.hairline}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Codex sections"
            className={`inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-lg p-0.5 ${ui.segmentedTrack}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'chapters'}
              data-testid="codex-tab-chapters"
              data-tour="codex-subtab-chapters"
              onClick={() => selectPrimarySubTab('chapters')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                activeView === 'chapters' ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              <BookOpenIcon className="hidden min-[480px]:inline h-3.5 w-3.5 shrink-0" />
              <span>Chapters</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'atelier'}
              data-testid="codex-tab-atelier"
              data-tour="codex-subtab-atelier"
              onClick={() => selectPrimarySubTab('atelier')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                activeView === 'atelier' ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              <PenNibIcon className="hidden min-[480px]:inline h-3.5 w-3.5 shrink-0" />
              <span>Atelier</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'gym'}
              data-testid="codex-tab-gym"
              data-tour="codex-subtab-gym"
              onClick={() => selectPrimarySubTab('gym')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                activeView === 'gym' ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              <TimerIcon className="hidden min-[480px]:inline h-3.5 w-3.5 shrink-0" />
              <span>
                <span className="hidden min-[460px]:inline">Gesture </span>Gym
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'studies'}
              data-testid="codex-tab-studies"
              data-tour="codex-subtab-studies"
              onClick={() => selectPrimarySubTab('studies')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                activeView === 'studies' ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              <PencilIcon className="hidden min-[480px]:inline h-3.5 w-3.5 shrink-0" />
              <span>Studies</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'sheets'}
              data-testid="codex-tab-sheets"
              onClick={() => setActiveView('sheets')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                activeView === 'sheets' ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              <LayersIcon className="hidden min-[480px]:inline h-3.5 w-3.5 shrink-0" />
              <span>Sheets</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="codex-tab-deck"
              aria-pressed={activeView === 'deck'}
              onClick={() =>
                setActiveView((prev) => (prev === 'deck' ? 'chapters' : 'deck'))
              }
              className={`rounded-lg border px-2 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide whitespace-nowrap transition-colors ${
                activeView === 'deck' ? primaryCta : subBtn
              }`}
            >
              Deck
            </button>

            <CodexCarnisLaunchButton compact={isCompact} />

            <button
              type="button"
              data-testid="codex-close-btn"
              onClick={onCloseToStudio}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide whitespace-nowrap ${subBtn}`}
            >
              Studio →
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Architectural Index */}
      <div className="studio-scroll flex-1 overflow-y-auto px-3 py-3 sm:px-6 sm:py-4 min-h-0">
        <div className="mx-auto max-w-6xl space-y-4">
          {(activeView === 'chapters' || activeView === 'sheets') && (
            <>
              {/* Compact Command Header */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-current/10 pb-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${ui.textPrimary}`}>
                      CODEX // THE LIVING MACHINE
                    </h1>
                    <span
                      data-testid="codex-xp-strip"
                      className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold ${ui.textMuted}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E5A93C]" />
                      <span className={accentText}>
                        {mastery.lessonsCompletedCount}/15 MASTERED
                      </span>
                      <span>·</span>
                      <span>LVL {mastery.level}</span>
                      <span>·</span>
                      <span>STREAK {mastery.streakDays}D</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onLaunchRoulette && (
                    <button
                      type="button"
                      data-testid="codex-roulette-btn"
                      data-tour="codex-roulette-btn"
                      onClick={() => onLaunchRoulette('daily')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5A93C]/50 bg-[#E5A93C]/15 px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-wide text-[#E5A93C] transition hover:bg-[#E5A93C]/25"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D9433A]" />
                      <span>Roulette · 60s</span>
                    </button>
                  )}
                  {onChangeLanguageMode && (
                    <div className={`inline-flex items-center rounded-lg p-0.5 ${ui.segmentedTrack}`}>
                      <button
                        type="button"
                        data-testid="codex-hub-lang-plain"
                        onClick={() => onChangeLanguageMode('plain')}
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition ${
                          languageMode === 'plain' ? ui.segmentedItemActive : ui.segmentedItem
                        }`}
                      >
                        Plain
                      </button>
                      <button
                        type="button"
                        data-testid="codex-hub-lang-pro"
                        onClick={() => onChangeLanguageMode('pro')}
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase transition ${
                          languageMode === 'pro' ? ui.segmentedItemActive : ui.segmentedItem
                        }`}
                      >
                        Pro Terms
                      </button>
                    </div>
                  )}

                  {!unlocked ? (
                    <button
                      type="button"
                      data-testid="codex-header-unlock-btn"
                      onClick={() => onOpenUnlockModal('Full 15-Chapter Living Machine Codex')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5A93C]/50 bg-[#E5A93C] px-2.5 py-1 font-mono text-[10.5px] font-bold uppercase tracking-wide text-[#111214] shadow-sm transition hover:bg-[#EEB852]"
                    >
                      <LockIcon className="h-3 w-3" />
                      <span>Unlock ($29)</span>
                    </button>
                  ) : (
                    <span
                      data-testid="codex-unlocked-badge"
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${surfaceCard}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#E5A93C]" />
                      <span>License Active · Offline</span>
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {activeView === 'chapters' && (
            <>
              {/* Daily Redline Roulette Strip */}
              {onLaunchRoulette && (
                <div
                  data-testid="codex-roulette-strip"
                  className={`flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-3 py-2 ${surfaceCard}`}
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className="shrink-0 rounded border border-[#D9433A]/50 bg-[#D9433A]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#D9433A]">
                      DAILY REDLINE ROULETTE
                    </span>
                    <div
                      data-testid="codex-roulette-dots"
                      aria-label="Daily 3-round progress"
                      className="flex items-center gap-1 font-mono text-xs"
                    >
                      {rouletteSummary.roundDots.map((done, i) => (
                        <span
                          key={i}
                          className={
                            done
                              ? 'text-[#E5A93C]'
                              : isLightTheme
                                ? 'text-black/30'
                                : 'text-white/30'
                          }
                        >
                          {done ? '◉' : '○'}
                        </span>
                      ))}
                    </div>
                    <span className={`font-mono text-[10.5px] font-semibold ${ui.textMuted}`}>
                      STREAK {rouletteSummary.streak}D · {rouletteSummary.masteredCount}/18 TRAPS
                      {rouletteSummary.bestScore > 0
                        ? ` · BEST ${rouletteSummary.bestScore}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="codex-roulette-daily-btn"
                      onClick={() => onLaunchRoulette('daily')}
                      className={`rounded-md px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryCta}`}
                    >
                      {rouletteSummary.todayCompleted ? 'Replay Daily →' : 'Daily Seed →'}
                    </button>
                    <button
                      type="button"
                      data-testid="codex-roulette-blitz-btn"
                      onClick={() => onLaunchRoulette('blitz')}
                      className={`rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${subBtn}`}
                    >
                      Endless Blitz
                    </button>
                  </div>
                </div>
              )}

              {/* Sleek 1-Row NEXT REEL Command Strip */}
              <div
                data-testid="codex-todays-recall-card"
                className={`flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-3 py-2 ${surfaceCard}`}
              >
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <span className="shrink-0 rounded border border-[#E5A93C]/40 bg-[#E5A93C]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                    NEXT REEL
                  </span>
                  <span className={`truncate text-xs sm:text-sm font-bold ${ui.textPrimary}`}>
                    CH {String(nextReel.chapter.number).padStart(2, '0')} — {nextReel.chapter.title}
                  </span>
                  <span className={`hidden md:inline font-mono text-[10.5px] ${ui.textMuted}`}>
                    · 5-Beat 3D Écorché Reel · {nextReel.reason}
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="codex-launch-todays-recall"
                  onClick={() => onLaunchChapter(nextReel.chapter, 'learn')}
                  className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${primaryCta}`}
                >
                  Play {String(nextReel.chapter.number).padStart(2, '0')} →
                </button>
              </div>

              {/* 15 Visual Blueprint Cards */}
              <div className="space-y-5 pb-6">
                {PART_TRACKS.map((track) => {
                  const list = CODEX_CHAPTERS.filter((c) => c.part === track.id);
                  return (
                    <div key={track.id} className="space-y-2.5">
                      <div className="flex items-center gap-2 border-b border-current/10 pb-1">
                        <span className={`font-mono text-[10px] font-bold ${accentText}`}>
                          {track.code}
                        </span>
                        <span className={`font-mono text-[10px] font-bold tracking-wider ${ui.textMuted}`}>
                          // {track.title}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                        {list.map((ch) => {
                          const canOpen = isChapterUnlocked(ch, entitlement);
                          const summary = getChapterProgressSummary(progress, ch.id);
                          const stepsCount = summary.stepsViewed.length;
                          const chNum = String(ch.number).padStart(2, '0');
                          const actionLabel = !canOpen
                            ? 'Unlock'
                            : summary.lessonCompleted
                              ? 'Replay Reel →'
                              : stepsCount > 0
                                ? `Resume (${stepsCount}/5) →`
                                : 'Play Reel →';

                          return (
                            <div
                              key={ch.id}
                              data-testid={`codex-card-${ch.id}`}
                              className={`flex gap-3 rounded-lg border p-2.5 transition-colors hover:border-[#E5A93C]/50 ${surfaceCard}`}
                            >
                              <CodexChapterThumbSVG
                                chapterId={ch.id}
                                className="h-[72px] w-[96px] shrink-0 rounded border border-white/15"
                              />

                              <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                                <div className="space-y-0.5">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex min-w-0 items-center gap-1.5">
                                      <span className={`shrink-0 font-mono text-[10px] font-bold ${accentText}`}>
                                        {chNum}
                                      </span>
                                      <span className={`truncate font-mono text-[9px] font-semibold uppercase tracking-wider ${ui.textMuted}`}>
                                        {ch.systemTag}
                                      </span>
                                    </div>
                                    {!canOpen ? (
                                      <LockIcon className="h-3 w-3 shrink-0 text-[#E5A93C]" />
                                    ) : ch.freePreview ? (
                                      <span className={`shrink-0 font-mono text-[9px] uppercase ${ui.textMuted}`}>
                                        Free
                                      </span>
                                    ) : null}
                                  </div>

                                  <h3 className={`truncate text-xs font-bold leading-snug ${ui.textPrimary}`}>
                                    {ch.title}
                                  </h3>
                                  <p className={`line-clamp-2 text-[10.5px] leading-snug ${ui.textSecondary}`}>
                                    {ch.hubTakeaway}
                                  </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                  {/* 5 Micro Beat Pips */}
                                  <div
                                    data-testid={`codex-lesson-badge-${ch.id}`}
                                    aria-label={`${stepsCount} of 5 beats completed`}
                                    className="flex shrink-0 items-center gap-0.5"
                                  >
                                    {[1, 2, 3, 4, 5].map((pip) => (
                                      <span
                                        key={pip}
                                        className={`inline-block h-1 w-3 rounded-[1px] ${
                                          pip <= stepsCount
                                            ? 'bg-[#E5A93C]'
                                            : isLightTheme
                                              ? 'bg-black/15'
                                              : 'bg-white/15'
                                        }`}
                                      />
                                    ))}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      data-testid={`codex-chapter-${ch.id}`}
                                      onClick={() => handleAttemptChapter(ch, 'learn')}
                                      className={`rounded px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide transition ${
                                        canOpen ? primaryCta : subBtn
                                      }`}
                                    >
                                      {actionLabel}
                                    </button>
                                    {canOpen && (
                                      <button
                                        type="button"
                                        data-testid={`codex-chapter-lab-${ch.id}`}
                                        onClick={() => handleAttemptChapter(ch, 'practice')}
                                        title="Open 2D Practice Lab"
                                        className={`rounded border px-1.5 py-1 font-mono text-[9.5px] font-semibold uppercase transition ${subBtn}`}
                                      >
                                        Lab
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeView === 'sheets' && (
            <div className="space-y-3 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={`text-xs ${ui.textSecondary}`}>
                  11 Interactive Studio Sheets paired with 3D poses and Pad verification.
                </p>
                {!unlocked && (
                  <button
                    type="button"
                    onClick={() => onOpenUnlockModal('All 11 Studio Sheets')}
                    className="rounded-lg bg-[#E5A93C] px-3 py-1 font-mono text-[10.5px] font-bold uppercase text-[#111214]"
                  >
                    Unlock All 11 Sheets
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                {CODEX_STUDIO_SHEETS.map((sheet) => {
                  const done = progress.completedSheets.includes(sheet.id);
                  return (
                    <button
                      key={sheet.id}
                      type="button"
                      data-testid={`codex-sheet-${sheet.id}`}
                      onClick={() => handleAttemptSheet(sheet, isCompact ? 'pad' : undefined)}
                      className={`flex flex-col justify-between gap-2 rounded-lg border p-3 text-left transition-colors hover:border-[#E5A93C]/50 ${surfaceCard}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold ${accentText}`}>
                            <LayersIcon className="h-3 w-3" />
                            <span>SHEET {String(sheet.number).padStart(2, '0')}</span>
                          </span>
                          {unlocked ? (
                            <span className={`font-mono text-[9.5px] font-semibold uppercase ${done ? accentText : ui.textMuted}`}>
                              {done ? '✓ Done' : 'Ready'}
                            </span>
                          ) : (
                            <LockIcon className="h-3 w-3 text-[#E5A93C]" />
                          )}
                        </div>
                        <div className={`text-xs font-bold ${ui.textPrimary}`}>
                          {sheet.title}
                        </div>
                        <p className={`text-[11px] ${ui.textSecondary}`}>
                          {sheet.subtitle}
                        </p>
                      </div>
                      <div className={`font-mono text-[9.5px] uppercase ${ui.textMuted}`}>
                        Lab: {sheet.mode} · Step {sheet.visualStep}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeView === 'atelier' && (
            <AtelierHubView
              studioTheme={studioTheme}
              isCompact={isCompact}
              progress={atelierProgress ?? FALLBACK_ATELIER_PROGRESS}
              onLaunchSession={(session, stage, mode) =>
                onLaunchAtelierSession?.(session, stage, mode)
              }
            />
          )}

          {activeView === 'gym' && (
            <div data-testid="codex-gym-pane" className="space-y-3 pb-6">
              <div className="space-y-0.5 border-b border-current/10 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`rounded border border-[#E5A93C]/40 bg-[#E5A93C]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${accentText}`}>
                    Open Access · Offline Ready
                  </span>
                  <h2 className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}>
                    3D Timed Gesture Gym
                  </h2>
                </div>
                <p className={`text-xs ${ui.textSecondary}`}>
                  Split Pad, Vellum Overlay, or 3D-Only Paper drills with Orbit &amp; X-Ray Check. Active scene restores on exit.
                </p>
              </div>

              <GestureGymSetupView
                studioTheme={studioTheme}
                initialInterval={gymInitialInterval}
                onStartSession={onStartGymSession}
              />
            </div>
          )}

          {activeView === 'studies' && (
            <div data-testid="codex-studies-pane" className="space-y-3 pb-6">
              <div className="space-y-0.5 border-b border-current/10 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`rounded border border-[#E5A93C]/40 bg-[#E5A93C]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${accentText}`}>
                    Local IndexedDB Archive
                  </span>
                  <h2 className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}>
                    My Saved Studies
                  </h2>
                </div>
                <p className={`text-xs ${ui.textSecondary}`}>
                  Review Gesture Gym &amp; Codex Draw-Over sheets, inspect Spatial Eye scores, reopen in Pad, or export offline.
                </p>
              </div>

              <StudyGalleryView
                studioTheme={studioTheme}
                snapshotBridge={snapshotBridge}
                refreshToken={studyRefreshToken}
                onReopenInPad={onReopenStudyInPad}
                onOpenStudyCard={onOpenStudyCard}
                onToast={onToast}
              />
            </div>
          )}

          {activeView === 'deck' && (
            <div className="h-[calc(100dvh-185px)] min-h-[320px]">
              <DeskDeckPanel
                studioTheme={studioTheme}
                unlocked={unlocked}
                variant="embedded"
                languageMode={languageMode}
                onChangeLanguageMode={onChangeLanguageMode}
                onOpenUnlock={onOpenUnlockModal}
                onJumpToChapter={(chapterId) => {
                  const found = CODEX_CHAPTERS.find((c) => c.id === chapterId);
                  if (found) handleAttemptChapter(found, 'learn');
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Minimal Architectural Footer */}
      <div className={`shrink-0 border-t px-4 py-1.5 font-mono text-[10px] flex flex-wrap items-center justify-between gap-2 ${ui.hairline} ${ui.textMuted}`}>
        <span className="inline-flex items-center gap-1.5">
          <BookOpenIcon className="h-3 w-3" />
          <span>THE LIVING MACHINE // INTERACTIVE ANATOMY ATELIER</span>
        </span>
        <span className="hidden sm:inline">6-LAYER Z-ANATOMY · ZERO IDLE WEBGL DRAWS</span>
      </div>
    </section>
  );
}
