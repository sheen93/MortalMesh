'use client';

import type { MuscleLiveState } from '@/components/MuscleEnvelopesOverlay';
import { XIcon } from '@/components/StudioPrimitives';
import { MUSCLE_GROUP_BY_ID } from '@/data/muscleGroups';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { ViewportProfile } from '@/hooks/useViewportProfile';
import type { StudioThemeId } from '@/types/anatomy';

interface MuscleInspectorCardProps {
  muscle: MuscleLiveState | null;
  studioTheme: StudioThemeId;
  viewport: ViewportProfile;
  isHudMinimized?: boolean;
  onDismiss: () => void;
}

export function MuscleInspectorCard({
  muscle,
  studioTheme,
  viewport,
  isHudMinimized = false,
  onDismiss,
}: MuscleInspectorCardProps) {
  if (!muscle) return null;
  const spec = MUSCLE_GROUP_BY_ID[muscle.groupId];
  if (!spec) return null;

  const { ui } = STUDIO_THEMES[studioTheme];
  const sideLabel =
    muscle.side === 'l' ? 'Left' : muscle.side === 'r' ? 'Right' : 'Axial';
  const pctDelta = Math.round((muscle.radialScale - 1) * 100);
  const stateLabel =
    muscle.radialScale >= 1.03
      ? `Contracting · +${pctDelta}% bulge`
      : muscle.radialScale <= 0.97
        ? `Stretching · ${pctDelta}% thin`
        : 'Neutral Length';

  const bottomOffsetPx = isHudMinimized ? 16 : viewport.isCompactLandscape ? 66 : 74;

  return (
    <aside
      role="region"
      aria-label="Muscle Anatomy Inspector"
      data-testid="muscle-inspector-card"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${bottomOffsetPx}px)`,
      }}
      className={`fixed z-30 ${
        viewport.isCompactLandscape
          ? 'right-[116px] w-[296px] max-h-[calc(100dvh-132px)]'
          : 'left-3 right-[68px] sm:left-auto sm:right-[68px] sm:w-[312px] max-h-[min(36dvh,calc(100dvh-136px))] sm:max-h-[min(44dvh,calc(100dvh-140px))]'
      } overflow-y-auto studio-scroll rounded-2xl p-3 space-y-2 backdrop-blur-xl shadow-2xl select-none ${ui.panel}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[9.5px] font-semibold uppercase tracking-[0.12em] ${ui.textMuted}`}>
              {spec.regionLabel}
            </span>
            <span className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${ui.monoPill}`}>
              {sideLabel}
            </span>
          </div>
          <h3 className={`mt-0.5 text-sm font-bold leading-tight truncate ${ui.textPrimary}`}>
            {spec.name}
          </h3>
        </div>
        <button
          type="button"
          aria-label="Close muscle inspector"
          data-testid="muscle-inspector-close-btn"
          onClick={onDismiss}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ui.iconButton}`}
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          data-testid="muscle-inspector-state"
          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
            muscle.radialScale >= 1.03
              ? 'bg-emerald-500/15 text-emerald-400'
              : muscle.radialScale <= 0.97
                ? 'bg-amber-500/15 text-amber-400'
                : ui.monoPill
          }`}
        >
          {stateLabel} ({muscle.radialScale.toFixed(2)}×)
        </span>
      </div>

      <div className="space-y-1.5 text-[11px] leading-snug">
        <div className={`flex items-start gap-2 rounded-lg px-2 py-1.5 ${ui.card}`}>
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-400" />
          <div>
            <span className={`font-semibold uppercase tracking-[0.06em] text-[9.5px] text-teal-400 block`}>
              Origin
            </span>
            <span className={ui.textPrimary}>{spec.originText}</span>
          </div>
        </div>
        <div className={`flex items-start gap-2 rounded-lg px-2 py-1.5 ${ui.card}`}>
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
          <div>
            <span className={`font-semibold uppercase tracking-[0.06em] text-[9.5px] text-amber-400 block`}>
              Insertion
            </span>
            <span className={ui.textPrimary}>{spec.insertionText}</span>
          </div>
        </div>
      </div>

      <div className={`space-y-1 text-[10.5px] leading-snug ${ui.textSecondary}`}>
        <div>
          <span className={`font-semibold ${ui.textPrimary}`}>Action: </span>
          {spec.actionText}
        </div>
        <div>
          <span className="font-semibold text-emerald-400">Silhouette Tip: </span>
          {spec.silhouetteTip}
        </div>
      </div>
    </aside>
  );
}
