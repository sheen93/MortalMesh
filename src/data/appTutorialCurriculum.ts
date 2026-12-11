import type { RightRailTab } from '@/components/StudioRightRail';
import type { MannequinModelId } from '@/data/modelCatalog';
import type {
  CameraPreset,
  PoseControlMode,
} from '@/types/anatomy';
import type { ConstructiveMode, DrawingStyleId } from '@/types/drawing';
import type { PadLayoutMode, PadStrokeTelemetry, WorkspaceTier } from '@/types/pad';
import type { ZAnatomyLayerPresetId } from '@/types/scene';
import type { CodexSubTab } from '@/components/codex/CodexWorkspace';

export const TUTORIAL_STORAGE_KEY = 'mortal-mesh:tutorial:v1';

export type TutorialTargetKind = 'dom' | 'bone-3d' | 'canvas-gesture';

export type TutorialGestureHint =
  | 'tap'
  | 'drag-arc'
  | 'drag-ik'
  | 'drag-slider'
  | 'draw-stroke';

export type TutorialTrackId = 'posing' | 'optics' | 'anatomy' | 'atelier';

export type TutorialDrillId =
  | 'fk-arc-hands'
  | 'ik-chest-head-lock'
  | 'camera-optics-fisheye'
  | 'lighting-notan-ink'
  | 'proportions-planar-head'
  | 'ecorche-6-layers'
  | 'constructive-guides'
  | 'pad-vellum-layers'
  | 'pad-xray-eye-score'
  | 'codex-gym-carnis';

const LEGACY_DRILL_ID_MAP: Record<string, TutorialDrillId> = {
  'viewcube-fisheye': 'camera-optics-fisheye',
  'rembrandt-notan': 'lighting-notan-ink',
  'proportions-ecorche': 'proportions-planar-head',
  'photo-pose-ref': 'ecorche-6-layers',
  'photo-pose-multi': 'constructive-guides',
  'pad-vellum-layers-zoom': 'pad-vellum-layers',
  'pad-lasso-layers': 'pad-vellum-layers',
  'pad-lasso-xray-eye': 'pad-xray-eye-score',
  'export-psd-svg-timelapse': 'constructive-guides',
  'share-link-offline': 'codex-gym-carnis',
  'export-share-offline': 'codex-gym-carnis',
};

export interface TutorialTelemetry {
  jointAdjusted: boolean;
  handGestureApplied: boolean;
  controlMode: PoseControlMode;
  ikLockBody: boolean;
  ikLockBodyUsed: boolean;
  ikHandleInteracted: boolean;
  selectedBoneName: string | null;
  selectedIKHandle: string | null;
  activeHandGestureId: string | null;
  activePreset: CameraPreset;
  fisheyeSwept: boolean;
  cameraChanged: boolean;
  lightingPresetChanged: boolean;
  notanEnabled: boolean;
  drawingStyle: DrawingStyleId;
  constructiveMode: ConstructiveMode;
  showHeadRuler: boolean;
  isSidebarOpen: boolean;
  activeRightRailTab: RightRailTab | null;
  activeModelId: MannequinModelId;
  planarHeadEnabled: boolean;
  activeZAnatomyPreset: ZAnatomyLayerPresetId | null;
  proportionOrMassChanged: boolean;
  anatomyOrStyleChanged: boolean;
  flexorLayerAdjusted: boolean;
  photoToPoseOrRefOpened: boolean;
  workspaceTier: WorkspaceTier;
  codexSubTab: CodexSubTab;
  padTelemetry: PadStrokeTelemetry;
  padZoomUsed: boolean;
  padLassoUsed: boolean;
  padXRayUsed: boolean;
  padEyeScored: boolean;
  exportOrSnapshotUsed: boolean;
  shareLinkUsed: boolean;
  offlineChecked: boolean;
  domPresence: Record<string, boolean>;
}

export interface TutorialMicroStep {
  id: string;
  code: string;
  targetKind: TutorialTargetKind;
  targetSelector?: string;
  boneName?: string;
  gestureHint: TutorialGestureHint;
  /** Direct imperative physical action prompt, strictly <= 12 words. */
  prompt: string;
  /** Skip this step automatically when this selector is already visible in DOM. */
  autoSkipIfSelectorPresent?: string;
  /** Advance when this selector mounts in DOM (or when isSatisfied returns true). */
  satisfyWhenSelectorPresent?: string;
  autoSkip?: (t: TutorialTelemetry) => boolean;
  isSatisfied: (t: TutorialTelemetry) => boolean;
  isFinalInfoStep?: boolean;
}

