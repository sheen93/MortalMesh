'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { PadCanvas, clampPadPan, clampPadZoom } from '@/components/pad/PadCanvas';
import { PadExportPopover } from '@/components/pad/PadExportPopover';
import { WorkspaceModeBar } from '@/components/WorkspaceModeBar';
import {
  BrushIcon,
  DownloadIcon,
  EraserIcon,
  EyeIcon,
  EyeOffIcon,
  FlipHorizontalIcon,
  LassoIcon,
  LayersIcon,
  Move3dIcon,
  PanelToggleIcon,
  PencilIcon,
  PenNibIcon,
  PrecisionSlider,
  RedoIcon,
  RotateCcwIcon,
  ScanEyeIcon,
  SplitPaneIcon,
  StylusIcon,
  TrashIcon,
  UndoIcon,
  XIcon,
} from '@/components/StudioPrimitives';
import { STUDIO_THEMES } from '@/data/studioThemes';
import type { ViewportProfile } from '@/hooks/useViewportProfile';
import type {
  ProjectedSpatialEyeMetrics,
  SnapshotBridge,
  StudioThemeId,
} from '@/types/anatomy';
import {
  CHARCOAL_SWATCHES,
  createEmptyPadDocument,
  DEFAULT_PAD_XRAY_CONFIG,
  INK_SWATCHES,
  PAD_LAYER_META,
  PAD_LAYER_ORDER,
  PAD_LAYER_UI_ORDER,
  PAD_PAPER_GRID_LABELS,
  PAD_PAPER_GRID_ORDER,
  PAD_PAPER_META,
  PAD_PAPER_ORDER,
  PENCIL_SWATCHES,
  type PadDocumentV1,
  type PadExportFormat,
  type PadLassoTransformAction,
  type PadLayerId,
  type PadLayoutMode,
  type PadPaperGrid,
  type PadPaperTone,
  type PadStroke,
  type PadStrokeTelemetry,
  type PadToolId,
  type PadXRayConfig,
  type PadXRaySource,
  type SpatialEyeScoreResult,
  type SpatialEyeStats,
  type WorkspaceTier,
} from '@/types/pad';
import type {
  PadBridge,
  PadLabTemplateConfig,
  PadPinPlacedCallback,
} from '@/types/padBridge';
import { buildPadTimelapseBlob } from '@/utils/padExporter';
import { computeStrokeTelemetry, renderLayerToCanvas } from '@/utils/padRenderer';
import { loadPadAutosave, savePadAutosave } from '@/utils/padStorage';
import {
  evaluateSpatialEye,
  loadSpatialEyeStats,
  recordSpatialEyeBestScore,
} from '@/utils/spatialEyeScorer';

const MAX_PAD_HISTORY = 50;
const PAD_AUTOSAVE_DEBOUNCE_MS = 800;

interface PadWorkspaceProps {
  isVisible: boolean;
  studioTheme: StudioThemeId;
  viewport: ViewportProfile;
  workspaceTier: WorkspaceTier;
  onSelectTier: (tier: WorkspaceTier) => void;
  layoutMode: PadLayoutMode;
  onChangeLayoutMode: (mode: PadLayoutMode) => void;
  splitRatio: number;
  onChangeSplitRatio: (ratio: number) => void;
  leftHandedFlip: boolean;
  onToggleLeftHandedFlip: () => void;
  flipHorizontal: boolean;
  onToggleFlipHorizontal: () => void;
  onSetFlipHorizontalDirect: (flipped: boolean) => void;
  vellumOpacity: number;
  onChangeVellumOpacity: (opacity: number) => void;
  vellumInteraction: 'draw' | 'pose';
  onChangeVellumInteraction: (mode: 'draw' | 'pose') => void;
  vellumXRayActive: boolean;
  onToggleVellumXRay: (active: boolean) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: (open: boolean) => void;
  snapshotBridge: SnapshotBridge | null;
  onCaptureXRaySnapshot: (source: PadXRaySource) => Promise<string | null>;
  onPadBridgeReady: (bridge: PadBridge | null) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
  headerHeightPx: number;
  topOffsetPx: number;
  hideTopHeader?: boolean;
  pauseAutosave?: boolean;
  canvasOverlayNode?: ReactNode;
  onExportCompleted?: (format: PadExportFormat) => void;
  onXRayTriggered?: (source: PadXRaySource) => void;
  onSplitXRayActiveChange?: (active: boolean) => void;
  onZoomStateChange?: (zoom: number) => void;
  onLassoTransformApplied?: () => void;
  onVellumZoomChange?: (sync: {
    zoom: number;
    panX: number;
    panY: number;
    padOriginX: number;
    padOriginY: number;
    padWidth: number;
    padHeight: number;
  }) => void;
  onGetSpatialEyeMetrics?: (
    flipHorizontal?: boolean
  ) => ProjectedSpatialEyeMetrics | null;
}

const LAYER_DOT_COLORS: Record<PadLayerId, string> = {
  construction: '#2E73B8',
  ink: '#10B981',
  value: '#C48B28',
};

function cloneDoc(doc: PadDocumentV1): PadDocumentV1 {
  return {
    version: 1,
    updatedAt: doc.updatedAt,
    paperTone: doc.paperTone,
    paperGrid: doc.paperGrid ?? 'off',
    layers: {
      construction: { ...doc.layers.construction },
      ink: { ...doc.layers.ink },
      value: { ...doc.layers.value },
    },
    strokes: doc.strokes.map((s) => ({
      ...s,
      points: s.points.map((pt) => [...pt] as typeof pt),
    })),
  };
}

