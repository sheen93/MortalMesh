'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Copy,
  Check,
  CheckCircle2,
  CircleDashed,
} from '@/components/codex-carnis/CodexIcons';
import { SHOULDER_ARM_PACK } from '@/data/codex-carnis/shoulderArmPack';
import { loadPlateAssets } from '@/lib/codex-carnis/packLoader';
import { AnatomyStage } from '@/components/codex-carnis/AnatomyStage';
import type {
  AngleId,
  LoadedPlateAssets,
  PlateAssetKey,
  PlateId,
} from '@/types/codexCarnis';

const ALL_LAYER_KEYS: PlateAssetKey[] = [
  'skin_detailed',
  'skin_simple',
  'muscle_detailed',
  'muscle_simple',
  'skeleton_detailed',
  'skeleton_simple',
  'normal',
  'edge_map',
  'archive_1890',
];

export default function CodexCarnisStudioEditorPage() {
  const [plateId, setPlateId] = useState<PlateId>('plate-1');
  const [angle, setAngle] = useState<AngleId>('front');
  const [assets, setAssets] = useState<LoadedPlateAssets>({ images: {}, availableKeys: [] });
  const [picked, setPicked] = useState<{ x: number; y: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const plate = SHOULDER_ARM_PACK.plates.find((p) => p.id === plateId) ?? SHOULDER_ARM_PACK.plates[0]!;

  useEffect(() => {
    let active = true;
    void loadPlateAssets(SHOULDER_ARM_PACK, plateId, angle).then((res) => {
      if (active) setAssets(res);
    });
    return () => {
      active = false;
    };
  }, [plateId, angle]);

  function copyJsonSnippet() {
    if (!picked) return;
    const snippet = JSON.stringify(
      {
        id: 'new-landmark',
        name: 'New Anatomical Landmark',
        groupName: 'Region Group',
        x: picked.x,
        y: picked.y,
        angles: [angle],
        palpationCue: 'Add 1-line tactile self-palpation cue here.',
        edgeType: 'bone-hard',
        invariant: true,
      },
      null,
      2,
    );
    void navigator.clipboard.writeText(snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="flex min-h-dvh w-full flex-col bg-walnut-deep p-5 text-vellum-warm overflow-y-auto">
      <header className="mx-auto mb-4 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-brass-aged/30 pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-brass-aged">
            Creator Calibration Inspector
          </p>
          <h1 className="font-serif text-2xl font-semibold">
            Studio Editor — Normalized 0..1000 Coordinate &amp; Drop-In Pack Verifier
          </h1>
        </div>
        <Link
          href="/codex-carnis"
          className="inline-flex items-center gap-1.5 rounded-full border border-brass-aged/50 px-4 py-1.5 font-mono text-xs text-brass-aged hover:bg-brass-aged hover:text-walnut-deep"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Drafting Table
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Calibration Plate */}
        <div className="flex flex-col items-center lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {SHOULDER_ARM_PACK.plates.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPlateId(p.id);
                  setAngle(p.defaultAngle);
                  setPicked(null);
                }}
                className={`rounded-full px-3 py-1 font-mono text-xs ${
                  p.id === plateId
                    ? 'bg-brass-aged text-walnut-deep font-semibold'
                    : 'border border-white/15 text-vellum-warm/75'
                }`}
              >
                Plate {p.numeral}
              </button>
            ))}

            {plate.angles.length > 1 && (
              <div className="ml-2 flex gap-1">
                {plate.angles.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAngle(a.id)}
                    className={`rounded px-2 py-1 font-mono text-[11px] ${
                      angle === a.id ? 'bg-col-erase-blue text-white' : 'bg-white/10'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <AnatomyStage
            plateId={plateId}
            angle={angle}
            dof={{ elevationDeg: 24, elbowDeg: 28, pronationDeg: 18 }}
            loupe={{
              x: 500,
              y: 500,
              radius: 490,
              depth: 0.55,
              feather: 0.9,
              formDial: 100,
              mode: 'xray',
              pinned: true,
              activeSliceId: null,
            }}
            lamp={{ x: 890, y: 110, active: false }}
            physique="lean"
            gravity="relaxed"
            paperTheme="aged-vellum"
            assets={assets}
            swingProgress={0}
            sabotageActive={false}
            blindXrayLocked={false}
            showJointCascade={plateId === 'plate-1'}
            zoom={1}
            pan={{ x: 0, y: 0 }}
            onStageClickNormalized={setPicked}
          >
            <svg viewBox="0 0 1000 1000" className="h-full w-full">
              {plate.landmarks
                .filter((l) => l.angles.includes(angle))
                .map((l) => (
                  <g key={l.id}>
                    <circle cx={l.x} cy={l.y} r={6} fill="#B93A32" />
                    <text
                      x={l.x + 10}
                      y={l.y + 4}
                      fill="#1E1B18"
                      fontFamily="ui-monospace, monospace"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {l.id} ({l.x},{l.y})
                    </text>
                  </g>
                ))}
              {picked && (
                <g>
                  <line x1={picked.x} y1={0} x2={picked.x} y2={1000} stroke="#2E73B8" strokeWidth={1.5} strokeDasharray="6 4" />
                  <line x1={0} y1={picked.y} x2={1000} y2={picked.y} stroke="#2E73B8" strokeWidth={1.5} strokeDasharray="6 4" />
                  <circle cx={picked.x} cy={picked.y} r={9} fill="#2E73B8" stroke="#F3ECE0" strokeWidth={2} />
                </g>
              )}
            </svg>
          </AnatomyStage>
        </div>

        {/* Right: Telemetry, JSON Copy & Drop-In WebP Asset Status */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-brass-aged/35 bg-black/30 p-4">
            <h2 className="font-serif text-lg font-semibold text-brass-aged">
              Click Plate to Sample Coordinate
            </h2>
            <p className="mt-1 text-xs text-vellum-warm/70">
              Click anywhere on the plate to read exact <code>0..1000</code> normalized coordinates for{' '}
              <code>manifest.json</code> landmarks, joints, or forensic traps.
            </p>
            <div className="mt-3 flex items-center justify-between rounded-lg bg-walnut-deep px-3 py-2 font-mono text-sm">
              <span>
                {picked ? `x: ${picked.x},  y: ${picked.y}` : 'Click on plate…'}
              </span>
              <button
                type="button"
                disabled={!picked}
                onClick={copyJsonSnippet}
                className="inline-flex items-center gap-1 rounded bg-brass-aged px-2.5 py-1 text-xs font-semibold text-walnut-deep disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-brass-aged/35 bg-black/30 p-4">
            <h2 className="font-serif text-lg font-semibold text-brass-aged">
              Drop-In .webp Layer Detection
            </h2>
            <p className="mt-1 text-xs text-vellum-warm/70">
              Folder: <code>public/packs/shoulder-arm/plates/</code> ({assets.availableKeys.length}/9 custom plates detected for <code>{plateId}_{angle}</code>)
            </p>
            <ul className="mt-3 space-y-1.5 font-mono text-xs">
              {ALL_LAYER_KEYS.map((key) => {
                const present = assets.availableKeys.includes(key);
                return (
                  <li
                    key={key}
                    className="flex items-center justify-between rounded bg-white/5 px-2.5 py-1.5"
                  >
                    <span>
                      {plateId}_{angle}_{key}.webp
                    </span>
                    {present ? (
                      <span className="inline-flex items-center gap-1 text-sage-stab">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Custom WebP
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-vellum-warm/50">
                        <CircleDashed className="h-3.5 w-3.5" /> Procedural
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
