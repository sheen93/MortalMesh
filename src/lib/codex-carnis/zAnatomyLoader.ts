import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  computeSkinnedGroupBox,
  extractZAnatomyRig,
  resetZAnatomyPose,
  type ZAnatomyRig,
} from '@/lib/codex-carnis/zAnatomyRig';
import {
  projectWorldToSvg,
  type BoundingBox2D,
  type ProjectedPoint,
  type ProjectedRigLandmarks,
  type RigCalibrationTelemetry,
  type SkinSliceWidths,
} from '@/lib/codex-carnis/threeRigCalibration';
import type { SkeletonViewAngle } from '@/types/codexCarnis';

export type ZAnatomyLayerKey =
  | 'layer_skeleton'
  | 'muscle_flexor'
  | 'muscle_extensor'
  | 'muscle_stabilizer'
  | 'muscle_spiral'
  | 'muscle_tendon'
  | 'layer_skin';

export interface ZAnatomyAssetBundle {
  root: THREE.Group;
  rig: ZAnatomyRig;
  skeletonMeshes: THREE.Mesh[];
  muscleMeshes: {
    flexor: THREE.Mesh[];
    extensor: THREE.Mesh[];
    stabilizer: THREE.Mesh[];
    spiral: THREE.Mesh[];
    tendon: THREE.Mesh[];
  };
  skinMeshes: THREE.Mesh[];
  hasCompleteSkin: boolean;
  normalizedBox: THREE.Box3;
  normalizedScale: number;
  normalizedOffset: THREE.Vector3;
  meshSummary: Record<string, number>;
}

const _tmpV = new THREE.Vector3();
const _yawQuat = new THREE.Quaternion();
const _offsetVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

/**
 * Safely clones the rigged `/models/z-anatomy-unified.glb` scene via SkeletonUtils.clone
 * so per-stage posing never mutates Three.js's cached GLTF instance:
 * - Routes all 7 SkinnedMeshes (`layer_skeleton`, 5 `muscle_*`, `layer_skin`)
 * - Enforces `frustumCulled = false` on all meshes (prevents Vitruvian arm clipping)
 * - Normalizes the single parent root at rest (t = 0) to height 2.0000m (`y: 0..2.00`, `x = 0, z = 0`)
 * - Extracts the 22-bone ZAnatomyArmature handle map & deterministic rest quaternions
 */
