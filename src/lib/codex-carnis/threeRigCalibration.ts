import * as THREE from 'three';
import type { SkeletonViewAngle } from '@/types/codexCarnis';

export const HYBRID_STAGE_VIEWBOX = {
  x: -24,
  y: -218,
  width: 1048,
  height: 1045,
} as const;

export const HYBRID_ORTHO_FRUSTUM = {
  left: -1.31,
  right: 1.31,
  top: 2.545,
  bottom: -0.0675,
  near: 0.1,
  far: 20,
} as const;

export const VIEW_YAW_RAD: Record<SkeletonViewAngle, number> = {
  front: 0,
  side: -Math.PI / 2,
  back: Math.PI,
};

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

export interface ProjectedRigLandmarks {
  angle: SkeletonViewAngle;
  vitruvianWeight: number;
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

export interface RigCalibrationTelemetry {
  loaded: boolean;
  angle: SkeletonViewAngle;
  vitruvianWeight: number;
  skinHeightSvg: number;
  skeletonHeightSvg: number;
  skinBounds: BoundingBox2D;
  skeletonBounds: BoundingBox2D;
  jointDeltasSvg: Record<string, number>;
  maxJointErrorSvg: number;
  containmentOk: boolean;
  headRatios?: { x: number; y: number; z: number };
  thoracicBackClearanceMm?: number;
  neutralShoulderDrop?: boolean;
  zAnatomyMeshes?: Record<string, number>;
  usedNativeSkin?: boolean;
  rigBonesCount?: number;
}

export interface RigHandles {
  root: THREE.Object3D;
  wrapper: THREE.Group;
  bones: Record<string, THREE.Object3D | null>;
  restQuats: Map<THREE.Object3D, THREE.Quaternion>;
  restScales: Map<THREE.Object3D, THREE.Vector3>;
  restPositions: Map<THREE.Object3D, THREE.Vector3>;
  baseScale: number;
  calibratedScaleVec: THREE.Vector3;
  calibratedOffsetVec: THREE.Vector3;
  restClavLenL: number;
  restClavLenR: number;
  pelvisScaleX: number;
  thoraxScaleXZ: number;
  thoraxSpineZOffset: number;
  headScale: number;
  headLocalOffset: THREE.Vector3;
  headRatios?: { x: number; y: number; z: number };
  thoracicBackClearanceMm?: number;
  neutralShoulderDrop?: boolean;
  kind: 'anatomy' | 'skeleton';
}

const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpV3 = new THREE.Vector3();
const _tmpV4 = new THREE.Vector3();
const _tmpQ1 = new THREE.Quaternion();
const _tmpQ2 = new THREE.Quaternion();
const _tmpQ3 = new THREE.Quaternion();

/**
 * Resolves Three.js GLTFLoader bones cleanly regardless of Mixamo `:` or `.` character stripping
 * performed by `THREE.PropertyBinding.sanitizeNodeName`.
 */
export function findBoneByNameOrPrefix(
  root: THREE.Object3D,
  candidates: string[],
): THREE.Object3D | null {
  const normalizeName = (s: string) => s.replace(/[.:]/g, '');
  const cleanCandidates = candidates.map(normalizeName);

  let exactMatch: THREE.Object3D | null = null;
  let prefixMatch: THREE.Object3D | null = null;

  root.traverse((obj) => {
    const cleaned = normalizeName(obj.name);
    for (const c of cleanCandidates) {
      if (!exactMatch && cleaned === c) {
        exactMatch = obj;
        break;
      }
      if (!prefixMatch && cleaned.startsWith(c)) {
        prefixMatch = obj;
      }
    }
  });

  return exactMatch ?? prefixMatch;
}

/**
 * Finds the furthest descendant bone from `anchorBone` matching an optional name predicate
 * (e.g., distal middle finger phalanx `FING_MID_C` instead of proximal knuckle `FING_MID_A`).
 */
function findFurthestDescendantBone(
  anchorBone: THREE.Object3D | null,
  preferredPredicate?: (name: string) => boolean,
): THREE.Object3D | null {
  if (!anchorBone) return null;
  anchorBone.updateMatrixWorld(true);
  const origin = new THREE.Vector3();
  anchorBone.getWorldPosition(origin);
  const pos = new THREE.Vector3();

  let bestPref: THREE.Object3D | null = null;
  let bestPrefDist = -1;
  let bestAny: THREE.Object3D | null = null;
  let bestAnyDist = -1;

  anchorBone.traverse((obj) => {
    if (obj === anchorBone || !(obj as THREE.Bone).isBone) return;
    if (/CONTROL_|MCH_.*(Tar|UP|IK)/i.test(obj.name)) return;
    obj.getWorldPosition(pos);
    const d = pos.distanceTo(origin);
    if (d > bestAnyDist) {
      bestAnyDist = d;
      bestAny = obj;
    }
    if (preferredPredicate && preferredPredicate(obj.name) && d > bestPrefDist) {
      bestPrefDist = d;
      bestPref = obj;
    }
  });

  return bestPref ?? bestAny;
}

/**
 * Finds the furthest anterior (+Z) symmetrical toe tip descendant of a foot bone.
 */
function findDistalToeBone(
  footBone: THREE.Object3D | null,
  sideSuffix: 'L' | 'R',
): THREE.Object3D | null {
  if (!footBone) return null;
  footBone.updateMatrixWorld(true);

  let exactBigToe: THREE.Object3D | null = null;
  let exactMidToe: THREE.Object3D | null = null;
  let furthestZBone: THREE.Object3D | null = null;
  let maxZ = -Infinity;
  const pos = new THREE.Vector3();

  footBone.traverse((obj) => {
    if (obj === footBone || !(obj as THREE.Bone).isBone) return;
    if (/CONTROL_|MCH_/i.test(obj.name)) return;
    const cleaned = obj.name.replace(/[.:]/g, '');
    if (cleaned.startsWith(`TOE_BIG_B${sideSuffix}`)) {
      exactBigToe = obj;
    } else if (cleaned.startsWith(`TOE_MID_C${sideSuffix}`)) {
      exactMidToe = obj;
    }
    obj.getWorldPosition(pos);
    if (pos.z > maxZ) {
      maxZ = pos.z;
      furthestZBone = obj;
    }
  });

  return exactBigToe ?? exactMidToe ?? furthestZBone;
}

/**
 * Bone mapping for `/models/mannequin-3.glb` (Mixamo Ch36 smooth human surface rig).
 * Avoids collapsed *_End leaf nodes that fold back to local origin in Mixamo GLBs.
 */
export function buildAnatomyRigHandles(
  root: THREE.Object3D,
  wrapper: THREE.Group,
): RigHandles {
  const bones: Record<string, THREE.Object3D | null> = {
    pelvis: findBoneByNameOrPrefix(root, ['mixamorig1:Hips_01', 'mixamorig1:Hips']),
    spine01: findBoneByNameOrPrefix(root, ['mixamorig1:Spine_02', 'mixamorig1:Spine']),
    spine02: findBoneByNameOrPrefix(root, ['mixamorig1:Spine1_03', 'mixamorig1:Spine1']),
    spine03: findBoneByNameOrPrefix(root, ['mixamorig1:Spine2_04', 'mixamorig1:Spine2']),
    neck: findBoneByNameOrPrefix(root, ['mixamorig1:Neck_05', 'mixamorig1:Neck']),
    head: findBoneByNameOrPrefix(root, ['mixamorig1:Head_06', 'mixamorig1:Head']),
    clavicleL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftShoulder_08', 'mixamorig1:LeftShoulder']),
    clavicleR: findBoneByNameOrPrefix(root, ['mixamorig1:RightShoulder_032', 'mixamorig1:RightShoulder']),
    upperArmL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftArm_09', 'mixamorig1:LeftArm']),
    upperArmR: findBoneByNameOrPrefix(root, ['mixamorig1:RightArm_033', 'mixamorig1:RightArm']),
    lowerArmL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftForeArm_010', 'mixamorig1:LeftForeArm']),
    lowerArmR: findBoneByNameOrPrefix(root, ['mixamorig1:RightForeArm_034', 'mixamorig1:RightForeArm']),
    handL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftHand_011', 'mixamorig1:LeftHand']),
    handR: findBoneByNameOrPrefix(root, ['mixamorig1:RightHand_035', 'mixamorig1:RightHand']),
    handTipL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftHandMiddle3_022', 'mixamorig1:LeftHandMiddle2']),
    handTipR: findBoneByNameOrPrefix(root, ['mixamorig1:RightHandMiddle3_046', 'mixamorig1:RightHandMiddle2']),
    thumbL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftHandThumb2_013', 'mixamorig1:LeftHandThumb1']),
    thumbR: findBoneByNameOrPrefix(root, ['mixamorig1:RightHandThumb2_037', 'mixamorig1:RightHandThumb1']),
    thighL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftUpLeg_056', 'mixamorig1:LeftUpLeg']),
    thighR: findBoneByNameOrPrefix(root, ['mixamorig1:RightUpLeg_00', 'mixamorig1:RightUpLeg']),
    calfL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftLeg_057', 'mixamorig1:LeftLeg']),
    calfR: findBoneByNameOrPrefix(root, ['mixamorig1:RightLeg_061', 'mixamorig1:RightLeg']),
    footL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftFoot_058', 'mixamorig1:LeftFoot']),
    footR: findBoneByNameOrPrefix(root, ['mixamorig1:RightFoot_062', 'mixamorig1:RightFoot']),
    footTipL: findBoneByNameOrPrefix(root, ['mixamorig1:LeftToeBase_059', 'mixamorig1:LeftToeBase']),
    footTipR: findBoneByNameOrPrefix(root, ['mixamorig1:RightToeBase_063', 'mixamorig1:RightToeBase']),
  };

  const restQuats = new Map<THREE.Object3D, THREE.Quaternion>();
  const restScales = new Map<THREE.Object3D, THREE.Vector3>();
  const restPositions = new Map<THREE.Object3D, THREE.Vector3>();
  Object.values(bones).forEach((b) => {
    if (b) {
      restQuats.set(b, b.quaternion.clone());
      restScales.set(b, b.scale.clone());
      restPositions.set(b, b.position.clone());
    }
  });

  return {
    root,
    wrapper,
    bones,
    restQuats,
    restScales,
    restPositions,
    baseScale: 1,
    calibratedScaleVec: new THREE.Vector3(1, 1, 1),
    calibratedOffsetVec: new THREE.Vector3(0, 0, 0),
    restClavLenL: 0.16,
    restClavLenR: 0.16,
    pelvisScaleX: 1,
    thoraxScaleXZ: 1,
    thoraxSpineZOffset: 0,
    headScale: 1,
    headLocalOffset: new THREE.Vector3(),
    kind: 'anatomy',
  };
}

/**
 * Bone mapping for `/models/skeleton-rig.glb` with deterministic distal finger/toe discovery
 * and full shoulder girdle / pelvic compensation handles.
 */
export function buildSkeletonRigHandles(
  root: THREE.Object3D,
  wrapper: THREE.Group,
): RigHandles {
  root.updateMatrixWorld(true);

  const handL = findBoneByNameOrPrefix(root, ['HAND.L_81', 'HAND.L']);
  const handR = findBoneByNameOrPrefix(root, ['HAND.R_123', 'HAND.R']);
  const footL = findBoneByNameOrPrefix(root, ['FOOT.L_231', 'FOOT.L']);
  const footR = findBoneByNameOrPrefix(root, ['FOOT.R_192', 'FOOT.R_190', 'FOOT.R']);

  const handTipL = findFurthestDescendantBone(handL, (n) => /FING_MID/i.test(n));
  const handTipR = findFurthestDescendantBone(handR, (n) => /FING_MID/i.test(n));
  const footTipL = findDistalToeBone(footL, 'L');
  const footTipR = findDistalToeBone(footR, 'R');

  const bones: Record<string, THREE.Object3D | null> = {
    pelvis: findBoneByNameOrPrefix(root, ['PELVIS_235', 'PELVIS']),
    spineL5: findBoneByNameOrPrefix(root, ['VERTEBRAE_L5_156', 'VERTEBRAE_L5']),
    spine01: findBoneByNameOrPrefix(root, ['VERTEBRAE_L3_154', 'VERTEBRAE_L3']),
    spineT12: findBoneByNameOrPrefix(root, ['VERTEBRAE_T12_150', 'VERTEBRAE_T12']),
    spine02: findBoneByNameOrPrefix(root, ['VERTEBRAE_T8_142', 'VERTEBRAE_T8']),
    spine03: findBoneByNameOrPrefix(root, ['VERTEBRAE_T1_43', 'VERTEBRAE_T1']),
    sternum: findBoneByNameOrPrefix(root, ['STERNUM_127', 'STERNUM_']),
    sternumTail: findBoneByNameOrPrefix(root, ['STERNUM_TAIL_44', 'STERNUM_TAIL']),
    neck: findBoneByNameOrPrefix(root, ['VERTEBRAE_C7_42', 'VERTEBRAE_C7']),
    head: findBoneByNameOrPrefix(root, ['HEAD_29', 'HEAD_']),
    headTop: findBoneByNameOrPrefix(root, ['HEAD.001_27', 'HEAD.001']),
    jaw: findBoneByNameOrPrefix(root, ['JAW_26', 'JAW_']),
    pivShoulderL: findBoneByNameOrPrefix(root, ['PIV_SHOULDER.L_85', 'PIV_SHOULDER.L']),
    pivShoulderR: findBoneByNameOrPrefix(root, ['PIV_SHOULDER.R_126', 'PIV_SHOULDER.R']),
    clavicleL: findBoneByNameOrPrefix(root, ['CLAVICLE.L_45', 'CLAVICLE.L']),
    clavicleR: findBoneByNameOrPrefix(root, ['CLAVICLE.R_86', 'CLAVICLE.R']),
    scapulaL: findBoneByNameOrPrefix(root, ['SCAPULA.L_84', 'SCAPULA.L']),
    scapulaR: findBoneByNameOrPrefix(root, ['SCAPULA.R_87', 'SCAPULA.R']),
    upperArmL: findBoneByNameOrPrefix(root, ['HUMERUS.L_83', 'HUMERUS.L']),
    upperArmR: findBoneByNameOrPrefix(root, ['HUMERUS.R_125', 'HUMERUS.R']),
    lowerArmL: findBoneByNameOrPrefix(root, ['MCH_forearm.L_82', 'MCH_forearm.L']),
    lowerArmR: findBoneByNameOrPrefix(root, ['MCH_forearm.R_124', 'MCH_forearm.R']),
    handL,
    handR,
    handTipL,
    handTipR,
    thumbL: findBoneByNameOrPrefix(root, ['THUMB_PALM.L_54', 'THUMB_PALM.L']),
    thumbR: findBoneByNameOrPrefix(root, ['THUMB_PALM.R_98', 'THUMB_PALM.R']),
    thumbTipL: findBoneByNameOrPrefix(root, ['FING_THUMB_B.L_52', 'FING_THUMB_B.L']),
    thumbTipR: findBoneByNameOrPrefix(root, ['FING_THUMB_B.R_96', 'FING_THUMB_B.R']),
    thighL: findBoneByNameOrPrefix(root, ['MCH_femur.L_234', 'MCH_femur.L']),
    thighR: findBoneByNameOrPrefix(root, ['MCH_femur.R_195', 'MCH_femur.R']),
    femurVisualL: findBoneByNameOrPrefix(root, ['FEMUR.L_233', 'FEMUR.L']),
    femurVisualR: findBoneByNameOrPrefix(root, ['FEMUR.R_194', 'FEMUR.R']),
    calfL: findBoneByNameOrPrefix(root, ['TIBIA.L_232', 'TIBIA.L']),
    calfR: findBoneByNameOrPrefix(root, ['TIBIA.R_193', 'TIBIA.R']),
    footL,
    footR,
    footTipL,
    footTipR,
  };

  const restQuats = new Map<THREE.Object3D, THREE.Quaternion>();
  const restScales = new Map<THREE.Object3D, THREE.Vector3>();
  const restPositions = new Map<THREE.Object3D, THREE.Vector3>();
  Object.values(bones).forEach((b) => {
    if (b) {
      restQuats.set(b, b.quaternion.clone());
      restScales.set(b, b.scale.clone());
      restPositions.set(b, b.position.clone());
    }
  });

  // Measure rest local clavicle-to-humerus distance in model units (for proportional clavicle scaling)
  let restClavLenL = 3.716;
  let restClavLenR = 3.716;
  if (bones.clavicleL && bones.upperArmL) {
    bones.clavicleL.getWorldPosition(_tmpV1);
    bones.upperArmL.getWorldPosition(_tmpV2);
    restClavLenL = Math.max(0.5, _tmpV1.distanceTo(_tmpV2));
  }
  if (bones.clavicleR && bones.upperArmR) {
    bones.clavicleR.getWorldPosition(_tmpV1);
    bones.upperArmR.getWorldPosition(_tmpV2);
    restClavLenR = Math.max(0.5, _tmpV1.distanceTo(_tmpV2));
  }

  return {
    root,
    wrapper,
    bones,
    restQuats,
    restScales,
    restPositions,
    baseScale: 1,
    calibratedScaleVec: new THREE.Vector3(1, 1, 1),
    calibratedOffsetVec: new THREE.Vector3(0, 0, 0),
    restClavLenL,
    restClavLenR,
    pelvisScaleX: 1,
    thoraxScaleXZ: 1,
    thoraxSpineZOffset: 0,
    headScale: 1,
    headLocalOffset: new THREE.Vector3(),
    kind: 'skeleton',
  };
}

/**
 * Computes true deformed world bounds across regular meshes and SkinnedMeshes.
 * Optional Y-band and maxAbsX filters allow measuring isolated regions (head, thorax, pelvis).
 */
export function computeSkinnedBounds(
  root: THREE.Object3D,
  targetSamples = 1800,
  yFilter?: { minY: number; maxY: number },
  maxAbsX?: number,
): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const temp = new THREE.Vector3();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || mesh.name === 'codex-conformal-ecorche-muscle') return;
    const posAttr = mesh.geometry.getAttribute('position');
    if (!posAttr) return;

    const count = posAttr.count;
    const stride = Math.max(1, Math.floor(count / targetSamples));
    const skinned = obj as THREE.SkinnedMesh;

    if (skinned.isSkinnedMesh && typeof skinned.getVertexPosition === 'function') {
      skinned.skeleton?.update();
      for (let i = 0; i < count; i += stride) {
        skinned.getVertexPosition(i, temp);
        temp.applyMatrix4(skinned.matrixWorld);
        if (maxAbsX !== undefined && Math.abs(temp.x) > maxAbsX) continue;
        if (!yFilter || (temp.y >= yFilter.minY && temp.y <= yFilter.maxY)) {
          box.expandByPoint(temp);
        }
      }
    } else {
      for (let i = 0; i < count; i += stride) {
        temp.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
        if (maxAbsX !== undefined && Math.abs(temp.x) > maxAbsX) continue;
        if (!yFilter || (temp.y >= yFilter.minY && temp.y <= yFilter.maxY)) {
          box.expandByPoint(temp);
        }
      }
    }
  });

  return box;
}

