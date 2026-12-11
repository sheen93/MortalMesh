import type {
  CodexChapterId,
  CodexChapterProgress,
  CodexChapterSpec,
  CodexLabTemplateId,
  CodexLessonStepId,
  CodexPrefsState,
  CodexProgressState,
  CodexRecallEntry,
  CodexSheetId,
  CodexStudyCapture,
  RouletteMode,
} from '@/types/codex';

export const CODEX_PROGRESS_STORAGE_KEY = 'mortal-mesh:codex:v1';
export const CODEX_PREFS_STORAGE_KEY = 'mortal-mesh:codex-prefs:v1';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_SAVED_STUDIES = 16;

export function createDefaultCodexPrefs(): CodexPrefsState {
  return {
    version: 1,
    languageMode: 'plain',
    audioMuted: false,
  };
}

export function loadCodexPrefs(): CodexPrefsState {
  if (typeof window === 'undefined') return createDefaultCodexPrefs();
  try {
    const raw = window.localStorage.getItem(CODEX_PREFS_STORAGE_KEY);
    if (!raw) return createDefaultCodexPrefs();
    const parsed = JSON.parse(raw) as Partial<CodexPrefsState> | null;
    if (!parsed || parsed.version !== 1) return createDefaultCodexPrefs();
    return {
      version: 1,
      languageMode: parsed.languageMode === 'pro' ? 'pro' : 'plain',
      audioMuted: Boolean(parsed.audioMuted),
    };
  } catch {
    return createDefaultCodexPrefs();
  }
}