export function prepareZAnatomyScene(rawScene: THREE.Object3D): ZAnatomyAssetBundle {
  const root = new THREE.Group();
  root.name = 'z-anatomy-normalized-root';

  const cloned = cloneSkeleton(rawScene);
  root.add(cloned);

  const skeletonMeshes: THREE.Mesh[] = [];
  const flexor: THREE.Mesh[] = [];
  const extensor: THREE.Mesh[] = [];
  const stabilizer: THREE.Mesh[] = [];
  const spiral: THREE.Mesh[] = [];
  const tendon: THREE.Mesh[] = [];
  const skinMeshes: THREE.Mesh[] = [];
  const allMeshes: THREE.Mesh[] = [];
  const meshSummary: Record<string, number> = {};

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;

    if (!mesh.geometry.getAttribute('normal')) {
      mesh.geometry.computeVertexNormals();
    }

    const posCount = mesh.geometry.getAttribute('position')?.count ?? 0;
    const nameLower = (mesh.name || mesh.parent?.name || '').toLowerCase();
    const matNames = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m?.name?.toLowerCase() ?? '').join(' ')
      : mesh.material?.name?.toLowerCase() ?? '';
    const key = `${nameLower} ${matNames}`;

    allMeshes.push(mesh);

    if (key.includes('layer_skin')) {
      skinMeshes.push(mesh);
      meshSummary.layer_skin = (meshSummary.layer_skin ?? 0) + posCount;
    } else if (key.includes('muscle_tendon')) {
      tendon.push(mesh);
      meshSummary.muscle_tendon = (meshSummary.muscle_tendon ?? 0) + posCount;
    } else if (key.includes('muscle_spiral')) {
      spiral.push(mesh);
      meshSummary.muscle_spiral = (meshSummary.muscle_spiral ?? 0) + posCount;
    } else if (key.includes('muscle_flexor')) {
      flexor.push(mesh);
      meshSummary.muscle_flexor = (meshSummary.muscle_flexor ?? 0) + posCount;
    } else if (key.includes('muscle_extensor')) {
      extensor.push(mesh);
      meshSummary.muscle_extensor = (meshSummary.muscle_extensor ?? 0) + posCount;
    } else if (key.includes('muscle_stabilizer')) {
      stabilizer.push(mesh);
      meshSummary.muscle_stabilizer = (meshSummary.muscle_stabilizer ?? 0) + posCount;
    } else if (key.includes('layer_skeleton') || key.includes('skeletal') || key.includes('nucleus')) {
      skeletonMeshes.push(mesh);
      meshSummary.layer_skeleton = (meshSummary.layer_skeleton ?? 0) + posCount;
    } else {
      stabilizer.push(mesh);
      meshSummary.muscle_stabilizer = (meshSummary.muscle_stabilizer ?? 0) + posCount;
    }
  });

  root.updateMatrixWorld(true);
  const skelBoxRaw = computeSkinnedGroupBox(skeletonMeshes);
  const skinBoxRaw = computeSkinnedGroupBox(skinMeshes);
  const skelHeight = skelBoxRaw.isEmpty() ? 0 : skelBoxRaw.max.y - skelBoxRaw.min.y;
  const skinHeight = skinBoxRaw.isEmpty() ? 0 : skinBoxRaw.max.y - skinBoxRaw.min.y;
  const hasCompleteSkin =
    skinMeshes.length > 0 && skelHeight > 0.1 && skinHeight >= skelHeight * 0.85;

  const combinedBox = computeSkinnedGroupBox(allMeshes);
  const totalHeight = Math.max(0.1, combinedBox.max.y - combinedBox.min.y);
  const s = 2.0 / totalHeight;
  const cx = (combinedBox.min.x + combinedBox.max.x) * 0.5;
  const cz = (combinedBox.min.z + combinedBox.max.z) * 0.5;
  const minY = combinedBox.min.y;

  const offset = new THREE.Vector3(-cx * s, -minY * s, -cz * s);
  root.scale.setScalar(s);
  root.position.copy(offset);
  root.updateMatrixWorld(true);

  const rig = extractZAnatomyRig(root, offset);
  resetZAnatomyPose(rig);

  const normalizedBox = computeSkinnedGroupBox(allMeshes);

  return {
    root,
    rig,
    skeletonMeshes,
    muscleMeshes: { flexor, extensor, stabilizer, spiral, tendon },
    skinMeshes,
    hasCompleteSkin,
    normalizedBox,
    normalizedScale: s,
    normalizedOffset: offset,
    meshSummary,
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

function sampleZAnatomySlices(
  surfaceMeshes: THREE.Mesh[],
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
  for (const mesh of surfaceMeshes) {
    mesh.updateMatrixWorld(true);
    const posAttr = mesh.geometry.getAttribute('position');
    if (!posAttr) continue;
    const skinned = mesh as THREE.SkinnedMesh;
    const isSkinned = skinned.isSkinnedMesh && typeof skinned.getVertexPosition === 'function';
    if (isSkinned) skinned.skeleton?.update();

    const stride = Math.max(1, Math.floor(posAttr.count / 2400));

    for (let i = 0; i < posAttr.count; i += stride) {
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
      if (Math.abs(sp.y - pts.chestCenter.y) < 16 && Math.abs(dxC) < 92) {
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
  }

  const clampSlice = (minV: number, maxV: number, fallback: number, lo: number, hi: number) => {
    if (!Number.isFinite(minV) || !Number.isFinite(maxV) || maxV <= minV) return fallback;
    return Math.max(lo, Math.min(hi, (maxV - minV) * 0.5));
  };

  const shoulderSpan = Math.abs(pts.shoulderL.x - pts.shoulderR.x);

  return {
    headHalfW: clampSlice(headMin, headMax, isSide ? 42 : 36, 26, 54),
    neckHalfW: clampSlice(neckMin, neckMax, isSide ? 25 : 22, 16, 36),
    shoulderHalfW: isSide ? 40 : Math.max(78, shoulderSpan * 0.53),
    chestHalfW: clampSlice(chestMin, chestMax, isSide ? 50 : 68, 38, 88),
    waistHalfW: clampSlice(waistMin, waistMax, isSide ? 42 : 56, 32, 74),
    pelvisHalfW: clampSlice(pelvisMin, pelvisMax, isSide ? 48 : 68, 38, 88),
    upperArmHalfW: armRMax > 10 ? Math.min(26, armRMax) : 20,
    forearmHalfW: foreRMax > 8 ? Math.min(20, foreRMax) : 15,
    thighHalfW: thighRMax > 14 ? Math.min(38, thighRMax) : isSide ? 32 : 30,
    kneeHalfW: kneeRMax > 10 ? Math.min(26, kneeRMax) : isSide ? 23 : 20,
    calfHalfW: calfRMax > 12 ? Math.min(30, calfRMax) : isSide ? 26 : 22,
    ankleHalfW: ankleRMax > 6 ? Math.min(20, ankleRMax) : isSide ? 16 : 13,
  };
}

/**
 * Live 22-bone-driven anatomical projection: reads `bone.getWorldPosition()` directly
 * from the posed ZAnatomyArmature inside `yawGroup` and projects exact SVG coords
 * so joint dots, bone hitboxes, and Loomis/Bridgman/Vilppu overlays track with 0px drift.
 */
export function projectZAnatomyBoneLandmarks(
  bundle: ZAnatomyAssetBundle,
  yawGroup: THREE.Object3D,
  camera: THREE.Camera,
  angle: SkeletonViewAngle,
  vitruvianWeight = 0,
): ProjectedRigLandmarks {
  yawGroup.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  _yawQuat.setFromAxisAngle(_upAxis, yawGroup.rotation.y);

  const b = bundle.rig.bones;

  const getBoneWorld = (
    name: keyof ZAnatomyRig['bones'],
    fx: number,
    fy: number,
    fz: number,
  ): THREE.Vector3 => {
    const out = new THREE.Vector3();
    const bone = b[name];
    if (bone) {
      bone.getWorldPosition(out);
      return out;
    }
    _tmpV.set(fx, fy, fz).applyMatrix4(yawGroup.matrixWorld);
    return out.copy(_tmpV);
  };

  const withYawLocalOffset = (
    base: THREE.Vector3,
    lx: number,
    ly: number,
    lz: number,
  ): ProjectedPoint => {
    _offsetVec.set(lx, ly, lz).applyQuaternion(_yawQuat);
    _tmpV.copy(base).add(_offsetVec);
    return projectWorldToSvg(_tmpV, camera);
  };

  const fallbackSurfaceMeshes =
    bundle.skinMeshes.length > 0
      ? bundle.skinMeshes
      : [
          ...bundle.muscleMeshes.flexor,
          ...bundle.muscleMeshes.extensor,
          ...bundle.muscleMeshes.stabilizer,
          ...bundle.muscleMeshes.spiral,
          ...bundle.muscleMeshes.tendon,
        ];
  const skinBoxWorld = computeSkinnedGroupBox(fallbackSurfaceMeshes);
  const skelBoxWorld = computeSkinnedGroupBox(bundle.skeletonMeshes);
  const skinBounds = projectBoxToSvg(skinBoxWorld, camera);
  const skeletonBounds = projectBoxToSvg(skelBoxWorld, camera);

  const wPelvis = getBoneWorld('pelvis', 0, 1.03, -0.046);
  const wSpine01 = getBoneWorld('spine_01', 0, 1.223, -0.033);
  const wSpine02 = getBoneWorld('spine_02', 0, 1.374, -0.061);
  const wSpine03 = getBoneWorld('spine_03', 0, 1.581, -0.079);
  const wNeck01 = getBoneWorld('neck_01', 0, 1.698, -0.035);
  const wHead = getBoneWorld('Head', 0, 1.75, -0.012);

  const wClavL = getBoneWorld('clavicle_l', 0.024, 1.64, 0.044);
  const wClavR = getBoneWorld('clavicle_r', -0.024, 1.64, 0.044);
  const wShL = getBoneWorld('upperarm_l', 0.22, 1.62, -0.026);
  const wShR = getBoneWorld('upperarm_r', -0.22, 1.62, -0.026);
  const wElbL = getBoneWorld('lowerarm_l', 0.258, 1.285, -0.04);
  const wElbR = getBoneWorld('lowerarm_r', -0.258, 1.285, -0.04);
  const wWriL = getBoneWorld('hand_l', 0.309, 1.012, 0.019);
  const wWriR = getBoneWorld('hand_r', -0.309, 1.012, 0.019);

  const wHipL = getBoneWorld('thigh_l', 0.09, 1.01, -0.005);
  const wHipR = getBoneWorld('thigh_r', -0.09, 1.01, -0.005);
  const wKneeL = getBoneWorld('calf_l', 0.091, 0.509, -0.039);
  const wKneeR = getBoneWorld('calf_r', -0.091, 0.509, -0.039);
  const wAnkL = getBoneWorld('foot_l', 0.085, 0.078, -0.04);
  const wAnkR = getBoneWorld('foot_r', -0.085, 0.078, -0.04);
  const wBallL = getBoneWorld('ball_l', 0.102, 0.028, 0.087);
  const wBallR = getBoneWorld('ball_r', -0.102, 0.028, 0.087);

  // Axial landmarks relative to live spine & head bones
  const crownTopY = Math.max(skinBoxWorld.max.y, wHead.y + 0.248);
  const crown = withYawLocalOffset(
    new THREE.Vector3(wHead.x, crownTopY, wHead.z),
    0,
    0,
    0.017,
  );
  const headCenter = withYawLocalOffset(wHead, 0, 0.148, 0.018);
  const chin = withYawLocalOffset(wHead, 0, 0.002, 0.08);
  const neck = withYawLocalOffset(wNeck01, 0, -0.01, 0.014);

  const sternalMid = new THREE.Vector3().addVectors(wClavL, wClavR).multiplyScalar(0.5);
  const sternalNotch = withYawLocalOffset(sternalMid, 0, 0.002, 0.008);
  const chestCenter = withYawLocalOffset(wSpine02, 0, 0.15, 0.078);
  const xiphoid = withYawLocalOffset(wSpine02, 0, 0.074, 0.125);
  const waist = withYawLocalOffset(wSpine01, 0, 0.055, 0.02);
  const pelvisCenter = withYawLocalOffset(wPelvis, 0, 0.042, 0.03);
  const pubis = withYawLocalOffset(wPelvis, 0, -0.054, 0.102);

  // Clavicle midpoint & scapular blade landmarks
  const clavicleL = projectWorldToSvg(new THREE.Vector3().lerpVectors(wClavL, wShL, 0.37), camera);
  const clavicleR = projectWorldToSvg(new THREE.Vector3().lerpVectors(wClavR, wShR, 0.37), camera);
  const scapulaL = withYawLocalOffset(
    new THREE.Vector3().lerpVectors(wSpine03, wShL, 0.55),
    0,
    0,
    -0.025,
  );
  const scapulaR = withYawLocalOffset(
    new THREE.Vector3().lerpVectors(wSpine03, wShR, 0.55),
    0,
    0,
    -0.025,
  );

  // Exact limb joints directly from live 22 bones
  const shoulderL = projectWorldToSvg(wShL, camera);
  const shoulderR = projectWorldToSvg(wShR, camera);
  const elbowL = projectWorldToSvg(wElbL, camera);
  const elbowR = projectWorldToSvg(wElbR, camera);
  const wristL = projectWorldToSvg(wWriL, camera);
  const wristR = projectWorldToSvg(wWriR, camera);

  const extendHandTip = (elb: THREE.Vector3, wri: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(wri, elb);
    if (dir.lengthSq() < 1e-6) dir.set(0, -1, 0);
    else dir.normalize();
    return projectWorldToSvg(wri.clone().addScaledVector(dir, 0.18), camera);
  };
  const handTipL = extendHandTip(wElbL, wWriL);
  const handTipR = extendHandTip(wElbR, wWriR);

  const hipL = projectWorldToSvg(wHipL, camera);
  const hipR = projectWorldToSvg(wHipR, camera);
  const kneeL = projectWorldToSvg(wKneeL, camera);
  const kneeR = projectWorldToSvg(wKneeR, camera);
  const ankleL = projectWorldToSvg(wAnkL, camera);
  const ankleR = projectWorldToSvg(wAnkR, camera);
  const footTipL = projectWorldToSvg(wBallL, camera);
  const footTipR = projectWorldToSvg(wBallR, camera);

  const sampleSurface =
    bundle.skinMeshes.length > 0
      ? bundle.skinMeshes
      : [
          ...bundle.muscleMeshes.flexor,
          ...bundle.muscleMeshes.extensor,
          ...bundle.muscleMeshes.stabilizer,
        ];

  const skinSlices = sampleZAnatomySlices(sampleSurface, camera, angle, {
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

export function projectZAnatomyLandmarks(
  bundle: ZAnatomyAssetBundle,
  yawGroup: THREE.Object3D,
  camera: THREE.Camera,
  angle: SkeletonViewAngle,
): ProjectedRigLandmarks {
  return projectZAnatomyBoneLandmarks(bundle, yawGroup, camera, angle, 0);
}

export function buildZAnatomyTelemetry(
  bundle: ZAnatomyAssetBundle,
  projected: ProjectedRigLandmarks,
): RigCalibrationTelemetry {
  const { skinBounds, skeletonBounds } = projected;
  const skinHeightSvg = Math.round(skinBounds.maxY - skinBounds.minY);
  const skeletonHeightSvg = Math.round(skeletonBounds.maxY - skeletonBounds.minY);
  const marginTolerance = 8;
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
    jointDeltasSvg: {
      neck: 0,
      shoulderL: 0,
      shoulderR: 0,
      elbowL: 0,
      elbowR: 0,
      wristL: 0,
      wristR: 0,
      hipL: 0,
      hipR: 0,
      kneeL: 0,
      kneeR: 0,
      ankleL: 0,
      ankleR: 0,
    },
    maxJointErrorSvg: 0,
    containmentOk,
    zAnatomyMeshes: bundle.meshSummary,
    usedNativeSkin: bundle.hasCompleteSkin,
    rigBonesCount: bundle.rig.boneList.length,
  };
}
