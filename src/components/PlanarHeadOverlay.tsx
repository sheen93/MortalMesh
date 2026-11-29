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
import { CANONICAL_REST_WORLD_QUATS } from '@/rig/canonicalReference';
import type { RigAdapter } from '@/rig/rigAdapter';
import type { FigureProportions } from '@/types/anatomy';
import { MANNEQUIN_FINISHES, type MannequinFinish } from '@/types/scene';
import {
  buildFacetedStrapGeometry,
  buildPlanarEarGeometry,
  buildPlanarHeadShellGeometry,
  buildPlanarNoseGeometry,
} from '@/utils/planarBustGeometry';

export interface PlanarHeadOverlayHandle {
  sync: () => void;
}

interface PlanarHeadOverlayProps {
  enabled: boolean;
  rigAdapter: RigAdapter;
  rootGroup: THREE.Group;
  baseHeadHeight: number;
  proportions: FigureProportions;
  finish: MannequinFinish;
  notanEnabled: boolean;
  notanGradientTex: THREE.DataTexture;
}

const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Y = new THREE.Vector3(0, 1, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);

const _restQ = new THREE.Quaternion();
const _curQ = new THREE.Quaternion();
const _invRest = new THREE.Quaternion();
const _invRootMat = new THREE.Matrix4();
const _invRootQuat = new THREE.Quaternion();
const _segDir = new THREE.Vector3();
const _segFwd = new THREE.Vector3();
const _segRight = new THREE.Vector3();
const _basisMat = new THREE.Matrix4();

function getBoneDeltaQuat(rig: RigAdapter, name: string, out: THREE.Quaternion): THREE.Quaternion {
  const restTuple = CANONICAL_REST_WORLD_QUATS[name];
  if (!rig.hasJoint(name) || !restTuple) return out.identity();
  _restQ.set(restTuple[0], restTuple[1], restTuple[2], restTuple[3]).normalize();
  rig.getCanonicalCurrentWorldQuat(name, _curQ);
  _invRest.copy(_restQ).invert();
  return out.copy(_curQ).multiply(_invRest).normalize();
}

function getLocalBonePos(
  rig: RigAdapter,
  name: string,
  invRootMat: THREE.Matrix4,
  fallback: THREE.Vector3
): THREE.Vector3 {
  const b = rig.getBone(name);
  if (!b) return fallback.clone();
  const out = new THREE.Vector3();
  b.getWorldPosition(out);
  return out.applyMatrix4(invRootMat);
}

function orientFacetedMeshSegment(
  mesh: THREE.Mesh,
  start: THREE.Vector3,
  end: THREE.Vector3,
  forwardHint: THREE.Vector3,
  rx: number,
  rz: number
): void {
  _segDir.subVectors(end, start);
  const len = _segDir.length();
  if (len < 1e-4) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  _segDir.divideScalar(len); // unit up axis (+Y of geometry)

  _segFwd
    .copy(forwardHint)
    .addScaledVector(_segDir, -forwardHint.dot(_segDir));
  if (_segFwd.lengthSq() < 1e-6) {
    _segFwd.set(0, 0, 1).addScaledVector(_segDir, -_segDir.z);
    if (_segFwd.lengthSq() < 1e-6) {
      _segFwd.set(1, 0, 0);
    }
  }
  _segFwd.normalize();
  _segRight.crossVectors(_segDir, _segFwd).normalize();
  _segFwd.crossVectors(_segRight, _segDir).normalize();

  _basisMat.makeBasis(_segRight, _segDir, _segFwd);
  mesh.position.copy(start);
  mesh.quaternion.setFromRotationMatrix(_basisMat);
  mesh.scale.set(rx, len, rz);
}

export const PlanarHeadOverlay = forwardRef<
  PlanarHeadOverlayHandle,
  PlanarHeadOverlayProps
