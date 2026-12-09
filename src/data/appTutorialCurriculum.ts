import type { CameraPreset, PoseControlMode } from '@/types/anatomy';
import type { PadLayoutMode, PadStrokeTelemetry } from '@/types/pad';

export const TUTORIAL_STORAGE_KEY = 'mortal-mesh:tutorial:v1';

export type TutorialSectionId =
  | 'studio-posing'
  | 'camera-lighting'
  | 'anatomy-ai'
  | 'atelier-pad'
  | 'export-sharing';

export type TutorialDrillId =
  | 'fk-arc-hands'
  | 'ik-chest-head-lock'
  | 'viewcube-fisheye'
  | 'rembrandt-notan'
  | 'proportions-ecorche'
  | 'photo-pose-ref'
  | 'pad-vellum-layers-zoom'
  | 'pad-lasso-xray-eye'
  | 'export-psd-svg-timelapse'
  | 'share-link-offline';

export interface TutorialTelemetry {
  jointAdjusted: boolean;
  handGestureApplied: boolean;
  controlMode: PoseControlMode;
  ikLockBodyUsed: boolean;
  ikHandleInteracted: boolean;
  activePreset: CameraPreset;
  fisheyeSwept: boolean;
  cameraChanged: boolean;
  lightingPresetChanged: boolean;
  notanEnabled: boolean;
  proportionOrMassChanged: boolean;
  anatomyOrStyleChanged: boolean;
  photoToPoseOrRefOpened: boolean;
  padTelemetry: PadStrokeTelemetry;
  padZoomUsed: boolean;
  padLassoUsed: boolean;
  padXRayUsed: boolean;
  padEyeScored: boolean;
  exportOrSnapshotUsed: boolean;
  shareLinkUsed: boolean;
  offlineChecked: boolean;
}

export interface TutorialObjectiveSpec {
  id: string;
  label: string;
  check: (t: TutorialTelemetry) => boolean;
}

export interface TutorialSectionSpec {
  id: TutorialSectionId;
  index: number;
  title: string;
  subtitle: string;
  drillIds: readonly [TutorialDrillId, TutorialDrillId];
}

export interface TutorialDrillSpec {
  id: TutorialDrillId;
  index: number;
  sectionId: TutorialSectionId;
  title: string;
  durationLabel: string;
  summary: string;
  surface: 'studio' | 'pad';
  padLayout?: PadLayoutMode;
  poseId: string;
  helperActionLabel: string;
  secondaryHelperLabel?: string;
  objectives: readonly TutorialObjectiveSpec[];
}

export const TUTORIAL_SECTIONS: readonly TutorialSectionSpec[] = [
  {
    id: 'studio-posing',
    index: 1,
    title: '3D Studio & Posing Mastery',
    subtitle: 'Joint arcs, hand presets, 7-point IK, and pelvis lock.',
    drillIds: ['fk-arc-hands', 'ik-chest-head-lock'],
  },
  {
    id: 'camera-lighting',
    index: 2,
    title: 'Camera, Optics & Studio Light',
    subtitle: '26-zone ViewCube, Fisheye lens dome, Rembrandt light, and Notan.',
    drillIds: ['viewcube-fisheye', 'rembrandt-notan'],
  },
  {
    id: 'anatomy-ai',
    index: 3,
    title: 'Anatomy Layers, Proportions & AI',
    subtitle: 'Heroic canons, body mass, planar head, ecorche, and offline Photo->Pose.',
    drillIds: ['proportions-ecorche', 'photo-pose-ref'],
  },
  {
    id: 'atelier-pad',
    index: 4,
    title: 'Atelier Study Pad Mastery',
    subtitle: 'Pressure pencil grain, floating layers, 1:1 Vellum zoom, Lasso, and Eye Scorer.',
    drillIds: ['pad-vellum-layers-zoom', 'pad-lasso-xray-eye'],
  },
  {
    id: 'export-sharing',
    index: 5,
    title: 'Pro Export & Sharing Workflow',
    subtitle: 'Layered .PSD/.SVG, 5s timelapse, shareable 3D URLs, and offline PWA.',
    drillIds: ['export-psd-svg-timelapse', 'share-link-offline'],
  },
];

