export type PlateId = 'plate-1' | 'plate-2' | 'plate-3';
export type AngleId = 'front' | 'three-quarter' | 'back' | 'foreshortened';
export type PaperTheme = 'aged-vellum' | 'indigo-blueprint' | 'warm-graphite';
export type LoupeMode = 'xray' | 'edge-hierarchy' | 'notan' | 'caliper';
export type TechniqueKey = 'loomis' | 'bridgman' | 'vilppu';
export type PhysiqueMorph = 'lean' | 'fuller' | 'aging';
export type GravityLoad = 'relaxed' | 'heavy';
export type PencilGameMode = 'off' | 'blind-xray' | 'autopsy';

export type PlateAssetKey =
  | 'skin_detailed'
  | 'skin_simple'
  | 'muscle_detailed'
  | 'muscle_simple'
  | 'skeleton_detailed'
  | 'skeleton_simple'
  | 'normal'
  | 'edge_map'
  | 'archive_1890';

export interface NormalizedPoint {
  x: number; // 0..1000
  y: number; // 0..1000
}

export interface BonyLandmarkPin {
  id: string;
  name: string;
  groupName: string;
  x: number;
  y: number;
  angles: AngleId[];
  palpationCue: string;
  edgeType: 'bone-hard' | 'muscle-firm' | 'fat-soft';
  invariant: boolean;
}

export interface JointControlSpec {
  id: 'elevation' | 'elbow' | 'pronation';
  label: string;
  minDeg: number;
  maxDeg: number;
  defaultDeg: number;
  hardStopSide: 'min' | 'max';
  hardStopDeg: number;
  hardStopMessage: string;
  pivot: NormalizedPoint;
  arcRadius: number;
}

export interface CrossSectionCompartment {
  id: string;
  name: string;
  groupName: string;
  color: string;
  path: string; // SVG path in 0..200 viewBox
  isBone?: boolean;
  isFat?: boolean;
}

export interface CrossSectionSlice {
  id: string;
  label: string;
  yNormalized: number; // 0..1000 horizontal slice Y line
  xStart: number;
  xEnd: number;
  clinicalNote: string;
  compartments: CrossSectionCompartment[];
}

export interface ForensicTrap {
  id: string;
  plateId: PlateId;
  title: string;
  lieSummary: string;
  truthSummary: string;
  hotspot: {
    x: number;
    y: number;
    radius: number;
  };
  defaultDof: {
    elevationDeg: number;
    elbowDeg: number;
    pronationDeg: number;
  };
}

export interface AngleFrameSpec {
  id: AngleId;
  label: string;
  assets: Partial<Record<PlateAssetKey, string>>;
}

export interface PlateSpec {
  id: PlateId;
  numeral: 'I' | 'II' | 'III';
  title: string;
  subtitle: string;
  biomechanicalFocus: string;
  angles: AngleFrameSpec[];
  defaultAngle: AngleId;
  joints: JointControlSpec[];
  landmarks: BonyLandmarkPin[];
  crossSections: CrossSectionSlice[];
  forensicTrap: ForensicTrap | null;
  supportsFleshMorph?: boolean;
  supportsGravityLoad?: boolean;
  supportsTendonHarp?: boolean;
  supportsJointCascade?: boolean;
  isMasterDuelArena?: boolean;
}

export interface PackManifest {
  id: string;
  name: string;
  latinSubtitle: string;
  version: string;
  coordinateSpace: {
    width: number;
    height: number;
  };
  targetPlateResolution: number;
  plates: PlateSpec[];
}

export interface RegionRegistryEntry {
  id: string;
  name: string;
  latinTitle: string;
  plateCount: number;
  status: 'active' | 'drop-in-slot';
  manifestUrl: string;
  summary: string;
}

export interface LoupeState {
  x: number; // 0..1000
  y: number; // 0..1000
  radius: number; // in 0..1000 normalized units
  depth: number; // 0.0 (Skin) -> 0.5 (Muscle) -> 1.0 (Skeleton)
  feather: number; // 0.0 -> 1.0 opacity feathering
  formDial: number; // 0 (Simplified) -> 100 (Detailed)
  mode: LoupeMode;
  pinned: boolean;
  activeSliceId: string | null;
}

export interface LampState {
  x: number; // 0..1000
  y: number; // 0..1000
  active: boolean; // false = parked at corner neutral study light
}

export interface DofState {
  elevationDeg: number; // 0..180 (Plate I)
  elbowDeg: number; // 0..145 (Plate II)
  pronationDeg: number; // 0..90 (Plate II: 0=Supinated, 45=Mid-Hammer, 90=Pronated)
}

export interface TechniqueOverlayState {
  active: TechniqueKey | null;
  masterDuel: boolean;
  duelLayout: 'side-by-side' | 'ghost-overlay';
  duelStep: number; // 1..5
  remixActive: boolean;
  remixPair: [TechniqueKey, TechniqueKey];
  remixOpacity: [number, number]; // 0..1
}

