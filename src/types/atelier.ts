import type {
  CameraPreset,
  FigureProportions,
  HandGestureId,
  StudioThemeId,
} from '@/types/anatomy';
import type { PadPaperTone, PadStroke } from '@/types/pad';
import type { MannequinFinish, ZAnatomyLayerPresetId } from '@/types/scene';
import type { MannequinModelId } from '@/data/modelCatalog';

import type { PoseMeshEnvelope } from '@/types/poseIO';

export type AtelierStageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const ATELIER_STAGE_NUMBERS: readonly AtelierStageNumber[] = [
  1, 2, 3, 4, 5, 6, 7,
];

export type AtelierPaperThemeId = 'warm-vellum' | 'toned-tan' | 'studio-slate';

export interface AtelierPaperPalette {
  id: AtelierPaperThemeId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  bgHex: string;
  bgGradient: string;
  vignetteShadow: string;
  plateFill: string;
  plateSideFill: string;
  plateTopFill: string;
  colEraseBlue: string;
  sanguineChalk: string;
  graphiteInk: string;
  whiteChalk: string;
  accentAmber: string;
  labelBg: string;
  isLightPaper: boolean;
  useMultiplyBlend: boolean;
  padBgOverrideHex: string;
}

export const ATELIER_STAGE_DISCIPLINE_LABELS: Record<
  AtelierStageNumber,
  string
> = {
  1: '01 POSTURE & PLUMB',
  2: '02 LOOMIS 8-HEAD',
  3: '03 STRUCTURAL SKELETON',
  4: '04 OCCLUDED 3D VOLUMES',
  5: '05 MUSCLE CUSHIONS',
  6: '06 SURFACE & TENDONS',
  7: '07 HEROIC EXAGGERATION',
};

export interface AtelierStageMeta {
  stage: AtelierStageNumber;
  code: string;
  shortLabel: string;
  tabLabel: string;
  fullTitle: string;
  methodTag: string;
}

export const ATELIER_STAGE_META: readonly AtelierStageMeta[] = [
  {
    stage: 1,
    code: '01',
    shortLabel: 'STICK',
    tabLabel: '01 · Stick',
    fullTitle: 'Stick Posture & Line of Action',
    methodTag: 'Rhythm & Gesture Balance',
  },
  {
    stage: 2,
    code: '02',
    shortLabel: 'LOOMIS',
    tabLabel: '02 · Loomis',
    fullTitle: 'Loomis 8-Head & Simplified Skeleton',
    methodTag: 'Egg Thorax, Bucket Pelvis & Clavicles',
  },
  {
    stage: 3,
    code: '03',
    shortLabel: 'SKELETON',
    tabLabel: '03 · Real Bone',
    fullTitle: 'Realistic Structural Skeleton',
    methodTag: 'Landmarks, Radius Cross & Q-Angle',
  },
  {
    stage: 4,
    code: '04',
    shortLabel: '3D BOXES',
    tabLabel: '04 · 3D Boxes',
    fullTitle: 'Occluded Perspective Boxes & Chain-Links',
    methodTag: 'Robo-Bean Torso & Cylindrical Limbs',
  },
  {
    stage: 5,
    code: '05',
    shortLabel: 'CUSHIONS',
    tabLabel: '05 · Cushions',
    fullTitle: 'Simplified Functional Muscle Cushions',
    methodTag: 'Pull / Squash vs. Stretch Primitives',
  },
  {
    stage: 6,
    code: '06',
    shortLabel: 'REALISTIC',
    tabLabel: '06 · Surface',
    fullTitle: 'Realistic Surface & Functional Musculature',
    methodTag: 'Single-Rig Warm Clay ↔ 6-Color Musculature',
  },
  {
    stage: 7,
    code: '07',
    shortLabel: 'HEROIC',
    tabLabel: '07 · Exaggerate',
    fullTitle: 'Controlled Heroic & Character Exaggeration',
    methodTag: 'Big-Medium-Small Design on Bony Pins',
  },
];

