'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ProjectedBonePoint } from '@/components/codex/GuruShorthand3DOverlay';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  CodexProgressState,
  RouletteSessionState,
} from '@/types/codex';
import type { PadBridge } from '@/types/padBridge';
import { getRouletteDailySummary } from '@/utils/codexProgress';
import { playSoftBell } from '@/utils/studioChime';

export interface DailyRedlineRouletteProps {
  session: RouletteSessionState;
  progress: CodexProgressState;
  studioTheme: StudioThemeId;
  audioMuted: boolean;
  isCompact: boolean;
  paneWidth: number;
  paneHeight: number;
  recomputeKey: string;
  padBridge: PadBridge | null;
  projectBonePoint: (
    boneName: string,
    offset?: [number, number, number]
  ) => ProjectedBonePoint | null;
  onCenterCamera: () => void;
  onRevealRound: (
    hitTier: 'bullseye' | 'hit' | 'timeout',
    spotElapsedSec: number
  ) => void;
  onEnterDrawBeat: () => void;
  onCompleteRound: (strokesDrawn: number) => void;
  onSaveRoundStudy: (roundIndex: number) => Promise<void> | void;
  onExportStudyCard: (roundIndex?: number) => void;
  onPlayBlitz: () => void;
  onExit: () => void;
}

const BEAT_A_DURATION_SEC = 20;
const BEAT_B_DURATION_SEC = 10;

