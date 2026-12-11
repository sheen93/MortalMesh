'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { LessonSchematic } from '@/components/codex/LessonSchematics';
import { RichLessonText } from '@/components/codex/RichLessonText';
import type { ProjectedBonePoint } from '@/components/codex/GuruShorthand3DOverlay';
import type { StudioThemeId } from '@/types/anatomy';
import {
  CODEX_BEATS,
  type AnatomyGlossaryEntry,
  type CodexChapterSpec,
  type CodexForensicToggle,
  type CodexLanguageMode,
  type CodexLessonStepId,
  type CodexReelSpec,
} from '@/types/codex';
import type { PadBridge } from '@/types/padBridge';
import { playSoftBell } from '@/utils/studioChime';

export interface CodexReelOverlayProps {
  chapter: CodexChapterSpec;
  reel: CodexReelSpec;
  activeLessonStep: CodexLessonStepId;
  forensicMode: CodexForensicToggle | null;
  peelPct: number;
  scrubberValue: number;
  sniperResult: 'idle' | 'hit' | 'bullseye';
  languageMode: CodexLanguageMode;
  audioMuted: boolean;
  studioTheme: StudioThemeId;
  isCompact: boolean;
  topOffsetPx: number;
  padHeaderHeightPx: number;
  paneWidth: number;
  paneHeight: number;
  recomputeKey: string;
  hasNextChapter: boolean;
  padBridge: PadBridge | null;
  projectBonePoint: (
    boneName: string,
    offset?: [number, number, number]
  ) => ProjectedBonePoint | null;
  onCenterCamera: () => void;
  onSelectLessonStep: (stepId: CodexLessonStepId) => void;
  onChangePeelPct: (pct: number) => void;
  onChangeScrubberValue: (val: number) => void;
  onApplyForensicMode: (mode: CodexForensicToggle) => void;
  onSniperHit: (tier: 'hit' | 'bullseye') => void;
  onHighlight3D: (entry: AnatomyGlossaryEntry) => void;
  onAwardXp: (
    deltaXp: number,
    rewardKey: string,
    options?: { chapterId?: CodexChapterSpec['id']; passedQuickCheck?: boolean }
  ) => void;
  onToggleDrawXRay: () => void;
  onScoreDrawEye: () => Promise<number | null> | number | null;
  onOpenShareCard?: (eyeScore: number | null) => void;
  onCompleteChapter: (eyeScore: number | null) => void;
}

function chooseCalloutCorner(
  tx: number | null,
  ty: number | null,
  paneW: number,
  paneH: number,
  isCompact: boolean,
  hasPipBottomRight: boolean
): 'bottom-left' | 'bottom-right' | 'top-left' {
  if (tx === null || ty === null || paneW <= 0 || paneH <= 0) {
    return 'bottom-left';
  }
  const onLeftHalf = tx < paneW * 0.46;
  if (isCompact) {
    return ty > paneH * 0.54 ? 'top-left' : 'bottom-left';
  }
  if (onLeftHalf && !hasPipBottomRight) {
    return 'bottom-right';
  }
  if (ty > paneH * 0.6 && onLeftHalf) {
    return 'top-left';
  }
  return 'bottom-left';
}

