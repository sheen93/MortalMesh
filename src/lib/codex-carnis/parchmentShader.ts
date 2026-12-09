import * as THREE from 'three';

let cachedBoneGradient: THREE.DataTexture | null = null;
let cachedSkinGradient: THREE.DataTexture | null = null;
let cachedGhostGradient: THREE.DataTexture | null = null;

function createStepGradientTexture(steps: number[]): THREE.DataTexture {
  const width = steps.length;
  const data = new Uint8Array(width * 4);
  for (let i = 0; i < width; i += 1) {
    const v = Math.max(0, Math.min(255, Math.round(steps[i] ?? 255)));
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, width, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function getBoneGradientTexture(): THREE.DataTexture {
  if (!cachedBoneGradient) {
    // High-contrast 4-step Renaissance sepia-wash ramp so deep crevices (ribs, eye orbits, tarsals) read cleanly
    cachedBoneGradient = createStepGradientTexture([138, 182, 228, 255]);
  }
  return cachedBoneGradient;
}

function getSkinGradientTexture(): THREE.DataTexture {
  if (!cachedSkinGradient) {
    // Clean sculptural 3-step vellum studio wash for mannequin-3.glb
    cachedSkinGradient = createStepGradientTexture([168, 206, 236, 255]);
  }
  return cachedSkinGradient;
}

function getGhostGradientTexture(): THREE.DataTexture {
  if (!cachedGhostGradient) {
    cachedGhostGradient = createStepGradientTexture([170, 210, 245, 255]);
  }
  return cachedGhostGradient;
}

interface ParchmentInkOptions {
  baseColor: string;
  emissiveColor: string;
  emissiveIntensity: number;
  inkColor: string;
  inkThreshold: number;
  inkStrength: number;
  gradientMap: THREE.DataTexture;
  side?: THREE.Side;
}

function createInkedToonMaterial(opts: ParchmentInkOptions): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    color: new THREE.Color(opts.baseColor),
    emissive: new THREE.Color(opts.emissiveColor),
    emissiveIntensity: opts.emissiveIntensity,
    gradientMap: opts.gradientMap,
    side: opts.side ?? THREE.FrontSide,
  });

  const inkVec = new THREE.Color(opts.inkColor);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uInkColor = { value: inkVec };
    shader.uniforms.uInkThreshold = { value: opts.inkThreshold };
    shader.uniforms.uInkStrength = { value: opts.inkStrength };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uInkColor;
uniform float uInkThreshold;
uniform float uInkStrength;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float codexViewDot = clamp(abs(normalize(normal).z), 0.0, 1.0);
float codexEdgeAA = max(0.055, fwidth(codexViewDot) * 1.15);
float codexInkMask = 1.0 - smoothstep(max(0.01, uInkThreshold - 0.03), uInkThreshold + codexEdgeAA, codexViewDot);
outgoingLight = mix(outgoingLight, uInkColor, clamp(codexInkMask * uInkStrength, 0.0, 1.0));
#include <opaque_fragment>`,
      );
  };

  material.customProgramCacheKey = () =>
    `codex-parchment-ink-v2-${opts.baseColor}-${opts.inkColor}-${opts.inkThreshold}-${opts.inkStrength}`;

  return material;
}

export function createParchmentBoneMaterial(mutedUnderlay = false): THREE.MeshToonMaterial {
  return createInkedToonMaterial({
    baseColor: mutedUnderlay ? '#EFE3CA' : '#FBF5E8',
    emissiveColor: '#362A1D',
    emissiveIntensity: mutedUnderlay ? 0.14 : 0.08,
    inkColor: mutedUnderlay ? '#3D3126' : '#201914',
    inkThreshold: mutedUnderlay ? 0.14 : 0.17,
    inkStrength: mutedUnderlay ? 0.50 : 0.92,
    gradientMap: getBoneGradientTexture(),
    side: THREE.FrontSide,
  });
}

