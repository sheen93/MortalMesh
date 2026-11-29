import getStroke from 'perfect-freehand';
import {
  PAD_LAYER_ORDER,
  type PadLayerId,
  type PadPaperGrid,
  type PadPaperTone,
  type PadStroke,
  type PadStrokePoint,
  type PadStrokeTelemetry,
} from '@/types/pad';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 43,
      parseInt(clean[1] + clean[1], 16) || 47,
      parseInt(clean[2] + clean[2], 16) || 54,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return [43, 47, 54];
}

const PENCIL_GRAIN_SIZE = 64;
const PENCIL_PATTERN_CACHE = new Map<string, CanvasPattern | string>();
let _grainAlphaTile: Float32Array | null = null;

function getGrainAlphaTile(): Float32Array {
  if (_grainAlphaTile) return _grainAlphaTile;
  const tile = new Float32Array(PENCIL_GRAIN_SIZE * PENCIL_GRAIN_SIZE);
  // Deterministic 2-octave value noise + fine tooth speckles approximating cotton vellum
  const hash = (x: number, y: number): number => {
    const mx = ((x % PENCIL_GRAIN_SIZE) + PENCIL_GRAIN_SIZE) % PENCIL_GRAIN_SIZE;
    const my = ((y % PENCIL_GRAIN_SIZE) + PENCIL_GRAIN_SIZE) % PENCIL_GRAIN_SIZE;
    let h = mx * 374761393 + my * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  };
  for (let y = 0; y < PENCIL_GRAIN_SIZE; y += 1) {
    for (let x = 0; x < PENCIL_GRAIN_SIZE; x += 1) {
      const fine = hash(x, y);
      const med = hash(Math.floor(x / 2) * 2, Math.floor(y / 2) * 2);
      const grain = fine * 0.62 + med * 0.38;
      // Preserve crisp paper valleys (~0.24) and rich tooth peaks (0.96)
      tile[y * PENCIL_GRAIN_SIZE + x] = 0.24 + grain * 0.72;
    }
  }
  _grainAlphaTile = tile;
  return tile;
}

function getPencilToothFill(
  ctx: CanvasRenderingContext2D,
  color: string
): CanvasPattern | string {
  const key = color.toLowerCase();
  const cached = PENCIL_PATTERN_CACHE.get(key);
  if (cached) return cached;

  if (typeof window === 'undefined' || typeof window.document === 'undefined') {
    return color;
  }

  const tile = window.document.createElement('canvas');
  tile.width = PENCIL_GRAIN_SIZE;
  tile.height = PENCIL_GRAIN_SIZE;
  const tCtx = tile.getContext('2d');
  if (!tCtx) return color;

  const [r, g, b] = parseHexRgb(color);
  const alphas = getGrainAlphaTile();
  const imgData = tCtx.createImageData(PENCIL_GRAIN_SIZE, PENCIL_GRAIN_SIZE);
  const data = imgData.data;

  for (let i = 0; i < alphas.length; i += 1) {
    const p = i * 4;
    data[p] = r;
    data[p + 1] = g;
    data[p + 2] = b;
    data[p + 3] = Math.round(alphas[i] * 255);
  }
  tCtx.putImageData(imgData, 0, 0);

  const pat = ctx.createPattern(tile, 'repeat');
  if (!pat) return color;
  if (PENCIL_PATTERN_CACHE.size >= 24) {
    const oldest = PENCIL_PATTERN_CACHE.keys().next().value;
    if (oldest) PENCIL_PATTERN_CACHE.delete(oldest);
  }
  PENCIL_PATTERN_CACHE.set(key, pat);
  return pat;
}

function getStrokeMeanPressure(points: readonly PadStrokePoint[]): number {
  if (points.length === 0) return 0.5;
  let sum = 0;
  for (const pt of points) {
    sum += pt[2] > 0 ? clamp01(pt[2]) : 0.5;
  }
  return sum / points.length;
}

function buildEffectivePoints(
  stroke: PadStroke,
  width: number,
  height: number
): Array<[number, number, number]> {
  const pts = stroke.points;
  if (pts.length === 0) return [];

  if (stroke.isStraightLine && pts.length >= 2) {
    const first = pts[0];
    const last = pts[pts.length - 1];
    const samples: Array<[number, number, number]> = [];
    const steps = 16;
    const pStart = clamp01(first[2] > 0 ? first[2] : 0.55);
    const pEnd = clamp01(last[2] > 0 ? last[2] : 0.55);
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = (first[0] + (last[0] - first[0]) * t) * width;
      const y = (first[1] + (last[1] - first[1]) * t) * height;
      const p = pStart + (pEnd - pStart) * t;
      samples.push([x, y, p]);
    }
    return samples;
  }

  return pts.map((pt) => {
    const x = pt[0] * width;
    const y = pt[1] * height;
    let p = pt[2] > 0 ? pt[2] : 0.5;
    if (stroke.tool === 'charcoal') {
      const tiltMag = Math.min(1, Math.hypot(pt[3], pt[4]) / 65);
      p = Math.min(1.35, Math.max(0.2, p * (1 + tiltMag * 1.45)));
    }
    return [x, y, p];
  });
}