export function CodexReelOverlay({
  chapter,
  reel,
  activeLessonStep,
  forensicMode,
  peelPct,
  scrubberValue,
  sniperResult,
  languageMode,
  audioMuted,
  studioTheme,
  isCompact,
  topOffsetPx,
  padHeaderHeightPx,
  paneWidth,
  paneHeight,
  recomputeKey,
  hasNextChapter,
  padBridge,
  projectBonePoint,
  onCenterCamera,
  onSelectLessonStep,
  onChangePeelPct,
  onChangeScrubberValue,
  onApplyForensicMode,
  onSniperHit,
  onHighlight3D,
  onAwardXp,
  onToggleDrawXRay,
  onScoreDrawEye,
  onOpenShareCard,
  onCompleteChapter,
}: CodexReelOverlayProps) {
  const uid = useId();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [beat1Unlocked, setBeat1Unlocked] = useState(false);
  const [beat2Unlocked, setBeat2Unlocked] = useState(false);
  const [pipExpanded, setPipExpanded] = useState(() => !isCompact);
  const [sniperMisses, setSniperMisses] = useState<{
    count: number;
    lastTap: { x: number; y: number } | null;
  }>({ count: 0, lastTap: null });
  const [strokeCount, setStrokeCount] = useState(0);
  const [latestEyeScore, setLatestEyeScore] = useState<number | null>(null);

  const isLightTheme = studioTheme === 'light';
  const activeBeatMeta = useMemo(
    () => CODEX_BEATS.find((b) => b.stepId === activeLessonStep) ?? CODEX_BEATS[0],
    [activeLessonStep]
  );

  // Reset per-chapter transient unlock feedback cleanly
  useEffect(() => {
    setBeat1Unlocked(false);
    setBeat2Unlocked(false);
    setSniperMisses({ count: 0, lastTap: null });
    setStrokeCount(0);
    setLatestEyeScore(null);
  }, [chapter.id]);

  // Collapse PiP schematic cleanly on compact phone vs desktop resize
  useEffect(() => {
    setPipExpanded(!isCompact);
  }, [isCompact, chapter.id]);

  // Subscribe to Pad stroke telemetry during Beat 05 (0 idle WebGL draws!)
  useEffect(() => {
    if (activeBeatMeta.beat !== 'draw' || !padBridge) return undefined;
    setStrokeCount(padBridge.getStrokeTelemetry().totalStrokes);
    const unsub = padBridge.subscribeTelemetry((telemetry) => {
      setStrokeCount(telemetry.totalStrokes);
    });
    return unsub;
  }, [activeBeatMeta.beat, padBridge]);

  const targetProj = useMemo(() => {
    void recomputeKey;
    if (activeBeatMeta.beat === 'hook') {
      return projectBonePoint(reel.hookFocusBone);
    }
    if (activeBeatMeta.beat === 'cable') {
      return projectBonePoint(reel.cableTargetBone);
    }
    if (activeBeatMeta.beat === 'redline') {
      return projectBonePoint(reel.redline.targetBoneName);
    }
    if (activeBeatMeta.beat === 'sniper') {
      return projectBonePoint(reel.sniper.boneName, reel.sniper.boneOffset);
    }
    return null;
  }, [
    activeBeatMeta.beat,
    projectBonePoint,
    recomputeKey,
    reel.cableTargetBone,
    reel.hookFocusBone,
    reel.redline.targetBoneName,
    reel.sniper.boneName,
    reel.sniper.boneOffset,
  ]);

  // Attach crisp 3D tap hit detector on Studio Pane during Beat 04 Landmark Sniper
  useEffect(() => {
    if (activeBeatMeta.beat !== 'sniper' || sniperResult !== 'idle') {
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
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      const elapsed = Date.now() - downPos.time;
      downPos = null;
      if (dist > 10 || elapsed > 420) return;

      const proj = projectBonePoint(reel.sniper.boneName, reel.sniper.boneOffset);
      if (!proj?.visible) return;
      const rect = paneEl.getBoundingClientRect();
      const tapLocalX = ev.clientX - rect.left;
      const tapLocalY = ev.clientY - rect.top;
      const d = Math.hypot(tapLocalX - proj.x, tapLocalY - proj.y);

      if (d <= 40) {
        if (!audioMuted) playSoftBell('complete');
        onAwardXp(25, `sniper:${chapter.id}`, {
          chapterId: chapter.id,
          passedQuickCheck: true,
        });
        onSniperHit('bullseye');
      } else if (d <= 72) {
        if (!audioMuted) playSoftBell('complete');
        onAwardXp(20, `sniper:${chapter.id}`, {
          chapterId: chapter.id,
          passedQuickCheck: true,
        });
        onSniperHit('hit');
      } else {
        if (!audioMuted) playSoftBell('tick');
        setSniperMisses((prev) => ({
          count: prev.count + 1,
          lastTap: { x: tapLocalX, y: tapLocalY },
        }));
      }
    };

    paneEl.addEventListener('pointerdown', onDown, true);
    paneEl.addEventListener('pointerup', onUp, true);
    return () => {
      paneEl.removeEventListener('pointerdown', onDown, true);
      paneEl.removeEventListener('pointerup', onUp, true);
    };
  }, [
    activeBeatMeta.beat,
    audioMuted,
    chapter.id,
    onAwardXp,
    onSniperHit,
    projectBonePoint,
    reel.sniper.boneName,
    reel.sniper.boneOffset,
    sniperResult,
  ]);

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

  const tx = targetProj?.visible ? targetProj.x : null;
  const ty = targetProj?.visible ? targetProj.y : null;

  // Beat 05 renders compact Vellum Draw-Over CAD HUD leaving Pad open & uncluttered
  if (activeBeatMeta.beat === 'draw') {
    const chNum = String(chapter.number).padStart(2, '0');
    const goalMet = strokeCount >= reel.draw.strokesGoal;
    return (
      <div
        data-testid="codex-reel-overlay"
        data-beat="draw"
        className="pointer-events-none fixed inset-0 z-[52]"
      >
        <div
          data-testid="codex-beat5-hud"
          style={{ bottom: isCompact ? '68px' : '74px' }}
          className={`pointer-events-auto fixed left-2.5 right-2.5 sm:left-3.5 sm:right-auto sm:w-[336px] rounded-lg border p-2.5 backdrop-blur-md ${cardSurface}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
              05 // 60s VELLUM DRAW
            </span>
            <span
              data-testid="codex-draw-stroke-counter"
              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${
                goalMet
                  ? 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]'
                  : 'border-current/15 opacity-75'
              }`}
            >
              {Math.min(strokeCount, reel.draw.strokesGoal)}/{reel.draw.strokesGoal} STROKES
            </span>
          </div>

          <p className="mt-1 text-xs font-semibold leading-snug">
            <RichLessonText
              text={reel.draw.prompt}
              languageMode={languageMode}
              studioTheme={studioTheme}
              onHighlight3D={onHighlight3D}
            />
          </p>
          <p className={`mt-0.5 text-[10.5px] leading-snug ${mutedText}`}>
            {reel.draw.tip}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="codex-draw-xray-btn"
              onClick={onToggleDrawXRay}
              className={`rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide transition ${ctrlBtn}`}
            >
              X-Ray Peel
            </button>
            <button
              type="button"
              data-testid="codex-draw-score-btn"
              onClick={() => {
                void Promise.resolve(onScoreDrawEye()).then((s) => {
                  if (typeof s === 'number') {
                    setLatestEyeScore(s);
                    if (!audioMuted) playSoftBell('complete');
                  }
                });
              }}
              className={`rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide transition ${ctrlBtn}`}
            >
              {latestEyeScore !== null ? `Eye ${latestEyeScore}%` : 'Score Eye'}
            </button>
            {onOpenShareCard && (
              <button
                type="button"
                data-testid="codex-share-study-card-btn"
                onClick={() => onOpenShareCard(latestEyeScore)}
                className="rounded border border-[#E5A93C]/50 bg-[#E5A93C]/15 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[#E5A93C] transition hover:bg-[#E5A93C]/25"
              >
                Share 4:5 Card
              </button>
            )}
            <button
              type="button"
              data-testid="codex-complete-chapter-btn"
              onClick={() => onCompleteChapter(latestEyeScore)}
              className={`ml-auto rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
            >
              {hasNextChapter ? `Complete ${chNum} →` : `Finish ${chNum} ✓`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Beats 01..04 float over full 100% 3D Écorché viewport
  const corner = chooseCalloutCorner(
    tx,
    ty,
    paneWidth,
    paneHeight,
    isCompact,
    activeBeatMeta.beat === 'cable' && pipExpanded
  );
  const cardWidth = isCompact ? Math.min(288, Math.max(228, paneWidth - 20)) : 308;
  const estCardH = activeBeatMeta.beat === 'hook' ? (isCompact ? 176 : 168) : isCompact ? 156 : 152;
  const measuredH = cardRef.current?.offsetHeight || estCardH;
  const safeTop = 12;
  const cardX =
    corner === 'bottom-right'
      ? Math.max(10, paneWidth - cardWidth - 12)
      : 12;
  const cardY =
    corner === 'top-left'
      ? safeTop
      : Math.max(safeTop, paneHeight - measuredH - 12);

  // Leader anchor right on outer border edge of card closest to target (tx, ty)
  const anchorX =
    corner === 'bottom-right'
      ? cardX + 24
      : Math.min(cardX + cardWidth - 16, cardX + cardWidth * 0.72);
  const anchorY = corner === 'top-left' ? cardY + measuredH : cardY;
  const isTrapRedline = activeBeatMeta.beat === 'redline' && forensicMode !== 'fix';
  const leaderColor = isTrapRedline ? '#EF4444' : '#E5A93C';
  const showLeader =
    tx !== null &&
    ty !== null &&
    paneWidth > 0 &&
    paneHeight > 0 &&
    targetProj?.inBounds;

  const chamferPath = (() => {
    if (tx === null || ty === null) return '';
    const dx = tx - anchorX;
    const dy = ty - anchorY;
    const kneeLen = Math.min(Math.abs(dx) * 0.45, Math.abs(dy) * 0.45, 36);
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    const kx = anchorX + sx * kneeLen;
    const ky = anchorY + sy * kneeLen;
    return `M ${anchorX.toFixed(1)} ${anchorY.toFixed(1)} L ${kx.toFixed(1)} ${ky.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`;
  })();

  const peelPres = [
    { label: 'Wedge', pct: 0 },
    { label: 'Muscle', pct: 35 },
    { label: 'X-Ray', pct: 72 },
    { label: 'Bone', pct: 100 },
  ] as const;

  const isCableGoalMet =
    Math.abs(scrubberValue - chapter.scrubber.defaultValue) >=
    reel.cableTargetDelta;
  const sniperDone = sniperResult === 'hit' || sniperResult === 'bullseye';
  const isSniperAiming = activeBeatMeta.beat === 'sniper' && !sniperDone;
  const showSpotlightVignette = !isSniperAiming;
  const showLeaderWithTarget =
    showLeader && tx !== null && ty !== null && !isSniperAiming;

  return (
    <div
      data-testid="codex-reel-overlay"
      data-beat={activeBeatMeta.beat}
      data-sniper-target-x={tx !== null ? Math.round(tx) : undefined}
      data-sniper-target-y={ty !== null ? Math.round(ty) : undefined}
      data-sniper-status={sniperResult}
      style={{ top: `${topOffsetPx}px` }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[48] overflow-hidden select-none"
    >
      {/* Pass-through SVG CAD Spotlight, 45° Leader Line & Reticles (0 WebGL calls) */}
      {paneWidth > 0 && paneHeight > 0 && (
        <svg
          width={paneWidth}
          height={paneHeight}
          viewBox={`0 0 ${paneWidth} ${paneHeight}`}
          className="pointer-events-none absolute inset-0 block h-full w-full"
        >
          <defs>
            <mask id={`codex-spot-${uid}`}>
              <rect x="0" y="0" width={paneWidth} height={paneHeight} fill="white" />
              {tx !== null && ty !== null && targetProj?.inBounds && (
                <circle
                  cx={tx}
                  cy={ty}
                  r={activeBeatMeta.beat === 'sniper' ? 54 : 46}
                  fill="black"
                />
              )}
            </mask>
          </defs>

          {/* Subtle vignette dim outside active 3D target (suppressed during Beat 04 Sniper aiming) */}
          {showSpotlightVignette && (
            <rect
              x="0"
              y="0"
              width={paneWidth}
              height={paneHeight}
              fill="#07080B"
              fillOpacity={0.24}
              mask={`url(#codex-spot-${uid})`}
            />
          )}

          {/* 45° Chamfered CAD Leader Line */}
          {showLeaderWithTarget && tx !== null && ty !== null && (
            <g>
              <path
                d={chamferPath}
                fill="none"
                stroke="#090A0D"
                strokeOpacity={0.6}
                strokeWidth={3.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={chamferPath}
                fill="none"
                stroke={leaderColor}
                strokeWidth={1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={anchorX} cy={anchorY} r={2.5} fill={leaderColor} />

              {/* Precision CAD Corner-Bracket Target Reticle */}
              <g transform={`translate(${Math.round(tx)}, ${Math.round(ty)})`}>
                <path
                  d="M -18,-10 L -18,-18 L -10,-18 M 10,-18 L 18,-18 L 18,-10 M 18,10 L 18,18 L 10,18 M -10,18 L -18,18 L -18,10"
                  fill="none"
                  stroke={leaderColor}
                  strokeWidth={1.5}
                />
                <circle cx={0} cy={0} r={3} fill={leaderColor} />
              </g>
            </g>
          )}

          {/* Beat 04 Miss Feedback Ring + Directional Target Radar */}
          {activeBeatMeta.beat === 'sniper' &&
            sniperResult === 'idle' &&
            sniperMisses.lastTap && (
              <g>
                <circle
                  cx={sniperMisses.lastTap.x}
                  cy={sniperMisses.lastTap.y}
                  r={12}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth={1.6}
                />
                {tx !== null && ty !== null && (
                  <g transform={`translate(${Math.round(tx)}, ${Math.round(ty)})`}>
                    <circle
                      cx={0}
                      cy={0}
                      r={34}
                      fill="none"
                      stroke="#E5A93C"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                    />
                  </g>
                )}
              </g>
            )}

          {/* Beat 04 Hit / Bullseye Confirmation Marker */}
          {activeBeatMeta.beat === 'sniper' &&
            sniperDone &&
            tx !== null &&
            ty !== null && (
              <g
                data-testid="codex-sniper-hit-badge"
                transform={`translate(${Math.round(tx)}, ${Math.round(ty)})`}
              >
                <circle
                  cx={0}
                  cy={0}
                  r={24}
                  fill="#E5A93C"
                  fillOpacity={0.18}
                  stroke="#E5A93C"
                  strokeWidth={1.8}
                />
                <circle cx={0} cy={0} r={4} fill="#F2EAD8" />
              </g>
            )}
        </svg>
      )}

      {/* Beat 03: Clickable Pulsing Crimson Target Reticle on the 3D Flawed Joint */}
      {isTrapRedline && tx !== null && ty !== null && targetProj?.inBounds && (
        <button
          type="button"
          data-testid="codex-redline-snap-target"
          aria-label={`Snap fix on ${reel.redline.targetLabel}`}
          style={{
            left: `${Math.round(tx - 24)}px`,
            top: `${Math.round(ty - 24)}px`,
          }}
          onClick={() => {
            if (!audioMuted) playSoftBell('complete');
            onAwardXp(20, `redline:${chapter.id}`, { chapterId: chapter.id });
            onApplyForensicMode('fix');
          }}
          className="pointer-events-auto absolute z-[50] flex h-12 w-12 items-center justify-center rounded-full focus:outline-none"
        >
          <span
            style={{ animationDuration: '900ms', animationIterationCount: 3 }}
            className="absolute h-10 w-10 rounded-full border-2 border-[#EF4444] animate-ping motion-reduce:animate-none"
          />
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#EF4444] bg-[#111214]/90 font-mono text-[10px] font-bold text-[#FCA5A5] shadow-lg">
            ✕
          </span>
        </button>
      )}

      {/* Floating Smart-Placed Spatial Callout Card */}
      <div
        ref={cardRef}
        data-testid="codex-beat-callout"
        style={{
          left: `${cardX}px`,
          top: `${Math.max(8, cardY)}px`,
          width: `${cardWidth}px`,
        }}
        className={`pointer-events-auto absolute z-[51] rounded-lg border p-2.5 backdrop-blur-md transition-[left,top] duration-200 ${cardSurface}`}
      >
        {/* BEAT 01: HOOK & X-RAY PEEL */}
        {activeBeatMeta.beat === 'hook' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                01 // VISUAL SECRET
              </span>
              {beat1Unlocked ? (
                <span className="font-mono text-[9.5px] font-bold text-[#E5A93C]">
                  +15 XP · UNLOCKED
                </span>
              ) : !targetProj?.inBounds ? (
                <button
                  type="button"
                  onClick={onCenterCamera}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${ctrlBtn}`}
                >
                  Center View
                </button>
              ) : null}
            </div>

            <p className="text-xs font-medium leading-snug">
              <RichLessonText
                text={reel.hookPrompt}
                languageMode={languageMode}
                studioTheme={studioTheme}
                onHighlight3D={onHighlight3D}
              />
            </p>

            {/* 4-Stage Peel Rail */}
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between gap-1">
                {peelPres.map((p) => {
                  const active = Math.abs(peelPct - p.pct) <= 14;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      data-testid={`codex-peel-${p.label.toLowerCase()}`}
                      onClick={() => {
                        onChangePeelPct(p.pct);
                        if (!beat1Unlocked) {
                          setBeat1Unlocked(true);
                          onAwardXp(15, `hook:${chapter.id}`, { chapterId: chapter.id });
                        }
                      }}
                      className={`flex-1 rounded border py-0.5 font-mono text-[9px] font-semibold uppercase transition ${
                        active
                          ? 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]'
                          : ctrlBtn
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div className="relative pt-1">
                {!beat1Unlocked && (
                  <svg
                    width="34"
                    height="10"
                    viewBox="0 0 34 10"
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2.5 left-1/3 animate-pulse opacity-85 motion-reduce:animate-none"
                  >
                    <path
                      d="M 6 5 L 28 5 M 10 2 L 6 5 L 10 8 M 24 2 L 28 5 L 24 8"
                      fill="none"
                      stroke="#E5A93C"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                <input
                  type="range"
                  data-testid="codex-peel-slider"
                  min={0}
                  max={100}
                  step={1}
                  value={peelPct}
                  aria-label="Tissue peel percentage"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onChangePeelPct(val);
                    if (!beat1Unlocked && Math.abs(val - 35) >= 10) {
                      setBeat1Unlocked(true);
                      onAwardXp(15, `hook:${chapter.id}`, { chapterId: chapter.id });
                    }
                  }}
                  className="studio-range-input h-1.5 w-full cursor-pointer accent-[#E5A93C]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className={`font-mono text-[9.5px] whitespace-nowrap ${mutedText}`}>
                Peel {peelPct}% · Orbit freely
              </span>
              <button
                type="button"
                data-testid="codex-beat-next-btn"
                onClick={() => onSelectLessonStep('mechanics')}
                className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
              >
                Next: Cable →
              </button>
            </div>
          </div>
        )}

        {/* BEAT 02: PULL THE CABLE */}
        {activeBeatMeta.beat === 'cable' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                02 // PULL THE CABLE
              </span>
              <span className="font-mono text-[10px] font-bold">
                {Math.round(scrubberValue)}
                {chapter.scrubber.unit}
              </span>
            </div>

            <p className="text-xs font-medium leading-snug">
              <RichLessonText
                text={reel.cablePrompt}
                languageMode={languageMode}
                studioTheme={studioTheme}
                onHighlight3D={onHighlight3D}
              />
            </p>

            <div className="space-y-1">
              <input
                type="range"
                data-testid="codex-cable-scrubber"
                min={chapter.scrubber.min}
                max={chapter.scrubber.max}
                step={chapter.scrubber.step ?? 1}
                value={scrubberValue}
                aria-label={chapter.scrubber.label}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChangeScrubberValue(val);
                  if (
                    !beat2Unlocked &&
                    Math.abs(val - chapter.scrubber.defaultValue) >=
                      reel.cableTargetDelta
                  ) {
                    setBeat2Unlocked(true);
                    if (!audioMuted) playSoftBell('tick');
                    onAwardXp(15, `cable:${chapter.id}`, { chapterId: chapter.id });
                  }
                }}
                className="studio-range-input h-1.5 w-full cursor-pointer accent-[#E5A93C]"
              />
              <div className="flex items-center justify-between font-mono text-[9.5px]">
                <span className={beat2Unlocked || isCableGoalMet ? 'text-[#E5A93C]' : mutedText}>
                  {beat2Unlocked || isCableGoalMet
                    ? '+15 XP · ROM Verified'
                    : `${chapter.scrubber.label} (Δ ≥ ${reel.cableTargetDelta})`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectLessonStep('concept')}
                className={`rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${ctrlBtn}`}
              >
                ←
              </button>
              <button
                type="button"
                data-testid="codex-beat-next-btn"
                onClick={() => onSelectLessonStep('forensic')}
                className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
              >
                Next: Redline →
              </button>
            </div>
          </div>
        )}

        {/* BEAT 03: REDLINE SNAP (❌ -> ✅) */}
        {activeBeatMeta.beat === 'redline' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                  isTrapRedline ? 'text-[#EF4444]' : 'text-[#E5A93C]'
                }`}
              >
                {isTrapRedline ? '03 // ✕ AMATEUR LIE' : '03 // ✓ CLINICAL TRUTH'}
              </span>
              {!isTrapRedline && (
                <span className="font-mono text-[9.5px] font-bold text-[#E5A93C]">
                  +20 XP
                </span>
              )}
            </div>

            <p className="text-xs font-medium leading-snug">
              <RichLessonText
                text={isTrapRedline ? reel.redline.cluePrompt : reel.redline.snapRule}
                languageMode={languageMode}
                studioTheme={studioTheme}
                onHighlight3D={onHighlight3D}
              />
            </p>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectLessonStep('mechanics')}
                className={`rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${ctrlBtn}`}
              >
                ←
              </button>

              {isTrapRedline ? (
                <button
                  type="button"
                  data-testid="codex-redline-snap-btn"
                  onClick={() => {
                    if (!audioMuted) playSoftBell('complete');
                    onAwardXp(20, `redline:${chapter.id}`, { chapterId: chapter.id });
                    onApplyForensicMode('fix');
                  }}
                  className="ml-auto rounded border border-[#EF4444]/60 bg-[#EF4444]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FCA5A5] transition hover:bg-[#EF4444]/25"
                >
                  Snap Fix ✓
                </button>
              ) : (
                <>
                  <div className="inline-flex items-center rounded border border-current/15 p-0.5">
                    <button
                      type="button"
                      data-testid="codex-redline-toggle-trap"
                      onClick={() => onApplyForensicMode('trap')}
                      className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold opacity-70 hover:text-[#EF4444] hover:opacity-100"
                    >
                      ✕ Lie
                    </button>
                    <button
                      type="button"
                      data-testid="codex-redline-toggle-fix"
                      onClick={() => onApplyForensicMode('fix')}
                      className="rounded bg-[#E5A93C]/25 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#E5A93C]"
                    >
                      ✓ Fix
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="codex-beat-next-btn"
                    onClick={() => onSelectLessonStep('states')}
                    className={`ml-auto shrink-0 whitespace-nowrap rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
                  >
                    Next: Sniper →
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* BEAT 04: LANDMARK SNIPER */}
        {activeBeatMeta.beat === 'sniper' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
                04 // LANDMARK SNIPER
              </span>
              {sniperResult === 'bullseye' ? (
                <span className="font-mono text-[9.5px] font-bold text-[#E5A93C]">
                  BULLSEYE +25 XP
                </span>
              ) : sniperResult === 'hit' ? (
                <span className="font-mono text-[9.5px] font-bold text-[#E5A93C]">
                  HIT +20 XP
                </span>
              ) : (
                <span className={`font-mono text-[9.5px] ${mutedText}`}>
                  Tap 3D Bone
                </span>
              )}
            </div>

            <p className="text-xs font-medium leading-snug">
              <RichLessonText
                text={sniperDone ? reel.sniper.hitCaption : reel.sniper.prompt}
                languageMode={languageMode}
                studioTheme={studioTheme}
                onHighlight3D={onHighlight3D}
              />
            </p>

            {sniperMisses.count > 0 && !sniperDone && (
              <p className="font-mono text-[9.5px] text-[#E5A93C]">
                Radar ring lit on {reel.sniper.targetName} — tap inside circle.
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onSelectLessonStep('forensic')}
                className={`rounded border px-2 py-1 font-mono text-[10px] font-semibold uppercase ${ctrlBtn}`}
              >
                ←
              </button>

              <div className="flex items-center gap-1.5">
                {sniperMisses.count >= 2 && !sniperDone && (
                  <button
                    type="button"
                    onClick={() => onSniperHit('hit')}
                    className={`rounded border px-2 py-1 font-mono text-[9.5px] font-semibold uppercase ${ctrlBtn}`}
                  >
                    Reveal
                  </button>
                )}
                <button
                  type="button"
                  data-testid="codex-beat-next-btn"
                  onClick={() => onSelectLessonStep('palpation')}
                  className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${primaryBtn}`}
                >
                  Next: 60s Draw →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Beat 02 Collapsible 220x140 PiP Biomechanics Schematic HUD */}
      {activeBeatMeta.beat === 'cable' && (
        <div
          data-testid="codex-schematic-pip"
          className={`pointer-events-auto absolute bottom-3 right-3 z-[50] overflow-hidden rounded-lg border backdrop-blur-md transition-all ${cardSurface} ${
            pipExpanded ? 'w-[220px]' : 'w-auto'
          }`}
        >
          <button
            type="button"
            data-testid="codex-schematic-pip-toggle"
            onClick={() => setPipExpanded((p) => !p)}
            className="flex w-full items-center justify-between gap-2 px-2 py-1 font-mono text-[9.5px] font-bold uppercase tracking-wider"
          >
            <span className="text-[#E5A93C]">2D Schematic</span>
            <span>{pipExpanded ? '—' : '▾'}</span>
          </button>
          {pipExpanded && (
            <div className="w-[220px] px-1.5 pb-1.5">
              <LessonSchematic
                id={chapter.schematicId}
                theme={studioTheme}
                scrubberValue={scrubberValue}
                languageMode={languageMode}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
