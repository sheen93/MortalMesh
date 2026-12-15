import { ATELIER_PAPER_PALETTES } from '@/lib/atelier/atelierPaperShaders';
import type {
  AtelierDraftsmanFrame,
  AtelierExaggerationStyle,
  AtelierFocusLandmark,
  AtelierPaperThemeId,
  AtelierProjectedPoint,
  AtelierSkeletonProjection,
  AtelierStageNumber,
  HairlineOccludedSolid,
  HumanDraftsmanStroke,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  PoseBridge,
  PoseMeshEnvelope,
  Vec3Tuple,
} from '@/types/poseIO';

type Vec3 = [number, number, number];
type Pt2 = { x: number; y: number };
type PigmentRole = HumanDraftsmanStroke['pigment'];

const ATELIER_ENVELOPE_SEGMENTS: ReadonlyArray<{
  id: string;
  startBone: string;
  endBone: string;
  uMin?: number;
  uMax?: number;
  maxWorldRadius?: number;
}> = [
  { id: 'cranium', startBone: 'neck_01', endBone: 'Head', uMin: 0.35, uMax: 1.85, maxWorldRadius: 0.16 },
  { id: 'thorax', startBone: 'pelvis', endBone: 'spine_03', uMin: 0.55, uMax: 1.05, maxWorldRadius: 0.25 },
  { id: 'waist', startBone: 'pelvis', endBone: 'spine_03', uMin: 0.22, uMax: 0.52, maxWorldRadius: 0.21 },
  { id: 'pelvis', startBone: 'pelvis', endBone: 'spine_01', uMin: -0.45, uMax: 0.35, maxWorldRadius: 0.25 },
  { id: 'upperArmL', startBone: 'upperarm_l', endBone: 'lowerarm_l', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.1 },
  { id: 'upperArmR', startBone: 'upperarm_r', endBone: 'lowerarm_r', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.1 },
  { id: 'forearmL', startBone: 'lowerarm_l', endBone: 'hand_l', uMin: 0.12, uMax: 0.88, maxWorldRadius: 0.085 },
  { id: 'forearmR', startBone: 'lowerarm_r', endBone: 'hand_r', uMin: 0.12, uMax: 0.88, maxWorldRadius: 0.085 },
  { id: 'thighL', startBone: 'thigh_l', endBone: 'calf_l', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.14 },
  { id: 'thighR', startBone: 'thigh_r', endBone: 'calf_r', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.14 },
  { id: 'calfL', startBone: 'calf_l', endBone: 'foot_l', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.1 },
  { id: 'calfR', startBone: 'calf_r', endBone: 'foot_r', uMin: 0.14, uMax: 0.86, maxWorldRadius: 0.1 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function interpolateProgress(
  value: number,
  inputRange: readonly [number, number],
  outputRange: readonly [number, number]
): number {
  const [inMin, inMax] = inputRange;
  const [outMin, outMax] = outputRange;
  if (Math.abs(inMax - inMin) < 1e-6) {
    return value >= inMax ? outMax : outMin;
  }
  const t = clamp((value - inMin) / (inMax - inMin), 0, 1);
  return outMin + (outMax - outMin) * t;
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function norm3(v: Vec3, fallback: Vec3 = [0, 1, 0]): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (!Number.isFinite(len) || len < 1e-6) return fallback;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function buildBoxWorldVertices(
  center: Vec3,
  rightAxis: Vec3,
  upAxis: Vec3,
  fwdAxis: Vec3,
  halfWBottom: number,
  halfWTop: number,
  halfH: number,
  halfDBottom: number,
  halfDTop: number,
  chopBottomFront = 0
): Vec3[] {
  const offset = (rx: number, uy: number, fz: number): Vec3 =>
    add3(
      center,
      add3(
        scale3(rightAxis, rx),
        add3(scale3(upAxis, uy), scale3(fwdAxis, fz))
      )
    );
  const fBot = halfDBottom * (1 - chopBottomFront);
  return [
    offset(-halfWBottom, -halfH, fBot),
    offset(halfWBottom, -halfH, fBot),
    offset(halfWTop, halfH, halfDTop),
    offset(-halfWTop, halfH, halfDTop),
    offset(-halfWBottom, -halfH, -halfDBottom),
    offset(halfWBottom, -halfH, -halfDBottom),
    offset(halfWTop, halfH, -halfDTop),
    offset(-halfWTop, halfH, -halfDTop),
  ];
}

export interface AtelierExtendedProjection {
  skeleton: AtelierSkeletonProjection;
  flipHorizontal: boolean;
  worldBoxes: {
    headBox: { center: Vec3; verts: Vec3[] };
    ribBox: { center: Vec3; verts: Vec3[] };
    pelvisBox: { center: Vec3; verts: Vec3[] };
    palmBoxR: { center: Vec3; verts: Vec3[] };
    footWedgeL: { center: Vec3; verts: Vec3[] };
    footWedgeR: { center: Vec3; verts: Vec3[] };
  };
  solidVertices: {
    headBox: AtelierProjectedPoint[];
    ribBox: AtelierProjectedPoint[];
    pelvisBox: AtelierProjectedPoint[];
    palmBoxR: AtelierProjectedPoint[];
    footWedgeL: AtelierProjectedPoint[];
    footWedgeR: AtelierProjectedPoint[];
  };
}

export function projectAtelierSkeleton(params: {
  poseBridge: PoseBridge;
  viewportWidth: number;
  viewportHeight: number;
  flipHorizontal?: boolean;
}): AtelierExtendedProjection | null {
  const { poseBridge, viewportWidth, viewportHeight, flipHorizontal = false } =
    params;
  if (viewportWidth < 32 || viewportHeight < 32) return null;

  const getB = (name: string): Vec3 | null =>
    poseBridge.getBoneWorldPosition(name);

  const headW = getB('Head');
  const neckW = getB('neck_01');
  const spine3 = getB('spine_03');
  const spine2 = getB('spine_02');
  const spine1 = getB('spine_01');
  const pelvisW = getB('pelvis');
  const clavL = getB('clavicle_l');
  const clavR = getB('clavicle_r');
  const shL = getB('upperarm_l');
  const shR = getB('upperarm_r');
  const elL = getB('lowerarm_l');
  const elR = getB('lowerarm_r');
  const wrL = getB('hand_l');
  const wrR = getB('hand_r');
  const thighL = getB('thigh_l');
  const thighR = getB('thigh_r');
  const kneeL = getB('calf_l');
  const kneeR = getB('calf_r');
  const ankleL = getB('foot_l');
  const ankleR = getB('foot_r');
  const ballL = getB('ball_l');
  const ballR = getB('ball_r');

  if (
    !headW ||
    !neckW ||
    !spine3 ||
    !pelvisW ||
    !shL ||
    !shR ||
    !elL ||
    !elR ||
    !wrL ||
    !wrR ||
    !thighL ||
    !thighR ||
    !kneeL ||
    !kneeR ||
    !ankleL ||
    !ankleR
  ) {
    return null;
  }

  const envelope: PoseMeshEnvelope | null =
    poseBridge.sampleMeshEnvelope?.(ATELIER_ENVELOPE_SEGMENTS, flipHorizontal) ??
    null;

  const spineMid = spine2 ?? lerp3(spine3, pelvisW, 0.48);
  const waistW = spine1 ?? lerp3(spine3, pelvisW, 0.72);
  const clavLW = clavL ?? lerp3(neckW, shL, 0.35);
  const clavRW = clavR ?? lerp3(neckW, shR, 0.35);
  const ballLW = ballL ?? add3(ankleL, [0, -0.04, 0.1]);
  const ballRW = ballR ?? add3(ankleR, [0, -0.04, 0.1]);
  const tipL = getB('middle_03_l') ?? lerp3(elL, wrL, 1.32);
  const tipR = getB('middle_03_r') ?? lerp3(elR, wrR, 1.32);

  const upBody = norm3(sub3(spine3, pelvisW), [0, 1, 0]);
  const headUp = norm3(sub3(headW, neckW), upBody);
  const shoulderLR = norm3(sub3(shL, shR), [1, 0, 0]);
  const pelvisLR = norm3(sub3(thighL, thighR), shoulderLR);

  let torsoFwd = norm3(cross3(shoulderLR, upBody), [0, 0, 1]);
  const approxFootFwd = norm3(
    add3(sub3(ballLW, ankleL), sub3(ballRW, ankleR)),
    [0, 0, 1]
  );
  if (dot3(torsoFwd, approxFootFwd) < -0.15) {
    torsoFwd = scale3(torsoFwd, -1);
  }
  const headFwd = norm3(
    sub3(torsoFwd, scale3(headUp, dot3(torsoFwd, headUp))),
    torsoFwd
  );
  const headRight = norm3(cross3(headUp, headFwd), shoulderLR);

  const pelvisUp = norm3(sub3(waistW, pelvisW), upBody);
  const pelvisFwd = norm3(
    sub3(torsoFwd, scale3(pelvisUp, dot3(torsoFwd, pelvisUp))),
    torsoFwd
  );

  const crownOffset =
    envelope &&
    Number.isFinite(envelope.crownWorldPos[1]) &&
    envelope.crownWorldPos[1] - headW[1] >= 0.05 &&
    envelope.crownWorldPos[1] - headW[1] <= 0.28
      ? envelope.crownWorldPos[1] - headW[1] + 0.01
      : 0.175;
  const crownW = add3(headW, scale3(headUp, crownOffset));
  const browW = add3(headW, add3(scale3(headUp, 0.03), scale3(headFwd, 0.095)));
  const chinW = add3(
    lerp3(neckW, headW, 0.3),
    scale3(headFwd, 0.092)
  );
  const c7W = add3(lerp3(spine3, neckW, 0.55), scale3(torsoFwd, -0.06));
  const sternalNotchW = add3(
    lerp3(spine3, neckW, 0.42),
    scale3(torsoFwd, 0.09)
  );
  const ribCenterW = lerp3(spine3, spineMid, 0.42);
  const costalArchW = add3(spineMid, scale3(torsoFwd, 0.105));
  const asisLW = add3(
    pelvisW,
    add3(
      scale3(pelvisLR, 0.128),
      add3(scale3(pelvisUp, 0.045), scale3(pelvisFwd, 0.092))
    )
  );
  const asisRW = add3(
    pelvisW,
    add3(
      scale3(pelvisLR, -0.128),
      add3(scale3(pelvisUp, 0.045), scale3(pelvisFwd, 0.092))
    )
  );

  const footFwdL = norm3(sub3(ballLW, ankleL), torsoFwd);
  const footFwdR = norm3(sub3(ballRW, ankleR), torsoFwd);
  const soleY =
    envelope && Number.isFinite(envelope.soleWorldPos[1])
      ? envelope.soleWorldPos[1]
      : Math.min(ankleL[1], ankleR[1], ballLW[1], ballRW[1]) - 0.025;
  const clampFootY = (v: Vec3): Vec3 => [v[0], Math.max(v[1], soleY), v[2]];

  const heelLW = clampFootY(
    add3(ankleL, add3(scale3(footFwdL, -0.05), [0, -0.028, 0]))
  );
  const heelRW = clampFootY(
    add3(ankleR, add3(scale3(footFwdR, -0.05), [0, -0.028, 0]))
  );
  const toeLW = clampFootY(add3(ballLW, scale3(footFwdL, 0.048)));
  const toeRW = clampFootY(add3(ballRW, scale3(footFwdR, 0.048)));

  const cranSec = envelope?.sections.cranium;
  const thoraxSec = envelope?.sections.thorax;
  const pelvisSec = envelope?.sections.pelvis;

  const headHalfWTop = clamp(
    (cranSec?.worldHalfWidth ?? 0.078) * 1.06,
    0.072,
    0.115
  );
  const headHalfWBot = headHalfWTop * 0.84;
  const headHalfD = clamp(
    Math.max(headHalfWTop * 1.12, (cranSec?.worldHalfDepth ?? 0.092) * 1.06),
    0.085,
    0.135
  );
  const headHalfH = clamp(dist3(chinW, crownW) * 0.49, 0.098, 0.135);
  const headCenter = lerp3(chinW, crownW, 0.5);
  const headBoxW = buildBoxWorldVertices(
    headCenter,
    headRight,
    headUp,
    headFwd,
    headHalfWBot,
    headHalfWTop,
    headHalfH,
    headHalfD * 0.9,
    headHalfD
  );

  const ribHalfWTop = clamp(
    (thoraxSec?.worldHalfWidth ?? 0.155) * 1.05,
    0.138,
    0.22
  );
  const ribHalfWBot = ribHalfWTop * 0.78;
  const ribHalfDTop = clamp(
    Math.max(0.105, (thoraxSec?.worldHalfDepth ?? 0.115) * 1.06),
    0.102,
    0.165
  );
  const ribHalfDBot = ribHalfDTop * 0.88;
  const ribCenterBox = add3(lerp3(ribCenterW, spine3, 0.24), scale3(torsoFwd, 0.01));
  const ribHalfH = clamp(dist3(spine3, spineMid) * 0.54, 0.105, 0.145);
  const ribBoxW = buildBoxWorldVertices(
    ribCenterBox,
    shoulderLR,
    upBody,
    torsoFwd,
    ribHalfWBot,
    ribHalfWTop,
    ribHalfH,
    ribHalfDBot,
    ribHalfDTop,
    0.08
  );

  const pelvisHalfWTop = clamp(
    (pelvisSec?.worldHalfWidth ?? 0.148) * 1.05,
    0.128,
    0.21
  );
  const pelvisHalfWBot = pelvisHalfWTop * 0.84;
  const pelvisHalfDTop = clamp(
    Math.max(0.096, (pelvisSec?.worldHalfDepth ?? 0.105) * 1.05),
    0.092,
    0.15
  );
  const pelvisHalfDBot = pelvisHalfDTop * 0.86;
  const pelvisCenterBox = add3(
    lerp3(pelvisW, waistW, 0.16),
    scale3(pelvisFwd, 0.012)
  );
  const pelvisHalfH = clamp(dist3(pelvisW, waistW) * 0.4, 0.066, 0.088);
  const pelvisBoxW = buildBoxWorldVertices(
    pelvisCenterBox,
    pelvisLR,
    pelvisUp,
    pelvisFwd,
    pelvisHalfWBot,
    pelvisHalfWTop,
    pelvisHalfH,
    pelvisHalfDBot,
    pelvisHalfDTop,
    0.26
  );

  const handDirR = norm3(sub3(tipR, wrR), [0, -1, 0]);
  const palmFwdR = norm3(cross3(handDirR, torsoFwd), [1, 0, 0]);
  const palmSideR = norm3(cross3(palmFwdR, handDirR), torsoFwd);
  const palmCenterR = lerp3(wrR, tipR, 0.4);
  const palmBoxRW = buildBoxWorldVertices(
    palmCenterR,
    palmFwdR,
    handDirR,
    palmSideR,
    0.036,
    0.04,
    0.048,
    0.017,
    0.014
  );

  const buildFootBox = (
    ankle: Vec3,
    heel: Vec3,
    toe: Vec3,
    sideSign: number
  ): { center: Vec3; verts: Vec3[] } => {
    const fFwd = norm3(sub3(toe, heel), torsoFwd);
    const fRight = norm3(
      cross3([0, 1, 0], fFwd),
      scale3(pelvisLR, sideSign)
    );
    const fUp = norm3(cross3(fFwd, fRight), [0, 1, 0]);
    const footHalfLen = clamp(dist3(heel, toe) * 0.56, 0.088, 0.148);
    const midFoot = lerp3(heel, toe, 0.5);
    const center = add3(midFoot, scale3(fUp, 0.028));
    void ankle;
    return {
      center,
      verts: buildBoxWorldVertices(
        center,
        fRight,
        fUp,
        fFwd,
        0.046,
        0.035,
        0.038,
        footHalfLen,
        footHalfLen * 0.72,
        0.16
      ),
    };
  };
  const footBoxL = buildFootBox(ankleL, heelLW, toeLW, 1);
  const footBoxR = buildFootBox(ankleR, heelRW, toeRW, -1);

  const namedList: Array<{ id: string; worldPos: Vec3Tuple }> = [
    { id: 'crown', worldPos: crownW },
    { id: 'brow', worldPos: browW },
    { id: 'chin', worldPos: chinW },
    { id: 'c7', worldPos: c7W },
    { id: 'sternalNotch', worldPos: sternalNotchW },
    { id: 'clavicleL', worldPos: clavLW },
    { id: 'clavicleR', worldPos: clavRW },
    { id: 'shoulderL', worldPos: shL },
    { id: 'shoulderR', worldPos: shR },
    { id: 'elbowL', worldPos: elL },
    { id: 'elbowR', worldPos: elR },
    { id: 'wristL', worldPos: wrL },
    { id: 'wristR', worldPos: wrR },
    { id: 'fingertipL', worldPos: tipL },
    { id: 'fingertipR', worldPos: tipR },
    { id: 'ribCenter', worldPos: ribCenterW },
    { id: 'costalArch', worldPos: costalArchW },
    { id: 'waist', worldPos: waistW },
    { id: 'pelvisCenter', worldPos: pelvisW },
    { id: 'asisL', worldPos: asisLW },
    { id: 'asisR', worldPos: asisRW },
    { id: 'hipL', worldPos: thighL },
    { id: 'hipR', worldPos: thighR },
    { id: 'kneeL', worldPos: kneeL },
    { id: 'kneeR', worldPos: kneeR },
    { id: 'ankleL', worldPos: ankleL },
    { id: 'ankleR', worldPos: ankleR },
    { id: 'heelL', worldPos: heelLW },
    { id: 'heelR', worldPos: heelRW },
    { id: 'toeL', worldPos: toeLW },
    { id: 'toeR', worldPos: toeRW },
  ];

  const pushBox = (prefix: string, verts: Vec3[]) => {
    verts.forEach((v, idx) => {
      namedList.push({ id: `${prefix}:${idx}`, worldPos: v });
    });
  };
  pushBox('headBox', headBoxW);
  pushBox('ribBox', ribBoxW);
  pushBox('pelvisBox', pelvisBoxW);
  pushBox('palmBoxR', palmBoxRW);
  pushBox('footWedgeL', footBoxL.verts);
  pushBox('footWedgeR', footBoxR.verts);

  const projected = poseBridge.projectWorldPoints(namedList, flipHorizontal);
  const byId = new Map<string, AtelierProjectedPoint>();
  for (const pt of projected) {
    byId.set(pt.id, {
      id: pt.id,
      x: pt.screenX * viewportWidth,
      y: pt.screenY * viewportHeight,
      depth: typeof pt.depth === 'number' ? pt.depth : 5,
      visible: pt.visible,
    });
  }

  const getP = (id: string): AtelierProjectedPoint =>
    byId.get(id) ?? {
      id,
      x: viewportWidth * 0.5,
      y: viewportHeight * 0.5,
      depth: 99,
      visible: false,
    };

  const crownRaw = getP('crown');
  const soleScreenY =
    envelope && Number.isFinite(envelope.soleScreenY)
      ? envelope.soleScreenY
      : Math.max(getP('heelL').y, getP('heelR').y, getP('toeL').y, getP('toeR').y);
  const crownScreenY =
    envelope && Number.isFinite(envelope.crownScreenY)
      ? Math.min(envelope.crownScreenY, crownRaw.y)
      : crownRaw.y;
  const crown: AtelierProjectedPoint = {
    ...crownRaw,
    y: Math.min(crownRaw.y, crownScreenY),
  };

  const clampSolePt = (pt: AtelierProjectedPoint): AtelierProjectedPoint =>
    soleScreenY > crownScreenY + 24
      ? { ...pt, y: Math.min(pt.y, soleScreenY) }
      : pt;

  const getBoxPts = (
    prefix: string,
    clampFloor = false
  ): AtelierProjectedPoint[] =>
    Array.from({ length: 8 }, (_, idx) => {
      const pt = getP(`${prefix}:${idx}`);
      return clampFloor ? clampSolePt(pt) : pt;
    });

  const chin = getP('chin');
  const shoulderL = getP('shoulderL');
  const shoulderR = getP('shoulderR');
  const hipL = getP('hipL');
  const hipR = getP('hipR');
  const heelL = clampSolePt(getP('heelL'));
  const heelR = clampSolePt(getP('heelR'));
  const toeL = clampSolePt(getP('toeL'));
  const toeR = clampSolePt(getP('toeR'));
  const ribCenter = getP('ribCenter');
  const pelvisCenter = getP('pelvisCenter');

  const headHeightPx = Math.max(
    18,
    Math.hypot(chin.x - crown.x, chin.y - crown.y)
  );
  const shoulderWidthPx = Math.max(
    18,
    Math.hypot(shoulderL.x - shoulderR.x, shoulderL.y - shoulderR.y)
  );
  const hipWidthPx = Math.max(
    14,
    Math.hypot(hipL.x - hipR.x, hipL.y - hipR.y)
  );
  const torsoAngleRad = Math.atan2(
    ribCenter.y - pelvisCenter.y,
    ribCenter.x - pelvisCenter.x
  );
  const topY = Math.min(crownScreenY, ribCenter.y);
  const bottomY = Math.max(soleScreenY, heelL.y, heelR.y, toeL.y, toeR.y);
  const figureCenterX =
    (crown.x + ribCenter.x + pelvisCenter.x + heelL.x + heelR.x) / 5;

  const skeleton: AtelierSkeletonProjection = {
    width: viewportWidth,
    height: viewportHeight,
    headHeightPx,
    shoulderWidthPx,
    hipWidthPx,
    torsoAngleRad,
    figureCenterX,
    topY,
    bottomY,
    crownScreenY,
    soleScreenY,
    envelope,
    points: {
      crown,
      brow: getP('brow'),
      chin,
      c7: getP('c7'),
      sternalNotch: getP('sternalNotch'),
      clavicleL: getP('clavicleL'),
      clavicleR: getP('clavicleR'),
      shoulderL,
      shoulderR,
      elbowL: getP('elbowL'),
      elbowR: getP('elbowR'),
      wristL: getP('wristL'),
      wristR: getP('wristR'),
      fingertipL: getP('fingertipL'),
      fingertipR: getP('fingertipR'),
      ribCenter,
      costalArch: getP('costalArch'),
      waist: getP('waist'),
      pelvisCenter,
      asisL: getP('asisL'),
      asisR: getP('asisR'),
      hipL,
      hipR,
      kneeL: getP('kneeL'),
      kneeR: getP('kneeR'),
      ankleL: getP('ankleL'),
      ankleR: getP('ankleR'),
      heelL,
      heelR,
      toeL,
      toeR,
    },
  };

  return {
    skeleton,
    flipHorizontal,
    worldBoxes: {
      headBox: { center: headCenter, verts: headBoxW },
      ribBox: { center: ribCenterBox, verts: ribBoxW },
      pelvisBox: { center: pelvisCenterBox, verts: pelvisBoxW },
      palmBoxR: { center: palmCenterR, verts: palmBoxRW },
      footWedgeL: footBoxL,
      footWedgeR: footBoxR,
    },
    solidVertices: {
      headBox: getBoxPts('headBox'),
      ribBox: getBoxPts('ribBox'),
      pelvisBox: getBoxPts('pelvisBox'),
      palmBoxR: getBoxPts('palmBoxR'),
      footWedgeL: getBoxPts('footWedgeL', true),
      footWedgeR: getBoxPts('footWedgeR', true),
    },
  };
}

function getAtelierInkPalette(paperTheme: AtelierPaperThemeId = 'warm-vellum') {
  const p = ATELIER_PAPER_PALETTES[paperTheme] ?? ATELIER_PAPER_PALETTES['warm-vellum'];
  return {
    plateFill: p.plateFill,
    plateSideFill: p.plateSideFill,
    plateTopFill: p.plateTopFill,
    graphiteHex: p.graphiteInk,
    colEraseBlueHex: p.colEraseBlue,
    sanguineHex: p.sanguineChalk,
    whiteChalkHex: p.whiteChalk,
    amberAccentHex: p.accentAmber,
    flexorHex: p.isLightPaper ? '#A63D2F' : '#E0775E',
    extensorHex: p.isLightPaper ? '#245E9E' : '#5CA5EB',
    spiralHex: p.isLightPaper ? '#9A5B14' : '#E5A93C',
    boneHex: p.sanguineChalk,
    labelBg: p.labelBg,
    paperFill: p.bgHex,
    useMultiplyBlend: p.useMultiplyBlend,
    isLightPaper: p.isLightPaper,
  };
}

/**
 * Stage 02 & Stage 04 3D volumetric boxes and limb cylinders are now rendered natively
 * by the rigged 3D ConstructiveOverlay with true WebGL Z-buffer occlusion.
 */
export function renderOccludedHairlineSolids(): HairlineOccludedSolid[] {
  return [];
}

function norm2(dx: number, dy: number): Pt2 {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

function polylineLength(pts: readonly Pt2[]): number {
  let sum = 0;
  for (let i = 1; i < pts.length; i += 1) {
    sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return Math.max(1, sum);
}

function mid2(a: Pt2, b: Pt2, t = 0.5): Pt2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function lerpPt(a: Pt2, b: Pt2, t: number): Pt2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function offsetPerp(a: Pt2, b: Pt2, along: number, perpPx: number): Pt2 {
  const base = lerpPt(a, b, along);
  const dir = norm2(b.x - a.x, b.y - a.y);
  return { x: base.x - dir.y * perpPx, y: base.y + dir.x * perpPx };
}

/**
 * Smooth Catmull-Rom to cubic Bezier SVG path for fluid classical drafting lines.
 */
function makeSmoothCurvePath(pts: readonly Pt2[], tension = 0.45): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(
      1
    )} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + ((p2.x - p0.x) * tension) / 3;
    const c1y = p1.y + ((p2.y - p0.y) * tension) / 3;
    const c2x = p2.x - ((p3.x - p1.x) * tension) / 3;
    const c2y = p2.y - ((p3.y - p1.y) * tension) / 3;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(
      1
    )}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function makeStraightPath(pts: readonly Pt2[], overshootPx = 0): string {
  if (pts.length < 2) return '';
  const copy = pts.map((pt) => ({ x: pt.x, y: pt.y }));
  if (overshootPx > 0.2) {
    const d0 = norm2(copy[1].x - copy[0].x, copy[1].y - copy[0].y);
    const n = copy.length - 1;
    const dn = norm2(copy[n].x - copy[n - 1].x, copy[n].y - copy[n - 1].y);
    copy[0] = { x: copy[0].x - d0.x * overshootPx, y: copy[0].y - d0.y * overshootPx };
    copy[n] = { x: copy[n].x + dn.x * overshootPx, y: copy[n].y + dn.y * overshootPx };
  }
  return copy
    .map((pt, idx) =>
      `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(' ');
}

function makeEllipsePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotDeg = 0
): string {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const steps = 32;
  const pts: Pt2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    const lx = Math.cos(theta) * rx;
    const ly = Math.sin(theta) * ry;
    pts.push({
      x: cx + lx * cos - ly * sin,
      y: cy + lx * sin + ly * cos,
    });
  }
  return makeStraightPath(pts, 0);
}

function makeHairlineStroke(params: {
  id: string;
  pts: readonly Pt2[];
  smooth?: boolean;
  overshootPx?: number;
  color: string;
  pigment: PigmentRole;
  opacity?: number;
  strokeWidth?: number;
  dashed?: boolean;
  layer?: HumanDraftsmanStroke['layer'];
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const d = params.smooth
    ? makeSmoothCurvePath(params.pts)
    : makeStraightPath(params.pts, params.overshootPx ?? 0);
  return {
    id: params.id,
    kind: 'hairline',
    d,
    approxLength: polylineLength(params.pts),
    color: params.color,
    pigment: params.pigment,
    opacity: params.opacity ?? 0.88,
    strokeWidth: params.strokeWidth ?? 1.0,
    dashed: params.dashed,
    layer: params.layer ?? 'structure',
    t0: params.t0,
    t1: params.t1,
  };
}

function makeHollowJointRing(params: {
  id: string;
  pt: Pt2;
  r: number;
  color: string;
  paperFill: string;
  strokeWidth?: number;
  pigment?: PigmentRole;
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  return {
    id: params.id,
    kind: 'tick',
    d: makeEllipsePath(params.pt.x, params.pt.y, params.r, params.r),
    approxLength: 2 * Math.PI * params.r,
    color: params.color,
    pigment: params.pigment ?? 'graphite',
    opacity: 0.94,
    strokeWidth: params.strokeWidth ?? 1.1,
    pinPt: {
      x: params.pt.x,
      y: params.pt.y,
      r: params.r,
      fill: params.paperFill,
    },
    layer: 'structure',
    t0: params.t0,
    t1: params.t1,
  };
}

function makeCrosshairPin(params: {
  id: string;
  pt: Pt2;
  color: string;
  paperFill: string;
  t0: number;
  t1: number;
}): HumanDraftsmanStroke[] {
  const r = 3.2;
  const arm = 5.2;
  return [
    makeHollowJointRing({
      id: `${params.id}-ring`,
      pt: params.pt,
      r,
      color: params.color,
      paperFill: params.paperFill,
      strokeWidth: 0.9,
      pigment: 'blue',
      t0: params.t0,
      t1: params.t1,
    }),
    {
      id: `${params.id}-cross`,
      kind: 'tick',
      d: `M ${(params.pt.x - arm).toFixed(1)} ${params.pt.y.toFixed(1)} L ${(
        params.pt.x + arm
      ).toFixed(1)} ${params.pt.y.toFixed(1)} M ${params.pt.x.toFixed(1)} ${(
        params.pt.y - arm
      ).toFixed(1)} L ${params.pt.x.toFixed(1)} ${(params.pt.y + arm).toFixed(1)}`,
      approxLength: arm * 4,
      color: params.color,
      pigment: 'blue',
      opacity: 0.82,
      strokeWidth: 0.85,
      layer: 'underdrawing',
      t0: params.t0,
      t1: params.t1,
    },
  ];
}

function makeCurvedArrowStroke(params: {
  id: string;
  from: Pt2;
  via: Pt2;
  to: Pt2;
  color: string;
  pigment?: PigmentRole;
  opacity?: number;
  strokeWidth?: number;
  text?: string;
  textOffset?: Pt2;
  textAnchor?: 'start' | 'end' | 'middle';
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const {
    id,
    from,
    via,
    to,
    color,
    pigment = 'amber',
    opacity = 0.9,
    strokeWidth = 1.05,
    text,
    textOffset,
    textAnchor = 'middle',
    t0,
    t1,
  } = params;
  const pts: Pt2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * from.x + 2 * mt * t * via.x + t * t * to.x,
      y: mt * mt * from.y + 2 * mt * t * via.y + t * t * to.y,
    });
  }
  const prev = pts[pts.length - 2];
  const tip = pts[pts.length - 1];
  const dir = norm2(tip.x - prev.x, tip.y - prev.y);
  const perp = { x: -dir.y, y: dir.x };
  const headLen = 5.5;
  const wing = 2.6;
  const b1 = {
    x: tip.x - dir.x * headLen + perp.x * wing,
    y: tip.y - dir.y * headLen + perp.y * wing,
  };
  const b2 = {
    x: tip.x - dir.x * headLen - perp.x * wing,
    y: tip.y - dir.y * headLen - perp.y * wing,
  };
  const arrowHeadD = `M ${b1.x.toFixed(1)} ${b1.y.toFixed(1)} L ${tip.x.toFixed(
    1
  )} ${tip.y.toFixed(1)} L ${b2.x.toFixed(1)} ${b2.y.toFixed(1)} Z`;

  return {
    id,
    kind: 'arrow',
    d: makeStraightPath(pts),
    approxLength: polylineLength(pts),
    color,
    pigment,
    opacity,
    strokeWidth,
    arrowHeadD,
    ...(text
      ? {
          text,
          textPos: {
            x: via.x + (textOffset?.x ?? 0),
            y: via.y + (textOffset?.y ?? -7),
          },
          textAnchor,
          fontSize: 8,
        }
      : {}),
    layer: 'callout',
    t0,
    t1,
  };
}

interface MarginCalloutItem {
  id: string;
  anchorPt: Pt2;
  label: string;
  color: string;
  pigment: PigmentRole;
  t0: number;
  t1: number;
}

/**
 * Bilateral Vesalius margin callout columns with vertical collision resolution,
 * 45°/horizontal leader hairlines, and crisp hollow anchor rings on exact 3D landmarks.
 */
function buildMarginCalloutColumn(params: {
  side: 'left' | 'right';
  items: readonly MarginCalloutItem[];
  skel: AtelierSkeletonProjection;
  paperFill: string;
  viewportWidth: number;
  viewportHeight: number;
}): HumanDraftsmanStroke[] {
  const { side, items, skel, paperFill, viewportWidth: vw, viewportHeight: vh } =
    params;
  if (items.length === 0 || vw < 260 || vh < 280) return [];

  const isCompact = vw < 520;
  const capped = isCompact ? items.slice(0, 3) : items;
  const fontSize = isCompact ? 7.5 : 8.5;
  const env = skel.envelope;
  const figMinX = env
    ? env.bboxMinX
    : Math.min(skel.figureCenterX - skel.shoulderWidthPx * 0.85, skel.points.shoulderR.x - 16);
  const figMaxX = env
    ? env.bboxMaxX
    : Math.max(skel.figureCenterX + skel.shoulderWidthPx * 0.85, skel.points.shoulderL.x + 16);

  const minMargin = isCompact ? 10 : 18;
  const longestChars = capped.reduce(
    (maxLen, it) => Math.max(maxLen, it.label.length),
    8
  );
  const reqLabelPx = Math.max(
    isCompact ? 76 : 128,
    Math.ceil(longestChars * fontSize * 0.63) + 10
  );
  const maxLeftX = Math.max(minMargin + reqLabelPx, vw * 0.44);
  const minRightX = Math.min(vw - minMargin - reqLabelPx, vw * 0.56);
  const colX =
    side === 'left'
      ? clamp(figMinX - (isCompact ? 16 : 30), minMargin + reqLabelPx, maxLeftX)
      : clamp(
          figMaxX + (isCompact ? 16 : 30),
          minRightX,
          vw - minMargin - reqLabelPx
        );

  const minTopY = side === 'left' ? (isCompact ? 132 : 146) : isCompact ? 132 : 152;
  const maxBotY = vh - (isCompact ? 136 : 116);
  const minGap = isCompact ? 22 : 26;

  const sorted = [...capped].sort((a, b) => a.anchorPt.y - b.anchorPt.y);
  const ys = sorted.map((it) => clamp(it.anchorPt.y, minTopY, maxBotY));

  for (let i = 1; i < ys.length; i += 1) {
    if (ys[i] < ys[i - 1] + minGap) {
      ys[i] = ys[i - 1] + minGap;
    }
  }
  if (ys.length > 0 && ys[ys.length - 1] > maxBotY) {
    ys[ys.length - 1] = maxBotY;
    for (let i = ys.length - 2; i >= 0; i -= 1) {
      if (ys[i] > ys[i + 1] - minGap) {
        ys[i] = ys[i + 1] - minGap;
      }
    }
    if (ys[0] < minTopY) {
      ys[0] = minTopY;
      for (let i = 1; i < ys.length; i += 1) {
        ys[i] = Math.min(maxBotY, Math.max(ys[i], ys[i - 1] + minGap));
      }
    }
  }

  const out: HumanDraftsmanStroke[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const it = sorted[i];
    const labelY = ys[i];
    const ax = clamp(it.anchorPt.x, 12, vw - 12);
    const ay = clamp(it.anchorPt.y, 44, vh - 44);
    const lineEndX = side === 'left' ? colX + 6 : colX - 6;
    const dy = labelY - ay;
    const diagDist = clamp(Math.abs(dy), 0, 22);
    const elbowX =
      side === 'left'
        ? Math.max(lineEndX + 8, ax - Math.max(10, diagDist))
        : Math.min(lineEndX - 8, ax + Math.max(10, diagDist));

    const pts: Pt2[] =
      Math.abs(elbowX - lineEndX) > 4
        ? [
            { x: ax, y: ay },
            { x: elbowX, y: labelY },
            { x: lineEndX, y: labelY },
          ]
        : [
            { x: ax, y: ay },
            { x: lineEndX, y: labelY },
          ];

    out.push({
      id: `${it.id}-leader`,
      kind: 'hairline',
      d: makeStraightPath(pts),
      approxLength: polylineLength(pts),
      color: it.color,
      pigment: it.pigment,
      opacity: 0.68,
      strokeWidth: 0.85,
      pinPt: {
        x: ax,
        y: ay,
        r: 2.5,
        fill: paperFill,
      },
      layer: 'callout',
      t0: it.t0,
      t1: it.t1,
    });

    out.push({
      id: `${it.id}-lbl`,
      kind: 'label',
      d: `M ${colX.toFixed(1)} ${labelY.toFixed(1)}`,
      approxLength: 1,
      color: it.color,
      pigment: it.pigment,
      opacity: 0.94,
      strokeWidth: 0.85,
      text: it.label,
      textPos: { x: colX, y: labelY + 2.5 },
      textAnchor: side === 'left' ? 'end' : 'start',
      fontSize,
      layer: 'callout',
      t0: clamp(it.t0 + 0.06, 0, 0.95),
      t1: it.t1,
    });
  }
  return out;
}

export function synthesizeHumanDraftsmanStrokes(params: {
  ext: AtelierExtendedProjection;
  stage: AtelierStageNumber;
  paperTheme?: AtelierPaperThemeId;
  studioTheme?: StudioThemeId;
  focusLandmark: AtelierFocusLandmark;
  femaleComparison: boolean;
  exaggerationStyle: AtelierExaggerationStyle;
}): AtelierDraftsmanFrame {
  const {
    ext,
    stage,
    paperTheme = 'warm-vellum',
    focusLandmark,
    exaggerationStyle,
  } = params;
  const p = ext.skeleton.points;
  const vw = ext.skeleton.width;
  const vh = ext.skeleton.height;
  const h = ext.skeleton.headHeightPx;
  const sw = ext.skeleton.shoulderWidthPx;
  const palette = getAtelierInkPalette(paperTheme);
  const strokes: HumanDraftsmanStroke[] = [];
  const solids = renderOccludedHairlineSolids();
  const isCompact = vw < 520;
  const env = ext.skeleton.envelope;
  const figMinX = env
    ? env.bboxMinX
    : Math.min(ext.skeleton.figureCenterX - sw * 0.85, p.shoulderR.x - 18);
  const figMaxX = env
    ? env.bboxMaxX
    : Math.max(ext.skeleton.figureCenterX + sw * 0.85, p.shoulderL.x + 18);

  const weightedAnkle = p.heelL.y >= p.heelR.y ? p.heelL : p.heelR;
  const weightedKnee = p.heelL.y >= p.heelR.y ? p.kneeL : p.kneeR;

  if (stage === 1) {
    // Stage 01: Vertical Suprasternal Plumb, Fluid Sanguine LOA, Amber Tilt Bars & 12 Hollow Joint Rings
    strokes.push(
      makeHairlineStroke({
        id: 's1-plumb',
        pts: [
          { x: p.sternalNotch.x, y: ext.skeleton.crownScreenY - h * 0.14 },
          { x: p.sternalNotch.x, y: ext.skeleton.soleScreenY },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.72,
        strokeWidth: 0.9,
        dashed: true,
        layer: 'underdrawing',
        t0: 0.0,
        t1: 0.2,
      }),
      makeHairlineStroke({
        id: 's1-plumb-cross',
        pts: [
          { x: p.sternalNotch.x - 9, y: ext.skeleton.soleScreenY },
          { x: p.sternalNotch.x + 9, y: ext.skeleton.soleScreenY },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.8,
        strokeWidth: 0.95,
        layer: 'underdrawing',
        t0: 0.14,
        t1: 0.24,
      }),
      {
        id: 's1-plumb-lbl',
        kind: 'label',
        d: `M ${(p.sternalNotch.x + 12).toFixed(1)} ${(ext.skeleton.soleScreenY - 4).toFixed(1)}`,
        approxLength: 1,
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.86,
        strokeWidth: 0.85,
        text: 'GRAVITY PLUMB',
        textPos: { x: p.sternalNotch.x + 12, y: ext.skeleton.soleScreenY - 4 },
        textAnchor: 'start',
        fontSize: isCompact ? 7.5 : 8,
        layer: 'callout',
        t0: 0.2,
        t1: 0.34,
      },
      makeHairlineStroke({
        id: 's1-loa-curve',
        pts: [
          p.crown,
          p.sternalNotch,
          p.ribCenter,
          p.waist,
          p.pelvisCenter,
          weightedKnee,
          weightedAnkle,
        ],
        smooth: true,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.9,
        strokeWidth: 1.75,
        layer: 'structure',
        t0: 0.1,
        t1: 0.42,
      })
    );

    const pushTiltBar = (
      id: string,
      a: Pt2,
      b: Pt2,
      t0: number,
      t1: number
    ) => {
      const dir = norm2(b.x - a.x, b.y - a.y);
      const perp = { x: -dir.y, y: dir.x };
      const extA = { x: a.x - dir.x * 14, y: a.y - dir.y * 14 };
      const extB = { x: b.x + dir.x * 14, y: b.y + dir.y * 14 };
      strokes.push(
        makeHairlineStroke({
          id,
          pts: [extA, extB],
          color: palette.amberAccentHex,
          pigment: 'amber',
          opacity: 0.88,
          strokeWidth: 1.05,
          layer: 'structure',
          t0,
          t1,
        }),
        makeHairlineStroke({
          id: `${id}-tick-a`,
          pts: [
            { x: extA.x - perp.x * 3.5, y: extA.y - perp.y * 3.5 },
            { x: extA.x + perp.x * 3.5, y: extA.y + perp.y * 3.5 },
          ],
          color: palette.amberAccentHex,
          pigment: 'amber',
          opacity: 0.88,
          strokeWidth: 1.0,
          layer: 'structure',
          t0,
          t1,
        }),
        makeHairlineStroke({
          id: `${id}-tick-b`,
          pts: [
            { x: extB.x - perp.x * 3.5, y: extB.y - perp.y * 3.5 },
            { x: extB.x + perp.x * 3.5, y: extB.y + perp.y * 3.5 },
          ],
          color: palette.amberAccentHex,
          pigment: 'amber',
          opacity: 0.88,
          strokeWidth: 1.0,
          layer: 'structure',
          t0,
          t1,
        })
      );
    };

    pushTiltBar('s1-shoulder-tilt', p.shoulderR, p.shoulderL, 0.28, 0.46);
    pushTiltBar('s1-pelvis-tilt', p.asisR, p.asisL, 0.36, 0.54);

    // Delicate Loomis Head Oval & Bone-Axis Stick Lines
    const headCenter = mid2(p.crown, p.chin, 0.48);
    const headAngleDeg =
      (Math.atan2(p.chin.y - p.crown.y, p.chin.x - p.crown.x) * 180) / Math.PI -
      90;
    strokes.push(
      {
        id: 's1-head-oval',
        kind: 'ellipse',
        d: makeEllipsePath(
          headCenter.x,
          headCenter.y,
          Math.max(10, h * 0.34),
          Math.max(14, h * 0.5),
          headAngleDeg
        ),
        approxLength: Math.PI * h,
        color: palette.graphiteHex,
        pigment: 'graphite',
        opacity: 0.78,
        strokeWidth: 0.95,
        layer: 'structure',
        t0: 0.3,
        t1: 0.52,
      },
      makeHairlineStroke({
        id: 's1-brow-axis',
        pts: [
          offsetPerp(p.crown, p.chin, 0.46, -h * 0.32),
          offsetPerp(p.crown, p.chin, 0.46, h * 0.32),
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.62,
        strokeWidth: 0.8,
        layer: 'underdrawing',
        t0: 0.42,
        t1: 0.56,
      })
    );

    const stickPairs: ReadonlyArray<[string, Pt2, Pt2, number, number]> = [
      ['s1-arm-l', p.shoulderL, p.elbowL, 0.48, 0.62],
      ['s1-fore-l', p.elbowL, p.wristL, 0.54, 0.68],
      ['s1-arm-r', p.shoulderR, p.elbowR, 0.5, 0.64],
      ['s1-fore-r', p.elbowR, p.wristR, 0.56, 0.7],
      ['s1-femur-l', p.hipL, p.kneeL, 0.58, 0.74],
      ['s1-shin-l', p.kneeL, p.ankleL, 0.66, 0.82],
      ['s1-femur-r', p.hipR, p.kneeR, 0.6, 0.76],
      ['s1-shin-r', p.kneeR, p.ankleR, 0.68, 0.84],
    ];
    for (const [sid, a, b, t0, t1] of stickPairs) {
      strokes.push(
        makeHairlineStroke({
          id: sid,
          pts: [a, b],
          color: palette.graphiteHex,
          pigment: 'graphite',
          opacity: 0.72,
          strokeWidth: 1.05,
          layer: 'structure',
          t0,
          t1,
        })
      );
    }

    const jointRingPts: ReadonlyArray<[string, Pt2, number]> = [
      ['sh-l', p.shoulderL, 0.52],
      ['sh-r', p.shoulderR, 0.54],
      ['el-l', p.elbowL, 0.6],
      ['el-r', p.elbowR, 0.62],
      ['wr-l', p.wristL, 0.66],
      ['wr-r', p.wristR, 0.68],
      ['hip-l', p.hipL, 0.7],
      ['hip-r', p.hipR, 0.72],
      ['kn-l', p.kneeL, 0.76],
      ['kn-r', p.kneeR, 0.78],
      ['ak-l', p.ankleL, 0.82],
      ['ak-r', p.ankleR, 0.84],
    ];
    for (const [jid, jpt, t0] of jointRingPts) {
      strokes.push(
        makeHollowJointRing({
          id: `s1-ring-${jid}`,
          pt: jpt,
          r: 3.2,
          color: palette.graphiteHex,
          paperFill: palette.paperFill,
          strokeWidth: 1.05,
          t0,
          t1: t0 + 0.1,
        })
      );
    }

    if (vw >= 580) {
      const diagX = clamp(figMaxX + 42, vw * 0.64, vw - 122);
      const diagY = Math.max(166, p.shoulderL.y + 8);
      strokes.push(
        makeHairlineStroke({
          id: 's1-stiff-diag',
          pts: [
            { x: diagX, y: diagY + 14 },
            { x: diagX, y: diagY + 56 },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.55,
          strokeWidth: 0.9,
          layer: 'underdrawing',
          t0: 0.72,
          t1: 0.88,
        }),
        {
          id: 's1-stiff-lbl',
          kind: 'label',
          d: `M ${diagX.toFixed(1)} ${diagY.toFixed(1)}`,
          approxLength: 1,
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.82,
          strokeWidth: 0.85,
          text: '✕ STIFF',
          textPos: { x: diagX, y: diagY },
          textAnchor: 'middle',
          fontSize: 8,
          layer: 'callout',
          t0: 0.76,
          t1: 0.92,
        },
        makeHairlineStroke({
          id: 's1-flow-diag',
          pts: [
            { x: diagX + 54, y: diagY + 14 },
            { x: diagX + 47, y: diagY + 29 },
            { x: diagX + 61, y: diagY + 42 },
            { x: diagX + 52, y: diagY + 56 },
          ],
          smooth: true,
          color: palette.sanguineHex,
          pigment: 'sanguine',
          opacity: 0.88,
          strokeWidth: 1.25,
          layer: 'callout',
          t0: 0.78,
          t1: 0.94,
        }),
        {
          id: 's1-flow-lbl',
          kind: 'label',
          d: `M ${(diagX + 54).toFixed(1)} ${diagY.toFixed(1)}`,
          approxLength: 1,
          color: palette.sanguineHex,
          pigment: 'sanguine',
          opacity: 0.92,
          strokeWidth: 0.85,
          text: '✓ FLOW',
          textPos: { x: diagX + 54, y: diagY },
          textAnchor: 'middle',
          fontSize: 8,
          layer: 'callout',
          t0: 0.82,
          t1: 0.98,
        }
      );
    }
  } else if (stage === 2) {
    // Stage 02: Loomis 8-Head Vertical Ruler + Faint Horizontal Drafting Lines Across Real 3D ConstructiveOverlay
    const crownY = ext.skeleton.crownScreenY;
    const soleY = Math.max(crownY + 120, ext.skeleton.soleScreenY);
    const unitPx = (soleY - crownY) / 8;
    const rulerX = clamp(
      figMinX - (isCompact ? 14 : 34),
      isCompact ? 62 : 96,
      vw * 0.35
    );
    const guideEndX = Math.min(vw - (isCompact ? 14 : 24), figMaxX + (isCompact ? 16 : 30));

    strokes.push(
      makeHairlineStroke({
        id: 's2-ruler-spine',
        pts: [
          { x: rulerX, y: crownY },
          { x: rulerX, y: soleY },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.76,
        strokeWidth: 0.95,
        layer: 'underdrawing',
        t0: 0.02,
        t1: 0.28,
      })
    );

    const headUnitLabels = [
      '0 CROWN',
      '1 CHIN',
      '2 AXILLA',
      '3 NAVEL',
      '4 PUBIS',
      '5 THIGH',
      '6 KNEE',
      '7 SHIN',
      '8 SOLE',
    ];
    for (let u = 0; u <= 8; u += 1) {
      const y = crownY + unitPx * u;
      strokes.push(
        makeHairlineStroke({
          id: `s2-tick-${u}`,
          pts: [
            { x: rulerX - 4, y },
            { x: rulerX + 5, y },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.84,
          strokeWidth: 0.95,
          layer: 'underdrawing',
          t0: 0.06 + u * 0.03,
          t1: 0.24 + u * 0.03,
        }),
        makeHairlineStroke({
          id: `s2-hguide-${u}`,
          pts: [
            { x: rulerX + 6, y },
            { x: guideEndX, y },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: u === 0 || u === 4 || u === 8 ? 0.34 : 0.22,
          strokeWidth: 0.65,
          dashed: true,
          layer: 'underdrawing',
          t0: 0.14 + u * 0.04,
          t1: 0.34 + u * 0.04,
        }),
        {
          id: `s2-unit-${u}`,
          kind: 'label',
          d: `M ${(rulerX - 7).toFixed(1)} ${(y + 2.5).toFixed(1)}`,
          approxLength: 1,
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.9,
          strokeWidth: 0.85,
          text: headUnitLabels[u],
          textPos: { x: rulerX - 7, y: y + 2.5 },
          textAnchor: 'end',
          fontSize: isCompact ? 7 : 8,
          layer: 'callout',
          t0: 0.18 + u * 0.04,
          t1: 0.36 + u * 0.04,
        }
      );
    }

    // Delicate Sanguine Clavicle S-bar & Costal Arch Hairlines
    const clavMidL = mid2(p.sternalNotch, p.shoulderL, 0.5);
    const clavMidR = mid2(p.sternalNotch, p.shoulderR, 0.5);
    strokes.push(
      makeHairlineStroke({
        id: 's2-clavicle-l',
        pts: [
          p.sternalNotch,
          { x: clavMidL.x, y: clavMidL.y - h * 0.05 },
          p.shoulderL,
        ],
        smooth: true,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.78,
        strokeWidth: 1.0,
        layer: 'structure',
        t0: 0.54,
        t1: 0.78,
      }),
      makeHairlineStroke({
        id: 's2-clavicle-r',
        pts: [
          p.sternalNotch,
          { x: clavMidR.x, y: clavMidR.y - h * 0.05 },
          p.shoulderR,
        ],
        smooth: true,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.78,
        strokeWidth: 1.0,
        layer: 'structure',
        t0: 0.58,
        t1: 0.82,
      }),
      makeHairlineStroke({
        id: 's2-costal-arch',
        pts: [
          { x: p.costalArch.x - sw * 0.22, y: p.costalArch.y + h * 0.22 },
          p.costalArch,
          { x: p.costalArch.x + sw * 0.22, y: p.costalArch.y + h * 0.22 },
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.68,
        strokeWidth: 0.9,
        layer: 'structure',
        t0: 0.68,
        t1: 0.92,
      })
    );
  } else if (stage === 3) {
    // Stage 03: Unobstructed Archival Ivory Skeleton + Vesalius Margin Callouts + Subtle Q-Angle & Malleolus Ticks
    if (focusLandmark !== 'arm-hand' && focusLandmark !== 'head-neck') {
      strokes.push(
        makeHairlineStroke({
          id: 's3-q-angle-axis',
          pts: [p.hipL, p.kneeL, p.ankleL],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.55,
          strokeWidth: 0.85,
          dashed: true,
          layer: 'underdrawing',
          t0: 0.14,
          t1: 0.44,
        }),
        makeHairlineStroke({
          id: 's3-malleoli-slant',
          pts: [
            { x: p.ankleL.x - 9, y: p.ankleL.y - 3 },
            { x: p.ankleL.x + 9, y: p.ankleL.y + 3 },
          ],
          color: palette.sanguineHex,
          pigment: 'sanguine',
          opacity: 0.84,
          strokeWidth: 1.1,
          layer: 'structure',
          t0: 0.42,
          t1: 0.62,
        })
      );
    }

    if (focusLandmark === 'arm-hand') {
      const midForearm = mid2(p.elbowL, p.wristL, 0.5);
      const uArmDir = norm2(p.wristL.x - p.elbowL.x, p.wristL.y - p.elbowL.y);
      const perpArm = { x: -uArmDir.y, y: uArmDir.x };
      const rShift = clamp(h * 0.075, 4, 9);
      strokes.push(
        makeHairlineStroke({
          id: 's3-ulna-hinge',
          pts: [
            { x: p.elbowL.x + perpArm.x * rShift * 0.5, y: p.elbowL.y + perpArm.y * rShift * 0.5 },
            { x: p.wristL.x + perpArm.x * rShift * 0.4, y: p.wristL.y + perpArm.y * rShift * 0.4 },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          opacity: 0.72,
          strokeWidth: 0.95,
          layer: 'structure',
          t0: 0.18,
          t1: 0.45,
        }),
        makeHairlineStroke({
          id: 's3-radius-cross',
          pts: [
            { x: p.elbowL.x - perpArm.x * rShift * 0.35, y: p.elbowL.y - perpArm.y * rShift * 0.35 },
            midForearm,
            { x: p.wristL.x + perpArm.x * rShift * 0.75, y: p.wristL.y + perpArm.y * rShift * 0.75 },
          ],
          smooth: true,
          color: palette.sanguineHex,
          pigment: 'sanguine',
          opacity: 0.84,
          strokeWidth: 1.05,
          layer: 'structure',
          t0: 0.34,
          t1: 0.62,
        })
      );
    }

    const leftCallouts: MarginCalloutItem[] =
      focusLandmark === 'arm-hand'
        ? [
            {
              id: 's3-c-elbow',
              anchorPt: p.elbowL,
              label: 'HUMERUS TROCHLEA',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.24,
              t1: 0.48,
            },
            {
              id: 's3-c-ulna',
              anchorPt: mid2(p.elbowL, p.wristL, 0.38),
              label: 'ULNA (HINGE)',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.38,
              t1: 0.62,
            },
          ]
        : focusLandmark === 'leg-foot'
          ? [
              {
                id: 's3-c-tibia',
                anchorPt: mid2(p.kneeL, p.ankleL, 0.42),
                label: 'TIBIA S-CREST',
                color: palette.graphiteHex,
                pigment: 'graphite',
                t0: 0.24,
                t1: 0.5,
              },
              {
                id: 's3-c-med-mal',
                anchorPt: { x: p.ankleL.x - 5, y: p.ankleL.y - 2 },
                label: 'MEDIAL MALLEOLUS (HI)',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.44,
                t1: 0.7,
              },
            ]
          : [
              {
                id: 's3-c-notch',
                anchorPt: p.sternalNotch,
                label: 'STERNAL NOTCH',
                color: palette.graphiteHex,
                pigment: 'graphite',
                t0: 0.16,
                t1: 0.38,
              },
              {
                id: 's3-c-costal',
                anchorPt: p.costalArch,
                label: 'COSTAL ARCH',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.28,
                t1: 0.5,
              },
              {
                id: 's3-c-asis',
                anchorPt: p.asisR,
                label: 'ASIS · ILIAC CREST',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.42,
                t1: 0.64,
              },
              {
                id: 's3-c-troch',
                anchorPt: p.hipR,
                label: 'TROCHANTER',
                color: palette.graphiteHex,
                pigment: 'graphite',
                t0: 0.56,
                t1: 0.78,
              },
            ];

    const rightCallouts: MarginCalloutItem[] =
      focusLandmark === 'arm-hand'
        ? [
            {
              id: 's3-c-radius',
              anchorPt: mid2(p.elbowL, p.wristL, 0.62),
              label: 'RADIUS (CROSSES)',
              color: palette.sanguineHex,
              pigment: 'sanguine',
              t0: 0.36,
              t1: 0.62,
            },
            {
              id: 's3-c-carpal',
              anchorPt: p.wristL,
              label: 'CARPAL WRIST ARCH',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.54,
              t1: 0.8,
            },
          ]
        : focusLandmark === 'leg-foot'
          ? [
              {
                id: 's3-c-fibula',
                anchorPt: mid2(p.kneeL, p.ankleL, 0.58),
                label: 'FIBULA (LATERAL)',
                color: palette.colEraseBlueHex,
                pigment: 'blue',
                t0: 0.32,
                t1: 0.58,
              },
              {
                id: 's3-c-lat-mal',
                anchorPt: { x: p.ankleL.x + 5, y: p.ankleL.y + 2 },
                label: 'LATERAL MALLEOLUS (LO)',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.54,
                t1: 0.82,
              },
            ]
          : [
              {
                id: 's3-c-clav',
                anchorPt: p.clavicleL,
                label: 'CLAVICLE S-BAR',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.2,
                t1: 0.44,
              },
              {
                id: 's3-c-rad',
                anchorPt: mid2(p.elbowL, p.wristL, 0.52),
                label: 'RADIUS × ULNA',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.36,
                t1: 0.6,
              },
              {
                id: 's3-c-q',
                anchorPt: mid2(p.hipL, p.kneeL, 0.45),
                label: 'FEMUR Q-ANGLE',
                color: palette.colEraseBlueHex,
                pigment: 'blue',
                t0: 0.5,
                t1: 0.74,
              },
              {
                id: 's3-c-mal',
                anchorPt: p.ankleL,
                label: isCompact ? 'MALLEOLI (HI/LO)' : 'MALLEOLI (HI-IN / LO-OUT)',
                color: palette.sanguineHex,
                pigment: 'sanguine',
                t0: 0.64,
                t1: 0.88,
              },
            ];

    strokes.push(
      ...buildMarginCalloutColumn({
        side: 'left',
        items: leftCallouts,
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      }),
      ...buildMarginCalloutColumn({
        side: 'right',
        items: rightCallouts,
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );
  } else if (stage === 4) {
    // Stage 04: Real 3D ConstructiveOverlay Only + Bilateral Editorial Callouts (+ Phalanx Ticks on Arm/Hand)
    if (focusLandmark === 'arm-hand') {
      const knucklePt = lerpPt(p.wristR, p.fingertipR, 0.45);
      const midPt = lerpPt(knucklePt, p.fingertipR, 0.5);
      const distPt = lerpPt(knucklePt, p.fingertipR, 0.75);
      const fDir = norm2(p.fingertipR.x - knucklePt.x, p.fingertipR.y - knucklePt.y);
      const perp = { x: -fDir.y, y: fDir.x };
      const tickHalf = clamp(h * 0.14, 7, 13);

      for (const [fid, pt, t0] of [
        ['s4-knuckle', knucklePt, 0.25],
        ['s4-phalanx-12', midPt, 0.42],
        ['s4-phalanx-34', distPt, 0.58],
      ] as const) {
        strokes.push(
          makeHairlineStroke({
            id: fid,
            pts: [
              { x: pt.x - perp.x * tickHalf, y: pt.y - perp.y * tickHalf },
              { x: pt.x + perp.x * tickHalf, y: pt.y + perp.y * tickHalf },
            ],
            color: palette.colEraseBlueHex,
            pigment: 'blue',
            opacity: 0.84,
            strokeWidth: 1.0,
            layer: 'structure',
            t0,
            t1: t0 + 0.18,
          })
        );
      }

      strokes.push(
        ...buildMarginCalloutColumn({
          side: 'left',
          items: [
            {
              id: 's4-c-palm',
              anchorPt: lerpPt(p.wristR, knucklePt, 0.5),
              label: 'PALM BOX',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.22,
              t1: 0.48,
            },
            {
              id: 's4-c-mid',
              anchorPt: lerpPt(midPt, distPt, 0.5),
              label: '1/4 MIDDLE PHALANX',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.52,
              t1: 0.78,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        }),
        ...buildMarginCalloutColumn({
          side: 'right',
          items: [
            {
              id: 's4-c-prox',
              anchorPt: lerpPt(knucklePt, midPt, 0.5),
              label: '1/2 PROXIMAL',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.36,
              t1: 0.64,
            },
            {
              id: 's4-c-dist',
              anchorPt: lerpPt(distPt, p.fingertipR, 0.5),
              label: '1/4 DISTAL',
              color: palette.sanguineHex,
              pigment: 'sanguine',
              t0: 0.64,
              t1: 0.9,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        })
      );
    } else if (focusLandmark === 'leg-foot') {
      strokes.push(
        ...buildMarginCalloutColumn({
          side: 'left',
          items: [
            {
              id: 's4-c-shin',
              anchorPt: mid2(p.kneeL, p.ankleL, 0.5),
              label: 'SHIN CYLINDER',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.22,
              t1: 0.5,
            },
            {
              id: 's4-c-ankle',
              anchorPt: p.ankleL,
              label: 'ANKLE SPHERE',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.46,
              t1: 0.74,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        }),
        ...buildMarginCalloutColumn({
          side: 'right',
          items: [
            {
              id: 's4-c-arch',
              anchorPt: mid2(p.heelL, p.toeL, 0.45),
              label: 'TARSAL ARCH',
              color: palette.sanguineHex,
              pigment: 'sanguine',
              t0: 0.36,
              t1: 0.66,
            },
            {
              id: 's4-c-toe',
              anchorPt: p.toeL,
              label: 'TOE BLOCK',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.58,
              t1: 0.88,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        })
      );
    } else {
      strokes.push(
        ...buildMarginCalloutColumn({
          side: 'left',
          items: [
            {
              id: 's4-c-cran',
              anchorPt: p.brow,
              label: 'LOOMIS CRANIUM',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.14,
              t1: 0.38,
            },
            {
              id: 's4-c-thorax',
              anchorPt: p.ribCenter,
              label: 'THORACIC BLOCK',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.3,
              t1: 0.54,
            },
            {
              id: 's4-c-pelvis',
              anchorPt: p.pelvisCenter,
              label: 'PELVIC WEDGE',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.46,
              t1: 0.7,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        }),
        ...buildMarginCalloutColumn({
          side: 'right',
          items: [
            {
              id: 's4-c-clav',
              anchorPt: p.shoulderL,
              label: 'CLAVICLE AXIS',
              color: palette.sanguineHex,
              pigment: 'sanguine',
              t0: 0.22,
              t1: 0.46,
            },
            {
              id: 's4-c-chain',
              anchorPt: mid2(p.elbowL, p.wristL, 0.45),
              label: 'CHAIN-LINK RINGS',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.4,
              t1: 0.64,
            },
            {
              id: 's4-c-straight',
              anchorPt: mid2(p.kneeL, p.ankleL, 0.5),
              label: 'STRAIGHT / CURVE',
              color: palette.colEraseBlueHex,
              pigment: 'blue',
              t0: 0.56,
              t1: 0.8,
            },
            {
              id: 's4-c-foot',
              anchorPt: p.toeL,
              label: 'FOOT WEDGE',
              color: palette.graphiteHex,
              pigment: 'graphite',
              t0: 0.7,
              t1: 0.92,
            },
          ],
          skel: ext.skeleton,
          paperFill: palette.paperFill,
          viewportWidth: vw,
          viewportHeight: vh,
        })
      );
    }
  } else if (stage === 5) {
    // Stage 05: Vibrant 3D Functional Prime Movers + Clean Margin Callouts + Outer PULL/STRETCH Force Arrows
    const leftSideOffsetX = Math.max(24, figMinX - 18);
    const rightSideOffsetX = Math.min(vw - 24, figMaxX + 20);
    const pullMid = mid2(p.shoulderL, p.elbowL, 0.5);
    const stretchSidePt = {
      x: Math.min(p.waist.x - sw * 0.42, leftSideOffsetX + 8),
      y: p.waist.y,
    };

    strokes.push(
      makeCurvedArrowStroke({
        id: 's5-pull-arrow',
        from: { x: rightSideOffsetX, y: p.shoulderL.y + h * 0.14 },
        via: { x: rightSideOffsetX + 16, y: pullMid.y },
        to: { x: rightSideOffsetX - 2, y: p.elbowL.y - 4 },
        color: palette.flexorHex,
        pigment: 'sanguine',
        strokeWidth: 1.0,
        t0: 0.24,
        t1: 0.56,
      }),
      makeCurvedArrowStroke({
        id: 's5-stretch-arrow',
        from: { x: stretchSidePt.x - 10, y: p.ribCenter.y + 8 },
        via: { x: stretchSidePt.x - 22, y: stretchSidePt.y },
        to: { x: stretchSidePt.x - 10, y: p.asisR.y - 4 },
        color: palette.extensorHex,
        pigment: 'blue',
        strokeWidth: 1.0,
        t0: 0.4,
        t1: 0.72,
      }),
      ...buildMarginCalloutColumn({
        side: 'left',
        items: [
          {
            id: 's5-c-delt',
            anchorPt: p.shoulderR,
            label: 'DELTOID CAP',
            color: palette.flexorHex,
            pigment: 'sanguine',
            t0: 0.18,
            t1: 0.44,
          },
          {
            id: 's5-c-pec',
            anchorPt: p.ribCenter,
            label: 'PECTORALIS FAN',
            color: palette.flexorHex,
            pigment: 'sanguine',
            t0: 0.34,
            t1: 0.6,
          },
          {
            id: 's5-c-oblique',
            anchorPt: mid2(p.waist, p.asisR, 0.35),
            label: 'OBLIQUE (STRETCH)',
            color: palette.spiralHex,
            pigment: 'amber',
            t0: 0.52,
            t1: 0.78,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      }),
      ...buildMarginCalloutColumn({
        side: 'right',
        items: [
          {
            id: 's5-c-bicep',
            anchorPt: mid2(p.shoulderL, p.elbowL, 0.52),
            label: 'BICEPS BRACHII',
            color: palette.flexorHex,
            pigment: 'sanguine',
            t0: 0.24,
            t1: 0.5,
          },
          {
            id: 's5-c-brachio',
            anchorPt: mid2(p.elbowL, p.wristL, 0.38),
            label: 'BRACHIORADIALIS',
            color: palette.spiralHex,
            pigment: 'amber',
            t0: 0.4,
            t1: 0.66,
          },
          {
            id: 's5-c-quad',
            anchorPt: mid2(p.hipL, p.kneeL, 0.46),
            label: 'QUADRICEPS',
            color: palette.extensorHex,
            pigment: 'blue',
            t0: 0.54,
            t1: 0.8,
          },
          {
            id: 's5-c-calf',
            anchorPt: mid2(p.kneeL, p.ankleL, 0.38),
            label: 'GASTROCNEMIUS',
            color: palette.flexorHex,
            pigment: 'sanguine',
            t0: 0.68,
            t1: 0.92,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );

    if (vw >= 480) {
      const legY = vh - 122;
      const legX = vw - 18;
      strokes.push({
        id: 's5-key',
        kind: 'label',
        d: `M ${legX.toFixed(1)} ${legY.toFixed(1)}`,
        approxLength: 1,
        color: palette.graphiteHex,
        pigment: 'graphite',
        opacity: 0.82,
        strokeWidth: 0.85,
        text: 'FLEXOR · EXTENSOR · SPIRAL',
        textPos: { x: legX, y: legY },
        textAnchor: 'end',
        fontSize: 7.5,
        layer: 'callout',
        t0: 0.72,
        t1: 0.96,
      });
    }
  } else if (stage === 6) {
    // Stage 06: Clean Single-Rig Surface ↔ 6-Color Peel + Bilateral Edge-Weight Callouts + Subtle White-Chalk Glints
    const clavMidL = mid2(p.sternalNotch, p.shoulderL, 0.5);
    const clavMidR = mid2(p.sternalNotch, p.shoulderR, 0.5);
    strokes.push(
      makeHairlineStroke({
        id: 's6-chalk-clav-l',
        pts: [
          p.sternalNotch,
          { x: clavMidL.x, y: clavMidL.y - h * 0.045 },
          p.clavicleL,
        ],
        smooth: true,
        color: palette.whiteChalkHex,
        pigment: 'white-chalk',
        opacity: 0.78,
        strokeWidth: 1.15,
        layer: 'structure',
        t0: 0.16,
        t1: 0.44,
      }),
      makeHairlineStroke({
        id: 's6-chalk-clav-r',
        pts: [
          p.sternalNotch,
          { x: clavMidR.x, y: clavMidR.y - h * 0.045 },
          p.clavicleR,
        ],
        smooth: true,
        color: palette.whiteChalkHex,
        pigment: 'white-chalk',
        opacity: 0.78,
        strokeWidth: 1.15,
        layer: 'structure',
        t0: 0.22,
        t1: 0.48,
      }),
      makeHairlineStroke({
        id: 's6-chalk-patella-l',
        pts: [
          { x: p.kneeL.x - 2, y: p.kneeL.y - 6 },
          { x: p.kneeL.x, y: p.kneeL.y + 8 },
        ],
        color: palette.whiteChalkHex,
        pigment: 'white-chalk',
        opacity: 0.75,
        strokeWidth: 1.15,
        layer: 'structure',
        t0: 0.46,
        t1: 0.68,
      }),
      ...buildMarginCalloutColumn({
        side: 'left',
        items: [
          {
            id: 's6-c-clav',
            anchorPt: p.clavicleR,
            label: 'HARD EDGE · CLAVICLE',
            color: palette.graphiteHex,
            pigment: 'graphite',
            t0: 0.2,
            t1: 0.46,
          },
          {
            id: 's6-c-linea',
            anchorPt: p.costalArch,
            label: 'TENDON · LINEA ALBA',
            color: palette.colEraseBlueHex,
            pigment: 'blue',
            t0: 0.36,
            t1: 0.64,
          },
          {
            id: 's6-c-hip',
            anchorPt: p.hipR,
            label: 'SOFT EDGE · HIP FOLD',
            color: palette.sanguineHex,
            pigment: 'sanguine',
            t0: 0.54,
            t1: 0.82,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      }),
      ...buildMarginCalloutColumn({
        side: 'right',
        items: [
          {
            id: 's6-c-tjunc',
            anchorPt: p.shoulderL,
            label: 'T-JUNCTION · DELT / BICEP',
            color: palette.sanguineHex,
            pigment: 'sanguine',
            t0: 0.26,
            t1: 0.52,
          },
          {
            id: 's6-c-forearm',
            anchorPt: mid2(p.elbowL, p.wristL, 0.48),
            label: 'FIRM EDGE · FOREARM',
            color: palette.graphiteHex,
            pigment: 'graphite',
            t0: 0.44,
            t1: 0.72,
          },
          {
            id: 's6-c-shin',
            anchorPt: mid2(p.kneeL, p.ankleL, 0.44),
            label: 'HARD EDGE · SHIN CREST',
            color: palette.graphiteHex,
            pigment: 'graphite',
            t0: 0.62,
            t1: 0.88,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );
  } else if (stage === 7) {
    // Stage 07: Upgraded Inked Sculpted Heroic Clay + Invariant Pin Crosshairs + Outer Rhythm Brackets
    const pinTargets: ReadonlyArray<[string, Pt2, number]> = [
      ['notch', p.sternalNotch, 0.08],
      ['asis-l', p.asisL, 0.14],
      ['asis-r', p.asisR, 0.16],
      ['knee-l', p.kneeL, 0.22],
      ['knee-r', p.kneeR, 0.24],
      ['ankle-l', p.ankleL, 0.28],
      ['ankle-r', p.ankleR, 0.3],
    ];
    for (const [pid, pt, t0] of pinTargets) {
      strokes.push(
        ...makeCrosshairPin({
          id: `s7-pin-${pid}`,
          pt,
          color: palette.colEraseBlueHex,
          paperFill: palette.paperFill,
          t0,
          t1: t0 + 0.16,
        })
      );
    }

    // Horizontal Amber Shoulder Span Dimension Bracket floating cleanly ABOVE crown
    const bracketY = Math.max(
      isCompact ? 126 : 58,
      Math.min(
        ext.skeleton.crownScreenY - 14,
        Math.min(p.shoulderL.y, p.shoulderR.y) - 24
      )
    );
    const brLeftX = Math.min(p.shoulderR.x, p.shoulderL.x) - 8;
    const brRightX = Math.max(p.shoulderR.x, p.shoulderL.x) + 8;
    const spanLabel =
      exaggerationStyle === 'powerhouse'
        ? 'POWERHOUSE SPAN'
        : exaggerationStyle === 'slender-stylized'
          ? 'STYLIZED SPAN'
          : 'HEROIC SPAN';
    strokes.push(
      makeHairlineStroke({
        id: 's7-span-bracket',
        pts: [
          { x: brLeftX, y: bracketY + 6 },
          { x: brLeftX, y: bracketY },
          { x: brRightX, y: bracketY },
          { x: brRightX, y: bracketY + 6 },
        ],
        color: palette.amberAccentHex,
        pigment: 'amber',
        opacity: 0.88,
        strokeWidth: 0.95,
        layer: 'callout',
        t0: 0.22,
        t1: 0.5,
      }),
      {
        id: 's7-span-lbl',
        kind: 'label',
        d: `M ${((brLeftX + brRightX) * 0.5).toFixed(1)} ${(bracketY - 5).toFixed(1)}`,
        approxLength: 1,
        color: palette.amberAccentHex,
        pigment: 'amber',
        opacity: 0.92,
        strokeWidth: 0.85,
        text: spanLabel,
        textPos: { x: (brLeftX + brRightX) * 0.5, y: bracketY - 5 },
        textAnchor: 'middle',
        fontSize: isCompact ? 7.5 : 8,
        layer: 'callout',
        t0: 0.34,
        t1: 0.58,
      }
    );

    // Symmetrical Sanguine V-Taper Rhythm Brackets curving cleanly OUTSIDE the torso silhouette
    const leftOuterTop = { x: figMinX - 8, y: p.shoulderR.y + 8 };
    const leftOuterMid = { x: figMinX + 4, y: p.waist.y };
    const leftOuterBot = { x: figMinX - 2, y: p.hipR.y + 4 };
    const rightOuterTop = { x: figMaxX + 8, y: p.shoulderL.y + 8 };
    const rightOuterMid = { x: figMaxX - 4, y: p.waist.y };
    const rightOuterBot = { x: figMaxX + 2, y: p.hipL.y + 4 };
    strokes.push(
      makeHairlineStroke({
        id: 's7-taper-bracket-l',
        pts: [leftOuterTop, leftOuterMid, leftOuterBot],
        smooth: true,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.72,
        strokeWidth: 0.95,
        layer: 'structure',
        t0: 0.4,
        t1: 0.68,
      }),
      makeHairlineStroke({
        id: 's7-taper-bracket-r',
        pts: [rightOuterTop, rightOuterMid, rightOuterBot],
        smooth: true,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        opacity: 0.72,
        strokeWidth: 0.95,
        layer: 'structure',
        t0: 0.44,
        t1: 0.72,
      }),
      ...buildMarginCalloutColumn({
        side: 'left',
        items: [
          {
            id: 's7-c-big',
            anchorPt: p.shoulderR,
            label: 'BIG · DELT & PEC',
            color: palette.amberAccentHex,
            pigment: 'amber',
            t0: 0.32,
            t1: 0.6,
          },
          {
            id: 's7-c-pin',
            anchorPt: p.asisR,
            label: 'SMALL · BONY PINS',
            color: palette.colEraseBlueHex,
            pigment: 'blue',
            t0: 0.52,
            t1: 0.8,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      }),
      ...buildMarginCalloutColumn({
        side: 'right',
        items: [
          {
            id: 's7-c-forearm',
            anchorPt: mid2(p.elbowL, p.wristL, 0.42),
            label: 'MED · FOREARM',
            color: palette.sanguineHex,
            pigment: 'sanguine',
            t0: 0.42,
            t1: 0.7,
          },
          {
            id: 's7-c-calf',
            anchorPt: mid2(p.kneeL, p.ankleL, 0.36),
            label: 'MED · CALF SWEEP',
            color: palette.sanguineHex,
            pigment: 'sanguine',
            t0: 0.56,
            t1: 0.84,
          },
          {
            id: 's7-c-ankle',
            anchorPt: p.ankleL,
            label: 'SMALL · ANKLE PIN',
            color: palette.colEraseBlueHex,
            pigment: 'blue',
            t0: 0.7,
            t1: 0.94,
          },
        ],
        skel: ext.skeleton,
        paperFill: palette.paperFill,
        viewportWidth: vw,
        viewportHeight: vh,
      })
    );
  }

  const focusAnchorMap: Record<AtelierFocusLandmark, Pt2> = {
    full: p.sternalNotch,
    torso: p.ribCenter,
    shoulder: p.clavicleL,
    'arm-hand': p.wristR,
    'leg-foot': p.ankleL,
    'head-neck': p.brow,
  };

  return {
    solids,
    strokes,
    anchorScreenPt: focusAnchorMap[focusLandmark] ?? p.sternalNotch,
    palette: {
      plateFill: palette.plateFill,
      plateSideFill: palette.plateSideFill,
      plateTopFill: palette.plateTopFill,
      graphiteHex: palette.graphiteHex,
      colEraseBlueHex: palette.colEraseBlueHex,
      sanguineHex: palette.sanguineHex,
      whiteChalkHex: palette.whiteChalkHex,
      amberAccentHex: palette.amberAccentHex,
      labelBg: palette.labelBg,
      useMultiplyBlend: palette.useMultiplyBlend,
      isLightPaper: palette.isLightPaper,
    },
  };
}
