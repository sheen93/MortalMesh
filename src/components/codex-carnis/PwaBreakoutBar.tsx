'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
  region: string;
  plate: string;
  angle?: string;
}

export function PwaBreakoutBar({
  launchedFrom,
  region,
  plate,
  angle,
}: PwaBreakoutBarProps) {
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
    region,
    plate,
    angle,
    absolute: true,
  });

  return (
    <div
      data-testid="codex-carnis-pwa-breakout-bar"
      className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-brass-aged/60 bg-walnut-deep/95 px-3 py-1.5 font-mono text-[10px] text-vellum-warm shadow-xl backdrop-blur-md max-w-[94vw]"
    >
      <button
        type="button"
        onClick={() => launchCodexCarnisExternal({ region, plate, angle })}
        className="inline-flex items-center gap-1 rounded-full bg-brass-aged px-2.5 py-1 font-semibold text-walnut-deep transition hover:brightness-110"
      >
        <ExternalLink className="h-3 w-3" />
        <span>Open in Chrome / Browser</span>
      </button>

      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(cleanExternalUrl);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
        className="inline-flex items-center gap-1 rounded-full border border-brass-aged/40 px-2.5 py-1 text-vellum-warm/90 transition hover:border-brass-aged"
      >
        {copied ? <Check className="h-3 w-3 text-sage-stab" /> : <Copy className="h-3 w-3" />}
        <span>{copied ? 'Copied' : 'Copy Link'}</span>
      </button>

      <Link
        href="/"
        className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-vellum-warm/80 transition hover:text-vellum-warm"
      >
        <ArrowLeft className="h-3 w-3" />
        <span>Studio</span>
      </Link>

      <button
        type="button"
        aria-label="Dismiss browser helper"
        onClick={() => setDismissed(true)}
        className="ml-0.5 rounded-full p-1 text-vellum-warm/60 hover:bg-white/10 hover:text-vellum-warm"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
