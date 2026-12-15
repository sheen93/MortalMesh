'use client';

import { useMemo, useState } from 'react';
import {
  AtelierSessionThumbSVG,
  AtelierStageRoadmapSVG,
} from '@/components/codex/atelier/AtelierThumbSVG';
import {
  ATELIER_SESSIONS,
  ATELIER_UNITS,
  getAtelierSessionById,
} from '@/data/atelier/loomisAtelierCurriculum';
import { STUDIO_THEMES } from '@/data/studioThemes';
import {
  ATELIER_STAGE_META,
  ATELIER_STAGE_NUMBERS,
  type AtelierMode,
  type AtelierProgressState,
  type AtelierSessionSpec,
  type AtelierStageNumber,
  type AtelierUnitId,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';

export interface AtelierHubViewProps {
  studioTheme: StudioThemeId;
  isCompact: boolean;
  progress: AtelierProgressState;
  onLaunchSession: (
    session: AtelierSessionSpec,
    stage?: AtelierStageNumber,
    mode?: AtelierMode
  ) => void;
}

export function AtelierHubView({
  studioTheme,
  isCompact,
  progress,
  onLaunchSession,
}: AtelierHubViewProps) {
  const { ui } = STUDIO_THEMES[studioTheme];
  const isLightTheme = studioTheme === 'light';
  const [selectedStageInfo, setSelectedStageInfo] =
    useState<AtelierStageNumber>(1);
  const [unitFilter, setUnitFilter] = useState<'all' | AtelierUnitId>('all');

  const totalCompleted = useMemo(
    () =>
      Object.values(progress.completedStages).reduce(
        (sum, arr) => sum + arr.length,
        0
      ),
    [progress.completedStages]
  );

  const resumeSession =
    getAtelierSessionById(progress.lastSessionId) ?? ATELIER_SESSIONS[0];

  const activeStageMeta =
    ATELIER_STAGE_META.find((m) => m.stage === selectedStageInfo) ??
    ATELIER_STAGE_META[0];

  const cardSurface = isLightTheme
    ? 'border-black/15 bg-black/[0.02] hover:border-black/30'
    : 'border-white/10 bg-white/[0.03] hover:border-white/25';

  const primaryCta = isLightTheme
    ? 'bg-zinc-900 text-zinc-50 hover:bg-zinc-800 border-zinc-900'
    : 'bg-zinc-100 text-zinc-950 hover:bg-white border-zinc-100';

  const pillBtn = isLightTheme
    ? 'border-black/15 bg-black/[0.04] text-zinc-700 hover:border-black/30 hover:text-zinc-950'
    : 'border-white/15 bg-white/[0.05] text-zinc-200 hover:border-white/30 hover:text-white';

  const accentText = isLightTheme ? 'text-[#B45309]' : 'text-[#E5A93C]';
  const accentBg = isLightTheme ? 'bg-[#B45309]' : 'bg-[#E5A93C]';

  const visibleUnits =
    unitFilter === 'all'
      ? ATELIER_UNITS
      : ATELIER_UNITS.filter((u) => u.id === unitFilter);

  return (
    <div className="space-y-4" data-testid="atelier-hub-view">
      {/* Architectural Command Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
          isLightTheme
            ? 'border-black/15 bg-[#FAF9F5]'
            : 'border-white/15 bg-[#121418]/90'
        }`}
      >
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${ui.textPrimary}`}
            >
              ATELIER // LOOMIS-TO-EXAGGERATED PATH
            </h2>
            <span
              className={`font-mono text-[10.5px] font-semibold ${accentText}`}
            >
              {totalCompleted}/168 STAGES
            </span>
            <span className={`font-mono text-[10.5px] ${ui.textMuted}`}>
              · STREAK {progress.streakDays}D
            </span>
          </div>
          <p className={`text-xs leading-snug ${ui.textSecondary}`}>
            Traditional 7-stage mastery: Stick Posture → Loomis 8-Head → Real
            Skeleton → Occluded Boxes → Cushions → Classic ↔ Écorché → Heroic
            Exaggeration.
          </p>
        </div>

        <button
          type="button"
          data-testid="atelier-resume-btn"
          onClick={() =>
            onLaunchSession(
              resumeSession,
              progress.lastStage,
              progress.lastMode
            )
          }
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wide transition-colors ${primaryCta}`}
        >
          <span>
            Resume S{String(resumeSession.number).padStart(2, '0')} · Stage{' '}
            {progress.lastStage}
          </span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      {/* 7-Stage Interactive Progression Roadmap */}
      <section
        className={`rounded-xl border p-3 ${
          isLightTheme
            ? 'border-black/15 bg-black/[0.02]'
            : 'border-white/10 bg-white/[0.02]'
        }`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${accentText}`}>
              STAGE {activeStageMeta.code} / 07
            </span>
            <span className={`text-xs font-semibold ${ui.textPrimary}`}>
              {activeStageMeta.fullTitle}
            </span>
          </div>
          <span className={`font-mono text-[10px] ${ui.textMuted}`}>
            {activeStageMeta.methodTag}
          </span>
        </div>

        <div className="studio-scroll overflow-x-auto pb-1">
          <AtelierStageRoadmapSVG
            studioTheme={studioTheme}
            activeStage={selectedStageInfo}
            onSelectStage={setSelectedStageInfo}
          />
        </div>
      </section>

      {/* Unit Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setUnitFilter('all')}
          className={`min-h-[34px] rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide transition-colors ${
            unitFilter === 'all' ? primaryCta : pillBtn
          }`}
        >
          All 24
        </button>
        {ATELIER_UNITS.map((unit) => (
          <button
            key={unit.id}
            type="button"
            onClick={() => setUnitFilter(unit.id)}
            className={`min-h-[34px] rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide transition-colors ${
              unitFilter === unit.id ? primaryCta : pillBtn
            }`}
          >
            {unit.number}
          </button>
        ))}
      </div>

      {/* 6 Unit Curriculum Tracks & 24 Session Cards */}
      <div className="space-y-6 pb-4">
        {visibleUnits.map((unit) => {
          const sessions = unit.sessionIds
            .map((id) => getAtelierSessionById(id))
            .filter((s): s is AtelierSessionSpec => Boolean(s));
          return (
            <section key={unit.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-current/10 pb-1.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className={`font-mono text-[10.5px] font-bold tracking-wider ${accentText}`}
                  >
                    {unit.number}
                  </span>
                  <h3 className={`text-sm font-semibold ${ui.textPrimary}`}>
                    {unit.title}
                  </h3>
                </div>
                {!isCompact && (
                  <span className={`text-[11px] ${ui.textMuted}`}>
                    {unit.subtitle}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {sessions.map((session) => {
                  const completed =
                    progress.completedStages[session.id] ?? [];
                  const doneCount = completed.length;
                  const nextStage: AtelierStageNumber =
                    ATELIER_STAGE_NUMBERS.find(
                      (st) => !completed.includes(st)
                    ) ?? 1;

                  return (
                    <article
                      key={session.id}
                      data-testid={`atelier-card-${session.id}`}
                      className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${cardSurface}`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="overflow-hidden rounded-lg border border-current/10">
                            <AtelierSessionThumbSVG
                              focusLandmark={session.focusLandmark}
                              number={session.number}
                              studioTheme={studioTheme}
                              className="h-[64px] w-[104px]"
                            />
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={`font-mono text-[10px] font-bold uppercase tracking-wider ${accentText}`}
                            >
                              S{String(session.number).padStart(2, '0')}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] uppercase ${
                                isLightTheme
                                  ? 'border-black/15 text-zinc-600'
                                  : 'border-white/15 text-zinc-400'
                              }`}
                            >
                              {session.cameraView}
                            </span>
                            <span
                              className={`font-mono text-[9.5px] font-semibold ${
                                doneCount === 7 ? accentText : ui.textMuted
                              }`}
                            >
                              {doneCount}/7
                            </span>
                          </div>
                        </div>

                        <div>
                          <h4
                            className={`text-[13px] font-semibold leading-snug ${ui.textPrimary}`}
                          >
                            {session.title}
                          </h4>
                          <p
                            className={`mt-0.5 text-[11px] leading-snug ${ui.textSecondary}`}
                          >
                            {session.subtitle}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                              isLightTheme
                                ? 'bg-black/[0.06] text-zinc-700'
                                : 'bg-white/[0.07] text-zinc-300'
                            }`}
                          >
                            {session.poseId}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                              isLightTheme
                                ? 'bg-black/[0.04] text-zinc-500'
                                : 'bg-white/[0.04] text-zinc-400'
                            }`}
                          >
                            Slim·Skel·Écorché·Classic
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        {/* 7 Stage completion hairline pips */}
                        <div
                          className="grid grid-cols-7 gap-1"
                          aria-label={`${doneCount} of 7 stages completed`}
                        >
                          {ATELIER_STAGE_NUMBERS.map((st) => {
                            const done = completed.includes(st);
                            return (
                              <span
                                key={st}
                                className={`h-[3px] rounded-full ${
                                  done
                                    ? accentBg
                                    : isLightTheme
                                      ? 'bg-black/10'
                                      : 'bg-white/10'
                                }`}
                              />
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          data-testid={`atelier-launch-${session.id}`}
                          onClick={() =>
                            onLaunchSession(session, nextStage, 'watch')
                          }
                          className={`flex min-h-[38px] w-full items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wide transition-colors ${primaryCta}`}
                        >
                          <span>
                            {doneCount > 0 && doneCount < 7
                              ? `Open Stage ${nextStage}`
                              : doneCount === 7
                                ? 'Replay Sheet'
                                : 'Open Sketchbook'}
                          </span>
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
