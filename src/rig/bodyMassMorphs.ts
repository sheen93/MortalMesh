import * as THREE from 'three';
import { MODEL_CATALOG, type MannequinModelId } from '@/data/modelCatalog';
import { clampBodyMass } from '@/data/proportions';
import type { BodyMassMorphs } from '@/types/anatomy';

type RegionId =
  | 'extremity'
  | 'deltoidArm'
  | 'forearm'
  | 'chest'
  | 'waist'
  | 'hipGlute'
  | 'thigh'
  | 'calf'
  | 'other';

function classifyBoneRegion(boneName: string): RegionId {
  const n = boneName.toLowerCase();
  if (
    n.includes('head') ||
    n.includes('neck') ||
    n.includes('jaw') ||
    n.includes('eye') ||
    n.includes('ear') ||
    n.includes('brow') ||
    n.includes('hand') ||
    n.includes('wrist') ||
    n.includes('palm') ||
    n.includes('finger') ||
    n.includes('thumb') ||
    n.includes('index') ||
    n.includes('middle') ||
    n.includes('ring') ||
    n.includes('pinky') ||
    n.includes('foot') ||
    n.includes('ball') ||
    n.includes('toe') ||
    n.includes('ankle')
  ) {
    return 'extremity';
  }
  if (n.includes('clavicle') || n.includes('shoulder') || n.includes('upperarm') || n.includes('humerus') || n.includes('leftarm') || n.includes('rightarm')) {
    return 'deltoidArm';
  }
  if (n.includes('lowerarm') || n.includes('forearm')) {
    return 'forearm';
  }
  if (n.includes('spine_03') || n.includes('spine_02') || n.includes('spine2') || n.includes('spine1') || n.includes('chest') || n.includes('rib')) {
    return 'chest';
  }
  if (n.includes('spine')) {
    return 'waist';
  }
  if (n.includes('pelvis') || n.includes('hip')) {
    return 'hipGlute';
  }
  if (n.includes('thigh') || n.includes('upleg') || n.includes('femur')) {
    return 'thigh';
  }
  if (n.includes('calf') || n.includes('tibia') || n.includes('leftleg') || n.includes('rightleg') || n.includes('shin')) {
    return 'calf';
  }
  return 'other';
}

function quantizeKey(x: number, y: number, z: number): string {
  return `${Math.round(x * 1e4)}_${Math.round(y * 1e4)}_${Math.round(z * 1e4)}`;
}

interface BucketAccum {
  nx: number;
  ny: number;
  nz: number;
  wExtremity: number;
  wDeltoidArm: number;
  wForearm: number;
  wChest: number;
  wWaist: number;
  wHipGlute: number;
  wThigh: number;
  wCalf: number;
  weightSum: number;
}

const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _fn = new THREE.Vector3();
const _sn = new THREE.Vector3();
const _delta = new THREE.Vector3();

/**
 * Synthesizes 3 relative GPU morph targets (Athletic, Soft, Slender) directly onto
 * loaded template GLB geometries with quantized seam-averaged smooth normals and
 * strict zero-masking for head, neck, hands, feet, fingers, and toes.
 */
