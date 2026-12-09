import * as THREE from 'three';

export const Z_ANATOMY_BONE_NAMES = [
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'Head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
] as const;

export type ZAnatomyBoneName = (typeof Z_ANATOMY_BONE_NAMES)[number];

export interface ZAnatomyRig {
  root: THREE.Group;
  skinnedMeshes: THREE.SkinnedMesh[];
  bones: Partial<Record<ZAnatomyBoneName, THREE.Bone>>;
  boneList: THREE.Bone[];
  restQuats: Map<THREE.Bone, THREE.Quaternion>;
  restPositions: Map<THREE.Bone, THREE.Vector3>;
  normalizedOffset: THREE.Vector3;
}

const CANONICAL_BONE_LOOKUP = new Map<string, ZAnatomyBoneName>(
  Z_ANATOMY_BONE_NAMES.map((n) => [n.toLowerCase(), n]),
);

const _vPosA = new THREE.Vector3();
const _vPosB = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _targetDir = new THREE.Vector3();
const _deltaWorld = new THREE.Quaternion();
const _parentWorldQuat = new THREE.Quaternion();
const _parentWorldInv = new THREE.Quaternion();
const _localDelta = new THREE.Quaternion();
const _baseQuat = new THREE.Quaternion();
const _targetQuat = new THREE.Quaternion();

const VITRUVIAN_ARM_RAD = (24 * Math.PI) / 180;
const VITRUVIAN_LEG_RAD = (21 * Math.PI) / 180;

/**
 * Extracts all 22 canonical ZAnatomyArmature bones and bound SkinnedMeshes
 * from a SkeletonUtils-cloned root, enforcing frustumCulled = false on every
 * SkinnedMesh and caching deterministic rest transforms.
 */
export function extractZAnatomyRig(
  root: THREE.Group,
  normalizedOffset: THREE.Vector3,
): ZAnatomyRig {
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const bones: Partial<Record<ZAnatomyBoneName, THREE.Bone>> = {};
  const boneSet = new Set<THREE.Bone>();
  const restQuats = new Map<THREE.Bone, THREE.Quaternion>();
  const restPositions = new Map<THREE.Bone, THREE.Vector3>();

  root.traverse((obj) => {
    const asSkinned = obj as THREE.SkinnedMesh;
    if (asSkinned.isSkinnedMesh) {
      asSkinned.frustumCulled = false;
      skinnedMeshes.push(asSkinned);
      if (asSkinned.skeleton) {
        for (const skBone of asSkinned.skeleton.bones) {
          boneSet.add(skBone);
        }
      }
    }

    const asBone = obj as THREE.Bone;
    if (asBone.isBone) {
      boneSet.add(asBone);
    }

    const canonical = CANONICAL_BONE_LOOKUP.get((obj.name || '').trim().toLowerCase());
    if (canonical && !bones[canonical] && (obj as THREE.Bone).isBone) {
      bones[canonical] = obj as THREE.Bone;
    }
  });

  // Fallback lookup across skeleton bones in case hierarchy differs slightly
  for (const bone of Array.from(boneSet)) {
    const canonical = CANONICAL_BONE_LOOKUP.get((bone.name || '').trim().toLowerCase());
    if (canonical && !bones[canonical]) {
      bones[canonical] = bone;
    }
  }

  const boneList = Array.from(boneSet);
  for (const bone of boneList) {
    restQuats.set(bone, bone.quaternion.clone());
    restPositions.set(bone, bone.position.clone());
  }

  return {
    root,
    skinnedMeshes,
    bones,
    boneList,
    restQuats,
    restPositions,
    normalizedOffset: normalizedOffset.clone(),
  };
}

/**
 * Deterministically resets all bones and root offset back to Neutral Standing (t = 0).
 */
export function resetZAnatomyPose(rig: ZAnatomyRig): void {
  for (const bone of rig.boneList) {
    const rq = rig.restQuats.get(bone);
    if (rq) bone.quaternion.copy(rq);
    const rp = rig.restPositions.get(bone);
    if (rp) bone.position.copy(rp);
  }
  rig.root.position.copy(rig.normalizedOffset);
  rig.root.updateMatrixWorld(true);
}

/**
 * World-space shortest-arc segment solver that rotates `bone` so `bone -> childBone`
 * aims along `targetWorldDir` blended by `weight` in [0, 1].
 */
export function alignBoneToWorldDir(
  bone: THREE.Bone | undefined,
  childBone: THREE.Bone | undefined,
  targetWorldDir: THREE.Vector3,
  weight: number,
): void {
  if (!bone || !childBone || weight <= 0.0001) return;

  bone.updateMatrixWorld(true);
  childBone.updateMatrixWorld(true);

  bone.getWorldPosition(_vPosA);
  childBone.getWorldPosition(_vPosB);

  _curDir.subVectors(_vPosB, _vPosA);
  if (_curDir.lengthSq() < 1e-8) return;
  _curDir.normalize();

  _targetDir.copy(targetWorldDir);
  if (_targetDir.lengthSq() < 1e-8) return;
  _targetDir.normalize();

  _deltaWorld.setFromUnitVectors(_curDir, _targetDir);

  const parent = bone.parent;
  if (parent) {
    parent.getWorldQuaternion(_parentWorldQuat);
    _parentWorldInv.copy(_parentWorldQuat).invert();
    _localDelta
      .copy(_parentWorldInv)
      .multiply(_deltaWorld)
      .multiply(_parentWorldQuat);
  } else {
    _localDelta.copy(_deltaWorld);
  }

  _baseQuat.copy(bone.quaternion);
  _targetQuat.copy(_localDelta).multiply(_baseQuat).normalize();
  bone.quaternion.slerpQuaternions(_baseQuat, _targetQuat, Math.max(0, Math.min(1, weight)));
  bone.updateMatrixWorld(true);
}

