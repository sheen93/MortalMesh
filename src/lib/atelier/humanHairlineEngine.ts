import getStroke from 'perfect-freehand';
import { ATELIER_PAPER_PALETTES } from '@/lib/atelier/atelierPaperShaders';
import type {
  AtelierDraftsmanFrame,
  AtelierExaggerationStyle,
  AtelierFocusLandmark,
  AtelierPaperThemeId,
  AtelierProjectedPoint,
  AtelierSkeletonProjection,
  AtelierStageNumber,
  HairlineFacePolygon,
  HairlineOccludedSolid,
  HumanDraftsmanStroke,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  MeshCrossSectionSample,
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

const BOX_FACES: ReadonlyArray<{
  role: HairlineFacePolygon['tone'];
  idx: readonly [number, number, number, number];
}> = [
  { role: 'plate', idx: [0, 1, 2, 3] }, // +Z Front
  { role: 'plate-side', idx: [4, 7, 6, 5] }, // -Z Back
  { role: 'plate-side', idx: [1, 5, 6, 2] }, // +X Right
  { role: 'plate-side', idx: [4, 0, 3, 7] }, // -X Left
  { role: 'plate-top', idx: [3, 2, 6, 7] }, // +Y Top
  { role: 'plate-side', idx: [4, 5, 1, 0] }, // -Y Bottom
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

  // Use true deformed skull vertex height for crownW when sampled within cranium radius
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

  // Envelope-driven box sizing (+5% clearance around mesh, maintaining visible lumbar gap)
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
    useMultiplyBlend: p.useMultiplyBlend,
    isLightPaper: p.isLightPaper,
  };
}

/**
 * True backface culling + painter's depth sort using world outward normals
 * and screen-space winding sign. Keeps ONLY 1-3 front-facing planes!
 */
