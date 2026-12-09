import * as THREE from 'three';

export interface ConformalMuscleBundle {
  mesh: THREE.SkinnedMesh;
  solidMat: THREE.MeshPhongMaterial;
  triLayerMat: THREE.MeshPhongMaterial;
  ghostMat: THREE.MeshPhongMaterial;
  setDetailLevel: (detailed: boolean) => void;
  setClavicleAnchors: (
    medial: THREE.Vector3,
    lateralL: THREE.Vector3,
    lateralR: THREE.Vector3,
  ) => void;
  dispose: () => void;
}

interface EcorcheShaderUniforms {
  uRawScale: { value: number };
  uDetailLevel: { value: number };
  uOpacity: { value: number };
  uTranslucent: { value: number };
  uGhostMode: { value: number };
  uBumpStrength: { value: number };
  uClavicleMedial: { value: THREE.Vector3 };
  uClavicleLateralL: { value: THREE.Vector3 };
  uClavicleLateralR: { value: THREE.Vector3 };
}

const MUSCLE_SHADER_MATH = /* glsl */ `
float sdSeg2(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdSeg3(vec3 p, vec3 a, vec3 b) {
  vec3 pa = p - a;
  vec3 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdEllip2(vec2 p, vec2 c, vec2 r) {
  vec2 q = (p - c) / max(r, vec2(1e-4));
  return (length(q) - 1.0) * min(r.x, r.y);
}
`;

const MUSCLE_VERTEX_COMMON = /* glsl */ `
attribute vec3 aRestPos;
attribute vec3 aRestNorm;
uniform float uRawScale;
uniform vec3 uClavicleMedial;
uniform vec3 uClavicleLateralL;
uniform vec3 uClavicleLateralR;
varying vec3 vRestPos;
varying vec3 vRestNorm;

${MUSCLE_SHADER_MATH}

// Continuous vertex-shader anatomical belly heightfield [0.0 groove .. 1.0 peak].
// Guaranteed strictly inside mannequin-3.glb skin via bounded inward normal inset.
float evaluateVertexBellyHeight(
  vec3 p,
  vec3 n,
  vec3 clavMed,
  vec3 clavLatL,
  vec3 clavLatR
) {
  float mx = abs(p.x);
  float y = p.y;
  float z = p.z;
  float nz = n.z;

  // Baseline gentle convexity
  float h = 0.56;

  // 1. Upper limb & shoulder (deltoid cap, deltopectoral groove, biceps/triceps, brachioradialis)
  if (mx > 0.178 && y > 1.495 && y < 1.735) {
    float armT = clamp((mx - 0.212) / 0.553, 0.0, 1.0);
    float armY = mix(1.618, 1.598, armT);
    float armZ = mix(-0.065, -0.074, armT);
    float ly = y - armY;
    float lz = z - armZ;

    if (mx > 0.750) {
      return 0.45;
    }

    // Deltoid dome & 3-head grooves + V-insertion notch
    float dDelt = sdEllip2(vec2(mx, ly - 0.008), vec2(0.244, 0.008), vec2(0.098, 0.086));
    if (dDelt < 0.0) {
      float deltDome = smoothstep(0.0, -0.038, dDelt);
      float headSplitA = abs(lz - 0.020 - (mx - 0.24) * 0.14);
      float headSplitP = abs(lz + 0.024 + (mx - 0.24) * 0.12);
      float groove = smoothstep(0.0, 0.013, min(abs(dDelt), min(headSplitA, headSplitP)));
      return clamp(0.18 + deltDome * 0.78 * groove, 0.05, 0.98);
    }

    if (mx <= 0.505) {
      // Biceps peak vs bicipital/brachialis groove vs Triceps heads & horseshoe hollow
      float biTriSplit = abs(lz + 0.004 - ly * 0.16);
      float belly = smoothstep(0.0, 0.018, biTriSplit);
      float vMid = smoothstep(0.29, 0.41, mx) * (1.0 - smoothstep(0.41, 0.50, mx));
      return clamp(0.22 + (0.45 + 0.35 * vMid) * belly, 0.08, 0.96);
    }

    // Forearm flexors/extensors + brachioradialis belly swell near proximal forearm
    float foreSwell = 1.0 - smoothstep(0.51, 0.74, mx);
    float radRidge = exp(-pow((ly - 0.018) / 0.018, 2.0));
    float ulnaFurrow = smoothstep(0.0, 0.010, length(vec2(ly + 0.022, lz + 0.014)) - 0.008);
    return clamp((0.28 + 0.54 * foreSwell + 0.16 * radRidge) * ulnaFurrow, 0.08, 0.95);
  }

  // 2. Head & Neck (sternocleidomastoid ridges, trachea hollow, suboccipital furrow)
  if (y > 1.655) {
    if (y > 1.755) {
      return 0.58;
    }
    float dSCM = sdSeg3(vec3(mx, y, z), vec3(0.055, 1.760, -0.026), vec3(0.014, 1.630, 0.055));
    float scmPeak = 1.0 - smoothstep(0.012, 0.032, dSCM);
    float tracheaHollow = smoothstep(0.0, 0.022, mx);
    float napeFurrow = nz < -0.25 ? smoothstep(0.0, 0.018, mx) : 1.0;
    return clamp((0.24 + 0.64 * scmPeak) * mix(0.65, 1.0, min(tracheaHollow, napeFurrow)), 0.06, 0.92);
  }

  // 3. Torso & Pelvis
  if (y > 0.980) {
    if (nz >= 0.0) {
      // Anterior clavicular notch + sternal furrow + deltopectoral groove + 6-pack abs + obliques
      vec3 clavLat = p.x >= 0.0 ? clavLatL : clavLatR;
      vec3 clavMidPt = mix(clavMed, clavLat, 0.50) + vec3(0.0, -0.004, 0.022);
      float dClav = min(
        sdSeg3(vec3(p.x, p.y, p.z * 0.45), vec3(clavMed.x, clavMed.y, clavMed.z * 0.45), vec3(clavMidPt.x, clavMidPt.y, clavMidPt.z * 0.45)),
        sdSeg3(vec3(p.x, p.y, p.z * 0.45), vec3(clavMidPt.x, clavMidPt.y, clavMidPt.z * 0.45), vec3(clavLat.x, clavLat.y, clavLat.z * 0.45))
      );
      float clavRidge = 1.0 - smoothstep(0.008, 0.022, dClav);

      // Deltopectoral groove between anterior deltoid & outer pecs
      float dDeltopec = sdSeg2(vec2(mx, y), vec2(0.115, 1.615), vec2(0.205, 1.545));
      float grooveDP = smoothstep(0.0, 0.017, dDeltopec);

      // Pectoralis dome
      float pecBottom = 1.422 + smoothstep(0.02, 0.18, mx) * 0.032 + smoothstep(0.14, 0.22, mx) * 0.065;
      float dPec = max(max(pecBottom - y, y - (1.608 + mx * 0.11)), 0.012 - mx);
      float sternumFurrow = smoothstep(0.0, 0.020, mx);

      // Rectus Abdominis + Linea Alba + 3 tendinous intersections + Linea Semilunaris
      float rectOuter = mix(0.064, 0.026, smoothstep(1.42, 0.985, y));
      float dRect = max(max(mx - rectOuter, 0.985 - y), y - pecBottom);
      float lineaAlba = smoothstep(0.0, 0.012, mx);
      float tendInt = smoothstep(
        0.004,
        0.016,
        min(abs(y - 1.352 + mx * 0.07), min(abs(y - 1.278 + mx * 0.06), abs(y - 1.204 + mx * 0.05)))
      );
      float semilunaris = smoothstep(0.0, 0.014, abs(mx - rectOuter));

      if (dPec < 0.0) {
        h = (0.35 + 0.65 * smoothstep(0.0, -0.045, dPec)) * min(sternumFurrow, grooveDP);
      } else if (dRect < 0.0) {
        h = (0.32 + 0.62 * smoothstep(0.0, -0.025, dRect)) * min(lineaAlba, min(tendInt, semilunaris));
      } else {
        h = 0.68 * min(semilunaris, grooveDP);
      }
      // Guard deep underarm concave fold so inset stays subtle near axilla
      if (mx > 0.17 && y < 1.54 && y > 1.43) {
        h = max(h, 0.62);
      }
      return clamp(max(h, clavRidge * 0.84), 0.05, 0.98);
    } else {
      // Posterior central spinal furrow + erector columns + trap/scapular groove + gluteal cleft & trochanteric hollow
      float spinalFurrow = smoothstep(0.0, 0.026, mx);
      float scapRidge = 1.0 - smoothstep(0.008, 0.024, sdSeg2(vec2(mx, y), vec2(0.062, 1.545), vec2(0.188, 1.615)));
      float erectorCol = (y > 1.12 && y < 1.38)
        ? exp(-pow((mx - 0.034) / 0.022, 2.0)) * 0.42
        : 0.0;
      float dGlut = sdEllip2(vec2(mx, y), vec2(0.078, 1.028), vec2(0.082, 0.086));
      float glutDome = y < 1.125 ? smoothstep(0.0, -0.038, dGlut) * 0.62 : 0.0;
      float trochHollow = smoothstep(0.0, 0.032, length(vec2(mx - 0.156, y - 1.005)));

      float body = mix(0.42, 0.86, min(spinalFurrow, trochHollow));
      body = max(body * spinalFurrow, max(erectorCol, max(glutDome * spinalFurrow, scapRidge * 0.82)));
      return clamp(body, 0.05, 0.98);
    }
  }

  // 4. Lower limb & Foot
  if (y < 0.118) {
    return 0.42;
  }

  if (y >= 0.565) {
    float tThigh = clamp((1.064 - y) / 0.482, 0.0, 1.0);
    float lx = mx - mix(0.092, 0.134, tThigh);
    float lz = z - mix(-0.003, -0.033, tThigh);

    // Inter-muscular thigh grooves: IT band border, quad clefts, hamstring cleft, sartorius edge
    float dITBandEdge = smoothstep(0.0, 0.012, abs(abs(lz) - 0.018));
    float dRectFem = sdEllip2(vec2(lx, y), vec2(0.002, 0.835), vec2(0.034, 0.190));
    float quadCleft = smoothstep(0.0, 0.013, abs(dRectFem));
    float hamCleft = nz < -0.15 ? smoothstep(0.0, 0.016, abs(lx)) : 1.0;
    float dQuadPeak = smoothstep(0.0, -0.022, dRectFem);
    float vmoPeak = 1.0 - smoothstep(0.015, 0.040, length(vec2(lx + 0.034, y - 0.670)));

    float baseH = nz >= -0.08
      ? mix(0.58, 0.94, max(dQuadPeak, vmoPeak)) * min(quadCleft, dITBandEdge)
      : mix(0.48, 0.88, hamCleft);
    // Keep medial inner thigh groin fold moderately inset to avoid inverted crease overlaps
    if (lx < -0.052 && y > 0.90) {
      baseH = max(baseH, 0.65);
    }
    return clamp(baseH, 0.08, 0.96);
  }

  // Lower leg (tibialis anterior ridge, gastrocnemius twin dome + central cleft, popliteal hollow)
  float tCalf = clamp((0.582 - y) / 0.475, 0.0, 1.0);
  float clx = mx - mix(0.134, 0.172, tCalf);
  float popHollow = nz < -0.25 ? smoothstep(0.0, 0.038, length(vec2(clx, y - 0.555))) : 1.0;
  float gastroCleft = nz < 0.05 ? smoothstep(0.0, 0.014, abs(clx)) : 1.0;
  float calfDome = nz < 0.05
    ? (1.0 - smoothstep(0.02, 0.12, abs(y - 0.415))) * gastroCleft
    : 0.72 * smoothstep(0.0, 0.012, abs(clx + 0.008));
  return clamp((0.28 + 0.68 * calfDome) * popHollow, 0.08, 0.95);
}
`;

