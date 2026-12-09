'use client';

import React, { useEffect, useState } from 'react';
import { Pencil, Award, RotateCcw, Timer, CheckCircle2, X } from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  AngleId,
  NormalizedPoint,
  PencilGameMode,
  PlateSpec,
  WaxSealRecord,
} from '@/types/codexCarnis';

interface CrimsonPencilOverlayProps {
  plate: PlateSpec;
  angle: AngleId;
  mode: PencilGameMode;
  onModeChange: (next: PencilGameMode) => void;
  onSabotageChange: (sabotaged: boolean) => void;
  onBlindLockChange: (locked: boolean) => void;
  waxSeals: WaxSealRecord[];
  onEarnSeal: (record: WaxSealRecord) => void;
}

export function CrimsonPencilOverlay({
  plate,
  angle,
  mode,
  onModeChange,
  onSabotageChange,
  onBlindLockChange,
  waxSeals,
  onEarnSeal,
}: CrimsonPencilOverlayProps) {
  const invariantTargets = plate.landmarks.filter(
    (l) => l.invariant && l.angles.includes(angle),
  );

  // Blind X-Ray state
  const [guesses, setGuesses] = useState<NormalizedPoint[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15);

  // Forensic Autopsy state
  const [autopsySolved, setAutopsySolved] = useState(false);
  const [autopsyMissText, setAutopsyMissText] = useState<string | null>(null);

  useEffect(() => {
    setGuesses([]);
    setRevealed(false);
    setAccuracy(null);
    setSecondsLeft(15);
    setAutopsySolved(false);
    setAutopsyMissText(null);

    if (mode === 'blind-xray') {
      onBlindLockChange(true);
      onSabotageChange(false);
    } else if (mode === 'autopsy') {
      onBlindLockChange(false);
      onSabotageChange(Boolean(plate.forensicTrap));
    } else {
      onBlindLockChange(false);
      onSabotageChange(false);
    }
  }, [mode, plate.id, plate.forensicTrap, angle, onBlindLockChange, onSabotageChange]);

  // Optional 15-second Blind X-Ray countdown timer
  useEffect(() => {
    if (mode !== 'blind-xray' || !timerEnabled || revealed) return;
    if (secondsLeft <= 0) {
      finishBlindChallenge(guesses);
      return;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, timerEnabled, revealed, secondsLeft]);

  function finishBlindChallenge(currentGuesses: NormalizedPoint[]) {
    if (invariantTargets.length === 0) return;
    let totalScore = 0;
    for (let i = 0; i < invariantTargets.length; i += 1) {
      const target = invariantTargets[i]!;
      const guess = currentGuesses[i];
      if (!guess) continue;
      const dist = Math.hypot(guess.x - target.x, guess.y - target.y);
      const pinScore = Math.max(0, 100 - dist * 0.72);
      totalScore += pinScore;
    }
    const avg = Math.round(totalScore / invariantTargets.length);
    setAccuracy(avg);
    setRevealed(true);
    onBlindLockChange(false); // Unlock Master Loupe to sweep over true bone!
    studioFoley.playBrassClick();

    if (avg >= 80) {
      onEarnSeal({
        plateId: plate.id,
        bestAccuracy: avg,
        earnedAt: new Date().toISOString(),
      });
    }
  }

  function handleCanvasClick(e: React.PointerEvent<SVGSVGElement>) {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000);

    if (mode === 'blind-xray' && !revealed) {
      studioFoley.playGraphiteScratch(0.12);
      const next = [...guesses, { x, y }];
      setGuesses(next);
      if (next.length >= invariantTargets.length) {
        finishBlindChallenge(next);
      }
      return;
    }

    if (mode === 'autopsy' && plate.forensicTrap && !autopsySolved) {
      const { hotspot } = plate.forensicTrap;
      const dist = Math.hypot(x - hotspot.x, y - hotspot.y);
      if (dist <= hotspot.radius) {
        studioFoley.playPaperRip();
        setAutopsySolved(true);
        setAutopsyMissText(null);
        onSabotageChange(false); // Snap drawing dramatically back into clinical truth!
      } else {
        studioFoley.playBoneStopClack();
        setAutopsyMissText('Close — inspect the skeletal mechanics and circle the broken anatomical lie.');
      }
    }
  }

  const plateSeal = waxSeals.find((s) => s.plateId === plate.id);

  if (mode === 'off') {
    return (
      <>
        {/* Pressed Vermilion Wax Seal in Folio Margin if earned */}
        {plateSeal && (
          <div
            title={`Vermilion Wax Seal earned (${plateSeal.bestAccuracy}% Blind X-Ray accuracy)`}
            className="pointer-events-none absolute right-5 top-5 z-20 flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-brass-aged/80 bg-vermilion-bone text-vellum-warm shadow-[0_6px_18px_rgba(185,58,50,0.55)]"
          >
            <Award className="h-4 w-4" />
            <span className="font-mono text-[9px] font-bold">{plateSeal.bestAccuracy}%</span>
          </div>
        )}
      </>
    );
  }

  const nextTarget = invariantTargets[guesses.length];

  return (
    <div className="pointer-events-none absolute inset-0 z-25">
      {/* Interactive Crimson Pencil Capture Layer */}
      <svg
        viewBox="0 0 1000 1000"
        onPointerDown={handleCanvasClick}
        className={`absolute inset-0 h-full w-full ${
          (mode === 'blind-xray' && !revealed) || (mode === 'autopsy' && !autopsySolved)
            ? 'pointer-events-auto cursor-crosshair'
            : 'pointer-events-none'
        }`}
      >
        {/* Blind X-Ray Guesses + Reveal Offset Vectors */}
        {mode === 'blind-xray' &&
          guesses.map((g, idx) => {
            const target = invariantTargets[idx];
            return (
              <g key={idx}>
                {revealed && target && (
                  <>
                    <line
                      x1={g.x}
                      y1={g.y}
                      x2={target.x}
                      y2={target.y}
                      stroke="#B93A32"
                      strokeWidth={2.5}
                      strokeDasharray="5 4"
                    />
                    <circle
                      cx={target.x}
                      cy={target.y}
                      r={9}
                      fill="#4E7B61"
                      stroke="#F3ECE0"
                      strokeWidth={2}
                    />
                  </>
                )}
                <circle
                  cx={g.x}
                  cy={g.y}
                  r={8}
                  fill="#B93A32"
                  stroke="#F3ECE0"
                  strokeWidth={2}
                />
                <text
                  x={g.x + 12}
                  y={g.y + 4}
                  fill="#B93A32"
                  fontFamily="ui-monospace, monospace"
                  fontSize="14"
                  fontWeight="700"
                >
                  #{idx + 1}
                </text>
              </g>
            );
          })}

        {/* Forensic Autopsy Solved Circle */}
        {mode === 'autopsy' && plate.forensicTrap && autopsySolved && (
          <circle
            cx={plate.forensicTrap.hotspot.x}
            cy={plate.forensicTrap.hotspot.y}
            r={plate.forensicTrap.hotspot.radius}
            fill="rgba(78, 123, 97, 0.14)"
            stroke="#4E7B61"
            strokeWidth={4}
            strokeDasharray="10 6"
          />
        )}
      </svg>

      {/* Top HUD Banner for Active Crimson Pencil Mode */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="glass-pill pointer-events-auto absolute left-4 top-4 max-w-md rounded-xl p-3 text-vellum-warm shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-vermilion-bone">
            <Pencil className="h-3.5 w-3.5" />
            <span>
              {mode === 'blind-xray' ? 'Blind X-Ray Challenge' : 'Red-Pencil Forensic Autopsy'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onModeChange('off')}
            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-vellum-warm hover:bg-white/20"
          >
            <X className="h-3 w-3" /> Put Down Pencil
          </button>
        </div>

        {/* Blind X-Ray Prompt */}
        {mode === 'blind-xray' && (
          <div className="mt-2 space-y-2">
            {!revealed ? (
              <>
                <p className="text-xs text-vellum-warm/90">
                  Drop pin <strong>#{guesses.length + 1}</strong> on:{' '}
                  <span className="font-semibold text-apricot-fat">
                    {nextTarget?.name ?? 'All landmarks placed'}
                  </span>
                </p>
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-vellum-warm/70">
                    {guesses.length}/{invariantTargets.length} pinned · Skin Locked
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerEnabled((v) => !v);
                      setSecondsLeft(15);
                    }}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                      timerEnabled
                        ? 'bg-vermilion-bone text-white'
                        : 'bg-white/10 text-vellum-warm/75'
                    }`}
                  >
                    <Timer className="h-3 w-3" /> {timerEnabled ? `${secondsLeft}s` : '15s Timer'}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-base font-semibold">
                    Accuracy: {accuracy}%{' '}
                    {accuracy !== null && accuracy >= 80 ? '— Wax Seal Pressed!' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGuesses([]);
                      setRevealed(false);
                      setAccuracy(null);
                      setSecondsLeft(15);
                      onBlindLockChange(true);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-brass-aged px-2 py-0.5 font-mono text-[10px] font-semibold text-walnut-deep"
                  >
                    <RotateCcw className="h-3 w-3" /> Retry
                  </button>
                </div>
                <p className="text-[11px] text-vellum-warm/80">
                  Master Loupe unlocked — sweep over your crimson pins to inspect true bone beneath.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Forensic Autopsy Prompt */}
        {mode === 'autopsy' && (
          <div className="mt-2 space-y-2">
            {!plate.forensicTrap ? (
              <p className="text-xs text-vellum-warm/80">
                Forensic Autopsy traps are active on Plate I and Plate II. Switch plates to hunt anatomical lies.
              </p>
            ) : !autopsySolved ? (
              <>
                <p className="text-xs font-medium text-apricot-fat">
                  Sabotaged Folio Loaded: Find &amp; click the classic anatomy lie!
                </p>
                <p className="text-[11px] text-vellum-warm/80">
                  Hint: {plate.forensicTrap.title}
                </p>
                {autopsyMissText && (
                  <p className="text-[11px] text-vermilion-bone">{autopsyMissText}</p>
                )}
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sage-stab">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Anatomical Lie Exposed &amp; Snapped to Clinical Truth!</span>
                </div>
                <p className="text-[11px] text-vellum-warm/90">{plate.forensicTrap.truthSummary}</p>
                <button
                  type="button"
                  onClick={() => {
                    setAutopsySolved(false);
                    onSabotageChange(true);
                  }}
                  className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-mono text-[10px]"
                >
                  <RotateCcw className="h-3 w-3" /> Replay Trap
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
