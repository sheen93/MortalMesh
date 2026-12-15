'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  PAD_LAYER_ORDER,
  PAD_PAPER_META,
  type PadDocumentV1,
  type PadLassoTransformAction,
  type PadLayerId,
  type PadLayoutMode,
  type PadStroke,
  type PadStrokePoint,
  type PadToolId,
  type PadXRayConfig,
  type SpatialEyeAxisVectors,
} from '@/types/pad';
import type { PadLabTemplateConfig, PadPinPlacedCallback } from '@/types/padBridge';
import {
  drawPaperGridToContext,
  drawStrokeToContext,
  pointInPolygon,
  renderLayerToCanvas,
} from '@/utils/padRenderer';

interface PadCanvasProps {
  document: PadDocumentV1;
  activeLayer: PadLayerId;
  tool: PadToolId;
  color: string;
  brushSize: number;
  opacity: number;
  layoutMode: PadLayoutMode;
  flipHorizontal: boolean;
  stylusOnly: boolean;
  zoom: number;
  panX: number;
  panY: number;
  onChangeZoomPan: (zoom: number, panX: number, panY: number) => void;
  onAutoEnableStylusOnly: () => void;
  xRayConfig: PadXRayConfig;
  xRayAlignMode: boolean;
  onUpdateXRayOffset: (offsetX: number, offsetY: number) => void;
  landmarkPinMode: {
    enabled: boolean;
    onPinPlaced: PadPinPlacedCallback | null;
  };
  labTemplate?: PadLabTemplateConfig | null;
  blindCurtain?: boolean;
  onCommitStroke: (stroke: PadStroke) => void;
  onTransformLassoStrokes: (action: PadLassoTransformAction) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCanvasSizeChange?: (size: { width: number; height: number }) => void;
  onCanvasInteractStart?: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
  eyeVectors?: SpatialEyeAxisVectors | null;
  showEyeVectors?: boolean;
}

interface LassoSelection {
  strokeIds: Set<string>;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
}

interface TouchTrackEntry {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
  maxMove: number;
}

export const PAD_MIN_ZOOM = 0.75;
export const PAD_MAX_ZOOM = 3.0;

export function clampPadZoom(z: number): number {
  if (!Number.isFinite(z)) return 1;
  return Math.min(PAD_MAX_ZOOM, Math.max(PAD_MIN_ZOOM, Math.round(z * 100) / 100));
}

export function clampPadPan(
  panX: number,
  panY: number,
  zoom: number,
  cssW: number,
  cssH: number
): { panX: number; panY: number } {
  if (Math.abs(zoom - 1) < 1e-4 && Math.abs(panX) < 1 && Math.abs(panY) < 1) {
    return { panX: 0, panY: 0 };
  }
  const maxX = Math.max(120, cssW * Math.max(0.35, zoom * 0.65));
  const maxY = Math.max(120, cssH * Math.max(0.35, zoom * 0.65));
  return {
    panX: Math.min(maxX, Math.max(-maxX, Math.round(panX * 10) / 10)),
    panY: Math.min(maxY, Math.max(-maxY, Math.round(panY * 10) / 10)),
  };
}

function computeBBoxForStrokeIds(
  strokes: readonly PadStroke[],
  ids: Set<string>
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    if (!ids.has(s.id) || s.points.length === 0) continue;
    for (const pt of s.points) {
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] > maxY) maxY = pt[1];
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

