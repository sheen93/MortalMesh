'use client';

import React, { useEffect, useState } from 'react';
import {
  CODEX_LESSON_STEPS,
  type CodexChapterMode,
  type CodexChapterSpec,
  type CodexForensicToggle,
  type CodexLessonModule,
  type CodexLessonStepId,
  type CodexVisualStep,
} from '@/types/codex';
import { getCodexLesson } from '@/data/livingMachine/lessonContent';
import { LessonSchematic } from '@/components/codex/LessonSchematics';

type MuscleStateTab = 'neutral' | 'contracted' | 'stretched';

interface CodexLessonPlayerProps {
  chapter: CodexChapterSpec;
  activeStep: CodexLessonStepId;
  viewedSteps: CodexLessonStepId[];
  activeVisualStep: CodexVisualStep;
  scrubberValue: number;
  forensicMode: CodexForensicToggle | null;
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
}

const ROM_TONE_STYLES: Record<string, { light: string; dark: string }> = {
  bone: {
    light: 'border-rose-200 bg-rose-50 text-rose-900',
    dark: 'border-rose-500/30 bg-rose-950/40 text-rose-200',
  },
  flexor: {
    light: 'border-pink-200 bg-pink-50 text-pink-900',
    dark: 'border-pink-500/30 bg-pink-950/40 text-pink-200',
  },
  extensor: {
    light: 'border-sky-200 bg-sky-50 text-sky-900',
    dark: 'border-sky-500/30 bg-sky-950/40 text-sky-200',
  },
  stabilizer: {
    light: 'border-lime-200 bg-lime-50 text-lime-900',
    dark: 'border-lime-500/30 bg-lime-950/40 text-lime-200',
  },
  spiral: {
    light: 'border-amber-200 bg-amber-50 text-amber-900',
    dark: 'border-amber-500/30 bg-amber-950/40 text-amber-200',
  },
  fat: {
    light: 'border-orange-200 bg-orange-50 text-orange-900',
    dark: 'border-orange-500/30 bg-orange-950/40 text-orange-200',
  },
};

