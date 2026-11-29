'use client';

import { useMemo, useState } from 'react';
import { DeskDeckPanel } from '@/components/codex/DeskDeckPanel';
import {
  BookOpenIcon,
  LayersIcon,
  LockIcon,
  SparklesIcon,
} from '@/components/StudioPrimitives';
import {
  CODEX_CHAPTERS,
  CODEX_STUDIO_SHEETS,
} from '@/data/livingMachine/chapters';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  CodexChapterId,
  CodexChapterSpec,
  CodexEntitlementRecord,
  CodexPartId,
  CodexProgressState,
  CodexStudioSheetSpec,
} from '@/types/codex';
import { isChapterUnlocked } from '@/utils/codexEntitlement';
import { getTodaysRecallDrill } from '@/utils/codexProgress';

export interface CodexWorkspaceProps {
  studioTheme: StudioThemeId;
  isCompact: boolean;
  topOffsetPx?: number;
  entitlement: CodexEntitlementRecord | null;
  progress: CodexProgressState;
  onLaunchChapter: (
    chapter: CodexChapterSpec,
    pocketSurface?: 'studio' | 'pad'
  ) => void;
  onLaunchSheet: (
    sheet: CodexStudioSheetSpec,
    pocketSurface?: 'studio' | 'pad'
  ) => void;
  onOpenUnlockModal: (targetTitle?: string) => void;
  onCloseToStudio: () => void;
}

type CodexHubTab = 'chapters' | 'sheets' | 'deck';

const PART_ORDER: ReadonlyArray<{ id: CodexPartId; label: string }> = [
  { id: 'I', label: 'Part I · Spatial Blueprint (Free Preview)' },
  { id: 'II', label: 'Part II · Axial Engine' },
  { id: 'III', label: 'Part III · Upper Limb Mechanics' },
  { id: 'IV', label: 'Part IV · Locomotion & Synthesis' },
];