export function DailyRedlineRoulette({
  session,
  progress,
  studioTheme,
  audioMuted,
  isCompact,
  paneWidth,
  paneHeight,
  recomputeKey,
  padBridge,
  projectBonePoint,
  onCenterCamera,
  onRevealRound,
  onEnterDrawBeat,
  onCompleteRound,
  onSaveRoundStudy,
  onExportStudyCard,
  onPlayBlitz,
  onExit,
}: DailyRedlineRouletteProps) {
  const isLightTheme = studioTheme === 'light';
  const activeTrap = session.traps[session.roundIndex] ?? session.traps[0];

  const [zenUntimed, setZenUntimed] = useState(false);
  const [timeLeftSec, setTimeLeftSec] = useState(BEAT_A_DURATION_SEC);
  const [hintRequested, setHintRequested] = useState(false);
  const [missRing, setMissRing] = useState<{ x: number; y: number } | null>(null);
  const [strokesDrawn, setStrokesDrawn] = useState(0);
  const [trapToggleByRound, setTrapToggleByRound] = useState<Record<number, boolean>>({});
  const [savedRounds, setSavedRounds] = useState<Record<number, boolean>>({});
  const [savingIdx, setSavingIdx] = useState<number | null>(null);

  const revealAdvanceTimerRef = useRef<number | null>(null);
  const strokesDrawnRef = useRef(0);
  strokesDrawnRef.current = strokesDrawn;
  const timeoutFiredKeyRef = useRef<string>('');

  const beatKey = `${session.mode}:${session.roundIndex}:${session.beat}:${session.isRevealed ? 'rev' : 'live'}`;

  // Reset per-round & per-beat transient UI cleanly
  useEffect(() => {
    setMissRing(null);
    timeoutFiredKeyRef.current = '';
    if (session.beat === 'spot' && !session.isRevealed) {
      setHintRequested(false);
      setTimeLeftSec(BEAT_A_DURATION_SEC);
      setStrokesDrawn(0);
    } else if (session.beat === 'draw') {
      setTimeLeftSec(BEAT_B_DURATION_SEC);
      setStrokesDrawn(padBridge?.getStrokeTelemetry().totalStrokes ?? 0);
    }
  }, [session.mode, session.roundIndex, session.beat, session.isRevealed, padBridge]);

  // Reset podium per-run badges when a brand new session starts
  useEffect(() => {
    if (session.roundIndex === 0 && session.beat === 'spot' && session.results.length === 0) {
      setTrapToggleByRound({});
      setSavedRounds({});
    }
  }, [session.mode, session.roundIndex, session.beat, session.results.length]);

  // 1 Hz purely-DOM countdown timer (0 idle WebGL draw calls!)
  useEffect(() => {
    if (zenUntimed || session.beat === 'podium') return undefined;
    if (session.beat === 'spot' && session.isRevealed) return undefined;

    const activeBeatKey = `${session.mode}:${session.roundIndex}:${session.beat}`;
    let localRemaining =
      session.beat === 'draw' ? BEAT_B_DURATION_SEC : BEAT_A_DURATION_SEC;

    const timer = window.setInterval(() => {
      localRemaining = Math.max(0, localRemaining - 1);
      setTimeLeftSec(localRemaining);
      if (localRemaining <= 0) {
        window.clearInterval(timer);
        if (timeoutFiredKeyRef.current === activeBeatKey) return;
        timeoutFiredKeyRef.current = activeBeatKey;
        if (session.beat === 'spot') {
          onRevealRound('timeout', BEAT_A_DURATION_SEC);
        } else if (session.beat === 'draw') {
          onCompleteRound(strokesDrawnRef.current);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    zenUntimed,
    session.mode,
    session.beat,
    session.isRevealed,
    session.roundIndex,
    onRevealRound,
    onCompleteRound,
  ]);

  // Auto-transition from reveal card into Beat B (1.8s) unless skipped manually
  useEffect(() => {
    if (revealAdvanceTimerRef.current) {
      window.clearTimeout(revealAdvanceTimerRef.current);
      revealAdvanceTimerRef.current = null;
    }
    if (session.beat === 'spot' && session.isRevealed) {
      revealAdvanceTimerRef.current = window.setTimeout(() => {
        onEnterDrawBeat();
      }, 1850);
    }
    return () => {
      if (revealAdvanceTimerRef.current) {
        window.clearTimeout(revealAdvanceTimerRef.current);
        revealAdvanceTimerRef.current = null;
      }
    };
  }, [session.beat, session.isRevealed, session.roundIndex, onEnterDrawBeat]);

  // Subscribe to Pad Vellum stroke telemetry during Beat B (0 idle WebGL draws!)
  useEffect(() => {
    if (session.beat !== 'draw' || !padBridge) return undefined;
    setStrokesDrawn(padBridge.getStrokeTelemetry().totalStrokes);
    const unsub = padBridge.subscribeTelemetry((telemetry) => {
      setStrokesDrawn(telemetry.totalStrokes);
    });
    return unsub;
  }, [session.beat, padBridge]);

  const targetProj = useMemo(() => {
    void recomputeKey;
    if (!activeTrap || session.beat === 'podium') return null;
    return projectBonePoint(activeTrap.targetBoneName, activeTrap.targetOffset);
  }, [activeTrap, session.beat, projectBonePoint, recomputeKey]);

  // Attach non-interfering 3D joint tap detector during Beat A (orbit stays 100% unlocked)
  useEffect(() => {
    if (session.beat !== 'spot' || session.isRevealed || !activeTrap) {
      return undefined;
    }
    const paneEl = document.querySelector(
      '[data-testid="studio-3d-pane"]'
    ) as HTMLElement | null;
    if (!paneEl) return undefined;

    let downPos: { x: number; y: number; time: number } | null = null;
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      downPos = { x: ev.clientX, y: ev.clientY, time: Date.now() };
    };
    const onUp = (ev: PointerEvent) => {
      if (!downPos) return;
      const dragDist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      const tapMs = Date.now() - downPos.time;
      downPos = null;
      if (dragDist > 10 || tapMs > 420) return;

      const proj = projectBonePoint(
        activeTrap.targetBoneName,
        activeTrap.targetOffset
      );
      if (!proj?.visible) return;
      const rect = paneEl.getBoundingClientRect();
      const localX = ev.clientX - rect.left;
      const localY = ev.clientY - rect.top;
      const d = Math.hypot(localX - proj.x, localY - proj.y);
      const hitRadius = activeTrap.hitRadiusPx ?? 56;
      const elapsedSec = Math.max(
        1,
        Math.min(BEAT_A_DURATION_SEC, BEAT_A_DURATION_SEC - timeLeftSec)
      );

      if (d <= hitRadius) {
        if (!audioMuted) playSoftBell('complete');
        const tier: 'bullseye' | 'hit' = d <= 30 ? 'bullseye' : 'hit';
        onRevealRound(tier, elapsedSec);
      } else {
        if (!audioMuted) playSoftBell('tick');
        setMissRing({ x: localX, y: localY });
        setHintRequested(true);
      }
    };

    paneEl.addEventListener('pointerdown', onDown, true);
    paneEl.addEventListener('pointerup', onUp, true);
    return () => {
      paneEl.removeEventListener('pointerdown', onDown, true);
      paneEl.removeEventListener('pointerup', onUp, true);
    };
  }, [
    activeTrap,
    audioMuted,
    onRevealRound,
    projectBonePoint,
    session.beat,
    session.isRevealed,
    timeLeftSec,
  ]);

  const totalScore = useMemo(
    () => session.results.reduce((sum, r) => sum + r.score, 0),
    [session.results]
  );

  const tx = targetProj?.visible && targetProj.inBounds ? targetProj.x : null;
  const ty = targetProj?.visible && targetProj.inBounds ? targetProj.y : null;

  const elapsedSpot = BEAT_A_DURATION_SEC - timeLeftSec;
  const showRadarHint =
    session.beat === 'spot' &&
    !session.isRevealed &&
    (hintRequested || elapsedSpot >= 5);

  const hudSurface = isLightTheme
    ? 'border-black/15 bg-[#F4F4F2]/95 text-[#18181B] shadow-md'
    : 'border-white/15 bg-[#111214]/95 text-[#F2EAD8] shadow-xl';
  const cardSurface = isLightTheme
    ? 'border-black/15 bg-[#F4F4F2]/95 text-[#18181B] shadow-xl'
    : 'border-white/15 bg-[#111214]/95 text-[#F2EAD8] shadow-2xl';
  const mutedText = isLightTheme ? 'text-[#52525B]' : 'text-[#A1A1AA]';
  const ctrlBtn = isLightTheme
    ? 'border-black/15 bg-black/[0.05] text-[#18181B] hover:bg-black/[0.1]'
    : 'border-white/15 bg-white/[0.06] text-[#F2EAD8] hover:bg-white/[0.12]';
  const primaryBtn = isLightTheme
    ? 'bg-[#18181B] text-[#F4F4F2] hover:bg-[#27272A]'
    : 'bg-[#F2EAD8] text-[#111214] hover:bg-white';

  const durationSec =
    session.beat === 'draw' ? BEAT_B_DURATION_SEC : BEAT_A_DURATION_SEC;
  const roundLabel = `0${Math.min(3, session.roundIndex + 1)}/03`;
  const dailySummary = useMemo(
    () => getRouletteDailySummary(progress, session.dateSeedIso),
    [progress, session.dateSeedIso]
  );

  return (
    <div
      data-testid="roulette-overlay"
      data-beat={session.beat}
      data-round-index={session.roundIndex}
      data-roulette-target-x={tx !== null ? Math.round(tx) : undefined}
      data-roulette-target-y={ty !== null ? Math.round(ty) : undefined}
      className="pointer-events-none fixed inset-0 z-[54] select-none"
    >
      {/* Pure CSS keyframe countdown rule — 0 React frames & 0 WebGL draws */}
      <style>{`
        @keyframes rouletteBarShrink {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>

      {/* Single-Row 36px Architectural Top HUD */}
      <header
        data-testid="roulette-top-hud"
        className={`pointer-events-auto fixed inset-x-0 top-0 z-[56] flex h-9 items-center justify-between gap-2 border-b px-2.5 sm:px-4 backdrop-blur-xl ${hudSurface}`}
      >
        <div
          data-testid="roulette-hud-left"
          className="flex min-w-0 shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider"
        >
          <span className="hidden sm:inline text-[#E5A93C]">ROULETTE //</span>
          <span>RND {roundLabel}</span>
          <span
            className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
              session.mode === 'daily'
                ? 'border-[#E5A93C]/50 bg-[#E5A93C]/15 text-[#E5A93C]'
                : 'border-current/20 opacity-85'
            }`}
          >
            {session.mode === 'daily' ? 'DAILY' : 'BLITZ'}
          </span>
        </div>

        {session.beat !== 'podium' ? (
          <div
            data-testid="roulette-hud-center"
            className="flex min-w-[76px] max-w-[200px] flex-1 items-center gap-1.5"
          >
            <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-current/15">
              <div
                key={beatKey}
                style={{
                  transformOrigin: 'left center',
                  animation: zenUntimed
                    ? 'none'
                    : `rouletteBarShrink ${durationSec}s linear forwards`,
                  animationPlayState:
                    zenUntimed || (session.beat === 'spot' && session.isRevealed)
                      ? 'paused'
                      : 'running',
                }}
                className={`h-full w-full rounded-full ${
                  session.beat === 'draw' ? 'bg-[#D9433A]' : 'bg-[#E5A93C]'
                }`}
              />
            </div>
            <span
              data-testid="roulette-timer-readout"
              className="w-10 shrink-0 text-right font-mono text-[10px] font-bold tabular-nums"
            >
              {zenUntimed ? 'ZEN' : `00:${String(timeLeftSec).padStart(2, '0')}`}
            </span>
          </div>
        ) : (
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
            RUN COMPLETE // SCORECARD
          </span>
        )}

        <div
          data-testid="roulette-hud-right"
          className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]"
        >
          <span
            data-testid="roulette-score-readout"
            className="hidden min-[400px]:inline font-bold tabular-nums"
          >
            PTS {totalScore}
          </span>
          {session.beat !== 'podium' && (
            <button
              type="button"
              data-testid="roulette-zen-toggle"
              aria-pressed={zenUntimed}
              onClick={() => setZenUntimed((z) => !z)}
              className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold uppercase transition ${
                zenUntimed
                  ? 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]'
                  : ctrlBtn
              }`}
            >
              Zen
            </button>
          )}
          <button
            type="button"
            data-testid="roulette-exit-btn"
            aria-label="Exit Redline Roulette"
            onClick={onExit}
            className={`flex h-6 w-6 items-center justify-center rounded border text-xs font-bold transition ${ctrlBtn}`}
          >
            ×
          </button>
        </div>
      </header>

      {/* BEAT A: SVG Pass-through Radar Hint & Miss Feedback (0 idle WebGL draws) */}
      {session.beat === 'spot' && (
        <>
          <div
            style={{ top: '36px' }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-[50] overflow-hidden"
          >
            {missRing && (
              <div
                style={{
                  left: `${Math.round(missRing.x - 14)}px`,
                  top: `${Math.round(missRing.y - 14)}px`,
                }}
                className="pointer-events-none absolute h-7 w-7 rounded-full border-2 border-[#D9433A] opacity-85"
              />
            )}

            {showRadarHint && tx !== null && ty !== null && (
              <div
                data-testid="roulette-radar-hint"
                style={{
                  left: `${Math.round(tx - 32)}px`,
                  top: `${Math.round(ty - 32)}px`,
                }}
                className="pointer-events-none absolute flex h-16 w-16 items-center justify-center"
              >
                <span
                  style={{ animationDuration: '1200ms', animationIterationCount: 3 }}
                  className="absolute inset-0 rounded-full border border-dashed border-[#E5A93C] animate-ping motion-reduce:animate-none"
                />
                <span className="h-11 w-11 rounded-full border border-[#E5A93C]/80" />
              </div>
            )}
          </div>

          {/* Non-occluding Beat A Callout Card */}
          <div
            data-testid="roulette-beat-a-hud"
            style={{
              bottom: isCompact ? '12px' : '16px',
              width: isCompact
                ? `${Math.min(320, Math.max(240, paneWidth - 20))}px`
                : '348px',
            }}
            className={`pointer-events-auto fixed left-2.5 sm:left-4 z-[55] rounded-lg border p-2.5 backdrop-blur-md ${cardSurface}`}
          >
            {!session.isRevealed ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                    01 // SPOT &amp; SNAP FLAW
                  </span>
                  <div className="flex items-center gap-1">
                    {targetProj && !targetProj.inBounds && (
                      <button
                        type="button"
                        onClick={onCenterCamera}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${ctrlBtn}`}
                      >
                        Center
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="roulette-hint-btn"
                      onClick={() => setHintRequested(true)}
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                        showRadarHint
                          ? 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]'
                          : ctrlBtn
                      }`}
                    >
                      Hint
                    </button>
                  </div>
                </div>
                <p className="text-xs font-semibold leading-snug">
                  Orbit or tap the broken anatomical joint ({activeTrap.region}).
                </p>
                <div className={`font-mono text-[9.5px] ${mutedText}`}>
                  Trap {activeTrap.number}/18 · Tap directly on the 3D Écorché
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                      session.lastHitTier === 'timeout'
                        ? 'text-[#D9433A]'
                        : 'text-[#E5A93C]'
                    }`}
                  >
                    {session.lastHitTier === 'bullseye'
                      ? 'BULLSEYE SNAP // +100'
                      : session.lastHitTier === 'hit'
                        ? 'CLINICAL HIT // +80'
                        : 'AUTO-REVEAL // STUDY FIX'}
                  </span>
                  <span className={`font-mono text-[9.5px] ${mutedText}`}>
                    {activeTrap.title}
                  </span>
                </div>
                <p
                  data-testid="roulette-guru-rule"
                  className="text-xs font-semibold leading-snug"
                >
                  {activeTrap.guruRule}
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    data-testid="roulette-start-draw-btn"
                    onClick={() => {
                      if (revealAdvanceTimerRef.current) {
                        window.clearTimeout(revealAdvanceTimerRef.current);
                        revealAdvanceTimerRef.current = null;
                      }
                      onEnterDrawBeat();
                    }}
                    className={`rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
                  >
                    Draw Redline (10s) →
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* BEAT B: 10-Second Vellum Redline Sprint HUD */}
      {session.beat === 'draw' && (
        <div
          data-testid="roulette-beat-b-hud"
          style={{
            bottom: isCompact ? '68px' : '74px',
            maxHeight: `${Math.max(140, paneHeight - 96)}px`,
          }}
          className={`pointer-events-auto fixed left-2.5 right-2.5 sm:left-3.5 sm:right-auto sm:w-[348px] z-[55] rounded-lg border p-2.5 backdrop-blur-md ${cardSurface}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D9433A]">
              02 // LOCK IT IN ({strokesDrawn}/1 STROKES)
            </span>
            <span className="font-mono text-[9.5px] font-bold text-[#E5A93C]">
              VELLUM REDLINE
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold leading-snug">
            {activeTrap.drawPrompt}
          </p>
          <p className={`mt-0.5 font-mono text-[10px] ${mutedText}`}>
            Rule: {activeTrap.guruRule}
          </p>
          <div className="mt-2 flex items-center justify-end gap-1.5">
            <button
              type="button"
              data-testid="roulette-lock-stroke-btn"
              onClick={() => onCompleteRound(strokesDrawnRef.current)}
              className={`rounded px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
            >
              {session.roundIndex < 2 ? 'Lock Stroke →' : 'Finish Run →'}
            </button>
          </div>
        </div>
      )}

      {/* END-OF-RUN SCORECARD & TRAP/FIX PODIUM */}
      {session.beat === 'podium' && (
        <section
          data-testid="roulette-podium"
          style={{ top: '36px' }}
          className={`pointer-events-auto fixed inset-x-0 bottom-0 z-[55] overflow-y-auto studio-scroll px-3 py-4 sm:px-6 sm:py-6 backdrop-blur-2xl ${
            isLightTheme ? 'bg-[#F4F4F2]/95 text-[#18181B]' : 'bg-[#111214]/95 text-[#F2EAD8]'
          }`}
        >
          <div className="mx-auto max-w-5xl space-y-4 pb-6">
            {/* Podium Summary Header */}
            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 ${cardSurface}`}>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className="text-[#E5A93C]">
                    {session.mode === 'daily'
                      ? `DAILY SEED // ${session.dateSeedIso}`
                      : 'ENDLESS BLITZ // 3 ROUNDS'}
                  </span>
                  <span>·</span>
                  <span>DAILY STREAK {dailySummary.streak}D</span>
                  <span>·</span>
                  <span>{dailySummary.masteredCount}/18 TRAPS MASTERED</span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span
                    data-testid="roulette-podium-score"
                    className="font-mono text-2xl sm:text-3xl font-bold tabular-nums"
                  >
                    {totalScore} / 300
                  </span>
                  <span
                    data-testid="roulette-podium-grade"
                    className="rounded border border-[#E5A93C] bg-[#E5A93C]/20 px-2 py-0.5 font-mono text-xs font-bold uppercase text-[#E5A93C]"
                  >
                    GRADE {totalScore >= 250 ? 'S' : totalScore >= 180 ? 'A' : 'B'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="roulette-export-card-btn"
                  onClick={() => onExportStudyCard()}
                  className="rounded border border-[#E5A93C] bg-[#E5A93C] px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#111214] transition hover:bg-[#EEB852]"
                >
                  Export 4:5 Study Card →
                </button>
                <button
                  type="button"
                  data-testid="roulette-play-blitz-btn"
                  onClick={onPlayBlitz}
                  className={`rounded border px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${ctrlBtn}`}
                >
                  Play Endless Blitz →
                </button>
                <button
                  type="button"
                  data-testid="roulette-back-codex-btn"
                  onClick={onExit}
                  className={`rounded px-3 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
                >
                  Back to Codex
                </button>
              </div>
            </div>

            {/* 3 Round Cards */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {session.results.map((res, idx) => {
                const showTrap = Boolean(trapToggleByRound[idx]);
                const imgSrc = showTrap
                  ? res.trapSnapshotUrl ?? res.fixSnapshotUrl
                  : res.fixSnapshotUrl ?? res.trapSnapshotUrl;
                const isSaved = Boolean(savedRounds[idx]);

                return (
                  <div
                    key={res.trapSpec.id}
                    data-testid={`roulette-podium-round-${idx}`}
                    className={`flex flex-col justify-between gap-2.5 rounded-lg border p-3 ${cardSurface}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
                        <span className="text-[#E5A93C]">
                          RND 0{idx + 1} · {res.trapSpec.region}
                        </span>
                        <span
                          className={
                            res.hitTier === 'timeout'
                              ? 'text-[#D9433A]'
                              : 'text-[#E5A93C]'
                          }
                        >
                          {res.hitTier.toUpperCase()} +{res.score}
                        </span>
                      </div>

                      <div
                        className={`relative aspect-[4/3] w-full overflow-hidden rounded border ${
                          showTrap ? 'border-[#D9433A]' : 'border-[#E5A93C]/50'
                        } bg-[#0B0C0F]`}
                      >
                        {imgSrc && (
                          <img
                            src={imgSrc}
                            alt={res.trapSpec.title}
                            className="h-full w-full object-contain"
                          />
                        )}
                        {!showTrap && res.vellumSketchUrl && (
                          <img
                            src={res.vellumSketchUrl}
                            alt="Artist redline strokes"
                            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                          />
                        )}
                        <span
                          className={`absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            showTrap
                              ? 'bg-[#D9433A] text-white'
                              : 'bg-[#111214]/90 text-[#E5A93C] border border-[#E5A93C]/50'
                          }`}
                        >
                          {showTrap ? 'TRAP POSE' : 'CLINICAL FIX + REDLINE'}
                        </span>
                      </div>

                      <h3 className="text-xs font-bold leading-snug">
                        {res.trapSpec.title}
                      </h3>
                      <p className={`text-[11px] leading-snug ${mutedText}`}>
                        {res.trapSpec.guruRule}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-current/10 pt-2">
                      <button
                        type="button"
                        data-testid={`roulette-toggle-trap-${idx}`}
                        onClick={() =>
                          setTrapToggleByRound((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className={`rounded border px-2 py-1 font-mono text-[9.5px] font-bold uppercase transition ${ctrlBtn}`}
                      >
                        {showTrap ? 'Show Fix + Redline' : 'Trap ↔ Fix'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`roulette-card-round-${idx}`}
                          onClick={() => onExportStudyCard(idx)}
                          className={`rounded border px-2 py-1 font-mono text-[9.5px] font-semibold uppercase transition ${ctrlBtn}`}
                        >
                          4:5 Card
                        </button>
                        <button
                          type="button"
                          data-testid={`roulette-save-study-${idx}`}
                          disabled={isSaved || savingIdx === idx}
                          onClick={() => {
                            setSavingIdx(idx);
                            void Promise.resolve(onSaveRoundStudy(idx)).finally(() => {
                              setSavedRounds((prev) => ({ ...prev, [idx]: true }));
                              setSavingIdx(null);
                            });
                          }}
                          className={`rounded px-2 py-1 font-mono text-[9.5px] font-bold uppercase transition ${
                            isSaved ? ctrlBtn : primaryBtn
                          }`}
                        >
                          {isSaved ? 'Saved ✓' : savingIdx === idx ? 'Saving…' : 'Save to Studies'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
