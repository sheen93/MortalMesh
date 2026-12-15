import type { MannequinModelId } from '@/data/modelCatalog';
import { DEFAULT_FIGURE_PROPORTIONS } from '@/data/proportions';
import type { FigureProportions } from '@/types/anatomy';
import type { PoseSnapshot } from '@/types/poseIO';

export type { FigureProportions };

export const MAX_MANNEQUINS = 6;

export type MannequinFinish = 'classic' | 'slate' | 'ivory' | 'clay';

export interface MannequinFinishSpec {
  id: MannequinFinish;
  label: string;
  swatchHex: string;
  mainColor: string | null;
  jointsColor: string | null;
  roughness: number;
}

export const MANNEQUIN_FINISH_ORDER: readonly MannequinFinish[] = [
  'classic',
  'slate',
  'ivory',
  'clay',
];

export const MANNEQUIN_FINISHES: Record<MannequinFinish, MannequinFinishSpec> = {
  classic: {
    id: 'classic',
    label: 'Classic',
    swatchHex: '#D98C2B',
    mainColor: null,
    jointsColor: null,
    roughness: 0.5,
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    swatchHex: '#7B8596',
    mainColor: '#7B8596',
    jointsColor: '#424956',
    roughness: 0.55,
  },
  ivory: {
    id: 'ivory',
    label: 'Ivory',
    swatchHex: '#E8E4DC',
    mainColor: '#E8E4DC',
    jointsColor: '#A9A297',
    roughness: 0.65,
  },
  clay: {
    id: 'clay',
    label: 'Clay',
    swatchHex: '#C48368',
    mainColor: '#C48368',
    jointsColor: '#7A5447',
    roughness: 0.62,
  },
};

export const MANNEQUIN_SPAWN_OFFSETS: readonly [number, number, number][] = [
  [0, 0, 0],
  [0.9, 0, 0],
  [-0.9, 0, 0],
  [1.8, 0, 0],
  [-1.8, 0, 0],
  [0, 0, -0.9],
];

export type ZAnatomyColorMode = 'functional' | 'studio';

export type ZAnatomyLayerKey =
  | 'layer_skeleton'
  | 'muscle_flexor'
  | 'muscle_extensor'
  | 'muscle_stabilizer'
  | 'muscle_spiral'
  | 'muscle_tendon';

export const Z_ANATOMY_LAYER_KEYS: readonly ZAnatomyLayerKey[] = [
  'layer_skeleton',
  'muscle_flexor',
  'muscle_extensor',
  'muscle_stabilizer',
  'muscle_spiral',
  'muscle_tendon',
];

export interface ZAnatomyLayerChannel {
  visible: boolean;
  opacity: number;
  mutedClay?: boolean;
}

export interface ZAnatomy6LayerState {
  layers: Record<ZAnatomyLayerKey, ZAnatomyLayerChannel>;
  colorMode: ZAnatomyColorMode;
}

export type ZAnatomyLayerPresetId =
  | 'full'
  | 'skeleton-only'
  | 'xray-muscles'
  | 'prime-movers';

export const Z_ANATOMY_LAYER_META: Record<
  ZAnatomyLayerKey,
  {
    label: string;
    shortLabel: string;
    functionalHex: string;
    studioHex: string;
  }
> = {
  layer_skeleton: {
    label: 'Skeleton',
    shortLabel: 'Skeleton',
    functionalHex: '#F2EAD8',
    studioHex: '#EFE9DC',
  },
  muscle_flexor: {
    label: 'Flexors',
    shortLabel: 'Flexors',
    functionalHex: '#C76743',
    studioHex: '#C3A997',
  },
  muscle_extensor: {
    label: 'Extensors',
    shortLabel: 'Extensors',
    functionalHex: '#3E638C',
    studioHex: '#B69B89',
  },
  muscle_stabilizer: {
    label: 'Stabilizers',
    shortLabel: 'Stabilizers',
    functionalHex: '#4E7B61',
    studioHex: '#A98F7E',
  },
  muscle_spiral: {
    label: 'Spirals',
    shortLabel: 'Spirals',
    functionalHex: '#C98B32',
    studioHex: '#CCAFA0',
  },
  muscle_tendon: {
    label: 'Tendons & Aponeuroses',
    shortLabel: 'Tendons',
    functionalHex: '#8AA3A2',
    studioHex: '#DDD4C3',
  },
};

export interface ZAnatomyLayerState {
  skeleton: boolean;
  muscleOpacity: number;
  colorMode: ZAnatomyColorMode;
}

export const DEFAULT_Z_ANATOMY_LAYERS: ZAnatomyLayerState = {
  skeleton: true,
  muscleOpacity: 0.85,
  colorMode: 'functional',
};

