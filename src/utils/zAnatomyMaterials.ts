import * as THREE from 'three';
import type { StudioThemeId } from '@/types/anatomy';
import type { ConstructiveMode, DrawingStyleId } from '@/types/drawing';
import type { ZAnatomyColorMode, ZAnatomyLayerState } from '@/types/scene';
import { getNotanThemePalette } from '@/utils/notanGradient';

export interface ZAnatomyMaterialSpec {
  colorHex: string;
  roughness: number;
  metalness: number;
}

const FUNCTIONAL_PALETTE: Record<string, ZAnatomyMaterialSpec> = {
  layer_skeleton: { colorHex: '#EBE5D5', roughness: 0.72, metalness: 0.04 },
  muscle_flexor: { colorHex: '#E11D48', roughness: 0.52, metalness: 0.05 },
  muscle_extensor: { colorHex: '#0284C7', roughness: 0.52, metalness: 0.05 },
  muscle_stabilizer: { colorHex: '#059669', roughness: 0.55, metalness: 0.04 },
  muscle_spiral: { colorHex: '#D97706', roughness: 0.52, metalness: 0.05 },
  muscle_tendon: { colorHex: '#D6CFC2', roughness: 0.65, metalness: 0.02 },
};

const STUDIO_CLAY_PALETTE: Record<string, ZAnatomyMaterialSpec> = {
  layer_skeleton: { colorHex: '#E8E2D4', roughness: 0.76, metalness: 0.03 },
  muscle_flexor: { colorHex: '#B85A4B', roughness: 0.58, metalness: 0.04 },
  muscle_extensor: { colorHex: '#A64E41', roughness: 0.58, metalness: 0.04 },
  muscle_stabilizer: { colorHex: '#9B4A3E', roughness: 0.60, metalness: 0.04 },
  muscle_spiral: { colorHex: '#C16252', roughness: 0.58, metalness: 0.04 },
  muscle_tendon: { colorHex: '#DDD4C3', roughness: 0.66, metalness: 0.02 },
};

const FALLBACK_SPEC: ZAnatomyMaterialSpec = {
  colorHex: '#C96554',
  roughness: 0.58,
  metalness: 0.04,
};

export function normalizeZAnatomyMeshKey(rawName: string): string {
  const lower = rawName.toLowerCase();
  if (lower.includes('layer_skeleton')) return 'layer_skeleton';
  if (lower.includes('muscle_flexor')) return 'muscle_flexor';
  if (lower.includes('muscle_extensor')) return 'muscle_extensor';
  if (lower.includes('muscle_stabilizer')) return 'muscle_stabilizer';
  if (lower.includes('muscle_spiral')) return 'muscle_spiral';
  if (lower.includes('muscle_tendon')) return 'muscle_tendon';
  return rawName;
}

export function isZAnatomySkeletonMesh(rawName: string): boolean {
  return normalizeZAnatomyMeshKey(rawName) === 'layer_skeleton';
}

export function isZAnatomyMuscleMesh(rawName: string): boolean {
  return normalizeZAnatomyMeshKey(rawName).startsWith('muscle_');
}

export function getZAnatomyMaterialSpec(
  meshName: string,
  colorMode: ZAnatomyColorMode
): ZAnatomyMaterialSpec {
  const key = normalizeZAnatomyMeshKey(meshName);
  const table =
    colorMode === 'studio' ? STUDIO_CLAY_PALETTE : FUNCTIONAL_PALETTE;
  return table[key] ?? FALLBACK_SPEC;
}

/**
 * Creates a fresh per-instance Standard material for a Z-Anatomy mesh so multiple
 * Z-Anatomy figures in a single scene never share material references.
 */
export function createInitialZAnatomyMaterial(
  meshName: string,
  layers: ZAnatomyLayerState
): THREE.MeshStandardMaterial {
  const spec = getZAnatomyMaterialSpec(meshName, layers.colorMode);
  const isSkeleton = isZAnatomySkeletonMesh(meshName);
  const isMuscle = !isSkeleton;
  const isTransparentMuscle =
    isMuscle && layers.muscleOpacity > 0.005 && layers.muscleOpacity < 0.995;

  const mat = new THREE.MeshStandardMaterial({
    name: `${meshName}_mat`,
    color: new THREE.Color(spec.colorHex),
    roughness: spec.roughness,
    metalness: spec.metalness,
    transparent: isTransparentMuscle,
    opacity: isMuscle ? layers.muscleOpacity : 1,
    depthWrite: isSkeleton ? true : !isTransparentMuscle,
    depthTest: true,
    side: THREE.FrontSide,
    polygonOffset: isSkeleton,
    polygonOffsetFactor: isSkeleton ? 1 : 0,
    polygonOffsetUnits: isSkeleton ? 1 : 0,
  });

  return mat;
}