export function attachBodyMassMorphTargets(
  templateRoot: THREE.Object3D,
  modelId: MannequinModelId,
  fitScale: number
): void {
  if (!MODEL_CATALOG[modelId].supportsBodyMassMorphs) return;
  if (templateRoot.userData.__mortalMeshBodyMassAttached) return;
  templateRoot.userData.__mortalMeshBodyMassAttached = true;

  templateRoot.updateMatrixWorld(true);
  const modelSpec = MODEL_CATALOG[modelId];
  const facingQuat = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    modelSpec.facingYawOffset || 0
  );

  templateRoot.traverse((obj) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geom = mesh.geometry;
    const posAttr = geom.getAttribute('position');
    if (!posAttr || posAttr.count === 0) return;

    const skinIndexAttr = geom.getAttribute('skinIndex');
    const skinWeightAttr = geom.getAttribute('skinWeight');
    const bones = mesh.skeleton?.bones ?? [];
    if (!skinIndexAttr || !skinWeightAttr || bones.length === 0) return;

    const existing = geom.morphAttributes.position;
    if (existing && existing.length >= 3) return;

    // Mesh local-to-studio orientation & true skinned-to-raw scalar scale (handles Mixamo/Sketchfab nested IBM scales)
    const meshWorldScale = new THREE.Vector3();
    const meshWorldPos = new THREE.Vector3();
    const meshWorldQuat = new THREE.Quaternion();
    mesh.matrixWorld.decompose(meshWorldPos, meshWorldQuat, meshWorldScale);
    const localToStudioQuat = facingQuat.clone().multiply(meshWorldQuat).normalize();
    const studioToLocalQuat = localToStudioQuat.clone().invert().normalize();
    const avgScale =
      (Math.abs(meshWorldScale.x) +
        Math.abs(meshWorldScale.y) +
        Math.abs(meshWorldScale.z)) /
      3;
    if (!geom.boundingBox) geom.computeBoundingBox();
    const geomSize = new THREE.Vector3();
    geom.boundingBox?.getSize(geomSize);
    const rawDiag = geomSize.length();

    if (typeof mesh.computeBoundingBox === 'function') {
      mesh.computeBoundingBox();
    }
    const skinnedBox = mesh.boundingBox
      ? mesh.boundingBox.clone()
      : new THREE.Box3();
    if (!skinnedBox.isEmpty()) {
      skinnedBox.applyMatrix4(mesh.matrixWorld);
    }
    const skinnedSize = new THREE.Vector3();
    skinnedBox.getSize(skinnedSize);
    const skinnedDiag = skinnedSize.length();

    const effectiveWorldPerGeom =
      rawDiag > 1e-5 && skinnedDiag > 1e-5 ? skinnedDiag / rawDiag : avgScale;
    const studioPerLocal = Math.max(
      1e-5,
      effectiveWorldPerGeom * Math.max(1e-4, fitScale)
    );
    const localPerStudio = 1 / studioPerLocal;

    const boneRegions: RegionId[] = bones.map((b) => classifyBoneRegion(b.name));
    const vCount = posAttr.count;
    const vertexKeys = new Array<string>(vCount);
    const buckets = new Map<string, BucketAccum>();

    const getBucket = (key: string): BucketAccum => {
      let b = buckets.get(key);
      if (!b) {
        b = {
          nx: 0,
          ny: 0,
          nz: 0,
          wExtremity: 0,
          wDeltoidArm: 0,
          wForearm: 0,
          wChest: 0,
          wWaist: 0,
          wHipGlute: 0,
          wThigh: 0,
          wCalf: 0,
          weightSum: 0,
        };
        buckets.set(key, b);
      }
      return b;
    };

    for (let i = 0; i < vCount; i += 1) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const key = quantizeKey(x, y, z);
      vertexKeys[i] = key;
      const b = getBucket(key);

      for (let k = 0; k < 4; k += 1) {
        const w = skinWeightAttr.getComponent(i, k);
        if (w <= 0) continue;
        const bIdx = Math.round(skinIndexAttr.getComponent(i, k));
        const region = boneRegions[bIdx] ?? 'other';
        if (region === 'extremity') b.wExtremity += w;
        else if (region === 'deltoidArm') b.wDeltoidArm += w;
        else if (region === 'forearm') b.wForearm += w;
        else if (region === 'chest') b.wChest += w;
        else if (region === 'waist') b.wWaist += w;
        else if (region === 'hipGlute') b.wHipGlute += w;
        else if (region === 'thigh') b.wThigh += w;
        else if (region === 'calf') b.wCalf += w;
      }
      b.weightSum += 1;
    }

    // Accumulate face cross-product normals by quantized position so UV seam edges align identically
    const indexAttr = geom.getIndex();
    const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(vCount / 3);
    for (let t = 0; t < triCount; t += 1) {
      const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
      const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;
      _v0.fromBufferAttribute(posAttr, i0);
      _v1.fromBufferAttribute(posAttr, i1);
      _v2.fromBufferAttribute(posAttr, i2);
      _e1.subVectors(_v1, _v0);
      _e2.subVectors(_v2, _v0);
      _fn.crossVectors(_e1, _e2);
      for (const vi of [i0, i1, i2]) {
        const b = buckets.get(vertexKeys[vi]);
        if (b) {
          b.nx += _fn.x;
          b.ny += _fn.y;
          b.nz += _fn.z;
        }
      }
    }

    const normAttr = geom.getAttribute('normal');
    const athleticArr = new Float32Array(vCount * 3);
    const softArr = new Float32Array(vCount * 3);
    const slenderArr = new Float32Array(vCount * 3);

    for (let i = 0; i < vCount; i += 1) {
      const b = buckets.get(vertexKeys[i]);
      if (!b || b.weightSum === 0) continue;

      const invCount = 1 / b.weightSum;
      const wExt = b.wExtremity * invCount;
      // Strict mask: 0.0 displacement on head, neck, hands, feet, fingers, toes
      const freezeMask = Math.max(0, Math.min(1, 1 - wExt / 0.14));
      if (freezeMask <= 0) continue;

      const wDeltoidArm = b.wDeltoidArm * invCount;
      const wForearm = b.wForearm * invCount;
      const wChest = b.wChest * invCount;
      const wWaist = b.wWaist * invCount;
      const wHipGlute = b.wHipGlute * invCount;
      const wThigh = b.wThigh * invCount;
      const wCalf = b.wCalf * invCount;

      _sn.set(b.nx, b.ny, b.nz);
      if (_sn.lengthSq() < 1e-12 && normAttr) {
        _sn.fromBufferAttribute(normAttr, i);
      }
      if (_sn.lengthSq() < 1e-12) continue;
      _sn.normalize().applyQuaternion(localToStudioQuat).normalize();

      const frontAmt = Math.max(0, _sn.z);
      const backAmt = Math.max(0, -_sn.z);
      const latAmt = Math.abs(_sn.x);

      // Studio-meter radial shifts per preset target
      const athleticMeters =
        freezeMask *
        (wDeltoidArm * (0.017 + latAmt * 0.006) +
          wChest * (0.015 + frontAmt * 0.005 + latAmt * 0.004) +
          wWaist * -0.007 +
          wHipGlute * (0.007 + backAmt * 0.008) +
          wThigh * (0.016 + frontAmt * 0.004) +
          wCalf * (0.011 + backAmt * 0.005) +
          wForearm * 0.008);

      const softMeters =
        freezeMask *
        (wDeltoidArm * 0.015 +
          wChest * (0.014 + frontAmt * 0.004) +
          wWaist * (0.024 + frontAmt * 0.01 + latAmt * 0.005) +
          wHipGlute * (0.023 + latAmt * 0.005 + backAmt * 0.004) +
          wThigh * (0.02 + frontAmt * 0.003) +
          wCalf * 0.011 +
          wForearm * 0.008);

      const slenderMeters =
        freezeMask *
        -1 *
        (wDeltoidArm * 0.01 +
          wChest * 0.012 +
          wWaist * 0.013 +
          wHipGlute * 0.013 +
          wThigh * 0.012 +
          wCalf * 0.008 +
          wForearm * 0.006);

      const writeDelta = (targetArr: Float32Array, meters: number) => {
        if (Math.abs(meters) < 1e-6) return;
        _delta
          .copy(_sn)
          .multiplyScalar(meters * localPerStudio)
          .applyQuaternion(studioToLocalQuat);
        const o = i * 3;
        targetArr[o] = _delta.x;
        targetArr[o + 1] = _delta.y;
        targetArr[o + 2] = _delta.z;
      };

      writeDelta(athleticArr, athleticMeters);
      writeDelta(softArr, softMeters);
      writeDelta(slenderArr, slenderMeters);
    }

    geom.morphTargetsRelative = true;
    geom.morphAttributes.position = [
      new THREE.Float32BufferAttribute(athleticArr, 3),
      new THREE.Float32BufferAttribute(softArr, 3),
      new THREE.Float32BufferAttribute(slenderArr, 3),
    ];
    mesh.morphTargetDictionary = { athletic: 0, soft: 1, slender: 2 };
    mesh.morphTargetInfluences = [0, 0, 0];
  });
}