export const DEFAULT_Z_ANATOMY_6_LAYERS: ZAnatomy6LayerState = {
  layers: {
    layer_skeleton: { visible: true, opacity: 1 },
    muscle_flexor: { visible: true, opacity: 1 },
    muscle_extensor: { visible: true, opacity: 1 },
    muscle_stabilizer: { visible: true, opacity: 1 },
    muscle_spiral: { visible: true, opacity: 1 },
    muscle_tendon: { visible: true, opacity: 1 },
  },
  colorMode: 'functional',
};

export function cloneZAnatomy6Layers(
  state: ZAnatomy6LayerState
): ZAnatomy6LayerState {
  return {
    colorMode: state.colorMode === 'studio' ? 'studio' : 'functional',
    layers: {
      layer_skeleton: { ...state.layers.layer_skeleton },
      muscle_flexor: { ...state.layers.muscle_flexor },
      muscle_extensor: { ...state.layers.muscle_extensor },
      muscle_stabilizer: { ...state.layers.muscle_stabilizer },
      muscle_spiral: { ...state.layers.muscle_spiral },
      muscle_tendon: { ...state.layers.muscle_tendon },
    },
  };
}

function roundOpacity(raw: number): number {
  return Math.max(0, Math.min(1, Math.round(raw * 100) / 100));
}

export function buildZAnatomyPresetState(
  preset: ZAnatomyLayerPresetId,
  colorMode: ZAnatomyColorMode = 'functional'
): ZAnatomy6LayerState {
  const mode: ZAnatomyColorMode =
    colorMode === 'studio' ? 'studio' : 'functional';
  switch (preset) {
    case 'skeleton-only':
      return {
        colorMode: mode,
        layers: {
          layer_skeleton: { visible: true, opacity: 1 },
          muscle_flexor: { visible: false, opacity: 0 },
          muscle_extensor: { visible: false, opacity: 0 },
          muscle_stabilizer: { visible: false, opacity: 0 },
          muscle_spiral: { visible: false, opacity: 0 },
          muscle_tendon: { visible: false, opacity: 0 },
        },
      };
    case 'xray-muscles':
      return {
        colorMode: mode,
        layers: {
          layer_skeleton: { visible: true, opacity: 1 },
          muscle_flexor: { visible: true, opacity: 0.3 },
          muscle_extensor: { visible: true, opacity: 0.3 },
          muscle_stabilizer: { visible: true, opacity: 0.3 },
          muscle_spiral: { visible: true, opacity: 0.3 },
          muscle_tendon: { visible: true, opacity: 0.3 },
        },
      };
    case 'prime-movers':
      return {
        colorMode: mode,
        layers: {
          layer_skeleton: { visible: true, opacity: 1 },
          muscle_flexor: { visible: true, opacity: 1 },
          muscle_extensor: { visible: true, opacity: 1 },
          muscle_stabilizer: { visible: true, opacity: 0.25 },
          muscle_spiral: { visible: true, opacity: 0.25 },
          muscle_tendon: { visible: true, opacity: 0.25 },
        },
      };
    case 'full':
    default:
      return {
        ...cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS),
        colorMode: mode,
      };
  }
}

export function detectMatchingZAnatomyPreset(
  state: ZAnatomy6LayerState
): ZAnatomyLayerPresetId | null {
  const order: readonly ZAnatomyLayerPresetId[] = [
    'full',
    'skeleton-only',
    'xray-muscles',
    'prime-movers',
  ];
  for (const presetId of order) {
    const target = buildZAnatomyPresetState(presetId, state.colorMode);
    const matches = Z_ANATOMY_LAYER_KEYS.every((key) => {
      const a = state.layers[key];
      const b = target.layers[key];
      if (!a.visible && !b.visible) return true;
      return a.visible === b.visible && Math.abs(a.opacity - b.opacity) <= 0.02;
    });
    if (matches) return presetId;
  }
  return null;
}

export function clampZAnatomyLayers(
  raw?: Partial<ZAnatomyLayerState> | null
): ZAnatomyLayerState {
  const skeleton =
    typeof raw?.skeleton === 'boolean'
      ? raw.skeleton
      : DEFAULT_Z_ANATOMY_LAYERS.skeleton;
  const rawOpacity =
    typeof raw?.muscleOpacity === 'number' && Number.isFinite(raw.muscleOpacity)
      ? raw.muscleOpacity
      : DEFAULT_Z_ANATOMY_LAYERS.muscleOpacity;
  const muscleOpacity = roundOpacity(rawOpacity);
  const colorMode: ZAnatomyColorMode =
    raw?.colorMode === 'studio' ? 'studio' : 'functional';
  return {
    skeleton,
    muscleOpacity,
    colorMode,
  };
}

