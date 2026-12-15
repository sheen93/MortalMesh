import getStroke from 'perfect-freehand';
import type {
  AtelierDraftsmanFrame,
  AtelierExaggerationStyle,
  AtelierFocusLandmark,
  AtelierProjectedPoint,
  AtelierSkeletonProjection,
  AtelierStageNumber,
  HairlineFacePolygon,
  HairlineOccludedSolid,
  HumanDraftsmanStroke,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';
import type { PoseBridge, Vec3Tuple } from '@/types/poseIO';

type Vec3 = [number, number, number];
type Pt2 = { x: number; y: number };

const BOX_FACES: ReadonlyArray<{
  role: HairlineFacePolygon['tone'];
  idx: readonly [number, number, number, number];
}> = [
  { role: 'plate', idx: [0, 1, 2, 3] }, // Front (+Z)
  { role: 'plate-side', idx: [4, 7, 6, 5] }, // Back (-Z)
  { role: 'plate-side', idx: [1, 5, 6, 2] }, // Right/Left side (+X)
  { role: 'plate-side', idx: [4, 0, 3, 7] }, // Opposite side (-X)
  { role: 'plate-top', idx: [3, 2, 6, 7] }, // Top (+Y)
  { role: 'plate-side', idx: [4, 5, 1, 0] }, // Bottom (-Y)
];

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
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
  const t = clamp01((value - inMin) / (inMax - inMin));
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
    offset(-halfWBottom, -halfH, fBot), // 0: bot-left-front
    offset(halfWBottom, -halfH, fBot), // 1: bot-right-front
    offset(halfWTop, halfH, halfDTop), // 2: top-right-front
    offset(-halfWTop, halfH, halfDTop), // 3: top-left-front
    offset(-halfWBottom, -halfH, -halfDBottom), // 4: bot-left-back
    offset(halfWBottom, -halfH, -halfDBottom), // 5: bot-right-back
    offset(halfWTop, halfH, -halfDTop), // 6: top-right-back
    offset(-halfWTop, halfH, -halfDTop), // 7: top-left-back
  ];
}

export interface AtelierExtendedProjection {
  skeleton: AtelierSkeletonProjection;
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

