export type WorkspaceTier = 'studio' | 'pad' | 'codex';

export type WorkspaceMode = WorkspaceTier;

export type PadLayoutMode = 'split' | 'vellum' | 'stacked';

export type PadToolId = 'pencil' | 'charcoal' | 'ink' | 'eraser' | 'lasso';

export type PadLayerId = 'construction' | 'ink' | 'value';

/** Bottom-to-top compositing order (Layer 3 value behind Layer 1 construction behind Layer 2 ink). */
export const PAD_LAYER_ORDER: readonly PadLayerId[] = [
  'value',
  'construction',
  'ink',
];

export const PAD_LAYER_UI_ORDER: readonly PadLayerId[] = [
  'ink',
  'construction',
  'value',
];

export const PAD_LAYER_META: Record<
  PadLayerId,
  { number: number; label: string; shortLabel: string; psdName: string; svgId: string }
> = {
  construction: {
    number: 1,
    label: '1. Construction',
    shortLabel: 'Construct',
    psdName: 'Construction',
    svgId: 'pad-construction',
  },
  ink: {
    number: 2,
    label: '2. Structure / Ink',
    shortLabel: 'Ink',
    psdName: 'Structure & Ink',
    svgId: 'pad-ink',
  },
  value: {
    number: 3,
    label: '3. Value / Shadow',
    shortLabel: 'Value',
    psdName: 'Value & Shadow',
    svgId: 'pad-value',
  },
};

export type PadPaperTone = 'white' | 'warm-newsprint' | 'atelier-gray' | 'dark-slate';

export type PadPaperGrid = 'off' | 'ruled' | 'blueprint';

export const PAD_PAPER_GRID_ORDER: readonly PadPaperGrid[] = [
  'off',
  'ruled',
  'blueprint',
];

export const PAD_PAPER_GRID_LABELS: Record<PadPaperGrid, string> = {
  off: 'Grid Off',
  ruled: 'Ruled',
  blueprint: 'Blueprint',
};

export const PAD_PAPER_META: Record<
  PadPaperTone,
  { label: string; hex: string; inkDefault: string }
> = {
  white: { label: 'Bristol', hex: '#FAF9F5', inkDefault: '#111317' },
  'warm-newsprint': { label: 'Warm Cream', hex: '#F3EAD8', inkDefault: '#18181B' },
  'atelier-gray': { label: 'Cool Gray', hex: '#707680', inkDefault: '#111317' },
  'dark-slate': { label: 'Dark Slate', hex: '#1F2229', inkDefault: '#F3F4F6' },
};

export const PAD_PAPER_ORDER: readonly PadPaperTone[] = [
  'white',
  'warm-newsprint',
  'atelier-gray',
  'dark-slate',
];

export const FUNCTIONAL_ANATOMY_SWATCHES: ReadonlyArray<{
  label: string;
  hex: string;
}> = [
  { label: 'Col-Erase Blue', hex: '#2E73B8' },
  { label: 'Vermilion Bone', hex: '#C94A38' },
  { label: 'Terracotta Flexor', hex: '#C85A3A' },
  { label: 'Slate Cobalt', hex: '#3E6085' },
  { label: 'Sage Emerald', hex: '#4D7C5D' },
  { label: 'Ochre Amber', hex: '#C48B28' },
  { label: 'Warm Apricot', hex: '#E3A773' },
  { label: 'Graphite', hex: '#2B2F36' },
];

export const PENCIL_SWATCHES: ReadonlyArray<{ label: string; hex: string }> =
  FUNCTIONAL_ANATOMY_SWATCHES;

export const CHARCOAL_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Willow Charcoal', hex: '#1B1D22' },
  { label: 'Warm Sepia', hex: '#4B362A' },
  { label: 'Chalk Highlight', hex: '#F8FAFC' },
  ...FUNCTIONAL_ANATOMY_SWATCHES,
];

export const INK_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'India Ink', hex: '#111317' },
  { label: 'Chalk White', hex: '#F3F4F6' },
  { label: 'Cobalt Ink', hex: '#1E3A5F' },
  { label: 'Vermilion Ink', hex: '#7F1D1D' },
];