export const TUTORIAL_DRILLS: readonly TutorialDrillSpec[] = [
  {
    id: 'fk-arc-hands',
    index: 1,
    sectionId: 'studio-posing',
    title: 'Precision FK & Arc Gizmos',
    durationLabel: '1 min',
    summary:
      'Tap a joint ring on the mannequin, drag an intrinsic X/Y/Z arc, or apply a Core hand preset.',
    surface: 'studio',
    poseId: 'adlocutio',
    helperActionLabel: 'Apply Peace Hand',
    secondaryHelperLabel: 'Rotate Arm Joint',
    objectives: [
      {
        id: 'fk-joint',
        label: 'Rotate any limb or torso joint ring (or tap Rotate Arm Joint)',
        check: (t) => t.jointAdjusted,
      },
      {
        id: 'fk-hand',
        label: 'Apply a Core Hand Gesture (Peace / Fist)',
        check: (t) => t.handGestureApplied,
      },
    ],
  },
  {
    id: 'ik-chest-head-lock',
    index: 2,
    sectionId: 'studio-posing',
    title: '7-Point IK, Chest/Head & Lock Body',
    durationLabel: '2 min',
    summary:
      'Switch to 7-Point IK, engage Lock Body so the pelvis stays planted, and pull Head/Chest or squat.',
    surface: 'studio',
    poseId: 'contrapposto',
    helperActionLabel: 'Lock Body + Pull Chest',
    secondaryHelperLabel: 'Try Pelvis Squat',
    objectives: [
      {
        id: 'ik-mode',
        label: 'Switch Studio dock control mode to 7-Point IK',
        check: (t) => t.controlMode === 'ik',
      },
      {
        id: 'ik-lock',
        label: 'Toggle Lock Body ON so pelvis stays anchored during pulls',
        check: (t) => t.ikLockBodyUsed,
      },
      {
        id: 'ik-drag',
        label: 'Move an IK reticle (Head, Chest, Hand, or Pelvis)',
        check: (t) => t.ikHandleInteracted || t.jointAdjusted,
      },
    ],
  },
  {
    id: 'viewcube-fisheye',
    index: 3,
    sectionId: 'camera-lighting',
    title: '26-Zone ViewCube & Fisheye Dome',
    durationLabel: '1 min',
    summary:
      'Snap a 26-zone ViewCube face/corner, activate Fisheye optics, and sweep Dome curvature.',
    surface: 'studio',
    poseId: 'discobolus',
    helperActionLabel: 'Activate Fisheye 75%',
    secondaryHelperLabel: 'Orbit 3/4 Low View',
    objectives: [
      {
        id: 'cam-orbit',
        label: 'Snap a ViewCube face/corner or orbit the 3D camera',
        check: (t) => t.cameraChanged,
      },
      {
        id: 'cam-fisheye',
        label: 'Switch Lens to Fisheye and sweep Dome Curvature',
        check: (t) => t.activePreset === 'fisheye' && t.fisheyeSwept,
      },
    ],
  },
  {
    id: 'rembrandt-notan',
    index: 4,
    sectionId: 'camera-lighting',
    title: '3-Point Rembrandt & 2-Value Notan',
    durationLabel: '1 min',
    summary:
      'Sculpt shadow shapes with Chiaroscuro 3-point lighting, then simplify to crisp 2-value Notan.',
    surface: 'studio',
    poseId: 'the-thinker',
    helperActionLabel: 'Chiaroscuro + Notan',
    secondaryHelperLabel: 'Cycle Rembrandt Light',
    objectives: [
      {
        id: 'light-preset',
        label: 'Open Lighting on the right rail and apply Chiaroscuro',
        check: (t) => t.lightingPresetChanged,
      },
      {
        id: 'light-notan',
        label: 'Enable 2-Value Shadow (Notan) to unify shadow shapes',
        check: (t) => t.notanEnabled,
      },
    ],
  },
  {
    id: 'proportions-ecorche',
    index: 5,
    sectionId: 'anatomy-ai',
    title: 'Proportions, Planar Head & 6-Layer Écorché',
    durationLabel: '2 min',
    summary:
      'Test Heroic 8.5H + Athletic mass and Planar Head inside Scene Figures, then switch to Écorché 6-Layer to reveal Anatomy Layers.',
    surface: 'studio',
    poseId: 'attention-stance',
    helperActionLabel: 'Heroic + Planar Head',
    secondaryHelperLabel: 'Switch to Écorché 6-Layer',
    objectives: [
      {
        id: 'anat-mass',
        label: 'Adjust Proportions / Body Mass or toggle Planar Head in Scene Figures',
        check: (t) => t.proportionOrMassChanged,
      },
      {
        id: 'anat-layer',
        label: 'Switch to Écorché 6-Layer to reveal the 6-Layer Anatomy Deck',
        check: (t) => t.anatomyOrStyleChanged,
      },
    ],
  },
  {
    id: 'photo-pose-ref',
    index: 6,
    sectionId: 'anatomy-ai',
    title: 'On-Device Photo -> Pose & Reference',
    durationLabel: '1 min',
    summary:
      'Open Photo -> Pose to retarget any reference image privately offline, or dock a 2D Reference overlay.',
    surface: 'studio',
    poseId: 'contrapposto',
    helperActionLabel: 'Open Photo -> Pose',
    secondaryHelperLabel: 'Open Guides & Ref',
    objectives: [
      {
        id: 'ai-open',
        label: 'Launch Photo -> Pose modal or open Guides & Ref panel',
        check: (t) => t.photoToPoseOrRefOpened,
      },
    ],
  },
  {
    id: 'pad-vellum-layers-zoom',
    index: 7,
    sectionId: 'atelier-pad',
    title: 'Vellum, Pencil Tooth, Floating Layers & Zoom',
    durationLabel: '2 min',
    summary:
      'Sketch with textured Pencil, watch Floating Layers auto-switch, double-tap active Pencil for Paper Grid, and zoom 200%.',
    surface: 'pad',
    padLayout: 'vellum',
    poseId: 'contrapposto',
    helperActionLabel: 'Zoom Vellum 175%',
    objectives: [
      {
        id: 'pad-draw',
        label: 'Draw at least 2 strokes on the Pad canvas',
        check: (t) => t.padTelemetry.totalStrokes >= 2,
      },
      {
        id: 'pad-zoom',
        label: 'Zoom/pan in Vellum (keeps 3D & 2D locked 1:1)',
        check: (t) => t.padZoomUsed,
      },
    ],
  },
  {
    id: 'pad-lasso-xray-eye',
    index: 8,
    sectionId: 'atelier-pad',
    title: 'Lasso Transform & X-Ray Score My Eye',
    durationLabel: '2 min',
    summary:
      'Circle strokes with Lasso to scale/flip/move them, then compare silhouette accuracy with Score My Eye.',
    surface: 'pad',
    padLayout: 'split',
    poseId: 'discobolus',
    helperActionLabel: 'Open X-Ray Check',
    objectives: [
      {
        id: 'lasso-draw',
        label: 'Draw a quick figure lay-in and transform with Lasso (Move/Scale/Flip)',
        check: (t) => t.padLassoUsed,
      },
      {
        id: 'xray-eye',
        label: 'Trigger X-Ray Check and run Score My Eye',
        check: (t) => t.padXRayUsed || t.padEyeScored,
      },
    ],
  },
  {
    id: 'export-psd-svg-timelapse',
    index: 9,
    sectionId: 'export-sharing',
    title: 'Layered .PSD, .SVG & 5s Timelapse',
    durationLabel: '1 min',
    summary:
      'Package Construction, Ink, and Value layers cleanly as a .PSD/.SVG or export a transparent 5s timelapse.',
    surface: 'pad',
    padLayout: 'split',
    poseId: 'neutral-standing',
    helperActionLabel: 'Export Blueprint SVG',
    objectives: [
      {
        id: 'exp-run',
        label: 'Run any Pad Export (.PSD / .PNG / .WebM) or Studio Blueprint SVG export',
        check: (t) => t.exportOrSnapshotUsed,
      },
    ],
  },
  {
    id: 'share-link-offline',
    index: 10,
    sectionId: 'export-sharing',
    title: 'Shareable 3D Links & Offline PWA',
    durationLabel: '1 min',
    summary:
      'Encode your complete rig, lighting, and camera into a tiny URL (/?p=...) and verify offline PWA readiness.',
    surface: 'studio',
    poseId: 'vitruvian-man',
    helperActionLabel: 'Copy Share 3D Link',
    secondaryHelperLabel: 'Check Offline Status',
    objectives: [
      {
        id: 'share-url',
        label: 'Generate or copy a Share 3D Link (/?p=...)',
        check: (t) => t.shareLinkUsed,
      },
      {
        id: 'pwa-check',
        label: 'Verify Offline PWA / local cache status in Stage',
        check: (t) => t.offlineChecked,
      },
    ],
  },
];

export const TUTORIAL_DRILL_BY_ID: Record<TutorialDrillId, TutorialDrillSpec> =
  Object.fromEntries(TUTORIAL_DRILLS.map((d) => [d.id, d])) as Record<
    TutorialDrillId,
    TutorialDrillSpec
  >;

export function isTutorialDrillId(value: string): value is TutorialDrillId {
  return Object.prototype.hasOwnProperty.call(TUTORIAL_DRILL_BY_ID, value);
}

export function getTutorialDrill(id: TutorialDrillId): TutorialDrillSpec {
  return TUTORIAL_DRILL_BY_ID[id];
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
    return parsed.filter(
      (id): id is TutorialDrillId =>
        typeof id === 'string' && isTutorialDrillId(id)
    );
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
