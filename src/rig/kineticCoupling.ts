import * as THREE from 'three';
import type { HandSide, JointAngles } from '@/types/anatomy';
import type { RigAdapter } from '@/rig/rigAdapter';
import { clampJointAngles, getJointSpec } from '@/data/jointLimits';

const TEMP_HUMERUS_DIR = new THREE.Vector3();

/**
 * Computes humeral elevation (0 deg hanging at side -> 90 deg horizontal -> 180 deg overhead)
 * solely from `upperarm_{side}` canonical delta rotation so clavicle coupling never feeds back
 * into its own source signal.
 */
export function computeArmElevationDeg(rigAdapter: RigAdapter, side: HandSide): number {
  const boneName = side === 'l' ? 'upperarm_l' : 'upperarm_r';
  const deltaQ = rigAdapter.readCanonicalDeltaQuat(boneName);
  TEMP_HUMERUS_DIR.set(side === 'l' ? 1 : -1, 0, 0).applyQuaternion(deltaQ).normalize();
  const cosAngleFromDown = THREE.MathUtils.clamp(-TEMP_HUMERUS_DIR.y, -1, 1);
  return THREE.MathUtils.radToDeg(Math.acos(cosAngleFromDown));
}

/**
 * Maps humeral elevation to anatomical 2:1 scapulohumeral clavicle elevation.
 * Below 30 deg of arm abduction/flexion the clavicle rests neutral (0 deg), then ramps
 * smoothly up to +30 deg (+x in canonical rig coordinates) at 180 deg overhead reach.
 */
export function computeCoupledClavicleElevationDeg(armElevationDeg: number): number {
  if (!Number.isFinite(armElevationDeg) || armElevationDeg <= 30) {
    return 0;
  }
  const normalized = THREE.MathUtils.clamp((armElevationDeg - 30) / 150, 0, 1);
  return Math.round(normalized * 30 * 10) / 10;
}

/**
 * Computes both the current humeral elevation and coupled clavicle angles for a single arm
 * without mutating `upperarm_{side}`.
 */
export function applyScapulohumeralCoupling(
  rigAdapter: RigAdapter,
  side: HandSide,
  options?: { jointLimitsEnabled?: boolean },
): { armElevationDeg: number; clavicleDeg: number; clavicleAngles: JointAngles; applied: boolean } {
  const clavicleBone = side === 'l' ? 'clavicle_l' : 'clavicle_r';
  if (!rigAdapter.hasJoint(clavicleBone) || !rigAdapter.hasJoint(side === 'l' ? 'upperarm_l' : 'upperarm_r')) {
    return {
      armElevationDeg: 0,
      clavicleDeg: 0,
      clavicleAngles: { x: 0, y: 0, z: 0 },
      applied: false,
    };
  }

  const spec = getJointSpec(clavicleBone);
  const armElevationDeg = computeArmElevationDeg(rigAdapter, side);
  const clavicleDeg = computeCoupledClavicleElevationDeg(armElevationDeg);
  const current = rigAdapter.readCanonicalAngles(clavicleBone, spec, false);
  const nextRaw: JointAngles = {
    x: clavicleDeg,
    y: current.y,
    z: current.z,
  };
  const nextClamped = clampJointAngles(
    nextRaw,
    spec,
    options?.jointLimitsEnabled !== false,
  );

  rigAdapter.applyCanonicalAngles(clavicleBone, nextClamped, spec.order);
  return {
    armElevationDeg: Math.round(armElevationDeg * 10) / 10,
    clavicleDeg: nextClamped.x,
    clavicleAngles: nextClamped,
    applied: true,
  };
}

/** Applies 2:1 scapulohumeral clavicle coupling to both shoulders. */
export function applyScapulohumeralCouplingBothSides(
  rigAdapter: RigAdapter,
  options?: { jointLimitsEnabled?: boolean },
): void {
  applyScapulohumeralCoupling(rigAdapter, 'l', options);
  applyScapulohumeralCoupling(rigAdapter, 'r', options);
}
