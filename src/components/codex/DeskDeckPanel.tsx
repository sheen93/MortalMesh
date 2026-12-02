'use client';

import { useMemo, useState } from 'react';
import { LockIcon, XIcon } from '@/components/StudioPrimitives';
import { CODEX_DESK_DECK } from '@/data/livingMachine/referenceDeck';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  CodexChapterId,
  CodexDeskCardSpec,
  CodexLanguageMode,
} from '@/types/codex';

export interface DeskDeckPanelProps {
  studioTheme: StudioThemeId;
  unlocked: boolean;
  variant?: 'embedded' | 'drawer';
  isOpen?: boolean;
  languageMode?: CodexLanguageMode;
  onChangeLanguageMode?: (mode: CodexLanguageMode) => void;
  onClose?: () => void;
  onOpenUnlock?: (title: string) => void;
  onJumpToChapter?: (chapterId: CodexChapterId) => void;
}

type CategoryFilter = 'all' | 'muscle' | 'pin' | 'joint' | 'ruler';

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Cards' },
  { id: 'muscle', label: '36 Muscles' },
  { id: 'pin', label: '28 GPS Pins' },
  { id: 'joint', label: 'AAOS ROM' },
  { id: 'ruler', label: '4 Rulers' },
];

const FREE_PREVIEW_CHAPTERS = new Set<CodexChapterId>(['ch-01', 'ch-02', 'ch-03']);

export function DeskDeckPanel({
  studioTheme,
  unlocked,
  variant = 'embedded',
  isOpen = true,
  languageMode = 'plain',
  onChangeLanguageMode,
  onClose,
  onOpenUnlock,
  onJumpToChapter,
}: DeskDeckPanelProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CODEX_DESK_DECK.filter((card) => {
      if (category !== 'all' && card.category !== category) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.subtitle.toLowerCase().includes(q) ||
        card.summary.toLowerCase().includes(q) ||
        (card.origin?.toLowerCase().includes(q) ?? false) ||
        (card.insertion?.toLowerCase().includes(q) ?? false) ||
        (card.romDegrees?.toLowerCase().includes(q) ?? false) ||
        card.tags.some((t) => t.includes(q))
      );
    });
  }, [query, category]);

  if (variant === 'drawer' && !isOpen) return null;

  const isCardAccessible = (card: CodexDeskCardSpec) =>
    unlocked || FREE_PREVIEW_CHAPTERS.has(card.chapterRef);

  const innerContent = (
    <div className="flex h-full flex-col gap-3 min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`text-sm font-bold ${ui.textPrimary}`}>
            Pocket Desk Deck
          </h3>
          <span className={`font-mono text-[10.5px] ${ui.textMuted}`}>
            {filtered.length} / {CODEX_DESK_DECK.length} cards
          </span>
          {onChangeLanguageMode && (
            <div className={`inline-flex items-center rounded-lg p-0.5 ${ui.segmentedTrack}`}>
              <button
                type="button"
                data-testid="desk-lang-plain"
                onClick={() => onChangeLanguageMode('plain')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  languageMode === 'plain' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Plain
              </button>
              <button
                type="button"
                data-testid="desk-lang-pro"
                onClick={() => onChangeLanguageMode('pro')}
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                  languageMode === 'pro' ? ui.segmentedItemActive : ui.segmentedItem
                }`}
              >
                Pro Terms
              </button>
            </div>
          )}
        </div>
        {variant === 'drawer' && onClose && (
          <button
            type="button"
            aria-label="Close Desk Deck"
            onClick={onClose}
            className={`rounded-lg p-1 ${ui.iconButton}`}
          >
            <XIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="search"
          data-testid="codex-desk-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Brachioradialis, Elbow 150, Pin #8, Scapula..."
          className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${ui.card} ${ui.textPrimary}`}
        />
        <div className={`inline-flex flex-wrap rounded-xl p-0.5 ${ui.segmentedTrack}`}>
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategory(t.id)}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                category === t.id ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 overflow-y-auto pr-1 min-h-0">
        {filtered.map((card) => {
          const accessible = isCardAccessible(card);
          return (
            <div
              key={card.id}
              data-testid={`codex-desk-card-${card.id}`}
              className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${ui.card}`}
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-xs font-bold ${ui.textPrimary}`}>
                    {card.title}
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[9.5px] uppercase ${ui.pillButton}`}
                  >
                    {card.category}
                  </span>
                </div>
                <p className={`text-[11px] font-medium ${ui.textSecondary}`}>
                  {card.subtitle}
                </p>

                {accessible ? (
                  <div className={`space-y-1 pt-1 text-[11px] ${ui.textMuted}`}>
                    {card.origin && (
                      <p>
                        <strong className={ui.textSecondary}>O:</strong> {card.origin}
                      </p>
                    )}
                    {card.insertion && (
                      <p>
                        <strong className={ui.textSecondary}>I:</strong> {card.insertion}
                      </p>
                    )}
                    <p>{card.summary}</p>
                  </div>
                ) : (
                  <p className={`pt-1 text-[11px] italic ${ui.textMuted}`}>
                    Included in full Living Machine Codex ($29).
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className={`font-mono text-[10px] ${ui.textMuted}`}>
                  Ref {card.chapterRef.toUpperCase()}
                </span>
                {accessible ? (
                  onJumpToChapter && (
                    <button
                      type="button"
                      onClick={() => onJumpToChapter(card.chapterRef)}
                      className={`rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${ui.pillButtonActive}`}
                    >
                      Inspect 3D
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenUnlock?.(card.title)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold ${ui.pillButton}`}
                  >
                    <LockIcon className="h-3 w-3" />
                    <span>Unlock</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (variant === 'drawer') {
    return (
      <div
        data-testid="codex-desk-drawer"
        className="fixed inset-0 z-[80] flex justify-end bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className={`h-full w-full max-w-xl border-l p-4 shadow-2xl ${ui.panel}`}
        >
          {innerContent}
        </div>
      </div>
    );
  }

  return innerContent;
}
