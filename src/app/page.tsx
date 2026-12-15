'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import dynamic from 'next/dynamic';
import { CompositionOverlay } from '@/components/CompositionOverlay';
import { FloatingSidebar } from '@/components/FloatingSidebar';
import { HeadUnitRuler } from '@/components/HeadUnitRuler';
import { JointControlPopover } from '@/components/JointControlPopover';
import {
  PhotoToPoseModal,
  type PhotoToPoseApplyPayload,
  type PhotoToPoseStageAllPayload,
} from '@/components/PhotoToPoseModal';
import { PoseLibraryModal } from '@/components/PoseLibraryModal';
import { PadWorkspace } from '@/components/pad/PadWorkspace';
import { usePwaState } from '@/components/PwaManager';
import {
  buildMatchedCameraView,
  retargetDetectedPersonToPose,
} from '@/ai/poseRetargeting';
import { ReferenceOverlay } from '@/components/ReferenceOverlay';
import {
  GestureGymActiveHud,
  type GymDurationOption,
  type GymSessionConfig,
  type GymStepTransitionPayload,
} from '@/components/school/GestureGym';
import {
  TutorialCoachOverlay,
  type BoneViewportProjection,
} from '@/components/school/TutorialCoachOverlay';
import {
  ShortcutsModal,
  type StudioHelpTab,
} from '@/components/ShortcutsModal';
import type { CodexSubTab } from '@/components/codex/CodexWorkspace';
import {
  StudioCanvas,
  type VellumOpticalSync,
} from '@/components/StudioCanvas';
import { StudioDock } from '@/components/StudioDock';
import {
  StudioRightRail,
  type RightRailTab,
} from '@/components/StudioRightRail';
import { StudioToast, type StudioToastData } from '@/components/StudioToast';
import { EyeIcon } from '@/components/StudioPrimitives';
import { WorkspaceModeBar } from '@/components/WorkspaceModeBar';
import {
  TUTORIAL_DRILLS,
  getNextTutorialDrill,
  getTutorialDrill,
  loadCompletedTutorialDrills,
  saveCompletedTutorialDrills,
  type TutorialDrillId,
  type TutorialTelemetry,
} from '@/data/appTutorialCurriculum';
import { HAND_GESTURE_BY_ID } from '@/data/handGestures';
import {
  clampStudioLighting,
  DEFAULT_STUDIO_LIGHTING,
  LIGHTING_PRESETS,
} from '@/data/lightingPresets';
import { MODEL_CATALOG, type MannequinModelId } from '@/data/modelCatalog';
import { getPosePreset } from '@/data/poses';
import {
  BODY_MASS_PRESETS,
  clampBodyMass,
  clampFigureProportions,
  DEFAULT_FIGURE_PROPORTIONS,
  PROPORTION_PRESETS,
  type BodyMassPresetId,
  type ProportionPresetId,
} from '@/data/proportions';
import {
  isStudioThemeId,
  STUDIO_THEMES,
  STUDIO_THEME_STORAGE_KEY,
} from '@/data/studioThemes';
import { useStudioShortcuts } from '@/hooks/useStudioShortcuts';
import { useViewportProfile } from '@/hooks/useViewportProfile';
import {
  CAMERA_PRESETS,
  isCoreBoneName,
  isLimbIKHandle,
  ZERO_JOINT_ANGLES,
  type AxisKey,
  type BodyMassMorphs,
  type CameraPreset,
  type CompositionCropRatio,
  type CompositionGridType,
  type ContextualAnchor,
  type DampingPreset,
  type ElevationCommand,
  type FigureProportions,
  type HandGestureId,
  type HandSide,
  type HeadRulerMetrics,
  type IKHandleId,
  type JointAngleCommand,
  type JointAngles,
  type JointsDisplayMode,
  type KeyLightSettings,
  type LayerVisibility,
  type LightingPresetId,
  type LimbIKHandleId,
  type PoseControlMode,
  type PosePresetCommand,
  type ReferenceOverlayState,
  type SnapshotBridge,
  type SnapshotOptions,
  type StudioThemeId,
  type SvgExportOptions,
} from '@/types/anatomy';
import {
  CODEX_VISUAL_STEPS,
  DEFAULT_CODEX_VISUAL_CONFIG,
  type AnatomyGlossaryEntry,
  type CodexChapterId,
  type CodexChapterMode,
  type CodexChapterSpec,
  type CodexEntitlementRecord,
  type CodexForensicToggle,
  type CodexLanguageMode,
  type CodexLessonStepId,
  type CodexPrefsState,
  type CodexProgressState,
  type CodexReelSpec,
  type CodexScrubberKind,
  type CodexStudioSheetSpec,
  type CodexTurnaroundPanelSpec,
  type CodexViewSnapId,
  type CodexVisualConfig,
  type CodexVisualStep,
  type RedlineRouletteTrapSpec,
  type RedlineSnapChallenge,
  type RouletteMode,
  type RouletteRoundResult,
  type RouletteSessionState,
  type StudyCardPayload,
  beatForLessonStep,
} from '@/types/codex';
import type {
  AtelierActiveSessionState,
  AtelierExaggerationStyle,
  AtelierMode,
  AtelierPaperThemeId,
  AtelierProgressState,
  AtelierSessionSpec,
  AtelierStageNumber,
} from '@/types/atelier';
import type { ProjectedBonePoint } from '@/components/codex/GuruShorthand3DOverlay';
import {
  awardCodexXp,
  createDefaultCodexPrefs,
  createDefaultCodexProgress,
  getLocalDateIso,
  loadCodexPrefs,
  loadCodexProgress,
  markSheetCompleted,
  recordCodexLessonStep,
  recordCodexPractice,
  recordRouletteRun,
  saveCodexPrefs,
  saveCodexStudyCapture,
} from '@/utils/codexProgress';
import type { CodexSpotlightState } from '@/components/codex/SpotlightHighlightOverlay';
import {
  hydrateCodexEntitlementOffline,
  isChapterUnlocked,
  loadCodexEntitlementSync,
} from '@/utils/codexEntitlement';

const CodexWorkspace = dynamic(
  () => import('@/components/codex/CodexWorkspace').then((m) => m.CodexWorkspace),
  { ssr: false }
);
const CodexOverlayBar = dynamic(
  () => import('@/components/codex/CodexOverlayBar').then((m) => m.CodexOverlayBar),
  { ssr: false }
);
const DeskDeckPanel = dynamic(
  () => import('@/components/codex/DeskDeckPanel').then((m) => m.DeskDeckPanel),
  { ssr: false }
);
const CodexUnlockModal = dynamic(
  () =>
    import('@/components/codex/CodexUnlockModal').then(
      (m) => m.CodexUnlockModal
    ),
  { ssr: false }
);
const CodexReelOverlay = dynamic(
  () =>
    import('@/components/codex/CodexReelOverlay').then(
      (m) => m.CodexReelOverlay
    ),
  { ssr: false }
);
const GuruShorthand3DOverlay = dynamic(
  () =>
    import('@/components/codex/GuruShorthand3DOverlay').then(
      (m) => m.GuruShorthand3DOverlay
    ),
  { ssr: false }
);
const SpotlightHighlightOverlay = dynamic(
  () =>
    import('@/components/codex/SpotlightHighlightOverlay').then(
      (m) => m.SpotlightHighlightOverlay
    ),
  { ssr: false }
);
const PadLabTemplates = dynamic(
  () =>
    import('@/components/pad/PadLabTemplates').then((m) => m.PadLabTemplates),
  { ssr: false }
);
const DailyRedlineRoulette = dynamic(
  () =>
    import('@/components/codex/DailyRedlineRoulette').then(
      (m) => m.DailyRedlineRoulette
    ),
  { ssr: false }
);
const ShareStudyCardModal = dynamic(
  () =>
    import('@/components/codex/ShareStudyCardModal').then(
      (m) => m.ShareStudyCardModal
    ),
  { ssr: false }
);
const AtelierSessionPlayer = dynamic(
  () =>
    import('@/components/codex/atelier/AtelierSessionPlayer').then(
      (m) => m.AtelierSessionPlayer
    ),
  { ssr: false }
);
const HumanDraftsmanOverlay = dynamic(
  () =>
    import('@/components/codex/atelier/HumanDraftsmanOverlay').then(
      (m) => m.HumanDraftsmanOverlay
    ),
  { ssr: false }
);
import {
  clampStudioDrawing,
  DEFAULT_STUDIO_DRAWING,
  isDrawingActive,
  type StudioDrawingConfig,
} from '@/types/drawing';
import {
  createEmptyPadDocument,
  type PadDocumentV1,
  type PadLayoutMode,
  type PadStudyRecord,
  type PadXRaySource,
  type WorkspaceTier,
} from '@/types/pad';
import type { PadBridge } from '@/types/padBridge';
import { savePadStudy } from '@/utils/padStorage';
import type { PoseBridge, PoseSnapshot, Vec3Tuple } from '@/types/poseIO';
import {
  createStudioProp,
  MAX_STUDIO_PROPS,
  type PropDropCommand,
  type PropTransformMode,
  type StudioProp,
  type StudioPropType,
} from '@/types/props';
import {
  buildZAnatomyPresetState,
  clampZAnatomy6Layers,
  cloneZAnatomy6Layers,
  createInitialMannequin,
  DEFAULT_Z_ANATOMY_6_LAYERS,
  detectMatchingZAnatomyPreset,
  MAX_MANNEQUINS,
  pickNextFinish,
  pickNextSpawnOffset,
  type MannequinFinish,
  type MannequinRecord,
  type ZAnatomy6LayerState,
  type ZAnatomyColorMode,
  type ZAnatomyLayerChannel,
  type ZAnatomyLayerKey,
  type ZAnatomyLayerPresetId,
} from '@/types/scene';
import {
  buildFocusedEcorcheLayers,
  buildPadXRayGhostLayers,
  focusEcorcheChannels,
  getCodexStep3ZAnatomyLayers,
} from '@/utils/zAnatomyMaterials';
import {
  MAX_CAMERA_BOOKMARKS,
  type CameraBookmark,
  type CameraBridge,
  type CameraViewState,
  type MortalMeshSceneFile,
} from '@/types/sceneIO';
import {
  EMPTY_POSE_HISTORY,
  initPoseHistory,
  pushPoseHistory,
  redoPoseHistory,
  undoPoseHistory,
  type PoseHistoryState,
} from '@/utils/poseHistory';
import {
  buildPoseSnapshotFromCanonicalAngles,
  decodeSharedPoseParams,
  encodeSharedPoseParams,
} from '@/utils/poseUrlCodec';
import {
  clonePoseSnapshot,
  downloadPoseFile,
} from '@/utils/poseSerialization';
import {
  clearSavedSceneFromLocalStorage,
  downloadSceneFile,
  loadSceneFromLocalStorage,
  parseSceneOrPoseFile,
  saveSceneToLocalStorage,
  serializeSceneFile,
} from '@/utils/sceneSerialization';
import {
  clampLensCurvature,
  DEFAULT_LENS_CURVATURE,
} from '@/utils/lensWarp';

const ZERO_IK_SWIVEL: Record<LimbIKHandleId, number> = {
  hand_l: 0,
  hand_r: 0,
  foot_l: 0,
  foot_r: 0,
};

const TOAST_DURATION_MS = 2500;
const AUTOSAVE_DEBOUNCE_MS = 600;

function buildCodexCarnisBeamSnapshot(dofParam?: string | null): PoseSnapshot {
  const parts = (dofParam ?? '')
    .split(',')
    .map((s) => Number.parseFloat(s.trim()))
    .map((n) => (Number.isFinite(n) ? n : 0));
  const elevationDeg = Math.max(0, Math.min(180, parts[0] ?? 24));
  const elbowDeg = Math.max(0, Math.min(145, parts[1] ?? 28));
  const pronationDeg = Math.max(-85, Math.min(85, parts[2] ?? 18));

  const clavicleElev = Math.round(Math.max(0, (elevationDeg - 30) / 3));
  const upperarmZ = Math.round(Math.max(-90, Math.min(90, 82 - elevationDeg * 0.92)));

  return buildPoseSnapshotFromCanonicalAngles({
    pelvis: { x: 2, y: 3, z: -2 },
    spine_01: { x: -1, y: -1, z: 1 },
    spine_02: { x: -1, y: -1, z: 1 },
    spine_03: { x: -1, y: -1, z: 1 },
    neck_01: { x: 4, y: 2, z: 0 },
    clavicle_l: { x: -4, y: 0, z: -3 },
    upperarm_l: { x: 10, y: 12, z: -80 },
    lowerarm_l: { x: 28, y: -12, z: 0 },
    clavicle_r: { x: clavicleElev, y: 0, z: 2 },
    upperarm_r: { x: 8, y: -10, z: upperarmZ },
    lowerarm_r: { x: elbowDeg, y: -pronationDeg, z: 0 },
    hand_r: { x: -6, y: 0, z: 0 },
  });
}

interface TutorialInteractionSignals {
  jointAdjusted: boolean;
  handGestureApplied: boolean;
  ikLockBodyUsed: boolean;
  ikHandleInteracted: boolean;
  fisheyeSwept: boolean;
  cameraChanged: boolean;
  lightingPresetChanged: boolean;
  proportionOrMassChanged: boolean;
  anatomyOrStyleChanged: boolean;
  flexorLayerAdjusted: boolean;
  photoToPoseOrRefOpened: boolean;
  padZoomUsed: boolean;
  padLassoUsed: boolean;
  padXRayUsed: boolean;
  padEyeScored: boolean;
  exportOrSnapshotUsed: boolean;
  shareLinkUsed: boolean;
  offlineChecked: boolean;
}

const DEFAULT_TUTORIAL_SIGNALS: TutorialInteractionSignals = {
  jointAdjusted: false,
  handGestureApplied: false,
  ikLockBodyUsed: false,
  ikHandleInteracted: false,
  fisheyeSwept: false,
  cameraChanged: false,
  lightingPresetChanged: false,
  proportionOrMassChanged: false,
  anatomyOrStyleChanged: false,
  flexorLayerAdjusted: false,
  photoToPoseOrRefOpened: false,
  padZoomUsed: false,
  padLassoUsed: false,
  padXRayUsed: false,
  padEyeScored: false,
  exportOrSnapshotUsed: false,
  shareLinkUsed: false,
  offlineChecked: false,
};

function parseTrailingInt(id: string): number {
  const match = /(\d+)$/.exec(id);
  return match ? Number(match[1]) : 0;
}

