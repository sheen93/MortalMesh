import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { MuscleSubgroupKey } from '@/types/codexCarnis';

export const CANONICAL_52_BONE_NAMES = [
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
  'thumb_01_l',
  'thumb_02_l',
  'thumb_03_l',
  'index_01_l',
  'index_02_l',
  'index_03_l',
  'middle_01_l',
  'middle_02_l',
  'middle_03_l',
  'ring_01_l',
  'ring_02_l',
  'ring_03_l',
  'pinky_01_l',
  'pinky_02_l',
  'pinky_03_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thumb_01_r',
  'thumb_02_r',
  'thumb_03_r',
  'index_01_r',
  'index_02_r',
  'index_03_r',
  'middle_01_r',
  'middle_02_r',
  'middle_03_r',
  'ring_01_r',
  'ring_02_r',
  'ring_03_r',
  'pinky_01_r',
  'pinky_02_r',
  'pinky_03_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
] as const;

export type CanonicalBone52Name = (typeof CANONICAL_52_BONE_NAMES)[number];

export interface BoneRestTransform {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

export interface ZAnatomy52Rig {
  bones: Partial<Record<CanonicalBone52Name, THREE.Bone>>;
  boneList: THREE.Bone[];
  boneNames: string[];
  restTransforms: Map<THREE.Bone, BoneRestTransform>;
}

export interface ZAnatomy52Bundle {
  root: THREE.Group;
  rig: ZAnatomy52Rig;
  skeletonMeshes: THREE.Mesh[];
  muscleMeshes: Record<MuscleSubgroupKey, THREE.Mesh[]>;
  meshNames: string[];
}

const _pBone = new THREE.Vector3();
const _pChild = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _targetDir = new THREE.Vector3();
const _qDelta = new THREE.Quaternion();
const _qBoneWorld = new THREE.Quaternion();
const _qParentWorld = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _axisVec = new THREE.Vector3();
const _twistQuat = new THREE.Quaternion();

function computeNormalizedSkinnedBox(meshes: THREE.Mesh[]): THREE.Box3 {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (const mesh of meshes) {
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.getAttribute('position');
    if (!pos) continue;
    const skinned = mesh as THREE.SkinnedMesh;
    const isSkinned = skinned.isSkinnedMesh && typeof skinned.getVertexPosition === 'function';
    if (isSkinned) skinned.skeleton?.update();

    const stride = Math.max(1, Math.floor(pos.count / 1200));
    for (let i = 0; i < pos.count; i += stride) {
      if (isSkinned) {
        skinned.getVertexPosition(i, v);
        v.applyMatrix4(skinned.matrixWorld);
      } else {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      }
      box.expandByPoint(v);
    }
  }
  return box;
}

/**
 * Clones the staged 52-bone, 6-mesh `/models/z-anatomy-unified.glb` scene via
 * `SkeletonUtils.clone`, normalizes it to 2.00m standing height centered at
 * `(x = 0, z = 0, y = 0..2.00)`, disables frustum culling on SkinnedMeshes,
 * and snapshots exact rest transforms across all 52 bones.
 */
export function prepareZAnatomy52Scene(rawScene: THREE.Object3D): ZAnatomy52Bundle {
  const root = new THREE.Group();
  root.name = 'z-anatomy-52-root';

  const cloned = cloneSkeleton(rawScene);
  root.add(cloned);

  const skeletonMeshes: THREE.Mesh[] = [];
  const muscleMeshes: Record<MuscleSubgroupKey, THREE.Mesh[]> = {
    flexor: [],
    extensor: [],
    stabilizer: [],
    spiral: [],
    tendon: [],
  };
  const allMeshes: THREE.Mesh[] = [];
  const meshNameSet = new Set<string>();

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    if (!mesh.geometry.getAttribute('normal')) {
      mesh.geometry.computeVertexNormals();
    }

    const rawName = mesh.name || mesh.parent?.name || 'unnamed';
    const key = rawName.toLowerCase();
    allMeshes.push(mesh);

    if (key.includes('layer_skeleton') || key.includes('skeleton')) {
      skeletonMeshes.push(mesh);
      meshNameSet.add('layer_skeleton');
    } else if (key.includes('muscle_flexor') || key.includes('flexor')) {
      muscleMeshes.flexor.push(mesh);
      meshNameSet.add('muscle_flexor');
    } else if (key.includes('muscle_extensor') || key.includes('extensor')) {
      muscleMeshes.extensor.push(mesh);
      meshNameSet.add('muscle_extensor');
    } else if (key.includes('muscle_spiral') || key.includes('spiral')) {
      muscleMeshes.spiral.push(mesh);
      meshNameSet.add('muscle_spiral');
    } else if (key.includes('muscle_tendon') || key.includes('tendon')) {
      muscleMeshes.tendon.push(mesh);
      meshNameSet.add('muscle_tendon');
    } else if (key.includes('muscle_stabilizer') || key.includes('stabilizer')) {
      muscleMeshes.stabilizer.push(mesh);
      meshNameSet.add('muscle_stabilizer');
    }
  });

  root.updateMatrixWorld(true);
  const rawBox = computeNormalizedSkinnedBox(allMeshes);
  const rawHeight = rawBox.isEmpty() ? 2.0 : Math.max(0.1, rawBox.max.y - rawBox.min.y);
  const scale = 2.0 / rawHeight;
  const cx = rawBox.isEmpty() ? 0 : (rawBox.min.x + rawBox.max.x) * 0.5;
  const cz = rawBox.isEmpty() ? 0 : (rawBox.min.z + rawBox.max.z) * 0.5;
  const minY = rawBox.isEmpty() ? 0 : rawBox.min.y;

  root.scale.setScalar(scale);
  root.position.set(-cx * scale, -minY * scale, -cz * scale);
  root.updateMatrixWorld(true);

  const bones: Partial<Record<CanonicalBone52Name, THREE.Bone>> = {};
  const boneSet = new Set<THREE.Bone>();
  const boneNameSet = new Set<string>();
  const restTransforms = new Map<THREE.Bone, BoneRestTransform>();
  const lookup = new Map<string, CanonicalBone52Name>(
    CANONICAL_52_BONE_NAMES.map((n) => [n.toLowerCase(), n]),
  );

  root.traverse((obj) => {
    const bone = obj as THREE.Bone;
    if (!bone.isBone) return;
    boneSet.add(bone);
    boneNameSet.add(bone.name);
    restTransforms.set(bone, {
      position: bone.position.clone(),
      quaternion: bone.quaternion.clone(),
    });
    const canonical = lookup.get(bone.name.toLowerCase());
    if (canonical && !bones[canonical]) {
      bones[canonical] = bone;
    }
  });

  // Also inspect bound skeletons in case bone nodes live outside traversed hierarchy
  for (const mesh of allMeshes) {
    const skinned = mesh as THREE.SkinnedMesh;
    if (!skinned.isSkinnedMesh || !skinned.skeleton) continue;
    for (const bone of skinned.skeleton.bones) {
      if (!boneSet.has(bone)) {
        boneSet.add(bone);
        boneNameSet.add(bone.name);
        restTransforms.set(bone, {
          position: bone.position.clone(),
          quaternion: bone.quaternion.clone(),
        });
        const canonical = lookup.get(bone.name.toLowerCase());
        if (canonical && !bones[canonical]) {
          bones[canonical] = bone;
        }
      }
    }
  }

  return {
    root,
    rig: {
      bones,
      boneList: Array.from(boneSet),
      boneNames: Array.from(boneNameSet),
      restTransforms,
    },
    skeletonMeshes,
    muscleMeshes,
    meshNames: Array.from(meshNameSet),
  };
}

