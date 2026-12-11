import type { JointAngles } from '@/types/anatomy';
import type { MannequinModelId } from '@/data/modelCatalog';
import type { ConstructiveMode, DrawingStyleId } from '@/types/drawing';
import type { PadDocumentV1 } from '@/types/pad';
import type { ZAnatomyLayerKey } from '@/types/scene';

/** Live 4-step "Living Machine Plate" progression within Codex. */
export type CodexVisualStep = 1 | 2 | 3 | 4;

export interface CodexVisualStepMeta {
  step: CodexVisualStep;
  shortLabel: string;
  label: string;
  constructiveMode: ConstructiveMode;
  drawingStyle: DrawingStyleId;
  description: string;
}

export const CODEX_VISUAL_STEPS: ReadonlyArray<CodexVisualStepMeta> = [
  {
    step: 1,
    shortLabel: '1. Shape',
    label: '1. Shape',
    constructiveMode: 'only',
    drawingStyle: 'off',
    description: 'Pure 3D primitives & big-mass proportions with zero anatomical noise.',
  },
  {
    step: 2,
    shortLabel: '2. Red Bones',
    label: '2. Red Bones',
    constructiveMode: 'off',
    drawingStyle: 'skeleton-sheet',
    description: '28 vermilion bony GPS pins, 3-color spine & Red/Blue paired limbs.',
  },
  {
    step: 3,
    shortLabel: '3. Color Wrap',
    label: '3. Color Wrap',
    constructiveMode: 'off',
    drawingStyle: 'off',
    description: 'Functional Flexor/Extensor/Spiral/Apricot fat-pad wrapping & Coin-Stack rings.',
  },
  {
    step: 4,
    shortLabel: '4. Ink & Edge',
    label: '4. Ink & Edge',
    constructiveMode: 'off',
    drawingStyle: 'comic-ink',
    description: 'Asymmetric cast shadow, directional terminator & crisp studio ink lines.',
  },
];

/** Five procedural 2D Pad interactive lab engines built for Codex. */
export type CodexLabTemplateId =
  | 'zone-ab-recall'
  | 'rubber-band-puzzle'
  | 'forensic-fix-it'
  | 'turnaround-grid'
  | 'pin-gps-drop';

/** Five progressive parts of "The Living Machine". */
export type CodexPartId = 'I' | 'II' | 'III' | 'IV' | 'V';

export type CodexLessonStepId =
  | 'concept'
  | 'mechanics'
  | 'states'
  | 'forensic'
  | 'palpation';

export interface CodexLessonStepMeta {
  id: CodexLessonStepId;
  number: 1 | 2 | 3 | 4 | 5;
  shortLabel: string;
  label: string;
}

export const CODEX_LESSON_STEPS: ReadonlyArray<CodexLessonStepMeta> = [
  { id: 'concept', number: 1, shortLabel: '01 Hook', label: '01. Visual Secret' },
  { id: 'mechanics', number: 2, shortLabel: '02 Cable', label: '02. Pull the Cable' },
  { id: 'states', number: 3, shortLabel: '03 Sniper', label: '03. Landmark Sniper' },
  { id: 'forensic', number: 4, shortLabel: '04 Redline', label: '04. Redline Snap' },
  { id: 'palpation', number: 5, shortLabel: '05 Draw', label: '05. 60s Draw-Over' },
];

export type CodexBeatKind = 'hook' | 'cable' | 'redline' | 'sniper' | 'draw';

export interface CodexBeatMeta {
  index: 1 | 2 | 3 | 4 | 5;
  beat: CodexBeatKind;
  stepId: CodexLessonStepId;
  shortLabel: string;
  title: string;
}

export const CODEX_BEATS: ReadonlyArray<CodexBeatMeta> = [
  { index: 1, beat: 'hook', stepId: 'concept', shortLabel: 'HOOK', title: 'Visual Secret' },
  { index: 2, beat: 'cable', stepId: 'mechanics', shortLabel: 'CABLE', title: 'Pull the Cable' },
  { index: 3, beat: 'redline', stepId: 'forensic', shortLabel: 'REDLINE', title: 'Redline Snap' },
  { index: 4, beat: 'sniper', stepId: 'states', shortLabel: 'SNIPER', title: 'Landmark Sniper' },
  { index: 5, beat: 'draw', stepId: 'palpation', shortLabel: 'DRAW', title: '60s Draw-Over' },
];