export type AtelierMode = 'watch' | 'trace' | 'spread';

export type AtelierUnitId =
  | 'unit-1-foundations'
  | 'unit-2-core'
  | 'unit-3-shoulder'
  | 'unit-4-arm-hand'
  | 'unit-5-leg-foot'
  | 'unit-6-master';

export type AtelierExaggerationStyle =
  | 'heroic-v'
  | 'powerhouse'
  | 'slender-stylized';

export type AtelierFocusLandmark =
  | 'full'
  | 'torso'
  | 'shoulder'
  | 'arm-hand'
  | 'leg-foot'
  | 'head-neck';

export interface AtelierStagePrompt {
  stage: AtelierStageNumber;
  coachPrompt: string;
  watchNote: string;
  spreadNote: string;
  focusAnchor: string;
  supportsFemaleToggle?: boolean;
}

export interface AtelierSessionSpec {
  id: string;
  number: number;
  unitId: AtelierUnitId;
  title: string;
  subtitle: string;
  poseId: string;
  cameraView: CameraPreset;
  handGestureLeft?: HandGestureId;
  handGestureRight?: HandGestureId;
  defaultExaggerationStyle: AtelierExaggerationStyle;
  focusLandmark: AtelierFocusLandmark;
  tags: readonly string[];
  stagePrompts: Record<AtelierStageNumber, AtelierStagePrompt>;
}

export interface AtelierUnitSpec {
  id: AtelierUnitId;
  number: string;
  title: string;
  subtitle: string;
  sessionIds: readonly string[];
}

export interface AtelierProjectedPoint {
  id: string;
  x: number;
  y: number;
  depth: number;
  visible: boolean;
}

export interface AtelierSkeletonProjection {
  width: number;
  height: number;
  headHeightPx: number;
  shoulderWidthPx: number;
  hipWidthPx: number;
  torsoAngleRad: number;
  figureCenterX: number;
  topY: number;
  bottomY: number;
  crownScreenY: number;
  soleScreenY: number;
  envelope: PoseMeshEnvelope | null;
  points: {
    crown: AtelierProjectedPoint;
    brow: AtelierProjectedPoint;
    chin: AtelierProjectedPoint;
    c7: AtelierProjectedPoint;
    sternalNotch: AtelierProjectedPoint;
    clavicleL: AtelierProjectedPoint;
    clavicleR: AtelierProjectedPoint;
    shoulderL: AtelierProjectedPoint;
    shoulderR: AtelierProjectedPoint;
    elbowL: AtelierProjectedPoint;
    elbowR: AtelierProjectedPoint;
    wristL: AtelierProjectedPoint;
    wristR: AtelierProjectedPoint;
    fingertipL: AtelierProjectedPoint;
    fingertipR: AtelierProjectedPoint;
    ribCenter: AtelierProjectedPoint;
    costalArch: AtelierProjectedPoint;
    waist: AtelierProjectedPoint;
    pelvisCenter: AtelierProjectedPoint;
    asisL: AtelierProjectedPoint;
    asisR: AtelierProjectedPoint;
    hipL: AtelierProjectedPoint;
    hipR: AtelierProjectedPoint;
    kneeL: AtelierProjectedPoint;
    kneeR: AtelierProjectedPoint;
    ankleL: AtelierProjectedPoint;
    ankleR: AtelierProjectedPoint;
    heelL: AtelierProjectedPoint;
    heelR: AtelierProjectedPoint;
    toeL: AtelierProjectedPoint;
    toeR: AtelierProjectedPoint;
  };
}

export interface HairlineFacePolygon {
  id: string;
  points: ReadonlyArray<{ x: number; y: number }>;
  depth: number;
  tone: 'plate' | 'plate-side' | 'plate-top' | 'bone' | 'pelvis' | 'cylinder';
  strokeColor: string;
  strokeWidth: number;
  ticks?: ReadonlyArray<{ x1: number; y1: number; x2: number; y2: number }>;
}

