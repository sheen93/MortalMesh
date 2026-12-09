import * as THREE from 'three';
import { WHOLE_BODY_JOINT_ATLAS } from '@/data/codex-carnis/wholeBodyJointAtlas';
import {
  alignBoneTowardWorldDir,
  applyLocalLongitudinalTwist,
  applyWorldAxisDelta,
  reset52BonePose,
  type CanonicalBone52Name,
  type ZAnatomy52Bundle,
} from '@/lib/codex-carnis/zAnatomy52Pose';
import type {
  AllJointDofMap,
  ProjectedJointPin,
  ProjectedPoint,
  ProjectedRigLandmarks,
  ProjectedStageOverlay,
  SilhouetteOrientation,
  WholeBodyJointId,
} from '@/types/codexCarnis';

const WORLD_X = new THREE.Vector3(1, 0, 0);
const WORLD_Y = new THREE.Vector3(0, 1, 0);
const WORLD_Z = new THREE.Vector3(0, 0, 1);

const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pC = new THREE.Vector3();
const _pD = new THREE.Vector3();
const _vTmp1 = new THREE.Vector3();
const _vTmp2 = new THREE.Vector3();
const _vTmp3 = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _flexProj = new THREE.Vector3();
const _flexTarget = new THREE.Vector3();

export interface ShoulderRhythmTelemetry {
  totalDeg: number;
  ghDeg: number;
  scapDeg: number;
  clavDeg: number;
  atBoneStop: boolean;
}

export function computeShoulderRhythmTelemetry(elevationDeg: number): ShoulderRhythmTelemetry {
  const totalDeg = THREE.MathUtils.clamp(Math.round(elevationDeg), 0, 180);
  if (totalDeg <= 30) {
    return {
      totalDeg,
      ghDeg: totalDeg,
      scapDeg: 0,
      clavDeg: 0,
      atBoneStop: false,
    };
  }
  const pastSetting = totalDeg - 30;
  const scapDeg = Math.round(pastSetting / 3);
  const ghDeg = totalDeg - scapDeg;
  const clavDeg = Math.round((pastSetting / 150) * 38);
  return {
    totalDeg,
    ghDeg,
    scapDeg,
    clavDeg,
    atBoneStop: totalDeg >= 180,
  };
}

function getPalmVectors(bundle: ZAnatomy52Bundle): {
  palmOut: THREE.Vector3;
  curlAxis: THREE.Vector3;
  thumbCurlAxis: THREE.Vector3;
} {
  const b = bundle.rig.bones;
  const pIndex = new THREE.Vector3();
  const pPinky = new THREE.Vector3();
  const pMidBase = new THREE.Vector3();
  const pMidTip = new THREE.Vector3();
  const pThumbBase = new THREE.Vector3();
  const pThumbTip = new THREE.Vector3();

  if (b.index_01_l && b.pinky_01_l && b.middle_01_l && b.middle_03_l) {
    b.index_01_l.updateWorldMatrix(true, false);
    b.pinky_01_l.updateWorldMatrix(true, false);
    b.middle_01_l.updateWorldMatrix(true, false);
    b.middle_03_l.updateWorldMatrix(true, false);
    b.index_01_l.getWorldPosition(pIndex);
    b.pinky_01_l.getWorldPosition(pPinky);
    b.middle_01_l.getWorldPosition(pMidBase);
    b.middle_03_l.getWorldPosition(pMidTip);

    const fingerDir = pMidTip.sub(pMidBase).normalize();
    const acrossKnuckles = pIndex.sub(pPinky).normalize();
    const palmOut = new THREE.Vector3().crossVectors(fingerDir, acrossKnuckles);
    if (palmOut.lengthSq() < 1e-6) palmOut.copy(WORLD_Z);
    else palmOut.normalize();

    const curlAxis = new THREE.Vector3().crossVectors(fingerDir, palmOut);
    if (curlAxis.lengthSq() < 1e-6) curlAxis.set(-1, 0, 0);
    else curlAxis.normalize();

    let thumbCurlAxis = palmOut.clone().multiplyScalar(0.6).addScaledVector(curlAxis, 0.8).normalize();
    if (b.thumb_01_l && b.thumb_03_l) {
      b.thumb_01_l.getWorldPosition(pThumbBase);
      b.thumb_03_l.getWorldPosition(pThumbTip);
      const thumbDir = pThumbTip.sub(pThumbBase).normalize();
      const oppositionTarget = palmOut
        .clone()
        .multiplyScalar(0.75)
        .addScaledVector(acrossKnuckles, -0.65)
        .normalize();
      const crossThumb = new THREE.Vector3().crossVectors(thumbDir, oppositionTarget);
      if (crossThumb.lengthSq() > 1e-6) {
        thumbCurlAxis = crossThumb.normalize();
      }
    }

    return { palmOut, curlAxis, thumbCurlAxis };
  }

  return {
    palmOut: WORLD_Z.clone(),
    curlAxis: new THREE.Vector3(-1, 0, 0),
    thumbCurlAxis: new THREE.Vector3(-0.6, 0, 0.8).normalize(),
  };
}