export function beatForLessonStep(stepId: CodexLessonStepId): CodexBeatMeta {
  return CODEX_BEATS.find((b) => b.stepId === stepId) ?? CODEX_BEATS[0];
}

export function lessonStepForBeat(beat: CodexBeatKind): CodexLessonStepId {
  return CODEX_BEATS.find((b) => b.beat === beat)?.stepId ?? 'concept';
}

export type EcorcheBeatMode =
  | 'spotlight-prime'
  | 'xray-bone'
  | 'notan-edge'
  | 'full'
  | 'clay';

export interface EcorcheCameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export interface GuruForceCableSpec {
  id: string;
  label: string;
  originBone: string;
  insertionBone: string;
  originOffset?: [number, number, number];
  insertionOffset?: [number, number, number];
  colorHex?: string;
}

export type GuruShapePrimitiveKind =
  | 'robo-bean'
  | 'clavicle-handlebar'
  | 'scapula-wedge'
  | 't-junction-arc'
  | 'forearm-x-cross'
  | 'coin-stack-rings'
  | 'pelvis-tilt-wedge'
  | 'ankle-slant-bar'
  | 'quad-wedge'
  | 'spine-s-curve'
  | 'neck-v-sling'
  | 'hand-wedge'
  | 'head-loomis-axis'
  | 'ribcage-egg'
  | 'value-notan-arc';

export interface GuruRedlineVectorSpec {
  labelLie: string;
  labelFix: string;
  fromBone: string;
  toBone: string;
  fromOffset?: [number, number, number];
  toOffset?: [number, number, number];
  mode: 'parallel-lie' | 'flat-bar' | 'stiff-stack' | 'broken-axis';
}

export interface GuruShorthandSpec {
  cables: GuruForceCableSpec[];
  primitiveKind: GuruShapePrimitiveKind;
  primitiveBones: string[];
  redline: GuruRedlineVectorSpec;
}

export interface RedlineSnapChallenge {
  cluePrompt: string;
  snapRule: string;
  targetBoneName: string;
  targetLabel: string;
  trapAngles: Record<string, JointAngles>;
  fixAngles: Record<string, JointAngles>;
  disableCouplingOnTrap?: boolean;
}

export interface LandmarkSniperTarget {
  prompt: string;
  targetName: string;
  boneName: string;
  boneOffset?: [number, number, number];
  landmarkPinNumber?: number;
  cameraView: EcorcheCameraPreset;
  visualMode: 'xray-bone' | 'clay';
  highlightLayer: ZAnatomyLayerKey;
  hitCaption: string;
}

export interface DrawOverMissionSpec {
  prompt: string;
  pencilHex: string;
  strokesGoal: number;
  tip: string;
}

export interface CodexReelSpec {
  chapterId: CodexChapterId;
  hookPrompt: string;
  hookFocusBone: string;
  cablePrompt: string;
  cableTargetBone: string;
  cableTargetDelta: number;
  redline: RedlineSnapChallenge;
  sniper: LandmarkSniperTarget;
  draw: DrawOverMissionSpec;
  shorthand: GuruShorthandSpec;
}

export type CodexChapterMode = 'learn' | 'practice';

export type CodexForensicToggle = 'trap' | 'fix';

export type CodexSchematicId =
  | 'edge-hierarchy'
  | 'synovial-joints-rom'
  | '28-pins-map'
  | 'spine-3-color'
  | 'clavicle-handlebar'
  | 'tmj-hinge-glide'
  | 'scapulohumeral-2-1'
  | 'radius-ulna-crossover'
  | 'hand-mitt-webbing'
  | 'pelvis-q-angle'
  | 'knee-screw-home-triad'
  | 'ankle-mortise-tripod'
  | 'kinetic-chain-spiral'
  | 'coin-stack-t-junctions'
  | 'rule-of-30-notan';

export type CodexChapterId =
  | 'ch-01'
  | 'ch-02'
  | 'ch-03'
  | 'ch-04'
  | 'ch-05'
  | 'ch-06'
  | 'ch-07'
  | 'ch-08'
  | 'ch-09'
  | 'ch-10'
  | 'ch-11'
  | 'ch-12'
  | 'ch-13'
  | 'ch-14'
  | 'ch-15';

export type CodexSheetId =
  | 'sheet-01'
  | 'sheet-02'
  | 'sheet-03'
  | 'sheet-04'
  | 'sheet-05'
  | 'sheet-06'
  | 'sheet-07'
  | 'sheet-08'
  | 'sheet-09'
  | 'sheet-10'
  | 'sheet-11';

