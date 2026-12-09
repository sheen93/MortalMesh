'use client';

import { useEffect, useState } from 'react';
import {
  buildCodexCarnisUrl,
  isInstalledPwaMode,
  launchCodexCarnisExternal,
} from '@/utils/codexCarnisLauncher';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  X,
} from '@/components/codex-carnis/CodexIcons';

interface PwaBreakoutBarProps {
  launchedFrom?: string;
  joint?: string;
}

export function PwaBreakoutBar({ launchedFrom, joint }: PwaBreakoutBarProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (launchedFrom === 'pwa' && isInstalledPwaMode()) {
      setVisible(true);
    }
  }, [launchedFrom]);

  if (!visible || dismissed) return null;

  const cleanExternalUrl = buildCodexCarnisUrl({
    joint,
    absolute: true,
  });

  return (
    <div
      data-testid="codex-carnis-pwa-breakout-bar"
      className="glass-pill fixed bottom-3 left-1/2 z-50 flex max-w-[94vw] -translate-x-1/2 items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] text-[#F3ECE0] shadow-xl"
    >
      <button
        type="button"
        onClick={() => launchCodexCarnisExternal({ joint })}
        className="inline-flex items-center gap-1 rounded-full bg-[#D4AF6A] px-2.5 py-1 font-semibold text-[#1C1714] transition hover:brightness-110"
      >
        <ExternalLink className="h-3 w-3" />
        <span>Open in Browser</span>
      </button>

      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(cleanExternalUrl);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
        className="inline-flex items-center gap-1 rounded-full border border-[#B5945B]/40 px-2.5 py-1 text-[#F3ECE0]/90 transition hover:border-[#B5945B]"
      >
        {copied ? (
          <Check className="h-3 w-3 text-[#7AC99E]" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
        <span>{copied ? 'Copied' : 'Copy Link'}</span>
      </button>

      <a
        href="/"
        className="hidden items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[#F3ECE0]/80 transition hover:text-[#F3ECE0] sm:inline-flex"
      >
        <ArrowLeft className="h-3 w-3" />
        <span>Studio</span>
      </a>

      <button
        type="button"
        aria-label="Dismiss browser helper"
        onClick={() => setDismissed(true)}
        className="ml-0.5 rounded-full p-1 text-[#F3ECE0]/60 hover:bg-white/10 hover:text-[#F3ECE0]"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
