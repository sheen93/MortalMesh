import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { computeScapulohumeralRhythm } from '@/data/codex-carnis/shoulderArmPack';
import type { CameraFocus3D, DofState, MuscleSubgroupKey } from '@/types/codexCarnis';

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
const _flexProj = new THREE.Vector3();
const _flexTarget = new THREE.Vector3();
const _worldFwd = new THREE.Vector3(0, 0, 1);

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
function alignBoneTowardWorldDir(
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

  // q_local_new = inv(q_parent_world) * q_delta_world * q_bone_world
  bone.quaternion.copy(_qParentInv).multiply(_qDelta).multiply(_qBoneWorld);
  bone.updateMatrixWorld(true);
}

/**
 * Twists `bone` around its own local longitudinal segment axis (`bone -> childBone`).
 */
function applyLocalLongitudinalTwist(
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
 * Applies a subtle local Euler offset in degrees to a bone around its local axes.
 */
function applyLocalEulerDeg(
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

/**
 * Deterministically poses the 52-bone `ZAnatomyArmature` for the active regional focus
 * and DoF state:
 * - `full-body`: exact 52-bone rest posture
 * - `plate-1`: Shoulder Complex (0°–180° elevation + 2:1 Scapulohumeral Rhythm clavicle lift)
 * - `plate-2`: Elbow & Forearm (0°–145° elbow flexion + 0°–90° radioulnar pronation/supination)
 * - `plate-3`: Foreshortened Reach (forward reach pose with clavicle protraction + finger curl)
 */
export function applyPlatePose52(
  bundle: ZAnatomy52Bundle,
  focus: CameraFocus3D,
  dof: DofState,
): void {
  const { rig, root } = bundle;
  reset52BonePose(rig);
  root.updateMatrixWorld(true);

  const b = rig.bones;

  if (focus === 'full-body') {
    root.updateMatrixWorld(true);
    return;
  }

  if (focus === 'plate-1') {
    const elev = THREE.MathUtils.clamp(dof.elevationDeg, 0, 180);
    const kin = computeScapulohumeralRhythm(elev);

    // 1. Clavicle lift via true 2:1 Scapulohumeral Rhythm past 30°
    const clavAngleRad = THREE.MathUtils.degToRad(4 + kin.clavicleElevationDeg);
    const clavTarget = new THREE.Vector3(
      Math.cos(clavAngleRad),
      Math.sin(clavAngleRad),
      -0.14,
    ).normalize();
    alignBoneTowardWorldDir(b.clavicle_l, b.upperarm_l, clavTarget);

    // 2. Humerus coronal sweep: 10° resting adduction -> 90° horizontal -> 170° overhead
    const sweepRad = THREE.MathUtils.degToRad(10 + (elev / 180) * 160);
    const humerusTarget = new THREE.Vector3(
      Math.sin(sweepRad),
      -Math.cos(sweepRad),
      0.04,
    ).normalize();
    alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, humerusTarget);

    // Subtle external rotation above 55° clears the greater tubercle beneath the acromion
    const extRotFrac = Math.max(0, (elev - 55) / 125);
    applyLocalLongitudinalTwist(b.upperarm_l, b.lowerarm_l, THREE.MathUtils.degToRad(-28 * extRotFrac));

    // Gentle physiological elbow follow-through so arm silhouette reads naturally overhead
    const elbowTarget = humerusTarget
      .clone()
      .addScaledVector(new THREE.Vector3(0, 0.08, 0.14), 0.55)
      .normalize();
    alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, elbowTarget);

    root.updateMatrixWorld(true);
    return;
  }

  if (focus === 'plate-2') {
    const elbowDeg = THREE.MathUtils.clamp(dof.elbowDeg, 0, 145);
    const pronationDeg = THREE.MathUtils.clamp(dof.pronationDeg, 0, 90);

    // Slight coronal separation so biceps/triceps/forearm stand cleanly clear of ribcage
    const upperTarget = new THREE.Vector3(0.32, -0.94, 0.04).normalize();
    alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, upperTarget);

    // Orthonormal anterior flexion plane around humerus direction
    _flexProj.copy(_worldFwd).addScaledVector(upperTarget, -_worldFwd.dot(upperTarget));
    if (_flexProj.lengthSq() < 1e-6) _flexProj.set(0, 0, 1);
    else _flexProj.normalize();

    const flexRad = THREE.MathUtils.degToRad(elbowDeg);
    _flexTarget
      .copy(upperTarget)
      .multiplyScalar(Math.cos(flexRad))
      .addScaledVector(_flexProj, Math.sin(flexRad))
      .normalize();

    alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, _flexTarget);

    // Radioulnar crossover twist along forearm longitudinal bone axis:
    // 0° = Supinated (-36° from neutral rest), 45° = Mid-Hammer (+9°), 90° = Pronated (+54°)
    const twistRad = THREE.MathUtils.degToRad(-36 + pronationDeg);
    applyLocalLongitudinalTwist(b.lowerarm_l, b.hand_l, twistRad * 0.65);
    applyLocalLongitudinalTwist(b.hand_l, b.middle_01_l, twistRad * 0.35);

    root.updateMatrixWorld(true);
    return;
  }

  // plate-3: Foreshortened Reach study pose — clear chest-level forward reach toward +Z
  const reachClavDir = new THREE.Vector3(0.94, 0.1, 0.3).normalize();
  alignBoneTowardWorldDir(b.clavicle_l, b.upperarm_l, reachClavDir);

  const reachUpperDir = new THREE.Vector3(0.2, -0.06, 0.98).normalize();
  alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, reachUpperDir);

  const reachForearmDir = new THREE.Vector3(0.06, 0.12, 0.99).normalize();
  alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, reachForearmDir);
  applyLocalLongitudinalTwist(b.lowerarm_l, b.hand_l, THREE.MathUtils.degToRad(24));

  // Subtle lifelike relaxed reach posture on left hand fingers
  const fingerCurlGroups: Array<[CanonicalBone52Name, number]> = [
    ['thumb_01_l', 12],
    ['thumb_02_l', 18],
    ['thumb_03_l', 15],
    ['index_01_l', 14],
    ['index_02_l', 22],
    ['index_03_l', 16],
    ['middle_01_l', 16],
    ['middle_02_l', 25],
    ['middle_03_l', 18],
    ['ring_01_l', 20],
    ['ring_02_l', 28],
    ['ring_03_l', 20],
    ['pinky_01_l', 24],
    ['pinky_02_l', 32],
    ['pinky_03_l', 22],
  ];
  for (const [name, curlDeg] of fingerCurlGroups) {
    applyLocalEulerDeg(b[name], curlDeg, 0, 0);
  }

  root.updateMatrixWorld(true);
}
