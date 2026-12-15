import * as THREE from 'three';
import type { StudioThemeId } from '@/types/anatomy';
import type { CodexChapterId, EcorcheBeatMode } from '@/types/codex';
import type { ConstructiveMode, DrawingStyleId } from '@/types/drawing';
import {
  buildZAnatomyPresetState,
  type ZAnatomy6LayerState,
  type ZAnatomyColorMode,
  type ZAnatomyLayerKey,
} from '@/types/scene';
import { getNotanThemePalette } from '@/utils/notanGradient';

export interface ZAnatomyMaterialSpec {
  colorHex: string;
  roughness: number;
  metalness: number;
}

const FUNCTIONAL_PALETTE: Record<ZAnatomyLayerKey, ZAnatomyMaterialSpec> = {
  layer_skeleton: { colorHex: '#F2EAD8', roughness: 0.74, metalness: 0.03 },
  muscle_flexor: { colorHex: '#C76743', roughness: 0.56, metalness: 0.04 },
  muscle_extensor: { colorHex: '#3E638C', roughness: 0.56, metalness: 0.04 },
  muscle_stabilizer: { colorHex: '#4E7B61', roughness: 0.58, metalness: 0.04 },
  muscle_spiral: { colorHex: '#C98B32', roughness: 0.55, metalness: 0.04 },
  muscle_tendon: { colorHex: '#8AA3A2', roughness: 0.64, metalness: 0.03 },
};

const STUDIO_CLAY_PALETTE: Record<ZAnatomyLayerKey, ZAnatomyMaterialSpec> = {
  layer_skeleton: { colorHex: '#EFE9DC', roughness: 0.78, metalness: 0.02 },
  muscle_flexor: { colorHex: '#C3A997', roughness: 0.62, metalness: 0.03 },
  muscle_extensor: { colorHex: '#B69B89', roughness: 0.63, metalness: 0.03 },
  muscle_stabilizer: { colorHex: '#A98F7E', roughness: 0.64, metalness: 0.03 },
  muscle_spiral: { colorHex: '#CCAFA0', roughness: 0.62, metalness: 0.03 },
  muscle_tendon: { colorHex: '#DDD4C3', roughness: 0.68, metalness: 0.02 },
};

export function normalizeZAnatomyMeshKey(rawName: string): ZAnatomyLayerKey {
  const lower = rawName.toLowerCase();
  if (lower.includes('layer_skeleton')) return 'layer_skeleton';
  if (lower.includes('muscle_flexor')) return 'muscle_flexor';
  if (lower.includes('muscle_extensor')) return 'muscle_extensor';
  if (lower.includes('muscle_stabilizer')) return 'muscle_stabilizer';
  if (lower.includes('muscle_spiral')) return 'muscle_spiral';
  if (lower.includes('muscle_tendon')) return 'muscle_tendon';
  return 'muscle_flexor';
}

export function isZAnatomySkeletonMesh(rawName: string): boolean {
  return normalizeZAnatomyMeshKey(rawName) === 'layer_skeleton';
}

export function isZAnatomyMuscleMesh(rawName: string): boolean {
  return normalizeZAnatomyMeshKey(rawName) !== 'layer_skeleton';
}

export function getZAnatomyMaterialSpec(
  meshName: string,
  colorMode: ZAnatomyColorMode
): ZAnatomyMaterialSpec {
  const key = normalizeZAnatomyMeshKey(meshName);
  const table =
    colorMode === 'studio' ? STUDIO_CLAY_PALETTE : FUNCTIONAL_PALETTE;
  return table[key];
}

/**
 * Creates a fresh per-instance Standard material for a Z-Anatomy mesh so multiple
 * Z-Anatomy figures in a single scene never share material references.
 */
export function createInitialZAnatomyMaterial(
  meshName: string,
  layers: ZAnatomy6LayerState
): THREE.MeshStandardMaterial {
  const key = normalizeZAnatomyMeshKey(meshName);
  const spec = getZAnatomyMaterialSpec(meshName, layers.colorMode);
  const isSkeleton = key === 'layer_skeleton';
  const ch = layers.layers[key];
  const effectiveOpacity = ch.visible ? ch.opacity : 0;
  const isTranslucent = effectiveOpacity > 0.005 && effectiveOpacity < 0.995;

  return new THREE.MeshStandardMaterial({
    name: `${meshName}_mat`,
    color: new THREE.Color(spec.colorHex),
    roughness: spec.roughness,
    metalness: spec.metalness,
    vertexColors: false,
    transparent: isTranslucent,
    opacity: effectiveOpacity,
    depthWrite: !isTranslucent,
    depthTest: true,
    side: THREE.FrontSide,
    polygonOffset: isSkeleton,
    polygonOffsetFactor: isSkeleton ? 1 : 0,
    polygonOffsetUnits: isSkeleton ? 1 : 0,
  });
}