const MUSCLE_FRAGMENT_COMMON = /* glsl */ `
uniform float uDetailLevel;
uniform float uOpacity;
uniform float uTranslucent;
uniform float uGhostMode;
uniform float uBumpStrength;
uniform vec3 uClavicleMedial;
uniform vec3 uClavicleLateralL;
uniform vec3 uClavicleLateralR;

varying vec3 vRestPos;
varying vec3 vRestNorm;

${MUSCLE_SHADER_MATH}

// Dr. Altheia's locked 6-color clinical functional palette
const vec3 COL_FLEXOR        = vec3(0.780, 0.404, 0.263); // #C76743 Terracotta Flexors
const vec3 COL_EXTENSOR      = vec3(0.243, 0.388, 0.549); // #3E638C Slate Cobalt Extensors
const vec3 COL_EXTENSOR_DEEP = vec3(0.188, 0.314, 0.463); // #305076 Deeper Soleus Cobalt
const vec3 COL_STABILIZER    = vec3(0.306, 0.482, 0.380); // #4E7B61 Sage Stabilizers
const vec3 COL_SPIRAL        = vec3(0.788, 0.545, 0.196); // #C98B32 Amber Spirals/Rotators
const vec3 COL_TENDON        = vec3(0.541, 0.639, 0.635); // #8AA3A2 Silver-Teal Tendons/Fascia
const vec3 COL_BONE          = vec3(0.965, 0.933, 0.859); // #F6EEDB Subcutaneous Ivory Bone
const vec3 COL_INK           = vec3(0.137, 0.114, 0.094); // #231D18 Iron-Gall Ink

// Evaluates all 36 superficial anatomical muscles in normalized T-pose rest space.
// outMatKind: 0.0 = fibrous muscle, 1.0 = satin tendon/aponeurosis, 2.0 = matte ivory bone.
void evaluateEcorcheAnatomy(
  vec3 p,
  vec3 n,
  vec3 clavMed,
  vec3 clavLatL,
  vec3 clavLatR,
  out vec3 outColor,
  out float outSeam,
  out float outRegionScale,
  out float outFiberCoord,
  out float outHasFibers,
  out float outMatKind,
  out float outTendonRelief
) {
  float mx = abs(p.x);
  float y = p.y;
  float z = p.z;
  float nz = n.z;
  float ny = n.y;
  float nxAbs = abs(n.x);

  outColor = COL_TENDON;
  outSeam = 0.04;
  outRegionScale = 0.025;
  outFiberCoord = y * 95.0;
  outHasFibers = 0.0;
  outMatKind = 1.0;
  outTendonRelief = 0.5;

  // Compute exact synced 1:1 clavicle SDF using animated rest anchors
  vec3 activeClavLat = p.x >= 0.0 ? clavLatL : clavLatR;
  vec3 clavMid = mix(clavMed, activeClavLat, 0.52) + vec3(0.0, -0.005, 0.022);
  float dClavA = sdSeg3(vec3(p.x, y, z * 0.42), vec3(clavMed.x, clavMed.y, clavMed.z * 0.42), vec3(clavMid.x, clavMid.y, clavMid.z * 0.42));
  float dClavB = sdSeg3(vec3(p.x, y, z * 0.42), vec3(clavMid.x, clavMid.y, clavMid.z * 0.42), vec3(activeClavLat.x, activeClavLat.y, activeClavLat.z * 0.42));
  float dClavicle = min(dClavA, dClavB) - 0.0125;

  // =========================================================================
  // 1. SHOULDERS & UPPER LIMBS (3-Head Deltoid, Biceps, Brachialis, Triceps,
  //    Triceps Horseshoe, Olecranon, Brachioradialis, Flexors, Extensors, Ulna)
  // =========================================================================
  if (mx > 0.175 && y > 1.495 && y < 1.735) {
    float armT = clamp((mx - 0.212) / 0.553, 0.0, 1.0);
    float armY = mix(1.618, 1.598, armT);
    float armZ = mix(-0.065, -0.074, armT);
    float ly = y - armY;
    float lz = z - armZ;

    // Hands & Wrist Retinaculum
    if (mx > 0.750) {
      float cuffSeam = abs(mx - 0.790);
      outRegionScale = 0.015;
      if (mx <= 0.795) {
        outColor = COL_TENDON;
        outSeam = min(abs(mx - 0.750), cuffSeam);
        outFiberCoord = ly * 115.0;
        outHasFibers = 0.08;
        outMatKind = 1.0;
        outTendonRelief = 0.85;
      } else {
        float pad = sdEllip2(vec2(mx, ly), vec2(0.835, -0.015), vec2(0.036, 0.022));
        if (pad < 0.0 && nz > 0.05) {
          outColor = COL_FLEXOR;
          outSeam = abs(pad);
          outFiberCoord = (mx * 0.8 + ly * 0.6) * 110.0;
          outHasFibers = 0.72;
          outMatKind = 0.0;
          outTendonRelief = 0.0;
        } else {
          outColor = mix(COL_TENDON, COL_BONE, smoothstep(0.86, 0.94, mx));
          outSeam = abs(pad);
          outHasFibers = 0.0;
          outMatKind = mx > 0.90 ? 2.0 : 1.0;
          outTendonRelief = 0.55;
        }
      }
      return;
    }

    // Subcutaneous Acromion cap at shoulder crest
    float dAcromion = sdSeg3(vec3(p.x, y, z * 0.65), activeClavLat, activeClavLat + vec3(p.x >= 0.0 ? 0.024 : -0.024, 0.004, -0.012)) - 0.014;
    if (dAcromion < 0.0 && ny > 0.35) {
      outColor = COL_BONE;
      outSeam = abs(dAcromion);
      outRegionScale = 0.014;
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.1;
      return;
    }

    // Clavicle lateral insertion onto Acromion (1:1 match)
    if (dClavicle < 0.0 && nz > 0.08) {
      outColor = COL_BONE;
      outSeam = abs(dClavicle);
      outRegionScale = 0.012;
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.1;
      return;
    }

    // Anterior pectoral fold invading inner front axilla smoothly (zero vertical wall artifact)
    float dPecAxilla = max(0.015 - lz, max(-0.048 - ly, mx - 0.258));
    if (dPecAxilla < 0.0 && nz > 0.25 && ly < 0.02) {
      outColor = COL_FLEXOR;
      outSeam = abs(dPecAxilla);
      outRegionScale = 0.022;
      vec2 toArm = normalize(vec2(0.28 - mx, 0.01 - ly));
      outFiberCoord = dot(vec2(mx, ly), vec2(-toArm.y, toArm.x)) * 105.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
      return;
    }

    // 3-Head Deltoid wrapping shoulder & converging into deltoid V-tuberosity
    float dDeltoid = sdEllip2(vec2(mx, ly - 0.008), vec2(0.244, 0.008), vec2(0.100, 0.084))
                     - smoothstep(0.28, 0.348, mx) * 0.010;
    if (dDeltoid < 0.0) {
      float splitAnt = abs(lz - 0.020 - (mx - 0.24) * 0.14);
      float splitPost = abs(lz + 0.024 + (mx - 0.24) * 0.12);
      float headCleft = min(splitAnt, splitPost);
      float distFromOrigin = length(vec2(mx - 0.22, ly - 0.05));
      vec2 toInsert = normalize(vec2(0.342 - mx, -0.01 - ly) + vec2(1e-4));
      outColor = COL_STABILIZER;
      outSeam = min(min(abs(dDeltoid), headCleft), min(abs(dAcromion), abs(dClavicle)));
      outRegionScale = 0.022;
      outFiberCoord = dot(vec2(mx, ly), vec2(-toInsert.y, toInsert.x)) * 112.0 + distFromOrigin * 6.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
      return;
    }

    if (mx <= 0.505) {
      // Subcutaneous Olecranon point of elbow
      float dOlecranon = sdEllip2(vec2(mx, ly), vec2(0.498, -0.010), vec2(0.020, 0.020));
      if (dOlecranon < 0.0 && nz < -0.20) {
        outColor = COL_BONE;
        outSeam = abs(dOlecranon);
        outRegionScale = 0.014;
        outHasFibers = 0.0;
        outMatKind = 2.0;
        outTendonRelief = 0.1;
        return;
      }

      // Spiraling proximal Brachioradialis origin on distal lateral humerus
      float dBrachOrigin = length(vec2((ly - 0.018) * 1.15, (lz - 0.004) * 1.05)) - 0.022;
      if (mx > 0.435 && dBrachOrigin < 0.0 && ny > 0.15) {
        outColor = COL_SPIRAL;
        outSeam = min(abs(dBrachOrigin), abs(mx - 0.435));
        outRegionScale = 0.016;
        outFiberCoord = (ly * 0.85 - mx * 0.30) * 115.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Brachialis visible lateral cushion wedging between Biceps & Triceps
      float dBrachialis = sdEllip2(vec2(mx, lz), vec2(0.425, 0.004), vec2(0.072, 0.018));
      float biTriSplit = lz + 0.002 - ly * 0.18;

      if (dBrachialis < 0.0 && ly < -0.005 && abs(biTriSplit) < 0.024) {
        outColor = COL_FLEXOR;
        outSeam = min(abs(dBrachialis), min(abs(biTriSplit) * 1.3, abs(mx - 0.502)));
        outRegionScale = 0.016;
        outFiberCoord = (ly * 0.88 + lz * 0.42) * 112.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Triceps Horseshoe Tendon plate inserting onto Olecranon
      float dTriTendon = sdEllip2(vec2(mx, ly), vec2(0.452, -0.003), vec2(0.050, 0.024));
      if (biTriSplit >= 0.0) {
        // Anterior Biceps Brachii (long + short heads)
        float headCleft = mix(0.04, abs(ly - 0.004) * 1.2, uDetailLevel);
        outColor = COL_FLEXOR;
        outSeam = min(min(abs(biTriSplit), abs(dDeltoid)), min(abs(mx - 0.502), headCleft));
        outRegionScale = 0.018;
        outFiberCoord = (ly * 0.90 + lz * 0.36) * 118.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dTriTendon < 0.0 && nz < -0.10) {
        outColor = COL_TENDON;
        outSeam = min(abs(dTriTendon), abs(biTriSplit));
        outRegionScale = 0.016;
        outHasFibers = 0.0;
        outMatKind = 1.0;
        outTendonRelief = 0.85;
      } else {
        // Posterior Triceps (Lateral & Long heads)
        float triHeadCleft = abs(ly + 0.006 - (mx - 0.36) * 0.10);
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(biTriSplit), abs(dDeltoid)), min(abs(dTriTendon), min(triHeadCleft, abs(mx - 0.502))));
        outRegionScale = 0.018;
        outFiberCoord = (ly * 0.86 - lz * 0.42) * 115.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      }
      return;
    }

    // FOREARM: Brachioradialis spiral, Forearm Flexors, Forearm Extensors, unbroken Ulna Border
    float tFore = clamp((mx - 0.500) / 0.250, 0.0, 1.0);
    float brCenterY = mix(0.022, 0.013, tFore);
    float brCenterZ = mix(0.004, 0.018, tFore);
    float dBrachio = length(vec2((ly - brCenterY) * 1.12, (lz - brCenterZ) * 1.02)) - mix(0.025, 0.016, tFore);
    // Unbroken Subcutaneous Ulna Bone Border running from Olecranon to Wrist
    float ulnaY = mix(-0.016, -0.018, tFore);
    float ulnaZ = mix(-0.016, -0.012, tFore);
    float dUlna = length(vec2(ly - ulnaY, lz - ulnaZ)) - mix(0.011, 0.0085, tFore);

    if (dUlna < 0.0 && (nz < 0.15 || ny < -0.25)) {
      outColor = COL_BONE;
      outSeam = abs(dUlna);
      outRegionScale = 0.011;
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.1;
    } else if (dBrachio < 0.0 && mx < 0.725) {
      outColor = COL_SPIRAL;
      outSeam = min(abs(dBrachio), min(abs(mx - 0.505), abs(mx - 0.725)));
      outRegionScale = 0.015;
      outFiberCoord = (ly * 0.82 - mx * 0.28) * 122.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
    } else if (mx > 0.715) {
      outColor = COL_TENDON;
      outSeam = min(abs(mx - 0.715), abs(dUlna));
      outRegionScale = 0.014;
      outHasFibers = 0.0;
      outMatKind = 1.0;
      outTendonRelief = 0.8;
    } else {
      float flexExtSplit = lz - 0.002 + ly * 0.35;
      if (flexExtSplit >= 0.0) {
        outColor = COL_FLEXOR;
        outSeam = min(min(abs(flexExtSplit), abs(dBrachio)), min(abs(dUlna), abs(mx - 0.715)));
        outRegionScale = 0.015;
        outFiberCoord = (ly * 0.92 + mx * 0.16) * 122.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else {
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(flexExtSplit), abs(dBrachio)), min(abs(dUlna), abs(mx - 0.715)));
        outRegionScale = 0.015;
        outFiberCoord = (ly * 0.90 - mx * 0.16) * 122.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      }
    }
    return;
  }

  // =========================================================================
  // 2. HEAD & NECK (Organic Temporalis Fan, Trapezoid Masseter, Cranium/Jaw,
  //    Twin Sternocleidomastoid V-Cords, Relaxed Upper Trapezius)
  // =========================================================================
  if (y > 1.652) {
    if (y > 1.755) {
      outRegionScale = 0.016;
      // Angled rectangular/trapezoid Masseter spanning zygomatic arch (y=1.825) down to jaw angle (y=1.762)
      float massCenterZ = mix(-0.006, 0.012, clamp((y - 1.762) / 0.072, 0.0, 1.0));
      float dMassY = max(1.764 - y, y - 1.832);
      float dMassZ = abs(z - massCenterZ) - 0.022;
      float dMasseter = max(dMassY, dMassZ);
      if (dMasseter < 0.0 && mx > 0.056 && nxAbs > 0.44) {
        outColor = COL_FLEXOR;
        outSeam = abs(dMasseter);
        outFiberCoord = (z * 0.85 + y * 0.45) * 120.0;
        outHasFibers = 0.88;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Fan-shaped Temporalis tucked organically into temporal fossa above zygomatic arch & behind orbit
      float tempW = mix(0.018, 0.056, smoothstep(1.842, 1.918, y)) * (1.0 - smoothstep(1.915, 1.948, y) * 0.85);
      float tempCenterZ = -0.020 - smoothstep(1.842, 1.930, y) * 0.012;
      float dTemp = max(max(1.842 - y, y - 1.946), abs(z - tempCenterZ) - tempW);
      if (dTemp < 0.0 && mx > 0.064 && nxAbs > 0.50) {
        outColor = COL_STABILIZER;
        outSeam = abs(dTemp);
        vec2 tempOrigin = vec2(-0.008, 1.835);
        vec2 toFan = normalize(vec2(z, y) - tempOrigin + vec2(1e-4));
        outFiberCoord = atan(toFan.y, toFan.x) * 26.0;
        outHasFibers = 0.85;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Cranium & Jaw subcutaneous Ivory Bone (clean brow/jaw contour without horizontal stripes)
      outColor = COL_BONE;
      outSeam = min(abs(dMasseter), abs(dTemp));
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.05;
      return;
    }

    // Neck (y 1.652..1.755): SCM V-cords to uClavicleMedial + relaxed Upper Trapezius
    vec3 sternalRoot = vec3(0.014, clavMed.y + 0.006, max(clavMed.z, 0.045));
    float dSCM = sdSeg3(vec3(mx, y, z), vec3(0.056, 1.762, -0.026), sternalRoot) - 0.0185;
    float dTrapNeck = sdSeg2(vec2(mx, y), vec2(0.028, 1.755), vec2(0.165, 1.660)) - 0.042;
    outRegionScale = 0.018;
    if (dSCM < 0.0 && nz > -0.25) {
      outColor = COL_SPIRAL;
      outSeam = abs(dSCM);
      outFiberCoord = (mx * 0.82 + y * 0.56) * 115.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
    } else if (nz < 0.12 || (dTrapNeck < 0.0 && z < 0.015)) {
      float nuchalCleft = abs(mx - 0.005);
      outColor = COL_STABILIZER;
      outSeam = min(abs(dSCM), nuchalCleft);
      outFiberCoord = (mx * 0.65 + y * 0.75) * 100.0;
      outHasFibers = 0.92;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
    } else {
      // Anterior infrahyoid column & laryngeal throat fascia
      outColor = COL_TENDON;
      outSeam = min(abs(dSCM), abs(mx - 0.010));
      outFiberCoord = mx * 110.0;
      outHasFibers = 0.0;
      outMatKind = 1.0;
      outTendonRelief = 0.75;
    }
    return;
  }

  // =========================================================================
  // 3. TORSO & PELVIS (Clavicle 1:1, Sternum, Pec Major, Serratus, Rectus Abdominis,
  //    Obliques, Iliac Crest, Trapezius, Scapular Spine, Infra/Teres, Lats,
  //    Thoracolumbar Fascia, Erector Spinae, Gluteus Medius & Maximus)
  // =========================================================================
  if (y > 0.960) {
    // Subcutaneous Clavicle locked 1:1 to uClavicleMedial -> uClavicleLateralL/R
    if (dClavicle < 0.0 && nz > 0.08) {
      outColor = COL_BONE;
      outSeam = abs(dClavicle);
      outRegionScale = 0.012;
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.1;
      return;
    }

    // Subcutaneous Iliac Crest curving anatomically from ASIS around flank to posterior PSIS
    float iliacY = nz >= 0.0
      ? 1.158 - smoothstep(0.085, 0.168, mx) * 0.032
      : 1.126 + smoothstep(0.045, 0.168, mx) * 0.022;
    float dIliac = abs(y - iliacY) - 0.0105;
    float ingY = 1.132 - smoothstep(0.135, 0.0, mx) * 0.148;

    if (nz >= 0.0 && (y >= ingY || mx <= 0.036)) {
      // --- ANTERIOR & ANTEROLATERAL TORSO ---
      // Sternum bone plate
      float dSternum = sdSeg2(vec2(mx, y), vec2(0.0, clavMed.y), vec2(0.0, 1.442)) - 0.0145;
      if (dSternum < 0.0 && nz > 0.42) {
        outColor = COL_BONE;
        outSeam = min(abs(dSternum), abs(dClavicle));
        outRegionScale = 0.014;
        outHasFibers = 0.0;
        outMatKind = 2.0;
        outTendonRelief = 0.1;
        return;
      }

      // Upper Trapezius sloping gently behind clavicle
      float trapTopLine = clavMed.y + 0.008 + smoothstep(0.02, 0.20, mx) * 0.032;
      if (y > trapTopLine && dClavicle > 0.0) {
        outColor = COL_STABILIZER;
        outSeam = abs(dClavicle);
        outRegionScale = 0.016;
        outFiberCoord = (mx * 0.56 + y * 0.82) * 100.0;
        outHasFibers = 0.92;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // SCM sternal head insertion
      float dSCMBase = sdSeg2(vec2(mx, y), vec2(0.050, 1.668), vec2(0.014, clavMed.y + 0.004)) - 0.015;
      if (dSCMBase < 0.0 && y > clavMed.y) {
        outColor = COL_SPIRAL;
        outSeam = abs(dSCMBase);
        outRegionScale = 0.015;
        outFiberCoord = (mx * 0.80 + y * 0.58) * 112.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Twin Pectoralis Major arched fan inserting into humeral crest (clamped tightly to anterior/lateral)
      float pecBottom = 1.422 + smoothstep(0.02, 0.18, mx) * 0.034 + smoothstep(0.14, 0.225, mx) * 0.072;
      float pecTop = clavMed.y - 0.006 + mx * 0.10;
      float dPec = max(max(pecBottom - y, y - pecTop), max(0.012 - mx, 0.14 - nz));
      if (dPec < 0.0) {
        outColor = COL_FLEXOR;
        vec2 toShoulder = normalize(vec2(max(activeClavLat.x, 0.215) - mx, 1.585 - y) + vec2(1e-4));
        float clavSplit = mix(0.05, abs((y - 1.562) - (mx - 0.02) * 0.22) * 1.6, uDetailLevel);
        outSeam = min(min(abs(dPec), abs(dSternum)), min(clavSplit, abs(dClavicle)));
        outRegionScale = 0.024;
        outFiberCoord = dot(vec2(mx, y), vec2(-toShoulder.y, toShoulder.x)) * 108.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Iliac Crest Ivory Ridge at lateral hip
      if (dIliac < 0.0 && y > 1.10 && mx > 0.088) {
        outColor = COL_BONE;
        outSeam = abs(dIliac);
        outRegionScale = 0.012;
        outHasFibers = 0.0;
        outMatKind = 2.0;
        outTendonRelief = 0.1;
        return;
      }

      // Twin Rectus Abdominis columns tapering organically down to Pubic Symphysis (ZERO gray pelvis box!)
      float rectusOuter = mix(0.064, 0.025, smoothstep(1.42, 0.985, y));
      float dRectus = max(max(mx - rectusOuter, 0.982 - y), y - pecBottom);
      if (dRectus < 0.0) {
        float lineaAlba = mx - 0.0075;
        float t1 = abs(y - 1.354 + mx * 0.07);
        float t2 = abs(y - 1.278 + mx * 0.06);
        float t3 = abs(y - 1.202 + mx * 0.05);
        float tendBand = min(t1, min(t2, t3));
        outRegionScale = 0.016;
        if (lineaAlba < 0.0 || tendBand < 0.0068) {
          outColor = COL_TENDON;
          outSeam = min(abs(lineaAlba), abs(tendBand - 0.0068));
          outHasFibers = 0.0;
          outMatKind = 1.0;
          outTendonRelief = 0.85;
        } else {
          outColor = COL_FLEXOR;
          outSeam = min(min(abs(dRectus), abs(lineaAlba)), abs(tendBand - 0.0068));
          outFiberCoord = mx * 115.0;
          outHasFibers = 0.96;
          outMatKind = 0.0;
          outTendonRelief = 0.0;
        }
        return;
      }

      // Serratus Anterior diagonal interlocking rib digitations (angled rib planes -> ZERO horizontal waist cut!)
      float ribBandBot = 1.275 + mx * 0.42;
      float ribBandTop = 1.505 + mx * 0.14;
      float dSerratus = max(max(ribBandBot - y, y - ribBandTop), 0.076 - mx);
      if (dSerratus < 0.0 && nz < 0.68) {
        float digWave = abs(sin((y - mx * 0.35 - z * 0.25) * 145.0)) * 0.010;
        float serrSeam = mix(abs(dSerratus), min(abs(dSerratus), digWave), uDetailLevel);
        outColor = COL_STABILIZER;
        outSeam = min(serrSeam, min(abs(dPec), abs(nz) * 0.036));
        outRegionScale = 0.018;
        outFiberCoord = (y * 0.86 - z * 0.50) * 112.0;
        outHasFibers = 0.95;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
        return;
      }

      // Thick organically rounded External Obliques sweeping down over Iliac Crest & Linea Semilunaris
      float dObliqueEdge = min(abs(mx - rectusOuter), abs(dSerratus));
      outColor = COL_STABILIZER;
      outSeam = min(min(dObliqueEdge, abs(dIliac)), min(abs(y - ingY), abs(nz) * 0.038));
      outRegionScale = 0.022;
      outFiberCoord = (mx * 0.72 + y * 0.69) * 108.0;
      outHasFibers = 0.96;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
      return;
    } else if (nz < 0.0) {
      // --- POSTERIOR & POSTEROLATERAL TORSO ---
      float spinalFurrow = abs(mx - 0.005);

      // Ivory Scapular Spine crest separating Upper/Mid Trapezius from Infraspinatus
      float dScapSpine = sdSeg2(vec2(mx, y), vec2(0.062, 1.545), vec2(0.188, 1.615)) - 0.010;
      if (dScapSpine < 0.0 && nz < -0.25) {
        outColor = COL_BONE;
        outSeam = abs(dScapSpine);
        outRegionScale = 0.012;
        outHasFibers = 0.0;
        outMatKind = 2.0;
        outTendonRelief = 0.1;
        return;
      }

      // Posterior Iliac Crest & Sacrum triangle crest
      if (dIliac < 0.0 && y > 1.10 && mx > 0.048) {
        outColor = COL_BONE;
        outSeam = abs(dIliac);
        outRegionScale = 0.012;
        outHasFibers = 0.0;
        outMatKind = 2.0;
        outTendonRelief = 0.1;
        return;
      }

      // 3-zone Trapezius Kite (C7 -> Acromion -> T12)
      float trapWidth = mix(0.014, 0.175, smoothstep(1.31, 1.58, y));
      if (y > 1.58) {
        trapWidth = mix(0.175, 0.068, smoothstep(1.58, 1.67, y));
      }
      float dTrap = max(mx - trapWidth, 1.305 - y);

      // Infraspinatus triangular volume below Scapular Spine + Teres Major armpit wall
      float dInfra = sdEllip2(vec2(mx, y), vec2(0.122, 1.515), vec2(0.060, 0.052));
      float dTeres = sdEllip2(vec2(mx, y), vec2(0.158, 1.472), vec2(0.046, 0.028));

      // Thoracolumbar Fascia Satin Diamond
      float fasciaW = (1.0 - abs((y - 1.205) / 0.112)) * 0.062;
      float dFascia = max(mx - max(0.0, fasciaW), abs(y - 1.205) - 0.112);

      // Erector Spinae twin lower-back extensor columns protruding lateral to Fascia Spine
      float dErector = sdEllip2(vec2(mx, y), vec2(0.046, 1.245), vec2(0.026, 0.115));

      // Gluteus Medius upper-lateral hip shelf under posterior iliac crest
      float dGlutMed = sdEllip2(vec2(mx, y), vec2(0.118, 1.118), vec2(0.072, 0.042));

      // Gluteus Maximus diagonal butterfly wings + carved Trochanteric Depression hollow
      float dTrochHollow = length(vec2(mx - 0.156, y - 1.005)) - 0.024;
      float glutLowerEdge = 0.942 + smoothstep(0.04, 0.16, mx) * 0.032;
      float dGlutMax = max(max(glutLowerEdge - y, y - 1.105), mx - 0.162);

      outRegionScale = 0.022;
      if (dTrochHollow < 0.0 && y < 1.055) {
        outColor = COL_TENDON;
        outSeam = min(abs(dTrochHollow), abs(dGlutMax));
        outHasFibers = 0.0;
        outMatKind = 1.0;
        outTendonRelief = 0.6;
      } else if (dGlutMax < 0.0 && y < 1.115) {
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(dGlutMax), spinalFurrow), min(abs(dGlutMed), abs(dTrochHollow)));
        outFiberCoord = (mx * 0.62 - y * 0.78) * 105.0;
        outHasFibers = 0.96;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dGlutMed < 0.0 && y >= 1.075) {
        outColor = COL_STABILIZER;
        outSeam = min(min(abs(dGlutMed), abs(dIliac)), min(abs(dFascia), abs(dGlutMax)));
        outFiberCoord = (mx * 0.85 + y * 0.52) * 105.0;
        outHasFibers = 0.94;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dTrap < 0.0) {
        outColor = COL_STABILIZER;
        outSeam = min(min(abs(dTrap), spinalFurrow), abs(dScapSpine));
        outFiberCoord = (y * 0.85 - mx * 0.45) * 105.0;
        outHasFibers = 0.96;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dTeres < 0.0 && y < 1.505) {
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(dTeres), abs(dInfra)), abs(dTrap));
        outFiberCoord = (mx * 0.88 - y * 0.45) * 112.0;
        outHasFibers = 0.96;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dInfra < 0.0) {
        outColor = COL_STABILIZER;
        outSeam = min(min(abs(dInfra), abs(dScapSpine)), min(abs(dTrap), abs(dTeres)));
        outFiberCoord = (y * 0.90 + mx * 0.38) * 108.0;
        outHasFibers = 0.95;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dErector < 0.0 && mx > 0.022 && y > 1.13 && y < 1.35) {
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(dErector), spinalFurrow), abs(dFascia));
        outFiberCoord = mx * 118.0;
        outHasFibers = 0.96;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dFascia < 0.0) {
        outColor = COL_TENDON;
        outSeam = min(abs(dFascia), spinalFurrow);
        outHasFibers = 0.0;
        outMatKind = 1.0;
        outTendonRelief = 0.88;
      } else if (y > 1.14 + mx * 0.35) {
        // Sweeping Latissimus Dorsi wings wrapping diagonally around flank
        outColor = COL_EXTENSOR;
        outSeam = min(min(abs(dTrap), abs(dTeres)), min(abs(dFascia), abs(y - (1.14 + mx * 0.35))));
        outFiberCoord = (mx * 0.68 - y * 0.73) * 106.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else {
        // Posterior External Oblique flank connecting ribs down to Iliac Crest
        outColor = COL_STABILIZER;
        outSeam = min(min(abs(dFascia), abs(dIliac)), min(abs(dGlutMed), abs(y - (1.14 + mx * 0.35))));
        outFiberCoord = (mx * 0.72 + y * 0.68) * 105.0;
        outHasFibers = 0.92;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      }
      return;
    }
  }

  // =========================================================================
  // 4. LOWER LIMB & FOOT (TFL, IT Band, Sartorius, 3-Head Quad, Patella,
  //    Adductors/Gracilis, Hamstrings, Shin Crest, Tibialis Anterior,
  //    Narrow Lateral Fibularis, Asymmetric Double-Head Gastroc, Deep-Cobalt
  //    Soleus, Achilles Tendon & Retinaculum)
  // =========================================================================
  if (y < 0.118) {
    float dRet = abs(y - 0.102);
    outColor = mix(COL_TENDON, COL_BONE, smoothstep(0.055, 0.01, y));
    outSeam = dRet;
    outRegionScale = 0.014;
    outHasFibers = 0.0;
    outMatKind = y < 0.04 ? 2.0 : 1.0;
    outTendonRelief = 0.75;
    return;
  }

  if (y >= 0.565) {
    float tThigh = clamp((1.090 - y) / 0.508, 0.0, 1.0);
    float legCx = mix(0.088, 0.134, tThigh);
    float legCz = mix(-0.002, -0.033, tThigh);
    float lx = mx - legCx;
    float lz = z - legCz;
    outRegionScale = 0.020;

    // Patella Ivory Bone & Satin Patellar Tendon
    float dPatella = sdEllip2(vec2(lx, y), vec2(0.0, 0.592), vec2(0.024, 0.024));
    if (dPatella < 0.0 && nz > 0.35) {
      outColor = COL_BONE;
      outSeam = abs(dPatella);
      outRegionScale = 0.014;
      outHasFibers = 0.0;
      outMatKind = 2.0;
      outTendonRelief = 0.1;
      return;
    }
    float dPatTendon = sdEllip2(vec2(lx, y), vec2(0.0, 0.585), vec2(0.036, 0.042));
    if (dPatTendon < 0.0 && nz > 0.12) {
      outColor = COL_TENDON;
      outSeam = min(abs(dPatTendon), abs(dPatella));
      outRegionScale = 0.015;
      outHasFibers = 0.0;
      outMatKind = 1.0;
      outTendonRelief = 0.85;
      return;
    }

    // Iliotibial (IT) Band lateral satin strap (outer thigh down to Gerdy's tubercle)
    float dITBand = abs(lz - 0.002) - 0.0165;
    if (dITBand < 0.0 && lx > 0.042 && y < 0.945) {
      outColor = COL_TENDON;
      outSeam = min(abs(dITBand), abs(y - 0.945));
      outRegionScale = 0.014;
      outHasFibers = 0.0;
      outMatKind = 1.0;
      outTendonRelief = 0.88;
      return;
    }

    // Tensor Fasciae Latae (TFL) upper-lateral pocket above IT Band
    float dTFL = sdEllip2(vec2(lz, y), vec2(0.016, 0.985), vec2(0.036, 0.062));
    if (dTFL < 0.0 && lx > 0.034) {
      outColor = COL_STABILIZER;
      outSeam = min(abs(dTFL), abs(y - 0.945));
      outFiberCoord = (lz * 0.82 + y * 0.45) * 108.0;
      outHasFibers = 0.95;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
      return;
    }

    // Sartorius diagonal S-ribbon sash sweeping ASIS -> inner knee
    float sartX = mix(0.052, -0.046, smoothstep(0.04, 0.92, tThigh));
    float sartZ = mix(0.048, 0.014, smoothstep(0.04, 0.92, tThigh));
    float dSartorius = length(vec2((lx - sartX) * 1.12, (lz - sartZ) * 0.92)) - 0.0145;
    if (dSartorius < 0.0 && nz > -0.15) {
      outColor = COL_SPIRAL;
      outSeam = abs(dSartorius);
      outRegionScale = 0.014;
      outFiberCoord = (lx * 0.88 + y * 0.46) * 118.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
      return;
    }

    if (nz >= -0.08) {
      // ANTERIOR THIGH: Rectus Femoris central teardrop, VMO medial teardrop, Vastus Lateralis, Adductors
      float dRectFem = sdEllip2(vec2(lx, y), vec2(0.002, 0.835), vec2(0.032, 0.188));
      float dVMO = sdEllip2(vec2(lx, y), vec2(-0.032, 0.672), vec2(0.030, 0.085));
      float dAdductor = sdEllip2(vec2(lx, y), vec2(-0.050, 0.915), vec2(0.046, 0.132));

      if (dRectFem < 0.0) {
        outColor = COL_FLEXOR;
        outSeam = min(min(abs(dRectFem), abs(dSartorius)), abs(dPatTendon));
        outFiberCoord = lx * 118.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dVMO < 0.0) {
        outColor = COL_FLEXOR;
        outSeam = min(min(abs(dVMO), abs(dRectFem)), min(abs(dSartorius), abs(dPatTendon)));
        outFiberCoord = (lx * 0.72 + y * 0.68) * 116.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else if (dAdductor < 0.0 && lx < -0.018) {
        outColor = COL_STABILIZER;
        outSeam = min(min(abs(dAdductor), abs(dSartorius)), abs(nz + 0.08) * 0.036);
        outFiberCoord = (lx * 0.76 - y * 0.64) * 112.0;
        outHasFibers = 0.95;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else {
        outColor = COL_FLEXOR;
        outSeam = min(min(abs(dRectFem), abs(dITBand)), min(abs(dTFL), abs(dPatTendon)));
        outFiberCoord = (lx * 0.90 - y * 0.25) * 112.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      }
      return;
    } else {
      // POSTERIOR THIGH: Gluteus Maximus wrap + Hamstrings (Biceps Femoris lateral / Semitendinosus medial)
      float dPopliteal = sdEllip2(vec2(lx, y), vec2(0.0, 0.578), vec2(0.024, 0.034));
      if (dPopliteal < 0.0) {
        outColor = COL_TENDON;
        outSeam = abs(dPopliteal);
        outHasFibers = 0.0;
        outMatKind = 1.0;
        outTendonRelief = 0.65;
      } else if (y > 0.948) {
        outColor = COL_EXTENSOR;
        outSeam = abs(y - 0.948);
        outFiberCoord = (lx * 0.62 - y * 0.78) * 104.0;
        outHasFibers = 0.95;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      } else {
        float hamSplit = abs(lx - 0.002);
        outColor = COL_EXTENSOR;
        outSeam = min(min(hamSplit, abs(dITBand)), min(abs(dPopliteal), abs(y - 0.948)));
        outFiberCoord = lx * 116.0;
        outHasFibers = 1.0;
        outMatKind = 0.0;
        outTendonRelief = 0.0;
      }
      return;
    }
  }

  // LOWER LEG / CRUS (Knee -> Ankle): STRICT FUNCTIONAL COLOR CODING!
  // Zero green sock: anterior Ivory tibia crest + Terracotta Tibialis Anterior + narrow outer
  // Sage Fibularis + Cobalt asymmetric Gastroc + Deep-Cobalt Soleus + Satin Achilles Tendon!
  float tCalf = clamp((0.582 - y) / 0.475, 0.0, 1.0);
  float cCx = mix(0.134, 0.172, tCalf);
  float cCz = mix(-0.033, -0.066, tCalf);
  float clx = mx - cCx; // +clx = lateral/outer (fibular), -clx = medial/inner (tibial)
  float clz = z - cCz;
  outRegionScale = 0.016;

  // Subcutaneous Anterior Tibia Crest + Medial Malleolus
  float dShinBone = abs(clx + 0.010) - 0.0085;
  if (dShinBone < 0.0 && nz > 0.42 && y < 0.535) {
    outColor = COL_BONE;
    outSeam = abs(dShinBone);
    outRegionScale = 0.010;
    outHasFibers = 0.0;
    outMatKind = 2.0;
    outTendonRelief = 0.1;
    return;
  }

  // Popliteal Tendon Diamond just behind Knee
  float dPopLow = sdEllip2(vec2(clx, y), vec2(0.0, 0.558), vec2(0.022, 0.030));
  if (dPopLow < 0.0 && nz < -0.25) {
    outColor = COL_TENDON;
    outSeam = abs(dPopLow);
    outHasFibers = 0.0;
    outMatKind = 1.0;
    outTendonRelief = 0.65;
    return;
  }

  // Crisp Satin Achilles Tendon Plate tapering from calf into heel
  float achW = mix(0.015, 0.027, smoothstep(0.12, 0.345, y));
  float dAchilles = max(abs(clx) - achW, y - 0.345);
  if (dAchilles < 0.0 && nz < -0.18) {
    outColor = COL_TENDON;
    outSeam = min(abs(dAchilles), abs(y - 0.12));
    outHasFibers = 0.0;
    outMatKind = 1.0;
    outTendonRelief = 0.88;
    return;
  }

  // Narrow Lateral Fibularis / Peroneus Longus & Brevis strip strictly down OUTER fibular side!
  float dFibularis = max(abs(clz + 0.002) - 0.022, 0.026 - clx);
  if (dFibularis < 0.0 && clx > 0.026 && abs(nz) < 0.58) {
    outColor = COL_STABILIZER;
    outSeam = min(abs(dFibularis), abs(y - 0.12));
    outFiberCoord = clz * 116.0;
    outHasFibers = 0.96;
    outMatKind = 0.0;
    outTendonRelief = 0.0;
    return;
  }

  if (nz >= 0.12) {
    // Tibialis Anterior (TERRACOTTA Flexor/Dorsiflexor lateral to Ivory Shin Crest)
    outColor = COL_FLEXOR;
    outSeam = min(min(abs(dShinBone), abs(dFibularis)), abs(y - 0.12));
    outFiberCoord = clx * 120.0;
    outHasFibers = 1.0;
    outMatKind = 0.0;
    outTendonRelief = 0.0;
  } else {
    // Asymmetric Diamond Double-Head Gastrocnemius (Medial hangs lower/fuller than Lateral)
    float dGastroMed = sdEllip2(vec2(clx, y), vec2(-0.019, 0.408), vec2(0.028, 0.132));
    float dGastroLat = sdEllip2(vec2(clx, y), vec2(0.020, 0.432), vec2(0.026, 0.112));
    if (dGastroMed < 0.0 || dGastroLat < 0.0) {
      float headCleft = abs(clx + 0.001);
      outColor = COL_EXTENSOR;
      outSeam = min(min(abs(dGastroMed), abs(dGastroLat)), min(headCleft, abs(dPopLow)));
      outFiberCoord = (clx * 0.92 + y * 0.24) * 118.0;
      outHasFibers = 1.0;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
    } else {
      // Lower Soleus emerging cleanly beneath Gastrocnemius heads (DEEPER COBALT EXTENSOR — NEVER GREEN!)
      outColor = COL_EXTENSOR_DEEP;
      outSeam = min(min(abs(dGastroMed), abs(dGastroLat)), min(abs(dAchilles), abs(dFibularis)));
      outFiberCoord = (clx * 0.85 - y * 0.34) * 112.0;
      outHasFibers = 0.95;
      outMatKind = 0.0;
      outTendonRelief = 0.0;
    }
  }
}
`;