function curlLeftFingersWorld(bundle: ZAnatomy52Bundle, gripRatio: number): void {
  const b = bundle.rig.bones;
  const r = THREE.MathUtils.clamp(gripRatio, 0, 1);
  if (r < 0.01) return;

  const { curlAxis, thumbCurlAxis } = getPalmVectors(bundle);

  const fingerChains: Array<[CanonicalBone52Name, CanonicalBone52Name, CanonicalBone52Name, number]> = [
    ['index_01_l', 'index_02_l', 'index_03_l', 0.94],
    ['middle_01_l', 'middle_02_l', 'middle_03_l', 1.0],
    ['ring_01_l', 'ring_02_l', 'ring_03_l', 1.04],
    ['pinky_01_l', 'pinky_02_l', 'pinky_03_l', 1.08],
  ];

  for (const [b1, b2, b3, scale] of fingerChains) {
    applyWorldAxisDelta(b[b1], curlAxis, 28 * r * scale);
    applyWorldAxisDelta(b[b2], curlAxis, 38 * r * scale);
    applyWorldAxisDelta(b[b3], curlAxis, 24 * r * scale);
  }

  applyWorldAxisDelta(b.thumb_01_l, thumbCurlAxis, 16 * r);
  applyWorldAxisDelta(b.thumb_02_l, thumbCurlAxis, 22 * r);
  applyWorldAxisDelta(b.thumb_03_l, thumbCurlAxis, 16 * r);
}

function abductArmsForAxialClarity(bundle: ZAnatomy52Bundle, deg: number, fwdZ = 0.08): void {
  const b = bundle.rig.bones;
  const rad = THREE.MathUtils.degToRad(deg);
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);

  alignBoneTowardWorldDir(b.clavicle_l, b.upperarm_l, new THREE.Vector3(0.98, 0.08, -0.1).normalize());
  alignBoneTowardWorldDir(b.clavicle_r, b.upperarm_r, new THREE.Vector3(-0.98, 0.08, -0.1).normalize());

  alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, new THREE.Vector3(sin, -cos, fwdZ).normalize());
  alignBoneTowardWorldDir(b.upperarm_r, b.lowerarm_r, new THREE.Vector3(-sin, -cos, fwdZ).normalize());

  alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, new THREE.Vector3(sin * 0.72, -cos, fwdZ + 0.14).normalize());
  alignBoneTowardWorldDir(b.lowerarm_r, b.hand_r, new THREE.Vector3(-sin * 0.72, -cos, fwdZ + 0.14).normalize());
}

/**
 * Deterministically poses all 52 bones on `z-anatomy-unified.glb` for the currently focused joint
 * (or classic standing Vitruvian equilibrium when `activeJointId === null`).
 */
