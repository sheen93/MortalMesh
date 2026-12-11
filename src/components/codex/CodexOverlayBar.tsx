'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpenIcon,
  ChevronDownIcon,
  LockIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import { CODEX_CHAPTERS } from '@/data/livingMachine/chapters';
import type { StudioThemeId } from '@/types/anatomy';
import {
  CODEX_BEATS,
  type CodexChapterId,
  type CodexChapterMode,
  type CodexChapterProgress,
  type CodexChapterSpec,
  type CodexLanguageMode,
  type CodexLessonStepId,
  type CodexStudioSheetSpec,
} from '@/types/codex';

export interface CodexOverlayBarProps {
  studioTheme: StudioThemeId;
  chapter: CodexChapterSpec;
  activeSheet?: CodexStudioSheetSpec | null;
  topOffsetPx: number;
  isCompact: boolean;
  isMobilePocket: boolean;
  pocketSurface: 'studio' | 'pad';
  mode?: CodexChapterMode;
  lessonStep?: CodexLessonStepId;
  viewedLessonSteps?: readonly CodexLessonStepId[];
  languageMode?: CodexLanguageMode;
  audioMuted?: boolean;
  unlocked?: boolean;
  chapterProgressById?: Partial<Record<CodexChapterId, CodexChapterProgress>>;
  onBarHeightChange: (heightPx: number) => void;
  onSelectLessonStep?: (stepId: CodexLessonStepId) => void;
  onChangePocketSurface: (surface: 'studio' | 'pad') => void;
  onChangeMode?: (mode: CodexChapterMode) => void;
  onChangeLanguageMode?: (mode: CodexLanguageMode) => void;
  onToggleAudioMuted?: () => void;
  onSelectChapterId?: (chapterId: CodexChapterId) => void;
  onOpenDeskDeck: () => void;
  onExitCodex: () => void;
}

