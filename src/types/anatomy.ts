export interface LayerVisibility {
  skeleton: boolean;
  muscle: boolean;
}

export const ANATOMY_LAYERS_AVAILABLE = true;

export const MANNEQUIN_MESH_NAMES = [
  'Mannequin',
  'Mannequin_1',
  'Mannequin_2',
] as const;

export const NON_POSEABLE_BONE_NAMES: readonly string[] = [
  'root',
  'index_04_leaf_l',
  'middle_04_leaf_l',
  'pinky_04_leaf_l',
  'ring_04_leaf_l',
  'thumb_04_leaf_l',
  'index_04_leaf_r',
  'middle_04_leaf_r',
  'pinky_04_leaf_r',
  'ring_04_leaf_r',
  'thumb_04_leaf_r',
  'ball_leaf_l',
  'ball_leaf_r',
];

export const NON_POSEABLE_BONE_PATTERN = /^(root|ik_|WGT-|MCH-|ORG-)|_leaf_/i;

export function isPoseableBoneName(name: string): boolean {
  return (
    name.length > 0 &&
    !NON_POSEABLE_BONE_NAMES.includes(name) &&
    !NON_POSEABLE_BONE_PATTERN.test(name)
  );
}

const FINGER_BONE_PATTERN = /^(index|middle|pinky|ring|thumb)_/i;

export function getJointHitboxRadius(boneName: string): number {
  return FINGER_BONE_PATTERN.test(boneName) ? 0.011 : 0.032;
}

export type JointsDisplayMode = 'core' | 'all' | 'hidden';

export type PoseControlMode = 'fk' | 'ik';

export type LimbIKHandleId = 'hand_l' | 'hand_r' | 'foot_l' | 'foot_r';

export type IKHandleId = LimbIKHandleId | 'pelvis' | 'chest' | 'head';

export const IK_HANDLE_ORDER: readonly IKHandleId[] = [
  'hand_l',
  'hand_r',
  'foot_l',
  'foot_r',
  'pelvis',
  'chest',
  'head',
];

export function isLimbIKHandle(
  id: IKHandleId | null | undefined
): id is LimbIKHandleId {
  return id === 'hand_l' || id === 'hand_r' || id === 'foot_l' || id === 'foot_r';
}

export type AxisKey = 'x' | 'y' | 'z';

export interface JointAngles {
  x: number;
  y: number;
  z: number;
}

export const ZERO_JOINT_ANGLES: JointAngles = { x: 0, y: 0, z: 0 };

export interface JointAngleCommand {
  boneName: string;
  angles: JointAngles;
  seq: number;
  commitHistory?: boolean;
}

export interface ElevationCommand {
  y: number;
  seq: number;
}

export interface PosePresetCommand {
  presetId: string;
  seq: number;
}

export type DampingPreset = 'soft' | 'natural' | 'heavy';

export type StudioThemeId = 'light' | 'gray' | 'dark';

export const CORE_BONE_NAMES: readonly string[] = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'Head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
];

export function isCoreBoneName(name: string): boolean {
  return CORE_BONE_NAMES.includes(name);
}

export const POSEABLE_BONE_NAMES: readonly string[] = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'Head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'index_01_l',
  'index_02_l',
  'index_03_l',
  'middle_01_l',
  'middle_02_l',
  'middle_03_l',
  'pinky_01_l',
  'pinky_02_l',
  'pinky_03_l',
  'ring_01_l',
  'ring_02_l',
  'ring_03_l',
  'thumb_01_l',
  'thumb_02_l',
  'thumb_03_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'index_01_r',
  'index_02_r',
  'index_03_r',
  'middle_01_r',
  'middle_02_r',
  'middle_03_r',
  'pinky_01_r',
  'pinky_02_r',
  'pinky_03_r',
  'ring_01_r',
  'ring_02_r',
  'ring_03_r',
  'thumb_01_r',
  'thumb_02_r',
  'thumb_03_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
];

export type CameraPreset = '1-point' | '2-point' | '3-point' | 'fisheye';

