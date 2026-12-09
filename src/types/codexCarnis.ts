export type PaperThemeId = 'aged-parchment' | 'indigo-plate' | 'warm-graphite';

export type SurfaceFinish3D = 'functional-ink' | 'archival-clay' | 'notan';

export type CameraControlMode = 'free' | 'locked';

export type MuscleSubgroupKey =
  | 'flexor'
  | 'extensor'
  | 'stabilizer'
  | 'spiral'
  | 'tendon';

export type Preset3DId =
  | 'full-ecorche'
  | 'skeleton-only'
  | 'xray-study'
  | 'prime-movers'
  | 'custom';

export type TechniqueKey = 'loomis' | 'bridgman' | 'vilppu';

export type JointSchematicKind =
  | 'shoulder-rhythm'
  | 'elbow-hinge'
  | 'forearm-pivot'
  | 'hip-ball'
  | 'knee-hinge'
  | 'ankle-hinge'
  | 'wrist-hinge'
  | 'neck-tilt'
  | 'thoracic-flex';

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

export type WholeBodyJointId = BoneGroupId;

export interface ConstructionStepSpec {
  step: number;
  title: string;
  subtitle: string;
}

export interface JointDofSliderSpec {
  key: string;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  defaultValue: number;
  unit: '°' | '%';
  step?: number;
  hardStopNote?: string;
  showShoulderRhythm?: boolean;
  readoutHints?: string;
}

export interface JointStudySpec {
  id: WholeBodyJointId;
  label: string;
  detailedTitle: string;
  regionLabel: string;
  shapeCue: string;
  palpationCue: string;
  posteriorNote: string;
  jointType: string;
  connectedBones: string[];
  schematicKind: JointSchematicKind;
  hardStopNote: string;
  focusBonePrimary: string;
  focusBoneSecondary?: string;
  focusYOffset?: number;
  cameraYawDeg: number;
  cameraPitchDeg: number;
  cameraDistance: number;
  studyPoseNote: string;
  sliders: JointDofSliderSpec[];
}

export type JointDofValues = Record<string, number>;

export type AllJointDofMap = Record<WholeBodyJointId, JointDofValues>;

export interface MuscleSubgroupState {
  visible: boolean;
  opacity: number;
}

export interface TwoLayerEcorcheState {
  skeletonVisible: boolean;
  skeletonOpacity: number;
  muscleVisible: boolean;
  muscleOpacity: number;
  subgroups: Record<MuscleSubgroupKey, MuscleSubgroupState>;
  finish: SurfaceFinish3D;
  activePreset: Preset3DId;
}

export interface AetherGoggle3DState {
  active: boolean;
  /** Normalized horizontal center within stage viewport (0..1) */
  nx: number;
  /** Normalized vertical center within stage viewport (0..1) */
  ny: number;
  /** 2-Layer peel depth: 0.0 = Full Surface Muscle, 0.5 = Prime Movers, 1.0 = Pure Skeleton */
  depth: number;
  /** Real-time optical WebGL camera magnification (1.0x .. 3.0x) */
  opticZoom: number;
  /** Left Leica shutter X-Ray Tri-View toggle (100% Skel + 45% Prime Movers + 18% Stabilizers) */
  xrayMode: boolean;
  /** Position lock toggle */
  pinned: boolean;
}

export interface StudyLightState {
  active: boolean;
  /** Normalized X across stage (0..1) */
  nx: number;
  /** Normalized Y across stage (0..1) */
  ny: number;
}

export interface VisualGuidesState {
  vitruvian: boolean;
  eightHead: boolean;
  joints: boolean;
}

export interface Camera3DState {
  position: [number, number, number];
  target: [number, number, number];
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
}

export interface BoundingBox2D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface SkinSliceWidths {
  headHalfW: number;
  neckHalfW: number;
  shoulderHalfW: number;
  chestHalfW: number;
  waistHalfW: number;
  pelvisHalfW: number;
  upperArmHalfW: number;
  forearmHalfW: number;
  thighHalfW: number;
  kneeHalfW: number;
  calfHalfW: number;
  ankleHalfW: number;
}

export type SilhouetteOrientation = 'front' | 'side' | 'back';

export interface ProjectedRigLandmarks {
  orientation: SilhouetteOrientation;
  crown: ProjectedPoint;
  headCenter: ProjectedPoint;
  chin: ProjectedPoint;
  neck: ProjectedPoint;
  sternalNotch: ProjectedPoint;
  chestCenter: ProjectedPoint;
  xiphoid: ProjectedPoint;
  waist: ProjectedPoint;
  pelvisCenter: ProjectedPoint;
  pubis: ProjectedPoint;
  clavicleL: ProjectedPoint;
  clavicleR: ProjectedPoint;
  shoulderL: ProjectedPoint;
  shoulderR: ProjectedPoint;
  elbowL: ProjectedPoint;
  elbowR: ProjectedPoint;
  wristL: ProjectedPoint;
  wristR: ProjectedPoint;
  handTipL: ProjectedPoint;
  handTipR: ProjectedPoint;
  hipL: ProjectedPoint;
  hipR: ProjectedPoint;
  kneeL: ProjectedPoint;
  kneeR: ProjectedPoint;
  ankleL: ProjectedPoint;
  ankleR: ProjectedPoint;
  footTipL: ProjectedPoint;
  footTipR: ProjectedPoint;
  scapulaL: ProjectedPoint;
  scapulaR: ProjectedPoint;
  skinBounds: BoundingBox2D;
  skeletonBounds: BoundingBox2D;
  skinSlices: SkinSliceWidths;
}

export interface ProjectedJointPin {
  id: string;
  boneId: WholeBodyJointId;
  x: number;
  y: number;
  label: string;
}

export interface ProjectedStageOverlay {
  width: number;
  height: number;
  landmarks: ProjectedRigLandmarks;
  pins: ProjectedJointPin[];
  crownY: number;
  solesY: number;
  centerX: number;
  umbilicusY: number;
  vitruvianRadius: number;
  yawDeg: number;
  pitchDeg: number;
}
