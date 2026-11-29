'use client';

import { useEffect, useRef, useState } from 'react';
import { LivingPlateControls } from '@/components/codex/LivingPlateControls';
import { BookOpenIcon, XIcon } from '@/components/StudioPrimitives';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  CodexChapterSpec,
  CodexStudioSheetSpec,
  CodexVisualStep,
} from '@/types/codex';

export interface CodexOverlayBarProps {
  studioTheme: StudioThemeId;
  chapter: CodexChapterSpec;
  activeSheet?: CodexStudioSheetSpec | null;
  topOffsetPx: number;
  isCompact: boolean;
  isMobilePocket: boolean;
  pocketSurface: 'studio' | 'pad';
  activeStep: CodexVisualStep;
  scrubberValue: number;
  hasPrev: boolean;
  hasNext: boolean;
  onBarHeightChange: (heightPx: number) => void;
  onSelectStep: (step: CodexVisualStep) => void;
  onChangeScrubber: (val: number) => void;
  onChangePocketSurface: (surface: 'studio' | 'pad') => void;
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
  activeStep,
  scrubberValue,
  hasPrev,
  hasNext,
  onBarHeightChange,
  onSelectStep,
  onChangeScrubber,
  onChangePocketSurface,
  onOpenDeskDeck,
  onPrevChapter,
  onNextChapter,
  onExitCodex,
}: CodexOverlayBarProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const barRef = useRef<HTMLDivElement>(null);
  const [showPalpation, setShowPalpation] = useState(false);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const notify = () => {
      onBarHeightChange(Math.ceil(el.getBoundingClientRect().height));
    };
    notify();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(notify);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [onBarHeightChange, showPalpation, isCompact, isMobilePocket, activeSheet?.id, chapter.id]);

  return (
    <div
      ref={barRef}
      data-testid="codex-overlay-bar"
      style={{ top: `${topOffsetPx}px` }}
      className={`fixed left-0 right-0 z-[55] border-b backdrop-blur-xl transition-colors ${ui.header}`}
    >
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 sm:px-3">
        {/* Left: Active Chapter/Sheet Identity + Pocket Surface Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <span className="shrink-0 rounded-md bg-blue-600/15 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-600">
            {activeSheet ? `SHEET ${activeSheet.number}` : `CH ${chapter.number}`}
          </span>
          <span
            className={`truncate max-w-[130px] md:max-w-[120px] xl:max-w-[210px] text-xs font-bold ${ui.textPrimary}`}
            title={activeSheet ? activeSheet.title : chapter.title}
          >
            {activeSheet ? activeSheet.title : chapter.title}
          </span>

          {isMobilePocket && (
            <div className={`inline-flex rounded-xl p-0.5 ${ui.segmentedTrack}`}>
              <button
                type="button"
                data-testid="codex-pocket-surface-3d"
                onClick={() => onChangePocketSurface('studio')}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  pocketSurface === 'studio' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Inspect 3D
              </button>
              <button
                type="button"
                data-testid="codex-pocket-surface-pad"
                onClick={() => onChangePocketSurface('pad')}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  pocketSurface === 'pad' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Draw Pad
              </button>
            </div>
          )}
        </div>

        {/* Center: 4-Step Plate Stepper + 1-Axis Biomechanical Scrubber */}
        <LivingPlateControls
          studioTheme={studioTheme}
          activeStep={activeStep}
          scrubber={chapter.scrubber}
          scrubberValue={scrubberValue}
          isCompact={isCompact}
          onSelectStep={onSelectStep}
          onChangeScrubber={onChangeScrubber}
        />

        {/* Right: 30s Palpation, Desk Deck Peek, Chapter Nav & Exit */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowPalpation((prev) => !prev)}
            aria-expanded={showPalpation}
            className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${
              showPalpation ? ui.pillButtonActive : ui.pillButton
            }`}
          >
            30s Feel
          </button>
          <button
            type="button"
            data-testid="codex-open-desk-btn"
            onClick={onOpenDeskDeck}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${ui.pillButton}`}
          >
            <BookOpenIcon className="h-3 w-3 shrink-0" />
            <span>Deck</span>
          </button>
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrevChapter}
            aria-label="Previous Codex chapter"
            className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold ${
              hasPrev ? ui.pillButton : ui.pillButtonDisabled
            }`}
          >
            Prev
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNextChapter}
            aria-label="Next Codex chapter"
            className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold ${
              hasNext ? ui.pillButton : ui.pillButtonDisabled
            }`}
          >
            Next
          </button>
          <button
            type="button"
            data-testid="codex-exit-btn"
            onClick={onExitCodex}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold ${ui.pillButton}`}
          >
            <XIcon className="h-3 w-3" />
            <span className="hidden sm:inline">Hub</span>
          </button>
        </div>
      </div>

      {showPalpation && (
        <div className={`border-t px-3 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${ui.hairline} ${ui.textSecondary}`}>
          <span>
            <strong className={ui.textPrimary}>30s Palpation:</strong> {chapter.palpation30s}
          </span>
          <span className={`text-[10.5px] ${ui.textMuted}`}>{chapter.scrubber.liveNote}</span>
        </div>
      )}
    </div>
  );
}
