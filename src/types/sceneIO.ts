import type { MannequinModelId } from '@/data/modelCatalog';
import type {
  CameraPreset,
  CompositionCropRatio,
  CompositionGridType,
  DampingPreset,
  FigureProportions,
  KeyLightSettings,
  PoseControlMode,
  StudioThemeId,
} from '@/types/anatomy';
import type { StudioDrawingConfig } from '@/types/drawing';
import type { ParsePoseResult, PoseSnapshot, Vec3Tuple } from '@/types/poseIO';
import type { StudioProp } from '@/types/props';
import type {
  MannequinFinish,
  ZAnatomy6LayerState,
  ZAnatomyLayerState,
} from '@/types/scene';

export const SCENE_AUTOSAVE_STORAGE_KEY = 'mortal-mesh:autosave:v1';
export const MAX_CAMERA_BOOKMARKS = 8;

export interface CameraViewState {
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export interface CameraBookmark {
  id: string;
  name: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export interface CameraBridge {
  getView: () => CameraViewState | null;
  setView: (view: CameraViewState, animate?: boolean) => void;
  invalidateView: () => void;
}

export interface SerializedMannequin {
  id: string;
  name: string;
  modelId?: MannequinModelId;
  finish: MannequinFinish;
  locked: boolean;
  visible: boolean;
  spawnOffset: Vec3Tuple;
  activePosePresetId: string | null;
  proportions?: FigureProportions;
  planarHeadEnabled?: boolean;
  muscleLayerEnabled?: boolean;
  muscleOpacity?: number;
  zAnatomyLayers?: ZAnatomyLayerState;
  zAnatomy6Layers?: ZAnatomy6LayerState;
  pose: PoseSnapshot;
}

export interface SerializedStudioSettings {
  theme: StudioThemeId;
  groundEnabled: boolean;
  gravityEnabled: boolean;
  gravityDamping: DampingPreset;
  jointLimitsEnabled: boolean;
  controlMode: PoseControlMode;
  keyLight: KeyLightSettings;
  perspectiveMode?: CameraPreset;
  lensCurvature?: number;
  showPerspectiveGuides?: boolean;
  showHeadRuler?: boolean;
  compositionCrop?: CompositionCropRatio;
  compositionGrid?: CompositionGridType;
  goldenSpiralFlip?: boolean;
  drawing?: StudioDrawingConfig;
}

export interface MortalMeshSceneFile {
  app: 'mortal-mesh-scene';
  version: 1;
  name: string;
  exportedAt: string;
  mannequins: SerializedMannequin[];
  activeMannequinId: string;
  props: StudioProp[];
  studio: SerializedStudioSettings;
  camera: CameraViewState;
  bookmarks: CameraBookmark[];
}

export type ParseSceneResult =
  | { ok: true; file: MortalMeshSceneFile }
  | { ok: false; error: string };

export type ParseSceneOrPoseResult =
  | { ok: true; kind: 'scene'; file: MortalMeshSceneFile }
  | { ok: true; kind: 'pose'; file: Extract<ParsePoseResult, { ok: true }>['file'] }
  | { ok: false; error: string };