export interface SyncZAnatomyAppearanceParams {
  mesh: THREE.Mesh;
  standardMaterial: THREE.Material;
  toonMaterial: THREE.MeshToonMaterial;
  ghostMaterial: THREE.MeshStandardMaterial;
  layers: ZAnatomy6LayerState;
  notanEnabled: boolean;
  drawingStyle: DrawingStyleId;
  constructiveMode: ConstructiveMode;
  studioTheme: StudioThemeId;
  notanGradientTex: THREE.DataTexture;
  clayBlend?: number;
}

/**
 * Synchronizes per-channel 6-layer visibility & opacity, concentric depth-sorting,
 * Functional/Studio Clay palette, 2-Value Notan toon shading, and Constructive ghosting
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
  clayBlend,
}: SyncZAnatomyAppearanceParams): void {
  const key = normalizeZAnatomyMeshKey(mesh.name);
  const isSkeleton = key === 'layer_skeleton';
  const isConstructiveOnly = constructiveMode === 'only';
  const useToon = notanEnabled || drawingStyle === 'planar';
  const useGhost =
    !isConstructiveOnly &&
    !useToon &&
    constructiveMode === 'overlay' &&
    drawingStyle === 'off';

  const ch = layers.layers[key];
  const effectiveOpacity = ch.visible ? ch.opacity : 0;
  const layerVisible = ch.visible && effectiveOpacity > 0.005;

  mesh.visible = !isConstructiveOnly && layerVisible;
  mesh.renderOrder = isSkeleton ? 1 : 2;

  const isTranslucent = layerVisible && effectiveOpacity < 0.995;
  mesh.castShadow = mesh.visible && !isTranslucent;
  mesh.receiveShadow = mesh.visible && (isSkeleton || !isTranslucent);

  const effectiveColorMode: ZAnatomyColorMode =
    layers.colorMode === 'studio' || ch.mutedClay === true
      ? 'studio'
      : 'functional';
  const spec = getZAnatomyMaterialSpec(mesh.name, effectiveColorMode);
  const notanPalette = getNotanThemePalette(studioTheme);

  if (useGhost) {
    const prevVertexColors = ghostMaterial.vertexColors;
    ghostMaterial.color.set(
      studioTheme === 'light' ? '#D1D5DB' : '#E5E7EB'
    );
    ghostMaterial.vertexColors = false;
    ghostMaterial.opacity = isSkeleton
      ? Math.max(0.08, effectiveOpacity * 0.34)
      : Math.max(0.06, effectiveOpacity * 0.3);
    ghostMaterial.transparent = true;
    ghostMaterial.depthWrite = false;
    ghostMaterial.polygonOffset = isSkeleton;
    ghostMaterial.polygonOffsetFactor = isSkeleton ? 1 : 0;
    ghostMaterial.polygonOffsetUnits = isSkeleton ? 1 : 0;
    if (prevVertexColors !== false) {
      ghostMaterial.needsUpdate = true;
    }
    mesh.material = ghostMaterial;
    return;
  }

  if (useToon) {
    const prevTransparent = toonMaterial.transparent;
    const prevVertexColors = toonMaterial.vertexColors;
    const baseColor = new THREE.Color(spec.colorHex);
    const notanColor = new THREE.Color(notanPalette.figureColor);
    if (layers.colorMode === 'functional') {
      baseColor.lerp(notanColor, 0.28);
      toonMaterial.color.copy(baseColor);
    } else if (!isSkeleton) {
      toonMaterial.color.copy(notanColor).multiplyScalar(0.88);
    } else {
      toonMaterial.color.copy(notanColor);
    }
    toonMaterial.vertexColors = false;
    toonMaterial.gradientMap = notanGradientTex;
    toonMaterial.transparent = isTranslucent;
    toonMaterial.opacity = effectiveOpacity;
    toonMaterial.depthWrite = !isTranslucent;
    toonMaterial.depthTest = true;
    toonMaterial.side = THREE.FrontSide;
    toonMaterial.polygonOffset = isSkeleton;
    toonMaterial.polygonOffsetFactor = isSkeleton ? 1 : 0;
    toonMaterial.polygonOffsetUnits = isSkeleton ? 1 : 0;
    if (prevTransparent !== isTranslucent || prevVertexColors !== false) {
      toonMaterial.needsUpdate = true;
    }
    mesh.material = toonMaterial;
    return;
  }

  const stdMat = standardMaterial as THREE.MeshStandardMaterial;
  if (stdMat && stdMat.isMeshStandardMaterial) {
    const prevTransparent = stdMat.transparent;
    const prevVertexColors = stdMat.vertexColors;
    const functionalSpec = getZAnatomyMaterialSpec(mesh.name, 'functional');
    if (typeof clayBlend === 'number' && Number.isFinite(clayBlend)) {
      const t = Math.max(0, Math.min(1, clayBlend));
      if (isSkeleton) {
        stdMat.color.set('#FBF5E8');
        stdMat.roughness = 0.68;
      } else {
        const clayColor = new THREE.Color('#DFCBB0');
        const funcColor = new THREE.Color(functionalSpec.colorHex);
        stdMat.color.copy(funcColor).lerp(clayColor, t);
        stdMat.roughness =
          functionalSpec.roughness + (0.68 - functionalSpec.roughness) * t;
      }
    } else {
      stdMat.color.set(spec.colorHex);
      stdMat.roughness = spec.roughness;
    }
    stdMat.metalness = spec.metalness;
    stdMat.vertexColors = false;
    stdMat.transparent = isTranslucent;
    stdMat.opacity = effectiveOpacity;
    stdMat.depthWrite = !isTranslucent;
    stdMat.depthTest = true;
    stdMat.side = THREE.FrontSide;
    stdMat.polygonOffset = isSkeleton;
    stdMat.polygonOffsetFactor = isSkeleton ? 1 : 0;
    stdMat.polygonOffsetUnits = isSkeleton ? 1 : 0;
    if (prevTransparent !== isTranslucent || prevVertexColors !== false) {
      stdMat.needsUpdate = true;
    }
    mesh.material = stdMat;
  }
}

export const CODEX_CHAPTER_PRIMARY_MUSCLE_LAYERS: Record<
  CodexChapterId,
  readonly ZAnatomyLayerKey[]
> = {
  'ch-01': ['muscle_flexor', 'muscle_extensor', 'muscle_stabilizer'],
  'ch-02': ['muscle_flexor', 'muscle_extensor', 'muscle_stabilizer', 'muscle_spiral'],
  'ch-03': ['muscle_tendon', 'muscle_stabilizer'],
  'ch-04': ['muscle_stabilizer', 'muscle_spiral', 'muscle_flexor'],
  'ch-05': ['muscle_spiral', 'muscle_stabilizer', 'muscle_flexor'],
  'ch-06': ['muscle_spiral', 'muscle_flexor', 'muscle_stabilizer'],
  'ch-07': ['muscle_stabilizer', 'muscle_flexor', 'muscle_extensor'],
  'ch-08': ['muscle_flexor', 'muscle_extensor'],
  'ch-09': ['muscle_spiral', 'muscle_flexor', 'muscle_extensor', 'muscle_tendon'],
  'ch-10': ['muscle_flexor', 'muscle_extensor', 'muscle_stabilizer'],
  'ch-11': ['muscle_extensor', 'muscle_flexor', 'muscle_tendon'],
  'ch-12': ['muscle_extensor', 'muscle_tendon', 'muscle_flexor'],
  'ch-13': ['muscle_spiral', 'muscle_stabilizer', 'muscle_flexor', 'muscle_extensor'],
  'ch-14': ['muscle_flexor', 'muscle_extensor', 'muscle_spiral'],
  'ch-15': [],
};

/**
 * Generates Step 3 regional emphasis 6-layer state for Codex chapters:
 * primary chapter muscles at 100%, secondary muscles dimmed to 28% over 100% Skeleton,
 * or all 6 layers at 100% when showAllFull is enabled.
 */