function buildOccludedBoxSolid(params: {
  id: string;
  centerW: Vec3;
  vertsW: readonly Vec3[];
  vertsP: readonly AtelierProjectedPoint[];
  flipHorizontal: boolean;
  strokeColor: string;
  strokeWidth: number;
  t0: number;
  t1: number;
  withHatch?: boolean;
}): HairlineOccludedSolid | null {
  const {
    id,
    centerW,
    vertsW,
    vertsP,
    flipHorizontal,
    strokeColor,
    strokeWidth,
    t0,
    t1,
    withHatch = false,
  } = params;
  if (
    vertsW.length < 8 ||
    vertsP.length < 8 ||
    vertsP.some((v) => !v.visible)
  ) {
    return null;
  }

  const faces: HairlineFacePolygon[] = [];
  for (let fIdx = 0; fIdx < BOX_FACES.length; fIdx += 1) {
    const f = BOX_FACES[fIdx];
    let idx = [f.idx[0], f.idx[1], f.idx[2], f.idx[3]];

    // Verify outward CCW winding in world space
    const w0 = vertsW[idx[0]];
    const w1 = vertsW[idx[1]];
    const w2 = vertsW[idx[2]];
    const w3 = vertsW[idx[3]];
    const fcW: Vec3 = [
      (w0[0] + w1[0] + w2[0] + w3[0]) * 0.25,
      (w0[1] + w1[1] + w2[1] + w3[1]) * 0.25,
      (w0[2] + w1[2] + w2[2] + w3[2]) * 0.25,
    ];
    const normalW = cross3(sub3(w1, w0), sub3(w2, w0));
    if (dot3(normalW, sub3(fcW, centerW)) < 0) {
      idx = [idx[0], idx[3], idx[2], idx[1]];
    }

    const pts = idx.map((i) => vertsP[i]);
    // Screen space Y points down, so CCW outward face has negative signedArea
    const signedArea =
      (pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) -
      (pts[1].y - pts[0].y) * (pts[2].x - pts[0].x);
    const isFront = flipHorizontal ? signedArea > 1 : signedArea < -1;
    if (!isFront) continue;

    const avgDepth =
      (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4;
    const polyPts: Pt2[] = pts.map((pt) => ({ x: pt.x, y: pt.y }));
    const ticks: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    if (withHatch && f.role === 'plate-side') {
      for (let i = 1; i <= 3; i += 1) {
        const u = i / 4;
        ticks.push({
          x1: polyPts[0].x + (polyPts[3].x - polyPts[0].x) * u,
          y1: polyPts[0].y + (polyPts[3].y - polyPts[0].y) * u,
          x2: polyPts[1].x + (polyPts[2].x - polyPts[1].x) * u,
          y2: polyPts[1].y + (polyPts[2].y - polyPts[1].y) * u,
        });
      }
    }
    faces.push({
      id: `${id}-f${fIdx}`,
      points: polyPts,
      depth: avgDepth,
      tone: f.role,
      strokeColor,
      strokeWidth,
      ...(ticks.length > 0 ? { ticks } : {}),
    });
  }

  if (faces.length === 0) return null;
  faces.sort((a, b) => b.depth - a.depth);
  const averageDepth =
    faces.reduce((acc, f) => acc + f.depth, 0) / faces.length;
  return { id, averageDepth, faces, t0, t1 };
}

/**
 * Depth-sorted Stage 4 occluded limb cylinder quad with hairline plate backing.
 */
function buildOccludedCylinderSolid(params: {
  id: string;
  prox: AtelierProjectedPoint;
  dist: AtelierProjectedPoint;
  halfWProx: number;
  halfWDist: number;
  strokeColor: string;
  strokeWidth: number;
  t0: number;
  t1: number;
}): HairlineOccludedSolid | null {
  const {
    id,
    prox,
    dist,
    halfWProx,
    halfWDist,
    strokeColor,
    strokeWidth,
    t0,
    t1,
  } = params;
  if (!prox.visible || !dist.visible) return null;
  const segLen = Math.hypot(dist.x - prox.x, dist.y - prox.y);
  if (segLen < 8) return null;
  const dir = norm2(dist.x - prox.x, dist.y - prox.y);
  const perp = { x: -dir.y, y: dir.x };
  const p0 = { x: prox.x - perp.x * halfWProx, y: prox.y - perp.y * halfWProx };
  const p1 = { x: prox.x + perp.x * halfWProx, y: prox.y + perp.y * halfWProx };
  const p2 = { x: dist.x + perp.x * halfWDist, y: dist.y + perp.y * halfWDist };
  const p3 = { x: dist.x - perp.x * halfWDist, y: dist.y - perp.y * halfWDist };
  const avgDepth = (prox.depth + dist.depth) * 0.5;
  return {
    id,
    averageDepth: avgDepth,
    faces: [
      {
        id: `${id}-cyl`,
        points: [p0, p1, p2, p3],
        depth: avgDepth,
        tone: 'cylinder',
        strokeColor,
        strokeWidth,
      },
    ],
    t0,
    t1,
  };
}

function getLimbHalfWidthPx(
  ext: AtelierExtendedProjection,
  segId: string,
  fallbackPx: number
): number {
  const sec: MeshCrossSectionSample | undefined =
    ext.skeleton.envelope?.sections[segId];
  if (!sec || sec.sampleCount < 2) return fallbackPx;
  const sampled = Math.hypot(sec.rightX - sec.leftX, sec.rightY - sec.leftY) * 0.54;
  return clamp(sampled, 6, ext.skeleton.headHeightPx * 0.45);
}

export function renderOccludedHairlineSolids(params: {
  ext: AtelierExtendedProjection;
  stage: AtelierStageNumber;
  paperTheme: AtelierPaperThemeId;
  focusLandmark: AtelierFocusLandmark;
}): HairlineOccludedSolid[] {
  const { ext, stage, paperTheme, focusLandmark } = params;
  if (stage !== 2 && stage !== 4) return [];
  const palette = getAtelierInkPalette(paperTheme);
  const strokeColor =
    stage === 2 ? palette.colEraseBlueHex : palette.graphiteHex;
  const sw = stage === 2 ? 1.05 : 1.5;
  const solids: HairlineOccludedSolid[] = [];
  const p = ext.skeleton.points;
  const h = ext.skeleton.headHeightPx;

  const maybeAdd = (s: HairlineOccludedSolid | null) => {
    if (s) solids.push(s);
  };

  if (stage === 2) {
    maybeAdd(
      buildOccludedBoxSolid({
        id: 'solid-rib-s2',
        centerW: ext.worldBoxes.ribBox.center,
        vertsW: ext.worldBoxes.ribBox.verts,
        vertsP: ext.solidVertices.ribBox,
        flipHorizontal: ext.flipHorizontal,
        strokeColor,
        strokeWidth: sw,
        t0: 0.24,
        t1: 0.46,
      })
    );
    maybeAdd(
      buildOccludedBoxSolid({
        id: 'solid-pelvis-s2',
        centerW: ext.worldBoxes.pelvisBox.center,
        vertsW: ext.worldBoxes.pelvisBox.verts,
        vertsP: ext.solidVertices.pelvisBox,
        flipHorizontal: ext.flipHorizontal,
        strokeColor,
        strokeWidth: sw,
        t0: 0.44,
        t1: 0.64,
      })
    );
    if (focusLandmark === 'head-neck' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-head-s2',
          centerW: ext.worldBoxes.headBox.center,
          vertsW: ext.worldBoxes.headBox.verts,
          vertsP: ext.solidVertices.headBox,
          flipHorizontal: ext.flipHorizontal,
          strokeColor,
          strokeWidth: sw,
          t0: 0.12,
          t1: 0.28,
        })
      );
    }
  } else {
    const showTrunkSolids =
      focusLandmark === 'full' ||
      focusLandmark === 'torso' ||
      focusLandmark === 'shoulder' ||
      focusLandmark === 'head-neck';

    if (focusLandmark === 'head-neck' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-head-s4',
          centerW: ext.worldBoxes.headBox.center,
          vertsW: ext.worldBoxes.headBox.verts,
          vertsP: ext.solidVertices.headBox,
          flipHorizontal: ext.flipHorizontal,
          strokeColor,
          strokeWidth: sw,
          t0: 0.06,
          t1: 0.24,
          withHatch: true,
        })
      );
    }
    if (showTrunkSolids && focusLandmark !== 'head-neck') {
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-rib-s4',
          centerW: ext.worldBoxes.ribBox.center,
          vertsW: ext.worldBoxes.ribBox.verts,
          vertsP: ext.solidVertices.ribBox,
          flipHorizontal: ext.flipHorizontal,
          strokeColor,
          strokeWidth: sw,
          t0: 0.16,
          t1: 0.42,
          withHatch: true,
        })
      );
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-pelvis-s4',
          centerW: ext.worldBoxes.pelvisBox.center,
          vertsW: ext.worldBoxes.pelvisBox.verts,
          vertsP: ext.solidVertices.pelvisBox,
          flipHorizontal: ext.flipHorizontal,
          strokeColor,
          strokeWidth: sw,
          t0: 0.34,
          t1: 0.58,
          withHatch: true,
        })
      );
    }

    // Stage 4 Occluded Chain-Link Limb Cylinders scoped to regional study
    const limbSpecs: ReadonlyArray<{
      id: string;
      segId: string;
      group: 'arm' | 'leg';
      a: AtelierProjectedPoint;
      b: AtelierProjectedPoint;
      fallbackHW: number;
      t0: number;
      t1: number;
    }> = [
      { id: 'solid-uarm-l', segId: 'upperArmL', group: 'arm', a: p.shoulderL, b: p.elbowL, fallbackHW: h * 0.16, t0: 0.46, t1: 0.64 },
      { id: 'solid-uarm-r', segId: 'upperArmR', group: 'arm', a: p.shoulderR, b: p.elbowR, fallbackHW: h * 0.16, t0: 0.48, t1: 0.66 },
      { id: 'solid-larm-l', segId: 'forearmL', group: 'arm', a: p.elbowL, b: p.wristL, fallbackHW: h * 0.125, t0: 0.54, t1: 0.72 },
      { id: 'solid-larm-r', segId: 'forearmR', group: 'arm', a: p.elbowR, b: p.wristR, fallbackHW: h * 0.125, t0: 0.56, t1: 0.74 },
      { id: 'solid-thigh-l', segId: 'thighL', group: 'leg', a: p.hipL, b: p.kneeL, fallbackHW: h * 0.22, t0: 0.6, t1: 0.78 },
      { id: 'solid-thigh-r', segId: 'thighR', group: 'leg', a: p.hipR, b: p.kneeR, fallbackHW: h * 0.22, t0: 0.62, t1: 0.8 },
      { id: 'solid-calf-l', segId: 'calfL', group: 'leg', a: p.kneeL, b: p.ankleL, fallbackHW: h * 0.15, t0: 0.68, t1: 0.86 },
      { id: 'solid-calf-r', segId: 'calfR', group: 'leg', a: p.kneeR, b: p.ankleR, fallbackHW: h * 0.15, t0: 0.7, t1: 0.88 },
    ];
    for (const limb of limbSpecs) {
      if (focusLandmark === 'arm-hand' && limb.group !== 'arm') continue;
      if (focusLandmark === 'leg-foot' && limb.group !== 'leg') continue;
      if (focusLandmark === 'head-neck') continue;
      const hw = getLimbHalfWidthPx(ext, limb.segId, limb.fallbackHW);
      maybeAdd(
        buildOccludedCylinderSolid({
          id: limb.id,
          prox: limb.a,
          dist: limb.b,
          halfWProx: hw * 0.94,
          halfWDist: hw * 0.78,
          strokeColor: palette.colEraseBlueHex,
          strokeWidth: 1.05,
          t0: limb.t0,
          t1: limb.t1,
        })
      );
    }

    if (focusLandmark === 'arm-hand') {
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-palm-r-s4',
          centerW: ext.worldBoxes.palmBoxR.center,
          vertsW: ext.worldBoxes.palmBoxR.verts,
          vertsP: ext.solidVertices.palmBoxR,
          flipHorizontal: ext.flipHorizontal,
          strokeColor: palette.amberAccentHex,
          strokeWidth: 1.4,
          t0: 0.68,
          t1: 0.86,
        })
      );
    }
    if (focusLandmark === 'leg-foot' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-foot-l-s4',
          centerW: ext.worldBoxes.footWedgeL.center,
          vertsW: ext.worldBoxes.footWedgeL.verts,
          vertsP: ext.solidVertices.footWedgeL,
          flipHorizontal: ext.flipHorizontal,
          strokeColor: palette.amberAccentHex,
          strokeWidth: 1.4,
          t0: 0.74,
          t1: 0.92,
        })
      );
      maybeAdd(
        buildOccludedBoxSolid({
          id: 'solid-foot-r-s4',
          centerW: ext.worldBoxes.footWedgeR.center,
          vertsW: ext.worldBoxes.footWedgeR.verts,
          vertsP: ext.solidVertices.footWedgeR,
          flipHorizontal: ext.flipHorizontal,
          strokeColor: palette.amberAccentHex,
          strokeWidth: 1.4,
          t0: 0.76,
          t1: 0.94,
        })
      );
    }
  }

  solids.sort((a, b) => b.averageDepth - a.averageDepth);
  return solids;
}

