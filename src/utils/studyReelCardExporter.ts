import type {
  StudyCardFormat,
  StudyCardLayoutMode,
  StudyCardPayload,
  StudyCardThemeId,
} from '@/types/codex';
import { PAD_LAYER_ORDER, type PadDocumentV1 } from '@/types/pad';
import type { PadBridge } from '@/types/padBridge';
import { renderLayerToCanvas } from '@/utils/padRenderer';

export const ARTIST_HANDLE_STORAGE_KEY = 'mortal-mesh:artist-handle:v1';

export const STUDY_CARD_DIMENSIONS: Record<
  StudyCardFormat,
  { width: number; height: number; shortLabel: string; label: string }
> = {
  '4x5': {
    width: 1080,
    height: 1350,
    shortLabel: '4:5',
    label: '4:5 Feed (1080×1350)',
  },
  '9x16': {
    width: 1080,
    height: 1920,
    shortLabel: '9:16',
    label: '9:16 Story (1080×1920)',
  },
};

export interface StudyCardRenderOptions {
  format: StudyCardFormat;
  layout: StudyCardLayoutMode;
  theme: StudyCardThemeId;
  showGuruWedges: boolean;
  showSketch: boolean;
  showEyeScore: boolean;
  artistHandle: string;
  showCredit: boolean;
}

export interface StageNormBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface StageDrawTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  drawW: number;
  drawH: number;
}

export interface StudyCardThemePalette {
  bg: string;
  panelBg: string;
  gridColor: string;
  hairline: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  trapRed: string;
  badgeBg: string;
  useGrain: boolean;
  useCrosshairs: boolean;
}

export const STUDY_CARD_THEMES: Record<StudyCardThemeId, StudyCardThemePalette> = {
  'dark-slate': {
    bg: '#111214',
    panelBg: '#16181D',
    gridColor: 'rgba(255,255,255,0.035)',
    hairline: 'rgba(255,255,255,0.14)',
    textPrimary: '#F4F4F2',
    textMuted: '#9CA3AF',
    accent: '#E5A93C',
    trapRed: '#D9433A',
    badgeBg: 'rgba(255,255,255,0.06)',
    useGrain: false,
    useCrosshairs: false,
  },
  'aged-vellum': {
    bg: '#EFE5CE',
    panelBg: '#E7DAC0',
    gridColor: 'rgba(33,28,23,0.05)',
    hairline: 'rgba(33,28,23,0.18)',
    textPrimary: '#211C17',
    textMuted: '#6A5E50',
    accent: '#B93A32',
    trapRed: '#B93A32',
    badgeBg: 'rgba(33,28,23,0.06)',
    useGrain: true,
    useCrosshairs: false,
  },
  'indigo-blueprint': {
    bg: '#10233B',
    panelBg: '#0D1C31',
    gridColor: 'rgba(234,241,248,0.055)',
    hairline: 'rgba(234,241,248,0.18)',
    textPrimary: '#EAF1F8',
    textMuted: '#9BB5CE',
    accent: '#D4AF6A',
    trapRed: '#EF6C63',
    badgeBg: 'rgba(234,241,248,0.08)',
    useGrain: false,
    useCrosshairs: true,
  },
};

const FUNCTIONAL_LEGEND: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Bone', hex: '#F2EAD8' },
  { label: 'Flex', hex: '#C76743' },
  { label: 'Ext', hex: '#3E638C' },
  { label: 'Stab', hex: '#4E7B61' },
  { label: 'Spiral', hex: '#C98B32' },
];

