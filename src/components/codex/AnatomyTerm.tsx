'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  AnatomyGlossaryEntry,
  CodexGlossaryColorToken,
  CodexLanguageMode,
} from '@/types/codex';

const TOKEN_STYLES: Record<
  CodexGlossaryColorToken,
  { pillLight: string; pillDark: string; badge: string }
> = {
  bone: {
    pillLight: 'bg-rose-500/10 text-rose-800 hover:bg-rose-500/20',
    pillDark: 'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  },
  flexor: {
    pillLight: 'bg-pink-500/10 text-pink-800 hover:bg-pink-500/20',
    pillDark: 'bg-pink-500/15 text-pink-200 hover:bg-pink-500/25',
    badge: 'bg-pink-500/15 text-pink-600 dark:text-pink-300',
  },
  extensor: {
    pillLight: 'bg-sky-500/10 text-sky-800 hover:bg-sky-500/20',
    pillDark: 'bg-sky-500/15 text-sky-200 hover:bg-sky-500/25',
    badge: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  },
  stabilizer: {
    pillLight: 'bg-[#4E7B61]/15 text-[#2F523E] hover:bg-[#4E7B61]/25',
    pillDark: 'bg-[#4E7B61]/25 text-[#B6D5C3] hover:bg-[#4E7B61]/35',
    badge: 'bg-[#4E7B61]/20 text-[#2F523E] dark:text-[#B6D5C3]',
  },
  spiral: {
    pillLight: 'bg-amber-500/15 text-amber-800 hover:bg-amber-500/25',
    pillDark: 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  },
  fat: {
    pillLight: 'bg-orange-500/15 text-orange-800 hover:bg-orange-500/25',
    pillDark: 'bg-orange-500/15 text-orange-200 hover:bg-orange-500/25',
    badge: 'bg-orange-500/15 text-orange-600 dark:text-orange-300',
  },
  art: {
    pillLight: 'bg-indigo-500/10 text-indigo-800 hover:bg-indigo-500/20',
    pillDark: 'bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25',
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  },
};

export interface AnatomyTermProps {
  entry: AnatomyGlossaryEntry;
  languageMode: CodexLanguageMode;
  studioTheme?: string;
  customPlainLabel?: string;
  onHighlight3D?: (entry: AnatomyGlossaryEntry) => void;
}

export function AnatomyTerm({
  entry,
  languageMode,
  studioTheme = 'light',
  customPlainLabel,
  onHighlight3D,
}: AnatomyTermProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ left: number; top: number; width: number }>({
    left: 16,
    top: 120,
    width: 300,
  });

  const isDark = studioTheme !== 'light';
  const styles = TOKEN_STYLES[entry.colorToken] ?? TOKEN_STYLES.art;
  const displayLabel =
    languageMode === 'pro'
      ? entry.proTerm
      : customPlainLabel || entry.plainLabel;
  const secondaryLabel =
    languageMode === 'pro' ? entry.plainLabel : entry.proTerm;

  useEffect(() => {
    if (!isOpen) return undefined;

    const computePosition = () => {
      const btn = triggerRef.current;
      if (!btn || typeof window === 'undefined') return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(312, vw - 24);
      const estHeight = 230;
      const left = Math.max(12, Math.min(vw - width - 12, rect.left + rect.width / 2 - width / 2));
      const spaceBelow = vh - rect.bottom;
      const preferBelow = spaceBelow >= estHeight + 16 || rect.top < estHeight + 16;
      const rawTop = preferBelow ? rect.bottom + 8 : rect.top - estHeight - 8;
      const top = Math.max(52, Math.min(vh - estHeight - 16, rawTop));
      setCoords({ left, top, width });
    };

    computePosition();

    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', computePosition);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', computePosition);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-testid={`anatomy-term-${entry.id}`}
        data-anatomy-term={entry.id}
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`inline rounded px-1 py-0.2 font-semibold underline decoration-dotted underline-offset-2 transition-colors ${
          isDark ? styles.pillDark : styles.pillLight
        }`}
      >
        {displayLabel}
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            data-testid="codex-glossary-popover"
            role="dialog"
            aria-label={`${displayLabel} definition`}
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              width: `${coords.width}px`,
              zIndex: 85,
            }}
            onClick={(e) => e.stopPropagation()}
            className={`rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl space-y-2 ${
              isDark
                ? 'border-zinc-700 bg-zinc-900/95 text-zinc-100'
                : 'border-zinc-200 bg-white/95 text-zinc-900'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold leading-tight">
                    {displayLabel}
                  </span>
                  {secondaryLabel !== displayLabel && (
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${styles.badge}`}>
                      {secondaryLabel}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                data-testid="codex-glossary-close"
                aria-label="Close definition"
                onClick={() => setIsOpen(false)}
                className={`shrink-0 rounded-lg px-1.5 py-0.5 text-xs font-bold ${
                  isDark
                    ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                    : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                ✕
              </button>
            </div>

            <p className={`text-xs leading-relaxed ${isDark ? 'text-zinc-200' : 'text-zinc-800'}`}>
              {entry.oneLiner}
            </p>

            <div
              className={`rounded-xl border p-2 text-[11px] space-y-1 ${
                isDark
                  ? 'border-zinc-800 bg-zinc-950/70 text-zinc-300'
                  : 'border-zinc-200/80 bg-zinc-50 text-zinc-700'
              }`}
            >
              <div>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  Feel It:{' '}
                </span>
                <span>{entry.feelItCue}</span>
              </div>
              <div>
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  Drawing Rule:{' '}
                </span>
                <span>{entry.whyArtistsCare}</span>
              </div>
            </div>

            {entry.highlightTarget && onHighlight3D && (
              <button
                type="button"
                data-testid="glossary-show-on-3d"
                onClick={() => {
                  onHighlight3D(entry);
                  setIsOpen(false);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#E5A93C] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#111214] shadow-sm transition hover:bg-[#EEB852]"
              >
                <span>Locate on 3D ⌖</span>
              </button>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
