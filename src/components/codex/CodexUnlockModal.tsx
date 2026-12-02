'use client';

import { useState } from 'react';
import { LockIcon, XIcon } from '@/components/StudioPrimitives';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type { CodexEntitlementRecord } from '@/types/codex';
import { activateCodexLicenseKey } from '@/utils/codexEntitlement';

export interface CodexUnlockModalProps {
  isOpen: boolean;
  studioTheme: StudioThemeId;
  targetTitle?: string;
  onClose: () => void;
  onUnlocked: (entitlement: CodexEntitlementRecord) => void;
}

const CHECKOUT_URL = process.env.NEXT_PUBLIC_CODEX_CHECKOUT_URL?.trim() || '';

export function CodexUnlockModal({
  isOpen,
  studioTheme,
  targetTitle,
  onClose,
  onUnlocked,
}: CodexUnlockModalProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const [licenseInput, setLicenseInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseInput.trim() || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    const res = await activateCodexLicenseKey(licenseInput.trim());
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    onUnlocked(res.entitlement);
    onClose();
  };

  return (
    <div
      data-testid="codex-unlock-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Unlock The Living Machine Codex"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${ui.panel}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-500">
              <LockIcon className="h-3 w-3" />
              <span>The Living Machine · Full Codex</span>
            </div>
            <h2 className={`text-base font-bold ${ui.textPrimary}`}>
              Unlock All 15 Chapters & 11 Studio Sheets
            </h2>
            {targetTitle && (
              <p className={`text-xs ${ui.textSecondary}`}>
                Requested module: <span className="font-semibold">{targetTitle}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close unlock dialog"
            onClick={onClose}
            className={`rounded-lg p-1.5 ${ui.iconButton}`}
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <ul className={`space-y-1.5 rounded-xl border p-3 text-xs ${ui.card} ${ui.textSecondary}`}>
          <li>• 15 Full Interactive 5-Step Lessons + Live Inline SVG Biomechanical Schematics</li>
          <li>• Live 3D Forensic Trap vs. Fix Engine, Muscle State Cards &amp; 30s Real-Body Palpation</li>
          <li>• 11 Interactive Edition 2 Studio Turnaround Sheets + Blind Recall Scoring</li>
          <li>• Full Pocket Desk Deck (28 Bony GPS Pins, 36 Muscles, AAOS ROM) — Lifetime Offline Access</li>
        </ul>

        <div className="space-y-2">
          {CHECKOUT_URL ? (
            <a
              href={CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              Buy & Unlock Full Codex ($29 Lifetime)
            </a>
          ) : (
            <div className={`rounded-xl border px-3 py-2 text-[11px] ${ui.card} ${ui.textMuted}`}>
              Checkout URL pending store publication — activate below with your Edition license key ($29 Lifetime).
            </div>
          )}
        </div>

        <form onSubmit={handleActivate} className="space-y-2">
          <label
            htmlFor="codex-license-key-input"
            className={`block text-[11px] font-semibold uppercase tracking-wide ${ui.textSecondary}`}
          >
            Have a License Key?
          </label>
          <div className="flex gap-2">
            <input
              id="codex-license-key-input"
              data-testid="codex-license-input"
              type="text"
              placeholder="MM-CODEX-XXXX-XXXX"
              value={licenseInput}
              onChange={(e) => setLicenseInput(e.target.value)}
              className={`flex-1 rounded-xl border px-3 py-2 font-mono text-xs outline-none ${ui.card} ${ui.textPrimary}`}
            />
            <button
              type="submit"
              data-testid="codex-activate-btn"
              disabled={submitting || licenseInput.trim().length < 8}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                submitting || licenseInput.trim().length < 8
                  ? ui.pillButtonDisabled
                  : ui.pillButtonActive
              }`}
            >
              {submitting ? 'Checking...' : 'Activate'}
            </button>
          </div>
          {errorMsg && (
            <p className="text-[11px] font-medium text-rose-500">{errorMsg}</p>
          )}
        </form>
      </div>
    </div>
  );
}