export function CodexLessonPlayer({
  chapter,
  activeStep,
  viewedSteps,
  activeVisualStep,
  scrubberValue,
  forensicMode,
  studioTheme,
  isCompact,
  topOffsetPx,
  onSelectStep,
  onSelectVisualStep,
  onChangeScrubberValue,
  onApplyForensicMode,
  onSwitchMode,
}: CodexLessonPlayerProps) {
  const isDark = studioTheme === 'dark' || studioTheme === 'neutral-gray';
  const lesson = getCodexLesson(chapter.id);

  // Purely local UI state for Step 3 & Step 5 so toggling tissue states or ticking 1 Hz timer
  // triggers ZERO React updates in page.tsx and ZERO idle WebGL draw calls.
  const [tissueState, setTissueState] = useState<MuscleStateTab>('neutral');
  const [palpationSeconds, setPalpationSeconds] = useState<number>(30);
  const [palpationRunning, setPalpationRunning] = useState<boolean>(false);

  // Reset Step 3 / Step 5 local state when switching chapters.
  useEffect(() => {
    setTissueState('neutral');
    setPalpationSeconds(lesson.step5Palpation.durationSec);
    setPalpationRunning(false);
  }, [chapter.id, lesson.step5Palpation.durationSec]);

  // 1 Hz countdown timer exclusively inside DOM state (never touches 3D engine).
  useEffect(() => {
    if (!palpationRunning) return undefined;
    const id = window.setInterval(() => {
      setPalpationSeconds((prev) => {
        if (prev <= 1) {
          setPalpationRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [palpationRunning]);

  const activeIdx = CODEX_LESSON_STEPS.findIndex((s) => s.id === activeStep);
  const prevStep = activeIdx > 0 ? CODEX_LESSON_STEPS[activeIdx - 1] : null;
  const nextStep =
    activeIdx >= 0 && activeIdx < CODEX_LESSON_STEPS.length - 1
      ? CODEX_LESSON_STEPS[activeIdx + 1]
      : null;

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

  return (
    <aside
      data-testid="codex-lesson-player"
      style={containerStyle}
      className={`flex flex-col backdrop-blur-md shadow-2xl ${
        isCompact ? 'rounded-t-2xl border-t' : 'border-l'
      } ${borderSurface}`}
      aria-label={`Chapter ${chapter.number} Guided Lesson`}
    >
      {/* Header + 5-Step Progress Rail */}
      <div
        className={`shrink-0 border-b px-3.5 py-2.5 sm:px-4 sm:py-3 ${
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
          <span
            data-testid="codex-lesson-progress-pill"
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              viewedSteps.length >= 5
                ? isDark
                  ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : isDark
                  ? 'border-zinc-700 bg-zinc-800 text-zinc-300'
                  : 'border-zinc-200 bg-white text-zinc-700'
            }`}
          >
            {Math.min(5, viewedSteps.length)}/5 Read
          </span>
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

      {/* Scrollable Step Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3 sm:px-4 sm:py-4">
        {activeStep === 'concept' && (
          <div data-testid="codex-step-body-concept" className="space-y-3">
            <div
              className={`rounded-xl border p-3 ${
                isDark
                  ? 'border-amber-500/30 bg-amber-950/25'
                  : 'border-amber-200 bg-amber-50/75'
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Core Concept Hook
              </div>
              <p className="mt-1 text-xs font-medium leading-relaxed sm:text-[13px]">
                {lesson.step1Concept.hook}
              </p>
              <div
                className={`mt-2 rounded-lg border px-2.5 py-2 text-xs font-semibold leading-snug ${
                  isDark
                    ? 'border-zinc-700 bg-zinc-900/90 text-zinc-100'
                    : 'border-amber-200/80 bg-white text-zinc-900'
                }`}
              >
                Law: {lesson.step1Concept.coreLaw}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Interactive 3-Layer Build (Inspect in 3D)
                </span>
                <span className={`text-[10.5px] ${mutedText}`}>Tap card to flip 3D Plate</span>
              </div>
              <div className="space-y-2">
                {[
                  {
                    id: 'layer1',
                    label: 'Layer 1 · Bony Armature & Pins',
                    text: lesson.step1Concept.threeLayers.layer1Armature,
                    targetStep: 2 as CodexVisualStep,
                    accent: 'border-l-rose-500',
                  },
                  {
                    id: 'layer2',
                    label: 'Layer 2 · Functional Muscle Engine',
                    text: lesson.step1Concept.threeLayers.layer2Muscles,
                    targetStep: 3 as CodexVisualStep,
                    accent: 'border-l-sky-500',
                  },
                  {
                    id: 'layer3',
                    label: 'Layer 3 · Fat Cushions & Skin Ink',
                    text: lesson.step1Concept.threeLayers.layer3SkinFat,
                    targetStep: 4 as CodexVisualStep,
                    accent: 'border-l-amber-500',
                  },
                ].map((layer) => {
                  const isCurrentPlate =
                    activeVisualStep === layer.targetStep ||
                    (layer.targetStep === 2 && activeVisualStep === 1);
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      data-testid={`codex-concept-${layer.id}-btn`}
                      onClick={() => onSelectVisualStep(layer.targetStep)}
                      className={`w-full rounded-xl border border-l-4 p-2.5 text-left transition ${layer.accent} ${
                        isCurrentPlate
                          ? isDark
                            ? 'border-amber-400 bg-zinc-800 shadow-sm'
                            : 'border-amber-400 bg-amber-50/50 shadow-sm'
                          : `${cardBg} hover:opacity-95`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{layer.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            isCurrentPlate
                              ? 'bg-amber-500 text-white'
                              : isDark
                                ? 'bg-zinc-700 text-zinc-300'
                                : 'bg-zinc-200 text-zinc-700'
                          }`}
                        >
                          {isCurrentPlate ? 'Active in 3D' : `Show Plate ${layer.targetStep}`}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                        {layer.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-xl border p-2.5 text-xs ${cardBg}`}>
              <span className="font-bold">Visual Takeaway: </span>
              <span className={mutedText}>{lesson.step1Concept.visualTakeaway}</span>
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
                {lesson.step2Mechanics.clinicalSummary}
              </p>
            </div>

            <LessonSchematic
              id={lesson.step2Mechanics.schematicId}
              theme={studioTheme}
              scrubberValue={scrubberValue}
            />

            {/* ROM & Tone Badges */}
            <div className="flex flex-wrap gap-1.5">
              {lesson.step2Mechanics.romBadges.map((badge) => {
                const style = ROM_TONE_STYLES[badge.tone] ?? ROM_TONE_STYLES.bone;
                return (
                  <div
                    key={badge.label}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      isDark ? style.dark : style.light
                    }`}
                  >
                    <span className="opacity-75">{badge.label}: </span>
                    <span className="font-bold">{badge.value}</span>
                  </div>
                );
              })}
            </div>

            {/* Mirrored Live Biomechanics Scrubber */}
            <div className={`rounded-xl border p-3 ${cardBg}`}>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="codex-lesson-scrubber-input"
                  className="text-xs font-bold"
                >
                  {chapter.scrubber.label}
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
              <p className={`mt-1.5 text-[11px] leading-snug ${mutedText}`}>
                {lesson.step2Mechanics.scrubberPrompt}
              </p>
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
                {(['neutral', 'contracted', 'stretched'] as MuscleStateTab[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`codex-state-${tab}`}
                    onClick={() => setTissueState(tab)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize transition ${
                      tissueState === tab
                        ? 'bg-amber-500 text-white shadow-sm'
                        : isDark
                          ? 'text-zinc-300 hover:text-white'
                          : 'text-zinc-700 hover:text-zinc-950'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Active State Movers */}
            <div className="space-y-2">
              {lesson.step3States.movers.map((mover) => (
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
                      <span className="text-xs font-bold">{mover.name}</span>
                    </div>
                    <span className={`text-[10.5px] font-medium ${mutedText}`}>
                      {mover.familyLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed">
                    <span className="mr-1.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                      {tissueState}
                    </span>
                    {mover[tissueState]}
                  </p>
                </div>
              ))}
            </div>

            {/* Three-Edge Law Card */}
            <div className={`rounded-xl border p-2.5 text-xs space-y-1 ${cardBg}`}>
              <div className="font-bold uppercase tracking-wider text-[10.5px]">
                Three-Edge Law Cheat Sheet
              </div>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Hard: </strong>
                {lesson.step3States.edgeRule.hard}
              </p>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Firm: </strong>
                {lesson.step3States.edgeRule.firm}
              </p>
              <p className={mutedText}>
                <strong className={isDark ? 'text-zinc-100' : 'text-zinc-900'}>Soft: </strong>
                {lesson.step3States.edgeRule.soft}
              </p>
            </div>

            {/* Overlap Stacks */}
            {lesson.step3States.overlapStacks.map((stack) => (
              <div
                key={stack.pose}
                className={`rounded-xl border p-2.5 text-xs ${
                  isDark
                    ? 'border-sky-500/30 bg-sky-950/20'
                    : 'border-sky-200 bg-sky-50/70'
                }`}
              >
                <div className="font-bold">{stack.pose} · Overlap Priority</div>
                <div className={`mt-1 text-[11px] font-medium ${mutedText}`}>
                  {stack.stackOrder}
                </div>
                <div className="mt-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  Tip: {stack.quickFix}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeStep === 'forensic' && (
          <div data-testid="codex-step-body-forensic" className="space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider sm:text-[13px]">
                {lesson.step4Forensic.trapTitle}
              </h3>
              <p className={`mt-1 text-xs ${mutedText}`}>
                Compare the amateur mistake against the surgical anatomical fix directly on the live 3D mannequin.
              </p>
            </div>

            {/* Interactive 3D Trap vs Fix Toggle */}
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
                <div className="text-xs font-bold">✕ Common Trap</div>
                <div className="mt-0.5 text-[10.5px] opacity-90">
                  Pose 3D Broken Mistake
                </div>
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
                <div className="text-xs font-bold">✓ Surgical Fix</div>
                <div className="mt-0.5 text-[10.5px] opacity-90">
                  Pose 3D Correct Rig
                </div>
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

            <div className={`rounded-xl border p-3 text-xs space-y-2 ${cardBg}`}>
              <div>
                <span className="font-bold text-rose-600 dark:text-rose-400">Symptom: </span>
                <span className={mutedText}>{lesson.step4Forensic.trapSymptom}</span>
              </div>
              <div>
                <span className="font-bold">Root Cause: </span>
                <span className={mutedText}>{lesson.step4Forensic.trapCause}</span>
              </div>
              <div>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Surgical Fix: </span>
                <span className={mutedText}>{lesson.step4Forensic.surgicalFix}</span>
              </div>
            </div>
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
                    Real-Body 30s Check
                  </div>
                  <h3 className="text-xs font-bold sm:text-sm">
                    {lesson.step5Palpation.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    data-testid="codex-palpation-timer"
                    className={`min-w-[48px] rounded-lg border px-2 py-1 text-center font-mono text-sm font-bold ${
                      palpationSeconds === 0
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : isDark
                          ? 'border-zinc-700 bg-zinc-900 text-amber-300'
                          : 'border-zinc-200 bg-white text-zinc-900'
                    }`}
                  >
                    {palpationSeconds}s
                  </span>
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
                1. Do This: {lesson.step5Palpation.bodyCue}
              </p>
              <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>
                2. Feel What Changes: {lesson.step5Palpation.feelWhat}
              </p>
            </div>

            <div className={`rounded-xl border p-3 text-xs ${cardBg}`}>
              <div className="font-bold">Next: Transfer to Pad Practice Lab</div>
              <p className={`mt-1 leading-relaxed ${mutedText}`}>
                {lesson.step5Palpation.labBridgeLine}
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
              <span>Start Practice Lab →</span>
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
            Practice Lab →
          </button>
        )}
      </div>
    </aside>
  );
}