export function createParchmentSkinMaterial(isJointAccent = false): THREE.MeshToonMaterial {
  return createInkedToonMaterial({
    baseColor: isJointAccent ? '#E9D3AF' : '#F3E2C5',
    emissiveColor: '#3B2F20',
    emissiveIntensity: 0.12,
    inkColor: '#231D18',
    inkThreshold: 0.16,
    inkStrength: 0.85,
    gradientMap: getSkinGradientTexture(),
    side: THREE.FrontSide,
  });
}

export function createParchmentGhostMaterial(): THREE.MeshToonMaterial {
  return createInkedToonMaterial({
    baseColor: '#A38866',
    emissiveColor: '#5A4732',
    emissiveIntensity: 0.18,
    inkColor: '#3A2E21',
    inkThreshold: 0.15,
    inkStrength: 0.65,
    gradientMap: getGhostGradientTexture(),
    side: THREE.FrontSide,
  });
}

/**
 * Ghosted archival vellum skin contour for simultaneous 3-Layer Inspection:
 * translucent warm fill (0.18 alpha) + razor-sharp Fresnel outer sepia silhouette (0.88 alpha).
 */
export function createTriLayerSkinMaterial(): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    color: new THREE.Color('#F3E2C5'),
    emissive: new THREE.Color('#3B2F20'),
    emissiveIntensity: 0.12,
    gradientMap: getSkinGradientTexture(),
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.18,
  });

  const inkVec = new THREE.Color('#231D18');

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uInkColor = { value: inkVec };
    shader.uniforms.uFillOpacity = { value: 0.18 };
    shader.uniforms.uRimOpacity = { value: 0.88 };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uInkColor;
uniform float uFillOpacity;
uniform float uRimOpacity;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float codexViewDot = clamp(abs(normalize(normal).z), 0.0, 1.0);
float codexEdgeAA = max(0.055, fwidth(codexViewDot) * 1.2);
float codexRimMask = 1.0 - smoothstep(0.18, 0.25 + codexEdgeAA, codexViewDot);
outgoingLight = mix(outgoingLight, uInkColor, clamp(codexRimMask * 0.94, 0.0, 1.0));
diffuseColor.a = mix(uFillOpacity, uRimOpacity, codexRimMask);
#include <opaque_fragment>`,
      );
  };

  material.customProgramCacheKey = () => 'codex-trilayer-skin-vellum-v1';
  return material;
}

/**
 * Swaps default PBR GLB materials for high-clarity hand-inked archival parchment shaders,
 * computes vertex normals when missing, and prevents SkinnedMesh frustum culling.
 */
export function applyParchmentMaterialsToModel(
  root: THREE.Object3D,
  kind: 'skeleton' | 'skin',
): {
  primaryMat: THREE.MeshToonMaterial;
  accentMat: THREE.MeshToonMaterial;
  underlayMat: THREE.MeshToonMaterial;
  ghostMat: THREE.MeshToonMaterial;
  triLayerSkinMat: THREE.MeshToonMaterial;
  meshes: THREE.Mesh[];
} {
  const primaryMat =
    kind === 'skeleton' ? createParchmentBoneMaterial(false) : createParchmentSkinMaterial(false);
  const accentMat =
    kind === 'skeleton' ? primaryMat : createParchmentSkinMaterial(true);
  const underlayMat = createParchmentBoneMaterial(true);
  const ghostMat = createParchmentGhostMaterial();
  const triLayerSkinMat = createTriLayerSkinMaterial();
  const meshes: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = kind === 'skeleton' ? 1 : 3;

      if (mesh.geometry && !mesh.geometry.getAttribute('normal')) {
        mesh.geometry.computeVertexNormals();
      }

      if (kind === 'skin' && Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m, idx) =>
          idx > 0 || /joint/i.test(m.name) ? accentMat : primaryMat,
        );
      } else if (kind === 'skin') {
        const isJoint =
          typeof mesh.material === 'object' &&
          !Array.isArray(mesh.material) &&
          /joint/i.test(mesh.material.name);
        mesh.material = isJoint ? accentMat : primaryMat;
      } else {
        mesh.material = primaryMat;
      }
      meshes.push(mesh);
    }
  });

  return { primaryMat, accentMat, underlayMat, ghostMat, triLayerSkinMat, meshes };
}