export interface TutorialTrackSpec {
  id: TutorialTrackId;
  code: string;
  title: string;
  drillIds: readonly TutorialDrillId[];
}

export interface TutorialDrillSpec {
  id: TutorialDrillId;
  index: number;
  code: string;
  trackId: TutorialTrackId;
  title: string;
  surfaceLabel: 'Studio' | 'Pad' | 'Codex';
  initialSurface: 'studio' | 'pad';
  padLayout?: PadLayoutMode;
  poseId: string;
  stepPreview: readonly string[];
  substeps: readonly TutorialMicroStep[];
}

export const TUTORIAL_TRACKS: readonly TutorialTrackSpec[] = [
  {
    id: 'posing',
    code: '01',
    title: '01 // POSING & KINEMATICS',
    drillIds: ['fk-arc-hands', 'ik-chest-head-lock'],
  },
  {
    id: 'optics',
    code: '02',
    title: '02 // OPTICS & CHIAROSCURO',
    drillIds: ['camera-optics-fisheye', 'lighting-notan-ink'],
  },
  {
    id: 'anatomy',
    code: '03',
    title: '03 // ANATOMY & PROPORTIONS',
    drillIds: ['proportions-planar-head', 'ecorche-6-layers', 'constructive-guides'],
  },
  {
    id: 'atelier',
    code: '04',
    title: '04 // ATELIER PAD & CODEX',
    drillIds: ['pad-vellum-layers', 'pad-xray-eye-score', 'codex-gym-carnis'],
  },
];

// Alias kept concise for index groupings
export const TUTORIAL_SECTIONS = TUTORIAL_TRACKS;