/**
 * Restores every tracked bone's rest quaternion, scale, and local position cleanly.
 */
export function resetRigPose(handle: RigHandles): void {
  handle.restQuats.forEach((q, bone) => {
    bone.quaternion.copy(q);
  });
  handle.restScales.forEach((s, bone) => {
    bone.scale.copy(s);
  });
  handle.restPositions.forEach((p, bone) => {
    bone.position.copy(p);
  });
  handle.wrapper.updateMatrixWorld(true);
}

/**
 * Scales `bone` cleanly along its longitudinal axis toward `childBone` by `ratio`
 * (with gently damped radial cross-section so bone girth stays sculptural) and applies
 * exact inverse scale on `childBone` when `compensateChild === true` so downstream
 * limbs, hands, and feet never distort.
 */
export function scaleBoneAlongAxis(
  bone: THREE.Object3D | null | undefined,
  childBone: THREE.Object3D | null | undefined,
  ratio: number,
  compensateChild = true,
): void {
  if (!bone || !childBone || !Number.isFinite(ratio) || ratio <= 0.25 || ratio >= 2.5) return;

  const dirLocal = _tmpV1.copy(childBone.position);
  if (dirLocal.lengthSq() < 1e-8) return;
  dirLocal.normalize();

  const ax = Math.abs(dirLocal.x);
  const ay = Math.abs(dirLocal.y);
  const az = Math.abs(dirLocal.z);

  const rad = THREE.MathUtils.clamp(1 + (ratio - 1) * 0.3, 0.84, 1.16);
  let sx = rad;
  let sy = rad;
  let sz = rad;

  if (ay >= ax && ay >= az) {
    sy = ratio;
  } else if (ax >= ay && ax >= az) {
    sx = ratio;
  } else {
    sz = ratio;
  }

  bone.scale.multiply(new THREE.Vector3(sx, sy, sz));
  if (compensateChild) {
    childBone.scale.multiply(new THREE.Vector3(1 / sx, 1 / sy, 1 / sz));
  }
  bone.updateMatrixWorld(true);
}

