'use client';

import { STUDIO_THEMES } from '@/data/studioThemes';
import { computeCoupledClavicleElevationDeg } from '@/rig/kineticCoupling';
import type { StudioThemeId } from '@/types/anatomy';
import {
  CODEX_VISUAL_STEPS,
  type CodexScrubberSpec,
  type CodexVisualStep,
} from '@/types/codex';

export interface LivingPlateControlsProps {
  studioTheme: StudioThemeId;
  activeStep: CodexVisualStep;
  scrubber: CodexScrubberSpec;
  scrubberValue: number;
  isCompact?: boolean;
  showStep3LayerToggle?: boolean;
  step3AllLayersFull?: boolean;
  onToggleStep3AllLayersFull?: () => void;
  onSelectStep: (step: CodexVisualStep) => void;
  onChangeScrubber: (value: number) => void;
}

export function LivingPlateControls({
  studioTheme,
  activeStep,
  scrubber,
  scrubberValue,
  isCompact = false,
  showStep3LayerToggle = false,
  step3AllLayersFull = false,
  onToggleStep3AllLayersFull,
  onSelectStep,
  onChangeScrubber,
}: LivingPlateControlsProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const isDark = studioTheme === 'dark';
  const coupledClavicleDeg =
    scrubber.kind === 'shoulder-elevation'
      ? computeCoupledClavicleElevationDeg(scrubberValue)
      : null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {/* 4-Step Living Machine Plate Stepper */}
      <div
        role="group"
        aria-label="Living Machine 4-Step Plate Progression"
        className={`inline-flex items-center rounded-xl p-0.5 ${ui.segmentedTrack}`}
      >
        {CODEX_VISUAL_STEPS.map((meta) => {
          const active = meta.step === activeStep;
          return (
            <button
              key={meta.step}
              type="button"
              data-testid={`codex-step-${meta.step}`}
              title={meta.description}
              onClick={() => onSelectStep(meta.step)}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
                active ? ui.segmentedItemActive : ui.segmentedItem
              }`}
            >
              {isCompact ? `${meta.step}.${meta.shortLabel.split(' ')[1]}` : meta.shortLabel}
            </button>
          );
        })}
      </div>

      {activeStep === 3 && showStep3LayerToggle && onToggleStep3AllLayersFull && (
        <button
          type="button"
          data-testid="codex-step3-all-layers-toggle"
          aria-pressed={step3AllLayersFull}
          title={
            step3AllLayersFull
              ? 'Show regional chapter emphasis (primary muscles 100%, secondary 28%)'
              : 'Show all 6 sculpted Écorché layers at 100%'
          }
          onClick={onToggleStep3AllLayersFull}
          className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
            step3AllLayersFull
              ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
              : isDark
                ? 'border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                : 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
          }`}
        >
          {step3AllLayersFull ? 'All 6 · 100%' : 'Chapter Focus'}
        </button>
      )}

      {/* 1-Axis Biomechanical Scrubber */}
      <div
        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1 ${ui.card}`}
      >
        <span
          className={`text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${ui.textSecondary}`}
        >
          {scrubber.label}
        </span>
        <input
          type="range"
          data-testid="codex-scrubber-slider"
          aria-label={scrubber.label}
          min={scrubber.min}
          max={scrubber.max}
          step={scrubber.step ?? 1}
          value={scrubberValue}
          onChange={(e) => onChangeScrubber(Number(e.target.value))}
          className="h-1.5 w-24 sm:w-28 accent-blue-600 cursor-pointer"
        />
        <span
          data-testid="codex-scrubber-readout"
          className={`font-mono text-[10.5px] font-semibold whitespace-nowrap ${ui.textPrimary}`}
        >
          {Math.round(scrubberValue)}
          {scrubber.unit}
        </span>
        {coupledClavicleDeg !== null && (
          <span
            data-testid="codex-clavicle-readout"
            className="rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-500 whitespace-nowrap"
          >
            Clav +{coupledClavicleDeg.toFixed(1)}°
          </span>
        )}
      </div>
    </div>
  );
}