export function applyWholeBodyJointPose(
  bundle: ZAnatomy52Bundle,
  activeJointId: WholeBodyJointId | null,
  dofMap: AllJointDofMap,
): void {
  const { rig, root } = bundle;
  reset52BonePose(rig);
  root.updateMatrixWorld(true);

  const b = rig.bones;

  if (!activeJointId) {
    // Balanced Vitruvian studio resting pose (subtle 10° shoulder release & gentle elbow softness)
    abductArmsForAxialClarity(bundle, 10, 0.04);
    curlLeftFingersWorld(bundle, 0.1);
    root.updateMatrixWorld(true);
    return;
  }

  const d = dofMap[activeJointId] ?? {};

  switch (activeJointId) {
    case 'cranium': {
      const nod = THREE.MathUtils.clamp(d.nodDeg ?? 0, -35, 40);
      const rot = THREE.MathUtils.clamp(d.rotDeg ?? 0, -50, 50);
      applyWorldAxisDelta(b.neck_01, WORLD_X, nod * 0.35);
      applyWorldAxisDelta(b.neck_01, WORLD_Y, rot * 0.42);
      applyWorldAxisDelta(b.Head, WORLD_X, nod * 0.65);
      applyWorldAxisDelta(b.Head, WORLD_Y, rot * 0.58);
      break;
    }

    case 'clavicle': {
      const elev = THREE.MathUtils.clamp(d.elevationDeg ?? 24, 0, 180);
      const planeDeg = THREE.MathUtils.clamp(d.planeDeg ?? 10, -35, 105);
      const kin = computeShoulderRhythmTelemetry(elev);

      const planeRad = THREE.MathUtils.degToRad(planeDeg);
      const clavAngleRad = THREE.MathUtils.degToRad(4 + kin.clavDeg);
      const clavDir = new THREE.Vector3(
        Math.cos(clavAngleRad) * Math.cos(planeRad * 0.35),
        Math.sin(clavAngleRad),
        Math.cos(clavAngleRad) * Math.sin(planeRad * 0.35) - 0.1,
      ).normalize();
      alignBoneTowardWorldDir(b.clavicle_l, b.upperarm_l, clavDir);

      const sweepRad = THREE.MathUtils.degToRad(10 + (elev / 180) * 162);
      const horiz = Math.sin(sweepRad);
      const humerusDir = new THREE.Vector3(
        horiz * Math.cos(planeRad),
        -Math.cos(sweepRad),
        horiz * Math.sin(planeRad) + 0.04,
      ).normalize();
      alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, humerusDir);

      const extRotFrac = Math.max(0, (elev - 55) / 125);
      applyLocalLongitudinalTwist(b.upperarm_l, b.lowerarm_l, THREE.MathUtils.degToRad(-28 * extRotFrac));

      const elbowDir = humerusDir
        .clone()
        .addScaledVector(new THREE.Vector3(0, 0.08, 0.16), 0.55)
        .normalize();
      alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, elbowDir);
      break;
    }

    case 'ribcage': {
      const twist = THREE.MathUtils.clamp(d.twistDeg ?? 0, -35, 35);
      const flex = THREE.MathUtils.clamp(d.flexDeg ?? 0, -25, 25);

      applyWorldAxisDelta(b.spine_02, WORLD_Y, twist * 0.48);
      applyWorldAxisDelta(b.spine_02, WORLD_X, flex * 0.52);
      applyWorldAxisDelta(b.spine_03, WORLD_Y, twist * 0.52);
      applyWorldAxisDelta(b.spine_03, WORLD_X, flex * 0.48);

      // Subtle cervical stabilization so gaze stays forward
      applyWorldAxisDelta(b.neck_01, WORLD_Y, -twist * 0.35);
      applyWorldAxisDelta(b.Head, WORLD_Y, -twist * 0.18);

      // Abduct both arms 28° outward so costal arch & serratus anterior remain completely clear
      abductArmsForAxialClarity(bundle, 28, 0.1);
      break;
    }

    case 'spine': {
      const flex = THREE.MathUtils.clamp(d.flexDeg ?? 0, -35, 30);
      const bend = THREE.MathUtils.clamp(d.sideBendDeg ?? 0, -25, 25);

      applyWorldAxisDelta(b.spine_01, WORLD_X, flex * 0.32);
      applyWorldAxisDelta(b.spine_01, WORLD_Z, -bend * 0.32);
      applyWorldAxisDelta(b.spine_02, WORLD_X, flex * 0.38);
      applyWorldAxisDelta(b.spine_02, WORLD_Z, -bend * 0.38);
      applyWorldAxisDelta(b.spine_03, WORLD_X, flex * 0.3);
      applyWorldAxisDelta(b.spine_03, WORLD_Z, -bend * 0.3);
      applyWorldAxisDelta(b.neck_01, WORLD_X, -flex * 0.18);

      // Sweep arms 32° forward-outward to clear the lumbar & erector spinae silhouette
      abductArmsForAxialClarity(bundle, 30, 0.38);
      break;
    }

    case 'humerus': {
      const flexExt = THREE.MathUtils.clamp(d.flexExtDeg ?? 22, -45, 165);
      const rotDeg = THREE.MathUtils.clamp(d.rotDeg ?? 0, -60, 75);

      const elevNorm = Math.max(0, flexExt);
      const clavLift = Math.max(0, (elevNorm - 35) / 130) * 26;
      const clavAngleRad = THREE.MathUtils.degToRad(4 + clavLift);
      alignBoneTowardWorldDir(
        b.clavicle_l,
        b.upperarm_l,
        new THREE.Vector3(Math.cos(clavAngleRad), Math.sin(clavAngleRad), 0.12).normalize(),
      );

      const rad = THREE.MathUtils.degToRad(flexExt);
      const humerusDir = new THREE.Vector3(0.24, -Math.cos(rad), Math.sin(rad)).normalize();
      alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, humerusDir);

      // Build orthonormal anterior plane around posed humerus, flex elbow 25° so humeral rotation swings forearm
      _flexProj.copy(WORLD_Z).addScaledVector(humerusDir, -WORLD_Z.dot(humerusDir));
      if (_flexProj.lengthSq() < 1e-6) _flexProj.set(0, 1, 0);
      else _flexProj.normalize();

      const elbowRad = THREE.MathUtils.degToRad(28);
      _flexTarget
        .copy(humerusDir)
        .multiplyScalar(Math.cos(elbowRad))
        .addScaledVector(_flexProj, Math.sin(elbowRad))
        .normalize();
      alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, _flexTarget);

      // Longitudinal internal/external humeral rotation also swings child forearm naturally!
      applyLocalLongitudinalTwist(b.upperarm_l, b.lowerarm_l, THREE.MathUtils.degToRad(rotDeg));
      break;
    }

    case 'radius-ulna': {
      const elbowDeg = THREE.MathUtils.clamp(d.elbowDeg ?? 36, 0, 145);
      const pronationDeg = THREE.MathUtils.clamp(d.pronationDeg ?? 18, 0, 90);

      // Occlusion-free Study Base Pose: upperarm angled outward & forward clear of thorax
      const upperTarget = new THREE.Vector3(0.44, -0.85, 0.28).normalize();
      alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, upperTarget);

      _flexProj.copy(WORLD_Z).addScaledVector(upperTarget, -WORLD_Z.dot(upperTarget));
      if (_flexProj.lengthSq() < 1e-6) _flexProj.copy(WORLD_Z);
      else _flexProj.normalize();

      const flexRad = THREE.MathUtils.degToRad(elbowDeg);
      _flexTarget
        .copy(upperTarget)
        .multiplyScalar(Math.cos(flexRad))
        .addScaledVector(_flexProj, Math.sin(flexRad))
        .normalize();
      alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, _flexTarget);

      const twistRad = THREE.MathUtils.degToRad(-36 + pronationDeg);
      applyLocalLongitudinalTwist(b.lowerarm_l, b.hand_l, twistRad);
      break;
    }

    case 'hands': {
      const wristFlex = THREE.MathUtils.clamp(d.wristFlexDeg ?? 0, -70, 70);
      const wristDev = THREE.MathUtils.clamp(d.wristDevDeg ?? 0, -20, 30);
      const gripPct = THREE.MathUtils.clamp(d.gripPct ?? 15, 0, 100);

      // Present left forearm & hand forward and slightly outward clear of thorax silhouette
      const upperTarget = new THREE.Vector3(0.42, -0.82, 0.39).normalize();
      alignBoneTowardWorldDir(b.upperarm_l, b.lowerarm_l, upperTarget);

      _flexProj.copy(WORLD_Z).addScaledVector(upperTarget, -WORLD_Z.dot(upperTarget));
      if (_flexProj.lengthSq() < 1e-6) _flexProj.copy(WORLD_Z);
      else _flexProj.normalize();

      const flexRad = THREE.MathUtils.degToRad(72);
      _flexTarget
        .copy(upperTarget)
        .multiplyScalar(Math.cos(flexRad))
        .addScaledVector(_flexProj, Math.sin(flexRad))
        .normalize();
      alignBoneTowardWorldDir(b.lowerarm_l, b.hand_l, _flexTarget);
      applyLocalLongitudinalTwist(b.lowerarm_l, b.hand_l, THREE.MathUtils.degToRad(18));

      // Apply wrist flexion & radial/ulnar deviation around posed hand palm axes
      const { palmOut, curlAxis } = getPalmVectors(bundle);
      applyWorldAxisDelta(b.hand_l, curlAxis, wristFlex);
      applyWorldAxisDelta(b.hand_l, palmOut, wristDev);

      // Curl all 15 left phalanges around the updated hand frame
      curlLeftFingersWorld(bundle, gripPct / 100);
      break;
    }

    case 'pelvis': {
      const tilt = THREE.MathUtils.clamp(d.tiltDeg ?? 0, -25, 25);
      const contra = THREE.MathUtils.clamp(d.contrappostoDeg ?? 0, -18, 18);

      applyWorldAxisDelta(b.pelvis, WORLD_X, tilt);
      applyWorldAxisDelta(b.pelvis, WORLD_Z, contra);

      // Classic contrapposto counter-curve through lumbar/thoracic spine
      applyWorldAxisDelta(b.spine_01, WORLD_X, -tilt * 0.45);
      applyWorldAxisDelta(b.spine_01, WORLD_Z, -contra * 0.5);
      applyWorldAxisDelta(b.spine_02, WORLD_X, -tilt * 0.35);
      applyWorldAxisDelta(b.spine_02, WORLD_Z, -contra * 0.35);

      // Counter-stabilize thighs so lower legs stay planted toward floor while pelvis rocks
      applyWorldAxisDelta(b.thigh_l, WORLD_X, -tilt * 0.72);
      applyWorldAxisDelta(b.thigh_l, WORLD_Z, -contra * 0.75);
      applyWorldAxisDelta(b.thigh_r, WORLD_X, -tilt * 0.72);
      applyWorldAxisDelta(b.thigh_r, WORLD_Z, -contra * 0.75);

      // Abduct both arms 35° clear of iliac crests
      abductArmsForAxialClarity(bundle, 35, 0.08);
      break;
    }

    case 'femur': {
      const hipFlex = THREE.MathUtils.clamp(d.hipFlexDeg ?? 18, -25, 115);
      const hipAbd = THREE.MathUtils.clamp(d.hipAbdDeg ?? 8, -15, 45);

      abductArmsForAxialClarity(bundle, 30, 0.08);

      const flexRad = THREE.MathUtils.degToRad(hipFlex);
      const abdRad = THREE.MathUtils.degToRad(hipAbd + 5);
      const thighDir = new THREE.Vector3(
        Math.sin(abdRad),
        -Math.cos(flexRad) * Math.cos(abdRad),
        Math.sin(flexRad) * Math.cos(abdRad),
      ).normalize();
      alignBoneTowardWorldDir(b.thigh_l, b.calf_l, thighDir);

      // Smoothly couple knee flexion (20°..45°) so raised femur stays natural & floor-clear
      const coupledKnee = hipFlex >= 0 ? THREE.MathUtils.clamp(18 + hipFlex * 0.25, 18, 45) : 22;
      _flexProj.copy(WORLD_Z).negate().addScaledVector(thighDir, WORLD_Z.dot(thighDir));
      if (_flexProj.lengthSq() < 1e-6) _flexProj.set(0, -1, 0);
      else _flexProj.normalize();

      const kRad = THREE.MathUtils.degToRad(coupledKnee);
      _flexTarget
        .copy(thighDir)
        .multiplyScalar(Math.cos(kRad))
        .addScaledVector(_flexProj, Math.sin(kRad))
        .normalize();
      alignBoneTowardWorldDir(b.calf_l, b.foot_l, _flexTarget);
      break;
    }

    case 'patella': {
      const kneeFlex = THREE.MathUtils.clamp(d.kneeFlexDeg ?? 32, 0, 135);
      const tibialRot = THREE.MathUtils.clamp(d.tibialRotDeg ?? 0, -15, 20);

      abductArmsForAxialClarity(bundle, 18, 0.06);

      // Study Base Pose: flex thigh forward 28° so knee hinge swings freely above ground
      const thighDir = new THREE.Vector3(0.08, -Math.cos(THREE.MathUtils.degToRad(28)), Math.sin(THREE.MathUtils.degToRad(28))).normalize();
      alignBoneTowardWorldDir(b.thigh_l, b.calf_l, thighDir);

      // Knee bends posteriorly (-Z relative to thigh axis)
      _flexProj.copy(WORLD_Z).negate().addScaledVector(thighDir, WORLD_Z.dot(thighDir));
      if (_flexProj.lengthSq() < 1e-6) _flexProj.set(0, -1, 0);
      else _flexProj.normalize();

      const kRad = THREE.MathUtils.degToRad(kneeFlex);
      _flexTarget
        .copy(thighDir)
        .multiplyScalar(Math.cos(kRad))
        .addScaledVector(_flexProj, Math.sin(kRad))
        .normalize();
      alignBoneTowardWorldDir(b.calf_l, b.foot_l, _flexTarget);
      applyLocalLongitudinalTwist(b.calf_l, b.foot_l, THREE.MathUtils.degToRad(tibialRot));
      break;
    }

    case 'tibia-fibula': {
      const ankleFlex = THREE.MathUtils.clamp(d.ankleFlexDeg ?? 0, -45, 25);
      const ankleInv = THREE.MathUtils.clamp(d.ankleInvDeg ?? 0, -20, 20);

      abductArmsForAxialClarity(bundle, 18, 0.06);

      // Elevated study stance (+34° hip flex, +36° knee flex) lifting shin & ankle cleanly clear of floor
      const thighDir = new THREE.Vector3(0.06, -Math.cos(THREE.MathUtils.degToRad(34)), Math.sin(THREE.MathUtils.degToRad(34))).normalize();
      alignBoneTowardWorldDir(b.thigh_l, b.calf_l, thighDir);

      _flexProj.copy(WORLD_Z).negate().addScaledVector(thighDir, WORLD_Z.dot(thighDir));
      _flexProj.normalize();
      const kRad = THREE.MathUtils.degToRad(36);
      _flexTarget.copy(thighDir).multiplyScalar(Math.cos(kRad)).addScaledVector(_flexProj, Math.sin(kRad)).normalize();
      alignBoneTowardWorldDir(b.calf_l, b.foot_l, _flexTarget);

      // Point foot forward + apply dorsiflexion (+Y) / plantarflexion (-Y) + inversion twist
      const fRad = THREE.MathUtils.degToRad(-12 + ankleFlex);
      const footDir = new THREE.Vector3(0.04, Math.sin(fRad), Math.cos(fRad)).normalize();
      alignBoneTowardWorldDir(b.foot_l, b.ball_l, footDir);
      applyLocalLongitudinalTwist(b.foot_l, b.ball_l, THREE.MathUtils.degToRad(-ankleInv));
      break;
    }

    case 'feet': {
      const toeBreak = THREE.MathUtils.clamp(d.toeBreakDeg ?? 18, -30, 55);
      const archFlex = THREE.MathUtils.clamp(d.archFlexDeg ?? 0, -35, 20);

      abductArmsForAxialClarity(bundle, 16, 0.06);

      // Elevated push-off study stance so heel, arch & toes float cleanly in full view
      const thighDir = new THREE.Vector3(0.06, -Math.cos(THREE.MathUtils.degToRad(26)), Math.sin(THREE.MathUtils.degToRad(26))).normalize();
      alignBoneTowardWorldDir(b.thigh_l, b.calf_l, thighDir);

      _flexProj.copy(WORLD_Z).negate().addScaledVector(thighDir, WORLD_Z.dot(thighDir));
      _flexProj.normalize();
      const kRad = THREE.MathUtils.degToRad(34);
      _flexTarget.copy(thighDir).multiplyScalar(Math.cos(kRad)).addScaledVector(_flexProj, Math.sin(kRad)).normalize();
      alignBoneTowardWorldDir(b.calf_l, b.foot_l, _flexTarget);

      const footRad = THREE.MathUtils.degToRad(-16 + archFlex);
      const footDir = new THREE.Vector3(0.04, Math.sin(footRad), Math.cos(footRad)).normalize();
      alignBoneTowardWorldDir(b.foot_l, b.ball_l, footDir);

      // Hinge MTP toes up (+55° push-off) or curled down (-30°) around medial-lateral axis (WORLD_X)
      applyWorldAxisDelta(b.ball_l, WORLD_X, -toeBreak * 0.72);
      break;
    }
  }

  root.updateMatrixWorld(true);
}