/**
 * Rotates a bone cleanly in parent-local space so a limb segment aligns to targetWorldDir
 * via shortest-arc quaternion, without gimbal twist jumps.
 */
export function alignBoneSegmentToWorldDir(
  bone: THREE.Object3D | null | undefined,
  childOrLocalAxis: THREE.Object3D | THREE.Vector3 | null | undefined,
  targetWorldDir: THREE.Vector3,
): void {
  if (!bone || !bone.parent) return;
  bone.updateMatrixWorld(true);

  const curDir = _tmpV1;
  if (childOrLocalAxis && 'isObject3D' in childOrLocalAxis) {
    bone.getWorldPosition(_tmpV2);
    childOrLocalAxis.getWorldPosition(_tmpV3);
    curDir.subVectors(_tmpV3, _tmpV2);
  } else if (childOrLocalAxis && childOrLocalAxis instanceof THREE.Vector3) {
    curDir.copy(childOrLocalAxis).transformDirection(bone.matrixWorld);
  } else {
    curDir.set(0, 1, 0).transformDirection(bone.matrixWorld);
  }

  if (curDir.lengthSq() < 1e-8) return;
  curDir.normalize();

  const desired = _tmpV2.copy(targetWorldDir).normalize();
  if (curDir.distanceToSquared(desired) < 1e-8) return;

  _tmpQ1.setFromUnitVectors(curDir, desired);
  bone.getWorldQuaternion(_tmpQ2);
  _tmpQ2.premultiply(_tmpQ1);

  bone.parent.getWorldQuaternion(_tmpQ3);
  _tmpQ3.invert();
  bone.quaternion.copy(_tmpQ3.multiply(_tmpQ2));
  bone.updateMatrixWorld(true);
}

/**
 * Moves a bone's local position inside its parent so its exact world position matches `targetWorld`.
 */
function snapBoneWorldPosition(
  bone: THREE.Object3D | null | undefined,
  targetWorld: THREE.Vector3,
): void {
  if (!bone || !bone.parent) return;
  bone.parent.updateMatrixWorld(true);
  const localPos = targetWorld.clone();
  bone.parent.worldToLocal(localPos);
  bone.position.copy(localPos);
  bone.updateMatrixWorld(true);
}

function getWorldPos(bone: THREE.Object3D | null | undefined): THREE.Vector3 {
  const out = new THREE.Vector3();
  if (bone) bone.getWorldPosition(out);
  return out;
}

/**
 * Poses Layer 3 (`mannequin-3.glb`) FIRST for the given `vitruvianWeight` in yaw=0 space.
 */
function poseAnatomyOnly(anatomy: RigHandles, vitruvianWeight: number): void {
  resetRigPose(anatomy);
  const t = Math.max(0, Math.min(1, vitruvianWeight));

  const armNeutralL = new THREE.Vector3(0.20, -0.978, 0.02).normalize();
  const armNeutralR = new THREE.Vector3(-0.20, -0.978, 0.02).normalize();
  const forearmNeutralL = new THREE.Vector3(0.14, -0.988, 0.04).normalize();
  const forearmNeutralR = new THREE.Vector3(-0.14, -0.988, 0.04).normalize();

  const armVitruvianAngle = (24 * Math.PI) / 180;
  const armVitL = new THREE.Vector3(Math.cos(armVitruvianAngle), Math.sin(armVitruvianAngle), 0);
  const armVitR = new THREE.Vector3(-Math.cos(armVitruvianAngle), Math.sin(armVitruvianAngle), 0);

  const targetUpperL = _tmpV1.copy(armNeutralL).lerp(armVitL, t).normalize().clone();
  const targetUpperR = _tmpV1.copy(armNeutralR).lerp(armVitR, t).normalize().clone();
  const targetLowerL = _tmpV1.copy(forearmNeutralL).lerp(armVitL, t).normalize().clone();
  const targetLowerR = _tmpV1.copy(forearmNeutralR).lerp(armVitR, t).normalize().clone();

  const clavNeutralL = new THREE.Vector3(0.992, -0.035, -0.12).normalize();
  const clavNeutralR = new THREE.Vector3(-0.992, -0.035, -0.12).normalize();
  const clavVitL = new THREE.Vector3(0.94, 0.27, -0.10).normalize();
  const clavVitR = new THREE.Vector3(-0.94, 0.27, -0.10).normalize();
  const targetClavL = clavNeutralL.clone().lerp(clavVitL, t).normalize();
  const targetClavR = clavNeutralR.clone().lerp(clavVitR, t).normalize();

  const legSpreadRad = (21 * Math.PI) / 180;
  const anLegNeutralL = new THREE.Vector3(0.008, -0.9999, 0).normalize();
  const anLegNeutralR = new THREE.Vector3(-0.008, -0.9999, 0).normalize();
  const legVitL = new THREE.Vector3(Math.sin(legSpreadRad), -Math.cos(legSpreadRad), 0);
  const legVitR = new THREE.Vector3(-Math.sin(legSpreadRad), -Math.cos(legSpreadRad), 0);

  const anTargetLegL = anLegNeutralL.clone().lerp(legVitL, t).normalize();
  const anTargetLegR = anLegNeutralR.clone().lerp(legVitR, t).normalize();

  alignBoneSegmentToWorldDir(anatomy.bones.clavicleL, anatomy.bones.upperArmL, targetClavL);
  alignBoneSegmentToWorldDir(anatomy.bones.clavicleR, anatomy.bones.upperArmR, targetClavR);
  alignBoneSegmentToWorldDir(anatomy.bones.upperArmL, anatomy.bones.lowerArmL, targetUpperL);
  alignBoneSegmentToWorldDir(anatomy.bones.upperArmR, anatomy.bones.lowerArmR, targetUpperR);
  alignBoneSegmentToWorldDir(anatomy.bones.lowerArmL, anatomy.bones.handL, targetLowerL);
  alignBoneSegmentToWorldDir(anatomy.bones.lowerArmR, anatomy.bones.handR, targetLowerR);

  alignBoneSegmentToWorldDir(anatomy.bones.thighL, anatomy.bones.calfL, anTargetLegL);
  alignBoneSegmentToWorldDir(anatomy.bones.thighR, anatomy.bones.calfR, anTargetLegR);
  alignBoneSegmentToWorldDir(anatomy.bones.calfL, anatomy.bones.footL, anTargetLegL);
  alignBoneSegmentToWorldDir(anatomy.bones.calfR, anatomy.bones.footR, anTargetLegR);

  anatomy.wrapper.updateMatrixWorld(true);
}

/**
 * Applies a world-space incremental twist rotation around `axisWorld` so the vector from `bone`
 * to `refChild` matches `targetRefDir` in the plane perpendicular to `axisWorld` (fixes hand palm roll).
 */
function alignBoneTwistToWorldDir(
  bone: THREE.Object3D | null | undefined,
  refChild: THREE.Object3D | null | undefined,
  axisWorld: THREE.Vector3,
  targetRefDir: THREE.Vector3,
): void {
  if (!bone || !bone.parent || !refChild) return;
  bone.updateMatrixWorld(true);

  const axis = _tmpV1.copy(axisWorld);
  if (axis.lengthSq() < 1e-8) return;
  axis.normalize();

  const bPos = getWorldPos(bone);
  const rPos = getWorldPos(refChild);
  const cur = _tmpV2.subVectors(rPos, bPos);
  cur.addScaledVector(axis, -cur.dot(axis));

  const des = _tmpV3.copy(targetRefDir);
  des.addScaledVector(axis, -des.dot(axis));

  if (cur.lengthSq() < 1e-6 || des.lengthSq() < 1e-6) return;
  cur.normalize();
  des.normalize();

  const dot = THREE.MathUtils.clamp(cur.dot(des), -1, 1);
  const cross = _tmpV4.crossVectors(cur, des);
  const angle = Math.atan2(cross.dot(axis), dot);
  if (Math.abs(angle) < 1e-4) return;

  _tmpQ1.setFromAxisAngle(axis, angle);
  bone.getWorldQuaternion(_tmpQ2);
  _tmpQ2.premultiply(_tmpQ1);

  bone.parent.getWorldQuaternion(_tmpQ3);
  _tmpQ3.invert();
  bone.quaternion.copy(_tmpQ3.multiply(_tmpQ2));
  bone.updateMatrixWorld(true);
}

/**
 * Deterministic 6-step joint-by-joint retargeting solver:
 * Locks Layer 1 (`skeleton-rig.glb`) strictly inside & concentric with Layer 3 (`mannequin-3.glb`)
 * using strict uniform wrapper scaling (ZERO non-uniform ancestor shear!), 3D hipMid root lock,
 * exact joint snapping, align-then-scale limb matching, clavicle/scapula bridging, and cranium containment.
 */