export interface HairlineOccludedSolid {
  id: string;
  averageDepth: number;
  faces: readonly HairlineFacePolygon[];
  t0: number;
  t1: number;
}

export type HumanDraftsmanStrokeKind =
  | 'ribbon'
  | 'hairline'
  | 'ellipse'
  | 'arrow'
  | 'tick'
  | 'label';

export interface HumanDraftsmanStroke {
  id: string;
  kind: HumanDraftsmanStrokeKind;
  d: string;
  approxLength: number;
  color: string;
  opacity: number;
  strokeWidth: number;
  isFilledRibbon?: boolean;
  dashed?: boolean;
  pigment?: 'blue' | 'sanguine' | 'graphite' | 'white-chalk' | 'amber';
  arrowHeadD?: string;
  text?: string;
  textPos?: { x: number; y: number };
  textAnchor?: 'start' | 'end' | 'middle';
  fontSize?: number;
  pinPt?: { x: number; y: number; r?: number; fill?: string };
  layer: 'underdrawing' | 'structure' | 'muscle' | 'callout';
  t0: number;
  t1: number;
}

export interface AtelierDraftsmanFrame {
  solids: readonly HairlineOccludedSolid[];
  strokes: readonly HumanDraftsmanStroke[];
  anchorScreenPt: { x: number; y: number } | null;
  palette: {
    plateFill: string;
    plateSideFill: string;
    plateTopFill: string;
    graphiteHex: string;
    colEraseBlueHex: string;
    sanguineHex: string;
    whiteChalkHex: string;
    amberAccentHex: string;
    labelBg: string;
    useMultiplyBlend: boolean;
    isLightPaper: boolean;
  };
}

export interface AtelierStageLayerSnapshot {
  key: string;
  sessionId: string;
  stage: AtelierStageNumber;
  updatedAt: number;
  strokes: PadStroke[];
  paperTone: PadPaperTone;
  eyeScore: number | null;
  viewportAspect: number;
  underlayDataUrl: string | null;
}

export interface AtelierProgressState {
  completedStages: Record<string, AtelierStageNumber[]>;
  lastSessionId: string;
  lastStage: AtelierStageNumber;
  lastMode: AtelierMode;
  streakDays: number;
  lastPracticedDay: string | null;
}

export interface AtelierStage3DConfig {
  primaryModelId: MannequinModelId;
  primaryFinish: MannequinFinish;
  primarySurfaceOpacity: number;
  primaryShaderMode?: 'off' | 'gesso-wash' | 'ivory-bone' | 'clay-heroic';
  zAnatomyClayBlend?: number;
  primaryProportions: FigureProportions;
  sideBySideModelId?: MannequinModelId;
  secondaryModelId?: MannequinModelId;
  secondaryFinish?: MannequinFinish;
  secondarySurfaceOpacity?: number;
  zAnatomyPreset?: ZAnatomyLayerPresetId;
  poseId: string;
  cameraView: CameraPreset;
  cameraFocusTarget?: AtelierFocusLandmark;
  handGestureLeft?: HandGestureId;
  handGestureRight?: HandGestureId;
  drawingStyle: 'off' | 'planar' | 'comic-ink';
  constructiveMode: 'off' | 'overlay' | 'only';
  showHeadRuler: boolean;
  notanEnabled: boolean;
}

export interface AtelierActiveSessionState {
  sessionId: string;
  stage: AtelierStageNumber;
  mode: AtelierMode;
  paperTheme: AtelierPaperThemeId;
  scrubberProgress: number;
  isPlayingPen: boolean;
  penSpeed: 0.5 | 1 | 2;
  ghostPrevStage: boolean;
  femaleComparison: boolean;
  stage6XRayBlend: number;
  stage6SideBySide: boolean;
  exaggerationStyle: AtelierExaggerationStyle;
  themeOverride?: StudioThemeId;
}