export function saveCodexPrefs(prefs: CodexPrefsState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CODEX_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createDefaultCodexProgress(): CodexProgressState {
  return {
    version: 1,
    lastChapterId: 'ch-01',
    completedChapters: [],
    completedSheets: [],
    recallByChapter: {},
    chapterProgressById: {},
    savedStudies: [],
    xp: 0,
    streakDays: 0,
    lastStudyDateIso: null,
    awardedRewardIds: [],
    quickChecksPassed: [],
    dailyRouletteStreak: 0,
    lastDailySeedCompleted: null,
    dailySeedRoundScores: [],
    rouletteBestScore: 0,
    rouletteMasteredIds: [],
    rouletteMissedIds: [],
  };
}

export function loadCodexProgress(): CodexProgressState {
  if (typeof window === 'undefined') return createDefaultCodexProgress();
  try {
    const raw = window.localStorage.getItem(CODEX_PROGRESS_STORAGE_KEY);
    if (!raw) return createDefaultCodexProgress();
    const parsed = JSON.parse(raw) as Partial<CodexProgressState> | null;
    if (!parsed || parsed.version !== 1) return createDefaultCodexProgress();
    return {
      version: 1,
      lastChapterId: parsed.lastChapterId ?? 'ch-01',
      completedChapters: Array.isArray(parsed.completedChapters)
        ? parsed.completedChapters
        : [],
      completedSheets: Array.isArray(parsed.completedSheets)
        ? parsed.completedSheets
        : [],
      recallByChapter:
        parsed.recallByChapter && typeof parsed.recallByChapter === 'object'
          ? parsed.recallByChapter
          : {},
      chapterProgressById:
        parsed.chapterProgressById && typeof parsed.chapterProgressById === 'object'
          ? parsed.chapterProgressById
          : {},
      savedStudies: Array.isArray(parsed.savedStudies)
        ? parsed.savedStudies.slice(0, MAX_SAVED_STUDIES)
        : [],
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      streakDays:
        typeof parsed.streakDays === 'number' && Number.isFinite(parsed.streakDays)
          ? parsed.streakDays
          : 0,
      lastStudyDateIso:
        typeof parsed.lastStudyDateIso === 'string' ? parsed.lastStudyDateIso : null,
      awardedRewardIds: Array.isArray(parsed.awardedRewardIds)
        ? parsed.awardedRewardIds
        : [],
      quickChecksPassed: Array.isArray(parsed.quickChecksPassed)
        ? parsed.quickChecksPassed
        : [],
      dailyRouletteStreak:
        typeof parsed.dailyRouletteStreak === 'number' &&
        Number.isFinite(parsed.dailyRouletteStreak)
          ? parsed.dailyRouletteStreak
          : 0,
      lastDailySeedCompleted:
        typeof parsed.lastDailySeedCompleted === 'string'
          ? parsed.lastDailySeedCompleted
          : null,
      dailySeedRoundScores: Array.isArray(parsed.dailySeedRoundScores)
        ? parsed.dailySeedRoundScores
        : [],
      rouletteBestScore:
        typeof parsed.rouletteBestScore === 'number' &&
        Number.isFinite(parsed.rouletteBestScore)
          ? parsed.rouletteBestScore
          : 0,
      rouletteMasteredIds: Array.isArray(parsed.rouletteMasteredIds)
        ? parsed.rouletteMasteredIds
        : [],
      rouletteMissedIds: Array.isArray(parsed.rouletteMissedIds)
        ? parsed.rouletteMissedIds
        : [],
    };
  } catch {
    return createDefaultCodexProgress();
  }
}

export function saveCodexProgress(state: CodexProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CODEX_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        ...state,
        savedStudies: state.savedStudies.slice(0, MAX_SAVED_STUDIES),
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function nextRecallInterval(currentCount: number): 1 | 4 | 14 {
  if (currentCount <= 1) return 1;
  if (currentCount === 2) return 4;
  return 14;
}

export function recordCodexPractice(
  current: CodexProgressState,
  chapterId: CodexChapterId,
  accuracy: number | null,
  now = Date.now()
): CodexProgressState {
  const prevEntry = current.recallByChapter[chapterId];
  const nextCount = (prevEntry?.completedCount ?? 0) + 1;
  const intervalDays = nextRecallInterval(nextCount);
  const bestAccuracy =
    accuracy !== null
      ? prevEntry?.bestAccuracy != null
        ? Math.max(prevEntry.bestAccuracy, accuracy)
        : accuracy
      : prevEntry?.bestAccuracy ?? null;

  const entry: CodexRecallEntry = {
    chapterId,
    completedCount: nextCount,
    lastPracticedAt: now,
    nextDueAt: now + intervalDays * ONE_DAY_MS,
    intervalDays,
    bestAccuracy,
  };

  const completedSet = new Set<CodexChapterId>(current.completedChapters);
  completedSet.add(chapterId);

  const prevChapterProg = current.chapterProgressById?.[chapterId];
  const nextChapterProg: CodexChapterProgress = {
    chapterId,
    lessonStepsViewed: prevChapterProg?.lessonStepsViewed ?? [],
    lessonCompleted: prevChapterProg?.lessonCompleted ?? false,
    labCompleted: true,
    bestEyeScore: bestAccuracy,
    reviewIntervalDays: intervalDays,
    nextReviewAt: entry.nextDueAt,
  };

  const prevRewards = current.awardedRewardIds ?? [];
  const labRewardKey = `lab:${chapterId}`;
  const labAwarded = prevRewards.includes(labRewardKey);
  const todayIso = getLocalDateIso(now);

  const next: CodexProgressState = {
    ...current,
    lastChapterId: chapterId,
    completedChapters: Array.from(completedSet),
    recallByChapter: {
      ...current.recallByChapter,
      [chapterId]: entry,
    },
    chapterProgressById: {
      ...(current.chapterProgressById ?? {}),
      [chapterId]: nextChapterProg,
    },
    xp: (current.xp ?? 0) + (labAwarded ? 0 : 35),
    streakDays: computeNextStreak(current.lastStudyDateIso, current.streakDays, todayIso),
    lastStudyDateIso: todayIso,
    awardedRewardIds: labAwarded ? prevRewards : [...prevRewards, labRewardKey],
  };
  saveCodexProgress(next);
  return next;
}

export function recordCodexLessonStep(
  current: CodexProgressState,
  chapterId: CodexChapterId,
  stepId: CodexLessonStepId,
  options?: { markCompleted?: boolean }
): CodexProgressState {
  const prevChapterProg = current.chapterProgressById?.[chapterId];
  const prevRecall = current.recallByChapter[chapterId];
  const viewedSet = new Set<CodexLessonStepId>(
    prevChapterProg?.lessonStepsViewed ?? []
  );
  viewedSet.add(stepId);
  const lessonStepsViewed = Array.from(viewedSet);
  const lessonCompleted =
    Boolean(prevChapterProg?.lessonCompleted) ||
    lessonStepsViewed.length >= 5 ||
    Boolean(options?.markCompleted);

  const nextChapterProg: CodexChapterProgress = {
    chapterId,
    lessonStepsViewed,
    lessonCompleted,
    labCompleted:
      Boolean(prevChapterProg?.labCompleted) || Boolean(prevRecall),
    bestEyeScore:
      prevChapterProg?.bestEyeScore ?? prevRecall?.bestAccuracy ?? null,
    reviewIntervalDays:
      prevChapterProg?.reviewIntervalDays ?? prevRecall?.intervalDays ?? null,
    nextReviewAt:
      prevChapterProg?.nextReviewAt ?? prevRecall?.nextDueAt ?? null,
  };

  const next: CodexProgressState = {
    ...current,
    lastChapterId: chapterId,
    chapterProgressById: {
      ...(current.chapterProgressById ?? {}),
      [chapterId]: nextChapterProg,
    },
  };
  saveCodexProgress(next);
  return next;
}

export function getChapterProgressSummary(
  state: CodexProgressState,
  chapterId: CodexChapterId
): {
  stepsViewed: CodexLessonStepId[];
  lessonCompleted: boolean;
  labCompleted: boolean;
  bestEyeScore: number | null;
  reviewIntervalDays: 1 | 4 | 14 | null;
  nextReviewAt: number | null;
} {
  const prog = state.chapterProgressById?.[chapterId];
  const recall = state.recallByChapter[chapterId];
  return {
    stepsViewed: prog?.lessonStepsViewed ?? [],
    lessonCompleted: Boolean(prog?.lessonCompleted),
    labCompleted: Boolean(prog?.labCompleted || recall),
    bestEyeScore: prog?.bestEyeScore ?? recall?.bestAccuracy ?? null,
    reviewIntervalDays: prog?.reviewIntervalDays ?? recall?.intervalDays ?? null,
    nextReviewAt: prog?.nextReviewAt ?? recall?.nextDueAt ?? null,
  };
}

export function getLocalDateIso(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeNextStreak(
  prevIso: string | null | undefined,
  prevStreak: number | undefined,
  todayIso: string
): number {
  if (!prevIso) return 1;
  if (prevIso === todayIso) return Math.max(1, prevStreak ?? 1);
  const [py, pm, pd] = prevIso.split('-').map(Number);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  if ([py, pm, pd, ty, tm, td].some((n) => !Number.isFinite(n))) return 1;
  const prevUtc = Date.UTC(py, pm - 1, pd);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  return todayUtc - prevUtc === ONE_DAY_MS ? Math.max(1, (prevStreak ?? 1) + 1) : 1;
}

export function awardCodexXp(
  current: CodexProgressState,
  deltaXp: number,
  rewardKey: string,
  options?: { chapterId?: CodexChapterId; passedQuickCheck?: boolean },
  now = Date.now()
): CodexProgressState {
  const prevRewards = current.awardedRewardIds ?? [];
  const alreadyAwarded = prevRewards.includes(rewardKey);
  const todayIso = getLocalDateIso(now);
  const nextStreak = computeNextStreak(
    current.lastStudyDateIso,
    current.streakDays,
    todayIso
  );

  const qcSet = new Set<CodexChapterId>(current.quickChecksPassed ?? []);
  if (options?.passedQuickCheck && options.chapterId) {
    qcSet.add(options.chapterId);
  }

  const next: CodexProgressState = {
    ...current,
    xp: (current.xp ?? 0) + (alreadyAwarded ? 0 : Math.max(0, deltaXp)),
    streakDays: nextStreak,
    lastStudyDateIso: todayIso,
    awardedRewardIds: alreadyAwarded ? prevRewards : [...prevRewards, rewardKey],
    quickChecksPassed: Array.from(qcSet),
  };
  saveCodexProgress(next);
  return next;
}

export function getCodexMasterySummary(state: CodexProgressState): {
  xp: number;
  level: number;
  nextLevelXp: number;
  streakDays: number;
  lessonsCompletedCount: number;
  quickChecksCount: number;
} {
  const xp = state.xp ?? 0;
  const level = Math.floor(xp / 100) + 1;
  const nextLevelXp = level * 100;
  const chapterProgEntries = Object.values(state.chapterProgressById ?? {});
  const lessonsCompletedCount = chapterProgEntries.filter(
    (entry) => entry?.lessonCompleted
  ).length;
  return {
    xp,
    level,
    nextLevelXp,
    streakDays: state.streakDays ?? 0,
    lessonsCompletedCount,
    quickChecksCount: state.quickChecksPassed?.length ?? 0,
  };
}

export function markSheetCompleted(
  current: CodexProgressState,
  sheetId: CodexSheetId
): CodexProgressState {
  const set = new Set<CodexSheetId>(current.completedSheets);
  set.add(sheetId);
  const next: CodexProgressState = {
    ...current,
    completedSheets: Array.from(set),
  };
  saveCodexProgress(next);
  return next;
}

export function saveCodexStudyCapture(
  current: CodexProgressState,
  capture: {
    chapterId: CodexChapterId;
    labTemplate: CodexLabTemplateId;
    accuracy: number | null;
    compositeDataUrl: string;
  }
): CodexProgressState {
  const study: CodexStudyCapture = {
    id: `codex-study-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    chapterId: capture.chapterId,
    labTemplate: capture.labTemplate,
    createdAt: Date.now(),
    accuracy: capture.accuracy,
    compositeDataUrl: capture.compositeDataUrl,
  };
  const next: CodexProgressState = {
    ...current,
    savedStudies: [study, ...current.savedStudies].slice(0, MAX_SAVED_STUDIES),
  };
  saveCodexProgress(next);
  return next;
}

export function getTodaysRecallDrill(
  progress: CodexProgressState,
  chapters: ReadonlyArray<CodexChapterSpec>,
  unlocked: boolean,
  now = Date.now()
): { chapter: CodexChapterSpec; reason: string; isDue: boolean } {
  const accessible = chapters.filter((c) => c.freePreview || unlocked);
  const entries = accessible
    .map((ch) => ({ ch, rec: progress.recallByChapter[ch.id] }))
    .filter(
      (item): item is { ch: CodexChapterSpec; rec: CodexRecallEntry } =>
        Boolean(item.rec)
    );

  const due = entries
    .filter((item) => item.rec.nextDueAt <= now)
    .sort((a, b) => a.rec.nextDueAt - b.rec.nextDueAt);

  if (due.length > 0) {
    return {
      chapter: due[0].ch,
      reason: `Spaced Recall (${due[0].rec.intervalDays}d cycle) due now`,
      isDue: true,
    };
  }

  const nextUnread = accessible.find(
    (ch) => !progress.completedChapters.includes(ch.id)
  );
  if (nextUnread) {
    return {
      chapter: nextUnread,
      reason:
        progress.completedChapters.length === 0
          ? 'Start Free Chapter 1 Blueprint'
          : 'Next unread Codex chapter',
      isDue: false,
    };
  }

  const oldest = entries.sort((a, b) => a.rec.nextDueAt - b.rec.nextDueAt)[0];
  return {
    chapter: oldest ? oldest.ch : accessible[0] ?? chapters[0],
    reason: oldest
      ? `Next recall in ${oldest.rec.intervalDays}d (${oldest.rec.bestAccuracy ?? 100}% best)`
      : 'Review Free Preview',
    isDue: false,
  };
}

export function recordRouletteRun(
  current: CodexProgressState,
  payload: {
    mode: RouletteMode;
    dateSeedIso: string;
    totalScore: number;
    results: ReadonlyArray<{
      trapId: string;
      hitTier: 'bullseye' | 'hit' | 'timeout';
      score: number;
    }>;
  },
  now = Date.now()
): CodexProgressState {
  const todayIso = payload.dateSeedIso || getLocalDateIso(now);
  const masteredSet = new Set<string>(current.rouletteMasteredIds ?? []);
  const missedSet = new Set<string>(current.rouletteMissedIds ?? []);

  for (const r of payload.results) {
    if (r.hitTier === 'timeout') {
      if (!masteredSet.has(r.trapId)) {
        missedSet.add(r.trapId);
      }
    } else {
      masteredSet.add(r.trapId);
      missedSet.delete(r.trapId);
    }
  }

  const prevDailyStreak = current.dailyRouletteStreak ?? 0;
  const nextDailyStreak =
    payload.mode === 'daily'
      ? computeNextStreak(current.lastDailySeedCompleted, prevDailyStreak, todayIso)
      : prevDailyStreak;

  const rewardKey =
    payload.mode === 'daily' ? `roulette-daily:${todayIso}` : `roulette-blitz:${now}`;
  const prevRewards = current.awardedRewardIds ?? [];
  const alreadyAwardedDaily =
    payload.mode === 'daily' && prevRewards.includes(rewardKey);
  const xpGain = payload.mode === 'daily' ? (alreadyAwardedDaily ? 0 : 25) : 15;

  const next: CodexProgressState = {
    ...current,
    xp: (current.xp ?? 0) + xpGain,
    streakDays: computeNextStreak(current.lastStudyDateIso, current.streakDays, todayIso),
    lastStudyDateIso: todayIso,
    awardedRewardIds: alreadyAwardedDaily
      ? prevRewards
      : [...prevRewards, rewardKey].slice(-64),
    dailyRouletteStreak: nextDailyStreak,
    lastDailySeedCompleted:
      payload.mode === 'daily' ? todayIso : current.lastDailySeedCompleted ?? null,
    dailySeedRoundScores:
      payload.mode === 'daily'
        ? payload.results.map((r) => r.score)
        : current.dailySeedRoundScores ?? [],
    rouletteBestScore: Math.max(current.rouletteBestScore ?? 0, payload.totalScore),
    rouletteMasteredIds: Array.from(masteredSet),
    rouletteMissedIds: Array.from(missedSet),
  };
  saveCodexProgress(next);
  return next;
}

export function getRouletteDailySummary(
  state: CodexProgressState,
  todayIso = getLocalDateIso()
): {
  todayCompleted: boolean;
  roundDots: [boolean, boolean, boolean];
  streak: number;
  bestScore: number;
  masteredCount: number;
  todayIso: string;
} {
  const todayCompleted = state.lastDailySeedCompleted === todayIso;
  const scores = todayCompleted ? state.dailySeedRoundScores ?? [] : [];
  const roundDots: [boolean, boolean, boolean] = [
    todayCompleted && (scores[0] ?? 1) > 0,
    todayCompleted && (scores[1] ?? 1) > 0,
    todayCompleted && (scores[2] ?? 1) > 0,
  ];
  return {
    todayCompleted,
    roundDots,
    streak: state.dailyRouletteStreak ?? 0,
    bestScore: state.rouletteBestScore ?? 0,
    masteredCount: state.rouletteMasteredIds?.length ?? 0,
    todayIso,
  };
}
