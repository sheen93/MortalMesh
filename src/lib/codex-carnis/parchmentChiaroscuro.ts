import * as THREE from 'three';

export type ZAnatomyPaletteRole =
  | 'muscleFlexor'
  | 'muscleExtensor'
  | 'muscleStabilizer'
  | 'muscleSpiral'
  | 'muscleTendon'
  | 'skeleton'
  | 'skin';

export interface ZAnatomyMaterialSet {
  solid: Record<ZAnatomyPaletteRole, THREE.MeshStandardMaterial>;
  triLayer: {
    skeleton: THREE.MeshStandardMaterial;
    muscleFlexor: THREE.MeshStandardMaterial;
    muscleExtensor: THREE.MeshStandardMaterial;
    muscleStabilizer: THREE.MeshStandardMaterial;
    muscleSpiral: THREE.MeshStandardMaterial;
    muscleTendon: THREE.MeshStandardMaterial;
    skin: THREE.MeshStandardMaterial;
  };
  setDetailLevel: (detailed: boolean) => void;
  dispose: () => void;
}

interface ChiaroscuroUniforms {
  uDetailLevel: { value: number };
  uInkColor: { value: THREE.Color };
  uCreviceTint: { value: THREE.Color };
  uInkThreshold: { value: number };
  uInkStrength: { value: number };
  uCavityStrength: { value: number };
  uMode: { value: number }; // 0 = opaque chiaroscuro, 1 = translucent tri-layer muscle, 2 = vellum tri-layer skin
  uBaseOpacity: { value: number };
  uRimOpacity: { value: number };
}

interface ChiaroscuroSpec {
  key: string;
  color: string;
  emissive: string;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  creviceTint: string;
  inkColor: string;
  inkThreshold: number;
  inkStrength: number;
  cavityStrength: number;
  mode: 0 | 1 | 2;
  baseOpacity: number;
  rimOpacity: number;
  detailed: boolean;
}

function createChiaroscuroMaterial(spec: ChiaroscuroSpec): THREE.MeshStandardMaterial {
  const translucent = spec.mode !== 0;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.color),
    emissive: new THREE.Color(spec.emissive),
    emissiveIntensity: spec.emissiveIntensity,
    roughness: spec.roughness,
    metalness: spec.metalness,
    side: THREE.FrontSide,
    transparent: translucent,
    depthWrite: !translucent,
    opacity: translucent ? spec.baseOpacity : 1.0,
  });

  const uniforms: ChiaroscuroUniforms = {
    uDetailLevel: { value: spec.detailed ? 1.0 : 0.0 },
    uInkColor: { value: new THREE.Color(spec.inkColor) },
    uCreviceTint: { value: new THREE.Color(spec.creviceTint) },
    uInkThreshold: { value: spec.inkThreshold },
    uInkStrength: { value: spec.inkStrength },
    uCavityStrength: { value: spec.cavityStrength },
    uMode: { value: spec.mode },
    uBaseOpacity: { value: spec.baseOpacity },
    uRimOpacity: { value: spec.rimOpacity },
  };
  mat.userData.codexUniforms = uniforms;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uDetailLevel;
uniform vec3 uInkColor;
uniform vec3 uCreviceTint;
uniform float uInkThreshold;
uniform float uInkStrength;
uniform float uCavityStrength;
uniform float uMode;
uniform float uBaseOpacity;
uniform float uRimOpacity;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 codexN = normalize(normal);
vec3 codexDNdx = dFdx(codexN);
vec3 codexDNdy = dFdy(codexN);
vec3 codexPosV = -vViewPosition;
vec3 codexDPdx = dFdx(codexPosV);
vec3 codexDPdy = dFdy(codexPosV);
float codexDiv = dot(codexDNdx, normalize(codexDPdx + vec3(1e-6))) + dot(codexDNdy, normalize(codexDPdy + vec3(1e-6)));
float codexConcave = smoothstep(-0.06, -1.25, codexDiv);
float codexBend = clamp((length(codexDNdx) + length(codexDNdy)) * 0.42, 0.0, 1.0);
float codexCavity = clamp(codexConcave * 0.72 + codexBend * 0.40, 0.0, 1.0);
float codexCavScale = uCavityStrength * mix(0.68, 1.12, uDetailLevel);
outgoingLight = mix(outgoingLight, outgoingLight * uCreviceTint, clamp(codexCavity * codexCavScale, 0.0, 0.78));

