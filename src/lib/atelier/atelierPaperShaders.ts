import * as THREE from 'three';
import type {
  AtelierPaperPalette,
  AtelierPaperThemeId,
} from '@/types/atelier';

export const ATELIER_PAPER_STORAGE_KEY = 'mortal-mesh:atelier-paper:v1';

export const ATELIER_PIGMENTS = {
  colEraseBlue: '#245E9E',
  sanguineChalk: '#A63D2F',
  graphiteInk: '#221D18',
  whiteChalk: '#FFFDF7',
} as const;

export const ATELIER_PAPER_ORDER: readonly AtelierPaperThemeId[] = [
  'warm-vellum',
  'toned-tan',
  'studio-slate',
];

export const ATELIER_PAPER_PALETTES: Record<
  AtelierPaperThemeId,
  AtelierPaperPalette
> = {
  'warm-vellum': {
    id: 'warm-vellum',
    label: 'Warm Vellum',
    shortLabel: 'Vellum',
    swatchHex: '#EFE5CE',
    bgHex: '#EFE5CE',
    bgGradient:
      'radial-gradient(circle at 50% 42%, #F6EFE2 0%, #EFE5CE 62%, #E5D6BA 100%)',
    vignetteShadow: 'inset 0 0 96px rgba(108, 82, 50, 0.12)',
    plateFill: 'rgba(244, 236, 224, 0.86)',
    plateSideFill: 'rgba(232, 220, 200, 0.88)',
    plateTopFill: 'rgba(249, 244, 234, 0.90)',
    colEraseBlue: ATELIER_PIGMENTS.colEraseBlue,
    sanguineChalk: ATELIER_PIGMENTS.sanguineChalk,
    graphiteInk: ATELIER_PIGMENTS.graphiteInk,
    whiteChalk: ATELIER_PIGMENTS.whiteChalk,
    accentAmber: '#A64D14',
    labelBg: 'rgba(250, 244, 230, 0.92)',
    isLightPaper: true,
    useMultiplyBlend: true,
    padBgOverrideHex: '#EFE5CE',
  },
  'toned-tan': {
    id: 'toned-tan',
    label: 'Toned Tan',
    shortLabel: 'Tan',
    swatchHex: '#D8C7A8',
    bgHex: '#D8C7A8',
    bgGradient:
      'radial-gradient(circle at 50% 42%, #E3D4B8 0%, #D8C7A8 62%, #C9B491 100%)',
    vignetteShadow: 'inset 0 0 96px rgba(72, 54, 32, 0.18)',
    plateFill: 'rgba(225, 210, 182, 0.86)',
    plateSideFill: 'rgba(208, 190, 160, 0.88)',
    plateTopFill: 'rgba(234, 222, 200, 0.90)',
    colEraseBlue: '#1F528A',
    sanguineChalk: '#973225',
    graphiteInk: '#1A1612',
    whiteChalk: ATELIER_PIGMENTS.whiteChalk,
    accentAmber: '#99400F',
    labelBg: 'rgba(232, 218, 192, 0.92)',
    isLightPaper: true,
    useMultiplyBlend: true,
    padBgOverrideHex: '#D8C7A8',
  },
  'studio-slate': {
    id: 'studio-slate',
    label: 'Studio Slate',
    shortLabel: 'Slate',
    swatchHex: '#1D1F23',
    bgHex: '#1D1F23',
    bgGradient:
      'radial-gradient(circle at 50% 42%, #262930 0%, #1D1F23 64%, #15171A 100%)',
    vignetteShadow: 'inset 0 0 96px rgba(6, 7, 9, 0.45)',
    plateFill: 'rgba(32, 35, 42, 0.86)',
    plateSideFill: 'rgba(24, 26, 32, 0.88)',
    plateTopFill: 'rgba(42, 46, 55, 0.90)',
    colEraseBlue: '#5CA5EB',
    sanguineChalk: '#E0775E',
    graphiteInk: '#F2EAD8',
    whiteChalk: ATELIER_PIGMENTS.whiteChalk,
    accentAmber: '#E5A93C',
    labelBg: 'rgba(22, 24, 29, 0.90)',
    isLightPaper: false,
    useMultiplyBlend: false,
    padBgOverrideHex: '#1D1F23',
  },
};

export function isAtelierPaperThemeId(
  value: unknown
): value is AtelierPaperThemeId {
  return (
    value === 'warm-vellum' || value === 'toned-tan' || value === 'studio-slate'
  );
}