export function loadArtistHandle(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(ARTIST_HANDLE_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveArtistHandle(handle: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = handle.trim().slice(0, 32);
    if (clean) {
      window.localStorage.setItem(ARTIST_HANDLE_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(ARTIST_HANDLE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadSvgAsImage(svgText: string): Promise<HTMLImageElement | null> {
  if (!svgText) return Promise.resolve(null);
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  return loadHtmlImage(encoded);
}

/**
 * Captures active `GuruShorthand3DOverlay` SVG vector layer at exact stage dimensions,
 * boosting translucent Beat 05 wireframes so they export crisp and legible.
 */
export function captureGuruOverlaySvgData(
  stageW: number,
  stageH: number
): string | null {
  if (typeof document === 'undefined' || stageW <= 0 || stageH <= 0) return null;
  const svg = document.querySelector(
    '[data-testid="guru-shorthand-3d-overlay"] svg'
  ) as SVGSVGElement | null;
  if (!svg) return null;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(Math.round(stageW)));
  clone.setAttribute('height', String(Math.round(stageH)));
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${Math.round(stageW)} ${Math.round(stageH)}`);
  }
  const dimmedGroups = clone.querySelectorAll('g[opacity]');
  dimmedGroups.forEach((g) => {
    const op = Number(g.getAttribute('opacity') ?? '1');
    if (Number.isFinite(op) && op < 0.7) {
      g.setAttribute('opacity', '0.88');
    }
  });
  return new XMLSerializer().serializeToString(clone);
}

/**
 * Composites visible Pad stroke layers into a transparent stage-aligned PNG
 * matching `studioPaneEl` geometry pixel-for-pixel (accounting for headers, zoom & pan).
 */
export function captureAlignedPadSketchDataUrl(
  padBridge: PadBridge | null,
  studioPaneEl: HTMLElement | null,
  flipHorizontal = false
): string | null {
  if (!padBridge || !studioPaneEl) return null;
  const doc = padBridge.serializeDocument();
  const hasVisibleStroke = doc.strokes.some((s) => s.tool !== 'eraser');
  if (!hasVisibleStroke) return null;

  const studioRect = studioPaneEl.getBoundingClientRect();
  const padRect = padBridge.getCanvasRect();
  if (
    studioRect.width <= 0 ||
    studioRect.height <= 0 ||
    (padRect !== null && (padRect.width <= 0 || padRect.height <= 0))
  ) {
    return null;
  }

  const captured = padBridge.captureLayerCanvases(2);
  const outW = Math.max(128, Math.round(studioRect.width * 2));
  const outH = Math.max(128, Math.round(studioRect.height * 2));
  const out = window.document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const destX = padRect ? (padRect.left - studioRect.left) * 2 : 0;
  const destY = padRect ? (padRect.top - studioRect.top) * 2 : 0;
  const destW = padRect ? padRect.width * 2 : outW;
  const destH = padRect ? padRect.height * 2 : outH;

  ctx.save();
  if (flipHorizontal) {
    ctx.translate(destX + destW * 0.5, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(destX + destW * 0.5), 0);
  }
  for (const layerId of PAD_LAYER_ORDER) {
    const cfg = doc.layers[layerId];
    if (!cfg?.visible || cfg.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, cfg.opacity));
    ctx.drawImage(captured.layers[layerId], destX, destY, destW, destH);
    ctx.restore();
  }
  ctx.restore();

  return out.toDataURL('image/png');
}

/**
 * Renders a persisted offline `PadStudyRecord` document into a transparent raster data URL
 * so `Codex -> Studies` can compose 4:5 / 9:16 editorial study cards cleanly.
 */
export function renderPadDocumentToTransparentDataUrl(
  doc: PadDocumentV1,
  sizePx = 1080
): string | null {
  if (typeof window === 'undefined' || !doc.strokes.length) return null;
  const out = window.document.createElement('canvas');
  out.width = sizePx;
  out.height = sizePx;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  for (const layerId of PAD_LAYER_ORDER) {
    const cfg = doc.layers[layerId];
    if (!cfg?.visible || cfg.opacity <= 0) continue;
    const layerCanvas = window.document.createElement('canvas');
    renderLayerToCanvas(layerCanvas, doc.strokes, layerId, sizePx, sizePx, 1);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, cfg.opacity));
    ctx.drawImage(layerCanvas, 0, 0, sizePx, sizePx);
    ctx.restore();
  }
  return out.toDataURL('image/png');
}

function measureImageAlphaBounds(img: HTMLImageElement | null): StageNormBounds | null {
  if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;
  const maxSample = 220;
  const ratio = Math.min(1, maxSample / Math.max(img.naturalWidth, img.naturalHeight));
  const sw = Math.max(16, Math.round(img.naturalWidth * ratio));
  const sh = Math.max(16, Math.round(img.naturalHeight * ratio));

  const c = window.document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, sw, sh);
  const { data } = ctx.getImageData(0, 0, sw, sh);

  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < sh; y += 1) {
    const rowOff = y * sw * 4;
    for (let x = 0; x < sw; x += 1) {
      const a = data[rowOff + x * 4 + 3];
      if (a > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return {
    minX: minX / sw,
    minY: minY / sh,
    maxX: (maxX + 1) / sw,
    maxY: (maxY + 1) / sh,
  };
}

function unionNormBounds(
  list: Array<StageNormBounds | null>
): StageNormBounds | null {
  let out: StageNormBounds | null = null;
  for (const b of list) {
    if (!b) continue;
    if (!out) {
      out = { ...b };
    } else {
      out = {
        minX: Math.min(out.minX, b.minX),
        minY: Math.min(out.minY, b.minY),
        maxX: Math.max(out.maxX, b.maxX),
        maxY: Math.max(out.maxY, b.maxY),
      };
    }
  }
  return out;
}

/**
 * Computes ONE shared aspect-preserving affine transform mapping a source stage
 * `(stageW, stageH)` into `artRect` so all composited layers (3D Écorché, Trap snapshot,
 * Guru SVG vectors, Vellum Pad strokes) stay locked pixel-for-pixel at 1:1 registration.
 */
export function computeSharedStageTransform(
  stageW: number,
  stageH: number,
  artRect: { x: number; y: number; w: number; h: number },
  subjectNormBounds?: StageNormBounds | null
): StageDrawTransform {
  const safeW = Math.max(1, stageW);
  const safeH = Math.max(1, stageH);

  const bounds = subjectNormBounds ?? { minX: 0.08, minY: 0.06, maxX: 0.92, maxY: 0.94 };
  const rawSpanW = Math.max(0.18, bounds.maxX - bounds.minX);
  const rawSpanH = Math.max(0.18, bounds.maxY - bounds.minY);

  // Add subtle breathing margin around union of 3D Écorché + artist sketch
  const padX = Math.min(0.08, rawSpanW * 0.08);
  const padY = Math.min(0.08, rawSpanH * 0.08);
  const subMinX = Math.max(0, bounds.minX - padX);
  const subMinY = Math.max(0, bounds.minY - padY);
  const subMaxX = Math.min(1, bounds.maxX + padX);
  const subMaxY = Math.min(1, bounds.maxY + padY);

  const subjPxW = Math.max(1, (subMaxX - subMinX) * safeW);
  const subjPxH = Math.max(1, (subMaxY - subMinY) * safeH);

  const containScale = Math.min(artRect.w / safeW, artRect.h / safeH);
  const focusScale = Math.min(artRect.w / subjPxW, artRect.h / subjPxH);
  const clippedTop = bounds.minY <= 0.03;
  const clippedBottom = bounds.maxY >= 0.97;

  // If the 3D shot fills the full height edge-to-edge (cropped close-up), scale up cleanly
  // so raw clipped torso/limb edges anchor flush against the frame instead of floating in mid-air.
  let scale = Math.min(
    containScale * 3.2,
    Math.max(containScale * 0.96, focusScale * 0.94)
  );
  if (clippedTop && clippedBottom) {
    const fillHeightScale = artRect.h / safeH;
    scale = Math.max(scale, fillHeightScale);
  }

  const drawW = safeW * scale;
  const drawH = safeH * scale;
  const subjCenterX = ((subMinX + subMaxX) * 0.5) * drawW;
  const subjCenterY = ((subMinY + subMaxY) * 0.5) * drawH;

  let offsetX = artRect.x + artRect.w * 0.5 - subjCenterX;
  let offsetY = artRect.y + artRect.h * 0.5 - subjCenterY;

  if (drawW <= artRect.w) {
    offsetX = artRect.x + (artRect.w - drawW) * 0.5;
  } else {
    const minOffX = artRect.x + artRect.w - drawW;
    const maxOffX = artRect.x;
    offsetX = Math.max(minOffX, Math.min(maxOffX, offsetX));
  }

  if (clippedTop && !clippedBottom && drawH < artRect.h) {
    offsetY = artRect.y;
  } else if (clippedBottom && !clippedTop && drawH < artRect.h) {
    offsetY = artRect.y + artRect.h - drawH;
  } else if (drawH <= artRect.h) {
    offsetY = artRect.y + (artRect.h - drawH) * 0.5;
  } else {
    const minOffY = artRect.y + artRect.h - drawH;
    const maxOffY = artRect.y;
    offsetY = Math.max(minOffY, Math.min(maxOffY, offsetY));
  }

  return { scale, offsetX, offsetY, drawW, drawH };
}

function drawVellumGrain(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const tile = window.document.createElement('canvas');
  tile.width = 64;
  tile.height = 64;
  const tctx = tile.getContext('2d');
  if (!tctx) return;
  const img = tctx.createImageData(64, 64);
  for (let i = 0; i < 64 * 64; i += 1) {
    let s = (i * 2654435761) >>> 0;
    s ^= s >> 13;
    const v = s % 2 === 0 ? 32 : 210;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v - 6;
    img.data[i * 4 + 2] = v - 14;
    img.data[i * 4 + 3] = 10;
  }
  tctx.putImageData(img, 0, 0);
  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawThemeBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: StudyCardThemePalette
): void {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);

  if (palette.useGrain) {
    drawVellumGrain(ctx, w, h);
  }

  const step = palette.useCrosshairs ? 48 : 24;
  ctx.save();
  ctx.strokeStyle = palette.gridColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = 0; y <= h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();

  if (palette.useCrosshairs) {
    ctx.strokeStyle = palette.hairline;
    const pts: Array<[number, number]> = [
      [36, 92],
      [w - 36, 92],
      [36, h - 164],
      [w - 36, h - 164],
    ];
    ctx.beginPath();
    for (const [cx, cy] of pts) {
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumed).join(' ');
  if (remaining) {
    let last = remaining;
    while (ctx.measureText(last).width > maxWidth && last.length > 6) {
      last = `${last.slice(0, -4).trim()}...`;
    }
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

function drawPanelRegistrationCorners(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  color: string,
  len = 12
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // TL
  ctx.moveTo(rect.x, rect.y + len);
  ctx.lineTo(rect.x, rect.y);
  ctx.lineTo(rect.x + len, rect.y);
  // TR
  ctx.moveTo(rect.x + rect.w - len, rect.y);
  ctx.lineTo(rect.x + rect.w, rect.y);
  ctx.lineTo(rect.x + rect.w, rect.y + len);
  // BL
  ctx.moveTo(rect.x, rect.y + rect.h - len);
  ctx.lineTo(rect.x, rect.y + rect.h);
  ctx.lineTo(rect.x + len, rect.y + rect.h);
  // BR
  ctx.moveTo(rect.x + rect.w - len, rect.y + rect.h);
  ctx.lineTo(rect.x + rect.w, rect.y + rect.h);
  ctx.lineTo(rect.x + rect.w, rect.y + rect.h - len);
  ctx.stroke();
  ctx.restore();
}

function drawStageLayersInRect(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  stageW: number,
  stageH: number,
  bounds: StageNormBounds | null,
  baseImg: HTMLImageElement | null,
  guruImg: HTMLImageElement | null,
  sketchImg: HTMLImageElement | null,
  options?: { monochromeBase?: boolean }
): void {
  const inner = {
    x: rect.x + 10,
    y: rect.y + 10,
    w: Math.max(32, rect.w - 20),
    h: Math.max(32, rect.h - 20),
  };
  const imgW = baseImg?.naturalWidth || stageW;
  const imgH = baseImg?.naturalHeight || stageH;
  const tx = computeSharedStageTransform(imgW, imgH, inner, bounds);

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();

  if (baseImg) {
    ctx.save();
    if (options?.monochromeBase) {
      ctx.filter = 'grayscale(100%) contrast(1.25) brightness(1.05)';
      ctx.globalAlpha = 0.85;
    }
    ctx.drawImage(baseImg, tx.offsetX, tx.offsetY, tx.drawW, tx.drawH);
    ctx.restore();
  }

  if (guruImg) {
    ctx.drawImage(guruImg, tx.offsetX, tx.offsetY, tx.drawW, tx.drawH);
  }

  if (sketchImg) {
    ctx.drawImage(sketchImg, tx.offsetX, tx.offsetY, tx.drawW, tx.drawH);
  }

  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  borderColor: string,
  fillColor: string,
  textColor: string,
  maxWidth?: number
): void {
  ctx.save();
  let fontSize = 18;
  ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  let label = text;
  if (maxWidth) {
    while (ctx.measureText(label).width + 24 > maxWidth && fontSize > 12) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    }
    while (ctx.measureText(label).width + 24 > maxWidth && label.length > 6) {
      label = `${label.slice(0, -4).trim()}...`;
    }
  }
  const metrics = ctx.measureText(label);
  const w = Math.ceil(metrics.width + 24);
  const h = fontSize <= 14 ? 26 : 32;
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 12, y + h * 0.5 + 1);
  ctx.restore();
}

/**
 * Renders a pixel-locked 1080×1350 (4:5) or 1080×1920 (9:16) Atelier Study Card
 * combining posed 6-layer Écorché, Guru Shorthand overlays, and artist Vellum strokes.
 */
export async function renderStudyCardToCanvas(
  payload: StudyCardPayload,
  options: StudyCardRenderOptions,
  targetCanvas?: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  const dims = STUDY_CARD_DIMENSIONS[options.format];
  const canvas = targetCanvas ?? window.document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  const palette = STUDY_CARD_THEMES[options.theme];
  const W = dims.width;
  const H = dims.height;

  drawThemeBackground(ctx, W, H, palette);

  const HEADER_H = 64;
  const FOOTER_H = 136;

  // --- Top Spec Header (64px) ---
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, HEADER_H + 0.5);
  ctx.lineTo(W - 24, HEADER_H + 0.5);
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('MORTAL MESH // CODEX', 28, HEADER_H * 0.5 + 1);

  const eyeText =
    options.showEyeScore && typeof payload.eyeScore === 'number'
      ? `EYE ${Math.round(payload.eyeScore)}%`
      : '';
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  const specText = payload.specTag.toUpperCase();
  const eyeBadgeW = eyeText ? ctx.measureText(eyeText).width + 24 : 0;

  ctx.fillStyle = palette.textMuted;
  ctx.textAlign = 'right';
  const specRightX = W - 28 - (eyeBadgeW > 0 ? eyeBadgeW + 14 : 0);
  ctx.fillText(specText, specRightX, HEADER_H * 0.5 + 1);
  ctx.textAlign = 'left';

  if (eyeText) {
    const bx = W - 28 - eyeBadgeW;
    ctx.fillStyle = palette.badgeBg;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, HEADER_H * 0.5 - 14, eyeBadgeW, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(eyeText, bx + eyeBadgeW * 0.5, HEADER_H * 0.5 + 1);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // --- Decode Images & Compute Union Bounding Box ---
  const [primaryImg, trapImg, sketchImg, guruImg] = await Promise.all([
    loadHtmlImage(payload.primarySnapshotUrl),
    payload.trapSnapshotUrl ? loadHtmlImage(payload.trapSnapshotUrl) : Promise.resolve(null),
    options.showSketch && payload.vellumSketchUrl
      ? loadHtmlImage(payload.vellumSketchUrl)
      : Promise.resolve(null),
    options.showGuruWedges && payload.guruOverlaySvgData
      ? loadSvgAsImage(payload.guruOverlaySvgData)
      : Promise.resolve(null),
  ]);

  const effectiveLayout: StudyCardLayoutMode =
    options.layout === 'trap-vs-fix' && !trapImg
      ? 'composite-redline'
      : options.layout;

  const unionBounds = unionNormBounds([
    measureImageAlphaBounds(primaryImg),
    measureImageAlphaBounds(trapImg),
    measureImageAlphaBounds(sketchImg),
  ]);

  const artPad = 24;
  const artRect = {
    x: artPad,
    y: HEADER_H + artPad,
    w: W - artPad * 2,
    h: H - HEADER_H - FOOTER_H - artPad * 2,
  };

  // --- Art Frame Rendering ---
  if (effectiveLayout === 'composite-redline') {
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(artRect.x, artRect.y, artRect.w, artRect.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawStageLayersInRect(
      ctx,
      artRect,
      payload.stageWidth,
      payload.stageHeight,
      unionBounds,
      primaryImg,
      guruImg,
      sketchImg
    );
    drawPanelRegistrationCorners(ctx, artRect, palette.accent, 14);
    drawBadgePill(
      ctx,
      artRect.x + 18,
      artRect.y + 18,
      payload.title.toUpperCase().slice(0, 34),
      palette.hairline,
      palette.bg,
      palette.textPrimary
    );
  } else if (effectiveLayout === 'trap-vs-fix' && trapImg) {
    const gap = 18;
    const isPortraitFormat = options.format === '9x16';
    const rectA = isPortraitFormat
      ? {
          x: artRect.x,
          y: artRect.y,
          w: artRect.w,
          h: Math.floor((artRect.h - gap) * 0.5),
        }
      : {
          x: artRect.x,
          y: artRect.y,
          w: Math.floor((artRect.w - gap) * 0.5),
          h: artRect.h,
        };
    const rectB = isPortraitFormat
      ? {
          x: artRect.x,
          y: artRect.y + rectA.h + gap,
          w: artRect.w,
          h: artRect.h - rectA.h - gap,
        }
      : {
          x: artRect.x + rectA.w + gap,
          y: artRect.y,
          w: artRect.w - rectA.w - gap,
          h: artRect.h,
        };

    // Panel 1: Amateur Trap (#D9433A frame)
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.trapRed;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rectA.x, rectA.y, rectA.w, rectA.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawStageLayersInRect(
      ctx,
      rectA,
      payload.stageWidth,
      payload.stageHeight,
      unionBounds,
      trapImg,
      null,
      null
    );
    drawBadgePill(
      ctx,
      rectA.x + 14,
      rectA.y + 14,
      '01 // AMATEUR TRAP',
      palette.trapRed,
      palette.trapRed,
      '#FFFFFF',
      rectA.w - 28
    );

    // Panel 2: Clinical Fix + Redline (#E5A93C frame)
    ctx.save();
    ctx.fillStyle = palette.panelBg;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rectB.x, rectB.y, rectB.w, rectB.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawStageLayersInRect(
      ctx,
      rectB,
      payload.stageWidth,
      payload.stageHeight,
      unionBounds,
      primaryImg,
      guruImg,
      sketchImg
    );
    drawBadgePill(
      ctx,
      rectB.x + 14,
      rectB.y + 14,
      '02 // CLINICAL FIX + REDLINE',
      palette.accent,
      palette.bg,
      palette.accent,
      rectB.w - 28
    );
  } else {
    // trio-strip: 3 panels (either Roulette 3 rounds or 3-stage breakdown)
    const gap = 14;
    const isPortraitFormat = options.format === '9x16';
    const panelRects = [0, 1, 2].map((i) => {
      if (isPortraitFormat) {
        const eachH = Math.floor((artRect.h - gap * 2) / 3);
        return {
          x: artRect.x,
          y: artRect.y + i * (eachH + gap),
          w: artRect.w,
          h: eachH,
        };
      }
      const eachW = Math.floor((artRect.w - gap * 2) / 3);
      return {
        x: artRect.x + i * (eachW + gap),
        y: artRect.y,
        w: eachW,
        h: artRect.h,
      };
    });

    if (payload.trioPanels && payload.trioPanels.length === 3) {
      const decodedPanels = await Promise.all(
        payload.trioPanels.map(async (panel) => {
          const [img, sk, gv] = await Promise.all([
            loadHtmlImage(panel.imageUrl),
            options.showSketch && panel.sketchUrl
              ? loadHtmlImage(panel.sketchUrl)
              : Promise.resolve(null),
            options.showGuruWedges && panel.guruSvgData
              ? loadSvgAsImage(panel.guruSvgData)
              : Promise.resolve(null),
          ]);
          const b = unionNormBounds([
            measureImageAlphaBounds(img),
            measureImageAlphaBounds(sk),
          ]);
          return { panel, img, sk, gv, bounds: b };
        })
      );

      for (let i = 0; i < 3; i += 1) {
        const rect = panelRects[i];
        const entry = decodedPanels[i];
        ctx.save();
        ctx.fillStyle = palette.panelBg;
        ctx.strokeStyle = palette.hairline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        drawStageLayersInRect(
          ctx,
          rect,
          payload.stageWidth,
          payload.stageHeight,
          entry.bounds,
          entry.img,
          entry.gv,
          entry.sk
        );
        drawBadgePill(
          ctx,
          rect.x + 12,
          rect.y + 12,
          entry.panel.label.toUpperCase(),
          palette.accent,
          palette.bg,
          palette.accent,
          rect.w - 24
        );
      }
    } else {
      const stages: Array<{
        title: string;
        mono: boolean;
        withGuru: boolean;
        withSketch: boolean;
      }> = [
        {
          title: 'I. SKELETAL ANCHORS',
          mono: true,
          withGuru: true,
          withSketch: false,
        },
        {
          title: 'II. 6-LAYER ÉCORCHÉ',
          mono: false,
          withGuru: false,
          withSketch: false,
        },
        {
          title: 'III. ARTIST REDLINE',
          mono: false,
          withGuru: true,
          withSketch: true,
        },
      ];

      for (let i = 0; i < 3; i += 1) {
        const rect = panelRects[i];
        const st = stages[i];
        ctx.save();
        ctx.fillStyle = palette.panelBg;
        ctx.strokeStyle = i === 2 ? palette.accent : palette.hairline;
        ctx.lineWidth = i === 2 ? 2 : 1.5;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        drawStageLayersInRect(
          ctx,
          rect,
          payload.stageWidth,
          payload.stageHeight,
          unionBounds,
          primaryImg,
          st.withGuru ? guruImg : null,
          st.withSketch ? sketchImg : null,
          { monochromeBase: st.mono }
        );
        drawBadgePill(
          ctx,
          rect.x + 12,
          rect.y + 12,
          st.title,
          i === 2 ? palette.accent : palette.hairline,
          palette.bg,
          i === 2 ? palette.accent : palette.textPrimary,
          rect.w - 24
        );
      }
    }
  }

  // --- Bottom Guru Rule Footer (136px) ---
  const footerTop = H - FOOTER_H;
  ctx.save();
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(24, footerTop + 0.5);
  ctx.lineTo(W - 24, footerTop + 0.5);
  ctx.stroke();

  // Auto-wrapped bold Guru Takeaway Rule (zero clipping)
  ctx.fillStyle = palette.textPrimary;
  ctx.font = '700 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
  let ruleLines = wrapLines(ctx, payload.guruRule, W - 56, 2);
  if (ruleLines.length === 2 && ruleLines[1].endsWith('...')) {
    ctx.font = '700 22px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ruleLines = wrapLines(ctx, payload.guruRule, W - 56, 2);
  }
  ctx.textBaseline = 'top';
  const startTextY = footerTop + (ruleLines.length <= 1 ? 26 : 16);
  for (let i = 0; i < ruleLines.length; i += 1) {
    ctx.fillText(ruleLines[i], 28, startTextY + i * 31);
  }

  // Bottom Row: 5 Functional Anatomy Legend Dots + Artist Credit
  const legendY = H - 30;
  let lx = 28;
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  for (const item of FUNCTIONAL_LEGEND) {
    ctx.fillStyle = item.hex;
    ctx.beginPath();
    ctx.arc(lx + 5, legendY, 5, 0, Math.PI * 2);
    ctx.fill();
    lx += 16;
    ctx.fillStyle = palette.textMuted;
    ctx.fillText(item.label.toUpperCase(), lx, legendY + 0.5);
    lx += ctx.measureText(item.label.toUpperCase()).width + 18;
  }

  if (options.showCredit) {
    const cleanHandle = options.artistHandle.trim();
    const credit = cleanHandle
      ? `${cleanHandle.startsWith('@') ? cleanHandle : `@${cleanHandle}`} · MORTAL MESH`
      : 'MORTAL MESH ATELIER';
    ctx.fillStyle = palette.accent;
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(credit, W - 28, legendY + 0.5);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  return canvas;
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('PNG blob encoding failed'));
        }
      },
      'image/png',
      1
    );
  });
}

export async function exportStudyCardBlob(
  payload: StudyCardPayload,
  options: StudyCardRenderOptions
): Promise<{
  blob: Blob;
  filename: string;
  width: number;
  height: number;
}> {
  const canvas = await renderStudyCardToCanvas(payload, options);
  const blob = await canvasToPngBlob(canvas);
  const safeSlug = payload.slug.replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '') || 'study';
  const filename = `mortal-mesh-codex-${safeSlug}-${options.format}.png`;
  return {
    blob,
    filename,
    width: canvas.width,
    height: canvas.height,
  };
}

export function downloadStudyCardBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  window.document.body.appendChild(anchor);
  anchor.click();
  window.document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