export interface RemixRecipe {
  id: string;
  name: string;
  pair: [TechniqueKey, TechniqueKey];
  opacity: [number, number];
  createdAt: string;
}

export interface ClippedSheet {
  id: string;
  label: string;
  createdAt: string;
  thumbnailDataUrl: string;
  regionId: string;
  plateId: PlateId;
  angle: AngleId;
  dof: DofState;
  loupe: LoupeState;
  lamp: LampState;
  physique: PhysiqueMorph;
  gravity: GravityLoad;
  technique: TechniqueOverlayState;
  stageMode?: StageViewMode;
  state3d?: {
    cameraFocus: CameraFocus3D;
    camera?: Camera3DState;
    layers: Layer3DState;
  };
}

export type StageViewMode = '2.5d' | '3d';
export type Palette3DMode = 'functional-ink' | 'archival-clay';
export type CameraFocus3D = 'full-body' | 'plate-1' | 'plate-2' | 'plate-3';
export type MuscleSubgroupKey = 'flexor' | 'extensor' | 'stabilizer' | 'spiral' | 'tendon';
export type Preset3DId =
  | 'full-ecorche'
  | 'skeleton-only'
  | 'xray-study'
  | 'prime-movers'
  | 'custom';

export type MuscleSubgroupState = Record<
  MuscleSubgroupKey,
  { visible: boolean; opacity: number }
>;

export interface Layer3DState {
  skeletonVisible: boolean;
  skeletonOpacity: number;
  muscleVisible: boolean;
  muscleOpacity: number;
  subgroups: MuscleSubgroupState;
  paletteMode: Palette3DMode;
  activePreset: Preset3DId;
}

export interface Camera3DState {
  position: [number, number, number];
  target: [number, number, number];
}

export interface WaxSealRecord {
  plateId: PlateId;
  bestAccuracy: number;
  earnedAt: string;
}

export interface LoadedPlateAssets {
  images: Partial<Record<PlateAssetKey, HTMLImageElement>>;
  availableKeys: PlateAssetKey[];
}

export interface TechniqueStroke {
  id: string;
  step: number; // 1..5
  d: string;
  strokeColor: string;
  strokeWidth: number;
  dashArray?: string;
  opacity?: number;
  marginNote: string;
}

export interface TechniqueSpec {
  key: TechniqueKey;
  name: string;
  shortTitle: string;
  era: string;
  philosophy: string;
  signaturePrimitives: string[];
  clinicalWhisper: string;
  accentColor: string;
  stepLabels: [string, string, string, string, string];
  plateStrokes: Record<PlateId, TechniqueStroke[]>;
}

/* ==========================================================================
 * Iteration 1 — Full-Body Historical Parchment & Simplified Interactive Skeleton
 * ========================================================================== */

export type BoneGroupId =
  | 'cranium'
  | 'clavicle'
  | 'ribcage'
  | 'spine'
  | 'humerus'
  | 'radius-ulna'
  | 'hands'
  | 'pelvis'
  | 'femur'
  | 'patella'
  | 'tibia-fibula'
  | 'feet';

export type SkeletonViewAngle = 'front' | 'side' | 'back';
export type BaseAnatomyLayer = 'skeleton' | 'muscle' | 'skin' | 'all3';
export type DetailLevel = 'simplified' | 'detailed';

export type JointSchematicKind =
  | 'neck-tilt'
  | 'shoulder-rhythm'
  | 'thoracic-flex'
  | 'elbow-hinge'
  | 'forearm-pivot'
  | 'wrist-hinge'
  | 'hip-ball'
  | 'knee-hinge'
  | 'ankle-hinge';

export interface BoneJointConnection {
  id: string;
  name: string;
  connectedBones: string[];
  jointType: string;
  minDeg: number;
  maxDeg: number;
  defaultDeg: number;
  hardStopNote: string;
  schematicKind: JointSchematicKind;
}

export interface BoneGroupSpec {
  id: BoneGroupId;
  simplifiedName: string;
  detailedName: string;
  regionLabel: string;
  shapeCue: string;
  posteriorNote: string;
  palpationCue: string;
  calloutAnchorFront: NormalizedPoint;
  calloutAnchorSide: NormalizedPoint;
  calloutAnchorBack: NormalizedPoint;
  labelSide: 'left' | 'right';
  jointConnections: BoneJointConnection[];
  miniDiagramCaption: string;
}

export interface ConstructionStepSpec {
  step: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
}

export interface XRayGoggleState {
  active: boolean;
  x: number; // SVG viewBox X
  y: number; // SVG viewBox Y
  radius: number;
  depth: number; // 0.0 (Skin) -> 0.5 (Muscle) -> 1.0 (Skeleton)
  triLayerMode: boolean; // Simultaneous 3-layer concentric inspection mode
  opticZoom: number; // 1.0..3.0 optical lens magnification
  pinned: boolean;
}