function retargetSkeletonToAnatomy(
  anatomy: RigHandles,
  skeleton: RigHandles,
  vitruvianWeight: number,
): void {
  const t = Math.max(0, Math.min(1, vitruvianWeight));

  anatomy.wrapper.updateMatrixWorld(true);
  resetRigPose(skeleton);

  // Extract immutable live 3D targets from Layer 3 (mannequin-3.glb)
  const A = {
    pelvis: getWorldPos(anatomy.bones.pelvis),
    neck: getWorldPos(anatomy.bones.neck),
    head: getWorldPos(anatomy.bones.head),
    upperArmL: getWorldPos(anatomy.bones.upperArmL),
    upperArmR: getWorldPos(anatomy.bones.upperArmR),
    lowerArmL: getWorldPos(anatomy.bones.lowerArmL),
    lowerArmR: getWorldPos(anatomy.bones.lowerArmR),
    handL: getWorldPos(anatomy.bones.handL),
    handR: getWorldPos(anatomy.bones.handR),
    handTipL: getWorldPos(anatomy.bones.handTipL),
    handTipR: getWorldPos(anatomy.bones.handTipR),
    thumbL: getWorldPos(anatomy.bones.thumbL),
    thumbR: getWorldPos(anatomy.bones.thumbR),
    thighL: getWorldPos(anatomy.bones.thighL),
    thighR: getWorldPos(anatomy.bones.thighR),
    calfL: getWorldPos(anatomy.bones.calfL),
    calfR: getWorldPos(anatomy.bones.calfR),
    footL: getWorldPos(anatomy.bones.footL),
    footR: getWorldPos(anatomy.bones.footR),
    footTipL: getWorldPos(anatomy.bones.footTipL),
    footTipR: getWorldPos(anatomy.bones.footTipR),
  };
  const A_hipMid = A.thighL.clone().add(A.thighR).multiplyScalar(0.5);

  // 1. Strict uniform wrapper scale (ZERO non-uniform X/Z squash so abducted limbs never shrink or shear)
  skeleton.wrapper.scale.setScalar(skeleton.baseScale);
  skeleton.wrapper.position.copy(skeleton.calibratedOffsetVec);
  skeleton.wrapper.updateMatrixWorld(true);

  // 2. 3D Hip-Mid Root Lock: S.hipMid === A.hipMid
  const S_thighL0 = getWorldPos(skeleton.bones.thighL);
  const S_thighR0 = getWorldPos(skeleton.bones.thighR);
  const S_hipMid = S_thighL0.clone().add(S_thighR0).multiplyScalar(0.5);
  skeleton.wrapper.position.add(_tmpV4.subVectors(A_hipMid, S_hipMid));
  skeleton.wrapper.updateMatrixWorld(true);

  // Align lumbar/thoracic spine cleanly toward A.neck so neck aligns in BOTH Y and Z (Side profile)
  if (skeleton.bones.spine01 && skeleton.bones.neck) {
    const sSpine01 = getWorldPos(skeleton.bones.spine01);
    alignBoneSegmentToWorldDir(
      skeleton.bones.spine01,
      skeleton.bones.neck,
      _tmpV4.subVectors(A.neck, sSpine01),
    );
    const sNeckAfterAim = getWorldPos(skeleton.bones.neck);
    const distA = sSpine01.distanceTo(A.neck);
    const distS = sSpine01.distanceTo(sNeckAfterAim);
    if (distS > 0.1 && Math.abs(distA - distS) > 0.004) {
      const rSpine = THREE.MathUtils.clamp(distA / distS, 0.9, 1.12);
      skeleton.bones.spine01.scale.y *= rSpine;
      skeleton.bones.neck.scale.y /= rSpine;
      skeleton.wrapper.updateMatrixWorld(true);
    }
  }

  // Subtle anterior thoracic shift so spinous processes stay cleanly inside Side-view back contour
  if (skeleton.thoraxSpineZOffset > 1e-4 && skeleton.bones.spineT12) {
    const t12World = getWorldPos(skeleton.bones.spineT12);
    t12World.z += skeleton.thoraxSpineZOffset;
    snapBoneWorldPosition(skeleton.bones.spineT12, t12World);
  }

  // 3. Exact Lower-Limb Joint-by-Joint Retargeting (Align FIRST, then exact longitudinal scale)
  const retargetLeg = (side: 'L' | 'R') => {
    const thigh = skeleton.bones[`thigh${side}`];
    const calf = skeleton.bones[`calf${side}`];
    const foot = skeleton.bones[`foot${side}`];
    const footTip = skeleton.bones[`footTip${side}`];
    const aThigh = side === 'L' ? A.thighL : A.thighR;
    const aCalf = side === 'L' ? A.calfL : A.calfR;
    const aFoot = side === 'L' ? A.footL : A.footR;
    const aFootTip = side === 'L' ? A.footTipL : A.footTipR;

    if (!thigh || !calf || !foot) return;

    // Hip socket snap (0.0 mm error)
    snapBoneWorldPosition(thigh, aThigh);

    // Femur aim + exact length scale -> 0.0 mm knee error
    alignBoneSegmentToWorldDir(thigh, calf, _tmpV4.subVectors(aCalf, aThigh));
    const lenAThigh = aThigh.distanceTo(aCalf);
    const lenSThigh = getWorldPos(thigh).distanceTo(getWorldPos(calf));
    if (lenSThigh > 0.05) {
      scaleBoneAlongAxis(thigh, calf, lenAThigh / lenSThigh, true);
    }

    // Tibia aim + exact length scale -> 0.0 mm ankle error
    alignBoneSegmentToWorldDir(calf, foot, _tmpV4.subVectors(aFoot, aCalf));
    const lenACalf = aCalf.distanceTo(aFoot);
    const lenSCalf = getWorldPos(calf).distanceTo(getWorldPos(foot));
    if (lenSCalf > 0.05) {
      scaleBoneAlongAxis(calf, foot, lenACalf / lenSCalf, true);
    }

    // Foot aim & toe containment scale
    if (footTip) {
      alignBoneSegmentToWorldDir(foot, footTip, _tmpV4.subVectors(aFootTip, aFoot));
      const lenAFoot = aFoot.distanceTo(aFootTip);
      const lenSFoot = getWorldPos(foot).distanceTo(getWorldPos(footTip));
      if (lenSFoot > 0.02) {
        const footScale = Math.min(0.92, (0.86 * lenAFoot) / lenSFoot);
        if (footScale < 1 && footScale > 0.5) {
          foot.scale.multiplyScalar(footScale);
          foot.updateMatrixWorld(true);
        }
      }
    }
  };
  retargetLeg('L');
  retargetLeg('R');

  // 4. Exact Upper-Limb & Shoulder Girdle Joint-by-Joint Retargeting (Left & Right)
  const retargetArm = (side: 'L' | 'R') => {
    const clav = skeleton.bones[`clavicle${side}`];
    const scap = skeleton.bones[`scapula${side}`];
    const upperArm = skeleton.bones[`upperArm${side}`];
    const lowerArm = skeleton.bones[`lowerArm${side}`];
    const hand = skeleton.bones[`hand${side}`];
    const handTip = skeleton.bones[`handTip${side}`];
    const skThumbTip = skeleton.bones[`thumbTip${side}`];
    const aUpper = side === 'L' ? A.upperArmL : A.upperArmR;
    const aLower = side === 'L' ? A.lowerArmL : A.lowerArmR;
    const aHand = side === 'L' ? A.handL : A.handR;
    const aHandTip = side === 'L' ? A.handTipL : A.handTipR;
    const aThumb = side === 'L' ? A.thumbL : A.thumbR;

    if (!upperArm || !lowerArm || !hand) return;

    // Shoulder socket snap (0.0 mm error in Neutral & Vitruvian)
    snapBoneWorldPosition(upperArm, aUpper);

    // Bridge CLAVICLE from sternoclavicular origin straight to acromion target
    if (clav) {
      const sClav = getWorldPos(clav);
      const acromionTarget = _tmpV3.copy(aUpper).add(new THREE.Vector3(0, 0.012, 0));
      const clavToShoulder = _tmpV4.subVectors(acromionTarget, sClav);
      const curDist = clavToShoulder.length();
      if (curDist > 0.03) {
        alignBoneSegmentToWorldDir(clav, new THREE.Vector3(0, 1, 0), clavToShoulder);
        const restWorldClav =
          (side === 'L' ? skeleton.restClavLenL : skeleton.restClavLenR) * skeleton.baseScale;
        if (restWorldClav > 0.02) {
          const clavRatio = THREE.MathUtils.clamp((curDist / restWorldClav) * 0.96, 0.82, 1.32);
          clav.scale.y *= clavRatio;
          clav.updateMatrixWorld(true);
        }
      }
    }

    // Tuck SCAPULA cleanly inside mannequin-3's posterior thoracic wall (+Z nudge + upward Vitruvian glide)
    if (scap && scap.parent) {
      const curScapWorld = getWorldPos(scap);
      curScapWorld.z += 0.032; // pulls scapula cleanly forward inside back skin envelope
      snapBoneWorldPosition(scap, curScapWorld);
      if (t > 1e-4) {
        const deg = (side === 'L' ? 14 : -14) * t;
        const worldRot = _tmpQ1.setFromAxisAngle(new THREE.Vector3(0, 0, 1), (deg * Math.PI) / 180);
        scap.getWorldQuaternion(_tmpQ2);
        _tmpQ2.premultiply(worldRot);
        scap.parent.getWorldQuaternion(_tmpQ3);
        _tmpQ3.invert();
        scap.quaternion.copy(_tmpQ3.multiply(_tmpQ2));
        scap.updateMatrixWorld(true);
      }
    }

    // Humerus aim + exact length scale -> 0.0 mm elbow error
    alignBoneSegmentToWorldDir(upperArm, lowerArm, _tmpV4.subVectors(aLower, aUpper));
    const lenAUpper = aUpper.distanceTo(aLower);
    const lenSUpper = getWorldPos(upperArm).distanceTo(getWorldPos(lowerArm));
    if (lenSUpper > 0.04) {
      scaleBoneAlongAxis(upperArm, lowerArm, lenAUpper / lenSUpper, true);
    }

    // Forearm aim + exact length scale -> 0.0 mm wrist error
    alignBoneSegmentToWorldDir(lowerArm, hand, _tmpV4.subVectors(aHand, aLower));
    const lenALower = aLower.distanceTo(aHand);
    const lenSLower = getWorldPos(lowerArm).distanceTo(getWorldPos(hand));
    if (lenSLower > 0.04) {
      scaleBoneAlongAxis(lowerArm, hand, lenALower / lenSLower, true);
    }

    // Hand aim + palm roll match (align thumb direction to mannequin-3 thumb!) + finger containment scale
    if (handTip) {
      const handAxis = aHandTip.clone().sub(aHand);
      alignBoneSegmentToWorldDir(hand, handTip, handAxis);
      if (skThumbTip && anatomy.bones[`thumb${side}`]) {
        const targetThumbDir = aThumb.clone().sub(aHand);
        alignBoneTwistToWorldDir(hand, skThumbTip, handAxis, targetThumbDir);
      }
      const lenAHand = aHand.distanceTo(aHandTip);
      const lenSHand = getWorldPos(hand).distanceTo(getWorldPos(handTip));
      if (lenSHand > 0.02) {
        const handScale = Math.min(0.84, (0.78 * lenAHand) / lenSHand);
        if (handScale < 1 && handScale > 0.45) {
          hand.scale.multiplyScalar(handScale);
          hand.updateMatrixWorld(true);
        }
      }
    }
  };
  retargetArm('L');
  retargetArm('R');

  // 5. Cranium containment scale & offset
  if (skeleton.bones.head) {
    skeleton.bones.head.scale.multiplyScalar(skeleton.headScale);
    skeleton.bones.head.position.add(skeleton.headLocalOffset);
    skeleton.bones.head.updateMatrixWorld(true);
  }

  skeleton.wrapper.updateMatrixWorld(true);
}

