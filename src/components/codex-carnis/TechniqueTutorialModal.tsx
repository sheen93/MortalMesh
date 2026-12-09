'use client';

import React, { useState } from 'react';
import { X, Archive, ChevronRight } from '@/components/codex-carnis/CodexIcons';
import { TECHNIQUE_ORDER, TECHNIQUE_SPECS } from '@/data/codex-carnis/techniqueTutorials';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { LoadedPlateAssets, PlateId, TechniqueKey } from '@/types/codexCarnis';

interface TechniqueTutorialModalProps {
  open: boolean;
  initialTechnique: TechniqueKey;
  plateId: PlateId;
  assets: LoadedPlateAssets;
  onClose: () => void;
  onApplyToCanvas: (key: TechniqueKey) => void;
}

export function TechniqueTutorialModal({
  open,
  initialTechnique,
  plateId,
  assets,
  onClose,
  onApplyToCanvas,
}: TechniqueTutorialModalProps) {
  const [activeKey, setActiveKey] = useState<TechniqueKey>(initialTechnique);
  const [stage, setStage] = useState<1 | 2 | 3>(1);
  const [step, setStep] = useState<number>(3);
  const [archiveFlapOpen, setArchiveFlapOpen] = useState(false);

  if (!open) return null;

  const spec = TECHNIQUE_SPECS[activeKey];
  const strokes = spec.plateStrokes[plateId].filter((s) => s.step <= step);
  const currentStepStroke = spec.plateStrokes[plateId].find((s) => s.step === step);
  const archiveImage = assets.images.archive_1890;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-brass-aged/50 bg-walnut-deep text-vellum-warm shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-brass-aged/25 px-5 py-3.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-aged">
              Core Drawing Masterclasses
            </p>
            <h2 className="font-serif text-2xl font-semibold tracking-wide">
              {spec.name}{' '}
              <span className="text-sm font-normal text-vellum-warm/65">— {spec.era}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* 1890 Archive Comparison Corner Flap Toggle */}
            <button
              type="button"
              onClick={() => {
                studioFoley.playPaperRip();
                setArchiveFlapOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] transition ${
                archiveFlapOpen
                  ? 'border-brass-aged bg-brass-aged text-walnut-deep font-semibold'
                  : 'border-brass-aged/40 text-brass-aged hover:bg-brass-aged/15'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              <span>1890 Archive Flap</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-vellum-warm/70 hover:bg-white/10 hover:text-vellum-warm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Technique Tabs + Stage Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-5 py-2.5">
          <div className="flex gap-1.5">
            {TECHNIQUE_ORDER.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  studioFoley.playBrassClick();
                  setActiveKey(k);
                }}
                className={`rounded-full px-3 py-1 font-sans text-xs font-medium transition ${
                  activeKey === k
                    ? 'bg-brass-aged text-walnut-deep font-semibold'
                    : 'bg-white/5 text-vellum-warm/80 hover:bg-white/15'
                }`}
              >
                {TECHNIQUE_SPECS[k].name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 font-mono text-[10px]">
            {([1, 2, 3] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStage(s)}
                className={`rounded-md px-2.5 py-1 transition ${
                  stage === s
                    ? 'bg-col-erase-blue text-white'
                    : 'bg-white/5 text-vellum-warm/70 hover:bg-white/10'
                }`}
              >
                {s === 1 ? '1. Philosophy' : s === 2 ? '2. Primitives' : '3. 5-Step Scrubber'}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="relative grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {/* Left: Pedagogical Content */}
          <div className="flex flex-col justify-between space-y-4">
            {stage === 1 && (
              <div className="space-y-3">
                <h3 className="font-serif text-xl font-semibold text-brass-aged">
                  Stage 1 — Core Philosophy
                </h3>
                <p className="text-sm leading-relaxed text-vellum-warm/90">{spec.philosophy}</p>
                <div className="rounded-xl border border-vermilion-bone/40 bg-vermilion-bone/10 p-3 text-xs text-vellum-warm/90">
                  <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-apricot-fat">
                    Dr. Altheia · Clinical Truth vs. Stylization
                  </div>
                  {spec.clinicalWhisper}
                </div>
              </div>
            )}

            {stage === 2 && (
              <div className="space-y-3">
                <h3 className="font-serif text-xl font-semibold text-brass-aged">
                  Stage 2 — Signature Primitives
                </h3>
                <ul className="space-y-2.5 text-sm text-vellum-warm/90">
                  {spec.signaturePrimitives.map((prim, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-white/5 p-2.5"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brass-aged/25 font-mono text-[10px] text-brass-aged">
                        {idx + 1}
                      </span>
                      <span>{prim}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {stage === 3 && (
              <div className="space-y-3">
                <h3 className="font-serif text-xl font-semibold text-brass-aged">
                  Stage 3 — Live 5-Step Pose Scrubber
                </h3>
                <div className="space-y-1.5">
                  {spec.stepLabels.map((label, idx) => {
                    const num = idx + 1;
                    const active = step === num;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          studioFoley.playGraphiteScratch(0.18);
                          setStep(num);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                          active
                            ? 'border-col-erase-blue bg-col-erase-blue/25 text-white'
                            : 'border-white/10 bg-white/5 text-vellum-warm/80 hover:bg-white/10'
                        }`}
                      >
                        <span>{label}</span>
                        <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                      </button>
                    );
                  })}
                </div>
                {currentStepStroke && (
                  <p className="rounded-lg border border-brass-aged/30 bg-black/30 p-2.5 text-xs italic text-vellum-warm/85">
                    {currentStepStroke.marginNote}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex gap-2">
                {stage < 3 && (
                  <button
                    type="button"
                    onClick={() => setStage((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
                    className="rounded-full border border-brass-aged/50 px-3.5 py-1.5 font-mono text-xs text-brass-aged hover:bg-brass-aged/15"
                  >
                    Next Stage →
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  onApplyToCanvas(activeKey);
                  onClose();
                }}
                className="rounded-full bg-brass-aged px-4 py-1.5 font-sans text-xs font-semibold text-walnut-deep transition hover:brightness-110"
              >
                Overlay {spec.shortTitle} on Drafting Table
              </button>
            </div>
          </div>

          {/* Right: Live Interactive Parchment Preview */}
          <div className="relative overflow-hidden rounded-xl border border-brass-aged/40 bg-vellum-warm p-3 text-iron-gall">
            <div className="vellum-grain pointer-events-none absolute inset-0" />
            <div className="relative flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-iron-gall/70">
              <span>Live Construction Preview · {plateId.toUpperCase()}</span>
              <span>Step {step}/5</span>
            </div>

            <svg viewBox="0 0 1000 1000" className="relative mx-auto aspect-square w-full max-w-[360px]">
              {/* Subtle reference silhouette */}
              <circle cx="560" cy="310" r="46" fill="none" stroke="rgba(30,27,24,0.12)" strokeWidth="2" />
              <line x1="365" y1="268" x2="564" y2="252" stroke="rgba(185,58,50,0.28)" strokeWidth="4" />
              {strokes.map((stroke) => (
                <path
                  key={`${stroke.id}-${step}`}
                  d={stroke.d}
                  fill="none"
                  stroke={stroke.strokeColor}
                  strokeWidth={stroke.strokeWidth * 1.35}
                  strokeDasharray={stroke.dashArray}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={stroke.dashArray ? '' : 'animate-codex-stroke'}
                />
              ))}
            </svg>

            <div className="relative mt-2 flex items-center gap-2">
              <span className="font-mono text-[10px] text-iron-gall/70">Step</span>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={step}
                onChange={(e) => {
                  studioFoley.playGraphiteScratch(0.14);
                  setStep(Number(e.target.value));
                }}
                className="h-1 flex-1 accent-col-erase-blue"
              />
            </div>

            {/* 1890 Archive Comparison Corner Flap */}
            {archiveFlapOpen && (
              <div className="absolute inset-3 z-20 flex flex-col justify-between rounded-lg border-2 border-brass-aged bg-[#EFE4D1] p-3 text-iron-gall shadow-2xl">
                <div className="flex items-center justify-between border-b border-iron-gall/20 pb-1.5">
                  <span className="font-serif text-sm font-semibold">
                    1890 Archive — Paul Richer / Wellcome Engraving
                  </span>
                  <button
                    type="button"
                    onClick={() => setArchiveFlapOpen(false)}
                    className="font-mono text-[10px] text-vermilion-bone hover:underline"
                  >
                    Fold Back
                  </button>
                </div>

                {archiveImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={archiveImage.src}
                    alt="1890 archival anatomical engraving"
                    className="my-2 max-h-60 w-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <div className="my-2 flex flex-1 flex-col items-center justify-center rounded border border-dashed border-iron-gall/30 bg-[#E8D9BF]/60 p-4 text-center">
                    <svg viewBox="0 0 220 140" className="mb-2 h-28 w-44 opacity-80">
                      <path
                        d="M35,45 Q110,20 185,48 M165,48 C178,78 166,112 145,130 M50,50 L62,126"
                        fill="none"
                        stroke="#1E1B18"
                        strokeWidth="1.6"
                      />
                      <path
                        d="M70,58 L148,58 M74,66 L146,66 M78,74 L142,74 M84,82 L138,82"
                        stroke="#1E1B18"
                        strokeWidth="0.7"
                        opacity="0.55"
                      />
                    </svg>
                    <p className="font-serif text-xs font-semibold">
                      Pl. XIV · Anatomie Artistique (1890) — Ready for Drop-In Engraving
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-iron-gall/70">
                      Drop <code>{plateId}_*_archive_1890.webp</code> into{' '}
                      <code>public/packs/shoulder-arm/plates/</code> to display your own scan here.
                    </p>
                  </div>
                )}

                <p className="text-[11px] italic text-iron-gall/80">
                  Compare classical copperplate surface landmarks against modern biomechanical construction.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
