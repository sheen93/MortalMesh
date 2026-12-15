'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  ConstructiveOverlay,
  type ConstructiveOverlayHandle,
} from '@/components/ConstructiveOverlay';
import {
  IKHandleMarkers,
  type IKDragMode,
} from '@/components/IKHandleMarkers';
import {
  IKMoveGizmo,
  type IKDragFeedback,
} from '@/components/IKMoveGizmo';
import { JointArcGizmo } from '@/components/JointArcGizmo';
import { JointRingMarkers } from '@/components/JointRingMarkers';
import {
  PlanarHeadOverlay,
  type PlanarHeadOverlayHandle,
} from '@/components/PlanarHeadOverlay';
import type { MuscleLiveState } from '@/components/MuscleEnvelopesOverlay';
import {
  applyBodyMassMorphInfluences,
  attachBodyMassMorphTargets,
  initClonedBodyMassMorphInstances,
} from '@/rig/bodyMassMorphs';
import {
  IK_HANDLE_ORDER,
  isCoreBoneName,
  isLimbIKHandle,
  ZERO_JOINT_ANGLES,
  type CameraPreset,
  type ContextualAnchor,
  type DampingPreset,
  type ElevationCommand,
  type FigureProportions,
  type HandGestureId,
  type HandSide,
  type HeadRulerMetrics,
  type HeadRulerTick,
  type IKHandleId,
  type JointAngleCommand,
  type JointAngles,
  type JointsDisplayMode,
  type LandmarkGroupId,
  type LimbIKHandleId,
  type PoseControlMode,
  type PosePresetCommand,
  type ProjectedLandmarkPin,
  type ProjectedSpatialEyeMetrics,
  type StudioThemeId,
} from '@/types/anatomy';
import type {
  MeshCrossSectionSample,
  PoseBridge,
  PoseMeshEnvelope,
  PoseSnapshot,
  QuaternionTuple,
  Vec3Tuple,
} from '@/types/poseIO';
import {
  createArchivalClayHeroicMaterial,
  createArchivalIvoryBoneMaterial,
  createWarmGessoMaterial,
} from '@/lib/atelier/atelierPaperShaders';
import type { AtelierPaperThemeId } from '@/types/atelier';
import type { CodexVisualConfig } from '@/types/codex';
import type { StudioDrawingConfig } from '@/types/drawing';
import { computeConstructiveFigureData } from '@/utils/constructiveGeometry';
import {
  clampZAnatomy6Layers,
  MANNEQUIN_FINISHES,
  type MannequinRecord,
} from '@/types/scene';
import {
  createInitialZAnatomyMaterial,
  syncZAnatomyMeshAppearance,
} from '@/utils/zAnatomyMaterials';
import { applyScapulohumeralCoupling } from '@/rig/kineticCoupling';
import {
  buildHandGestureBones,
  detectMatchingHandGesture,
  getHandFingerBoneNames,
} from '@/data/handGestures';
import { clampJointAngles, getJointSpec } from '@/data/jointLimits';
import { MODEL_CATALOG, type MannequinModelId } from '@/data/modelCatalog';
import { getPosePreset } from '@/data/poses';
import {
  clampFigureProportions,
  proportionsEqual,
} from '@/data/proportions';
import { STUDIO_THEMES } from '@/data/studioThemes';
import {
  getInitialGravityWakeBones,
  JointSpaceGravitySolver,
} from '@/physics/gravitySolver';
import {
  captureTorsoOrNeckDragBasis,
  getIKHandleLabel,
  getIKHandleWorldAnchor,
  IK_CHAINS,
  solveChestIK,
  solveHeadIK,
  solveLimbIK,
  solvePelvisSquatIK,
  type TorsoOrNeckDragBasis,
} from '@/physics/runtimeIK';
import { createRigAdapter, type RigAdapter } from '@/rig/rigAdapter';
import {
  attachCurvilinearPointerWarp,
  projectWorldPointToScreen,
} from '@/utils/lensWarp';
import {
  getMirroredBoneName,
  mirrorPoseSnapshot,
} from '@/utils/mirrorPose';
import {
  createNotanGradientTexture,
  getNotanThemePalette,
  updateNotanGradientTexture,
} from '@/utils/notanGradient';

interface MannequinTemplate {
  modelId: MannequinModelId;
  scene: THREE.Group;
  fitScale: number;
  sceneOffset: THREE.Vector3;
}

interface MaterialBinding {
  material: THREE.MeshStandardMaterial;
  role: 'main' | 'joint';
  originalColor: THREE.Color;
  originalRoughness: number;
}

interface NotanMeshEntry {
  mesh: THREE.Mesh;
  standardMaterial: THREE.Material | THREE.Material[];
  toonMaterial: THREE.MeshToonMaterial;
  ghostMaterial: THREE.MeshStandardMaterial;
}

interface CanonicalBoneEntry {
  canonicalName: string;
  bone: THREE.Bone;
}

interface ClonedInstanceData {
  rootGroup: THREE.Group;
  scene: THREE.Group;
  rigAdapter: RigAdapter;
  skinnedMeshes: THREE.SkinnedMesh[];
  morphMeshes: THREE.SkinnedMesh[];
  restBoneLocalPositions: ReadonlyMap<string, THREE.Vector3>;
  canonicalBones: CanonicalBoneEntry[];
  bonesByName: Map<string, THREE.Bone>;
  restQuaternions: ReadonlyMap<string, THREE.Quaternion>;
  materialBindings: MaterialBinding[];
  clonedMaterials: THREE.Material[];
  meshEntries: NotanMeshEntry[];
  toonMaterials: THREE.MeshToonMaterial[];
  ghostMaterials: THREE.MeshStandardMaterial[];
  atelierIvoryBoneMat: THREE.MeshStandardMaterial;
  atelierGessoMat: THREE.MeshStandardMaterial;
  atelierClayHeroicMat: THREE.MeshStandardMaterial;
  baseHeadHeight: number;
}

interface DragGuardState {
  isDragging: boolean;
  lastDragEndTime: number;
}

interface AnatomyModelProps {
  mannequins: readonly MannequinRecord[];
  activeMannequinId: string;
  sceneLoadId: number;
  studioTheme: StudioThemeId;
  atelierPaperActive?: boolean;
  atelierPaperTheme?: AtelierPaperThemeId;
  jointsDisplay: JointsDisplayMode;
  controlMode: PoseControlMode;
  jointLimitsEnabled: boolean;
  jointAngleCommand: JointAngleCommand | null;
  groundEnabled: boolean;
  elevationCommand: ElevationCommand | null;
  dropToFloorTrigger: number;
  moveBodyEnabled: boolean;
  selectedPropId: string | null;
  posePresetCommand: PosePresetCommand | null;
  gravityEnabled: boolean;
  dampingPreset: DampingPreset;
  resetTrigger: number;
  deselectTrigger: number;
  isCoarsePointer: boolean;
  activePreset: CameraPreset;
  lensCurvature: number;
  cameraRestSeq: number;
  ikPinFeet: boolean;
  ikLockBody: boolean;
  ikSwivelByHandle: Record<LimbIKHandleId, number>;
  notanEnabled: boolean;
  notanSplit: number;
  drawing: StudioDrawingConfig;
  codexVisual?: CodexVisualConfig;
  kineticCouplingEnabled?: boolean;
  showHeadRuler: boolean;
  showLandmarkPins?: boolean;
  muscleInspectEnabled?: boolean;
  selectedMuscleId?: string | null;
  onSelectMuscle?: (state: MuscleLiveState) => void;
  onUpdateSelectedMuscleState?: (state: MuscleLiveState) => void;
  onPelvisLockedAttempt?: () => void;
  onSelectMannequin: (id: string) => void;
  onDraggingChange: (isDragging: boolean) => void;
  onSelectBoneChange: (boneName: string | null, angles: JointAngles) => void;
  onSelectIKHandleChange: (handleId: IKHandleId | null) => void;
  onBoneAnglesChange: (angles: JointAngles) => void;
  onElevationSync: (id: string, elevationY: number) => void;
  onMoveBodyChange: (enabled: boolean) => void;
  onClearPropSelection: () => void;
  onMannequinBridgeChange: (id: string, bridge: PoseBridge | null) => void;
  onInitialPoseSnapshot: (id: string, snapshot: PoseSnapshot) => void;
  onCommitPoseSnapshot: (id: string, snapshot: PoseSnapshot) => void;
  onContextualAnchorChange: (anchor: ContextualAnchor | null) => void;
  onHeadRulerMetricsChange: (metrics: HeadRulerMetrics | null) => void;
  onLandmarkPinsChange?: (pins: ProjectedLandmarkPin[]) => void;
}

interface MannequinInstanceProps {
  template: MannequinTemplate;
  record: MannequinRecord;
  isActive: boolean;
  dragGuardRef: MutableRefObject<DragGuardState>;
  studioTheme: StudioThemeId;
  atelierPaperActive?: boolean;
  atelierPaperTheme?: AtelierPaperThemeId;
  jointsDisplay: JointsDisplayMode;
  controlMode: PoseControlMode;
  jointLimitsEnabled: boolean;
  jointAngleCommand: JointAngleCommand | null;
  groundEnabled: boolean;
  elevationCommand: ElevationCommand | null;
  dropToFloorTrigger: number;
  moveBodyEnabled: boolean;
  selectedPropId: string | null;
  posePresetCommand: PosePresetCommand | null;
  gravityEnabled: boolean;
  dampingPreset: DampingPreset;
  resetTrigger: number;
  deselectTrigger: number;
  isCoarsePointer: boolean;
  activePreset: CameraPreset;
  lensCurvature: number;
  cameraRestSeq: number;
  ikPinFeet: boolean;
  ikLockBody: boolean;
  ikSwivelByHandle: Record<LimbIKHandleId, number>;
  notanEnabled: boolean;
  notanSplit: number;
  drawing: StudioDrawingConfig;
  codexVisual?: CodexVisualConfig;
  kineticCouplingEnabled?: boolean;
  showHeadRuler: boolean;
  showLandmarkPins?: boolean;
  muscleInspectEnabled?: boolean;
  selectedMuscleId?: string | null;
  onSelectMuscle?: (state: MuscleLiveState) => void;
  onUpdateSelectedMuscleState?: (state: MuscleLiveState) => void;
  onPelvisLockedAttempt?: () => void;
  onSelectMannequin: (id: string) => void;
  onDraggingChange: (isDragging: boolean) => void;
  onSelectBoneChange: (boneName: string | null, angles: JointAngles) => void;
  onSelectIKHandleChange: (handleId: IKHandleId | null) => void;
  onBoneAnglesChange: (angles: JointAngles) => void;
  onElevationSync: (id: string, elevationY: number) => void;
  onMoveBodyChange: (enabled: boolean) => void;
  onClearPropSelection: () => void;
  onMannequinBridgeChange: (id: string, bridge: PoseBridge | null) => void;
  onInitialPoseSnapshot: (id: string, snapshot: PoseSnapshot) => void;
  onCommitPoseSnapshot: (id: string, snapshot: PoseSnapshot) => void;
  onContextualAnchorChange: (anchor: ContextualAnchor | null) => void;
  onHeadRulerMetricsChange: (metrics: HeadRulerMetrics | null) => void;
  onLandmarkPinsChange?: (pins: ProjectedLandmarkPin[]) => void;
}

interface DraggingChangedDispatcher {
  addEventListener: (
    type: 'dragging-changed',
    listener: (event: { value: boolean }) => void
  ) => void;
  removeEventListener: (
    type: 'dragging-changed',
    listener: (event: { value: boolean }) => void
  ) => void;
}

const LANDMARK_PIN_SPECS: ReadonlyArray<{
  groupId: LandmarkGroupId;
  number: number;
  label: string;
  candidates: readonly string[];
}> = [
  { groupId: 'c7', number: 1, label: 'C7 Vertebra', candidates: ['c7'] },
  { groupId: 'sternum', number: 2, label: 'Sternum Pit', candidates: ['sternum'] },
  {
    groupId: 'acromion',
    number: 3,
    label: 'Acromion',
    candidates: ['acromion_r', 'acromion_l'],
  },
  {
    groupId: 'asis',
    number: 4,
    label: 'ASIS Crest',
    candidates: ['asis_r', 'asis_l'],
  },
  {
    groupId: 'trochanter',
    number: 5,
    label: 'Greater Trochanter',
    candidates: ['trochanter_r', 'trochanter_l'],
  },
  {
    groupId: 'olecranon',
    number: 6,
    label: 'Olecranon',
    candidates: ['olecranon_r', 'olecranon_l'],
  },
  {
    groupId: 'patella',
    number: 7,
    label: 'Patella',
    candidates: ['patella_r', 'patella_l'],
  },
  {
    groupId: 'malleolus',
    number: 8,
    label: 'Malleolus',
    candidates: ['malleolus_r', 'malleolus_l'],
  },
];

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) || Math.abs(rounded) < 0.005 ? 0 : rounded;
}

function classifyMaterialRole(materialName: string): 'main' | 'joint' {
  if (
    materialName === 'M_Joints' ||
    materialName === '01_-_Default' ||
    materialName.toLowerCase().includes('joint')
  ) {
    return 'joint';
  }
  return 'main';
}

function cloneMaterialSafely(
  mat: THREE.Material,
  clonedMaterials: THREE.Material[],
  materialBindings: MaterialBinding[]
): THREE.Material {
  const cloned = mat.clone();
  clonedMaterials.push(cloned);
  if (cloned instanceof THREE.MeshStandardMaterial) {
    materialBindings.push({
      material: cloned,
      role: classifyMaterialRole(cloned.name),
      originalColor: cloned.color.clone(),
      originalRoughness: cloned.roughness,
    });
  }
  return cloned;
}

