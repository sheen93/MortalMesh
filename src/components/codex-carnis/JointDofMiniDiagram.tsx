'use client';

import React from 'react';
import { AlertCircle } from '@/components/codex-carnis/CodexIcons';
import { JointDiagramSVG } from '@/components/codex-carnis/JointDiagramSVG';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import { computeShoulderRhythmTelemetry } from '@/lib/codex-carnis/wholeBodyJointPoser';
import type { JointDofValues, JointStudySpec } from '@/types/codexCarnis';

interface JointDofMiniDiagramProps {
  jointSpec: JointStudySpec;
  dofValues: JointDofValues;
  onChangeDof: (key: string, value: number) => void;
  compact?: boolean;
}

export function JointDofMiniDiagram({
  jointSpec,
  dofValues,
  onChangeDof,
  compact = false,
}: JointDofMiniDiagramProps) {
  const primarySlider = jointSpec.sliders[0];
  if (!primarySlider) return null;

  const primaryVal = dofValues[primarySlider.key] ?? primarySlider.defaultValue;
  const atPrimaryStop =
    primaryVal <= primarySlider.min || primaryVal >= primarySlider.max;

  const shoulderTelemetry =
    jointSpec.id === 'clavicle'
      ? computeShoulderRhythmTelemetry(dofValues.elevationDeg ?? 24)
      : null;

  const pronationVal =
    jointSpec.id === 'radius-ulna'
      ? (dofValues.pronationDeg ?? 18)
      : null;

  const pronationLabel =
    pronationVal === null
      ? null
      : pronationVal < 25
        ? 'Supinated'
        : pronationVal < 65
          ? 'Mid-Hammer'
          : 'Pronated';

  return (
    <div
      data-testid="joint-dof-mini-diagram"
      data-joint-id={jointSpec.id}
      className="rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface-strong)] p-2.5 text-[var(--cc-ink)] shadow-[0_6px_18px_rgba(0,0,0,0.08)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--cc-muted)]">
          {jointSpec.jointType}
        </span>
        <span
          data-testid="joint-primary-readout"
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            atPrimaryStop
              ? 'bg-[var(--cc-accent-soft)] text-[var(--cc-accent)]'
              : 'bg-[var(--cc-chip-bg)] text-[var(--cc-ink)]'
          }`}
        >
          {primaryVal}
          {primarySlider.unit}
          {atPrimaryStop ? ' · STOP' : ''}
        </span>
      </div>

      {shoulderTelemetry && (
        <div
          data-testid="shoulder-rhythm-telemetry"
          className="mt-1.5 flex flex-wrap items-center gap-1 font-mono text-[9.5px]"
        >
          <span className="rounded bg-[var(--cc-chip-bg)] px-1.5 py-0.5 font-semibold text-[var(--cc-ink)]">
            GH {shoulderTelemetry.ghDeg}°
          </span>
          <span className="rounded bg-[var(--cc-chip-bg)] px-1.5 py-0.5 font-semibold text-[var(--cc-ink)]">
            SCAP {shoulderTelemetry.scapDeg}°
          </span>
          <span className="rounded bg-[var(--cc-chip-bg)] px-1.5 py-0.5 font-semibold text-[var(--cc-ink)]">
            CLAV +{shoulderTelemetry.clavDeg}°
          </span>
          {shoulderTelemetry.atBoneStop && (
            <span className="rounded bg-[var(--cc-accent-soft)] px-1.5 py-0.5 font-bold text-[var(--cc-accent)]">
              180° BONE STOP
            </span>
          )}
        </div>
      )}

      {pronationLabel && (
        <div
          data-testid="forearm-crossover-badge"
          className="mt-1.5 flex flex-wrap items-center gap-1 font-mono text-[9.5px]"
        >
          <span className="rounded bg-[var(--cc-chip-bg)] px-1.5 py-0.5 font-semibold text-[var(--cc-ink)]">
            {pronationLabel} ({pronationVal}°)
          </span>
          {primaryVal <= 0 && (
            <span className="rounded bg-[var(--cc-accent-soft)] px-1.5 py-0.5 font-bold text-[var(--cc-accent)]">
              0° OLECRANON STOP
            </span>
          )}
        </div>
      )}

      <div className="mt-2 flex items-start gap-2.5">
        <JointDiagramSVG
          kind={jointSpec.schematicKind}
          deg={primaryVal}
          compact={compact}
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="truncate font-serif text-sm font-semibold leading-snug text-[var(--cc-ink)]">
            {jointSpec.label}
          </div>
          <div className="font-mono text-[9.5px] leading-tight text-[var(--cc-muted)]">
            {jointSpec.connectedBones.join(' → ')}
          </div>

          <div className="space-y-1.5 pt-0.5">
            {jointSpec.sliders.map((slider) => {
              const val = dofValues[slider.key] ?? slider.defaultValue;
              const atStop = val <= slider.min || val >= slider.max;
              return (
                <div key={slider.key} className="space-y-0.5">
                  <div className="flex items-center justify-between gap-1 font-mono text-[9.5px]">
                    <span className="truncate text-[var(--cc-muted)]">
                      {slider.label}
                    </span>
                    <span
                      className={`shrink-0 font-semibold ${
                        atStop ? 'text-[var(--cc-accent)]' : 'text-[var(--cc-ink)]'
                      }`}
                    >
                      {val}
                      {slider.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid={`joint-slider-${jointSpec.id}-${slider.key}`}
                    aria-label={`${jointSpec.label} — ${slider.label}`}
                    min={slider.min}
                    max={slider.max}
                    step={slider.step ?? 1}
                    value={val}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      if (nextVal <= slider.min || nextVal >= slider.max) {
                        studioFoley.playBoneStopClack();
                      }
                      onChangeDof(slider.key, nextVal);
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[var(--cc-accent)]"
                  />
                  <div className="flex justify-between font-mono text-[8.5px] text-[var(--cc-muted)]">
                    <span>
                      {slider.min}
                      {slider.unit}
                    </span>
                    <span>
                      {slider.max}
                      {slider.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-1.5 flex items-start gap-1 text-[10px] leading-snug text-[var(--cc-muted)]">
        {atPrimaryStop && (
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-[var(--cc-accent)]" />
        )}
        <span>{jointSpec.hardStopNote}</span>
      </p>
    </div>
  );
}