  const crownW = add3(headW, scale3(headUp, 0.165));
  const browW = add3(headW, add3(scale3(headUp, 0.03), scale3(headFwd, 0.095)));
  const chinW = add3(
    lerp3(neckW, headW, 0.32),
    scale3(headFwd, 0.088)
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
      add3(scale3(pelvisUp, 0.04), scale3(pelvisFwd, 0.09))
    )
  );
  const asisRW = add3(
    pelvisW,
    add3(
      scale3(pelvisLR, -0.128),
      add3(scale3(pelvisUp, 0.04), scale3(pelvisFwd, 0.09))
    )
  );

  const footFwdL = norm3(sub3(ballLW, ankleL), torsoFwd);
  const footFwdR = norm3(sub3(ballRW, ankleR), torsoFwd);
  const heelLW = add3(ankleL, add3(scale3(footFwdL, -0.052), [0, -0.032, 0]));
  const heelRW = add3(ankleR, add3(scale3(footFwdR, -0.052), [0, -0.032, 0]));
  const toeLW = add3(ballLW, scale3(footFwdL, 0.062));
  const toeRW = add3(ballRW, scale3(footFwdR, 0.062));

  // Build world-space 3D solids so Stages 2 & 4 have true perspective & back-face occlusion
  const headCenter = lerp3(chinW, crownW, 0.52);
  const headBoxW = buildBoxWorldVertices(
    headCenter,
    headRight,
    headUp,
    headFwd,
    0.062,
    0.076,
    0.105,
    0.078,
    0.092
  );
  const ribCenterBox = add3(ribCenterW, scale3(torsoFwd, 0.01));
  const ribBoxW = buildBoxWorldVertices(
    ribCenterBox,
    shoulderLR,
    upBody,
    torsoFwd,
    0.122,
    0.155,
    0.155,
    0.095,
    0.108,
    0.08
  );
  const pelvisCenterBox = add3(
    lerp3(pelvisW, waistW, 0.35),
    scale3(pelvisFwd, 0.015)
  );
  const pelvisBoxW = buildBoxWorldVertices(
    pelvisCenterBox,
    pelvisLR,
    pelvisUp,
    pelvisFwd,
    0.115,
    0.138,
    0.082,
    0.078,
    0.092,
    0.26
  );

  const handDirR = norm3(sub3(tipR, wrR), [0, -1, 0]);
  const armAxisR = norm3(sub3(wrR, elR), [0, -1, 0]);
  const palmFwdR = norm3(cross3(handDirR, torsoFwd), [1, 0, 0]);
  const palmSideR = norm3(cross3(palmFwdR, handDirR), torsoFwd);
  const palmCenterR = lerp3(wrR, tipR, 0.42);
  const palmBoxRW = buildBoxWorldVertices(
    palmCenterR,
    palmFwdR,
    handDirR,
    palmSideR,
    0.034,
    0.038,
    0.048,
    0.015,
    0.012
  );

  const buildFootBox = (
    ankle: Vec3,
    heel: Vec3,
    toe: Vec3,
    sideSign: number
  ): Vec3[] => {
    const fFwd = norm3(sub3(toe, heel), torsoFwd);
    const fUp: Vec3 = [0, 1, 0];
    const fRight = norm3(
      cross3(fUp, fFwd),
      scale3(pelvisLR, sideSign)
    );
    const c = lerp3(heel, toe, 0.52);
    return buildBoxWorldVertices(
      [c[0], (ankle[1] + heel[1]) * 0.5, c[2]],
      fRight,
      fUp,
      fFwd,
      0.045,
      0.032,
      0.038,
      0.112,
      0.075,
      0.12
    );
  };
  const footBoxLW = buildFootBox(ankleL, heelLW, toeLW, 1);
  const footBoxRW = buildFootBox(ankleR, heelRW, toeRW, -1);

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

  // Keep reference variable used for subtle forearm cross hints if extended
  void armAxisR;

  const pushBox = (prefix: string, verts: Vec3[]) => {
    verts.forEach((v, idx) => {
      namedList.push({ id: `${prefix}:${idx}`, worldPos: v });
    });
  };
  pushBox('headBox', headBoxW);
  pushBox('ribBox', ribBoxW);
  pushBox('pelvisBox', pelvisBoxW);
  pushBox('palmBoxR', palmBoxRW);
  pushBox('footWedgeL', footBoxLW);
  pushBox('footWedgeR', footBoxRW);

  const projected = poseBridge.projectWorldPoints(namedList, flipHorizontal);
  const byId = new Map<string, AtelierProjectedPoint>();
  for (const p of projected) {
    byId.set(p.id, {
      id: p.id,
      x: p.screenX * viewportWidth,
      y: p.screenY * viewportHeight,
      depth: typeof p.depth === 'number' ? p.depth : 5,
      visible: p.visible,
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

  const getBoxPts = (prefix: string): AtelierProjectedPoint[] =>
    Array.from({ length: 8 }, (_, idx) => getP(`${prefix}:${idx}`));

  const crown = getP('crown');
  const chin = getP('chin');
  const shoulderL = getP('shoulderL');
  const shoulderR = getP('shoulderR');
  const hipL = getP('hipL');
  const hipR = getP('hipR');
  const heelL = getP('heelL');
  const heelR = getP('heelR');
  const toeL = getP('toeL');
  const toeR = getP('toeR');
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
  const topY = Math.min(crown.y, ribCenter.y);
  const bottomY = Math.max(heelL.y, heelR.y, toeL.y, toeR.y);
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
    solidVertices: {
      headBox: getBoxPts('headBox'),
      ribBox: getBoxPts('ribBox'),
      pelvisBox: getBoxPts('pelvisBox'),
      palmBoxR: getBoxPts('palmBoxR'),
      footWedgeL: getBoxPts('footWedgeL'),
      footWedgeR: getBoxPts('footWedgeR'),
    },
  };
}

function getThemePalette(studioTheme: StudioThemeId) {
  if (studioTheme === 'light') {
    return {
      plateFill: '#F4EFE4',
      plateSideFill: '#E6DFCF',
      plateTopFill: '#FAF7F0',
      graphiteHex: '#18181B',
      colEraseBlueHex: '#1F5FA8',
      sanguineHex: '#A64532',
      amberAccentHex: '#B45309',
      flexorHex: '#B84B2A',
      extensorHex: '#2D527A',
      spiralHex: '#A36D1C',
      boneHex: '#A14735',
      labelBg: 'rgba(250, 249, 245, 0.92)',
    };
  }
  return {
    plateFill: studioTheme === 'dark' ? '#191C22' : '#2E343E',
    plateSideFill: studioTheme === 'dark' ? '#111318' : '#232830',
    plateTopFill: studioTheme === 'dark' ? '#232831' : '#3A414D',
    graphiteHex: '#F2EAD8',
    colEraseBlueHex: '#5CA5EB',
    sanguineHex: '#E0775E',
    amberAccentHex: '#E5A93C',
    flexorHex: '#E07A57',
    extensorHex: '#689BD1',
    spiralHex: '#E0A84B',
    boneHex: '#F2A089',
    labelBg: 'rgba(17, 18, 22, 0.88)',
  };
}

function buildOccludedBoxSolid(
  id: string,
  verts: readonly AtelierProjectedPoint[],
  strokeColor: string,
  strokeWidth: number,
  t0: number,
  t1: number,
  withHatch = false
): HairlineOccludedSolid | null {
  if (verts.length < 8 || verts.some((v) => !v.visible)) return null;
  const faces: HairlineFacePolygon[] = [];
  for (let fIdx = 0; fIdx < BOX_FACES.length; fIdx += 1) {
    const f = BOX_FACES[fIdx];
    const pts = f.idx.map((idx) => verts[idx]);
    const avgDepth =
      (pts[0].depth + pts[1].depth + pts[2].depth + pts[3].depth) / 4;
    const polyPts: Pt2[] = pts.map((p) => ({ x: p.x, y: p.y }));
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
  faces.sort((a, b) => b.depth - a.depth);
  const averageDepth =
    verts.reduce((acc, v) => acc + v.depth, 0) / verts.length;
  return { id, averageDepth, faces, t0, t1 };
}

export function renderOccludedHairlineSolids(params: {
  ext: AtelierExtendedProjection;
  stage: AtelierStageNumber;
  studioTheme: StudioThemeId;
  focusLandmark: AtelierFocusLandmark;
}): HairlineOccludedSolid[] {
  const { ext, stage, studioTheme, focusLandmark } = params;
  if (stage !== 2 && stage !== 4) return [];
  const palette = getThemePalette(studioTheme);
  const strokeColor =
    stage === 2 ? palette.colEraseBlueHex : palette.graphiteHex;
  const sw = stage === 2 ? 1.1 : 1.45;
  const solids: HairlineOccludedSolid[] = [];

  const maybeAdd = (s: HairlineOccludedSolid | null) => {
    if (s) solids.push(s);
  };

  if (stage === 2) {
    maybeAdd(
      buildOccludedBoxSolid(
        'solid-rib-s2',
        ext.solidVertices.ribBox,
        strokeColor,
        sw,
        0.24,
        0.46,
        false
      )
    );
    maybeAdd(
      buildOccludedBoxSolid(
        'solid-pelvis-s2',
        ext.solidVertices.pelvisBox,
        strokeColor,
        sw,
        0.44,
        0.64,
        false
      )
    );
    if (focusLandmark === 'head-neck' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid(
          'solid-head-s2',
          ext.solidVertices.headBox,
          strokeColor,
          sw,
          0.12,
          0.26,
          false
        )
      );
    }
  } else {
    maybeAdd(
      buildOccludedBoxSolid(
        'solid-head-s4',
        ext.solidVertices.headBox,
        strokeColor,
        sw,
        0.06,
        0.24,
        true
      )
    );
    maybeAdd(
      buildOccludedBoxSolid(
        'solid-rib-s4',
        ext.solidVertices.ribBox,
        strokeColor,
        sw,
        0.18,
        0.44,
        true
      )
    );
    maybeAdd(
      buildOccludedBoxSolid(
        'solid-pelvis-s4',
        ext.solidVertices.pelvisBox,
        strokeColor,
        sw,
        0.38,
        0.62,
        true
      )
    );
    if (focusLandmark === 'arm-hand' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid(
          'solid-palm-r-s4',
          ext.solidVertices.palmBoxR,
          palette.amberAccentHex,
          1.35,
          0.68,
          0.84,
          false
        )
      );
    }
    if (focusLandmark === 'leg-foot' || focusLandmark === 'full') {
      maybeAdd(
        buildOccludedBoxSolid(
          'solid-foot-l-s4',
          ext.solidVertices.footWedgeL,
          palette.amberAccentHex,
          1.35,
          0.72,
          0.9,
          false
        )
      );
      maybeAdd(
        buildOccludedBoxSolid(
          'solid-foot-r-s4',
          ext.solidVertices.footWedgeR,
          palette.amberAccentHex,
          1.35,
          0.74,
          0.92,
          false
        )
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

function buildHumanSubdividedPolyline(
  anchors: readonly Pt2[],
  wobblePx: number,
  seed: number,
  overshootPx = 0
): Array<[number, number, number]> {
  if (anchors.length < 2) return [];
  const raw: Pt2[] = anchors.map((p) => ({ x: p.x, y: p.y }));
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
        Math.sin(idx * 1.45 + seed) * wobblePx * 0.65 +
        (deterministicHash(seed, idx) - 0.5) * wobblePx * 0.7;
      // Slightly heavier wrist pressure around inflection & joint end zones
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

function norm2(dx: number, dy: number): Pt2 {
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}

function makeRibbonStroke(params: {
  id: string;
  anchors: readonly Pt2[];
  color: string;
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
    opacity = 0.94,
    size,
    thinning = 0.55,
    wobblePx = 0.85,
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
    start: { taper: Math.max(1.5, size * 0.35), cap: true },
    end: { taper: Math.max(1.5, size * 0.42), cap: true },
    last: true,
  });
  const d = closedPolygonSvgPath(outline);
  return {
    id,
    kind: 'ribbon',
    d,
    approxLength: polylineLength(anchors),
    color,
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
    opacity = 0.85,
    strokeWidth = 1.15,
    wobblePx = 0.65,
    overshootPx = 3.5,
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
  color: string;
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
    color,
    opacity = 0.78,
    strokeWidth = 0.95,
    seed = 3,
    layer = 'underdrawing',
    t0,
    t1,
  } = params;
  const rev = 1.35;
  const steps = 42;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const pts: Pt2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2 * rev;
    const harmonic = 1 + 0.032 * Math.sin(3 * theta + seed);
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
    approxLength: Math.max(24, Math.PI * (rx + ry) * rev),
    color,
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
    opacity = 0.92,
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
  t0: number;
  t1: number;
}): HumanDraftsmanStroke {
  return {
    id: params.id,
    kind: 'label',
    d: `M ${params.x.toFixed(1)} ${params.y.toFixed(1)}`,
    approxLength: 1,
    color: params.color,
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

export function synthesizeHumanDraftsmanStrokes(params: {
  ext: AtelierExtendedProjection;
  stage: AtelierStageNumber;
  studioTheme: StudioThemeId;
  focusLandmark: AtelierFocusLandmark;
  femaleComparison: boolean;
  exaggerationStyle: AtelierExaggerationStyle;
}): AtelierDraftsmanFrame {
  const {
    ext,
    stage,
    studioTheme,
    focusLandmark,
    femaleComparison,
    exaggerationStyle,
  } = params;
  const p = ext.skeleton.points;
  const h = ext.skeleton.headHeightPx;
  const sw = ext.skeleton.shoulderWidthPx;
  const palette = getThemePalette(studioTheme);
  const strokes: HumanDraftsmanStroke[] = [];

  const solids = renderOccludedHairlineSolids({
    ext,
    stage,
    studioTheme,
    focusLandmark,
  });

  // Weight-bearing anchor for gravity plumb
  const weightedAnkle =
    p.heelL.y >= p.heelR.y ? p.heelL : p.heelR;
  const strokeUnit = Math.max(1.8, Math.min(3.6, h * 0.042));

  if (stage === 1) {
    // Stage 1: Plumb line, Sweeping Line of Action, Tilt Bars, Joint Dots, Stick Limbs
    strokes.push(
      makeDraftingStroke({
        id: 's1-plumb',
        anchors: [
          { x: p.sternalNotch.x, y: p.crown.y - h * 0.14 },
          { x: p.sternalNotch.x, y: weightedAnkle.y + h * 0.18 },
        ],
        color: palette.colEraseBlueHex,
        opacity: 0.65,
        strokeWidth: 1,
        dashed: true,
        overshootPx: 0,
        wobblePx: 0.35,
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
          mid2(p.kneeL, p.kneeR, p.heelL.y >= p.heelR.y ? 0.18 : 0.82),
          weightedAnkle,
        ],
        color: palette.sanguineHex,
        size: strokeUnit * 1.45,
        thinning: 0.62,
        wobblePx: 1.1,
        seed: 7,
        layer: 'structure',
        t0: 0.08,
        t1: 0.36,
      })
    );

    // Shoulder & hip opposing tilt bars
    strokes.push(
      makeDraftingStroke({
        id: 's1-shoulder-tilt',
        anchors: [p.shoulderR, p.sternalNotch, p.shoulderL],
        color: palette.amberAccentHex,
        strokeWidth: 1.9,
        overshootPx: 5,
        seed: 11,
        layer: 'structure',
        t0: 0.32,
        t1: 0.48,
      }),
      makeDraftingStroke({
        id: 's1-hip-tilt',
        anchors: [p.hipR, p.pelvisCenter, p.hipL],
        color: palette.amberAccentHex,
        strokeWidth: 1.9,
        overshootPx: 5,
        seed: 13,
        layer: 'structure',
        t0: 0.38,
        t1: 0.54,
      })
    );

    // Head oval + cross
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's1-head-oval',
        cx: (p.crown.x + p.chin.x) * 0.5,
        cy: (p.crown.y + p.chin.y) * 0.5,
        rx: h * 0.34,
        ry: h * 0.5,
        rotRad: Math.atan2(p.chin.y - p.crown.y, p.chin.x - p.crown.x) - Math.PI / 2,
        color: palette.graphiteHex,
        strokeWidth: 1.45,
        t0: 0.48,
        t1: 0.64,
      })
    );

    // Stick arms & legs with clean dual-stroke joint inflection
    const limbChains: Array<{ id: string; pts: Pt2[]; t0: number; t1: number }> = [
      {
        id: 's1-arm-l',
        pts: [p.shoulderL, p.elbowL, p.wristL, p.fingertipL],
        t0: 0.58,
        t1: 0.78,
      },
      {
        id: 's1-arm-r',
        pts: [p.shoulderR, p.elbowR, p.wristR, p.fingertipR],
        t0: 0.62,
        t1: 0.82,
      },
      {
        id: 's1-leg-l',
        pts: [p.hipL, p.kneeL, p.ankleL, p.toeL],
        t0: 0.72,
        t1: 0.92,
      },
      {
        id: 's1-leg-r',
        pts: [p.hipR, p.kneeR, p.ankleR, p.toeR],
        t0: 0.76,
        t1: 0.96,
      },
    ];
    for (const ch of limbChains) {
      strokes.push(
        makeRibbonStroke({
          id: ch.id,
          anchors: ch.pts,
          color: palette.graphiteHex,
          size: strokeUnit,
          thinning: 0.48,
          wobblePx: 0.9,
          layer: 'structure',
          t0: ch.t0,
          t1: ch.t1,
        })
      );
    }

    // Pinch vs Stretch or Male vs Female rhythm arrows
    if (femaleComparison) {
      strokes.push(
        makeCurvedArrowStroke({
          id: 's1-waist-pinch',
          from: { x: p.waist.x - sw * 0.48, y: p.waist.y },
          via: { x: p.waist.x - sw * 0.25, y: p.waist.y - 6 },
          to: { x: p.waist.x - sw * 0.14, y: p.waist.y },
          color: palette.amberAccentHex,
          text: 'PINCH',
          textOffset: { x: -34, y: -12 },
          t0: 0.84,
          t1: 0.98,
        }),
        makeCurvedArrowStroke({
          id: 's1-iliac-flare',
          from: { x: p.pelvisCenter.x + sw * 0.22, y: p.pelvisCenter.y },
          via: { x: p.pelvisCenter.x + sw * 0.44, y: p.hipL.y },
          to: { x: p.hipL.x + sw * 0.28, y: p.hipL.y + 8 },
          color: palette.sanguineHex,
          text: 'FLARE',
          textOffset: { x: 24, y: -6 },
          t0: 0.86,
          t1: 1.0,
        })
      );
    } else {
      strokes.push(
        makeCurvedArrowStroke({
          id: 's1-flow-arrow',
          from: { x: p.ribCenter.x + sw * 0.56, y: p.sternalNotch.y },
          via: { x: p.waist.x + sw * 0.46, y: p.waist.y },
          to: { x: p.hipL.x + sw * 0.34, y: p.hipL.y },
          color: palette.amberAccentHex,
          text: 'FLOW',
          textOffset: { x: 24, y: -4 },
          t0: 0.82,
          t1: 0.99,
        })
      );
    }
  } else if (stage === 2) {
    // Stage 2: Loomis 8-Head Proportions + Bammes Egg/Bucket + Clavicle Handlebars
    const rulerX = Math.max(
      24,
      ext.skeleton.figureCenterX - Math.max(sw * 1.15, h * 1.45)
    );
    const totalH = Math.max(h * 7.2, ext.skeleton.bottomY - p.crown.y);
    const headUnit = totalH / 8;
    const labels = ['CHIN', 'CHEST', 'NAVEL', 'PUBIS', 'THIGH', 'KNEE', 'CALF', 'SOLE'];

    strokes.push(
      makeDraftingStroke({
        id: 's2-ruler-spine',
        anchors: [
          { x: rulerX, y: p.crown.y },
          { x: rulerX, y: p.crown.y + headUnit * 8 },
        ],
        color: palette.colEraseBlueHex,
        strokeWidth: 1.1,
        overshootPx: 4,
        layer: 'underdrawing',
        t0: 0.0,
        t1: 0.16,
      })
    );
    for (let u = 0; u <= 8; u += 1) {
      const ty = p.crown.y + headUnit * u;
      strokes.push(
        makeDraftingStroke({
          id: `s2-tick-${u}`,
          anchors: [
            { x: rulerX - 7, y: ty },
            { x: rulerX + 18, y: ty },
          ],
          color: palette.colEraseBlueHex,
          strokeWidth: u === 0 || u === 4 || u === 8 ? 1.4 : 0.9,
          overshootPx: 0,
          wobblePx: 0.25,
          layer: 'underdrawing',
          t0: 0.04 + u * 0.02,
          t1: 0.14 + u * 0.02,
        })
      );
      if (u >= 1) {
        strokes.push(
          makeMicroLabelStroke({
            id: `s2-lbl-${u}`,
            x: rulerX + 22,
            y: ty - 3,
            text: `${u} ${labels[u - 1]}`,
            color: palette.colEraseBlueHex,
            t0: 0.08 + u * 0.02,
            t1: 0.18 + u * 0.02,
          })
        );
      }
    }

    // Cranial searching sphere + jaw cut
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's2-cranium',
        cx: (p.crown.x + p.brow.x) * 0.5,
        cy: (p.crown.y + p.brow.y) * 0.52,
        rx: h * 0.36,
        ry: h * 0.38,
        color: palette.colEraseBlueHex,
        strokeWidth: 1.15,
        t0: 0.12,
        t1: 0.28,
      }),
      makeDraftingStroke({
        id: 's2-jaw-line',
        anchors: [p.brow, p.chin],
        color: palette.graphiteHex,
        strokeWidth: 1.35,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.2,
        t1: 0.32,
      })
    );

    // Bammes ribcage egg ellipse inside/around occluded rib plate
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's2-rib-egg',
        cx: p.ribCenter.x,
        cy: p.ribCenter.y,
        rx: sw * 0.39,
        ry: h * 0.72,
        rotRad: ext.skeleton.torsoAngleRad + Math.PI / 2,
        color: palette.graphiteHex,
        strokeWidth: 1.45,
        t0: 0.3,
        t1: 0.5,
      })
    );

    // S-Curve Handlebar Clavicles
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
        size: strokeUnit * 0.95,
        thinning: 0.4,
        layer: 'structure',
        t0: 0.5,
        t1: 0.68,
      })
    );

    // Simplified ball-and-socket limb rods + hand mittens
    strokes.push(
      makeDraftingStroke({
        id: 's2-arms-simple',
        anchors: [p.shoulderL, p.elbowL, p.wristL, p.fingertipL],
        color: palette.graphiteHex,
        strokeWidth: 1.4,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.66,
        t1: 0.84,
      }),
      makeDraftingStroke({
        id: 's2-arms-simple-r',
        anchors: [p.shoulderR, p.elbowR, p.wristR, p.fingertipR],
        color: palette.graphiteHex,
        strokeWidth: 1.4,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.68,
        t1: 0.86,
      }),
      makeDraftingStroke({
        id: 's2-legs-simple-l',
        anchors: [p.hipL, p.kneeL, p.ankleL, p.toeL],
        color: palette.graphiteHex,
        strokeWidth: 1.4,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.76,
        t1: 0.94,
      }),
      makeDraftingStroke({
        id: 's2-legs-simple-r',
        anchors: [p.hipR, p.kneeR, p.ankleR, p.toeR],
        color: palette.graphiteHex,
        strokeWidth: 1.4,
        overshootPx: 3,
        layer: 'structure',
        t0: 0.78,
        t1: 0.96,
      })
    );
  } else if (stage === 3) {
    // Stage 3: Realistic Structural Skeleton landmarks over faint Stage 2 underdrawing
    strokes.push(
      makeSearchingEllipseStroke({
        id: 's3-ghost-rib',
        cx: p.ribCenter.x,
        cy: p.ribCenter.y,
        rx: sw * 0.36,
        ry: h * 0.68,
        rotRad: ext.skeleton.torsoAngleRad + Math.PI / 2,
        color: palette.colEraseBlueHex,
        opacity: 0.32,
        strokeWidth: 0.9,
        t0: 0.0,
        t1: 0.2,
      })
    );

    // Inverted-V Costal Arch
    const archSpan = sw * 0.24;
    strokes.push(
      makeRibbonStroke({
        id: 's3-costal-arch',
        anchors: [
          { x: p.costalArch.x - archSpan, y: p.costalArch.y + h * 0.28 },
          mid2(p.sternalNotch, p.costalArch, 0.72),
          { x: p.costalArch.x + archSpan, y: p.costalArch.y + h * 0.28 },
        ],
        color: palette.boneHex,
        size: strokeUnit * 1.15,
        layer: 'structure',
        t0: 0.16,
        t1: 0.38,
      }),
      makeRibbonStroke({
        id: 's3-iliac-crest',
        anchors: [p.asisR, mid2(p.waist, p.pelvisCenter, 0.65), p.asisL],
        color: palette.boneHex,
        size: strokeUnit * 1.15,
        layer: 'structure',
        t0: 0.3,
        t1: 0.5,
      })
    );

    // Forearm Radius-over-Ulna Pronation Cross
    const ulnaShaft = [p.elbowL, lerpPt(p.elbowL, p.wristL, 1.0)];
    const radiusMidA = offsetPerp(p.elbowL, p.wristL, 0.18, -h * 0.07);
    const radiusMidB = offsetPerp(p.elbowL, p.wristL, 0.78, h * 0.08);
    strokes.push(
      makeDraftingStroke({
        id: 's3-ulna-l',
        anchors: ulnaShaft,
        color: palette.graphiteHex,
        strokeWidth: 1.5,
        layer: 'structure',
        t0: 0.44,
        t1: 0.64,
      }),
      makeRibbonStroke({
        id: 's3-radius-cross-l',
        anchors: [p.elbowL, radiusMidA, radiusMidB, p.wristL],
        color: palette.amberAccentHex,
        size: strokeUnit * 1.1,
        layer: 'structure',
        t0: 0.5,
        t1: 0.72,
      }),
      makeCurvedArrowStroke({
        id: 's3-radius-callout',
        from: offsetPerp(p.elbowL, p.wristL, 0.45, -18),
        via: offsetPerp(p.elbowL, p.wristL, 0.55, 6),
        to: offsetPerp(p.elbowL, p.wristL, 0.68, 22),
        color: palette.amberAccentHex,
        text: 'X-OVER',
        textOffset: { x: 18, y: -6 },
        t0: 0.62,
        t1: 0.78,
      })
    );

    // Femur Q-Angle inward tilt + Malleolus step
    strokes.push(
      makeRibbonStroke({
        id: 's3-femur-q-l',
        anchors: [
          offsetPerp(p.hipL, p.kneeL, 0.08, -h * 0.12),
          p.kneeL,
          p.ankleL,
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.05,
        layer: 'structure',
        t0: 0.68,
        t1: 0.88,
      }),
      makeDraftingStroke({
        id: 's3-malleolus-step',
        anchors: [
          { x: p.ankleL.x - h * 0.14, y: p.ankleL.y - h * 0.05 },
          { x: p.ankleL.x + h * 0.14, y: p.ankleL.y + h * 0.05 },
        ],
        color: palette.amberAccentHex,
        strokeWidth: 1.6,
        layer: 'callout',
        t0: 0.82,
        t1: 0.96,
      }),
      makeMicroLabelStroke({
        id: 's3-malleolus-lbl',
        x: p.ankleL.x + h * 0.18,
        y: p.ankleL.y + 4,
        text: 'HI-IN / LO-OUT',
        color: palette.amberAccentHex,
        t0: 0.86,
        t1: 1.0,
      })
    );
  } else if (stage === 4) {
    // Stage 4: Robo-Bean Torso Twist + Perpendicular Chain-Link Limb Hoops + 1/2-1/4-1/4 Finger Ticks
    strokes.push(
      makeRibbonStroke({
        id: 's4-robobean-twist',
        anchors: [p.sternalNotch, p.ribCenter, p.waist, p.pelvisCenter],
        color: palette.amberAccentHex,
        size: strokeUnit * 1.15,
        layer: 'structure',
        t0: 0.48,
        t1: 0.68,
      })
    );

    // Chain-link perpendicular oval rings along arms & thighs
    const addChainRing = (
      id: string,
      a: Pt2,
      b: Pt2,
      t: number,
      widthPx: number,
      t0: number,
      t1: number
    ) => {
      const c = lerpPt(a, b, t);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      strokes.push(
        makeSearchingEllipseStroke({
          id,
          cx: c.x,
          cy: c.y,
          rx: widthPx * 0.55,
          ry: widthPx,
          rotRad: ang,
          color: palette.colEraseBlueHex,
          strokeWidth: 1.15,
          t0,
          t1,
        })
      );
    };
    addChainRing('s4-chain-uarm-l', p.shoulderL, p.elbowL, 0.35, h * 0.14, 0.54, 0.68);
    addChainRing('s4-chain-uarm-l2', p.shoulderL, p.elbowL, 0.72, h * 0.12, 0.58, 0.72);
    addChainRing('s4-chain-larm-l', p.elbowL, p.wristL, 0.45, h * 0.11, 0.62, 0.76);
    addChainRing('s4-chain-thigh-l', p.hipL, p.kneeL, 0.38, h * 0.18, 0.66, 0.82);
    addChainRing('s4-chain-thigh-l2', p.hipL, p.kneeL, 0.74, h * 0.14, 0.7, 0.86);
    addChainRing('s4-chain-calf-r', p.kneeR, p.ankleR, 0.38, h * 0.14, 0.74, 0.9);

    // Isometric phalanx 1/2 -> 1/4 -> 1/4 ticks along right hand
    const kStart = lerpPt(p.wristR, p.fingertipR, 0.48);
    const kHalf = lerpPt(kStart, p.fingertipR, 0.5);
    const kThreeQuarter = lerpPt(kStart, p.fingertipR, 0.75);
    strokes.push(
      makeDraftingStroke({
        id: 's4-phalanx-12',
        anchors: [
          offsetPerp(kStart, p.fingertipR, 0.5, -6),
          offsetPerp(kStart, p.fingertipR, 0.5, 6),
        ],
        color: palette.sanguineHex,
        strokeWidth: 1.5,
        layer: 'callout',
        t0: 0.82,
        t1: 0.94,
      }),
      makeDraftingStroke({
        id: 's4-phalanx-14',
        anchors: [
          offsetPerp(kStart, p.fingertipR, 0.75, -5),
          offsetPerp(kStart, p.fingertipR, 0.75, 5),
        ],
        color: palette.sanguineHex,
        strokeWidth: 1.35,
        layer: 'callout',
        t0: 0.86,
        t1: 0.98,
      }),
      makeMicroLabelStroke({
        id: 's4-phalanx-lbl',
        x: (kHalf.x + kThreeQuarter.x) * 0.5 + 10,
        y: (kHalf.y + kThreeQuarter.y) * 0.5,
        text: '1/2·1/4·1/4',
        color: palette.amberAccentHex,
        t0: 0.88,
        t1: 1.0,
      })
    );
  } else if (stage === 5) {
    // Stage 5: Simplified Muscle Cushions + Functional Pull/Stretch Arrows
    // Deltoid teardrop caps
    strokes.push(
      makeRibbonStroke({
        id: 's5-delt-l',
        anchors: [
          p.clavicleL,
          offsetPerp(p.shoulderL, p.elbowL, 0.14, h * 0.15),
          lerpPt(p.shoulderL, p.elbowL, 0.44),
        ],
        color: palette.flexorHex,
        size: strokeUnit * 1.45,
        layer: 'muscle',
        t0: 0.06,
        t1: 0.28,
      }),
      makeRibbonStroke({
        id: 's5-delt-r',
        anchors: [
          p.clavicleR,
          offsetPerp(p.shoulderR, p.elbowR, 0.14, -h * 0.15),
          lerpPt(p.shoulderR, p.elbowR, 0.44),
        ],
        color: palette.flexorHex,
        size: strokeUnit * 1.45,
        layer: 'muscle',
        t0: 0.1,
        t1: 0.32,
      }),
      // Pectoralis teardrop cushion inserting under deltoid
      makeRibbonStroke({
        id: 's5-pec-l',
        anchors: [
          p.sternalNotch,
          mid2(p.sternalNotch, p.ribCenter, 0.65),
          lerpPt(p.shoulderL, p.elbowL, 0.28),
        ],
        color: palette.flexorHex,
        size: strokeUnit * 1.35,
        layer: 'muscle',
        t0: 0.22,
        t1: 0.44,
      }),
      // Brachioradialis spiral bridge across elbow
      makeRibbonStroke({
        id: 's5-brachio-l',
        anchors: [
          lerpPt(p.shoulderL, p.elbowL, 0.68),
          offsetPerp(p.elbowL, p.wristL, 0.22, h * 0.12),
          p.wristL,
        ],
        color: palette.spiralHex,
        size: strokeUnit * 1.25,
        layer: 'muscle',
        t0: 0.36,
        t1: 0.58,
      }),
      // Quad teardrop cushion + Gastrocnemius calf diamond
      makeRibbonStroke({
        id: 's5-quad-l',
        anchors: [
          p.asisL,
          offsetPerp(p.hipL, p.kneeL, 0.45, h * 0.14),
          p.kneeL,
        ],
        color: palette.extensorHex,
        size: strokeUnit * 1.5,
        layer: 'muscle',
        t0: 0.52,
        t1: 0.74,
      }),
      makeRibbonStroke({
        id: 's5-calf-l',
        anchors: [
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.32, -h * 0.13),
          p.ankleL,
        ],
        color: palette.extensorHex,
        size: strokeUnit * 1.25,
        layer: 'muscle',
        t0: 0.64,
        t1: 0.84,
      })
    );

    // Pull vs Stretch directional arrows
    strokes.push(
      makeCurvedArrowStroke({
        id: 's5-pull-arrow',
        from: lerpPt(p.shoulderL, p.elbowL, 0.32),
        via: offsetPerp(p.shoulderL, p.elbowL, 0.12, h * 0.22),
        to: p.clavicleL,
        color: palette.amberAccentHex,
        text: 'PULL',
        textOffset: { x: 14, y: -8 },
        t0: 0.76,
        t1: 0.92,
      }),
      makeCurvedArrowStroke({
        id: 's5-stretch-arrow',
        from: p.ribCenter,
        via: offsetPerp(p.sternalNotch, p.hipR, 0.55, -sw * 0.28),
        to: p.asisR,
        color: palette.colEraseBlueHex,
        text: 'STRETCH',
        textOffset: { x: -34, y: 0 },
        t0: 0.82,
        t1: 1.0,
      })
    );
  } else if (stage === 6) {
    // Stage 6: Realistic Surface T-Junction Overlaps & Hard/Firm/Soft Edge Callouts
    strokes.push(
      makeRibbonStroke({
        id: 's6-t-delt-biceps-l',
        anchors: [
          p.clavicleL,
          offsetPerp(p.shoulderL, p.elbowL, 0.12, h * 0.14),
          lerpPt(p.shoulderL, p.elbowL, 0.44),
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.65,
        thinning: 0.68,
        layer: 'structure',
        t0: 0.05,
        t1: 0.3,
      }),
      makeRibbonStroke({
        id: 's6-t-bicep-overlap-l',
        anchors: [
          lerpPt(p.shoulderL, p.elbowL, 0.36),
          offsetPerp(p.shoulderL, p.elbowL, 0.65, -h * 0.1),
          lerpPt(p.elbowL, p.wristL, 0.16),
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.35,
        thinning: 0.6,
        layer: 'structure',
        t0: 0.22,
        t1: 0.48,
      }),
      makeRibbonStroke({
        id: 's6-brachioradialis-chain',
        anchors: [
          lerpPt(p.shoulderL, p.elbowL, 0.66),
          offsetPerp(p.elbowL, p.wristL, 0.24, h * 0.13),
          lerpPt(p.elbowL, p.wristL, 0.82),
          p.wristL,
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.45,
        thinning: 0.65,
        layer: 'structure',
        t0: 0.4,
        t1: 0.66,
      }),
      makeRibbonStroke({
        id: 's6-sartorius-quad',
        anchors: [
          p.asisL,
          lerpPt(p.hipL, p.kneeL, 0.55),
          { x: p.kneeL.x - h * 0.06, y: p.kneeL.y + h * 0.04 },
        ],
        color: palette.sanguineHex,
        size: strokeUnit * 1.15,
        layer: 'muscle',
        t0: 0.56,
        t1: 0.82,
      })
    );

    // Hard vs Soft edge weight callouts
    strokes.push(
      makeMicroLabelStroke({
        id: 's6-hard-bone',
        x: p.elbowL.x - 16,
        y: p.elbowL.y + 12,
        text: 'HARD BONE',
        color: palette.amberAccentHex,
        t0: 0.74,
        t1: 0.9,
      }),
      makeMicroLabelStroke({
        id: 's6-firm-muscle',
        x: p.ribCenter.x + sw * 0.45,
        y: p.ribCenter.y,
        text: 'FIRM MUSCLE',
        color: palette.graphiteHex,
        t0: 0.8,
        t1: 0.95,
      }),
      makeMicroLabelStroke({
        id: 's6-soft-fat',
        x: p.hipR.x - 24,
        y: p.hipR.y + 18,
        text: 'SOFT EDGE',
        color: palette.colEraseBlueHex,
        t0: 0.84,
        t1: 1.0,
      })
    );
  } else {
    // Stage 7: Controlled Heroic & Character Exaggeration anchored on Bony Pins
    const flare =
      exaggerationStyle === 'heroic-v'
        ? 1.38
        : exaggerationStyle === 'powerhouse'
          ? 1.52
          : 0.82;
    const taper =
      exaggerationStyle === 'heroic-v'
        ? 0.72
        : exaggerationStyle === 'powerhouse'
          ? 1.08
          : 0.64;

    // Bony pin anchors first (must remain invariant)
    const pinPts: Pt2[] = [p.c7, p.sternalNotch, p.asisL, p.asisR, p.kneeL, p.ankleL];
    pinPts.forEach((pt, idx) => {
      strokes.push(
        makeSearchingEllipseStroke({
          id: `s7-pin-${idx}`,
          cx: pt.x,
          cy: pt.y,
          rx: 4.5,
          ry: 4.5,
          color: palette.colEraseBlueHex,
          strokeWidth: 1.15,
          t0: 0.0,
          t1: 0.16,
        })
      );
    });

    // Exaggerated Heroic Deltoid Caps & Sweeping Lat Wings anchored cleanly from sternum/clavicle
    strokes.push(
      makeRibbonStroke({
        id: 's7-heroic-delt-l',
        anchors: [
          p.clavicleL,
          offsetPerp(p.shoulderL, p.elbowL, 0.1, h * 0.24 * flare),
          lerpPt(p.shoulderL, p.elbowL, 0.46),
        ],
        color: palette.amberAccentHex,
        size: strokeUnit * 2.1,
        thinning: 0.72,
        layer: 'structure',
        t0: 0.12,
        t1: 0.36,
      }),
      makeRibbonStroke({
        id: 's7-heroic-delt-r',
        anchors: [
          p.clavicleR,
          offsetPerp(p.shoulderR, p.elbowR, 0.1, -h * 0.24 * flare),
          lerpPt(p.shoulderR, p.elbowR, 0.46),
        ],
        color: palette.amberAccentHex,
        size: strokeUnit * 2.1,
        thinning: 0.72,
        layer: 'structure',
        t0: 0.16,
        t1: 0.4,
      }),
      // Sweeping V-taper lat contour -> waist pinch -> iliac crest
      makeRibbonStroke({
        id: 's7-v-lat-l',
        anchors: [
          p.shoulderL,
          { x: p.ribCenter.x + sw * 0.56 * flare, y: p.ribCenter.y },
          { x: p.waist.x + sw * 0.28 * taper, y: p.waist.y },
          p.asisL,
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.85,
        thinning: 0.7,
        layer: 'structure',
        t0: 0.32,
        t1: 0.58,
      }),
      makeRibbonStroke({
        id: 's7-v-lat-r',
        anchors: [
          p.shoulderR,
          { x: p.ribCenter.x - sw * 0.56 * flare, y: p.ribCenter.y },
          { x: p.waist.x - sw * 0.28 * taper, y: p.waist.y },
          p.asisR,
        ],
        color: palette.graphiteHex,
        size: strokeUnit * 1.85,
        thinning: 0.7,
        layer: 'structure',
        t0: 0.36,
        t1: 0.62,
      }),
      // Stylized sweeping calf & forearm straight-vs-curve silhouette
      makeRibbonStroke({
        id: 's7-calf-sweep-l',
        anchors: [
          p.kneeL,
          offsetPerp(p.kneeL, p.ankleL, 0.3, -h * 0.17 * flare),
          p.ankleL,
        ],
        color: palette.sanguineHex,
        size: strokeUnit * 1.7,
        thinning: 0.75,
        layer: 'muscle',
        t0: 0.56,
        t1: 0.82,
      }),
      makeRibbonStroke({
        id: 's7-forearm-sweep-l',
        anchors: [
          p.elbowL,
          offsetPerp(p.elbowL, p.wristL, 0.26, h * 0.15 * flare),
          p.wristL,
        ],
        color: palette.sanguineHex,
        size: strokeUnit * 1.55,
        thinning: 0.72,
        layer: 'muscle',
        t0: 0.66,
        t1: 0.9,
      }),
      makeMicroLabelStroke({
        id: 's7-bms-lbl',
        x: p.ribCenter.x + sw * 0.62 * flare,
        y: p.ribCenter.y - 10,
        text: 'BIG · MED · SML',
        color: palette.amberAccentHex,
        t0: 0.82,
        t1: 0.98,
      })
    );
  }

  // Pick crisp 3D spatial anchor for coach callout leader line
  const focusAnchorMap: Record<AtelierFocusLandmark, Pt2> = {
    full: p.sternalNotch,
    torso: p.ribCenter,
    shoulder: p.clavicleL,
    'arm-hand': p.elbowL,
    'leg-foot': p.kneeL,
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
      amberAccentHex: palette.amberAccentHex,
      labelBg: palette.labelBg,
    },
  };
}