export type CodexScrubberKind =
  | 'shoulder-elevation'
  | 'forearm-pronation'
  | 'knee-flexion'
  | 'torso-twist'
  | 'rib-pelvis-tilt'
  | 'neck-gaze'
  | 'fisheye-coin-stack'
  | 'body-mass-notan';

export type CodexViewSnapId =
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'iso-front-right'
  | 'iso-back-left';

export interface CodexPinSpec {
  /** Numbered bony landmark pin 1..28. */
  number: number;
  id: string;
  shortLabel: string;
  fullName: string;
  region: 'head-neck' | 'torso' | 'shoulder-arm' | 'pelvis-leg' | 'hand-foot';
  view: 'anterior' | 'posterior' | 'lateral' | 'all';
  palpationHint: string;
}

export interface CodexTurnaroundPanelSpec {
  id: string;
  panelNumber: number;
  label: string;
  viewSnap: CodexViewSnapId;
  caption: string;
}

export interface CodexRubberBandAnchor {
  id: string;
  label: string;
  kind: 'origin' | 'insertion' | 'tendon' | 'fat-pad';
  side: 'l' | 'r' | 'c';
  /** Canonical bone or anatomical anchor name used by ConstructiveOverlay / PoseBridge. */
  anchorKey: string;
  localOffset: [number, number, number];
}

export interface CodexForensicTrapSpec {
  id: string;
  title: string;
  wrongCue: string;
  fixCue: string;
  brokenPose: Record<string, JointAngles>;
  fixedPose: Record<string, JointAngles>;
}

/**
 * Shared 3D Living-Machine overlay configuration passed down through
 * StudioCanvas -> AnatomyModel -> ConstructiveOverlay / MuscleEnvelopesOverlay / JointArcGizmo.
 */
export interface CodexVisualConfig {
  enabled: boolean;
  activeStep: CodexVisualStep;
  show28Pins: boolean;
  activePinSubset: number[] | null;
  showThreeColorSpine: boolean;
  showRedBlueBonePairs: boolean;
  showDepthRings: boolean;
  showRubberBandGuides: boolean;
  activeRubberBandChapter: CodexChapterId | null;
  showFatPads: boolean;
  functionalMuscleColors: boolean;
  kineticCoupling2to1: boolean;
  showClinicalJointCues: boolean;
  blindRecallCurtain: boolean;
  /** Layer-2 sculpted Écorché `.glb` upgrade active in Phase 26. */
  layer2MuscleModelId: MannequinModelId | null;
  hasSculptedEcorche: boolean;
}

export const DEFAULT_CODEX_VISUAL_CONFIG: CodexVisualConfig = {
  enabled: false,
  activeStep: 1,
  show28Pins: false,
  activePinSubset: null,
  showThreeColorSpine: false,
  showRedBlueBonePairs: false,
  showDepthRings: false,
  showRubberBandGuides: false,
  activeRubberBandChapter: null,
  showFatPads: false,
  functionalMuscleColors: false,
  kineticCoupling2to1: false,
  showClinicalJointCues: false,
  blindRecallCurtain: false,
  layer2MuscleModelId: 'z-anatomy',
  hasSculptedEcorche: true,
};

export interface CodexScrubberSpec {
  kind: CodexScrubberKind;
  label: string;
  unit: string;
  min: number;
  max: number;
  defaultValue: number;
  step?: number;
  liveNote: string;
}

export interface CodexChapterSpec {
  id: CodexChapterId;
  number: number;
  part: CodexPartId;
  partTitle: string;
  title: string;
  subtitle: string;
  freePreview: boolean;
  durationMin: number;
  hookOneLiner: string;
  palpation30s: string;
  pocketMicroBrief: string;
  focusRegions: string[];
  systemTag: string;
  hubTakeaway: string;
  regionalCamera: EcorcheCameraPreset;
  primaryLayers: ZAnatomyLayerKey[];
  schematicId: CodexSchematicId;
  recommendedModelId: MannequinModelId;
  presetPoseId: string;
  initialView: CodexViewSnapId;
  defaultStep: CodexVisualStep;
  scrubber: CodexScrubberSpec;
  labTemplate: CodexLabTemplateId;
  labPrompt: string;
  pinNumbers: number[];
  turnaroundPanels?: CodexTurnaroundPanelSpec[];
  forensicTrap?: CodexForensicTrapSpec;
  visualFlags: Partial<CodexVisualConfig>;
  keyTakeaways: string[];
}