function MannequinInstance({
  template,
  record,
  isActive,
  dragGuardRef,
  studioTheme,
  atelierPaperActive = false,
  atelierPaperTheme = 'warm-vellum',
  jointsDisplay,
  controlMode,
  jointLimitsEnabled,
  jointAngleCommand,
  groundEnabled,
  elevationCommand,
  dropToFloorTrigger,
  moveBodyEnabled,
  selectedPropId,
  posePresetCommand,
  gravityEnabled,
  dampingPreset,
  resetTrigger,
  deselectTrigger,
  isCoarsePointer,
  activePreset,
  lensCurvature,
  cameraRestSeq,
  ikPinFeet,
  ikLockBody,
  ikSwivelByHandle,
  notanEnabled,
  notanSplit,
  drawing,
  codexVisual,
  kineticCouplingEnabled = false,
  showHeadRuler,
  showLandmarkPins = false,
  muscleInspectEnabled = false,
  selectedMuscleId = null,
  onSelectMuscle,
  onUpdateSelectedMuscleState,
  onPelvisLockedAttempt,
  onSelectMannequin,
  onDraggingChange,
  onSelectBoneChange,
  onSelectIKHandleChange,
  onBoneAnglesChange,
  onElevationSync,
  onMoveBodyChange,
  onClearPropSelection,
  onMannequinBridgeChange,
  onInitialPoseSnapshot,
  onCommitPoseSnapshot,
  onContextualAnchorChange,
  onHeadRulerMetricsChange,
  onLandmarkPinsChange,
}: MannequinInstanceProps) {
  const [selectedBoneName, setSelectedBoneName] = useState<string | null>(null);
  const [hoveredBoneName, setHoveredBoneName] = useState<string | null>(null);
  const [selectedIKHandle, setSelectedIKHandle] = useState<IKHandleId | null>(
    null
  );
  const [hoveredIKHandle, setHoveredIKHandle] = useState<IKHandleId | null>(
    null
  );

  const initialIdRef = useRef(record.id);
  const initialSpawnOffsetRef = useRef(record.spawnOffset);
  const initialSnapshotRef = useRef(record.initialSnapshot);
  const initialPosePresetIdRef = useRef(record.activePosePresetId);
  const initialProportionsRef = useRef(
    clampFigureProportions(record.proportions)
  );
  const initialPreserveExactPosRef = useRef(
    Boolean(record.preserveExactRootPosition)
  );
  const initialZAnatomyLayersRef = useRef(
    clampZAnatomy6Layers(record.zAnatomy6Layers, record.zAnatomyLayers)
  );
  const lastAppliedProportionsRef = useRef(
    clampFigureProportions(record.proportions)
  );
  const lastRulerEmitKeyRef = useRef<string>('');
  const lastPinsEmitKeyRef = useRef<string>('');
  const constructiveOverlayRef = useRef<ConstructiveOverlayHandle>(null);
  const planarHeadOverlayRef = useRef<PlanarHeadOverlayHandle>(null);
  const couplingEnabledRef = useRef(false);
  couplingEnabledRef.current = Boolean(
    kineticCouplingEnabled || codexVisual?.kineticCoupling2to1
  );
  const hitboxRefs = useRef<Map<string, THREE.Object3D>>(new Map());
  const ikHandleRefs = useRef<Map<IKHandleId, THREE.Group>>(new Map());
  const ikProxyRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const transformRef = useRef<ComponentRef<typeof TransformControls>>(null);
  const localDraggingRef = useRef(false);
  const ikDraggingRef = useRef(false);
  const [isDraggingFK, setIsDraggingFK] = useState(false);
  const [isDraggingIK, setIsDraggingIK] = useState(false);
  const [ikDragFeedback, setIkDragFeedback] = useState<IKDragFeedback | null>(
    null
  );
  const ikDragStartWorldRef = useRef<THREE.Vector3 | null>(null);
  const ikDragStartRootRef = useRef<THREE.Vector3 | null>(null);
  const ikDragAnchoredFootLRef = useRef<THREE.Vector3 | null>(null);
  const ikDragAnchoredFootRRef = useRef<THREE.Vector3 | null>(null);
  const ikDragPoleRef = useRef<THREE.Vector3 | null>(null);
  const ikChestHeadBasisRef = useRef<TorsoOrNeckDragBasis | null>(null);

  const lastHandledSeqRef = useRef(jointAngleCommand?.seq ?? 0);
  const lastElevationSeqRef = useRef(elevationCommand?.seq ?? 0);
  const lastPosePresetSeqRef = useRef(posePresetCommand?.seq ?? 0);
  const lastResetTriggerRef = useRef(resetTrigger);
  const lastDropTriggerRef = useRef(dropToFloorTrigger);
  const lastDeselectTriggerRef = useRef(deselectTrigger);

  const hasInitializedGroundRef = useRef(false);
  const prevLimitsEnabledRef = useRef(jointLimitsEnabled);
  const prevGroundEnabledRef = useRef(groundEnabled);
  const prevGroundSnapRef = useRef(record.groundSnapEnabled);
  const prevGravityEnabledRef = useRef(gravityEnabled);
  const prevPinnedRef = useRef<readonly string[]>(record.pinnedBones);
  const prevLockedRef = useRef(record.locked);

  const groundEnabledRef = useRef(groundEnabled);
  const groundSnapEnabledRef = useRef(record.groundSnapEnabled);
  const gravityEnabledRef = useRef(gravityEnabled);
  const pinnedBonesRef = useRef<readonly string[]>(record.pinnedBones);
  const lockedRef = useRef(record.locked);
  const jointLimitsEnabledRef = useRef(jointLimitsEnabled);
  const isActiveRef = useRef(isActive);
  const selectedBoneNameRef = useRef<string | null>(selectedBoneName);
  const selectedIKHandleRef = useRef<IKHandleId | null>(selectedIKHandle);
  const activePresetRef = useRef<CameraPreset>(activePreset);
  const lensCurvatureRef = useRef<number>(lensCurvature);
  const ikPinFeetRef = useRef<boolean>(ikPinFeet);
  const ikLockBodyRef = useRef<boolean>(ikLockBody);
  const ikSwivelByHandleRef = useRef(ikSwivelByHandle);
  const proportionsRef = useRef(clampFigureProportions(record.proportions));
  const showHeadRulerRef = useRef(showHeadRuler);
  const showLandmarkPinsRef = useRef(showLandmarkPins);
  const recordVisibleRef = useRef(record.visible);

  const onSelectBoneChangeRef = useRef(onSelectBoneChange);
  const onSelectIKHandleChangeRef = useRef(onSelectIKHandleChange);
  const onPelvisLockedAttemptRef = useRef(onPelvisLockedAttempt);
  const onElevationSyncRef = useRef(onElevationSync);
  const onInitialPoseSnapshotRef = useRef(onInitialPoseSnapshot);
  const onCommitPoseSnapshotRef = useRef(onCommitPoseSnapshot);
  const onContextualAnchorChangeRef = useRef(onContextualAnchorChange);
  const onHeadRulerMetricsChangeRef = useRef(onHeadRulerMetricsChange);
  const onLandmarkPinsChangeRef = useRef(onLandmarkPinsChange);

  const solverRef = useRef(new JointSpaceGravitySolver());
  const solverAwakeRef = useRef(false);
  const gravityMovedSinceWakeRef = useRef(false);
  const tempWorldPosRef = useRef(new THREE.Vector3());
  const anchorWorldVecRef = useRef(new THREE.Vector3());
  const figureCenterWorldVecRef = useRef(new THREE.Vector3());
  const emittedAnchorKeyRef = useRef<string | null>(null);
  const tempBoxRef = useRef(new THREE.Box3());

  groundEnabledRef.current = groundEnabled;
  groundSnapEnabledRef.current = record.groundSnapEnabled;
  gravityEnabledRef.current = gravityEnabled;
  pinnedBonesRef.current = record.pinnedBones;
  lockedRef.current = record.locked;
  jointLimitsEnabledRef.current = jointLimitsEnabled;
  isActiveRef.current = isActive;
  selectedBoneNameRef.current = selectedBoneName;
  selectedIKHandleRef.current = selectedIKHandle;
  activePresetRef.current = activePreset;
  lensCurvatureRef.current = lensCurvature;
  ikPinFeetRef.current = ikPinFeet;
  ikLockBodyRef.current = ikLockBody;
  ikSwivelByHandleRef.current = ikSwivelByHandle;
  proportionsRef.current = clampFigureProportions(record.proportions);
  showHeadRulerRef.current = showHeadRuler;
  showLandmarkPinsRef.current = showLandmarkPins;
  recordVisibleRef.current = record.visible;
  onSelectBoneChangeRef.current = onSelectBoneChange;
  onSelectIKHandleChangeRef.current = onSelectIKHandleChange;
  onPelvisLockedAttemptRef.current = onPelvisLockedAttempt;
  onElevationSyncRef.current = onElevationSync;
  onInitialPoseSnapshotRef.current = onInitialPoseSnapshot;
  onCommitPoseSnapshotRef.current = onCommitPoseSnapshot;
  onContextualAnchorChangeRef.current = onContextualAnchorChange;
  onHeadRulerMetricsChangeRef.current = onHeadRulerMetricsChange;
  onLandmarkPinsChangeRef.current = onLandmarkPinsChange;

  const { camera, size, invalidate } = useThree();

  const notanGradientTex = useMemo(() => createNotanGradientTexture(0.5), []);

  useEffect(() => {
    return () => {
      notanGradientTex.dispose();
    };
  }, [notanGradientTex]);

  useEffect(() => {
    updateNotanGradientTexture(notanGradientTex, notanSplit);
    invalidate();
  }, [notanGradientTex, notanSplit, invalidate]);

  const instance = useMemo<ClonedInstanceData>(() => {
    const clonedScene = SkeletonUtils.clone(template.scene) as THREE.Group;
    const modelSpec = MODEL_CATALOG[template.modelId];
    if (modelSpec.facingYawOffset !== 0) {
      clonedScene.rotation.y = modelSpec.facingYawOffset;
    }
    clonedScene.scale.setScalar(template.fitScale);
    clonedScene.position.copy(template.sceneOffset);

    const rootGroup = new THREE.Group();
    rootGroup.name = `MannequinRoot_${initialIdRef.current}_${template.modelId}`;
    rootGroup.position.set(
      initialSpawnOffsetRef.current[0],
      1,
      initialSpawnOffsetRef.current[2]
    );
    rootGroup.add(clonedScene);
    rootGroup.updateMatrixWorld(true);

    const skinnedMeshes: THREE.SkinnedMesh[] = [];
    const materialBindings: MaterialBinding[] = [];
    const clonedMaterials: THREE.Material[] = [];
    const meshEntries: NotanMeshEntry[] = [];
    const toonMaterials: THREE.MeshToonMaterial[] = [];
    const ghostMaterials: THREE.MeshStandardMaterial[] = [];

    clonedScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      const skinnedMesh = child as THREE.SkinnedMesh;
      const isMesh = Boolean(mesh.isMesh);
      const isSkinnedMesh = Boolean(skinnedMesh.isSkinnedMesh);

      if (isMesh || isSkinnedMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (template.modelId === 'z-anatomy') {
          const zMat = createInitialZAnatomyMaterial(
            mesh.name,
            initialZAnatomyLayersRef.current
          );
          clonedMaterials.push(zMat);
          mesh.material = zMat;
        } else if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) =>
            cloneMaterialSafely(m, clonedMaterials, materialBindings)
          );
        } else if (mesh.material) {
          mesh.material = cloneMaterialSafely(
            mesh.material,
            clonedMaterials,
            materialBindings
          );
        }
        const toonMat = new THREE.MeshToonMaterial({ color: '#EFECE6' });
        const ghostMat = new THREE.MeshStandardMaterial({
          color: '#E5E7EB',
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          roughness: 0.85,
          metalness: 0.02,
        });
        toonMaterials.push(toonMat);
        ghostMaterials.push(ghostMat);
        meshEntries.push({
          mesh,
          standardMaterial: mesh.material,
          toonMaterial: toonMat,
          ghostMaterial: ghostMat,
        });
      }

      if (isSkinnedMesh) {
        // Prevent posed limbs from disappearing when moving outside the rest bounding sphere.
        skinnedMesh.frustumCulled = false;
        skinnedMeshes.push(skinnedMesh);
      }
    });

    const rigAdapter = createRigAdapter(template.modelId, clonedScene);
    const canonicalBones: CanonicalBoneEntry[] = Array.from(
      rigAdapter.bonesByCanonicalName.entries()
    ).map(([canonicalName, bone]) => ({ canonicalName, bone }));
    const morphMeshes = initClonedBodyMassMorphInstances(clonedScene);

    rootGroup.updateMatrixWorld(true);
    const restBoneLocalPositions = new Map<string, THREE.Vector3>();
    const invRootMat = rootGroup.matrixWorld.clone().invert();
    for (const entry of canonicalBones) {
      const wp = new THREE.Vector3();
      entry.bone.getWorldPosition(wp);
      restBoneLocalPositions.set(entry.canonicalName, wp.applyMatrix4(invRootMat));
    }
    let maxTPoseY = -Infinity;
    const tmpBox = new THREE.Box3();
    for (const sm of skinnedMeshes) {
      sm.computeBoundingBox();
      if (!sm.boundingBox) continue;
      tmpBox.copy(sm.boundingBox).applyMatrix4(sm.matrixWorld);
      if (tmpBox.max.y > maxTPoseY) maxTPoseY = tmpBox.max.y;
    }
    if (!Number.isFinite(maxTPoseY)) maxTPoseY = 2.0;

    const headBone = rigAdapter.bonesByCanonicalName.get('Head');
    const neckBone = rigAdapter.bonesByCanonicalName.get('neck_01');
    let baseHeadHeight = 2.0 / 7.5;
    if (headBone && neckBone) {
      const headW = new THREE.Vector3();
      const neckW = new THREE.Vector3();
      headBone.getWorldPosition(headW);
      neckBone.getWorldPosition(neckW);
      const chinApproxY = THREE.MathUtils.lerp(neckW.y, headW.y, 0.25);
      baseHeadHeight = THREE.MathUtils.clamp(
        maxTPoseY - chinApproxY,
        0.255,
        0.275
      );
    }

    rootGroup.userData.mortalMeshFigure = {
      mannequinId: initialIdRef.current,
      rigAdapter,
      skinnedMeshes,
      baseHeadHeight,
      proportions: initialProportionsRef.current,
    };

    const atelierIvoryBoneMat = createArchivalIvoryBoneMaterial();
    const atelierGessoMat = createWarmGessoMaterial(0.62);
    const atelierClayHeroicMat = createArchivalClayHeroicMaterial();

    return {
      rootGroup,
      scene: clonedScene,
      rigAdapter,
      skinnedMeshes,
      morphMeshes,
      restBoneLocalPositions,
      canonicalBones,
      bonesByName: rigAdapter.bonesByCanonicalName,
      restQuaternions: rigAdapter.canonicalRestLocalQuats,
      materialBindings,
      clonedMaterials,
      meshEntries,
      toonMaterials,
      ghostMaterials,
      atelierIvoryBoneMat,
      atelierGessoMat,
      atelierClayHeroicMat,
      baseHeadHeight,
    };
  }, [template]);

  useEffect(() => {
    return () => {
      for (const material of instance.clonedMaterials) {
        material.dispose();
      }
      for (const toonMat of instance.toonMaterials) {
        toonMat.dispose();
      }
      for (const ghostMat of instance.ghostMaterials) {
        ghostMat.dispose();
      }
      instance.atelierIvoryBoneMat.dispose();
      instance.atelierGessoMat.dispose();
      instance.atelierClayHeroicMat.dispose();
    };
  }, [instance]);

  useEffect(() => {
    if (template.modelId === 'z-anatomy') {
      const zLayers = clampZAnatomy6Layers(
        record.zAnatomy6Layers,
        record.zAnatomyLayers
      );
      for (const entry of instance.meshEntries) {
        syncZAnatomyMeshAppearance({
          mesh: entry.mesh,
          standardMaterial: entry.standardMaterial as THREE.Material,
          toonMaterial: entry.toonMaterial,
          ghostMaterial: entry.ghostMaterial,
          layers: zLayers,
          notanEnabled,
          drawingStyle: drawing.drawingStyle,
          constructiveMode: drawing.constructiveMode,
          studioTheme,
          notanGradientTex,
          clayBlend: record.zAnatomyClayBlend,
        });
      }
      invalidate();
      return;
    }

    const palette = getNotanThemePalette(studioTheme);
    const useToon = notanEnabled || drawing.drawingStyle === 'planar';
    const isConstructiveOnly = drawing.constructiveMode === 'only';
    const atelierShader = record.atelierShaderMode ?? 'off';
    const useGhost =
      atelierShader === 'off' &&
      !isConstructiveOnly &&
      !useToon &&
      drawing.constructiveMode === 'overlay' &&
      drawing.drawingStyle === 'off';
    const surfaceOpacity =
      typeof record.surfaceOpacity === 'number' &&
      Number.isFinite(record.surfaceOpacity)
        ? Math.max(0, Math.min(1, record.surfaceOpacity))
        : 1;
    const isSurfaceHidden = isConstructiveOnly || surfaceOpacity <= 0.005;
    const isSurfaceTranslucent = surfaceOpacity < 0.995;

    if (atelierShader === 'ivory-bone') {
      if (instance.atelierIvoryBoneMat.transparent !== isSurfaceTranslucent) {
        instance.atelierIvoryBoneMat.transparent = isSurfaceTranslucent;
        instance.atelierIvoryBoneMat.needsUpdate = true;
      }
      instance.atelierIvoryBoneMat.opacity = surfaceOpacity;
      instance.atelierIvoryBoneMat.depthWrite = !isSurfaceTranslucent;
    } else if (atelierShader === 'gesso-wash') {
      if (instance.atelierGessoMat.transparent !== isSurfaceTranslucent) {
        instance.atelierGessoMat.transparent = isSurfaceTranslucent;
        instance.atelierGessoMat.needsUpdate = true;
      }
      instance.atelierGessoMat.opacity = surfaceOpacity;
      instance.atelierGessoMat.depthWrite =
        !isSurfaceTranslucent || surfaceOpacity >= 0.6;
    } else if (atelierShader === 'clay-heroic') {
      if (instance.atelierClayHeroicMat.transparent !== isSurfaceTranslucent) {
        instance.atelierClayHeroicMat.transparent = isSurfaceTranslucent;
        instance.atelierClayHeroicMat.needsUpdate = true;
      }
      instance.atelierClayHeroicMat.opacity = surfaceOpacity;
      instance.atelierClayHeroicMat.depthWrite = !isSurfaceTranslucent;
    }

    for (const entry of instance.meshEntries) {
      entry.mesh.visible = !isSurfaceHidden;
      entry.mesh.renderOrder = isSurfaceTranslucent ? 4 : 0;
      if (atelierShader === 'ivory-bone') {
        entry.mesh.material = instance.atelierIvoryBoneMat;
      } else if (atelierShader === 'gesso-wash') {
        entry.mesh.material = instance.atelierGessoMat;
      } else if (atelierShader === 'clay-heroic') {
        entry.mesh.material = instance.atelierClayHeroicMat;
      } else if (useGhost) {
        entry.ghostMaterial.opacity = 0.28 * surfaceOpacity;
        entry.ghostMaterial.color.set(
          studioTheme === 'light' ? '#D1D5DB' : '#E5E7EB'
        );
        entry.mesh.material = entry.ghostMaterial;
      } else if (useToon) {
        entry.toonMaterial.color.set(palette.figureColor);
        entry.toonMaterial.gradientMap = notanGradientTex;
        entry.toonMaterial.transparent = isSurfaceTranslucent;
        entry.toonMaterial.opacity = surfaceOpacity;
        entry.toonMaterial.depthWrite = !isSurfaceTranslucent;
        entry.toonMaterial.needsUpdate = true;
        entry.mesh.material = entry.toonMaterial;
      } else {
        const mats = Array.isArray(entry.standardMaterial)
          ? entry.standardMaterial
          : [entry.standardMaterial];
        for (const m of mats) {
          if (
            m.transparent !== isSurfaceTranslucent ||
            Math.abs(m.opacity - surfaceOpacity) > 0.005 ||
            m.depthWrite !== !isSurfaceTranslucent
          ) {
            m.transparent = isSurfaceTranslucent;
            m.opacity = surfaceOpacity;
            m.depthWrite = !isSurfaceTranslucent;
            m.needsUpdate = true;
          }
        }
        entry.mesh.material = entry.standardMaterial;
      }
    }
    invalidate();
  }, [
    notanEnabled,
    drawing.drawingStyle,
    drawing.constructiveMode,
    record.surfaceOpacity,
    record.atelierShaderMode,
    record.zAnatomyClayBlend,
    record.zAnatomy6Layers,
    record.zAnatomyLayers,
    template.modelId,
    studioTheme,
    instance,
    notanGradientTex,
    invalidate,
  ]);

  useEffect(() => {
    if (template.modelId === 'z-anatomy') return;
    const spec = MANNEQUIN_FINISHES[record.finish];
    for (const binding of instance.materialBindings) {
      if (record.finish === 'classic') {
        binding.material.color.copy(binding.originalColor);
        binding.material.roughness = binding.originalRoughness;
      } else if (binding.role === 'joint') {
        if (spec.jointsColor) {
          binding.material.color.set(spec.jointsColor);
        }
        binding.material.roughness = spec.roughness;
      } else {
        if (spec.mainColor) {
          binding.material.color.set(spec.mainColor);
        }
        binding.material.roughness = spec.roughness;
      }
    }
    invalidate();
  }, [record.finish, template.modelId, instance, invalidate]);

  useEffect(() => {
    instance.rootGroup.visible = record.visible;
    invalidate();
  }, [record.visible, instance, invalidate]);

  const pinnedSet = useMemo(
    () => new Set(record.pinnedBones),
    [record.pinnedBones]
  );

  const visibleBones = useMemo(() => {
    if (
      !isActive ||
      record.locked ||
      !record.visible ||
      controlMode !== 'fk' ||
      jointsDisplay === 'hidden'
    ) {
      return [];
    }
    if (jointsDisplay === 'core') {
      return instance.canonicalBones.filter((entry) =>
        isCoreBoneName(entry.canonicalName)
      );
    }
    return instance.canonicalBones;
  }, [
    instance,
    isActive,
    record.locked,
    record.visible,
    controlMode,
    jointsDisplay,
  ]);

  const selectedSpec = useMemo(
    () => (selectedBoneName ? getJointSpec(selectedBoneName) : null),
    [selectedBoneName]
  );

  const computeSkinnedBounds = useCallback((): {
    minY: number;
    maxY: number;
    minX: number;
    maxX: number;
  } => {
    if (instance.skinnedMeshes.length === 0) {
      return { minY: 0, maxY: 2, minX: -0.5, maxX: 0.5 };
    }

    instance.rootGroup.updateMatrixWorld(true);
    const meshBox = tempBoxRef.current;
    let minY = Infinity;
    let maxY = -Infinity;
    let minX = Infinity;
    let maxX = -Infinity;

    const visibleSkinned = instance.skinnedMeshes.filter((sm) => sm.visible);
    const activeSkinned =
      visibleSkinned.length > 0 ? visibleSkinned : instance.skinnedMeshes;

    for (const skinnedMesh of activeSkinned) {
      skinnedMesh.computeBoundingBox();
      if (!skinnedMesh.boundingBox) continue;
      meshBox
        .copy(skinnedMesh.boundingBox)
        .applyMatrix4(skinnedMesh.matrixWorld);
      if (meshBox.min.y < minY) minY = meshBox.min.y;
      if (meshBox.max.y > maxY) maxY = meshBox.max.y;
      if (meshBox.min.x < minX) minX = meshBox.min.x;
      if (meshBox.max.x > maxX) maxX = meshBox.max.x;
    }

    return {
      minY: Number.isFinite(minY) ? minY : 0,
      maxY: Number.isFinite(maxY) ? maxY : 2,
      minX: Number.isFinite(minX) ? minX : -0.5,
      maxX: Number.isFinite(maxX) ? maxX : 0.5,
    };
  }, [instance]);

  const computeSkinnedMinY = useCallback((): number => {
    return computeSkinnedBounds().minY;
  }, [computeSkinnedBounds]);

  const emitHeadRulerMetrics = useCallback(() => {
    if (
      !isActiveRef.current ||
      !showHeadRulerRef.current ||
      !recordVisibleRef.current
    ) {
      if (lastRulerEmitKeyRef.current !== '') {
        lastRulerEmitKeyRef.current = '';
        onHeadRulerMetricsChangeRef.current(null);
      }
      return;
    }

    const bounds = computeSkinnedBounds();
    const standingHeightMeters = Math.max(0.4, bounds.maxY - bounds.minY);
    const headHeightMeters = Math.max(
      0.12,
      instance.baseHeadHeight * proportionsRef.current.headScale
    );
    const headCount = standingHeightMeters / headHeightMeters;

    const rulerWorldX = bounds.maxX + 0.18;
    const rulerWorldZ = instance.rootGroup.position.z;
    const topProj = projectWorldPointToScreen(
      new THREE.Vector3(rulerWorldX, bounds.maxY, rulerWorldZ),
      camera,
      size.width,
      size.height,
      activePresetRef.current,
      lensCurvatureRef.current
    );
    const bottomProj = projectWorldPointToScreen(
      new THREE.Vector3(rulerWorldX, bounds.minY, rulerWorldZ),
      camera,
      size.width,
      size.height,
      activePresetRef.current,
      lensCurvatureRef.current
    );

    const ticks: HeadRulerTick[] = [
      {
        headIndex: 0,
        label: '0H',
        screenX: Math.round(topProj.screenX * 2) / 2,
        screenY: Math.round(topProj.screenY * 2) / 2,
        isMajor: true,
      },
    ];

    const wholeHeads = Math.floor(headCount);
    for (let k = 1; k <= wholeHeads && k <= 12; k += 1) {
      const worldY = bounds.maxY - k * headHeightMeters;
      const p = projectWorldPointToScreen(
        new THREE.Vector3(rulerWorldX, worldY, rulerWorldZ),
        camera,
        size.width,
        size.height,
        activePresetRef.current,
        lensCurvatureRef.current
      );
      ticks.push({
        headIndex: k,
        label: `${k}H`,
        screenX: Math.round(p.screenX * 2) / 2,
        screenY: Math.round(p.screenY * 2) / 2,
        isMajor: k === 1 || k % 2 === 0,
      });
    }

    if (headCount - wholeHeads >= 0.12) {
      ticks.push({
        headIndex: 99,
        label: `${headCount.toFixed(1)}H`,
        screenX: Math.round(bottomProj.screenX * 2) / 2,
        screenY: Math.round(bottomProj.screenY * 2) / 2,
        isMajor: true,
      });
    }

    const anchorX = Math.round(topProj.screenX * 2) / 2;
    const topY = Math.round(topProj.screenY * 2) / 2;
    const bottomY = Math.round(bottomProj.screenY * 2) / 2;
    const roundedHeads = headCount.toFixed(1);
    const key = `${anchorX}:${topY}:${bottomY}:${roundedHeads}:${Math.round(standingHeightMeters * 100)}:${ticks.length}`;
    if (key === lastRulerEmitKeyRef.current) return;
    lastRulerEmitKeyRef.current = key;

    onHeadRulerMetricsChangeRef.current({
      visible: true,
      headCount,
      headHeightMeters,
      standingHeightMeters,
      anchorX,
      topY,
      bottomY,
      ticks,
    });
  }, [instance, computeSkinnedBounds, camera, size.width, size.height]);

  const emitLandmarkPins = useCallback(() => {
    const notify = onLandmarkPinsChangeRef.current;
    if (!notify) return;

    if (
      !isActiveRef.current ||
      !showLandmarkPinsRef.current ||
      !recordVisibleRef.current
    ) {
      if (lastPinsEmitKeyRef.current !== '') {
        lastPinsEmitKeyRef.current = '';
        notify([]);
      }
      return;
    }

    instance.rootGroup.updateMatrixWorld(true);
    const data = computeConstructiveFigureData({
      mannequinId: record.id,
      rigAdapter: instance.rigAdapter,
      baseHeadHeight: instance.baseHeadHeight,
      proportions: proportionsRef.current,
      groundY: 0,
    });
    const byId = new Map(data.landmarks.map((lm) => [lm.id, lm]));
    const pins: ProjectedLandmarkPin[] = [];
    const camPos = camera.position;

    for (const spec of LANDMARK_PIN_SPECS) {
      let chosen = byId.get(spec.candidates[0]);
      if (spec.candidates.length > 1) {
        let bestDist = Infinity;
        for (const candId of spec.candidates) {
          const item = byId.get(candId);
          if (!item) continue;
          const d = item.position.distanceToSquared(camPos);
          if (d < bestDist) {
            bestDist = d;
            chosen = item;
          }
        }
      }
      if (!chosen) continue;

      const proj = projectWorldPointToScreen(
        chosen.position,
        camera,
        size.width,
        size.height,
        activePresetRef.current,
        lensCurvatureRef.current
      );
      const sx = Math.round(proj.screenX);
      const sy = Math.round(proj.screenY);
      const inBounds =
        proj.visible &&
        sx >= 10 &&
        sx <= size.width - 10 &&
        sy >= 10 &&
        sy <= size.height - 10;

      pins.push({
        id: chosen.id,
        groupId: spec.groupId,
        number: spec.number,
        label: spec.label,
        screenX: sx,
        screenY: sy,
        visible: inBounds,
      });
    }

    const key = pins
      .map((p) => `${p.id}:${p.screenX}:${p.screenY}:${p.visible ? 1 : 0}`)
      .join('|');
    if (key === lastPinsEmitKeyRef.current) return;
    lastPinsEmitKeyRef.current = key;
    notify(pins);
  }, [instance, record.id, camera, size.width, size.height]);

  const syncHitboxPositions = useCallback(() => {
    instance.rootGroup.updateMatrixWorld(true);
    const tempVec = tempWorldPosRef.current;

    for (const entry of instance.canonicalBones) {
      const hitboxObj = hitboxRefs.current.get(entry.canonicalName);
      if (hitboxObj) {
        entry.bone.getWorldPosition(tempVec);
        hitboxObj.position.copy(tempVec);
      }
    }

    for (const handleId of IK_HANDLE_ORDER) {
      const handleGroup = ikHandleRefs.current.get(handleId);
      if (handleGroup && getIKHandleWorldAnchor(handleId, instance.bonesByName, tempVec)) {
        handleGroup.position.copy(tempVec);
      }
    }

    const activeIK = selectedIKHandleRef.current;
    if (activeIK && !ikDraggingRef.current) {
      if (getIKHandleWorldAnchor(activeIK, instance.bonesByName, tempVec)) {
        ikProxyRef.current.position.copy(tempVec);
        ikProxyRef.current.updateMatrixWorld(true);
      }
    }

    constructiveOverlayRef.current?.sync();
    planarHeadOverlayRef.current?.sync();
    emitHeadRulerMetrics();
    emitLandmarkPins();
    invalidate();
  }, [instance, emitHeadRulerMetrics, emitLandmarkPins, invalidate]);

  const recomputeGroundOffset = useCallback(
    (targetElevationY = 0) => {
      const minY = computeSkinnedMinY();
      const deltaY = targetElevationY - minY;
      instance.rootGroup.position.y += deltaY;
      instance.rootGroup.updateMatrixWorld(true);
      onElevationSyncRef.current(record.id, round2(targetElevationY));
      syncHitboxPositions();
    },
    [instance, record.id, computeSkinnedMinY, syncHitboxPositions]
  );

  const captureSnapshot = useCallback((): PoseSnapshot => {
    instance.rootGroup.updateMatrixWorld(true);
    const bones = instance.rigAdapter.captureCanonicalSnapshotBones();

    return {
      bones,
      rootPosition: [
        instance.rootGroup.position.x,
        instance.rootGroup.position.y,
        instance.rootGroup.position.z,
      ],
      elevationY: round2(computeSkinnedMinY()),
      groundEnabled: groundEnabledRef.current,
      groundSnapEnabled: groundSnapEnabledRef.current,
      pinnedBones: [...pinnedBonesRef.current],
      proportions: instance.rigAdapter.getActiveProportions(),
    };
  }, [instance, computeSkinnedMinY]);

  const applySnapshot = useCallback(
    (
      snapshot: PoseSnapshot,
      options?: { recomputeGroundIfSnapped?: boolean }
    ): PoseSnapshot | null => {
      if (lockedRef.current) return null;

      prevGroundEnabledRef.current = snapshot.groundEnabled;
      prevGroundSnapRef.current = snapshot.groundSnapEnabled;
      prevPinnedRef.current = snapshot.pinnedBones;
      groundEnabledRef.current = snapshot.groundEnabled;
      groundSnapEnabledRef.current = snapshot.groundSnapEnabled;
      pinnedBonesRef.current = snapshot.pinnedBones;

      const restoredProps = clampFigureProportions(
        snapshot.proportions ?? proportionsRef.current
      );
      lastAppliedProportionsRef.current = restoredProps;
      proportionsRef.current = restoredProps;
      if (instance.rootGroup.userData.mortalMeshFigure) {
        instance.rootGroup.userData.mortalMeshFigure.proportions = restoredProps;
      }

      solverRef.current.sleepAll();
      solverAwakeRef.current = false;
      gravityMovedSinceWakeRef.current = false;

      instance.rigAdapter.applyCanonicalSnapshotBones(snapshot.bones);
      instance.rigAdapter.applyProportions(restoredProps);

      instance.rootGroup.position.set(
        snapshot.rootPosition[0],
        snapshot.rootPosition[1],
        snapshot.rootPosition[2]
      );
      instance.rootGroup.updateMatrixWorld(true);

      if (
        options?.recomputeGroundIfSnapped &&
        snapshot.groundEnabled &&
        snapshot.groundSnapEnabled
      ) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }

      const activeBoneName = selectedBoneNameRef.current;
      if (
        activeBoneName &&
        isActiveRef.current &&
        instance.rigAdapter.hasJoint(activeBoneName)
      ) {
        const spec = getJointSpec(activeBoneName);
        const currentAngles = instance.rigAdapter.readCanonicalAngles(
          activeBoneName,
          spec
        );
        onSelectBoneChangeRef.current(activeBoneName, currentAngles);
      }

      invalidate();
      return captureSnapshot();
    },
    [
      instance,
      record.id,
      captureSnapshot,
      computeSkinnedMinY,
      recomputeGroundOffset,
      syncHitboxPositions,
      invalidate,
    ]
  );

  const mirrorCurrentPose = useCallback((): PoseSnapshot | null => {
    if (lockedRef.current) return null;

    const current = captureSnapshot();
    const mirrored = mirrorPoseSnapshot(current, instance.restQuaternions);
    // Preserve this figure's staged X offset while mirroring limbs across its own midline.
    mirrored.rootPosition[0] = current.rootPosition[0];
    return applySnapshot(mirrored, { recomputeGroundIfSnapped: true });
  }, [instance, captureSnapshot, applySnapshot]);

  const applyReconstructedPose = useCallback(
    (
      snapshot: PoseSnapshot,
      options?: { preserveRootXZ?: boolean }
    ): PoseSnapshot | null => {
      if (lockedRef.current) return null;

      ikSwivelByHandleRef.current = {
        hand_l: 0,
        hand_r: 0,
        foot_l: 0,
        foot_r: 0,
      };

      const preserveRootXZ = options?.preserveRootXZ ?? true;
      const mergedSnapshot: PoseSnapshot = {
        ...snapshot,
        bones: { ...snapshot.bones },
        rootPosition: [
          preserveRootXZ ? instance.rootGroup.position.x : snapshot.rootPosition[0],
          snapshot.rootPosition[1],
          preserveRootXZ ? instance.rootGroup.position.z : snapshot.rootPosition[2],
        ],
        groundEnabled: groundEnabledRef.current,
        groundSnapEnabled: groundSnapEnabledRef.current,
        pinnedBones: [...pinnedBonesRef.current],
        proportions: clampFigureProportions(proportionsRef.current),
      };

      const applied = applySnapshot(mergedSnapshot, {
        recomputeGroundIfSnapped: true,
      });

      const activeHandle = selectedIKHandleRef.current;
      if (applied && activeHandle) {
        const handleBone = instance.bonesByName.get(activeHandle);
        if (handleBone) {
          instance.rootGroup.updateMatrixWorld(true);
          handleBone.getWorldPosition(ikProxyRef.current.position);
          ikProxyRef.current.updateMatrixWorld(true);
        }
      }

      return applied;
    },
    [instance, applySnapshot]
  );

  const applyHandGesture = useCallback(
    (side: HandSide, gestureId: HandGestureId): PoseSnapshot | null => {
      if (lockedRef.current || !instance.rigAdapter.hasFingerBones) return null;

      const targets = buildHandGestureBones(side, gestureId);
      const limitsOn = jointLimitsEnabledRef.current;

      for (const [boneName, rawAngles] of Object.entries(targets)) {
        if (!instance.rigAdapter.hasJoint(boneName)) continue;
        const spec = getJointSpec(boneName);
        const clamped = clampJointAngles(rawAngles, spec, limitsOn);
        instance.rigAdapter.applyCanonicalAngles(boneName, clamped, spec.order);
      }

      instance.rootGroup.updateMatrixWorld(true);
      syncHitboxPositions();
      invalidate();
      return captureSnapshot();
    },
    [instance, captureSnapshot, syncHitboxPositions, invalidate]
  );

  const mirrorHandGesture = useCallback(
    (fromSide: HandSide): PoseSnapshot | null => {
      if (lockedRef.current || !instance.rigAdapter.hasFingerBones) return null;

      const limitsOn = jointLimitsEnabledRef.current;
      const srcBoneNames = getHandFingerBoneNames(fromSide);

      for (const srcName of srcBoneNames) {
        const dstName = getMirroredBoneName(srcName);
        if (
          !instance.rigAdapter.hasJoint(srcName) ||
          !instance.rigAdapter.hasJoint(dstName)
        ) {
          continue;
        }

        const srcSpec = getJointSpec(srcName);
        const dstSpec = getJointSpec(dstName);
        const srcDeg = instance.rigAdapter.readCanonicalAngles(
          srcName,
          srcSpec,
          false
        );
        const mirroredRaw: JointAngles = {
          x: srcDeg.x,
          y: -srcDeg.y,
          z: -srcDeg.z,
        };
        const clamped = clampJointAngles(mirroredRaw, dstSpec, limitsOn);
        instance.rigAdapter.applyCanonicalAngles(dstName, clamped, dstSpec.order);
      }

      instance.rootGroup.updateMatrixWorld(true);
      syncHitboxPositions();
      invalidate();
      return captureSnapshot();
    },
    [instance, captureSnapshot, syncHitboxPositions, invalidate]
  );

  const getHandGestureId = useCallback(
    (side: HandSide): HandGestureId | null => {
      if (!instance.rigAdapter.hasFingerBones) return null;
      return detectMatchingHandGesture(side, (boneName) => {
        if (!instance.rigAdapter.hasJoint(boneName)) return null;
        return instance.rigAdapter.readCanonicalAngles(
          boneName,
          getJointSpec(boneName),
          false
        );
      });
    },
    [instance]
  );

  const applyIKSwivel = useCallback(
    (
      handleId: LimbIKHandleId,
      swivelDeg: number,
      commitHistory = false
    ): PoseSnapshot | null => {
      if (lockedRef.current) return null;
      const endBone = instance.bonesByName.get(handleId);
      if (!endBone) return null;

      instance.rootGroup.updateMatrixWorld(true);
      const targetWorldPos = new THREE.Vector3();
      endBone.getWorldPosition(targetWorldPos);

      const res = solveLimbIK({
        handleId,
        targetWorldPos,
        rootGroup: instance.rootGroup,
        bonesByName: instance.bonesByName,
        restQuaternions: instance.restQuaternions,
        rigAdapter: instance.rigAdapter,
        jointLimitsEnabled: jointLimitsEnabledRef.current,
        swivelDeg,
      });

      if (!res) return null;
      solverRef.current.zeroBoneVelocity(res.upperBoneName);
      solverRef.current.zeroBoneVelocity(res.lowerBoneName);

      let minY = computeSkinnedMinY();
      if (!ikLockBodyRef.current) {
        if (groundEnabledRef.current && minY < 0) {
          instance.rootGroup.position.y += -minY;
          instance.rootGroup.updateMatrixWorld(true);
          minY = 0;
        }
        if (record.groundSnapEnabled) {
          recomputeGroundOffset(0);
        } else {
          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(minY));
        }
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(minY));
      }

      const endPos = new THREE.Vector3();
      endBone.getWorldPosition(endPos);
      ikProxyRef.current.position.copy(endPos);
      ikProxyRef.current.updateMatrixWorld(true);
      invalidate();

      const snap = captureSnapshot();
      if (commitHistory) {
        onCommitPoseSnapshotRef.current(record.id, snap);
      }
      return snap;
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      computeSkinnedMinY,
      recomputeGroundOffset,
      syncHitboxPositions,
      captureSnapshot,
      invalidate,
    ]
  );

  const resetIKLimb = useCallback(
    (handleId: IKHandleId): PoseSnapshot | null => {
      if (lockedRef.current) return null;
      if (handleId === 'pelvis') {
        if (ikLockBodyRef.current) {
          onPelvisLockedAttemptRef.current?.();
          return null;
        }
        for (const legBone of [
          'thigh_l',
          'calf_l',
          'foot_l',
          'thigh_r',
          'calf_r',
          'foot_r',
        ]) {
          if (instance.rigAdapter.hasJoint(legBone)) {
            const spec = getJointSpec(legBone);
            instance.rigAdapter.applyCanonicalAngles(
              legBone,
              ZERO_JOINT_ANGLES,
              spec.order
            );
            solverRef.current.zeroBoneVelocity(legBone);
          }
        }
        recomputeGroundOffset(0);
      } else if (handleId === 'chest') {
        for (const spineBone of ['spine_01', 'spine_02', 'spine_03']) {
          if (instance.rigAdapter.hasJoint(spineBone)) {
            const spec = getJointSpec(spineBone);
            instance.rigAdapter.applyCanonicalAngles(
              spineBone,
              ZERO_JOINT_ANGLES,
              spec.order
            );
            solverRef.current.zeroBoneVelocity(spineBone);
          }
        }
        if (record.groundSnapEnabled && !ikLockBodyRef.current) {
          recomputeGroundOffset(0);
        } else {
          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
        }
      } else if (handleId === 'head') {
        for (const headBone of ['neck_01', 'Head']) {
          if (instance.rigAdapter.hasJoint(headBone)) {
            const spec = getJointSpec(headBone);
            instance.rigAdapter.applyCanonicalAngles(
              headBone,
              ZERO_JOINT_ANGLES,
              spec.order
            );
            solverRef.current.zeroBoneVelocity(headBone);
          }
        }
        if (record.groundSnapEnabled && !ikLockBodyRef.current) {
          recomputeGroundOffset(0);
        } else {
          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
        }
      } else {
        const chain = IK_CHAINS[handleId];
        for (const boneName of [chain.upperBone, chain.lowerBone]) {
          if (instance.rigAdapter.hasJoint(boneName)) {
            const spec = getJointSpec(boneName);
            instance.rigAdapter.applyCanonicalAngles(
              boneName,
              ZERO_JOINT_ANGLES,
              spec.order
            );
            solverRef.current.zeroBoneVelocity(boneName);
          }
        }
        if (record.groundSnapEnabled && !ikLockBodyRef.current) {
          recomputeGroundOffset(0);
        } else {
          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
        }
      }

      instance.rootGroup.updateMatrixWorld(true);
      getIKHandleWorldAnchor(
        handleId,
        instance.bonesByName,
        ikProxyRef.current.position
      );
      ikProxyRef.current.updateMatrixWorld(true);

      invalidate();
      const snap = captureSnapshot();
      onCommitPoseSnapshotRef.current(record.id, snap);
      return snap;
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      recomputeGroundOffset,
      syncHitboxPositions,
      computeSkinnedMinY,
      captureSnapshot,
      invalidate,
    ]
  );

  const plantFootIK = useCallback(
    (handleId: 'foot_l' | 'foot_r'): PoseSnapshot | null => {
      if (lockedRef.current) return null;
      const footBone = instance.bonesByName.get(handleId);
      if (!footBone) return null;

      instance.rootGroup.updateMatrixWorld(true);
      const curPos = new THREE.Vector3();
      footBone.getWorldPosition(curPos);

      const swivelDeg = ikSwivelByHandleRef.current[handleId] ?? 0;
      const targetPos = new THREE.Vector3(curPos.x, 0.06, curPos.z);

      let res = solveLimbIK({
        handleId,
        targetWorldPos: targetPos,
        rootGroup: instance.rootGroup,
        bonesByName: instance.bonesByName,
        restQuaternions: instance.restQuaternions,
        rigAdapter: instance.rigAdapter,
        jointLimitsEnabled: jointLimitsEnabledRef.current,
        swivelDeg,
      });

      const minY = computeSkinnedMinY();
      if (minY < -0.002) {
        targetPos.y += -minY + 0.002;
        res = solveLimbIK({
          handleId,
          targetWorldPos: targetPos,
          rootGroup: instance.rootGroup,
          bonesByName: instance.bonesByName,
          restQuaternions: instance.restQuaternions,
          rigAdapter: instance.rigAdapter,
          jointLimitsEnabled: jointLimitsEnabledRef.current,
          swivelDeg,
        });
      }

      if (!res) return null;
      solverRef.current.zeroBoneVelocity(res.upperBoneName);
      solverRef.current.zeroBoneVelocity(res.lowerBoneName);

      if (record.groundSnapEnabled && !ikLockBodyRef.current) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }

      instance.rootGroup.updateMatrixWorld(true);
      footBone.getWorldPosition(ikProxyRef.current.position);
      ikProxyRef.current.updateMatrixWorld(true);
      invalidate();

      const snap = captureSnapshot();
      onCommitPoseSnapshotRef.current(record.id, snap);
      return snap;
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      computeSkinnedMinY,
      recomputeGroundOffset,
      syncHitboxPositions,
      captureSnapshot,
      invalidate,
    ]
  );

  const syncProportions = useCallback(
    (
      nextProportions: FigureProportions,
      commitHistory = false
    ): PoseSnapshot | null => {
      if (lockedRef.current) return null;
      const clampedProps = clampFigureProportions(nextProportions);
      lastAppliedProportionsRef.current = clampedProps;
      proportionsRef.current = clampedProps;
      if (instance.rootGroup.userData.mortalMeshFigure) {
        instance.rootGroup.userData.mortalMeshFigure.proportions = clampedProps;
      }
      instance.rigAdapter.applyProportions(clampedProps);
      applyBodyMassMorphInfluences(instance.morphMeshes, clampedProps.bodyMass);

      if (record.groundSnapEnabled) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }
      invalidate();

      const snap = captureSnapshot();
      if (commitHistory) {
        onCommitPoseSnapshotRef.current(record.id, snap);
      }
      return snap;
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      recomputeGroundOffset,
      syncHitboxPositions,
      computeSkinnedMinY,
      captureSnapshot,
      invalidate,
    ]
  );

  const readCanonicalBoneAngles = useCallback(
    (boneName: string): JointAngles | null => {
      if (!instance.rigAdapter.hasJoint(boneName)) return null;
      return instance.rigAdapter.readCanonicalAngles(
        boneName,
        getJointSpec(boneName),
        false
      );
    },
    [instance]
  );

  const getBoneWorldPosition = useCallback(
    (boneName: string): Vec3Tuple | null => {
      const bone = instance.bonesByName.get(boneName);
      if (!bone) return null;
      instance.rootGroup.updateMatrixWorld(true);
      const v = new THREE.Vector3();
      bone.getWorldPosition(v);
      return [round2(v.x), round2(v.y), round2(v.z)];
    },
    [instance]
  );

  const getPlumbFootBalanceMeters = useCallback((): number | null => {
    instance.rootGroup.updateMatrixWorld(true);
    const data = computeConstructiveFigureData({
      mannequinId: record.id,
      rigAdapter: instance.rigAdapter,
      baseHeadHeight: instance.baseHeadHeight,
      proportions: proportionsRef.current,
      groundY: 0,
    });
    const plumbX = data.plumbLine[0].x;
    const plumbZ = data.plumbLine[0].z;
    const footNames = ['foot_l', 'foot_r', 'ball_l', 'ball_r'] as const;
    let bestDist = Infinity;
    const v = new THREE.Vector3();
    for (const fName of footNames) {
      const bone = instance.bonesByName.get(fName);
      if (!bone) continue;
      bone.getWorldPosition(v);
      const d = Math.hypot(v.x - plumbX, v.z - plumbZ);
      if (d < bestDist) bestDist = d;
    }
    return Number.isFinite(bestDist) ? round2(bestDist) : null;
  }, [instance, record.id]);

  const getSpatialEyeMetrics = useCallback(
    (flipHorizontal = false): ProjectedSpatialEyeMetrics | null => {
      const w = size.width;
      const h = size.height;
      if (w <= 0 || h <= 0) return null;

      instance.rootGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);

      const constructive = computeConstructiveFigureData({
        mannequinId: record.id,
        rigAdapter: instance.rigAdapter,
        baseHeadHeight: instance.baseHeadHeight,
        proportions: proportionsRef.current,
        groundY: 0,
      });

      const preset = activePresetRef.current;
      const curvature = lensCurvatureRef.current;

      const projectWorld = (worldPt: THREE.Vector3): [number, number] | null => {
        const res = projectWorldPointToScreen(
          worldPt,
          camera,
          w,
          h,
          preset,
          curvature
        );
        if (!res.visible || !Number.isFinite(res.screenX) || !Number.isFinite(res.screenY)) {
          return null;
        }
        const rawNx = res.screenX / w;
        const nx = flipHorizontal ? 1 - rawNx : rawNx;
        const ny = res.screenY / h;
        return [nx, ny];
      };

      const tmpVec = new THREE.Vector3();
      const projectBone = (boneName: string): [number, number] | null => {
        const bone = instance.bonesByName.get(boneName);
        if (!bone) return null;
        bone.getWorldPosition(tmpVec);
        return projectWorld(tmpVec);
      };

      const headUp = new THREE.Vector3(0, 1, 0).applyQuaternion(
        constructive.loomisHead.quaternion
      );
      const headTopWorld = constructive.loomisHead.craniumCenter
        .clone()
        .addScaledVector(headUp, constructive.loomisHead.craniumRadius * 1.05);
      const headTop = projectWorld(headTopWorld);
      const shoulderL = projectBone('upperarm_l');
      const shoulderR = projectBone('upperarm_r');
      const hipL = projectBone('thigh_l');
      const hipR = projectBone('thigh_r');
      const neckBase = projectBone('neck_01');
      const chestCenter = projectBone('spine_03') ?? projectBone('spine_02');
      const pelvisCenter = projectBone('pelvis');
      const footL = projectBone('foot_l');
      const footR = projectBone('foot_r');

      const bboxJointNames = [
        'Head',
        'neck_01',
        'spine_03',
        'upperarm_l',
        'upperarm_r',
        'lowerarm_l',
        'lowerarm_r',
        'hand_l',
        'hand_r',
        'pelvis',
        'thigh_l',
        'thigh_r',
        'calf_l',
        'calf_r',
        'foot_l',
        'foot_r',
        'ball_l',
        'ball_r',
      ];
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let ptCount = 0;

      const absorb = (pt: [number, number] | null) => {
        if (!pt) return;
        minX = Math.min(minX, pt[0]);
        minY = Math.min(minY, pt[1]);
        maxX = Math.max(maxX, pt[0]);
        maxY = Math.max(maxY, pt[1]);
        ptCount += 1;
      };
      absorb(headTop);
      for (const name of bboxJointNames) {
        absorb(projectBone(name));
      }

      // Include jaw/chin corners of Loomis head
      for (const corner of constructive.loomisHead.jawWedge.corners) {
        absorb(projectWorld(corner));
      }

      let bbox: ProjectedSpatialEyeMetrics['bbox'] = null;
      let aspectRatio: number | null = null;
      if (ptCount >= 3 && Number.isFinite(minX) && maxX > minX && maxY > minY) {
        const spanW = maxX - minX;
        const spanH = maxY - minY;
        const padW = Math.max(0.012, spanW * 0.14);
        const padH = Math.max(0.01, spanH * 0.03);
        bbox = {
          minX: Math.max(0, minX - padW),
          minY: Math.max(0, minY - padH),
          maxX: Math.min(1, maxX + padW),
          maxY: Math.min(1, maxY + padH),
        };
        aspectRatio = round2(
          ((bbox.maxX - bbox.minX) * w) / Math.max(1, (bbox.maxY - bbox.minY) * h)
        );
      }

      const signedHorizDeg = (
        a: [number, number] | null,
        b: [number, number] | null
      ): number | null => {
        if (!a || !b) return null;
        let dx = (b[0] - a[0]) * w;
        let dy = (b[1] - a[1]) * h;
        if (dx < 0) {
          dx = -dx;
          dy = -dy;
        }
        if (Math.hypot(dx, dy) < 2) return null;
        return round2((Math.atan2(dy, dx) * 180) / Math.PI);
      };

      const signedVertDeg = (
        topPt: [number, number] | null,
        botPt: [number, number] | null
      ): number | null => {
        if (!topPt || !botPt) return null;
        let dx = (botPt[0] - topPt[0]) * w;
        let dy = (botPt[1] - topPt[1]) * h;
        if (dy < 0) {
          dx = -dx;
          dy = -dy;
        }
        if (Math.hypot(dx, dy) < 2) return null;
        return round2((Math.atan2(dx, dy) * 180) / Math.PI);
      };

      return {
        viewportWidth: w,
        viewportHeight: h,
        shoulderL,
        shoulderR,
        hipL,
        hipR,
        headTop,
        neckBase,
        chestCenter,
        pelvisCenter,
        footL,
        footR,
        shoulderTiltDeg: signedHorizDeg(shoulderL, shoulderR),
        pelvisTiltDeg: signedHorizDeg(hipL, hipR),
        torsoLeanDeg: signedVertDeg(neckBase ?? chestCenter, pelvisCenter),
        bbox,
        aspectRatio,
      };
    },
    [camera, instance, record.id, size.height, size.width]
  );

  const applyPoseAnglesBatch = useCallback(
    (
      bones: Record<string, JointAngles>,
      options?: { commitHistory?: boolean; applyKineticCoupling?: boolean }
    ) => {
      const resolvedBones = instance.rigAdapter.resolvePresetBoneAngles(bones);
      for (const [boneName, rawAngles] of Object.entries(resolvedBones)) {
        if (!instance.rigAdapter.hasJoint(boneName)) continue;
        const spec = getJointSpec(boneName);
        const clamped = clampJointAngles(
          rawAngles,
          spec,
          jointLimitsEnabledRef.current
        );
        instance.rigAdapter.applyCanonicalAngles(boneName, clamped, spec.order);
        solverRef.current.zeroBoneVelocity(boneName);
      }

      const shouldCouple =
        options?.applyKineticCoupling ?? couplingEnabledRef.current;
      if (shouldCouple) {
        if (bones.upperarm_l && (!bones.clavicle_l || options?.applyKineticCoupling)) {
          applyScapulohumeralCoupling(instance.rigAdapter, 'l', {
            jointLimitsEnabled: jointLimitsEnabledRef.current,
          });
        }
        if (bones.upperarm_r && (!bones.clavicle_r || options?.applyKineticCoupling)) {
          applyScapulohumeralCoupling(instance.rigAdapter, 'r', {
            jointLimitsEnabled: jointLimitsEnabledRef.current,
          });
        }
      }

      if (instance.rigAdapter.needsProportionSync) {
        instance.rigAdapter.syncProportionScales();
      }
      instance.rootGroup.updateMatrixWorld(true);
      if (record.groundSnapEnabled) {
        recomputeGroundOffset(0);
      } else {
        const minY = computeSkinnedMinY();
        if (groundEnabled && minY < 0) {
          instance.rootGroup.position.y += -minY;
          instance.rootGroup.updateMatrixWorld(true);
        }
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }
      invalidate();
      if (options?.commitHistory) {
        onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
      }
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      groundEnabled,
      recomputeGroundOffset,
      computeSkinnedMinY,
      syncHitboxPositions,
      captureSnapshot,
      invalidate,
    ]
  );

  const getProjected28Landmarks = useCallback(
    (flipHorizontal = false) => {
      const w = size.width;
      const h = size.height;
      if (w <= 0 || h <= 0) return [];
      instance.rootGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      const data = computeConstructiveFigureData({
        mannequinId: record.id,
        rigAdapter: instance.rigAdapter,
        baseHeadHeight: instance.baseHeadHeight,
        proportions: proportionsRef.current,
        groundY: 0,
      });
      const preset = activePresetRef.current;
      const curvature = lensCurvatureRef.current;
      return data.landmarks
        .slice()
        .sort((a, b) => a.number - b.number)
        .map((lm) => {
          const proj = projectWorldPointToScreen(
            lm.position,
            camera,
            w,
            h,
            preset,
            curvature
          );
          const finite =
            proj.visible &&
            Number.isFinite(proj.screenX) &&
            Number.isFinite(proj.screenY);
          const rawNx = finite ? proj.screenX / w : 0.5;
          const screenX = flipHorizontal ? 1 - rawNx : rawNx;
          const screenY = finite ? proj.screenY / h : 0.5;
          return {
            number: lm.number,
            id: lm.id,
            label: lm.label,
            view: lm.view,
            screenX: Number.isFinite(screenX) ? round2(screenX * 1000) / 1000 : 0.5,
            screenY: Number.isFinite(screenY) ? round2(screenY * 1000) / 1000 : 0.5,
            visible: finite,
          };
        });
    },
    [camera, instance, record.id, size.height, size.width]
  );

  const projectWorldPoints = useCallback(
    (
      points: Array<{ id: string; worldPos: Vec3Tuple }>,
      flipHorizontal = false
    ) => {
      const w = size.width;
      const h = size.height;
      if (w <= 0 || h <= 0) return [];
      camera.updateMatrixWorld(true);
      const preset = activePresetRef.current;
      const curvature = lensCurvatureRef.current;
      const tmp = new THREE.Vector3();
      return points.map((pt) => {
        tmp.set(pt.worldPos[0], pt.worldPos[1], pt.worldPos[2]);
        const proj = projectWorldPointToScreen(
          tmp,
          camera,
          w,
          h,
          preset,
          curvature
        );
        const finite =
          proj.visible &&
          Number.isFinite(proj.screenX) &&
          Number.isFinite(proj.screenY);
        const rawNx = finite ? proj.screenX / w : 0.5;
        const screenX = flipHorizontal ? 1 - rawNx : rawNx;
        const screenY = finite ? proj.screenY / h : 0.5;
        const depth = finite ? round2(tmp.distanceTo(camera.position)) : 99;
        return {
          id: pt.id,
          screenX: Number.isFinite(screenX) ? round2(screenX * 1000) / 1000 : 0.5,
          screenY: Number.isFinite(screenY) ? round2(screenY * 1000) / 1000 : 0.5,
          visible: finite,
          depth,
        };
      });
    },
    [camera, size.height, size.width]
  );

  const sampleMeshEnvelope = useCallback(
    (
      segments: ReadonlyArray<{
        id: string;
        startBone: string;
        endBone: string;
        uMin?: number;
        uMax?: number;
        maxWorldRadius?: number;
      }>,
      flipHorizontal = false
    ): PoseMeshEnvelope | null => {
      const w = size.width;
      const h = size.height;
      if (w <= 0 || h <= 0 || instance.skinnedMeshes.length === 0) return null;

      instance.rootGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);

      const preset = activePresetRef.current;
      const curvature = lensCurvatureRef.current;
      const visibleMeshes = instance.skinnedMeshes.filter((sm) => sm.visible);
      const activeMeshes =
        visibleMeshes.length > 0 ? visibleMeshes : instance.skinnedMeshes;

      let totalVerts = 0;
      for (const sm of activeMeshes) {
        totalVerts += sm.geometry.getAttribute('position')?.count ?? 0;
      }
      if (totalVerts === 0) return null;

      const stride = Math.max(1, Math.floor(totalVerts / 1500));
      const sampledWorld: THREE.Vector3[] = [];
      const tmpV = new THREE.Vector3();
      const headBone = instance.bonesByName.get('Head');
      const headBonePos = headBone ? new THREE.Vector3() : null;
      if (headBone && headBonePos) {
        headBone.getWorldPosition(headBonePos);
      }

      let headCrownW: THREE.Vector3 | null = null;
      let overallCrownW = new THREE.Vector3(0, -Infinity, 0);
      let soleW = new THREE.Vector3(0, Infinity, 0);

      for (const sm of activeMeshes) {
        const count = sm.geometry.getAttribute('position')?.count ?? 0;
        if (count === 0) continue;
        const meshStride = count < 900 ? Math.max(1, Math.floor(count / 120)) : stride;
        for (let i = 0; i < count; i += meshStride) {
          sm.getVertexPosition(i, tmpV);
          tmpV.applyMatrix4(sm.matrixWorld);
          if (!Number.isFinite(tmpV.x) || !Number.isFinite(tmpV.y) || !Number.isFinite(tmpV.z)) {
            continue;
          }
          const copy = tmpV.clone();
          sampledWorld.push(copy);
          if (copy.y > overallCrownW.y) overallCrownW = copy;
          if (
            headBonePos &&
            copy.distanceTo(headBonePos) <= 0.28 &&
            (!headCrownW || copy.y > headCrownW.y)
          ) {
            headCrownW = copy;
          }
          if (copy.y < soleW.y) soleW = copy;
        }
      }

      const crownW = headCrownW ?? overallCrownW;
      if (sampledWorld.length === 0 || !Number.isFinite(crownW.y) || !Number.isFinite(soleW.y)) {
        return null;
      }

      const projPt = (v: THREE.Vector3) => {
        const p = projectWorldPointToScreen(v, camera, w, h, preset, curvature);
        const nx = p.visible && Number.isFinite(p.screenX) ? p.screenX / w : 0.5;
        const sx = (flipHorizontal ? 1 - nx : nx) * w;
        const sy = p.visible && Number.isFinite(p.screenY) ? p.screenY : h * 0.5;
        return {
          x: sx,
          y: sy,
          depth: v.distanceTo(camera.position),
          visible: p.visible,
        };
      };

      const crownProj = projPt(crownW);
      const soleProj = projPt(soleW);
      let bboxMinX = Infinity;
      let bboxMaxX = -Infinity;
      let bboxMinY = crownProj.y;
      let bboxMaxY = soleProj.y;

      const camMat = camera.matrixWorld.elements;
      const camRight = new THREE.Vector3(camMat[0], camMat[1], camMat[2]).normalize();
      const camFwd = new THREE.Vector3(-camMat[8], -camMat[9], -camMat[10]).normalize();

      const sections: Record<string, MeshCrossSectionSample> = {};
      const segVec = new THREE.Vector3();
      const segAxis = new THREE.Vector3();
      const perp3D = new THREE.Vector3();
      const diff = new THREE.Vector3();
      const axialPt = new THREE.Vector3();
      const perpVec = new THREE.Vector3();

      for (const seg of segments) {
        const bA = instance.bonesByName.get(seg.startBone);
        const bB = instance.bonesByName.get(seg.endBone);
        if (!bA || !bB) continue;

        const wA = new THREE.Vector3();
        const wB = new THREE.Vector3();
        bA.getWorldPosition(wA);
        bB.getWorldPosition(wB);

        segVec.subVectors(wB, wA);
        const segLen = Math.max(0.02, segVec.length());
        segAxis.copy(segVec).divideScalar(segLen);

        perp3D.crossVectors(segAxis, camFwd);
        if (perp3D.lengthSq() < 1e-5) {
          perp3D.copy(camRight);
        } else {
          perp3D.normalize();
          if (perp3D.dot(camRight) < 0) perp3D.negate();
        }

        const uMin = seg.uMin ?? 0.12;
        const uMax = seg.uMax ?? 0.88;
        const maxR = seg.maxWorldRadius ?? 0.36;

        let minDot = Infinity;
        let maxDot = -Infinity;
        let maxDepth = 0.04;
        let minWorldPt: THREE.Vector3 | null = null;
        let maxWorldPt: THREE.Vector3 | null = null;
        let hitCount = 0;

        for (const p of sampledWorld) {
          diff.subVectors(p, wA);
          const u = diff.dot(segAxis) / segLen;
          if (u < uMin || u > uMax) continue;
          axialPt.copy(wA).addScaledVector(segAxis, u * segLen);
          perpVec.subVectors(p, axialPt);
          const radialLen = perpVec.length();
          if (radialLen > maxR) continue;
          hitCount += 1;
          const dPerp = perpVec.dot(perp3D);
          if (dPerp < minDot) {
            minDot = dPerp;
            minWorldPt = p;
          }
          if (dPerp > maxDot) {
            maxDot = dPerp;
            maxWorldPt = p;
          }
          const dFwd = Math.abs(perpVec.dot(camFwd));
          if (dFwd > maxDepth) maxDepth = dFwd;
        }

        const midU = Math.max(0, Math.min(1.5, 0.5 * (uMin + uMax)));
        const midWorld = wA.clone().addScaledVector(segAxis, midU * segLen);
        const fallbackHW = Math.min(0.14, maxR * 0.45);
        const leftW =
          minWorldPt ?? midWorld.clone().addScaledVector(perp3D, -fallbackHW);
        const rightW =
          maxWorldPt ?? midWorld.clone().addScaledVector(perp3D, fallbackHW);

        const cP = projPt(midWorld);
        const lP = projPt(leftW);
        const rP = projPt(rightW);
        bboxMinX = Math.min(bboxMinX, lP.x, rP.x, cP.x);
        bboxMaxX = Math.max(bboxMaxX, lP.x, rP.x, cP.x);
        bboxMinY = Math.min(bboxMinY, lP.y, rP.y, cP.y);
        bboxMaxY = Math.max(bboxMaxY, lP.y, rP.y, cP.y);

        const halfW =
          hitCount >= 2 && Number.isFinite(minDot) && Number.isFinite(maxDot)
            ? Math.max(0.025, (maxDot - minDot) * 0.5)
            : fallbackHW;

        sections[seg.id] = {
          id: seg.id,
          centerX: cP.x,
          centerY: cP.y,
          centerDepth: cP.depth,
          leftX: Math.min(lP.x, rP.x),
          leftY: lP.x <= rP.x ? lP.y : rP.y,
          rightX: Math.max(lP.x, rP.x),
          rightY: lP.x <= rP.x ? rP.y : lP.y,
          worldHalfWidth: halfW,
          worldHalfDepth: Math.max(0.03, Math.min(maxR * 0.85, maxDepth)),
          sampleCount: hitCount,
        };
      }

      return {
        crownWorldPos: [crownW.x, crownW.y, crownW.z],
        soleWorldPos: [soleW.x, soleW.y, soleW.z],
        crownScreenY: crownProj.y,
        soleScreenY: soleProj.y,
        bboxMinX: Number.isFinite(bboxMinX) ? bboxMinX : 0,
        bboxMaxX: Number.isFinite(bboxMaxX) ? bboxMaxX : w,
        bboxMinY: Number.isFinite(bboxMinY) ? bboxMinY : 0,
        bboxMaxY: Number.isFinite(bboxMaxY) ? bboxMaxY : h,
        sections,
      };
    },
    [camera, instance, size.height, size.width]
  );

  useEffect(() => {
    onMannequinBridgeChange(record.id, {
      captureSnapshot,
      applySnapshot,
      applyReconstructedPose,
      mirrorCurrentPose,
      applyHandGesture,
      mirrorHandGesture,
      getHandGestureId,
      applyIKSwivel,
      resetIKLimb,
      plantFootIK,
      syncProportions,
      readCanonicalBoneAngles,
      getBoneWorldPosition,
      getPlumbFootBalanceMeters,
      getSpatialEyeMetrics,
      applyPoseAnglesBatch,
      getProjected28Landmarks,
      projectWorldPoints,
      sampleMeshEnvelope,
    });
    return () => onMannequinBridgeChange(record.id, null);
  }, [
    record.id,
    captureSnapshot,
    applySnapshot,
    applyReconstructedPose,
    mirrorCurrentPose,
    applyHandGesture,
    mirrorHandGesture,
    getHandGestureId,
    applyIKSwivel,
    resetIKLimb,
    plantFootIK,
    syncProportions,
    readCanonicalBoneAngles,
    getBoneWorldPosition,
    getPlumbFootBalanceMeters,
    getSpatialEyeMetrics,
    applyPoseAnglesBatch,
    getProjected28Landmarks,
    projectWorldPoints,
    sampleMeshEnvelope,
    onMannequinBridgeChange,
  ]);

  useLayoutEffect(() => {
    if (!hasInitializedGroundRef.current) {
      hasInitializedGroundRef.current = true;
      const initSnap = initialSnapshotRef.current;
      if (initSnap) {
        const initProps = clampFigureProportions(
          initSnap.proportions ?? initialProportionsRef.current
        );
        lastAppliedProportionsRef.current = initProps;
        proportionsRef.current = initProps;
        if (instance.rootGroup.userData.mortalMeshFigure) {
          instance.rootGroup.userData.mortalMeshFigure.proportions = initProps;
        }
        instance.rigAdapter.applyCanonicalSnapshotBones(initSnap.bones);
        instance.rigAdapter.applyProportions(initProps);
        const startX = initialPreserveExactPosRef.current
          ? initSnap.rootPosition[0]
          : initialSpawnOffsetRef.current[0];
        const startZ = initialPreserveExactPosRef.current
          ? initSnap.rootPosition[2]
          : initialSpawnOffsetRef.current[2];
        instance.rootGroup.position.set(startX, initSnap.rootPosition[1], startZ);
        instance.rootGroup.updateMatrixWorld(true);
        if (
          !initialPreserveExactPosRef.current &&
          !record.locked &&
          groundEnabledRef.current &&
          groundSnapEnabledRef.current
        ) {
          recomputeGroundOffset(0);
        } else {
          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
        }
      } else {
        const initProps = clampFigureProportions(initialProportionsRef.current);
        lastAppliedProportionsRef.current = initProps;
        proportionsRef.current = initProps;
        if (instance.rootGroup.userData.mortalMeshFigure) {
          instance.rootGroup.userData.mortalMeshFigure.proportions = initProps;
        }
        const initPresetId = initialPosePresetIdRef.current;
        const preset =
          initPresetId && initPresetId !== 't-pose'
            ? getPosePreset(initPresetId)
            : null;
        if (preset) {
          instance.rigAdapter.resetToTPose();
          const resolvedBones = instance.rigAdapter.resolvePresetBoneAngles(
            preset.bones
          );
          for (const [boneName, rawAngles] of Object.entries(resolvedBones)) {
            if (!instance.rigAdapter.hasJoint(boneName)) continue;
            const spec = getJointSpec(boneName);
            const clamped = clampJointAngles(rawAngles, spec, true);
            instance.rigAdapter.applyCanonicalAngles(
              boneName,
              clamped,
              spec.order
            );
          }
        }
        instance.rigAdapter.applyProportions(initProps);
        recomputeGroundOffset(preset && !preset.groundSnap ? preset.elevationY : 0);
      }

      const initialSnap = captureSnapshot();
      onInitialPoseSnapshotRef.current(record.id, initialSnap);
      return;
    }

    applyBodyMassMorphInfluences(
      instance.morphMeshes,
      clampFigureProportions(record.proportions).bodyMass
    );
    instance.rigAdapter.setShrinkInnerHead(
      Boolean(record.planarHeadEnabled) &&
        MODEL_CATALOG[template.modelId].supportsPlanarHead
    );
    syncHitboxPositions();
  }, [
    instance,
    record.id,
    record.visible,
    record.locked,
    isActive,
    jointsDisplay,
    controlMode,
    computeSkinnedMinY,
    recomputeGroundOffset,
    syncHitboxPositions,
    captureSnapshot,
  ]);

  useEffect(() => {
    const nextProps = clampFigureProportions(record.proportions);
    if (proportionsEqual(nextProps, lastAppliedProportionsRef.current)) return;

    lastAppliedProportionsRef.current = nextProps;
    proportionsRef.current = nextProps;
    if (instance.rootGroup.userData.mortalMeshFigure) {
      instance.rootGroup.userData.mortalMeshFigure.proportions = nextProps;
    }
    instance.rigAdapter.applyProportions(nextProps);
    applyBodyMassMorphInfluences(instance.morphMeshes, nextProps.bodyMass);

    if (!lockedRef.current && record.groundSnapEnabled) {
      recomputeGroundOffset(0);
    } else {
      syncHitboxPositions();
      onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
    }
    invalidate();
  }, [
    record.proportions,
    record.id,
    record.groundSnapEnabled,
    instance,
    recomputeGroundOffset,
    syncHitboxPositions,
    computeSkinnedMinY,
    invalidate,
  ]);

  useEffect(() => {
    instance.rigAdapter.setShrinkInnerHead(
      Boolean(record.planarHeadEnabled) &&
        MODEL_CATALOG[template.modelId].supportsPlanarHead
    );
    if (!lockedRef.current && record.groundSnapEnabled) {
      recomputeGroundOffset(0);
    } else {
      syncHitboxPositions();
    }
    invalidate();
  }, [
    record.planarHeadEnabled,
    record.groundSnapEnabled,
    template.modelId,
    instance,
    recomputeGroundOffset,
    syncHitboxPositions,
    invalidate,
  ]);

  useEffect(() => {
    syncHitboxPositions();
    invalidate();
  }, [
    record.zAnatomy6Layers,
    muscleInspectEnabled,
    selectedMuscleId,
    syncHitboxPositions,
    invalidate,
  ]);

  useEffect(() => {
    emitHeadRulerMetrics();
    emitLandmarkPins();
  }, [
    isActive,
    showHeadRuler,
    showLandmarkPins,
    record.visible,
    record.proportions,
    activePreset,
    lensCurvature,
    cameraRestSeq,
    size.width,
    size.height,
    emitHeadRulerMetrics,
    emitLandmarkPins,
  ]);

  useEffect(() => {
    return () => {
      if (lastRulerEmitKeyRef.current !== '') {
        lastRulerEmitKeyRef.current = '';
        onHeadRulerMetricsChangeRef.current(null);
      }
      if (lastPinsEmitKeyRef.current !== '') {
        lastPinsEmitKeyRef.current = '';
        onLandmarkPinsChangeRef.current?.([]);
      }
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      setSelectedBoneName(null);
      setHoveredBoneName(null);
      setSelectedIKHandle(null);
      setHoveredIKHandle(null);
    }
  }, [isActive]);

  useEffect(() => {
    if (!isActive) return;
    if (controlMode === 'ik') {
      setSelectedBoneName(null);
      setHoveredBoneName(null);
      onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
    } else {
      setSelectedIKHandle(null);
      setHoveredIKHandle(null);
      onSelectIKHandleChangeRef.current(null);
    }
    invalidate();
  }, [controlMode, isActive, invalidate]);

  useEffect(() => {
    if (!isActive || !selectedPropId) return;
    setSelectedBoneName(null);
    setHoveredBoneName(null);
    setSelectedIKHandle(null);
    setHoveredIKHandle(null);
    onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
    onSelectIKHandleChangeRef.current(null);
    onMoveBodyChange(false);
    invalidate();
  }, [selectedPropId, isActive, onMoveBodyChange, invalidate]);

  useEffect(() => {
    const wasLocked = prevLockedRef.current;
    prevLockedRef.current = record.locked;

    if (record.locked && !wasLocked) {
      solverRef.current.sleepAll();
      solverAwakeRef.current = false;
      gravityMovedSinceWakeRef.current = false;
      setSelectedBoneName(null);
      setHoveredBoneName(null);
      setSelectedIKHandle(null);
      setHoveredIKHandle(null);
      if (isActiveRef.current) {
        onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
        onSelectIKHandleChangeRef.current(null);
        onDraggingChange(false);
        onMoveBodyChange(false);
      }
      invalidate();
    }
  }, [record.locked, onDraggingChange, onMoveBodyChange, invalidate]);

  useEffect(() => {
    document.body.style.cursor = hoveredBoneName
      ? 'pointer'
      : hoveredIKHandle
        ? 'grab'
        : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredBoneName, hoveredIKHandle]);

  useEffect(() => {
    if (!isActive) return;
    if (jointsDisplay === 'hidden') {
      if (selectedBoneName) {
        setSelectedBoneName(null);
        setHoveredBoneName(null);
        onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
      }
      if (selectedIKHandle) {
        setSelectedIKHandle(null);
        setHoveredIKHandle(null);
        onSelectIKHandleChangeRef.current(null);
      }
      invalidate();
      return;
    }

    if (selectedBoneName) {
      const stillVisible =
        controlMode === 'fk' &&
        (jointsDisplay === 'all' ||
          (jointsDisplay === 'core' && isCoreBoneName(selectedBoneName)));
      if (!stillVisible) {
        setSelectedBoneName(null);
        setHoveredBoneName(null);
        onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
        invalidate();
      }
    }
  }, [
    isActive,
    controlMode,
    jointsDisplay,
    selectedBoneName,
    selectedIKHandle,
    invalidate,
  ]);

  useEffect(() => {
    const controls =
      transformRef.current as unknown as DraggingChangedDispatcher | null;
    if (
      !controls ||
      !isActive ||
      record.locked ||
      !record.visible ||
      !moveBodyEnabled
    ) {
      return;
    }

    const handleDraggingChanged = (event: { value: boolean }) => {
      const wasDragging = localDraggingRef.current;
      const dragging = Boolean(event.value);
      localDraggingRef.current = dragging;
      dragGuardRef.current.isDragging = dragging;

      if (!dragging) {
        dragGuardRef.current.lastDragEndTime = performance.now();
        if (wasDragging) {
          onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
        }
      }
      onDraggingChange(dragging);
      invalidate();
    };

    controls.addEventListener('dragging-changed', handleDraggingChanged);
    const detachPointerWarp = attachCurvilinearPointerWarp(
      transformRef.current,
      () => ({
        preset: activePresetRef.current,
        curvature: lensCurvatureRef.current,
      })
    );
    return () => {
      detachPointerWarp();
      controls.removeEventListener('dragging-changed', handleDraggingChanged);
      localDraggingRef.current = false;
      dragGuardRef.current.isDragging = false;
      onDraggingChange(false);
    };
  }, [
    isActive,
    instance,
    record.id,
    record.locked,
    record.visible,
    moveBodyEnabled,
    activePreset,
    dragGuardRef,
    onDraggingChange,
    invalidate,
    captureSnapshot,
  ]);

  useEffect(() => {
    if (localDraggingRef.current || dragGuardRef.current.isDragging) return;

    const clearIfEmitted = () => {
      if (emittedAnchorKeyRef.current !== null) {
        emittedAnchorKeyRef.current = null;
        onContextualAnchorChangeRef.current(null);
      }
    };

    if (!isActive || record.locked || !record.visible) {
      clearIfEmitted();
      return;
    }

    let kind: 'bone' | 'ik' | null = null;
    let id: string | null = null;
    let worldTarget: THREE.Vector3 | null = null;

    instance.rootGroup.updateMatrixWorld(true);

    if (moveBodyEnabled) {
      const pelvis = instance.bonesByName.get('pelvis');
      if (pelvis) {
        kind = 'bone';
        id = 'pelvis';
        pelvis.getWorldPosition(anchorWorldVecRef.current);
        worldTarget = anchorWorldVecRef.current;
      }
    } else if (controlMode === 'fk' && selectedBoneName) {
      const activeBone = instance.bonesByName.get(selectedBoneName);
      if (activeBone) {
        kind = 'bone';
        id = selectedBoneName;
        activeBone.getWorldPosition(anchorWorldVecRef.current);
        worldTarget = anchorWorldVecRef.current;
      }
    } else if (controlMode === 'ik' && selectedIKHandle) {
      kind = 'ik';
      id = selectedIKHandle;
      if (
        !getIKHandleWorldAnchor(
          selectedIKHandle,
          instance.bonesByName,
          anchorWorldVecRef.current
        )
      ) {
        anchorWorldVecRef.current.copy(ikProxyRef.current.position);
      }
      worldTarget = anchorWorldVecRef.current;
    }

    if (!kind || !id || !worldTarget) {
      clearIfEmitted();
      return;
    }

    const proj = projectWorldPointToScreen(
      worldTarget,
      camera,
      size.width,
      size.height,
      activePreset,
      lensCurvature
    );

    const pelvisBone = instance.bonesByName.get('pelvis');
    let figureCenterScreenX = size.width * 0.5;
    if (pelvisBone) {
      pelvisBone.getWorldPosition(figureCenterWorldVecRef.current);
      figureCenterScreenX = projectWorldPointToScreen(
        figureCenterWorldVecRef.current,
        camera,
        size.width,
        size.height,
        activePreset,
        lensCurvature
      ).screenX;
    }

    emittedAnchorKeyRef.current = `${kind}:${id}`;
    onContextualAnchorChangeRef.current({
      kind,
      id,
      mannequinId: record.id,
      screenX: proj.screenX,
      screenY: proj.screenY,
      figureCenterScreenX,
    });
  }, [
    isActive,
    instance,
    record.id,
    record.locked,
    record.visible,
    jointsDisplay,
    controlMode,
    moveBodyEnabled,
    selectedBoneName,
    selectedIKHandle,
    isDraggingIK,
    activePreset,
    lensCurvature,
    cameraRestSeq,
    dragGuardRef,
    camera,
    size.width,
    size.height,
  ]);

  useEffect(() => {
    return () => {
      if (emittedAnchorKeyRef.current !== null) {
        emittedAnchorKeyRef.current = null;
        onContextualAnchorChangeRef.current(null);
      }
    };
  }, []);

  useEffect(() => {
    if (deselectTrigger === lastDeselectTriggerRef.current) return;
    lastDeselectTriggerRef.current = deselectTrigger;
    if (!isActive) return;
    if (
      dragGuardRef.current.isDragging ||
      performance.now() - dragGuardRef.current.lastDragEndTime < 200
    ) {
      return;
    }

    setSelectedBoneName(null);
    setSelectedIKHandle(null);
    onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
    onSelectIKHandleChangeRef.current(null);
    onMoveBodyChange(false);
    invalidate();
  }, [
    deselectTrigger,
    isActive,
    dragGuardRef,
    onMoveBodyChange,
    invalidate,
  ]);

  useEffect(() => {
    if (resetTrigger === lastResetTriggerRef.current) return;
    lastResetTriggerRef.current = resetTrigger;
    if (!isActive || lockedRef.current) return;

    instance.rigAdapter.resetToTPose();

    instance.rootGroup.position.set(
      record.spawnOffset[0],
      1,
      record.spawnOffset[2]
    );
    solverRef.current.sleepAll();
    solverAwakeRef.current = false;
    gravityMovedSinceWakeRef.current = false;
    setSelectedBoneName(null);
    setHoveredBoneName(null);
    setSelectedIKHandle(null);
    setHoveredIKHandle(null);
    onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
    onSelectIKHandleChangeRef.current(null);
    onDraggingChange(false);
    onMoveBodyChange(false);
    recomputeGroundOffset(0);
    onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
  }, [
    resetTrigger,
    isActive,
    instance,
    record.id,
    record.spawnOffset,
    onDraggingChange,
    onMoveBodyChange,
    recomputeGroundOffset,
    captureSnapshot,
  ]);

  useEffect(() => {
    if (!jointAngleCommand) return;
    if (jointAngleCommand.seq === lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = jointAngleCommand.seq;
    if (!isActive || lockedRef.current) return;

    const boneName = jointAngleCommand.boneName;
    if (!instance.rigAdapter.hasJoint(boneName)) return;

    const spec = getJointSpec(boneName);
    const clamped = clampJointAngles(
      jointAngleCommand.angles,
      spec,
      jointLimitsEnabled
    );
    instance.rigAdapter.applyCanonicalAngles(boneName, clamped, spec.order);
    if (instance.rigAdapter.needsProportionSync) {
      instance.rigAdapter.syncProportionScales();
    }
    solverRef.current.zeroBoneVelocity(boneName);

    if (record.groundSnapEnabled) {
      recomputeGroundOffset(0);
    } else {
      syncHitboxPositions();
      onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
    }

    if (jointAngleCommand.commitHistory) {
      onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
    }

    if (gravityEnabled) {
      solverRef.current.wakeDownstream(
        boneName,
        !groundEnabled || computeSkinnedMinY() > 0.03
      );
      solverAwakeRef.current = true;
      invalidate();
    }
  }, [
    jointAngleCommand,
    isActive,
    instance,
    record.id,
    record.groundSnapEnabled,
    jointLimitsEnabled,
    groundEnabled,
    gravityEnabled,
    recomputeGroundOffset,
    syncHitboxPositions,
    computeSkinnedMinY,
    captureSnapshot,
    invalidate,
  ]);

  useEffect(() => {
    const justEnabled = jointLimitsEnabled && !prevLimitsEnabledRef.current;
    prevLimitsEnabledRef.current = jointLimitsEnabled;

    if (!isActive || lockedRef.current) return;

    if (
      justEnabled &&
      selectedBoneName &&
      selectedSpec &&
      instance.rigAdapter.hasJoint(selectedBoneName)
    ) {
      const raw = instance.rigAdapter.readCanonicalAngles(
        selectedBoneName,
        selectedSpec,
        false
      );
      const clamped = clampJointAngles(raw, selectedSpec, true);
      instance.rigAdapter.applyCanonicalAngles(
        selectedBoneName,
        clamped,
        selectedSpec.order
      );
      onBoneAnglesChange({
        x: Math.round(clamped.x),
        y: Math.round(clamped.y),
        z: Math.round(clamped.z),
      });

      if (record.groundSnapEnabled) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }
      return;
    }

    invalidate();
  }, [
    jointLimitsEnabled,
    isActive,
    instance,
    record.id,
    record.groundSnapEnabled,
    selectedBoneName,
    selectedSpec,
    onBoneAnglesChange,
    recomputeGroundOffset,
    syncHitboxPositions,
    computeSkinnedMinY,
    invalidate,
  ]);

  useEffect(() => {
    const wasEnabled = prevGroundEnabledRef.current;
    const justEnabled = groundEnabled && !wasEnabled;
    const justDisabled = !groundEnabled && wasEnabled;
    prevGroundEnabledRef.current = groundEnabled;

    if (record.locked) return;

    if (justEnabled && computeSkinnedMinY() < 0) {
      recomputeGroundOffset(0);
    }

    if (gravityEnabled && justDisabled) {
      solverRef.current.wakeBones(getInitialGravityWakeBones(true));
      solverAwakeRef.current = true;
      invalidate();
    }
  }, [
    groundEnabled,
    gravityEnabled,
    record.locked,
    computeSkinnedMinY,
    recomputeGroundOffset,
    invalidate,
  ]);

  useEffect(() => {
    const justEnabled = record.groundSnapEnabled && !prevGroundSnapRef.current;
    prevGroundSnapRef.current = record.groundSnapEnabled;

    if (record.locked) return;

    if (justEnabled) {
      recomputeGroundOffset(0);
    }
  }, [record.groundSnapEnabled, record.locked, recomputeGroundOffset]);

  useEffect(() => {
    if (dropToFloorTrigger === lastDropTriggerRef.current) return;
    lastDropTriggerRef.current = dropToFloorTrigger;
    if (!isActive || lockedRef.current) return;

    recomputeGroundOffset(0);
    onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
  }, [
    dropToFloorTrigger,
    isActive,
    record.id,
    recomputeGroundOffset,
    captureSnapshot,
  ]);

  useEffect(() => {
    if (!elevationCommand) return;
    if (elevationCommand.seq === lastElevationSeqRef.current) return;
    lastElevationSeqRef.current = elevationCommand.seq;
    if (!isActive || lockedRef.current) return;

    const targetY = groundEnabled
      ? Math.max(0, elevationCommand.y)
      : elevationCommand.y;
    recomputeGroundOffset(targetY);

    if (gravityEnabled && (!groundEnabled || targetY > 0.03)) {
      solverRef.current.wakeBones(getInitialGravityWakeBones(true));
      solverAwakeRef.current = true;
      invalidate();
    }
  }, [
    elevationCommand,
    isActive,
    groundEnabled,
    gravityEnabled,
    recomputeGroundOffset,
    invalidate,
  ]);

  useEffect(() => {
    if (!posePresetCommand) return;
    if (posePresetCommand.seq === lastPosePresetSeqRef.current) return;
    lastPosePresetSeqRef.current = posePresetCommand.seq;
    if (!isActive || lockedRef.current) return;

    const preset = getPosePreset(posePresetCommand.presetId);
    if (!preset) return;

    solverRef.current.sleepAll();
    solverAwakeRef.current = false;
    gravityMovedSinceWakeRef.current = false;

    instance.rigAdapter.resetToTPose();

    const resolvedBones = instance.rigAdapter.resolvePresetBoneAngles(
      preset.bones
    );
    for (const [boneName, rawAngles] of Object.entries(resolvedBones)) {
      if (!instance.rigAdapter.hasJoint(boneName)) continue;

      const spec = getJointSpec(boneName);
      const clamped = clampJointAngles(rawAngles, spec, true);
      instance.rigAdapter.applyCanonicalAngles(boneName, clamped, spec.order);
    }
    if (instance.rigAdapter.needsProportionSync) {
      instance.rigAdapter.syncProportionScales();
    }

    // Preserve current staged X/Z position so multi-figure posing never overlaps Figure 1.
    setSelectedBoneName(null);
    setHoveredBoneName(null);
    setSelectedIKHandle(null);
    setHoveredIKHandle(null);
    onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
    onSelectIKHandleChangeRef.current(null);
    onDraggingChange(false);
    onMoveBodyChange(false);
    recomputeGroundOffset(preset.groundSnap ? 0 : preset.elevationY);
    onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
  }, [
    posePresetCommand,
    isActive,
    instance,
    record.id,
    onDraggingChange,
    onMoveBodyChange,
    recomputeGroundOffset,
    captureSnapshot,
  ]);

  useEffect(() => {
    const wasEnabled = prevGravityEnabledRef.current;
    prevGravityEnabledRef.current = gravityEnabled;

    if (record.locked) {
      solverRef.current.sleepAll();
      solverAwakeRef.current = false;
      gravityMovedSinceWakeRef.current = false;
      return;
    }

    if (gravityEnabled && !wasEnabled) {
      gravityMovedSinceWakeRef.current = false;
      const isOffFloor = !groundEnabled || computeSkinnedMinY() > 0.03;
      solverRef.current.wakeBones(getInitialGravityWakeBones(isOffFloor));
      solverAwakeRef.current = true;
      invalidate();
    } else if (!gravityEnabled && wasEnabled) {
      solverRef.current.sleepAll();
      solverAwakeRef.current = false;
      gravityMovedSinceWakeRef.current = false;
      invalidate();
    }
  }, [gravityEnabled, groundEnabled, record.locked, computeSkinnedMinY, invalidate]);

  useEffect(() => {
    const prevPinned = prevPinnedRef.current;
    prevPinnedRef.current = record.pinnedBones;

    if (record.locked || !gravityEnabled) return;

    const unpinned = prevPinned.filter((name) => !pinnedSet.has(name));
    if (unpinned.length > 0) {
      const isOffFloor = !groundEnabled || computeSkinnedMinY() > 0.03;
      for (const boneName of unpinned) {
        solverRef.current.wakeBones([boneName]);
        solverRef.current.wakeDownstream(boneName, isOffFloor);
      }
      solverAwakeRef.current = true;
      invalidate();
    }
  }, [
    record.pinnedBones,
    record.locked,
    pinnedSet,
    gravityEnabled,
    groundEnabled,
    computeSkinnedMinY,
    invalidate,
  ]);

  useFrame((_, delta) => {
    if (
      isActiveRef.current &&
      showHeadRulerRef.current &&
      recordVisibleRef.current
    ) {
      emitHeadRulerMetrics();
    }
    if (record.locked || !gravityEnabled || !solverAwakeRef.current) return;

    const result = solverRef.current.step({
      rootGroup: instance.rootGroup,
      bonesByName: instance.bonesByName,
      restQuaternions: instance.restQuaternions,
      rigAdapter: instance.rigAdapter,
      selectedBoneName: isActive ? selectedBoneName : null,
      pinnedBones: pinnedSet,
      jointLimitsEnabled,
      groundEnabled,
      dampingPreset,
      dt: delta,
      locked: record.locked,
    });

    if (result.didMove) {
      if (instance.rigAdapter.needsProportionSync) {
        instance.rigAdapter.syncProportionScales();
      }
      gravityMovedSinceWakeRef.current = true;
      if (record.groundSnapEnabled) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }
    }

    if (result.awake) {
      invalidate();
    } else {
      solverAwakeRef.current = false;
      if (gravityMovedSinceWakeRef.current) {
        gravityMovedSinceWakeRef.current = false;
        onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
      }
    }
  });

  const setHitboxRef = useCallback(
    (canonicalName: string, obj: THREE.Object3D | null) => {
      if (obj) {
        hitboxRefs.current.set(canonicalName, obj);
      } else {
        hitboxRefs.current.delete(canonicalName);
      }
    },
    []
  );

  const handleBoneMarkerOver = useCallback(
    (canonicalName: string, event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      setHoveredBoneName(canonicalName);
      invalidate();
    },
    [invalidate]
  );

  const handleBoneMarkerOut = useCallback(
    (canonicalName: string, event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      setHoveredBoneName((prev) => (prev === canonicalName ? null : prev));
      invalidate();
    },
    [invalidate]
  );

  const handleBoneMarkerClick = useCallback(
    (
      entry: { canonicalName: string; bone: THREE.Bone },
      event: { stopPropagation: () => void }
    ) => {
      event.stopPropagation();
      onClearPropSelection();
      onMoveBodyChange(false);
      setSelectedIKHandle(null);
      onSelectIKHandleChangeRef.current(null);
      setSelectedBoneName(entry.canonicalName);
      const spec = getJointSpec(entry.canonicalName);
      const currentAngles = instance.rigAdapter.readCanonicalAngles(
        entry.canonicalName,
        spec
      );
      onSelectBoneChangeRef.current(entry.canonicalName, currentAngles);
      invalidate();
    },
    [instance, onClearPropSelection, onMoveBodyChange, invalidate]
  );

  const handleArcDraggingChange = useCallback(
    (dragging: boolean) => {
      localDraggingRef.current = dragging;
      setIsDraggingFK(dragging);
      onDraggingChange(dragging);
      invalidate();
    },
    [onDraggingChange, invalidate]
  );

  const handleArcAnglesUpdate = useCallback(
    (angles: JointAngles) => {
      const activeBoneName = selectedBoneNameRef.current;
      onBoneAnglesChange(angles);

      if (activeBoneName) {
        solverRef.current.zeroBoneVelocity(activeBoneName);
        if (
          couplingEnabledRef.current &&
          (activeBoneName === 'upperarm_l' || activeBoneName === 'upperarm_r')
        ) {
          const side = activeBoneName === 'upperarm_l' ? 'l' : 'r';
          applyScapulohumeralCoupling(instance.rigAdapter, side, {
            jointLimitsEnabled: jointLimitsEnabledRef.current,
          });
          solverRef.current.zeroBoneVelocity(`clavicle_${side}`);
        }
      }

      // Avoid full ground-snap pivot bouncing mid-drag; only guard floor penetration.
      let minY = computeSkinnedMinY();
      if (groundEnabled && minY < 0) {
        instance.rootGroup.position.y += -minY;
        instance.rootGroup.updateMatrixWorld(true);
        minY = 0;
      }

      syncHitboxPositions();
      onElevationSyncRef.current(record.id, round2(minY));

      if (gravityEnabled && activeBoneName) {
        solverRef.current.wakeDownstream(
          activeBoneName,
          !groundEnabled || minY > 0.03
        );
        solverAwakeRef.current = true;
      }
      invalidate();
    },
    [
      instance,
      record.id,
      groundEnabled,
      gravityEnabled,
      onBoneAnglesChange,
      computeSkinnedMinY,
      syncHitboxPositions,
      invalidate,
    ]
  );

  const handleArcDragCommit = useCallback(() => {
    if (record.groundSnapEnabled) {
      recomputeGroundOffset(0);
    } else {
      syncHitboxPositions();
      onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
    }
    onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
    invalidate();
  }, [
    record.id,
    record.groundSnapEnabled,
    recomputeGroundOffset,
    syncHitboxPositions,
    computeSkinnedMinY,
    captureSnapshot,
    invalidate,
  ]);

  const handleMoveBodyObjectChange = useCallback(() => {
    if (lockedRef.current) return;

    let minY = computeSkinnedMinY();
    if (groundEnabled && minY < 0) {
      instance.rootGroup.position.y += -minY;
      instance.rootGroup.updateMatrixWorld(true);
      minY = 0;
    }

    syncHitboxPositions();
    onElevationSyncRef.current(record.id, round2(minY));

    if (gravityEnabled && (!groundEnabled || minY > 0.03)) {
      solverRef.current.wakeBones(getInitialGravityWakeBones(true));
      solverAwakeRef.current = true;
      invalidate();
    }
  }, [
    instance,
    record.id,
    groundEnabled,
    syncHitboxPositions,
    computeSkinnedMinY,
    gravityEnabled,
    invalidate,
  ]);

  const setIKHandleRef = useCallback(
    (handleId: IKHandleId, group: THREE.Group | null) => {
      if (group) {
        ikHandleRefs.current.set(handleId, group);
      } else {
        ikHandleRefs.current.delete(handleId);
      }
    },
    []
  );

  const handleIKSelect = useCallback(
    (handleId: IKHandleId) => {
      onClearPropSelection();
      onMoveBodyChange(false);
      setSelectedBoneName(null);
      onSelectBoneChangeRef.current(null, ZERO_JOINT_ANGLES);
      instance.rootGroup.updateMatrixWorld(true);
      if (
        !getIKHandleWorldAnchor(
          handleId,
          instance.bonesByName,
          ikProxyRef.current.position
        )
      ) {
        return;
      }
      ikProxyRef.current.updateMatrixWorld(true);
      setSelectedIKHandle(handleId);
      onSelectIKHandleChangeRef.current(handleId);
      invalidate();
    },
    [instance, onClearPropSelection, onMoveBodyChange, invalidate]
  );

  const handleIKDragStart = useCallback(
    (handleId: IKHandleId, startWorldPos: THREE.Vector3) => {
      if (lockedRef.current) return;
      if (handleId === 'pelvis' && ikLockBodyRef.current) {
        onPelvisLockedAttemptRef.current?.();
        return;
      }
      instance.rootGroup.updateMatrixWorld(true);
      ikDragStartWorldRef.current = startWorldPos.clone();
      ikDragStartRootRef.current = instance.rootGroup.position.clone();
      ikProxyRef.current.position.copy(startWorldPos);
      ikProxyRef.current.updateMatrixWorld(true);

      const footLBone = instance.bonesByName.get('foot_l');
      const footRBone = instance.bonesByName.get('foot_r');
      ikDragAnchoredFootLRef.current = footLBone
        ? footLBone.getWorldPosition(new THREE.Vector3())
        : null;
      ikDragAnchoredFootRRef.current = footRBone
        ? footRBone.getWorldPosition(new THREE.Vector3())
        : null;
      ikDragPoleRef.current = null;
      ikChestHeadBasisRef.current =
        handleId === 'chest' || handleId === 'head'
          ? captureTorsoOrNeckDragBasis(
              handleId,
              instance.bonesByName,
              instance.rigAdapter,
              instance.rootGroup
            )
          : null;

      ikDraggingRef.current = true;
      localDraggingRef.current = true;
      dragGuardRef.current.isDragging = true;
      setIsDraggingIK(true);
      onDraggingChange(true);
      invalidate();
    },
    [instance, dragGuardRef, onDraggingChange, invalidate]
  );

  const handleIKDragMove = useCallback(
    (handleId: IKHandleId, nextWorldPos: THREE.Vector3, mode: IKDragMode) => {
      if (lockedRef.current) {
        syncHitboxPositions();
        return;
      }

      const startPos = ikDragStartWorldRef.current ?? nextWorldPos;
      const deltaVec = nextWorldPos.clone().sub(startPos);
      const shortName = getIKHandleLabel(handleId)
        .replace(' IK', '')
        .replace(' / Hips', '')
        .replace(' / Chest', '');
      const fmtCm = (m: number) => `${m >= 0 ? '+' : ''}${Math.round(m * 100)}cm`;

      if (handleId === 'pelvis') {
        if (ikLockBodyRef.current) {
          if (ikDragStartRootRef.current) {
            instance.rootGroup.position.copy(ikDragStartRootRef.current);
            instance.rootGroup.updateMatrixWorld(true);
          }
          syncHitboxPositions();
          return;
        }
        const startRoot =
          ikDragStartRootRef.current ?? instance.rootGroup.position.clone();
        const isSquat =
          ikPinFeetRef.current &&
          Boolean(ikDragAnchoredFootLRef.current || ikDragAnchoredFootRRef.current);

        const res = solvePelvisSquatIK({
          startRootPos: startRoot,
          deltaWorld: deltaVec,
          anchoredFootL: ikDragAnchoredFootLRef.current,
          anchoredFootR: ikDragAnchoredFootRRef.current,
          pinFeet: ikPinFeetRef.current,
          swivelFootL: ikSwivelByHandleRef.current.foot_l ?? 0,
          swivelFootR: ikSwivelByHandleRef.current.foot_r ?? 0,
          rootGroup: instance.rootGroup,
          bonesByName: instance.bonesByName,
          restQuaternions: instance.restQuaternions,
          rigAdapter: instance.rigAdapter,
          jointLimitsEnabled,
          groundEnabled,
          computeSkinnedMinY,
        });

        ikProxyRef.current.position.copy(res.pelvisPos);
        ikProxyRef.current.updateMatrixWorld(true);
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(res.minY));

        if (gravityEnabled && (!groundEnabled || res.minY > 0.03)) {
          solverRef.current.wakeBones(getInitialGravityWakeBones(true));
          solverAwakeRef.current = true;
        }

        const label = isSquat
          ? `${shortName} · Squat ${fmtCm(deltaVec.y)}`
          : mode === 'x' || mode === 'y' || mode === 'z'
            ? `${shortName} · ${mode.toUpperCase()} ${fmtCm(deltaVec[mode])}`
            : mode === 'xz'
              ? `${shortName} · Floor ${Math.round(Math.hypot(deltaVec.x, deltaVec.z) * 100)}cm`
              : `${shortName} · Δ${Math.round(deltaVec.length() * 100)}cm`;

        setIkDragFeedback({
          active: true,
          mode,
          label,
          deltaVec,
          isSquat,
        });
        invalidate();
        return;
      }

      if (handleId === 'chest' || handleId === 'head') {
        const basis =
          ikChestHeadBasisRef.current ??
          captureTorsoOrNeckDragBasis(
            handleId,
            instance.bonesByName,
            instance.rigAdapter,
            instance.rootGroup
          );
        if (!basis) {
          syncHitboxPositions();
          return;
        }
        ikChestHeadBasisRef.current = basis;

        if (ikLockBodyRef.current && ikDragStartRootRef.current) {
          instance.rootGroup.position.copy(ikDragStartRootRef.current);
          instance.rootGroup.updateMatrixWorld(true);
        }

        const target = nextWorldPos.clone();
        ikProxyRef.current.position.copy(target);
        ikProxyRef.current.updateMatrixWorld(true);

        const res =
          handleId === 'chest'
            ? solveChestIK({
                targetWorldPos: target,
                basis,
                rootGroup: instance.rootGroup,
                bonesByName: instance.bonesByName,
                rigAdapter: instance.rigAdapter,
                jointLimitsEnabled,
              })
            : solveHeadIK({
                targetWorldPos: target,
                basis,
                rootGroup: instance.rootGroup,
                bonesByName: instance.bonesByName,
                rigAdapter: instance.rigAdapter,
                jointLimitsEnabled,
              });

        if (res) {
          const bonesToZero =
            handleId === 'chest'
              ? ['spine_01', 'spine_02', 'spine_03']
              : ['neck_01', 'Head'];
          for (const bName of bonesToZero) {
            solverRef.current.zeroBoneVelocity(bName);
          }

          let minY = computeSkinnedMinY();
          if (!ikLockBodyRef.current && groundEnabled && minY < 0) {
            instance.rootGroup.position.y += -minY;
            instance.rootGroup.updateMatrixWorld(true);
            minY = 0;
          }

          syncHitboxPositions();
          onElevationSyncRef.current(record.id, round2(minY));

          const label =
            mode === 'x' || mode === 'y' || mode === 'z'
              ? `${shortName} · ${mode.toUpperCase()} ${fmtCm(deltaVec[mode])}`
              : mode === 'xz'
                ? `${shortName} · Floor ${Math.round(Math.hypot(deltaVec.x, deltaVec.z) * 100)}cm`
                : `${shortName} · Δ${Math.round(deltaVec.length() * 100)}cm`;

          setIkDragFeedback({
            active: true,
            mode,
            label,
            deltaVec,
            chainPoints: res.chainPoints,
            targetPos: target.clone(),
            achievedPos: res.achievedPos.clone(),
            isMaxReach: res.isClamped,
          });
          invalidate();
        } else {
          syncHitboxPositions();
        }
        return;
      }

      if (!isLimbIKHandle(handleId)) {
        syncHitboxPositions();
        return;
      }

      if (ikLockBodyRef.current && ikDragStartRootRef.current) {
        instance.rootGroup.position.copy(ikDragStartRootRef.current);
        instance.rootGroup.updateMatrixWorld(true);
      }

      const target = nextWorldPos.clone();
      if (groundEnabled && (!record.groundSnapEnabled || ikLockBodyRef.current) && target.y < 0.03) {
        target.y = 0.03;
      }
      ikProxyRef.current.position.copy(target);
      ikProxyRef.current.updateMatrixWorld(true);

      const swivelDeg = ikSwivelByHandleRef.current[handleId] ?? 0;
      const res = solveLimbIK({
        handleId,
        targetWorldPos: target,
        rootGroup: instance.rootGroup,
        bonesByName: instance.bonesByName,
        restQuaternions: instance.restQuaternions,
        rigAdapter: instance.rigAdapter,
        jointLimitsEnabled,
        swivelDeg,
        poleHintOverride: ikDragPoleRef.current ?? undefined,
      });

      if (res) {
        ikDragPoleRef.current = res.resolvedPole.clone();
        solverRef.current.zeroBoneVelocity(res.upperBoneName);
        solverRef.current.zeroBoneVelocity(res.lowerBoneName);
        if (
          couplingEnabledRef.current &&
          (handleId === 'hand_l' || handleId === 'hand_r')
        ) {
          const side = handleId === 'hand_l' ? 'l' : 'r';
          applyScapulohumeralCoupling(instance.rigAdapter, side, {
            jointLimitsEnabled: jointLimitsEnabledRef.current,
          });
          solverRef.current.zeroBoneVelocity(`clavicle_${side}`);
        }

        // Guard floor penetration mid-drag unless Body is strictly locked in space
        let minY = computeSkinnedMinY();
        if (!ikLockBodyRef.current && groundEnabled && minY < 0) {
          instance.rootGroup.position.y += -minY;
          instance.rootGroup.updateMatrixWorld(true);
          minY = 0;
        }

        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(minY));

        if (gravityEnabled) {
          solverRef.current.wakeDownstream(
            res.endBoneName,
            !groundEnabled || minY > 0.03
          );
          solverAwakeRef.current = true;
        }

        const clamped = res.isClamped || res.isMaxReach;
        const label = clamped
          ? `${shortName} · Max Reach`
          : mode === 'x' || mode === 'y' || mode === 'z'
            ? `${shortName} · ${mode.toUpperCase()} ${fmtCm(deltaVec[mode])}`
            : mode === 'xz'
              ? `${shortName} · Floor ${Math.round(Math.hypot(deltaVec.x, deltaVec.z) * 100)}cm`
              : `${shortName} · Δ${Math.round(deltaVec.length() * 100)}cm`;

        setIkDragFeedback({
          active: true,
          mode,
          label,
          deltaVec,
          chainPoints: [
            res.upperPos.clone(),
            res.lowerPos.clone(),
            res.achievedPos.clone(),
          ],
          targetPos: target.clone(),
          achievedPos: res.achievedPos.clone(),
          isMaxReach: clamped,
        });
        invalidate();
      } else {
        syncHitboxPositions();
      }
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      jointLimitsEnabled,
      groundEnabled,
      gravityEnabled,
      computeSkinnedMinY,
      syncHitboxPositions,
      invalidate,
    ]
  );

  const handleIKDragEnd = useCallback(
    (handleId: IKHandleId) => {
      const wasDragging = ikDraggingRef.current;
      ikDraggingRef.current = false;
      localDraggingRef.current = false;
      dragGuardRef.current.isDragging = false;
      dragGuardRef.current.lastDragEndTime = performance.now();

      ikDragStartWorldRef.current = null;
      ikDragStartRootRef.current = null;
      ikDragAnchoredFootLRef.current = null;
      ikDragAnchoredFootRRef.current = null;
      ikDragPoleRef.current = null;
      ikChestHeadBasisRef.current = null;

      setIsDraggingIK(false);
      setIkDragFeedback(null);

      if (record.groundSnapEnabled && handleId !== 'pelvis' && !ikLockBodyRef.current) {
        recomputeGroundOffset(0);
      } else {
        syncHitboxPositions();
        onElevationSyncRef.current(record.id, round2(computeSkinnedMinY()));
      }

      instance.rootGroup.updateMatrixWorld(true);
      getIKHandleWorldAnchor(
        handleId,
        instance.bonesByName,
        ikProxyRef.current.position
      );
      ikProxyRef.current.updateMatrixWorld(true);

      if (wasDragging) {
        onCommitPoseSnapshotRef.current(record.id, captureSnapshot());
      }
      onDraggingChange(false);
      invalidate();
    },
    [
      instance,
      record.id,
      record.groundSnapEnabled,
      dragGuardRef,
      recomputeGroundOffset,
      syncHitboxPositions,
      computeSkinnedMinY,
      captureSnapshot,
      onDraggingChange,
      invalidate,
    ]
  );

  const hitboxColors = STUDIO_THEMES[studioTheme].hitbox;
  const showInteractive = isActive && !record.locked && record.visible;
  const showIKHandles =
    showInteractive && controlMode === 'ik' && jointsDisplay !== 'hidden';

  return (
    <group>
      <primitive object={ikProxyRef.current} />
      <primitive
        object={instance.rootGroup}
        onClick={(event: {
          stopPropagation: () => void;
          intersections?: Array<{ object: THREE.Object3D }>;
        }) => {
          if (!record.visible) return;
          if (isActive && Array.isArray(event.intersections)) {
            const hitsControl = event.intersections.some((hit) => {
              let obj: THREE.Object3D | null = hit.object;
              while (obj) {
                if (
                  obj.name === 'mortal-mesh-hitboxes' ||
                  obj.name === 'mortal-mesh-ik-handles' ||
                  obj.name === 'mortal-mesh-gizmo' ||
                  (muscleInspectEnabled && obj.name === 'mortal-mesh-muscle-envelopes')
                ) {
                  return true;
                }
                obj = obj.parent;
              }
              return false;
            });
            if (hitsControl) {
              // Yield to joint pin-rings / IK handles / arc gizmo behind the skin mesh
              return;
            }
          }
          event.stopPropagation();
          if (
            dragGuardRef.current.isDragging ||
            performance.now() - dragGuardRef.current.lastDragEndTime < 200
          ) {
            return;
          }
          onClearPropSelection();
          if (!isActive) {
            onSelectMannequin(record.id);
            invalidate();
          }
        }}
      >
        <PlanarHeadOverlay
          ref={planarHeadOverlayRef}
          enabled={
            Boolean(record.planarHeadEnabled) &&
            record.visible &&
            MODEL_CATALOG[template.modelId].supportsPlanarHead
          }
          rigAdapter={instance.rigAdapter}
          rootGroup={instance.rootGroup}
          baseHeadHeight={instance.baseHeadHeight}
          proportions={record.proportions}
          finish={record.finish}
          notanEnabled={notanEnabled || drawing.drawingStyle === 'planar'}
          notanGradientTex={notanGradientTex}
        />
      </primitive>

      <ConstructiveOverlay
        ref={constructiveOverlayRef}
        mannequinId={record.id}
        rigAdapter={instance.rigAdapter}
        baseHeadHeight={instance.baseHeadHeight}
        proportions={record.proportions}
        groundY={0}
        visible={record.visible}
        drawing={drawing}
        studioTheme={studioTheme}
        atelierPaperActive={atelierPaperActive}
        atelierPaperTheme={atelierPaperTheme}
        codexVisual={codexVisual}
        cameraRestSeq={cameraRestSeq}
      />

      {showInteractive && (
        <>
          <JointRingMarkers
            entries={visibleBones}
            selectedBoneName={selectedBoneName}
            hoveredBoneName={hoveredBoneName}
            pinnedSet={pinnedSet}
            moveBodyEnabled={moveBodyEnabled}
            isDraggingFK={isDraggingFK}
            isCoarsePointer={isCoarsePointer}
            hitboxColors={hitboxColors}
            setHitboxRef={setHitboxRef}
            onBoneOver={handleBoneMarkerOver}
            onBoneOut={handleBoneMarkerOut}
            onBoneClick={handleBoneMarkerClick}
          />

          {showIKHandles && (
            <IKHandleMarkers
              selectedHandle={selectedIKHandle}
              hoveredHandle={hoveredIKHandle}
              moveBodyEnabled={moveBodyEnabled}
              isDraggingIK={isDraggingIK}
              isCoarsePointer={isCoarsePointer}
              ikLockBody={ikLockBody}
              hitboxColors={hitboxColors}
              activePreset={activePreset}
              lensCurvature={lensCurvature}
              bonesByName={instance.bonesByName}
              dragGuardRef={dragGuardRef}
              setIKHandleRef={setIKHandleRef}
              onHoverChange={setHoveredIKHandle}
              onSelectHandle={handleIKSelect}
              onPelvisLockedAttempt={onPelvisLockedAttempt}
              onDirectDragStart={handleIKDragStart}
              onDirectDragMove={handleIKDragMove}
              onDirectDragEnd={handleIKDragEnd}
            />
          )}

          <group name="mortal-mesh-gizmo">
            {moveBodyEnabled ? (
              <TransformControls
                key={`gizmo-move-body-${record.id}`}
                ref={transformRef}
                object={instance.rootGroup}
                mode="translate"
                space="world"
                size={isCoarsePointer ? 0.92 : 0.75}
                onObjectChange={handleMoveBodyObjectChange}
                onChange={() => invalidate()}
              />
            ) : controlMode === 'ik' && selectedIKHandle ? (
              <IKMoveGizmo
                key={`ik-move-gizmo-${record.id}-${selectedIKHandle}`}
                handleId={selectedIKHandle}
                anchorObj={ikProxyRef.current}
                disabled={selectedIKHandle === 'pelvis' && ikLockBody}
                studioTheme={studioTheme}
                activePreset={activePreset}
                lensCurvature={lensCurvature}
                isCoarsePointer={isCoarsePointer}
                dragGuardRef={dragGuardRef}
                dragFeedback={ikDragFeedback}
                onDragStart={handleIKDragStart}
                onDragMove={handleIKDragMove}
                onDragEnd={handleIKDragEnd}
              />
            ) : (
              controlMode === 'fk' &&
              selectedBoneName &&
              selectedSpec && (
                <JointArcGizmo
                  key={`arc-gizmo-${record.id}-${selectedBoneName}`}
                  rigAdapter={instance.rigAdapter}
                  boneName={selectedBoneName}
                  spec={selectedSpec}
                  rootGroup={instance.rootGroup}
                  jointLimitsEnabled={jointLimitsEnabled}
                  showClinicalCues={Boolean(
                    codexVisual?.enabled && codexVisual.showClinicalJointCues
                  )}
                  studioTheme={studioTheme}
                  activePreset={activePreset}
                  lensCurvature={lensCurvature}
                  isCoarsePointer={isCoarsePointer}
                  dragGuardRef={dragGuardRef}
                  onDraggingChange={handleArcDraggingChange}
                  onAnglesUpdate={handleArcAnglesUpdate}
                  onDragCommit={handleArcDragCommit}
                />
              )
            )}
          </group>
        </>
      )}
    </group>
  );
}