export function getStrokePixelSize(
  baseSize: number,
  width: number,
  height: number
): number {
  const refSpan = Math.max(320, Math.min(width, height)) / 1000;
  return Math.max(1.2, baseSize * refSpan);
}

export function computeStrokeOutline(
  stroke: PadStroke,
  width: number,
  height: number
): number[][] {
  if (stroke.points.length === 0 || width <= 0 || height <= 0) return [];

  const pxSize = getStrokePixelSize(stroke.baseSize, width, height);
  const inputPts = buildEffectivePoints(stroke, width, height);
  const hasRealPressure = stroke.points.some(
    (p) => Math.abs(p[2] - 0.5) > 0.03 && p[2] > 0
  );

  if (stroke.tool === 'eraser') {
    return getStroke(inputPts, {
      size: pxSize * 1.5,
      thinning: 0.15,
      smoothing: 0.45,
      streamline: 0.4,
      simulatePressure: false,
      last: true,
    });
  }

  if (stroke.tool === 'charcoal') {
    return getStroke(inputPts, {
      size: pxSize * 1.65,
      thinning: 0.55,
      smoothing: 0.65,
      streamline: 0.4,
      simulatePressure: !hasRealPressure,
      easing: (t) => t,
      start: { taper: Math.max(2, pxSize * 0.2), cap: true },
      end: { taper: Math.max(2, pxSize * 0.25), cap: true },
      last: true,
    });
  }

  if (stroke.tool === 'pencil') {
    return getStroke(inputPts, {
      size: Math.max(1.8, pxSize * 0.92),
      thinning: 0.48,
      smoothing: 0.48,
      streamline: 0.42,
      simulatePressure: !hasRealPressure,
      start: { taper: Math.max(1.5, pxSize * 0.22), cap: true },
      end: { taper: Math.max(2, pxSize * 0.28), cap: true },
      last: true,
    });
  }

  // Fineliner ink
  return getStroke(inputPts, {
    size: pxSize,
    thinning: 0.65,
    smoothing: 0.55,
    streamline: 0.5,
    simulatePressure: !hasRealPressure,
    start: { taper: Math.max(2, pxSize * 0.3), cap: true },
    end: { taper: Math.max(2.5, pxSize * 0.4), cap: true },
    last: true,
  });
}

function outlineToCanvasPath(outline: number[][]): Path2D | null {
  const len = outline.length;
  if (len === 0) return null;

  const path = new Path2D();
  if (len < 3) {
    const [x, y] = outline[0];
    path.arc(x, y, 1, 0, Math.PI * 2);
    return path;
  }

  const [p0x, p0y] = outline[0];
  path.moveTo(p0x, p0y);
  for (let i = 0; i < len; i += 1) {
    const [ax, ay] = outline[i];
    const [bx, by] = outline[(i + 1) % len];
    path.quadraticCurveTo(ax, ay, (ax + bx) * 0.5, (ay + by) * 0.5);
  }
  path.closePath();
  return path;
}

