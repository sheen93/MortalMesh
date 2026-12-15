'use client';

import { useEffect, useRef } from 'react';
import {
  ATELIER_PAPER_ORDER,
  ATELIER_PAPER_PALETTES,
} from '@/lib/atelier/atelierPaperShaders';
import {
  ATELIER_STAGE_DISCIPLINE_LABELS,
  ATELIER_STAGE_META,
  ATELIER_STAGE_NUMBERS,
  type AtelierActiveSessionState,
  type AtelierExaggerationStyle,
  type AtelierMode,
  type AtelierPaperThemeId,
  type AtelierSessionSpec,
  type AtelierStageNumber,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';

export interface AtelierSessionPlayerProps {
  session: AtelierSessionSpec;
  state: AtelierActiveSessionState;
  completedStages: readonly AtelierStageNumber[];
  studioTheme?: StudioThemeId;
  isCompact: boolean;
  showGuideInDraw: boolean;
  onSelectStage: (stage: AtelierStageNumber) => void;
  onSelectMode: (mode: AtelierMode) => void;
  onSelectPaperTheme: (theme: AtelierPaperThemeId) => void;
  onChangeScrubber: (progress: number) => void;
  onTogglePlayPen: () => void;
  onCyclePenSpeed: () => void;
  onToggleGhostPrev: () => void;
  onToggleFemaleComparison: () => void;
  onChangeStage6Blend: (pct: number) => void;
  onToggleStage6SideBySide: () => void;
  onSelectExaggerationStyle: (style: AtelierExaggerationStyle) => void;
  onToggleGuideInDraw: () => void;
  onTriggerPadXRay: () => void;
  onTriggerScoreEye: () => void;
  onSaveSheet: () => void;
  onExportShareCard: () => void;
  onFlipPages?: () => void;
  onNextStageOrFinish: () => void;
  onReturnToHub: () => void;
  onExit: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: AtelierMode;
  shortLabel: string;
  desktopSuffix?: string;
}> = [
  { id: 'watch', shortLabel: 'Watch' },
  { id: 'trace', shortLabel: 'Trace' },
  { id: 'spread', shortLabel: 'Page', desktopSuffix: 'Opposite ' },
];

const EXAGGERATION_OPTIONS: ReadonlyArray<{
  id: AtelierExaggerationStyle;
  label: string;
}> = [
  { id: 'heroic-v', label: 'Heroic V' },
  { id: 'powerhouse', label: 'Powerhouse' },
  { id: 'slender-stylized', label: 'Stylized' },
];

export function AtelierSessionPlayer({
  session,
  state,
  completedStages,
  isCompact,
  showGuideInDraw,
  onSelectStage,
  onSelectMode,
  onSelectPaperTheme,
  onChangeScrubber,
  onTogglePlayPen,
  onCyclePenSpeed,
  onToggleGhostPrev,
  onToggleFemaleComparison,
  onChangeStage6Blend,
  onToggleStage6SideBySide,
  onSelectExaggerationStyle,
  onToggleGuideInDraw,
  onTriggerPadXRay,
  onTriggerScoreEye,
  onSaveSheet,
  onExportShareCard,
  onFlipPages,
  onNextStageOrFinish,
  onReturnToHub,
  onExit,
}: AtelierSessionPlayerProps) {
  const paperSpec = ATELIER_PAPER_PALETTES[state.paperTheme];
  const isLightTheme = paperSpec.isLightPaper;
  const textPrimaryClass = isLightTheme ? 'text-zinc-900' : 'text-zinc-100';
  const textSecondaryClass = isLightTheme ? 'text-zinc-600' : 'text-zinc-400';

  const latestProgressRef = useRef(state.scrubberProgress);
  latestProgressRef.current = state.scrubberProgress;
  const onChangeScrubberRef = useRef(onChangeScrubber);
  onChangeScrubberRef.current = onChangeScrubber;
  const onTogglePlayPenRef = useRef(onTogglePlayPen);
  onTogglePlayPenRef.current = onTogglePlayPen;

  // Deterministic 0-WebGL-draw stroke playback loop when Watch Pen is playing
  useEffect(() => {
    if (!state.isPlayingPen || state.mode !== 'watch') return;
    let rafId = 0;
    let lastTs = performance.now();
    const durationMs = 6400 / state.penSpeed;

    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(80, now - lastTs));
      lastTs = now;
      const next = Math.min(1, latestProgressRef.current + dt / durationMs);
      onChangeScrubberRef.current(next);
      if (next >= 1) {
        onTogglePlayPenRef.current();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [state.isPlayingPen, state.penSpeed, state.mode]);

  const stageMeta =
    ATELIER_STAGE_META.find((m) => m.stage === state.stage) ??
    ATELIER_STAGE_META[0];
  const disciplineLabel = ATELIER_STAGE_DISCIPLINE_LABELS[state.stage];
  const stagePrompt = session.stagePrompts[state.stage];

  const barBg =
    paperSpec.id === 'warm-vellum'
      ? 'border-black/15 bg-[#F8F1E3]/95 text-zinc-900'
      : paperSpec.id === 'toned-tan'
        ? 'border-black/20 bg-[#E6D6BA]/95 text-zinc-900'
        : 'border-white/15 bg-[#15181E]/95 text-zinc-100';

  const pillSurface = isLightTheme
    ? 'border-black/15 bg-black/[0.04] text-zinc-800 hover:border-black/30'
    : 'border-white/15 bg-white/[0.06] text-zinc-200 hover:border-white/30';

  const primaryBtn = isLightTheme
    ? 'border-zinc-900 bg-zinc-900 text-zinc-50 hover:bg-zinc-800'
    : 'border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white';

  const accentBorder = isLightTheme
    ? 'border-[#B45309] bg-[#B45309]/15 text-[#B45309]'
    : 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]';

  const isDrawMode = state.mode === 'trace' || state.mode === 'spread';
  const dockPositionClass =
    state.mode === 'watch'
      ? 'bottom-3 left-1/2 -translate-x-1/2 w-[calc(100vw-20px)] max-w-2xl'
      : !isCompact && state.mode === 'spread'
        ? 'bottom-3 left-3 w-[calc(50vw-24px)] max-w-xl'
        : 'top-[46px] left-1/2 -translate-x-1/2 w-[calc(100vw-16px)] max-w-xl';

  return (
    <>
      {/* Single-Row 40px Architectural Top Header */}
      <header
        data-testid="atelier-player-header"
        className={`fixed top-0 left-0 right-0 z-40 flex h-10 items-center justify-between gap-1 border-b px-1.5 backdrop-blur-md sm:gap-2 sm:px-3 ${barBg}`}
      >
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            data-testid="atelier-hub-btn"
            aria-label="Back to Atelier Hub"
            onClick={onReturnToHub}
            className={`inline-flex h-7 items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide sm:px-2 ${pillSurface}`}
          >
            <span aria-hidden="true">←</span>
            <span className="hidden sm:inline">Hub</span>
          </button>

          <span
            className={`hidden font-mono text-[10px] font-bold tracking-wider min-[540px]:inline ${
              isLightTheme ? 'text-[#B45309]' : 'text-[#E5A93C]'
            }`}
          >
            S{String(session.number).padStart(2, '0')}/24
          </span>
        </div>

        {/* 7-Stage Stepper Pills */}
        <div
          role="group"
          aria-label="Atelier 7 Stages"
          className="flex items-center gap-[2px] sm:gap-1"
        >
          {ATELIER_STAGE_NUMBERS.map((st) => {
            const active = st === state.stage;
            const done = completedStages.includes(st);
            return (
              <button
                key={st}
                type="button"
                data-testid={`atelier-stage-btn-${st}`}
                aria-current={active ? 'step' : undefined}
                title={`Stage ${st}`}
                onClick={() => onSelectStage(st)}
                className={`relative flex h-6 w-[21px] items-center justify-center rounded border font-mono text-[10px] font-bold transition-colors sm:w-7 ${
                  active
                    ? accentBorder
                    : done
                      ? isLightTheme
                        ? 'border-black/20 bg-black/[0.06] text-zinc-900'
                        : 'border-white/20 bg-white/[0.08] text-zinc-100'
                      : isLightTheme
                        ? 'border-black/10 text-zinc-500 hover:border-black/25'
                        : 'border-white/10 text-zinc-400 hover:border-white/25'
                }`}
              >
                {st}
                {done && !active && (
                  <span
                    className={`absolute -bottom-0.5 h-[2px] w-2 rounded-full ${
                      isLightTheme ? 'bg-[#B45309]' : 'bg-[#E5A93C]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* 3-Mode Segmented Switch + Exit */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div
            role="tablist"
            aria-label="Atelier Study Mode"
            className={`flex items-center rounded border p-[2px] ${
              isLightTheme
                ? 'border-black/15 bg-black/[0.04]'
                : 'border-white/15 bg-white/[0.05]'
            }`}
          >
            {MODE_OPTIONS.map((m) => {
              const active = state.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`atelier-mode-${m.id}`}
                  onClick={() => onSelectMode(m.id)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wide transition-colors sm:px-2 sm:text-[10px] ${
                    active
                      ? isLightTheme
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-950'
                      : isLightTheme
                        ? 'text-zinc-600 hover:text-zinc-900'
                        : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {m.desktopSuffix && (
                    <span className="hidden md:inline">{m.desktopSuffix}</span>
                  )}
                  {m.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="atelier-exit-btn"
            aria-label="Exit Atelier session"
            onClick={onExit}
            className={`inline-flex h-7 w-7 items-center justify-center rounded border font-mono text-xs font-bold ${pillSurface}`}
          >
            ×
          </button>
        </div>
      </header>

      {/* Non-Occluding Stage Action Controls (1-row top strip on compact draw mode; corner/bottom dock otherwise) */}
      {isCompact && isDrawMode ? (
        <aside
          data-testid="atelier-control-dock"
          className={`fixed top-10 left-0 right-0 z-30 flex h-9 items-center justify-between gap-1 overflow-x-auto border-b px-1.5 backdrop-blur-md ${barBg}`}
        >
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              data-testid="atelier-toggle-guide-btn"
              aria-pressed={showGuideInDraw}
              onClick={onToggleGuideInDraw}
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${
                showGuideInDraw ? accentBorder : pillSurface
              }`}
            >
              Guide
            </button>
            <button
              type="button"
              data-testid="atelier-xray-btn"
              onClick={onTriggerPadXRay}
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${pillSurface}`}
            >
              X-Ray
            </button>
            <button
              type="button"
              data-testid="atelier-score-eye-btn"
              onClick={onTriggerScoreEye}
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${pillSurface}`}
            >
              Score
            </button>
            <button
              type="button"
              data-testid="atelier-save-sheet-btn"
              onClick={onSaveSheet}
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${pillSurface}`}
            >
              Save
            </button>
            <button
              type="button"
              data-testid="atelier-share-card-btn"
              onClick={onExportShareCard}
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${pillSurface}`}
            >
              4:5
            </button>
            {state.mode === 'spread' && onFlipPages && (
              <button
                type="button"
                data-testid="atelier-flip-pages-btn"
                onClick={onFlipPages}
                className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${pillSurface}`}
              >
                Flip
              </button>
            )}
            <div className="flex items-center gap-1 pl-0.5">
              {ATELIER_PAPER_ORDER.map((pid) => {
                const spec = ATELIER_PAPER_PALETTES[pid];
                const active = state.paperTheme === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    data-testid={`atelier-paper-${pid}`}
                    aria-label={`Paper: ${spec.label}`}
                    aria-pressed={active}
                    title={spec.label}
                    onClick={() => onSelectPaperTheme(pid)}
                    className={`h-4 w-4 rounded-full border transition-transform ${
                      active
                        ? 'scale-110 ring-1 ring-[#B45309] border-zinc-900'
                        : 'border-black/25 opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: spec.swatchHex }}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            data-testid="atelier-next-stage-btn"
            onClick={onNextStageOrFinish}
            className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase whitespace-nowrap ${primaryBtn}`}
          >
            {state.stage < 7 ? `Stg ${state.stage + 1} →` : 'Finish ✓'}
          </button>
        </aside>
      ) : (
        <aside
          data-testid="atelier-control-dock"
          className={`fixed z-30 rounded-xl border p-2.5 backdrop-blur-md shadow-lg ${barBg} ${dockPositionClass}`}
        >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                  isLightTheme ? 'text-[#B45309]' : 'text-[#E5A93C]'
                }`}
              >
                STAGE {stageMeta.code}/07
              </span>
              <span
                data-testid="atelier-dock-discipline"
                className={`font-mono text-[9.5px] font-semibold uppercase tracking-wider ${textSecondaryClass}`}
              >
                {disciplineLabel}
              </span>
              <span className={`truncate text-xs font-semibold ${textPrimaryClass}`}>
                {stageMeta.fullTitle}
              </span>
            </div>
            <p className={`mt-0.5 text-[11px] leading-snug ${textSecondaryClass}`}>
              {isDrawMode ? stagePrompt.spreadNote : stagePrompt.watchNote}
            </p>
          </div>

          <button
            type="button"
            data-testid="atelier-next-stage-btn"
            onClick={onNextStageOrFinish}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wide ${primaryBtn}`}
          >
            <span>
              {state.stage < 7
                ? `Stage ${state.stage + 1}/7 →`
                : 'Finish Session ✓'}
            </span>
          </button>
        </div>

        {/* Stage-Specific Dynamic Sliders & Mode Options */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-current/10 pt-2">
          {state.mode === 'watch' && (
            <>
              <button
                type="button"
                data-testid="atelier-play-pen-btn"
                onClick={onTogglePlayPen}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
              >
                <span>{state.isPlayingPen ? 'Pause' : 'Play Pen'}</span>
              </button>

              <button
                type="button"
                data-testid="atelier-speed-btn"
                onClick={onCyclePenSpeed}
                className={`rounded-md border px-1.5 py-1 font-mono text-[10px] font-semibold ${pillSurface}`}
              >
                {state.penSpeed}×
              </button>

              <label className="flex min-w-[110px] flex-1 items-center gap-1.5">
                <span className="font-mono text-[9.5px] opacity-70">
                  {Math.round(state.scrubberProgress * 100)}%
                </span>
                <input
                  type="range"
                  data-testid="atelier-stroke-scrubber"
                  aria-label="Draftsman stroke progress"
                  min={0}
                  max={100}
                  value={Math.round(state.scrubberProgress * 100)}
                  onChange={(e) =>
                    onChangeScrubber(Number(e.target.value) / 100)
                  }
                  className="h-1.5 w-full cursor-pointer accent-[#E5A93C]"
                />
              </label>

              {state.stage > 1 && (
                <button
                  type="button"
                  data-testid="atelier-ghost-prev-btn"
                  aria-pressed={state.ghostPrevStage}
                  onClick={onToggleGhostPrev}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                    state.ghostPrevStage ? accentBorder : pillSurface
                  }`}
                >
                  Ghost S{state.stage - 1}
                </button>
              )}
            </>
          )}

          {isDrawMode && (
            <>
              <button
                type="button"
                data-testid="atelier-toggle-guide-btn"
                aria-pressed={showGuideInDraw}
                onClick={onToggleGuideInDraw}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                  showGuideInDraw ? accentBorder : pillSurface
                }`}
              >
                Guide {showGuideInDraw ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                data-testid="atelier-xray-btn"
                onClick={onTriggerPadXRay}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
              >
                3D X-Ray
              </button>

              <button
                type="button"
                data-testid="atelier-score-eye-btn"
                onClick={onTriggerScoreEye}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
              >
                Score Eye
              </button>

              <button
                type="button"
                data-testid="atelier-save-sheet-btn"
                onClick={onSaveSheet}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
              >
                Save Sheet
              </button>

              <button
                type="button"
                data-testid="atelier-share-card-btn"
                onClick={onExportShareCard}
                className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
              >
                4:5 Card
              </button>

              {state.mode === 'spread' && onFlipPages && (
                <button
                  type="button"
                  data-testid="atelier-flip-pages-btn"
                  onClick={onFlipPages}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${pillSurface}`}
                >
                  Flip
                </button>
              )}
            </>
          )}

          {stagePrompt.supportsFemaleToggle && (
            <button
              type="button"
              data-testid="atelier-female-toggle-btn"
              aria-pressed={state.femaleComparison}
              onClick={onToggleFemaleComparison}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${
                state.femaleComparison ? accentBorder : pillSurface
              }`}
            >
              {state.femaleComparison ? 'Female' : 'Male'} Ref
            </button>
          )}

          {state.stage === 6 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="flex min-w-[155px] items-center gap-1.5 rounded-md border border-current/15 px-2 py-1">
                <span className="font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap">
                  Clay ↔ Muscle {state.stage6XRayBlend}%
                </span>
                <input
                  type="range"
                  data-testid="atelier-stage6-xray-slider"
                  aria-label="Warm Clay to Functional Musculature blend"
                  min={0}
                  max={100}
                  value={state.stage6XRayBlend}
                  onChange={(e) => onChangeStage6Blend(Number(e.target.value))}
                  className="h-1.5 w-20 cursor-pointer accent-[#B45309]"
                />
              </label>
              <button
                type="button"
                data-testid="atelier-stage6-sidebyside-btn"
                aria-pressed={state.stage6SideBySide}
                onClick={onToggleStage6SideBySide}
                className={`rounded-md border px-2 py-1 font-mono text-[9.5px] font-semibold uppercase whitespace-nowrap ${
                  state.stage6SideBySide ? accentBorder : pillSurface
                }`}
              >
                Side-by-Side
              </button>
            </div>
          )}

          {state.stage === 7 && (
            <div className="flex items-center gap-1">
              {EXAGGERATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`atelier-exag-${opt.id}`}
                  aria-pressed={state.exaggerationStyle === opt.id}
                  onClick={() => onSelectExaggerationStyle(opt.id)}
                  className={`rounded-md border px-2 py-1 font-mono text-[9.5px] font-semibold uppercase ${
                    state.exaggerationStyle === opt.id
                      ? accentBorder
                      : pillSurface
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div
            role="group"
            aria-label="Atelier Paper Swatch"
            className="ml-auto flex items-center gap-1.5 rounded-md border border-current/15 px-2 py-1"
          >
            <span className="font-mono text-[9px] font-semibold uppercase opacity-70">
              Paper
            </span>
            {ATELIER_PAPER_ORDER.map((pid) => {
              const spec = ATELIER_PAPER_PALETTES[pid];
              const active = state.paperTheme === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  data-testid={`atelier-paper-${pid}`}
                  aria-label={`Paper: ${spec.label}`}
                  aria-pressed={active}
                  title={spec.label}
                  onClick={() => onSelectPaperTheme(pid)}
                  className={`h-4 w-4 rounded-full border transition-transform ${
                    active
                      ? 'scale-110 ring-1 ring-[#B45309] border-zinc-900'
                      : 'border-black/25 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: spec.swatchHex }}
                />
              );
            })}
          </div>
        </div>
      </aside>
      )}
    </>
  );
}