/**
 * Applies synchronized Neutral Standing or Da Vinci Vitruvian pose to BOTH rigs in yaw=0 space,
 * retargeting Layer 1 (`skeleton-rig.glb`) joint-by-joint onto Layer 3 (`mannequin-3.glb`),
 * then restores yawRoot so Vitruvian pose persists seamlessly in Front, Side, and Back views.
 */
export function applySynchronizedPose(
  anatomy: RigHandles,
  skeleton: RigHandles,
  vitruvianWeight: number,
  yawRoot?: THREE.Object3D | null,
): void {
  const prevYaw = yawRoot ? yawRoot.rotation.y : 0;
  if (yawRoot && prevYaw !== 0) {
    yawRoot.rotation.y = 0;
    yawRoot.updateMatrixWorld(true);
  }

  poseAnatomyOnly(anatomy, vitruvianWeight);
  retargetSkeletonToAnatomy(anatomy, skeleton, vitruvianWeight);

  if (yawRoot && prevYaw !== 0) {
    yawRoot.rotation.y = prevYaw;
    yawRoot.updateMatrixWorld(true);
  }
}

function meanPlumbZ(rig: RigHandles): number {
  const joints = [
    rig.bones.upperArmL,
    rig.bones.spine02,
    rig.bones.pelvis,
    rig.bones.calfL,
    rig.bones.footL,
  ];
  let sum = 0;
  let count = 0;
  for (const j of joints) {
    if (!j) continue;
    j.getWorldPosition(_tmpV1);
    sum += _tmpV1.z;
    count += 1;
  }
  return count > 0 ? sum / count : 0;
}

/**
 * Calibrates Layer 3 (`mannequin-3.glb`) as the immutable uniform `2.00 m` base,
 * computes strict uniform scale & regional containment parameters (pelvis, thorax, cranium)
 * for Layer 1 (`skeleton-rig.glb`), and locks both rigs concentrically across all views & poses.
 */
export function calibrateBothRigs(
  anatomy: RigHandles,
  skeleton: RigHandles,
  yawRoot?: THREE.Object3D | null,
): void {
  const prevYaw = yawRoot ? yawRoot.rotation.y : 0;
  if (yawRoot) {
    yawRoot.rotation.y = 0;
    yawRoot.updateMatrixWorld(true);
  }

  anatomy.wrapper.position.set(0, 0, 0);
  anatomy.wrapper.scale.set(1, 1, 1);
  skeleton.wrapper.position.set(0, 0, 0);
  skeleton.wrapper.scale.set(1, 1, 1);
  skeleton.pelvisScaleX = 1;
  skeleton.thoraxScaleXZ = 1;
  skeleton.thoraxSpineZOffset = 0;
  skeleton.headScale = 1;
  skeleton.headLocalOffset.set(0, 0, 0);

  // 1. Pose & uniformly normalize Layer 3 (mannequin-3.glb) to 2.0000m, soles y=0, x=0, meanPlumbZ=0
  poseAnatomyOnly(anatomy, 0);
  const anBox = computeSkinnedBounds(anatomy.root, 2400);
  const anHeight = Math.max(0.1, anBox.max.y - anBox.min.y);
  const anScale = 2.0 / anHeight;
  const anCenterX = (anBox.min.x + anBox.max.x) * 0.5;
  anatomy.baseScale = anScale;
  anatomy.calibratedScaleVec.set(anScale, anScale, anScale);
  anatomy.calibratedOffsetVec.set(-anCenterX * anScale, -anBox.min.y * anScale, 0);
  anatomy.wrapper.scale.copy(anatomy.calibratedScaleVec);
  anatomy.wrapper.position.copy(anatomy.calibratedOffsetVec);
  anatomy.wrapper.updateMatrixWorld(true);

  const anCenterZ = meanPlumbZ(anatomy);
  anatomy.calibratedOffsetVec.z = -anCenterZ;
  anatomy.wrapper.position.copy(anatomy.calibratedOffsetVec);
  anatomy.wrapper.updateMatrixWorld(true);

  // 2. Measure skeleton-rig.glb raw neutral height -> strict uniform wrapper scale
  resetRigPose(skeleton);
  const skRawBox = computeSkinnedBounds(skeleton.root, 2400);
  const skRawHeight = Math.max(0.1, skRawBox.max.y - skRawBox.min.y);
  const sUniform = 1.945 / skRawHeight;
  skeleton.baseScale = sUniform;
  skeleton.calibratedScaleVec.set(sUniform, sUniform, sUniform);
  skeleton.calibratedOffsetVec.set(0, 0, 0);

  // Initial retarget pass at Neutral Standing to measure regional containment (pelvis, thorax, cranium)
  retargetSkeletonToAnatomy(anatomy, skeleton, 0);

  const neckPos = getWorldPos(anatomy.bones.neck);
  const pelvisPos = getWorldPos(anatomy.bones.pelvis);
  const spine01Pos = getWorldPos(anatomy.bones.spine01);

  // 3. Pelvis iliac-crest containment check (narrow PELVIS_235 X slightly if near/past hip skin)
  const anPelvisBox = computeSkinnedBounds(anatomy.root, 2400, {
    minY: pelvisPos.y - 0.14,
    maxY: pelvisPos.y + 0.14,
  });
  const skPelvisBox = computeSkinnedBounds(skeleton.root, 2400, {
    minY: pelvisPos.y - 0.14,
    maxY: pelvisPos.y + 0.14,
  });
  const anPelvisHalfX = (anPelvisBox.max.x - anPelvisBox.min.x) * 0.5;
  const skPelvisHalfX = (skPelvisBox.max.x - skPelvisBox.min.x) * 0.5;
  if (skPelvisHalfX > anPelvisHalfX * 0.86 && skPelvisHalfX > 0.05) {
    skeleton.pelvisScaleX = THREE.MathUtils.clamp((anPelvisHalfX * 0.85) / skPelvisHalfX, 0.82, 0.94);
  } else {
    skeleton.pelvisScaleX = 0.89;
  }

  // 4. Posterior thoracic spine Z containment (isolate central spine/ribcage with maxAbsX=0.14)
  const anThoraxBox = computeSkinnedBounds(
    anatomy.root,
    2400,
    { minY: spine01Pos.y + 0.04, maxY: neckPos.y - 0.02 },
    0.14,
  );
  const skThoraxBox = computeSkinnedBounds(
    skeleton.root,
    2400,
    { minY: spine01Pos.y + 0.04, maxY: neckPos.y - 0.02 },
    0.14,
  );
  if (!anThoraxBox.isEmpty() && !skThoraxBox.isEmpty()) {
    const anThoraxZ = anThoraxBox.max.z - anThoraxBox.min.z;
    const skThoraxZ = skThoraxBox.max.z - skThoraxBox.min.z;
    if (skThoraxZ > anThoraxZ * 0.88 && skThoraxZ > 0.05) {
      skeleton.thoraxScaleXZ = THREE.MathUtils.clamp((anThoraxZ * 0.86) / skThoraxZ, 0.84, 0.96);
    }
    const backClear = skThoraxBox.min.z - anThoraxBox.min.z;
    const frontMargin = anThoraxBox.max.z - skThoraxBox.max.z;
    if (backClear < 0.004) {
      const maxSafePush = Math.max(0, Math.min(0.012, frontMargin - 0.004));
      skeleton.thoraxSpineZOffset = THREE.MathUtils.clamp(0.005 - backClear, 0, maxSafePush);
    }
  }

  // Re-run with thoracic spine Z offset applied before measuring cranium
  retargetSkeletonToAnatomy(anatomy, skeleton, 0);

  // 5. True-scale cranium upscale (~91–94% of skin head proportions, ~3–5 mm soft-tissue margin)
  const headPos = getWorldPos(anatomy.bones.head);
  const headBand = { minY: headPos.y - 0.01, maxY: 2.15 };
  const anHeadBox = computeSkinnedBounds(anatomy.root, 2400, headBand, 0.12);
  const skHeadBox = computeSkinnedBounds(skeleton.root, 2400, headBand, 0.12);
  if (!anHeadBox.isEmpty() && !skHeadBox.isEmpty() && skeleton.bones.head) {
    const anH = Math.max(0.05, anHeadBox.max.y - anHeadBox.min.y);
    const anW = Math.max(0.05, anHeadBox.max.x - anHeadBox.min.x);
    const anD = Math.max(0.05, anHeadBox.max.z - anHeadBox.min.z);
    const skH = Math.max(0.05, skHeadBox.max.y - skHeadBox.min.y);
    const skW = Math.max(0.05, skHeadBox.max.x - skHeadBox.min.x);
    const skD = Math.max(0.05, skHeadBox.max.z - skHeadBox.min.z);

    const ratioY = (anH * 0.935) / skH;
    const ratioX = (anW * 0.91) / skW;
    const ratioZ = (anD * 0.92) / skD;
    skeleton.headScale = THREE.MathUtils.clamp(Math.min(ratioY, ratioX, ratioZ), 0.98, 1.22);

    // Measure post-scale head offset in world space and convert cleanly into HEAD_29's parent local space
    retargetSkeletonToAnatomy(anatomy, skeleton, 0);
    const skHeadBox2 = computeSkinnedBounds(skeleton.root, 2400, headBand, 0.12);
    const nudgeYRaw = anHeadBox.max.y - 0.004 - skHeadBox2.max.y;
    const minNudgeY = anHeadBox.min.y + 0.003 - skHeadBox2.min.y;
    const maxNudgeY = anHeadBox.max.y - 0.003 - skHeadBox2.max.y;
    const nudgeY =
      minNudgeY <= maxNudgeY
        ? THREE.MathUtils.clamp(nudgeYRaw, minNudgeY, maxNudgeY)
        : (minNudgeY + maxNudgeY) * 0.5;

    const anHeadCz = (anHeadBox.min.z + anHeadBox.max.z) * 0.5;
    const skHeadCz = (skHeadBox2.min.z + skHeadBox2.max.z) * 0.5;
    const nudgeZRaw = anHeadCz - skHeadCz;
    const minNudgeZ = anHeadBox.min.z + 0.003 - skHeadBox2.min.z;
    const maxNudgeZ = anHeadBox.max.z - 0.003 - skHeadBox2.max.z;
    const nudgeZ =
      minNudgeZ <= maxNudgeZ
        ? THREE.MathUtils.clamp(nudgeZRaw, minNudgeZ, maxNudgeZ)
        : (minNudgeZ + maxNudgeZ) * 0.5;

    const nudgeWorld = new THREE.Vector3(0, nudgeY, nudgeZ);
    if (nudgeWorld.lengthSq() > 1e-6 && skeleton.bones.head.parent) {
      const curWorld = getWorldPos(skeleton.bones.head);
      const targetWorld = curWorld.clone().add(nudgeWorld);
      const curLocal = skeleton.bones.head.position.clone();
      const targetLocal = targetWorld.clone();
      skeleton.bones.head.parent.worldToLocal(targetLocal);
      skeleton.headLocalOffset.subVectors(targetLocal, curLocal);
    }
  }

  // Final synchronized settle at Neutral Standing & cache regional upper-body QA metrics
  retargetSkeletonToAnatomy(anatomy, skeleton, 0);

  const skHeadFinal = computeSkinnedBounds(skeleton.root, 2400, headBand, 0.12);
  if (!anHeadBox.isEmpty() && !skHeadFinal.isEmpty()) {
    skeleton.headRatios = {
      x: Number(((skHeadFinal.max.x - skHeadFinal.min.x) / Math.max(0.05, anHeadBox.max.x - anHeadBox.min.x)).toFixed(3)),
      y: Number(((skHeadFinal.max.y - skHeadFinal.min.y) / Math.max(0.05, anHeadBox.max.y - anHeadBox.min.y)).toFixed(3)),
      z: Number(((skHeadFinal.max.z - skHeadFinal.min.z) / Math.max(0.05, anHeadBox.max.z - anHeadBox.min.z)).toFixed(3)),
    };
  }
  const skThoraxFinal = computeSkinnedBounds(
    skeleton.root,
    2400,
    { minY: spine01Pos.y + 0.04, maxY: neckPos.y - 0.02 },
    0.14,
  );
  if (!anThoraxBox.isEmpty() && !skThoraxFinal.isEmpty()) {
    skeleton.thoracicBackClearanceMm = Number(
      ((skThoraxFinal.min.z - anThoraxBox.min.z) * 1000).toFixed(2),
    );
  }
  const anClavLPos = getWorldPos(anatomy.bones.clavicleL);
  const anUpArmLPos = getWorldPos(anatomy.bones.upperArmL);
  skeleton.neutralShoulderDrop = anUpArmLPos.y < anClavLPos.y - 0.002;

  if (yawRoot) {
    yawRoot.rotation.y = prevYaw;
    yawRoot.updateMatrixWorld(true);
  }
}