export function drawStrokeToContext(
  ctx: CanvasRenderingContext2D,
  stroke: PadStroke,
  width: number,
  height: number
): void {
  const outline = computeStrokeOutline(stroke, width, height);
  const path = outlineToCanvasPath(outline);
  if (!path) return;

  ctx.save();
  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000000';
    ctx.fill(path);
    ctx.restore();
    return;
  }

  ctx.globalCompositeOperation = 'source-over';

  if (stroke.tool === 'pencil') {
    const meanP = getStrokeMeanPressure(stroke.points);
    // Light pressure whispers (~0.18-0.28), default mouse ~0.46, heavy builds to ~0.76
    const pressureTone = clamp01(0.14 + Math.pow(meanP, 0.85) * 0.62);
    const toothAlpha = Math.min(
      0.86,
      Math.max(0.16, stroke.opacity * pressureTone * 1.18)
    );
    const pattern = getPencilToothFill(ctx, stroke.color);
    ctx.globalAlpha = toothAlpha;
    ctx.fillStyle = pattern;
    ctx.fill(path);

    // Build authentic double-bite tooth depth on firmer pressure without solidifying
    if (meanP > 0.45) {
      ctx.save();
      ctx.clip(path);
      ctx.translate(1.25, 0.85);
      ctx.globalAlpha = Math.min(0.45, (meanP - 0.35) * 0.52 * stroke.opacity);
      ctx.fillStyle = pattern;
      ctx.fill(path);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  ctx.globalAlpha = Math.min(1, Math.max(0.05, stroke.opacity));
  ctx.fillStyle = stroke.color;

  if (stroke.tool === 'charcoal') {
    const pxSize = getStrokePixelSize(stroke.baseSize, width, height);
    ctx.shadowColor = stroke.color;
    ctx.shadowBlur = Math.max(1.2, pxSize * 0.14);
  }

  ctx.fill(path);
  ctx.restore();
}

export function drawPaperGridToContext(
  ctx: CanvasRenderingContext2D,
  grid: PadPaperGrid | undefined,
  paperTone: PadPaperTone,
  width: number,
  height: number
): void {
  if (!grid || grid === 'off' || width <= 0 || height <= 0) return;

  const isDark = paperTone === 'dark-slate' || paperTone === 'atelier-gray';
  ctx.save();
  ctx.lineWidth = 1;

  if (grid === 'ruled') {
    ctx.strokeStyle = isDark
      ? 'rgba(226, 232, 240, 0.12)'
      : 'rgba(59, 130, 246, 0.14)';
    const step = 32;
    ctx.beginPath();
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  } else if (grid === 'blueprint') {
    const minor = 24;
    ctx.strokeStyle = isDark
      ? 'rgba(148, 163, 184, 0.10)'
      : 'rgba(46, 115, 184, 0.09)';
    ctx.beginPath();
    for (let x = minor; x < width; x += minor) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = minor; y < height; y += minor) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    const major = 96;
    ctx.strokeStyle = isDark
      ? 'rgba(148, 163, 184, 0.20)'
      : 'rgba(46, 115, 184, 0.18)';
    ctx.beginPath();
    for (let x = major; x < width; x += major) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = major; y < height; y += major) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export function renderLayerToCanvas(
  canvas: HTMLCanvasElement,
  strokes: readonly PadStroke[],
  layerId: PadLayerId,
  cssWidth: number,
  cssHeight: number,
  dpr = 1
): void {
  const targetW = Math.max(1, Math.round(cssWidth * dpr));
  const targetH = Math.max(1, Math.round(cssHeight * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, targetW, targetH);

  ctx.save();
  ctx.scale(dpr, dpr);
  for (const stroke of strokes) {
    if (stroke.layerId !== layerId) continue;
    drawStrokeToContext(ctx, stroke, cssWidth, cssHeight);
  }
  ctx.restore();
}

function fmt2(v: number): string {
  const r = Math.round(v * 100) / 100;
  return Number.isFinite(r) ? String(r) : '0';
}

export function strokeToSvgPathD(
  stroke: PadStroke,
  width: number,
  height: number
): string {
  const outline = computeStrokeOutline(stroke, width, height);
  const len = outline.length;
  if (len === 0) return '';
  if (len < 3) {
    const [x, y] = outline[0];
    return `M ${fmt2(x)} ${fmt2(y)} m -1 0 a 1 1 0 1 0 2 0 a 1 1 0 1 0 -2 0`;
  }

  const parts: string[] = [`M ${fmt2(outline[0][0])} ${fmt2(outline[0][1])}`];
  for (let i = 0; i < len; i += 1) {
    const [ax, ay] = outline[i];
    const [bx, by] = outline[(i + 1) % len];
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    parts.push(`Q ${fmt2(ax)} ${fmt2(ay)} ${fmt2(mx)} ${fmt2(my)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

export function pointInPolygon(
  px: number,
  py: number,
  poly: readonly [number, number][]
): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function computeStrokeTelemetry(
  strokes: readonly PadStroke[]
): PadStrokeTelemetry {
  const countsByLayer: Record<PadLayerId, number> = {
    construction: 0,
    ink: 0,
    value: 0,
  };
  let totalStrokes = 0;
  let straightLineCount = 0;
  let curvedStrokeCount = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const recentPoints: PadStrokePoint[] = [];

  for (const s of strokes) {
    if (s.tool === 'eraser') continue;
    totalStrokes += 1;
    countsByLayer[s.layerId] += 1;
    if (s.isStraightLine) {
      straightLineCount += 1;
    } else if (s.points.length >= 2) {
      curvedStrokeCount += 1;
    }
    for (const pt of s.points) {
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] > maxY) maxY = pt[1];
    }
  }

  const activeLayersDrawn = PAD_LAYER_ORDER.filter(
    (id) => countsByLayer[id] > 0
  );

  const lastNonEraser = [...strokes]
    .reverse()
    .find((s) => s.tool !== 'eraser');
  if (lastNonEraser) {
    for (const pt of lastNonEraser.points.slice(-24)) {
      recentPoints.push(pt);
    }
  }

  return {
    totalStrokes,
    countsByLayer,
    straightLineCount,
    curvedStrokeCount,
    activeLayersDrawn,
    boundingBox:
      totalStrokes > 0 && Number.isFinite(minX)
        ? { minX, minY, maxX, maxY }
        : null,
    recentPoints,
    hasDrawn: totalStrokes > 0,
  };
}
