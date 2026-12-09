'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy } from '@/components/codex-carnis/CodexIcons';
import {
  WHOLE_BODY_JOINT_ATLAS,
  WHOLE_BODY_JOINT_ORDER,
} from '@/data/codex-carnis/wholeBodyJointAtlas';
import type { WholeBodyJointId } from '@/types/codexCarnis';

export default function CodexCarnisStudioEditorPage() {
  const [selectedId, setSelectedId] = useState<WholeBodyJointId>('clavicle');
  const [copied, setCopied] = useState(false);

  const spec = WHOLE_BODY_JOINT_ATLAS[selectedId];

  function handleCopySpec() {
    void navigator.clipboard?.writeText(JSON.stringify(spec, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <main className="parchment-stage-bg flex min-h-dvh w-full flex-col overflow-y-auto p-6 text-[var(--cc-ink)]">
      <header className="mx-auto mb-6 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 border-b border-[var(--cc-border)] pb-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--cc-accent)]">
            Codex Carnis · 52-Bone Rig Inspector
          </p>
          <h1 className="font-serif text-2xl font-semibold tracking-tight">
            Whole-Body 12-Joint Calibration Atlas
          </h1>
        </div>

        <Link
          href="/codex-carnis"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-strong)] px-4 py-1.5 font-mono text-xs font-semibold text-[var(--cc-ink)] transition hover:border-[var(--cc-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Codex Carnis
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--cc-muted)]">
            12 Canonical Z-Anatomy Study Joints
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
            {WHOLE_BODY_JOINT_ORDER.map((id) => {
              const j = WHOLE_BODY_JOINT_ATLAS[id];
              const active = id === selectedId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-[var(--cc-accent)] bg-[var(--cc-surface-strong)] font-semibold shadow-sm'
                      : 'border-[var(--cc-border)] bg-[var(--cc-surface)] hover:bg-[var(--cc-surface-strong)]'
                  }`}
                >
                  <div>
                    <div className="font-serif text-sm">{j.label}</div>
                    <div className="font-mono text-[9.5px] text-[var(--cc-muted)]">
                      {j.focusBonePrimary}
                      {j.focusBoneSecondary ? ` · ${j.focusBoneSecondary}` : ''}
                    </div>
                  </div>
                  <span className="rounded-full bg-[var(--cc-chip-bg)] px-2 py-0.5 font-mono text-[9.5px] text-[var(--cc-muted)]">
                    {j.sliders.length} DoF
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[var(--cc-border)] bg-[var(--cc-surface-strong)] p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cc-accent)]">
                  {spec.regionLabel}
                </p>
                <h2 className="font-serif text-xl font-semibold">
                  {spec.detailedTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopySpec}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cc-active-bg)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--cc-active-ink)]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied JSON' : 'Copy Spec'}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] p-3 font-mono text-[11px]">
              <div>
                <span className="block text-[9.5px] text-[var(--cc-muted)]">CAMERA YAW</span>
                <span>{spec.cameraYawDeg}°</span>
              </div>
              <div>
                <span className="block text-[9.5px] text-[var(--cc-muted)]">CAMERA PITCH</span>
                <span>{spec.cameraPitchDeg}°</span>
              </div>
              <div>
                <span className="block text-[9.5px] text-[var(--cc-muted)]">DISTANCE</span>
                <span>{spec.cameraDistance} m</span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-muted)]">
                AAOS Joint Sliders &amp; Hard-Stop Range
              </div>
              {spec.sliders.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between rounded-lg border border-[var(--cc-border)] px-3 py-2 font-mono text-xs"
                >
                  <span>{s.label}</span>
                  <span className="text-[var(--cc-muted)]">
                    {s.min}
                    {s.unit} .. {s.max}
                    {s.unit} (default {s.defaultValue}
                    {s.unit})
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[var(--cc-muted)]">
              <strong className="text-[var(--cc-ink)]">Study Base Pose:</strong>{' '}
              {spec.studyPoseNote}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--cc-muted)]">
              <strong className="text-[var(--cc-ink)]">Palpation:</strong>{' '}
              {spec.palpationCue}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