export const TUTORIAL_DRILLS: readonly TutorialDrillSpec[] = [
  {
    id: 'fk-arc-hands',
    index: 1,
    code: '01',
    trackId: 'posing',
    title: 'FK Joint Rings & Hand Presets',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'contrapposto',
    stepPreview: ['Select shoulder ring', 'Rotate X/Y/Z arc', 'Apply Peace hand preset'],
    substeps: [
      {
        id: '01.A',
        code: 'A',
        targetKind: 'bone-3d',
        boneName: 'upperarm_l',
        gestureHint: 'tap',
        prompt: 'Tap the left shoulder ring on the figure.',
        isSatisfied: (t) => t.selectedBoneName === 'upperarm_l' || t.jointAdjusted,
      },
      {
        id: '01.B',
        code: 'B',
        targetKind: 'bone-3d',
        boneName: 'upperarm_l',
        gestureHint: 'drag-arc',
        prompt: 'Drag any colored X/Y/Z arc to rotate the arm.',
        isSatisfied: (t) => t.jointAdjusted,
      },
      {
        id: '01.C',
        code: 'C',
        targetKind: 'bone-3d',
        boneName: 'hand_l',
        gestureHint: 'tap',
        prompt: 'Tap the left wrist ring to open Hand Presets.',
        autoSkip: (t) =>
          t.selectedBoneName === 'hand_l' &&
          Boolean(t.domPresence['[data-tour="gesture-peace"]']),
        isSatisfied: (t) =>
          t.selectedBoneName === 'hand_l' ||
          t.activeHandGestureId === 'peace' ||
          t.handGestureApplied,
      },
      {
        id: '01.D',
        code: 'D',
        targetKind: 'dom',
        targetSelector: '[data-tour="gesture-peace"]',
        gestureHint: 'tap',
        prompt: 'Tap Peace in the wrist popover.',
        isSatisfied: (t) => t.activeHandGestureId === 'peace' || t.handGestureApplied,
      },
    ],
  },
  {
    id: 'ik-chest-head-lock',
    index: 2,
    code: '02',
    trackId: 'posing',
    title: '7-Point IK & Lock Body',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'contrapposto',
    stepPreview: ['Switch to IK mode', 'Enable Lock Body', 'Drag wrist reticle'],
    substeps: [
      {
        id: '02.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="dock-mode-ik"]',
        gestureHint: 'tap',
        prompt: 'Tap IK in the bottom dock for 7-Point IK.',
        autoSkip: (t) => t.controlMode === 'ik',
        isSatisfied: (t) => t.controlMode === 'ik',
      },
      {
        id: '02.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="dock-lock-body"]',
        gestureHint: 'tap',
        prompt: 'Tap Lock Body to anchor pelvis and core.',
        autoSkip: (t) => t.ikLockBody,
        isSatisfied: (t) => t.ikLockBody || t.ikLockBodyUsed,
      },
      {
        id: '02.C',
        code: 'C',
        targetKind: 'bone-3d',
        boneName: 'hand_r',
        gestureHint: 'drag-ik',
        prompt: 'Drag the right wrist reticle to pull the arm.',
        isSatisfied: (t) => t.ikHandleInteracted || t.jointAdjusted,
      },
    ],
  },
  {
    id: 'camera-optics-fisheye',
    index: 3,
    code: '03',
    trackId: 'optics',
    title: 'ViewCube & Fisheye Optics',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'discobolus',
    stepPreview: ['Snap ViewCube face', 'Open lens selector', 'Select Fisheye dome'],
    substeps: [
      {
        id: '03.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="viewcube"]',
        gestureHint: 'tap',
        prompt: 'Tap any face or corner on the ViewCube.',
        isSatisfied: (t) => t.cameraChanged,
      },
      {
        id: '03.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="camera-lens-pill"]',
        gestureHint: 'tap',
        prompt: 'Open Camera and Lens at top right.',
        autoSkipIfSelectorPresent: '[data-tour="lens-fisheye"]',
        satisfyWhenSelectorPresent: '[data-tour="lens-fisheye"]',
        isSatisfied: (t) => t.activePreset === 'fisheye',
      },
      {
        id: '03.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="lens-fisheye"]',
        gestureHint: 'tap',
        prompt: 'Select Fisheye for wide curvilinear perspective.',
        isSatisfied: (t) => t.activePreset === 'fisheye',
      },
    ],
  },
  {
    id: 'lighting-notan-ink',
    index: 4,
    code: '04',
    trackId: 'optics',
    title: 'Studio Light, Notan & Ink Shaders',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'the-thinker',
    stepPreview: ['Open Lighting panel', 'Toggle 2-Value Notan', 'Apply Ink shader'],
    substeps: [
      {
        id: '04.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="rail-lighting"]',
        gestureHint: 'tap',
        prompt: 'Tap the Lighting icon on the right rail.',
        autoSkip: (t) => t.activeRightRailTab === 'lighting',
        isSatisfied: (t) => t.activeRightRailTab === 'lighting',
      },
      {
        id: '04.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="toggle-notan"]',
        gestureHint: 'tap',
        prompt: 'Toggle 2-Value Notan to isolate shadow masses.',
        isSatisfied: (t) => t.notanEnabled,
      },
      {
        id: '04.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="lighting-subtab-drawing"]',
        gestureHint: 'tap',
        prompt: 'Switch to the Drawing sub-tab.',
        autoSkipIfSelectorPresent: '[data-tour="shader-comic-ink"]',
        satisfyWhenSelectorPresent: '[data-tour="shader-comic-ink"]',
        isSatisfied: (t) => t.drawingStyle === 'comic-ink',
      },
      {
        id: '04.D',
        code: 'D',
        targetKind: 'dom',
        targetSelector: '[data-tour="shader-comic-ink"]',
        gestureHint: 'tap',
        prompt: 'Tap Ink to render crisp silhouette contours.',
        isSatisfied: (t) => t.drawingStyle === 'comic-ink',
      },
    ],
  },
  {
    id: 'proportions-planar-head',
    index: 5,
    code: '05',
    trackId: 'anatomy',
    title: 'Proportions & Asaro Planar Head',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'neutral-standing',
    stepPreview: ['Open Stage drawer', 'Expand Proportions', 'Enable Planar Head'],
    substeps: [
      {
        id: '05.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="sidebar-toggle"]',
        gestureHint: 'tap',
        prompt: 'Open the Stage Inspector at top left.',
        autoSkip: (t) => t.isSidebarOpen,
        isSatisfied: (t) => t.isSidebarOpen,
      },
      {
        id: '05.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="proportions-head-toggle"]',
        gestureHint: 'tap',
        prompt: 'Expand Proportions to inspect head-ratio sliders.',
        autoSkipIfSelectorPresent: '[data-tour="proportions-expanded"]',
        satisfyWhenSelectorPresent: '[data-tour="proportions-expanded"]',
        isSatisfied: (t) => t.proportionOrMassChanged,
      },
      {
        id: '05.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="planar-head-toggle"]',
        gestureHint: 'tap',
        prompt: 'Enable Planar Head to read facial planes.',
        isSatisfied: (t) => t.planarHeadEnabled,
      },
    ],
  },
  {
    id: 'ecorche-6-layers',
    index: 6,
    code: '06',
    trackId: 'anatomy',
    title: '6-Layer Sculpted Écorché',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'contrapposto',
    stepPreview: ['Select Écorché 6-Layer', 'Tap X-Ray Muscles', 'Peel Flexors slider'],
    substeps: [
      {
        id: '06.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="sidebar-toggle"]',
        gestureHint: 'tap',
        prompt: 'Open the Stage Inspector at top left.',
        autoSkip: (t) => t.isSidebarOpen,
        isSatisfied: (t) => t.isSidebarOpen,
      },
      {
        id: '06.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="model-ecorche"]',
        gestureHint: 'tap',
        prompt: 'Select Écorché in the figure catalog.',
        autoSkip: (t) => t.activeModelId === 'z-anatomy',
        isSatisfied: (t) => t.activeModelId === 'z-anatomy',
      },
      {
        id: '06.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="anatomy-preset-xray"]',
        gestureHint: 'tap',
        prompt: 'Tap X-Ray Muscles to expose skeletal landmarks.',
        isSatisfied: (t) => t.activeZAnatomyPreset === 'xray-muscles',
      },
      {
        id: '06.D',
        code: 'D',
        targetKind: 'dom',
        targetSelector: '[data-tour="anatomy-layer-flexors"]',
        gestureHint: 'drag-slider',
        prompt: 'Slide Flexors opacity to peel back muscle.',
        isSatisfied: (t) => t.flexorLayerAdjusted,
      },
    ],
  },
  {
    id: 'constructive-guides',
    index: 7,
    code: '07',
    trackId: 'anatomy',
    title: 'Constructive Loomis/Bridgman Guides',
    surfaceLabel: 'Studio',
    initialSurface: 'studio',
    poseId: 'contrapposto',
    stepPreview: ['Open Lighting & Drawing', 'Select Drawing sub-tab', 'Enable Ghost blocks'],
    substeps: [
      {
        id: '07.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="rail-lighting"]',
        gestureHint: 'tap',
        prompt: 'Tap the Lighting icon on the right rail.',
        autoSkip: (t) => t.activeRightRailTab === 'lighting',
        isSatisfied: (t) => t.activeRightRailTab === 'lighting',
      },
      {
        id: '07.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="lighting-subtab-drawing"]',
        gestureHint: 'tap',
        prompt: 'Open the Drawing sub-tab.',
        autoSkipIfSelectorPresent: '[data-tour="toggle-constructive"]',
        satisfyWhenSelectorPresent: '[data-tour="toggle-constructive"]',
        isSatisfied: (t) => t.constructiveMode === 'overlay',
      },
      {
        id: '07.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="toggle-constructive"]',
        gestureHint: 'tap',
        prompt: 'Tap Ghost to overlay ribcage and pelvis blocks.',
        isSatisfied: (t) => t.constructiveMode === 'overlay',
      },
    ],
  },
  {
    id: 'pad-vellum-layers',
    index: 8,
    code: '08',
    trackId: 'atelier',
    title: 'Study Pad 2.0 & Layer Pill',
    surfaceLabel: 'Pad',
    initialSurface: 'studio',
    poseId: 'contrapposto',
    stepPreview: ['Switch to Pad tab', 'Inspect Layer Pill', 'Draw construction stroke'],
    substeps: [
      {
        id: '08.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="tab-pad"]',
        gestureHint: 'tap',
        prompt: 'Tap Pad in the top workspace bar.',
        autoSkip: (t) => t.workspaceTier === 'pad',
        isSatisfied: (t) => t.workspaceTier === 'pad',
      },
      {
        id: '08.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="pad-layer-pill"]',
        gestureHint: 'tap',
        prompt: 'Tap the Layer Pill to inspect three layers.',
        autoSkipIfSelectorPresent: '[data-testid="pad-layers-popover"]',
        satisfyWhenSelectorPresent: '[data-testid="pad-layers-popover"]',
        isSatisfied: (t) => t.padTelemetry.totalStrokes >= 1,
      },
      {
        id: '08.C',
        code: 'C',
        targetKind: 'canvas-gesture',
        targetSelector: '[data-tour="pad-canvas"]',
        gestureHint: 'draw-stroke',
        prompt: 'Draw one construction stroke across the Pad.',
        isSatisfied: (t) => t.padTelemetry.totalStrokes >= 1,
      },
    ],
  },
  {
    id: 'pad-xray-eye-score',
    index: 9,
    code: '09',
    trackId: 'atelier',
    title: 'X-Ray Check & Score My Eye',
    surfaceLabel: 'Pad',
    initialSurface: 'pad',
    padLayout: 'split',
    poseId: 'discobolus',
    stepPreview: ['Sketch gesture stroke', 'Toggle X-Ray Check', 'Score Eye accuracy'],
    substeps: [
      {
        id: '09.A',
        code: 'A',
        targetKind: 'canvas-gesture',
        targetSelector: '[data-tour="pad-canvas"]',
        gestureHint: 'draw-stroke',
        prompt: 'Sketch a quick gesture stroke to score.',
        autoSkip: (t) => t.padTelemetry.totalStrokes >= 1,
        isSatisfied: (t) => t.padTelemetry.totalStrokes >= 1,
      },
      {
        id: '09.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="pad-xray-btn"]',
        gestureHint: 'tap',
        prompt: 'Tap X-Ray to project the 3D rig.',
        autoSkipIfSelectorPresent: '[data-tour="pad-score-eye-btn"]',
        satisfyWhenSelectorPresent: '[data-tour="pad-score-eye-btn"]',
        isSatisfied: (t) => t.padXRayUsed,
      },
      {
        id: '09.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="pad-score-eye-btn"]',
        gestureHint: 'tap',
        prompt: 'Tap Score Eye to measure proportion accuracy.',
        isSatisfied: (t) => t.padEyeScored,
      },
    ],
  },
  {
    id: 'codex-gym-carnis',
    index: 10,
    code: '10',
    trackId: 'atelier',
    title: 'Codex, Gesture Gym & Carnis',
    surfaceLabel: 'Codex',
    initialSurface: 'studio',
    poseId: 'vitruvian-man',
    stepPreview: ['Open Codex workspace', 'Switch to Gesture Gym', 'Locate Codex Carnis'],
    substeps: [
      {
        id: '10.A',
        code: 'A',
        targetKind: 'dom',
        targetSelector: '[data-tour="tab-codex"]',
        gestureHint: 'tap',
        prompt: 'Tap Codex in the top workspace bar.',
        autoSkip: (t) => t.workspaceTier === 'codex',
        isSatisfied: (t) => t.workspaceTier === 'codex',
      },
      {
        id: '10.B',
        code: 'B',
        targetKind: 'dom',
        targetSelector: '[data-tour="codex-subtab-gym"]',
        gestureHint: 'tap',
        prompt: 'Select Gesture Gym for timed pose drills.',
        autoSkip: (t) => t.codexSubTab === 'gym',
        isSatisfied: (t) => t.codexSubTab === 'gym',
      },
      {
        id: '10.C',
        code: 'C',
        targetKind: 'dom',
        targetSelector: '[data-tour="codex-open-carnis"]',
        gestureHint: 'tap',
        prompt: 'Launch Codex Carnis here for anatomical plates.',
        isFinalInfoStep: true,
        isSatisfied: () => false,
      },
    ],
  },
];