function createEcorcheMaterial(opts: {
  detailed: boolean;
  translucent: boolean;
  ghost: boolean;
  rawScale: number;
}): THREE.MeshPhongMaterial {
  const mat = new THREE.MeshPhongMaterial({
    color: new THREE.Color('#FFFFFF'),
    emissive: new THREE.Color('#1B130C'),
    emissiveIntensity: opts.ghost ? 0.14 : 0.04,
    specular: new THREE.Color('#FFF7E6'),
    shininess: 22,
    side: THREE.FrontSide,
    transparent: opts.translucent,
    depthWrite: !opts.translucent,
    opacity: opts.translucent ? 0.54 : 1.0,
  });

  const uniforms: EcorcheShaderUniforms = {
    uRawScale: { value: opts.rawScale },
    uDetailLevel: { value: opts.detailed ? 1.0 : 0.0 },
    uOpacity: { value: opts.translucent ? 0.54 : 1.0 },
    uTranslucent: { value: opts.translucent ? 1.0 : 0.0 },
    uGhostMode: { value: opts.ghost ? 1.0 : 0.0 },
    uBumpStrength: { value: opts.ghost ? 0.28 : 1.0 },
    uClavicleMedial: { value: new THREE.Vector3(0.0, 1.615, 0.085) },
    uClavicleLateralL: { value: new THREE.Vector3(0.205, 1.648, -0.025) },
    uClavicleLateralR: { value: new THREE.Vector3(-0.205, 1.648, -0.025) },
  };
  mat.userData.codexUniforms = uniforms;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${MUSCLE_VERTEX_COMMON}`)
      .replace(
        '#include <begin_vertex>',
        `vRestPos = aRestPos;
vRestNorm = aRestNorm;
float codexBellyH = evaluateVertexBellyHeight(
  aRestPos,
  normalize(aRestNorm),
  uClavicleMedial,
  uClavicleLateralL,
  uClavicleLateralR
);
float codexMaxGroove = 0.0115;
float codexMinBelly = 0.0020;
float codexAbsX = abs(aRestPos.x);
if (codexAbsX > 0.74 && aRestPos.y > 1.44 && aRestPos.y < 1.74) {
  codexMaxGroove = mix(0.0075, 0.0030, smoothstep(0.74, 0.90, codexAbsX));
  codexMinBelly = mix(0.0018, 0.0012, smoothstep(0.74, 0.90, codexAbsX));
} else if (aRestPos.y < 0.14) {
  codexMaxGroove = mix(0.0075, 0.0030, smoothstep(0.14, 0.02, aRestPos.y));
  codexMinBelly = mix(0.0018, 0.0012, smoothstep(0.14, 0.02, aRestPos.y));
} else if (aRestPos.y > 1.74) {
  codexMaxGroove = 0.0030;
  codexMinBelly = 0.0012;
} else if (codexAbsX > 0.48 || aRestPos.y < 0.56 || aRestPos.y > 1.66) {
  codexMaxGroove = 0.0075;
  codexMinBelly = 0.0018;
}
float codexInsetMeters = mix(codexMaxGroove, codexMinBelly, clamp(codexBellyH, 0.0, 1.0));
float codexLocalInset = codexInsetMeters / max(uRawScale, 0.1);
vec3 transformed = vec3(position) - normalize(normal) * codexLocalInset;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MUSCLE_FRAGMENT_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 codexMuscleCol;
float codexSeamDist;
float codexRegionScale;
float codexFiberCoord;
float codexHasFibers;
float codexMatKind;
float codexTendonRelief;
evaluateEcorcheAnatomy(
  vRestPos,
  normalize(vRestNorm),
  uClavicleMedial,
  uClavicleLateralL,
  uClavicleLateralR,
  codexMuscleCol,
  codexSeamDist,
  codexRegionScale,
  codexFiberCoord,
  codexHasFibers,
  codexMatKind,
  codexTendonRelief
);

float codexEdgeNorm = clamp(codexSeamDist / max(codexRegionScale, 0.006), 0.0, 1.0);
float codexDomeHeight = sqrt(clamp(1.0 - pow(1.0 - codexEdgeNorm, 2.0), 0.0, 1.0));
float codexFiberPrimary = sin(codexFiberCoord * 2.25);
float codexFiberBundle = sin(codexFiberCoord * 4.5 + 0.65);
float codexFiberWave = (codexFiberPrimary * 0.65 + codexFiberBundle * 0.35) * 0.5 + 0.5;
float codexFiberWeight = codexHasFibers * mix(0.45, 1.0, uDetailLevel);

// Resolution-independent anti-aliased inter-muscular ink seams + fiber pigment contrast
float codexSeamAA = max(0.0018, fwidth(codexSeamDist) * 1.35);
float codexSeamMask = 1.0 - smoothstep(0.0010, 0.0010 + codexSeamAA, codexSeamDist);
float codexFiberTint = 1.0 - codexFiberWave * (mix(0.06, 0.22, uDetailLevel) * codexHasFibers);
vec3 codexBaseColor = mix(codexMuscleCol * codexFiberTint, COL_INK, codexSeamMask * mix(0.64, 0.86, uDetailLevel));
if (uGhostMode > 0.5) {
  codexBaseColor = mix(vec3(0.64, 0.53, 0.40), codexBaseColor, 0.38);
}
diffuseColor.rgb = codexBaseColor;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 codexGeoN = normalize(normal);
vec3 codexViewDir = normalize(vViewPosition);

// High-resolution analytic sculpt height -> screen-space dFdx/dFdy surface-gradient normal perturbation
float codexHFrag = codexDomeHeight * 0.78 + codexFiberWave * 0.16 * codexFiberWeight + codexTendonRelief * 0.06;
vec3 codexPosV = -vViewPosition;
vec3 codexDPdx = dFdx(codexPosV);
vec3 codexDPdy = dFdy(codexPosV);
vec3 codexR1 = cross(codexDPdy, codexGeoN);
vec3 codexR2 = cross(codexGeoN, codexDPdx);
float codexDet = dot(codexDPdx, codexR1);
vec3 codexPerturbedN = codexGeoN;
if (abs(codexDet) > 1e-6) {
  vec3 codexSurfGrad = sign(codexDet) * (dFdx(codexHFrag) * codexR1 + dFdy(codexHFrag) * codexR2);
  float codexBumpAmp = mix(0.0075, 0.0115, uDetailLevel) * uBumpStrength;
  if (codexMatKind > 1.5) codexBumpAmp *= 0.45;
  vec3 codexGradTerm = codexSurfGrad * codexBumpAmp / abs(codexDet);
  float codexGradLen = length(codexGradTerm);
  if (codexGradLen > 1.15) {
    codexGradTerm *= 1.15 / codexGradLen;
  }
  codexPerturbedN = normalize(codexGeoN - codexGradTerm);
}

// 3-Point Museum Écorché Chiaroscuro lighting (raking warm key + cool sepia-slate fill + warm SSS + crevice AO)
vec3 codexLKey = normalize(vec3(-0.58, 0.56, 0.59));
vec3 codexLFill = normalize(vec3(0.68, -0.18, 0.54));
vec3 codexLRim = normalize(vec3(0.32, 0.55, -0.76));

float codexKeyWrap = clamp(dot(codexPerturbedN, codexLKey) * 0.55 + 0.45, 0.0, 1.0);
float codexFillWrap = clamp(dot(codexPerturbedN, codexLFill) * 0.5 + 0.5, 0.0, 1.0);
float codexBackWrap = clamp(dot(codexPerturbedN, codexLRim) * 0.5 + 0.5, 0.0, 1.0);

float codexCreviceAO = codexMatKind > 1.5
  ? mix(0.76, 1.0, smoothstep(0.0, 0.22, codexEdgeNorm))
  : mix(0.42, 1.0, smoothstep(0.0, 0.22, codexEdgeNorm));

vec3 codexDirectLight = vec3(1.00, 0.96, 0.89) * (codexKeyWrap * 0.90)
                      + vec3(0.56, 0.55, 0.58) * (codexFillWrap * 0.24)
                      + vec3(0.95, 0.90, 0.80) * (pow(codexBackWrap, 2.0) * 0.16);
codexDirectLight = (codexDirectLight + vec3(0.085, 0.072, 0.060)) * codexCreviceAO;

// Warm organic subsurface scatter along muscle light terminator
float codexSssTerm = smoothstep(-0.22, 0.35, dot(codexPerturbedN, codexLKey)) * (1.0 - clamp(dot(codexPerturbedN, codexLKey), 0.0, 1.0));
vec3 codexSssGlow = codexMatKind < 0.5 ? vec3(0.16, 0.055, 0.025) * codexSssTerm * (1.0 - codexSeamMask) : vec3(0.0);

// Material specular differentiation: matte-satin muscle fibers vs pearlescent satin tendons vs matte bone
vec3 codexHalf = normalize(codexLKey + codexViewDir);
float codexNdotH = max(dot(codexPerturbedN, codexHalf), 0.0);
float codexSpec = 0.0;
if (codexMatKind < 0.5) {
  codexSpec = pow(codexNdotH, 14.0) * (0.09 + 0.07 * codexFiberWave * codexFiberWeight) * codexCreviceAO;
} else if (codexMatKind < 1.5) {
  codexSpec = pow(codexNdotH, 28.0) * 0.26 * codexCreviceAO;
} else {
  codexSpec = pow(codexNdotH, 16.0) * 0.08 * codexCreviceAO;
}

vec3 codexSculptedLight = diffuseColor.rgb * codexDirectLight + codexSssGlow * diffuseColor.rgb + vec3(1.0, 0.97, 0.91) * codexSpec;
if (uGhostMode > 0.5) {
  codexSculptedLight = mix(codexSculptedLight, diffuseColor.rgb * 1.12, 0.35);
}

// Razor-sharp unperturbed iron-gall archival ink silhouette rim
float codexViewDot = clamp(abs(codexGeoN.z), 0.0, 1.0);
float codexRimAA = max(0.055, fwidth(codexViewDot) * 1.15);
float codexRimMask = 1.0 - smoothstep(0.14, 0.18 + codexRimAA, codexViewDot);
float codexRimStrength = uGhostMode > 0.5 ? 0.55 : 0.88;
outgoingLight = mix(codexSculptedLight, COL_INK, clamp(codexRimMask * codexRimStrength, 0.0, 1.0));

if (uTranslucent > 0.5) {
  float codexSeamAlphaBoost = max(codexSeamMask * 0.78, codexRimMask * 0.82);
  diffuseColor.a = clamp(max(uOpacity, codexSeamAlphaBoost), 0.0, 1.0);
}
#include <opaque_fragment>`,
      );
  };

  mat.customProgramCacheKey = () =>
    `codex-sculpted-ecorche-v3-${opts.translucent ? 'tri' : 'solid'}-${opts.ghost ? 'ghost' : 'live'}`;

  return mat;
}