export function loadAtelierPaperTheme(): AtelierPaperThemeId {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'warm-vellum';
  }
  try {
    const raw = window.localStorage.getItem(ATELIER_PAPER_STORAGE_KEY);
    return isAtelierPaperThemeId(raw) ? raw : 'warm-vellum';
  } catch (err) {
    console.warn('[AtelierPaper] Failed reading paper preference', err);
    return 'warm-vellum';
  }
}

export function saveAtelierPaperTheme(id: AtelierPaperThemeId): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ATELIER_PAPER_STORAGE_KEY, id);
  } catch (err) {
    console.warn('[AtelierPaper] Failed saving paper preference', err);
  }
}

/**
 * Strips skeleton-rig.glb's muddy olive baked textures and applies a high-value
 * Archival Ivory Bone surface (#FBF5E8 -> #CEB894 sepia) with crisp fwidth iron-gall contours (#2A221B).
 */
export function createArchivalIvoryBoneMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    name: 'AtelierArchivalIvoryBone',
    color: new THREE.Color('#FBF5E8'),
    roughness: 0.68,
    metalness: 0.0,
    vertexColors: false,
    side: THREE.DoubleSide,
  });
  mat.customProgramCacheKey = () => 'mortal-mesh-atelier-ivory-bone-v2';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 atelierNorm = normalize(normal);
      vec3 atelierView = normalize(vViewPosition);
      float atelierNdv = clamp(abs(dot(atelierNorm, atelierView)), 0.0, 1.0);
      // Warm deep shadow/concavity toward raw-sienna sepia (#CEB894 = 0.808, 0.722, 0.580)
      float atelierShadowMix = (1.0 - smoothstep(0.28, 0.78, atelierNdv)) * 0.42;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.808, 0.722, 0.580), atelierShadowMix);
      // Crisp fwidth-AA iron-gall ink contour rim (#2A221B = 0.165, 0.133, 0.106)
      float atelierFw = max(fwidth(atelierNdv), 0.015);
      float atelierRim = 1.0 - smoothstep(0.19 - atelierFw, 0.19 + atelierFw, atelierNdv);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.165, 0.133, 0.106), atelierRim * 0.86);
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}

/**
 * Soft, matte Warm Gesso Wash (#EAE0CC -> #D2C3A8) keeping reference mannequins
 * quiet and chalk-white underneath bold Col-Erase, Sanguine & Graphite lines.
 */
export function createWarmGessoMaterial(
  initialOpacity = 0.62
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    name: 'AtelierWarmGessoWash',
    color: new THREE.Color('#EAE0CC'),
    roughness: 0.88,
    metalness: 0.0,
    vertexColors: false,
    transparent: initialOpacity < 0.995,
    opacity: initialOpacity,
    depthWrite: initialOpacity >= 0.995,
  });
  mat.customProgramCacheKey = () => 'mortal-mesh-atelier-gesso-wash-v2';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 gessoNorm = normalize(normal);
      vec3 gessoView = normalize(vViewPosition);
      float gessoNdv = clamp(abs(dot(gessoNorm, gessoView)), 0.0, 1.0);
      float creviceMix = (1.0 - smoothstep(0.25, 0.82, gessoNdv)) * 0.28;
      // Lift shadow bias softly toward warm stone (#D2C3A8 = 0.824, 0.765, 0.659)
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.824, 0.765, 0.659), creviceMix);
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}

/**
 * Unifying archival sculpted clay finish (#DEC7A8) softening Classic Male toy joint seams
 * for Stage 07 Heroic Exaggeration studies over warm cotton vellum.
 */
export function createArchivalClayHeroicMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    name: 'AtelierClayHeroic',
    color: new THREE.Color('#E4CFB2'),
    roughness: 0.62,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.customProgramCacheKey = () => 'mortal-mesh-atelier-clay-heroic-v3';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      vec3 clayNorm = normalize(normal);
      vec3 clayView = normalize(vViewPosition);
      float clayNdv = clamp(abs(dot(clayNorm, clayView)), 0.0, 1.0);
      float clayShadowMix = (1.0 - smoothstep(0.28, 0.76, clayNdv)) * 0.34;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.722, 0.608, 0.478), clayShadowMix);
      float clayFw = max(fwidth(clayNdv), 0.015);
      float clayRim = 1.0 - smoothstep(0.21 - clayFw, 0.21 + clayFw, clayNdv);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.133, 0.102, 0.078), clayRim * 0.72);
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}
