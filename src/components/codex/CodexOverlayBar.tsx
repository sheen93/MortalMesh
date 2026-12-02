'use client';

import React, { useEffect, useRef, useState } from 'react';
import type {
  CodexChapterId,
  CodexChapterMode,
  CodexChapterProgress,
  CodexChapterSpec,
  CodexStudioSheetSpec,
  CodexVisualStep,
} from '@/types/codex';
import type { StudioThemeId } from '@/types/anatomy';
import { CODEX_CHAPTERS } from '@/data/livingMachine/chapters';
import { LivingPlateControls } from '@/components/codex/LivingPlateControls';

export interface CodexOverlayBarProps {
  studioTheme: StudioThemeId;
  chapter: CodexChapterSpec;
  activeSheet?: CodexStudioSheetSpec | null;
  topOffsetPx: number;
  isCompact: boolean;
  isMobilePocket: boolean;
  pocketSurface: 'studio' | 'pad';
  mode?: CodexChapterMode;
  unlocked?: boolean;
  chapterProgressById?: Partial<Record<CodexChapterId, CodexChapterProgress>>;
  activeStep: CodexVisualStep;
  scrubberValue: number;
  hasPrev: boolean;
  hasNext: boolean;
  onBarHeightChange: (heightPx: number) => void;
  onSelectStep: (step: CodexVisualStep) => void;
  onChangeScrubber: (val: number) => void;
  onChangePocketSurface: (surface: 'studio' | 'pad') => void;
  onChangeMode?: (mode: CodexChapterMode) => void;
  onSelectChapterId?: (chapterId: CodexChapterId) => void;
  onOpenDeskDeck: () => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onExitCodex: () => void;
}

