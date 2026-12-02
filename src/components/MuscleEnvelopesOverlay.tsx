'use client';

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import { NOOP_RAYCAST } from '@/components/ConstructiveOverlay';
import {
  MUSCLE_INSTANCES,
  type MuscleGroupId,
  type MuscleInstanceSpec,
  type MuscleProfileShape,
  type MuscleSide,
} from '@/data/muscleGroups';
import { clampBodyMass } from '@/data/proportions';
import { CANONICAL_REST_WORLD_QUATS } from '@/rig/canonicalReference';
import type { RigAdapter } from '@/rig/rigAdapter';
import type { FigureProportions } from '@/types/anatomy';

export interface MuscleLiveState {
  id: string;
  groupId: MuscleGroupId;
  side: MuscleSide;
  name: string;
  currentLen: number;
  restLen: number;
  ratio: number;
  radialScale: number;
  originPos: [number, number, number];
  insertionPos: [number, number, number];
}

export interface MuscleEnvelopesOverlayHandle {
  sync: () => void;
}

interface MuscleEnvelopesOverlayProps {
  enabled: boolean;
  inspectEnabled: boolean;
  selectedMuscleId: string | null;
  opacity: number;
  rigAdapter: RigAdapter;
  rootGroup: THREE.Group;
  restBoneLocalPositions: ReadonlyMap<string, THREE.Vector3>;
  proportions: FigureProportions;
  notanEnabled: boolean;
  functionalColors?: boolean;
  notanGradientTex: THREE.DataTexture;
  onSelectMuscle: (state: MuscleLiveState) => void;
  onUpdateSelectedMuscleState?: (state: MuscleLiveState) => void;
}

const FUNCTIONAL_MUSCLE_COLORS: Record<MuscleGroupId, string> = {
  'biceps-brachii': '#DC2626',
  'forearm-flexors': '#DC2626',
  'pectoralis-major': '#DC2626',
  'rectus-abdominis': '#DC2626',
  'quadriceps-femoris': '#DC2626',
  'tibialis-anterior': '#DC2626',
  'triceps-brachii': '#2563EB',
  trapezius: '#2563EB',
  'erector-spinae': '#2563EB',
  'gluteus-maximus': '#2563EB',
  hamstrings: '#2563EB',
  gastrocnemius: '#2563EB',
  deltoid: '#D97706',
  sternocleidomastoid: '#0D9488',
  brachioradialis: '#0D9488',
  'external-oblique': '#0D9488',
  'latissimus-dorsi': '#0D9488',
  'hip-adductors': '#0D9488',
};

const _restQ = new THREE.Quaternion();
const _curQ = new THREE.Quaternion();
const _invRest = new THREE.Quaternion();
const _invRootMat = new THREE.Matrix4();
const _invRootQuat = new THREE.Quaternion();
const _deltaQ = new THREE.Quaternion();
const _originDeltaQ = new THREE.Quaternion();
const _insertDeltaQ = new THREE.Quaternion();
const _midBiasQ = new THREE.Quaternion();
const _originPos = new THREE.Vector3();
const _insertionPos = new THREE.Vector3();
const _bonePos = new THREE.Vector3();
const _offsetVec = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();

function getBoneDeltaLocalQuat(
  rig: RigAdapter,
  boneName: string,
  invRootQuat: THREE.Quaternion,
  out: THREE.Quaternion
): THREE.Quaternion {
  const restTuple = CANONICAL_REST_WORLD_QUATS[boneName];
  if (!rig.hasJoint(boneName) || !restTuple) {
    return out.identity();
  }
  _restQ.set(restTuple[0], restTuple[1], restTuple[2], restTuple[3]).normalize();
  rig.getCanonicalCurrentWorldQuat(boneName, _curQ);
  _invRest.copy(_restQ).invert();
  out.copy(_curQ).multiply(_invRest).premultiply(invRootQuat).normalize();
  return out;
}

/**
 * Builds sculpted anatomical muscle geometry along unit +Y [0..1]
 * with tendinous polar tapering and profile differentiation.
 */