export function projectWorldToSvg(worldPos: THREE.Vector3, camera: THREE.Camera): ProjectedPoint {
  const ndc = _tmpV1.copy(worldPos).project(camera);
  return {
    x: HYBRID_STAGE_VIEWBOX.x + ((ndc.x + 1) * 0.5) * HYBRID_STAGE_VIEWBOX.width,
    y: HYBRID_STAGE_VIEWBOX.y + ((1 - ndc.y) * 0.5) * HYBRID_STAGE_VIEWBOX.height,
    z: ndc.z,
  };
}

function projectBoxToSvg(box: THREE.Box3, camera: THREE.Camera): BoundingBox2D {
  const corners = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z),
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    const p = projectWorldToSvg(c, camera);
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

function projectBone(
  bone: THREE.Object3D | null | undefined,
  camera: THREE.Camera,
  fallbackWorld: [number, number, number],
): ProjectedPoint {
  const v = _tmpV2;
  if (bone) {
    bone.getWorldPosition(v);
  } else {
    v.set(fallbackWorld[0], fallbackWorld[1], fallbackWorld[2]);
  }
  return projectWorldToSvg(v, camera);
}

function midPoint(a: ProjectedPoint, b: ProjectedPoint, weightB = 0.5): ProjectedPoint {
  return {
    x: a.x + (b.x - a.x) * weightB,
    y: a.y + (b.y - a.y) * weightB,
    z: a.z + (b.z - a.z) * weightB,
  };
}

/**
 * Perpendicular 2D distance from point `p` to finite segment `a -> b`, returning `Infinity`
 * when `p`'s axial projection falls outside `[tMin, tMax]`. Prevents along-bone radius inflation.
 */
function perpDistToSegment(
  px: number,
  py: number,
  a: ProjectedPoint,
  b: ProjectedPoint,
  tMin: number,
  tMax: number,
): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 16) return Infinity;
  const t = ((px - a.x) * abx + (py - a.y) * aby) / lenSq;
  if (t < tMin || t > tMax) return Infinity;
  const len = Math.sqrt(lenSq);
  return Math.abs((px - a.x) * (-aby / len) + (py - a.y) * (abx / len));
}

/**
 * Measures true perpendicular cross-section SVG half-widths from mannequin-3.glb's deformed
 * surface mesh so MasterGuidelinesOverlay and bone hitboxes hug the exact 3D silhouette.
 */
function sampleSkinSliceWidths(
  anatomyRoot: THREE.Object3D,
  camera: THREE.Camera,
  angle: SkeletonViewAngle,
  pts: {
    headCenter: ProjectedPoint;
    neck: ProjectedPoint;
    chestCenter: ProjectedPoint;
    waist: ProjectedPoint;
    pelvisCenter: ProjectedPoint;
    shoulderL: ProjectedPoint;
    shoulderR: ProjectedPoint;
    elbowL: ProjectedPoint;
    wristL: ProjectedPoint;
    hipL: ProjectedPoint;
    kneeL: ProjectedPoint;
    ankleL: ProjectedPoint;
  },
): SkinSliceWidths {
  const isSide = angle === 'side';
  const centerX = pts.pelvisCenter.x;

  let headMin = Infinity;
  let headMax = -Infinity;
  let neckMin = Infinity;
  let neckMax = -Infinity;
  let chestMin = Infinity;
  let chestMax = -Infinity;
  let waistMin = Infinity;
  let waistMax = -Infinity;
  let pelvisMin = Infinity;
  let pelvisMax = -Infinity;

  let armRMax = 0;
  let foreRMax = 0;
  let thighRMax = 0;
  let kneeRMax = 0;
  let calfRMax = 0;
  let ankleRMax = 0;

  const vTemp = new THREE.Vector3();

  anatomyRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || mesh.name === 'codex-conformal-ecorche-muscle') return;
    const posAttr = mesh.geometry.getAttribute('position');
    if (!posAttr) return;

    const count = posAttr.count;
    const stride = Math.max(1, Math.floor(count / 1800));
    const skinned = obj as THREE.SkinnedMesh;
    const isSkinned = skinned.isSkinnedMesh && typeof skinned.getVertexPosition === 'function';
    if (isSkinned) skinned.skeleton?.update();

    for (let i = 0; i < count; i += stride) {
      if (isSkinned) {
        skinned.getVertexPosition(i, vTemp);
        vTemp.applyMatrix4(skinned.matrixWorld);
      } else {
        vTemp.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      }

      const sp = projectWorldToSvg(vTemp, camera);
      const dxC = sp.x - centerX;

      if (Math.abs(sp.y - pts.headCenter.y) < 18 && Math.abs(dxC) < 58) {
        if (sp.x < headMin) headMin = sp.x;
        if (sp.x > headMax) headMax = sp.x;
      }
      if (Math.abs(sp.y - pts.neck.y) < 12 && Math.abs(dxC) < 42) {
        if (sp.x < neckMin) neckMin = sp.x;
        if (sp.x > neckMax) neckMax = sp.x;
      }
      if (Math.abs(sp.y - pts.chestCenter.y) < 16 && Math.abs(dxC) < 88) {
        if (sp.x < chestMin) chestMin = sp.x;
        if (sp.x > chestMax) chestMax = sp.x;
      }
      if (Math.abs(sp.y - pts.waist.y) < 16 && Math.abs(dxC) < 76) {
        if (sp.x < waistMin) waistMin = sp.x;
        if (sp.x > waistMax) waistMax = sp.x;
      }
      if (Math.abs(sp.y - pts.pelvisCenter.y) < 16 && Math.abs(dxC) < 92) {
        if (sp.x < pelvisMin) pelvisMin = sp.x;
        if (sp.x > pelvisMax) pelvisMax = sp.x;
      }

      const dArm = perpDistToSegment(sp.x, sp.y, pts.shoulderL, pts.elbowL, 0.25, 0.75);
      if (dArm < 30 && dArm > armRMax) armRMax = dArm;

      const dFore = perpDistToSegment(sp.x, sp.y, pts.elbowL, pts.wristL, 0.22, 0.72);
      if (dFore < 24 && dFore > foreRMax) foreRMax = dFore;

      const dThigh = perpDistToSegment(sp.x, sp.y, pts.hipL, pts.kneeL, 0.22, 0.78);
      if (dThigh < 42 && dThigh > thighRMax) thighRMax = dThigh;

      if (Math.abs(sp.y - pts.kneeL.y) < 12) {
        const dxK = Math.abs(sp.x - pts.kneeL.x);
        if (dxK < 32 && dxK > kneeRMax) kneeRMax = dxK;
      }

      const dCalf = perpDistToSegment(sp.x, sp.y, pts.kneeL, pts.ankleL, 0.18, 0.65);
      if (dCalf < 34 && dCalf > calfRMax) calfRMax = dCalf;

      if (Math.abs(sp.y - pts.ankleL.y) < 12) {
        const dxA = Math.abs(sp.x - pts.ankleL.x);
        if (dxA < 24 && dxA > ankleRMax) ankleRMax = dxA;
      }
    }
  });

  const clampSlice = (minV: number, maxV: number, fallback: number, lo: number, hi: number) => {
    if (!Number.isFinite(minV) || !Number.isFinite(maxV) || maxV <= minV) return fallback;
    return Math.max(lo, Math.min(hi, (maxV - minV) * 0.5));
  };

  const shoulderSpan = Math.abs(pts.shoulderL.x - pts.shoulderR.x);

  return {
    headHalfW: clampSlice(headMin, headMax, isSide ? 42 : 36, 26, 52),
    neckHalfW: clampSlice(neckMin, neckMax, isSide ? 25 : 22, 16, 36),
    shoulderHalfW: isSide ? 40 : Math.max(82, shoulderSpan * 0.53),
    chestHalfW: clampSlice(chestMin, chestMax, isSide ? 52 : 68, 40, 86),
    waistHalfW: clampSlice(waistMin, waistMax, isSide ? 44 : 58, 34, 74),
    pelvisHalfW: clampSlice(pelvisMin, pelvisMax, isSide ? 48 : 70, 38, 88),
    upperArmHalfW: armRMax > 10 ? Math.min(26, armRMax) : 20,
    forearmHalfW: foreRMax > 8 ? Math.min(20, foreRMax) : 15,
    thighHalfW: thighRMax > 14 ? Math.min(38, thighRMax) : isSide ? 32 : 30,
    kneeHalfW: kneeRMax > 10 ? Math.min(26, kneeRMax) : isSide ? 23 : 20,
    calfHalfW: calfRMax > 12 ? Math.min(30, calfRMax) : isSide ? 26 : 22,
    ankleHalfW: ankleRMax > 6 ? Math.min(20, ankleRMax) : isSide ? 16 : 13,
  };
}

