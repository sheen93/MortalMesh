'use client';

import React, { useEffect, useState } from 'react';
import {
  CODEX_LESSON_STEPS,
  type AnatomyGlossaryEntry,
  type CodexChapterId,
  type CodexChapterMode,
  type CodexChapterSpec,
  type CodexForensicToggle,
  type CodexLanguageMode,
  type CodexLessonModule,
  type CodexLessonStepId,
  type CodexVisualStep,
} from '@/types/codex';
import { getCodexLesson } from '@/data/livingMachine/lessonContent';
import { getGlossaryEntry } from '@/data/livingMachine/glossary';
import { LessonSchematic } from '@/components/codex/LessonSchematics';
import { RichLessonText } from '@/components/codex/RichLessonText';
import { playSoftBell } from '@/utils/studioChime';

type MuscleStateTab = 'neutral' | 'contracted' | 'stretched';

interface CodexLessonPlayerProps {
  chapter: CodexChapterSpec;
  activeStep: CodexLessonStepId;
  viewedSteps: CodexLessonStepId[];
  activeVisualStep: CodexVisualStep;
  scrubberValue: number;
  forensicMode: CodexForensicToggle | null;
  languageMode: CodexLanguageMode;
  audioMuted: boolean;
  xp: number;
  quickCheckPassed: boolean;
  hasNextChapter: boolean;
  studioTheme: string;
  isCompact: boolean;
  topOffsetPx: number;
  onSelectStep: (step: CodexLessonStepId) => void;
  onSelectVisualStep: (step: CodexVisualStep) => void;
  onChangeScrubberValue: (value: number) => void;
  onApplyForensicMode: (
    mode: CodexForensicToggle,
    spec: CodexLessonModule['step4Forensic']
  ) => void;
  onSwitchMode: (mode: CodexChapterMode) => void;
  onHighlight3D: (entry: AnatomyGlossaryEntry) => void;
  onAwardXp: (
    deltaXp: number,
    rewardKey: string,
    options?: { chapterId?: CodexChapterId; passedQuickCheck?: boolean }
  ) => void;
  onNextChapter: () => void;
}

const PEEL_STOPS: ReadonlyArray<{ step: CodexVisualStep; label: string; short: string }> = [
  { step: 1, label: '1. Simple Shapes', short: '1.Shapes' },
  { step: 2, label: '2. Skeleton & Pins', short: '2.Bones' },
  { step: 3, label: '3. Active Muscles', short: '3.Muscles' },
  { step: 4, label: '4. Ink & Light', short: '4.Light' },
];

const STATE_TABS: ReadonlyArray<{
  id: MuscleStateTab;
  emoji: string;
  plainLabel: string;
  proLabel: string;
  cue: string;
}> = [
  { id: 'neutral', emoji: '😌', plainLabel: 'Relaxed', proLabel: 'Neutral', cue: 'Soft Gravity Sag' },
  { id: 'contracted', emoji: '💪', plainLabel: 'Flexed', proLabel: 'Contracted', cue: 'Short & Bulgy' },
  { id: 'stretched', emoji: '🏹', plainLabel: 'Stretched', proLabel: 'Stretched', cue: 'Long & Flat' },
];

const ROM_BAR_COLORS: Record<string, string> = {
  bone: 'bg-rose-500',
  flexor: 'bg-pink-500',
  extensor: 'bg-sky-500',
  stabilizer: 'bg-emerald-500',
  spiral: 'bg-amber-500',
  fat: 'bg-orange-400',
};

