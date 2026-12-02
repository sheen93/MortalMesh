import type { JointAngles } from '@/types/anatomy';
import type { MannequinModelId } from '@/data/modelCatalog';
import type { ConstructiveMode, DrawingStyleId } from '@/types/drawing';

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
  { id: 'concept', number: 1, shortLabel: '1.Concept', label: '1. Concept' },
  { id: 'mechanics', number: 2, shortLabel: '2.Mechanics', label: '2. Mechanics' },
  { id: 'states', number: 3, shortLabel: '3.States', label: '3. States' },
  { id: 'forensic', number: 4, shortLabel: '4.Trap/Fix', label: '4. Trap vs Fix' },
  { id: 'palpation', number: 5, shortLabel: '5.Palpate', label: '5. Palpation' },
];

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
  /** Future Layer-2 sculpted ecorche `.glb` upgrade hook (kept null in Phase 22 zero-GLB runtime). */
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
  layer2MuscleModelId: null,
  hasSculptedEcorche: false,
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