/**
 * Projects live calibrated 3D rig landmarks into SVG viewBox (-24 -218 1048 1045) coordinates
 * using ONE authoritative unified joint set (mannequin-3.glb locked to retargeted skeleton-rig.glb).
 */
export function projectRigLandmarks(
  anatomy: RigHandles,
  skeleton: RigHandles,
  camera: THREE.Camera,
  angle: SkeletonViewAngle,
  vitruvianWeight: number,
): ProjectedRigLandmarks {
  anatomy.wrapper.updateMatrixWorld(true);
  skeleton.wrapper.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  const skinBox = computeSkinnedBounds(anatomy.root, 1200);
  const skelBox = computeSkinnedBounds(skeleton.root, 1200);

  const skinBounds = projectBoxToSvg(skinBox, camera);
  const skeletonBounds = projectBoxToSvg(skelBox, camera);

  // Authoritative unified joint coordinates (Layer 1 skeleton is locked joint-by-joint to Layer 3)
  const headBase = projectBone(anatomy.bones.head, camera, [0, 1.75, 0]);
  const crown = {
    x: headBase.x,
    y: skinBounds.minY,
    z: headBase.z,
  };
  const headCenter = midPoint(crown, headBase, 0.52);
  const neckRaw = projectBone(anatomy.bones.neck, camera, [0, 1.67, 0]);
  const chin = midPoint(headBase, neckRaw, 0.25);
  const neck = midPoint(neckRaw, headBase, 0.32);

  const shoulderL = projectBone(anatomy.bones.upperArmL, camera, [0.21, 1.68, 0]);
  const shoulderR = projectBone(anatomy.bones.upperArmR, camera, [-0.21, 1.68, 0]);

  const clavicleL = projectBone(anatomy.bones.clavicleL, camera, [0.07, 1.66, 0]);
  const clavicleR = projectBone(anatomy.bones.clavicleR, camera, [-0.07, 1.66, 0]);
  const sternalNotch = midPoint(clavicleL, clavicleR, 0.5);

  const chestSpine = projectBone(anatomy.bones.spine02, camera, [0, 1.36, 0]);
  const chestCenter = midPoint(sternalNotch, chestSpine, 0.56);
  const waist = projectBone(anatomy.bones.spine01, camera, [0, 1.24, 0]);
  const xiphoid = midPoint(chestCenter, waist, 0.42);

  const pelvisCenter = projectBone(anatomy.bones.pelvis, camera, [0, 1.13, 0]);
  const hipL = projectBone(anatomy.bones.thighL, camera, [0.09, 1.07, 0]);
  const hipR = projectBone(anatomy.bones.thighR, camera, [-0.09, 1.07, 0]);
  const pubis = midPoint(hipL, hipR, 0.5);

  const elbowL = projectBone(anatomy.bones.lowerArmL, camera, [0.27, 1.40, 0]);
  const elbowR = projectBone(anatomy.bones.lowerArmR, camera, [-0.27, 1.40, 0]);

  const wristL = projectBone(anatomy.bones.handL, camera, [0.31, 1.13, 0]);
  const wristR = projectBone(anatomy.bones.handR, camera, [-0.31, 1.13, 0]);

  const handTipL = projectBone(anatomy.bones.handTipL, camera, [0.31, 0.92, 0]);
  const handTipR = projectBone(anatomy.bones.handTipR, camera, [-0.31, 0.92, 0]);

  const kneeL = projectBone(anatomy.bones.calfL, camera, [0.10, 0.58, 0]);
  const kneeR = projectBone(anatomy.bones.calfR, camera, [-0.10, 0.58, 0]);

  const ankleL = projectBone(anatomy.bones.footL, camera, [0.10, 0.11, 0]);
  const ankleR = projectBone(anatomy.bones.footR, camera, [-0.10, 0.11, 0]);

  const footTipL = projectBone(anatomy.bones.footTipL, camera, [0.10, 0.02, 0.18]);
  const footTipR = projectBone(anatomy.bones.footTipR, camera, [-0.10, 0.02, 0.18]);

  const scapulaL = projectBone(skeleton.bones.scapulaL, camera, [0.11, 1.56, -0.09]);
  const scapulaR = projectBone(skeleton.bones.scapulaR, camera, [-0.11, 1.56, -0.09]);

  const skinSlices = sampleSkinSliceWidths(anatomy.root, camera, angle, {
    headCenter,
    neck,
    chestCenter,
    waist,
    pelvisCenter,
    shoulderL,
    shoulderR,
    elbowL,
    wristL,
    hipL,
    kneeL,
    ankleL,
  });

  return {
    angle,
    vitruvianWeight,
    crown,
    headCenter,
    chin,
    neck,
    sternalNotch,
    chestCenter,
    xiphoid,
    waist,
    pelvisCenter,
    pubis,
    clavicleL,
    clavicleR,
    shoulderL,
    shoulderR,
    elbowL,
    elbowR,
    wristL,
    wristR,
    handTipL,
    handTipR,
    hipL,
    hipR,
    kneeL,
    kneeR,
    ankleL,
    ankleR,
    footTipL,
    footTipR,
    scapulaL,
    scapulaR,
    skinBounds,
    skeletonBounds,
    skinSlices,
  };
}

export function buildCalibrationTelemetry(
  anatomy: RigHandles,
  skeleton: RigHandles,
  projected: ProjectedRigLandmarks,
  camera: THREE.Camera,
): RigCalibrationTelemetry {
  const trackedPairs: Array<[string, string]> = [
    ['neck', 'neck'],
    ['shoulderL', 'upperArmL'],
    ['shoulderR', 'upperArmR'],
    ['elbowL', 'lowerArmL'],
    ['elbowR', 'lowerArmR'],
    ['wristL', 'handL'],
    ['wristR', 'handR'],
    ['hipL', 'thighL'],
    ['hipR', 'thighR'],
    ['kneeL', 'calfL'],
    ['kneeR', 'calfR'],
    ['ankleL', 'footL'],
    ['ankleR', 'footR'],
  ];

  const jointDeltasSvg: Record<string, number> = {};
  let maxJointErrorSvg = 0;

  for (const [label, key] of trackedPairs) {
    const anPt = projectBone(anatomy.bones[key], camera, [0, 1, 0]);
    const skPt = projectBone(skeleton.bones[key], camera, [0, 1, 0]);
    const dist = Number(Math.hypot(anPt.x - skPt.x, anPt.y - skPt.y).toFixed(2));
    jointDeltasSvg[label] = dist;
    if (dist > maxJointErrorSvg) {
      maxJointErrorSvg = dist;
    }
  }

  const { skinBounds, skeletonBounds } = projected;
  const skinHeightSvg = Math.round(skinBounds.maxY - skinBounds.minY);
  const skeletonHeightSvg = Math.round(skeletonBounds.maxY - skeletonBounds.minY);
  const marginTolerance = 10;
  const containmentOk =
    skeletonBounds.minX >= skinBounds.minX - marginTolerance &&
    skeletonBounds.maxX <= skinBounds.maxX + marginTolerance &&
    skeletonBounds.minY >= skinBounds.minY - marginTolerance &&
    skeletonBounds.maxY <= skinBounds.maxY + marginTolerance;

  return {
    loaded: true,
    angle: projected.angle,
    vitruvianWeight: projected.vitruvianWeight,
    skinHeightSvg,
    skeletonHeightSvg,
    skinBounds,
    skeletonBounds,
    jointDeltasSvg,
    maxJointErrorSvg,
    containmentOk,
    headRatios: skeleton.headRatios,
    thoracicBackClearanceMm: skeleton.thoracicBackClearanceMm,
    neutralShoulderDrop: skeleton.neutralShoulderDrop,
  };
}