export function PadWorkspace({
  isVisible,
  studioTheme,
  viewport,
  workspaceTier,
  onSelectTier,
  layoutMode,
  onChangeLayoutMode,
  splitRatio,
  onChangeSplitRatio,
  leftHandedFlip,
  onToggleLeftHandedFlip,
  flipHorizontal,
  onToggleFlipHorizontal,
  onSetFlipHorizontalDirect,
  vellumOpacity,
  onChangeVellumOpacity,
  vellumInteraction,
  onChangeVellumInteraction,
  vellumXRayActive,
  onToggleVellumXRay,
  isSidebarOpen,
  onToggleSidebar,
  snapshotBridge,
  onCaptureXRaySnapshot,
  onPadBridgeReady,
  onToast,
  headerHeightPx,
  topOffsetPx,
  hideTopHeader = false,
  pauseAutosave = false,
  canvasOverlayNode,
  onExportCompleted,
  onXRayTriggered,
  onSplitXRayActiveChange,
  onZoomStateChange,
  onLassoTransformApplied,
  onVellumZoomChange,
  onGetSpatialEyeMetrics,
}: PadWorkspaceProps) {
  const [doc, setDoc] = useState<PadDocumentV1>(() =>
    createEmptyPadDocument('white')
  );
  const [past, setPast] = useState<PadDocumentV1[]>([]);
  const [future, setFuture] = useState<PadDocumentV1[]>([]);
  const [hasLoadedIdb, setHasLoadedIdb] = useState(false);

  const [tool, setTool] = useState<PadToolId>('pencil');
  const [activeLayer, setActiveLayer] = useState<PadLayerId>('construction');
  const [manualLayerOverride, setManualLayerOverride] = useState(false);
  const [layerSwitchPulseSeq, setLayerSwitchPulseSeq] = useState(0);
  const [isLayerSwitchingAnim, setIsLayerSwitchingAnim] = useState(false);

  const [toolColors, setToolColors] = useState<Record<PadToolId, string>>({
    pencil: PENCIL_SWATCHES[0].hex,
    charcoal: CHARCOAL_SWATCHES[0].hex,
    ink: INK_SWATCHES[0].hex,
    eraser: '#000000',
    lasso: '#10B981',
  });
  const [toolSizes, setToolSizes] = useState<Record<PadToolId, number>>({
    pencil: 4,
    charcoal: 18,
    ink: 5,
    eraser: 14,
    lasso: 4,
  });
  const [toolOpacity, setToolOpacity] = useState<Record<PadToolId, number>>({
    pencil: 0.78,
    charcoal: 0.42,
    ink: 0.96,
    eraser: 1,
    lasso: 1,
  });

  const [stylusOnly, setStylusOnly] = useState(false);
  const [isBrushPopoverOpen, setIsBrushPopoverOpen] = useState(false);
  const [isLayersPopoverOpen, setIsLayersPopoverOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [padZoom, setPadZoom] = useState(1);
  const [padPan, setPadPan] = useState({ x: 0, y: 0 });
  const [labTemplate, setLabTemplate] = useState<PadLabTemplateConfig | null>(
    null
  );
  const [blindCurtain, setBlindCurtain] = useState(false);

  const [xRayConfig, setXRayConfig] = useState<PadXRayConfig>(
    DEFAULT_PAD_XRAY_CONFIG
  );
  const [xRayAlignMode, setXRayAlignMode] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 640, height: 640 });
  const [landmarkPinMode, setLandmarkPinMode] = useState<{
    enabled: boolean;
    onPinPlaced: PadPinPlacedCallback | null;
  }>({ enabled: false, onPinPlaced: null });
  const [eyeScoreResult, setEyeScoreResult] =
    useState<SpatialEyeScoreResult | null>(null);
  const [eyeStats, setEyeStats] = useState<SpatialEyeStats | null>(null);
  const [eyeScoringBusy, setEyeScoringBusy] = useState(false);
  const [showEyeVectors, setShowEyeVectors] = useState(true);

  const docRef = useRef(doc);
  docRef.current = doc;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const activeLayerRef = useRef(activeLayer);
  activeLayerRef.current = activeLayer;
  const manualLayerOverrideRef = useRef(manualLayerOverride);
  manualLayerOverrideRef.current = manualLayerOverride;
  const layerPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const padZoomRef = useRef(padZoom);
  padZoomRef.current = padZoom;
  const padPanRef = useRef(padPan);
  padPanRef.current = padPan;
  const pastRef = useRef(past);
  pastRef.current = past;
  const futureRef = useRef(future);
  futureRef.current = future;
  const canvasSizeRef = useRef(canvasSize);
  canvasSizeRef.current = canvasSize;
  const padPaneRef = useRef<HTMLElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const telemetryListenersRef = useRef(
    new Set<(telemetry: PadStrokeTelemetry) => void>()
  );
  const layoutModeRef = useRef(layoutMode);
  layoutModeRef.current = layoutMode;
  const xRayConfigRef = useRef(xRayConfig);
  xRayConfigRef.current = xRayConfig;
  const latestEyeScoreRef = useRef<number | null>(null);
  const onCaptureXRaySnapshotRef = useRef(onCaptureXRaySnapshot);
  onCaptureXRaySnapshotRef.current = onCaptureXRaySnapshot;
  const onToggleVellumXRayRef = useRef(onToggleVellumXRay);
  onToggleVellumXRayRef.current = onToggleVellumXRay;
  const onXRayTriggeredRef = useRef(onXRayTriggered);
  onXRayTriggeredRef.current = onXRayTriggered;
  const onSplitXRayActiveChangeRef = useRef(onSplitXRayActiveChange);
  onSplitXRayActiveChangeRef.current = onSplitXRayActiveChange;
  const prevSplitXRayNotifiedRef = useRef(false);
  const onZoomStateChangeRef = useRef(onZoomStateChange);
  onZoomStateChangeRef.current = onZoomStateChange;
  const onLassoTransformAppliedRef = useRef(onLassoTransformApplied);
  onLassoTransformAppliedRef.current = onLassoTransformApplied;
  const onVellumZoomChangeRef = useRef(onVellumZoomChange);
  onVellumZoomChangeRef.current = onVellumZoomChange;
  const onGetSpatialEyeMetricsRef = useRef(onGetSpatialEyeMetrics);
  onGetSpatialEyeMetricsRef.current = onGetSpatialEyeMetrics;
  const onChangeLayoutModeRef = useRef(onChangeLayoutMode);
  onChangeLayoutModeRef.current = onChangeLayoutMode;
  const onChangeVellumOpacityRef = useRef(onChangeVellumOpacity);
  onChangeVellumOpacityRef.current = onChangeVellumOpacity;
  const onSetFlipHorizontalDirectRef = useRef(onSetFlipHorizontalDirect);
  onSetFlipHorizontalDirectRef.current = onSetFlipHorizontalDirect;
  const onPadBridgeReadyRef = useRef(onPadBridgeReady);
  onPadBridgeReadyRef.current = onPadBridgeReady;
  const vellumXRayActiveRef = useRef(vellumXRayActive);
  vellumXRayActiveRef.current = vellumXRayActive;
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isResizingSplitRef = useRef(false);

  useEffect(() => {
    return () => {
      if (layerPulseTimerRef.current) clearTimeout(layerPulseTimerRef.current);
    };
  }, []);

  const triggerLayerSwitchAnimation = useCallback(() => {
    if (layerPulseTimerRef.current) clearTimeout(layerPulseTimerRef.current);
    setLayerSwitchPulseSeq((prev) => prev + 1);
    setIsLayerSwitchingAnim(true);
    layerPulseTimerRef.current = setTimeout(() => {
      setIsLayerSwitchingAnim(false);
      layerPulseTimerRef.current = null;
    }, 390);
  }, []);

  const emitZoomPan = useCallback((nextZ: number, nextPX: number, nextPY: number) => {
    const z = clampPadZoom(nextZ);
    const { width, height } = canvasSizeRef.current;
    const clamped =
      Math.abs(z - 1) < 0.01 && Math.abs(nextPX) < 4 && Math.abs(nextPY) < 4
        ? { panX: 0, panY: 0 }
        : clampPadPan(nextPX, nextPY, z, width, height);
    setPadZoom(z);
    setPadPan({ x: clamped.panX, y: clamped.panY });
    onZoomStateChangeRef.current?.(z);
  }, []);

  const handleResetZoom = useCallback(() => {
    setPadZoom(1);
    setPadPan({ x: 0, y: 0 });
    onZoomStateChangeRef.current?.(1);
  }, []);

  useEffect(() => {
    const isSplitXRayActive = Boolean(
      isVisible && layoutMode !== 'vellum' && xRayConfig.active
    );
    if (prevSplitXRayNotifiedRef.current === isSplitXRayActive) return;
    prevSplitXRayNotifiedRef.current = isSplitXRayActive;
    onSplitXRayActiveChangeRef.current?.(isSplitXRayActive);
  }, [isVisible, layoutMode, xRayConfig.active]);

  // Report Vellum optical sync offsets cleanly only when layout/zoom/pan changes
  useEffect(() => {
    if (!isVisible) return;
    const cb = onVellumZoomChangeRef.current;
    if (!cb) return;
    const paneRect = padPaneRef.current?.getBoundingClientRect();
    const boxRect = canvasBoxRef.current?.getBoundingClientRect();
    const originX =
      paneRect && boxRect ? Math.round(boxRect.left - paneRect.left) : 0;
    const originY =
      paneRect && boxRect ? Math.round(boxRect.top - paneRect.top) : 0;
    cb({
      zoom: padZoom,
      panX: padPan.x,
      panY: padPan.y,
      padOriginX: originX,
      padOriginY: originY,
      padWidth: boxRect ? Math.round(boxRect.width) : canvasSize.width,
      padHeight: boxRect ? Math.round(boxRect.height) : canvasSize.height,
    });
  }, [
    isVisible,
    layoutMode,
    padZoom,
    padPan.x,
    padPan.y,
    xRayConfig.active,
    vellumXRayActive,
    canvasSize.width,
    canvasSize.height,
  ]);

  // Hydrate persisted IndexedDB sketch cleanly on mount
  useEffect(() => {
    setEyeStats(loadSpatialEyeStats());
    let alive = true;
    void loadPadAutosave().then((saved) => {
      if (!alive) return;
      if (saved) {
        setDoc(saved);
      }
      setHasLoadedIdb(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Notify live KINETIC-5 telemetry subscribers with zero parent re-renders
  useEffect(() => {
    if (telemetryListenersRef.current.size === 0) return;
    const telemetry = computeStrokeTelemetry(doc.strokes);
    telemetryListenersRef.current.forEach((listener) => listener(telemetry));
  }, [doc.strokes]);

  // Debounced IndexedDB persistence (800ms), paused while sandboxed in School/Gym
  useEffect(() => {
    if (!hasLoadedIdb || pauseAutosave) {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      return;
    }
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(() => {
      void savePadAutosave(doc);
      autosaveTimerRef.current = null;
    }, PAD_AUTOSAVE_DEBOUNCE_MS);
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
    };
  }, [doc, hasLoadedIdb, pauseAutosave]);

  const commitNextDoc = useCallback((nextDoc: PadDocumentV1) => {
    const prevSnapshot = cloneDoc(docRef.current);
    setPast((prev) => [...prev.slice(-(MAX_PAD_HISTORY - 1)), prevSnapshot]);
    setFuture([]);
    setDoc({ ...nextDoc, updatedAt: Date.now() });
  }, []);

  const applyAutoLayerForTool = useCallback(
    (nextTool: PadToolId) => {
      if (manualLayerOverrideRef.current) return;
      const mapped: PadLayerId | null =
        nextTool === 'pencil'
          ? 'construction'
          : nextTool === 'charcoal'
            ? 'value'
            : nextTool === 'ink'
              ? 'ink'
              : null;
      if (mapped && mapped !== activeLayerRef.current) {
        activeLayerRef.current = mapped;
        setActiveLayer(mapped);
        triggerLayerSwitchAnimation();
      }
    },
    [triggerLayerSwitchAnimation]
  );

  const handleSelectTool = useCallback(
    (nextTool: PadToolId) => {
      const wasSameTool = toolRef.current === nextTool;
      setIsLayersPopoverOpen(false);
      setIsExportOpen(false);

      if (wasSameTool) {
        if (nextTool !== 'lasso') {
          setIsBrushPopoverOpen((prev) => !prev);
        }
        return;
      }

      setIsBrushPopoverOpen(false);
      toolRef.current = nextTool;
      setTool(nextTool);
      applyAutoLayerForTool(nextTool);
    },
    [applyAutoLayerForTool]
  );

  const handleBridgeSetTool = useCallback(
    (nextTool: PadToolId) => {
      setIsBrushPopoverOpen(false);
      toolRef.current = nextTool;
      setTool(nextTool);
      applyAutoLayerForTool(nextTool);
    },
    [applyAutoLayerForTool]
  );

  const handleCommitStroke = useCallback(
    (stroke: PadStroke) => {
      const next = cloneDoc(docRef.current);
      next.strokes.push(stroke);
      commitNextDoc(next);
    },
    [commitNextDoc]
  );

  const handleTransformLassoStrokes = useCallback(
    (action: PadLassoTransformAction) => {
      const idSet = new Set(action.strokeIds);
      if (idSet.size === 0) return;
      const next = cloneDoc(docRef.current);
      const clamp01Local = (v: number) => Math.min(1, Math.max(0, v));

      if (action.type === 'move') {
        next.strokes = next.strokes.map((s) => {
          if (!idSet.has(s.id)) return s;
          return {
            ...s,
            points: s.points.map((pt) => [
              clamp01Local(pt[0] + action.dx),
              clamp01Local(pt[1] + action.dy),
              pt[2],
              pt[3],
              pt[4],
            ]),
          };
        });
      } else if (action.type === 'scale') {
        next.strokes = next.strokes.map((s) => {
          if (!idSet.has(s.id)) return s;
          return {
            ...s,
            points: s.points.map((pt) => [
              clamp01Local(action.cx + (pt[0] - action.cx) * action.factor),
              clamp01Local(action.cy + (pt[1] - action.cy) * action.factor),
              pt[2],
              pt[3],
              pt[4],
            ]),
          };
        });
      } else if (action.type === 'flipH') {
        next.strokes = next.strokes.map((s) => {
          if (!idSet.has(s.id)) return s;
          return {
            ...s,
            points: s.points.map((pt) => [
              clamp01Local(action.cx - (pt[0] - action.cx)),
              pt[1],
              pt[2],
              -pt[3],
              pt[4],
            ]),
          };
        });
      } else if (action.type === 'duplicate') {
        const copies: PadStroke[] = [];
        for (const s of next.strokes) {
          if (!idSet.has(s.id)) continue;
          const newId = action.idMap[s.id];
          if (!newId) continue;
          copies.push({
            ...s,
            id: newId,
            points: s.points.map((pt) => [
              clamp01Local(pt[0] + action.dx),
              clamp01Local(pt[1] + action.dy),
              pt[2],
              pt[3],
              pt[4],
            ]),
          });
        }
        next.strokes.push(...copies);
      } else if (action.type === 'delete') {
        next.strokes = next.strokes.filter((s) => !idSet.has(s.id));
      }

      commitNextDoc(next);
      onLassoTransformAppliedRef.current?.();
    },
    [commitNextDoc]
  );

  const handleUndo = useCallback((): boolean => {
    const p = pastRef.current;
    if (p.length === 0) return false;
    const prev = p[p.length - 1];
    const current = cloneDoc(docRef.current);
    setPast(p.slice(0, -1));
    setFuture((f) => [current, ...f.slice(0, MAX_PAD_HISTORY - 1)]);
    setDoc(prev);
    return true;
  }, []);

  const handleRedo = useCallback((): boolean => {
    const f = futureRef.current;
    if (f.length === 0) return false;
    const next = f[0];
    const current = cloneDoc(docRef.current);
    setFuture(f.slice(1));
    setPast((p) => [...p.slice(-(MAX_PAD_HISTORY - 1)), current]);
    setDoc(next);
    return true;
  }, []);

  const handleClearPad = useCallback(
    (silent = false) => {
      setEyeScoreResult(null);
      latestEyeScoreRef.current = null;
      if (silent) {
        setPast([]);
        setFuture([]);
        setDoc({
          ...createEmptyPadDocument(
            docRef.current.paperTone,
            docRef.current.paperGrid ?? 'off'
          ),
          layers: {
            construction: { ...docRef.current.layers.construction },
            ink: { ...docRef.current.layers.ink },
            value: { ...docRef.current.layers.value },
          },
        });
        return;
      }
      if (docRef.current.strokes.length === 0) return;
      const next = cloneDoc(docRef.current);
      next.strokes = [];
      commitNextDoc(next);
      onToast('Cleared Pad canvas', 'success');
    },
    [commitNextDoc, onToast]
  );

  const handleSetColor = useCallback(
    (hex: string) => {
      setToolColors((prev) => ({ ...prev, [tool]: hex }));
    },
    [tool]
  );

  const handleTriggerXRaySource = useCallback(
    async (source: PadXRaySource) => {
      const dataUrl = await onCaptureXRaySnapshot(source);
      setXRayConfig((prev) => ({
        ...prev,
        active: true,
        source,
        dataUrl,
      }));
      onXRayTriggeredRef.current?.(source);
    },
    [onCaptureXRaySnapshot]
  );

  const handleToggleXRayCheck = useCallback(async () => {
    if (layoutMode === 'vellum') {
      const nextActive = !vellumXRayActive;
      onToggleVellumXRay(nextActive);
      if (nextActive) {
        onXRayTriggeredRef.current?.('skeleton');
      }
      return;
    }
    if (xRayConfig.active) {
      setXRayConfig((prev) => ({ ...prev, active: false }));
      setXRayAlignMode(false);
      return;
    }
    await handleTriggerXRaySource(xRayConfig.source);
  }, [
    layoutMode,
    vellumXRayActive,
    onToggleVellumXRay,
    xRayConfig.active,
    xRayConfig.source,
    handleTriggerXRaySource,
  ]);

  const handleScoreMyEye = useCallback(async () => {
    if (eyeScoringBusy) return;
    const hasVisibleStrokes = docRef.current.strokes.some((s) => {
      if (s.tool === 'eraser' || s.points.length === 0) return false;
      const cfg = docRef.current.layers[s.layerId];
      return Boolean(cfg?.visible && cfg.opacity > 0);
    });
    if (!hasVisibleStrokes) {
      onToast(
        'Sketch your gesture & contour lines before running Spatial Eye Score',
        'error'
      );
      return;
    }
    setEyeScoringBusy(true);
    try {
      const isVellumMode = layoutModeRef.current === 'vellum';
      if (
        isVellumMode &&
        (Math.abs(padZoomRef.current - 1) > 0.01 ||
          Math.abs(padPanRef.current.x) > 1 ||
          Math.abs(padPanRef.current.y) > 1)
      ) {
        handleResetZoom();
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );
      }
      const targetMetrics = onGetSpatialEyeMetricsRef.current?.(false) ?? null;
      let ghostDataUrl = !isVellumMode ? xRayConfigRef.current.dataUrl : null;
      if (!ghostDataUrl) {
        const src: PadXRaySource = isVellumMode
          ? vellumXRayActiveRef.current
            ? 'skeleton'
            : 'surface'
          : xRayConfigRef.current.source;
        ghostDataUrl = await onCaptureXRaySnapshotRef.current(src);
      }
      const paneRect = padPaneRef.current?.getBoundingClientRect();
      const boxRect = canvasBoxRef.current?.getBoundingClientRect();
      const padRect = boxRect
        ? {
            left: boxRect.left - (paneRect?.left ?? 0),
            top: boxRect.top - (paneRect?.top ?? 0),
            width: boxRect.width,
            height: boxRect.height,
          }
        : null;
      const result = await evaluateSpatialEye({
        strokes: docRef.current.strokes,
        layerVisibility: docRef.current.layers,
        ghostImageDataUrl: ghostDataUrl,
        targetMetrics,
        padWidth: canvasSizeRef.current.width,
        padHeight: canvasSizeRef.current.height,
        xRayConfig: xRayConfigRef.current,
        isVellum: isVellumMode,
        padRect,
      });
      const stats = recordSpatialEyeBestScore(result.overallScore);
      setEyeStats(stats);
      latestEyeScoreRef.current = result.overallScore;
      setEyeScoreResult({ ...result, bestScore: stats.bestScore });
      setShowEyeVectors(true);
      onToast(
        `Spatial Eye Score: ${result.overallScore}% (${result.grade})`,
        'success'
      );
    } catch {
      onToast('Could not evaluate Spatial Eye Score on this view', 'error');
    } finally {
      setEyeScoringBusy(false);
    }
  }, [eyeScoringBusy, onToast]);

  const handleScoreMyEyeRef = useRef<() => Promise<void>>(async () => {});
  handleScoreMyEyeRef.current = handleScoreMyEye;

  // Register Phase 19/21/22 PadBridge imperatively + expose cleanly on window for QA
  useEffect(() => {
    const bridge: PadBridge = {
      setTool: handleBridgeSetTool,
      setColor: (hex) =>
        setToolColors((prev) => ({ ...prev, [toolRef.current]: hex })),
      setPaperTone: (paperTone) =>
        setDoc((prev) =>
          prev.paperTone === paperTone
            ? prev
            : { ...prev, updatedAt: Date.now(), paperTone }
        ),
      setActiveLayer: (layerId) => {
        if (layerId !== activeLayerRef.current) {
          activeLayerRef.current = layerId;
          setActiveLayer(layerId);
          triggerLayerSwitchAnimation();
        }
      },
      setLayerVisibility: (layerId, visible) => {
        setDoc((prev) => ({
          ...prev,
          updatedAt: Date.now(),
          layers: {
            ...prev.layers,
            [layerId]: { ...prev.layers[layerId], visible },
          },
        }));
      },
      setLayoutMode: (mode) => onChangeLayoutModeRef.current(mode),
      setVellumOpacity: (opacity) => onChangeVellumOpacityRef.current(opacity),
      setZoom: (z, pX = 0, pY = 0) => emitZoomPan(z, pX, pY),
      resetZoom: handleResetZoom,
      getZoomState: () => ({
        zoom: padZoomRef.current,
        panX: padPanRef.current.x,
        panY: padPanRef.current.y,
      }),
      setLabTemplate: (cfg) =>
        setLabTemplate((prev) => ({
          enabled: cfg.enabled ?? prev?.enabled ?? false,
          ...prev,
          ...cfg,
        })),
      setBlindCurtain: (enabled) => setBlindCurtain(enabled),
      setXRayCheck: (patch) => {
        const nextSource = patch.source ?? xRayConfigRef.current.source;
        const nextActive = patch.active ?? xRayConfigRef.current.active;
        if (layoutModeRef.current === 'vellum') {
          if (patch.active !== undefined) {
            onToggleVellumXRayRef.current(patch.active);
          }
          setXRayConfig((prev) => ({ ...prev, ...patch }));
          if (nextActive) {
            onXRayTriggeredRef.current?.(nextSource);
          }
          return;
        }
        setXRayConfig((prev) => ({ ...prev, ...patch }));
        if (nextActive) {
          onXRayTriggeredRef.current?.(nextSource);
          if (patch.dataUrl === undefined) {
            void onCaptureXRaySnapshotRef
              .current(nextSource)
              .then((dataUrl) => {
                if (dataUrl) {
                  setXRayConfig((prev) =>
                    prev.active ? { ...prev, dataUrl } : prev
                  );
                }
              });
          }
        } else if (patch.active === false) {
          setXRayAlignMode(false);
        }
      },
      setFlipHorizontal: (flipped) => onSetFlipHorizontalDirectRef.current(flipped),
      clearPad: handleClearPad,
      undo: handleUndo,
      redo: handleRedo,
      getStrokeTelemetry: () => computeStrokeTelemetry(docRef.current.strokes),
      getCanvasSize: () => ({ ...canvasSizeRef.current }),
      getCanvasRect: () =>
        canvasBoxRef.current?.getBoundingClientRect() ?? null,
      subscribeTelemetry: (listener) => {
        telemetryListenersRef.current.add(listener);
        listener(computeStrokeTelemetry(docRef.current.strokes));
        return () => {
          telemetryListenersRef.current.delete(listener);
        };
      },
      setLandmarkPinMode: (enabled, onPinPlaced) =>
        setLandmarkPinMode({ enabled, onPinPlaced: onPinPlaced ?? null }),
      serializeDocument: () => cloneDoc(docRef.current),
      restoreDocument: (restored) => {
        setPast([]);
        setFuture([]);
        setDoc(cloneDoc(restored));
      },
      captureLayerCanvases: (scale = 1) => {
        const { width: cssW, height: cssH } = canvasSizeRef.current;
        const outW = Math.max(64, Math.round(cssW * scale));
        const outH = Math.max(64, Math.round(cssH * scale));
        const layers = {} as Record<PadLayerId, HTMLCanvasElement>;
        for (const id of PAD_LAYER_ORDER) {
          const c = window.document.createElement('canvas');
          renderLayerToCanvas(c, docRef.current.strokes, id, cssW, cssH, scale);
          layers[id] = c;
        }
        return { width: outW, height: outH, layers };
      },
      captureThumbnailDataUrl: async (maxEdgePx = 360, backdropDataUrl = null) => {
        const { width: cssW, height: cssH } = canvasSizeRef.current;
        const safeW = Math.max(64, cssW);
        const safeH = Math.max(64, cssH);
        const ratio = Math.min(1, maxEdgePx / Math.max(safeW, safeH));
        const outW = Math.max(64, Math.round(safeW * ratio));
        const outH = Math.max(64, Math.round(safeH * ratio));
        const outCanvas = window.document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const ctx = outCanvas.getContext('2d');
        if (!ctx) return null;

        const paperHex =
          PAD_PAPER_META[docRef.current.paperTone]?.hex ?? '#FAF9F5';
        ctx.fillStyle = paperHex;
        ctx.fillRect(0, 0, outW, outH);

        if (backdropDataUrl) {
          await new Promise<void>((resolve) => {
            const img = new window.Image();
            img.onload = () => {
              const scale = Math.min(outW / img.width, outH / img.height);
              const dw = img.width * scale;
              const dh = img.height * scale;
              ctx.save();
              ctx.globalAlpha = 0.45;
              ctx.drawImage(img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
              ctx.restore();
              resolve();
            };
            img.onerror = () => resolve();
            img.src = backdropDataUrl;
          });
        }

        const scaleX = outW / safeW;
        for (const id of PAD_LAYER_ORDER) {
          const cfg = docRef.current.layers[id];
          if (!cfg.visible || cfg.opacity <= 0) continue;
          const layerCanvas = window.document.createElement('canvas');
          renderLayerToCanvas(
            layerCanvas,
            docRef.current.strokes,
            id,
            safeW,
            safeH,
            scaleX
          );
          ctx.save();
          ctx.globalAlpha = cfg.opacity;
          ctx.drawImage(layerCanvas, 0, 0, outW, outH);
          ctx.restore();
        }
        return outCanvas.toDataURL('image/png');
      },
      exportTimelapseBlob: (options) =>
        buildPadTimelapseBlob(docRef.current.strokes, docRef.current, options),
      getLatestEyeScore: () => latestEyeScoreRef.current,
      scoreEyeNow: async () => {
        await handleScoreMyEyeRef.current();
        return latestEyeScoreRef.current;
      },
    };

    onPadBridgeReadyRef.current(bridge);
    (window as Window & { __padBridge?: PadBridge | null }).__padBridge =
      bridge;

    return () => {
      onPadBridgeReadyRef.current(null);
      (window as Window & { __padBridge?: PadBridge | null }).__padBridge =
        null;
    };
  }, [
    handleBridgeSetTool,
    handleClearPad,
    handleUndo,
    handleRedo,
    handleResetZoom,
    emitZoomPan,
    triggerLayerSwitchAnimation,
  ]);

  // Close open Pad popovers/cards on Escape
  useEffect(() => {
    if (!isVisible) return;
    if (
      !isBrushPopoverOpen &&
      !isLayersPopoverOpen &&
      !isExportOpen &&
      eyeScoreResult === null
    ) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (isExportOpen) setIsExportOpen(false);
      else if (isBrushPopoverOpen) setIsBrushPopoverOpen(false);
      else if (isLayersPopoverOpen) setIsLayersPopoverOpen(false);
      else if (eyeScoreResult !== null) setEyeScoreResult(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isVisible,
    isBrushPopoverOpen,
    isLayersPopoverOpen,
    isExportOpen,
    eyeScoreResult,
  ]);

  // Split divider drag handlers
  const handleDividerPointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    event.stopPropagation();
    isResizingSplitRef.current = true;
    const onMove = (ev: PointerEvent) => {
      if (!isResizingSplitRef.current) return;
      const w = window.innerWidth || 1280;
      const raw = ev.clientX / w;
      const studioRatio = leftHandedFlip ? 1 - raw : raw;
      onChangeSplitRatio(Math.min(0.7, Math.max(0.3, studioRatio)));
    };
    const onUp = () => {
      isResizingSplitRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  if (!isVisible) return null;

  const { ui } = STUDIO_THEMES[studioTheme];
  const isPhone = viewport.isMobile;
  const activeColor = toolColors[tool];
  const activeSize = toolSizes[tool];
  const activeOpacity = toolOpacity[tool];

  const activeSwatches =
    tool === 'pencil'
      ? PENCIL_SWATCHES
      : tool === 'charcoal'
        ? CHARCOAL_SWATCHES
        : tool === 'ink'
          ? INK_SWATCHES
          : [];

  // Position Pad pane strictly complementary to StudioCanvas pane so controls never cover canvas
  let padPaneStyle: CSSProperties;
  if (layoutMode === 'split') {
    const padPct = `${((1 - splitRatio) * 100).toFixed(3)}%`;
    padPaneStyle = leftHandedFlip
      ? { top: topOffsetPx, bottom: 0, left: 0, width: padPct }
      : { top: topOffsetPx, bottom: 0, right: 0, width: padPct };
  } else if (layoutMode === 'stacked') {
    padPaneStyle = { top: `calc(${topOffsetPx}px + (100dvh - ${topOffsetPx}px) * 0.42)`, bottom: 0, left: 0, right: 0 };
  } else {
    padPaneStyle = { top: topOffsetPx, bottom: 0, left: 0, right: 0 };
  }

  const dividerLeftStyle: CSSProperties = leftHandedFlip
    ? { left: `calc(${((1 - splitRatio) * 100).toFixed(3)}% - 6px)` }
    : { left: `calc(${(splitRatio * 100).toFixed(3)}% - 6px)` };

  const activeToolList: ReadonlyArray<{
    id: PadToolId;
    label: string;
    icon: JSX.Element;
  }> = [
    { id: 'pencil', label: 'Col-Erase Pencil (tap again for settings)', icon: <PencilIcon className="h-4 w-4" /> },
    { id: 'charcoal', label: 'Charcoal / Value (tap again for settings)', icon: <BrushIcon className="h-4 w-4" /> },
    { id: 'ink', label: 'Fineliner Ink (tap again for settings)', icon: <PenNibIcon className="h-4 w-4" /> },
    { id: 'eraser', label: 'Smart Eraser (tap again for settings)', icon: <EraserIcon className="h-4 w-4" /> },
    { id: 'lasso', label: 'Lasso Select & Transform', icon: <LassoIcon className="h-4 w-4" /> },
  ];

  const barBtnClass =
    'relative flex h-9 w-9 max-[400px]:h-8 max-[400px]:w-8 shrink-0 items-center justify-center rounded-xl transition-colors';

  const toolStripButtons = (
    <>
      {activeToolList.map((t) => {
        const selected = tool === t.id;
        return (
          <button
            key={t.id}
            type="button"
            data-testid={`pad-tool-${t.id}`}
            data-tour={t.id === 'pencil' ? 'pad-tool-pencil' : undefined}
            aria-label={t.label}
            aria-pressed={selected}
            title={t.label}
            onClick={() => handleSelectTool(t.id)}
            className={`${barBtnClass} ${
              selected ? ui.pillButtonActive : ui.pillButton
            }`}
          >
            {t.icon}
            {t.id !== 'eraser' && t.id !== 'lasso' && (
              <span
                className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full border border-white/60"
                style={{ backgroundColor: toolColors[t.id] }}
              />
            )}
            {selected && t.id !== 'lasso' && (
              <span
                aria-hidden="true"
                className="absolute top-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-emerald-400"
              />
            )}
          </button>
        );
      })}

      <span className="h-5 w-px shrink-0 bg-current opacity-15" />

      <button
        type="button"
        data-testid="pad-stylus-only-btn"
        aria-label="Stylus-only palm rejection"
        aria-pressed={stylusOnly}
        title={stylusOnly ? 'Stylus-Only ON (palm rejected)' : 'Stylus + Touch Draw'}
        onClick={() => setStylusOnly((p) => !p)}
        className={`${barBtnClass} ${stylusOnly ? ui.pillButtonActive : ui.pillButton}`}
      >
        <StylusIcon className="h-4 w-4" />
      </button>

      <button
        type="button"
        data-testid="pad-undo-btn"
        aria-label="Undo stroke (Ctrl+Z)"
        title="Undo"
        disabled={past.length === 0}
        onClick={handleUndo}
        className={`${barBtnClass} ${
          past.length === 0 ? ui.pillButtonDisabled : ui.pillButton
        }`}
      >
        <UndoIcon className="h-4 w-4" />
      </button>

      <button
        type="button"
        data-testid="pad-redo-btn"
        aria-label="Redo stroke (Ctrl+Shift+Z)"
        title="Redo"
        disabled={future.length === 0}
        onClick={handleRedo}
        className={`${barBtnClass} ${
          future.length === 0 ? ui.pillButtonDisabled : ui.pillButton
        }`}
      >
        <RedoIcon className="h-4 w-4" />
      </button>
    </>
  );

  const isPadVellum = layoutMode === 'vellum';
  const passThroughTo3D = isPadVellum && vellumInteraction === 'pose';
  const layerCounts: Record<PadLayerId, number> = {
    construction: 0,
    ink: 0,
    value: 0,
  };
  for (const s of doc.strokes) {
    if (s.tool !== 'eraser') {
      layerCounts[s.layerId] += 1;
    }
  }
  const zoomPct = Math.round(padZoom * 100);
  const paperGrid: PadPaperGrid = doc.paperGrid ?? 'off';

  const stepZoom = (delta: number) => {
    const nextZ = clampPadZoom(Math.round((padZoom + delta) * 4) / 4);
    emitZoomPan(nextZ, padPan.x * (nextZ / padZoom), padPan.y * (nextZ / padZoom));
  };

  const handleClearSingleLayer = (layerId: PadLayerId) => {
    const hasLayerStrokes = docRef.current.strokes.some((s) => s.layerId === layerId);
    if (!hasLayerStrokes) return;
    const next = cloneDoc(docRef.current);
    next.strokes = next.strokes.filter((s) => s.layerId !== layerId);
    commitNextDoc(next);
    onToast(`Cleared ${PAD_LAYER_META[layerId].shortLabel} layer`, 'success');
  };

  return (
    <>
      {/* Unified Slim Top Header Bar */}
      {!hideTopHeader && (
      <header
        data-testid="pad-top-header"
        onPointerDown={(e) => e.stopPropagation()}
        style={{ height: headerHeightPx }}
        className={`fixed top-0 left-0 right-0 z-30 flex flex-col justify-center border-b px-2.5 sm:px-3.5 backdrop-blur-xl select-none ${ui.panel}`}
      >
        {isPhone ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-1.5">
              <WorkspaceModeBar
                tier={workspaceTier}
                onSelectTier={onSelectTier}
                studioTheme={studioTheme}
                inline
              />
              <button
                type="button"
                data-testid="pad-export-btn"
                data-tour="pad-export-btn"
                aria-label="Export study"
                aria-expanded={isExportOpen}
                onClick={() => {
                  setIsBrushPopoverOpen(false);
                  setIsLayersPopoverOpen(false);
                  setIsExportOpen((p) => !p);
                }}
                className={`flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[10px] font-semibold ${ui.pillButtonActive}`}
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                <span className="hidden min-[400px]:inline">Export</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-1">
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  data-testid="pad-stage-btn"
                  onClick={() => onToggleSidebar(!isSidebarOpen)}
                  className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-medium whitespace-nowrap ${ui.pillButton}`}
                >
                  <PanelToggleIcon collapsed={!isSidebarOpen} className="h-3 w-3" />
                  <span>Stage</span>
                </button>
                {isPadVellum && (
                  <button
                    type="button"
                    data-testid="pad-vellum-interact-btn"
                    onClick={() =>
                      onChangeVellumInteraction(
                        vellumInteraction === 'draw' ? 'pose' : 'draw'
                      )
                    }
                    className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                      vellumInteraction === 'pose'
                        ? ui.pillButtonActive
                        : ui.pillButton
                    }`}
                  >
                    <Move3dIcon className="h-3 w-3" />
                    <span>{vellumInteraction === 'draw' ? 'Draw' : 'Pose 3D'}</span>
                  </button>
                )}
              </div>

              {isPadVellum && (
                <div className="flex min-w-[44px] flex-1 max-w-[96px] items-center gap-1">
                  <span className={`text-[9px] font-mono shrink-0 ${ui.textMuted}`}>
                    {Math.round(vellumOpacity * 100)}%
                  </span>
                  <input
                    type="range"
                    aria-label="3D Vellum backdrop opacity"
                    data-testid="pad-vellum-opacity-slider"
                    min={0}
                    max={1}
                    step={0.05}
                    value={vellumOpacity}
                    onChange={(e) => onChangeVellumOpacity(Number(e.target.value))}
                    className="studio-range"
                  />
                </div>
              )}

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  data-testid="pad-layout-toggle-btn"
                  onClick={() =>
                    onChangeLayoutMode(
                      layoutMode === 'vellum' ? 'stacked' : 'vellum'
                    )
                  }
                  className={`rounded-lg px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap ${ui.pillButton}`}
                >
                  {layoutMode === 'vellum' ? 'Stack' : 'Vellum'}
                </button>
                <button
                  type="button"
                  data-testid="pad-xray-check-btn"
                  data-tour="pad-xray-btn"
                  aria-pressed={isPadVellum ? vellumXRayActive : xRayConfig.active}
                  onClick={() => void handleToggleXRayCheck()}
                  className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                    (isPadVellum ? vellumXRayActive : xRayConfig.active)
                      ? ui.pillButtonActive
                      : ui.pillButton
                  }`}
                >
                  <ScanEyeIcon className="h-3 w-3 shrink-0" />
                  <span>X-Ray</span>
                </button>
                <button
                  type="button"
                  data-testid="pad-flip-h-btn"
                  aria-label="Flip Horizontal"
                  aria-pressed={flipHorizontal}
                  title="Diagnostic Horizontal Flip (H)"
                  onClick={onToggleFlipHorizontal}
                  className={`flex shrink-0 items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-medium whitespace-nowrap ${
                    flipHorizontal ? ui.pillButtonActive : ui.pillButton
                  }`}
                >
                  <FlipHorizontalIcon className="h-3 w-3" />
                  <span className="hidden min-[412px]:inline">Flip</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                data-testid="pad-stage-btn"
                aria-label="Toggle Stage Inspector"
                title="Stage Inspector"
                onClick={() => onToggleSidebar(!isSidebarOpen)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 lg:px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap ${ui.pillButton}`}
              >
                <PanelToggleIcon collapsed={!isSidebarOpen} className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Stage</span>
              </button>

              <div className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg p-0.5 ${ui.segmentedTrack}`}>
                <button
                  type="button"
                  data-testid="pad-layout-split-btn"
                  aria-pressed={layoutMode === 'split'}
                  onClick={() => onChangeLayoutMode('split')}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                    layoutMode === 'split' ? ui.segmentedItemActive : ui.segmentedItem
                  }`}
                >
                  <span className="hidden xl:inline">50/50 </span>Split
                </button>
                <button
                  type="button"
                  data-testid="pad-layout-vellum-btn"
                  aria-pressed={layoutMode === 'vellum'}
                  onClick={() => onChangeLayoutMode('vellum')}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                    layoutMode === 'vellum' ? ui.segmentedItemActive : ui.segmentedItem
                  }`}
                >
                  Vellum
                </button>
              </div>

              {layoutMode === 'split' && (
                <button
                  type="button"
                  data-testid="pad-swap-sides-btn"
                  aria-pressed={leftHandedFlip}
                  title="Left-Handed Swap (3D Right / Pad Left)"
                  onClick={onToggleLeftHandedFlip}
                  className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium whitespace-nowrap ${
                    leftHandedFlip ? ui.pillButtonActive : ui.pillButton
                  }`}
                >
                  <SplitPaneIcon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">Swap</span>
                </button>
              )}

              {isPadVellum && (
                <>
                  <button
                    type="button"
                    data-testid="pad-vellum-interact-btn"
                    onClick={() =>
                      onChangeVellumInteraction(
                        vellumInteraction === 'draw' ? 'pose' : 'draw'
                      )
                    }
                    className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-semibold whitespace-nowrap ${
                      vellumInteraction === 'pose'
                        ? ui.pillButtonActive
                        : ui.pillButton
                    }`}
                  >
                    {vellumInteraction === 'draw' ? (
                      <>
                        Draw<span className="hidden xl:inline"> Mode</span>
                      </>
                    ) : (
                      'Pose 3D'
                    )}
                  </button>
                  <div className="flex w-[84px] lg:w-[112px] shrink-0 items-center gap-1">
                    <span className={`font-mono text-[9.5px] shrink-0 ${ui.textMuted}`}>
                      {Math.round(vellumOpacity * 100)}%
                    </span>
                    <input
                      type="range"
                      aria-label="3D Vellum backdrop opacity"
                      data-testid="pad-vellum-opacity-slider"
                      min={0}
                      max={1}
                      step={0.05}
                      value={vellumOpacity}
                      onChange={(e) => onChangeVellumOpacity(Number(e.target.value))}
                      className="studio-range"
                    />
                  </div>
                </>
              )}
            </div>

            <WorkspaceModeBar
              tier={workspaceTier}
              onSelectTier={onSelectTier}
              studioTheme={studioTheme}
              inline
            />

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                data-testid="pad-xray-check-btn"
                data-tour="pad-xray-btn"
                aria-pressed={isPadVellum ? vellumXRayActive : xRayConfig.active}
                onClick={() => void handleToggleXRayCheck()}
                className={`flex items-center gap-1 rounded-lg px-2 lg:px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap ${
                  (isPadVellum ? vellumXRayActive : xRayConfig.active)
                    ? ui.pillButtonActive
                    : ui.pillButton
                }`}
              >
                <ScanEyeIcon className="h-3.5 w-3.5 shrink-0" />
                <span>
                  X-Ray
                  <span className="hidden xl:inline">
                    {isPadVellum ? ' Flash' : ' Check'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                data-testid="pad-flip-h-btn"
                aria-pressed={flipHorizontal}
                title="Diagnostic Horizontal Flip (H)"
                onClick={onToggleFlipHorizontal}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium whitespace-nowrap ${
                  flipHorizontal ? ui.pillButtonActive : ui.pillButton
                }`}
              >
                <FlipHorizontalIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Flip H</span>
              </button>

              <button
                type="button"
                data-testid="pad-export-btn"
                data-tour="pad-export-btn"
                aria-expanded={isExportOpen}
                onClick={() => {
                  setIsBrushPopoverOpen(false);
                  setIsLayersPopoverOpen(false);
                  setIsExportOpen((p) => !p);
                }}
                className={`flex items-center gap-1 rounded-lg px-2 lg:px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap ${ui.pillButtonActive}`}
              >
                <DownloadIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Export</span>
              </button>
            </div>
          </div>
        )}
      </header>
      )}

      {/* Draggable Split Divider (Desktop & Tab S8 Split Mode) */}
      {layoutMode === 'split' && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize 3D Studio and Drawing Pad split"
          data-testid="pad-split-divider"
          onPointerDown={handleDividerPointerDown}
          style={{
            top: topOffsetPx,
            bottom: 0,
            ...dividerLeftStyle,
            touchAction: 'none',
          }}
          className="fixed z-30 flex w-3 cursor-col-resize items-center justify-center group"
        >
          <div className="h-full w-px bg-black/25 dark:bg-white/20 group-hover:bg-emerald-400 transition-colors" />
          <div className="absolute flex h-10 w-2 items-center justify-center rounded-full bg-zinc-900/80 border border-white/25">
            <span className="h-4 w-0.5 rounded-full bg-white/75" />
          </div>
        </div>
      )}

      {/* Active Pad Container */}
      <section
        ref={padPaneRef}
        aria-label="Atelier Study Pad"
        data-testid="pad-workspace-pane"
        style={padPaneStyle}
        className={`fixed z-20 flex flex-col ${
          passThroughTo3D ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Main Column inside Pad Pane (X-Ray bar + pure Canvas 2D rect) */}
        <div className="relative flex flex-1 min-w-0 min-h-0 flex-col">
          {/* Split/Stacked/Vellum X-Ray Slide Check Bar */}
          {((xRayConfig.active && !isPadVellum) || (isPadVellum && vellumXRayActive)) && (
            <div
              data-testid="pad-xray-bar"
              onPointerDown={(e) => e.stopPropagation()}
              className={`flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b px-2 py-1 backdrop-blur-md ${ui.header}`}
            >
              {isPadVellum ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-500">
                    Vellum X-Ray Live
                  </span>
                  {eyeStats && (
                    <span className={`font-mono text-[9.5px] ${ui.textMuted}`}>
                      Best {eyeStats.bestScore}%
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'surface', label: 'Surface' },
                      { id: 'skeleton', label: 'Skeleton' },
                      { id: 'loomis', label: 'Loomis' },
                      { id: 'notan', label: 'Notan' },
                      { id: 'ecorche', label: 'Écorché' },
                    ] as const
                  ).map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      data-testid={`pad-xray-src-${src.id}`}
                      aria-pressed={xRayConfig.source === src.id}
                      onClick={() => void handleTriggerXRaySource(src.id)}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        xRayConfig.source === src.id
                          ? ui.pillButtonActive
                          : ui.pillButton
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                {!isPadVellum && (
                  <>
                    <div className="flex w-[58px] sm:w-[74px] items-center gap-1">
                      <span className={`font-mono text-[9.5px] shrink-0 ${ui.textMuted}`}>
                        {Math.round(xRayConfig.opacity * 100)}%
                      </span>
                      <input
                        type="range"
                        aria-label="X-Ray ghost opacity"
                        min={0.15}
                        max={0.7}
                        step={0.05}
                        value={xRayConfig.opacity}
                        onChange={(e) =>
                          setXRayConfig((p) => ({ ...p, opacity: Number(e.target.value) }))
                        }
                        className="studio-range"
                      />
                    </div>

                    <div className="flex w-[56px] sm:w-[72px] items-center gap-1">
                      <span className={`font-mono text-[9.5px] shrink-0 ${ui.textMuted}`}>
                        {Math.round(xRayConfig.scale * 100)}%
                      </span>
                      <input
                        type="range"
                        aria-label="X-Ray ghost scale"
                        min={0.5}
                        max={1.6}
                        step={0.05}
                        value={xRayConfig.scale}
                        onChange={(e) =>
                          setXRayConfig((p) => ({ ...p, scale: Number(e.target.value) }))
                        }
                        className="studio-range"
                      />
                    </div>

                    <button
                      type="button"
                      data-testid="pad-xray-align-btn"
                      aria-pressed={xRayAlignMode}
                      onClick={() => setXRayAlignMode((p) => !p)}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                        xRayAlignMode ? ui.pillButtonActive : ui.pillButton
                      }`}
                    >
                      Align<span className="hidden min-[420px]:inline"> Drag</span>
                    </button>

                    <button
                      type="button"
                      title="Reset X-Ray position and scale"
                      onClick={() =>
                        setXRayConfig((p) => ({ ...p, offsetX: 0, offsetY: 0, scale: 1 }))
                      }
                      className={`flex h-6 w-6 items-center justify-center rounded-md shrink-0 ${ui.iconButton}`}
                    >
                      <RotateCcwIcon className="h-3 w-3" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  data-testid="xray-score-eye-btn"
                  data-tour="pad-score-eye-btn"
                  disabled={eyeScoringBusy}
                  onClick={() => void handleScoreMyEye()}
                  className={`flex items-center gap-1 rounded-md px-1.5 sm:px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                    eyeScoreResult ? ui.pillButtonActive : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                  }`}
                >
                  <span>{eyeScoringBusy ? 'Scoring…' : 'Score Eye'}</span>
                </button>

                <button
                  type="button"
                  data-testid="pad-xray-done-btn"
                  onClick={() => {
                    if (isPadVellum) {
                      onToggleVellumXRay(false);
                    } else {
                      setXRayConfig((p) => ({ ...p, active: false }));
                      setXRayAlignMode(false);
                    }
                  }}
                  className={`rounded-md px-1.5 sm:px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${ui.pillButtonActive}`}
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Pure Drawing Canvas Rect + Floating Layer Pill & Corner Zoom Pill */}
          <div ref={canvasBoxRef} data-tour="pad-canvas" className="relative flex-1 min-w-0 min-h-0">
            <PadCanvas
              document={doc}
              activeLayer={activeLayer}
              tool={tool}
              color={activeColor}
              brushSize={activeSize}
              opacity={activeOpacity}
              layoutMode={layoutMode}
              flipHorizontal={flipHorizontal}
              stylusOnly={stylusOnly}
              zoom={padZoom}
              panX={padPan.x}
              panY={padPan.y}
              onChangeZoomPan={emitZoomPan}
              onAutoEnableStylusOnly={() => setStylusOnly(true)}
              xRayConfig={xRayConfig}
              xRayAlignMode={xRayAlignMode}
              onUpdateXRayOffset={(offsetX, offsetY) =>
                setXRayConfig((p) => ({ ...p, offsetX, offsetY }))
              }
              landmarkPinMode={landmarkPinMode}
              labTemplate={labTemplate}
              blindCurtain={blindCurtain}
              onCommitStroke={handleCommitStroke}
              onTransformLassoStrokes={handleTransformLassoStrokes}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onCanvasSizeChange={setCanvasSize}
              onCanvasInteractStart={() => {
                setIsBrushPopoverOpen(false);
                setIsLayersPopoverOpen(false);
                setIsExportOpen(false);
              }}
              onToast={onToast}
              eyeVectors={eyeScoreResult?.vectors ?? null}
              showEyeVectors={eyeScoreResult !== null && showEyeVectors}
            />
            {canvasOverlayNode}

            {/* Floating Collapsible Animated Layer Pill (Upper-Left inner Pad edge) */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto absolute top-2.5 left-2.5 z-30 flex flex-col items-start gap-1.5 select-none"
            >
              <button
                type="button"
                data-testid="pad-floating-layer-pill"
                data-tour="pad-layer-pill"
                data-active-layer={activeLayer}
                data-layer-switching={isLayerSwitchingAnim ? 'true' : 'false'}
                aria-expanded={isLayersPopoverOpen}
                aria-label="Toggle 3-Layer Stack"
                onClick={() => {
                  setIsBrushPopoverOpen(false);
                  setIsExportOpen(false);
                  setIsLayersPopoverOpen((p) => !p);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold shadow-lg backdrop-blur-xl transition-all duration-200 ${
                  isLayersPopoverOpen ? ui.pillButtonActive : ui.panel
                } ${isLayerSwitchingAnim ? 'pad-layer-pill-pulse ring-2 ring-emerald-400/70' : ''}`}
              >
                <LayersIcon className="h-3.5 w-3.5 shrink-0" />
                <span
                  className="h-2 w-2 shrink-0 rounded-full border border-white/50 transition-colors duration-200"
                  style={{ backgroundColor: LAYER_DOT_COLORS[activeLayer] }}
                />
                <span
                  key={layerSwitchPulseSeq}
                  className={`whitespace-nowrap ${layerSwitchPulseSeq > 0 ? 'pad-layer-text-slide' : ''} ${
                    isLayersPopoverOpen ? '' : ui.textPrimary
                  }`}
                >
                  L{PAD_LAYER_META[activeLayer].number} · {PAD_LAYER_META[activeLayer].shortLabel}
                </span>
                <span className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] tabular-nums ${ui.monoPill}`}>
                  {layerCounts[activeLayer]}
                </span>
              </button>

              {isLayersPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="3-Layer Sketch Stack"
                  data-testid="pad-layers-popover"
                  className={`w-[248px] max-w-[calc(100vw-24px)] max-h-[min(360px,calc(100dvh-190px))] overflow-y-auto studio-scroll rounded-2xl p-3 space-y-2 backdrop-blur-xl shadow-2xl ${ui.panel}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10.5px] font-semibold uppercase tracking-[0.11em] ${ui.textPrimary}`}>
                      3-Layer Stack
                    </span>
                    <div className="flex items-center gap-1">
                      {manualLayerOverride && (
                        <button
                          type="button"
                          onClick={() => {
                            setManualLayerOverride(false);
                            manualLayerOverrideRef.current = false;
                            applyAutoLayerForTool(toolRef.current);
                          }}
                          className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold ${ui.pillButton}`}
                        >
                          Auto
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Collapse layers card"
                        onClick={() => setIsLayersPopoverOpen(false)}
                        className={`flex h-6 w-6 items-center justify-center rounded-md ${ui.iconButton}`}
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {PAD_LAYER_UI_ORDER.map((layerId) => {
                      const meta = PAD_LAYER_META[layerId];
                      const cfg = doc.layers[layerId];
                      const isAct = activeLayer === layerId;
                      return (
                        <div
                          key={layerId}
                          className={`rounded-xl p-2 space-y-1.5 border ${
                            isAct ? 'border-emerald-400/60 ' : ''
                          }${ui.card}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <button
                              type="button"
                              data-testid={`pad-layer-select-${layerId}`}
                              onClick={() => {
                                setManualLayerOverride(true);
                                manualLayerOverrideRef.current = true;
                                if (layerId !== activeLayerRef.current) {
                                  activeLayerRef.current = layerId;
                                  setActiveLayer(layerId);
                                  triggerLayerSwitchAnimation();
                                }
                              }}
                              className={`flex items-center gap-1.5 text-left text-[11px] font-semibold flex-1 min-w-0 ${
                                isAct ? 'text-emerald-400' : ui.textPrimary
                              }`}
                            >
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: LAYER_DOT_COLORS[layerId] }}
                              />
                              <span className="truncate">{meta.label}</span>
                            </button>
                            <span className={`font-mono text-[9px] shrink-0 ${ui.textMuted}`}>
                              {layerCounts[layerId]}
                            </span>
                            <button
                              type="button"
                              data-testid={`pad-layer-vis-${layerId}`}
                              aria-label={cfg.visible ? `Hide ${meta.label}` : `Show ${meta.label}`}
                              onClick={() =>
                                setDoc((prev) => ({
                                  ...prev,
                                  updatedAt: Date.now(),
                                  layers: {
                                    ...prev.layers,
                                    [layerId]: { ...cfg, visible: !cfg.visible },
                                  },
                                }))
                              }
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ui.iconButton}`}
                            >
                              {cfg.visible ? (
                                <EyeIcon className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOffIcon className="h-3.5 w-3.5 opacity-55" />
                              )}
                            </button>
                            <button
                              type="button"
                              data-testid={`pad-layer-clear-${layerId}`}
                              aria-label={`Clear ${meta.label}`}
                              title={`Clear ${meta.shortLabel} layer`}
                              disabled={layerCounts[layerId] === 0}
                              onClick={() => handleClearSingleLayer(layerId)}
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                                layerCounts[layerId] === 0 ? 'opacity-30 cursor-not-allowed' : ui.iconButton
                              }`}
                            >
                              <TrashIcon className="h-3 w-3" />
                            </button>
                          </div>

                          <PrecisionSlider
                            id={`pad-layer-opacity-${layerId}`}
                            label="Opacity"
                            value={Math.round(cfg.opacity * 100)}
                            min={10}
                            max={100}
                            step={5}
                            displayValue={`${Math.round(cfg.opacity * 100)}%`}
                            onChange={(v) =>
                              setDoc((prev) => ({
                                ...prev,
                                updatedAt: Date.now(),
                                layers: {
                                  ...prev.layers,
                                  [layerId]: { ...cfg, opacity: v / 100 },
                                },
                              }))
                            }
                            theme={STUDIO_THEMES[studioTheme]}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    data-testid="pad-clear-btn"
                    disabled={doc.strokes.length === 0}
                    onClick={() => handleClearPad(false)}
                    className={`w-full flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[10.5px] font-semibold ${
                      doc.strokes.length === 0 ? ui.pillButtonDisabled : ui.pillButton
                    }`}
                  >
                    <TrashIcon className="h-3 w-3 shrink-0" />
                    <span>Clear Entire Pad</span>
                  </button>
                </div>
              )}
            </div>

            {/* Corner Pad Zoom Pill (75% - 300%, optical 1:1 synced in Vellum mode) */}
            <div
              role="group"
              aria-label="Pad zoom controls"
              data-testid="pad-zoom-pill"
              onPointerDown={(e) => e.stopPropagation()}
              className={`pointer-events-auto absolute bottom-2.5 right-2.5 z-20 flex items-center gap-0.5 rounded-full p-0.5 shadow-lg backdrop-blur-xl select-none ${ui.panel}`}
            >
              <button
                type="button"
                data-testid="pad-zoom-out-btn"
                aria-label="Zoom out Pad"
                disabled={padZoom <= 0.75}
                onClick={() => stepZoom(-0.25)}
                className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${
                  padZoom <= 0.75 ? 'opacity-35 cursor-not-allowed' : ui.iconButton
                }`}
              >
                −
              </button>
              <button
                type="button"
                data-testid="pad-zoom-reset-btn"
                aria-label="Reset Pad zoom to 100%"
                title="Reset Zoom (100%)"
                onClick={handleResetZoom}
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                  Math.abs(padZoom - 1) > 0.01 ? 'text-emerald-400' : ui.textPrimary
                }`}
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                data-testid="pad-zoom-in-btn"
                aria-label="Zoom in Pad"
                disabled={padZoom >= 3.0}
                onClick={() => stepZoom(0.25)}
                className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${
                  padZoom >= 3.0 ? 'opacity-35 cursor-not-allowed' : ui.iconButton
                }`}
              >
                +
              </button>
            </div>

            {eyeScoreResult && (
              <div
                role="region"
                aria-label="Spatial Eye Score Report"
                data-testid="spatial-eye-score-card"
                onPointerDown={(e) => e.stopPropagation()}
                className={`pointer-events-auto absolute right-2 z-30 w-[min(308px,calc(100%-16px))] max-h-[calc(100%-96px)] overflow-y-auto studio-scroll rounded-2xl p-3 space-y-2.5 backdrop-blur-xl shadow-2xl select-none ${
                  canvasSize.width < 520 ? 'top-12' : 'top-2'
                } ${ui.panel}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${ui.textMuted}`}>
                        Spatial Eye Score
                      </span>
                      {typeof (eyeScoreResult.bestScore ?? eyeStats?.bestScore) === 'number' && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-400">
                          Best {eyeScoreResult.bestScore ?? eyeStats?.bestScore}%
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span
                        data-testid="spatial-eye-overall-score"
                        className={`font-mono text-2xl font-bold tabular-nums ${ui.textPrimary}`}
                      >
                        {eyeScoreResult.overallScore}%
                      </span>
                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                        {eyeScoreResult.grade}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss Spatial Eye Score card"
                    onClick={() => setEyeScoreResult(null)}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${ui.iconButton}`}
                  >
                    <XIcon className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Silhouette', value: eyeScoreResult.breakdown.silhouetteScore },
                    { label: 'Proportion', value: eyeScoreResult.breakdown.proportionScore },
                    { label: 'Axis Tilts', value: eyeScoreResult.breakdown.tiltScore },
                  ].map((m) => (
                    <div key={m.label} className={`rounded-lg px-2 py-1.5 ${ui.card}`}>
                      <div className={`text-[9px] uppercase tracking-[0.08em] ${ui.textMuted}`}>
                        {m.label}
                      </div>
                      <div className={`font-mono text-xs font-bold ${ui.textPrimary}`}>
                        {m.value}%
                      </div>
                    </div>
                  ))}
                </div>

                <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] ${ui.textSecondary}`}>
                  {eyeScoreResult.shoulderTiltErrorDeg !== null && (
                    <span>Shoulder Δ{eyeScoreResult.shoulderTiltErrorDeg.toFixed(1)}°</span>
                  )}
                  {eyeScoreResult.pelvisTiltErrorDeg !== null && (
                    <span>Pelvis Δ{eyeScoreResult.pelvisTiltErrorDeg.toFixed(1)}°</span>
                  )}
                  {eyeScoreResult.torsoLeanErrorDeg !== null && (
                    <span>Torso Δ{eyeScoreResult.torsoLeanErrorDeg.toFixed(1)}°</span>
                  )}
                  {eyeScoreResult.aspectErrorPct !== null && (
                    <span>Aspect Δ{eyeScoreResult.aspectErrorPct}%</span>
                  )}
                </div>

                {eyeScoreResult.tips.length > 0 && (
                  <ul className={`space-y-1 text-[10.5px] leading-snug ${ui.textSecondary}`}>
                    {eyeScoreResult.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-current/10 pt-2">
                  <button
                    type="button"
                    data-testid="xray-toggle-vectors-btn"
                    aria-pressed={showEyeVectors}
                    onClick={() => setShowEyeVectors((p) => !p)}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                      showEyeVectors ? ui.pillButtonActive : ui.pillButton
                    }`}
                  >
                    Axis Vectors
                  </button>
                  <span className={`font-mono text-[9px] ${ui.textMuted}`}>
                    Green: 3D · Amber: Sketch
                  </span>
                  <button
                    type="button"
                    data-testid="xray-rescore-eye-btn"
                    disabled={eyeScoringBusy}
                    onClick={() => void handleScoreMyEye()}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold ${ui.pillButtonActive}`}
                  >
                    Re-Score
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fixed Non-Scrolling Bottom Pad Toolbar */}
        <footer
          aria-label="Atelier Drawing Toolstrip"
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex shrink-0 items-center justify-center border-t border-current/10 px-1.5 py-1.5 backdrop-blur-xl"
          style={{
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)',
            backgroundColor: studioTheme === 'light' ? 'rgba(244,244,245,0.88)' : 'rgba(20,22,27,0.86)',
          }}
        >
          <div
            data-testid="pad-toolstrip"
            className={`flex max-w-full items-center justify-center gap-1 max-[380px]:gap-0.5 sm:gap-1.5 rounded-2xl px-1.5 sm:px-2 py-1 ${ui.dock}`}
          >
            {toolStripButtons}
          </div>
        </footer>

      {/* 2nd-Tap Active Tool Brush, Swatches & Paper Popover */}
      {isBrushPopoverOpen && (
        <div
          role="dialog"
          aria-label="Brush Settings & Paper"
          data-testid="pad-brush-popover"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 64px)',
            left: '50%',
            transform: 'translateX(-50%)',
            maxHeight: `calc(100% - 80px)`,
          }}
          className={`absolute z-40 w-[min(264px,calc(100%-16px))] overflow-y-auto studio-scroll rounded-2xl p-3.5 space-y-3 backdrop-blur-xl select-none ${ui.panel}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10.5px] font-semibold uppercase tracking-[0.12em] ${ui.textPrimary}`}>
              Brush &amp; Paper
            </span>
            <button
              type="button"
              aria-label="Close brush settings"
              onClick={() => setIsBrushPopoverOpen(false)}
              className={`flex h-6 w-6 items-center justify-center rounded-md ${ui.iconButton}`}
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeSwatches.length > 0 && (
            <div className="space-y-1">
              <span className={`block text-[10px] font-medium ${ui.textMuted}`}>
                Anatomy &amp; Ink Swatches
              </span>
              <div className="grid grid-cols-4 gap-1">
                {activeSwatches.map((sw) => {
                  const active = activeColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      aria-label={sw.label}
                      aria-pressed={active}
                      onClick={() => handleSetColor(sw.hex)}
                      className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-[9.5px] font-medium border truncate ${
                        active ? ui.pillButtonActive : ui.pillButton
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/50 shrink-0"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span className="truncate">{sw.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <PrecisionSlider
            id="pad-brush-size"
            label="Brush Size"
            value={activeSize}
            min={2}
            max={40}
            step={1}
            displayValue={`${activeSize}px`}
            onChange={(v) =>
              setToolSizes((prev) => ({ ...prev, [tool]: v }))
            }
            theme={STUDIO_THEMES[studioTheme]}
          />

          {tool !== 'eraser' && tool !== 'lasso' && (
            <PrecisionSlider
              id="pad-brush-opacity"
              label={tool === 'pencil' ? 'Graphite Pressure / Grain' : 'Stroke Opacity'}
              value={Math.round(activeOpacity * 100)}
              min={15}
              max={100}
              step={5}
              displayValue={`${Math.round(activeOpacity * 100)}%`}
              onChange={(v) =>
                setToolOpacity((prev) => ({ ...prev, [tool]: v / 100 }))
              }
              theme={STUDIO_THEMES[studioTheme]}
            />
          )}

          {layoutMode !== 'vellum' && (
            <div className="space-y-2 pt-1.5 border-t border-current/10">
              <div className="space-y-1">
                <span className={`block text-[10px] font-medium ${ui.textMuted}`}>
                  Paper Tone
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {PAD_PAPER_ORDER.map((tone: PadPaperTone) => {
                    const meta = PAD_PAPER_META[tone];
                    const active = doc.paperTone === tone;
                    return (
                      <button
                        key={tone}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDoc((prev) => ({
                            ...prev,
                            updatedAt: Date.now(),
                            paperTone: tone,
                          }))
                        }
                        className={`rounded-lg px-1 py-1 text-[9px] font-medium truncate ${
                          active ? ui.pillButtonActive : ui.pillButton
                        }`}
                      >
                        <span
                          className="mx-auto mb-0.5 block h-2.5 w-full rounded border border-black/15"
                          style={{ backgroundColor: meta.hex }}
                        />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className={`block text-[10px] font-medium ${ui.textMuted}`}>
                  Paper Grid
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {PAD_PAPER_GRID_ORDER.map((g) => {
                    const active = paperGrid === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        data-testid={`pad-grid-${g}`}
                        aria-pressed={active}
                        onClick={() =>
                          setDoc((prev) => ({
                            ...prev,
                            updatedAt: Date.now(),
                            paperGrid: g,
                          }))
                        }
                        className={`rounded-lg px-1.5 py-1 text-[9.5px] font-medium ${
                          active ? ui.pillButtonActive : ui.pillButton
                        }`}
                      >
                        {PAD_PAPER_GRID_LABELS[g]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      </section>

      {/* Multi-Format Export Popover */}
      <PadExportPopover
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        studioTheme={studioTheme}
        topOffsetPx={Math.max(headerHeightPx, topOffsetPx) + 6}
        document={doc}
        canvasSize={canvasSize}
        snapshotBridge={snapshotBridge}
        onExportDone={onToast}
        onExportCompleted={onExportCompleted}
      />
    </>
  );
}
