'use client';

import { useEffect, useState } from 'react';
import {
  buildCodexCarnisUrl,
  isInstalledPwaMode,
  launchCodexCarnisExternal,
} from '@/utils/codexCarnisLauncher';

interface CodexCarnisLaunchButtonProps {
  region?: string;
  plate?: string;
  angle?: string;
  className?: string;
  compact?: boolean;
}

export function CodexCarnisLaunchButton({
  region = 'shoulder-arm',
  plate = 'plate-1',
  angle,
  className = '',
  compact = false,
}: CodexCarnisLaunchButtonProps) {
  const [installedPwa, setInstalledPwa] = useState(false);

  useEffect(() => {
    const sync = () => setInstalledPwa(isInstalledPwaMode());
    sync();

    const mql = window.matchMedia?.('(display-mode: standalone)');
    const onChange = () => sync();
    if (mql?.addEventListener) {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  const relativeHref = buildCodexCarnisUrl({ region, plate, angle });

  const iconSvg = installedPwa ? (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0"
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  ) : (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0"
      aria-hidden="true"
    >
      <path d="M10 2v8l3-3 3 3V2" />
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
    </svg>
  );

  if (installedPwa) {
    return (
      <button
        type="button"
        data-testid="codex-carnis-launch-btn"
        data-launch-mode="pwa-external"
        onClick={() =>
          launchCodexCarnisExternal({
            region,
            plate,
            angle,
            launchedFrom: 'pwa',
          })
        }
        title="Open Codex Carnis Atelier in an external browser tab while keeping your 3D scene open"
        className={`inline-flex items-center gap-1.5 rounded-xl border border-[#B5945B]/55 bg-[#1C1714] px-2.5 py-1.5 text-xs font-semibold text-[#F3ECE0] shadow-sm transition hover:border-[#B5945B] hover:bg-[#2A221D] ${className}`}
      >
        {iconSvg}
        <span>{compact ? 'Codex Carnis' : 'Open Codex Carnis'}</span>
        <span className="hidden sm:inline rounded bg-[#B5945B]/20 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#E6B38A]">
          Opens in Browser
        </span>
      </button>
    );
  }

  return (
    <a
      href={relativeHref}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="codex-carnis-launch-btn"
      data-launch-mode="in-browser"
      title="Open Codex Carnis interactive parchment plates & 2-layer 3D Écorché"
      className={`inline-flex items-center gap-1.5 rounded-xl border border-[#B5945B]/55 bg-[#1C1714] px-2.5 py-1.5 text-xs font-semibold text-[#F3ECE0] shadow-sm transition hover:border-[#B5945B] hover:bg-[#2A221D] ${className}`}
    >
      {iconSvg}
      <span>{compact ? 'Codex Carnis' : 'Open Codex Carnis'}</span>
    </a>
  );
}