export function CodexOverlayBar({
  studioTheme,
  chapter,
  activeSheet = null,
  topOffsetPx,
  isCompact,
  isMobilePocket,
  pocketSurface,
  mode = 'learn',
  unlocked = false,
  chapterProgressById,
  activeStep,
  scrubberValue,
  hasPrev,
  hasNext,
  onBarHeightChange,
  onSelectStep,
  onChangeScrubber,
  onChangePocketSurface,
  onChangeMode,
  onSelectChapterId,
  onOpenDeskDeck,
  onPrevChapter,
  onNextChapter,
  onExitCodex,
}: CodexOverlayBarProps) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const jumpMenuRef = useRef<HTMLDivElement | null>(null);
  const [chaptersMenuOpen, setChaptersMenuOpen] = useState(false);

  const isDark = studioTheme === 'dark';

  useEffect(() => {
    const el = barRef.current;
    if (!el) return undefined;
    const notify = () => {
      onBarHeightChange(Math.ceil(el.getBoundingClientRect().height));
    };
    notify();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const obs = new ResizeObserver(notify);
    obs.observe(el);
    return () => obs.disconnect();
  }, [onBarHeightChange, isCompact, mode, isMobilePocket]);

  useEffect(() => {
    if (!chaptersMenuOpen) return undefined;
    const handleOutside = (ev: MouseEvent) => {
      if (jumpMenuRef.current && !jumpMenuRef.current.contains(ev.target as Node)) {
        setChaptersMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [chaptersMenuOpen]);

  const barBg = isDark
    ? 'border-zinc-700/90 bg-zinc-900/95 text-zinc-100'
    : 'border-zinc-200/95 bg-white/95 text-zinc-900';
  const btnMuted = isDark
    ? 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
    : 'border-zinc-200 bg-zinc-100 text-zinc-800 hover:bg-zinc-200';
  const segWrap = isDark
    ? 'border-zinc-700 bg-zinc-800'
    : 'border-zinc-200 bg-zinc-100';

  const labelTitle = activeSheet
    ? `Sheet ${activeSheet.number}: ${activeSheet.title}`
    : isCompact
      ? `Ch. ${chapter.number}`
      : `Ch. ${chapter.number}: ${chapter.title}`;

  return (
    <div
      ref={barRef}
      data-testid="codex-overlay-bar"
      style={{ top: `${topOffsetPx}px` }}
      className={`fixed left-0 right-0 z-30 border-b backdrop-blur-md shadow-sm transition-colors ${barBg}`}
    >
      <div className="flex flex-col gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2">
        {/* Row 1: Chapter Header + Learn|Practice Toggle + Chapter Jump + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div
            className={`${
              isMobilePocket && mode === 'practice' && !activeSheet
                ? 'hidden sm:flex'
                : 'flex'
            } min-w-0 items-center gap-1.5`}
          >
            <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              {activeSheet ? `Sheet ${activeSheet.number}` : `Part ${chapter.part}`}
            </span>
            <span className="max-w-[140px] truncate text-xs font-bold sm:max-w-[260px] md:max-w-[340px]">
              {labelTitle}
            </span>
          </div>

          <div
            className={`flex flex-wrap items-center gap-1 ${
              isMobilePocket && mode === 'practice' && !activeSheet
                ? 'w-full justify-between sm:w-auto sm:justify-end'
                : ''
            }`}
          >
            {/* Universal Learn (5 Steps) | Practice Lab Segmented Control */}
            {!activeSheet && onChangeMode && (
              <div
                className={`inline-flex items-center rounded-lg border p-0.5 ${segWrap}`}
                role="group"
                aria-label="Codex chapter study mode"
              >
                <button
                  type="button"
                  data-testid="codex-mode-learn"
                  onClick={() => onChangeMode('learn')}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition sm:text-[11px] ${
                    mode === 'learn'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : isDark
                        ? 'text-zinc-300 hover:text-white'
                        : 'text-zinc-700 hover:text-zinc-950'
                  }`}
                >
                  {isCompact ? 'Learn' : 'Learn (5 Steps)'}
                </button>
                <button
                  type="button"
                  data-testid="codex-mode-practice"
                  onClick={() => onChangeMode('practice')}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition sm:text-[11px] ${
                    mode === 'practice'
                      ? 'bg-zinc-900 text-white shadow-sm dark:bg-sky-500'
                      : isDark
                        ? 'text-zinc-300 hover:text-white'
                        : 'text-zinc-700 hover:text-zinc-950'
                  }`}
                >
                  {isCompact ? 'Lab' : 'Practice Lab'}
                </button>
              </div>
            )}

            {/* Mobile Pocket 3D <-> Pad surface switcher during Practice Lab / Studio Sheet */}
            {isMobilePocket && (mode === 'practice' || Boolean(activeSheet)) && (
              <div className={`inline-flex items-center rounded-lg border p-0.5 ${segWrap}`}>
                <button
                  type="button"
                  data-testid="codex-pocket-surface-3d"
                  onClick={() => onChangePocketSurface('studio')}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                    pocketSurface === 'studio'
                      ? 'bg-blue-600 text-white'
                      : isDark
                        ? 'text-zinc-300'
                        : 'text-zinc-700'
                  }`}
                >
                  3D
                </button>
                <button
                  type="button"
                  data-testid="codex-pocket-surface-pad"
                  onClick={() => onChangePocketSurface('pad')}
                  className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                    pocketSurface === 'pad'
                      ? 'bg-blue-600 text-white'
                      : isDark
                        ? 'text-zinc-300'
                        : 'text-zinc-700'
                  }`}
                >
                  Pad
                </button>
              </div>
            )}

            {/* Chapters Quick-Jump Dropdown */}
            {onSelectChapterId && (
              <div ref={jumpMenuRef} className="relative">
                <button
                  type="button"
                  data-testid="codex-chapters-jump-btn"
                  aria-expanded={chaptersMenuOpen}
                  onClick={() => setChaptersMenuOpen((prev) => !prev)}
                  className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition sm:text-[11px] ${btnMuted}`}
                >
                  {isCompact ? `Ch.${chapter.number} ▾` : 'Chapters ▾'}
                </button>
                {chaptersMenuOpen && (
                  <div
                    data-testid="codex-chapters-jump-menu"
                    className={`absolute right-0 top-full z-50 mt-1.5 max-h-[65dvh] w-72 overflow-y-auto rounded-xl border p-1.5 shadow-2xl ${
                      isDark
                        ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                        : 'border-zinc-200 bg-white text-zinc-900'
                    }`}
                  >
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider opacity-60">
                      All 15 Chapters · Codex
                    </div>
                    {CODEX_CHAPTERS.map((ch) => {
                      const isLocked = !ch.freePreview && !unlocked;
                      const isCurrent = ch.id === chapter.id && !activeSheet;
                      const prog = chapterProgressById?.[ch.id];
                      const stepsCount = prog?.lessonStepsViewed?.length ?? 0;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          data-testid={`codex-jump-item-${ch.id}`}
                          onClick={() => {
                            setChaptersMenuOpen(false);
                            onSelectChapterId(ch.id);
                          }}
                          className={`mt-0.5 flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                            isCurrent
                              ? 'bg-amber-500/15 font-bold text-amber-600 dark:text-amber-300'
                              : isDark
                                ? 'hover:bg-zinc-800'
                                : 'hover:bg-zinc-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-semibold">
                              {ch.number}. {ch.title}
                            </div>
                            <div className="text-[10px] opacity-70">
                              Part {ch.part} ·{' '}
                              {stepsCount > 0 ? `Lesson ${stepsCount}/5` : 'Not started'}
                              {prog?.labCompleted ? ' · Lab ✓' : ''}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                              isLocked
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                : ch.freePreview
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {isLocked ? 'Locked' : ch.freePreview ? 'Free' : 'Open'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              data-testid="codex-open-desk-btn"
              onClick={onOpenDeskDeck}
              className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition sm:text-[11px] ${btnMuted}`}
            >
              Deck
            </button>

            <button
              type="button"
              data-testid="codex-prev-chapter-btn"
              disabled={!hasPrev}
              onClick={onPrevChapter}
              title="Previous chapter"
              className={`rounded-lg border px-1.5 py-1 text-[10.5px] font-semibold transition disabled:opacity-35 sm:px-2 sm:text-[11px] ${btnMuted}`}
            >
              ‹
            </button>
            <button
              type="button"
              data-testid="codex-next-chapter-btn"
              disabled={!hasNext}
              onClick={onNextChapter}
              title="Next chapter"
              className={`rounded-lg border px-1.5 py-1 text-[10.5px] font-semibold transition disabled:opacity-35 sm:px-2 sm:text-[11px] ${btnMuted}`}
            >
              ›
            </button>

            <button
              type="button"
              data-testid="codex-exit-btn"
              onClick={onExitCodex}
              className={`rounded-lg border px-2 py-1 text-[10.5px] font-bold transition sm:text-[11px] ${
                isDark
                  ? 'border-zinc-600 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  : 'border-zinc-300 bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              Hub
            </button>
          </div>
        </div>

        {/* Row 2: Live 4-Step Plate Controls + Biomechanical Scrubber */}
        <LivingPlateControls
          studioTheme={studioTheme}
          activeStep={activeStep}
          scrubber={chapter.scrubber}
          scrubberValue={scrubberValue}
          isCompact={isCompact}
          onSelectStep={onSelectStep}
          onChangeScrubber={onChangeScrubber}
        />
      </div>
    </div>
  );
}