/**
 * Restores all 52 bones to their exact snapshotted anatomical rest quaternions and positions.
 */
export function reset52BonePose(rig: ZAnatomy52Rig): void {
  for (const [bone, rest] of Array.from(rig.restTransforms.entries())) {
    bone.position.copy(rest.position);
    bone.quaternion.copy(rest.quaternion);
  }
  rig.boneList[0]?.updateMatrixWorld(true);
}

/**
 * Rotates `bone` in world space via shortest-arc alignment so its longitudinal segment
 * (`bone -> childBone`) points along `targetWorldDir`.
 */
export function alignBoneTowardWorldDir(
  bone: THREE.Bone | undefined,
  childBone: THREE.Bone | undefined,
  targetWorldDir: THREE.Vector3,
): void {
  if (!bone || !childBone) return;
  bone.parent?.updateWorldMatrix(true, false);
  bone.updateWorldMatrix(true, true);

  bone.getWorldPosition(_pBone);
  childBone.getWorldPosition(_pChild);
  _curDir.subVectors(_pChild, _pBone);
  if (_curDir.lengthSq() < 1e-8) return;
  _curDir.normalize();

  _targetDir.copy(targetWorldDir).normalize();
  _qDelta.setFromUnitVectors(_curDir, _targetDir);

  bone.getWorldQuaternion(_qBoneWorld);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_qParentWorld);
    _qParentInv.copy(_qParentWorld).invert();
  } else {
    _qParentInv.identity();
  }

  bone.quaternion.copy(_qParentInv).multiply(_qDelta).multiply(_qBoneWorld);
  bone.updateMatrixWorld(true);
}