function deterministicHash(seed: number, i: number): number {
  const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function polylineLength(pts: readonly Pt2[]): number {
  let sum = 0;
  for (let i = 1; i < pts.length; i += 1) {
    sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return Math.max(1, sum);
}

function openSvgPath(pts: readonly Pt2[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
    const my = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}, ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function closedPolygonSvgPath(outline: number[][]): string {
  if (outline.length < 3) return '';
  const parts: string[] = [
    `M ${outline[0][0].toFixed(1)} ${outline[0][1].toFixed(1)}`,
  ];
  for (let i = 0; i < outline.length; i += 1) {
    const p0 = outline[i];
    const p1 = outline[(i + 1) % outline.length];
    const mx = ((p0[0] + p1[0]) * 0.5).toFixed(1);
    const my = ((p0[1] + p1[1]) * 0.5).toFixed(1);
    parts.push(`Q ${p0[0].toFixed(1)} ${p0[1].toFixed(1)}, ${mx} ${my}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function norm2(dx: number, dy: number): Pt2 {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

function buildHumanSubdividedPolyline(
  anchors: readonly Pt2[],
  wobblePx: number,
  seed: number,
  overshootPx = 0
): Array<[number, number, number]> {
  if (anchors.length < 2) return [];
  const raw: Pt2[] = anchors.map((pt) => ({ x: pt.x, y: pt.y }));
  if (overshootPx > 0.2) {
    const d0 = norm2(raw[1].x - raw[0].x, raw[1].y - raw[0].y);
    const n = raw.length - 1;
    const dn = norm2(raw[n].x - raw[n - 1].x, raw[n].y - raw[n - 1].y);
    raw[0] = { x: raw[0].x - d0.x * overshootPx, y: raw[0].y - d0.y * overshootPx };
    raw[n] = { x: raw[n].x + dn.x * overshootPx, y: raw[n].y + dn.y * overshootPx };
  }

  const out: Array<[number, number, number]> = [];
  let idx = 0;
  for (let s = 0; s < raw.length - 1; s += 1) {
    const a = raw[s];
    const b = raw[s + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(4, Math.min(18, Math.round(segLen / 10)));
    const nx = -(b.y - a.y) / Math.max(1, segLen);
    const ny = (b.x - a.x) / Math.max(1, segLen);
    for (let k = 0; k < (s === raw.length - 2 ? steps + 1 : steps); k += 1) {
      const t = k / steps;
      const globalT = (s + t) / (raw.length - 1);
      const jitter =
        Math.sin(idx * 1.45 + seed) * wobblePx * 0.55 +
        (deterministicHash(seed, idx) - 0.5) * wobblePx * 0.6;
      const bell = 0.42 + 0.42 * Math.sin(globalT * Math.PI);
      out.push([
        a.x + (b.x - a.x) * t + nx * jitter,
        a.y + (b.y - a.y) * t + ny * jitter,
        bell,
      ]);
      idx += 1;
    }
  }
  return out;
}

function makeRibbonStroke(params: {
  id: string;
  anchors: readonly Pt2[];
  color: string;
  pigment?: PigmentRole;
  opacity?: number;
  size: number;
  thinning?: number;
  wobblePx?: number;
  overshootPx?: number;
  seed?: number;
  layer: HumanDraftsmanStroke['layer'];
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const {
    id,
    anchors,
    color,
    pigment = 'graphite',
    opacity = 0.94,
    size,
    thinning = 0.55,
    wobblePx = 0.75,
    overshootPx = 0,
    seed = 1,
    layer,
    t0,
    t1,
  } = params;
  const pts = buildHumanSubdividedPolyline(anchors, wobblePx, seed, overshootPx);
  const outline = getStroke(pts, {
    size,
    thinning,
    smoothing: 0.58,
    streamline: 0.45,
    simulatePressure: false,
    start: { taper: Math.max(1.2, size * 0.32), cap: true },
    end: { taper: Math.max(1.2, size * 0.38), cap: true },
    last: true,
  });
  return {
    id,
    kind: 'ribbon',
    d: closedPolygonSvgPath(outline),
    approxLength: polylineLength(anchors),
    color,
    pigment,
    opacity,
    strokeWidth: size,
    isFilledRibbon: true,
    layer,
    t0,
    t1,
  };
}

function makeDraftingStroke(params: {
  id: string;
  anchors: readonly Pt2[];
  color: string;
  pigment?: PigmentRole;
  opacity?: number;
  strokeWidth?: number;
  wobblePx?: number;
  overshootPx?: number;
  dashed?: boolean;
  seed?: number;
  layer: HumanDraftsmanStroke['layer'];
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const {
    id,
    anchors,
    color,
    pigment = 'graphite',
    opacity = 0.88,
    strokeWidth = 1.2,
    wobblePx = 0.5,
    overshootPx = 3,
    dashed = false,
    seed = 2,
    layer,
    t0,
    t1,
  } = params;
  const sub = buildHumanSubdividedPolyline(anchors, wobblePx, seed, overshootPx);
  const pts = sub.map(([x, y]) => ({ x, y }));
  return {
    id,
    kind: 'hairline',
    d: openSvgPath(pts),
    approxLength: polylineLength(pts),
    color,
    pigment,
    opacity,
    strokeWidth,
    dashed,
    layer,
    t0,
    t1,
  };
}

function makeSearchingEllipseStroke(params: {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotRad?: number;
  revolutions?: number;
  startAngleRad?: number;
  endAngleRad?: number;
  color: string;
  pigment?: PigmentRole;
  opacity?: number;
  strokeWidth?: number;
  seed?: number;
  layer?: HumanDraftsmanStroke['layer'];
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const {
    id,
    cx,
    cy,
    rx,
    ry,
    rotRad = 0,
    revolutions = 1.28,
    startAngleRad,
    endAngleRad,
    color,
    pigment = 'blue',
    opacity = 0.78,
    strokeWidth = 1.0,
    seed = 3,
    layer = 'underdrawing',
    t0,
    t1,
  } = params;
  const isArc =
    typeof startAngleRad === 'number' && typeof endAngleRad === 'number';
  const a0 = isArc ? startAngleRad : 0;
  const span = isArc ? endAngleRad - startAngleRad : Math.PI * 2 * revolutions;
  const steps = isArc ? 18 : 40;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const pts: Pt2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = a0 + (i / steps) * span;
    const harmonic = 1 + 0.024 * Math.sin(3 * theta + seed);
    const lx = Math.cos(theta) * rx * harmonic;
    const ly = Math.sin(theta) * ry * harmonic;
    pts.push({
      x: cx + lx * cosR - ly * sinR,
      y: cy + lx * sinR + ly * cosR,
    });
  }
  return {
    id,
    kind: 'ellipse',
    d: openSvgPath(pts),
    approxLength: Math.max(16, Math.abs(span) * (rx + ry) * 0.5),
    color,
    pigment,
    opacity,
    strokeWidth,
    layer,
    t0,
    t1,
  };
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
    opacity = 0.94,
    strokeWidth = 1.5,
    text,
    textOffset,
    t0,
    t1,
  } = params;
  const pts: Pt2[] = [];
  const steps = 14;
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
  const headLen = 6.5;
  const wing = 3.4;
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
    d: openSvgPath(pts),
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
            y: via.y + (textOffset?.y ?? -9),
          },
        }
      : {}),
    layer: 'callout',
    t0,
    t1,
  };
}

function makeMicroLabelStroke(params: {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  pigment?: PigmentRole;
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  return {
    id: params.id,
    kind: 'label',
    d: `M ${params.x.toFixed(1)} ${params.y.toFixed(1)}`,
    approxLength: 1,
    color: params.color,
    pigment: params.pigment ?? 'amber',
    opacity: 0.96,
    strokeWidth: 1,
    text: params.text,
    textPos: { x: params.x, y: params.y },
    layer: 'callout',
    t0: params.t0,
    t1: params.t1,
  };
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

function makeClosedLoopContour(params: {
  id: string;
  pts: readonly Pt2[];
  color: string;
  pigment: PigmentRole;
  size: number;
  seed?: number;
  layer: HumanDraftsmanStroke['layer'];
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  const closed = [...params.pts, params.pts[0]];
  return makeRibbonStroke({
    id: params.id,
    anchors: closed,
    color: params.color,
    pigment: params.pigment,
    size: params.size,
    thinning: 0.42,
    wobblePx: 0.55,
    seed: params.seed ?? 5,
    layer: params.layer,
    t0: params.t0,
    t1: params.t1,
  });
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
    femaleComparison,
    exaggerationStyle,
  } = params;
  const p = ext.skeleton.points;
  const h = ext.skeleton.headHeightPx;
  const sw = ext.skeleton.shoulderWidthPx;
  const palette = getAtelierInkPalette(paperTheme);
  const strokes: HumanDraftsmanStroke[] = [];
  const env = ext.skeleton.envelope;

  const solids = renderOccludedHairlineSolids({
    ext,
    stage,
    paperTheme,
    focusLandmark,
  });

  const weightedAnkle = p.heelL.y >= p.heelR.y ? p.heelL : p.heelR;
  const weightedKnee = p.heelL.y >= p.heelR.y ? p.kneeL : p.kneeR;
  const strokeUnit = clamp(h * 0.044, 1.9, 3.8);

  const thoraxHalfW = getLimbHalfWidthPx(ext, 'thorax', sw * 0.45);
  const waistHalfW = getLimbHalfWidthPx(ext, 'waist', sw * 0.34);
  const thighLHW = getLimbHalfWidthPx(ext, 'thighL', h * 0.24);
  const calfLHW = getLimbHalfWidthPx(ext, 'calfL', h * 0.16);
  const uArmLHW = getLimbHalfWidthPx(ext, 'upperArmL', h * 0.17);
  const fArmLHW = getLimbHalfWidthPx(ext, 'forearmL', h * 0.13);

  if (stage === 1) {
    // Stage 01: Vertical Suprasternal Notch Plumb, S-Curve Line of Action, Acromion/ASIS Bars & 12 Joint Circles
    strokes.push(
      makeDraftingStroke({
        id: 's1-plumb',
        anchors: [
          { x: p.sternalNotch.x, y: ext.skeleton.crownScreenY - h * 0.14 },
          { x: p.sternalNotch.x, y: ext.skeleton.soleScreenY },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.72,
        strokeWidth: 1.05,
        dashed: true,
        overshootPx: 0,
        wobblePx: 0.25,
        layer: 'underdrawing',
        t0: 0.0,
        t1: 0.18,
      })
    );

    strokes.push(
      makeRibbonStroke({
        id: 's1-loa',
        anchors: [
          p.crown,
          p.sternalNotch,
          p.ribCenter,
          p.waist,
          p.pelvisCenter,
          weightedKnee,
          weightedAnkle,
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.45,
        thinning: 0.6,
        wobblePx: 0.9,
        seed: 7,
        layer: 'structure',
        t0: 0.08,
        t1: 0.36,
      })
    );

    // Acromion-to-acromion shoulder bar & ASIS-to-ASIS pelvic bar
    strokes.push(
      makeDraftingStroke({
        id: 's1-shoulder-tilt',
        anchors: [p.shoulderR, p.sternalNotch, p.shoulderL],
        color: palette.amberAccentHex,
        pigment: 'amber',
        strokeWidth: 2.0,
        overshootPx: 6,
        seed: 11,
        layer: 'structure',
        t0: 0.28,
        t1: 0.44,
      }),
      makeDraftingStroke({
        id: 's1-hip-tilt',
        anchors: [p.asisR, p.pelvisCenter, p.asisL],
        color: palette.amberAccentHex,
        pigment: 'amber',
        strokeWidth: 2.0,
        overshootPx: 6,
        seed: 13,
        layer: 'structure',
        t0: 0.34,
        t1: 0.5,
      })
    );

    // Looms Cranial Oval + Brow/Centerline cross
    const headTilt =
      Math.atan2(p.chin.y - p.crown.y, p.chin.x - p.crown.x) - Math.PI / 2;
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's1-head-oval',
        cx: (p.crown.x + p.chin.x) * 0.5,
        cy: (p.crown.y + p.chin.y) * 0.5,
        rx: h * 0.34,
        ry: h * 0.5,
        rotRad: headTilt,
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.5,
        t0: 0.42,
        t1: 0.58,
      }),
      makeDraftingStroke({
        id: 's1-brow-cross',
        anchors: [
          { x: p.brow.x - h * 0.24, y: p.brow.y },
          { x: p.brow.x + h * 0.24, y: p.brow.y },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        strokeWidth: 0.95,
        overshootPx: 2,
        layer: 'underdrawing',
        t0: 0.48,
        t1: 0.6,
      })
    );

    // Straight Stick Bone Rods
    const limbChains: Array<{ id: string; pts: Pt2[]; t0: number; t1: number }> = [
      { id: 's1-arm-l', pts: [p.shoulderL, p.elbowL, p.wristL, p.fingertipL], t0: 0.54, t1: 0.74 },
      { id: 's1-arm-r', pts: [p.shoulderR, p.elbowR, p.wristR, p.fingertipR], t0: 0.58, t1: 0.78 },
      { id: 's1-leg-l', pts: [p.hipL, p.kneeL, p.ankleL, p.toeL], t0: 0.66, t1: 0.86 },
      { id: 's1-leg-r', pts: [p.hipR, p.kneeR, p.ankleR, p.toeR], t0: 0.7, t1: 0.9 },
    ];
    for (const ch of limbChains) {
      strokes.push(
        makeRibbonStroke({
          id: ch.id,
          anchors: ch.pts,
          color: palette.graphiteHex,
          pigment: 'graphite',
          size: strokeUnit,
          thinning: 0.42,
          wobblePx: 0.65,
          layer: 'structure',
          t0: ch.t0,
          t1: ch.t1,
        })
      );
    }

    // 12 Crisp Drafting Joint Circles
    const jointNodes: Pt2[] = [
      p.shoulderL,
      p.shoulderR,
      p.elbowL,
      p.elbowR,
      p.wristL,
      p.wristR,
      p.hipL,
      p.hipR,
      p.kneeL,
      p.kneeR,
      p.ankleL,
      p.ankleR,
    ];
    jointNodes.forEach((jn, idx) => {
      strokes.push(
        makeSearchingEllipseStroke({
          id: `s1-jnt-${idx}`,
          cx: jn.x,
          cy: jn.y,
          rx: clamp(h * 0.065, 3.8, 6.2),
          ry: clamp(h * 0.065, 3.8, 6.2),
          revolutions: 1.05,
          color: palette.graphiteHex,
          pigment: 'graphite',
          strokeWidth: 1.35,
          layer: 'structure',
          t0: 0.55 + idx * 0.02,
          t1: 0.72 + idx * 0.02,
        })
      );
    });

    // Rhythm arrow or Pinch/Flare Male vs Female + Stiff vs Flow corner compare
    if (femaleComparison) {
      strokes.push(
        makeCurvedArrowStroke({
          id: 's1-waist-pinch',
          from: { x: p.waist.x - waistHalfW - 22, y: p.waist.y },
          via: { x: p.waist.x - waistHalfW - 4, y: p.waist.y - 5 },
          to: { x: p.waist.x - waistHalfW * 0.7, y: p.waist.y },
          color: palette.amberAccentHex,
          pigment: 'amber',
          text: 'PINCH',
          textOffset: { x: -32, y: -12 },
          t0: 0.84,
          t1: 0.98,
        }),
        makeCurvedArrowStroke({
          id: 's1-iliac-flare',
          from: { x: p.waist.x + waistHalfW * 0.7, y: p.waist.y },
          via: { x: p.hipL.x + thighLHW + 8, y: p.hipL.y },
          to: { x: p.hipL.x + thighLHW + 18, y: p.hipL.y + 12 },
          color: palette.sanguineHex,
          pigment: 'sanguine',
          text: 'FLARE',
          textOffset: { x: 18, y: -6 },
          t0: 0.86,
          t1: 1.0,
        })
      );
    } else if (ext.skeleton.width >= 520) {
      // Compact X STIFF vs Check FLOW mini legend cleanly in upper right margin
      const figMaxX = env?.bboxMaxX ?? p.shoulderL.x;
      const cmpX = Math.min(ext.skeleton.width - 108, Math.max(figMaxX + 42, ext.skeleton.width * 0.68));
      const cmpY = Math.max(94, ext.skeleton.topY + h * 0.8);
      strokes.push(
        makeDraftingStroke({
          id: 's1-stiff-line',
          anchors: [
            { x: cmpX, y: cmpY },
            { x: cmpX, y: cmpY + 42 },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          strokeWidth: 1.15,
          overshootPx: 0,
          wobblePx: 0.1,
          layer: 'underdrawing',
          t0: 0.84,
          t1: 0.94,
        }),
        makeMicroLabelStroke({
          id: 's1-stiff-lbl',
          x: cmpX - 18,
          y: cmpY - 8,
          text: '✕ STIFF',
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          t0: 0.86,
          t1: 0.96,
        }),
        makeDraftingStroke({
          id: 's1-flow-s-line',
          anchors: [
            { x: cmpX + 50, y: cmpY },
            { x: cmpX + 43, y: cmpY + 14 },
            { x: cmpX + 56, y: cmpY + 29 },
            { x: cmpX + 49, y: cmpY + 42 },
          ],
          color: palette.sanguineHex,
          pigment: 'sanguine',
          strokeWidth: 1.6,
          overshootPx: 0,
          wobblePx: 0.3,
          layer: 'callout',
          t0: 0.88,
          t1: 0.98,
        }),
        makeMicroLabelStroke({
          id: 's1-flow-lbl',
          x: cmpX + 34,
          y: cmpY - 8,
          text: '✓ FLOW',
          color: palette.sanguineHex,
          pigment: 'sanguine',
          t0: 0.9,
          t1: 1.0,
        })
      );
    }
  } else if (stage === 2) {
    // Stage 02: Vertex-Accurate 0..8 Loomis Crown-to-Sole Ruler + Bammes Rib Egg + Handlebar Clavicles
    const figMinX = env?.bboxMinX ?? ext.skeleton.figureCenterX - sw;
    const rulerX = clamp(figMinX - 58, 16, Math.max(16, p.crown.x - sw * 0.95));
    const rulerTop = ext.skeleton.crownScreenY;
    const rulerBot = Math.max(ext.skeleton.soleScreenY, rulerTop + h * 5.2);
    const headUnit = (rulerBot - rulerTop) / 8;
    const labels = [
      'CROWN',
      'CHIN',
      'AXILLA',
      'NAVEL',
      'PUBIS',
      'THIGH',
      'KNEE',
      'SHIN',
      'SOLE',
    ];

    strokes.push(
      makeDraftingStroke({
        id: 's2-ruler-spine',
        anchors: [
          { x: rulerX, y: rulerTop },
          { x: rulerX, y: rulerBot },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        strokeWidth: 1.15,
        overshootPx: 4,
        wobblePx: 0.25,
        layer: 'underdrawing',
        t0: 0.0,
        t1: 0.16,
      })
    );
    for (let u = 0; u <= 8; u += 1) {
      const ty = rulerTop + headUnit * u;
      strokes.push(
        makeDraftingStroke({
          id: `s2-tick-${u}`,
          anchors: [
            { x: rulerX - 6, y: ty },
            { x: rulerX + 16, y: ty },
          ],
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          strokeWidth: u === 0 || u === 4 || u === 8 ? 1.45 : 0.95,
          overshootPx: 0,
          wobblePx: 0.2,
          layer: 'underdrawing',
          t0: 0.02 + u * 0.02,
          t1: 0.12 + u * 0.02,
        }),
        makeMicroLabelStroke({
          id: `s2-lbl-${u}`,
          x: rulerX + 20,
          y: ty - 2,
          text: `${u} ${labels[u]}`,
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          t0: 0.05 + u * 0.02,
          t1: 0.16 + u * 0.02,
        })
      );
    }

    // Cranial sphere + jaw wedge + Bammes Ribcage Egg + Costal Notch
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's2-cranium',
        cx: (p.crown.x + p.brow.x) * 0.5,
        cy: (p.crown.y + p.brow.y) * 0.52,
        rx: h * 0.36,
        ry: h * 0.38,
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        strokeWidth: 1.15,
        t0: 0.14,
        t1: 0.3,
      }),
      makeDraftingStroke({
        id: 's2-jaw-line',
        anchors: [p.brow, p.chin],
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.45,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.22,
        t1: 0.34,
      }),
      makeSearchingEllipseStroke({
        id: 's2-rib-egg',
        cx: p.ribCenter.x,
        cy: p.ribCenter.y,
        rx: thoraxHalfW * 1.04,
        ry: h * 0.72,
        rotRad: ext.skeleton.torsoAngleRad + Math.PI / 2,
        color: palette.sanguineHex,
        pigment: 'sanguine',
        strokeWidth: 1.45,
        t0: 0.3,
        t1: 0.48,
      }),
      makeDraftingStroke({
        id: 's2-costal-notch',
        anchors: [
          { x: p.costalArch.x - thoraxHalfW * 0.46, y: p.costalArch.y + h * 0.22 },
          mid2(p.sternalNotch, p.costalArch, 0.72),
          { x: p.costalArch.x + thoraxHalfW * 0.46, y: p.costalArch.y + h * 0.22 },
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        strokeWidth: 1.35,
        overshootPx: 2,
        layer: 'structure',
        t0: 0.4,
        t1: 0.56,
      })
    );

    // Handlebar Clavicles & Simplified Limbs clamped cleanly above soleScreenY
    strokes.push(
      makeRibbonStroke({
        id: 's2-clavicles',
        anchors: [
          p.shoulderR,
          mid2(p.shoulderR, p.sternalNotch, 0.55),
          p.sternalNotch,
          mid2(p.sternalNotch, p.shoulderL, 0.45),
          p.shoulderL,
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        size: strokeUnit * 0.95,
        thinning: 0.4,
        layer: 'structure',
        t0: 0.5,
        t1: 0.68,
      }),
      makeDraftingStroke({
        id: 's2-arms-simple-l',
        anchors: [p.shoulderL, p.elbowL, p.wristL, p.fingertipL],
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.45,
        overshootPx: 2,
        layer: 'structure',
        t0: 0.66,
        t1: 0.84,
      }),
      makeDraftingStroke({
        id: 's2-arms-simple-r',
        anchors: [p.shoulderR, p.elbowR, p.wristR, p.fingertipR],
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.45,
        overshootPx: 2,
        layer: 'structure',
        t0: 0.68,
        t1: 0.86,
      }),
      makeDraftingStroke({
        id: 's2-legs-simple-l',
        anchors: [p.hipL, p.kneeL, p.ankleL, p.toeL],
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.45,
        overshootPx: 0,
        layer: 'structure',
        t0: 0.76,
        t1: 0.94,
      }),
      makeDraftingStroke({
        id: 's2-legs-simple-r',
        anchors: [p.hipR, p.kneeR, p.ankleR, p.toeR],
        color: palette.graphiteHex,
        pigment: 'graphite',
        strokeWidth: 1.45,
        overshootPx: 0,
        layer: 'structure',
        t0: 0.78,
        t1: 0.96,
      })
    );
  } else if (stage === 3) {
    // Stage 03: Structural Skeleton Landmarks (Costal Arch, Downward-V Inguinal Line, Radius/Ulna Cross, Q-Angle, Malleoli)
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's3-ghost-rib',
        cx: p.ribCenter.x,
        cy: p.ribCenter.y,
        rx: thoraxHalfW * 0.96,
        ry: h * 0.68,
        rotRad: ext.skeleton.torsoAngleRad + Math.PI / 2,
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.24,
        strokeWidth: 0.9,
        t0: 0.0,
        t1: 0.2,
      })
    );

    const archSpan = thoraxHalfW * 0.56;
    const pubisPt: Pt2 = {
      x: p.pelvisCenter.x,
      y: p.pelvisCenter.y + h * 0.26,
    };
    strokes.push(
      makeRibbonStroke({
        id: 's3-costal-arch',
        anchors: [
          { x: p.costalArch.x - archSpan, y: p.costalArch.y + h * 0.24 },
          mid2(p.sternalNotch, p.costalArch, 0.72),
          { x: p.costalArch.x + archSpan, y: p.costalArch.y + h * 0.24 },
        ],
        color: palette.boneHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.15,
        layer: 'structure',
        t0: 0.16,
        t1: 0.36,
      }),
      // Anatomically true Downward-V Inguinal Line (ASIS -> lower Pubic Symphysis -> ASIS)
      makeRibbonStroke({
        id: 's3-inguinal-v',
        anchors: [p.asisR, pubisPt, p.asisL],
        color: palette.boneHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.1,
        layer: 'structure',
        t0: 0.28,
        t1: 0.48,
      })
    );

    // Forearm Radius (Sanguine) crossing over stationary Ulna (Col-Erase Blue)
    const ulnaShaft = [p.elbowL, lerpPt(p.elbowL, p.wristL, 1.0)];
    const rOff = clamp(fArmLHW * 0.52, 4.5, 11);
    const radiusMidA = offsetPerp(p.elbowL, p.wristL, 0.18, -rOff);
    const radiusMidB = offsetPerp(p.elbowL, p.wristL, 0.78, rOff);
    strokes.push(
      makeDraftingStroke({
        id: 's3-ulna-l',
        anchors: ulnaShaft,
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        strokeWidth: 1.55,
        overshootPx: 2,
        layer: 'structure',
        t0: 0.42,
        t1: 0.62,
      }),
      makeRibbonStroke({
        id: 's3-radius-cross-l',
        anchors: [p.elbowL, radiusMidA, radiusMidB, p.wristL],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.1,
        layer: 'structure',
        t0: 0.48,
        t1: 0.7,
      }),
      makeCurvedArrowStroke({
        id: 's3-radius-callout',
        from: offsetPerp(p.elbowL, p.wristL, 0.44, -rOff * 1.8),
        via: offsetPerp(p.elbowL, p.wristL, 0.56, rOff * 0.8),
        to: offsetPerp(p.elbowL, p.wristL, 0.68, rOff * 2.1),
        color: palette.amberAccentHex,
        pigment: 'amber',
        text: 'RADIUS X',
        textOffset: { x: 16, y: -6 },
        t0: 0.62,
        t1: 0.8,
      })
    );

    // Femoral Q-Angle + Anterior Tibial S-Crest + High-In / Low-Out Malleolus Bar
    strokes.push(
      makeRibbonStroke({
        id: 's3-femur-q-l',
        anchors: [
          offsetPerp(p.hipL, p.kneeL, 0.08, -thighLHW * 0.68),
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.5, calfLHW * 0.18),
          p.ankleL,
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.05,
        layer: 'structure',
        t0: 0.68,
        t1: 0.88,
      }),
      makeDraftingStroke({
        id: 's3-malleolus-step',
        anchors: [
          { x: p.ankleL.x - calfLHW * 0.78, y: p.ankleL.y - h * 0.045 },
          { x: p.ankleL.x + calfLHW * 0.78, y: p.ankleL.y + h * 0.045 },
        ],
        color: palette.amberAccentHex,
        pigment: 'amber',
        strokeWidth: 1.7,
        overshootPx: 3,
        layer: 'callout',
        t0: 0.82,
        t1: 0.96,
      }),
      makeMicroLabelStroke({
        id: 's3-malleolus-lbl',
        x: p.ankleL.x + calfLHW * 0.95,
        y: p.ankleL.y + 4,
        text: 'HI-IN / LO-OUT',
        color: palette.amberAccentHex,
        pigment: 'amber',
        t0: 0.86,
        t1: 1.0,
      })
    );
  } else if (stage === 4) {
    // Stage 04: Robo-Bean Twist + Front-Half Elliptical Limb Contours + Straight/Curved & Hand/Foot Guides
    if (focusLandmark !== 'arm-hand' && focusLandmark !== 'leg-foot') {
      strokes.push(
        makeRibbonStroke({
          id: 's4-robobean-twist',
          anchors: [p.sternalNotch, p.ribCenter, p.waist, p.pelvisCenter],
          color: palette.amberAccentHex,
          pigment: 'amber',
          size: strokeUnit * 1.15,
          layer: 'structure',
          t0: 0.4,
          t1: 0.62,
        })
      );
    }

    const addFrontContourArc = (
      id: string,
      a: AtelierProjectedPoint,
      b: AtelierProjectedPoint,
      t: number,
      widthPx: number,
      t0: number,
      t1: number
    ) => {
      const c = lerpPt(a, b, t);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      // Bow toward whichever endpoint has greater depth so foreshortening reads true
      const bowTowardDistal = a.depth <= b.depth;
      const startAng = bowTowardDistal ? -Math.PI * 0.45 : Math.PI * 0.55;
      const endAng = bowTowardDistal ? Math.PI * 0.45 : Math.PI * 1.45;
      strokes.push(
        makeSearchingEllipseStroke({
          id,
          cx: c.x,
          cy: c.y,
          rx: widthPx * 0.42,
          ry: widthPx,
          rotRad: ang,
          startAngleRad: startAng,
          endAngleRad: endAng,
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          strokeWidth: 1.15,
          t0,
          t1,
        })
      );
    };

    if (focusLandmark !== 'leg-foot' && focusLandmark !== 'head-neck') {
      addFrontContourArc('s4-ring-uarm-l', p.shoulderL, p.elbowL, 0.36, uArmLHW, 0.5, 0.65);
      addFrontContourArc('s4-ring-uarm-l2', p.shoulderL, p.elbowL, 0.72, uArmLHW * 0.9, 0.54, 0.69);
      addFrontContourArc('s4-ring-larm-l', p.elbowL, p.wristL, 0.46, fArmLHW, 0.58, 0.74);
    }
    if (focusLandmark !== 'arm-hand' && focusLandmark !== 'head-neck') {
      addFrontContourArc('s4-ring-thigh-l', p.hipL, p.kneeL, 0.38, thighLHW, 0.62, 0.78);
      addFrontContourArc('s4-ring-thigh-l2', p.hipL, p.kneeL, 0.72, thighLHW * 0.85, 0.66, 0.82);
      addFrontContourArc('s4-ring-calf-r', p.kneeR, p.ankleR, 0.38, calfLHW, 0.7, 0.86);

      // Straight vs Curved rhythm highlights on leg outer contour
      strokes.push(
        makeDraftingStroke({
          id: 's4-straight-shin',
          anchors: [
            offsetPerp(p.kneeL, p.ankleL, 0.1, thighLHW * 0.35),
            offsetPerp(p.kneeL, p.ankleL, 0.9, calfLHW * 0.55),
          ],
          color: palette.graphiteHex,
          pigment: 'graphite',
          strokeWidth: 1.9,
          overshootPx: 3,
          layer: 'structure',
          t0: 0.72,
          t1: 0.88,
        }),
        makeMicroLabelStroke({
          id: 's4-straight-lbl',
          x: p.kneeL.x + thighLHW * 0.7,
          y: lerpPt(p.kneeL, p.ankleL, 0.35).y,
          text: 'STRAIGHT / CURVE',
          color: palette.graphiteHex,
          pigment: 'graphite',
          t0: 0.78,
          t1: 0.94,
        })
      );
    }

    if (focusLandmark === 'arm-hand') {
      const kStart = lerpPt(p.wristR, p.fingertipR, 0.48);
      const kHalf = lerpPt(kStart, p.fingertipR, 0.5);
      const kThreeQuarter = lerpPt(kStart, p.fingertipR, 0.75);
      strokes.push(
        makeDraftingStroke({
          id: 's4-phalanx-12',
          anchors: [
            offsetPerp(kStart, p.fingertipR, 0.5, -10),
            offsetPerp(kStart, p.fingertipR, 0.5, 10),
          ],
          color: palette.sanguineHex,
          pigment: 'sanguine',
          strokeWidth: 1.8,
          overshootPx: 2,
          layer: 'callout',
          t0: 0.82,
          t1: 0.94,
        }),
        makeDraftingStroke({
          id: 's4-phalanx-14',
          anchors: [
            offsetPerp(kStart, p.fingertipR, 0.75, -8),
            offsetPerp(kStart, p.fingertipR, 0.75, 8),
          ],
          color: palette.sanguineHex,
          pigment: 'sanguine',
          strokeWidth: 1.6,
          overshootPx: 2,
          layer: 'callout',
          t0: 0.86,
          t1: 0.98,
        }),
        makeMicroLabelStroke({
          id: 's4-phalanx-lbl',
          x: (kHalf.x + kThreeQuarter.x) * 0.5 + 14,
          y: (kHalf.y + kThreeQuarter.y) * 0.5,
          text: '1/2·1/4·1/4',
          color: palette.amberAccentHex,
          pigment: 'amber',
          t0: 0.88,
          t1: 1.0,
        })
      );
    }

    if (focusLandmark === 'leg-foot') {
      strokes.push(
        makeMicroLabelStroke({
          id: 's4-foot-4pt-lbl',
          x: p.toeL.x + 14,
          y: p.ankleL.y - 6,
          text: '4-PART WEDGE',
          color: palette.amberAccentHex,
          pigment: 'amber',
          t0: 0.86,
          t1: 1.0,
        })
      );
    }
  } else if (stage === 5) {
    // Stage 05: Closed Functional Muscle Cushions wrapping outer silhouette + PULL/STRETCH arrows
    const shEdgeL = { x: p.shoulderL.x + uArmLHW * 0.85, y: p.shoulderL.y };
    const shEdgeR = { x: p.shoulderR.x - uArmLHW * 0.85, y: p.shoulderR.y };
    strokes.push(
      makeClosedLoopContour({
        id: 's5-delt-cushion-l',
        pts: [
          p.clavicleL,
          { x: shEdgeL.x + 4, y: p.shoulderL.y + h * 0.08 },
          offsetPerp(p.shoulderL, p.elbowL, 0.42, uArmLHW * 0.4),
          lerpPt(p.shoulderL, p.elbowL, 0.25),
        ],
        color: palette.flexorHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.2,
        layer: 'muscle',
        t0: 0.06,
        t1: 0.28,
      }),
      makeClosedLoopContour({
        id: 's5-delt-cushion-r',
        pts: [
          p.clavicleR,
          { x: shEdgeR.x - 4, y: p.shoulderR.y + h * 0.08 },
          offsetPerp(p.shoulderR, p.elbowR, 0.42, -uArmLHW * 0.4),
          lerpPt(p.shoulderR, p.elbowR, 0.25),
        ],
        color: palette.flexorHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.2,
        layer: 'muscle',
        t0: 0.1,
        t1: 0.32,
      }),
      makeClosedLoopContour({
        id: 's5-pec-cushion-l',
        pts: [
          p.sternalNotch,
          { x: p.ribCenter.x + thoraxHalfW * 0.55, y: p.sternalNotch.y + h * 0.12 },
          lerpPt(p.shoulderL, p.elbowL, 0.28),
          { x: p.ribCenter.x, y: p.ribCenter.y + h * 0.04 },
        ],
        color: palette.flexorHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.15,
        layer: 'muscle',
        t0: 0.22,
        t1: 0.44,
      }),
      makeClosedLoopContour({
        id: 's5-brachio-l',
        pts: [
          lerpPt(p.shoulderL, p.elbowL, 0.72),
          offsetPerp(p.elbowL, p.wristL, 0.22, fArmLHW * 1.05),
          p.wristL,
          offsetPerp(p.elbowL, p.wristL, 0.35, -fArmLHW * 0.35),
        ],
        color: palette.spiralHex,
        pigment: 'amber',
        size: strokeUnit * 1.1,
        layer: 'muscle',
        t0: 0.36,
        t1: 0.58,
      }),
      makeClosedLoopContour({
        id: 's5-quad-cushion-l',
        pts: [
          p.asisL,
          offsetPerp(p.hipL, p.kneeL, 0.44, thighLHW * 0.95),
          p.kneeL,
          offsetPerp(p.hipL, p.kneeL, 0.5, -thighLHW * 0.55),
        ],
        color: palette.extensorHex,
        pigment: 'blue',
        size: strokeUnit * 1.2,
        layer: 'muscle',
        t0: 0.5,
        t1: 0.72,
      }),
      makeClosedLoopContour({
        id: 's5-calf-cushion-l',
        pts: [
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.28, -calfLHW * 0.98),
          lerpPt(p.kneeL, p.ankleL, 0.62),
          offsetPerp(p.kneeL, p.ankleL, 0.3, calfLHW * 0.65),
        ],
        color: palette.extensorHex,
        pigment: 'blue',
        size: strokeUnit * 1.1,
        layer: 'muscle',
        t0: 0.64,
        t1: 0.84,
      })
    );

    strokes.push(
      makeCurvedArrowStroke({
        id: 's5-pull-arrow',
        from: lerpPt(p.shoulderL, p.elbowL, 0.32),
        via: offsetPerp(p.shoulderL, p.elbowL, 0.1, uArmLHW * 1.5),
        to: p.clavicleL,
        color: palette.amberAccentHex,
        pigment: 'amber',
        text: 'PULL',
        textOffset: { x: 14, y: -8 },
        t0: 0.76,
        t1: 0.92,
      }),
      makeCurvedArrowStroke({
        id: 's5-stretch-arrow',
        from: p.ribCenter,
        via: { x: p.waist.x - waistHalfW - 14, y: p.waist.y },
        to: p.asisR,
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        text: 'STRETCH',
        textOffset: { x: -34, y: 0 },
        t0: 0.82,
        t1: 1.0,
      })
    );
  } else if (stage === 6) {
    // Stage 06: Weighted Hard-Bone Graphite + White-Chalk Highlights vs Firm Muscle & Tendon Flats
    strokes.push(
      // Crisp Dark Ink Bone Flats + White Chalk Subcutaneous Ridge Highlights
      makeRibbonStroke({
        id: 's6-clav-hard-ink',
        anchors: [p.shoulderR, p.sternalNotch, p.shoulderL],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.35,
        thinning: 0.45,
        layer: 'structure',
        t0: 0.04,
        t1: 0.24,
      }),
      makeDraftingStroke({
        id: 's6-clav-chalk',
        anchors: [
          mid2(p.sternalNotch, p.clavicleL, 0.3),
          p.clavicleL,
          mid2(p.clavicleL, p.shoulderL, 0.65),
        ],
        color: palette.whiteChalkHex,
        pigment: 'white-chalk',
        opacity: 0.95,
        strokeWidth: 1.85,
        overshootPx: 0,
        layer: 'callout',
        t0: 0.14,
        t1: 0.32,
      }),
      makeRibbonStroke({
        id: 's6-t-delt-biceps-l',
        anchors: [
          p.clavicleL,
          offsetPerp(p.shoulderL, p.elbowL, 0.14, uArmLHW * 0.95),
          lerpPt(p.shoulderL, p.elbowL, 0.45),
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.2,
        thinning: 0.65,
        layer: 'structure',
        t0: 0.22,
        t1: 0.46,
      }),
      makeRibbonStroke({
        id: 's6-brachio-chain',
        anchors: [
          lerpPt(p.shoulderL, p.elbowL, 0.68),
          offsetPerp(p.elbowL, p.wristL, 0.24, fArmLHW * 0.98),
          lerpPt(p.elbowL, p.wristL, 0.85),
          p.wristL,
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.15,
        thinning: 0.6,
        layer: 'structure',
        t0: 0.38,
        t1: 0.64,
      }),
      makeRibbonStroke({
        id: 's6-shin-crest',
        anchors: [
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.45, calfLHW * 0.38),
          p.ankleL,
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.25,
        thinning: 0.42,
        layer: 'structure',
        t0: 0.54,
        t1: 0.78,
      }),
      makeDraftingStroke({
        id: 's6-patella-chalk',
        anchors: [
          { x: p.kneeL.x - calfLHW * 0.28, y: p.kneeL.y - h * 0.05 },
          { x: p.kneeL.x + calfLHW * 0.28, y: p.kneeL.y - h * 0.05 },
        ],
        color: palette.whiteChalkHex,
        pigment: 'white-chalk',
        opacity: 0.92,
        strokeWidth: 1.85,
        overshootPx: 0,
        layer: 'callout',
        t0: 0.64,
        t1: 0.82,
      }),
      makeDraftingStroke({
        id: 's6-soft-fold',
        anchors: [
          { x: p.hipR.x - thighLHW * 0.75, y: p.hipR.y + h * 0.06 },
          { x: p.hipR.x - thighLHW * 0.3, y: p.hipR.y + h * 0.16 },
        ],
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        opacity: 0.7,
        strokeWidth: 1.0,
        dashed: true,
        overshootPx: 0,
        layer: 'underdrawing',
        t0: 0.72,
        t1: 0.9,
      })
    );

    strokes.push(
      makeMicroLabelStroke({
        id: 's6-hard-bone',
        x: p.clavicleL.x + 12,
        y: p.clavicleL.y - 12,
        text: 'HARD BONE',
        color: palette.amberAccentHex,
        pigment: 'amber',
        t0: 0.74,
        t1: 0.9,
      }),
      makeMicroLabelStroke({
        id: 's6-tendon-lbl',
        x: p.elbowL.x + fArmLHW + 10,
        y: lerpPt(p.elbowL, p.wristL, 0.28).y,
        text: 'TENDON / MUSCLE',
        color: palette.graphiteHex,
        pigment: 'graphite',
        t0: 0.8,
        t1: 0.95,
      }),
      makeMicroLabelStroke({
        id: 's6-soft-fat',
        x: p.hipR.x - thighLHW - 36,
        y: p.hipR.y + 18,
        text: 'SOFT FOLD',
        color: palette.colEraseBlueHex,
        pigment: 'blue',
        t0: 0.84,
        t1: 1.0,
      })
    );
  } else {
    // Stage 07: Closed Interlocking Mitch Leeuwe Graphic Muscles Pinned Strictly to Thorax & Bony Landmarks
    const flare =
      exaggerationStyle === 'heroic-v'
        ? 1.24
        : exaggerationStyle === 'powerhouse'
          ? 1.36
          : 0.92;
    const taper =
      exaggerationStyle === 'heroic-v'
        ? 0.82
        : exaggerationStyle === 'powerhouse'
          ? 1.08
          : 0.74;

    const pinPts: Pt2[] = [p.c7, p.sternalNotch, p.asisL, p.asisR, p.kneeL, p.ankleL];
    pinPts.forEach((pt, idx) => {
      strokes.push(
        makeSearchingEllipseStroke({
          id: `s7-pin-${idx}`,
          cx: pt.x,
          cy: pt.y,
          rx: 4.2,
          ry: 4.2,
          revolutions: 1.05,
          color: palette.colEraseBlueHex,
          pigment: 'blue',
          strokeWidth: 1.15,
          t0: 0.0,
          t1: 0.16,
        })
      );
    });

    // Anchor Lats cleanly on lateral ribcage axilla (NEVER shoulder/elbow in open air)
    const axillaL: Pt2 = {
      x: p.ribCenter.x + thoraxHalfW * 0.98,
      y: lerpPt(p.sternalNotch, p.ribCenter, 0.45).y,
    };
    const axillaR: Pt2 = {
      x: p.ribCenter.x - thoraxHalfW * 0.98,
      y: lerpPt(p.sternalNotch, p.ribCenter, 0.45).y,
    };

    strokes.push(
      // Closed Cannonball Deltoids
      makeClosedLoopContour({
        id: 's7-heroic-delt-l',
        pts: [
          p.clavicleL,
          offsetPerp(p.shoulderL, p.elbowL, 0.1, uArmLHW * 1.22 * flare),
          lerpPt(p.shoulderL, p.elbowL, 0.44),
          { x: axillaL.x, y: p.shoulderL.y + h * 0.14 },
        ],
        color: palette.amberAccentHex,
        pigment: 'amber',
        size: strokeUnit * 1.45,
        layer: 'structure',
        t0: 0.12,
        t1: 0.36,
      }),
      makeClosedLoopContour({
        id: 's7-heroic-delt-r',
        pts: [
          p.clavicleR,
          offsetPerp(p.shoulderR, p.elbowR, 0.1, -uArmLHW * 1.22 * flare),
          lerpPt(p.shoulderR, p.elbowR, 0.44),
          { x: axillaR.x, y: p.shoulderR.y + h * 0.14 },
        ],
        color: palette.amberAccentHex,
        pigment: 'amber',
        size: strokeUnit * 1.45,
        layer: 'structure',
        t0: 0.16,
        t1: 0.4,
      }),
      // Sculpted angular pectoral underlines sweeping cleanly beneath deltoids
      makeRibbonStroke({
        id: 's7-pec-plate-l',
        anchors: [
          mid2(p.sternalNotch, p.ribCenter, 0.65),
          { x: p.ribCenter.x + thoraxHalfW * 0.62, y: p.ribCenter.y + h * 0.04 },
          { x: axillaL.x, y: p.shoulderL.y + h * 0.14 },
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.2,
        thinning: 0.52,
        layer: 'structure',
        t0: 0.24,
        t1: 0.44,
      }),
      makeRibbonStroke({
        id: 's7-pec-plate-r',
        anchors: [
          mid2(p.sternalNotch, p.ribCenter, 0.65),
          { x: p.ribCenter.x - thoraxHalfW * 0.62, y: p.ribCenter.y + h * 0.04 },
          { x: axillaR.x, y: p.shoulderR.y + h * 0.14 },
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.2,
        thinning: 0.52,
        layer: 'structure',
        t0: 0.28,
        t1: 0.48,
      }),
      // Sweeping V-Taper Lat Wing anchored strictly on lateral thorax -> waist -> ASIS
      makeRibbonStroke({
        id: 's7-v-lat-l',
        anchors: [
          axillaL,
          { x: p.ribCenter.x + thoraxHalfW * 1.04 * flare, y: p.ribCenter.y + h * 0.02 },
          { x: p.waist.x + waistHalfW * taper * 0.92, y: p.waist.y },
          p.asisL,
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.25,
        thinning: 0.58,
        layer: 'structure',
        t0: 0.36,
        t1: 0.62,
      }),
      makeRibbonStroke({
        id: 's7-v-lat-r',
        anchors: [
          axillaR,
          { x: p.ribCenter.x - thoraxHalfW * 1.04 * flare, y: p.ribCenter.y + h * 0.02 },
          { x: p.waist.x - waistHalfW * taper * 0.92, y: p.waist.y },
          p.asisR,
        ],
        color: palette.graphiteHex,
        pigment: 'graphite',
        size: strokeUnit * 1.25,
        thinning: 0.58,
        layer: 'structure',
        t0: 0.4,
        t1: 0.66,
      }),
      // Sweeping Calf & Forearm Silhouette Curves along sampled bounds
      makeRibbonStroke({
        id: 's7-calf-sweep-l',
        anchors: [
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.28, -calfLHW * 1.18 * flare),
          p.ankleL,
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.35,
        thinning: 0.68,
        layer: 'muscle',
        t0: 0.56,
        t1: 0.82,
      }),
      makeRibbonStroke({
        id: 's7-forearm-sweep-l',
        anchors: [
          p.elbowL,
          offsetPerp(p.elbowL, p.wristL, 0.26, fArmLHW * 1.18 * flare),
          p.wristL,
        ],
        color: palette.sanguineHex,
        pigment: 'sanguine',
        size: strokeUnit * 1.25,
        thinning: 0.65,
        layer: 'muscle',
        t0: 0.66,
        t1: 0.9,
      }),
      makeMicroLabelStroke({
        id: 's7-bms-lbl',
        x: p.ribCenter.x + thoraxHalfW * 1.18 * flare,
        y: p.ribCenter.y - 10,
        text: 'BIG · MED · SML',
        color: palette.amberAccentHex,
        pigment: 'amber',
        t0: 0.82,
        t1: 0.98,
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