export function initClonedBodyMassMorphInstances(
  rootScene: THREE.Object3D
): THREE.SkinnedMesh[] {
  const morphMeshes: THREE.SkinnedMesh[] = [];
  rootScene.traverse((obj) => {
    const mesh = obj as THREE.SkinnedMesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const morphPos = mesh.geometry.morphAttributes?.position;
    if (!morphPos || morphPos.length < 3) return;
    // Isolate morphTargetInfluences per cloned figure instance
    mesh.morphTargetDictionary = { athletic: 0, soft: 1, slender: 2 };
    mesh.morphTargetInfluences = [0, 0, 0];
    morphMeshes.push(mesh);
  });
  return morphMeshes;
}

export function applyBodyMassMorphInfluences(
  morphMeshes: readonly THREE.SkinnedMesh[],
  bodyMass?: BodyMassMorphs | null
): void {
  const clamped = clampBodyMass(bodyMass);
  for (const mesh of morphMeshes) {
    if (!mesh.morphTargetInfluences || mesh.morphTargetInfluences.length < 3) {
      mesh.morphTargetInfluences = [0, 0, 0];
    }
    mesh.morphTargetInfluences[0] = clamped.athletic;
    mesh.morphTargetInfluences[1] = clamped.soft;
    mesh.morphTargetInfluences[2] = clamped.slender;
  }
}