export type PadLassoTransformAction =
  | { type: 'move'; strokeIds: string[]; dx: number; dy: number }
  | { type: 'scale'; strokeIds: string[]; factor: number; cx: number; cy: number }
  | { type: 'flipH'; strokeIds: string[]; cx: number }
  | {
      type: 'duplicate';
      strokeIds: string[];
      dx: number;
      dy: number;
      idMap: Record<string, string>;
    }
  | { type: 'delete'; strokeIds: string[] };

/** [normX (0..1), normY (0..1), pressure (0..1), tiltX (-90..90), tiltY (-90..90)] */
export type PadStrokePoint = [number, number, number, number, number];

export interface PadStroke {
  id: string;
  layerId: PadLayerId;
  tool: Exclude<PadToolId, 'lasso'>;
  color: string;
  baseSize: number;
  opacity: number;
  isStraightLine: boolean;
  points: PadStrokePoint[];
}

export interface PadLayerState {
  visible: boolean;
  opacity: number;
}

export interface PadDocumentV1 {
  version: 1;
  updatedAt: number;
  paperTone: PadPaperTone;
  paperGrid?: PadPaperGrid;
  layers: Record<PadLayerId, PadLayerState>;
  strokes: PadStroke[];
}

export function createEmptyPadDocument(
  paperTone: PadPaperTone = 'white',
  paperGrid: PadPaperGrid = 'off'
): PadDocumentV1 {
  return {
    version: 1,
    updatedAt: Date.now(),
    paperTone,
    paperGrid,
    layers: {
      construction: { visible: true, opacity: 1 },
      ink: { visible: true, opacity: 1 },
      value: { visible: true, opacity: 1 },
    },
    strokes: [],
  };
}

export interface PadStudyRecord {
  id: string;
  title: string;
  createdAt: number;
  posePresetId: string | null;
  moduleId?: string | null;
  sourceKind?: 'pad' | 'school' | 'gym' | 'codex';
  thumbnailDataUrl?: string | null;
  eyeScore?: number | null;
  document: PadDocumentV1;
}

export type PadXRaySource =
  | 'surface'
  | 'skeleton'
  | 'loomis'
  | 'notan'
  | 'ecorche';

export interface PadXRayConfig {
  active: boolean;
  source: PadXRaySource;
  opacity: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  dataUrl: string | null;
}

export const DEFAULT_PAD_XRAY_CONFIG: PadXRayConfig = {
  active: false,
  source: 'surface',
  opacity: 0.35,
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  dataUrl: null,
};

export interface PadStrokeTelemetry {
  totalStrokes: number;
  countsByLayer: Record<PadLayerId, number>;
  straightLineCount: number;
  curvedStrokeCount: number;
  activeLayersDrawn: PadLayerId[];
  boundingBox: { minX: number; minY: number; maxX: number; maxY: number } | null;
  recentPoints: PadStrokePoint[];
  hasDrawn: boolean;
}

export interface PadTimelapseOptions {
  width?: number;
  height?: number;
  durationMs?: number;
  fps?: number;
  include3DBackdropDataUrl?: string | null;
  paperHex?: string;
}

export type PadExportFormat = 'psd' | 'png' | 'svg' | 'webp' | 'timelapse';

export interface SpatialEyeLineSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SpatialEyeAxisVectors {
  targetShoulderLine: SpatialEyeLineSegment | null;
  targetPelvisLine: SpatialEyeLineSegment | null;
  targetTorsoLine: SpatialEyeLineSegment | null;
  userShoulderLine: SpatialEyeLineSegment | null;
  userPelvisLine: SpatialEyeLineSegment | null;
  userTorsoLine: SpatialEyeLineSegment | null;
}

export interface SpatialEyeBreakdown {
  silhouetteRecall: number;
  silhouettePrecision: number;
  silhouetteScore: number;
  proportionScore: number;
  tiltScore: number;
}

export interface SpatialEyeScoreResult {
  overallScore: number;
  grade: string;
  breakdown: SpatialEyeBreakdown;
  shoulderTiltErrorDeg: number | null;
  pelvisTiltErrorDeg: number | null;
  torsoLeanErrorDeg: number | null;
  aspectErrorPct: number | null;
  tips: string[];
  vectors: SpatialEyeAxisVectors;
  scoredAt: number;
  bestScore?: number;
}

export interface SpatialEyeStats {
  bestScore: number;
  attempts: number;
  lastScore: number;
  updatedAt: number;
}