/**
 * Returns the live posed world-space focus point for a joint (weighted between primary & secondary bones).
 */
export function getJointFocusWorldPoint(
  bundle: ZAnatomy52Bundle,
  jointId: WholeBodyJointId,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const spec = WHOLE_BODY_JOINT_ATLAS[jointId];
  const bones = bundle.rig.bones;
  const primary = bones[spec.focusBonePrimary as CanonicalBone52Name];
  const secondary = spec.focusBoneSecondary
    ? bones[spec.focusBoneSecondary as CanonicalBone52Name]
    : undefined;

  bundle.root.updateMatrixWorld(true);

  if (primary && secondary) {
    primary.getWorldPosition(_pA);
    secondary.getWorldPosition(_pB);
    out.addVectors(_pA, _pB).multiplyScalar(0.5);
  } else if (primary) {
    primary.getWorldPosition(out);
  } else {
    out.set(0, 1.0, 0);
  }

  if (spec.focusYOffset) {
    out.y += spec.focusYOffset;
  }
  return out;
}

function projectWorld(
  worldPos: THREE.Vector3,
  camera: THREE.Camera,
  width: number,
  height: number,
): ProjectedPoint {
  _vProj.copy(worldPos).project(camera);
  return {
    x: Number((((_vProj.x + 1) * 0.5) * width).toFixed(1)),
    y: Number((((1 - _vProj.y) * 0.5) * height).toFixed(1)),
    z: Number(_vProj.z.toFixed(3)),
  };
}

