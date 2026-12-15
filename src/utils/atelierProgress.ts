import { ATELIER_PIGMENTS } from '@/lib/atelier/atelierPaperShaders';
import {
  ATELIER_STAGE_NUMBERS,
  type AtelierMode,
  type AtelierProgressState,
  type AtelierStageLayerSnapshot,
  type AtelierStageNumber,
} from '@/types/atelier';
import {
  PAD_LAYER_ORDER,
  type PadPaperTone,
  type PadStroke,
} from '@/types/pad';
import { renderLayerToCanvas } from '@/utils/padRenderer';

export const ATELIER_PROGRESS_STORAGE_KEY = 'mortal-mesh:atelier:v1';
export const ATELIER_IDB_NAME = 'mortal-mesh-atelier-sheets-v1';
export const ATELIER_IDB_VERSION = 1;
export const ATELIER_SHEETS_STORE = 'stage-sheets';

const VALID_MODES: readonly AtelierMode[] = ['watch', 'trace', 'spread'];
const VALID_PAPER_TONES: readonly PadPaperTone[] = [
  'white',
  'warm-newsprint',
  'atelier-gray',
  'dark-slate',
];

export function createDefaultAtelierProgress(): AtelierProgressState {
  return {
    completedStages: {},
    lastSessionId: 'atelier-01',
    lastStage: 1,
    lastMode: 'watch',
    streakDays: 0,
    lastPracticedDay: null,
  };
}

function normalizeStageNumber(raw: unknown): AtelierStageNumber {
  if (
    typeof raw === 'number' &&
    ATELIER_STAGE_NUMBERS.includes(raw as AtelierStageNumber)
  ) {
    return raw as AtelierStageNumber;
  }
  return 1;
}

function normalizeMode(raw: unknown): AtelierMode {
  return typeof raw === 'string' && VALID_MODES.includes(raw as AtelierMode)
    ? (raw as AtelierMode)
    : 'watch';
}

export function loadAtelierProgress(): AtelierProgressState {
  const fallback = createDefaultAtelierProgress();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;

  try {
    const rawStr = window.localStorage.getItem(ATELIER_PROGRESS_STORAGE_KEY);
    if (!rawStr) return fallback;
    const parsed = JSON.parse(rawStr) as unknown;
    if (!parsed || typeof parsed !== 'object') return fallback;
    const obj = parsed as Record<string, unknown>;

    const completedStages: Record<string, AtelierStageNumber[]> = {};
    if (obj.completedStages && typeof obj.completedStages === 'object') {
      for (const [k, val] of Object.entries(
        obj.completedStages as Record<string, unknown>
      )) {
        if (!Array.isArray(val)) continue;
        const set = new Set<AtelierStageNumber>();
        for (const item of val) {
          if (
            typeof item === 'number' &&
            ATELIER_STAGE_NUMBERS.includes(item as AtelierStageNumber)
          ) {
            set.add(item as AtelierStageNumber);
          }
        }
        if (set.size > 0) {
          completedStages[k] = Array.from(set).sort((a, b) => a - b);
        }
      }
    }

    return {
      completedStages,
      lastSessionId:
        typeof obj.lastSessionId === 'string' && obj.lastSessionId.length > 0
          ? obj.lastSessionId
          : fallback.lastSessionId,
      lastStage: normalizeStageNumber(obj.lastStage),
      lastMode: normalizeMode(obj.lastMode),
      streakDays:
        typeof obj.streakDays === 'number' &&
        Number.isFinite(obj.streakDays) &&
        obj.streakDays >= 0
          ? Math.floor(obj.streakDays)
          : 0,
      lastPracticedDay:
        typeof obj.lastPracticedDay === 'string' ? obj.lastPracticedDay : null,
    };
  } catch (err) {
    console.warn('[AtelierProgress] Failed reading localStorage state', err);
    return fallback;
  }
}

export function saveAtelierProgress(next: AtelierProgressState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      ATELIER_PROGRESS_STORAGE_KEY,
      JSON.stringify(next)
    );
  } catch (err) {
    console.warn('[AtelierProgress] Failed saving localStorage state', err);
  }
}

function getLocalDayStamp(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function recordAtelierStageComplete(
  prev: AtelierProgressState,
  sessionId: string,
  stage: AtelierStageNumber
): AtelierProgressState {
  const existing = prev.completedStages[sessionId] ?? [];
  const nextSet = new Set<AtelierStageNumber>(existing);
  nextSet.add(stage);

  const today = getLocalDayStamp();
  let streakDays = prev.streakDays;
  if (prev.lastPracticedDay !== today) {
    const yesterday = getLocalDayStamp(Date.now() - 86_400_000);
    streakDays = prev.lastPracticedDay === yesterday ? streakDays + 1 : 1;
  } else if (streakDays === 0) {
    streakDays = 1;
  }

  const next: AtelierProgressState = {
    ...prev,
    completedStages: {
      ...prev.completedStages,
      [sessionId]: Array.from(nextSet).sort((a, b) => a - b),
    },
    lastSessionId: sessionId,
    lastStage: stage,
    streakDays,
    lastPracticedDay: today,
  };
  saveAtelierProgress(next);
  return next;
}

export function buildAtelierSheetKey(
  sessionId: string,
  stage: AtelierStageNumber
): string {
  return `${sessionId}:stage-${stage}`;
}

function openAtelierDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(ATELIER_IDB_NAME, ATELIER_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ATELIER_SHEETS_STORE)) {
          db.createObjectStore(ATELIER_SHEETS_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch (err) {
      console.warn('[AtelierProgress] IndexedDB unavailable', err);
      resolve(null);
    }
  });
}

