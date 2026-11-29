'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  CodexForensicTrapSpec,
  CodexLabTemplateId,
  CodexTurnaroundPanelSpec,
} from '@/types/codex';
import type { PadBridge } from '@/types/padBridge';
import type { PoseBridge } from '@/types/poseIO';

export interface PadLabTemplatesProps {
  studioTheme: StudioThemeId;
  labMode: CodexLabTemplateId;
  chapterTitle: string;
  flipHorizontal?: boolean;
  isCompact?: boolean;
  poseBridge: PoseBridge | null;
  padBridge: PadBridge | null;
  pinNumbers: number[];
  turnaroundPanels?: CodexTurnaroundPanelSpec[];
  activeTurnaroundPanelId?: string | null;
  forensicTrap?: CodexForensicTrapSpec;
  forensicFixed?: boolean;
  blindCurtain: boolean;
  onSetBlindCurtain: (enabled: boolean) => void;
  onToggleForensicState?: () => void;
  onSelectTurnaroundPanel?: (panel: CodexTurnaroundPanelSpec) => void;
  onSaveStudy?: (accuracy: number | null) => void;
  onScoreRecorded?: (accuracy: number) => void;
}

interface DroppedPin {
  number: number;
  label: string;
  normX: number;
  normY: number;
}

interface PinComparison {
  number: number;
  label: string;
  ux: number;
  uy: number;
  tx: number;
  ty: number;
  distNorm: number;
}

const DEFAULT_RUBBER_LINKS = [
  { id: 'o1', label: 'O1 -> INS' },
  { id: 'o2', label: 'O2 -> INS' },
  { id: 'o3', label: 'O3 -> INS' },
];