export default function HomePage() {
  const [studioTheme, setStudioTheme] = useState<StudioThemeId>('gray');
  const [layers, setLayers] = useState<LayerVisibility>({
    skeleton: false,
    muscle: false,
  });
  const [activePreset, setActivePreset] = useState<CameraPreset>('1-point');
  const [lensCurvature, setLensCurvature] = useState<number>(
    DEFAULT_LENS_CURVATURE
  );
  const [showPerspectiveGuides, setShowPerspectiveGuides] = useState(true);
  const [snapTrigger, setSnapTrigger] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [jointsDisplay, setJointsDisplay] = useState<JointsDisplayMode>('core');
  const [controlMode, setControlMode] = useState<PoseControlMode>('fk');
  const [jointLimitsEnabled, setJointLimitsEnabled] = useState(true);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [externalDeselectTrigger, setExternalDeselectTrigger] = useState(0);
  const [selectedBoneName, setSelectedBoneName] = useState<string | null>(null);
  const [selectedBoneAngles, setSelectedBoneAngles] =
    useState<JointAngles>(ZERO_JOINT_ANGLES);
  const [selectedIKHandle, setSelectedIKHandle] = useState<IKHandleId | null>(
    null
  );
  const [ikPinFeet, setIkPinFeet] = useState(true);
  const [ikLockBody, setIkLockBody] = useState(false);
  const [ikSwivelByHandle, setIkSwivelByHandle] =
    useState<Record<LimbIKHandleId, number>>(ZERO_IK_SWIVEL);
  const [contextualAnchor, setContextualAnchor] =
    useState<ContextualAnchor | null>(null);
  const [cameraRestSeq, setCameraRestSeq] = useState(0);
  const [activeHandGestureId, setActiveHandGestureId] =
    useState<HandGestureId | null>(null);
  const [jointAngleCommand, setJointAngleCommand] =
    useState<JointAngleCommand | null>(null);

  const [mannequins, setMannequins] = useState<MannequinRecord[]>(() => [
    createInitialMannequin(),
  ]);
  const mannequinsRef = useRef<MannequinRecord[]>(mannequins);
  mannequinsRef.current = mannequins;
  const [activeMannequinId, setActiveMannequinId] = useState<string>('figure-1');
  const [codexStep3AllFull, setCodexStep3AllFull] = useState(false);
  const [sceneLoadId, setSceneLoadId] = useState(0);

  const [studioProps, setStudioProps] = useState<StudioProp[]>([]);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [propTransformMode, setPropTransformMode] =
    useState<PropTransformMode>('translate');
  const [dropPropToFloorCommand, setDropPropToFloorCommand] =
    useState<PropDropCommand | null>(null);

  const [bookmarks, setBookmarks] = useState<CameraBookmark[]>([]);

  const [groundEnabled, setGroundEnabled] = useState(true);
  const [elevationCommand, setElevationCommand] =
    useState<ElevationCommand | null>(null);
  const [dropToFloorTrigger, setDropToFloorTrigger] = useState(0);
  const [moveBodyEnabled, setMoveBodyEnabled] = useState(false);

  const [posePresetCommand, setPosePresetCommand] =
    useState<PosePresetCommand | null>(null);

  const [gravityEnabled, setGravityEnabled] = useState(false);
  const [kineticCouplingEnabled, setKineticCouplingEnabled] = useState(false);
  const [dampingPreset, setDampingPreset] = useState<DampingPreset>('natural');

  const [keyLight, setKeyLight] = useState<KeyLightSettings>(
    DEFAULT_STUDIO_LIGHTING
  );
  const [drawing, setDrawing] = useState<StudioDrawingConfig>(
    DEFAULT_STUDIO_DRAWING
  );
  const [codexVisual, setCodexVisual] = useState<CodexVisualConfig>(
    DEFAULT_CODEX_VISUAL_CONFIG
  );
  const [codexEntitlement, setCodexEntitlement] =
    useState<CodexEntitlementRecord | null>(null);
  const [codexProgress, setCodexProgress] = useState<CodexProgressState>(() =>
    createDefaultCodexProgress()
  );
  const [codexPrefs, setCodexPrefs] = useState<CodexPrefsState>(() =>
    createDefaultCodexPrefs()
  );
  const [codexSpotlight, setCodexSpotlight] =
    useState<CodexSpotlightState | null>(null);
  const codexSpotlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const [codexUnlockModalOpen, setCodexUnlockModalOpen] = useState(false);
  const [codexUnlockModalTarget, setCodexUnlockModalTarget] = useState<
    string | undefined
  >(undefined);
  const [codexDeskDrawerOpen, setCodexDeskDrawerOpen] = useState(false);
  const [codexBarHeightPx, setCodexBarHeightPx] = useState(40);
  const [codexPeelPct, setCodexPeelPct] = useState(35);
  const [codexSniperResult, setCodexSniperResult] = useState<
    'idle' | 'hit' | 'bullseye'
  >('idle');
  const [codexReelSpec, setCodexReelSpec] = useState<CodexReelSpec | null>(null);
  const [codexOverlayTick, setCodexOverlayTick] = useState(0);
  const codexBeat5InitKeyRef = useRef('');
  const codexBeat3TrapSnapshotRef = useRef<{
    chapterId: CodexChapterId;
    dataUrl: string | null;
  } | null>(null);
  const [activeRouletteSession, setActiveRouletteSession] =
    useState<RouletteSessionState | null>(null);
  const pendingRouletteTrapAnglesRef = useRef<{
    angles: Record<string, JointAngles>;
    disableCoupling: boolean;
  } | null>(null);
  const [shareCardPayload, setShareCardPayload] =
    useState<StudyCardPayload | null>(null);
  const [isShareCardOpen, setIsShareCardOpen] = useState(false);
  const [pendingDeepLinkChapterId, setPendingDeepLinkChapterId] =
    useState<CodexChapterId | null>(null);
  const [activeCodexSession, setActiveCodexSession] = useState<{
    chapter: CodexChapterSpec;
    sheet: CodexStudioSheetSpec | null;
    mode: CodexChapterMode;
    lessonStep: CodexLessonStepId;
    forensicMode: CodexForensicToggle | null;
    activeStep: CodexVisualStep;
    scrubberValue: number;
    pocketSurface: 'studio' | 'pad';
    activeTurnaroundPanelId: string | null;
    forensicFixed: boolean;
  } | null>(null);
  const [padBridgeReadyVersion, setPadBridgeReadyVersion] = useState(0);
  const [codexLiveTelemetry, setCodexLiveTelemetry] = useState<{
    clavicleLX: number;
    cameraY: number;
    pinCount: number;
    pinNaNCount: number;
  }>({ clavicleLX: 0, cameraY: 1, pinCount: 0, pinNaNCount: 0 });
  const [showHeadRuler, setShowHeadRuler] = useState(false);
  const [headRulerMetrics, setHeadRulerMetrics] =
    useState<HeadRulerMetrics | null>(null);
  const [compositionCrop, setCompositionCrop] =
    useState<CompositionCropRatio>('off');
  const [compositionGrid, setCompositionGrid] =
    useState<CompositionGridType>('off');
  const [goldenSpiralFlip, setGoldenSpiralFlip] = useState(false);
  const [referenceImage, setReferenceImage] =
    useState<ReferenceOverlayState | null>(null);
  const referenceUrlRef = useRef<string | null>(null);
  const referenceFileRef = useRef<File | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isHudMinimized, setIsHudMinimized] = useState(false);
  const [activeRightRailTab, setActiveRightRailTab] =
    useState<RightRailTab | null>(null);
  const [isJointsPopoverOpen, setIsJointsPopoverOpen] = useState(false);
  const [isSnapshotOpen, setIsSnapshotOpen] = useState(false);
  const [snapshotFormat, setSnapshotFormat] = useState<'png' | 'svg'>('png');
  const [isStudioHelpOpen, setIsStudioHelpOpen] = useState(false);
  const [studioHelpTab, setStudioHelpTab] = useState<StudioHelpTab>('shortcuts');
  const [isPoseLibraryOpen, setIsPoseLibraryOpen] = useState(false);
  const [isPhotoToPoseOpen, setIsPhotoToPoseOpen] = useState(false);
  const [photoToPoseInitialFile, setPhotoToPoseInitialFile] =
    useState<File | null>(null);
  const [activeTutorialDrillId, setActiveTutorialDrillId] =
    useState<TutorialDrillId | null>(null);
  const [completedTutorialIds, setCompletedTutorialIds] = useState<
    TutorialDrillId[]
  >([]);
  const [codexSubTab, setCodexSubTab] = useState<CodexSubTab>('chapters');
  const [atelierProgress, setAtelierProgress] = useState<AtelierProgressState>({
    completedStages: {},
    lastSessionId: 'atelier-01',
    lastStage: 1,
    lastMode: 'watch',
    streakDays: 0,
    lastPracticedDay: null,
  });
  const [activeAtelierSession, setActiveAtelierSession] =
    useState<AtelierActiveSessionState | null>(null);
  const [activeAtelierSpec, setActiveAtelierSpec] =
    useState<AtelierSessionSpec | null>(null);
  const [showAtelierGuideInDraw, setShowAtelierGuideInDraw] = useState(true);
  const pendingAtelierGesturesRef = useRef<{
    left?: HandGestureId;
    right?: HandGestureId;
  } | null>(null);
  const pendingAtelierCameraRef = useRef<{
    session: AtelierSessionSpec;
    stage: AtelierStageNumber;
  } | null>(null);
  const atelierStageKeyRef = useRef<string>('');
  const [highlightedDrillId, setHighlightedDrillId] =
    useState<TutorialDrillId | null>(null);
  const [tutorialSignals, setTutorialSignals] =
    useState<TutorialInteractionSignals>(DEFAULT_TUTORIAL_SIGNALS);
  const [activeGymSession, setActiveGymSession] =
    useState<GymSessionConfig | null>(null);
  const [gymInitialInterval, setGymInitialInterval] =
    useState<GymDurationOption | null>(null);
  const [studyRefreshToken, setStudyRefreshToken] = useState(0);
  const [pendingDeepLinkDrillId, setPendingDeepLinkDrillId] =
    useState<TutorialDrillId | null>(null);

  const [workspaceTier, setWorkspaceTier] = useState<WorkspaceTier>('studio');
  const [padLayoutOverride, setPadLayoutOverride] =
    useState<PadLayoutMode | null>(null);
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [leftHandedFlip, setLeftHandedFlip] = useState(false);
  const [padFlipHorizontal, setPadFlipHorizontal] = useState(false);
  const [vellumOpacity, setVellumOpacity] = useState(0.35);
  const [vellumInteraction, setVellumInteraction] = useState<'draw' | 'pose'>(
    'draw'
  );
  const [vellumXRayActive, setVellumXRayActive] = useState(false);
  const [vellumZoomSync, setVellumZoomSync] = useState({
    zoom: 1,
    panX: 0,
    panY: 0,
    padOriginX: 0,
    padOriginY: 0,
    padWidth: 0,
    padHeight: 0,
  });
  const prevInPadVellumRef = useRef(false);

  const [historyById, setHistoryById] = useState<
    Record<string, PoseHistoryState>
  >({});
  const [poseCommitVersion, setPoseCommitVersion] = useState(0);
  const [bridgeReadyVersion, setBridgeReadyVersion] = useState(0);
  const [toast, setToast] = useState<StudioToastData | null>(null);

  const bridgesRef = useRef<Map<string, PoseBridge>>(new Map());
  const snapshotBridgeRef = useRef<SnapshotBridge | null>(null);
  const cameraBridgeRef = useRef<CameraBridge | null>(null);
  const padBridgeRef = useRef<PadBridge | null>(null);
  const pendingCodexPadRestoreRef = useRef<{
    chapterId: CodexChapterId;
    doc: PadDocumentV1;
  } | null>(null);
  const codexPadInitializedKeyRef = useRef<string>('');
  const pendingSandboxPadRestoreRef = useRef<PadDocumentV1 | null>(null);
  const savedPadXRayLayersRef = useRef<{
    mannequinId: string;
    layers: ZAnatomy6LayerState;
  } | null>(null);
  const vellumXRayBackupRef = useRef<{
    mannequinId: string;
    modelId: MannequinModelId;
    drawing: StudioDrawingConfig;
    snapshot: PoseSnapshot | null;
    zAnatomy6Layers?: ZAnatomy6LayerState;
  } | null>(null);
  const poseByIdRef = useRef<Map<string, PoseSnapshot>>(new Map());
  const pendingCameraRestoreRef = useRef<CameraViewState | null>(null);
  const isHydratedRef = useRef(false);
  const skipNextAutosaveRef = useRef(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sandboxSavedSceneRef = useRef<MortalMeshSceneFile | null>(null);
  const sandboxSavedPadDocRef = useRef<PadDocumentV1 | null>(null);
  const sandboxSavedTierRef = useRef<WorkspaceTier>('studio');
  const sandboxSavedKineticCouplingRef = useRef(false);
  const isSandboxModeRef = useRef(false);

  useEffect(() => {
    return () => {
      if (codexSpotlightTimerRef.current) {
        clearTimeout(codexSpotlightTimerRef.current);
        codexSpotlightTimerRef.current = null;
      }
    };
  }, []);
  const ignoreCameraRestUntilRef = useRef(0);
  const pendingCameraFocusBoneRef = useRef<{
    mannequinId: string;
    boneName: string;
  } | null>(null);
  const activeTutorialDrillIdRef = useRef<TutorialDrillId | null>(null);
  activeTutorialDrillIdRef.current = activeTutorialDrillId;
  const markTutorialSignal = useCallback(
    <K extends keyof TutorialInteractionSignals>(key: K) => {
      if (activeTutorialDrillIdRef.current === null) return;
      setTutorialSignals((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    },
    []
  );
  const selectedIKHandleRef = useRef<IKHandleId | null>(null);
  selectedIKHandleRef.current = selectedIKHandle;
  const controlModeRef = useRef<PoseControlMode>('fk');
  controlModeRef.current = controlMode;

  const nextFigureNumberRef = useRef(2);
  const nextPropSeqRef = useRef(1);
  const propDropSeqRef = useRef(0);
  const bookmarkSeqRef = useRef(1);
  const commandSeqRef = useRef(0);
  const elevationSeqRef = useRef(0);
  const posePresetSeqRef = useRef(0);
  const toastIdRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleViewportResize = useCallback(() => {
    cameraBridgeRef.current?.invalidateView();
  }, []);

  const viewport = useViewportProfile(handleViewportResize);
  const pwa = usePwaState();
  const prevAutoCollapseRef = useRef(false);

  const isDrawerOverlay = viewport.isMobile || viewport.isCompactLandscape;
  const shouldAutoCollapseSidebar =
    isDrawerOverlay || (viewport.isTablet && !viewport.isLandscape);

  useEffect(() => {
    if (shouldAutoCollapseSidebar && !prevAutoCollapseRef.current) {
      setIsSidebarOpen(false);
    }
    prevAutoCollapseRef.current = shouldAutoCollapseSidebar;
  }, [shouldAutoCollapseSidebar]);

  const activeMannequin =
    mannequins.find((m) => m.id === activeMannequinId) ?? mannequins[0];
  const activeLocked = activeMannequin?.locked ?? false;
  const activeHistory = historyById[activeMannequin.id] ?? EMPTY_POSE_HISTORY;
  const selectedProp =
    studioProps.find((p) => p.id === selectedPropId) ?? null;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      if (referenceUrlRef.current) {
        URL.revokeObjectURL(referenceUrlRef.current);
        referenceUrlRef.current = null;
      }
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, TOAST_DURATION_MS);
    },
    []
  );

  const applyParsedScene = useCallback(
    (sceneFile: MortalMeshSceneFile, options?: { silent?: boolean }) => {
      bridgesRef.current.clear();
      poseByIdRef.current.clear();

      const nextHistory: Record<string, PoseHistoryState> = {};
      let maxFigNum = 1;
      const restoredMannequins: MannequinRecord[] = sceneFile.mannequins.map(
        (m) => {
          maxFigNum = Math.max(maxFigNum, parseTrailingInt(m.id));
          const clonedPose = clonePoseSnapshot(m.pose);
          const restoredProps = clampFigureProportions(
            m.proportions ?? clonedPose.proportions
          );
          clonedPose.proportions = restoredProps;
          poseByIdRef.current.set(m.id, clonedPose);
          nextHistory[m.id] = initPoseHistory(clonedPose);
          return {
            id: m.id,
            name: m.name,
            modelId: m.modelId ?? 'classic',
            locked: m.locked,
            visible: m.visible,
            finish: m.finish,
            spawnOffset: [
              m.spawnOffset[0],
              m.spawnOffset[1],
              m.spawnOffset[2],
            ],
            elevationY: clonedPose.elevationY,
            groundSnapEnabled: clonedPose.groundSnapEnabled,
            pinnedBones: [...clonedPose.pinnedBones],
            activePosePresetId: m.activePosePresetId,
            proportions: restoredProps,
            planarHeadEnabled:
              m.modelId === 'z-anatomy' ? false : Boolean(m.planarHeadEnabled),
            muscleLayerEnabled: false,
            muscleOpacity: 0.88,
            ...(m.zAnatomy6Layers || m.zAnatomyLayers || m.modelId === 'z-anatomy'
              ? {
                  zAnatomy6Layers: clampZAnatomy6Layers(
                    m.zAnatomy6Layers,
                    m.zAnatomyLayers
                  ),
                }
              : {}),
            initialSnapshot: clonedPose,
            preserveExactRootPosition: true,
          };
        }
      );

      let maxPropNum = 0;
      const restoredProps: StudioProp[] = sceneFile.props.map((p) => {
        maxPropNum = Math.max(maxPropNum, parseTrailingInt(p.id));
        return {
          ...p,
          position: [p.position[0], p.position[1], p.position[2]],
          rotation: [p.rotation[0], p.rotation[1], p.rotation[2]],
          scale: [p.scale[0], p.scale[1], p.scale[2]],
        };
      });

      let maxBmNum = 0;
      const restoredBookmarks: CameraBookmark[] = sceneFile.bookmarks.map(
        (b) => {
          maxBmNum = Math.max(maxBmNum, parseTrailingInt(b.id));
          return {
            ...b,
            position: [b.position[0], b.position[1], b.position[2]],
            target: [b.target[0], b.target[1], b.target[2]],
          };
        }
      );

      nextFigureNumberRef.current = maxFigNum + 1;
      nextPropSeqRef.current = maxPropNum + 1;
      bookmarkSeqRef.current = maxBmNum + 1;

      setStudioTheme(sceneFile.studio.theme);
      setGroundEnabled(sceneFile.studio.groundEnabled);
      setGravityEnabled(sceneFile.studio.gravityEnabled);
      setDampingPreset(sceneFile.studio.gravityDamping);
      setJointLimitsEnabled(sceneFile.studio.jointLimitsEnabled);
      setControlMode(sceneFile.studio.controlMode);
      setKeyLight(clampStudioLighting(sceneFile.studio.keyLight));
      setActivePreset(sceneFile.studio.perspectiveMode ?? '1-point');
      setLensCurvature(
        clampLensCurvature(
          sceneFile.studio.lensCurvature ?? DEFAULT_LENS_CURVATURE
        )
      );
      setShowPerspectiveGuides(sceneFile.studio.showPerspectiveGuides ?? true);
      setShowHeadRuler(sceneFile.studio.showHeadRuler ?? false);
      setCompositionCrop(sceneFile.studio.compositionCrop ?? 'off');
      setCompositionGrid(sceneFile.studio.compositionGrid ?? 'off');
      setGoldenSpiralFlip(sceneFile.studio.goldenSpiralFlip ?? false);
      setDrawing(clampStudioDrawing(sceneFile.studio.drawing));

      setMannequins(restoredMannequins);
      setActiveMannequinId(sceneFile.activeMannequinId);
      setHistoryById(nextHistory);
      setStudioProps(restoredProps);
      setSelectedPropId(null);
      setBookmarks(restoredBookmarks);
      setSelectedBoneName(null);
      setSelectedBoneAngles(ZERO_JOINT_ANGLES);
      setSelectedIKHandle(null);
      setIkLockBody(false);
      setContextualAnchor(null);
      setActiveHandGestureId(null);
      setActiveRightRailTab(null);
      setIsJointsPopoverOpen(false);
      setMoveBodyEnabled(false);
      setSceneLoadId((prev) => prev + 1);

      if (cameraBridgeRef.current) {
        cameraBridgeRef.current.setView(sceneFile.camera, false);
      } else {
        pendingCameraRestoreRef.current = sceneFile.camera;
      }

      if (!options?.silent) {
        showToast('Scene loaded', 'success');
      }
    },
    [showToast]
  );

  // Restore URL deep link, saved session, or theme + tutorial progress on client mount
  useEffect(() => {
    setCompletedTutorialIds(loadCompletedTutorialDrills());

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const deepLink = decodeSharedPoseParams(window.location.search);

      if (urlParams.get('from') === 'codex-carnis') {
        skipNextAutosaveRef.current = true;
        const beamRegion = urlParams.get('region') ?? 'shoulder-arm';
        const beamPlate = urlParams.get('plate') ?? 'plate-1';
        const fig: MannequinRecord = {
          ...createInitialMannequin('female'),
          modelId: 'z-anatomy',
          planarHeadEnabled: false,
          muscleLayerEnabled: false,
          activePosePresetId: null,
          zAnatomy6Layers: cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS),
          initialSnapshot: buildCodexCarnisBeamSnapshot(urlParams.get('dof')),
          preserveExactRootPosition: false,
        };
        bridgesRef.current.clear();
        poseByIdRef.current.clear();
        setMannequins([fig]);
        setActiveMannequinId('figure-1');
        setHistoryById({});
        setStudioProps([]);
        setSelectedPropId(null);
        setWorkspaceTier('studio');
        setSceneLoadId((prev) => prev + 1);
        showToast(
          `Loaded Codex Carnis (${beamRegion} · ${beamPlate}) on Écorché 6-Layer`,
          'success'
        );
      } else if (deepLink.kind === 'shared') {
        skipNextAutosaveRef.current = true;
        const matchedPreset = deepLink.posePresetId
          ? getPosePreset(deepLink.posePresetId)
          : undefined;
        const fig: MannequinRecord = {
          id: 'figure-1',
          name: 'Figure 1',
          modelId: deepLink.modelId,
          locked: false,
          visible: true,
          finish: deepLink.finish,
          spawnOffset: [0, 0, 0],
          elevationY: matchedPreset && !matchedPreset.groundSnap ? matchedPreset.elevationY : 0,
          groundSnapEnabled: matchedPreset ? matchedPreset.groundSnap : true,
          pinnedBones: [],
          activePosePresetId: matchedPreset ? matchedPreset.id : null,
          proportions: clampFigureProportions(deepLink.proportions),
          ...(deepLink.modelId === 'z-anatomy'
            ? {
                zAnatomy6Layers: clampZAnatomy6Layers(
                  deepLink.zAnatomy6Layers,
                  deepLink.zAnatomyLayers
                ),
              }
            : {}),
          initialSnapshot: matchedPreset ? undefined : deepLink.poseSnapshot,
          preserveExactRootPosition: false,
        };
        bridgesRef.current.clear();
        poseByIdRef.current.clear();
        setMannequins([fig]);
        setActiveMannequinId('figure-1');
        setHistoryById({});
        setStudioProps([]);
        setSelectedPropId(null);
        setActivePreset(deepLink.perspective);
        setLensCurvature(deepLink.lensCurvature);
        setKeyLight(
          clampStudioLighting({
            ...DEFAULT_STUDIO_LIGHTING,
            ...deepLink.lighting,
          })
        );
        setDrawing(deepLink.drawing);
        ignoreCameraRestUntilRef.current = Date.now() + 300;
        if (cameraBridgeRef.current) {
          cameraBridgeRef.current.setView(deepLink.camera, false);
        } else {
          pendingCameraRestoreRef.current = deepLink.camera;
        }
        setSceneLoadId((prev) => prev + 1);
        showToast('Shared 3D pose loaded', 'success');
      } else if (deepLink.kind === 'pose') {
        const preset = getPosePreset(deepLink.poseId);
        if (preset) {
          skipNextAutosaveRef.current = true;
          const fig: MannequinRecord = {
            ...createInitialMannequin('female'),
            activePosePresetId: preset.id,
            groundSnapEnabled: preset.groundSnap,
            elevationY: preset.groundSnap ? 0 : preset.elevationY,
          };
          bridgesRef.current.clear();
          poseByIdRef.current.clear();
          setMannequins([fig]);
          setActiveMannequinId('figure-1');
          setHistoryById({});
          setStudioProps([]);
          setSelectedPropId(null);
          setSceneLoadId((prev) => prev + 1);
          showToast(`Loaded ${preset.name}`, 'success');
        }
      } else if (deepLink.kind === 'hand') {
        skipNextAutosaveRef.current = true;
        const fig: MannequinRecord = {
          ...createInitialMannequin('female'),
          activePosePresetId: null,
          initialSnapshot: deepLink.poseSnapshot,
          preserveExactRootPosition: false,
        };
        bridgesRef.current.clear();
        poseByIdRef.current.clear();
        setMannequins([fig]);
        setActiveMannequinId('figure-1');
        setHistoryById({});
        setStudioProps([]);
        setSelectedPropId(null);
        pendingCameraFocusBoneRef.current = {
          mannequinId: 'figure-1',
          boneName: 'hand_r',
        };
        setSceneLoadId((prev) => prev + 1);
        showToast(
          `${HAND_GESTURE_BY_ID[deepLink.gestureId].label} hand study loaded`,
          'success'
        );
      } else {
        const savedScene = loadSceneFromLocalStorage();
        if (savedScene) {
          skipNextAutosaveRef.current = true;
          applyParsedScene(savedScene, { silent: true });
        } else {
          const savedTheme = window.localStorage.getItem(
            STUDIO_THEME_STORAGE_KEY
          );
          if (savedTheme && isStudioThemeId(savedTheme)) {
            setStudioTheme(savedTheme);
          }
        }

        if (deepLink.kind === 'gym') {
          setGymInitialInterval(deepLink.interval);
          setCodexSubTab('gym');
          setWorkspaceTier('codex');
        } else if (deepLink.kind === 'codex') {
          setCodexSubTab(deepLink.tab ?? 'chapters');
          setWorkspaceTier('codex');
          if (deepLink.chapterId) {
            setPendingDeepLinkChapterId(deepLink.chapterId as CodexChapterId);
          } else if (deepLink.lessonId) {
            showToast('Anatomy modules live inside Codex', 'success');
          }
        } else if (deepLink.kind === 'tutorial') {
          setHighlightedDrillId(deepLink.drillId);
          if (deepLink.drillId) {
            setPendingDeepLinkDrillId(deepLink.drillId);
          } else {
            setWorkspaceTier('studio');
            setStudioHelpTab('tutorial');
            setIsStudioHelpOpen(true);
          }
        } else if (deepLink.kind === 'school') {
          setHighlightedDrillId(deepLink.drillId);
          if (deepLink.drillId) {
            setPendingDeepLinkDrillId(deepLink.drillId);
          } else {
            setCodexSubTab('chapters');
            setWorkspaceTier('codex');
          }
        } else if (deepLink.kind === 'invalid') {
          showToast(deepLink.error, 'error');
        } else if (window.location.hash === '#codex') {
          setCodexSubTab('chapters');
          setWorkspaceTier('codex');
        }
      }
    } catch {
      // Ignore storage / URL decode errors in restricted contexts
    } finally {
      isHydratedRef.current = true;
    }
  }, [applyParsedScene, showToast]);

  // Listen for live same-origin Codex Carnis "Beam to Mortal Mesh" postMessage events
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as {
        type?: string;
        payload?: { region?: string; plate?: string; dof?: string };
      } | null;
      if (!data || data.type !== 'CODEX_CARNIS_BEAM') return;

      const snap = buildCodexCarnisBeamSnapshot(data.payload?.dof);
      setMannequins((prev) => {
        const first = prev[0] ?? createInitialMannequin('female');
        return [
          {
            ...first,
            modelId: 'z-anatomy',
            planarHeadEnabled: false,
            muscleLayerEnabled: false,
            activePosePresetId: null,
            zAnatomy6Layers: cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS),
            initialSnapshot: snap,
            preserveExactRootPosition: false,
          },
          ...prev.slice(1),
        ];
      });
      setActiveMannequinId('figure-1');
      poseByIdRef.current.set('figure-1', clonePoseSnapshot(snap));
      setWorkspaceTier('studio');
      setSceneLoadId((prev) => prev + 1);
      showToast(
        `Beamed ${data.payload?.region ?? 'shoulder-arm'} study to Écorché 6-Layer`,
        'success'
      );
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [showToast]);

  // Offline-first hydration of Codex progress, prefs & license entitlement
  useEffect(() => {
    setCodexProgress(loadCodexProgress());
    setCodexPrefs(loadCodexPrefs());
    const syncEnt = loadCodexEntitlementSync();
    if (syncEnt) {
      setCodexEntitlement(syncEnt);
    }
    void hydrateCodexEntitlementOffline().then((hydrated) => {
      if (hydrated) {
        setCodexEntitlement(hydrated);
      }
    });
    void import('@/utils/atelierProgress').then(({ loadAtelierProgress }) => {
      setAtelierProgress(loadAtelierProgress());
    });
  }, []);

  const buildCurrentSceneFile = useCallback((): MortalMeshSceneFile => {
    const livePoseMap = new Map<string, PoseSnapshot>(poseByIdRef.current);
    for (const m of mannequins) {
      const liveSnap = bridgesRef.current.get(m.id)?.captureSnapshot();
      if (liveSnap) {
        livePoseMap.set(m.id, liveSnap);
      }
    }

    const liveCamera = cameraBridgeRef.current?.getView() ?? {
      position: [...CAMERA_PRESETS[activePreset].position] as [
        number,
        number,
        number,
      ],
      target: [...CAMERA_PRESETS[activePreset].target] as [
        number,
        number,
        number,
      ],
    };

    return serializeSceneFile({
      name: 'Mortal Mesh Studio Scene',
      mannequins,
      activeMannequinId: activeMannequin.id,
      poseById: livePoseMap,
      propsList: studioProps,
      studio: {
        theme: studioTheme,
        groundEnabled,
        gravityEnabled,
        gravityDamping: dampingPreset,
        jointLimitsEnabled,
        controlMode,
        keyLight,
        perspectiveMode: activePreset,
        lensCurvature,
        showPerspectiveGuides,
        showHeadRuler,
        compositionCrop,
        compositionGrid,
        goldenSpiralFlip,
        drawing,
      },
      camera: liveCamera,
      bookmarks,
    });
  }, [
    mannequins,
    activeMannequin.id,
    activePreset,
    lensCurvature,
    showPerspectiveGuides,
    showHeadRuler,
    compositionCrop,
    compositionGrid,
    goldenSpiralFlip,
    drawing,
    studioProps,
    studioTheme,
    groundEnabled,
    gravityEnabled,
    dampingPreset,
    jointLimitsEnabled,
    controlMode,
    keyLight,
    bookmarks,
  ]);

  useEffect(() => {
    if (!isHydratedRef.current || isSandboxModeRef.current) return;
    if (skipNextAutosaveRef.current) {
      skipNextAutosaveRef.current = false;
      return;
    }

    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = setTimeout(() => {
      if (isSandboxModeRef.current) return;
      saveSceneToLocalStorage(buildCurrentSceneFile());
      autosaveTimerRef.current = null;
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [
    buildCurrentSceneFile,
    poseCommitVersion,
  ]);

  const tryFocusPendingBone = useCallback(
    (id: string, bridge: PoseBridge | null | undefined) => {
      const pending = pendingCameraFocusBoneRef.current;
      if (!pending || pending.mannequinId !== id || !bridge) return;
      const pos = bridge.getBoneWorldPosition(pending.boneName);
      if (!pos) return;
      pendingCameraFocusBoneRef.current = null;
      const view: CameraViewState = {
        position: [pos[0] + 0.24, pos[1] + 0.08, pos[2] + 0.56],
        target: [pos[0], pos[1], pos[2]],
      };
      ignoreCameraRestUntilRef.current = Date.now() + 300;
      if (cameraBridgeRef.current) {
        cameraBridgeRef.current.setView(view, false);
      } else {
        pendingCameraRestoreRef.current = view;
      }
    },
    []
  );

  const handleMannequinBridgeChange = useCallback(
    (id: string, bridge: PoseBridge | null) => {
      if (bridge) {
        const wasMissing = !bridgesRef.current.has(id);
        bridgesRef.current.set(id, bridge);
        tryFocusPendingBone(id, bridge);
        if (wasMissing) {
          setBridgeReadyVersion((v) => v + 1);
        }
      } else {
        bridgesRef.current.delete(id);
      }
      (
        window as unknown as {
          __poseBridges?: Map<string, PoseBridge>;
        }
      ).__poseBridges = bridgesRef.current;
    },
    [tryFocusPendingBone]
  );

  const handleSnapshotBridgeReady = useCallback(
    (bridge: SnapshotBridge | null) => {
      snapshotBridgeRef.current = bridge;
      (
        window as unknown as {
          __snapshotBridge?: SnapshotBridge | null;
        }
      ).__snapshotBridge = bridge;
    },
    []
  );

  const handleCameraBridgeReady = useCallback((bridge: CameraBridge | null) => {
    cameraBridgeRef.current = bridge;
    if (bridge && pendingCameraRestoreRef.current) {
      const pending = pendingCameraRestoreRef.current;
      pendingCameraRestoreRef.current = null;
      bridge.setView(pending, false);
    }
  }, []);

  const handleInitialPoseSnapshot = useCallback(
    (id: string, snapshot: PoseSnapshot) => {
      poseByIdRef.current.set(id, clonePoseSnapshot(snapshot));
      setHistoryById((prev) => ({
        ...prev,
        [id]: prev[id] ?? initPoseHistory(snapshot),
      }));
      const bridge = bridgesRef.current.get(id);
      tryFocusPendingBone(id, bridge);
      setBridgeReadyVersion((v) => v + 1);
    },
    [tryFocusPendingBone]
  );

  const handleCommitPoseSnapshot = useCallback(
    (id: string, snapshot: PoseSnapshot) => {
      poseByIdRef.current.set(id, clonePoseSnapshot(snapshot));
      setHistoryById((prev) => ({
        ...prev,
        [id]: pushPoseHistory(prev[id] ?? EMPTY_POSE_HISTORY, snapshot),
      }));
      setPoseCommitVersion((prev) => prev + 1);
      markTutorialSignal('jointAdjusted');
    },
    [markTutorialSignal]
  );

  const handleCommitSliderHistory = useCallback(() => {
    if (activeLocked) return;
    const targetId = activeMannequin.id;
    const snapshot = bridgesRef.current.get(targetId)?.captureSnapshot();
    if (snapshot) {
      handleCommitPoseSnapshot(targetId, snapshot);
    }
  }, [activeLocked, activeMannequin.id, handleCommitPoseSnapshot]);

  const applyRestoredSnapshot = useCallback(
    (
      targetId: string,
      snapshot: PoseSnapshot,
      options?: { recomputeGroundIfSnapped?: boolean }
    ): PoseSnapshot | null => {
      const bridge = bridgesRef.current.get(targetId);
      if (!bridge) return null;

      const applied = bridge.applySnapshot(snapshot, options);
      if (!applied) return null;

      poseByIdRef.current.set(targetId, clonePoseSnapshot(applied));
      setGroundEnabled(applied.groundEnabled);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === targetId
            ? {
                ...m,
                elevationY: applied.elevationY,
                groundSnapEnabled: applied.groundSnapEnabled,
                pinnedBones: [...applied.pinnedBones],
                proportions: clampFigureProportions(
                  applied.proportions ?? m.proportions
                ),
                activePosePresetId: null,
              }
            : m
        )
      );
      setMoveBodyEnabled(false);
      return applied;
    },
    []
  );

  const handleSelectMannequin = useCallback(
    (id: string) => {
      setSelectedPropId(null);
      if (id === activeMannequinId) return;
      setActiveMannequinId(id);
      setSelectedBoneName(null);
      setSelectedBoneAngles(ZERO_JOINT_ANGLES);
      setSelectedIKHandle(null);
      setIkSwivelByHandle(ZERO_IK_SWIVEL);
      setContextualAnchor(null);
      setActiveHandGestureId(null);
      setMoveBodyEnabled(false);
    },
    [activeMannequinId]
  );

  const handleAddMannequin = useCallback(() => {
    if (mannequins.length >= MAX_MANNEQUINS) {
      showToast(`Maximum ${MAX_MANNEQUINS} figures reached`, 'error');
      return;
    }

    const num = nextFigureNumberRef.current;
    nextFigureNumberRef.current += 1;
    const newId = `figure-${num}`;
    const newRecord: MannequinRecord = {
      id: newId,
      name: `Figure ${num}`,
      modelId: 'classic',
      locked: false,
      visible: true,
      finish: pickNextFinish(mannequins.length),
      spawnOffset: pickNextSpawnOffset(mannequins),
      elevationY: 0,
      groundSnapEnabled: groundEnabled,
      pinnedBones: [],
      activePosePresetId: 't-pose',
      proportions: { ...DEFAULT_FIGURE_PROPORTIONS },
    };

    setMannequins((prev) => [...prev, newRecord]);
    setActiveMannequinId(newId);
    setSelectedPropId(null);
    setSelectedBoneName(null);
    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setSelectedIKHandle(null);
    setContextualAnchor(null);
    setActiveHandGestureId(null);
    setMoveBodyEnabled(false);
    showToast(`Added ${newRecord.name}`, 'success');
  }, [mannequins, groundEnabled, showToast]);

  const handleDuplicateMannequin = useCallback(() => {
    if (mannequins.length >= MAX_MANNEQUINS) {
      showToast(`Maximum ${MAX_MANNEQUINS} figures reached`, 'error');
      return;
    }

    const source = activeMannequin;
    if (!source) return;

    const snap = bridgesRef.current.get(source.id)?.captureSnapshot();
    const num = nextFigureNumberRef.current;
    nextFigureNumberRef.current += 1;
    const newId = `figure-${num}`;

    const duplicateRecord: MannequinRecord = {
      id: newId,
      name: `Figure ${num}`,
      modelId: source.modelId,
      previousModelId: source.previousModelId,
      locked: false,
      visible: true,
      finish: pickNextFinish(mannequins.length),
      spawnOffset: pickNextSpawnOffset(mannequins),
      elevationY: snap ? snap.elevationY : source.elevationY,
      groundSnapEnabled: snap
        ? snap.groundSnapEnabled
        : source.groundSnapEnabled,
      pinnedBones: snap ? [...snap.pinnedBones] : [...source.pinnedBones],
      activePosePresetId: source.activePosePresetId,
      proportions: clampFigureProportions(
        snap?.proportions ?? source.proportions
      ),
      ...(source.zAnatomy6Layers || source.zAnatomyLayers || source.modelId === 'z-anatomy'
        ? {
            zAnatomy6Layers: cloneZAnatomy6Layers(
              clampZAnatomy6Layers(source.zAnatomy6Layers, source.zAnatomyLayers)
            ),
          }
        : {}),
      planarHeadEnabled:
        source.modelId === 'z-anatomy'
          ? false
          : Boolean(source.planarHeadEnabled),
      muscleLayerEnabled: false,
      initialSnapshot: snap ? clonePoseSnapshot(snap) : undefined,
    };

    setMannequins((prev) => [...prev, duplicateRecord]);
    setActiveMannequinId(newId);
    setSelectedPropId(null);
    setSelectedBoneName(null);
    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setSelectedIKHandle(null);
    setContextualAnchor(null);
    setActiveHandGestureId(null);
    setMoveBodyEnabled(false);
    showToast(`Duplicated ${source.name}`, 'success');
  }, [mannequins, activeMannequin, showToast]);

  const handleToggleLockMannequin = useCallback(
    (id: string) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target) return;

      const nextLocked = !target.locked;
      setMannequins((prev) =>
        prev.map((m) => (m.id === id ? { ...m, locked: nextLocked } : m))
      );

      if (id === activeMannequin.id && nextLocked) {
        setSelectedBoneName(null);
        setSelectedBoneAngles(ZERO_JOINT_ANGLES);
        setSelectedIKHandle(null);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setContextualAnchor(null);
        setActiveHandGestureId(null);
        setMoveBodyEnabled(false);
      }

      showToast(
        nextLocked ? `${target.name} locked` : `${target.name} unlocked`,
        'success'
      );
    },
    [mannequins, activeMannequin.id, showToast]
  );

  const handleToggleVisibleMannequin = useCallback(
    (id: string) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target) return;

      const nextVisible = !target.visible;
      setMannequins((prev) =>
        prev.map((m) => (m.id === id ? { ...m, visible: nextVisible } : m))
      );

      if (id === activeMannequin.id && !nextVisible) {
        setSelectedBoneName(null);
        setSelectedBoneAngles(ZERO_JOINT_ANGLES);
        setSelectedIKHandle(null);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setContextualAnchor(null);
        setActiveHandGestureId(null);
        setMoveBodyEnabled(false);
      }
    },
    [mannequins, activeMannequin.id]
  );

  const handleChangeMannequinFinish = useCallback(
    (id: string, finish: MannequinFinish) => {
      setMannequins((prev) =>
        prev.map((m) => (m.id === id ? { ...m, finish } : m))
      );
    },
    []
  );

  const handleChangeMannequinModel = useCallback(
    (id: string, nextModelId: MannequinModelId) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target) return;
      if (target.locked) {
        showToast(`Unlock ${target.name} before switching models`, 'error');
        return;
      }
      if (target.modelId === nextModelId) return;

      const captured = bridgesRef.current.get(id)?.captureSnapshot();
      const cached = poseByIdRef.current.get(id);
      const snap = captured ?? cached ?? target.initialSnapshot;
      const clonedSnap = snap ? clonePoseSnapshot(snap) : undefined;

      if (savedPadXRayLayersRef.current?.mannequinId === id) {
        savedPadXRayLayersRef.current = null;
      }

      setMannequins((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const nextPrevModel: MannequinModelId | undefined =
            nextModelId === 'skeleton'
              ? m.modelId !== 'skeleton'
                ? m.modelId
                : m.previousModelId
              : nextModelId;
          return {
            ...m,
            modelId: nextModelId,
            previousModelId: nextPrevModel,
            muscleLayerEnabled: false,
            ...(nextModelId === 'z-anatomy'
              ? {
                  planarHeadEnabled: false,
                  zAnatomy6Layers: cloneZAnatomy6Layers(
                    clampZAnatomy6Layers(m.zAnatomy6Layers, m.zAnatomyLayers)
                  ),
                }
              : {}),
            spawnOffset: clonedSnap
              ? [clonedSnap.rootPosition[0], 0, clonedSnap.rootPosition[2]]
              : m.spawnOffset,
            elevationY: clonedSnap ? clonedSnap.elevationY : m.elevationY,
            pinnedBones: clonedSnap
              ? [...clonedSnap.pinnedBones]
              : m.pinnedBones,
            initialSnapshot: clonedSnap,
            preserveExactRootPosition: !m.groundSnapEnabled,
          };
        })
      );

      if (clonedSnap) {
        poseByIdRef.current.set(id, clonePoseSnapshot(clonedSnap));
      }

      if (id === activeMannequin.id) {
        setSelectedBoneName(null);
        setSelectedBoneAngles(ZERO_JOINT_ANGLES);
        setSelectedIKHandle(null);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setContextualAnchor(null);
        setActiveHandGestureId(null);
        setMoveBodyEnabled(false);
      }

      showToast(
        `Switched ${target.name} to ${MODEL_CATALOG[nextModelId].label}`,
        'success'
      );
    },
    [mannequins, activeMannequin.id, showToast]
  );

  const handleDeleteMannequin = useCallback(
    (id: string) => {
      if (mannequins.length <= 1) return;
      const targetIndex = mannequins.findIndex((m) => m.id === id);
      if (targetIndex === -1) return;

      const removed = mannequins[targetIndex];
      const remaining = mannequins.filter((m) => m.id !== id);
      poseByIdRef.current.delete(id);
      setMannequins(remaining);
      setHistoryById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });

      if (id === activeMannequin.id) {
        const nextActive =
          remaining[Math.min(targetIndex, remaining.length - 1)] ??
          remaining[0];
        setActiveMannequinId(nextActive.id);
        setSelectedBoneName(null);
        setSelectedBoneAngles(ZERO_JOINT_ANGLES);
        setSelectedIKHandle(null);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setContextualAnchor(null);
        setActiveHandGestureId(null);
        setMoveBodyEnabled(false);
      }

      showToast(`Removed ${removed.name}`, 'success');
    },
    [mannequins, activeMannequin.id, showToast]
  );

  const handleUndo = useCallback(() => {
    if (activeLocked || activeHistory.past.length === 0) return;

    const targetId = activeMannequin.id;
    const nextHistory = undoPoseHistory(activeHistory);
    if (!nextHistory.present) return;

    setHistoryById((prev) => ({
      ...prev,
      [targetId]: nextHistory,
    }));
    applyRestoredSnapshot(targetId, nextHistory.present);
    if (
      contextualAnchor &&
      contextualAnchor.kind !== 'prop' &&
      contextualAnchor.mannequinId === targetId &&
      (contextualAnchor.id === 'hand_l' || contextualAnchor.id === 'hand_r')
    ) {
      const side: HandSide = contextualAnchor.id === 'hand_l' ? 'l' : 'r';
      setActiveHandGestureId(
        bridgesRef.current.get(targetId)?.getHandGestureId(side) ?? null
      );
    }
    setPoseCommitVersion((prev) => prev + 1);
  }, [
    activeLocked,
    activeHistory,
    activeMannequin.id,
    applyRestoredSnapshot,
    contextualAnchor,
  ]);

  const handleRedo = useCallback(() => {
    if (activeLocked || activeHistory.future.length === 0) return;

    const targetId = activeMannequin.id;
    const nextHistory = redoPoseHistory(activeHistory);
    if (!nextHistory.present) return;

    setHistoryById((prev) => ({
      ...prev,
      [targetId]: nextHistory,
    }));
    applyRestoredSnapshot(targetId, nextHistory.present);
    if (
      contextualAnchor &&
      contextualAnchor.kind !== 'prop' &&
      contextualAnchor.mannequinId === targetId &&
      (contextualAnchor.id === 'hand_l' || contextualAnchor.id === 'hand_r')
    ) {
      const side: HandSide = contextualAnchor.id === 'hand_l' ? 'l' : 'r';
      setActiveHandGestureId(
        bridgesRef.current.get(targetId)?.getHandGestureId(side) ?? null
      );
    }
    setPoseCommitVersion((prev) => prev + 1);
  }, [
    activeLocked,
    activeHistory,
    activeMannequin.id,
    applyRestoredSnapshot,
    contextualAnchor,
  ]);

  const handleMirrorPose = useCallback(() => {
    if (activeLocked) {
      showToast('Unlock figure to mirror pose', 'error');
      return;
    }

    const targetId = activeMannequin.id;
    const mirrored = bridgesRef.current.get(targetId)?.mirrorCurrentPose();
    if (!mirrored) return;

    poseByIdRef.current.set(targetId, clonePoseSnapshot(mirrored));
    setGroundEnabled(mirrored.groundEnabled);
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === targetId
          ? {
              ...m,
              elevationY: mirrored.elevationY,
              groundSnapEnabled: mirrored.groundSnapEnabled,
              pinnedBones: [...mirrored.pinnedBones],
              activePosePresetId: null,
            }
          : m
      )
    );
    setMoveBodyEnabled(false);
    handleCommitPoseSnapshot(targetId, mirrored);
    showToast('Pose mirrored', 'success');
  }, [activeLocked, activeMannequin.id, handleCommitPoseSnapshot, showToast]);

  const handleExportPoseJson = useCallback(() => {
    const targetId = activeMannequin.id;
    const snapshot = bridgesRef.current.get(targetId)?.captureSnapshot();
    if (!snapshot) return;

    const presetName = activeMannequin.activePosePresetId
      ? getPosePreset(activeMannequin.activePosePresetId)?.label
      : undefined;
    downloadPoseFile(snapshot, presetName ?? activeMannequin.name);
    showToast('Pose saved', 'success');
  }, [activeMannequin, showToast]);

  const handleExportSceneJson = useCallback(() => {
    const sceneFile = buildCurrentSceneFile();
    downloadSceneFile(sceneFile);
    saveSceneToLocalStorage(sceneFile);
    showToast('Scene saved', 'success');
  }, [buildCurrentSceneFile, showToast]);

  const handleImportSceneOrPoseJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const raw: unknown = JSON.parse(text);
        const parsed = parseSceneOrPoseFile(raw);
        if (!parsed.ok) {
          showToast(parsed.error, 'error');
          return;
        }

        if (parsed.kind === 'scene') {
          applyParsedScene(parsed.file);
          saveSceneToLocalStorage(parsed.file);
          return;
        }

        if (activeLocked) {
          showToast('Unlock figure to load JSON', 'error');
          return;
        }

        const targetId = activeMannequin.id;
        const applied = applyRestoredSnapshot(targetId, parsed.file.pose, {
          recomputeGroundIfSnapped: true,
        });
        if (applied) {
          handleCommitPoseSnapshot(targetId, applied);
          showToast('Pose loaded', 'success');
        }
      } catch {
        showToast('Invalid JSON file', 'error');
      }
    },
    [
      activeLocked,
      activeMannequin.id,
      applyParsedScene,
      applyRestoredSnapshot,
      handleCommitPoseSnapshot,
      showToast,
    ]
  );

  const handleNewBlankScene = useCallback(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    clearSavedSceneFromLocalStorage();
    try {
      window.localStorage.removeItem(STUDIO_THEME_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    skipNextAutosaveRef.current = true;

    bridgesRef.current.clear();
    poseByIdRef.current.clear();
    nextFigureNumberRef.current = 2;
    nextPropSeqRef.current = 1;
    bookmarkSeqRef.current = 1;

    setStudioTheme('gray');
    setMannequins([createInitialMannequin('female')]);
    setActiveMannequinId('figure-1');
    setHistoryById({});
    setStudioProps([]);
    setSelectedPropId(null);
    setBookmarks([]);
    setSelectedBoneName(null);
    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setSelectedIKHandle(null);
    setIkPinFeet(true);
    setIkLockBody(false);
    setIkSwivelByHandle(ZERO_IK_SWIVEL);
    setControlMode('fk');
    setGroundEnabled(true);
    setGravityEnabled(false);
    setJointLimitsEnabled(true);
    setMoveBodyEnabled(false);
    setKeyLight(DEFAULT_STUDIO_LIGHTING);
    setDrawing(DEFAULT_STUDIO_DRAWING);
    setSnapshotFormat('png');
    setActivePreset('1-point');
    setLensCurvature(DEFAULT_LENS_CURVATURE);
    setShowPerspectiveGuides(true);
    setShowHeadRuler(false);
    setHeadRulerMetrics(null);
    setCompositionCrop('off');
    setCompositionGrid('off');
    setGoldenSpiralFlip(false);
    setContextualAnchor(null);
    setActiveHandGestureId(null);
    setActiveRightRailTab(null);
    setIsJointsPopoverOpen(false);
    setSnapTrigger((prev) => prev + 1);
    setSceneLoadId((prev) => prev + 1);
    showToast('Started new atelier scene', 'success');
  }, [showToast]);

  const handleChangeControlMode = useCallback((mode: PoseControlMode) => {
    setControlMode(mode);
    setMoveBodyEnabled(false);
    setSelectedPropId(null);
    setSelectedBoneName(null);
    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setSelectedIKHandle(null);
    setContextualAnchor(null);
    setActiveHandGestureId(null);
    if (mode === 'ik') {
      setJointsDisplay((prev) => (prev === 'hidden' ? 'core' : prev));
    }
  }, []);

  // Studio Props Handlers
  const handleSelectProp = useCallback((id: string | null) => {
    setSelectedPropId(id);
    if (id !== null) {
      setSelectedBoneName(null);
      setSelectedBoneAngles(ZERO_JOINT_ANGLES);
      setSelectedIKHandle(null);
      setMoveBodyEnabled(false);
    }
  }, []);

  const handleAddProp = useCallback(
    (type: StudioPropType) => {
      if (studioProps.length >= MAX_STUDIO_PROPS) {
        showToast(`Maximum ${MAX_STUDIO_PROPS} props reached`, 'error');
        return;
      }

      const seq = nextPropSeqRef.current;
      nextPropSeqRef.current += 1;
      const newProp = createStudioProp(type, studioProps, seq, groundEnabled);
      setStudioProps((prev) => [...prev, newProp]);
      handleSelectProp(newProp.id);
      showToast(`Added ${newProp.name}`, 'success');
    },
    [studioProps, groundEnabled, handleSelectProp, showToast]
  );

  const handleToggleLockProp = useCallback(
    (id: string) => {
      const target = studioProps.find((p) => p.id === id);
      if (!target) return;
      const nextLocked = !target.locked;
      setStudioProps((prev) =>
        prev.map((p) => (p.id === id ? { ...p, locked: nextLocked } : p))
      );
      if (nextLocked) {
        setContextualAnchor((prev) =>
          prev?.kind === 'prop' && prev.id === id ? null : prev
        );
      }
      showToast(
        nextLocked ? `${target.name} locked` : `${target.name} unlocked`,
        'success'
      );
    },
    [studioProps, showToast]
  );

  const handleToggleVisibleProp = useCallback((id: string) => {
    setStudioProps((prev) =>
      prev.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p))
    );
  }, []);

  const handleDeleteProp = useCallback(
    (id: string) => {
      const target = studioProps.find((p) => p.id === id);
      if (!target) return;
      setStudioProps((prev) => prev.filter((p) => p.id !== id));
      if (selectedPropId === id) {
        setSelectedPropId(null);
      }
      setContextualAnchor((prev) =>
        prev?.kind === 'prop' && prev.id === id ? null : prev
      );
      showToast(`Removed ${target.name}`, 'success');
    },
    [studioProps, selectedPropId, showToast]
  );

  const handleUpdatePropTransform = useCallback(
    (
      id: string,
      patch: {
        position: [number, number, number];
        rotation: [number, number, number];
        scale: [number, number, number];
      }
    ) => {
      setStudioProps((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                position: patch.position,
                rotation: patch.rotation,
                scale: patch.scale,
              }
            : p
        )
      );
    },
    []
  );

  const handleDropPropToFloor = useCallback((id: string) => {
    propDropSeqRef.current += 1;
    setDropPropToFloorCommand({ propId: id, seq: propDropSeqRef.current });
  }, []);

  const handleResetPropScale = useCallback((id: string) => {
    setStudioProps((prev) =>
      prev.map((p) => (p.id === id ? { ...p, scale: [1, 1, 1] } : p))
    );
  }, []);

  // Camera Bookmark Handlers
  const handleAddBookmark = useCallback(() => {
    if (bookmarks.length >= MAX_CAMERA_BOOKMARKS) {
      showToast(`Maximum ${MAX_CAMERA_BOOKMARKS} views saved`, 'error');
      return;
    }

    const view = cameraBridgeRef.current?.getView();
    if (!view) return;

    const seq = bookmarkSeqRef.current;
    bookmarkSeqRef.current += 1;
    const bookmark: CameraBookmark = {
      id: `bookmark-${seq}`,
      name: `View ${seq}`,
      position: view.position,
      target: view.target,
    };

    setBookmarks((prev) => [...prev, bookmark]);
    showToast(`Saved ${bookmark.name}`, 'success');
  }, [bookmarks.length, showToast]);

  const handleSelectBookmark = useCallback((bookmark: CameraBookmark) => {
    cameraBridgeRef.current?.setView(
      { position: bookmark.position, target: bookmark.target },
      true
    );
  }, []);

  const handleDeleteBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleChangeKeyLight = useCallback(
    (patch: Partial<KeyLightSettings>) => {
      setKeyLight((prev) => clampStudioLighting({ ...prev, ...patch }));
      if (patch.azimuth !== undefined || patch.elevation !== undefined || patch.intensity !== undefined || patch.presetId !== undefined) {
        markTutorialSignal('lightingPresetChanged');
      }
    },
    [markTutorialSignal]
  );

  const handleSelectLightingPreset = useCallback(
    (presetId: LightingPresetId) => {
      const preset = LIGHTING_PRESETS[presetId];
      setKeyLight((prev) =>
        clampStudioLighting({
          azimuth: preset.azimuth,
          elevation: preset.elevation,
          intensity: preset.intensity,
          rimIntensity: preset.rimIntensity,
          rimAzimuthOffset: preset.rimAzimuthOffset,
          fillIntensity: preset.fillIntensity,
          notanEnabled: prev.notanEnabled,
          notanSplit: prev.notanSplit,
          presetId,
        })
      );
      markTutorialSignal('lightingPresetChanged');
    },
    [markTutorialSignal]
  );

  const handleResetKeyLight = useCallback(() => {
    setKeyLight(DEFAULT_STUDIO_LIGHTING);
  }, []);

  const handleChangeDrawing = useCallback(
    (patch: Partial<StudioDrawingConfig>) => {
      setDrawing((prev) => {
        const merged = { ...prev, ...patch };
        if (
          patch.drawingStyle === 'skeleton-sheet' &&
          prev.drawingStyle !== 'skeleton-sheet'
        ) {
          merged.showLandmarks = true;
        }
        return clampStudioDrawing(merged);
      });
      if (
        patch.drawingStyle !== undefined ||
        patch.constructiveMode !== undefined ||
        patch.showCrossContours !== undefined
      ) {
        markTutorialSignal('anatomyOrStyleChanged');
      }
    },
    [markTutorialSignal]
  );

  const handleResetDrawing = useCallback(() => {
    setDrawing(DEFAULT_STUDIO_DRAWING);
  }, []);

  const handleChangeMannequinProportions = useCallback(
    (id: string, patch: Partial<FigureProportions>) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target || target.locked) return;

      const nextProps = clampFigureProportions({
        ...target.proportions,
        ...patch,
      });
      const snapped = bridgesRef.current.get(id)?.syncProportions(nextProps, false);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                proportions: nextProps,
                elevationY: snapped ? snapped.elevationY : m.elevationY,
              }
            : m
        )
      );
      markTutorialSignal('proportionOrMassChanged');
    },
    [mannequins, markTutorialSignal]
  );

  const handleApplyProportionPreset = useCallback(
    (id: string, presetId: ProportionPresetId) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target || target.locked) {
        if (target?.locked) {
          showToast(`Unlock ${target.name} before editing proportions`, 'error');
        }
        return;
      }

      const nextProps = clampFigureProportions({
        ...PROPORTION_PRESETS[presetId].proportions,
        bodyMass: target.proportions.bodyMass,
      });
      const snapped = bridgesRef.current.get(id)?.syncProportions(nextProps, true);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                proportions: nextProps,
                elevationY: snapped ? snapped.elevationY : m.elevationY,
              }
            : m
        )
      );
      markTutorialSignal('proportionOrMassChanged');
    },
    [mannequins, markTutorialSignal, showToast]
  );

  const handleChangeBodyMass = useCallback(
    (id: string, patch: Partial<BodyMassMorphs>) => {
      const target = mannequins.find((m) => m.id === id);
      if (
        !target ||
        target.locked ||
        !MODEL_CATALOG[target.modelId].supportsBodyMassMorphs
      ) {
        return;
      }
      const nextBodyMass = clampBodyMass({
        ...target.proportions.bodyMass,
        ...patch,
      });
      handleChangeMannequinProportions(id, { bodyMass: nextBodyMass });
    },
    [mannequins, handleChangeMannequinProportions]
  );

  const handleApplyBodyMassPreset = useCallback(
    (id: string, presetId: BodyMassPresetId) => {
      const target = mannequins.find((m) => m.id === id);
      if (!target || target.locked) {
        if (target?.locked) {
          showToast(`Unlock ${target.name} before editing body mass`, 'error');
        }
        return;
      }
      if (!MODEL_CATALOG[target.modelId].supportsBodyMassMorphs) {
        showToast(
          target.modelId === 'z-anatomy'
            ? 'Body mass morphs are N/A on Écorché'
            : 'Body mass morphs require a surface mannequin',
          'error'
        );
        return;
      }
      const nextProps = clampFigureProportions({
        ...target.proportions,
        bodyMass: { ...BODY_MASS_PRESETS[presetId].bodyMass },
      });
      const snapped = bridgesRef.current.get(id)?.syncProportions(nextProps, true);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                proportions: nextProps,
                elevationY: snapped ? snapped.elevationY : m.elevationY,
              }
            : m
        )
      );
      markTutorialSignal('proportionOrMassChanged');
    },
    [mannequins, markTutorialSignal, showToast]
  );

  const handleTogglePlanarHead = useCallback(() => {
    if (
      !activeMannequin ||
      activeMannequin.locked ||
      !MODEL_CATALOG[activeMannequin.modelId].supportsPlanarHead
    ) {
      return;
    }
    const nextEnabled = !activeMannequin.planarHeadEnabled;
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id
          ? { ...m, planarHeadEnabled: nextEnabled }
          : m
      )
    );
    markTutorialSignal('proportionOrMassChanged');
    markTutorialSignal('anatomyOrStyleChanged');
    showToast(
      nextEnabled ? 'Planar Head & Neck Bust enabled' : 'Planar Head hidden',
      'success'
    );
  }, [activeMannequin, markTutorialSignal, showToast]);

  const handleFrameBust = useCallback(() => {
    if (!activeMannequin || !cameraBridgeRef.current) return;
    const bridge = bridgesRef.current.get(activeMannequin.id);
    const headPos = bridge?.getBoneWorldPosition('Head');
    const neckPos = bridge?.getBoneWorldPosition('neck_01');
    const tx = headPos ? headPos[0] : activeMannequin.spawnOffset[0];
    const ty =
      headPos && neckPos
        ? (headPos[1] + neckPos[1]) * 0.5 + 0.03
        : headPos
          ? headPos[1]
          : 1.56;
    const tz = headPos ? headPos[2] : activeMannequin.spawnOffset[2];
    cameraBridgeRef.current.setView(
      {
        position: [tx + 0.14, ty + 0.06, tz + 0.78],
        target: [tx, ty - 0.02, tz],
      },
      true
    );
  }, [activeMannequin]);

  const handleChangeZAnatomy6LayerChannel = useCallback(
    (layerKey: ZAnatomyLayerKey, patch: Partial<ZAnatomyLayerChannel>) => {
      if (!activeMannequin || activeMannequin.locked) return;
      setMannequins((prev) =>
        prev.map((m) => {
          if (m.id !== activeMannequin.id) return m;
          const current = clampZAnatomy6Layers(
            m.zAnatomy6Layers,
            m.zAnatomyLayers
          );
          const nextChannel = {
            ...current.layers[layerKey],
            ...patch,
          };
          return {
            ...m,
            zAnatomy6Layers: clampZAnatomy6Layers({
              colorMode: current.colorMode,
              layers: {
                ...current.layers,
                [layerKey]: nextChannel,
              },
            }),
          };
        })
      );
      markTutorialSignal('anatomyOrStyleChanged');
      if (layerKey === 'muscle_flexor') {
        markTutorialSignal('flexorLayerAdjusted');
      }
    },
    [activeMannequin, markTutorialSignal]
  );

  const handleApplyZAnatomyPreset = useCallback(
    (preset: ZAnatomyLayerPresetId) => {
      if (!activeMannequin || activeMannequin.locked) return;
      const presetLabels: Record<ZAnatomyLayerPresetId, string> = {
        full: 'Full Écorché (6/6)',
        'skeleton-only': 'Skeleton Only',
        'xray-muscles': 'X-Ray Muscles (30%)',
        'prime-movers': 'Prime Movers',
      };
      setMannequins((prev) =>
        prev.map((m) => {
          if (m.id !== activeMannequin.id) return m;
          const current = clampZAnatomy6Layers(
            m.zAnatomy6Layers,
            m.zAnatomyLayers
          );
          return {
            ...m,
            zAnatomy6Layers: buildZAnatomyPresetState(preset, current.colorMode),
          };
        })
      );
      markTutorialSignal('anatomyOrStyleChanged');
      showToast(presetLabels[preset], 'success');
    },
    [activeMannequin, markTutorialSignal, showToast]
  );

  const handleChangeZAnatomyColorMode = useCallback(
    (colorMode: ZAnatomyColorMode) => {
      if (!activeMannequin || activeMannequin.locked) return;
      setMannequins((prev) =>
        prev.map((m) => {
          if (m.id !== activeMannequin.id) return m;
          const current = clampZAnatomy6Layers(
            m.zAnatomy6Layers,
            m.zAnatomyLayers
          );
          return {
            ...m,
            zAnatomy6Layers: {
              ...cloneZAnatomy6Layers(current),
              colorMode,
            },
          };
        })
      );
      markTutorialSignal('anatomyOrStyleChanged');
      const modeLabel =
        colorMode === 'studio'
          ? 'Studio Clay Palette'
          : 'Functional 6-Layer Palette';
      showToast(modeLabel, 'success');
    },
    [activeMannequin, markTutorialSignal, showToast]
  );

  const handleSwitchToSculptedEcorche = useCallback(() => {
    if (!activeMannequin || activeMannequin.locked) return;
    handleChangeMannequinModel(activeMannequin.id, 'z-anatomy');
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id
          ? {
              ...m,
              planarHeadEnabled: false,
              muscleLayerEnabled: false,
              zAnatomy6Layers: cloneZAnatomy6Layers(DEFAULT_Z_ANATOMY_6_LAYERS),
            }
          : m
      )
    );
    markTutorialSignal('anatomyOrStyleChanged');
  }, [activeMannequin, handleChangeMannequinModel, markTutorialSignal]);

  const handleImportReferenceImage = useCallback(
    (file: File) => {
      if (referenceUrlRef.current) {
        URL.revokeObjectURL(referenceUrlRef.current);
        referenceUrlRef.current = null;
      }
      referenceFileRef.current = file;
      const url = URL.createObjectURL(file);
      referenceUrlRef.current = url;
      setReferenceImage((prev) => ({
        objectUrl: url,
        filename: file.name,
        mode: prev?.mode ?? 'backdrop',
        opacity: prev ? prev.opacity : 0.35,
        scale: prev ? prev.scale : 1,
        flipH: prev?.flipH ?? false,
        locked: prev?.locked ?? true,
        offsetX: 0,
        offsetY: 0,
      }));
      showToast('Reference image loaded', 'success');
    },
    [showToast]
  );

  const handlePinPhotoReferenceBackdrop = useCallback((file: File) => {
    if (referenceUrlRef.current) {
      URL.revokeObjectURL(referenceUrlRef.current);
      referenceUrlRef.current = null;
    }
    referenceFileRef.current = file;
    const url = URL.createObjectURL(file);
    referenceUrlRef.current = url;
    setReferenceImage({
      objectUrl: url,
      filename: file.name,
      mode: 'backdrop',
      opacity: 0.35,
      scale: 1,
      flipH: false,
      locked: true,
      offsetX: 0,
      offsetY: 0,
    });
  }, []);

  const handleUpdateReferenceImage = useCallback(
    (patch: Partial<ReferenceOverlayState>) => {
      setReferenceImage((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    []
  );

  const handleRemoveReferenceImage = useCallback(() => {
    if (referenceUrlRef.current) {
      URL.revokeObjectURL(referenceUrlRef.current);
      referenceUrlRef.current = null;
    }
    referenceFileRef.current = null;
    setReferenceImage(null);
  }, []);

  const handleOpenPhotoToPose = useCallback(
    (initialFile: File | null = null) => {
      setActiveRightRailTab(null);
      setIsJointsPopoverOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsPoseLibraryOpen(false);
      setPhotoToPoseInitialFile(initialFile);
      setIsPhotoToPoseOpen(true);
      markTutorialSignal('photoToPoseOrRefOpened');
    },
    [markTutorialSignal]
  );

  const handleApplyPhotoPose = useCallback(
    ({
      person,
      file,
      pinBackdrop,
      matchHandGestures,
      matchCameraAngle,
    }: PhotoToPoseApplyPayload) => {
      if (activeLocked) {
        showToast('Unlock figure to apply', 'error');
        return;
      }

      try {
        const targetId = activeMannequin.id;
        const retargeted = retargetDetectedPersonToPose(person, {
          includeHandGestures: matchHandGestures,
          normalizeFacingYaw: matchCameraAngle,
          groundEnabled,
          groundSnapEnabled: activeMannequin.groundSnapEnabled,
        });

        const applied = bridgesRef.current
          .get(targetId)
          ?.applyReconstructedPose(retargeted.snapshot, {
            preserveRootXZ: true,
          });
        if (!applied) {
          showToast('Figure rig not ready yet — try again in a moment', 'error');
          return;
        }

        poseByIdRef.current.set(targetId, clonePoseSnapshot(applied));
        setMoveBodyEnabled(false);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === targetId
              ? {
                  ...m,
                  elevationY: applied.elevationY,
                  groundSnapEnabled: applied.groundSnapEnabled,
                  pinnedBones: [...applied.pinnedBones],
                  activePosePresetId: null,
                }
              : m
          )
        );
        handleCommitPoseSnapshot(targetId, applied);
        setPoseCommitVersion((prev) => prev + 1);

        if (pinBackdrop) {
          handlePinPhotoReferenceBackdrop(file);
        }

        if (matchCameraAngle) {
          const camView = buildMatchedCameraView(
            retargeted.cameraEstimate,
            applied.rootPosition
          );
          cameraBridgeRef.current?.setView(camView, true);
        }

        setIsPhotoToPoseOpen(false);
        setPhotoToPoseInitialFile(null);
        const modelLabel = MODEL_CATALOG[activeMannequin.modelId].label;
        showToast(
          `Pose reconstructed on ${modelLabel} — drag IK handles to fine-tune`,
          'success'
        );
      } catch {
        showToast('Unable to retarget detected landmarks onto figure', 'error');
      }
    },
    [
      activeLocked,
      activeMannequin,
      groundEnabled,
      handleCommitPoseSnapshot,
      handlePinPhotoReferenceBackdrop,
      showToast,
    ]
  );

  const handleStageAllPhotoPoses = useCallback(
    ({
      people,
      file,
      pinBackdrop,
      matchHandGestures,
      matchCameraAngle,
    }: PhotoToPoseStageAllPayload) => {
      const targetCount = Math.min(people.length, MAX_MANNEQUINS);
      if (targetCount === 0) return;

      try {
        const spacingX = targetCount <= 2 ? 1.15 : 1.05;
        const centerShift = ((targetCount - 1) * spacingX) / 2;

        const reusable = [
          ...(!activeMannequin.locked ? [activeMannequin] : []),
          ...mannequins.filter(
            (m) => m.id !== activeMannequin.id && !m.locked
          ),
        ];

        const updatedIds = new Set<string>();
        const spawnedRecords: MannequinRecord[] = [];
        const patchById = new Map<
          string,
          { applied: PoseSnapshot; x: number }
        >();

        for (let i = 0; i < targetCount; i += 1) {
          const person = people[i];
          const xPos = Number((i * spacingX - centerShift).toFixed(2));
          const retargeted = retargetDetectedPersonToPose(person, {
            includeHandGestures: matchHandGestures,
            normalizeFacingYaw: false,
            groundEnabled,
            groundSnapEnabled: groundEnabled,
          });
          const stagedSnap: PoseSnapshot = {
            ...retargeted.snapshot,
            rootPosition: [xPos, retargeted.snapshot.rootPosition[1], 0],
            proportions: { ...DEFAULT_FIGURE_PROPORTIONS },
          };

          const existing = reusable[i];
          if (existing) {
            const applied = bridgesRef.current
              .get(existing.id)
              ?.applyReconstructedPose(stagedSnap, { preserveRootXZ: false });
            if (applied) {
              poseByIdRef.current.set(existing.id, clonePoseSnapshot(applied));
              handleCommitPoseSnapshot(existing.id, applied);
              updatedIds.add(existing.id);
              patchById.set(existing.id, { applied, x: xPos });
            }
          } else if (mannequins.length + spawnedRecords.length < MAX_MANNEQUINS) {
            const num = nextFigureNumberRef.current;
            nextFigureNumberRef.current += 1;
            const newId = `figure-${num}`;
            const clonedSnap = clonePoseSnapshot(stagedSnap);
            poseByIdRef.current.set(newId, clonedSnap);
            spawnedRecords.push({
              id: newId,
              name: `Figure ${num}`,
              modelId: activeMannequin.modelId,
              previousModelId: activeMannequin.previousModelId,
              locked: false,
              visible: true,
              finish: pickNextFinish(
                mannequins.length + spawnedRecords.length
              ),
              spawnOffset: [xPos, 0, 0],
              elevationY: clonedSnap.elevationY,
              groundSnapEnabled: groundEnabled,
              pinnedBones: [],
              activePosePresetId: null,
              proportions: { ...DEFAULT_FIGURE_PROPORTIONS },
              initialSnapshot: clonedSnap,
            });
          }
        }

        setMannequins((prev) => {
          const updated = prev.map((m) => {
            const p = patchById.get(m.id);
            if (!p) return m;
            return {
              ...m,
              spawnOffset: [p.x, 0, 0] as [number, number, number],
              elevationY: p.applied.elevationY,
              groundSnapEnabled: p.applied.groundSnapEnabled,
              pinnedBones: [...p.applied.pinnedBones],
              activePosePresetId: null,
            };
          });
          return [...updated, ...spawnedRecords];
        });

        setMoveBodyEnabled(false);
        setIkSwivelByHandle(ZERO_IK_SWIVEL);
        setPoseCommitVersion((prev) => prev + 1);

        if (pinBackdrop) {
          handlePinPhotoReferenceBackdrop(file);
        }

        if (matchCameraAngle) {
          cameraBridgeRef.current?.setView(
            {
              position: [0, 1.35, 5.2 + targetCount * 0.45],
              target: [0, 0.98, 0],
            },
            true
          );
        }

        setIsPhotoToPoseOpen(false);
        setPhotoToPoseInitialFile(null);
        const totalApplied = updatedIds.size + spawnedRecords.length;
        showToast(
          `Staged ${totalApplied} reconstructed ${totalApplied === 1 ? 'figure' : 'figures'}`,
          'success'
        );
      } catch {
        showToast('Unable to stage all detected poses', 'error');
      }
    },
    [
      activeMannequin,
      groundEnabled,
      handleCommitPoseSnapshot,
      handlePinPhotoReferenceBackdrop,
      mannequins,
      showToast,
    ]
  );

  const handleUpdateReferenceOffset = useCallback((x: number, y: number) => {
    setReferenceImage((prev) =>
      prev ? { ...prev, offsetX: x, offsetY: y } : prev
    );
  }, []);

  const handleToggleReferenceLock = useCallback(() => {
    setReferenceImage((prev) =>
      prev ? { ...prev, locked: !prev.locked } : prev
    );
  }, []);

  const handleToggleRightRailTab = useCallback(
    (tab: RightRailTab) => {
      setActiveRightRailTab((prev) => {
        const next = prev === tab ? null : tab;
        if (next !== null) {
          setIsJointsPopoverOpen(false);
          setIsSnapshotOpen(false);
          setIsStudioHelpOpen(false);
          if (next === 'guides') {
            markTutorialSignal('photoToPoseOrRefOpened');
          }
        }
        return next;
      });
    },
    [markTutorialSignal]
  );

  const handleToggleJointsPopover = useCallback(() => {
    if (!isJointsPopoverOpen) {
      setActiveRightRailTab(null);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
    }
    setIsJointsPopoverOpen(!isJointsPopoverOpen);
  }, [isJointsPopoverOpen]);

  const handleToggleSnapshot = useCallback(() => {
    if (!isSnapshotOpen) {
      setActiveRightRailTab(null);
      setIsJointsPopoverOpen(false);
      setIsStudioHelpOpen(false);
    }
    setIsSnapshotOpen(!isSnapshotOpen);
  }, [isSnapshotOpen]);

  const handleOpenSnapshotSvg = useCallback(() => {
    setActiveRightRailTab(null);
    setIsJointsPopoverOpen(false);
    setIsStudioHelpOpen(false);
    setSnapshotFormat('svg');
    setIsSnapshotOpen(true);
  }, []);

  const handleOpenStudioHelp = useCallback(
    (tab: StudioHelpTab) => {
      if (isStudioHelpOpen && studioHelpTab === tab) {
        setIsStudioHelpOpen(false);
        return;
      }
      setActiveRightRailTab(null);
      setIsJointsPopoverOpen(false);
      setIsSnapshotOpen(false);
      setStudioHelpTab(tab);
      setIsStudioHelpOpen(true);
    },
    [isStudioHelpOpen, studioHelpTab]
  );

  const handleCaptureSnapshot = useCallback(
    (options: SnapshotOptions) => {
      const result = snapshotBridgeRef.current?.captureSnapshot(options);
      setIsSnapshotOpen(false);
      if (result) {
        markTutorialSignal('exportOrSnapshotUsed');
        showToast(
          options.transparent
            ? 'Transparent PNG exported'
            : 'Studio PNG exported',
          'success'
        );
      } else {
        showToast('Failed to export PNG snapshot', 'error');
      }
    },
    [markTutorialSignal, showToast]
  );

  const handleExportBlueprintSvg = useCallback(
    (options: SvgExportOptions) => {
      const result = snapshotBridgeRef.current?.exportBlueprintSvg(options);
      setIsSnapshotOpen(false);
      if (result) {
        markTutorialSignal('exportOrSnapshotUsed');
        showToast('Layered SVG blueprint exported', 'success');
      } else {
        showToast('Failed to export layered SVG', 'error');
      }
    },
    [markTutorialSignal, showToast]
  );

  const handleChangeStudioTheme = useCallback((nextTheme: StudioThemeId) => {
    setStudioTheme(nextTheme);
    try {
      window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleLayer = useCallback((layer: keyof LayerVisibility) => {
    setLayers((prev) => ({
      ...prev,
      [layer]: !prev[layer],
    }));
  }, []);

  const handleSelectCameraPreset = useCallback(
    (preset: CameraPreset) => {
      setActivePreset(preset);
      setSnapTrigger((prev) => prev + 1);
      markTutorialSignal('cameraChanged');
    },
    [markTutorialSignal]
  );

  const handleChangeLensCurvature = useCallback(
    (value: number) => {
      setLensCurvature(value);
      markTutorialSignal('fisheyeSwept');
    },
    [markTutorialSignal]
  );

  const handleCameraRest = useCallback(() => {
    setCameraRestSeq((prev) => prev + 1);
    if (Date.now() > ignoreCameraRestUntilRef.current) {
      markTutorialSignal('cameraChanged');
    }
    const camView = cameraBridgeRef.current?.getView();
    const bridge =
      bridgesRef.current.get('figure-1') ??
      Array.from(bridgesRef.current.values())[0];
    if (camView || bridge) {
      const clav = bridge?.readCanonicalBoneAngles('clavicle_l');
      const pins = bridge?.getProjected28Landmarks(false) ?? [];
      const nanCount = pins.filter(
        (p) => !Number.isFinite(p.screenX) || !Number.isFinite(p.screenY)
      ).length;
      setCodexLiveTelemetry((prev) => ({
        clavicleLX: clav ? Math.round(clav.x * 10) / 10 : prev.clavicleLX,
        cameraY: camView ? camView.position[1] : prev.cameraY,
        pinCount: pins.length || prev.pinCount,
        pinNaNCount: pins.length > 0 ? nanCount : prev.pinNaNCount,
      }));
    }
  }, [markTutorialSignal]);

  const handleMannequinAnchorChange = useCallback(
    (anchor: ContextualAnchor | null) => {
      if (anchor === null) {
        setContextualAnchor((prev) =>
          prev && prev.kind !== 'prop' ? null : prev
        );
        setActiveHandGestureId(null);
        return;
      }
      setContextualAnchor(anchor);
      if (
        anchor.mannequinId &&
        (anchor.id === 'hand_l' || anchor.id === 'hand_r')
      ) {
        const side: HandSide = anchor.id === 'hand_l' ? 'l' : 'r';
        const matched =
          bridgesRef.current
            .get(anchor.mannequinId)
            ?.getHandGestureId(side) ?? null;
        setActiveHandGestureId(matched);
      } else {
        setActiveHandGestureId(null);
      }
    },
    []
  );

  const handlePropAnchorChange = useCallback(
    (anchor: ContextualAnchor | null) => {
      if (anchor === null) {
        setContextualAnchor((prev) => (prev?.kind === 'prop' ? null : prev));
        return;
      }
      setContextualAnchor(anchor);
      setActiveHandGestureId(null);
    },
    []
  );

  const handleApplyHandGesture = useCallback(
    (side: HandSide, gestureId: HandGestureId) => {
      if (activeLocked) {
        showToast('Unlock figure to set hand gesture', 'error');
        return;
      }
      const targetId = activeMannequin.id;
      const updated = bridgesRef.current
        .get(targetId)
        ?.applyHandGesture(side, gestureId);
      if (!updated) return;

      setMannequins((prev) =>
        prev.map((m) =>
          m.id === targetId ? { ...m, activePosePresetId: null } : m
        )
      );
      setActiveHandGestureId(gestureId);
      markTutorialSignal('handGestureApplied');
      handleCommitPoseSnapshot(targetId, updated);
      showToast(`${HAND_GESTURE_BY_ID[gestureId].label} applied`, 'success');
    },
    [
      activeLocked,
      activeMannequin.id,
      handleCommitPoseSnapshot,
      markTutorialSignal,
      showToast,
    ]
  );

  const handleMirrorHandGesture = useCallback(
    (fromSide: HandSide) => {
      if (activeLocked) {
        showToast('Unlock figure to mirror hand gesture', 'error');
        return;
      }
      const targetId = activeMannequin.id;
      const bridge = bridgesRef.current.get(targetId);
      const updated = bridge?.mirrorHandGesture(fromSide);
      if (!updated) return;

      setMannequins((prev) =>
        prev.map((m) =>
          m.id === targetId ? { ...m, activePosePresetId: null } : m
        )
      );
      setActiveHandGestureId(bridge?.getHandGestureId(fromSide) ?? null);
      handleCommitPoseSnapshot(targetId, updated);
      showToast(
        fromSide === 'l'
          ? 'Left hand mirrored to Right'
          : 'Right hand mirrored to Left',
        'success'
      );
    },
    [activeLocked, activeMannequin.id, handleCommitPoseSnapshot, showToast]
  );

  const handleToggleIKLockBody = useCallback(() => {
    setIkLockBody((prev) => {
      const next = !prev;
      showToast(
        next ? 'Body Locked — pelvis anchored' : 'Body Unlocked — pelvis free',
        'success'
      );
      return next;
    });
    markTutorialSignal('ikLockBodyUsed');
  }, [markTutorialSignal, showToast]);

  const handlePelvisLockedAttempt = useCallback(() => {
    showToast('Body Locked — unlock to move pelvis', 'error');
  }, [showToast]);

  const handleChangeIKSwivel = useCallback(
    (deg: number) => {
      if (activeLocked || !isLimbIKHandle(selectedIKHandle)) {
        return;
      }
      setIkSwivelByHandle((prev) => ({ ...prev, [selectedIKHandle]: deg }));
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
        )
      );
      bridgesRef.current
        .get(activeMannequin.id)
        ?.applyIKSwivel(selectedIKHandle, deg, false);
      markTutorialSignal('ikHandleInteracted');
    },
    [activeLocked, activeMannequin.id, markTutorialSignal, selectedIKHandle]
  );

  const handleCommitIKSwivel = useCallback(() => {
    if (activeLocked || !isLimbIKHandle(selectedIKHandle)) {
      return;
    }
    const deg = ikSwivelByHandle[selectedIKHandle] ?? 0;
    bridgesRef.current
      .get(activeMannequin.id)
      ?.applyIKSwivel(selectedIKHandle, deg, true);
  }, [activeLocked, activeMannequin.id, selectedIKHandle, ikSwivelByHandle]);

  const handleResetIKLimb = useCallback(() => {
    if (activeLocked || !selectedIKHandle) return;
    if (selectedIKHandle === 'pelvis' && ikLockBody) {
      showToast('Body Locked — unlock to move pelvis', 'error');
      return;
    }
    if (isLimbIKHandle(selectedIKHandle)) {
      setIkSwivelByHandle((prev) => ({ ...prev, [selectedIKHandle]: 0 }));
    }
    const updated = bridgesRef.current
      .get(activeMannequin.id)
      ?.resetIKLimb(selectedIKHandle);
    if (!updated) return;
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
      )
    );
    showToast(
      selectedIKHandle === 'pelvis'
        ? 'Standing pose restored'
        : selectedIKHandle === 'chest'
          ? 'Spine reset'
          : selectedIKHandle === 'head'
            ? 'Head & neck reset'
            : 'Limb reset',
      'success'
    );
  }, [activeLocked, activeMannequin.id, selectedIKHandle, ikLockBody, showToast]);

  const handlePlantFootIK = useCallback(() => {
    if (
      activeLocked ||
      (selectedIKHandle !== 'foot_l' && selectedIKHandle !== 'foot_r')
    ) {
      return;
    }
    const updated = bridgesRef.current
      .get(activeMannequin.id)
      ?.plantFootIK(selectedIKHandle);
    if (!updated) return;
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
      )
    );
    showToast('Planted foot to floor', 'success');
  }, [activeLocked, activeMannequin.id, selectedIKHandle, showToast]);

  const handleCloseContextualPopover = useCallback(() => {
    setContextualAnchor(null);
    setActiveHandGestureId(null);
    setSelectedPropId(null);
    setSelectedBoneName(null);
    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setSelectedIKHandle(null);
    setMoveBodyEnabled(false);
    setExternalDeselectTrigger((prev) => prev + 1);
  }, []);

  const handleSelectBoneChange = useCallback(
    (boneName: string | null, angles: JointAngles) => {
      setSelectedBoneName(boneName);
      setSelectedBoneAngles(angles);
      if (boneName !== null) {
        setSelectedIKHandle(null);
        setSelectedPropId(null);
      }
    },
    []
  );

  const handleSelectIKHandleChange = useCallback(
    (handleId: IKHandleId | null) => {
      setSelectedIKHandle(handleId);
      if (handleId !== null) {
        setSelectedBoneName(null);
        setSelectedBoneAngles(ZERO_JOINT_ANGLES);
        setSelectedPropId(null);
        markTutorialSignal('ikHandleInteracted');
      }
    },
    [markTutorialSignal]
  );

  const handleBoneAnglesChange = useCallback(
    (angles: JointAngles) => {
      setSelectedBoneAngles(angles);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
        )
      );
    },
    [activeMannequin.id]
  );

  const handleElevationSync = useCallback(
    (id: string, nextElevationY: number) => {
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === id && Math.abs(m.elevationY - nextElevationY) >= 0.005
            ? { ...m, elevationY: nextElevationY }
            : m
        )
      );
    },
    []
  );

  const handleChangeAxisAngle = useCallback(
    (axis: AxisKey, value: number) => {
      if (activeLocked || !selectedBoneName) return;

      const nextAngles = { ...selectedBoneAngles, [axis]: value };
      commandSeqRef.current += 1;
      setSelectedBoneAngles(nextAngles);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
        )
      );
      setJointAngleCommand({
        boneName: selectedBoneName,
        angles: nextAngles,
        seq: commandSeqRef.current,
      });
      markTutorialSignal('jointAdjusted');
    },
    [
      activeLocked,
      activeMannequin.id,
      markTutorialSignal,
      selectedBoneName,
      selectedBoneAngles,
    ]
  );

  const handleResetSelectedJoint = useCallback(() => {
    if (activeLocked || !selectedBoneName) return;

    setSelectedBoneAngles(ZERO_JOINT_ANGLES);
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, activePosePresetId: null } : m
      )
    );
    commandSeqRef.current += 1;
    setJointAngleCommand({
      boneName: selectedBoneName,
      angles: ZERO_JOINT_ANGLES,
      seq: commandSeqRef.current,
      commitHistory: true,
    });
  }, [activeLocked, activeMannequin.id, selectedBoneName]);

  const handleToggleGround = useCallback(() => {
    const next = !groundEnabled;
    setGroundEnabled(next);
    if (!next) {
      setMannequins((prev) =>
        prev.map((m) => (m.locked ? m : { ...m, groundSnapEnabled: false }))
      );
    } else {
      setMannequins((prev) =>
        prev.map((m) =>
          m.locked ? m : m.elevationY < 0 ? { ...m, elevationY: 0 } : m
        )
      );
    }
  }, [groundEnabled]);

  const handleToggleGroundSnap = useCallback(() => {
    if (activeLocked) return;

    const next = !activeMannequin.groundSnapEnabled;
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, groundSnapEnabled: next } : m
      )
    );
    if (next) {
      setGroundEnabled(true);
      setMoveBodyEnabled(false);
    }
  }, [activeLocked, activeMannequin.id, activeMannequin.groundSnapEnabled]);

  const handleChangeElevation = useCallback(
    (nextY: number) => {
      if (activeLocked) return;

      const clampedY = groundEnabled ? Math.max(0, nextY) : nextY;
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === activeMannequin.id
            ? {
                ...m,
                elevationY: clampedY,
                groundSnapEnabled:
                  clampedY !== 0 ? false : m.groundSnapEnabled,
                activePosePresetId: null,
              }
            : m
        )
      );
      elevationSeqRef.current += 1;
      setElevationCommand({
        y: clampedY,
        seq: elevationSeqRef.current,
      });
    },
    [activeLocked, activeMannequin.id, groundEnabled]
  );

  const handleDropToFloor = useCallback(() => {
    if (activeLocked) return;

    setGroundEnabled(true);
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, elevationY: 0 } : m
      )
    );
    setDropToFloorTrigger((prev) => prev + 1);
  }, [activeLocked, activeMannequin.id]);

  const handleSetMoveBody = useCallback(
    (enabled: boolean) => {
      if (activeLocked && enabled) return;

      setMoveBodyEnabled(enabled);
      if (enabled) {
        setSelectedPropId(null);
        setSelectedIKHandle(null);
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === activeMannequin.id
              ? { ...m, groundSnapEnabled: false, activePosePresetId: null }
              : m
          )
        );
      }
    },
    [activeLocked, activeMannequin.id]
  );

  const handleSelectPosePreset = useCallback(
    (presetId: string) => {
      if (activeLocked) {
        showToast('Unlock figure to apply a pose', 'error');
        return;
      }

      const preset = getPosePreset(presetId);
      if (!preset) return;

      setMannequins((prev) =>
        prev.map((m) =>
          m.id === activeMannequin.id
            ? {
                ...m,
                activePosePresetId: preset.id,
                groundSnapEnabled: groundEnabled ? preset.groundSnap : false,
                elevationY: preset.groundSnap ? 0 : preset.elevationY,
              }
            : m
        )
      );
      setMoveBodyEnabled(false);
      setIkSwivelByHandle(ZERO_IK_SWIVEL);
      posePresetSeqRef.current += 1;
      setPosePresetCommand({
        presetId: preset.id,
        seq: posePresetSeqRef.current,
      });
    },
    [activeLocked, activeMannequin.id, groundEnabled, showToast]
  );

  const handleResetPose = useCallback(() => {
    if (activeLocked) return;

    setMoveBodyEnabled(false);
    setIkLockBody(false);
    setIkSwivelByHandle(ZERO_IK_SWIVEL);
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id
          ? {
              ...m,
              groundSnapEnabled: groundEnabled,
              elevationY: 0,
              activePosePresetId: 't-pose',
            }
          : m
      )
    );
    setResetTrigger((prev) => prev + 1);
  }, [activeLocked, activeMannequin.id, groundEnabled]);

  const handleToggleGravity = useCallback(() => {
    const next = !gravityEnabled;
    setGravityEnabled(next);
    if (next) {
      setMannequins((prev) =>
        prev.map((m) => (m.locked ? m : { ...m, activePosePresetId: null }))
      );
    }
  }, [gravityEnabled]);

  const handleTogglePinSelectedJoint = useCallback(() => {
    if (
      activeLocked ||
      !selectedBoneName ||
      !isCoreBoneName(selectedBoneName)
    ) {
      return;
    }

    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id
          ? {
              ...m,
              pinnedBones: m.pinnedBones.includes(selectedBoneName)
                ? m.pinnedBones.filter((name) => name !== selectedBoneName)
                : [...m.pinnedBones, selectedBoneName],
            }
          : m
      )
    );
  }, [activeLocked, activeMannequin.id, selectedBoneName]);

  const handleClearAllPins = useCallback(() => {
    if (activeLocked) return;

    setMannequins((prev) =>
      prev.map((m) =>
        m.id === activeMannequin.id ? { ...m, pinnedBones: [] } : m
      )
    );
  }, [activeLocked, activeMannequin.id]);

  const enterSandboxIfNeeded = useCallback(() => {
    if (!isSandboxModeRef.current) {
      sandboxSavedSceneRef.current = buildCurrentSceneFile();
      sandboxSavedPadDocRef.current =
        padBridgeRef.current?.serializeDocument() ?? null;
      sandboxSavedTierRef.current = workspaceTier;
      sandboxSavedKineticCouplingRef.current = kineticCouplingEnabled;
      isSandboxModeRef.current = true;
    }
  }, [buildCurrentSceneFile, kineticCouplingEnabled, workspaceTier]);

  const exitSandboxAndRestore = useCallback(
    (toastMessage?: string, overrideTier?: WorkspaceTier) => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      if (codexSpotlightTimerRef.current) {
        clearTimeout(codexSpotlightTimerRef.current);
        codexSpotlightTimerRef.current = null;
      }
      setCodexSpotlight(null);
      pendingCameraFocusBoneRef.current = null;
      padBridgeRef.current?.setLandmarkPinMode(false, null);
      padBridgeRef.current?.setLabTemplate({
        enabled: false,
        imageDataUrl: null,
        fillFullCanvas: false,
        labMode: null,
        turnaroundPanels: undefined,
        activeTurnaroundPanelId: undefined,
        rubberBandHints: undefined,
        forensicLabel: null,
        paperBgHexOverride: null,
      });
      padBridgeRef.current?.setBlindCurtain(false);
      padBridgeRef.current?.setXRayCheck({ active: false });
      padBridgeRef.current?.resetZoom();

      setActiveTutorialDrillId(null);
      setTutorialSignals(DEFAULT_TUTORIAL_SIGNALS);
      setPadLayoutOverride(null);
      setActiveGymSession(null);
      setActiveCodexSession(null);
      setActiveRouletteSession(null);
      setActiveAtelierSession(null);
      setActiveAtelierSpec(null);
      pendingAtelierGesturesRef.current = null;
      pendingAtelierCameraRef.current = null;
      atelierStageKeyRef.current = '';
      pendingRouletteTrapAnglesRef.current = null;
      codexBeat3TrapSnapshotRef.current = null;
      setCodexReelSpec(null);
      setCodexPeelPct(35);
      setCodexSniperResult('idle');
      codexBeat5InitKeyRef.current = '';
      pendingCodexPadRestoreRef.current = null;
      codexPadInitializedKeyRef.current = '';
      setCodexVisual(DEFAULT_CODEX_VISUAL_CONFIG);
      setCodexDeskDrawerOpen(false);
      setIsHudMinimized(false);
      setKineticCouplingEnabled(sandboxSavedKineticCouplingRef.current);
      isSandboxModeRef.current = false;

      const savedScene = sandboxSavedSceneRef.current;
      const savedPadDoc = sandboxSavedPadDocRef.current;
      const savedTier = sandboxSavedTierRef.current;
      sandboxSavedSceneRef.current = null;
      sandboxSavedPadDocRef.current = null;

      if (savedScene) {
        skipNextAutosaveRef.current = true;
        ignoreCameraRestUntilRef.current = Date.now() + 300;
        applyParsedScene(savedScene, { silent: true });
      }
      if (savedPadDoc) {
        if (padBridgeRef.current) {
          padBridgeRef.current.restoreDocument(savedPadDoc);
        } else {
          pendingSandboxPadRestoreRef.current = savedPadDoc;
        }
      }

      const nextTier = overrideTier ?? savedTier;
      setWorkspaceTier(nextTier);
      if (nextTier === 'studio' && !shouldAutoCollapseSidebar) {
        setIsSidebarOpen(true);
      }
      if (toastMessage) {
        showToast(toastMessage, 'success');
      }
    },
    [applyParsedScene, shouldAutoCollapseSidebar, showToast]
  );

  const launchTutorialDrill = useCallback(
    (drillId: TutorialDrillId) => {
      enterSandboxIfNeeded();
      const drill = getTutorialDrill(drillId);
      const preset = getPosePreset(drill.poseId);

      setActiveGymSession(null);
      setIsPoseLibraryOpen(false);
      setIsPhotoToPoseOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsJointsPopoverOpen(false);
      setActiveRightRailTab(null);
      setIsSidebarOpen(false);
      setIsHudMinimized(false);
      setToast(null);
      handleCloseContextualPopover();
      setTutorialSignals(DEFAULT_TUTORIAL_SIGNALS);
      setHighlightedDrillId(drillId);

      const primaryFig: MannequinRecord = {
        ...createInitialMannequin('female'),
        activePosePresetId: preset ? preset.id : drill.poseId,
        groundSnapEnabled: preset ? preset.groundSnap : true,
        elevationY: preset && !preset.groundSnap ? preset.elevationY : 0,
      };

      bridgesRef.current.clear();
      poseByIdRef.current.clear();
      setMannequins([primaryFig]);
      setActiveMannequinId('figure-1');
      setHistoryById({});
      setStudioProps([]);
      setSelectedPropId(null);

      const lit = clampStudioLighting({
        ...DEFAULT_STUDIO_LIGHTING,
        ...LIGHTING_PRESETS.rembrandt,
        presetId: 'rembrandt',
        notanEnabled: false,
      });
      setKeyLight(lit);

      setControlMode('fk');
      setSelectedBoneName(null);
      setSelectedIKHandle(null);
      setActiveHandGestureId(null);
      setIkPinFeet(true);
      setIkLockBody(false);
      setJointsDisplay('core');
      setGroundEnabled(true);
      setGravityEnabled(false);
      setActivePreset('1-point');
      setLensCurvature(0);
      setShowPerspectiveGuides(false);
      setShowHeadRuler(false);
      setCompositionCrop('off');
      setCompositionGrid('off');
      setDrawing(
        clampStudioDrawing({
          ...DEFAULT_STUDIO_DRAWING,
          showLineOfAction: drillId === 'fk-arc-hands',
        })
      );

      ignoreCameraRestUntilRef.current = Date.now() + 300;
      const view: CameraViewState = {
        position: [0.15, 1.12, 4.15],
        target: [0, 0.94, 0],
      };
      if (cameraBridgeRef.current) {
        cameraBridgeRef.current.setView(view, false);
      } else {
        pendingCameraRestoreRef.current = view;
      }

      if (drill.initialSurface === 'pad') {
        const nextPadLayout: PadLayoutMode =
          drill.padLayout === 'vellum'
            ? 'vellum'
            : viewport.isMobile
              ? 'vellum'
              : 'split';
        setPadLayoutOverride(nextPadLayout);
        setSplitRatio(0.5);
        setLeftHandedFlip(false);
        setPadFlipHorizontal(false);
        setVellumOpacity(0.35);
        setVellumInteraction('draw');
        setVellumXRayActive(false);

        const padBridge = padBridgeRef.current;
        if (padBridge) {
          padBridge.clearPad(true);
          padBridge.resetZoom();
          padBridge.setTool('pencil');
          padBridge.setActiveLayer('construction');
          padBridge.setXRayCheck({ active: false });
          padBridge.setLandmarkPinMode(false, null);
        }
        setWorkspaceTier('pad');
      } else {
        setPadLayoutOverride(null);
        setWorkspaceTier('studio');
      }

      setSceneLoadId((prev) => prev + 1);
      setActiveTutorialDrillId(drillId);
    },
    [enterSandboxIfNeeded, handleCloseContextualPopover, viewport.isMobile]
  );

  // Auto-launch drill requested via /?mode=school&drill=<id>
  useEffect(() => {
    if (!pendingDeepLinkDrillId) return;
    const drillId = pendingDeepLinkDrillId;
    setPendingDeepLinkDrillId(null);
    launchTutorialDrill(drillId);
  }, [pendingDeepLinkDrillId, launchTutorialDrill]);

  const handleMarkTutorialDrillCompleted = useCallback(() => {
    const drillId = activeTutorialDrillIdRef.current;
    if (!drillId) return;
    setCompletedTutorialIds((prev) => {
      if (prev.includes(drillId)) return prev;
      const next = [...prev, drillId];
      saveCompletedTutorialDrills(next);
      const drill = getTutorialDrill(drillId);
      showToast(`Module ${drill.code} complete`, 'success');
      return next;
    });
  }, [showToast]);

  const handleResetTutorialProgress = useCallback(() => {
    setCompletedTutorialIds([]);
    saveCompletedTutorialDrills([]);
    showToast('Tutorial progress cleared', 'success');
  }, [showToast]);

  const handleGetSpatialEyeMetrics = useCallback(
    (flipHorizontal?: boolean) => {
      markTutorialSignal('padEyeScored');
      return (
        bridgesRef.current
          .get(activeMannequin.id)
          ?.getSpatialEyeMetrics(flipHorizontal) ?? null
      );
    },
    [activeMannequin.id, markTutorialSignal]
  );

  const handleSaveCurrentStudy = useCallback(
    async (
      title: string,
      sourceKind: 'pad' | 'school' | 'gym',
      moduleId?: string | null
    ) => {
      const padBridge = padBridgeRef.current;
      if (!padBridge) return;
      const doc = padBridge.serializeDocument();
      const backdropUrl =
        snapshotBridgeRef.current?.captureDataUrl({ transparent: true, scale: 1 })
          ?.dataUrl ?? null;
      const thumb = await padBridge.captureThumbnailDataUrl(360, backdropUrl);
      await savePadStudy({
        id: `study-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        createdAt: Date.now(),
        posePresetId: activeMannequin.activePosePresetId ?? null,
        moduleId: moduleId ?? null,
        sourceKind,
        thumbnailDataUrl: thumb,
        eyeScore: padBridge.getLatestEyeScore(),
        document: doc,
      });
      setStudyRefreshToken((p) => p + 1);
      showToast('Saved study to Studies', 'success');
    },
    [activeMannequin.activePosePresetId, showToast]
  );

  // --- Phase 22 Living Machine Codex Orchestration ---
  const pendingCodexInitRef = useRef<{
    kind: CodexScrubberKind;
    value: number;
  } | null>(null);

  const viewForCodexSnap = useCallback((viewSnap: CodexViewSnapId): CameraViewState => {
    switch (viewSnap) {
      case 'front':
        return { position: [0, 1.05, 4.1], target: [0, 0.94, 0] };
      case 'back':
        return { position: [0, 1.05, -4.1], target: [0, 0.94, 0] };
      case 'left':
        return { position: [-4.1, 1.05, 0], target: [0, 0.94, 0] };
      case 'right':
        return { position: [4.1, 1.05, 0], target: [0, 0.94, 0] };
      case 'top':
        return { position: [0.001, 4.2, 0.16], target: [0, 0.94, 0] };
      case 'bottom':
        return { position: [0.001, -2.1, 1.4], target: [0, 0.94, 0] };
      case 'iso-back-left':
        return { position: [-2.65, 1.4, -3.05], target: [0, 0.94, 0] };
      case 'iso-front-right':
      default:
        return { position: [2.65, 1.4, 3.05], target: [0, 0.94, 0] };
    }
  }, []);

  const syncCodexTelemetryFromScene = useCallback(() => {
    const bridge = bridgesRef.current.get('figure-1') ?? bridgesRef.current.get(activeMannequinId);
    const camView = cameraBridgeRef.current?.getView();
    const clav = bridge?.readCanonicalBoneAngles('clavicle_l');
    const pins = bridge?.getProjected28Landmarks(false) ?? [];
    const nanCount = pins.filter(
      (p) => !Number.isFinite(p.screenX) || !Number.isFinite(p.screenY)
    ).length;
    setCodexLiveTelemetry({
      clavicleLX: clav ? Math.round(clav.x * 10) / 10 : 0,
      cameraY: camView ? camView.position[1] : 1.05,
      pinCount: pins.length,
      pinNaNCount: nanCount,
    });
  }, [activeMannequinId]);

  const applyCodexScrubberPose = useCallback(
    (kind: CodexScrubberKind, val: number) => {
      const bridge = bridgesRef.current.get('figure-1') ?? bridgesRef.current.get(activeMannequinId);
      if (!bridge) return false;
      if (kind === 'shoulder-elevation') {
        bridge.applyPoseAnglesBatch(
          {
            upperarm_l: { x: 0, y: 0, z: val - 90 },
            upperarm_r: { x: 0, y: 0, z: -(val - 90) },
          },
          { commitHistory: false, applyKineticCoupling: true }
        );
      } else if (kind === 'forearm-pronation') {
        bridge.applyPoseAnglesBatch(
          {
            lowerarm_l: { x: 52, y: val - 80, z: 0 },
            lowerarm_r: { x: 52, y: -(val - 80), z: 0 },
          },
          { commitHistory: false, applyKineticCoupling: false }
        );
      } else if (kind === 'knee-flexion') {
        bridge.applyPoseAnglesBatch(
          {
            thigh_l: { x: -val * 0.35, y: 0, z: 0 },
            calf_l: { x: val, y: 0, z: 0 },
          },
          { commitHistory: false, applyKineticCoupling: false }
        );
      } else if (kind === 'torso-twist') {
        bridge.applyPoseAnglesBatch(
          {
            spine_01: { x: 0, y: val * 0.25, z: 0 },
            spine_02: { x: 0, y: val * 0.35, z: 0 },
            spine_03: { x: 0, y: val * 0.4, z: 0 },
          },
          { commitHistory: false, applyKineticCoupling: false }
        );
      } else if (kind === 'rib-pelvis-tilt') {
        bridge.applyPoseAnglesBatch(
          {
            pelvis: { x: 0, y: 0, z: val },
            spine_01: { x: 0, y: 0, z: -val * 0.45 },
            spine_03: { x: 0, y: 0, z: -val * 0.65 },
          },
          { commitHistory: false, applyKineticCoupling: false }
        );
      } else if (kind === 'neck-gaze') {
        bridge.applyPoseAnglesBatch(
          {
            neck_01: { x: 4, y: val * 0.45, z: 0 },
            Head: { x: -2, y: val * 0.55, z: 0 },
          },
          { commitHistory: false, applyKineticCoupling: false }
        );
      } else if (kind === 'fisheye-coin-stack') {
        const nextCurvature = Math.round(
          Math.max(0, Math.min(100, ((120 - val) / 96) * 85))
        );
        setLensCurvature(nextCurvature);
      } else if (kind === 'body-mass-notan') {
        const nextSplit = Number(
          Math.max(0.2, Math.min(0.8, 0.25 + (val / 100) * 0.5)).toFixed(2)
        );
        setKeyLight((prev) =>
          clampStudioLighting({
            ...prev,
            notanEnabled: val >= 20,
            notanSplit: nextSplit,
          })
        );
      }
      syncCodexTelemetryFromScene();
      return true;
    },
    [activeMannequinId, syncCodexTelemetryFromScene]
  );

  const applyCodexVisualForState = useCallback(
    (
      chapter: CodexChapterSpec,
      step: CodexVisualStep,
      extra?: Partial<CodexVisualConfig>,
      sheet?: CodexStudioSheetSpec | null,
      showAllLayersFullOverride?: boolean
    ) => {
      const stepMeta =
        CODEX_VISUAL_STEPS.find((s) => s.step === step) ?? CODEX_VISUAL_STEPS[0];
      const showMuscles = step === 3;
      const showPins = step === 2 || Boolean(chapter.visualFlags.show28Pins && step >= 2);
      const showBones =
        step === 2 || Boolean(chapter.visualFlags.showRedBlueBonePairs && step >= 2);

      const baseModelId: MannequinModelId =
        sheet && sheet.id === 'sheet-03'
          ? 'skeleton'
          : sheet && sheet.id === 'sheet-10'
            ? 'female'
            : 'z-anatomy';
      const desiredModelId: MannequinModelId = sheet ? baseModelId : 'z-anatomy';
      const showAllFull = showAllLayersFullOverride ?? codexStep3AllFull;
      const ecorcheLayers = showAllFull
        ? getCodexStep3ZAnatomyLayers(chapter.id, true)
        : focusEcorcheChannels(chapter.id, 'spotlight-prime', codexPeelPct);

      setDrawing(
        clampStudioDrawing({
          ...DEFAULT_STUDIO_DRAWING,
          constructiveMode: sheet ? stepMeta.constructiveMode : 'off',
          drawingStyle: sheet ? stepMeta.drawingStyle : 'off',
          showCrossContours: Boolean(
            sheet && (step === 1 || step === 3 || chapter.visualFlags.showDepthRings)
          ),
          showLineOfAction: Boolean(sheet),
          showPlumbLine: Boolean(sheet),
          showLandmarks: Boolean(sheet && showPins),
        })
      );

      const liveSnap = bridgesRef.current.get('figure-1')?.captureSnapshot();
      const clonedLiveSnap = liveSnap ? clonePoseSnapshot(liveSnap) : undefined;

      setMannequins((prev) =>
        prev.map((m) => {
          if (m.id !== 'figure-1') return m;
          const modelChanged = m.modelId !== desiredModelId;
          return {
            ...m,
            modelId: desiredModelId,
            planarHeadEnabled:
              chapter.id === 'ch-06' && desiredModelId !== 'z-anatomy',
            muscleLayerEnabled: false,
            ...(desiredModelId === 'z-anatomy'
              ? {
                  zAnatomy6Layers: ecorcheLayers,
                }
              : {}),
            ...(modelChanged && clonedLiveSnap
              ? {
                  initialSnapshot: clonedLiveSnap,
                  preserveExactRootPosition: true,
                }
              : {}),
          };
        })
      );

      setCodexVisual({
        ...DEFAULT_CODEX_VISUAL_CONFIG,
        ...chapter.visualFlags,
        ...extra,
        enabled: true,
        activeStep: step,
        show28Pins: Boolean(sheet && showPins),
        activePinSubset:
          chapter.id === 'ch-03' ? null : chapter.pinNumbers.length > 0 ? chapter.pinNumbers : null,
        showThreeColorSpine: Boolean(sheet && step >= 2 && chapter.visualFlags.showThreeColorSpine),
        showRedBlueBonePairs: Boolean(sheet && showBones),
        showDepthRings: Boolean(sheet && (step === 3 || chapter.visualFlags.showDepthRings)),
        showRubberBandGuides: Boolean(sheet && (step === 2 || step === 3) && chapter.visualFlags.showRubberBandGuides),
        showFatPads: Boolean(sheet && step === 3),
        functionalMuscleColors: true,
        kineticCoupling2to1:
          Boolean(chapter.visualFlags.kineticCoupling2to1) ||
          chapter.scrubber.kind === 'shoulder-elevation',
        showClinicalJointCues: Boolean(sheet),
        layer2MuscleModelId: 'z-anatomy',
        hasSculptedEcorche: true,
      });
    },
    [codexPeelPct, codexStep3AllFull]
  );

  const launchCodexWorkspaceSession = useCallback(
    (
      chapter: CodexChapterSpec,
      sheet: CodexStudioSheetSpec | null,
      pocketSurfaceOverride?: 'studio' | 'pad',
      initialMode?: CodexChapterMode
    ) => {
      enterSandboxIfNeeded();
      pendingCodexPadRestoreRef.current = null;
      codexPadInitializedKeyRef.current = '';
      codexBeat5InitKeyRef.current = '';
      setCodexSpotlight(null);
      setCodexStep3AllFull(false);
      setCodexPeelPct(35);
      setCodexSniperResult('idle');

      void import('@/data/livingMachine/reelContent').then(({ getCodexReelSpec }) => {
        setCodexReelSpec(getCodexReelSpec(chapter.id));
      });

      const targetMode: CodexChapterMode = sheet
        ? 'practice'
        : (initialMode ?? 'learn');
      const targetPoseId = sheet ? sheet.presetPoseId : chapter.presetPoseId;
      const preset = getPosePreset(targetPoseId);
      const initialStep = sheet ? sheet.visualStep : chapter.defaultStep;
      const targetModelId: MannequinModelId =
        sheet && sheet.id === 'sheet-03'
          ? 'skeleton'
          : sheet && sheet.id === 'sheet-10'
            ? 'female'
            : 'z-anatomy';
      const initialViewSnap = sheet ? sheet.initialView : chapter.initialView;
      const targetPanels = sheet?.turnaroundPanels ?? chapter.turnaroundPanels;

      setActiveTutorialDrillId(null);
      setActiveGymSession(null);
      setIsPoseLibraryOpen(false);
      setIsPhotoToPoseOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsJointsPopoverOpen(false);
      setActiveRightRailTab(null);
      setIsSidebarOpen(false);
      setIsHudMinimized(false);
      setCodexDeskDrawerOpen(false);
      setToast(null);
      handleCloseContextualPopover();

      const primaryFig: MannequinRecord = {
        ...createInitialMannequin(targetModelId),
        activePosePresetId: preset ? preset.id : targetPoseId,
        groundSnapEnabled: preset ? preset.groundSnap : true,
        elevationY: preset && !preset.groundSnap ? preset.elevationY : 0,
        muscleLayerEnabled: false,
        planarHeadEnabled: chapter.id === 'ch-06' && targetModelId !== 'z-anatomy',
        ...(targetModelId === 'z-anatomy'
          ? {
              zAnatomy6Layers: focusEcorcheChannels(chapter.id, 'spotlight-prime', 35),
            }
          : {}),
      };

      bridgesRef.current.clear();
      poseByIdRef.current.clear();
      setMannequins([primaryFig]);
      setActiveMannequinId('figure-1');
      setHistoryById({});
      setStudioProps([]);
      setSelectedPropId(null);

      setKeyLight(
        clampStudioLighting({
          ...DEFAULT_STUDIO_LIGHTING,
          ...LIGHTING_PRESETS.rembrandt,
          presetId: 'rembrandt',
          notanEnabled:
            !sheet && chapter.id === 'ch-15'
              ? true
              : Boolean(sheet && initialStep === 4),
        })
      );
      setControlMode('fk');
      setJointsDisplay(targetMode === 'learn' ? 'hidden' : 'core');
      setGroundEnabled(true);
      setGravityEnabled(false);
      setActivePreset('1-point');
      setLensCurvature(
        chapter.scrubber.kind === 'fisheye-coin-stack'
          ? Math.round(
              Math.max(
                0,
                Math.min(100, ((120 - chapter.scrubber.defaultValue) / 96) * 85)
              )
            )
          : 0
      );
      setShowPerspectiveGuides(false);
      setShowHeadRuler(false);

      const initialView = sheet ? viewForCodexSnap(initialViewSnap) : chapter.regionalCamera;
      ignoreCameraRestUntilRef.current = Date.now() + 300;
      if (cameraBridgeRef.current) {
        cameraBridgeRef.current.setView(initialView, false);
      } else {
        pendingCameraRestoreRef.current = initialView;
      }

      const initialPocketSurface: 'studio' | 'pad' =
        pocketSurfaceOverride ??
        (viewport.isMobile
          ? targetMode === 'practice'
            ? 'pad'
            : 'studio'
          : 'pad');
      setPadLayoutOverride(viewport.isMobile ? 'stacked' : 'split');
      setSplitRatio(0.5);
      setLeftHandedFlip(false);
      setPadFlipHorizontal(false);

      applyCodexVisualForState(
        chapter,
        initialStep,
        {
          blindRecallCurtain: false,
        },
        sheet,
        false
      );

      pendingCodexInitRef.current = {
        kind: chapter.scrubber.kind,
        value: chapter.scrubber.defaultValue,
      };
      if (targetMode === 'learn') {
        setCodexProgress((prev) =>
          recordCodexLessonStep(prev, chapter.id, 'concept')
        );
      }
      setActiveCodexSession({
        chapter,
        sheet,
        mode: targetMode,
        lessonStep: 'concept',
        forensicMode: null,
        activeStep: initialStep,
        scrubberValue: chapter.scrubber.defaultValue,
        pocketSurface: initialPocketSurface,
        activeTurnaroundPanelId: targetPanels?.[0]?.id ?? null,
        forensicFixed: false,
      });
      setSceneLoadId((prev) => prev + 1);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [
      applyCodexVisualForState,
      enterSandboxIfNeeded,
      handleCloseContextualPopover,
      viewForCodexSnap,
      viewport.isMobile,
    ]
  );

  // Sync deferred Codex pose scrubber & 28-pin telemetry once the newly staged figure mounts
  useEffect(() => {
    if (!activeCodexSession) return;
    const bridge = bridgesRef.current.get('figure-1');
    if (!bridge) return;
    const pending = pendingCodexInitRef.current;
    if (pending) {
      pendingCodexInitRef.current = null;
      if (pending.kind === 'shoulder-elevation') {
        applyCodexScrubberPose(pending.kind, pending.value);
      }
    }
    syncCodexTelemetryFromScene();
  }, [
    activeCodexSession,
    bridgeReadyVersion,
    sceneLoadId,
    applyCodexScrubberPose,
    syncCodexTelemetryFromScene,
  ]);

  // Configure or restore Pad lab template (Practice Lab) OR Beat 05 Vellum Draw-Over
  useEffect(() => {
    if (!activeCodexSession) return;
    const isBeat5Draw =
      activeCodexSession.mode === 'learn' &&
      activeCodexSession.lessonStep === 'palpation';
    if (isBeat5Draw) {
      const padBridge = padBridgeRef.current;
      if (!padBridge) return;
      const beat5Key = `${activeCodexSession.chapter.id}:${sceneLoadId}`;
      if (codexBeat5InitKeyRef.current !== beat5Key) {
        codexBeat5InitKeyRef.current = beat5Key;
        padBridge.clearPad(true);
        padBridge.resetZoom();
        padBridge.setTool('pencil');
        padBridge.setActiveLayer('construction');
        if (codexReelSpec && codexReelSpec.chapterId === activeCodexSession.chapter.id) {
          padBridge.setColor(codexReelSpec.draw.pencilHex);
        }
        padBridge.setXRayCheck({ active: false });
        padBridge.setLandmarkPinMode(false, null);
        padBridge.setBlindCurtain(false);
        padBridge.setLabTemplate({ enabled: false });
      }
      return;
    }

    if (activeCodexSession.mode !== 'practice') return;
    const isPadShowing = !viewport.isMobile || activeCodexSession.pocketSurface === 'pad';
    if (!isPadShowing) return;
    const padBridge = padBridgeRef.current;
    if (!padBridge) return;
    const { chapter, sheet, activeTurnaroundPanelId } = activeCodexSession;
    const panels = sheet?.turnaroundPanels ?? chapter.turnaroundPanels;
    const labMode = sheet ? sheet.mode : chapter.labTemplate;

    const pendingRestore = pendingCodexPadRestoreRef.current;
    let isFreshInit = false;
    if (pendingRestore && pendingRestore.chapterId === chapter.id) {
      pendingCodexPadRestoreRef.current = null;
      padBridge.restoreDocument(pendingRestore.doc);
    } else {
      const sessionKey = `${chapter.id}:${sheet?.id ?? 'chapter'}:${sceneLoadId}`;
      if (codexPadInitializedKeyRef.current !== sessionKey) {
        codexPadInitializedKeyRef.current = sessionKey;
        isFreshInit = true;
        padBridge.clearPad(true);
        padBridge.resetZoom();
        padBridge.setTool('pencil');
        padBridge.setActiveLayer('construction');
        padBridge.setXRayCheck({ active: false });
        padBridge.setLandmarkPinMode(false, null);
        padBridge.setBlindCurtain(false);
      }
    }

    padBridge.setLabTemplate({
      enabled: true,
      title: sheet ? sheet.title : chapter.title,
      labMode,
      turnaroundPanels: panels,
      activeTurnaroundPanelId,
      forensicLabel:
        sheet?.forensicTrap?.title ?? chapter.forensicTrap?.title ?? null,
      ...(isFreshInit ? { zoneBPhase: 'observe' as const } : {}),
    });
  }, [activeCodexSession, codexReelSpec, viewport.isMobile, padBridgeReadyVersion, sceneLoadId]);

  // Deep-link launcher for /?mode=codex&chapter=ch-XX
  useEffect(() => {
    if (!pendingDeepLinkChapterId) return;
    const targetId = pendingDeepLinkChapterId;
    setPendingDeepLinkChapterId(null);
    void import('@/data/livingMachine/chapters').then(({ getCodexChapter }) => {
      const ch = getCodexChapter(targetId);
      if (isChapterUnlocked(ch, codexEntitlement)) {
        launchCodexWorkspaceSession(ch, null);
      } else {
        setWorkspaceTier('codex');
        setCodexUnlockModalTarget(`Ch. ${ch.number} · ${ch.title}`);
        setCodexUnlockModalOpen(true);
      }
    });
  }, [pendingDeepLinkChapterId, codexEntitlement, launchCodexWorkspaceSession]);

  const handleChangeCodexScrubber = useCallback(
    (val: number) => {
      if (!activeCodexSession) return;
      setActiveCodexSession((prev) => (prev ? { ...prev, scrubberValue: val } : null));
      applyCodexScrubberPose(activeCodexSession.chapter.scrubber.kind, val);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [activeCodexSession, applyCodexScrubberPose]
  );

  const handleSetCodexBlindCurtain = useCallback((enabled: boolean) => {
    setCodexVisual((prev) => ({ ...prev, blindRecallCurtain: enabled }));
    padBridgeRef.current?.setBlindCurtain(enabled);
  }, []);

  const handleSelectCodexTurnaroundPanel = useCallback(
    (panel: CodexTurnaroundPanelSpec) => {
      if (!activeCodexSession) return;
      const nextPanels =
        activeCodexSession.sheet?.turnaroundPanels ??
        activeCodexSession.chapter.turnaroundPanels;
      setActiveCodexSession((prev) =>
        prev ? { ...prev, activeTurnaroundPanelId: panel.id } : null
      );
      padBridgeRef.current?.setLabTemplate({
        enabled: true,
        labMode: 'turnaround-grid',
        turnaroundPanels: nextPanels,
        activeTurnaroundPanelId: panel.id,
      });
      const camTarget = viewForCodexSnap(panel.viewSnap);
      ignoreCameraRestUntilRef.current = Date.now() + 250;
      cameraBridgeRef.current?.setView(camTarget, true);
      setCodexLiveTelemetry((prev) => ({
        ...prev,
        cameraY: camTarget.position[1],
      }));
    },
    [activeCodexSession, viewForCodexSnap]
  );

  const handleToggleCodexForensic = useCallback(() => {
    if (!activeCodexSession) return;
    const trap =
      activeCodexSession.sheet?.forensicTrap ??
      activeCodexSession.chapter.forensicTrap;
    if (!trap) return;
    const nextFixed = !activeCodexSession.forensicFixed;
    setActiveCodexSession((prev) =>
      prev ? { ...prev, forensicFixed: nextFixed } : null
    );
    const bridge = bridgesRef.current.get('figure-1') ?? bridgesRef.current.get(activeMannequinId);
    bridge?.applyPoseAnglesBatch(nextFixed ? trap.fixedPose : trap.brokenPose, {
      commitHistory: false,
      applyKineticCoupling: true,
    });
    syncCodexTelemetryFromScene();
  }, [activeCodexSession, activeMannequinId, syncCodexTelemetryFromScene]);

  const handleCodexScoreRecorded = useCallback(
    (accuracy: number) => {
      if (!activeCodexSession) return;
      setCodexProgress((prev) => {
        const existingRecall = prev.recallByChapter[activeCodexSession.chapter.id];
        const scoredJustNow =
          Boolean(existingRecall) &&
          Date.now() - (existingRecall?.lastPracticedAt ?? 0) < 60_000;
        let next = scoredJustNow
          ? prev
          : recordCodexPractice(prev, activeCodexSession.chapter.id, accuracy);
        if (activeCodexSession.sheet) {
          next = markSheetCompleted(next, activeCodexSession.sheet.id);
        }
        return next;
      });
    },
    [activeCodexSession]
  );

  const handleSaveCodexStudy = useCallback(
    async (accuracy: number | null) => {
      if (!activeCodexSession) return;
      const padBridge = padBridgeRef.current;
      const backdropUrl =
        snapshotBridgeRef.current?.captureDataUrl({ transparent: true, scale: 1 })
          ?.dataUrl ?? '';
      const compositeDataUrl =
        (await padBridge?.captureThumbnailDataUrl(360, backdropUrl || null)) ??
        backdropUrl;

      setCodexProgress((prev) => {
        const existingRecall = prev.recallByChapter[activeCodexSession.chapter.id];
        const scoredJustNow =
          Boolean(existingRecall) &&
          Date.now() - (existingRecall?.lastPracticedAt ?? 0) < 60_000;
        let next = scoredJustNow
          ? prev
          : recordCodexPractice(prev, activeCodexSession.chapter.id, accuracy);
        if (activeCodexSession.sheet) {
          next = markSheetCompleted(next, activeCodexSession.sheet.id);
        }
        next = saveCodexStudyCapture(next, {
          chapterId: activeCodexSession.chapter.id,
          labTemplate: activeCodexSession.sheet
            ? activeCodexSession.sheet.mode
            : activeCodexSession.chapter.labTemplate,
          accuracy,
          compositeDataUrl,
        });
        return next;
      });

      if (padBridge) {
        await savePadStudy({
          id: `codex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `Codex Ch.${activeCodexSession.chapter.number}: ${activeCodexSession.chapter.title}`,
          createdAt: Date.now(),
          posePresetId: activeMannequin.activePosePresetId ?? null,
          moduleId: activeCodexSession.chapter.id,
          sourceKind: 'codex',
          thumbnailDataUrl: compositeDataUrl || null,
          eyeScore: accuracy,
          document: padBridge.serializeDocument(),
        });
        setStudyRefreshToken((p) => p + 1);
      }
      showToast('Saved Codex study & updated Spaced Recall', 'success');
    },
    [activeCodexSession, activeMannequin.activePosePresetId, showToast]
  );

  const handleSelectCodexMode = useCallback(
    (nextMode: CodexChapterMode) => {
      if (!activeCodexSession || activeCodexSession.mode === nextMode) return;
      setCodexSpotlight(null);
      if (activeCodexSession.mode === 'practice' && nextMode === 'learn') {
        const doc = padBridgeRef.current?.serializeDocument();
        if (doc) {
          pendingCodexPadRestoreRef.current = {
            chapterId: activeCodexSession.chapter.id,
            doc,
          };
        }
      }
      if (activeCodexSession.mode === 'learn' && nextMode === 'practice') {
        if (activeCodexSession.lessonStep === 'palpation') {
          setCodexProgress((prev) =>
            recordCodexLessonStep(
              prev,
              activeCodexSession.chapter.id,
              'palpation',
              { markCompleted: true }
            )
          );
        }
      }
      setActiveCodexSession((prev) =>
        prev
          ? {
              ...prev,
              mode: nextMode,
              pocketSurface:
                viewport.isMobile && nextMode === 'practice'
                  ? 'pad'
                  : prev.pocketSurface,
            }
          : null
      );
    },
    [activeCodexSession, viewport.isMobile]
  );

  const applyCodexRedlineMode = useCallback(
    (nextMode: CodexForensicToggle, redline: RedlineSnapChallenge) => {
      if (!activeCodexSession) return;
      if (nextMode === 'fix' && activeCodexSession.forensicMode === 'trap') {
        const snap = snapshotBridgeRef.current?.captureDataUrl({
          transparent: true,
          scale: 2,
        });
        codexBeat3TrapSnapshotRef.current = {
          chapterId: activeCodexSession.chapter.id,
          dataUrl: snap?.dataUrl ?? null,
        };
      }
      const bones = nextMode === 'trap' ? redline.trapAngles : redline.fixAngles;
      const shouldCoupling = redline.disableCouplingOnTrap
        ? nextMode === 'fix'
        : true;
      if (redline.disableCouplingOnTrap) {
        setCodexVisual((prev) => ({
          ...prev,
          kineticCoupling2to1: nextMode === 'fix',
        }));
      }
      const bridge =
        bridgesRef.current.get('figure-1') ??
        bridgesRef.current.get(activeMannequinId);
      bridge?.applyPoseAnglesBatch(bones, {
        commitHistory: false,
        applyKineticCoupling: shouldCoupling,
      });
      syncCodexTelemetryFromScene();
      setActiveCodexSession((prev) =>
        prev ? { ...prev, forensicMode: nextMode } : null
      );
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [activeCodexSession, activeMannequinId, syncCodexTelemetryFromScene]
  );

  const handleChangeCodexPeelPct = useCallback(
    (pct: number) => {
      if (!activeCodexSession) return;
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      setCodexPeelPct(clamped);
      const chId = activeCodexSession.chapter.id;
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === 'figure-1' && m.modelId === 'z-anatomy'
            ? {
                ...m,
                zAnatomy6Layers: focusEcorcheChannels(
                  chId,
                  'spotlight-prime',
                  clamped
                ),
              }
            : m
        )
      );
    },
    [activeCodexSession]
  );

  const handleCodexSniperHit = useCallback(
    (tier: 'hit' | 'bullseye') => {
      if (!activeCodexSession) return;
      setCodexSniperResult(tier);
      const chId = activeCodexSession.chapter.id;
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === 'figure-1' && m.modelId === 'z-anatomy'
            ? {
                ...m,
                zAnatomy6Layers: focusEcorcheChannels(
                  chId,
                  'spotlight-prime',
                  35
                ),
              }
            : m
        )
      );
    },
    [activeCodexSession]
  );

  const handleSelectCodexLessonStep = useCallback(
    (nextStep: CodexLessonStepId) => {
      if (!activeCodexSession) return;
      setCodexSpotlight(null);
      const { chapter, forensicMode } = activeCodexSession;
      const beatMeta = beatForLessonStep(nextStep);

      setActiveCodexSession((prev) =>
        prev ? { ...prev, lessonStep: nextStep } : null
      );
      setCodexProgress((prev) =>
        recordCodexLessonStep(prev, chapter.id, nextStep)
      );

      const syncBeatStage = (reel: CodexReelSpec) => {
        if (beatMeta.beat === 'hook') {
          ignoreCameraRestUntilRef.current = Date.now() + 250;
          cameraBridgeRef.current?.setView(chapter.regionalCamera, true);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === 'figure-1' && m.modelId === 'z-anatomy'
                ? {
                    ...m,
                    zAnatomy6Layers: focusEcorcheChannels(
                      chapter.id,
                      'spotlight-prime',
                      codexPeelPct
                    ),
                  }
                : m
            )
          );
        } else if (beatMeta.beat === 'cable') {
          ignoreCameraRestUntilRef.current = Date.now() + 250;
          cameraBridgeRef.current?.setView(chapter.regionalCamera, true);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === 'figure-1' && m.modelId === 'z-anatomy'
                ? {
                    ...m,
                    zAnatomy6Layers: focusEcorcheChannels(
                      chapter.id,
                      'spotlight-prime',
                      35
                    ),
                  }
                : m
            )
          );
          applyCodexScrubberPose(
            chapter.scrubber.kind,
            activeCodexSession.scrubberValue
          );
        } else if (beatMeta.beat === 'redline') {
          ignoreCameraRestUntilRef.current = Date.now() + 250;
          cameraBridgeRef.current?.setView(chapter.regionalCamera, true);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === 'figure-1' && m.modelId === 'z-anatomy'
                ? {
                    ...m,
                    zAnatomy6Layers: focusEcorcheChannels(
                      chapter.id,
                      'spotlight-prime',
                      35
                    ),
                  }
                : m
            )
          );
          applyCodexRedlineMode('trap', reel.redline);
        } else if (beatMeta.beat === 'sniper') {
          setCodexSniperResult('idle');
          ignoreCameraRestUntilRef.current = Date.now() + 250;
          cameraBridgeRef.current?.setView(reel.sniper.cameraView, true);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === 'figure-1' && m.modelId === 'z-anatomy'
                ? {
                    ...m,
                    zAnatomy6Layers: focusEcorcheChannels(
                      chapter.id,
                      reel.sniper.visualMode,
                      78
                    ),
                  }
                : m
            )
          );
        } else if (beatMeta.beat === 'draw') {
          if (forensicMode === 'trap') {
            applyCodexRedlineMode('fix', reel.redline);
          }
          ignoreCameraRestUntilRef.current = Date.now() + 250;
          cameraBridgeRef.current?.setView(chapter.regionalCamera, false);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === 'figure-1' && m.modelId === 'z-anatomy'
                ? {
                    ...m,
                    zAnatomy6Layers: focusEcorcheChannels(
                      chapter.id,
                      'spotlight-prime',
                      40
                    ),
                  }
                : m
            )
          );
          setPadLayoutOverride('vellum');
          setVellumInteraction('draw');
          setVellumOpacity(0.32);
          setVellumXRayActive(false);
        }
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
        );
      };

      if (codexReelSpec && codexReelSpec.chapterId === chapter.id) {
        syncBeatStage(codexReelSpec);
      } else {
        void import('@/data/livingMachine/reelContent').then(
          ({ getCodexReelSpec }) => {
            const loaded = getCodexReelSpec(chapter.id);
            setCodexReelSpec(loaded);
            syncBeatStage(loaded);
          }
        );
      }
    },
    [
      activeCodexSession,
      applyCodexRedlineMode,
      applyCodexScrubberPose,
      codexPeelPct,
      codexReelSpec,
    ]
  );

  const handleCompleteCodexReelChapter = useCallback(
    async (eyeScore: number | null) => {
      if (!activeCodexSession) return;
      const chId = activeCodexSession.chapter.id;
      const finalScore = eyeScore ?? padBridgeRef.current?.getLatestEyeScore() ?? null;
      await handleSaveCodexStudy(finalScore);
      setCodexProgress((prev) =>
        recordCodexLessonStep(prev, chId, 'palpation', { markCompleted: true })
      );
      void import('@/data/livingMachine/chapters').then(({ CODEX_CHAPTERS }) => {
        const idx = CODEX_CHAPTERS.findIndex((c) => c.id === chId);
        const next = CODEX_CHAPTERS[idx + 1];
        if (next && isChapterUnlocked(next, codexEntitlement)) {
          launchCodexWorkspaceSession(next, null, undefined, 'learn');
        } else {
          exitSandboxAndRestore(`Ch. ${activeCodexSession.chapter.number} Complete`, 'codex');
        }
      });
    },
    [
      activeCodexSession,
      codexEntitlement,
      exitSandboxAndRestore,
      handleSaveCodexStudy,
      launchCodexWorkspaceSession,
    ]
  );

  const handleChangeCodexLanguageMode = useCallback(
    (languageMode: CodexLanguageMode) => {
      setCodexPrefs((prev) => {
        const next: CodexPrefsState = { ...prev, languageMode };
        saveCodexPrefs(next);
        return next;
      });
    },
    []
  );

  const handleToggleCodexAudioMuted = useCallback(() => {
    setCodexPrefs((prev) => {
      const next: CodexPrefsState = { ...prev, audioMuted: !prev.audioMuted };
      saveCodexPrefs(next);
      return next;
    });
  }, []);

  const handleAwardCodexXp = useCallback(
    (
      deltaXp: number,
      rewardKey: string,
      options?: { chapterId?: CodexChapterId; passedQuickCheck?: boolean }
    ) => {
      setCodexProgress((prev) => awardCodexXp(prev, deltaXp, rewardKey, options));
    },
    []
  );

  const handleHighlightCodexTarget = useCallback(
    (entry: AnatomyGlossaryEntry) => {
      const tgt = entry.highlightTarget;
      if (!tgt) return;
      const bridge =
        bridgesRef.current.get('figure-1') ??
        bridgesRef.current.get(activeMannequinId);
      if (!bridge) return;

      const projectEntry = () => {
        let sx = 0.5;
        let sy = 0.45;
        if (tgt.landmarkId) {
          const pins = bridge.getProjected28Landmarks(false);
          const hit = pins.find((p) => p.id === tgt.landmarkId);
          if (hit && hit.visible) {
            sx = hit.screenX;
            sy = hit.screenY;
          } else if (tgt.boneId) {
            const worldPos = bridge.getBoneWorldPosition(tgt.boneId);
            if (worldPos) {
              const pts = bridge.projectWorldPoints([{ id: entry.id, worldPos }], false);
              if (pts[0]?.visible) {
                sx = pts[0].screenX;
                sy = pts[0].screenY;
              }
            }
          }
        } else if (tgt.boneId) {
          const worldPos = bridge.getBoneWorldPosition(tgt.boneId);
          if (worldPos) {
            const pts = bridge.projectWorldPoints([{ id: entry.id, worldPos }], false);
            if (pts[0]?.visible) {
              sx = pts[0].screenX;
              sy = pts[0].screenY;
            }
          }
        }
        setCodexSpotlight({
          id: entry.id,
          screenX: sx,
          screenY: sy,
          plainLabel: entry.plainLabel,
          proTerm: entry.proTerm,
          colorToken: entry.colorToken,
        });
        if (codexSpotlightTimerRef.current) {
          clearTimeout(codexSpotlightTimerRef.current);
        }
        codexSpotlightTimerRef.current = setTimeout(() => {
          setCodexSpotlight(null);
        }, 2400);
      };

      const POSTERIOR_PINS = new Set([
        'c7',
        'psis_l',
        'psis_r',
        'scapula_inf_l',
        'scapula_inf_r',
        'occiput',
        't12',
        'olecranon_l',
        'olecranon_r',
      ]);
      const needsBackSnap = Boolean(
        tgt.landmarkId && POSTERIOR_PINS.has(tgt.landmarkId)
      );
      const camPos = cameraBridgeRef.current?.getView()?.position;
      if (needsBackSnap && camPos && camPos[2] > 0.25) {
        ignoreCameraRestUntilRef.current = Date.now() + 250;
        cameraBridgeRef.current?.setView(viewForCodexSnap('back'), false);
        requestAnimationFrame(() => {
          projectEntry();
        });
      } else {
        projectEntry();
      }
    },
    [activeMannequinId, viewForCodexSnap]
  );

  const handleSelectCodexChapterId = useCallback(
    (chapterId: CodexChapterId) => {
      void import('@/data/livingMachine/chapters').then(({ getCodexChapter }) => {
        const next = getCodexChapter(chapterId);
        if (!isChapterUnlocked(next, codexEntitlement)) {
          setCodexUnlockModalTarget(`Ch. ${next.number} · ${next.title}`);
          setCodexUnlockModalOpen(true);
          return;
        }
        launchCodexWorkspaceSession(next, null, undefined, 'learn');
      });
    },
    [codexEntitlement, launchCodexWorkspaceSession]
  );

  const handleExitCodexToHub = useCallback(() => {
    exitSandboxAndRestore('Returned to Living Machine Codex', 'codex');
  }, [exitSandboxAndRestore]);

  const stageRouletteTrap = useCallback((trap: RedlineRouletteTrapSpec) => {
    const preset = getPosePreset(trap.presetPoseId);
    const primaryFig: MannequinRecord = {
      ...createInitialMannequin('z-anatomy'),
      activePosePresetId: preset ? preset.id : trap.presetPoseId,
      groundSnapEnabled: preset ? preset.groundSnap : true,
      elevationY: preset && !preset.groundSnap ? preset.elevationY : 0,
      muscleLayerEnabled: false,
      zAnatomy6Layers: buildFocusedEcorcheLayers(
        trap.primaryLayers,
        'spotlight-prime',
        35
      ),
    };

    bridgesRef.current.clear();
    poseByIdRef.current.clear();
    setMannequins([primaryFig]);
    setActiveMannequinId('figure-1');
    setHistoryById({});
    setStudioProps([]);
    setSelectedPropId(null);

    setKeyLight(
      clampStudioLighting({
        ...DEFAULT_STUDIO_LIGHTING,
        ...LIGHTING_PRESETS.rembrandt,
        presetId: 'rembrandt',
        notanEnabled: false,
      })
    );
    setControlMode('fk');
    setJointsDisplay('hidden');
    setGroundEnabled(true);
    setGravityEnabled(false);
    setActivePreset('1-point');
    setLensCurvature(0);
    setShowPerspectiveGuides(false);
    setShowHeadRuler(false);
    setDrawing(DEFAULT_STUDIO_DRAWING);
    setCodexVisual({
      ...DEFAULT_CODEX_VISUAL_CONFIG,
      enabled: true,
      activeStep: 3,
      functionalMuscleColors: true,
      showClinicalJointCues: true,
      kineticCoupling2to1: !trap.disableCouplingOnTrap,
      layer2MuscleModelId: 'z-anatomy',
      hasSculptedEcorche: true,
    });

    ignoreCameraRestUntilRef.current = Date.now() + 300;
    if (cameraBridgeRef.current) {
      cameraBridgeRef.current.setView(trap.cameraView, false);
    } else {
      pendingCameraRestoreRef.current = trap.cameraView;
    }

    pendingRouletteTrapAnglesRef.current = {
      angles: trap.trapAngles,
      disableCoupling: Boolean(trap.disableCouplingOnTrap),
    };
    setSceneLoadId((prev) => prev + 1);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
    );
  }, []);

  // Apply deferred Roulette broken Trap pose angles once mounted
  useEffect(() => {
    if (!activeRouletteSession) return;
    const pending = pendingRouletteTrapAnglesRef.current;
    if (!pending) return;
    const bridge = bridgesRef.current.get('figure-1');
    if (!bridge) return;
    pendingRouletteTrapAnglesRef.current = null;
    bridge.applyPoseAnglesBatch(pending.angles, {
      commitHistory: false,
      applyKineticCoupling: !pending.disableCoupling,
    });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
    );
    const settleId = window.setTimeout(() => {
      setCodexOverlayTick((t) => t + 1);
    }, 140);
    return () => window.clearTimeout(settleId);
  }, [activeRouletteSession, bridgeReadyVersion, sceneLoadId]);

  const handleLaunchRoulette = useCallback(
    (mode: RouletteMode) => {
      enterSandboxIfNeeded();
      const dateIso = getLocalDateIso();
      void import('@/data/livingMachine/redlineRoulettePool').then(
        ({ getDailyRouletteTraps, getBlitzRouletteTraps }) => {
          const prevIds = activeRouletteSession?.traps.map((t) => t.id) ?? [];
          const traps =
            mode === 'daily'
              ? getDailyRouletteTraps(dateIso)
              : getBlitzRouletteTraps(
                  codexProgress.rouletteMasteredIds,
                  codexProgress.rouletteMissedIds,
                  prevIds
                );
          if (traps.length === 0) return;

          setActiveTutorialDrillId(null);
          setActiveGymSession(null);
          setActiveCodexSession(null);
          setIsPoseLibraryOpen(false);
          setIsPhotoToPoseOpen(false);
          setIsSnapshotOpen(false);
          setIsStudioHelpOpen(false);
          setIsJointsPopoverOpen(false);
          setActiveRightRailTab(null);
          setIsSidebarOpen(false);
          setIsHudMinimized(false);
          setCodexDeskDrawerOpen(false);
          setPadLayoutOverride(null);
          setLeftHandedFlip(false);
          setPadFlipHorizontal(false);
          setToast(null);
          handleCloseContextualPopover();

          setActiveRouletteSession({
            mode,
            dateSeedIso: dateIso,
            traps,
            roundIndex: 0,
            beat: 'spot',
            isRevealed: false,
            lastHitTier: null,
            lastSpotElapsedSec: 0,
            pendingTrapSnapshotUrl: null,
            pendingFixSnapshotUrl: null,
            results: [],
          });
          stageRouletteTrap(traps[0]);
        }
      );
    },
    [
      activeRouletteSession?.traps,
      codexProgress.rouletteMasteredIds,
      codexProgress.rouletteMissedIds,
      enterSandboxIfNeeded,
      handleCloseContextualPopover,
      stageRouletteTrap,
    ]
  );

  const handleRouletteRevealRound = useCallback(
    (hitTier: 'bullseye' | 'hit' | 'timeout', spotElapsedSec: number) => {
      if (!activeRouletteSession || activeRouletteSession.isRevealed) return;
      const trap = activeRouletteSession.traps[activeRouletteSession.roundIndex];
      if (!trap) return;

      const trapCap = snapshotBridgeRef.current?.captureDataUrl({
        transparent: true,
        scale: 2,
      });
      const trapSnapshotUrl = trapCap?.dataUrl ?? null;

      setCodexVisual((prev) => ({ ...prev, kineticCoupling2to1: true }));
      const bridge =
        bridgesRef.current.get('figure-1') ??
        bridgesRef.current.get(activeMannequinId);
      bridge?.applyPoseAnglesBatch(trap.fixAngles, {
        commitHistory: false,
        applyKineticCoupling: true,
      });

      setActiveRouletteSession((prev) =>
        prev
          ? {
              ...prev,
              isRevealed: true,
              lastHitTier: hitTier,
              lastSpotElapsedSec: spotElapsedSec,
              pendingTrapSnapshotUrl: trapSnapshotUrl,
              pendingFixSnapshotUrl: null,
            }
          : null
      );

      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const fixCap = snapshotBridgeRef.current?.captureDataUrl({
            transparent: true,
            scale: 2,
          });
          setActiveRouletteSession((prev) =>
            prev
              ? { ...prev, pendingFixSnapshotUrl: fixCap?.dataUrl ?? null }
              : null
          );
          setCodexOverlayTick((t) => t + 1);
        })
      );
    },
    [activeMannequinId, activeRouletteSession]
  );

  const handleRouletteEnterDrawBeat = useCallback(() => {
    if (!activeRouletteSession) return;
    const trap = activeRouletteSession.traps[activeRouletteSession.roundIndex];
    if (!trap) return;

    ignoreCameraRestUntilRef.current = Date.now() + 250;
    cameraBridgeRef.current?.setView(trap.cameraView, false);

    setPadLayoutOverride('vellum');
    setVellumInteraction('draw');
    setVellumOpacity(0.32);
    setVellumXRayActive(false);

    if (padBridgeRef.current) {
      padBridgeRef.current.clearPad(true);
      padBridgeRef.current.resetZoom();
      padBridgeRef.current.setTool('pencil');
      padBridgeRef.current.setActiveLayer('construction');
      padBridgeRef.current.setColor(trap.drawColorHex);
      padBridgeRef.current.setXRayCheck({ active: false });
      padBridgeRef.current.setLandmarkPinMode(false, null);
      padBridgeRef.current.setBlindCurtain(false);
      padBridgeRef.current.setLabTemplate({ enabled: false });
    }

    setActiveRouletteSession((prev) =>
      prev ? { ...prev, beat: 'draw' } : null
    );
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
    );
  }, [activeRouletteSession]);

  const handleRouletteCompleteRound = useCallback(
    async (strokesDrawn: number) => {
      if (!activeRouletteSession) return;
      const trap = activeRouletteSession.traps[activeRouletteSession.roundIndex];
      if (!trap) return;

      const studioPaneEl = document.querySelector(
        '[data-testid="studio-3d-pane"]'
      ) as HTMLElement | null;
      const paneRect = studioPaneEl?.getBoundingClientRect();
      const stageWidth = Math.max(120, Math.round(paneRect?.width ?? viewport.width));
      const stageHeight = Math.max(120, Math.round(paneRect?.height ?? viewport.height));

      const fixUrl =
        activeRouletteSession.pendingFixSnapshotUrl ??
        snapshotBridgeRef.current?.captureDataUrl({
          transparent: true,
          scale: 2,
        })?.dataUrl ??
        null;

      const { captureAlignedPadSketchDataUrl, captureGuruOverlaySvgData } =
        await import('@/utils/studyReelCardExporter');

      const vellumSketchUrl = captureAlignedPadSketchDataUrl(
        padBridgeRef.current,
        studioPaneEl,
        padFlipHorizontal
      );
      const guruOverlaySvgData = captureGuruOverlaySvgData(stageWidth, stageHeight);
      const padDocument = padBridgeRef.current?.serializeDocument() ?? null;

      const tier = activeRouletteSession.lastHitTier ?? 'timeout';
      const basePts = tier === 'bullseye' ? 90 : tier === 'hit' ? 75 : 35;
      const strokeBonus = strokesDrawn > 0 ? 10 : 0;
      const score = Math.min(100, basePts + strokeBonus);

      const roundResult: RouletteRoundResult = {
        roundIndex: activeRouletteSession.roundIndex,
        trapSpec: trap,
        hitTier: tier,
        score,
        elapsedSec: activeRouletteSession.lastSpotElapsedSec,
        strokesDrawn,
        trapSnapshotUrl: activeRouletteSession.pendingTrapSnapshotUrl,
        fixSnapshotUrl: fixUrl,
        vellumSketchUrl,
        guruOverlaySvgData,
        stageWidth,
        stageHeight,
        padDocument,
      };

      const nextResults = [...activeRouletteSession.results, roundResult];
      const nextIdx = activeRouletteSession.roundIndex + 1;

      if (nextIdx < activeRouletteSession.traps.length) {
        setPadLayoutOverride(null);
        setActiveRouletteSession((prev) =>
          prev
            ? {
                ...prev,
                roundIndex: nextIdx,
                beat: 'spot',
                isRevealed: false,
                lastHitTier: null,
                lastSpotElapsedSec: 0,
                pendingTrapSnapshotUrl: null,
                pendingFixSnapshotUrl: null,
                results: nextResults,
              }
            : null
        );
        stageRouletteTrap(activeRouletteSession.traps[nextIdx]);
      } else {
        setPadLayoutOverride(null);
        const totalScore = nextResults.reduce((s, r) => s + r.score, 0);
        setActiveRouletteSession((prev) =>
          prev
            ? {
                ...prev,
                beat: 'podium',
                results: nextResults,
              }
            : null
        );
        setCodexProgress((prev) =>
          recordRouletteRun(prev, {
            mode: activeRouletteSession.mode,
            dateSeedIso: activeRouletteSession.dateSeedIso,
            totalScore,
            results: nextResults.map((r) => ({
              trapId: r.trapSpec.id,
              hitTier: r.hitTier,
              score: r.score,
            })),
          })
        );
      }
    },
    [
      activeRouletteSession,
      padFlipHorizontal,
      stageRouletteTrap,
      viewport.height,
      viewport.width,
    ]
  );

  const handleSaveRouletteRoundStudy = useCallback(
    async (roundIndex: number) => {
      if (!activeRouletteSession) return;
      const res = activeRouletteSession.results[roundIndex];
      if (!res) return;

      const doc =
        res.padDocument ??
        createEmptyPadDocument('warm-newsprint', 'off');
      let thumb: string | null = res.fixSnapshotUrl ?? res.trapSnapshotUrl ?? null;

      if (res.vellumSketchUrl || res.fixSnapshotUrl) {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 720;
          canvas.height = 720;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const loadImg = (src: string) =>
              new Promise<HTMLImageElement | null>((resolve) => {
                const img = new window.Image();
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = src;
              });
            const [fImg, sImg] = await Promise.all([
              res.fixSnapshotUrl ? loadImg(res.fixSnapshotUrl) : Promise.resolve(null),
              res.vellumSketchUrl ? loadImg(res.vellumSketchUrl) : Promise.resolve(null),
            ]);
            const baseW = fImg?.naturalWidth || res.stageWidth;
            const baseH = fImg?.naturalHeight || res.stageHeight;
            const fit = Math.min(720 / Math.max(1, baseW), 720 / Math.max(1, baseH));
            const dw = baseW * fit;
            const dh = baseH * fit;
            const dx = (720 - dw) * 0.5;
            const dy = (720 - dh) * 0.5;
            if (fImg) ctx.drawImage(fImg, dx, dy, dw, dh);
            if (sImg) ctx.drawImage(sImg, dx, dy, dw, dh);
            thumb = canvas.toDataURL('image/png');
          }
        } catch {
          // Keep snapshot fallback cleanly
        }
      }

      await savePadStudy({
        id: `roulette-${Date.now()}-${roundIndex}`,
        title: `Roulette: ${res.trapSpec.title}`,
        createdAt: Date.now(),
        posePresetId: res.trapSpec.presetPoseId,
        moduleId: res.trapSpec.chapterRef,
        sourceKind: 'codex',
        thumbnailDataUrl: thumb,
        eyeScore: res.score,
        document: doc,
      });
      setStudyRefreshToken((p) => p + 1);
      showToast('Saved Redline Roulette study offline', 'success');
    },
    [activeRouletteSession, showToast]
  );

  const handleOpenCodexBeat5ShareCard = useCallback(
    async (eyeScore: number | null) => {
      if (!activeCodexSession) return;
      const studioPaneEl = document.querySelector(
        '[data-testid="studio-3d-pane"]'
      ) as HTMLElement | null;
      const rect = studioPaneEl?.getBoundingClientRect();
      const stageWidth = Math.max(120, Math.round(rect?.width ?? viewport.width));
      const stageHeight = Math.max(120, Math.round(rect?.height ?? viewport.height));

      const primarySnap = snapshotBridgeRef.current?.captureDataUrl({
        transparent: true,
        scale: 2,
      });
      if (!primarySnap?.dataUrl) {
        showToast('3D snapshot unavailable yet', 'error');
        return;
      }

      const { captureAlignedPadSketchDataUrl, captureGuruOverlaySvgData } =
        await import('@/utils/studyReelCardExporter');
      const vellumSketchUrl = captureAlignedPadSketchDataUrl(
        padBridgeRef.current,
        studioPaneEl,
        padFlipHorizontal
      );
      const guruOverlaySvgData = captureGuruOverlaySvgData(stageWidth, stageHeight);

      const trapSnap =
        codexBeat3TrapSnapshotRef.current?.chapterId === activeCodexSession.chapter.id
          ? codexBeat3TrapSnapshotRef.current.dataUrl
          : null;

      const chNum = String(activeCodexSession.chapter.number).padStart(2, '0');
      setShareCardPayload({
        title: `Ch. ${chNum} · ${activeCodexSession.chapter.title}`,
        specTag: `CH ${chNum} · ${activeCodexSession.chapter.systemTag}`,
        eyeScore:
          eyeScore ?? padBridgeRef.current?.getLatestEyeScore() ?? null,
        guruRule: activeCodexSession.chapter.hubTakeaway,
        stageWidth,
        stageHeight,
        primarySnapshotUrl: primarySnap.dataUrl,
        trapSnapshotUrl: trapSnap,
        vellumSketchUrl,
        guruOverlaySvgData,
        defaultLayout: 'composite-redline',
        slug: `${activeCodexSession.chapter.id}-study`,
      });
      setIsShareCardOpen(true);
    },
    [
      activeCodexSession,
      padFlipHorizontal,
      showToast,
      viewport.height,
      viewport.width,
    ]
  );

  const handleOpenRouletteShareCard = useCallback(
    (roundIndex?: number) => {
      if (!activeRouletteSession || activeRouletteSession.results.length === 0) {
        return;
      }
      const results = activeRouletteSession.results;
      const best =
        typeof roundIndex === 'number'
          ? results[roundIndex] ?? results[0]
          : [...results].sort((a, b) => b.score - a.score)[0];
      if (!best) return;

      const totalScore = results.reduce((s, r) => s + r.score, 0);
      const trioPanels =
        typeof roundIndex !== 'number' && results.length === 3
          ? results.map((r, i) => ({
              label: `RND 0${i + 1} · ${r.trapSpec.title}`,
              imageUrl: r.fixSnapshotUrl ?? r.trapSnapshotUrl ?? '',
              sketchUrl: r.vellumSketchUrl,
              guruSvgData: r.guruOverlaySvgData,
            }))
          : undefined;

      setShareCardPayload({
        title: best.trapSpec.title,
        specTag:
          activeRouletteSession.mode === 'daily'
            ? `DAILY ROULETTE · ${activeRouletteSession.dateSeedIso}`
            : 'REDLINE BLITZ · 3 ROUNDS',
        eyeScore: Math.round((totalScore / 300) * 100),
        guruRule: best.trapSpec.guruRule,
        stageWidth: best.stageWidth,
        stageHeight: best.stageHeight,
        primarySnapshotUrl: best.fixSnapshotUrl ?? best.trapSnapshotUrl ?? '',
        trapSnapshotUrl: best.trapSnapshotUrl,
        vellumSketchUrl: best.vellumSketchUrl,
        guruOverlaySvgData: best.guruOverlaySvgData,
        trioPanels,
        defaultLayout: best.trapSnapshotUrl ? 'trap-vs-fix' : 'composite-redline',
        slug:
          activeRouletteSession.mode === 'daily'
            ? `daily-roulette-${activeRouletteSession.dateSeedIso}`
            : `blitz-${best.trapSpec.id}`,
      });
      setIsShareCardOpen(true);
    },
    [activeRouletteSession]
  );

  const handleOpenSavedStudyCard = useCallback(
    async (study: PadStudyRecord) => {
      const { renderPadDocumentToTransparentDataUrl } = await import(
        '@/utils/studyReelCardExporter'
      );
      const vellumSketchUrl = renderPadDocumentToTransparentDataUrl(
        study.document,
        1080
      );
      const baseSnap = study.thumbnailDataUrl || vellumSketchUrl || '';
      if (!baseSnap) {
        showToast('Study has no renderable artwork yet', 'error');
        return;
      }

      setShareCardPayload({
        title: study.title,
        specTag: `ARCHIVE · ${(study.sourceKind ?? 'CODEX').toUpperCase()}`,
        eyeScore: typeof study.eyeScore === 'number' ? Math.round(study.eyeScore) : null,
        guruRule: `Offline Atelier Study · ${study.document.strokes.length} redline strokes (${study.posePresetId ?? 'Custom Stage'}).`,
        stageWidth: 1080,
        stageHeight: 1080,
        primarySnapshotUrl: baseSnap,
        vellumSketchUrl: study.thumbnailDataUrl ? vellumSketchUrl : null,
        defaultLayout: 'composite-redline',
        slug: study.id.slice(0, 24),
      });
      setIsShareCardOpen(true);
    },
    [showToast]
  );

  const stageAtelier3DReference = useCallback(
    async (
      session: AtelierSessionSpec,
      stage: AtelierStageNumber,
      options?: {
        femaleComparison?: boolean;
        stage6XRayBlend?: number;
        stage6SideBySide?: boolean;
        exaggerationStyle?: AtelierExaggerationStyle;
      }
    ) => {
      const { buildAtelierStage3DConfig } = await import(
        '@/data/atelier/loomisAtelierCurriculum'
      );
      const cfg = buildAtelierStage3DConfig(session, stage, options);
      const preset = getPosePreset(cfg.poseId);

      const primaryFig: MannequinRecord = {
        ...createInitialMannequin(cfg.primaryModelId),
        finish: cfg.primaryFinish,
        surfaceOpacity: cfg.primarySurfaceOpacity,
        atelierShaderMode: cfg.primaryShaderMode ?? 'off',
        zAnatomyClayBlend: cfg.zAnatomyClayBlend,
        spawnOffset: cfg.sideBySideModelId ? [-0.52, 0, 0] : [0, 0, 0],
        proportions: cfg.primaryProportions,
        activePosePresetId: preset ? preset.id : cfg.poseId,
        groundSnapEnabled: preset ? preset.groundSnap : true,
        elevationY: preset && !preset.groundSnap ? preset.elevationY : 0,
        muscleLayerEnabled: false,
        planarHeadEnabled: false,
        ...(cfg.primaryModelId === 'z-anatomy'
          ? {
              zAnatomy6Layers: buildZAnatomyPresetState(
                cfg.zAnatomyPreset ?? 'prime-movers',
                'functional'
              ),
            }
          : {}),
      };

      const figs: MannequinRecord[] = [primaryFig];
      if (cfg.sideBySideModelId) {
        figs.push({
          ...createInitialMannequin(cfg.sideBySideModelId),
          id: 'figure-2',
          name: 'Figure 2 (Surface Reference)',
          locked: true,
          spawnOffset: [0.52, 0, 0],
          finish: 'classic',
          surfaceOpacity: 1,
          atelierShaderMode: 'clay-heroic',
          activePosePresetId: primaryFig.activePosePresetId,
          groundSnapEnabled: primaryFig.groundSnapEnabled,
          elevationY: primaryFig.elevationY,
          muscleLayerEnabled: false,
          planarHeadEnabled: false,
        });
      }

      bridgesRef.current.clear();
      poseByIdRef.current.clear();
      setMannequins(figs);
      setActiveMannequinId('figure-1');
      setHistoryById({});
      setStudioProps([]);
      setSelectedPropId(null);

      setKeyLight(
        clampStudioLighting({
          ...DEFAULT_STUDIO_LIGHTING,
          ...LIGHTING_PRESETS.rembrandt,
          presetId: 'rembrandt',
          notanEnabled: false,
        })
      );
      setControlMode('fk');
      setJointsDisplay('hidden');
      setGroundEnabled(true);
      setGravityEnabled(false);
      setActivePreset(cfg.cameraView);
      setLensCurvature(0);
      setShowPerspectiveGuides(false);
      setShowHeadRuler(cfg.showHeadRuler);
      setDrawing({
        ...DEFAULT_STUDIO_DRAWING,
        constructiveMode: cfg.constructiveMode,
        drawingStyle: cfg.drawingStyle,
        showCrossContours: stage === 4,
        showLineOfAction: false,
        showPlumbLine: false,
        showLandmarks: false,
      });

      const camSpec = CAMERA_PRESETS[cfg.cameraView];
      const baseView: CameraViewState = {
        position: [...camSpec.position] as Vec3Tuple,
        target: [...camSpec.target] as Vec3Tuple,
      };
      ignoreCameraRestUntilRef.current = Date.now() + 300;
      if (cameraBridgeRef.current) {
        cameraBridgeRef.current.setView(baseView, false);
      } else {
        pendingCameraRestoreRef.current = baseView;
      }

      pendingAtelierCameraRef.current = { session, stage };
      pendingAtelierGesturesRef.current =
        cfg.handGestureLeft || cfg.handGestureRight
          ? { left: cfg.handGestureLeft, right: cfg.handGestureRight }
          : null;

      setSceneLoadId((prev) => prev + 1);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    []
  );

  // Apply hand gestures & regional close-up camera framing once mounted Atelier figure settles
  useEffect(() => {
    if (!activeAtelierSession || !activeAtelierSpec) return;
    const b1 = bridgesRef.current.get('figure-1');
    if (!b1) return;

    const pending = pendingAtelierGesturesRef.current;
    if (pending) {
      pendingAtelierGesturesRef.current = null;
      if (pending.left) {
        b1.applyHandGesture('l', pending.left);
      }
      if (pending.right) {
        b1.applyHandGesture('r', pending.right);
      }
      const b2 = bridgesRef.current.get('figure-2');
      if (b2) {
        if (pending.left) b2.applyHandGesture('l', pending.left);
        if (pending.right) b2.applyHandGesture('r', pending.right);
      }
    }

    let cancelled = false;
    let settleTimer: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      const pendingCam = pendingAtelierCameraRef.current;
      if (pendingCam) {
        pendingAtelierCameraRef.current = null;
        void import('@/data/atelier/loomisAtelierCurriculum').then(
          ({ computeAtelierRegionalCameraView }) => {
            if (cancelled) return;
            const liveBridge = bridgesRef.current.get('figure-1') ?? null;
            const viewTarget = computeAtelierRegionalCameraView(
              pendingCam.session,
              pendingCam.stage,
              liveBridge
            );
            ignoreCameraRestUntilRef.current = Date.now() + 300;
            if (cameraBridgeRef.current) {
              cameraBridgeRef.current.setView(viewTarget, false);
            } else {
              pendingCameraRestoreRef.current = viewTarget;
            }
            settleTimer = window.setTimeout(() => {
              if (!cancelled) setCodexOverlayTick((t) => t + 1);
            }, 90);
          }
        );
      } else {
        setCodexOverlayTick((t) => t + 1);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
    };
  }, [activeAtelierSession, activeAtelierSpec, bridgeReadyVersion, sceneLoadId]);

  const saveCurrentAtelierStageToIdb = useCallback(async () => {
    if (!activeAtelierSession || !activeAtelierSpec || !padBridgeRef.current) {
      return;
    }
    if (
      activeAtelierSession.mode !== 'trace' &&
      activeAtelierSession.mode !== 'spread'
    ) {
      return;
    }
    const doc = padBridgeRef.current.serializeDocument();
    if (doc.strokes.length === 0) return;
    const { buildAtelierSheetKey, saveAtelierStageSnapshot } = await import(
      '@/utils/atelierProgress'
    );
    const sz = padBridgeRef.current.getCanvasSize();
    await saveAtelierStageSnapshot({
      key: buildAtelierSheetKey(
        activeAtelierSpec.id,
        activeAtelierSession.stage
      ),
      sessionId: activeAtelierSpec.id,
      stage: activeAtelierSession.stage,
      updatedAt: Date.now(),
      strokes: doc.strokes,
      paperTone: doc.paperTone,
      eyeScore: padBridgeRef.current.getLatestEyeScore(),
      viewportAspect: sz.height > 0 ? sz.width / sz.height : 0.8,
      underlayDataUrl: null,
    });
  }, [activeAtelierSession, activeAtelierSpec]);

  const applyAtelierPadForState = useCallback(
    async (
      session: AtelierSessionSpec,
      stage: AtelierStageNumber,
      mode: AtelierMode,
      paperTheme: AtelierPaperThemeId = 'warm-vellum'
    ) => {
      if (mode === 'watch') {
        setPadLayoutOverride(null);
        padBridgeRef.current?.setXRayCheck({ active: false });
        padBridgeRef.current?.setLabTemplate({
          enabled: false,
          imageDataUrl: null,
          fillFullCanvas: false,
          paperBgHexOverride: null,
        });
        return;
      }

      if (mode === 'trace') {
        setPadLayoutOverride('vellum');
        setVellumInteraction('draw');
        setVellumOpacity(0.32);
      } else {
        setPadLayoutOverride(viewport.isMobile ? 'stacked' : 'split');
        setSplitRatio(0.5);
        setLeftHandedFlip(false);
        setVellumInteraction('draw');
      }

      const targetKey = `${session.id}:${stage}:${mode}:${paperTheme}`;
      atelierStageKeyRef.current = targetKey;

      const [
        { loadAtelierStageSnapshot, loadPreviousStageOnionSkin },
        { ATELIER_PAPER_PALETTES },
      ] = await Promise.all([
        import('@/utils/atelierProgress'),
        import('@/lib/atelier/atelierPaperShaders'),
      ]);

      const [savedSnap, prevUrl] = await Promise.all([
        loadAtelierStageSnapshot(session.id, stage),
        mode === 'spread' && stage > 1
          ? loadPreviousStageOnionSkin(
              session.id,
              stage,
              Math.max(360, Math.round(viewport.width * 0.5)),
              Math.max(360, Math.round(viewport.height - 40))
            )
          : Promise.resolve(null),
      ]);

      if (atelierStageKeyRef.current !== targetKey) return;

      const bridge = padBridgeRef.current;
      if (!bridge) return;

      const paperSpec = ATELIER_PAPER_PALETTES[paperTheme];
      bridge.resetZoom();
      bridge.setXRayCheck({ active: false });
      if (savedSnap && savedSnap.strokes.length > 0) {
        const nextDoc = createEmptyPadDocument(
          mode === 'spread' ? 'warm-newsprint' : savedSnap.paperTone,
          'off'
        );
        nextDoc.strokes = savedSnap.strokes;
        bridge.restoreDocument(nextDoc);
      } else {
        bridge.clearPad(true);
        if (mode === 'spread') {
          bridge.setPaperTone?.('warm-newsprint');
        }
      }

      if (stage === 1 || stage === 2 || stage === 4) {
        bridge.setTool('pencil');
        bridge.setActiveLayer('construction');
        bridge.setColor(paperSpec.colEraseBlue);
      } else if (stage === 5) {
        bridge.setTool('pencil');
        bridge.setActiveLayer('value');
        bridge.setColor(paperSpec.sanguineChalk);
      } else {
        bridge.setTool('ink');
        bridge.setActiveLayer('ink');
        bridge.setColor(paperSpec.graphiteInk);
      }

      bridge.setLabTemplate({
        enabled: mode === 'spread' && (Boolean(prevUrl) || Boolean(paperSpec.padBgOverrideHex)),
        title:
          mode === 'spread' && prevUrl
            ? `Stage ${stage - 1} Onion-Skin`
            : undefined,
        imageDataUrl: mode === 'spread' ? prevUrl : null,
        opacity: 0.22,
        fillFullCanvas: true,
        labMode: null,
        paperBgHexOverride: mode === 'spread' ? paperSpec.padBgOverrideHex : null,
      });
    },
    [viewport.height, viewport.isMobile, viewport.width]
  );

  const handleLaunchAtelierSession = useCallback(
    async (
      session: AtelierSessionSpec,
      stage: AtelierStageNumber = 1,
      mode: AtelierMode = 'watch'
    ) => {
      enterSandboxIfNeeded();
      setActiveTutorialDrillId(null);
      setActiveGymSession(null);
      setActiveCodexSession(null);
      setActiveRouletteSession(null);
      setIsPoseLibraryOpen(false);
      setIsPhotoToPoseOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsJointsPopoverOpen(false);
      setActiveRightRailTab(null);
      setIsSidebarOpen(false);
      setIsHudMinimized(false);
      setCodexDeskDrawerOpen(false);
      setLeftHandedFlip(false);
      setPadFlipHorizontal(false);
      setToast(null);
      handleCloseContextualPopover();

      const { loadAtelierPaperTheme } = await import(
        '@/lib/atelier/atelierPaperShaders'
      );
      const savedPaper = loadAtelierPaperTheme();

      const nextState: AtelierActiveSessionState = {
        sessionId: session.id,
        stage,
        mode,
        paperTheme: savedPaper,
        scrubberProgress: 1,
        isPlayingPen: false,
        penSpeed: 1,
        ghostPrevStage: false,
        femaleComparison: false,
        stage6XRayBlend: 45,
        stage6SideBySide: false,
        exaggerationStyle: session.defaultExaggerationStyle,
      };
      setActiveAtelierSpec(session);
      setActiveAtelierSession(nextState);

      const { saveAtelierProgress } = await import('@/utils/atelierProgress');
      setAtelierProgress((prev) => {
        const updated: AtelierProgressState = {
          ...prev,
          lastSessionId: session.id,
          lastStage: stage,
          lastMode: mode,
        };
        saveAtelierProgress(updated);
        return updated;
      });

      await stageAtelier3DReference(session, stage, {
        femaleComparison: nextState.femaleComparison,
        stage6XRayBlend: nextState.stage6XRayBlend,
        stage6SideBySide: nextState.stage6SideBySide,
        exaggerationStyle: nextState.exaggerationStyle,
      });
      await applyAtelierPadForState(session, stage, mode, savedPaper);
    },
    [
      applyAtelierPadForState,
      enterSandboxIfNeeded,
      handleCloseContextualPopover,
      stageAtelier3DReference,
    ]
  );

  const handleAtelierSelectStage = useCallback(
    async (nextStage: AtelierStageNumber) => {
      if (!activeAtelierSession || !activeAtelierSpec) return;
      await saveCurrentAtelierStageToIdb();
      const nextState: AtelierActiveSessionState = {
        ...activeAtelierSession,
        stage: nextStage,
        scrubberProgress: 1,
        isPlayingPen: false,
        ghostPrevStage: false,
      };
      setActiveAtelierSession(nextState);
      await stageAtelier3DReference(activeAtelierSpec, nextStage, {
        femaleComparison: nextState.femaleComparison,
        stage6XRayBlend: nextState.stage6XRayBlend,
        stage6SideBySide: nextState.stage6SideBySide,
        exaggerationStyle: nextState.exaggerationStyle,
      });
      await applyAtelierPadForState(
        activeAtelierSpec,
        nextStage,
        nextState.mode,
        nextState.paperTheme
      );
    },
    [
      activeAtelierSession,
      activeAtelierSpec,
      applyAtelierPadForState,
      saveCurrentAtelierStageToIdb,
      stageAtelier3DReference,
    ]
  );

  const handleAtelierSelectMode = useCallback(
    async (nextMode: AtelierMode) => {
      if (!activeAtelierSession || !activeAtelierSpec) return;
      if (activeAtelierSession.mode === nextMode) return;
      await saveCurrentAtelierStageToIdb();
      setActiveAtelierSession((prev) =>
        prev
          ? {
              ...prev,
              mode: nextMode,
              isPlayingPen: false,
            }
          : null
      );
      await applyAtelierPadForState(
        activeAtelierSpec,
        activeAtelierSession.stage,
        nextMode,
        activeAtelierSession.paperTheme
      );
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [
      activeAtelierSession,
      activeAtelierSpec,
      applyAtelierPadForState,
      saveCurrentAtelierStageToIdb,
    ]
  );

  const handleAtelierStage6Blend = useCallback(
    (pct: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      const nextClayBlend = Number(Math.max(0, Math.min(1, 1 - clamped / 100)).toFixed(2));
      setActiveAtelierSession((prev) =>
        prev ? { ...prev, stage6XRayBlend: clamped } : null
      );
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === 'figure-1' ? { ...m, zAnatomyClayBlend: nextClayBlend } : m
        )
      );
    },
    []
  );

  const handleAtelierToggleSideBySide = useCallback(async () => {
    if (!activeAtelierSession || !activeAtelierSpec) return;
    const nextSideBySide = !activeAtelierSession.stage6SideBySide;
    setActiveAtelierSession((prev) =>
      prev ? { ...prev, stage6SideBySide: nextSideBySide } : null
    );
    await stageAtelier3DReference(activeAtelierSpec, activeAtelierSession.stage, {
      femaleComparison: activeAtelierSession.femaleComparison,
      stage6XRayBlend: activeAtelierSession.stage6XRayBlend,
      stage6SideBySide: nextSideBySide,
      exaggerationStyle: activeAtelierSession.exaggerationStyle,
    });
  }, [activeAtelierSession, activeAtelierSpec, stageAtelier3DReference]);

  const handleAtelierSelectPaperTheme = useCallback(
    async (nextPaper: AtelierPaperThemeId) => {
      if (!activeAtelierSession || !activeAtelierSpec) return;
      if (activeAtelierSession.paperTheme === nextPaper) return;
      const { saveAtelierPaperTheme } = await import(
        '@/lib/atelier/atelierPaperShaders'
      );
      saveAtelierPaperTheme(nextPaper);
      if (activeAtelierSession.mode === 'spread') {
        await saveCurrentAtelierStageToIdb();
      }
      setActiveAtelierSession((prev) =>
        prev ? { ...prev, paperTheme: nextPaper } : null
      );
      if (activeAtelierSession.mode === 'spread') {
        await applyAtelierPadForState(
          activeAtelierSpec,
          activeAtelierSession.stage,
          activeAtelierSession.mode,
          nextPaper
        );
      }
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [
      activeAtelierSession,
      activeAtelierSpec,
      applyAtelierPadForState,
      saveCurrentAtelierStageToIdb,
    ]
  );

  const handleAtelierExaggerationStyle = useCallback(
    async (exStyle: AtelierExaggerationStyle) => {
      if (!activeAtelierSession || !activeAtelierSpec) return;
      setActiveAtelierSession((prev) =>
        prev ? { ...prev, exaggerationStyle: exStyle } : null
      );
      const { buildAtelierStage3DConfig } = await import(
        '@/data/atelier/loomisAtelierCurriculum'
      );
      const cfg = buildAtelierStage3DConfig(
        activeAtelierSpec,
        activeAtelierSession.stage,
        {
          femaleComparison: activeAtelierSession.femaleComparison,
          stage6XRayBlend: activeAtelierSession.stage6XRayBlend,
          exaggerationStyle: exStyle,
        }
      );
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === 'figure-1' ? { ...m, proportions: cfg.primaryProportions } : m
        )
      );
      bridgesRef.current
        .get('figure-1')
        ?.syncProportions(cfg.primaryProportions, false);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setCodexOverlayTick((t) => t + 1))
      );
    },
    [activeAtelierSession, activeAtelierSpec]
  );

  const handleAtelierSaveSheet = useCallback(async () => {
    if (!activeAtelierSession || !activeAtelierSpec) return;
    await saveCurrentAtelierStageToIdb();
    const doc =
      padBridgeRef.current?.serializeDocument() ??
      createEmptyPadDocument('warm-newsprint', 'off');
    const snap = snapshotBridgeRef.current?.captureDataUrl({
      transparent: true,
      scale: 1,
    });
    const thumb = await padBridgeRef.current?.captureThumbnailDataUrl(
      480,
      snap?.dataUrl ?? null
    );
    await savePadStudy({
      id: `atelier-${activeAtelierSpec.id}-s${activeAtelierSession.stage}-${Date.now()}`,
      title: `Atelier S${String(activeAtelierSpec.number).padStart(2, '0')} · Stg ${activeAtelierSession.stage}: ${activeAtelierSpec.title}`,
      createdAt: Date.now(),
      posePresetId: activeAtelierSpec.poseId,
      moduleId: `${activeAtelierSpec.id}:stage-${activeAtelierSession.stage}`,
      sourceKind: 'codex',
      thumbnailDataUrl: thumb ?? snap?.dataUrl ?? null,
      eyeScore: padBridgeRef.current?.getLatestEyeScore() ?? null,
      document: doc,
    });
    const { recordAtelierStageComplete } = await import('@/utils/atelierProgress');
    setAtelierProgress((prev) =>
      recordAtelierStageComplete(
        prev,
        activeAtelierSpec.id,
        activeAtelierSession.stage
      )
    );
    setStudyRefreshToken((p) => p + 1);
    showToast('Saved Atelier sheet to Codex Studies', 'success');
  }, [
    activeAtelierSession,
    activeAtelierSpec,
    saveCurrentAtelierStageToIdb,
    showToast,
  ]);

  const handleAtelierShareCard = useCallback(async () => {
    if (!activeAtelierSession || !activeAtelierSpec) return;
    const studioPaneEl = document.querySelector(
      '[data-testid="studio-3d-pane"]'
    ) as HTMLElement | null;
    const rect = studioPaneEl?.getBoundingClientRect();
    const stageWidth = Math.max(
      120,
      Math.round(rect?.width ?? viewport.width)
    );
    const stageHeight = Math.max(
      120,
      Math.round(rect?.height ?? viewport.height)
    );
    const primarySnap = snapshotBridgeRef.current?.captureDataUrl({
      transparent: true,
      scale: 2,
    });
    if (!primarySnap?.dataUrl) {
      showToast('3D snapshot unavailable yet', 'error');
      return;
    }
    const { captureAlignedPadSketchDataUrl } = await import(
      '@/utils/studyReelCardExporter'
    );
    const vellumSketchUrl = captureAlignedPadSketchDataUrl(
      padBridgeRef.current,
      studioPaneEl,
      padFlipHorizontal
    );
    const prompt = activeAtelierSpec.stagePrompts[activeAtelierSession.stage];
    setShareCardPayload({
      title: `Atelier S${String(activeAtelierSpec.number).padStart(2, '0')} · ${activeAtelierSpec.title}`,
      specTag: `STAGE 0${activeAtelierSession.stage}/07 · ${prompt.focusAnchor}`,
      eyeScore: padBridgeRef.current?.getLatestEyeScore() ?? null,
      guruRule: prompt.coachPrompt,
      stageWidth,
      stageHeight,
      primarySnapshotUrl: primarySnap.dataUrl,
      vellumSketchUrl,
      defaultLayout: 'composite-redline',
      slug: `${activeAtelierSpec.id}-stage-${activeAtelierSession.stage}`,
    });
    setIsShareCardOpen(true);
  }, [
    activeAtelierSession,
    activeAtelierSpec,
    padFlipHorizontal,
    showToast,
    viewport.height,
    viewport.width,
  ]);

  const handleAtelierNextStageOrFinish = useCallback(async () => {
    if (!activeAtelierSession || !activeAtelierSpec) return;
    await saveCurrentAtelierStageToIdb();
    const { recordAtelierStageComplete } = await import('@/utils/atelierProgress');
    setAtelierProgress((prev) =>
      recordAtelierStageComplete(
        prev,
        activeAtelierSpec.id,
        activeAtelierSession.stage
      )
    );
    if (activeAtelierSession.stage < 7) {
      const nextStage = (activeAtelierSession.stage + 1) as AtelierStageNumber;
      await handleAtelierSelectStage(nextStage);
    } else {
      setCodexSubTab('atelier');
      exitSandboxAndRestore(
        `Session ${String(activeAtelierSpec.number).padStart(2, '0')} complete!`,
        'codex'
      );
    }
  }, [
    activeAtelierSession,
    activeAtelierSpec,
    exitSandboxAndRestore,
    handleAtelierSelectStage,
    saveCurrentAtelierStageToIdb,
  ]);

  const handleNextTutorialDrill = useCallback(() => {
    if (!activeTutorialDrillId) return;
    const nextDrill = getNextTutorialDrill(activeTutorialDrillId);
    if (nextDrill) {
      launchTutorialDrill(nextDrill.id);
    } else {
      exitSandboxAndRestore('Studio tour complete');
    }
  }, [activeTutorialDrillId, launchTutorialDrill, exitSandboxAndRestore]);

  const applyGymSlideToStudio = useCallback(
    (slide: GymStepTransitionPayload) => {
      setVellumInteraction('draw');
      setVellumXRayActive(false);
      const preset = getPosePreset(slide.poseId);
      const shouldRemount =
        slide.randomizeCamera ||
        mannequins.length !== 1 ||
        mannequins[0]?.modelId !== slide.modelId ||
        mannequins[0]?.activePosePresetId !== slide.poseId;

      if (shouldRemount) {
        const fig: MannequinRecord = {
          ...createInitialMannequin(slide.modelId),
          activePosePresetId: preset ? preset.id : slide.poseId,
          groundSnapEnabled: preset ? preset.groundSnap : true,
          elevationY: preset && !preset.groundSnap ? preset.elevationY : 0,
        };
        bridgesRef.current.clear();
        poseByIdRef.current.clear();
        setMannequins([fig]);
        setActiveMannequinId('figure-1');
        setHistoryById({});
        setStudioProps([]);
        setSelectedPropId(null);
        setSceneLoadId((prev) => prev + 1);
      }

      setControlMode('fk');
      setMoveBodyEnabled(false);
      setGroundEnabled(true);
      setGravityEnabled(false);
      setActivePreset('1-point');
      setLensCurvature(0);
      setShowPerspectiveGuides(false);
      setShowHeadRuler(false);
      setCompositionCrop('off');
      setCompositionGrid('off');

      if (slide.studyStyle === 'notan') {
        setKeyLight(
          clampStudioLighting({
            ...DEFAULT_STUDIO_LIGHTING,
            ...LIGHTING_PRESETS.chiaroscuro,
            presetId: 'chiaroscuro',
            notanEnabled: true,
            notanSplit: 0.5,
          })
        );
        setDrawing({ ...DEFAULT_STUDIO_DRAWING });
      } else if (slide.studyStyle === 'loomis') {
        setKeyLight(
          clampStudioLighting({
            ...DEFAULT_STUDIO_LIGHTING,
            ...LIGHTING_PRESETS.rembrandt,
            presetId: 'rembrandt',
            notanEnabled: false,
          })
        );
        setDrawing(
          clampStudioDrawing({
            ...DEFAULT_STUDIO_DRAWING,
            drawingStyle: 'blue-pencil',
            constructiveMode: 'overlay',
            showLineOfAction: true,
            showPlumbLine: true,
          })
        );
      } else if (slide.studyStyle === 'comic-ink') {
        setKeyLight(
          clampStudioLighting({
            ...DEFAULT_STUDIO_LIGHTING,
            ...LIGHTING_PRESETS.rim,
            presetId: 'rim',
            notanEnabled: false,
          })
        );
        setDrawing(
          clampStudioDrawing({
            ...DEFAULT_STUDIO_DRAWING,
            drawingStyle: 'comic-ink',
            constructiveMode: 'off',
          })
        );
      } else {
        setKeyLight(
          clampStudioLighting({
            ...DEFAULT_STUDIO_LIGHTING,
            ...LIGHTING_PRESETS.rembrandt,
            presetId: 'rembrandt',
            notanEnabled: false,
          })
        );
        setDrawing({ ...DEFAULT_STUDIO_DRAWING });
      }

      if (slide.randomizeCamera) {
        const azRad = (slide.azimuthDeg * Math.PI) / 180;
        const elRad = (slide.elevationDeg * Math.PI) / 180;
        const r = 5.4;
        const view: CameraViewState = {
          position: [
            Number((r * Math.cos(elRad) * Math.sin(azRad)).toFixed(2)),
            Number((1.0 + r * Math.sin(elRad)).toFixed(2)),
            Number((r * Math.cos(elRad) * Math.cos(azRad)).toFixed(2)),
          ],
          target: [0, 1.0, 0],
        };
        ignoreCameraRestUntilRef.current = Date.now() + 300;
        if (cameraBridgeRef.current) {
          cameraBridgeRef.current.setView(view, false);
        } else {
          pendingCameraRestoreRef.current = view;
        }
      }
    },
    [mannequins]
  );

  const handleStartGymSession = useCallback(
    (config: GymSessionConfig) => {
      const first = config.slides[0];
      if (!first) return;
      enterSandboxIfNeeded();
      setActiveTutorialDrillId(null);
      setActiveRightRailTab(null);
      setIsJointsPopoverOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsPoseLibraryOpen(false);
      setIsPhotoToPoseOpen(false);
      setIsSidebarOpen(false);
      setToast(null);
      handleCloseContextualPopover();

      if (config.sketchMode === 'pad') {
        setPadLayoutOverride(viewport.isMobile ? 'vellum' : 'split');
        setSplitRatio(0.5);
        setLeftHandedFlip(false);
        setPadFlipHorizontal(false);
        setVellumOpacity(0.35);
        setVellumInteraction('draw');
        setVellumXRayActive(false);
        padBridgeRef.current?.clearPad(true);
        padBridgeRef.current?.setTool('pencil');
        padBridgeRef.current?.setActiveLayer('construction');
        padBridgeRef.current?.setXRayCheck({ active: false });
        padBridgeRef.current?.setLandmarkPinMode(false, null);
        setWorkspaceTier('pad');
      } else {
        setWorkspaceTier('studio');
      }

      setActiveGymSession(config);
      applyGymSlideToStudio({
        poseId: first.pose.id,
        modelId: first.modelId,
        studyStyle: config.studyStyle,
        randomizeCamera: config.randomizeCamera,
        azimuthDeg: first.azimuthDeg,
        elevationDeg: first.elevationDeg,
      });
    },
    [
      applyGymSlideToStudio,
      enterSandboxIfNeeded,
      handleCloseContextualPopover,
      viewport.isMobile,
    ]
  );

  const handleRestartGymSession = useCallback(() => {
    setCodexSubTab('gym');
    exitSandboxAndRestore(undefined, 'codex');
  }, [exitSandboxAndRestore]);

  const handleExitGestureGym = useCallback(() => {
    setCodexSubTab('gym');
    exitSandboxAndRestore('Returned to Codex · Gesture Gym', 'codex');
  }, [exitSandboxAndRestore]);

  const handleSharePoseLink = useCallback(async () => {
    const snap =
      bridgesRef.current.get(activeMannequin.id)?.captureSnapshot() ??
      poseByIdRef.current.get(activeMannequin.id) ??
      activeMannequin.initialSnapshot ??
      buildPoseSnapshotFromCanonicalAngles({});
    const camera: CameraViewState = cameraBridgeRef.current?.getView() ?? {
      position: [...CAMERA_PRESETS[activePreset].position],
      target: [...CAMERA_PRESETS[activePreset].target],
    };

    const token = encodeSharedPoseParams({
      modelId: activeMannequin.modelId,
      finish: activeMannequin.finish,
      proportions: activeMannequin.proportions,
      zAnatomyLayers: activeMannequin.zAnatomyLayers,
      zAnatomy6Layers: activeMannequin.zAnatomy6Layers,
      posePresetId: activeMannequin.activePosePresetId,
      poseSnapshot: snap,
      camera,
      perspective: activePreset,
      lensCurvature,
      keyLight,
      drawing,
    });
    const shareUrl = `${window.location.origin}/?p=${token}`;
    markTutorialSignal('shareLinkUsed');

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable 3D pose link copied', 'success');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Shareable 3D pose link copied', 'success');
      } catch {
        showToast('Could not copy 3D link automatically', 'error');
      }
    }
  }, [
    activeMannequin,
    activePreset,
    lensCurvature,
    keyLight,
    drawing,
    markTutorialSignal,
    showToast,
  ]);

  const projectCodexBoneToPane = useCallback(
    (
      boneName: string,
      offset?: [number, number, number]
    ): ProjectedBonePoint | null => {
      const bridge =
        bridgesRef.current.get('figure-1') ??
        bridgesRef.current.get(activeMannequin.id);
      const canvasEl = document.querySelector(
        '[data-testid="studio-3d-pane"] canvas'
      ) as HTMLCanvasElement | null;
      if (!bridge || !canvasEl) return null;

      const rawWorld = bridge.getBoneWorldPosition(boneName);
      if (!rawWorld) return null;
      const worldPos: [number, number, number] = offset
        ? [
            rawWorld[0] + offset[0],
            rawWorld[1] + offset[1],
            rawWorld[2] + offset[2],
          ]
        : rawWorld;

      const [proj] = bridge.projectWorldPoints(
        [{ id: boneName, worldPos }],
        false
      );
      if (!proj) return null;

      const rect = canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const x = proj.screenX * rect.width;
      const y = proj.screenY * rect.height;
      const inBounds =
        proj.visible &&
        x >= 8 &&
        x <= rect.width - 8 &&
        y >= 8 &&
        y <= rect.height - 8;

      return { x, y, visible: proj.visible, inBounds };
    },
    [activeMannequin.id]
  );

  const projectBoneToViewport = useCallback(
    (boneName: string): BoneViewportProjection | null => {
      const bridge = bridgesRef.current.get(activeMannequin.id);
      const canvasEl = document.querySelector(
        '[data-testid="studio-3d-pane"] canvas'
      ) as HTMLCanvasElement | null;
      if (!bridge || !canvasEl) return null;

      const worldPos = bridge.getBoneWorldPosition(boneName);
      if (!worldPos) return null;

      const flip = workspaceTier === 'pad' && padFlipHorizontal;
      const [proj] = bridge.projectWorldPoints(
        [{ id: boneName, worldPos }],
        flip
      );
      if (!proj) return null;

      const rect = canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const x = rect.left + proj.screenX * rect.width;
      const y = rect.top + proj.screenY * rect.height;
      const inBounds =
        proj.visible &&
        x >= rect.left + 8 &&
        x <= rect.right - 8 &&
        y >= rect.top + 8 &&
        y <= rect.bottom - 8;

      return { x, y, visible: proj.visible, inBounds };
    },
    [activeMannequin.id, padFlipHorizontal, workspaceTier]
  );

  const handleCenterTutorialBoneView = useCallback(
    (boneName: string) => {
      const bridge = bridgesRef.current.get(activeMannequin.id);
      if (!bridge || !cameraBridgeRef.current) return;
      const worldPos = bridge.getBoneWorldPosition(boneName);
      if (!worldPos) return;
      cameraBridgeRef.current.setView(
        {
          position: [worldPos[0] + 0.14, worldPos[1] + 0.14, worldPos[2] + 2.65],
          target: [worldPos[0], worldPos[1], worldPos[2]],
        },
        true
      );
    },
    [activeMannequin.id]
  );

  const handleEscape = useCallback(() => {
    if (
      isPhotoToPoseOpen ||
      isPoseLibraryOpen ||
      isSnapshotOpen ||
      isStudioHelpOpen ||
      isJointsPopoverOpen ||
      activeRightRailTab !== null
    ) {
      setIsPhotoToPoseOpen(false);
      setPhotoToPoseInitialFile(null);
      setIsPoseLibraryOpen(false);
      setIsSnapshotOpen(false);
      setIsStudioHelpOpen(false);
      setIsJointsPopoverOpen(false);
      setActiveRightRailTab(null);
      return;
    }
    if (
      contextualAnchor ||
      selectedBoneName ||
      selectedIKHandle ||
      selectedPropId ||
      moveBodyEnabled
    ) {
      handleCloseContextualPopover();
      return;
    }
    if (isHudMinimized && activeGymSession === null) {
      setIsHudMinimized(false);
    }
  }, [
    isPhotoToPoseOpen,
    isPoseLibraryOpen,
    isSnapshotOpen,
    isStudioHelpOpen,
    isJointsPopoverOpen,
    activeRightRailTab,
    contextualAnchor,
    selectedBoneName,
    selectedIKHandle,
    selectedPropId,
    moveBodyEnabled,
    isHudMinimized,
    activeGymSession,
    handleCloseContextualPopover,
  ]);

  const handleCanvasBackgroundTap = useCallback(() => {
    if (
      activeGymSession !== null ||
      workspaceTier === 'pad' ||
      activeTutorialDrillId !== null
    ) {
      return;
    }
    if (isHudMinimized) {
      setIsHudMinimized(false);
      return;
    }
    setIsPhotoToPoseOpen(false);
    setPhotoToPoseInitialFile(null);
    setIsPoseLibraryOpen(false);
    setIsSnapshotOpen(false);
    setIsStudioHelpOpen(false);
    setIsJointsPopoverOpen(false);
    setActiveRightRailTab(null);
    if (viewport.isMobile || viewport.isCompactLandscape) {
      setIsSidebarOpen(false);
    }
    handleCloseContextualPopover();
    setIsHudMinimized(true);
  }, [
    activeGymSession,
    workspaceTier,
    activeTutorialDrillId,
    isHudMinimized,
    viewport.isMobile,
    viewport.isCompactLandscape,
    handleCloseContextualPopover,
  ]);

  const handleInstallApp = useCallback(async () => {
    const outcome = await pwa.promptInstall();
    if (outcome === 'accepted') {
      showToast('Mortal Mesh installed for offline use', 'success');
    }
  }, [pwa, showToast]);

  const effectivePadLayout: PadLayoutMode = useMemo(() => {
    if (viewport.isMobile) {
      return padLayoutOverride === 'stacked' ? 'stacked' : 'vellum';
    }
    return padLayoutOverride === 'vellum' ? 'vellum' : 'split';
  }, [viewport.isMobile, padLayoutOverride]);

  const handlePadBridgeReady = useCallback((bridge: PadBridge | null) => {
    const wasReady = padBridgeRef.current !== null;
    padBridgeRef.current = bridge;
    if (bridge) {
      if (!isSandboxModeRef.current && pendingSandboxPadRestoreRef.current) {
        const doc = pendingSandboxPadRestoreRef.current;
        pendingSandboxPadRestoreRef.current = null;
        bridge.restoreDocument(doc);
      }
      if (!wasReady) {
        setPadBridgeReadyVersion((prev) => prev + 1);
      }
    }
  }, []);

  const handleSelectWorkspaceTier = useCallback(
    (nextTier: WorkspaceTier) => {
      if (isSandboxModeRef.current && activeTutorialDrillIdRef.current === null) {
        exitSandboxAndRestore(undefined, nextTier);
        return;
      }

      if (activeTutorialDrillIdRef.current !== null) {
        setIsPoseLibraryOpen(false);
        setIsPhotoToPoseOpen(false);
        setIsSnapshotOpen(false);
        setIsStudioHelpOpen(false);
        setIsJointsPopoverOpen(false);
        setActiveRightRailTab(null);
        setIsHudMinimized(false);
        setIsSidebarOpen(false);
        handleCloseContextualPopover();
        if (nextTier === 'pad') {
          const nextPadLayout: PadLayoutMode = viewport.isMobile ? 'vellum' : 'split';
          setPadLayoutOverride(nextPadLayout);
          setSplitRatio(0.5);
          setLeftHandedFlip(false);
          setPadFlipHorizontal(false);
          setVellumOpacity(0.35);
          setVellumInteraction('draw');
          setVellumXRayActive(false);
          const padBridge = padBridgeRef.current;
          if (padBridge) {
            padBridge.clearPad(true);
            padBridge.resetZoom();
            padBridge.setTool('pencil');
            padBridge.setActiveLayer('construction');
            padBridge.setXRayCheck({ active: false });
            padBridge.setLandmarkPinMode(false, null);
          }
          setWorkspaceTier('pad');
        } else if (nextTier === 'codex') {
          setPadLayoutOverride(null);
          setCodexSubTab('chapters');
          setWorkspaceTier('codex');
        } else {
          setPadLayoutOverride(null);
          setWorkspaceTier('studio');
        }
        return;
      }

      if (nextTier === 'pad') {
        setIsPoseLibraryOpen(false);
        setIsPhotoToPoseOpen(false);
        setIsSnapshotOpen(false);
        setIsStudioHelpOpen(false);
        setIsJointsPopoverOpen(false);
        setActiveRightRailTab(null);
        setIsHudMinimized(false);
        setIsSidebarOpen(false);
        handleCloseContextualPopover();
        setWorkspaceTier('pad');
        return;
      }

      if (vellumXRayActive && vellumXRayBackupRef.current) {
        const bk = vellumXRayBackupRef.current;
        vellumXRayBackupRef.current = null;
        setVellumXRayActive(false);
        setDrawing(bk.drawing);
        skipNextAutosaveRef.current = true;
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === bk.mannequinId
              ? {
                  ...m,
                  modelId: bk.modelId,
                  ...(bk.zAnatomy6Layers
                    ? {
                        zAnatomy6Layers: cloneZAnatomy6Layers(
                          bk.zAnatomy6Layers
                        ),
                      }
                    : {}),
                  initialSnapshot: bk.snapshot ?? m.initialSnapshot,
                  preserveExactRootPosition: true,
                }
              : m
          )
        );
      }

      if (nextTier === 'codex') {
        setIsPoseLibraryOpen(false);
        setIsPhotoToPoseOpen(false);
        setIsSnapshotOpen(false);
        setIsStudioHelpOpen(false);
        setIsJointsPopoverOpen(false);
        setActiveRightRailTab(null);
        handleCloseContextualPopover();
      }

      setWorkspaceTier(nextTier);
      if (nextTier === 'studio' && !shouldAutoCollapseSidebar) {
        setIsSidebarOpen(true);
      }
    },
    [
      exitSandboxAndRestore,
      handleCloseContextualPopover,
      vellumXRayActive,
      shouldAutoCollapseSidebar,
      viewport.isMobile,
    ]
  );

  const handlePadZoomStateChange = useCallback(
    (z: number) => {
      if (Math.abs(z - 1) > 0.03) {
        markTutorialSignal('padZoomUsed');
      }
    },
    [markTutorialSignal]
  );

  const handlePadLassoApplied = useCallback(() => {
    markTutorialSignal('padLassoUsed');
  }, [markTutorialSignal]);

  const handlePadXRayTriggered = useCallback(() => {
    markTutorialSignal('padXRayUsed');
  }, [markTutorialSignal]);

  const handlePadExportCompleted = useCallback(() => {
    markTutorialSignal('exportOrSnapshotUsed');
  }, [markTutorialSignal]);

  const applyPadXRayEcorcheGhost = useCallback((active: boolean) => {
    if (active) {
      if (savedPadXRayLayersRef.current) return;
      const fig =
        mannequinsRef.current.find((m) => m.id === activeMannequinId) ??
        mannequinsRef.current[0];
      if (!fig || fig.modelId !== 'z-anatomy') return;
      const prevLayers = clampZAnatomy6Layers(
        fig.zAnatomy6Layers,
        fig.zAnatomyLayers
      );
      savedPadXRayLayersRef.current = {
        mannequinId: fig.id,
        layers: cloneZAnatomy6Layers(prevLayers),
      };
      skipNextAutosaveRef.current = true;
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === fig.id
            ? {
                ...m,
                zAnatomy6Layers: buildPadXRayGhostLayers(prevLayers.colorMode),
              }
            : m
        )
      );
      return;
    }

    const saved = savedPadXRayLayersRef.current;
    if (!saved) return;
    savedPadXRayLayersRef.current = null;
    skipNextAutosaveRef.current = true;
    setMannequins((prev) =>
      prev.map((m) =>
        m.id === saved.mannequinId
          ? {
              ...m,
              zAnatomy6Layers: cloneZAnatomy6Layers(saved.layers),
            }
          : m
      )
    );
  }, [activeMannequinId]);

  const captureXRaySnapshot = useCallback(
    async (source: PadXRaySource): Promise<string | null> => {
      const bridge = snapshotBridgeRef.current;
      if (!bridge) return null;

      if (source === 'surface') {
        return bridge.captureDataUrl({ transparent: true, scale: 1 })?.dataUrl ?? null;
      }

      const targetFig = activeMannequin;
      const waitFrames = () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );

      if (source === 'notan') {
        const prevLight = keyLight;
        skipNextAutosaveRef.current = true;
        setKeyLight(
          clampStudioLighting({
            ...prevLight,
            notanEnabled: true,
            notanSplit: 0.5,
          })
        );
        await waitFrames();
        const res = bridge.captureDataUrl({ transparent: true, scale: 1 });
        skipNextAutosaveRef.current = true;
        setKeyLight(prevLight);
        return res?.dataUrl ?? null;
      }

      if (source === 'loomis') {
        const prevDrawing = drawing;
        skipNextAutosaveRef.current = true;
        setDrawing(
          clampStudioDrawing({
            ...DEFAULT_STUDIO_DRAWING,
            constructiveMode: 'overlay',
            drawingStyle: 'blue-pencil',
            showLineOfAction: true,
            showPlumbLine: true,
            showCrossContours: true,
          })
        );
        await waitFrames();
        const res = bridge.captureDataUrl({ transparent: true, scale: 1 });
        skipNextAutosaveRef.current = true;
        setDrawing(prevDrawing);
        return res?.dataUrl ?? null;
      }

      if (source === 'ecorche') {
        if (targetFig.modelId === 'z-anatomy') {
          applyPadXRayEcorcheGhost(true);
          await waitFrames();
          await waitFrames();
          const res = snapshotBridgeRef.current?.captureDataUrl({
            transparent: true,
            scale: 1,
          });
          return res?.dataUrl ?? null;
        }

        const prevModelId = targetFig.modelId;
        const prevZ6Layers = targetFig.zAnatomy6Layers;
        const prevPlanarHead = targetFig.planarHeadEnabled;
        const snap = bridgesRef.current.get(targetFig.id)?.captureSnapshot() ?? null;
        const clonedSnap = snap ? clonePoseSnapshot(snap) : undefined;
        skipNextAutosaveRef.current = true;
        bridgesRef.current.delete(targetFig.id);
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === targetFig.id
              ? {
                  ...m,
                  modelId: 'z-anatomy',
                  planarHeadEnabled: false,
                  zAnatomy6Layers: buildPadXRayGhostLayers('functional'),
                  initialSnapshot: clonedSnap,
                  preserveExactRootPosition: true,
                }
              : m
          )
        );
        const start = Date.now();
        while (
          !bridgesRef.current.has(targetFig.id) &&
          Date.now() - start < 4000
        ) {
          await new Promise((r) => setTimeout(r, 60));
        }
        await waitFrames();
        await waitFrames();
        const res = snapshotBridgeRef.current?.captureDataUrl({
          transparent: true,
          scale: 1,
        });

        const restoredSnap =
          bridgesRef.current.get(targetFig.id)?.captureSnapshot() ?? clonedSnap;
        skipNextAutosaveRef.current = true;
        bridgesRef.current.delete(targetFig.id);
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === targetFig.id
              ? {
                  ...m,
                  modelId: prevModelId,
                  planarHeadEnabled: prevPlanarHead,
                  zAnatomy6Layers: prevZ6Layers,
                  initialSnapshot: restoredSnap
                    ? clonePoseSnapshot(restoredSnap)
                    : undefined,
                  preserveExactRootPosition: true,
                }
              : m
          )
        );
        return res?.dataUrl ?? null;
      }

      // source === 'skeleton'
      const prevModelId = targetFig.modelId;
      if (prevModelId === 'z-anatomy') {
        applyPadXRayEcorcheGhost(true);
        await waitFrames();
        await waitFrames();
        return (
          snapshotBridgeRef.current?.captureDataUrl({
            transparent: true,
            scale: 1,
          })?.dataUrl ?? null
        );
      }

      const prevDrawing = drawing;
      const snap = bridgesRef.current.get(targetFig.id)?.captureSnapshot() ?? null;
      const clonedSnap = snap ? clonePoseSnapshot(snap) : undefined;
      if (prevModelId === 'skeleton') {
        return bridge.captureDataUrl({ transparent: true, scale: 1 })?.dataUrl ?? null;
      }

      skipNextAutosaveRef.current = true;
      bridgesRef.current.delete(targetFig.id);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === targetFig.id
            ? {
                ...m,
                modelId: 'skeleton',
                initialSnapshot: clonedSnap,
                preserveExactRootPosition: true,
              }
            : m
        )
      );

      const start = Date.now();
      while (
        !bridgesRef.current.has(targetFig.id) &&
        Date.now() - start < 4000
      ) {
        await new Promise((r) => setTimeout(r, 60));
      }
      await waitFrames();
      const res = snapshotBridgeRef.current?.captureDataUrl({
        transparent: true,
        scale: 1,
      });

      const restoredSnap = bridgesRef.current.get(targetFig.id)?.captureSnapshot() ?? clonedSnap;
      skipNextAutosaveRef.current = true;
      bridgesRef.current.delete(targetFig.id);
      setMannequins((prev) =>
        prev.map((m) =>
          m.id === targetFig.id
            ? {
                ...m,
                modelId: prevModelId,
                initialSnapshot: restoredSnap ? clonePoseSnapshot(restoredSnap) : undefined,
                preserveExactRootPosition: true,
              }
            : m
        )
      );
      setDrawing(prevDrawing);
      return res?.dataUrl ?? null;
    },
    [activeMannequin, applyPadXRayEcorcheGhost, keyLight, drawing]
  );

  const toggleVellumXRayFlash = useCallback(
    (active: boolean) => {
      if (active) {
        if (vellumXRayBackupRef.current) return;
        const fig = activeMannequin;
        const snap = bridgesRef.current.get(fig.id)?.captureSnapshot() ?? null;
        const currentZ6 =
          fig.modelId === 'z-anatomy'
            ? cloneZAnatomy6Layers(
                clampZAnatomy6Layers(fig.zAnatomy6Layers, fig.zAnatomyLayers)
              )
            : undefined;
        vellumXRayBackupRef.current = {
          mannequinId: fig.id,
          modelId: fig.modelId,
          drawing,
          snapshot: snap ? clonePoseSnapshot(snap) : null,
          zAnatomy6Layers: currentZ6,
        };
        setVellumXRayActive(true);
        setDrawing(
          clampStudioDrawing({
            ...DEFAULT_STUDIO_DRAWING,
            constructiveMode: 'overlay',
            showLineOfAction: true,
            showPlumbLine: true,
          })
        );
        if (fig.modelId === 'z-anatomy' && currentZ6) {
          skipNextAutosaveRef.current = true;
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === fig.id
                ? {
                    ...m,
                    zAnatomy6Layers: buildPadXRayGhostLayers(currentZ6.colorMode),
                  }
                : m
            )
          );
        } else if (fig.modelId !== 'skeleton') {
          skipNextAutosaveRef.current = true;
          bridgesRef.current.delete(fig.id);
          setMannequins((prev) =>
            prev.map((m) =>
              m.id === fig.id
                ? {
                    ...m,
                    modelId: 'skeleton',
                    initialSnapshot: snap ? clonePoseSnapshot(snap) : undefined,
                    preserveExactRootPosition: true,
                  }
                : m
            )
          );
        }
        return;
      }

      const bk = vellumXRayBackupRef.current;
      vellumXRayBackupRef.current = null;
      setVellumXRayActive(false);
      if (!bk) return;
      setDrawing(bk.drawing);
      if (bk.modelId === 'z-anatomy' && bk.zAnatomy6Layers) {
        skipNextAutosaveRef.current = true;
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === bk.mannequinId
              ? {
                  ...m,
                  zAnatomy6Layers: cloneZAnatomy6Layers(bk.zAnatomy6Layers!),
                }
              : m
          )
        );
      } else if (bk.modelId !== 'skeleton') {
        const snap = bridgesRef.current.get(bk.mannequinId)?.captureSnapshot() ?? bk.snapshot;
        skipNextAutosaveRef.current = true;
        bridgesRef.current.delete(bk.mannequinId);
        setMannequins((prev) =>
          prev.map((m) =>
            m.id === bk.mannequinId
              ? {
                  ...m,
                  modelId: bk.modelId,
                  initialSnapshot: snap ? clonePoseSnapshot(snap) : undefined,
                  preserveExactRootPosition: true,
                }
              : m
          )
        );
      }
    },
    [activeMannequin, drawing]
  );

  useStudioShortcuts({
    onUndo: () => {
      if (showPadWorkspace) {
        padBridgeRef.current?.undo();
      } else {
        handleUndo();
      }
    },
    onRedo: () => {
      if (showPadWorkspace) {
        padBridgeRef.current?.redo();
      } else {
        handleRedo();
      }
    },
    onRotateMode: () => {
      if (!activeLocked && !showPadWorkspace) {
        setControlMode('fk');
        handleSetMoveBody(false);
      }
    },
    onToggleControlMode: () => {
      if (!showPadWorkspace) {
        handleChangeControlMode(controlMode === 'fk' ? 'ik' : 'fk');
      }
    },
    onToggleMoveBody: () => {
      if (!activeLocked && !showPadWorkspace) {
        handleSetMoveBody(!moveBodyEnabled);
      }
    },
    onToggleJointsVisibility: () => {
      if (showPadWorkspace) {
        setPadFlipHorizontal((prev) => !prev);
      } else {
        setJointsDisplay((prev) => (prev === 'hidden' ? 'core' : 'hidden'));
      }
    },
    onResetCameraHome: () => handleSelectCameraPreset('1-point'),
    onEscape: () => {
      if (workspaceTier === 'codex') {
        handleSelectWorkspaceTier('studio');
        return;
      }
      handleEscape();
    },
    onToggleShortcuts: () => handleOpenStudioHelp('shortcuts'),
  });

  const activeTheme = STUDIO_THEMES[studioTheme];
  const inPadTier = workspaceTier === 'pad';
  const activeTutorialDrill = activeTutorialDrillId
    ? getTutorialDrill(activeTutorialDrillId)
    : null;
  const isGestureGymActive = activeGymSession !== null;
  const isGymPadActive =
    activeGymSession !== null && activeGymSession.sketchMode === 'pad';
  const isCodexLabActive = activeCodexSession !== null;
  const isCodexLearnActive =
    isCodexLabActive && activeCodexSession.mode === 'learn';
  const isCodexBeat5DrawActive =
    isCodexLearnActive && activeCodexSession.lessonStep === 'palpation';
  const isCodexPracticeActive =
    isCodexLabActive && activeCodexSession.mode === 'practice';
  const isCodexPadActive =
    (isCodexPracticeActive &&
      (!viewport.isMobile || activeCodexSession.pocketSurface === 'pad')) ||
    isCodexBeat5DrawActive;
  const isCodexStudioOnly =
    isCodexPracticeActive &&
    viewport.isMobile &&
    activeCodexSession.pocketSurface === 'studio';
  const isRouletteActive = activeRouletteSession !== null;
  const isRouletteDrawActive =
    isRouletteActive && activeRouletteSession.beat === 'draw';
  const isAtelierActive =
    activeAtelierSession !== null && activeAtelierSpec !== null;
  const isAtelierPadActive =
    isAtelierActive &&
    (activeAtelierSession.mode === 'trace' ||
      activeAtelierSession.mode === 'spread');
  const showPadWorkspace =
    inPadTier ||
    isGymPadActive ||
    isCodexPadActive ||
    isRouletteDrawActive ||
    isAtelierPadActive;
  const inPadVellum = showPadWorkspace && effectivePadLayout === 'vellum';
  const containStudioInPane =
    showPadWorkspace ||
    isCodexStudioOnly ||
    isCodexLearnActive ||
    isRouletteActive ||
    isAtelierActive;
  const padHeaderHeightPx = viewport.isMobile ? 76 : 44;
  const gymHudHeightPx = viewport.isMobile ? 96 : 58;
  const rouletteHudHeightPx = 36;
  const atelierHudHeightPx =
    isAtelierActive && viewport.isMobile && isAtelierPadActive ? 76 : 40;
  const activePadTopOffsetPx = isAtelierActive
    ? atelierHudHeightPx
    : isRouletteActive
      ? rouletteHudHeightPx
      : isGymPadActive
        ? gymHudHeightPx
        : isCodexPracticeActive && isCodexPadActive
          ? padHeaderHeightPx + codexBarHeightPx
          : isCodexLearnActive || isCodexStudioOnly
            ? codexBarHeightPx
            : showPadWorkspace
              ? padHeaderHeightPx
              : 0;
  const studioModeBarOffsetPx = 0;
  const vellumRightToolstripInsetPx = 0;
  const dockBottomOffsetPx = inPadVellum
    ? 64
    : containStudioInPane && (viewport.isMobile || viewport.isCompactLandscape)
      ? 6
      : undefined;
  const vellumOpticalSync = useMemo<VellumOpticalSync>(
    () => ({
      enabled: inPadVellum,
      ...vellumZoomSync,
    }),
    [inPadVellum, vellumZoomSync]
  );

  const activeZAnatomyPreset = useMemo(
    () =>
      activeMannequin.modelId === 'z-anatomy'
        ? detectMatchingZAnatomyPreset(
            clampZAnatomy6Layers(
              activeMannequin.zAnatomy6Layers,
              activeMannequin.zAnatomyLayers
            )
          )
        : null,
    [
      activeMannequin.modelId,
      activeMannequin.zAnatomy6Layers,
      activeMannequin.zAnatomyLayers,
    ]
  );

  const tutorialTelemetryBase = useMemo<
    Omit<TutorialTelemetry, 'padTelemetry' | 'domPresence'>
  >(
    () => ({
      ...tutorialSignals,
      controlMode,
      ikLockBody,
      selectedBoneName,
      selectedIKHandle,
      activeHandGestureId,
      activePreset,
      notanEnabled: keyLight.notanEnabled,
      drawingStyle: drawing.drawingStyle,
      constructiveMode: drawing.constructiveMode,
      showHeadRuler,
      isSidebarOpen,
      activeRightRailTab,
      activeModelId: activeMannequin.modelId,
      planarHeadEnabled: Boolean(activeMannequin.planarHeadEnabled),
      activeZAnatomyPreset,
      workspaceTier,
      codexSubTab,
    }),
    [
      tutorialSignals,
      controlMode,
      ikLockBody,
      selectedBoneName,
      selectedIKHandle,
      activeHandGestureId,
      activePreset,
      keyLight.notanEnabled,
      drawing.drawingStyle,
      drawing.constructiveMode,
      showHeadRuler,
      isSidebarOpen,
      activeRightRailTab,
      activeMannequin.modelId,
      activeMannequin.planarHeadEnabled,
      activeZAnatomyPreset,
      workspaceTier,
      codexSubTab,
    ]
  );

  useEffect(() => {
    if (prevInPadVellumRef.current && !inPadVellum) {
      padBridgeRef.current?.resetZoom();
    }
    prevInPadVellumRef.current = inPadVellum;
  }, [inPadVellum]);
  const vellumDrawLocked3D = inPadVellum && vellumInteraction === 'draw';
  const effectiveHudMinimized =
    isHudMinimized || isGestureGymActive || vellumDrawLocked3D;
  const studioPaneWidth =
    !isCodexLearnActive &&
    !isRouletteActive &&
    showPadWorkspace &&
    effectivePadLayout === 'split'
      ? Math.max(120, Math.round(viewport.width * splitRatio))
      : viewport.width;
  const studioPaneLeft =
    containStudioInPane &&
    !isCodexLearnActive &&
    !isRouletteActive &&
    showPadWorkspace &&
    effectivePadLayout === 'split' &&
    leftHandedFlip
      ? Math.max(0, viewport.width - studioPaneWidth)
      : 0;
  const studioPaneHeight =
    !isCodexLearnActive &&
    !isRouletteActive &&
    showPadWorkspace &&
    effectivePadLayout === 'stacked'
      ? Math.max(120, Math.round((viewport.height - activePadTopOffsetPx) * 0.42))
      : containStudioInPane
        ? Math.max(120, viewport.height - activePadTopOffsetPx)
        : viewport.height;

  // Recompute Three.js viewport camera cleanly on split/stacked/tutorial resize
  useEffect(() => {
    const id1 = requestAnimationFrame(() => {
      cameraBridgeRef.current?.invalidateView();
    });
    const id2 = setTimeout(() => {
      cameraBridgeRef.current?.invalidateView();
    }, 90);
    return () => {
      cancelAnimationFrame(id1);
      clearTimeout(id2);
    };
  }, [
    showPadWorkspace,
    containStudioInPane,
    activePadTopOffsetPx,
    effectivePadLayout,
    splitRatio,
    leftHandedFlip,
    isCodexLearnActive,
    isRouletteActive,
  ]);

  let studioPaneStyle: CSSProperties = { inset: 0 };
  if (containStudioInPane) {
    if (
      !isCodexLearnActive &&
      !isRouletteActive &&
      showPadWorkspace &&
      effectivePadLayout === 'split'
    ) {
      const pct = `${(splitRatio * 100).toFixed(3)}%`;
      studioPaneStyle = leftHandedFlip
        ? { top: activePadTopOffsetPx, bottom: 0, right: 0, width: pct }
        : { top: activePadTopOffsetPx, bottom: 0, left: 0, width: pct };
    } else if (
      !isCodexLearnActive &&
      !isRouletteActive &&
      showPadWorkspace &&
      effectivePadLayout === 'stacked'
    ) {
      studioPaneStyle = {
        top: activePadTopOffsetPx,
        left: 0,
        right: 0,
        height: `calc((100dvh - ${activePadTopOffsetPx}px) * 0.42)`,
      };
    } else {
      studioPaneStyle = {
        top: activePadTopOffsetPx,
        bottom: 0,
        left: 0,
        right: 0,
      };
    }
  }

  const codexRecomputeKey = activeCodexSession
    ? `${activeCodexSession.chapter.id}:${activeCodexSession.lessonStep}:${activeCodexSession.forensicMode ?? 'none'}:${codexSniperResult}:${codexPeelPct}:${Math.round(activeCodexSession.scrubberValue)}:${cameraRestSeq}:${poseCommitVersion}:${sceneLoadId}:${bridgeReadyVersion}:${codexOverlayTick}:${studioPaneWidth}x${studioPaneHeight}`
    : activeRouletteSession
      ? `rr:${activeRouletteSession.roundIndex}:${activeRouletteSession.beat}:${activeRouletteSession.isRevealed ? '1' : '0'}:${cameraRestSeq}:${poseCommitVersion}:${sceneLoadId}:${bridgeReadyVersion}:${codexOverlayTick}:${studioPaneWidth}x${studioPaneHeight}`
      : 'idle';
  const themeVars = {
    backgroundColor: activeTheme.bg,
    '--studio-track': activeTheme.rangeVars.track,
    '--studio-track-fill': activeTheme.rangeVars.trackFill,
    '--studio-thumb': activeTheme.rangeVars.thumb,
    '--studio-thumb-border': activeTheme.rangeVars.thumbBorder,
    '--studio-focus': activeTheme.rangeVars.focus,
    '--studio-scroll-thumb': activeTheme.rangeVars.scrollThumb,
    '--studio-scroll-thumb-hover': activeTheme.rangeVars.scrollThumbHover,
  } as CSSProperties;

  return (
    <main
      className="relative h-[100dvh] w-[100dvw] overflow-hidden overscroll-none transition-colors duration-200"
      style={themeVars}
      onPointerDown={() => {
        if (
          isSnapshotOpen ||
          isStudioHelpOpen ||
          isJointsPopoverOpen ||
          activeRightRailTab !== null
        ) {
          setIsSnapshotOpen(false);
          setIsStudioHelpOpen(false);
          setIsJointsPopoverOpen(false);
          setActiveRightRailTab(null);
        }
      }}
    >
      <StudioToast
        toast={toast}
        studioTheme={studioTheme}
        topOffsetPx={
          activePadTopOffsetPx > 0
            ? activePadTopOffsetPx + 8
            : activeTutorialDrill
              ? 92
              : undefined
        }
      />
      {!showPadWorkspace &&
        !isCodexLabActive &&
        !isRouletteActive &&
        !isAtelierActive && (
          <WorkspaceModeBar
          tier={workspaceTier}
          onSelectTier={handleSelectWorkspaceTier}
          studioTheme={studioTheme}
          isHudMinimized={effectiveHudMinimized}
          offsetLeftPx={studioModeBarOffsetPx}
        />
      )}
      {isHudMinimized &&
        !isGestureGymActive &&
        !showPadWorkspace &&
        !contextualAnchor && (
        <button
          type="button"
          data-testid="restore-hud-pill"
          aria-label="Show studio controls"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setIsHudMinimized(false)}
          style={{
            top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
            left: 'calc(env(safe-area-inset-left, 0px) + 12px)',
          }}
          className={`fixed z-20 inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[10.5px] font-medium opacity-55 hover:opacity-100 transition-opacity duration-150 select-none ${activeTheme.ui.panel}`}
        >
          <EyeIcon className="h-3.5 w-3.5 shrink-0" />
          <span>Controls</span>
        </button>
      )}
      <PoseLibraryModal
        isOpen={isPoseLibraryOpen}
        onClose={() => setIsPoseLibraryOpen(false)}
        studioTheme={studioTheme}
        activePosePresetId={activeMannequin.activePosePresetId}
        isLocked={activeLocked}
        onSelectPosePreset={(presetId) => {
          handleSelectPosePreset(presetId);
          if (!activeLocked) {
            setIsPoseLibraryOpen(false);
          }
        }}
      />
      <PhotoToPoseModal
        isOpen={isPhotoToPoseOpen}
        initialFile={photoToPoseInitialFile}
        onClose={() => {
          setIsPhotoToPoseOpen(false);
          setPhotoToPoseInitialFile(null);
        }}
        studioTheme={studioTheme}
        activeFigureName={activeMannequin.name}
        activeFigureModelLabel={MODEL_CATALOG[activeMannequin.modelId].label}
        activeFigureLocked={activeLocked}
        maxFigures={MAX_MANNEQUINS}
        aiCacheReady={pwa.aiCacheReady}
        onAiCacheReadyChange={(ready) => {
          if (ready) pwa.refreshAiCacheStatus();
        }}
        onApplySinglePerson={handleApplyPhotoPose}
        onStageAllPeople={handleStageAllPhotoPoses}
      />
      <ShortcutsModal
        isOpen={isStudioHelpOpen}
        activeTab={studioHelpTab}
        onChangeTab={setStudioHelpTab}
        onClose={() => setIsStudioHelpOpen(false)}
        studioTheme={studioTheme}
        completedDrillIds={completedTutorialIds}
        highlightedDrillId={highlightedDrillId}
        onStartDrill={launchTutorialDrill}
        onResetProgress={handleResetTutorialProgress}
        onOpenCodex={() => {
          setIsStudioHelpOpen(false);
          setCodexSubTab('chapters');
          handleSelectWorkspaceTier('codex');
        }}
      />
      {workspaceTier === 'codex' &&
        !activeGymSession &&
        !isCodexLabActive &&
        !isRouletteActive &&
        !isAtelierActive && (
          <CodexWorkspace
            studioTheme={studioTheme}
            isCompact={viewport.isMobile}
            topOffsetPx={viewport.isMobile ? 54 : 58}
            activeSubTab={codexSubTab}
            onSelectSubTab={setCodexSubTab}
            gymInitialInterval={gymInitialInterval}
            snapshotBridge={snapshotBridgeRef.current}
            studyRefreshToken={studyRefreshToken}
            entitlement={codexEntitlement}
            progress={codexProgress}
            atelierProgress={atelierProgress}
            languageMode={codexPrefs.languageMode}
            onChangeLanguageMode={handleChangeCodexLanguageMode}
            onLaunchAtelierSession={(session, stage, mode) =>
              void handleLaunchAtelierSession(session, stage, mode)
            }
            onLaunchChapter={(chapter, initialMode) =>
              launchCodexWorkspaceSession(chapter, null, undefined, initialMode)
            }
            onLaunchSheet={(sheet, pocketSurface) => {
              void import('@/data/livingMachine/chapters').then(({ getCodexChapter }) => {
                launchCodexWorkspaceSession(
                  getCodexChapter(sheet.linkedChapters[0]),
                  sheet,
                  pocketSurface
                );
              });
            }}
            onLaunchRoulette={handleLaunchRoulette}
            onOpenStudyCard={(study) => void handleOpenSavedStudyCard(study)}
            onStartGymSession={handleStartGymSession}
            onReopenStudyInPad={(doc) => {
              setWorkspaceTier('pad');
              if (padBridgeRef.current) {
                padBridgeRef.current.restoreDocument(doc);
              } else {
                pendingSandboxPadRestoreRef.current = doc;
              }
              showToast('Loaded study onto Pad canvas', 'success');
            }}
            onOpenUnlockModal={(targetTitle) => {
              setCodexUnlockModalTarget(targetTitle);
              setCodexUnlockModalOpen(true);
            }}
            onCloseToStudio={() => handleSelectWorkspaceTier('studio')}
            onToast={showToast}
          />
        )}
      {activeCodexSession && (
        <div
          data-testid="codex-live-telemetry"
          data-clavicle-l-x={codexLiveTelemetry.clavicleLX}
          data-camera-y={codexLiveTelemetry.cameraY}
          data-projected-pin-count={codexLiveTelemetry.pinCount}
          data-projected-pin-nans={codexLiveTelemetry.pinNaNCount}
        >
          <CodexOverlayBar
            studioTheme={studioTheme}
            chapter={activeCodexSession.chapter}
            activeSheet={activeCodexSession.sheet}
            topOffsetPx={
              isCodexPracticeActive && isCodexPadActive ? padHeaderHeightPx : 0
            }
            isCompact={viewport.isMobile || viewport.isCompactLandscape}
            isMobilePocket={viewport.isMobile}
            pocketSurface={activeCodexSession.pocketSurface}
            mode={activeCodexSession.mode}
            lessonStep={activeCodexSession.lessonStep}
            viewedLessonSteps={
              codexProgress.chapterProgressById?.[activeCodexSession.chapter.id]
                ?.lessonStepsViewed ?? [activeCodexSession.lessonStep]
            }
            languageMode={codexPrefs.languageMode}
            audioMuted={codexPrefs.audioMuted}
            unlocked={Boolean(codexEntitlement?.unlocked)}
            chapterProgressById={codexProgress.chapterProgressById}
            onBarHeightChange={setCodexBarHeightPx}
            onSelectLessonStep={handleSelectCodexLessonStep}
            onChangePocketSurface={(surface) =>
              setActiveCodexSession((prev) =>
                prev ? { ...prev, pocketSurface: surface } : null
              )
            }
            onChangeMode={handleSelectCodexMode}
            onChangeLanguageMode={handleChangeCodexLanguageMode}
            onToggleAudioMuted={handleToggleCodexAudioMuted}
            onSelectChapterId={handleSelectCodexChapterId}
            onOpenDeskDeck={() => setCodexDeskDrawerOpen(true)}
            onExitCodex={handleExitCodexToHub}
          />
          {isCodexLearnActive && codexReelSpec && (
            <CodexReelOverlay
              chapter={activeCodexSession.chapter}
              reel={codexReelSpec}
              activeLessonStep={activeCodexSession.lessonStep}
              forensicMode={activeCodexSession.forensicMode}
              peelPct={codexPeelPct}
              scrubberValue={activeCodexSession.scrubberValue}
              sniperResult={codexSniperResult}
              languageMode={codexPrefs.languageMode}
              audioMuted={codexPrefs.audioMuted}
              studioTheme={studioTheme}
              isCompact={viewport.isMobile}
              topOffsetPx={codexBarHeightPx}
              padHeaderHeightPx={padHeaderHeightPx}
              paneWidth={studioPaneWidth}
              paneHeight={studioPaneHeight}
              recomputeKey={codexRecomputeKey}
              hasNextChapter={activeCodexSession.chapter.number < 15}
              padBridge={padBridgeRef.current}
              projectBonePoint={projectCodexBoneToPane}
              onCenterCamera={() => {
                cameraBridgeRef.current?.setView(
                  activeCodexSession.chapter.regionalCamera,
                  true
                );
              }}
              onSelectLessonStep={handleSelectCodexLessonStep}
              onChangePeelPct={handleChangeCodexPeelPct}
              onChangeScrubberValue={handleChangeCodexScrubber}
              onApplyForensicMode={(nextMode) =>
                applyCodexRedlineMode(nextMode, codexReelSpec.redline)
              }
              onSniperHit={handleCodexSniperHit}
              onHighlight3D={handleHighlightCodexTarget}
              onAwardXp={handleAwardCodexXp}
              onToggleDrawXRay={() => toggleVellumXRayFlash(!vellumXRayActive)}
              onScoreDrawEye={async () => {
                if (padBridgeRef.current?.scoreEyeNow) {
                  return padBridgeRef.current.scoreEyeNow();
                }
                return padBridgeRef.current?.getLatestEyeScore() ?? null;
              }}
              onOpenShareCard={(score) =>
                void handleOpenCodexBeat5ShareCard(score)
              }
              onCompleteChapter={(score) =>
                void handleCompleteCodexReelChapter(score)
              }
            />
          )}
        </div>
      )}
      {activeRouletteSession && (
        <DailyRedlineRoulette
          session={activeRouletteSession}
          progress={codexProgress}
          studioTheme={studioTheme}
          audioMuted={codexPrefs.audioMuted}
          isCompact={viewport.isMobile}
          paneWidth={studioPaneWidth}
          paneHeight={studioPaneHeight}
          recomputeKey={codexRecomputeKey}
          padBridge={padBridgeRef.current}
          projectBonePoint={projectCodexBoneToPane}
          onCenterCamera={() => {
            const trap =
              activeRouletteSession.traps[activeRouletteSession.roundIndex];
            if (trap) {
              cameraBridgeRef.current?.setView(trap.cameraView, false);
            }
          }}
          onRevealRound={handleRouletteRevealRound}
          onEnterDrawBeat={handleRouletteEnterDrawBeat}
          onCompleteRound={(strokes) => void handleRouletteCompleteRound(strokes)}
          onSaveRoundStudy={(idx) => handleSaveRouletteRoundStudy(idx)}
          onExportStudyCard={handleOpenRouletteShareCard}
          onPlayBlitz={() => handleLaunchRoulette('blitz')}
          onExit={() =>
            exitSandboxAndRestore('Returned to Living Machine Codex', 'codex')
          }
        />
      )}
      {isAtelierActive &&
        activeAtelierSession &&
        activeAtelierSpec &&
        (activeAtelierSession.mode === 'watch' || showAtelierGuideInDraw) && (
          <HumanDraftsmanOverlay
            poseBridge={
              bridgesRef.current.get('figure-1') ??
              bridgesRef.current.get(activeMannequin.id) ??
              null
            }
            viewportLeft={studioPaneLeft}
            viewportTop={activePadTopOffsetPx}
            viewportWidth={studioPaneWidth}
            viewportHeight={studioPaneHeight}
            cameraRestSeq={cameraRestSeq}
            revisionKey={`${activeAtelierSpec.id}:${activeAtelierSession.stage}:${activeAtelierSession.paperTheme}:${activeAtelierSession.femaleComparison ? 1 : 0}:${activeAtelierSession.stage6SideBySide ? 1 : 0}:${activeAtelierSession.exaggerationStyle}:${sceneLoadId}:${bridgeReadyVersion}:${poseCommitVersion}:${codexOverlayTick}:${studioPaneWidth}x${studioPaneHeight}`}
            stage={activeAtelierSession.stage}
            focusLandmark={activeAtelierSpec.focusLandmark}
            paperTheme={activeAtelierSession.paperTheme}
            scrubberProgress={activeAtelierSession.scrubberProgress}
            ghostPrevStage={activeAtelierSession.ghostPrevStage}
            femaleComparison={activeAtelierSession.femaleComparison}
            exaggerationStyle={activeAtelierSession.exaggerationStyle}
            flipHorizontal={showPadWorkspace && padFlipHorizontal}
            coachCallout={
              activeAtelierSession.mode === 'watch'
                ? {
                    text: activeAtelierSpec.stagePrompts[
                      activeAtelierSession.stage
                    ].coachPrompt,
                    stageLabel: `STAGE 0${activeAtelierSession.stage}`,
                    focusAnchor:
                      activeAtelierSpec.stagePrompts[
                        activeAtelierSession.stage
                      ].focusAnchor,
                  }
                : null
            }
          />
        )}
      {isAtelierActive && activeAtelierSession && activeAtelierSpec && (
        <AtelierSessionPlayer
          session={activeAtelierSpec}
          state={activeAtelierSession}
          completedStages={
            atelierProgress.completedStages[activeAtelierSpec.id] ?? []
          }
          studioTheme={studioTheme}
          isCompact={viewport.isMobile}
          showGuideInDraw={showAtelierGuideInDraw}
          onSelectStage={(st) => void handleAtelierSelectStage(st)}
          onSelectMode={(m) => void handleAtelierSelectMode(m)}
          onSelectPaperTheme={(paper) => void handleAtelierSelectPaperTheme(paper)}
          onChangeScrubber={(val) =>
            setActiveAtelierSession((prev) =>
              prev ? { ...prev, scrubberProgress: val } : null
            )
          }
          onTogglePlayPen={() =>
            setActiveAtelierSession((prev) =>
              prev
                ? {
                    ...prev,
                    scrubberProgress:
                      !prev.isPlayingPen && prev.scrubberProgress >= 0.99
                        ? 0
                        : prev.scrubberProgress,
                    isPlayingPen: !prev.isPlayingPen,
                  }
                : null
            )
          }
          onCyclePenSpeed={() =>
            setActiveAtelierSession((prev) =>
              prev
                ? {
                    ...prev,
                    penSpeed:
                      prev.penSpeed === 1 ? 2 : prev.penSpeed === 2 ? 0.5 : 1,
                  }
                : null
            )
          }
          onToggleGhostPrev={() =>
            setActiveAtelierSession((prev) =>
              prev ? { ...prev, ghostPrevStage: !prev.ghostPrevStage } : null
            )
          }
          onToggleFemaleComparison={() => {
            if (!activeAtelierSession || !activeAtelierSpec) return;
            const nextFem = !activeAtelierSession.femaleComparison;
            setActiveAtelierSession((prev) =>
              prev ? { ...prev, femaleComparison: nextFem } : null
            );
            void stageAtelier3DReference(
              activeAtelierSpec,
              activeAtelierSession.stage,
              {
                femaleComparison: nextFem,
                stage6XRayBlend: activeAtelierSession.stage6XRayBlend,
                stage6SideBySide: activeAtelierSession.stage6SideBySide,
                exaggerationStyle: activeAtelierSession.exaggerationStyle,
              }
            );
          }}
          onChangeStage6Blend={handleAtelierStage6Blend}
          onToggleStage6SideBySide={() => void handleAtelierToggleSideBySide()}
          onSelectExaggerationStyle={(style) =>
            void handleAtelierExaggerationStyle(style)
          }
          onToggleGuideInDraw={() => setShowAtelierGuideInDraw((p) => !p)}
          onTriggerPadXRay={() => {
            if (activeAtelierSession.mode === 'trace') {
              toggleVellumXRayFlash(!vellumXRayActive);
            } else {
              padBridgeRef.current?.setXRayCheck({
                active: true,
                source: 'skeleton',
              });
            }
          }}
          onTriggerScoreEye={() => {
            void padBridgeRef.current?.scoreEyeNow?.();
          }}
          onSaveSheet={() => void handleAtelierSaveSheet()}
          onExportShareCard={() => void handleAtelierShareCard()}
          onFlipPages={() => {
            if (viewport.isMobile) {
              setPadLayoutOverride((prev) =>
                prev === 'vellum' ? 'stacked' : 'vellum'
              );
            } else {
              setLeftHandedFlip((p) => !p);
            }
          }}
          onNextStageOrFinish={() => void handleAtelierNextStageOrFinish()}
          onReturnToHub={() => {
            void saveCurrentAtelierStageToIdb().then(() => {
              setCodexSubTab('atelier');
              exitSandboxAndRestore(undefined, 'codex');
            });
          }}
          onExit={() => {
            void saveCurrentAtelierStageToIdb().then(() => {
              setCodexSubTab('atelier');
              exitSandboxAndRestore('Returned to Atelier Hub', 'codex');
            });
          }}
        />
      )}
      <ShareStudyCardModal
        isOpen={isShareCardOpen}
        payload={shareCardPayload}
        studioTheme={studioTheme}
        onClose={() => setIsShareCardOpen(false)}
        onToast={showToast}
      />
      <DeskDeckPanel
        studioTheme={studioTheme}
        unlocked={Boolean(codexEntitlement?.unlocked)}
        variant="drawer"
        isOpen={codexDeskDrawerOpen}
        languageMode={codexPrefs.languageMode}
        onChangeLanguageMode={handleChangeCodexLanguageMode}
        onClose={() => setCodexDeskDrawerOpen(false)}
        onOpenUnlock={(title) => {
          setCodexUnlockModalTarget(title);
          setCodexUnlockModalOpen(true);
        }}
        onJumpToChapter={(chapterId) => {
          setCodexDeskDrawerOpen(false);
          void import('@/data/livingMachine/chapters').then(({ getCodexChapter }) => {
            const ch = getCodexChapter(chapterId);
            if (!isChapterUnlocked(ch, codexEntitlement)) {
              setCodexUnlockModalTarget(`Ch. ${ch.number} · ${ch.title}`);
              setCodexUnlockModalOpen(true);
              return;
            }
            launchCodexWorkspaceSession(ch, null);
          });
        }}
      />
      <CodexUnlockModal
        isOpen={codexUnlockModalOpen}
        studioTheme={studioTheme}
        targetTitle={codexUnlockModalTarget}
        onClose={() => setCodexUnlockModalOpen(false)}
        onUnlocked={(entitlement) => {
          setCodexEntitlement(entitlement);
          showToast('The Living Machine Codex unlocked (Offline Ready)', 'success');
        }}
      />
      {activeTutorialDrill && (
        <TutorialCoachOverlay
          drill={activeTutorialDrill}
          studioTheme={studioTheme}
          completedDrillIds={completedTutorialIds}
          workspaceTier={workspaceTier}
          isCompact={viewport.isMobile}
          padHeaderHeightPx={padHeaderHeightPx}
          padBridge={padBridgeRef.current}
          telemetryBase={tutorialTelemetryBase}
          cameraRestSeq={cameraRestSeq}
          poseCommitVersion={poseCommitVersion}
          sceneLoadId={sceneLoadId}
          bridgeReadyVersion={bridgeReadyVersion}
          viewportWidth={viewport.width}
          viewportHeight={viewport.height}
          projectBoneToViewport={projectBoneToViewport}
          onCenterBoneView={handleCenterTutorialBoneView}
          onNextDrill={handleNextTutorialDrill}
          onExitTutorial={() =>
            exitSandboxAndRestore('Returned to your workspace')
          }
          onDrillCompleted={handleMarkTutorialDrillCompleted}
          onOpenTutorialMenu={() => {
            setStudioHelpTab('tutorial');
            setIsStudioHelpOpen(true);
          }}
        />
      )}
      {activeGymSession && (
        <GestureGymActiveHud
          session={activeGymSession}
          studioTheme={studioTheme}
          padBridge={padBridgeRef.current}
          isPadMode={isGymPadActive}
          isCompact={viewport.isMobile}
          onApplySlide={applyGymSlideToStudio}
          onEnterInspectPhase={() => setVellumInteraction('pose')}
          onTriggerXRayCheck={() => {
            padBridgeRef.current?.setXRayCheck({ active: true, source: 'skeleton' });
          }}
          onSaveStudy={(poseName, poseId) =>
            handleSaveCurrentStudy(`Gym: ${poseName}`, 'gym', poseId)
          }
          onOpenStudiesModal={() => {
            setCodexSubTab('studies');
            exitSandboxAndRestore('Opened Saved Studies in Codex', 'codex');
          }}
          onRestartSession={handleRestartGymSession}
          onExitGym={handleExitGestureGym}
          onToast={showToast}
        />
      )}
      <JointControlPopover
        anchor={contextualAnchor}
        studioTheme={studioTheme}
        viewport={viewport}
        isHudMinimized={effectiveHudMinimized}
        isSidebarOpen={isSidebarOpen}
        jointsDisplay={jointsDisplay}
        jointLimitsEnabled={jointLimitsEnabled}
        selectedBoneName={selectedBoneName}
        selectedBoneAngles={selectedBoneAngles}
        selectedIKHandle={selectedIKHandle}
        moveBodyEnabled={moveBodyEnabled}
        pinnedBones={activeMannequin.pinnedBones}
        activeHandGestureId={activeHandGestureId}
        hasFingerBones={MODEL_CATALOG[activeMannequin.modelId].hasFingerBones}
        selectedProp={selectedProp}
        propTransformMode={propTransformMode}
        ikPinFeet={ikPinFeet}
        ikLockBody={ikLockBody}
        ikSwivelDeg={
          isLimbIKHandle(selectedIKHandle)
            ? ikSwivelByHandle[selectedIKHandle]
            : 0
        }
        onChangeAxisAngle={handleChangeAxisAngle}
        onCommitSliderHistory={handleCommitSliderHistory}
        onTogglePinSelectedJoint={handleTogglePinSelectedJoint}
        onResetSelectedJoint={handleResetSelectedJoint}
        onSetMoveBody={handleSetMoveBody}
        onDropToFloor={handleDropToFloor}
        onApplyHandGesture={handleApplyHandGesture}
        onMirrorHandGesture={handleMirrorHandGesture}
        onToggleIKPinFeet={() => setIkPinFeet((prev) => !prev)}
        onToggleIKLockBody={handleToggleIKLockBody}
        onChangeIKSwivel={handleChangeIKSwivel}
        onCommitIKSwivel={handleCommitIKSwivel}
        onResetIKLimb={handleResetIKLimb}
        onPlantFootIK={handlePlantFootIK}
        onChangePropTransformMode={setPropTransformMode}
        onDropPropToFloor={handleDropPropToFloor}
        onResetPropScale={handleResetPropScale}
        onToggleLockProp={handleToggleLockProp}
        onDeleteProp={handleDeleteProp}
        onClose={handleCloseContextualPopover}
      />

      {/* Permanent Live 3D Studio Pane (preserves figures/camera cleanly across Studio, Pad & School) */}
      <div
        data-testid="studio-3d-pane"
        style={studioPaneStyle}
        onPointerDownCapture={() => setCodexSpotlight(null)}
        className={`fixed overflow-hidden ${
          vellumDrawLocked3D ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <div className="relative h-full w-full">
          {isCodexLabActive && codexSpotlight && (
            <SpotlightHighlightOverlay
              spotlight={codexSpotlight}
              languageMode={codexPrefs.languageMode}
              studioTheme={studioTheme}
            />
          )}
          <StudioCanvas
            mannequins={mannequins}
            activeMannequinId={activeMannequin.id}
            sceneLoadId={sceneLoadId}
            studioTheme={studioTheme}
            activePreset={activePreset}
            lensCurvature={lensCurvature}
            showPerspectiveGuides={showPerspectiveGuides}
            snapTrigger={snapTrigger}
            onSelectCameraPreset={handleSelectCameraPreset}
            onChangeLensCurvature={handleChangeLensCurvature}
            onTogglePerspectiveGuides={setShowPerspectiveGuides}
            isDragging={isDragging}
            onDraggingChange={setIsDragging}
            jointsDisplay={
              isGestureGymActive ||
              vellumDrawLocked3D ||
              isCodexLearnActive ||
              isRouletteActive ||
              isAtelierActive
                ? 'hidden'
                : jointsDisplay
            }
            controlMode={controlMode}
            jointLimitsEnabled={jointLimitsEnabled}
            jointAngleCommand={jointAngleCommand}
            groundEnabled={groundEnabled}
            elevationCommand={elevationCommand}
            dropToFloorTrigger={dropToFloorTrigger}
            moveBodyEnabled={moveBodyEnabled}
            posePresetCommand={posePresetCommand}
            gravityEnabled={gravityEnabled}
            dampingPreset={dampingPreset}
            resetTrigger={resetTrigger}
            externalDeselectTrigger={externalDeselectTrigger}
            keyLight={keyLight}
            studioProps={studioProps}
            selectedPropId={selectedPropId}
            propTransformMode={propTransformMode}
            dropPropToFloorCommand={dropPropToFloorCommand}
            bookmarks={bookmarks}
            viewport={viewport}
            isHudMinimized={effectiveHudMinimized}
            containInPane={containStudioInPane}
            rightInsetPx={vellumRightToolstripInsetPx}
            canvasOpacity={inPadVellum ? vellumOpacity : 1}
            flipHorizontal={showPadWorkspace && padFlipHorizontal}
            vellumOpticalSync={vellumOpticalSync}
            onCanvasBackgroundTap={handleCanvasBackgroundTap}
            cameraRestSeq={cameraRestSeq}
            ikPinFeet={ikPinFeet}
            ikLockBody={ikLockBody}
            ikSwivelByHandle={ikSwivelByHandle}
            drawing={drawing}
            codexVisual={codexVisual}
            atelierBackdrop={
              isAtelierActive && activeAtelierSession
                ? {
                    active: true,
                    paperTheme: activeAtelierSession.paperTheme,
                  }
                : null
            }
            kineticCouplingEnabled={kineticCouplingEnabled}
            showHeadRuler={showHeadRuler}
            onPelvisLockedAttempt={handlePelvisLockedAttempt}
            onSelectMannequin={handleSelectMannequin}
            onSelectBoneChange={handleSelectBoneChange}
            onSelectIKHandleChange={handleSelectIKHandleChange}
            onBoneAnglesChange={handleBoneAnglesChange}
            onElevationSync={handleElevationSync}
            onMoveBodyChange={handleSetMoveBody}
            onSelectProp={handleSelectProp}
            onUpdatePropTransform={handleUpdatePropTransform}
            onAddBookmark={handleAddBookmark}
            onSelectBookmark={handleSelectBookmark}
            onDeleteBookmark={handleDeleteBookmark}
            onMannequinBridgeChange={handleMannequinBridgeChange}
            onInitialPoseSnapshot={handleInitialPoseSnapshot}
            onCommitPoseSnapshot={handleCommitPoseSnapshot}
            onMannequinAnchorChange={handleMannequinAnchorChange}
            onPropAnchorChange={handlePropAnchorChange}
            onHeadRulerMetricsChange={setHeadRulerMetrics}
            onCameraRest={handleCameraRest}
            onSnapshotBridgeReady={handleSnapshotBridgeReady}
            onCameraBridgeReady={handleCameraBridgeReady}
          />
          <ReferenceOverlay
            reference={referenceImage}
            studioTheme={studioTheme}
            viewport={viewport}
            isHudMinimized={effectiveHudMinimized}
            onUpdateOffset={handleUpdateReferenceOffset}
            onToggleLock={handleToggleReferenceLock}
            onRemove={handleRemoveReferenceImage}
          />
          <HeadUnitRuler
            metrics={headRulerMetrics}
            studioTheme={studioTheme}
            width={studioPaneWidth}
            height={studioPaneHeight}
            isHudMinimized={effectiveHudMinimized}
          />
          <CompositionOverlay
            crop={compositionCrop}
            grid={compositionGrid}
            goldenSpiralFlip={goldenSpiralFlip}
            studioTheme={studioTheme}
            width={studioPaneWidth}
            height={studioPaneHeight}
          />
          {isCodexLabActive && codexVisual.blindRecallCurtain && (
            <div
              data-testid="codex-studio-blind-curtain"
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-6 text-center backdrop-blur-2xl"
            >
              <span className="rounded-full bg-rose-500/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-rose-400">
                Zone B · Blind Recall Curtain
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white">
                3D Plate Hidden — Redraw Relationships From Memory
              </h3>
              <p className="max-w-xs text-xs text-slate-300">
                Construct shoulder tilt, pelvic wedge & plumb balance on the Study Pad first,
                then lift the curtain to score your eye.
              </p>
              <button
                type="button"
                data-testid="codex-curtain-lift-btn"
                onClick={() => handleSetCodexBlindCurtain(false)}
                className="rounded-xl bg-[#E5A93C] px-4 py-2 text-xs font-bold text-[#111214] hover:bg-[#EEB852] transition-colors"
              >
                Lift Curtain
              </button>
            </div>
          )}
          {isCodexLearnActive &&
            activeCodexSession &&
            codexReelSpec &&
            codexReelSpec.chapterId === activeCodexSession.chapter.id && (
              <GuruShorthand3DOverlay
                shorthand={codexReelSpec.shorthand}
                activeBeat={beatForLessonStep(activeCodexSession.lessonStep).beat}
                scrubberValue={activeCodexSession.scrubberValue}
                scrubberMin={activeCodexSession.chapter.scrubber.min}
                scrubberMax={activeCodexSession.chapter.scrubber.max}
                forensicMode={activeCodexSession.forensicMode}
                sniperHit={
                  codexSniperResult === 'hit' || codexSniperResult === 'bullseye'
                }
                paneWidth={studioPaneWidth}
                paneHeight={studioPaneHeight}
                recomputeKey={codexRecomputeKey}
                projectBonePoint={projectCodexBoneToPane}
              />
            )}
          {isRouletteActive &&
            activeRouletteSession &&
            (activeRouletteSession.isRevealed ||
              activeRouletteSession.beat === 'draw') &&
            activeRouletteSession.traps[activeRouletteSession.roundIndex] && (
              <GuruShorthand3DOverlay
                shorthand={
                  activeRouletteSession.traps[activeRouletteSession.roundIndex]
                    .shorthand
                }
                activeBeat={
                  activeRouletteSession.beat === 'draw' ? 'draw' : 'redline'
                }
                scrubberValue={50}
                forensicMode="fix"
                sniperHit
                paneWidth={studioPaneWidth}
                paneHeight={studioPaneHeight}
                recomputeKey={codexRecomputeKey}
                projectBonePoint={projectCodexBoneToPane}
              />
            )}
        </div>

        {!isCodexLearnActive && !isRouletteActive && !isAtelierActive && (
          <>
          <FloatingSidebar
          studioTheme={studioTheme}
          viewport={viewport}
          isHudMinimized={effectiveHudMinimized}
          containInPane={containStudioInPane}
          paneTopOffsetPx={activePadTopOffsetPx}
          hideCollapsedTrigger={showPadWorkspace}
          isOpen={isSidebarOpen}
          onToggleOpen={setIsSidebarOpen}
          mannequins={mannequins}
          activeMannequinId={activeMannequin.id}
          onSelectMannequin={handleSelectMannequin}
          onAddMannequin={handleAddMannequin}
          onDuplicateMannequin={handleDuplicateMannequin}
          onToggleLockMannequin={handleToggleLockMannequin}
          onToggleVisibleMannequin={handleToggleVisibleMannequin}
          onChangeMannequinFinish={handleChangeMannequinFinish}
          onChangeMannequinModel={handleChangeMannequinModel}
          onChangeMannequinProportions={handleChangeMannequinProportions}
          onApplyProportionPreset={handleApplyProportionPreset}
          onChangeBodyMass={handleChangeBodyMass}
          onApplyBodyMassPreset={handleApplyBodyMassPreset}
          onCommitSliderHistory={handleCommitSliderHistory}
          onTogglePlanarHead={handleTogglePlanarHead}
          onFrameBust={handleFrameBust}
          onChangeZAnatomy6LayerChannel={handleChangeZAnatomy6LayerChannel}
          onApplyZAnatomyPreset={handleApplyZAnatomyPreset}
          onChangeZAnatomyColorMode={handleChangeZAnatomyColorMode}
          onSwitchToSculptedEcorche={handleSwitchToSculptedEcorche}
          onDeleteMannequin={handleDeleteMannequin}
          layers={layers}
          onToggleLayer={handleToggleLayer}
          activePosePresetId={activeMannequin.activePosePresetId}
          onSelectPosePreset={handleSelectPosePreset}
          onOpenPoseLibrary={() => {
            setActiveRightRailTab(null);
            setIsJointsPopoverOpen(false);
            setIsSnapshotOpen(false);
            setIsStudioHelpOpen(false);
            setIsPoseLibraryOpen(true);
          }}
          onOpenPhotoToPose={() => handleOpenPhotoToPose(null)}
          aiCacheReady={pwa.aiCacheReady}
          onMirrorPose={handleMirrorPose}
          onExportPoseJson={handleExportPoseJson}
          onImportSceneOrPoseJson={handleImportSceneOrPoseJson}
          onExportSceneJson={handleExportSceneJson}
          onSharePoseLink={handleSharePoseLink}
          onNewBlankScene={handleNewBlankScene}
          studioProps={studioProps}
          selectedPropId={selectedPropId}
          onSelectProp={handleSelectProp}
          onAddProp={handleAddProp}
          onToggleLockProp={handleToggleLockProp}
          onToggleVisibleProp={handleToggleVisibleProp}
          onDeleteProp={handleDeleteProp}
          pwa={pwa}
          onInstallApp={handleInstallApp}
        />
        <StudioRightRail
          studioTheme={studioTheme}
          activeTab={activeRightRailTab}
          viewport={viewport}
          isHudMinimized={effectiveHudMinimized}
          containInPane={containStudioInPane}
          paneTopOffsetPx={activePadTopOffsetPx}
          rightInsetPx={vellumRightToolstripInsetPx}
          isLocked={activeLocked}
          gravityEnabled={gravityEnabled}
          kineticCouplingEnabled={kineticCouplingEnabled}
          dampingPreset={dampingPreset}
          pinnedBonesCount={activeMannequin.pinnedBones.length}
          groundEnabled={groundEnabled}
          groundSnapEnabled={activeMannequin.groundSnapEnabled}
          elevationY={activeMannequin.elevationY}
          keyLight={keyLight}
          drawing={drawing}
          showHeadRuler={showHeadRuler}
          compositionCrop={compositionCrop}
          compositionGrid={compositionGrid}
          goldenSpiralFlip={goldenSpiralFlip}
          referenceImage={referenceImage}
          onToggleTab={handleToggleRightRailTab}
          onCloseTab={() => setActiveRightRailTab(null)}
          onSelectStudioTheme={handleChangeStudioTheme}
          onToggleGravity={handleToggleGravity}
          onToggleKineticCoupling={() =>
            setKineticCouplingEnabled((prev) => !prev)
          }
          onChangeDampingPreset={setDampingPreset}
          onClearAllPins={handleClearAllPins}
          onToggleGround={handleToggleGround}
          onToggleGroundSnap={handleToggleGroundSnap}
          onChangeElevation={handleChangeElevation}
          onCommitSliderHistory={handleCommitSliderHistory}
          onDropToFloor={handleDropToFloor}
          onChangeKeyLight={handleChangeKeyLight}
          onSelectLightingPreset={handleSelectLightingPreset}
          onResetKeyLight={handleResetKeyLight}
          onChangeDrawing={handleChangeDrawing}
          onResetDrawing={handleResetDrawing}
          onOpenSnapshotSvg={handleOpenSnapshotSvg}
          onToggleHeadRuler={() => setShowHeadRuler((prev) => !prev)}
          onChangeCompositionCrop={setCompositionCrop}
          onChangeCompositionGrid={setCompositionGrid}
          onToggleGoldenSpiralFlip={() =>
            setGoldenSpiralFlip((prev) => !prev)
          }
          onImportReferenceImage={handleImportReferenceImage}
          onUpdateReferenceImage={handleUpdateReferenceImage}
          onRemoveReferenceImage={handleRemoveReferenceImage}
          canExtractPoseFromReference={referenceFileRef.current !== null}
          onExtractPoseFromReference={() => {
            if (referenceFileRef.current) {
              handleOpenPhotoToPose(referenceFileRef.current);
            }
          }}
        />
          </>
        )}
        {!isCodexLearnActive && !isRouletteActive && !isAtelierActive && (
          <StudioDock
            studioTheme={studioTheme}
            jointsDisplay={jointsDisplay}
            onChangeJointsDisplay={setJointsDisplay}
            jointLimitsEnabled={jointLimitsEnabled}
            onToggleJointLimits={() => {
              if (!activeLocked) setJointLimitsEnabled((prev) => !prev);
            }}
            isJointsPopoverOpen={isJointsPopoverOpen}
            onToggleJointsPopover={handleToggleJointsPopover}
            onCloseJointsPopover={() => setIsJointsPopoverOpen(false)}
            controlMode={controlMode}
            onChangeControlMode={handleChangeControlMode}
            ikLockBody={ikLockBody}
            onToggleIKLockBody={handleToggleIKLockBody}
            showIKQuickBar={
              controlMode === 'ik' &&
              !contextualAnchor &&
              !isJointsPopoverOpen &&
              !isSnapshotOpen &&
              !activeLocked
            }
            moveBodyEnabled={moveBodyEnabled}
            onSetMoveBody={handleSetMoveBody}
            activeMannequinLocked={activeLocked}
            onToggleLockActive={() => handleToggleLockMannequin(activeMannequin.id)}
            onResetPose={handleResetPose}
            canUndo={!activeLocked && activeHistory.past.length > 0}
            canRedo={!activeLocked && activeHistory.future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            isSnapshotOpen={isSnapshotOpen}
            snapshotFormat={snapshotFormat}
            onChangeSnapshotFormat={setSnapshotFormat}
            drawingActive={keyLight.notanEnabled || isDrawingActive(drawing)}
            onToggleSnapshot={handleToggleSnapshot}
            onCaptureSnapshot={handleCaptureSnapshot}
            onExportBlueprintSvg={handleExportBlueprintSvg}
            isStudioHelpOpen={isStudioHelpOpen}
            studioHelpTab={studioHelpTab}
            completedTutorialCount={completedTutorialIds.length}
            totalTutorialCount={TUTORIAL_DRILLS.length}
            onOpenStudioHelp={handleOpenStudioHelp}
            viewport={viewport}
            isHudMinimized={effectiveHudMinimized}
            containInPane={containStudioInPane}
            bottomOffsetPx={dockBottomOffsetPx}
          />
        )}
      </div>

      {/* Atelier 2D Drawing Pad Workspace */}
      <PadWorkspace
        isVisible={showPadWorkspace}
        studioTheme={studioTheme}
        viewport={viewport}
        workspaceTier={workspaceTier}
        onSelectTier={handleSelectWorkspaceTier}
        layoutMode={effectivePadLayout}
        onChangeLayoutMode={setPadLayoutOverride}
        splitRatio={splitRatio}
        onChangeSplitRatio={setSplitRatio}
        leftHandedFlip={leftHandedFlip}
        onToggleLeftHandedFlip={() => setLeftHandedFlip((p) => !p)}
        flipHorizontal={padFlipHorizontal}
        onToggleFlipHorizontal={() => setPadFlipHorizontal((p) => !p)}
        onSetFlipHorizontalDirect={setPadFlipHorizontal}
        vellumOpacity={vellumOpacity}
        onChangeVellumOpacity={setVellumOpacity}
        vellumInteraction={vellumInteraction}
        onChangeVellumInteraction={setVellumInteraction}
        vellumXRayActive={vellumXRayActive}
        onToggleVellumXRay={toggleVellumXRayFlash}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={setIsSidebarOpen}
        snapshotBridge={snapshotBridgeRef.current}
        onCaptureXRaySnapshot={captureXRaySnapshot}
        onSplitXRayActiveChange={applyPadXRayEcorcheGhost}
        onGetSpatialEyeMetrics={handleGetSpatialEyeMetrics}
        onZoomStateChange={handlePadZoomStateChange}
        onLassoTransformApplied={handlePadLassoApplied}
        onVellumZoomChange={setVellumZoomSync}
        onPadBridgeReady={handlePadBridgeReady}
        onToast={showToast}
        headerHeightPx={padHeaderHeightPx}
        topOffsetPx={activePadTopOffsetPx}
        hideTopHeader={
          isGymPadActive ||
          isCodexBeat5DrawActive ||
          isRouletteDrawActive ||
          isAtelierPadActive
        }
        pauseAutosave={
          activeTutorialDrillId !== null ||
          isGymPadActive ||
          isCodexPadActive ||
          isRouletteDrawActive ||
          isAtelierPadActive
        }
        canvasOverlayNode={
          activeCodexSession && isCodexPracticeActive && isCodexPadActive ? (
            <PadLabTemplates
              studioTheme={studioTheme}
              labMode={
                activeCodexSession.sheet
                  ? activeCodexSession.sheet.mode
                  : activeCodexSession.chapter.labTemplate
              }
              chapterTitle={
                activeCodexSession.sheet
                  ? activeCodexSession.sheet.title
                  : activeCodexSession.chapter.title
              }
              flipHorizontal={padFlipHorizontal}
              isCompact={viewport.isMobile || viewport.isCompactLandscape}
              poseBridge={
                bridgesRef.current.get('figure-1') ??
                bridgesRef.current.get(activeMannequin.id) ??
                null
              }
              padBridge={padBridgeRef.current}
              pinNumbers={
                activeCodexSession.sheet
                  ? activeCodexSession.sheet.pinNumbers
                  : activeCodexSession.chapter.pinNumbers
              }
              turnaroundPanels={
                activeCodexSession.sheet?.turnaroundPanels ??
                activeCodexSession.chapter.turnaroundPanels
              }
              activeTurnaroundPanelId={activeCodexSession.activeTurnaroundPanelId}
              forensicTrap={
                activeCodexSession.sheet?.forensicTrap ??
                activeCodexSession.chapter.forensicTrap
              }
              forensicFixed={activeCodexSession.forensicFixed}
              blindCurtain={codexVisual.blindRecallCurtain}
              onSetBlindCurtain={handleSetCodexBlindCurtain}
              onToggleForensicState={handleToggleCodexForensic}
              onSelectTurnaroundPanel={handleSelectCodexTurnaroundPanel}
              onSaveStudy={(acc) => void handleSaveCodexStudy(acc)}
              onScoreRecorded={handleCodexScoreRecorded}
            />
          ) : null
        }
        onExportCompleted={handlePadExportCompleted}
        onXRayTriggered={handlePadXRayTriggered}
      />
    </main>
  );
}