>(function PlanarHeadOverlay(
  {
    enabled,
    rigAdapter,
    rootGroup,
    baseHeadHeight,
    proportions,
    finish,
    notanEnabled,
    notanGradientTex,
  },
  ref
) {
  const overlayGroupRef = useRef<THREE.Group>(null);
  const headPivotRef = useRef<THREE.Group>(null);
  const neckMeshRef = useRef<THREE.Mesh>(null);
  const scmLRef = useRef<THREE.Mesh>(null);
  const scmRRef = useRef<THREE.Mesh>(null);
  const trapLRef = useRef<THREE.Mesh>(null);
  const trapRRef = useRef<THREE.Mesh>(null);
  const clavLRef = useRef<THREE.Mesh>(null);
  const clavRRef = useRef<THREE.Mesh>(null);

  const propsRef = useRef({
    enabled,
    rigAdapter,
    rootGroup,
    baseHeadHeight,
    proportions,
  });
  propsRef.current = {
    enabled,
    rigAdapter,
    rootGroup,
    baseHeadHeight,
    proportions,
  };

  const geometries = useMemo(() => {
    return {
      headShell: buildPlanarHeadShellGeometry(),
      nose: buildPlanarNoseGeometry(),
      earL: buildPlanarEarGeometry(1),
      earR: buildPlanarEarGeometry(-1),
      neckCol: buildFacetedStrapGeometry(0.55, 0.52, 0.48, 0.48, 8),
      scm: buildFacetedStrapGeometry(0.5, 0.42, 0.65, 0.5, 6),
      trap: buildFacetedStrapGeometry(0.52, 0.45, 0.34, 0.4, 6),
      clavicle: buildFacetedStrapGeometry(0.56, 0.48, 0.46, 0.42, 6),
    };
  }, []);

  const materials = useMemo(() => {
    const primaryStd = new THREE.MeshStandardMaterial({
      color: '#E8E4DC',
      roughness: 0.62,
      metalness: 0.04,
      flatShading: true,
    });
    const accentStd = new THREE.MeshStandardMaterial({
      color: '#B6ADA2',
      roughness: 0.68,
      metalness: 0.04,
      flatShading: true,
    });
    const primaryToon = new THREE.MeshToonMaterial({
      color: '#E8E4DC',
      gradientMap: notanGradientTex,
    });
    const accentToon = new THREE.MeshToonMaterial({
      color: '#B6ADA2',
      gradientMap: notanGradientTex,
    });
    return { primaryStd, accentStd, primaryToon, accentToon };
  }, [notanGradientTex]);

  useEffect(() => {
    return () => {
      geometries.headShell.dispose();
      geometries.nose.dispose();
      geometries.earL.dispose();
      geometries.earR.dispose();
      geometries.neckCol.dispose();
      geometries.scm.dispose();
      geometries.trap.dispose();
      geometries.clavicle.dispose();
      materials.primaryStd.dispose();
      materials.accentStd.dispose();
      materials.primaryToon.dispose();
      materials.accentToon.dispose();
    };
  }, [geometries, materials]);

  // Sync finish colors & Notan material mode
  useEffect(() => {
    const spec = MANNEQUIN_FINISHES[finish] ?? MANNEQUIN_FINISHES.ivory;
    const baseHex = spec.mainColor ?? '#DDA869';
    const accentHex = spec.jointsColor ?? '#9E703E';
    materials.primaryStd.color.set(baseHex);
    materials.primaryStd.roughness = Math.min(0.85, spec.roughness + 0.08);
    materials.primaryToon.color.set(baseHex);
    materials.accentStd.color.set(accentHex);
    materials.accentStd.roughness = Math.min(0.88, spec.roughness + 0.14);
    materials.accentToon.color.set(accentHex);

    const pMat = notanEnabled ? materials.primaryToon : materials.primaryStd;
    const aMat = notanEnabled ? materials.accentToon : materials.accentStd;

    const root = overlayGroupRef.current;
    if (!root) return;
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      m.raycast = NOOP_RAYCAST;
      m.castShadow = true;
      m.receiveShadow = true;
      m.material = m.userData.planarRole === 'accent' ? aMat : pMat;
    });
  }, [finish, materials, notanEnabled]);

  const sync = () => {
    const group = overlayGroupRef.current;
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

    const rig = cur.rigAdapter;
    const headHeight = Math.max(
      0.14,
      cur.baseHeadHeight * cur.proportions.headScale
    );

    const qHeadLocal = getBoneDeltaQuat(rig, 'Head', new THREE.Quaternion());
    qHeadLocal.premultiply(_invRootQuat).normalize();
    const headLeft = WORLD_X.clone().applyQuaternion(qHeadLocal).normalize();
    const headUp = WORLD_Y.clone().applyQuaternion(qHeadLocal).normalize();
    const headFwd = WORLD_Z.clone().applyQuaternion(qHeadLocal).normalize();

    const qSpineLocal = getBoneDeltaQuat(rig, 'spine_03', new THREE.Quaternion());
    qSpineLocal.premultiply(_invRootQuat).normalize();
    const spLeft = WORLD_X.clone().applyQuaternion(qSpineLocal).normalize();
    const spUp = WORLD_Y.clone().applyQuaternion(qSpineLocal).normalize();
    const spFwd = WORLD_Z.clone().applyQuaternion(qSpineLocal).normalize();

    const sp3Pos = getLocalBonePos(
      rig,
      'spine_03',
      _invRootMat,
      new THREE.Vector3(0, 0.34, 0)
    );
    const neckPos = getLocalBonePos(
      rig,
      'neck_01',
      _invRootMat,
      sp3Pos.clone().addScaledVector(spUp, 0.1)
    );
    const headPos = getLocalBonePos(
      rig,
      'Head',
      _invRootMat,
      neckPos.clone().addScaledVector(headUp, 0.08)
    );
    const shLPos = getLocalBonePos(
      rig,
      'upperarm_l',
      _invRootMat,
      sp3Pos.clone().addScaledVector(spLeft, 0.18).addScaledVector(spUp, 0.06)
    );
    const shRPos = getLocalBonePos(
      rig,
      'upperarm_r',
      _invRootMat,
      sp3Pos.clone().addScaledVector(spLeft, -0.18).addScaledVector(spUp, 0.06)
    );

    const craniumCenter = headPos
      .clone()
      .addScaledVector(headUp, headHeight * 0.44)
      .addScaledVector(headFwd, headHeight * 0.03);

    if (headPivotRef.current) {
      headPivotRef.current.position.copy(craniumCenter);
      headPivotRef.current.quaternion.copy(qHeadLocal);
      headPivotRef.current.scale.setScalar(headHeight);
    }

    // Neck cylinder bridging thoracic collar top to cranial occiput/skull base
    const collarBase = neckPos
      .clone()
      .lerp(sp3Pos, 0.36)
      .addScaledVector(spFwd, headHeight * 0.02);
    const skullNeckSocket = headPos
      .clone()
      .addScaledVector(headUp, headHeight * 0.14)
      .addScaledVector(headFwd, -headHeight * 0.04);
    if (neckMeshRef.current) {
      orientFacetedMeshSegment(
        neckMeshRef.current,
        collarBase,
        skullNeckSocket,
        headFwd,
        headHeight * 0.22,
        headHeight * 0.24
      );
    }

    // Suprasternal notch (front-center manubrium anchor for SCM & Clavicles)
    const notch = neckPos
      .clone()
      .lerp(sp3Pos, 0.42)
      .addScaledVector(spFwd, headHeight * 0.19)
      .addScaledVector(spUp, -headHeight * 0.03);

    const mastoidL = headPos
      .clone()
      .addScaledVector(headUp, headHeight * 0.12)
      .addScaledVector(headLeft, headHeight * 0.20)
      .addScaledVector(headFwd, -headHeight * 0.08);
    const mastoidR = headPos
      .clone()
      .addScaledVector(headUp, headHeight * 0.12)
      .addScaledVector(headLeft, -headHeight * 0.20)
      .addScaledVector(headFwd, -headHeight * 0.08);

    if (scmLRef.current) {
      orientFacetedMeshSegment(
        scmLRef.current,
        notch.clone().addScaledVector(spLeft, headHeight * 0.035),
        mastoidL,
        headFwd,
        headHeight * 0.055,
        headHeight * 0.038
      );
    }
    if (scmRRef.current) {
      orientFacetedMeshSegment(
        scmRRef.current,
        notch.clone().addScaledVector(spLeft, -headHeight * 0.035),
        mastoidR,
        headFwd,
        headHeight * 0.055,
        headHeight * 0.038
      );
    }

    // Trapezius sloped shoulder hoods (Acromion -> posterior C7/occiput)
    const trapApex = neckPos
      .clone()
      .addScaledVector(headUp, headHeight * 0.12)
      .addScaledVector(spFwd, -headHeight * 0.16);
    const acroL = shLPos
      .clone()
      .addScaledVector(spUp, headHeight * 0.045)
      .addScaledVector(spFwd, -headHeight * 0.02);
    const acroR = shRPos
      .clone()
      .addScaledVector(spUp, headHeight * 0.045)
      .addScaledVector(spFwd, -headHeight * 0.02);
    if (trapLRef.current) {
      orientFacetedMeshSegment(
        trapLRef.current,
        acroL,
        trapApex.clone().addScaledVector(spLeft, headHeight * 0.04),
        spFwd,
        headHeight * 0.14,
        headHeight * 0.055
      );
    }
    if (trapRRef.current) {
      orientFacetedMeshSegment(
        trapRRef.current,
        acroR,
        trapApex.clone().addScaledVector(spLeft, -headHeight * 0.04),
        spFwd,
        headHeight * 0.14,
        headHeight * 0.055
      );
    }

    // Faceted Clavicle collarbones bridging Manubrium -> Acromion
    const clavOutL = shLPos
      .clone()
      .addScaledVector(spUp, headHeight * 0.05)
      .addScaledVector(spFwd, headHeight * 0.045);
    const clavOutR = shRPos
      .clone()
      .addScaledVector(spUp, headHeight * 0.05)
      .addScaledVector(spFwd, headHeight * 0.045);
    if (clavLRef.current) {
      orientFacetedMeshSegment(
        clavLRef.current,
        notch.clone().addScaledVector(spLeft, headHeight * 0.045),
        clavOutL,
        spUp,
        headHeight * 0.045,
        headHeight * 0.04
      );
    }
    if (clavRRef.current) {
      orientFacetedMeshSegment(
        clavRRef.current,
        notch.clone().addScaledVector(spLeft, -headHeight * 0.045),
        clavOutR,
        spUp,
        headHeight * 0.045,
        headHeight * 0.04
      );
    }
  };

  useImperativeHandle(ref, () => ({ sync }), []);

  useEffect(() => {
    sync();
  }, [enabled, rigAdapter, rootGroup, baseHeadHeight, proportions, finish, notanEnabled]);

  return (
    <group ref={overlayGroupRef} name="mortal-mesh-planar-head" visible={enabled}>
      <group ref={headPivotRef}>
        <mesh geometry={geometries.headShell} userData={{ planarRole: 'primary' }} />
        <mesh geometry={geometries.nose} userData={{ planarRole: 'primary' }} />
        <mesh
          geometry={geometries.earL}
          position={[0.265, -0.05, -0.02]}
          userData={{ planarRole: 'accent' }}
        />
        <mesh
          geometry={geometries.earR}
          position={[-0.265, -0.05, -0.02]}
          userData={{ planarRole: 'accent' }}
        />
      </group>
      <mesh ref={neckMeshRef} geometry={geometries.neckCol} userData={{ planarRole: 'primary' }} />
      <mesh ref={scmLRef} geometry={geometries.scm} userData={{ planarRole: 'accent' }} />
      <mesh ref={scmRRef} geometry={geometries.scm} userData={{ planarRole: 'accent' }} />
      <mesh ref={trapLRef} geometry={geometries.trap} userData={{ planarRole: 'accent' }} />
      <mesh ref={trapRRef} geometry={geometries.trap} userData={{ planarRole: 'accent' }} />
      <mesh ref={clavLRef} geometry={geometries.clavicle} userData={{ planarRole: 'accent' }} />
      <mesh ref={clavRRef} geometry={geometries.clavicle} userData={{ planarRole: 'accent' }} />
    </group>
  );
});