export function PadLabTemplates({
  studioTheme,
  labMode,
  chapterTitle,
  flipHorizontal = false,
  isCompact = false,
  poseBridge,
  padBridge,
  pinNumbers,
  turnaroundPanels,
  activeTurnaroundPanelId,
  forensicTrap,
  forensicFixed = false,
  blindCurtain,
  onSetBlindCurtain,
  onToggleForensicState,
  onSelectTurnaroundPanel,
  onSaveStudy,
  onScoreRecorded,
}: PadLabTemplatesProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const overlayRef = useRef<HTMLDivElement>(null);

  // Zone A/B Recall state
  const [zonePhase, setZonePhase] = useState<'observe' | 'blind' | 'scored'>(
    blindCurtain ? 'blind' : 'observe'
  );
  const [eyeScore, setEyeScore] = useState<number | null>(null);
  const [eyeSummary, setEyeSummary] = useState<string>('');

  // Rubber-band puzzle state
  const [lockedFibers, setLockedFibers] = useState<string[]>([]);

  // Pin GPS Drop state
  const [pinModeArmed, setPinModeArmed] = useState(false);
  const [droppedPins, setDroppedPins] = useState<DroppedPin[]>([]);
  const [pinComparisons, setPinComparisons] = useState<PinComparison[] | null>(null);
  const [pinAccuracy, setPinAccuracy] = useState<number | null>(null);

  // Reset transient state ONLY when switching labMode or chapterTitle
  useEffect(() => {
    setZonePhase('observe');
    setEyeScore(null);
    setEyeSummary('');
    setLockedFibers([]);
    setPinModeArmed(labMode === 'pin-gps-drop');
    setDroppedPins([]);
    setPinComparisons(null);
    setPinAccuracy(null);
  }, [labMode, chapterTitle]);

  useEffect(() => {
    if (blindCurtain) {
      setZonePhase('blind');
    } else {
      setZonePhase((prev) => (prev === 'blind' ? 'observe' : prev));
    }
  }, [blindCurtain]);

  const activePinList = useMemo(() => {
    if (pinNumbers.length > 0) return pinNumbers;
    return [4, 5, 8, 9, 14, 15, 25, 26];
  }, [pinNumbers]);

  const nextPinToDrop = useMemo(() => {
    const placed = new Set(droppedPins.map((p) => p.number));
    return activePinList.find((n) => !placed.has(n)) ?? null;
  }, [activePinList, droppedPins]);

  const handleCoverBlind = useCallback(() => {
    onSetBlindCurtain(true);
    setZonePhase('blind');
    padBridge?.setLabTemplate({ enabled: true, labMode: 'zone-ab-recall', zoneBPhase: 'blind' });
  }, [onSetBlindCurtain, padBridge]);

  const handleScoreMyEye = useCallback(() => {
    onSetBlindCurtain(false);
    setZonePhase('scored');
    padBridge?.setLabTemplate({ enabled: true, labMode: 'zone-ab-recall', zoneBPhase: 'scored' });
    const metrics = poseBridge?.getSpatialEyeMetrics(flipHorizontal) ?? null;
    const telemetry = padBridge?.getStrokeTelemetry();
    const strokes = telemetry?.totalStrokes ?? 0;

    let computed = strokes > 0 ? Math.min(96, 72 + Math.min(20, strokes * 3)) : 62;
    const cues: string[] = [];
    if (metrics?.shoulderTiltDeg != null) {
      cues.push(`Shoulder ${metrics.shoulderTiltDeg > 0 ? '+' : ''}${metrics.shoulderTiltDeg.toFixed(1)} deg`);
    }
    if (metrics?.pelvisTiltDeg != null) {
      cues.push(`Pelvis ${metrics.pelvisTiltDeg > 0 ? '+' : ''}${metrics.pelvisTiltDeg.toFixed(1)} deg`);
    }
    if (metrics?.torsoLeanDeg != null) {
      cues.push(`Axis ${metrics.torsoLeanDeg.toFixed(1)} deg`);
    }
    if (strokes === 0) {
      cues.unshift('Add gesture strokes in Zone B for higher confidence');
    } else if (metrics?.shoulderTiltDeg != null && metrics?.pelvisTiltDeg != null) {
      const counterTilt = Math.abs(metrics.shoulderTiltDeg - metrics.pelvisTiltDeg);
      if (counterTilt > 4) computed = Math.min(97, computed + 4);
    }

    setEyeScore(computed);
    setEyeSummary(cues.join(' · ') || 'Plumb & rhythm alignment checked');
    onScoreRecorded?.(computed);
  }, [onSetBlindCurtain, padBridge, poseBridge, flipHorizontal, onScoreRecorded]);

  const handleToggleFiber = useCallback(
    (id: string) => {
      setLockedFibers((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        if (next.length === DEFAULT_RUBBER_LINKS.length) {
          onScoreRecorded?.(100);
        }
        return next;
      });
    },
    [onScoreRecorded]
  );

  const handlePinCanvasClick = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (labMode !== 'pin-gps-drop' || !pinModeArmed || !nextPinToDrop) return;
      const el = overlayRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const normX = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
      setDroppedPins((prev) => [
        ...prev,
        {
          number: nextPinToDrop,
          label: `Pin #${nextPinToDrop}`,
          normX,
          normY,
        },
      ]);
      setPinComparisons(null);
      setPinAccuracy(null);
    },
    [labMode, pinModeArmed, nextPinToDrop]
  );

  const handleRevealPinAccuracy = useCallback(() => {
    const targets = poseBridge?.getProjected28Landmarks(flipHorizontal) ?? [];
    const targetByNumber = new Map(targets.map((t) => [t.number, t]));
    const comps: PinComparison[] = [];
    for (const dp of droppedPins) {
      const tgt = targetByNumber.get(dp.number);
      if (!tgt || !Number.isFinite(tgt.screenX) || !Number.isFinite(tgt.screenY)) continue;
      const distNorm = Math.hypot(dp.normX - tgt.screenX, dp.normY - tgt.screenY);
      comps.push({
        number: dp.number,
        label: tgt.label,
        ux: dp.normX,
        uy: dp.normY,
        tx: tgt.screenX,
        ty: tgt.screenY,
        distNorm,
      });
    }
    setPinComparisons(comps);
    if (comps.length === 0) {
      setPinAccuracy(null);
      return;
    }
    const meanDist = comps.reduce((s, c) => s + c.distNorm, 0) / comps.length;
    const score = Math.max(15, Math.min(100, Math.round((1 - meanDist * 2.2) * 100)));
    setPinAccuracy(score);
    onScoreRecorded?.(score);
  }, [poseBridge, flipHorizontal, droppedPins, onScoreRecorded]);

  return (
    <div
      ref={overlayRef}
      data-testid="codex-pad-lab-overlay"
      onPointerDown={handlePinCanvasClick}
      className={`absolute inset-0 z-20 flex flex-col justify-between p-2 sm:p-2.5 ${
        labMode === 'pin-gps-drop' && pinModeArmed && nextPinToDrop
          ? 'pointer-events-auto cursor-crosshair'
          : 'pointer-events-none'
      }`}
    >
      {/* Compact Lab Ribbon: clears pad-floating-layer-pill (left=10..164, height=30) on every viewport */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className={`pointer-events-auto rounded-xl border px-2.5 py-1.5 backdrop-blur-md shadow-sm ${
          isCompact
            ? 'mt-9 self-start max-w-full'
            : 'mt-9 min-[1060px]:mt-0 self-start min-[1060px]:self-end min-[1060px]:ml-44 max-w-full min-[1060px]:max-w-[calc(100%-11.25rem)]'
        } ${ui.panel}`}
      >
        {labMode === 'zone-ab-recall' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${ui.textSecondary}`}>
              {zonePhase === 'blind'
                ? 'Zone B Blind'
                : zonePhase === 'scored'
                  ? `Score ${eyeScore ?? 0}%`
                  : 'Zone A -> B'}
            </span>
            {zonePhase !== 'blind' && (
              <button
                type="button"
                data-testid="codex-blind-curtain-btn"
                onClick={handleCoverBlind}
                className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${ui.pillButtonActive}`}
              >
                Cover & Redraw Blind
              </button>
            )}
            {zonePhase === 'blind' && (
              <button
                type="button"
                data-testid="codex-score-eye-btn"
                onClick={handleScoreMyEye}
                className="rounded-lg bg-emerald-600 px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Lift Curtain & Score My Eye
              </button>
            )}
            {zonePhase === 'scored' && onSaveStudy && (
              <button
                type="button"
                data-testid="codex-save-study-btn"
                onClick={() => onSaveStudy(eyeScore)}
                className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${ui.pillButtonActive}`}
              >
                Save A+B Study
              </button>
            )}
            {eyeSummary && (
              <span className={`text-[10px] ${ui.textMuted}`}>{eyeSummary}</span>
            )}
          </div>
        )}

        {labMode === 'rubber-band-puzzle' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[10px] font-semibold uppercase tracking-wider ${ui.textSecondary}`}>
              Fibers ({lockedFibers.length}/{DEFAULT_RUBBER_LINKS.length})
            </span>
            {DEFAULT_RUBBER_LINKS.map((item) => {
              const active = lockedFibers.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`codex-rubber-${item.id}`}
                  onClick={() => handleToggleFiber(item.id)}
                  className={`rounded-lg px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                    active ? ui.pillButtonActive : ui.pillButton
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {labMode === 'forensic-fix-it' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                forensicFixed
                  ? 'bg-emerald-500/20 text-emerald-500'
                  : 'bg-rose-500/20 text-rose-500'
              }`}
            >
              {forensicFixed ? 'FIXED 3D' : 'BROKEN TRAP'}
            </span>
            <button
              type="button"
              data-testid="codex-forensic-toggle-btn"
              onClick={onToggleForensicState}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors ${ui.pillButtonActive}`}
            >
              {forensicFixed ? 'Show Broken Trap' : 'Toggle Broken <-> Fixed 3D'}
            </button>
            {forensicTrap && !isCompact && (
              <span className={`text-[10px] ${ui.textMuted}`}>
                {forensicFixed ? forensicTrap.fixCue : forensicTrap.wrongCue}
              </span>
            )}
          </div>
        )}

        {labMode === 'turnaround-grid' && (
          <div className="flex flex-wrap items-center gap-1">
            {(turnaroundPanels ?? []).map((panel) => {
              const isSelected = activeTurnaroundPanelId === panel.id;
              return (
                <button
                  key={panel.id}
                  type="button"
                  data-testid={`codex-turnaround-panel-${panel.panelNumber}`}
                  onClick={() => onSelectTurnaroundPanel?.(panel)}
                  className={`rounded-lg px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                    isSelected ? ui.pillButtonActive : ui.pillButton
                  }`}
                >
                  {panel.label}
                </button>
              );
            })}
          </div>
        )}

        {labMode === 'pin-gps-drop' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="codex-pin-arm-btn"
              onClick={() => setPinModeArmed((prev) => !prev)}
              className={`rounded-lg px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                pinModeArmed ? ui.pillButtonActive : ui.pillButton
              }`}
            >
              {pinModeArmed
                ? nextPinToDrop
                  ? `Tap Pin #${nextPinToDrop}`
                  : `All ${droppedPins.length} Placed`
                : 'Arm Pin Drop'}
            </button>
            <button
              type="button"
              data-testid="codex-reveal-pins-btn"
              disabled={droppedPins.length === 0}
              onClick={handleRevealPinAccuracy}
              className={`rounded-lg px-2 py-0.5 text-[10.5px] font-semibold transition-colors ${
                droppedPins.length === 0 ? ui.pillButtonDisabled : ui.pillButtonActive
              }`}
            >
              Reveal Accuracy ({droppedPins.length}/{activePinList.length})
            </button>
            {droppedPins.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDroppedPins([]);
                  setPinComparisons(null);
                  setPinAccuracy(null);
                }}
                className={`rounded-lg px-1.5 py-0.5 text-[10px] ${ui.pillButton}`}
              >
                Reset
              </button>
            )}
            {pinAccuracy !== null && (
              <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                GPS {pinAccuracy}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* SVG Pin Accuracy & Placed Markers Overlay (non-blocking) */}
      {labMode === 'pin-gps-drop' && (droppedPins.length > 0 || (pinComparisons && pinComparisons.length > 0)) && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {pinComparisons?.map((c) => (
            <g key={`comp-${c.number}`}>
              <line
                x1={c.ux * 100}
                y1={c.uy * 100}
                x2={c.tx * 100}
                y2={c.ty * 100}
                stroke="#10B981"
                strokeWidth="0.45"
                strokeDasharray="1.2 1.0"
              />
              <circle cx={c.tx * 100} cy={c.ty * 100} r="1.05" fill="#10B981" />
            </g>
          ))}
          {droppedPins.map((dp) => (
            <g key={`drop-${dp.number}`}>
              <circle
                cx={dp.normX * 100}
                cy={dp.normY * 100}
                r="1.25"
                fill="#DC2626"
                stroke="#FFFFFF"
                strokeWidth="0.3"
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