function buildMuscleProfileGeometry(shape: MuscleProfileShape): THREE.BufferGeometry {
  const ySegs = shape === 'segmented' ? 18 : 14;
  const rSegs = 12;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= ySegs; iy += 1) {
    const t = iy / ySegs;
    let rx = 1;
    let rz = 1;
    let bowZ = 0;

    if (shape === 'fusiform') {
      const belly = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.78);
      const profile = 0.18 + 0.82 * belly;
      rx = profile;
      rz = profile;
      bowZ = Math.sin(Math.PI * t) * 0.22;
    } else if (shape === 'fan') {
      const spread = 0.35 + 0.72 * Math.sin(Math.PI * Math.pow(t, 0.65));
      const pole = Math.sin(Math.PI * t);
      rx = Math.max(0.18, spread * (0.28 + 0.72 * Math.sqrt(pole)));
      rz = Math.max(0.16, (0.22 + 0.78 * pole) * 0.85);
      bowZ = pole * 0.18;
    } else if (shape === 'ribbon') {
      const pole = 0.28 + 0.72 * Math.pow(Math.sin(Math.PI * t), 0.55);
      rx = pole;
      rz = pole * 0.66;
      bowZ = Math.sin(Math.PI * t) * 0.14;
    } else {
      // segmented 3-tier rectus abdominis
      const outerEnv = 0.42 + 0.58 * Math.pow(Math.sin(Math.PI * t), 0.45);
      const tierWave = 0.82 + 0.18 * Math.abs(Math.sin(t * Math.PI * 3));
      rx = outerEnv * tierWave;
      rz = outerEnv * tierWave;
      bowZ = Math.sin(Math.PI * t) * 0.18;
    }

    for (let ir = 0; ir <= rSegs; ir += 1) {
      const theta = (ir / rSegs) * Math.PI * 2;
      const cx = Math.cos(theta);
      const sz = Math.sin(theta);
      // Subtle linea alba median groove on segmented anterior rectus
      const lineaGroove =
        shape === 'segmented' && sz > 0
          ? 1 - 0.18 * Math.exp(-(cx * cx) / 0.08) * sz
          : 1;
      const x = cx * rx;
      const z = sz * rz * lineaGroove + bowZ;
      positions.push(x, t, z);
      normals.push(cx, 0, sz);
      uvs.push(ir / rSegs, t);
    }
  }

  const stride = rSegs + 1;
  for (let iy = 0; iy < ySegs; iy += 1) {
    for (let ir = 0; ir < rSegs; ir += 1) {
      const a = iy * stride + ir;
      const b = a + 1;
      const c = (iy + 1) * stride + ir + 1;
      const d = (iy + 1) * stride + ir;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

function resolveActualMuscleBoneName(rig: RigAdapter, boneName: string): string {
  return rig.getBone(boneName) ? boneName : boneName === 'spine_02' ? 'spine_03' : boneName;
}

function resolveMuscleBonePos(
  rig: RigAdapter,
  boneName: string,
  offset: readonly [number, number, number],
  invRootMat: THREE.Matrix4,
  invRootQuat: THREE.Quaternion,
  out: THREE.Vector3
): boolean {
  const actualName = resolveActualMuscleBoneName(rig, boneName);
  const bone = rig.getBone(actualName);
  if (!bone) return false;
  bone.getWorldPosition(_bonePos);
  _bonePos.applyMatrix4(invRootMat);
  getBoneDeltaLocalQuat(rig, actualName, invRootQuat, _deltaQ);
  _offsetVec.set(offset[0], offset[1], offset[2]).applyQuaternion(_deltaQ);
  out.copy(_bonePos).add(_offsetVec);
  return true;
}

export const MuscleEnvelopesOverlay = forwardRef<
  MuscleEnvelopesOverlayHandle,
  MuscleEnvelopesOverlayProps
>(function MuscleEnvelopesOverlay(
  {
    enabled,
    inspectEnabled,
    selectedMuscleId,
    opacity,
    rigAdapter,
    rootGroup,
    restBoneLocalPositions,
    proportions,
    notanEnabled,
    functionalColors = false,
    notanGradientTex,
    onSelectMuscle,
    onUpdateSelectedMuscleState,
  },
  ref
) {
  const rootRef = useRef<THREE.Group>(null);
  const hitboxGroupRef = useRef<THREE.Group>(null);
  const originMarkerRef = useRef<THREE.Mesh>(null);
  const insertionMarkerRef = useRef<THREE.Mesh>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const lastReportedRef = useRef<string>('');

  const propsRef = useRef({
    enabled,
    inspectEnabled,
    selectedMuscleId,
    opacity,
    rigAdapter,
    rootGroup,
    proportions,
    notanEnabled,
    onUpdateSelectedMuscleState,
  });
  propsRef.current = {
    enabled,
    inspectEnabled,
    selectedMuscleId,
    opacity,
    rigAdapter,
    rootGroup,
    proportions,
    notanEnabled,
    onUpdateSelectedMuscleState,
  };

  // Pre-build 4 shared sculpted profile geometries once
  const profileGeometries = useMemo(() => {
    return {
      fusiform: buildMuscleProfileGeometry('fusiform'),
      fan: buildMuscleProfileGeometry('fan'),
      ribbon: buildMuscleProfileGeometry('ribbon'),
      segmented: buildMuscleProfileGeometry('segmented'),
      marker: new THREE.SphereGeometry(0.014, 14, 10),
    };
  }, []);

  // Pre-measure immutable T-pose rest lengths per rig & instance (zeros out posture dependency)
  const restLengths = useMemo(() => {
    const map = new Map<string, number>();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    for (const inst of MUSCLE_INSTANCES) {
      const oBoneName = restBoneLocalPositions.has(inst.originBone)
        ? inst.originBone
        : inst.originBone === 'spine_02'
          ? 'spine_03'
          : inst.originBone;
      const iBoneName = restBoneLocalPositions.has(inst.insertionBone)
        ? inst.insertionBone
        : inst.insertionBone === 'spine_02'
          ? 'spine_03'
          : inst.insertionBone;
      const oPos = restBoneLocalPositions.get(oBoneName);
      const iPos = restBoneLocalPositions.get(iBoneName);
      if (oPos && iPos) {
        pA.copy(oPos).add(
          new THREE.Vector3(
            inst.originOffset[0],
            inst.originOffset[1],
            inst.originOffset[2]
          )
        );
        pB.copy(iPos).add(
          new THREE.Vector3(
            inst.insertionOffset[0],
            inst.insertionOffset[1],
            inst.insertionOffset[2]
          )
        );
        map.set(inst.id, Math.max(0.045, pA.distanceTo(pB)));
      } else {
        map.set(inst.id, 0.25);
      }
    }
    return map;
  }, [restBoneLocalPositions]);

  const materialPairs = useMemo(() => {
    const map = new Map<
      string,
      { std: THREE.MeshStandardMaterial; toon: THREE.MeshToonMaterial }
    >();
    for (const inst of MUSCLE_INSTANCES) {
      const std = new THREE.MeshStandardMaterial({
        color: inst.spec.colorHex,
        roughness: 0.54,
        metalness: 0.05,
      });
      const toon = new THREE.MeshToonMaterial({
        color: inst.spec.colorHex,
        gradientMap: notanGradientTex,
      });
      map.set(inst.id, { std, toon });
    }
    const originMarkerMat = new THREE.MeshBasicMaterial({
      color: '#14B8A6',
      depthTest: false,
    });
    const insertionMarkerMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      depthTest: false,
    });
    return { map, originMarkerMat, insertionMarkerMat };
  }, [notanGradientTex]);

  useEffect(() => {
    return () => {
      profileGeometries.fusiform.dispose();
      profileGeometries.fan.dispose();
      profileGeometries.ribbon.dispose();
      profileGeometries.segmented.dispose();
      profileGeometries.marker.dispose();
      materialPairs.map.forEach(({ std, toon }) => {
        std.dispose();
        toon.dispose();
      });
      materialPairs.originMarkerMat.dispose();
      materialPairs.insertionMarkerMat.dispose();
    };
  }, [profileGeometries, materialPairs]);

  // Sync material finish, opacity, selection highlight, and raycast toggle
  useEffect(() => {
    const clampedOpacity = Math.min(1, Math.max(0.25, opacity));
    const isTransparent = clampedOpacity < 0.99;
    const baseRaycast = THREE.Mesh.prototype.raycast;

    for (const inst of MUSCLE_INSTANCES) {
      const mesh = meshMapRef.current.get(inst.id);
      const mats = materialPairs.map.get(inst.id);
      if (!mesh || !mats) continue;

      const isSelected = inspectEnabled && selectedMuscleId === inst.id;
      const targetColor = functionalColors
        ? FUNCTIONAL_MUSCLE_COLORS[inst.spec.id]
        : inst.spec.colorHex;
      mats.std.color.set(targetColor);
      mats.std.transparent = isTransparent;
      mats.std.opacity = clampedOpacity;
      mats.std.emissive.set(isSelected ? '#FF6B4A' : '#000000');
      mats.std.emissiveIntensity = isSelected ? 0.35 : 0;
      mats.std.needsUpdate = true;

      mats.toon.color.set(targetColor);
      mats.toon.transparent = isTransparent;
      mats.toon.opacity = clampedOpacity;
      mats.toon.gradientMap = notanGradientTex;
      mats.toon.needsUpdate = true;

      mesh.material = notanEnabled ? mats.toon : mats.std;
      mesh.raycast = enabled && inspectEnabled ? baseRaycast : NOOP_RAYCAST;
    }
  }, [
    enabled,
    inspectEnabled,
    selectedMuscleId,
    opacity,
    notanEnabled,
    functionalColors,
    notanGradientTex,
    materialPairs,
  ]);

  const sync = () => {
    const group = rootRef.current;
    if (!group) return;
    const cur = propsRef.current;
    if (!cur.enabled) {
      group.visible = false;
      return;
    }
    group.visible = true;

    cur.rootGroup.updateMatrixWorld(true);
    _invRootMat.copy(cur.rootGroup.matrixWorld).invert();
    cur.rootGroup.getWorldQuaternion(_invRootQuat).invert();

    const bm = clampBodyMass(cur.proportions.bodyMass);
    const bodyMassScale =
      1 + bm.athletic * 0.16 + bm.soft * 0.14 - bm.slender * 0.16;

    const originPos = _originPos;
    const insertionPos = _insertionPos;
    let activeMarkerState: MuscleLiveState | null = null;

    for (const inst of MUSCLE_INSTANCES) {
      const mesh = meshMapRef.current.get(inst.id);
      if (!mesh) continue;

      const okO = resolveMuscleBonePos(
        cur.rigAdapter,
        inst.originBone,
        inst.originOffset,
        _invRootMat,
        _invRootQuat,
        originPos
      );
      const okI = resolveMuscleBonePos(
        cur.rigAdapter,
        inst.insertionBone,
        inst.insertionOffset,
        _invRootMat,
        _invRootQuat,
        insertionPos
      );

      if (!okO || !okI) {
        mesh.visible = false;
        continue;
      }

      _dir.subVectors(insertionPos, originPos);
      const currentLen = _dir.length();
      if (currentLen < 1e-4) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      _dir.divideScalar(currentLen);

      const restLen = restLengths.get(inst.id) ?? currentLen;
      const ratio = THREE.MathUtils.clamp(currentLen / restLen, 0.72, 1.38);
      const radialScale = 1 / Math.sqrt(ratio);

      // Rotate canonical midControlBias by the joint delta orientation so bulges follow torso/limb twists
      const originBoneName = resolveActualMuscleBoneName(cur.rigAdapter, inst.originBone);
      const insertBoneName = resolveActualMuscleBoneName(cur.rigAdapter, inst.insertionBone);
      getBoneDeltaLocalQuat(cur.rigAdapter, originBoneName, _invRootQuat, _originDeltaQ);
      if (insertBoneName !== originBoneName) {
        getBoneDeltaLocalQuat(cur.rigAdapter, insertBoneName, _invRootQuat, _insertDeltaQ);
        _midBiasQ.copy(_originDeltaQ).slerp(_insertDeltaQ, 0.35).normalize();
      } else {
        _midBiasQ.copy(_originDeltaQ);
      }

      // Compute stable anatomical orientation (+Y along origin->insertion, +Z aligned to rotated outward midControlBias)
      _fwd
        .set(inst.midControlBias[0], inst.midControlBias[1], inst.midControlBias[2])
        .applyQuaternion(_midBiasQ);
      if (_fwd.lengthSq() < 1e-8) {
        _fwd.set(0, 0, 1);
      }
      _fwd.addScaledVector(_dir, -_fwd.dot(_dir));
      if (_fwd.lengthSq() < 1e-6) {
        _fwd.set(0, 0, 1).addScaledVector(_dir, -_dir.z);
        if (_fwd.lengthSq() < 1e-6) _fwd.set(1, 0, 0);
      }
      _fwd.normalize();
      _right.crossVectors(_dir, _fwd).normalize();
      _fwd.crossVectors(_right, _dir).normalize();

      const biasMag = Math.hypot(
        inst.midControlBias[0],
        inst.midControlBias[1],
        inst.midControlBias[2]
      );
      _basisMat.makeBasis(_right, _dir, _fwd);
      mesh.position
        .copy(originPos)
        .addScaledVector(_fwd, biasMag * 0.2);
      mesh.quaternion.setFromRotationMatrix(_basisMat);
      mesh.scale.set(
        inst.spec.baseRadiusX * bodyMassScale * radialScale,
        currentLen,
        inst.spec.baseRadiusZ * bodyMassScale * radialScale
      );

      const liveState: MuscleLiveState = {
        id: inst.id,
        groupId: inst.groupId,
        side: inst.side,
        name: inst.spec.name,
        currentLen,
        restLen,
        ratio,
        radialScale,
        originPos: [originPos.x, originPos.y, originPos.z],
        insertionPos: [insertionPos.x, insertionPos.y, insertionPos.z],
      };
      mesh.userData.muscleState = liveState;

      if (cur.inspectEnabled && cur.selectedMuscleId === inst.id) {
        activeMarkerState = liveState;
      }
    }

    if (hitboxGroupRef.current) {
      hitboxGroupRef.current.visible = Boolean(
        cur.enabled && cur.inspectEnabled && activeMarkerState
      );
    }
    if (activeMarkerState) {
      originMarkerRef.current?.position.set(
        activeMarkerState.originPos[0],
        activeMarkerState.originPos[1],
        activeMarkerState.originPos[2]
      );
      insertionMarkerRef.current?.position.set(
        activeMarkerState.insertionPos[0],
        activeMarkerState.insertionPos[1],
        activeMarkerState.insertionPos[2]
      );
      const reportKey = `${activeMarkerState.id}:${activeMarkerState.radialScale.toFixed(3)}`;
      if (reportKey !== lastReportedRef.current) {
        lastReportedRef.current = reportKey;
        cur.onUpdateSelectedMuscleState?.(activeMarkerState);
      }
    }
  };

  useImperativeHandle(ref, () => ({ sync }), [restLengths]);

  useEffect(() => {
    sync();
  }, [
    enabled,
    inspectEnabled,
    selectedMuscleId,
    opacity,
    rigAdapter,
    rootGroup,
    restLengths,
    proportions,
    notanEnabled,
  ]);

  return (
    <group
      ref={rootRef}
      name="mortal-mesh-muscle-envelopes"
      visible={enabled}
    >
      {MUSCLE_INSTANCES.map((inst: MuscleInstanceSpec) => (
        <mesh
          key={inst.id}
          name={`muscle_${inst.id}`}
          geometry={profileGeometries[inst.spec.profileShape]}
          castShadow
          receiveShadow
          ref={(node) => {
            if (node) meshMapRef.current.set(inst.id, node);
            else meshMapRef.current.delete(inst.id);
          }}
          onClick={(e) => {
            if (!propsRef.current.enabled || !propsRef.current.inspectEnabled) {
              return;
            }
            e.stopPropagation();
            const state = e.object?.userData?.muscleState as
              | MuscleLiveState
              | undefined;
            if (state) {
              onSelectMuscle(state);
            }
          }}
        />
      ))}

      {/* Origin (Teal) & Insertion (Amber) markers excluded automatically from snapshots/SVG */}
      <group ref={hitboxGroupRef} name="mortal-mesh-hitboxes" visible={false}>
        <mesh
          ref={originMarkerRef}
          name="muscle-origin-marker"
          geometry={profileGeometries.marker}
          material={materialPairs.originMarkerMat}
          renderOrder={25}
        />
        <mesh
          ref={insertionMarkerRef}
          name="muscle-insertion-marker"
          geometry={profileGeometries.marker}
          material={materialPairs.insertionMarkerMat}
          renderOrder={25}
        />
      </group>
    </group>
  );
});
