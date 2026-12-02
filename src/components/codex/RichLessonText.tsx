'use client';

import React from 'react';
import type { AnatomyGlossaryEntry, CodexLanguageMode } from '@/types/codex';
import { getGlossaryEntry } from '@/data/livingMachine/glossary';
import { AnatomyTerm } from '@/components/codex/AnatomyTerm';

interface RichLessonTextProps {
  text: string;
  languageMode: CodexLanguageMode;
  studioTheme?: string;
  onHighlight3D?: (entry: AnatomyGlossaryEntry) => void;
  className?: string;
}

const TOKEN_SPLIT_REGEX = /(\[\[[a-z0-9-]+(?:\|[^\]]+)?\]\])/g;
const TOKEN_EXTRACT_REGEX = /^\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]$/;

export function RichLessonText({
  text,
  languageMode,
  studioTheme = 'light',
  onHighlight3D,
  className,
}: RichLessonTextProps) {
  const parts = text.split(TOKEN_SPLIT_REGEX);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;
        const match = TOKEN_EXTRACT_REGEX.exec(part);
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const [, termId, customPlain] = match;
        const entry = getGlossaryEntry(termId);
        if (!entry) {
          return <React.Fragment key={idx}>{customPlain || termId}</React.Fragment>;
        }
        return (
          <AnatomyTerm
            key={`${termId}-${idx}`}
            entry={entry}
            languageMode={languageMode}
            studioTheme={studioTheme}
            customPlainLabel={customPlain}
            onHighlight3D={onHighlight3D}
          />
        );
      })}
    </span>
  );
}