/**
 * Clones `mannequin-3.glb`'s SkinnedMesh with static T-pose `aRestPos` + `aRestNorm` attributes
 * baked BEFORE posing, binds it directly to the exact same `THREE.Skeleton` instance (zero lag!),
 * and attaches it inside `anatScene` with strict inward normal inset so 0.00 pixels ever overflow Layer 3 Skin.
 */
export function createConformalMuscleBundle(
  anatScene: THREE.Object3D,
  initialDetailed: boolean,
): ConformalMuscleBundle | null {
  anatScene.updateMatrixWorld(true);

  let sourceSkinned: THREE.SkinnedMesh | null = null;
  anatScene.traverse((obj) => {
    if (!sourceSkinned && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
      sourceSkinned = obj as THREE.SkinnedMesh;
    }
  });

  if (!sourceSkinned) return null;
  const skinMesh = sourceSkinned as THREE.SkinnedMesh;
  if (!skinMesh.geometry || !skinMesh.parent) return null;

  // Measure unposed T-pose rest Box3 directly in raw bind-geometry space (height ~3.2514 -> scale ~0.6151).
  // NEVER pre-multiply by skinMesh.matrixWorld, whose 0.018421 FBX parent scale is cancelled by boneInverses.
  const rawBox = new THREE.Box3();
  const posAttr = skinMesh.geometry.getAttribute('position');
  const tmp = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i += 1) {
    tmp.fromBufferAttribute(posAttr, i);
    rawBox.expandByPoint(tmp);
  }

  const rawHeight = Math.max(1e-4, rawBox.max.y - rawBox.min.y);
  const rawScale = 2.0 / rawHeight;
  const cx = (rawBox.min.x + rawBox.max.x) * 0.5;
  const cz = (rawBox.min.z + rawBox.max.z) * 0.5;
  const minY = rawBox.min.y;

  const muscleGeom = skinMesh.geometry.clone();
  if (!muscleGeom.getAttribute('normal')) {
    muscleGeom.computeVertexNormals();
  }
  const mPos = muscleGeom.getAttribute('position');
  const mNorm = muscleGeom.getAttribute('normal');
  const restPosArr = new Float32Array(mPos.count * 3);
  const restNormArr = new Float32Array(mPos.count * 3);
  const nTmp = new THREE.Vector3();

  for (let i = 0; i < mPos.count; i += 1) {
    tmp.fromBufferAttribute(mPos, i);
    restPosArr[i * 3] = (tmp.x - cx) * rawScale;
    restPosArr[i * 3 + 1] = (tmp.y - minY) * rawScale;
    restPosArr[i * 3 + 2] = (tmp.z - cz) * rawScale;

    nTmp.fromBufferAttribute(mNorm, i).normalize();
    restNormArr[i * 3] = nTmp.x;
    restNormArr[i * 3 + 1] = nTmp.y;
    restNormArr[i * 3 + 2] = nTmp.z;
  }

  muscleGeom.setAttribute('aRestPos', new THREE.BufferAttribute(restPosArr, 3));
  muscleGeom.setAttribute('aRestNorm', new THREE.BufferAttribute(restNormArr, 3));

  const solidMat = createEcorcheMaterial({
    detailed: initialDetailed,
    translucent: false,
    ghost: false,
    rawScale,
  });
  const triLayerMat = createEcorcheMaterial({
    detailed: initialDetailed,
    translucent: true,
    ghost: false,
    rawScale,
  });
  const ghostMat = createEcorcheMaterial({
    detailed: false,
    translucent: false,
    ghost: true,
    rawScale,
  });

  const muscleMesh = new THREE.SkinnedMesh(muscleGeom, solidMat);
  muscleMesh.name = 'codex-conformal-ecorche-muscle';
  muscleMesh.position.copy(skinMesh.position);
  muscleMesh.quaternion.copy(skinMesh.quaternion);
  muscleMesh.scale.copy(skinMesh.scale);
  muscleMesh.castShadow = false;
  muscleMesh.receiveShadow = false;
  muscleMesh.frustumCulled = false;
  muscleMesh.visible = false;
  muscleMesh.renderOrder = 2;

  // Bind directly to the exact same skeleton instance & bindMatrix as Layer 3 Skin!
  muscleMesh.bind(skinMesh.skeleton, skinMesh.bindMatrix);
  skinMesh.parent.add(muscleMesh);

  const materials = [solidMat, triLayerMat, ghostMat];

  const setDetailLevel = (detailed: boolean) => {
    const val = detailed ? 1.0 : 0.0;
    const uSolid = solidMat.userData.codexUniforms as EcorcheShaderUniforms | undefined;
    const uTri = triLayerMat.userData.codexUniforms as EcorcheShaderUniforms | undefined;
    if (uSolid) uSolid.uDetailLevel.value = val;
    if (uTri) uTri.uDetailLevel.value = val;
  };

  const setClavicleAnchors = (
    medial: THREE.Vector3,
    lateralL: THREE.Vector3,
    lateralR: THREE.Vector3,
  ) => {
    for (const m of materials) {
      const u = m.userData.codexUniforms as EcorcheShaderUniforms | undefined;
      if (!u) continue;
      u.uClavicleMedial.value.copy(medial);
      u.uClavicleLateralL.value.copy(lateralL);
      u.uClavicleLateralR.value.copy(lateralR);
    }
  };

  const dispose = () => {
    muscleMesh.parent?.remove(muscleMesh);
    muscleGeom.dispose();
    solidMat.dispose();
    triLayerMat.dispose();
    ghostMat.dispose();
  };

  return {
    mesh: muscleMesh,
    solidMat,
    triLayerMat,
    ghostMat,
    setDetailLevel,
    setClavicleAnchors,
    dispose,
  };
}