export function CodexWorkspace({
  studioTheme,
  isCompact,
  topOffsetPx = 58,
  entitlement,
  progress,
  onLaunchChapter,
  onLaunchSheet,
  onOpenUnlockModal,
  onCloseToStudio,
}: CodexWorkspaceProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const [activeTab, setActiveTab] = useState<CodexHubTab>('chapters');
  const [selectedPocketChapterId, setSelectedPocketChapterId] =
    useState<CodexChapterId>('ch-01');

  const unlocked = Boolean(entitlement?.unlocked);
  const todaysRecall = useMemo(
    () => getTodaysRecallDrill(progress, CODEX_CHAPTERS, unlocked),
    [progress, unlocked]
  );

  const selectedPocketChapter = useMemo(
    () =>
      CODEX_CHAPTERS.find((c) => c.id === selectedPocketChapterId) ??
      CODEX_CHAPTERS[0],
    [selectedPocketChapterId]
  );

  const handleAttemptChapter = (
    chapter: CodexChapterSpec,
    pocketSurface?: 'studio' | 'pad'
  ) => {
    if (!isChapterUnlocked(chapter, entitlement)) {
      onOpenUnlockModal(`Ch. ${chapter.number} · ${chapter.title}`);
      return;
    }
    if (isCompact && !pocketSurface) {
      setSelectedPocketChapterId(chapter.id);
      return;
    }
    onLaunchChapter(chapter, pocketSurface);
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

  return (
    <section
      data-testid="codex-workspace"
      style={{ top: `${topOffsetPx}px` }}
      className={`fixed inset-x-0 bottom-0 z-30 flex flex-col overflow-hidden border-t backdrop-blur-2xl ${ui.panel}`}
    >
      {/* Top Course Banner & Tab Switcher */}
      <div className={`border-b px-4 py-3 sm:px-6 ${ui.hairline}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-blue-600/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-blue-600">
                Codex · Edition 2
              </span>
              <h1 className={`text-base sm:text-lg font-bold ${ui.textPrimary}`}>
                The Living Machine — 15-Chapter Anatomy Course
              </h1>
            </div>
            <p className={`text-xs ${ui.textSecondary}`}>
              {unlocked
                ? `Unlocked (${progress.completedChapters.length}/15 Chapters · ${progress.completedSheets.length}/11 Sheets · ${progress.savedStudies.length} Saved Studies)`
                : 'Chapters 1–3 Free Preview · Unlock Ch. 4–15, 11 Studio Sheets & Full Desk Deck'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={`inline-flex rounded-xl p-0.5 ${ui.segmentedTrack}`}>
              <button
                type="button"
                data-testid="codex-tab-chapters"
                onClick={() => setActiveTab('chapters')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeTab === 'chapters' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Chapters (15)
              </button>
              <button
                type="button"
                data-testid="codex-tab-sheets"
                onClick={() => setActiveTab('sheets')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeTab === 'sheets' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Studio Sheets (11)
              </button>
              <button
                type="button"
                data-testid="codex-tab-deck"
                onClick={() => setActiveTab('deck')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeTab === 'deck' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Desk Deck
              </button>
            </div>

            {!unlocked ? (
              <button
                type="button"
                data-testid="codex-header-unlock-btn"
                onClick={() => onOpenUnlockModal('Full 15-Chapter Living Machine Codex')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 transition-colors"
              >
                <LockIcon className="h-3.5 w-3.5" />
                <span>Unlock Full ($29)</span>
              </button>
            ) : (
              <span
                data-testid="codex-unlocked-badge"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-500"
              >
                <SparklesIcon className="h-3.5 w-3.5" />
                <span>Full Codex Unlocked (Offline Ready)</span>
              </span>
            )}

            <button
              type="button"
              onClick={onCloseToStudio}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold ${ui.pillButton}`}
            >
              Back to Studio
            </button>
          </div>
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 min-h-0">
        <div className="mx-auto max-w-6xl space-y-5 h-full">
          {activeTab === 'chapters' && (
            <>
              {/* Today's Spaced Recall Hero */}
              <div
                data-testid="codex-todays-recall-card"
                className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${ui.card}`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        todaysRecall.isDue
                          ? 'bg-amber-500/20 text-amber-500'
                          : 'bg-blue-500/15 text-blue-500'
                      }`}
                    >
                      Today&apos;s Recall · 1d -&gt; 4d -&gt; 14d
                    </span>
                    <span className={`text-xs ${ui.textMuted}`}>{todaysRecall.reason}</span>
                  </div>
                  <h2 className={`text-sm sm:text-base font-bold ${ui.textPrimary}`}>
                    Ch. {todaysRecall.chapter.number}: {todaysRecall.chapter.title}
                  </h2>
                  <p className={`text-xs ${ui.textSecondary}`}>
                    {todaysRecall.chapter.hookOneLiner}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="codex-launch-todays-recall"
                  onClick={() => onLaunchChapter(todaysRecall.chapter, isCompact ? 'studio' : undefined)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${ui.pillButtonActive}`}
                >
                  {isCompact ? 'Launch Pocket Lab' : 'Launch 50/50 Studio + Pad'}
                </button>
              </div>

              {/* Phone (< 768px) Pocket Micro-Brief Card */}
              {isCompact && (
                <div
                  data-testid="codex-pocket-micro-brief"
                  className={`rounded-2xl border p-4 space-y-3 ${ui.card}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-500">
                      Pocket Micro-Brief · Ch. {selectedPocketChapter.number}
                    </span>
                    <span className={`font-mono text-[10px] ${ui.textMuted}`}>
                      {selectedPocketChapter.durationMin} min
                    </span>
                  </div>
                  <h3 className={`text-sm font-bold ${ui.textPrimary}`}>
                    {selectedPocketChapter.title}
                  </h3>
                  <p className={`text-xs ${ui.textSecondary}`}>
                    {selectedPocketChapter.pocketMicroBrief}
                  </p>
                  <div className={`rounded-xl border p-2.5 text-[11px] ${ui.panel} ${ui.textSecondary}`}>
                    <strong>30s Palpation:</strong> {selectedPocketChapter.palpation30s}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="codex-pocket-inspect-btn"
                      onClick={() => handleAttemptChapter(selectedPocketChapter, 'studio')}
                      className={`rounded-xl px-3 py-2 text-xs font-bold ${ui.pillButtonActive}`}
                    >
                      1. Inspect 3D Plate
                    </button>
                    <button
                      type="button"
                      data-testid="codex-pocket-draw-btn"
                      onClick={() => handleAttemptChapter(selectedPocketChapter, 'pad')}
                      className={`rounded-xl px-3 py-2 text-xs font-bold ${ui.pillButton}`}
                    >
                      2. Draw on Pad
                    </button>
                  </div>
                </div>
              )}

              {/* 15 Chapters organized by Parts I..IV */}
              <div className="space-y-5 pb-6">
                {PART_ORDER.map((part) => {
                  const list = CODEX_CHAPTERS.filter((c) => c.part === part.id);
                  return (
                    <div key={part.id} className="space-y-2.5">
                      <h3 className={`text-xs font-bold uppercase tracking-wider ${ui.textMuted}`}>
                        {part.label}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {list.map((ch) => {
                          const canOpen = isChapterUnlocked(ch, entitlement);
                          const recallRec = progress.recallByChapter[ch.id];
                          const isDone = progress.completedChapters.includes(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              data-testid={`codex-chapter-${ch.id}`}
                              onClick={() => handleAttemptChapter(ch)}
                              className={`text-left rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-2.5 ${ui.card} hover:border-blue-500/50`}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="rounded-md bg-blue-600/15 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-600">
                                    CH {String(ch.number).padStart(2, '0')}
                                  </span>
                                  {ch.freePreview ? (
                                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                                      Free Preview
                                    </span>
                                  ) : canOpen ? (
                                    <span className="rounded-md bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-500">
                                      Unlocked
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                                      <LockIcon className="h-2.5 w-2.5" />
                                      <span>Paid</span>
                                    </span>
                                  )}
                                </div>
                                <div className={`text-sm font-bold ${ui.textPrimary}`}>
                                  {ch.title}
                                </div>
                                <p className={`text-[11px] leading-relaxed ${ui.textSecondary}`}>
                                  {ch.hookOneLiner}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-1 pt-1 text-[10px]">
                                <span className={`font-mono ${ui.textMuted}`}>
                                  {ch.scrubber.label} · {ch.labTemplate}
                                </span>
                                {isDone && (
                                  <span className="font-semibold text-emerald-500">
                                    ✓ {recallRec?.bestAccuracy ? `${recallRec.bestAccuracy}%` : 'Done'}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'sheets' && (
            <div className="space-y-3 pb-6">
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs ${ui.textSecondary}`}>
                  11 Interactive Edition 2 Practice Sheets bound directly to live 3D poses & Pad labs.
                </p>
                {!unlocked && (
                  <button
                    type="button"
                    onClick={() => onOpenUnlockModal('All 11 Studio Sheets')}
                    className="rounded-xl bg-amber-500 px-3 py-1 text-xs font-bold text-slate-950"
                  >
                    Unlock All 11 Sheets
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {CODEX_STUDIO_SHEETS.map((sheet) => {
                  const done = progress.completedSheets.includes(sheet.id);
                  return (
                    <button
                      key={sheet.id}
                      type="button"
                      data-testid={`codex-sheet-${sheet.id}`}
                      onClick={() => handleAttemptSheet(sheet, isCompact ? 'pad' : undefined)}
                      className={`text-left rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${ui.card} hover:border-blue-500/50`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-blue-500">
                            <LayersIcon className="h-3 w-3" />
                            <span>SHEET {String(sheet.number).padStart(2, '0')}</span>
                          </span>
                          {unlocked ? (
                            done ? (
                              <span className="text-[10px] font-semibold text-emerald-500">
                                ✓ Completed
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-blue-500">
                                Ready
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-500">
                              <LockIcon className="h-2.5 w-2.5" />
                              <span>Pro</span>
                            </span>
                          )}
                        </div>
                        <div className={`text-sm font-bold ${ui.textPrimary}`}>
                          {sheet.title}
                        </div>
                        <p className={`text-[11px] ${ui.textSecondary}`}>
                          {sheet.subtitle}
                        </p>
                      </div>
                      <div className={`font-mono text-[10px] ${ui.textMuted}`}>
                        Lab: {sheet.mode} · Step {sheet.visualStep}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'deck' && (
            <div className="h-[calc(100vh-195px)] min-h-[380px]">
              <DeskDeckPanel
                studioTheme={studioTheme}
                unlocked={unlocked}
                variant="embedded"
                onOpenUnlock={onOpenUnlockModal}
                onJumpToChapter={(chapterId) => {
                  const found = CODEX_CHAPTERS.find((c) => c.id === chapterId);
                  if (found) handleAttemptChapter(found, isCompact ? 'studio' : undefined);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Summary Footnote */}
      <div className={`border-t px-4 py-2 text-[10.5px] flex flex-wrap items-center justify-between gap-2 ${ui.hairline} ${ui.textMuted}`}>
        <span className="inline-flex items-center gap-1.5">
          <BookOpenIcon className="h-3 w-3" />
          <span>The Living Machine · Edition 2 Interactive Reference</span>
        </span>
        <span>Zero external PDF downloads · Procedural 3D & Pad Labs</span>
      </div>
    </section>
  );
}