/**
 * Samples the live deformed conformal muscle mesh in `yaw=0` space to find the exact
 * baked `aRestPos` vertices matching the 3D `CLAVICLE.L/R` sternoclavicular notch and acromia.
 * Guarantees 1:1 overlap between 3D skeleton clavicle and muscle-shader ivory collarbone.
 */
export function computeClavicleRestAnchors(
  anatomy: RigHandles,
  skeleton: RigHandles,
  muscleMesh: THREE.SkinnedMesh,
  yawRoot?: THREE.Object3D | null,
): { medial: THREE.Vector3; lateralL: THREE.Vector3; lateralR: THREE.Vector3 } {
  const fallback = {
    medial: new THREE.Vector3(0.0, 1.615, 0.085),
    lateralL: new THREE.Vector3(0.205, 1.648, -0.025),
    lateralR: new THREE.Vector3(-0.205, 1.648, -0.025),
  };

  const restPosAttr = muscleMesh.geometry.getAttribute('aRestPos');
  const restNormAttr = muscleMesh.geometry.getAttribute('aRestNorm');
  if (!restPosAttr || !restNormAttr) return fallback;

  const prevYaw = yawRoot ? yawRoot.rotation.y : 0;
  if (yawRoot && prevYaw !== 0) {
    yawRoot.rotation.y = 0;
    yawRoot.updateMatrixWorld(true);
  } else {
    anatomy.wrapper.updateMatrixWorld(true);
    skeleton.wrapper.updateMatrixWorld(true);
  }
  muscleMesh.updateMatrixWorld(true);
  muscleMesh.skeleton?.update();

  const clavL = getWorldPos(skeleton.bones.clavicleL);
  const clavR = getWorldPos(skeleton.bones.clavicleR);
  const targetMedial = clavL.clone().add(clavR).multiplyScalar(0.5);
  const targetAcromionL = getWorldPos(anatomy.bones.upperArmL).add(new THREE.Vector3(0, 0.012, 0));
  const targetAcromionR = getWorldPos(anatomy.bones.upperArmR).add(new THREE.Vector3(0, 0.012, 0));

  let bestMedIdx = -1;
  let bestMedDist = Infinity;
  let bestLatLIdx = -1;
  let bestLatLDist = Infinity;
  let bestLatRIdx = -1;
  let bestLatRDist = Infinity;

  const vDef = new THREE.Vector3();
  const nRest = new THREE.Vector3();
  for (let i = 0; i < restPosAttr.count; i += 1) {
    nRest.fromBufferAttribute(restNormAttr, i);
    if (nRest.z <= 0.16) continue;
    muscleMesh.getVertexPosition(i, vDef);
    vDef.applyMatrix4(muscleMesh.matrixWorld);

    const dMed =
      (vDef.x - targetMedial.x) ** 2 +
      (vDef.y - targetMedial.y) ** 2 +
      (vDef.z - targetMedial.z) ** 2 * 0.12;
    if (nRest.z > 0.25 && dMed < bestMedDist) {
      bestMedDist = dMed;
      bestMedIdx = i;
    }

    if (vDef.x > 0.08) {
      const dL =
        (vDef.x - targetAcromionL.x) ** 2 +
        (vDef.y - targetAcromionL.y) ** 2 +
        (vDef.z - targetAcromionL.z) ** 2 * 0.12;
      if (dL < bestLatLDist) {
        bestLatLDist = dL;
        bestLatLIdx = i;
      }
    }

    if (vDef.x < -0.08) {
      const dR =
        (vDef.x - targetAcromionR.x) ** 2 +
        (vDef.y - targetAcromionR.y) ** 2 +
        (vDef.z - targetAcromionR.z) ** 2 * 0.12;
      if (dR < bestLatRDist) {
        bestLatRDist = dR;
        bestLatRIdx = i;
      }
    }
  }

  const readRest = (idx: number, fb: THREE.Vector3) =>
    idx >= 0 ? new THREE.Vector3().fromBufferAttribute(restPosAttr, idx) : fb;

  const result = {
    medial: readRest(bestMedIdx, fallback.medial),
    lateralL: readRest(bestLatLIdx, fallback.lateralL),
    lateralR: readRest(bestLatRIdx, fallback.lateralR),
  };

  if (yawRoot && prevYaw !== 0) {
    yawRoot.rotation.y = prevYaw;
    yawRoot.updateMatrixWorld(true);
  }
  return result;
}

function rotate2dAround(
  pt: ProjectedPoint,
  origin: ProjectedPoint,
  deg: number,
): ProjectedPoint {
  const rad = (deg * Math.PI) / 180;
  const dx = pt.x - origin.x;
  const dy = pt.y - origin.y;
  return {
    x: Number((origin.x + dx * Math.cos(rad) - dy * Math.sin(rad)).toFixed(2)),
    y: Number((origin.y + dx * Math.sin(rad) + dy * Math.cos(rad)).toFixed(2)),
    z: pt.z,
  };
}

/**
 * Canonical fallback SVG landmarks persisting Vitruvian pose across Front, Side, and Back
 * during asynchronous model decode on initial mount.
 */
export function createFallbackProjectedLandmarks(
  angle: SkeletonViewAngle,
  vitruvianPoseActive: boolean,
): ProjectedRigLandmarks {
  const isSide = angle === 'side';
  const dirSign = angle === 'back' ? -1 : 1;
  const shX = isSide ? 0 : 84 * dirSign;
  const hipX = isSide ? 0 : 38 * dirSign;
  const elX = isSide ? 8 : 108 * dirSign;
  const wrX = isSide ? -8 : 122 * dirSign;
  const handX = isSide ? -12 : 134 * dirSign;
  const kneeX = isSide ? 2 : 38 * dirSign;
  const ankX = isSide ? -10 : 38 * dirSign;

  const pt = (x: number, y: number, z = 0): ProjectedPoint => ({ x: 500 + x, y, z });

  const shoulderL = pt(shX, 156);
  const shoulderR = pt(-shX, 156);
  let elbowL = pt(elX, 286);
  let elbowR = pt(-elX, 286);
  let wristL = pt(wrX, 396);
  let wristR = pt(-wrX, 396);
  let handTipL = pt(handX, 468);
  let handTipR = pt(-handX, 468);

  const hipL = pt(hipX, 376);
  const hipR = pt(-hipX, 376);
  let kneeL = pt(kneeX, 566);
  let kneeR = pt(-kneeX, 566);
  let ankleL = pt(ankX, 756);
  let ankleR = pt(-ankX, 756);
  let footTipL = pt(isSide ? -68 : hipX + 6 * dirSign, 796);
  let footTipR = pt(isSide ? -68 : -hipX - 6 * dirSign, 796);

  const vWeight = vitruvianPoseActive ? 1 : 0;
  if (vWeight === 1) {
    if (isSide) {
      elbowL = pt(4, 96);
      elbowR = pt(4, 96);
      wristL = pt(-4, 46);
      wristR = pt(-4, 46);
      handTipL = pt(-8, 6);
      handTipR = pt(-8, 6);
    } else {
      const deg = 114 * dirSign;
      elbowL = rotate2dAround(elbowL, shoulderL, -deg);
      wristL = rotate2dAround(wristL, shoulderL, -deg);
      handTipL = rotate2dAround(handTipL, shoulderL, -deg);

      elbowR = rotate2dAround(elbowR, shoulderR, deg);
      wristR = rotate2dAround(wristR, shoulderR, deg);
      handTipR = rotate2dAround(handTipR, shoulderR, deg);

      kneeL = rotate2dAround(kneeL, hipL, -21 * dirSign);
      ankleL = rotate2dAround(ankleL, hipL, -21 * dirSign);
      footTipL = rotate2dAround(footTipL, hipL, -21 * dirSign);

      kneeR = rotate2dAround(kneeR, hipR, 21 * dirSign);
      ankleR = rotate2dAround(ankleR, hipR, 21 * dirSign);
      footTipR = rotate2dAround(footTipR, hipR, 21 * dirSign);
    }
  }

  return {
    angle,
    vitruvianWeight: vWeight,
    crown: pt(0, 0),
    headCenter: pt(isSide ? -8 : 0, 56),
    chin: pt(isSide ? -16 : 0, 112),
    neck: pt(isSide ? -2 : 0, 144),
    sternalNotch: pt(isSide ? -18 : 0, 162),
    chestCenter: pt(isSide ? -4 : 0, 232),
    xiphoid: pt(isSide ? -12 : 0, 286),
    waist: pt(isSide ? -2 : 0, 336),
    pelvisCenter: pt(0, 384),
    pubis: pt(isSide ? -16 : 0, 404),
    clavicleL: pt(isSide ? -6 : 16 * dirSign, 158),
    clavicleR: pt(isSide ? -6 : -16 * dirSign, 158),
    shoulderL,
    shoulderR,
    elbowL,
    elbowR,
    wristL,
    wristR,
    handTipL,
    handTipR,
    hipL,
    hipR,
    kneeL,
    kneeR,
    ankleL,
    ankleR,
    footTipL,
    footTipR,
    scapulaL: pt(isSide ? 18 : 42 * dirSign, 184),
    scapulaR: pt(isSide ? 18 : -42 * dirSign, 184),
    skinBounds: {
      minX: vWeight && !isSide ? 90 : isSide ? 380 : 340,
      maxX: vWeight && !isSide ? 910 : isSide ? 560 : 660,
      minY: 0,
      maxY: 800,
    },
    skeletonBounds: {
      minX: vWeight && !isSide ? 116 : isSide ? 388 : 352,
      maxX: vWeight && !isSide ? 884 : isSide ? 538 : 648,
      minY: 8,
      maxY: 790,
    },
    skinSlices: {
      headHalfW: isSide ? 42 : 36,
      neckHalfW: isSide ? 25 : 22,
      shoulderHalfW: isSide ? 40 : 88,
      chestHalfW: isSide ? 52 : 68,
      waistHalfW: isSide ? 44 : 58,
      pelvisHalfW: isSide ? 48 : 70,
      upperArmHalfW: 20,
      forearmHalfW: 15,
      thighHalfW: isSide ? 32 : 30,
      kneeHalfW: isSide ? 23 : 20,
      calfHalfW: isSide ? 26 : 22,
      ankleHalfW: isSide ? 16 : 13,
    },
  };
}