export interface CodexStudioSheetSpec {
  id: CodexSheetId;
  number: number;
  title: string;
  subtitle: string;
  linkedChapters: CodexChapterId[];
  mode: CodexLabTemplateId;
  presetPoseId: string;
  initialView: CodexViewSnapId;
  visualStep: CodexVisualStep;
  prompt: string;
  checklist: string[];
  pinNumbers: number[];
  turnaroundPanels?: CodexTurnaroundPanelSpec[];
  forensicTrap?: CodexForensicTrapSpec;
}

export interface CodexDeskCardSpec {
  id: string;
  category: 'muscle' | 'joint' | 'pin' | 'ruler';
  title: string;
  subtitle: string;
  summary: string;
  romDegrees?: string;
  pinNumber?: number;
  origin?: string;
  insertion?: string;
  artistTrap?: string;
  chapterRef: CodexChapterId;
  tags: string[];
}

export interface CodexRecallEntry {
  chapterId: CodexChapterId;
  completedCount: number;
  lastPracticedAt: number;
  nextDueAt: number;
  intervalDays: 1 | 4 | 14;
  bestAccuracy: number | null;
}

export interface CodexStudyCapture {
  id: string;
  chapterId: CodexChapterId;
  labTemplate: CodexLabTemplateId;
  createdAt: number;
  accuracy: number | null;
  compositeDataUrl: string;
}

export type CodexLanguageMode = 'plain' | 'pro';

export type CodexGlossaryColorToken =
  | 'bone'
  | 'flexor'
  | 'extensor'
  | 'stabilizer'
  | 'spiral'
  | 'fat'
  | 'art';

export interface CodexSpotlightTarget {
  boneId?: string;
  landmarkId?: string;
  muscleId?: string;
}

export interface AnatomyGlossaryEntry {
  id: string;
  plainLabel: string;
  proTerm: string;
  oneLiner: string;
  feelItCue: string;
  whyArtistsCare: string;
  colorToken: CodexGlossaryColorToken;
  highlightTarget?: CodexSpotlightTarget;
}

export interface CodexQuickCheckOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CodexQuickCheck {
  id: string;
  question: string;
  options: CodexQuickCheckOption[];
  xpReward: number;
}

export interface CodexInteractiveChallenge {
  goalPrompt: string;
  targetDirection: 'above' | 'below' | 'abs-above';
  targetValue: number;
  unlockedMessage: string;
}

export interface CodexForensicFlawOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CodexPrefsState {
  version: 1;
  languageMode: CodexLanguageMode;
  audioMuted: boolean;
}

export interface CodexChapterProgress {
  chapterId: CodexChapterId;
  lessonStepsViewed: CodexLessonStepId[];
  lessonCompleted: boolean;
  labCompleted: boolean;
  bestEyeScore: number | null;
  reviewIntervalDays: 1 | 4 | 14 | null;
  nextReviewAt: number | null;
}

export interface CodexLessonModule {
  chapterId: CodexChapterId;
  step1Concept: {
    hook: string;
    coreLaw: string;
    threeLayers: {
      layer1Armature: string;
      layer2Muscles: string;
      layer3SkinFat: string;
    };
    peelCallouts: [string, string, string, string];
    spotlightTermIds: string[];
    visualTakeaway: string;
    defaultPlateStep: CodexVisualStep;
  };
  step2Mechanics: {
    title: string;
    schematicId: CodexSchematicId;
    clinicalSummary: string;
    romBadges: Array<{
      label: string;
      plainLabel?: string;
      value: string;
      gaugePercent: number;
      tone: 'bone' | 'flexor' | 'extensor' | 'stabilizer' | 'spiral' | 'fat';
    }>;
    discoveryGoal: CodexInteractiveChallenge;
    scrubberPrompt: string;
    cameraCue?: {
      pos: [number, number, number];
      target: [number, number, number];
    };
  };
  step3States: {
    title: string;
    edgeRule: {
      hard: string;
      firm: string;
      soft: string;
    };
    movers: Array<{
      name: string;
      familyColor: string;
      familyLabel: string;
      neutral: string;
      contracted: string;
      stretched: string;
    }>;
    overlapStacks: Array<{
      pose: string;
      stackOrder: string;
      quickFix: string;
    }>;
    quickCheck: CodexQuickCheck;
  };
  step4Forensic: {
    trapTitle: string;
    flawPrompt: string;
    flawOptions: CodexForensicFlawOption[];
    trapSymptom: string;
    trapCause: string;
    surgicalFix: string;
    whyItWorks: string;
    trapPoseDelta: Record<string, [number, number, number]>;
    fixPoseDelta: Record<string, [number, number, number]>;
    trapVisualNote: string;
    fixVisualNote: string;
    disableCouplingOnTrap?: boolean;
  };
  step5Palpation: {
    title: string;
    durationSec: 30;
    bodyCue: string;
    feelWhat: string;
    labBridgeLine: string;
    missionChecklist: string[];
  };
}