function sanitizeStageSnapshot(
  raw: unknown
): AtelierStageLayerSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AtelierStageLayerSnapshot>;
  if (
    typeof obj.key !== 'string' ||
    typeof obj.sessionId !== 'string' ||
    !Array.isArray(obj.strokes)
  ) {
    return null;
  }
  const paperTone = VALID_PAPER_TONES.includes(obj.paperTone as PadPaperTone)
    ? (obj.paperTone as PadPaperTone)
    : 'warm-newsprint';

  return {
    key: obj.key,
    sessionId: obj.sessionId,
    stage: normalizeStageNumber(obj.stage),
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    strokes: obj.strokes.filter(
      (s) =>
        Boolean(s) &&
        typeof s === 'object' &&
        typeof s.id === 'string' &&
        Array.isArray(s.points)
    ),
    paperTone,
    eyeScore: typeof obj.eyeScore === 'number' ? obj.eyeScore : null,
    viewportAspect:
      typeof obj.viewportAspect === 'number' && obj.viewportAspect > 0.2
        ? obj.viewportAspect
        : 0.8,
    underlayDataUrl:
      typeof obj.underlayDataUrl === 'string' ? obj.underlayDataUrl : null,
  };
}

export async function loadAtelierStageSnapshot(
  sessionId: string,
  stage: AtelierStageNumber
): Promise<AtelierStageLayerSnapshot | null> {
  const db = await openAtelierDb();
  if (!db) return null;
  const key = buildAtelierSheetKey(sessionId, stage);
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ATELIER_SHEETS_STORE, 'readonly');
      const req = tx.objectStore(ATELIER_SHEETS_STORE).get(key);
      req.onsuccess = () => {
        const res = sanitizeStageSnapshot(req.result);
        db.close();
        resolve(res);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch (err) {
      console.warn('[AtelierProgress] Failed reading stage sheet', err);
      db.close();
      resolve(null);
    }
  });
}

export async function saveAtelierStageSnapshot(
  snapshot: AtelierStageLayerSnapshot
): Promise<void> {
  const db = await openAtelierDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ATELIER_SHEETS_STORE, 'readwrite');
      tx.objectStore(ATELIER_SHEETS_STORE).put(snapshot);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
      tx.onabort = () => {
        db.close();
        resolve();
      };
    } catch (err) {
      console.warn('[AtelierProgress] Failed saving stage sheet', err);
      db.close();
      resolve();
    }
  });
}

/**
 * Renders Stage N-1 Pad strokes cleanly in Col-Erase Blue on a transparent canvas
 * so PadCanvas displays them at 20% opacity beneath Stage N in Two-Page Spread mode.
 */
export function renderOnionSkinUnderlayDataUrl(
  strokes: readonly PadStroke[],
  cssWidth: number,
  cssHeight: number
): string | null {
  if (typeof window === 'undefined' || strokes.length === 0) return null;
  const safeW = Math.max(240, Math.min(1200, Math.round(cssWidth)));
  const ratio = cssHeight > 0 && cssWidth > 0 ? cssHeight / cssWidth : 1.25;
  const safeH = Math.max(240, Math.min(1400, Math.round(safeW * ratio)));

  const colEraseStrokes: PadStroke[] = strokes
    .filter((s) => s.tool !== 'eraser' && s.points.length > 0)
    .map((s) => ({
      ...s,
      color: ATELIER_PIGMENTS.colEraseBlue,
      opacity: Math.max(0.75, Math.min(1, s.opacity)),
    }));
  if (colEraseStrokes.length === 0) return null;

  const comp = window.document.createElement('canvas');
  comp.width = safeW;
  comp.height = safeH;
  const ctx = comp.getContext('2d');
  if (!ctx) return null;

  for (const layerId of PAD_LAYER_ORDER) {
    const lc = window.document.createElement('canvas');
    renderLayerToCanvas(lc, colEraseStrokes, layerId, safeW, safeH, 1);
    ctx.drawImage(lc, 0, 0, safeW, safeH);
  }
  return comp.toDataURL('image/png');
}

export async function loadPreviousStageOnionSkin(
  sessionId: string,
  stage: AtelierStageNumber,
  cssWidth: number,
  cssHeight: number
): Promise<string | null> {
  if (stage <= 1) return null;
  for (let prev = stage - 1; prev >= 1; prev -= 1) {
    const snap = await loadAtelierStageSnapshot(
      sessionId,
      prev as AtelierStageNumber
    );
    if (snap && snap.strokes.length > 0) {
      return renderOnionSkinUnderlayDataUrl(
        snap.strokes,
        cssWidth,
        cssHeight
      );
    }
  }
  return null;
}