export function clampZAnatomy6Layers(
  raw?: unknown,
  legacyFallback?: Partial<ZAnatomyLayerState> | null
): ZAnatomy6LayerState {
  if (raw && typeof raw === 'object') {
    const obj = raw as {
      layers?: Partial<Record<ZAnatomyLayerKey, Partial<ZAnatomyLayerChannel>>>;
      colorMode?: unknown;
    };
    if (obj.layers && typeof obj.layers === 'object') {
      const layers = {} as Record<ZAnatomyLayerKey, ZAnatomyLayerChannel>;
      for (const key of Z_ANATOMY_LAYER_KEYS) {
        const rawCh = obj.layers[key];
        const fallbackCh = DEFAULT_Z_ANATOMY_6_LAYERS.layers[key];
        const visible =
          typeof rawCh?.visible === 'boolean'
            ? rawCh.visible
            : fallbackCh.visible;
        const rawOp =
          typeof rawCh?.opacity === 'number' && Number.isFinite(rawCh.opacity)
            ? rawCh.opacity
            : fallbackCh.opacity;
        layers[key] = {
          visible,
          opacity: roundOpacity(rawOp),
          ...(rawCh?.mutedClay === true ? { mutedClay: true } : {}),
        };
      }
      const colorMode: ZAnatomyColorMode =
        obj.colorMode === 'studio'
          ? 'studio'
          : obj.colorMode === 'functional'
            ? 'functional'
            : legacyFallback?.colorMode === 'studio'
              ? 'studio'
              : 'functional';
      return { layers, colorMode };
    }
  }

  if (legacyFallback && typeof legacyFallback === 'object') {
    const leg = clampZAnatomyLayers(legacyFallback);
    const muscleVisible = leg.muscleOpacity > 0.005;
    return {
      colorMode: leg.colorMode,
      layers: {
        layer_skeleton: { visible: leg.skeleton, opacity: 1 },
        muscle_flexor: {
          visible: muscleVisible,
          opacity: muscleVisible ? leg.muscleOpacity : 0,
        },
        muscle_extensor: {
          visible: muscleVisible,
          opacity: muscleVisible ? leg.muscleOpacity : 0,
        },
        muscle_stabilizer: {
          visible: muscleVisible,
          opacity: muscleVisible ? leg.muscleOpacity : 0,
        },
        muscle_spiral: {
          visible: muscleVisible,
          opacity: muscleVisible ? leg.muscleOpacity : 0,
        },
        muscle_tendon: {
          visible: muscleVisible,
          opacity: muscleVisible ? leg.muscleOpacity : 0,
        },
      },
    };
  }

  return cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS);
}

export interface MannequinRecord {
  id: string;
  name: string;
  modelId: MannequinModelId;
  previousModelId?: MannequinModelId;
  locked: boolean;
  visible: boolean;
  finish: MannequinFinish;
  spawnOffset: [number, number, number];
  elevationY: number;
  groundSnapEnabled: boolean;
  pinnedBones: string[];
  activePosePresetId: string | null;
  proportions: FigureProportions;
  planarHeadEnabled?: boolean;
  muscleLayerEnabled?: boolean;
  muscleOpacity?: number;
  surfaceOpacity?: number;
  atelierShaderMode?: 'off' | 'gesso-wash' | 'ivory-bone' | 'clay-heroic';
  zAnatomyClayBlend?: number;
  zAnatomyLayers?: ZAnatomyLayerState;
  zAnatomy6Layers?: ZAnatomy6LayerState;
  initialSnapshot?: PoseSnapshot;
  preserveExactRootPosition?: boolean;
}

export function pickNextSpawnOffset(
  existing: readonly MannequinRecord[]
): [number, number, number] {
  for (const candidate of MANNEQUIN_SPAWN_OFFSETS) {
    const occupied = existing.some((item) => {
      const dx = item.spawnOffset[0] - candidate[0];
      const dz = item.spawnOffset[2] - candidate[2];
      return Math.hypot(dx, dz) <= 0.25;
    });
    if (!occupied) {
      return [candidate[0], candidate[1], candidate[2]];
    }
  }
  const fallbackIndex = existing.length;
  return [fallbackIndex * 0.85, 0, 0];
}

export function pickNextFinish(count: number): MannequinFinish {
  return MANNEQUIN_FINISH_ORDER[count % MANNEQUIN_FINISH_ORDER.length];
}

export function createInitialMannequin(
  modelId: MannequinModelId = 'female'
): MannequinRecord {
  return {
    id: 'figure-1',
    name: 'Figure 1',
    modelId,
    locked: false,
    visible: true,
    finish: 'ivory',
    spawnOffset: [0, 0, 0],
    elevationY: 0,
    groundSnapEnabled: true,
    pinnedBones: [],
    activePosePresetId: 'contrapposto',
    proportions: { ...DEFAULT_FIGURE_PROPORTIONS },
    planarHeadEnabled: false,
    muscleLayerEnabled: false,
    muscleOpacity: 0.88,
    ...(modelId === 'z-anatomy'
      ? { zAnatomy6Layers: cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS) }
      : {}),
  };
}
