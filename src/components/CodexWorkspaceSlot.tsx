'use client';

import { useEffect } from 'react';
import {
  BookOpenIcon,
  LayersIcon,
  PencilIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';

interface CodexWorkspaceSlotProps {
  studioTheme: StudioThemeId;
  onJumpToPad: () => void;
  onCloseToStudio: () => void;
}

const CODEX_ACTS: ReadonlyArray<{
  act: string;
  chapters: string;
  summary: string;
}> = [
  {
    act: 'Act I · Foundations of Form',
    chapters: 'Ch. 1–4',
    summary:
      'Force pulse, plumb balance, tilted ribcage/pelvis boxes, and perspective ellipse coils.',
  },
  {
    act: 'Act II · Structural Landmarks & Head',
    chapters: 'Ch. 5–7',
    summary:
      '8 master bony landmarks, Asaro planar skull & neck planes, and cranial rhythm.',
  },
  {
    act: 'Act III · Kinetic Muscle Mechanics',
    chapters: 'Ch. 8–12',
    summary:
      'Origin-to-insertion flexors & extensors across shoulder girdle, torso, arms, and legs.',
  },
  {
    act: 'Act IV · Extremities, Light & Mastery',
    chapters: 'Ch. 13–15',
    summary:
      'Hand wedges, shadow shape design, 2-value Notan compression, and comic ink finishing.',
  },
];

/**
 * Dedicated workspace slot for Phase 22's 15-chapter interactive anatomy course
 * ("The Living Machine Codex"), keeping anatomy instruction cleanly separated from School.
 */
export function CodexWorkspaceSlot({
  studioTheme,
  onJumpToPad,
  onCloseToStudio,
}: CodexWorkspaceSlotProps) {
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

  const { ui } = STUDIO_THEMES[studioTheme];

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
        aria-label="The Living Machine Codex"
        data-testid="codex-workspace-slot"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`flex max-h-[calc(100dvh-70px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl select-none ${ui.panel}`}
      >
        <header
          className={`flex shrink-0 items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 ${ui.header}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <BookOpenIcon className={`h-4 w-4 shrink-0 ${ui.textPrimary}`} />
            <h2
              className={`text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] truncate ${ui.textPrimary}`}
            >
              The Living Machine Codex
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
              15 Chapters · Phase 22
            </span>
          </div>

          <button
            type="button"
            aria-label="Close Codex panel"
            data-testid="codex-close-btn"
            onClick={onCloseToStudio}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ui.iconButton}`}
          >
            <XIcon className="h-4 w-4" />
          </button>
        </header>

        <div className="studio-scroll flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          <div className={`rounded-xl p-3.5 space-y-2 ${ui.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-amber-400">
                Exclusive Interactive Anatomy Course
              </span>
              <span className={`font-mono text-[10px] ${ui.textMuted}`}>
                Live 3D + Synced Study Pad 2.0 Labs
              </span>
            </div>
            <p className={`text-xs leading-relaxed ${ui.textSecondary}`}>
              <strong className={ui.textPrimary}>Codex</strong> is the dedicated home for the 15-chapter{' '}
              <em className={ui.textPrimary}>Living Machine</em> figure anatomy curriculum—combining synced Studio 3D rigs, Col-Erase construction templates, blind-contour labs, and Spatial Eye evaluations. For hands-on software training and timed figure drills, use the{' '}
              <strong className={ui.textPrimary}>School</strong> tab.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CODEX_ACTS.map((item) => (
              <div
                key={item.act}
                className={`rounded-xl p-3 space-y-1.5 ${ui.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[12px] font-semibold ${ui.textPrimary}`}>
                    {item.act}
                  </span>
                  <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${ui.monoPill}`}>
                    {item.chapters}
                  </span>
                </div>
                <p className={`text-[11px] leading-snug ${ui.textSecondary}`}>
                  {item.summary}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className={`flex items-center gap-1.5 text-[11px] ${ui.textMuted}`}>
              <LayersIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Full 15-chapter curriculum unlocks in Phase 22</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="codex-open-pad-btn"
                onClick={onJumpToPad}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${ui.pillButton}`}
              >
                <PencilIcon className="h-3.5 w-3.5" />
                <span>Open Study Pad</span>
              </button>
              <button
                type="button"
                onClick={onCloseToStudio}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${ui.pillButtonActive}`}
              >
                Back to Studio
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