export function getCodexStep3ZAnatomyLayers(
  chapterId: CodexChapterId,
  showAllFull = false
): ZAnatomy6LayerState {
  if (showAllFull) {
    return buildZAnatomyPresetState('full', 'functional');
  }
  const primarySet = new Set<ZAnatomyLayerKey>(
    CODEX_CHAPTER_PRIMARY_MUSCLE_LAYERS[chapterId] ?? [
      'muscle_flexor',
      'muscle_extensor',
    ]
  );
  const emphasisOpacity = (key: ZAnatomyLayerKey) =>
    primarySet.size === 0 || primarySet.has(key) ? 1 : 0.28;

  return {
    colorMode: 'functional',
    layers: {
      layer_skeleton: { visible: true, opacity: 1 },
      muscle_flexor: {
        visible: true,
        opacity: emphasisOpacity('muscle_flexor'),
      },
      muscle_extensor: {
        visible: true,
        opacity: emphasisOpacity('muscle_extensor'),
      },
      muscle_stabilizer: {
        visible: true,
        opacity: emphasisOpacity('muscle_stabilizer'),
      },
      muscle_spiral: {
        visible: true,
        opacity: emphasisOpacity('muscle_spiral'),
      },
      muscle_tendon: {
        visible: true,
        opacity: emphasisOpacity('muscle_tendon'),
      },
    },
  };
}

