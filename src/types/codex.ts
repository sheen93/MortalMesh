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

/** Four progressive parts of "The Living Machine". */
export type CodexPartId = 'I' | 'II' | 'III' | 'IV';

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
  | 'neck-gaze';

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

export interface CodexProgressState {
  version: 1;
  lastChapterId: CodexChapterId;
  completedChapters: CodexChapterId[];
  completedSheets: CodexSheetId[];
  recallByChapter: Partial<Record<CodexChapterId, CodexRecallEntry>>;
  savedStudies: CodexStudyCapture[];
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
