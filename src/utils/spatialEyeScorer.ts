import {
  PAD_LAYER_ORDER,
  type PadLayerId,
  type PadStroke,
  type PadXRayConfig,
  type SpatialEyeAxisVectors,
  type SpatialEyeLineSegment,
  type SpatialEyeScoreResult,
  type SpatialEyeStats,
} from '@/types/pad';
import type { ProjectedSpatialEyeMetrics } from '@/types/anatomy';
import { renderLayerToCanvas } from '@/utils/padRenderer';

export const EYE_STATS_STORAGE_KEY = 'mortal-mesh:eye-stats:v1';

const GRID_SIZE = 256;

export interface EvaluateSpatialEyeInput {
  strokes: PadStroke[];
  layerVisibility: Record<PadLayerId, { visible: boolean; opacity: number }>;
  ghostImageDataUrl: string | null;
  targetMetrics: ProjectedSpatialEyeMetrics | null;
  padWidth: number;
  padHeight: number;
  xRayConfig: Pick<PadXRayConfig, 'offsetX' | 'offsetY' | 'scale'>;
  isVellum?: boolean;
  padRect?: { left: number; top: number; width: number; height: number } | null;
}

interface BBox2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function loadSpatialEyeStats(): SpatialEyeStats | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(EYE_STATS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SpatialEyeStats>;
    if (typeof parsed.bestScore !== 'number') return null;
    return {
      bestScore: Math.max(0, Math.min(100, Math.round(parsed.bestScore))),
      attempts: Math.max(0, Math.round(parsed.attempts ?? 1)),
      lastScore: Math.max(0, Math.min(100, Math.round(parsed.lastScore ?? parsed.bestScore))),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function recordSpatialEyeBestScore(score: number): SpatialEyeStats {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const prev = loadSpatialEyeStats();
  const next: SpatialEyeStats = {
    bestScore: prev ? Math.max(prev.bestScore, clamped) : clamped,
    attempts: (prev?.attempts ?? 0) + 1,
    lastScore: clamped,
    updatedAt: Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(EYE_STATS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function dilateBinaryMask(
  src: Uint8Array,
  size: number,
  radius: number
): Uint8Array {
  if (radius <= 0) return src;
  // Separable 1D horizontal + vertical box dilation for fast crisp tolerance halo
  const horiz = new Uint8Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    for (let x = 0; x < size; x += 1) {
      let hit = 0;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(size - 1, x + radius);
      for (let kx = x0; kx <= x1; kx += 1) {
        if (src[row + kx]) {
          hit = 1;
          break;
        }
      }
      horiz[row + x] = hit;
    }
  }
  const out = new Uint8Array(size * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(size - 1, y + radius);
    for (let x = 0; x < size; x += 1) {
      let hit = 0;
      for (let ky = y0; ky <= y1; ky += 1) {
        if (horiz[ky * size + x]) {
          hit = 1;
          break;
        }
      }
      out[row + x] = hit;
    }
  }
  return out;
}

function mapViewportNormToPadNorm(
  pt: [number, number] | null,
  viewportW: number,
  viewportH: number,
  padW: number,
  padH: number,
  xRay: Pick<PadXRayConfig, 'offsetX' | 'offsetY' | 'scale'>,
  isVellum: boolean,
  padRect?: { left: number; top: number; width: number; height: number } | null
): [number, number] | null {
  if (!pt) return null;
  if (isVellum && padRect && padRect.width > 0 && padRect.height > 0 && viewportW > 0 && viewportH > 0) {
    const px = pt[0] * viewportW;
    const py = pt[1] * viewportH;
    return [
      (px - padRect.left) / padRect.width,
      (py - padRect.top) / padRect.height,
    ];
  }
  const safeNatW = viewportW > 0 ? viewportW : padW;
  const safeNatH = viewportH > 0 ? viewportH : padH;
  const fitScale = Math.min(padW / safeNatW, padH / safeNatH);
  const drawW = safeNatW * fitScale * xRay.scale;
  const drawH = safeNatH * fitScale * xRay.scale;
  const drawX = (padW - drawW) * 0.5 + xRay.offsetX;
  const drawY = (padH - drawH) * 0.5 + xRay.offsetY;
  return [
    (drawX + pt[0] * drawW) / padW,
    (drawY + pt[1] * drawH) / padH,
  ];
}

function mapBBoxViewportToPad(
  bbox: BBox2D | null,
  viewportW: number,
  viewportH: number,
  padW: number,
  padH: number,
  xRay: Pick<PadXRayConfig, 'offsetX' | 'offsetY' | 'scale'>,
  isVellum: boolean,
  padRect?: { left: number; top: number; width: number; height: number } | null
): BBox2D | null {
  if (!bbox) return null;
  const tl = mapViewportNormToPadNorm(
    [bbox.minX, bbox.minY],
    viewportW,
    viewportH,
    padW,
    padH,
    xRay,
    isVellum,
    padRect
  );
  const br = mapViewportNormToPadNorm(
    [bbox.maxX, bbox.maxY],
    viewportW,
    viewportH,
    padW,
    padH,
    xRay,
    isVellum,
    padRect
  );
  if (!tl || !br) return null;
  return {
    minX: Math.min(tl[0], br[0]),
    minY: Math.min(tl[1], br[1]),
    maxX: Math.max(tl[0], br[0]),
    maxY: Math.max(tl[1], br[1]),
  };
}

function extractMaskBBox(mask: Uint8Array, size: number): BBox2D | null {
  let minX = size;
  let minY = size;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < size; y += 1) {
    const row = y * size;
    for (let x = 0; x < size; x += 1) {
      if (mask[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return {
    minX: minX / size,
    minY: minY / size,
    maxX: (maxX + 1) / size,
    maxY: (maxY + 1) / size,
  };
}

function lineAngleHorizontalDeg(seg: SpatialEyeLineSegment): number {
  let dx = seg.x2 - seg.x1;
  let dy = seg.y2 - seg.y1;
  if (dx < 0) {
    dx = -dx;
    dy = -dy;
  }
  return (Math.atan2(dy, Math.max(1e-5, dx)) * 180) / Math.PI;
}

function lineAngleVerticalDeg(seg: SpatialEyeLineSegment): number {
  let dx = seg.x2 - seg.x1;
  let dy = seg.y2 - seg.y1;
  if (dy < 0) {
    dx = -dx;
    dy = -dy;
  }
  return (Math.atan2(dx, Math.max(1e-5, dy)) * 180) / Math.PI;
}

function angularErrorDeg(a: number, b: number): number {
  let diff = ((a - b + 180) % 360 + 360) % 360 - 180;
  if (diff > 90) diff -= 180;
  if (diff < -90) diff += 180;
  return Math.abs(diff);
}

function resampleStrokePoints(strokes: PadStroke[]): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (const s of strokes) {
    if (s.tool === 'eraser' || s.points.length === 0) continue;
    if (s.isStraightLine && s.points.length >= 2) {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      for (let i = 0; i <= 14; i += 1) {
        const t = i / 14;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      continue;
    }
    for (let i = 0; i < s.points.length; i += 1) {
      pts.push([s.points[i][0], s.points[i][1]]);
    }
  }
  return pts;
}

function fitHorizontalBandAxis(
  points: Array<[number, number]>,
  strokes: PadStroke[],
  yMin: number,
  yMax: number,
  xMin: number,
  xMax: number
): SpatialEyeLineSegment | null {
  // Prefer an explicit nearly-horizontal straight-line construction stroke in the band
  const bandW = Math.max(0.03, xMax - xMin);
  let bestStraight: { stroke: PadStroke; score: number } | null = null;
  for (const s of strokes) {
    if (s.tool === 'eraser' || !s.isStraightLine || s.points.length < 2) continue;
    const p0 = s.points[0];
    const p1 = s.points[s.points.length - 1];
    const midY = (p0[1] + p1[1]) * 0.5;
    const midX = (p0[0] + p1[0]) * 0.5;
    if (midY < yMin || midY > yMax || midX < xMin - 0.1 || midX > xMax + 0.1) {
      continue;
    }
    const dx = Math.abs(p1[0] - p0[0]);
    const dy = Math.abs(p1[1] - p0[1]);
    if (dx > dy * 1.15 && dx > bandW * 0.28) {
      const score = dx;
      if (!bestStraight || score > bestStraight.score) {
        bestStraight = { stroke: s, score };
      }
    }
  }
  if (bestStraight) {
    const a = bestStraight.stroke.points[0];
    const b = bestStraight.stroke.points[bestStraight.stroke.points.length - 1];
    return a[0] <= b[0]
      ? { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }
      : { x1: b[0], y1: b[1], x2: a[0], y2: a[1] };
  }

  const bandPts = points.filter(
    ([x, y]) => y >= yMin && y <= yMax && x >= xMin && x <= xMax
  );
  if (bandPts.length < 4) return null;

  let sx = 0;
  let sy = 0;
  let minPx = 1;
  let maxPx = 0;
  for (const [x, y] of bandPts) {
    sx += x;
    sy += y;
    if (x < minPx) minPx = x;
    if (x > maxPx) maxPx = x;
  }
  const spanX = maxPx - minPx;
  if (spanX < 0.025) return null;

  const mx = sx / bandPts.length;
  const my = sy / bandPts.length;
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of bandPts) {
    const dx = x - mx;
    sxx += dx * dx;
    sxy += dx * (y - my);
  }
  const slope = sxx > 1e-7 ? Math.max(-1.2, Math.min(1.2, sxy / sxx)) : 0;
  const y1 = clamp01(my + slope * (minPx - mx));
  const y2 = clamp01(my + slope * (maxPx - mx));
  return { x1: minPx, y1, x2: maxPx, y2 };
}

function fitVerticalTorsoAxis(
  points: Array<[number, number]>,
  strokes: PadStroke[],
  yMin: number,
  yMax: number,
  xMin: number,
  xMax: number
): SpatialEyeLineSegment | null {
  const bandH = Math.max(0.05, yMax - yMin);
  let bestStraight: { stroke: PadStroke; score: number } | null = null;
  for (const s of strokes) {
    if (s.tool === 'eraser' || !s.isStraightLine || s.points.length < 2) continue;
    const p0 = s.points[0];
    const p1 = s.points[s.points.length - 1];
    const midY = (p0[1] + p1[1]) * 0.5;
    const midX = (p0[0] + p1[0]) * 0.5;
    if (midY < yMin || midY > yMax || midX < xMin || midX > xMax) continue;
    const dx = Math.abs(p1[0] - p0[0]);
    const dy = Math.abs(p1[1] - p0[1]);
    if (dy > dx * 1.15 && dy > bandH * 0.35) {
      if (!bestStraight || dy > bestStraight.score) {
        bestStraight = { stroke: s, score: dy };
      }
    }
  }
  if (bestStraight) {
    const a = bestStraight.stroke.points[0];
    const b = bestStraight.stroke.points[bestStraight.stroke.points.length - 1];
    return a[1] <= b[1]
      ? { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }
      : { x1: b[0], y1: b[1], x2: a[0], y2: a[1] };
  }

  const bandPts = points.filter(
    ([x, y]) => y >= yMin && y <= yMax && x >= xMin && x <= xMax
  );
  if (bandPts.length < 4) return null;

  let sx = 0;
  let sy = 0;
  let minPy = 1;
  let maxPy = 0;
  for (const [x, y] of bandPts) {
    sx += x;
    sy += y;
    if (y < minPy) minPy = y;
    if (y > maxPy) maxPy = y;
  }
  if (maxPy - minPy < 0.03) return null;

  const mx = sx / bandPts.length;
  const my = sy / bandPts.length;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of bandPts) {
    const dy = y - my;
    syy += dy * dy;
    sxy += dy * (x - mx);
  }
  const slopeXPerY = syy > 1e-7 ? Math.max(-1.2, Math.min(1.2, sxy / syy)) : 0;
  return {
    x1: clamp01(mx + slopeXPerY * (minPy - my)),
    y1: minPy,
    x2: clamp01(mx + slopeXPerY * (maxPy - my)),
    y2: maxPy,
  };
}

function gradeFromScore(score: number): string {
  if (score >= 90) return 'S · Master Eye';
  if (score >= 80) return 'A · Acute';
  if (score >= 70) return 'B · Solid';
  if (score >= 55) return 'C · Developing';
  return 'D · Re-sight Axes';
}

export async function evaluateSpatialEye(
  input: EvaluateSpatialEyeInput
): Promise<SpatialEyeScoreResult> {
  const {
    strokes,
    layerVisibility,
    ghostImageDataUrl,
    targetMetrics,
    padWidth,
    padHeight,
    xRayConfig,
    isVellum = false,
    padRect = null,
  } = input;

  const safeW = Math.max(1, padWidth);
  const safeH = Math.max(1, padHeight);

  // 1. Rasterize user's visible strokes onto 256x256 binary mask
  const userCanvas = window.document.createElement('canvas');
  userCanvas.width = GRID_SIZE;
  userCanvas.height = GRID_SIZE;
  const userCtx = userCanvas.getContext('2d');
  const layerOff = window.document.createElement('canvas');
  const visibleStrokes = strokes.filter((s) => {
    const cfg = layerVisibility[s.layerId];
    return cfg?.visible && cfg.opacity > 0;
  });

  if (userCtx) {
    for (const layerId of PAD_LAYER_ORDER) {
      const cfg = layerVisibility[layerId];
      if (!cfg?.visible || cfg.opacity <= 0) continue;
      renderLayerToCanvas(layerOff, visibleStrokes, layerId, GRID_SIZE, GRID_SIZE, 1);
      userCtx.drawImage(layerOff, 0, 0, GRID_SIZE, GRID_SIZE);
    }
  }

  const userPixels = userCtx?.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
  const userRawMask = new Uint8Array(GRID_SIZE * GRID_SIZE);
  let userPixelCount = 0;
  if (userPixels) {
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
      if (userPixels[i * 4 + 3] > 16) {
        userRawMask[i] = 1;
        userPixelCount += 1;
      }
    }
  }

  const mapPt = (pt: [number, number] | null) =>
    mapViewportNormToPadNorm(
      pt,
      targetMetrics?.viewportWidth ?? 0,
      targetMetrics?.viewportHeight ?? 0,
      safeW,
      safeH,
      xRayConfig,
      isVellum,
      padRect
    );

  const mappedTargetBBox = mapBBoxViewportToPad(
    targetMetrics?.bbox ?? null,
    targetMetrics?.viewportWidth ?? 0,
    targetMetrics?.viewportHeight ?? 0,
    safeW,
    safeH,
    xRayConfig,
    isVellum,
    padRect
  );

  // 2. Rasterize target 3D ghost image onto 256x256 mask
  const ghostImg = ghostImageDataUrl ? await loadImage(ghostImageDataUrl) : null;
  const ghostMask = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const ghostEdgeMask = new Uint8Array(GRID_SIZE * GRID_SIZE);

  if (ghostImg && ghostImg.naturalWidth > 0 && ghostImg.naturalHeight > 0) {
    const ghostCanvas = window.document.createElement('canvas');
    ghostCanvas.width = GRID_SIZE;
    ghostCanvas.height = GRID_SIZE;
    const gCtx = ghostCanvas.getContext('2d');
    if (gCtx) {
      gCtx.clearRect(0, 0, GRID_SIZE, GRID_SIZE);
      if (isVellum && padRect && padRect.width > 0 && padRect.height > 0 && (targetMetrics?.viewportWidth ?? 0) > 0) {
        const vw = targetMetrics!.viewportWidth;
        const vh = targetMetrics!.viewportHeight;
        const gx = ((0 - padRect.left) / padRect.width) * GRID_SIZE;
        const gy = ((0 - padRect.top) / padRect.height) * GRID_SIZE;
        const gw = (vw / padRect.width) * GRID_SIZE;
        const gh = (vh / padRect.height) * GRID_SIZE;
        gCtx.drawImage(ghostImg, gx, gy, gw, gh);
      } else {
        const fitScale = Math.min(safeW / ghostImg.naturalWidth, safeH / ghostImg.naturalHeight);
        const drawW = ((ghostImg.naturalWidth * fitScale * xRayConfig.scale) / safeW) * GRID_SIZE;
        const drawH = ((ghostImg.naturalHeight * fitScale * xRayConfig.scale) / safeH) * GRID_SIZE;
        const drawX = (((safeW - ghostImg.naturalWidth * fitScale * xRayConfig.scale) * 0.5 + xRayConfig.offsetX) / safeW) * GRID_SIZE;
        const drawY = (((safeH - ghostImg.naturalHeight * fitScale * xRayConfig.scale) * 0.5 + xRayConfig.offsetY) / safeH) * GRID_SIZE;
        gCtx.drawImage(ghostImg, drawX, drawY, drawW, drawH);
      }

      const gp = gCtx.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
      // Estimate backdrop RGB from corners (handles both opaque studio room & transparent snaps)
      const cornerCoords = [
        (3 * GRID_SIZE + 3) * 4,
        (3 * GRID_SIZE + (GRID_SIZE - 4)) * 4,
        (Math.floor(GRID_SIZE * 0.5) * GRID_SIZE + 3) * 4,
      ];
      let bgR = 0;
      let bgG = 0;
      let bgB = 0;
      let bgSamples = 0;
      for (const idx of cornerCoords) {
        if (gp[idx + 3] > 20) {
          bgR += gp[idx];
          bgG += gp[idx + 1];
          bgB += gp[idx + 2];
          bgSamples += 1;
        }
      }
      if (bgSamples > 0) {
        bgR /= bgSamples;
        bgG /= bgSamples;
        bgB /= bgSamples;
      }

      const padBox = mappedTargetBBox
        ? {
            x0: Math.max(0, Math.floor((mappedTargetBBox.minX - 0.08) * GRID_SIZE)),
            x1: Math.min(GRID_SIZE - 1, Math.ceil((mappedTargetBBox.maxX + 0.08) * GRID_SIZE)),
            y0: Math.max(0, Math.floor((mappedTargetBBox.minY - 0.06) * GRID_SIZE)),
            y1: Math.min(GRID_SIZE - 1, Math.ceil((mappedTargetBBox.maxY + 0.08) * GRID_SIZE)),
          }
        : { x0: 0, x1: GRID_SIZE - 1, y0: 0, y1: GRID_SIZE - 1 };

      for (let y = padBox.y0; y <= padBox.y1; y += 1) {
        const row = y * GRID_SIZE;
        for (let x = padBox.x0; x <= padBox.x1; x += 1) {
          const i = row + x;
          const p = i * 4;
          const a = gp[p + 3];
          if (a < 22) continue;
          if (bgSamples === 0) {
            ghostMask[i] = 1;
          } else {
            const diff =
              Math.abs(gp[p] - bgR) +
              Math.abs(gp[p + 1] - bgG) +
              Math.abs(gp[p + 2] - bgB);
            // Inside tight figure box, smaller tonal contrast counts as figure mass; outside box, require crisp contrast
            const inTightBox =
              mappedTargetBBox &&
              x >= mappedTargetBBox.minX * GRID_SIZE &&
              x <= mappedTargetBBox.maxX * GRID_SIZE &&
              y >= mappedTargetBBox.minY * GRID_SIZE &&
              y <= mappedTargetBBox.maxY * GRID_SIZE;
            if (diff > (inTightBox ? 22 : 42)) {
              ghostMask[i] = 1;
            }
          }
        }
      }

      // Extract boundary/contour edge pixels of ghost figure
      for (let y = 1; y < GRID_SIZE - 1; y += 1) {
        const row = y * GRID_SIZE;
        for (let x = 1; x < GRID_SIZE - 1; x += 1) {
          const i = row + x;
          if (!ghostMask[i]) continue;
          if (
            !ghostMask[i - 1] ||
            !ghostMask[i + 1] ||
            !ghostMask[i - GRID_SIZE] ||
            !ghostMask[i + GRID_SIZE]
          ) {
            ghostEdgeMask[i] = 1;
          }
        }
      }
    }
  }

  // Fallback silhouette box if ghost background & figure tones were too close
  let ghostPixelCount = 0;
  let ghostEdgeCount = 0;
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    if (ghostMask[i]) ghostPixelCount += 1;
    if (ghostEdgeMask[i]) ghostEdgeCount += 1;
  }
  if (ghostPixelCount < 40 && mappedTargetBBox) {
    const x0 = Math.max(0, Math.floor(mappedTargetBBox.minX * GRID_SIZE));
    const x1 = Math.min(GRID_SIZE - 1, Math.ceil(mappedTargetBBox.maxX * GRID_SIZE));
    const y0 = Math.max(0, Math.floor(mappedTargetBBox.minY * GRID_SIZE));
    const y1 = Math.min(GRID_SIZE - 1, Math.ceil(mappedTargetBBox.maxY * GRID_SIZE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const i = y * GRID_SIZE + x;
        ghostMask[i] = 1;
        ghostPixelCount += 1;
        if (x === x0 || x === x1 || y === y0 || y === y1) {
          ghostEdgeMask[i] = 1;
          ghostEdgeCount += 1;
        }
      }
    }
  }

  const userDilated = dilateBinaryMask(userRawMask, GRID_SIZE, 6);
  const ghostDilated = dilateBinaryMask(ghostMask, GRID_SIZE, 6);

  let precisionHits = 0;
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    if (userRawMask[i] && ghostDilated[i]) precisionHits += 1;
  }
  const silhouettePrecision =
    userPixelCount > 0 ? precisionHits / userPixelCount : 0;

  let recallHits = 0;
  if (ghostEdgeCount > 0) {
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
      if (ghostEdgeMask[i] && userDilated[i]) recallHits += 1;
    }
  }
  const silhouetteRecall =
    ghostEdgeCount > 0 ? recallHits / ghostEdgeCount : 0;

  const silhouetteScore =
    userPixelCount > 0 && ghostEdgeCount > 0
      ? Math.round(
          100 *
            Math.min(
              1,
              Math.sqrt(silhouettePrecision * Math.min(1, silhouetteRecall * 1.15))
            )
        )
      : 0;

  // 3. Bounding Aspect & Framing Ratio
  const userBBox = extractMaskBBox(userRawMask, GRID_SIZE);
  const targetBBox = mappedTargetBBox ?? extractMaskBBox(ghostMask, GRID_SIZE);
  let aspectErrorPct: number | null = null;
  let proportionScore = 0;

  if (userBBox && targetBBox) {
    const uW = Math.max(0.015, userBBox.maxX - userBBox.minX);
    const uH = Math.max(0.015, userBBox.maxY - userBBox.minY);
    const tW = Math.max(0.015, targetBBox.maxX - targetBBox.minX);
    const tH = Math.max(0.015, targetBBox.maxY - targetBBox.minY);
    const uAspect = uW / uH;
    const tAspect = tW / tH;
    const rawPctErr = (Math.abs(uAspect - tAspect) / Math.max(0.05, tAspect)) * 100;
    aspectErrorPct = Math.round(rawPctErr);
    const aspectScore = Math.max(0, 100 - rawPctErr * 1.45);
    const heightMatch = (Math.min(uH, tH) / Math.max(uH, tH)) * 100;
    proportionScore = Math.round(aspectScore * 0.72 + heightMatch * 0.28);
  }

  // 4. Anatomical Axis Vectors & Tilt Comparison
  const sL = mapPt(targetMetrics?.shoulderL ?? null);
  const sR = mapPt(targetMetrics?.shoulderR ?? null);
  const hL = mapPt(targetMetrics?.hipL ?? null);
  const hR = mapPt(targetMetrics?.hipR ?? null);
  const neckOrChest =
    mapPt(targetMetrics?.neckBase ?? null) ?? mapPt(targetMetrics?.chestCenter ?? null);
  const pelvisCenter = mapPt(targetMetrics?.pelvisCenter ?? null);

  const targetShoulderLine: SpatialEyeLineSegment | null =
    sL && sR ? { x1: sL[0], y1: sL[1], x2: sR[0], y2: sR[1] } : null;
  const targetPelvisLine: SpatialEyeLineSegment | null =
    hL && hR ? { x1: hL[0], y1: hL[1], x2: hR[0], y2: hR[1] } : null;
  const targetTorsoLine: SpatialEyeLineSegment | null =
    neckOrChest && pelvisCenter
      ? {
          x1: neckOrChest[0],
          y1: neckOrChest[1],
          x2: pelvisCenter[0],
          y2: pelvisCenter[1],
        }
      : null;

  const strokePts = resampleStrokePoints(visibleStrokes);
  let userShoulderLine: SpatialEyeLineSegment | null = null;
  let userPelvisLine: SpatialEyeLineSegment | null = null;
  let userTorsoLine: SpatialEyeLineSegment | null = null;

  if (userBBox && strokePts.length >= 4) {
    const uW = Math.max(0.02, userBBox.maxX - userBBox.minX);
    const uH = Math.max(0.02, userBBox.maxY - userBBox.minY);
    const xPadMin = userBBox.minX - 0.02;
    const xPadMax = userBBox.maxX + 0.02;

    const shoulderBandYMin =
      sL && sR
        ? Math.min(sL[1], sR[1]) - uH * 0.09
        : userBBox.minY + uH * 0.14;
    const shoulderBandYMax =
      sL && sR
        ? Math.max(sL[1], sR[1]) + uH * 0.09
        : userBBox.minY + uH * 0.36;
    userShoulderLine = fitHorizontalBandAxis(
      strokePts,
      visibleStrokes,
      shoulderBandYMin,
      shoulderBandYMax,
      xPadMin,
      xPadMax
    );

    const pelvisBandYMin =
      hL && hR
        ? Math.min(hL[1], hR[1]) - uH * 0.09
        : userBBox.minY + uH * 0.4;
    const pelvisBandYMax =
      hL && hR
        ? Math.max(hL[1], hR[1]) + uH * 0.09
        : userBBox.minY + uH * 0.6;
    userPelvisLine = fitHorizontalBandAxis(
      strokePts,
      visibleStrokes,
      pelvisBandYMin,
      pelvisBandYMax,
      xPadMin,
      xPadMax
    );

    const torsoTop =
      neckOrChest && pelvisCenter
        ? Math.min(neckOrChest[1], pelvisCenter[1]) - uH * 0.04
        : userBBox.minY + uH * 0.16;
    const torsoBot =
      neckOrChest && pelvisCenter
        ? Math.max(neckOrChest[1], pelvisCenter[1]) + uH * 0.04
        : userBBox.minY + uH * 0.56;
    userTorsoLine = fitVerticalTorsoAxis(
      strokePts,
      visibleStrokes,
      torsoTop,
      torsoBot,
      userBBox.minX + uW * 0.12,
      userBBox.maxX - uW * 0.12
    );
  }

  let shoulderTiltErrorDeg: number | null = null;
  if (targetShoulderLine && userShoulderLine) {
    shoulderTiltErrorDeg = round1(
      angularErrorDeg(
        lineAngleHorizontalDeg(userShoulderLine),
        lineAngleHorizontalDeg(targetShoulderLine)
      )
    );
  }

  let pelvisTiltErrorDeg: number | null = null;
  if (targetPelvisLine && userPelvisLine) {
    pelvisTiltErrorDeg = round1(
      angularErrorDeg(
        lineAngleHorizontalDeg(userPelvisLine),
        lineAngleHorizontalDeg(targetPelvisLine)
      )
    );
  }

  let torsoLeanErrorDeg: number | null = null;
  if (targetTorsoLine && userTorsoLine) {
    torsoLeanErrorDeg = round1(
      angularErrorDeg(
        lineAngleVerticalDeg(userTorsoLine),
        lineAngleVerticalDeg(targetTorsoLine)
      )
    );
  }

  const axisErrors = [
    shoulderTiltErrorDeg,
    pelvisTiltErrorDeg,
    torsoLeanErrorDeg,
  ].filter((v): v is number => typeof v === 'number');

  const tiltScore =
    axisErrors.length > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              100 -
                (axisErrors.reduce((acc, v) => acc + v, 0) / axisErrors.length) *
                  2.6
            )
          )
        )
      : Math.round(silhouetteScore * 0.65);

  const overallScore =
    userPixelCount > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(silhouetteScore * 0.5 + proportionScore * 0.25 + tiltScore * 0.25)
          )
        )
      : 0;

  // 5. Concise diagnostic Maestro tips
  const tips: string[] = [];
  if (userPixelCount === 0) {
    tips.push('Sketch your gesture & contour lines before running Spatial Eye Score.');
  } else {
    if (shoulderTiltErrorDeg !== null && shoulderTiltErrorDeg > 5.5) {
      tips.push(
        `Shoulder tilt differs by ${shoulderTiltErrorDeg.toFixed(1)}° — re-check acromion level.`
      );
    }
    if (pelvisTiltErrorDeg !== null && pelvisTiltErrorDeg > 6.0 && tips.length < 2) {
      tips.push(
        `Pelvis tilt is off by ${pelvisTiltErrorDeg.toFixed(1)}° — verify hip contrapposto angle.`
      );
    }
    if (torsoLeanErrorDeg !== null && torsoLeanErrorDeg > 6.5 && tips.length < 2) {
      tips.push(
        `Torso rhythm axis leans ${torsoLeanErrorDeg.toFixed(1)}° off — trace C7 to sacral plumb.`
      );
    }
    if (aspectErrorPct !== null && aspectErrorPct > 16 && tips.length < 2 && userBBox && targetBBox) {
      const uAspect =
        (userBBox.maxX - userBBox.minX) / Math.max(0.015, userBBox.maxY - userBBox.minY);
      const tAspect =
        (targetBBox.maxX - targetBBox.minX) / Math.max(0.015, targetBBox.maxY - targetBBox.minY);
      tips.push(
        uAspect > tAspect
          ? `Bounding box reads ${aspectErrorPct}% wider than the 3D envelope — narrow widths.`
          : `Bounding box reads ${aspectErrorPct}% narrower — broaden ribcage & stride span.`
      );
    }
    if (silhouettePrecision < 0.45 && tips.length < 2) {
      tips.push(
        'Outer silhouette drifts from the X-Ray figure — use Align Drag or tighten contour sightings.'
      );
    }
    if (tips.length === 0) {
      tips.push(
        overallScore >= 85
          ? 'Strong spatial sighting — silhouette, aspect envelope, and contrapposto tilts lock closely.'
          : 'Good foundation! Refine secondary contour turns and re-score with Flip H active.'
      );
    }
  }

  const vectors: SpatialEyeAxisVectors = {
    targetShoulderLine,
    targetPelvisLine,
    targetTorsoLine,
    userShoulderLine,
    userPelvisLine,
    userTorsoLine,
  };

  return {
    overallScore,
    grade: gradeFromScore(overallScore),
    breakdown: {
      silhouetteRecall: Math.round(silhouetteRecall * 100),
      silhouettePrecision: Math.round(silhouettePrecision * 100),
      silhouetteScore,
      proportionScore,
      tiltScore,
    },
    shoulderTiltErrorDeg,
    pelvisTiltErrorDeg,
    torsoLeanErrorDeg,
    aspectErrorPct,
    tips: tips.slice(0, 2),
    vectors,
    scoredAt: Date.now(),
  };
}