/**
 * Applies a world-space delta rotation around `worldAxis` by `deg` degrees to `bone`,
 * converting cleanly into `bone.parent` local space to avoid rest-orientation sign drift.
 */
export function applyWorldAxisDelta(
  bone: THREE.Bone | undefined,
  worldAxis: THREE.Vector3,
  deg: number,
): void {
  if (!bone || Math.abs(deg) < 1e-4) return;
  if (worldAxis.lengthSq() < 1e-8) return;

  bone.parent?.updateWorldMatrix(true, false);
  bone.updateWorldMatrix(true, true);

  _axisVec.copy(worldAxis).normalize();
  _qDelta.setFromAxisAngle(_axisVec, THREE.MathUtils.degToRad(deg));

  bone.getWorldQuaternion(_qBoneWorld);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_qParentWorld);
    _qParentInv.copy(_qParentWorld).invert();
  } else {
    _qParentInv.identity();
  }

  bone.quaternion.copy(_qParentInv).multiply(_qDelta).multiply(_qBoneWorld);
  bone.updateMatrixWorld(true);
}

/**
 * Twists `bone` around its own local longitudinal segment axis (`bone -> childBone`).
 */
export function applyLocalLongitudinalTwist(
  bone: THREE.Bone | undefined,
  childBone: THREE.Bone | undefined,
  angleRad: number,
): void {
  if (!bone || Math.abs(angleRad) < 1e-5) return;
  if (childBone && childBone.parent === bone) {
    _axisVec.copy(childBone.position);
    if (_axisVec.lengthSq() < 1e-8) _axisVec.set(0, 1, 0);
    else _axisVec.normalize();
  } else {
    _axisVec.set(0, 1, 0);
  }
  _twistQuat.setFromAxisAngle(_axisVec, angleRad);
  bone.quaternion.multiply(_twistQuat);
  bone.updateMatrixWorld(true);
}

/**
 * Applies a local Euler offset in degrees around a bone's own rest axes.
 */
export function applyLocalEulerDeg(
  bone: THREE.Bone | undefined,
  xDeg: number,
  yDeg: number,
  zDeg: number,
): void {
  if (!bone) return;
  const rx = THREE.MathUtils.degToRad(xDeg);
  const ry = THREE.MathUtils.degToRad(yDeg);
  const rz = THREE.MathUtils.degToRad(zDeg);
  _qDelta.setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
  bone.quaternion.multiply(_qDelta);
  bone.updateMatrixWorld(true);
}