float codexViewDot = clamp(abs(codexN.z), 0.0, 1.0);
float codexRimAA = max(0.05, fwidth(codexViewDot) * 1.15);
float codexRimMask = 1.0 - smoothstep(max(0.01, uInkThreshold - 0.03), uInkThreshold + codexRimAA, codexViewDot);
float codexRimBoost = uMode > 1.5 ? 0.94 : uInkStrength * mix(0.84, 1.0, uDetailLevel);
outgoingLight = mix(outgoingLight, uInkColor, clamp(codexRimMask * codexRimBoost, 0.0, 1.0));

if (uMode > 1.5) {
  diffuseColor.a = mix(uBaseOpacity, uRimOpacity, codexRimMask);
} else if (uMode > 0.5) {
  float codexDetailAlpha = max(codexCavity * 0.74, codexRimMask * 0.80);
  diffuseColor.a = clamp(max(uBaseOpacity, codexDetailAlpha), 0.0, 1.0);
}
#include <opaque_fragment>`,
      );
  };

  mat.customProgramCacheKey = () =>
    `codex-chiaroscuro-z-v1-${spec.key}-m${spec.mode}`;

  return mat;
}

/**
 * Museum-grade Archival Chiaroscuro Material Set implementing Dr. Altheia's locked
 * 6-color clinical functional palette + pearlescent satin tendons + ivory bone + vellum skin,
 * plus depth-ordered Simultaneous 3-Layer Inspection clones.
 */
