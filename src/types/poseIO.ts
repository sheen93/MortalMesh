import type {
  FigureProportions,
  HandGestureId,
  HandSide,
  IKHandleId,
  JointAngles,
  LimbIKHandleId,
  ProjectedSpatialEyeMetrics,
} from '@/types/anatomy';

export type QuaternionTuple = [number, number, number, number];

export type Vec3Tuple = [number, number, number];

export interface MeshCrossSectionSample {
  id: string;
  centerX: number;
  centerY: number;
  centerDepth: number;
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
  worldHalfWidth: number;
  worldHalfDepth: number;
  sampleCount: number;
}

export interface PoseMeshEnvelope {
  crownWorldPos: Vec3Tuple;
  soleWorldPos: Vec3Tuple;
  crownScreenY: number;
  soleScreenY: number;
  bboxMinX: number;
  bboxMaxX: number;
  bboxMinY: number;
  bboxMaxY: number;
  sections: Record<string, MeshCrossSectionSample>;
}

export interface PoseSnapshot {
  bones: Record<string, QuaternionTuple>;
  rootPosition: Vec3Tuple;
  elevationY: number;
  groundEnabled: boolean;
  groundSnapEnabled: boolean;
  pinnedBones: string[];
  proportions?: FigureProportions;
}

export interface MortalMeshPoseFile {
  app: 'mortal-mesh';
  version: 1;
  name: string;
  exportedAt: string;
  pose: PoseSnapshot;
}

export type ParsePoseResult =
  | { ok: true; file: MortalMeshPoseFile }
  | { ok: false; error: string };

export interface PoseBridge {
  captureSnapshot: () => PoseSnapshot | null;
  applySnapshot: (
    snapshot: PoseSnapshot,
    options?: { recomputeGroundIfSnapped?: boolean }
  ) => PoseSnapshot | null;
  applyReconstructedPose: (
    snapshot: PoseSnapshot,
    options?: { preserveRootXZ?: boolean }
  ) => PoseSnapshot | null;
  mirrorCurrentPose: () => PoseSnapshot | null;
  applyHandGesture: (
    side: HandSide,
    gestureId: HandGestureId
  ) => PoseSnapshot | null;
  mirrorHandGesture: (fromSide: HandSide) => PoseSnapshot | null;
  getHandGestureId: (side: HandSide) => HandGestureId | null;
  applyIKSwivel: (
    handleId: LimbIKHandleId,
    swivelDeg: number,
    commitHistory?: boolean
  ) => PoseSnapshot | null;
  resetIKLimb: (handleId: IKHandleId) => PoseSnapshot | null;
  plantFootIK: (handleId: 'foot_l' | 'foot_r') => PoseSnapshot | null;
  syncProportions: (
    proportions: FigureProportions,
    commitHistory?: boolean
  ) => PoseSnapshot | null;
  readCanonicalBoneAngles: (boneName: string) => JointAngles | null;
  getBoneWorldPosition: (boneName: string) => Vec3Tuple | null;
  getPlumbFootBalanceMeters: () => number | null;
  getSpatialEyeMetrics: (
    flipHorizontal?: boolean
  ) => ProjectedSpatialEyeMetrics | null;
  applyPoseAnglesBatch: (
    bones: Record<string, JointAngles>,
    options?: { commitHistory?: boolean; applyKineticCoupling?: boolean }
  ) => void;
  getProjected28Landmarks: (flipHorizontal?: boolean) => Array<{
    number: number;
    id: string;
    label: string;
    view: string;
    screenX: number;
    screenY: number;
    visible: boolean;
  }>;
  projectWorldPoints: (
    points: Array<{ id: string; worldPos: Vec3Tuple }>,
    flipHorizontal?: boolean
  ) => Array<{
    id: string;
    screenX: number;
    screenY: number;
    visible: boolean;
    depth?: number;
  }>;
  sampleMeshEnvelope?: (
    segments: ReadonlyArray<{
      id: string;
      startBone: string;
      endBone: string;
      uMin?: number;
      uMax?: number;
      maxWorldRadius?: number;
    }>,
    flipHorizontal?: boolean
  ) => PoseMeshEnvelope | null;
}