export interface CodexProgressState {
  version: 1;
  lastChapterId: CodexChapterId;
  completedChapters: CodexChapterId[];
  completedSheets: CodexSheetId[];
  recallByChapter: Partial<Record<CodexChapterId, CodexRecallEntry>>;
  chapterProgressById?: Partial<Record<CodexChapterId, CodexChapterProgress>>;
  savedStudies: CodexStudyCapture[];
  xp?: number;
  streakDays?: number;
  lastStudyDateIso?: string | null;
  awardedRewardIds?: string[];
  quickChecksPassed?: CodexChapterId[];
  dailyRouletteStreak?: number;
  lastDailySeedCompleted?: string | null;
  dailySeedRoundScores?: number[];
  rouletteBestScore?: number;
  rouletteMasteredIds?: string[];
  rouletteMissedIds?: string[];
}

export type RouletteRegion = 'upper' | 'axial' | 'lower';

export type RouletteMode = 'daily' | 'blitz';

export type RouletteBeat = 'spot' | 'draw' | 'podium';

export interface RedlineRouletteTrapSpec {
  id: string;
  number: number;
  title: string;
  region: RouletteRegion;
  chapterRef: CodexChapterId;
  presetPoseId: string;
  cameraView: EcorcheCameraPreset;
  primaryLayers: ZAnatomyLayerKey[];
  trapAngles: Record<string, JointAngles>;
  fixAngles: Record<string, JointAngles>;
  disableCouplingOnTrap?: boolean;
  targetBoneName: string;
  targetOffset?: [number, number, number];
  targetLabel: string;
  hitRadiusPx?: number;
  shorthand: GuruShorthandSpec;
  guruRule: string;
  drawPrompt: string;
  drawColorHex: string;
}

export interface RouletteRoundResult {
  roundIndex: number;
  trapSpec: RedlineRouletteTrapSpec;
  hitTier: 'bullseye' | 'hit' | 'timeout';
  score: number;
  elapsedSec: number;
  strokesDrawn: number;
  trapSnapshotUrl: string | null;
  fixSnapshotUrl: string | null;
  vellumSketchUrl: string | null;
  guruOverlaySvgData: string | null;
  stageWidth: number;
  stageHeight: number;
  padDocument: PadDocumentV1 | null;
}

export interface RouletteSessionState {
  mode: RouletteMode;
  dateSeedIso: string;
  traps: RedlineRouletteTrapSpec[];
  roundIndex: number;
  beat: RouletteBeat;
  isRevealed: boolean;
  lastHitTier: 'bullseye' | 'hit' | 'timeout' | null;
  lastSpotElapsedSec: number;
  pendingTrapSnapshotUrl: string | null;
  pendingFixSnapshotUrl: string | null;
  results: RouletteRoundResult[];
}

export type StudyCardFormat = '4x5' | '9x16';

export type StudyCardThemeId = 'dark-slate' | 'aged-vellum' | 'indigo-blueprint';

export type StudyCardLayoutMode =
  | 'composite-redline'
  | 'trap-vs-fix'
  | 'trio-strip';

export interface StudyCardTrioPanel {
  label: string;
  imageUrl: string;
  sketchUrl?: string | null;
  guruSvgData?: string | null;
  badge?: string;
}

export interface StudyCardPayload {
  title: string;
  specTag: string;
  eyeScore: number | null;
  guruRule: string;
  stageWidth: number;
  stageHeight: number;
  primarySnapshotUrl: string;
  trapSnapshotUrl?: string | null;
  vellumSketchUrl?: string | null;
  guruOverlaySvgData?: string | null;
  trioPanels?: StudyCardTrioPanel[];
  defaultLayout?: StudyCardLayoutMode;
  slug: string;
}

export interface CodexEntitlementRecord {
  version: 1;
  unlocked: boolean;
  plan: 'living-machine-full';
  token: string;
  issuedAt: number;
  keyLast4?: string;
  customerLabel?: string;
}
