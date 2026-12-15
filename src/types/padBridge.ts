import type {
  PadDocumentV1,
  PadLayerId,
  PadLayoutMode,
  PadPaperTone,
  PadStrokeTelemetry,
  PadTimelapseOptions,
  PadToolId,
  PadXRayConfig,
} from '@/types/pad';
import type {
  CodexLabTemplateId,
  CodexTurnaroundPanelSpec,
} from '@/types/codex';

export type PadPinPlacedCallback = (normX: number, normY: number) => void;

export interface PadRubberBandHint {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'origin' | 'insertion';
}

export interface PadLabTemplateConfig {
  enabled: boolean;
  title?: string;
  guideType?: 'loomis-head' | 'ribcage-pelvis' | 'axis-cross' | 'proportion-grid' | 'custom';
  opacity?: number;
  imageDataUrl?: string | null;
  fillFullCanvas?: boolean;
  paperBgHexOverride?: string | null;
  labMode?: CodexLabTemplateId | null;
  turnaroundPanels?: CodexTurnaroundPanelSpec[];
  activeTurnaroundPanelId?: string | null;
  rubberBandHints?: PadRubberBandHint[];
  forensicLabel?: string | null;
  zoneBPhase?: 'observe' | 'blind' | 'scored';
}

/**
 * Imperative Phase 19/21/22 contract uniting guided labs, Gesture Gym sessions,
 * X-Ray Sight landmark pins, and synced optical zoom cleanly with the Canvas 2D Atelier Study Pad.
 */
export interface PadBridge {
  setTool: (tool: PadToolId) => void;
  setColor: (hex: string) => void;
  setPaperTone?: (tone: PadPaperTone) => void;
  setActiveLayer: (layerId: PadLayerId) => void;
  setLayerVisibility: (layerId: PadLayerId, visible: boolean) => void;
  setLayoutMode: (mode: PadLayoutMode) => void;
  setVellumOpacity: (opacity: number) => void;
  setZoom: (zoom: number, panX?: number, panY?: number) => void;
  resetZoom: () => void;
  getZoomState: () => { zoom: number; panX: number; panY: number };
  setLabTemplate: (config: Partial<PadLabTemplateConfig>) => void;
  setBlindCurtain: (enabled: boolean) => void;
  setXRayCheck: (config: Partial<PadXRayConfig>) => void;
  setFlipHorizontal: (flipped: boolean) => void;
  clearPad: (silent?: boolean) => void;
  undo: () => boolean;
  redo: () => boolean;
  getStrokeTelemetry: () => PadStrokeTelemetry;
  getCanvasSize: () => { width: number; height: number };
  getCanvasRect: () => DOMRect | null;
  subscribeTelemetry: (
    listener: (telemetry: PadStrokeTelemetry) => void
  ) => () => void;
  setLandmarkPinMode: (
    enabled: boolean,
    onPinPlaced?: PadPinPlacedCallback | null
  ) => void;
  serializeDocument: () => PadDocumentV1;
  restoreDocument: (doc: PadDocumentV1) => void;
  captureLayerCanvases: (
    scale?: 1 | 2
  ) => {
    width: number;
    height: number;
    layers: Record<PadLayerId, HTMLCanvasElement>;
  };
  captureThumbnailDataUrl: (
    maxEdgePx?: number,
    backdropDataUrl?: string | null
  ) => Promise<string | null>;
  exportTimelapseBlob: (options?: PadTimelapseOptions) => Promise<Blob | null>;
  getLatestEyeScore: () => number | null;
  scoreEyeNow?: () => Promise<number | null>;
}