function lerpClamp01(a: number, b: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return Math.round((a + (b - a) * clamped) * 100) / 100;
}

/**
 * Generates focused 6-layer Écorché channel visibility, opacity & muted clay
 * ghosting for arbitrary prime-mover layer arrays across Codex Reels & Redline Roulette.
 */
export function buildFocusedEcorcheLayers(
  primaryLayers: readonly ZAnatomyLayerKey[],
  beatMode: EcorcheBeatMode = 'spotlight-prime',
  peelPct?: number
): ZAnatomy6LayerState {
  if (beatMode === 'full') {
    return buildZAnatomyPresetState('full', 'functional');
  }
  if (beatMode === 'clay' || beatMode === 'notan-edge') {
    return buildZAnatomyPresetState('full', 'studio');
  }

  const primarySet = new Set<ZAnatomyLayerKey>(
    primaryLayers.length > 0
      ? primaryLayers
      : ['muscle_flexor', 'muscle_extensor']
  );
  const hasPrimaryFilter = primarySet.size > 0;
  const muscleKeys: readonly ZAnatomyLayerKey[] = [
    'muscle_flexor',
    'muscle_extensor',
    'muscle_stabilizer',
    'muscle_spiral',
    'muscle_tendon',
  ];

  const pct = Math.max(0, Math.min(100, peelPct ?? (beatMode === 'xray-bone' ? 78 : 35)));

  let primaryOpacity = 1;
  let secondaryOpacity = 0.18;
  let secondaryMuted = true;

  if (beatMode === 'xray-bone') {
    primaryOpacity = Math.max(0, Math.min(1, Math.round((1 - pct / 100) * 100) / 100));
    secondaryOpacity = pct >= 92 ? 0 : 0.08;
    secondaryMuted = true;
  } else if (pct <= 35) {
    const t = pct / 35;
    primaryOpacity = 1;
    secondaryOpacity = lerpClamp01(0.55, 0.18, t);
    secondaryMuted = t >= 0.4;
  } else if (pct <= 85) {
    const t = (pct - 35) / 50;
    primaryOpacity = lerpClamp01(1, 0.18, t);
    secondaryOpacity = lerpClamp01(0.18, 0.06, t);
    secondaryMuted = true;
  } else {
    const t = (pct - 85) / 15;
    primaryOpacity = lerpClamp01(0.18, 0, t);
    secondaryOpacity = 0;
    secondaryMuted = true;
  }

  const layers = {
    layer_skeleton: { visible: true, opacity: 1 },
  } as ZAnatomy6LayerState['layers'];

  for (const key of muscleKeys) {
    const isPrimary = !hasPrimaryFilter || primarySet.has(key);
    const op = isPrimary ? primaryOpacity : secondaryOpacity;
    layers[key] = {
      visible: op > 0.02,
      opacity: op,
      ...(isPrimary || !secondaryMuted ? {} : { mutedClay: true }),
    };
  }

  return {
    colorMode: 'functional',
    layers,
  };
}

/**
 * Generates chapter-focused 6-layer Écorché channel visibility, opacity & muted clay
 * ghosting across Beat 01..05 modes (`spotlight-prime`, `xray-bone`, `notan-edge`, `clay`, `full`).
 */
export function focusEcorcheChannels(
  chapterId: CodexChapterId,
  beatMode: EcorcheBeatMode = 'spotlight-prime',
  peelPct?: number
): ZAnatomy6LayerState {
  const primary = CODEX_CHAPTER_PRIMARY_MUSCLE_LAYERS[chapterId] ?? [
    'muscle_flexor',
    'muscle_extensor',
  ];
  return buildFocusedEcorcheLayers(primary, beatMode, peelPct);
}

export function buildPadXRayGhostLayers(
  colorMode: ZAnatomyColorMode = 'functional'
): ZAnatomy6LayerState {
  return {
    colorMode: colorMode === 'studio' ? 'studio' : 'functional',
    layers: {
      layer_skeleton: { visible: true, opacity: 1 },
      muscle_flexor: { visible: true, opacity: 0.25 },
      muscle_extensor: { visible: true, opacity: 0.25 },
      muscle_stabilizer: { visible: true, opacity: 0.25 },
      muscle_spiral: { visible: true, opacity: 0.25 },
      muscle_tendon: { visible: true, opacity: 0.25 },
    },
  };
}