export const TUTORIAL_DRILL_BY_ID: Record<TutorialDrillId, TutorialDrillSpec> =
  Object.fromEntries(TUTORIAL_DRILLS.map((d) => [d.id, d])) as Record<
    TutorialDrillId,
    TutorialDrillSpec
  >;

export function resolveTutorialDrillId(value: string): TutorialDrillId | null {
  if (Object.prototype.hasOwnProperty.call(TUTORIAL_DRILL_BY_ID, value)) {
    return value as TutorialDrillId;
  }
  if (Object.prototype.hasOwnProperty.call(LEGACY_DRILL_ID_MAP, value)) {
    return LEGACY_DRILL_ID_MAP[value];
  }
  return null;
}

export function isTutorialDrillId(value: string): value is TutorialDrillId {
  return resolveTutorialDrillId(value) !== null;
}

export function getTutorialDrill(id: string): TutorialDrillSpec {
  const resolved = resolveTutorialDrillId(id);
  return resolved ? TUTORIAL_DRILL_BY_ID[resolved] : TUTORIAL_DRILLS[0];
}

export function getNextTutorialDrill(
  currentId: TutorialDrillId
): TutorialDrillSpec | null {
  const idx = TUTORIAL_DRILLS.findIndex((d) => d.id === currentId);
  if (idx < 0 || idx + 1 >= TUTORIAL_DRILLS.length) return null;
  return TUTORIAL_DRILLS[idx + 1];
}

export function loadCompletedTutorialDrills(): TutorialDrillId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const resolved: TutorialDrillId[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const mapped = resolveTutorialDrillId(item);
      if (mapped && !resolved.includes(mapped)) {
        resolved.push(mapped);
      }
    }
    return resolved;
  } catch {
    return [];
  }
}

export function saveCompletedTutorialDrills(
  ids: readonly TutorialDrillId[]
): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids));
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}