export function AnatomyModel({
  mannequins,
  activeMannequinId,
  sceneLoadId,
  studioTheme,
  atelierPaperActive = false,
  atelierPaperTheme = 'warm-vellum',
  jointsDisplay,
  controlMode,
  jointLimitsEnabled,
  jointAngleCommand,
  groundEnabled,
  elevationCommand,
  dropToFloorTrigger,
  moveBodyEnabled,
  selectedPropId,
  posePresetCommand,
  gravityEnabled,
  dampingPreset,
  resetTrigger,
  deselectTrigger,
  isCoarsePointer,
  activePreset,
  lensCurvature,
  cameraRestSeq,
  ikPinFeet,
  ikLockBody,
  ikSwivelByHandle,
  notanEnabled,
  notanSplit,
  drawing,
  codexVisual,
  kineticCouplingEnabled = false,
  showHeadRuler,
  showLandmarkPins = false,
  muscleInspectEnabled = false,
  selectedMuscleId = null,
  onSelectMuscle,
  onUpdateSelectedMuscleState,
  onPelvisLockedAttempt,
  onSelectMannequin,
  onDraggingChange,
  onSelectBoneChange,
  onSelectIKHandleChange,
  onBoneAnglesChange,
  onElevationSync,
  onMoveBodyChange,
  onClearPropSelection,
  onMannequinBridgeChange,
  onInitialPoseSnapshot,
  onCommitPoseSnapshot,
  onContextualAnchorChange,
  onHeadRulerMetricsChange,
  onLandmarkPinsChange,
}: AnatomyModelProps) {
  const [templatesByModel, setTemplatesByModel] = useState<
    Partial<Record<MannequinModelId, MannequinTemplate>>
  >({});
  const [loadErrors, setLoadErrors] = useState<
    Partial<Record<MannequinModelId, boolean>>
  >({});
  const dragGuardRef = useRef<DragGuardState>({
    isDragging: false,
    lastDragEndTime: 0,
  });
  const loadingModelsRef = useRef<Set<MannequinModelId>>(new Set());
  const gltfLoaderRef = useRef<{
    loader: GLTFLoader;
    draco: DRACOLoader;
  } | null>(null);
  const isMountedRef = useRef(true);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    isMountedRef.current = true;
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    gltfLoaderRef.current = { loader, draco };

    return () => {
      isMountedRef.current = false;
      draco.dispose();
      gltfLoaderRef.current = null;
      loadingModelsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const loaderBundle = gltfLoaderRef.current;
    if (!loaderBundle) return;

    const neededModels = new Set<MannequinModelId>();
    for (const record of mannequins) {
      neededModels.add(record.modelId);
    }

    for (const modelId of Array.from(neededModels)) {
      if (templatesByModel[modelId] || loadingModelsRef.current.has(modelId)) {
        continue;
      }
      loadingModelsRef.current.add(modelId);
      const modelSpec = MODEL_CATALOG[modelId];

      loaderBundle.loader.load(
        modelSpec.url,
        (gltf) => {
          loadingModelsRef.current.delete(modelId);
          if (!isMountedRef.current) return;

          const calScene = SkeletonUtils.clone(gltf.scene) as THREE.Group;
          if (modelSpec.facingYawOffset !== 0) {
            calScene.rotation.y = modelSpec.facingYawOffset;
          }
          createRigAdapter(modelId, calScene);
          calScene.updateMatrixWorld(true);

          const box = new THREE.Box3().setFromObject(calScene);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const fitScale = size.y > 0 ? 2.0 / size.y : 1;
          const sceneOffset = new THREE.Vector3(
            -center.x * fitScale,
            -box.min.y * fitScale - 1.0,
            -center.z * fitScale
          );

          attachBodyMassMorphTargets(gltf.scene, modelId, fitScale);

          setTemplatesByModel((prev) => ({
            ...prev,
            [modelId]: {
              modelId,
              scene: gltf.scene,
              fitScale,
              sceneOffset,
            },
          }));
          setLoadErrors((prev) => {
            if (!prev[modelId]) return prev;
            const next = { ...prev };
            delete next[modelId];
            return next;
          });
          invalidate();
        },
        undefined,
        (error) => {
          loadingModelsRef.current.delete(modelId);
          if (!isMountedRef.current) return;
          console.error(`Failed to load ${modelSpec.url}:`, error);
          setLoadErrors((prev) => ({
            ...prev,
            [modelId]: true,
          }));
          invalidate();
        }
      );
    }
  }, [mannequins, templatesByModel, invalidate]);

  const themeSpec = STUDIO_THEMES[studioTheme];

  return (
    <group>
      {mannequins.map((record) => {
        const template = templatesByModel[record.modelId];
        if (!template) {
          if (!record.visible) return null;
          const modelLabel = MODEL_CATALOG[record.modelId].label.toUpperCase();
          const hasError = Boolean(loadErrors[record.modelId]);
          return (
            <Html
              key={`loading-${record.id}-${record.modelId}`}
              position={[record.spawnOffset[0], 1, record.spawnOffset[2]]}
              center
            >
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl px-4 py-2 text-xs font-mono font-semibold uppercase tracking-[0.16em] whitespace-nowrap select-none ${themeSpec.ui.loadingBadge}`}
              >
                {hasError
                  ? `FAILED TO LOAD ${modelLabel}`
                  : `LOADING ${modelLabel}...`}
              </div>
            </Html>
          );
        }

        return (
          <MannequinInstance
            key={`${sceneLoadId}-${record.id}-${record.modelId}`}
            template={template}
            record={record}
            isActive={record.id === activeMannequinId}
            dragGuardRef={dragGuardRef}
            studioTheme={studioTheme}
            atelierPaperActive={atelierPaperActive}
            atelierPaperTheme={atelierPaperTheme}
            jointsDisplay={jointsDisplay}
            controlMode={controlMode}
            jointLimitsEnabled={jointLimitsEnabled}
            jointAngleCommand={jointAngleCommand}
            groundEnabled={groundEnabled}
            elevationCommand={elevationCommand}
            dropToFloorTrigger={dropToFloorTrigger}
            moveBodyEnabled={moveBodyEnabled}
            selectedPropId={selectedPropId}
            posePresetCommand={posePresetCommand}
            gravityEnabled={gravityEnabled}
            dampingPreset={dampingPreset}
            resetTrigger={resetTrigger}
            deselectTrigger={deselectTrigger}
            isCoarsePointer={isCoarsePointer}
            activePreset={activePreset}
            lensCurvature={lensCurvature}
            cameraRestSeq={cameraRestSeq}
            ikPinFeet={ikPinFeet}
            ikLockBody={ikLockBody}
            ikSwivelByHandle={ikSwivelByHandle}
            notanEnabled={notanEnabled}
            notanSplit={notanSplit}
            drawing={drawing}
            codexVisual={codexVisual}
            kineticCouplingEnabled={kineticCouplingEnabled}
            showHeadRuler={showHeadRuler}
            showLandmarkPins={showLandmarkPins}
            muscleInspectEnabled={muscleInspectEnabled}
            selectedMuscleId={selectedMuscleId}
            onSelectMuscle={onSelectMuscle}
            onUpdateSelectedMuscleState={onUpdateSelectedMuscleState}
            onPelvisLockedAttempt={onPelvisLockedAttempt}
            onSelectMannequin={onSelectMannequin}
            onDraggingChange={onDraggingChange}
            onSelectBoneChange={onSelectBoneChange}
            onSelectIKHandleChange={onSelectIKHandleChange}
            onBoneAnglesChange={onBoneAnglesChange}
            onElevationSync={onElevationSync}
            onMoveBodyChange={onMoveBodyChange}
            onClearPropSelection={onClearPropSelection}
            onMannequinBridgeChange={onMannequinBridgeChange}
            onInitialPoseSnapshot={onInitialPoseSnapshot}
            onCommitPoseSnapshot={onCommitPoseSnapshot}
            onContextualAnchorChange={onContextualAnchorChange}
            onHeadRulerMetricsChange={onHeadRulerMetricsChange}
            onLandmarkPinsChange={onLandmarkPinsChange}
          />
        );
      })}
    </group>
  );
}