export interface CameraPresetConfig {
  id: CameraPreset;
  label: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const CAMERA_PRESETS: Record<CameraPreset, CameraPresetConfig> = {
  '1-point': {
    id: '1-point',
    label: '1-PT',
    description: 'Front elevation (1 vanishing point)',
    position: [0, 1, 6],
    target: [0, 1, 0],
    fov: 40,
  },
  '2-point': {
    id: '2-point',
    label: '2-PT',
    description: '45° eye-level turn (2 vanishing points)',
    position: [4.24, 1, 4.24],
    target: [0, 1, 0],
    fov: 40,
  },
  '3-point': {
    id: '3-point',
    label: '3-PT',
    description: 'High-angle 3/4 view (3 vanishing points)',
    position: [3.8, 3.6, 3.8],
    target: [0, 0.9, 0],
    fov: 40,
  },
  fisheye: {
    id: 'fisheye',
    label: 'Fisheye',
    description: 'Exaggerated hemispherical fisheye dome lens',
    position: [1.55, 1.55, 1.55],
    target: [0, 0.95, 0],
    fov: 95,
  },
};

export const CAMERA_PRESET_ORDER: CameraPreset[] = [
  '1-point',
  '2-point',
  '3-point',
  'fisheye',
];

export function isCameraPreset(value: string): value is CameraPreset {
  return (
    value === '1-point' ||
    value === '2-point' ||
    value === '3-point' ||
    value === 'fisheye'
  );
}

export function isCurvilinearPreset(preset: CameraPreset): boolean {
  return preset === 'fisheye';
}

export const isFisheyePreset = isCurvilinearPreset;

export type HandSide = 'l' | 'r';

export type HandGestureId =
  | 'relaxed'
  | 'open'
  | 'spread'
  | 'fist'
  | 'grab'
  | 'hold'
  | 'point'
  | 'peace'
  | 'rock'
  | 'middle-finger'
  | 'thumbs-up'
  | 'pinch';

export interface ContextualAnchor {
  kind: 'bone' | 'ik' | 'prop';
  id: string;
  mannequinId?: string;
  screenX: number;
  screenY: number;
  figureCenterScreenX?: number;
}

export type LightingPresetId = 'rembrandt' | 'chiaroscuro' | 'top-down' | 'rim';

export interface StudioLightingConfig {
  azimuth: number; // 0..360 deg
  elevation: number; // 15..85 deg
  intensity: number; // 0.4..2.8
  rimIntensity: number; // 0.0..2.4
  rimAzimuthOffset: number; // 90..270 deg
  fillIntensity: number; // 0.05..1.2
  notanEnabled: boolean;
  notanSplit: number; // 0.2..0.8
  presetId?: LightingPresetId | null;
}

export type KeyLightSettings = StudioLightingConfig;

export const DEFAULT_KEY_LIGHT: KeyLightSettings = {
  azimuth: 42,
  elevation: 48,
  intensity: 1.85,
  rimIntensity: 0.75,
  rimAzimuthOffset: 175,
  fillIntensity: 0.38,
  notanEnabled: false,
  notanSplit: 0.5,
  presetId: 'rembrandt',
};

export interface BodyMassMorphs {
  athletic: number;
  soft: number;
  slender: number;
}

export interface FigureProportions {
  headScale: number;
  shoulderWidth: number;
  torsoLength: number;
  hipWidth: number;
  limbLength: number;
  bodyMass?: BodyMassMorphs;
}

export interface ProjectedSpatialEyeMetrics {
  viewportWidth: number;
  viewportHeight: number;
  shoulderL: [number, number] | null;
  shoulderR: [number, number] | null;
  hipL: [number, number] | null;
  hipR: [number, number] | null;
  headTop: [number, number] | null;
  neckBase: [number, number] | null;
  chestCenter: [number, number] | null;
  pelvisCenter: [number, number] | null;
  footL: [number, number] | null;
  footR: [number, number] | null;
  shoulderTiltDeg: number | null;
  pelvisTiltDeg: number | null;
  torsoLeanDeg: number | null;
  bbox: { minX: number; minY: number; maxX: number; maxY: number } | null;
  aspectRatio: number | null;
}

export interface HeadRulerTick {
  headIndex: number;
  label: string;
  screenX: number;
  screenY: number;
  isMajor: boolean;
}

export interface HeadRulerMetrics {
  visible: boolean;
  headCount: number;
  headHeightMeters: number;
  standingHeightMeters: number;
  anchorX: number;
  topY: number;
  bottomY: number;
  ticks: HeadRulerTick[];
}

export type LandmarkGroupId =
  | 'c7'
  | 'sternum'
  | 'acromion'
  | 'asis'
  | 'trochanter'
  | 'olecranon'
  | 'patella'
  | 'malleolus';

export interface ProjectedLandmarkPin {
  id: string;
  groupId: LandmarkGroupId;
  number: number;
  label: string;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export type CompositionCropRatio = 'off' | '4:5' | '16:9' | '1:1' | '9:16';

export type CompositionGridType = 'off' | 'thirds' | 'cross' | 'golden';

export type ReferenceOverlayMode = 'backdrop' | 'pip';

export interface ReferenceOverlayState {
  objectUrl: string;
  filename: string;
  mode: ReferenceOverlayMode;
  opacity: number; // 0.1..0.95
  scale: number; // 0.25..1.8
  flipH: boolean;
  locked: boolean;
  offsetX: number;
  offsetY: number;
}

export interface SnapshotOptions {
  transparent: boolean;
  scale: 1 | 2;
}

export interface SnapshotResult {
  filename: string;
  width: number;
  height: number;
}

export interface SvgExportOptions {
  transparent: boolean;
}

export interface SvgExportResult {
  filename: string;
  byteLength: number;
  layerCounts: Record<string, number>;
}

export interface SnapshotBridge {
  captureSnapshot: (options: SnapshotOptions) => SnapshotResult | null;
  captureDataUrl: (
    options: SnapshotOptions
  ) => { dataUrl: string; width: number; height: number } | null;
  exportBlueprintSvg: (options: SvgExportOptions) => SvgExportResult | null;
  generateBlueprintSvgData: (
    options: SvgExportOptions
  ) => {
    svgText: string;
    width: number;
    height: number;
    layerCounts: Record<string, number>;
  } | null;
}