function makeStrokeId(): string {
  return `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function PadCanvas({
  document: doc,
  activeLayer,
  tool,
  color,
  brushSize,
  opacity,
  layoutMode,
  flipHorizontal,
  stylusOnly,
  zoom,
  panX,
  panY,
  onChangeZoomPan,
  onAutoEnableStylusOnly,
  xRayConfig,
  xRayAlignMode,
  onUpdateXRayOffset,
  landmarkPinMode,
  labTemplate = null,
  blindCurtain = false,
  onCommitStroke,
  onTransformLassoStrokes,
  onUndo,
  onRedo,
  onCanvasSizeChange,
  onCanvasInteractStart,
  onToast,
  eyeVectors = null,
  showEyeVectors = false,
}: PadCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);

  const layerCanvasesRef = useRef<Record<PadLayerId, HTMLCanvasElement | null>>({
    construction: null,
    ink: null,
    value: null,
  });

  const [size, setSize] = useState({ width: 640, height: 640 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const [snapBanner, setSnapBanner] = useState(false);
  const snapBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lassoSelection, setLassoSelection] = useState<LassoSelection | null>(null);
  const preserveLassoIdsRef = useRef<Set<string> | null>(null);

  // Latest props in refs for zero-stale high-frequency pointer handlers
  const docRef = useRef(doc);
  docRef.current = doc;
  const activeLayerRef = useRef(activeLayer);
  activeLayerRef.current = activeLayer;
  const layoutModeRef = useRef(layoutMode);
  layoutModeRef.current = layoutMode;
  const flipRef = useRef(flipHorizontal);
  flipRef.current = flipHorizontal;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panXRef = useRef(panX);
  panXRef.current = panX;
  const panYRef = useRef(panY);
  panYRef.current = panY;
  const onChangeZoomPanRef = useRef(onChangeZoomPan);
  onChangeZoomPanRef.current = onChangeZoomPan;
  const onCanvasInteractStartRef = useRef(onCanvasInteractStart);
  onCanvasInteractStartRef.current = onCanvasInteractStart;
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;
  const labTemplateRef = useRef(labTemplate);
  labTemplateRef.current = labTemplate;
  const xRayRef = useRef(xRayConfig);
  xRayRef.current = xRayConfig;
  const eyeVectorsRef = useRef<{
    vectors: SpatialEyeAxisVectors | null;
    visible: boolean;
  }>({ vectors: eyeVectors, visible: showEyeVectors });
  eyeVectorsRef.current = { vectors: eyeVectors, visible: showEyeVectors };

  const activeStrokeRef = useRef<PadStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const isDrawingRef = useRef(false);

  // Straight-line snap timer state
  const snapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapAnchorCssRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const latestCssRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Lasso state
  const lassoPolyRef = useRef<Array<[number, number]>>([]);
  const lassoSelectionRef = useRef<LassoSelection | null>(null);
  const lassoDragRef = useRef<{
    active: boolean;
    startNormX: number;
    startNormY: number;
    dx: number;
    dy: number;
  }>({ active: false, startNormX: 0, startNormY: 0, dx: 0, dy: 0 });

  // X-Ray alignment drag state
  const xRayDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    initOffsetX: number;
    initOffsetY: number;
  }>({ active: false, startX: 0, startY: 0, initOffsetX: 0, initOffsetY: 0 });

  // Multi-finger touch gestures (2-finger tap Undo, 3-finger tap Redo, 2-finger pinch-zoom + pan)
  const touchTrackRef = useRef<{
    active: Map<number, TouchTrackEntry>;
    maxFingers: number;
    startTime: number;
    pinchStartDist: number;
    pinchStartMidX: number;
    pinchStartMidY: number;
    pinchInitZoom: number;
    pinchInitPanX: number;
    pinchInitPanY: number;
    didPinch: boolean;
  }>({
    active: new Map(),
    maxFingers: 0,
    startTime: 0,
    pinchStartDist: 0,
    pinchStartMidX: 0,
    pinchStartMidY: 0,
    pinchInitZoom: 1,
    pinchInitPanX: 0,
    pinchInitPanY: 0,
    didPinch: false,
  });

  // Loaded X-Ray & Lab template image elements
  const xRayImageRef = useRef<{ src: string; img: HTMLImageElement } | null>(
    null
  );
  const labImageRef = useRef<{ src: string; img: HTMLImageElement } | null>(
    null
  );

  const rafIdRef = useRef<number | null>(null);

  const ensureLayerCanvas = (layerId: PadLayerId): HTMLCanvasElement => {
    let c = layerCanvasesRef.current[layerId];
    if (!c) {
      c = window.document.createElement('canvas');
      layerCanvasesRef.current[layerId] = c;
    }
    return c;
  };

  const getContext2D = useCallback((canvas: HTMLCanvasElement): CanvasRenderingContext2D | null => {
    const isOpaque = layoutModeRef.current !== 'vellum';
    if (isOpaque) {
      return (
        canvas.getContext('2d', { alpha: false, desynchronized: true }) ??
        canvas.getContext('2d', { alpha: false }) ??
        canvas.getContext('2d')
      );
    }
    return canvas.getContext('2d', { alpha: true }) ?? canvas.getContext('2d');
  }, []);

  const compositeNow = useCallback(() => {
    rafIdRef.current = null;
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const { width: cssW, height: cssH } = sizeRef.current;
    if (cssW <= 0 || cssH <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = getContext2D(canvas);
    if (!ctx) return;

    const curDoc = docRef.current;
    const curLayout = layoutModeRef.current;
    const isOpaque = curLayout !== 'vellum';
    const xRay = xRayRef.current;
    const curLab = labTemplateRef.current;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (isOpaque) {
      ctx.fillStyle =
        curLab?.paperBgHexOverride ||
        PAD_PAPER_META[curDoc.paperTone]?.hex ||
        '#FAF9F5';
      ctx.fillRect(0, 0, targetW, targetH);
    } else {
      ctx.clearRect(0, 0, targetW, targetH);
    }

    ctx.scale(dpr, dpr);

    // Apply Pad 2.0 centered zoom & pan transform
    const curZoom = zoomRef.current;
    const curPanX = panXRef.current;
    const curPanY = panYRef.current;
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    ctx.translate(cx + curPanX, cy + curPanY);
    ctx.scale(curZoom, curZoom);
    ctx.translate(-cx, -cy);

    if (flipRef.current) {
      ctx.translate(cssW, 0);
      ctx.scale(-1, 1);
    }

    // Optional ruled/blueprint paper grid in Split/Stacked mode
    if (isOpaque && curDoc.paperGrid && curDoc.paperGrid !== 'off') {
      drawPaperGridToContext(ctx, curDoc.paperGrid, curDoc.paperTone, cssW, cssH);
    }

    // Optional Phase 22 / Atelier lab guide template
    if (curLab?.enabled) {
      const labOp = Math.min(0.65, Math.max(0.08, curLab.opacity ?? 0.28));
      if (
        curLab.imageDataUrl &&
        labImageRef.current?.src === curLab.imageDataUrl &&
        labImageRef.current.img.complete &&
        labImageRef.current.img.naturalWidth > 0
      ) {
        const img = labImageRef.current.img;
        ctx.save();
        ctx.globalAlpha = labOp;
        if (curLab.fillFullCanvas) {
          ctx.drawImage(img, 0, 0, cssW, cssH);
        } else {
          const fit = Math.min(cssW / img.naturalWidth, cssH / img.naturalHeight);
          const dw = img.naturalWidth * fit * 0.85;
          const dh = img.naturalHeight * fit * 0.85;
          ctx.drawImage(img, (cssW - dw) * 0.5, (cssH - dh) * 0.5, dw, dh);
        }
        ctx.restore();
      } else if (curLab.labMode) {
        ctx.save();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textBaseline = 'top';
        const padMargin = Math.max(18, Math.min(cssW, cssH) * 0.045);

        if (curLab.labMode === 'zone-ab-recall') {
          ctx.strokeStyle = 'rgba(46, 115, 184, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 5]);
          ctx.strokeRect(padMargin, padMargin, cssW - padMargin * 2, cssH - padMargin * 2);
          ctx.beginPath();
          ctx.moveTo(cx, padMargin);
          ctx.lineTo(cx, cssH - padMargin);
          ctx.moveTo(padMargin, cy);
          ctx.lineTo(cssW - padMargin, cy);
          ctx.stroke();
          ctx.fillStyle =
            curLab.zoneBPhase === 'blind'
              ? 'rgba(220, 38, 38, 0.55)'
              : 'rgba(46, 115, 184, 0.55)';
          ctx.fillText(
            curLab.zoneBPhase === 'blind'
              ? 'ZONE B · BLIND MEMORY RECALL (TRACE KEY ANCHORS)'
              : 'ZONE B · OBSERVE PLUMB, SHOULDER & PELVIS TILT',
            padMargin + 8,
            padMargin + 6
          );
        } else if (curLab.labMode === 'turnaround-grid') {
          const panels =
            curLab.turnaroundPanels && curLab.turnaroundPanels.length > 0
              ? curLab.turnaroundPanels
              : [
                  { id: 'p1', panelNumber: 1, label: '1. Front', viewSnap: 'front' as const, caption: 'Front' },
                  { id: 'p2', panelNumber: 2, label: '2. Side', viewSnap: 'right' as const, caption: 'Side' },
                  { id: 'p3', panelNumber: 3, label: '3. Back', viewSnap: 'back' as const, caption: 'Back' },
                  { id: 'p4', panelNumber: 4, label: '4. Top-Down', viewSnap: 'top' as const, caption: 'Top-Down' },
                ];
          const cols = panels.length > 4 ? 3 : 2;
          const rows = 2;
          const gap = 10;
          const topOffset = padMargin + 22;
          const cellW = (cssW - padMargin * 2 - gap * (cols - 1)) / cols;
          const cellH = (cssH - topOffset - padMargin - gap * (rows - 1)) / rows;
          panels.slice(0, 6).forEach((panel, idx) => {
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const x = padMargin + c * (cellW + gap);
            const y = topOffset + r * (cellH + gap);
            const isActivePanel = curLab.activeTurnaroundPanelId === panel.id;
            ctx.save();
            ctx.setLineDash(isActivePanel ? [] : [4, 4]);
            ctx.strokeStyle = isActivePanel
              ? 'rgba(37, 99, 235, 0.72)'
              : 'rgba(46, 115, 184, 0.28)';
            ctx.lineWidth = isActivePanel ? 2 : 1;
            ctx.strokeRect(x, y, cellW, cellH);
            if (isActivePanel) {
              ctx.fillStyle = 'rgba(37, 99, 235, 0.06)';
              ctx.fillRect(x, y, cellW, cellH);
            }
            ctx.beginPath();
            ctx.setLineDash([2, 4]);
            ctx.moveTo(x + cellW * 0.5, y + 18);
            ctx.lineTo(x + cellW * 0.5, y + cellH - 8);
            ctx.stroke();
            ctx.fillStyle = isActivePanel
              ? 'rgba(37, 99, 235, 0.85)'
              : 'rgba(71, 85, 105, 0.65)';
            ctx.fillText(panel.label.toUpperCase(), x + 7, y + 6);
            ctx.restore();
          });
        } else if (curLab.labMode === 'rubber-band-puzzle') {
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.36)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(padMargin, padMargin, cssW - padMargin * 2, cssH - padMargin * 2);
          const hints = curLab.rubberBandHints ?? [];
          if (hints.length > 0) {
            for (const h of hints) {
              const ax = h.x1 * cssW;
              const ay = h.y1 * cssH;
              const bx = h.x2 * cssW;
              const by = h.y2 * cssH;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(ax, ay, 5, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
              ctx.fill();
              ctx.beginPath();
              ctx.arc(bx, by, 5, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(217, 119, 6, 0.72)';
              ctx.fill();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(cx, cssH * 0.16);
            ctx.lineTo(cx, cssH * 0.84);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(194, 65, 12, 0.65)';
          ctx.fillText('RUBBER-BAND ORIGINS (O1..O3) -> INSERTION (INS)', padMargin + 8, padMargin + 6);
        } else if (curLab.labMode === 'forensic-fix-it') {
          ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(padMargin, padMargin + 16, cx - padMargin - 6, cssH - padMargin * 2 - 16);
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
          ctx.strokeRect(cx + 6, padMargin + 16, cx - padMargin - 6, cssH - padMargin * 2 - 16);
          ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
          ctx.fillText('1. BROKEN TRAP', padMargin + 8, padMargin + 4);
          ctx.fillStyle = 'rgba(5, 150, 105, 0.7)';
          ctx.fillText('2. LIVING MACHINE FIX', cx + 14, padMargin + 4);
        } else if (curLab.labMode === 'pin-gps-drop') {
          ctx.strokeStyle = 'rgba(220, 38, 38, 0.25)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, padMargin);
          ctx.lineTo(cx, cssH - padMargin);
          ctx.moveTo(cssW * 0.26, cssH * 0.26);
          ctx.lineTo(cssW * 0.74, cssH * 0.26);
          ctx.moveTo(cssW * 0.3, cssH * 0.56);
          ctx.lineTo(cssW * 0.7, cssH * 0.56);
          ctx.stroke();
          ctx.fillStyle = 'rgba(220, 38, 38, 0.62)';
          ctx.fillText('28-PIN BONY GPS DROP · TAP ANATOMICAL LANDMARKS', padMargin + 8, padMargin + 6);
        }
        ctx.restore();
      } else if (curLab.guideType && curLab.guideType !== 'custom') {
        ctx.save();
        ctx.strokeStyle = 'rgba(46, 115, 184, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        if (curLab.guideType === 'loomis-head') {
          const r = Math.min(cssW, cssH) * 0.16;
          ctx.beginPath();
          ctx.arc(cx, cy - r * 0.1, r, 0, Math.PI * 2);
          ctx.moveTo(cx - r, cy - r * 0.1);
          ctx.lineTo(cx + r, cy - r * 0.1);
          ctx.moveTo(cx, cy - r * 1.1);
          ctx.lineTo(cx, cy + r * 1.4);
          ctx.stroke();
        } else if (curLab.guideType === 'axis-cross') {
          ctx.beginPath();
          ctx.moveTo(cx, cssH * 0.12);
          ctx.lineTo(cx, cssH * 0.88);
          ctx.moveTo(cssW * 0.25, cy);
          ctx.lineTo(cssW * 0.75, cy);
          ctx.stroke();
        } else if (curLab.guideType === 'ribcage-pelvis') {
          ctx.strokeRect(cx - cssW * 0.08, cy - cssH * 0.2, cssW * 0.16, cssH * 0.18);
          ctx.strokeRect(cx - cssW * 0.075, cy + cssH * 0.04, cssW * 0.15, cssH * 0.12);
        } else if (curLab.guideType === 'proportion-grid') {
          for (let h = 1; h <= 7; h += 1) {
            const y = (cssH * h) / 8;
            ctx.beginPath();
            ctx.moveTo(cssW * 0.2, y);
            ctx.lineTo(cssW * 0.8, y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 1. Optional X-Ray 3D ghost beneath sketch strokes (Split/Stacked paper modes only; Vellum reveals live 3D directly)
    if (
      isOpaque &&
      xRay.active &&
      xRay.dataUrl &&
      xRayImageRef.current?.src === xRay.dataUrl &&
      xRayImageRef.current.img.complete &&
      xRayImageRef.current.img.naturalWidth > 0
    ) {
      const img = xRayImageRef.current.img;
      const fitScale = Math.min(cssW / img.naturalWidth, cssH / img.naturalHeight);
      const drawW = img.naturalWidth * fitScale * xRay.scale;
      const drawH = img.naturalHeight * fitScale * xRay.scale;
      const drawX = (cssW - drawW) * 0.5 + xRay.offsetX;
      const drawY = (cssH - drawH) * 0.5 + xRay.offsetY;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0.05, xRay.opacity));
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // 2. Cached layer canvases
    const lassoDrag = lassoDragRef.current;
    const sel = lassoSelectionRef.current;

    for (const layerId of PAD_LAYER_ORDER) {
      const layerCfg = curDoc.layers[layerId];
      if (!layerCfg?.visible || layerCfg.opacity <= 0) continue;

      const off = layerCanvasesRef.current[layerId];
      if (!off || off.width === 0 || off.height === 0) continue;

      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, layerCfg.opacity));
      if (
        lassoDrag.active &&
        sel &&
        sel.strokeIds.size > 0 &&
        layerId === activeLayerRef.current &&
        (lassoDrag.dx !== 0 || lassoDrag.dy !== 0)
      ) {
        // Live drag preview shifts active layer cleanly (strokes already filtered into offscreen vs live drag)
        ctx.drawImage(off, 0, 0, cssW, cssH);
      } else {
        ctx.drawImage(off, 0, 0, cssW, cssH);
      }
      ctx.restore();
    }

    // 3. In-progress stroke (rendered strictly on top layer during drag)
    const activeStroke = activeStrokeRef.current;
    if (activeStroke && curDoc.layers[activeStroke.layerId]?.visible) {
      if (activeStroke.tool === 'eraser') {
        // Preview eraser softly if offscreen hasn't rebuilt yet
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        const previewStroke: PadStroke = {
          ...activeStroke,
          tool: 'ink',
          color: isOpaque
            ? PAD_PAPER_META[curDoc.paperTone]?.hex ?? '#FAF9F5'
            : 'rgba(255,255,255,0.65)',
          opacity: 0.75,
        };
        drawStrokeToContext(ctx, previewStroke, cssW, cssH);
        ctx.restore();
      } else {
        drawStrokeToContext(ctx, activeStroke, cssW, cssH);
      }
    }

    // 4. Shifted strokes live preview during Lasso drag
    if (lassoDrag.active && sel && sel.strokeIds.size > 0) {
      for (const s of curDoc.strokes) {
        if (!sel.strokeIds.has(s.id)) continue;
        const shifted: PadStroke = {
          ...s,
          points: s.points.map((pt) => [
            pt[0] + lassoDrag.dx,
            pt[1] + lassoDrag.dy,
            pt[2],
            pt[3],
            pt[4],
          ]),
        };
        drawStrokeToContext(ctx, shifted, cssW, cssH);
      }
    }

    // 5. Lasso polygon & selection marquee
    if (lassoPolyRef.current.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      lassoPolyRef.current.forEach(([nx, ny], idx) => {
        const px = nx * cssW;
        const py = ny * cssH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    if (sel && sel.strokeIds.size > 0) {
      const dx = lassoDrag.active ? lassoDrag.dx : 0;
      const dy = lassoDrag.active ? lassoDrag.dy : 0;
      const x = (sel.bbox.minX + dx) * cssW - 6;
      const y = (sel.bbox.minY + dy) * cssH - 6;
      const w = (sel.bbox.maxX - sel.bbox.minX) * cssW + 12;
      const h = (sel.bbox.maxY - sel.bbox.minY) * cssH + 12;
      ctx.save();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // 6. Spatial Eye Comparison Axis Vectors (emerald dashed = 3D truth, amber solid = sketch read)
    const eyeOverlay = eyeVectorsRef.current;
    if (eyeOverlay.visible && eyeOverlay.vectors) {
      const vecs = eyeOverlay.vectors;
      const drawSegment = (
        seg: { x1: number; y1: number; x2: number; y2: number } | null,
        stroke: string,
        dashed: boolean
      ) => {
        if (!seg) return;
        const px1 = seg.x1 * cssW;
        const py1 = seg.y1 * cssH;
        const px2 = seg.x2 * cssW;
        const py2 = seg.y2 * cssH;
        ctx.save();
        ctx.strokeStyle = stroke;
        ctx.fillStyle = stroke;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.setLineDash(dashed ? [6, 4] : []);
        ctx.beginPath();
        ctx.moveTo(px1, py1);
        ctx.lineTo(px2, py2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(px1, py1, 3, 0, Math.PI * 2);
        ctx.arc(px2, py2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawSegment(vecs.targetShoulderLine, '#10B981', true);
      drawSegment(vecs.targetPelvisLine, '#10B981', true);
      drawSegment(vecs.targetTorsoLine, '#10B981', true);
      drawSegment(vecs.userShoulderLine, '#F59E0B', false);
      drawSegment(vecs.userPelvisLine, '#F59E0B', false);
      drawSegment(vecs.userTorsoLine, '#F59E0B', false);
    }

    ctx.restore();
  }, [getContext2D]);

  const scheduleComposite = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(compositeNow);
  }, [compositeNow]);

  const rebuildAllLayerCaches = useCallback(
    (excludeIds?: Set<string>) => {
      const { width: cssW, height: cssH } = sizeRef.current;
      if (cssW <= 0 || cssH <= 0) return;
      const baseDpr = Math.min(window.devicePixelRatio || 1, 2);
      const zoomBoost = Math.max(1, zoomRef.current);
      const maxDimCap = 2048 / Math.max(cssW, cssH);
      const effectiveDpr = Math.max(1, Math.min(2.6, Math.min(baseDpr * zoomBoost, maxDimCap)));
      const strokes = excludeIds
        ? docRef.current.strokes.filter((s) => !excludeIds.has(s.id))
        : docRef.current.strokes;
      for (const layerId of PAD_LAYER_ORDER) {
        const off = ensureLayerCanvas(layerId);
        renderLayerToCanvas(off, strokes, layerId, cssW, cssH, effectiveDpr);
      }
      scheduleComposite();
    },
    [scheduleComposite]
  );

  // Measure container size via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(64, Math.floor(rect.width));
      const h = Math.max(64, Math.floor(rect.height));
      if (w !== sizeRef.current.width || h !== sizeRef.current.height) {
        sizeRef.current = { width: w, height: h };
        setSize({ width: w, height: h });
        onCanvasSizeChange?.({ width: w, height: h });
        rebuildAllLayerCaches();
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onCanvasSizeChange, rebuildAllLayerCaches]);

  // Clear lasso selection if document changes externally or tool leaves lasso
  useEffect(() => {
    if (tool !== 'lasso' && lassoSelectionRef.current) {
      lassoSelectionRef.current = null;
      lassoPolyRef.current = [];
      preserveLassoIdsRef.current = null;
      setLassoSelection(null);
      rebuildAllLayerCaches();
    }
  }, [tool, rebuildAllLayerCaches]);

  useEffect(() => {
    const keepIds = preserveLassoIdsRef.current;
    preserveLassoIdsRef.current = null;
    if (tool === 'lasso' && keepIds && keepIds.size > 0) {
      const existingIds = new Set(
        doc.strokes
          .filter((s) => keepIds.has(s.id) && s.layerId === activeLayer)
          .map((s) => s.id)
      );
      const bbox = computeBBoxForStrokeIds(doc.strokes, existingIds);
      if (existingIds.size > 0 && bbox) {
        const nextSel: LassoSelection = { strokeIds: existingIds, bbox };
        lassoSelectionRef.current = nextSel;
        setLassoSelection(nextSel);
      } else {
        lassoSelectionRef.current = null;
        setLassoSelection(null);
      }
    } else {
      lassoSelectionRef.current = null;
      lassoPolyRef.current = [];
      setLassoSelection(null);
    }
    rebuildAllLayerCaches();
  }, [doc, activeLayer, tool, layoutMode, flipHorizontal, size.width, size.height, rebuildAllLayerCaches]);

  useEffect(() => {
    scheduleComposite();
  }, [zoom, panX, panY, scheduleComposite]);

  useEffect(() => {
    const curZoom = Math.max(1, zoom);
    const timer = window.setTimeout(() => {
      if (curZoom > 1.05) {
        rebuildAllLayerCaches();
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [zoom, rebuildAllLayerCaches]);

  // Escape key cancels active lasso selection
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && lassoSelectionRef.current) {
        lassoSelectionRef.current = null;
        lassoPolyRef.current = [];
        setLassoSelection(null);
        rebuildAllLayerCaches();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rebuildAllLayerCaches]);

  // Load labTemplate image cleanly when provided
  useEffect(() => {
    const src = labTemplate?.enabled ? labTemplate.imageDataUrl : null;
    if (!src) {
      labImageRef.current = null;
      scheduleComposite();
      return;
    }
    if (labImageRef.current?.src === src) {
      scheduleComposite();
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      labImageRef.current = { src, img };
      scheduleComposite();
    };
    img.src = src;
  }, [labTemplate, scheduleComposite]);

  // Load X-Ray ghost image cleanly when dataUrl changes
  useEffect(() => {
    if (!xRayConfig.active || !xRayConfig.dataUrl) {
      xRayImageRef.current = null;
      scheduleComposite();
      return;
    }
    if (xRayImageRef.current?.src === xRayConfig.dataUrl) {
      scheduleComposite();
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      xRayImageRef.current = { src: xRayConfig.dataUrl!, img };
      scheduleComposite();
    };
    img.src = xRayConfig.dataUrl;
  }, [
    xRayConfig.active,
    xRayConfig.dataUrl,
    xRayConfig.opacity,
    xRayConfig.offsetX,
    xRayConfig.offsetY,
    xRayConfig.scale,
    scheduleComposite,
  ]);

  useEffect(() => {
    scheduleComposite();
  }, [eyeVectors, showEyeVectors, scheduleComposite]);

  // Ctrl/Cmd + Wheel smooth Pad zoom (handles non-passive wheel listener)
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const onWheel = (ev: WheelEvent) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || sizeRef.current.width || 1;
      const h = rect.height || sizeRef.current.height || 1;
      const cursorX = ev.clientX - rect.left;
      const cursorY = ev.clientY - rect.top;
      const curZ = zoomRef.current;
      const curPX = panXRef.current;
      const curPY = panYRef.current;
      const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZ = clampPadZoom(curZ * factor);
      if (Math.abs(nextZ - curZ) < 1e-4) return;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rawPanX = cursorX - cx - (cursorX - curPX - cx) * (nextZ / curZ);
      const rawPanY = cursorY - cy - (cursorY - curPY - cy) * (nextZ / curZ);
      const clamped = clampPadPan(rawPanX, rawPanY, nextZ, w, h);
      onChangeZoomPanRef.current(
        nextZ,
        Math.abs(nextZ - 1) < 0.01 ? 0 : clamped.panX,
        Math.abs(nextZ - 1) < 0.01 ? 0 : clamped.panY
      );
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [layoutMode]);

  // Cancel any pending rAF/timers on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
      if (snapBannerTimerRef.current) clearTimeout(snapBannerTimerRef.current);
    };
  }, []);

  const clientToPoint = (
    clientX: number,
    clientY: number,
    pressure: number,
    tiltX: number,
    tiltY: number
  ): { point: PadStrokePoint; cssX: number; cssY: number } => {
    const canvas = displayCanvasRef.current;
    const rect = canvas?.getBoundingClientRect();
    const w = rect?.width || sizeRef.current.width || 1;
    const h = rect?.height || sizeRef.current.height || 1;
    const cssX = clientX - (rect?.left ?? 0);
    const cssY = clientY - (rect?.top ?? 0);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const ux = (cssX - panXRef.current - cx) / zoomRef.current + cx;
    const uy = (cssY - panYRef.current - cy) / zoomRef.current + cy;
    const rawNormX = clamp01(ux / w);
    const normX = flipRef.current ? 1 - rawNormX : rawNormX;
    const normY = clamp01(uy / h);
    const p =
      Number.isFinite(pressure) && pressure > 0 ? Math.min(1, pressure) : 0.5;
    const tx = flipRef.current ? -(tiltX || 0) : tiltX || 0;
    const ty = tiltY || 0;
    return {
      point: [
        Math.round(normX * 10000) / 10000,
        Math.round(normY * 10000) / 10000,
        Math.round(p * 1000) / 1000,
        Math.round(tx),
        Math.round(ty),
      ],
      cssX,
      cssY,
    };
  };

  const clearSnapTimer = () => {
    if (snapTimerRef.current) {
      clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  };

  const armSnapTimer = () => {
    clearSnapTimer();
    snapTimerRef.current = setTimeout(() => {
      const active = activeStrokeRef.current;
      if (!active || active.isStraightLine || active.points.length < 2) return;
      const first = active.points[0];
      const last = active.points[active.points.length - 1];
      const dxPx = (last[0] - first[0]) * sizeRef.current.width;
      const dyPx = (last[1] - first[1]) * sizeRef.current.height;
      if (Math.hypot(dxPx, dyPx) < 18) return;

      active.isStraightLine = true;
      active.points = [first, last];
      setSnapBanner(true);
      scheduleComposite();
    }, 320);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.stopPropagation();
    onCanvasInteractStartRef.current?.();

    // Phase 19 landmark pin placement hook (supports mouse, pen, and single-finger touch)
    if (
      landmarkPinMode.enabled &&
      landmarkPinMode.onPinPlaced &&
      event.isPrimary !== false &&
      (event.button === 0 ||
        event.pointerType === 'pen' ||
        event.pointerType === 'touch')
    ) {
      const { point } = clientToPoint(
        event.clientX,
        event.clientY,
        event.pressure,
        event.tiltX,
        event.tiltY
      );
      landmarkPinMode.onPinPlaced(point[0], point[1]);
      return;
    }

    // Multi-finger touch tracking (for 2-finger pinch/pan + 2-finger Undo / 3-finger Redo & blocking palm strokes)
    if (event.pointerType === 'touch') {
      const tracker = touchTrackRef.current;
      if (tracker.active.size === 0) {
        tracker.maxFingers = 0;
        tracker.startTime = performance.now();
        tracker.didPinch = false;
      }
      tracker.active.set(event.pointerId, {
        startX: event.clientX,
        startY: event.clientY,
        currX: event.clientX,
        currY: event.clientY,
        maxMove: 0,
      });
      tracker.maxFingers = Math.max(tracker.maxFingers, tracker.active.size);

      if (tracker.active.size === 2) {
        const pts = Array.from(tracker.active.values());
        const rect = displayCanvasRef.current?.getBoundingClientRect();
        const left = rect?.left ?? 0;
        const top = rect?.top ?? 0;
        tracker.pinchStartDist = Math.hypot(
          pts[1].currX - pts[0].currX,
          pts[1].currY - pts[0].currY
        );
        tracker.pinchStartMidX = (pts[0].currX + pts[1].currX) * 0.5 - left;
        tracker.pinchStartMidY = (pts[0].currY + pts[1].currY) * 0.5 - top;
        tracker.pinchInitZoom = zoomRef.current;
        tracker.pinchInitPanX = panXRef.current;
        tracker.pinchInitPanY = panYRef.current;
        tracker.didPinch = false;
      }

      if (stylusOnly) {
        return;
      }
      if (tracker.active.size > 1) {
        // Cancel any single-finger accidental stroke when second finger lands
        if (isDrawingRef.current) {
          isDrawingRef.current = false;
          activeStrokeRef.current = null;
          activePointerIdRef.current = null;
          clearSnapTimer();
          scheduleComposite();
        }
        return;
      }
    }

    if (event.pointerType === 'pen') {
      if (!stylusOnly) {
        onAutoEnableStylusOnly();
      }
    }

    if (event.button !== 0 && event.button !== 5 && event.pointerType !== 'pen') {
      return;
    }

    const { point, cssX, cssY } = clientToPoint(
      event.clientX,
      event.clientY,
      event.pressure,
      event.tiltX,
      event.tiltY
    );

    // X-Ray Ghost alignment nudge drag
    if (xRayConfig.active && xRayAlignMode) {
      xRayDragRef.current = {
        active: true,
        startX: event.clientX,
        startY: event.clientY,
        initOffsetX: xRayConfig.offsetX,
        initOffsetY: xRayConfig.offsetY,
      };
      activePointerIdRef.current = event.pointerId;
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {}
      return;
    }

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {}
    activePointerIdRef.current = event.pointerId;

    // Lasso workflow
    if (tool === 'lasso') {
      const sel = lassoSelectionRef.current;
      if (
        sel &&
        sel.strokeIds.size > 0 &&
        point[0] >= sel.bbox.minX - 0.025 &&
        point[0] <= sel.bbox.maxX + 0.025 &&
        point[1] >= sel.bbox.minY - 0.025 &&
        point[1] <= sel.bbox.maxY + 0.025
      ) {
        lassoDragRef.current = {
          active: true,
          startNormX: point[0],
          startNormY: point[1],
          dx: 0,
          dy: 0,
        };
        rebuildAllLayerCaches(sel.strokeIds);
        return;
      }
      lassoSelectionRef.current = null;
      setLassoSelection(null);
      lassoPolyRef.current = [[point[0], point[1]]];
      rebuildAllLayerCaches();
      return;
    }

    const barrelEraser =
      event.pointerType === 'pen' &&
      ((event.buttons & 32) !== 0 || event.button === 5);
    const effectiveTool: Exclude<PadToolId, 'lasso'> = barrelEraser
      ? 'eraser'
      : tool;

    isDrawingRef.current = true;
    activeStrokeRef.current = {
      id: makeStrokeId(),
      layerId: activeLayer,
      tool: effectiveTool,
      color,
      baseSize: brushSize,
      opacity,
      isStraightLine: false,
      points: [point],
    };
    snapAnchorCssRef.current = { x: cssX, y: cssY };
    latestCssRef.current = { x: cssX, y: cssY };
    if (effectiveTool === 'pencil' || effectiveTool === 'ink') {
      armSnapTimer();
    }
    scheduleComposite();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    event.stopPropagation();

    if (event.pointerType === 'touch') {
      const tracker = touchTrackRef.current;
      const entry = tracker.active.get(event.pointerId);
      if (entry) {
        entry.currX = event.clientX;
        entry.currY = event.clientY;
        const d = Math.hypot(
          event.clientX - entry.startX,
          event.clientY - entry.startY
        );
        if (d > entry.maxMove) entry.maxMove = d;
      }
      if (tracker.active.size === 2) {
        const pts = Array.from(tracker.active.values());
        const rect = displayCanvasRef.current?.getBoundingClientRect();
        const w = rect?.width || sizeRef.current.width || 1;
        const h = rect?.height || sizeRef.current.height || 1;
        const left = rect?.left ?? 0;
        const top = rect?.top ?? 0;
        const curDist = Math.hypot(
          pts[1].currX - pts[0].currX,
          pts[1].currY - pts[0].currY
        );
        const curMidX = (pts[0].currX + pts[1].currX) * 0.5 - left;
        const curMidY = (pts[0].currY + pts[1].currY) * 0.5 - top;
        const distDelta = Math.abs(curDist - tracker.pinchStartDist);
        const midDelta = Math.hypot(
          curMidX - tracker.pinchStartMidX,
          curMidY - tracker.pinchStartMidY
        );
        if (tracker.didPinch || distDelta > 10 || midDelta > 10) {
          tracker.didPinch = true;
          const baseDist = Math.max(18, tracker.pinchStartDist);
          const nextZ = clampPadZoom(
            tracker.pinchInitZoom * (curDist / baseDist)
          );
          const cx = w * 0.5;
          const cy = h * 0.5;
          const ratio = nextZ / Math.max(0.5, tracker.pinchInitZoom);
          const rawPanX =
            curMidX -
            cx -
            (tracker.pinchStartMidX - tracker.pinchInitPanX - cx) * ratio;
          const rawPanY =
            curMidY -
            cy -
            (tracker.pinchStartMidY - tracker.pinchInitPanY - cy) * ratio;
          const clamped = clampPadPan(rawPanX, rawPanY, nextZ, w, h);
          onChangeZoomPanRef.current(
            nextZ,
            Math.abs(nextZ - 1) < 0.01 && Math.abs(clamped.panX) < 4
              ? 0
              : clamped.panX,
            Math.abs(nextZ - 1) < 0.01 && Math.abs(clamped.panY) < 4
              ? 0
              : clamped.panY
          );
        }
        return;
      }
    }

    if (xRayDragRef.current.active && activePointerIdRef.current === event.pointerId) {
      const dx = event.clientX - xRayDragRef.current.startX;
      const dy = event.clientY - xRayDragRef.current.startY;
      const dirX = flipRef.current ? -dx : dx;
      onUpdateXRayOffset(
        Math.round(xRayDragRef.current.initOffsetX + dirX),
        Math.round(xRayDragRef.current.initOffsetY + dy)
      );
      return;
    }

    if (activePointerIdRef.current !== event.pointerId) return;

    if (tool === 'lasso') {
      const { point } = clientToPoint(
        event.clientX,
        event.clientY,
        event.pressure,
        event.tiltX,
        event.tiltY
      );
      if (lassoDragRef.current.active) {
        lassoDragRef.current.dx = point[0] - lassoDragRef.current.startNormX;
        lassoDragRef.current.dy = point[1] - lassoDragRef.current.startNormY;
        scheduleComposite();
        return;
      }
      if (lassoPolyRef.current.length > 0) {
        const prev = lassoPolyRef.current[lassoPolyRef.current.length - 1];
        if (Math.hypot(point[0] - prev[0], point[1] - prev[1]) > 0.004) {
          lassoPolyRef.current.push([point[0], point[1]]);
          scheduleComposite();
        }
      }
      return;
    }

    const active = activeStrokeRef.current;
    if (!isDrawingRef.current || !active) return;

    const nativeEvt = event.nativeEvent;
    const coalesced =
      typeof nativeEvt.getCoalescedEvents === 'function'
        ? nativeEvt.getCoalescedEvents()
        : null;
    const eventsToProcess =
      coalesced && coalesced.length > 0 ? coalesced : [nativeEvt];

    for (const ev of eventsToProcess) {
      const { point, cssX, cssY } = clientToPoint(
        ev.clientX,
        ev.clientY,
        ev.pressure,
        ev.tiltX,
        ev.tiltY
      );
      latestCssRef.current = { x: cssX, y: cssY };

      if (active.isStraightLine) {
        active.points = [active.points[0], point];
      } else {
        active.points.push(point);
        if (
          Math.hypot(
            cssX - snapAnchorCssRef.current.x,
            cssY - snapAnchorCssRef.current.y
          ) >= 4
        ) {
          snapAnchorCssRef.current = { x: cssX, y: cssY };
          if (active.tool === 'pencil' || active.tool === 'ink') {
            armSnapTimer();
          }
        }
      }
    }

    scheduleComposite();
  };

  const finishStrokeOrGesture = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    canceled: boolean
  ) => {
    event.stopPropagation();

    if (event.pointerType === 'touch') {
      const tracker = touchTrackRef.current;
      const entry = tracker.active.get(event.pointerId);
      if (entry) {
        const d = Math.hypot(
          event.clientX - entry.startX,
          event.clientY - entry.startY
        );
        if (d > entry.maxMove) entry.maxMove = d;
      }
      tracker.active.delete(event.pointerId);
      if (tracker.active.size === 0 && !canceled) {
        const elapsed = performance.now() - tracker.startTime;
        if (!tracker.didPinch) {
          if (tracker.maxFingers === 2 && elapsed < 260) {
            onUndo();
          } else if (tracker.maxFingers === 3 && elapsed < 300) {
            onRedo();
          }
        }
        tracker.maxFingers = 0;
        tracker.didPinch = false;
      }
    }

    if (xRayDragRef.current.active && activePointerIdRef.current === event.pointerId) {
      xRayDragRef.current.active = false;
      activePointerIdRef.current = null;
      return;
    }

    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {}

    if (tool === 'lasso') {
      const drag = lassoDragRef.current;
      const sel = lassoSelectionRef.current;
      if (drag.active && sel) {
        const { dx, dy } = drag;
        drag.active = false;
        drag.dx = 0;
        drag.dy = 0;
        if (!canceled && (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002)) {
          preserveLassoIdsRef.current = new Set(sel.strokeIds);
          onTransformLassoStrokes({
            type: 'move',
            strokeIds: Array.from(sel.strokeIds),
            dx,
            dy,
          });
        } else {
          rebuildAllLayerCaches();
        }
        return;
      }

      const poly = lassoPolyRef.current;
      lassoPolyRef.current = [];

      let polyMinX = Infinity;
      let polyMinY = Infinity;
      let polyMaxX = -Infinity;
      let polyMaxY = -Infinity;
      for (const [px, py] of poly) {
        if (px < polyMinX) polyMinX = px;
        if (py < polyMinY) polyMinY = py;
        if (px > polyMaxX) polyMaxX = px;
        if (py > polyMaxY) polyMaxY = py;
      }
      const polySpanPx =
        poly.length >= 2
          ? Math.hypot(
              (polyMaxX - polyMinX) * sizeRef.current.width,
              (polyMaxY - polyMinY) * sizeRef.current.height
            )
          : 0;

      if (!canceled && poly.length >= 3 && polySpanPx >= 16) {
        const matchedIds = new Set<string>();
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const s of docRef.current.strokes) {
          if (s.layerId !== activeLayerRef.current || s.tool === 'eraser') {
            continue;
          }
          if (s.points.length === 0) continue;
          let insideCount = 0;
          let sumX = 0;
          let sumY = 0;
          for (const pt of s.points) {
            sumX += pt[0];
            sumY += pt[1];
            if (pointInPolygon(pt[0], pt[1], poly)) {
              insideCount += 1;
            }
          }
          const cx = sumX / s.points.length;
          const cy = sumY / s.points.length;
          if (
            pointInPolygon(cx, cy, poly) ||
            insideCount / s.points.length >= 0.4
          ) {
            matchedIds.add(s.id);
            for (const pt of s.points) {
              if (pt[0] < minX) minX = pt[0];
              if (pt[1] < minY) minY = pt[1];
              if (pt[0] > maxX) maxX = pt[0];
              if (pt[1] > maxY) maxY = pt[1];
            }
          }
        }

        if (matchedIds.size > 0) {
          const nextSel: LassoSelection = {
            strokeIds: matchedIds,
            bbox: { minX, minY, maxX, maxY },
          };
          lassoSelectionRef.current = nextSel;
          setLassoSelection(nextSel);
        } else {
          lassoSelectionRef.current = null;
          setLassoSelection(null);
          onToastRef.current('No strokes on active layer inside lasso', 'error');
        }
      } else {
        lassoSelectionRef.current = null;
        setLassoSelection(null);
      }
      scheduleComposite();
      return;
    }

    clearSnapTimer();
    const active = activeStrokeRef.current;
    isDrawingRef.current = false;
    activeStrokeRef.current = null;

    if (snapBanner) {
      if (snapBannerTimerRef.current) clearTimeout(snapBannerTimerRef.current);
      snapBannerTimerRef.current = setTimeout(() => setSnapBanner(false), 900);
    }

    if (!canceled && active && active.points.length > 0) {
      if (active.points.length === 1) {
        const p = active.points[0];
        active.points.push([
          clamp01(p[0] + 0.0005),
          clamp01(p[1] + 0.0005),
          p[2],
          p[3],
          p[4],
        ]);
      }
      onCommitStroke(active);
    } else {
      scheduleComposite();
    }
  };

  const isOpaque = layoutMode !== 'vellum';

  const applyLassoAction = (action: 'scale-down' | 'scale-up' | 'flip-h' | 'duplicate' | 'delete' | 'done') => {
    const sel = lassoSelection;
    if (!sel || sel.strokeIds.size === 0) return;
    const ids = Array.from(sel.strokeIds);
    const cx = (sel.bbox.minX + sel.bbox.maxX) * 0.5;
    const cy = (sel.bbox.minY + sel.bbox.maxY) * 0.5;

    if (action === 'done') {
      lassoSelectionRef.current = null;
      lassoPolyRef.current = [];
      setLassoSelection(null);
      rebuildAllLayerCaches();
      return;
    }

    if (action === 'delete') {
      lassoSelectionRef.current = null;
      setLassoSelection(null);
      preserveLassoIdsRef.current = null;
      onTransformLassoStrokes({ type: 'delete', strokeIds: ids });
      return;
    }

    if (action === 'duplicate') {
      const idMap: Record<string, string> = {};
      for (const id of ids) {
        idMap[id] = makeStrokeId();
      }
      preserveLassoIdsRef.current = new Set(Object.values(idMap));
      onTransformLassoStrokes({
        type: 'duplicate',
        strokeIds: ids,
        dx: 0.03,
        dy: 0.03,
        idMap,
      });
      return;
    }

    preserveLassoIdsRef.current = new Set(ids);
    if (action === 'scale-down') {
      onTransformLassoStrokes({ type: 'scale', strokeIds: ids, factor: 0.88, cx, cy });
    } else if (action === 'scale-up') {
      onTransformLassoStrokes({ type: 'scale', strokeIds: ids, factor: 1.14, cx, cy });
    } else if (action === 'flip-h') {
      onTransformLassoStrokes({ type: 'flipH', strokeIds: ids, cx });
    }
  };

  let lassoPillLeft = 0;
  let lassoPillTop = 0;
  if (lassoSelection && lassoSelection.strokeIds.size > 0) {
    const midNormX = (lassoSelection.bbox.minX + lassoSelection.bbox.maxX) * 0.5;
    const effMidX = flipHorizontal ? 1 - midNormX : midNormX;
    const rawCx = (effMidX * size.width - size.width * 0.5) * zoom + size.width * 0.5 + panX;
    const rawTopY =
      (lassoSelection.bbox.minY * size.height - size.height * 0.5) * zoom +
      size.height * 0.5 +
      panY;
    const rawBotY =
      (lassoSelection.bbox.maxY * size.height - size.height * 0.5) * zoom +
      size.height * 0.5 +
      panY;
    const halfPillW = Math.min(Math.max(120, size.width * 0.5 - 6), 146);
    lassoPillLeft = Math.round(
      Math.max(halfPillW, Math.min(size.width - halfPillW, rawCx))
    );
    const hitsLayerPill = rawTopY < 86 && lassoPillLeft - halfPillW < 185;
    if (rawTopY > 54 && !hitsLayerPill) {
      lassoPillTop = Math.round(Math.max(10, rawTopY - 40));
    } else if (rawBotY + 52 <= size.height) {
      lassoPillTop = Math.round(
        Math.min(size.height - 46, Math.max(48, rawBotY + 12))
      );
    } else {
      lassoPillTop = Math.round(Math.max(48, rawTopY - 40));
    }
  }

  return (
    <div
      ref={containerRef}
      data-testid="pad-canvas-container"
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        backgroundColor: isOpaque
          ? PAD_PAPER_META[doc.paperTone]?.hex ?? '#FAF9F5'
          : 'transparent',
      }}
    >
      <canvas
        key={isOpaque ? 'opaque' : 'vellum'}
        ref={displayCanvasRef}
        data-testid="pad-drawing-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishStrokeOrGesture(e, false)}
        onPointerCancel={(e) => finishStrokeOrGesture(e, true)}
        style={{ touchAction: 'none' }}
        className={`block h-full w-full ${
          landmarkPinMode.enabled
            ? 'cursor-crosshair'
            : xRayConfig.active && xRayAlignMode
              ? 'cursor-move'
              : tool === 'lasso'
                ? lassoSelection
                  ? 'cursor-grab'
                  : 'cursor-crosshair'
                : 'cursor-crosshair'
        }`}
      />
      {blindCurtain && (
        <div
          data-testid="pad-blind-curtain-badge"
          className="pointer-events-none absolute top-2.5 right-2.5 z-20 rounded-full border border-amber-400/40 bg-zinc-900/80 px-2.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-300 backdrop-blur-md"
        >
          Blind Contour Curtain
        </div>
      )}
      {lassoSelection && lassoSelection.strokeIds.size > 0 && tool === 'lasso' && (
        <div
          role="toolbar"
          aria-label="Lasso selection actions"
          data-testid="pad-lasso-action-pill"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            left: lassoPillLeft,
            top: lassoPillTop,
            transform: 'translateX(-50%)',
          }}
          className="absolute z-30 flex max-w-[calc(100%-12px)] items-center gap-0.5 rounded-full border border-emerald-400/35 bg-zinc-950/90 px-1.5 py-1 text-[10px] font-semibold text-zinc-100 shadow-xl backdrop-blur-md select-none"
        >
          <button
            type="button"
            data-testid="lasso-action-scale-down"
            title="Scale selection smaller"
            onClick={() => applyLassoAction('scale-down')}
            className="rounded-full px-1.5 py-0.5 hover:bg-white/15 whitespace-nowrap"
          >
            Scale −
          </button>
          <button
            type="button"
            data-testid="lasso-action-scale-up"
            title="Scale selection larger"
            onClick={() => applyLassoAction('scale-up')}
            className="rounded-full px-1.5 py-0.5 hover:bg-white/15 whitespace-nowrap"
          >
            Scale +
          </button>
          <button
            type="button"
            data-testid="lasso-action-flip-h"
            title="Flip selection horizontally"
            onClick={() => applyLassoAction('flip-h')}
            className="rounded-full px-1.5 py-0.5 hover:bg-white/15 whitespace-nowrap"
          >
            Flip H
          </button>
          <button
            type="button"
            data-testid="lasso-action-duplicate"
            title="Duplicate selected strokes"
            onClick={() => applyLassoAction('duplicate')}
            className="rounded-full px-1.5 py-0.5 hover:bg-white/15 whitespace-nowrap"
          >
            Dup
          </button>
          <button
            type="button"
            data-testid="lasso-action-delete"
            title="Delete selected strokes"
            onClick={() => applyLassoAction('delete')}
            className="rounded-full px-1.5 py-0.5 text-rose-300 hover:bg-rose-500/25 whitespace-nowrap"
          >
            Del
          </button>
          <button
            type="button"
            data-testid="lasso-action-done"
            title="Finish selection"
            onClick={() => applyLassoAction('done')}
            className="rounded-full bg-emerald-500 px-2 py-0.5 text-zinc-950 hover:bg-emerald-400 whitespace-nowrap"
          >
            Done
          </button>
        </div>
      )}
      {snapBanner && (
        <div
          data-testid="pad-straight-snap-badge"
          className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-950 shadow-sm"
        >
          Straight Line Snapped
        </div>
      )}
    </div>
  );
}