/**
 * Synchronously poses the 22-bone Z-Anatomy armature in model space (yaw = 0),
 * preserving `yawGroup.rotation.y` cleanly and updating GPU/CPU skeleton matrices.
 */
export function applyZAnatomyPose(
  rig: ZAnatomyRig,
  yawGroup: THREE.Object3D,
  vitruvianWeight: number,
): void {
  const prevYaw = yawGroup.rotation.y;
  yawGroup.rotation.y = 0;
  yawGroup.updateMatrixWorld(true);

  resetZAnatomyPose(rig);

  const t = Math.max(0, Math.min(1, vitruvianWeight));
  if (t > 0.001) {
    const b = rig.bones;

    // Verify anatomical Left vs Right X sign dynamically so limbs always abduct outward
    let leftSign = 1;
    if (b.upperarm_l && b.upperarm_r) {
      b.upperarm_l.getWorldPosition(_vPosA);
      b.upperarm_r.getWorldPosition(_vPosB);
      leftSign = _vPosA.x >= _vPosB.x ? 1 : -1;
    } else if (b.upperarm_l) {
      b.upperarm_l.getWorldPosition(_vPosA);
      leftSign = _vPosA.x >= 0 ? 1 : -1;
    }
    const rightSign = -leftSign;

    const armCos = Math.cos(VITRUVIAN_ARM_RAD);
    const armSin = Math.sin(VITRUVIAN_ARM_RAD);
    const legSin = Math.sin(VITRUVIAN_LEG_RAD);
    const legCos = Math.cos(VITRUVIAN_LEG_RAD);

    // 2:1 Clavicular elevation in true coronal plane + +24 deg Da Vinci raised arms
    alignBoneToWorldDir(
      b.clavicle_l,
      b.upperarm_l,
      new THREE.Vector3(leftSign * 0.90, 0.27, -0.33).normalize(),
      t,
    );
    alignBoneToWorldDir(
      b.clavicle_r,
      b.upperarm_r,
      new THREE.Vector3(rightSign * 0.90, 0.27, -0.33).normalize(),
      t,
    );

    const leftArmDir = new THREE.Vector3(leftSign * armCos, armSin, 0);
    const rightArmDir = new THREE.Vector3(rightSign * armCos, armSin, 0);
    alignBoneToWorldDir(b.upperarm_l, b.lowerarm_l, leftArmDir, t);
    alignBoneToWorldDir(b.lowerarm_l, b.hand_l, leftArmDir, t);
    alignBoneToWorldDir(b.upperarm_r, b.lowerarm_r, rightArmDir, t);
    alignBoneToWorldDir(b.lowerarm_r, b.hand_r, rightArmDir, t);

    // 21 deg Da Vinci split stance legs
    const leftLegDir = new THREE.Vector3(leftSign * legSin, -legCos, 0);
    const rightLegDir = new THREE.Vector3(rightSign * legSin, -legCos, 0);
    alignBoneToWorldDir(b.thigh_l, b.calf_l, leftLegDir, t);
    alignBoneToWorldDir(b.calf_l, b.foot_l, leftLegDir, t);
    alignBoneToWorldDir(b.thigh_r, b.calf_r, rightLegDir, t);
    alignBoneToWorldDir(b.calf_r, b.foot_r, rightLegDir, t);
  }

  yawGroup.rotation.y = prevYaw;
  yawGroup.updateMatrixWorld(true);

  for (const sm of rig.skinnedMeshes) {
    sm.skeleton?.update();
  }
}

/**
 * Computes a world-space Box3 accounting for live SkinnedMesh bone deformation.
 */
export function computeSkinnedGroupBox(meshes: THREE.Mesh[]): THREE.Box3 {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();

  for (const mesh of meshes) {
    mesh.updateMatrixWorld(true);
    const posAttr = mesh.geometry.getAttribute('position');
    if (!posAttr) continue;

    const skinned = mesh as THREE.SkinnedMesh;
    const isSkinned = skinned.isSkinnedMesh && typeof skinned.getVertexPosition === 'function';
    if (isSkinned) skinned.skeleton?.update();

    const count = posAttr.count;
    const stride = Math.max(1, Math.floor(count / 2400));
    for (let i = 0; i < count; i += stride) {
      if (isSkinned) {
        skinned.getVertexPosition(i, v);
        v.applyMatrix4(skinned.matrixWorld);
      } else {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      }
      box.expandByPoint(v);
    }
  }

  return box;
}