export function CodexLessonPlayer({
  chapter,
  activeStep,
  viewedSteps,
  activeVisualStep,
  scrubberValue,
  forensicMode,
  languageMode,
  audioMuted,
  xp,
  quickCheckPassed,
  hasNextChapter,
  studioTheme,
  isCompact,
  topOffsetPx,
  onSelectStep,
  onSelectVisualStep,
  onChangeScrubberValue,
  onApplyForensicMode,
  onSwitchMode,
  onHighlight3D,
  onAwardXp,
  onNextChapter,
}: CodexLessonPlayerProps) {
  const isDark = studioTheme === 'dark';
  const lesson = getCodexLesson(chapter.id);

  // Pure local DOM state inside CodexLessonPlayer (Steps 1, 2, 3, 4 feedback & Step 5 1Hz timer
  // emit ZERO WebGL draws until the user explicitly moves the 3D Peel, Scrubber, or Trap/Fix).
  const [exploredPeelSteps, setExploredPeelSteps] = useState<CodexVisualStep[]>([
    activeVisualStep,
  ]);
  const [discoveryUnlocked, setDiscoveryUnlocked] = useState(false);
  const [tissueState, setTissueState] = useState<MuscleStateTab>('neutral');
  const [selectedQcOptionId, setSelectedQcOptionId] = useState<string | null>(null);
  const [selectedFlawOptionId, setSelectedFlawOptionId] = useState<string | null>(null);
  const [hasFixedOnce, setHasFixedOnce] = useState(false);
  const [palpationSeconds, setPalpationSeconds] = useState<number>(30);
  const [palpationRunning, setPalpationRunning] = useState<boolean>(false);
  const [chapterCompletedLocal, setChapterCompletedLocal] = useState(false);

  // Reset per-chapter interactive challenge state cleanly
  useEffect(() => {
    setExploredPeelSteps([lesson.step1Concept.defaultPlateStep]);
    setDiscoveryUnlocked(false);
    setTissueState('neutral');
    setSelectedQcOptionId(null);
    setSelectedFlawOptionId(null);
    setHasFixedOnce(false);
    setPalpationSeconds(lesson.step5Palpation.durationSec);
    setPalpationRunning(false);
    setChapterCompletedLocal(false);
  }, [
    chapter.id,
    lesson.step1Concept.defaultPlateStep,
    lesson.step5Palpation.durationSec,
  ]);

  // Step 1: track visited X-Ray peel stops
  useEffect(() => {
    if (activeStep !== 'concept') return;
    setExploredPeelSteps((prev) =>
      prev.includes(activeVisualStep) ? prev : [...prev, activeVisualStep]
    );
  }, [activeStep, activeVisualStep]);

  // Step 2: check Interactive Discovery Goal threshold
  useEffect(() => {
    if (activeStep !== 'mechanics' || discoveryUnlocked) return;
    const goal = lesson.step2Mechanics.discoveryGoal;
    const hit =
      goal.targetDirection === 'above'
        ? scrubberValue >= goal.targetValue
        : goal.targetDirection === 'below'
          ? scrubberValue <= goal.targetValue
          : Math.abs(scrubberValue) >= goal.targetValue;
    if (hit) {
      setDiscoveryUnlocked(true);
      onAwardXp(10, `disc:${chapter.id}`, { chapterId: chapter.id });
      if (!audioMuted) playSoftBell('complete');
    }
  }, [
    activeStep,
    audioMuted,
    chapter.id,
    discoveryUnlocked,
    lesson.step2Mechanics.discoveryGoal,
    onAwardXp,
    scrubberValue,
  ]);

  // Step 4 Beat A: auto-load the broken mistake pose when opening Step 4 cleanly
  useEffect(() => {
    if (activeStep === 'forensic' && forensicMode === null) {
      onApplyForensicMode('trap', lesson.step4Forensic);
    }
  }, [activeStep, forensicMode, lesson.step4Forensic, onApplyForensicMode]);

  // Step 5: 1 Hz countdown timer exclusively in React DOM (ZERO Three.js draws!)
  useEffect(() => {
    if (!palpationRunning) return undefined;
    const id = window.setInterval(() => {
      setPalpationSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [palpationRunning]);

  // Trigger Step 5 completion side effects cleanly outside interval state updater
  useEffect(() => {
    if (palpationRunning && palpationSeconds === 0) {
      setPalpationRunning(false);
      setChapterCompletedLocal(true);
      onAwardXp(25, `complete:${chapter.id}`, { chapterId: chapter.id });
      if (!audioMuted) playSoftBell('session-end');
    }
  }, [audioMuted, chapter.id, onAwardXp, palpationRunning, palpationSeconds]);

  const activeIdx = Math.max(
    0,
    CODEX_LESSON_STEPS.findIndex((s) => s.id === activeStep)
  );
  const prevStep = activeIdx > 0 ? CODEX_LESSON_STEPS[activeIdx - 1] : null;
  const nextStep =
    activeIdx < CODEX_LESSON_STEPS.length - 1
      ? CODEX_LESSON_STEPS[activeIdx + 1]
      : null;

  const progressPct = Math.round(((activeIdx + 1) / CODEX_LESSON_STEPS.length) * 100);
  const peelCountMet = exploredPeelSteps.length >= 2;
  const selectedQcOpt = lesson.step3States.quickCheck.options.find(
    (o) => o.id === selectedQcOptionId
  );
  const selectedFlawOpt = lesson.step4Forensic.flawOptions.find(
    (o) => o.id === selectedFlawOptionId
  );

  const handleSelectPeelStop = (step: CodexVisualStep) => {
    onSelectVisualStep(step);
    if (!exploredPeelSteps.includes(step)) {
      const next = [...exploredPeelSteps, step];
      setExploredPeelSteps(next);
      if (next.length === 2) {
        onAwardXp(10, `peel:${chapter.id}`, { chapterId: chapter.id });
        if (!audioMuted) playSoftBell('tick');
      }
    }
  };

  const triggerFixPose = () => {
    onApplyForensicMode('fix', lesson.step4Forensic);
    setHasFixedOnce(true);
    onAwardXp(15, `fix:${chapter.id}`, { chapterId: chapter.id });
    if (!audioMuted) playSoftBell('complete');
  };

  const containerStyle: React.CSSProperties = isCompact
    ? {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        height: '56%',
        zIndex: 25,
      }
    : {
        position: 'fixed',
        top: `${topOffsetPx}px`,
        right: 0,
        bottom: 0,
        width: '50%',
        zIndex: 25,
      };

  const borderSurface = isDark
    ? 'border-zinc-700/90 bg-zinc-900/95 text-zinc-100'
    : 'border-zinc-200/95 bg-white/95 text-zinc-900';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';
  const cardBg = isDark
    ? 'border-zinc-700/80 bg-zinc-800/75'
    : 'border-zinc-200 bg-zinc-50/90';

  const peelIdx = Math.max(0, Math.min(3, activeVisualStep - 1));
  const spotlightTerms = lesson.step1Concept.spotlightTermIds
    .map((id) => getGlossaryEntry(id))
    .filter((entry): entry is AnatomyGlossaryEntry => Boolean(entry));

  return (
    <aside
      data-testid="codex-lesson-player"
      style={containerStyle}
      className={`flex flex-col backdrop-blur-md shadow-2xl ${
        isCompact ? 'rounded-t-2xl border-t' : 'border-l'
      } ${borderSurface}`}
      aria-label={`Chapter ${chapter.number} Guided Lesson`}
    >
      {/* Top Animated Lesson Progress Bar */}
      <div className="h-1.5 w-full shrink-0 overflow-hidden bg-zinc-200 dark:bg-zinc-800">
        <div
          data-testid="codex-lesson-progress-bar"
          style={{ width: `${progressPct}%` }}
          className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 transition-[width] duration-300 ease-out motion-reduce:transition-none"
        />
      </div>

      {/* Header + 5-Step Progress Rail */}
      <div
        className={`shrink-0 border-b px-3.5 py-2 sm:px-4 sm:py-2.5 ${
          isDark ? 'border-zinc-800 bg-zinc-950/60' : 'border-zinc-200 bg-stone-50/85'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span>{chapter.partTitle}</span>
              <span aria-hidden="true">·</span>
              <span>Ch. {chapter.number}</span>
              <span aria-hidden="true">·</span>
              <span>~{chapter.durationMin}m</span>
            </div>
            <h2 className="mt-0.5 truncate text-sm font-bold leading-snug sm:text-base">
              {chapter.title}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              data-testid="codex-player-xp-pill"
              className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300"
            >
              ⚡ {xp} XP
            </span>
            <span
              data-testid="codex-lesson-progress-pill"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                viewedSteps.length >= 5
                  ? isDark
                    ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : isDark
                    ? 'border-zinc-700 bg-zinc-800 text-zinc-300'
                    : 'border-zinc-200 bg-white text-zinc-700'
              }`}
            >
              {Math.min(5, viewedSteps.length)}/5
            </span>
          </div>
        </div>

        {/* 5-Step Interactive Stepper */}
        <div
          data-testid="codex-lesson-stepper"
          role="tablist"
          aria-label="Lesson progression steps"
          className="mt-2 grid grid-cols-5 gap-1"
        >
          {CODEX_LESSON_STEPS.map((step) => {
            const isActive = step.id === activeStep;
            const isViewed = viewedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`codex-lesson-step-${step.id}`}
                onClick={() => onSelectStep(step.id)}
                className={`flex min-w-0 items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-[10.5px] font-semibold transition sm:text-[11px] ${
                  isActive
                    ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                    : isViewed
                      ? isDark
                        ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-200 hover:bg-zinc-800'
                        : 'border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100/70'
                      : isDark
                        ? 'border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <span className="truncate">{step.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Interactive Step Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3 sm:px-4 sm:py-3.5">
        {activeStep === 'concept' && (
          <div data-testid="codex-step-body-concept" className="space-y-3">
            {/* Big Idea + Core Rule */}
            <div
              className={`rounded-xl border p-3 ${
                isDark
                  ? 'border-amber-500/30 bg-amber-950/25'
                  : 'border-amber-200 bg-amber-50/75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  The Big Secret
                </span>
                {peelCountMet && (
                  <span
                    data-testid="codex-step1-explored-badge"
                    className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300"
                  >
                    Explored ✓
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium leading-relaxed sm:text-[13px]">
                <RichLessonText
                  text={lesson.step1Concept.hook}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
              <div
                className={`mt-2 rounded-lg border px-2.5 py-2 text-xs font-semibold leading-snug ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-900/90 text-zinc-100'
                    : 'border-amber-200/80 bg-white text-zinc-900'
                }`}
              >
                Rule:{' '}
                <RichLessonText
                  text={lesson.step1Concept.coreLaw}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </div>
            </div>

            {/* Interactive 4-Stop X-Ray Layer Peel Toy */}
            <div className={`rounded-xl border p-3 space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">
                  X-Ray Layer Peel (Tap to Slice 3D)
                </span>
                <span className={`text-[10.5px] font-medium ${mutedText}`}>
                  {exploredPeelSteps.length}/4 peeked
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {PEEL_STOPS.map((stop) => {
                  const isCurrent = activeVisualStep === stop.step;
                  const isPeeked = exploredPeelSteps.includes(stop.step);
                  return (
                    <button
                      key={stop.step}
                      type="button"
                      data-testid={`codex-peel-${stop.step}`}
                      onClick={() => handleSelectPeelStop(stop.step)}
                      className={`rounded-lg border px-1.5 py-1.5 text-[10.5px] font-bold transition ${
                        isCurrent
                          ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                          : isPeeked
                            ? isDark
                              ? 'border-emerald-700/60 bg-emerald-950/35 text-emerald-200'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : isDark
                              ? 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      {stop.short}
                    </button>
                  );
                })}
              </div>

              <div
                data-testid="codex-peel-callout"
                className={`rounded-lg border px-2.5 py-2 text-xs leading-relaxed ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-900/90 text-zinc-200'
                    : 'border-zinc-200 bg-white text-zinc-800'
                }`}
              >
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  What to Notice:{' '}
                </span>
                {lesson.step1Concept.peelCallouts[peelIdx]}
              </div>

              {spotlightTerms.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className={`text-[10.5px] font-semibold ${mutedText}`}>
                    Locate in 3D:
                  </span>
                  {spotlightTerms.map((term) => (
                    <button
                      key={term.id}
                      type="button"
                      data-testid={`codex-quick-spotlight-${term.id}`}
                      onClick={() => onHighlight3D(term)}
                      className="rounded-full border border-amber-500/40 bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/22 dark:text-amber-300"
                    >
                      ✨ {languageMode === 'pro' ? term.proTerm : term.plainLabel}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={`rounded-xl border p-2.5 text-xs ${cardBg}`}>
              <span className="font-bold">Drawing Shortcut: </span>
              <span className={mutedText}>
                <RichLessonText
                  text={lesson.step1Concept.visualTakeaway}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </span>
            </div>
          </div>
        )}

        {activeStep === 'mechanics' && (
          <div data-testid="codex-step-body-mechanics" className="space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider sm:text-[13px]">
                {lesson.step2Mechanics.title}
              </h3>
              <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                <RichLessonText
                  text={lesson.step2Mechanics.clinicalSummary}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
            </div>

            <LessonSchematic
              id={lesson.step2Mechanics.schematicId}
              theme={studioTheme}
              scrubberValue={scrubberValue}
              languageMode={languageMode}
            />

            {/* Visual Plain-English Gauge Bars */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {lesson.step2Mechanics.romBadges.map((badge) => {
                const barFill = ROM_BAR_COLORS[badge.tone] ?? 'bg-rose-500';
                return (
                  <div
                    key={badge.label}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-1 font-semibold">
                      <span className="truncate">
                        {languageMode === 'plain' && badge.plainLabel
                          ? badge.plainLabel
                          : badge.label}
                      </span>
                      <span className="shrink-0 font-bold opacity-85">{badge.value}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                      <div
                        className={`h-full rounded-full ${barFill}`}
                        style={{ width: `${Math.max(8, Math.min(100, badge.gaugePercent))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Play-With-the-Joint Scrubber & Discovery Mission */}
            <div
              className={`rounded-xl border p-3 ${
                discoveryUnlocked
                  ? isDark
                    ? 'border-emerald-500/50 bg-emerald-950/30'
                    : 'border-emerald-300 bg-emerald-50/75'
                  : cardBg
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="codex-lesson-scrubber-input"
                  className="text-xs font-bold"
                >
                  Try It Live · {chapter.scrubber.label}
                </label>
                <span
                  data-testid="codex-lesson-scrubber-readout"
                  className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-300"
                >
                  {scrubberValue}
                  {chapter.scrubber.unit}
                </span>
              </div>
              <input
                id="codex-lesson-scrubber-input"
                data-testid="codex-lesson-scrubber"
                type="range"
                min={chapter.scrubber.min}
                max={chapter.scrubber.max}
                step={chapter.scrubber.step ?? 1}
                value={scrubberValue}
                onChange={(e) => onChangeScrubberValue(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer accent-amber-500"
              />
              {discoveryUnlocked ? (
                <div
                  data-testid="codex-discovery-unlocked"
                  className="mt-2 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  {lesson.step2Mechanics.discoveryGoal.unlockedMessage} (+10 XP)
                </div>
              ) : (
                <p className={`mt-1.5 text-[11px] font-medium ${mutedText}`}>
                  🎯 Mission: {lesson.step2Mechanics.discoveryGoal.goalPrompt}
                </p>
              )}
            </div>
          </div>
        )}

        {activeStep === 'states' && (
          <div data-testid="codex-step-body-states" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider sm:text-[13px]">
                {lesson.step3States.title}
              </h3>
              <div
                className={`inline-flex rounded-lg border p-0.5 ${
                  isDark ? 'border-zinc-700 bg-zinc-800' : 'border-zinc-200 bg-zinc-100'
                }`}
              >
                {STATE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`codex-state-${tab.id}`}
                    onClick={() => setTissueState(tab.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                      tissueState === tab.id
                        ? 'bg-amber-500 text-white shadow-sm'
                        : isDark
                          ? 'text-zinc-300 hover:text-white'
                          : 'text-zinc-700 hover:text-zinc-950'
                    }`}
                  >
                    <span className="mr-1">{tab.emoji}</span>
                    {languageMode === 'pro' ? tab.proLabel : tab.plainLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Action Movers */}
            <div className="space-y-2">
              {lesson.step3States.movers.map((mover) => {
                const activeMeta =
                  STATE_TABS.find((t) => t.id === tissueState) ?? STATE_TABS[0];
                return (
                  <div
                    key={mover.name}
                    data-testid="codex-mover-state-card"
                    className={`rounded-xl border p-2.5 ${cardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-block h-3 w-3 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: mover.familyColor }}
                        />
                        <span className="text-xs font-bold">
                          <RichLessonText
                            text={mover.name}
                            languageMode={languageMode}
                            studioTheme={studioTheme}
                            onHighlight3D={onHighlight3D}
                          />
                        </span>
                      </div>
                      <span className={`text-[10.5px] font-medium ${mutedText}`}>
                        {mover.familyLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium leading-relaxed">
                      <span className="mr-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                        {activeMeta.cue}
                      </span>
                      <RichLessonText
                        text={mover[tissueState]}
                        languageMode={languageMode}
                        studioTheme={studioTheme}
                        onHighlight3D={onHighlight3D}
                      />
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Quick Eye Check Quiz (0 WebGL Draws!) */}
            <div
              data-testid="codex-quick-check"
              className={`rounded-xl border p-3 space-y-2 ${
                isDark
                  ? 'border-indigo-500/35 bg-indigo-950/25'
                  : 'border-indigo-200 bg-indigo-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  Quick Eye Check · +10 XP
                </span>
                {(quickCheckPassed || selectedQcOpt?.isCorrect) && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                    Passed ✓
                  </span>
                )}
              </div>
              <p className="text-xs font-bold leading-snug">
                {lesson.step3States.quickCheck.question}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {lesson.step3States.quickCheck.options.map((opt, idx) => {
                  const isPicked = selectedQcOptionId === opt.id;
                  const optStyle = isPicked
                    ? opt.isCorrect
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-amber-500 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                    : isDark
                      ? 'border-zinc-700 bg-zinc-900/90 text-zinc-200 hover:bg-zinc-800'
                      : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`codex-qc-opt-${idx}`}
                      onClick={() => {
                        setSelectedQcOptionId(opt.id);
                        if (opt.isCorrect) {
                          onAwardXp(
                            lesson.step3States.quickCheck.xpReward,
                            `qc:${chapter.id}`,
                            { chapterId: chapter.id, passedQuickCheck: true }
                          );
                          if (!audioMuted) playSoftBell('complete');
                        }
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition ${optStyle}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {selectedQcOpt && (
                <div
                  data-testid="codex-qc-feedback"
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    selectedQcOpt.isCorrect
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {selectedQcOpt.feedback}
                </div>
              )}
            </div>

            {/* Compact Edge Rule Reminder */}
            <div className={`rounded-xl border p-2.5 text-[11.5px] space-y-1 ${cardBg}`}>
              <div className="font-bold uppercase tracking-wider text-[10px]">
                Edge Cheat Sheet
              </div>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Sharp: </strong>
                <RichLessonText
                  text={lesson.step3States.edgeRule.hard}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Medium: </strong>
                <RichLessonText
                  text={lesson.step3States.edgeRule.firm}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Soft: </strong>
                <RichLessonText
                  text={lesson.step3States.edgeRule.soft}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
            </div>
          </div>
        )}

        {activeStep === 'forensic' && (
          <div data-testid="codex-step-body-forensic" className="space-y-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
                Mini-Game · Spot &amp; Fix the Mistake
              </div>
              <h3 className="text-xs font-bold sm:text-[13px]">
                {lesson.step4Forensic.trapTitle}
              </h3>
            </div>

            {!hasFixedOnce && forensicMode !== 'fix' ? (
              <div
                data-testid="codex-forensic-beat-a"
                className={`rounded-xl border p-3 space-y-2.5 ${
                  isDark
                    ? 'border-rose-500/40 bg-rose-950/25'
                    : 'border-rose-200 bg-rose-50/75'
                }`}
              >
                <div className="text-xs font-bold text-rose-600 dark:text-rose-300">
                  ⚠️ Something looks wrong in the 3D pose...
                </div>
                <p className="text-xs font-semibold">{lesson.step4Forensic.flawPrompt}</p>
                <div className="space-y-1.5">
                  {lesson.step4Forensic.flawOptions.map((opt, idx) => {
                    const isPicked = selectedFlawOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`codex-flaw-opt-${idx}`}
                        onClick={() => {
                          setSelectedFlawOptionId(opt.id);
                          if (opt.isCorrect) {
                            triggerFixPose();
                          }
                        }}
                        className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition ${
                          isPicked && !opt.isCorrect
                            ? 'border-amber-500 bg-amber-500/20 text-amber-900 dark:text-amber-200'
                            : isDark
                              ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                              : 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {selectedFlawOpt && !selectedFlawOpt.isCorrect && (
                  <p className="rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
                    {selectedFlawOpt.feedback}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="codex-forensic-trap-btn"
                    onClick={() => onApplyForensicMode('trap', lesson.step4Forensic)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      forensicMode === 'trap'
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : isDark
                          ? 'border-zinc-700 bg-zinc-800 text-zinc-200'
                          : 'border-zinc-300 bg-white text-zinc-800'
                    }`}
                  >
                    ✕ Broken Mistake
                  </button>
                  <button
                    type="button"
                    data-testid="codex-fix-pose-btn"
                    onClick={triggerFixPose}
                    className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
                  >
                    Fix the Pose ✨
                  </button>
                </div>
              </div>
            ) : (
              <div
                data-testid="codex-forensic-beat-b"
                className="space-y-3"
              >
                <div
                  className={`rounded-xl border p-3 ${
                    isDark
                      ? 'border-emerald-500/40 bg-emerald-950/30'
                      : 'border-emerald-200 bg-emerald-50/80'
                  }`}
                >
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    ✨ Pose Repaired! (+15 XP)
                  </div>
                  <p className="mt-1 text-xs leading-relaxed">
                    <strong>Why It Works: </strong>
                    <RichLessonText
                      text={lesson.step4Forensic.whyItWorks}
                      languageMode={languageMode}
                      studioTheme={studioTheme}
                      onHighlight3D={onHighlight3D}
                    />
                  </p>
                </div>

                {/* Compare Broken <-> Fixed */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="codex-forensic-trap-btn"
                    onClick={() => onApplyForensicMode('trap', lesson.step4Forensic)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      forensicMode === 'trap'
                        ? 'border-rose-500 bg-rose-600 text-white shadow-md'
                        : isDark
                          ? 'border-rose-500/40 bg-rose-950/30 text-rose-200 hover:bg-rose-950/50'
                          : 'border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100'
                    }`}
                  >
                    <div className="text-xs font-bold">✕ Compare Broken</div>
                    <div className="mt-0.5 text-[10.5px] opacity-90">See Mistake Rig</div>
                  </button>

                  <button
                    type="button"
                    data-testid="codex-forensic-fix-btn"
                    onClick={() => onApplyForensicMode('fix', lesson.step4Forensic)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      forensicMode === 'fix'
                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-md'
                        : isDark
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200 hover:bg-emerald-950/50'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    <div className="text-xs font-bold">✓ Compare Fixed</div>
                    <div className="mt-0.5 text-[10.5px] opacity-90">See Fixed Rig</div>
                  </button>
                </div>

                {forensicMode && (
                  <div
                    data-testid="codex-forensic-active-note"
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      forensicMode === 'trap'
                        ? isDark
                          ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                          : 'border-rose-200 bg-rose-50 text-rose-900'
                        : isDark
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    {forensicMode === 'trap'
                      ? lesson.step4Forensic.trapVisualNote
                      : lesson.step4Forensic.fixVisualNote}
                  </div>
                )}

                <div className={`rounded-xl border p-2.5 text-xs space-y-1.5 ${cardBg}`}>
                  <div>
                    <span className="font-bold text-rose-600 dark:text-rose-400">Common Trap: </span>
                    <span className={mutedText}>
                      <RichLessonText
                        text={lesson.step4Forensic.trapCause}
                        languageMode={languageMode}
                        studioTheme={studioTheme}
                        onHighlight3D={onHighlight3D}
                      />
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Fix: </span>
                    <span className={mutedText}>
                      <RichLessonText
                        text={lesson.step4Forensic.surgicalFix}
                        languageMode={languageMode}
                        studioTheme={studioTheme}
                        onHighlight3D={onHighlight3D}
                      />
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeStep === 'palpation' && (
          <div data-testid="codex-step-body-palpation" className="space-y-3">
            <div
              className={`rounded-xl border p-3 ${
                isDark
                  ? 'border-emerald-500/35 bg-emerald-950/25'
                  : 'border-emerald-200 bg-emerald-50/75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Feel It On Yourself
                  </div>
                  <h3 className="text-xs font-bold sm:text-sm">
                    {lesson.step5Palpation.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {/* Circular SVG countdown ring (0 idle WebGL draws!) */}
                  <div className="relative flex h-11 w-11 items-center justify-center">
                    <svg className="h-11 w-11 -rotate-90" viewBox="0 0 40 40">
                      <circle
                        cx="20"
                        cy="20"
                        r="16"
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity="0.18"
                        strokeWidth="3.5"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r="16"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="3.5"
                        strokeDasharray="100.53"
                        strokeDashoffset={
                          100.53 *
                          (1 - palpationSeconds / lesson.step5Palpation.durationSec)
                        }
                        strokeLinecap="round"
                      />
                    </svg>
                    <span
                      data-testid="codex-palpation-timer"
                      className="absolute font-mono text-[11px] font-bold"
                    >
                      {palpationSeconds}s
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="codex-palpation-start-btn"
                    onClick={() => {
                      if (palpationSeconds === 0) {
                        setPalpationSeconds(lesson.step5Palpation.durationSec);
                        setPalpationRunning(true);
                      } else {
                        setPalpationRunning((prev) => !prev);
                      }
                    }}
                    className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-zinc-700 dark:bg-amber-500 dark:hover:bg-amber-400"
                  >
                    {palpationRunning
                      ? 'Pause'
                      : palpationSeconds === 0
                        ? 'Restart'
                        : palpationSeconds < lesson.step5Palpation.durationSec
                          ? 'Resume'
                          : 'Start 30s'}
                  </button>
                </div>
              </div>

              <p className="mt-2.5 text-xs font-semibold leading-relaxed">
                1. Do This:{' '}
                <RichLessonText
                  text={lesson.step5Palpation.bodyCue}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
              <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>
                2. Feel What Changes:{' '}
                <RichLessonText
                  text={lesson.step5Palpation.feelWhat}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>

              <button
                type="button"
                data-testid="codex-felt-it-btn"
                onClick={() => {
                  setPalpationRunning(false);
                  setChapterCompletedLocal(true);
                  onAwardXp(25, `complete:${chapter.id}`, { chapterId: chapter.id });
                  if (!audioMuted) playSoftBell('session-end');
                }}
                className={`mt-2.5 w-full rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  chapterCompletedLocal
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : isDark
                      ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/50'
                      : 'border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100/70'
                }`}
              >
                {chapterCompletedLocal ? 'Confirmed! Felt It ✓ (+25 XP)' : 'I Felt It! ✓'}
              </button>
            </div>

            {chapterCompletedLocal && (
              <div
                data-testid="codex-chapter-complete-banner"
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                  isDark
                    ? 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                    : 'border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                <span>
                  Chapter {chapter.number} Complete! +25 XP
                </span>
                {hasNextChapter && (
                  <button
                    type="button"
                    data-testid="codex-complete-next-ch-btn"
                    onClick={onNextChapter}
                    className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-400"
                  >
                    Next Ch. →
                  </button>
                )}
              </div>
            )}

            <div className={`rounded-xl border p-3 text-xs ${cardBg}`}>
              <div className="font-bold">Sketch Lab Mission</div>
              <p className={`mt-1 leading-relaxed ${mutedText}`}>
                <RichLessonText
                  text={lesson.step5Palpation.labBridgeLine}
                  languageMode={languageMode}
                  studioTheme={studioTheme}
                  onHighlight3D={onHighlight3D}
                />
              </p>
              <ul className="mt-2 space-y-1">
                {lesson.step5Palpation.missionChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-1.5 text-[11.5px]">
                    <span className="mt-0.5 text-amber-500">▸</span>
                    <span className={mutedText}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              data-testid="codex-start-lab-btn"
              onClick={() => onSwitchMode('practice')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-amber-400"
            >
              <span>Launch Sketch Lab →</span>
            </button>
          </div>
        )}
      </div>

      {/* Sticky Bottom Lesson Nav */}
      <div
        className={`flex shrink-0 items-center justify-between gap-2 border-t px-3.5 py-2.5 sm:px-4 ${
          isDark ? 'border-zinc-800 bg-zinc-950/75' : 'border-zinc-200 bg-stone-50/90'
        }`}
      >
        <button
          type="button"
          data-testid="codex-lesson-prev-step"
          disabled={!prevStep}
          onClick={() => prevStep && onSelectStep(prevStep.id)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-35 ${
            isDark
              ? 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
              : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
          }`}
        >
          ← Back
        </button>

        <span className={`text-[11px] font-semibold ${mutedText}`}>
          Step {activeIdx + 1} / 5
        </span>

        {nextStep ? (
          <button
            type="button"
            data-testid="codex-lesson-next-step"
            onClick={() => onSelectStep(nextStep.id)}
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-zinc-700 dark:bg-amber-500 dark:hover:bg-amber-400"
          >
            Next: {nextStep.label} →
          </button>
        ) : (
          <button
            type="button"
            data-testid="codex-lesson-footer-lab-btn"
            onClick={() => onSwitchMode('practice')}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-400"
          >
            Launch Sketch Lab →
          </button>
        )}
      </div>
    </aside>
  );
}
