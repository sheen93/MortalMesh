'use client';

import React from 'react';
import type { CodexGlossaryColorToken, CodexLanguageMode } from '@/types/codex';

export interface CodexSpotlightState {
  id: string;
  screenX: number;
  screenY: number;
  plainLabel: string;
  proTerm: string;
  colorToken: CodexGlossaryColorToken;
}

interface SpotlightHighlightOverlayProps {
  spotlight: CodexSpotlightState | null;
  languageMode: CodexLanguageMode;
  studioTheme?: string;
}

const RING_COLORS: Record<CodexGlossaryColorToken, string> = {
  bone: 'border-rose-400 bg-rose-500/20',
  flexor: 'border-pink-400 bg-pink-500/20',
  extensor: 'border-sky-400 bg-sky-500/20',
  stabilizer: 'border-emerald-400 bg-emerald-500/20',
  spiral: 'border-amber-400 bg-amber-500/25',
  fat: 'border-orange-400 bg-orange-500/25',
  art: 'border-indigo-400 bg-indigo-500/20',
};

export function SpotlightHighlightOverlay({
  spotlight,
  languageMode,
  studioTheme = 'light',
}: SpotlightHighlightOverlayProps) {
  if (!spotlight) return null;

  const isDark = studioTheme === 'dark';
  const ringStyle = RING_COLORS[spotlight.colorToken] ?? RING_COLORS.spiral;
  const pctX = Math.max(12, Math.min(88, spotlight.screenX * 100));
  const pctY = Math.max(14, Math.min(86, spotlight.screenY * 100));
  const placeBelow = pctY < 28;
  const primary =
    languageMode === 'pro' ? spotlight.proTerm : spotlight.plainLabel;
  const secondary =
    languageMode === 'pro' ? spotlight.plainLabel : spotlight.proTerm;

  return (
    <div
      data-testid="codex-spotlight-overlay"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-25 overflow-hidden select-none"
    >
      <div
        style={{
          left: `${pctX}%`,
          top: `${pctY}%`,
          transform: 'translate(-50%, -50%)',
        }}
        className="absolute flex flex-col items-center"
      >
        {/* Finite 2-iteration CSS pulse (<= 1300ms) emitting 0 idle WebGL draws */}
        <span
          style={{
            animationDuration: '650ms',
            animationIterationCount: 2,
          }}
          className={`absolute h-14 w-14 rounded-full border-2 animate-ping motion-reduce:animate-none ${ringStyle}`}
        />
        <span
          className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-lg ${ringStyle}`}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-white shadow" />
        </span>

        <div
          className={`absolute ${
            placeBelow ? 'top-10' : 'bottom-10'
          } whitespace-nowrap rounded-xl border px-2.5 py-1 text-[11px] font-bold shadow-xl backdrop-blur-md ${
            isDark
              ? 'border-zinc-700 bg-zinc-900/90 text-white'
              : 'border-zinc-200 bg-white/95 text-zinc-900'
          }`}
        >
          <span>{primary}</span>
          {secondary !== primary && (
            <span className="ml-1.5 text-[10px] font-semibold opacity-70">
              · {secondary}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