function bonePos(
  bundle: ZAnatomy52Bundle,
  name: CanonicalBone52Name,
  fallbackX: number,
  fallbackY: number,
  fallbackZ: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const bone = bundle.rig.bones[name];
  if (bone) {
    bone.getWorldPosition(out);
    return out;
  }
  return out.set(fallbackX, fallbackY, fallbackZ);
}

/**
 * Projects live 3D bone landmarks into viewport CSS coordinates for synchronized
 * Vitruvian lines, 8-Head subdivisions, 12 clickable joint pins, and Loomis/Bridgman/Vilppu overlays.
 */
export function projectLive3DOverlayLandmarks(
  bundle: ZAnatomy52Bundle,
  camera: THREE.Camera,
  width: number,
  height: number,
  cameraTarget: THREE.Vector3,
): ProjectedStageOverlay {
  bundle.root.updateMatrixWorld(true);
  camera.updateMatrixWorld();

  const pHead = bonePos(bundle, 'Head', 0, 1.84, 0.02, _pA);
  const pNeck = bonePos(bundle, 'neck_01', 0, 1.69, 0, _pB);
  const pSpine3 = bonePos(bundle, 'spine_03', 0, 1.54, 0, _pC);
  const pPelvis = bonePos(bundle, 'pelvis', 0, 1.01, 0, _pD);

  const proj = (x: number, y: number, z: number) => {
    _vTmp1.set(x, y, z);
    return projectWorld(_vTmp1, camera, width, height);
  };
  const projVec = (v: THREE.Vector3) => projectWorld(v, camera, width, height);

  const headTop = new THREE.Vector3(pHead.x, Math.min(2.02, pHead.y + 0.14), pHead.z);
  const chinVec = new THREE.Vector3(pHead.x, pHead.y - 0.10, pHead.z + 0.06);

  const pClavL = bonePos(bundle, 'clavicle_l', 0.05, 1.62, 0.03, new THREE.Vector3());
  const pClavR = bonePos(bundle, 'clavicle_r', -0.05, 1.62, 0.03, new THREE.Vector3());
  const pShL = bonePos(bundle, 'upperarm_l', 0.21, 1.58, 0, new THREE.Vector3());
  const pShR = bonePos(bundle, 'upperarm_r', -0.21, 1.58, 0, new THREE.Vector3());
  const pElbL = bonePos(bundle, 'lowerarm_l', 0.27, 1.26, 0, new THREE.Vector3());
  const pElbR = bonePos(bundle, 'lowerarm_r', -0.27, 1.26, 0, new THREE.Vector3());
  const pWrL = bonePos(bundle, 'hand_l', 0.30, 0.99, 0.02, new THREE.Vector3());
  const pWrR = bonePos(bundle, 'hand_r', -0.30, 0.99, 0.02, new THREE.Vector3());
  const pTipL = bonePos(bundle, 'middle_03_l', 0.32, 0.84, 0.02, new THREE.Vector3());
  const pTipR = bonePos(bundle, 'middle_03_r', -0.32, 0.84, 0.02, new THREE.Vector3());

  const pHipL = bonePos(bundle, 'thigh_l', 0.11, 0.96, 0, new THREE.Vector3());
  const pHipR = bonePos(bundle, 'thigh_r', -0.11, 0.96, 0, new THREE.Vector3());
  const pKneeL = bonePos(bundle, 'calf_l', 0.11, 0.52, 0.02, new THREE.Vector3());
  const pKneeR = bonePos(bundle, 'calf_r', -0.11, 0.52, 0.02, new THREE.Vector3());
  const pAnkL = bonePos(bundle, 'foot_l', 0.10, 0.08, 0, new THREE.Vector3());
  const pAnkR = bonePos(bundle, 'foot_r', -0.10, 0.08, 0, new THREE.Vector3());
  const pFootL = bonePos(bundle, 'ball_l', 0.11, 0.02, 0.12, new THREE.Vector3());
  const pFootR = bonePos(bundle, 'ball_r', -0.11, 0.02, 0.12, new THREE.Vector3());

  const pSpine2 = bonePos(bundle, 'spine_02', 0, 1.38, 0, new THREE.Vector3());
  const pSpine1 = bonePos(bundle, 'spine_01', 0, 1.21, 0, new THREE.Vector3());

  const crown = projVec(headTop);
  const headCenter = proj(pHead.x, pHead.y + 0.02, pHead.z);
  const chin = projVec(chinVec);
  const neck = projVec(pNeck);
  const sternalNotch = proj(0, (pClavL.y + pClavR.y) * 0.5, Math.max(pClavL.z, pClavR.z) + 0.03);
  const chestCenter = proj(pSpine2.x, (pSpine3.y + pSpine2.y) * 0.5, pSpine2.z + 0.03);
  const xiphoid = proj(pSpine2.x, pSpine2.y - 0.04, pSpine2.z + 0.08);
  const waist = projVec(pSpine1);
  const pelvisCenter = projVec(pPelvis);
  const pubis = proj(pPelvis.x, pPelvis.y - 0.05, pPelvis.z + 0.08);

  const clavLMid = projVec(_vTmp2.addVectors(pClavL, pShL).multiplyScalar(0.5));
  const clavRMid = projVec(_vTmp2.addVectors(pClavR, pShR).multiplyScalar(0.5));
  const shoulderL = projVec(pShL);
  const shoulderR = projVec(pShR);
  const elbowL = projVec(pElbL);
  const elbowR = projVec(pElbR);
  const wristL = projVec(pWrL);
  const wristR = projVec(pWrR);
  const handTipL = projVec(pTipL);
  const handTipR = projVec(pTipR);
  const hipL = projVec(pHipL);
  const hipR = projVec(pHipR);
  const kneeL = projVec(pKneeL);
  const kneeR = projVec(pKneeR);
  const ankleL = projVec(pAnkL);
  const ankleR = projVec(pAnkR);
  const footTipL = projVec(pFootL);
  const footTipR = projVec(pFootR);
  const scapulaL = proj(pShL.x * 0.58, pShL.y - 0.08, pShL.z - 0.09);
  const scapulaR = proj(pShR.x * 0.58, pShR.y - 0.08, pShR.z - 0.09);

  // Classic grounded floor horizon & crown horizon (y = 0..2.00m) for Vitruvian square & 8-Head ruler
  const vitCrown = proj(0, 2.0, 0);
  const vitSoles = proj(0, 0.0, 0);
  const vitUmbilicus = proj(0, 1.21, 0);
  const headH = Math.max(24, Math.abs(vitSoles.y - vitCrown.y) / 8);

  const offset = _vTmp3.subVectors(camera.position, cameraTarget);
  const horizDist = Math.hypot(offset.x, offset.z);
  const yawDeg = THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z));
  const pitchDeg = THREE.MathUtils.radToDeg(Math.atan2(offset.y, Math.max(1e-4, horizDist)));
  const absYaw = Math.abs(yawDeg);
  const orientation: SilhouetteOrientation =
    absYaw > 125 ? 'back' : absYaw > 55 ? 'side' : 'front';

  const allPts = [
    crown,
    headCenter,
    shoulderL,
    shoulderR,
    handTipL,
    handTipR,
    footTipL,
    footTipR,
    ankleL,
    ankleR,
  ];
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  for (const pt of allPts) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const skinBounds = {
    minX: Number(minX.toFixed(1)),
    maxX: Number(maxX.toFixed(1)),
    minY: Number(minY.toFixed(1)),
    maxY: Number(maxY.toFixed(1)),
  };

  const landmarks: ProjectedRigLandmarks = {
    orientation,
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
    clavicleL: clavLMid,
    clavicleR: clavRMid,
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
    skeletonBounds: skinBounds,
    skinSlices: {
      headHalfW: Number((headH * 0.36).toFixed(1)),
      neckHalfW: Number((headH * 0.20).toFixed(1)),
      shoulderHalfW: Number((headH * 0.92).toFixed(1)),
      chestHalfW: Number((headH * 0.62).toFixed(1)),
      waistHalfW: Number((headH * 0.46).toFixed(1)),
      pelvisHalfW: Number((headH * 0.56).toFixed(1)),
      upperArmHalfW: Number((headH * 0.18).toFixed(1)),
      forearmHalfW: Number((headH * 0.14).toFixed(1)),
      thighHalfW: Number((headH * 0.27).toFixed(1)),
      kneeHalfW: Number((headH * 0.19).toFixed(1)),
      calfHalfW: Number((headH * 0.20).toFixed(1)),
      ankleHalfW: Number((headH * 0.11).toFixed(1)),
    },
  };

  const humMid = projVec(_vTmp2.addVectors(pShL, pElbL).multiplyScalar(0.5));
  const radMid = projVec(_vTmp2.addVectors(pElbL, pWrL).multiplyScalar(0.5));
  const handMid = projVec(_vTmp2.addVectors(pWrL, pTipL).multiplyScalar(0.5));
  const femurMid = projVec(_vTmp2.addVectors(pHipL, pKneeL).multiplyScalar(0.5));
  const tibiaMid = projVec(_vTmp2.addVectors(pKneeL, pAnkL).multiplyScalar(0.5));
  const footMid = projVec(_vTmp2.addVectors(pAnkL, pFootL).multiplyScalar(0.5));

  const pins: ProjectedJointPin[] = [
    { id: 'pin-cranium', boneId: 'cranium', x: headCenter.x, y: headCenter.y, label: 'Cranium' },
    { id: 'pin-clavicle', boneId: 'clavicle', x: clavLMid.x, y: clavLMid.y, label: 'Clavicle' },
    { id: 'pin-ribcage', boneId: 'ribcage', x: chestCenter.x, y: chestCenter.y, label: 'Ribcage' },
    { id: 'pin-spine', boneId: 'spine', x: waist.x, y: waist.y, label: 'Spine' },
    { id: 'pin-humerus', boneId: 'humerus', x: humMid.x, y: humMid.y, label: 'Humerus' },
    { id: 'pin-radius-ulna', boneId: 'radius-ulna', x: radMid.x, y: radMid.y, label: 'Radius & Ulna' },
    { id: 'pin-hands', boneId: 'hands', x: handMid.x, y: handMid.y, label: 'Hand' },
    { id: 'pin-pelvis', boneId: 'pelvis', x: pelvisCenter.x, y: pelvisCenter.y, label: 'Pelvis' },
    { id: 'pin-femur', boneId: 'femur', x: femurMid.x, y: femurMid.y, label: 'Femur' },
    { id: 'pin-patella', boneId: 'patella', x: kneeL.x, y: kneeL.y, label: 'Patella' },
    { id: 'pin-tibia-fibula', boneId: 'tibia-fibula', x: tibiaMid.x, y: tibiaMid.y, label: 'Tibia & Fibula' },
    { id: 'pin-feet', boneId: 'feet', x: footMid.x, y: footMid.y, label: 'Foot & Ankle' },
  ];

  const totalPxH = Math.max(80, vitSoles.y - vitCrown.y);

  return {
    width,
    height,
    landmarks,
    pins,
    crownY: vitCrown.y,
    solesY: vitSoles.y,
    centerX: vitUmbilicus.x,
    umbilicusY: vitUmbilicus.y,
    vitruvianRadius: Number((totalPxH * 0.605).toFixed(1)),
    yawDeg: Number(yawDeg.toFixed(1)),
    pitchDeg: Number(pitchDeg.toFixed(1)),
  };
}