export function CodexOverlayBar({
  studioTheme,
  chapter,
  activeSheet = null,
  topOffsetPx,
  isMobilePocket,
  pocketSurface,
  mode = 'learn',
  lessonStep = 'concept',
  viewedLessonSteps = [],
  languageMode = 'plain',
  audioMuted = false,
  unlocked = false,
  chapterProgressById,
  onBarHeightChange,
  onSelectLessonStep,
  onChangePocketSurface,
  onChangeMode,
  onChangeLanguageMode,
  onToggleAudioMuted,
  onSelectChapterId,
  onOpenDeskDeck,
  onExitCodex,
}: CodexOverlayBarProps) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const jumpMenuRef = useRef<HTMLDivElement | null>(null);
  const [chaptersMenuOpen, setChaptersMenuOpen] = useState(false);

  const isLightTheme = studioTheme === 'light';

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
  }, [onBarHeightChange, mode, isMobilePocket]);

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

  const barSurface = isLightTheme
    ? 'border-b border-black/15 bg-[#F4F4F2]/95 text-[#18181B]'
    : 'border-b border-white/15 bg-[#111214]/95 text-[#F2EAD8]';
  const ctrlBtn = isLightTheme
    ? 'border-black/15 bg-black/[0.04] text-[#18181B] hover:bg-black/[0.09]'
    : 'border-white/15 bg-white/[0.05] text-[#F2EAD8] hover:bg-white/[0.11]';
  const menuPanel = isLightTheme
    ? 'border-black/15 bg-[#F4F4F2] text-[#18181B]'
    : 'border-white/15 bg-[#14161A] text-[#F2EAD8]';
  const accentText = isLightTheme ? 'text-[#B45309]' : 'text-[#E5A93C]';
  const chCode = String(chapter.number).padStart(2, '0');

  return (
    <header
      ref={barRef}
      data-testid="codex-overlay-bar"
      style={{ top: `${topOffsetPx}px` }}
      className={`fixed inset-x-0 z-[55] h-10 backdrop-blur-md transition-colors ${barSurface}`}
    >
      <div className="flex h-full w-full items-center justify-between gap-1 px-1.5 sm:gap-2 sm:px-3">
        {/* Left: Hub + Chapter Number & Quick Switcher */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-testid="codex-exit-btn"
            onClick={onExitCodex}
            className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded border px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:px-2 ${ctrlBtn}`}
          >
            Hub
          </button>

          <div ref={jumpMenuRef} className="relative flex shrink-0 items-center">
            <button
              type="button"
              data-testid="codex-chapters-jump-btn"
              aria-expanded={chaptersMenuOpen}
              onClick={() => setChaptersMenuOpen((prev) => !prev)}
              className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border px-1.5 transition sm:px-2 ${ctrlBtn}`}
            >
              <span className={`font-mono text-[10px] sm:text-[10.5px] font-bold tracking-tight ${accentText}`}>
                {activeSheet ? (
                  `SH ${String(activeSheet.number).padStart(2, '0')}`
                ) : (
                  <>
                    <span className="hidden min-[420px]:inline">CH </span>
                    {chCode}/15
                  </>
                )}
              </span>
              {!activeSheet && (
                <span className="hidden max-w-[180px] truncate text-[11px] font-medium xl:inline">
                  {chapter.title}
                </span>
              )}
              <ChevronDownIcon className="h-3 w-3 opacity-70" />
            </button>

            {chaptersMenuOpen && (
              <div
                data-testid="codex-chapters-jump-menu"
                className={`absolute left-0 top-full z-[65] mt-1.5 max-h-[70dvh] w-[min(320px,calc(100vw-16px))] overflow-y-auto rounded-lg border p-1.5 shadow-2xl ${menuPanel}`}
              >
                <div className="flex items-center justify-between border-b border-current/10 px-2 pb-1.5 pt-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-65">
                    Codex Chapters · 01–15
                  </span>
                  <div className="flex items-center gap-1">
                    {onChangeLanguageMode && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLanguageMode(languageMode === 'pro' ? 'plain' : 'pro')
                        }
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${ctrlBtn}`}
                      >
                        {languageMode === 'pro' ? 'Pro' : 'Plain'}
                      </button>
                    )}
                    {onToggleAudioMuted && (
                      <button
                        type="button"
                        data-testid="codex-audio-mute-btn"
                        onClick={onToggleAudioMuted}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${ctrlBtn}`}
                      >
                        {audioMuted ? 'Muted' : 'Audio'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-1 space-y-0.5">
                  {CODEX_CHAPTERS.map((ch) => {
                    const isLocked = !ch.freePreview && !unlocked;
                    const isCurrent = ch.id === chapter.id && !activeSheet;
                    const prog = chapterProgressById?.[ch.id];
                    const viewedCount = prog?.lessonStepsViewed?.length ?? 0;
                    const num = String(ch.number).padStart(2, '0');
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        data-testid={`codex-jump-item-${ch.id}`}
                        onClick={() => {
                          setChaptersMenuOpen(false);
                          onSelectChapterId?.(ch.id);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left transition ${
                          isCurrent
                            ? isLightTheme
                              ? 'bg-[#18181B] text-[#F4F4F2]'
                              : 'bg-[#E5A93C]/20 text-[#F2EAD8]'
                            : isLightTheme
                              ? 'hover:bg-black/[0.06]'
                              : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span
                            className={`shrink-0 font-mono text-[10px] font-bold ${
                              isCurrent && isLightTheme ? 'text-[#E5A93C]' : accentText
                            }`}
                          >
                            {num}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[11px] font-semibold leading-tight">
                              {ch.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] opacity-70">
                              <span>{ch.systemTag}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((pipIdx) => (
                                  <span
                                    key={pipIdx}
                                    className={`inline-block h-1 w-2.5 rounded-[1px] ${
                                      pipIdx <= viewedCount
                                        ? 'bg-[#E5A93C]'
                                        : 'bg-current opacity-20'
                                    }`}
                                  />
                                ))}
                              </span>
                            </div>
                          </div>
                        </div>
                        {isLocked ? (
                          <LockIcon className="h-3 w-3 shrink-0 text-[#E5A93C]" />
                        ) : (
                          <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider opacity-60">
                            {ch.freePreview ? 'Free' : 'Open'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: 5 Tactile Beat Pips (Learn) or Lab Surface Controls (Practice) */}
        {mode === 'learn' && !activeSheet ? (
          <nav
            aria-label="5-Beat Spatial Reel"
            className="flex min-w-0 items-center justify-center gap-1"
          >
            {CODEX_BEATS.map((b) => {
              const isActive = lessonStep === b.stepId;
              const isViewed = viewedLessonSteps.includes(b.stepId);
              const num = String(b.index).padStart(2, '0');
              return (
                <button
                  key={b.beat}
                  type="button"
                  data-testid={`codex-beat-pip-${b.index}`}
                  data-step-id={b.stepId}
                  title={`${num} ${b.title}`}
                  onClick={() => onSelectLessonStep?.(b.stepId)}
                  className={`inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded border px-1.5 font-mono text-[10px] font-semibold transition sm:px-2 ${
                    isActive
                      ? isLightTheme
                        ? 'border-[#B45309] bg-[#18181B] text-[#F4F4F2]'
                        : 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#F2EAD8]'
                      : isViewed
                        ? isLightTheme
                          ? 'border-black/20 bg-black/[0.04] text-[#18181B]'
                          : 'border-white/20 bg-white/[0.04] text-[#F2EAD8]'
                        : isLightTheme
                          ? 'border-black/10 text-[#18181B]/65 hover:bg-black/[0.04]'
                          : 'border-white/10 text-[#F2EAD8]/65 hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className={
                      isActive
                        ? 'text-[#E5A93C]'
                        : isViewed
                          ? accentText
                          : 'opacity-75'
                    }
                  >
                    <span className="hidden min-[420px]:inline">0</span>
                    {b.index}
                  </span>
                  <span className="hidden md:inline">{b.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="flex min-w-0 items-center justify-center gap-1">
            {isMobilePocket && (
              <div
                className={`inline-flex items-center rounded border p-0.5 ${
                  isLightTheme ? 'border-black/15 bg-black/[0.03]' : 'border-white/15 bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  data-testid="codex-pocket-surface-3d"
                  onClick={() => onChangePocketSurface('studio')}
                  className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                    pocketSurface === 'studio'
                      ? 'bg-[#E5A93C] text-[#111214]'
                      : 'opacity-70'
                  }`}
                >
                  3D
                </button>
                <button
                  type="button"
                  data-testid="codex-pocket-surface-pad"
                  onClick={() => onChangePocketSurface('pad')}
                  className={`rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                    pocketSurface === 'pad'
                      ? 'bg-[#E5A93C] text-[#111214]'
                      : 'opacity-70'
                  }`}
                >
                  Pad
                </button>
              </div>
            )}
            {!activeSheet && onChangeMode && (
              <button
                type="button"
                data-testid="codex-mode-learn"
                onClick={() => onChangeMode('learn')}
                className={`inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded border px-2 font-mono text-[10px] font-bold uppercase tracking-wider transition ${ctrlBtn}`}
              >
                ← Reel
              </button>
            )}
          </div>
        )}

        {/* Right: Plain/Pro + Desk Deck + Lab + Close */}
        <div className="flex shrink-0 items-center gap-1">
          {onChangeLanguageMode && (
            <button
              type="button"
              data-testid={languageMode === 'pro' ? 'codex-lang-plain' : 'codex-lang-pro'}
              onClick={() =>
                onChangeLanguageMode(languageMode === 'pro' ? 'plain' : 'pro')
              }
              title="Toggle Plain vs Anatomical Pro Terms"
              className={`hidden h-7 shrink-0 items-center whitespace-nowrap rounded border px-2 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:inline-flex ${ctrlBtn}`}
            >
              {languageMode === 'pro' ? 'Pro' : 'Plain'}
            </button>
          )}

          <button
            type="button"
            data-testid="codex-open-desk-btn"
            aria-label="Open Desk Deck"
            title="Desk Deck"
            onClick={onOpenDeskDeck}
            className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded border px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:px-2 ${ctrlBtn}`}
          >
            <BookOpenIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Deck</span>
          </button>

          {!activeSheet && onChangeMode && mode === 'learn' && (
            <button
              type="button"
              data-testid="codex-mode-practice"
              onClick={() => onChangeMode('practice')}
              className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded border px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition sm:px-2 ${ctrlBtn}`}
            >
              Lab
            </button>
          )}

          <button
            type="button"
            data-testid="codex-close-btn"
            aria-label="Exit Codex Session"
            title="Exit back to Hub"
            onClick={onExitCodex}
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border transition ${ctrlBtn}`}
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