export interface SyncZAnatomyAppearanceParams {
  mesh: THREE.Mesh;
  standardMaterial: THREE.Material;
  toonMaterial: THREE.MeshToonMaterial;
  ghostMaterial: THREE.MeshStandardMaterial;
  layers: ZAnatomyLayerState;
  notanEnabled: boolean;
  drawingStyle: DrawingStyleId;
  constructiveMode: ConstructiveMode;
  studioTheme: StudioThemeId;
  notanGradientTex: THREE.DataTexture;
}

/**
 * Synchronizes concentric depth-sorting, visibility, functional/clay palette,
 * X-Ray alpha transparency, 2-Value Notan toon shading, and Constructive ghosting
 * for a single Z-Anatomy SkinnedMesh with zero shader stutter during opacity drags.
 */
export function syncZAnatomyMeshAppearance({
  mesh,
  standardMaterial,
  toonMaterial,
  ghostMaterial,
  layers,
  notanEnabled,
  drawingStyle,
  constructiveMode,
  studioTheme,
  notanGradientTex,
}: SyncZAnatomyAppearanceParams): void {
  const isSkeleton = isZAnatomySkeletonMesh(mesh.name);
  const isMuscle = !isSkeleton;
  const isConstructiveOnly = constructiveMode === 'only';
  const useToon = notanEnabled || drawingStyle === 'planar';
  const useGhost =
    !isConstructiveOnly &&
    !useToon &&
    constructiveMode === 'overlay' &&
    drawingStyle === 'off';

  const layerVisible = isSkeleton
    ? layers.skeleton
    : layers.muscleOpacity > 0.005;
  mesh.visible = !isConstructiveOnly && layerVisible;
  mesh.renderOrder = isSkeleton ? 1 : 2;

  const isXRayMuscle =
    isMuscle && layers.muscleOpacity > 0.005 && layers.muscleOpacity < 0.995;
  const opacity = isSkeleton ? 1 : layers.muscleOpacity;
  const castShadow = mesh.visible && (isSkeleton || !isXRayMuscle);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = mesh.visible && (isSkeleton || !isXRayMuscle);

  const spec = getZAnatomyMaterialSpec(mesh.name, layers.colorMode);
  const notanPalette = getNotanThemePalette(studioTheme);

  if (useGhost) {
    ghostMaterial.color.set(
      studioTheme === 'light' ? '#D1D5DB' : '#E5E7EB'
    );
    ghostMaterial.opacity = isSkeleton ? 0.34 : Math.max(0.08, opacity * 0.32);
    ghostMaterial.transparent = true;
    ghostMaterial.depthWrite = false;
    ghostMaterial.polygonOffset = isSkeleton;
    ghostMaterial.polygonOffsetFactor = isSkeleton ? 1 : 0;
    ghostMaterial.polygonOffsetUnits = isSkeleton ? 1 : 0;
    mesh.material = ghostMaterial;
    return;
  }

  if (useToon) {
    const prevTransparent = toonMaterial.transparent;
    const baseColor = new THREE.Color(spec.colorHex);
    const notanColor = new THREE.Color(notanPalette.figureColor);
    if (layers.colorMode === 'functional') {
      baseColor.lerp(notanColor, 0.28);
      toonMaterial.color.copy(baseColor);
    } else if (isMuscle) {
      toonMaterial.color.copy(notanColor).multiplyScalar(0.88);
    } else {
      toonMaterial.color.copy(notanColor);
    }
    toonMaterial.gradientMap = notanGradientTex;
    toonMaterial.transparent = isXRayMuscle;
    toonMaterial.opacity = opacity;
    toonMaterial.depthWrite = isSkeleton ? true : !isXRayMuscle;
    toonMaterial.depthTest = true;
    toonMaterial.side = THREE.FrontSide;
    toonMaterial.polygonOffset = isSkeleton;
    toonMaterial.polygonOffsetFactor = isSkeleton ? 1 : 0;
    toonMaterial.polygonOffsetUnits = isSkeleton ? 1 : 0;
    if (prevTransparent !== isXRayMuscle) {
      toonMaterial.needsUpdate = true;
    }
    mesh.material = toonMaterial;
    return;
  }

  const stdMat = standardMaterial as THREE.MeshStandardMaterial;
  if (stdMat && stdMat.isMeshStandardMaterial) {
    const prevTransparent = stdMat.transparent;
    stdMat.color.set(spec.colorHex);
    stdMat.roughness = spec.roughness;
    stdMat.metalness = spec.metalness;
    stdMat.transparent = isXRayMuscle;
    stdMat.opacity = opacity;
    stdMat.depthWrite = isSkeleton ? true : !isXRayMuscle;
    stdMat.depthTest = true;
    stdMat.side = THREE.FrontSide;
    stdMat.polygonOffset = isSkeleton;
    stdMat.polygonOffsetFactor = isSkeleton ? 1 : 0;
    stdMat.polygonOffsetUnits = isSkeleton ? 1 : 0;
    if (prevTransparent !== isXRayMuscle) {
      stdMat.needsUpdate = true;
    }
    mesh.material = stdMat;
  }
}