export function createZAnatomyMaterialSet(initialDetailed: boolean): ZAnatomyMaterialSet {
  const defs: Array<{
    role: ZAnatomyPaletteRole;
    color: string;
    emissive: string;
    emissiveIntensity: number;
    roughness: number;
    metalness: number;
    creviceTint: string;
    inkThreshold: number;
    inkStrength: number;
    cavityStrength: number;
  }> = [
    {
      role: 'muscleFlexor',
      color: '#C76743',
      emissive: '#3D190C',
      emissiveIntensity: 0.06,
      roughness: 0.62,
      metalness: 0.02,
      creviceTint: '#592715',
      inkThreshold: 0.16,
      inkStrength: 0.84,
      cavityStrength: 0.68,
    },
    {
      role: 'muscleExtensor',
      color: '#3E638C',
      emissive: '#122132',
      emissiveIntensity: 0.06,
      roughness: 0.64,
      metalness: 0.02,
      creviceTint: '#1C2F45',
      inkThreshold: 0.16,
      inkStrength: 0.84,
      cavityStrength: 0.68,
    },
    {
      role: 'muscleStabilizer',
      color: '#4E7B61',
      emissive: '#14291D',
      emissiveIntensity: 0.06,
      roughness: 0.65,
      metalness: 0.02,
      creviceTint: '#1F3A2B',
      inkThreshold: 0.16,
      inkStrength: 0.84,
      cavityStrength: 0.68,
    },
    {
      role: 'muscleSpiral',
      color: '#C98B32',
      emissive: '#3B2608',
      emissiveIntensity: 0.06,
      roughness: 0.58,
      metalness: 0.03,
      creviceTint: '#57390F',
      inkThreshold: 0.16,
      inkStrength: 0.84,
      cavityStrength: 0.68,
    },
    {
      role: 'muscleTendon',
      color: '#8AA3A2',
      emissive: '#222F2F',
      emissiveIntensity: 0.06,
      roughness: 0.34,
      metalness: 0.08,
      creviceTint: '#465B5B',
      inkThreshold: 0.15,
      inkStrength: 0.80,
      cavityStrength: 0.48,
    },
    {
      role: 'skeleton',
      color: '#FBF5E8',
      emissive: '#3D2F20',
      emissiveIntensity: 0.08,
      roughness: 0.72,
      metalness: 0.01,
      creviceTint: '#C8B18A',
      inkThreshold: 0.18,
      inkStrength: 0.88,
      cavityStrength: 0.64,
    },
    {
      role: 'skin',
      color: '#F3E2C5',
      emissive: '#3B2E1E',
      emissiveIntensity: 0.09,
      roughness: 0.68,
      metalness: 0.01,
      creviceTint: '#D6BE99',
      inkThreshold: 0.17,
      inkStrength: 0.86,
      cavityStrength: 0.36,
    },
  ];

  const solid = {} as Record<ZAnatomyPaletteRole, THREE.MeshStandardMaterial>;
  for (const d of defs) {
    solid[d.role] = createChiaroscuroMaterial({
      key: d.role,
      color: d.color,
      emissive: d.emissive,
      emissiveIntensity: d.emissiveIntensity,
      roughness: d.roughness,
      metalness: d.metalness,
      creviceTint: d.creviceTint,
      inkColor: '#231D18',
      inkThreshold: d.inkThreshold,
      inkStrength: d.inkStrength,
      cavityStrength: d.cavityStrength,
      mode: 0,
      baseOpacity: 1.0,
      rimOpacity: 1.0,
      detailed: initialDetailed,
    });
  }

  const makeTriMuscle = (role: Exclude<ZAnatomyPaletteRole, 'skeleton' | 'skin'>) => {
    const d = defs.find((x) => x.role === role)!;
    return createChiaroscuroMaterial({
      key: `tri-${role}`,
      color: d.color,
      emissive: d.emissive,
      emissiveIntensity: d.emissiveIntensity,
      roughness: d.roughness,
      metalness: d.metalness,
      creviceTint: d.creviceTint,
      inkColor: '#231D18',
      inkThreshold: d.inkThreshold,
      inkStrength: 0.82,
      cavityStrength: d.cavityStrength,
      mode: 1,
      baseOpacity: 0.56,
      rimOpacity: 0.80,
      detailed: initialDetailed,
    });
  };

  const triLayer = {
    skeleton: solid.skeleton,
    muscleFlexor: makeTriMuscle('muscleFlexor'),
    muscleExtensor: makeTriMuscle('muscleExtensor'),
    muscleStabilizer: makeTriMuscle('muscleStabilizer'),
    muscleSpiral: makeTriMuscle('muscleSpiral'),
    muscleTendon: makeTriMuscle('muscleTendon'),
    skin: createChiaroscuroMaterial({
      key: 'tri-skin',
      color: '#F3E2C5',
      emissive: '#3B2E1E',
      emissiveIntensity: 0.08,
      roughness: 0.68,
      metalness: 0.01,
      creviceTint: '#D6BE99',
      inkColor: '#231D18',
      inkThreshold: 0.21,
      inkStrength: 0.94,
      cavityStrength: 0.28,
      mode: 2,
      baseOpacity: 0.18,
      rimOpacity: 0.88,
      detailed: initialDetailed,
    }),
  };

  const allUniqueMaterials = [
    ...Object.values(solid),
    triLayer.muscleFlexor,
    triLayer.muscleExtensor,
    triLayer.muscleStabilizer,
    triLayer.muscleSpiral,
    triLayer.muscleTendon,
    triLayer.skin,
  ];

  const setDetailLevel = (detailed: boolean) => {
    const val = detailed ? 1.0 : 0.0;
    for (const mat of allUniqueMaterials) {
      const u = mat.userData.codexUniforms as ChiaroscuroUniforms | undefined;
      if (u) u.uDetailLevel.value = val;
    }
  };

  const dispose = () => {
    for (const mat of allUniqueMaterials) {
      mat.dispose();
    }
  };

  return { solid, triLayer, setDetailLevel, dispose };
}
