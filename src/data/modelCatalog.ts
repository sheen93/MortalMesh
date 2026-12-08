export type MannequinModelId =
  | 'classic'
  | 'mannequin-2'
  | 'mannequin-3'
  | 'female'
  | 'skeleton'
  | 'z-anatomy';

export interface MannequinModelSpec {
  id: MannequinModelId;
  label: string;
  shortLabel: string;
  description: string;
  url: string;
  hasRig: boolean;
  hasFingerBones: boolean;
  supportsBodyMassMorphs: boolean;
  supportsPlanarHead: boolean;
  hasSculptedEcorche?: boolean;
  hasAnatomyLayers?: boolean;
  isProFeature?: boolean;
  defaultFinishLabel: string;
  facingYawOffset: number;
}

export type ModelCatalogGroupItem =
  | {
      kind: 'model';
      id: MannequinModelId;
    }
  | {
      kind: 'coming-soon';
      id: 'classic-female';
      label: string;
      shortLabel: string;
      badge: string;
      description: string;
    };

export interface ModelCatalogGroup {
  id: 'figures' | 'mannequins' | 'anatomy';
  label: string;
  items: readonly ModelCatalogGroupItem[];
}

export const MODEL_ORDER: readonly MannequinModelId[] = [
  'classic',
  'mannequin-2',
  'mannequin-3',
  'female',
  'skeleton',
  'z-anatomy',
];

export const MODEL_CATALOG_GROUPS: readonly ModelCatalogGroup[] = [
  {
    id: 'figures',
    label: 'Figures',
    items: [
      { kind: 'model', id: 'mannequin-3' },
      {
        kind: 'coming-soon',
        id: 'classic-female',
        label: 'Classic Female',
        shortLabel: 'Classic Female',
        badge: 'Soon',
        description: 'Sculpted classic female reference figure (coming soon)',
      },
    ],
  },
  {
    id: 'mannequins',
    label: 'Mannequins',
    items: [
      { kind: 'model', id: 'classic' },
      { kind: 'model', id: 'mannequin-2' },
      { kind: 'model', id: 'female' },
    ],
  },
  {
    id: 'anatomy',
    label: 'Anatomy',
    items: [
      { kind: 'model', id: 'skeleton' },
      { kind: 'model', id: 'z-anatomy' },
    ],
  },
];

export const MODEL_CATALOG: Record<MannequinModelId, MannequinModelSpec> = {
  classic: {
    id: 'classic',
    label: 'Male Mannequin 1 (Slender)',
    shortLabel: 'Male 1 · Slim',
    description: 'Slender 52-bone artist reference mannequin',
    url: '/models/anatomy.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: true,
    supportsPlanarHead: true,
    defaultFinishLabel: 'Classic',
    facingYawOffset: 0,
  },
  'mannequin-2': {
    id: 'mannequin-2',
    label: 'Male Mannequin 2 (Athletic)',
    shortLabel: 'Male 2 · Athletic',
    description: 'Athletic jointed wooden/atelier studio mannequin',
    url: '/models/mannequin-2.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: true,
    supportsPlanarHead: true,
    defaultFinishLabel: 'Classic',
    facingYawOffset: 0,
  },
  'mannequin-3': {
    id: 'mannequin-3',
    label: 'Classic Male',
    shortLabel: 'Classic Male',
    description: 'Sculpted classic male reference figure',
    url: '/models/mannequin-3.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: true,
    supportsPlanarHead: true,
    defaultFinishLabel: 'Classic',
    facingYawOffset: 0,
  },
  female: {
    id: 'female',
    label: 'Female Mannequin 1',
    shortLabel: 'Female 1',
    description: 'Proportioned female anatomy mannequin',
    url: '/models/mannequin-female.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: true,
    supportsPlanarHead: true,
    defaultFinishLabel: 'Classic',
    facingYawOffset: 0,
  },
  skeleton: {
    id: 'skeleton',
    label: 'Skeleton',
    shortLabel: 'Skeleton',
    description: 'Anatomical skeletal landmark rig',
    url: '/models/skeleton-rig.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: false,
    supportsPlanarHead: true,
    defaultFinishLabel: 'Bone',
    facingYawOffset: 0,
  },
  'z-anatomy': {
    id: 'z-anatomy',
    label: 'Z-Anatomy Écorché (6-Layer)',
    shortLabel: 'Écorché 6-Layer',
    description:
      'Sculpted 52-bone 6-layer concentric skeleton & functional musculature (CC BY-SA 4.0)',
    url: '/models/z-anatomy-unified.glb',
    hasRig: true,
    hasFingerBones: true,
    supportsBodyMassMorphs: false,
    supportsPlanarHead: false,
    hasSculptedEcorche: true,
    hasAnatomyLayers: true,
    isProFeature: true,
    defaultFinishLabel: 'Functional',
    facingYawOffset: 0,
  },
};

export function isMannequinModelId(value: string): value is MannequinModelId {
  return (
    value === 'classic' ||
    value === 'mannequin-2' ||
    value === 'mannequin-3' ||
    value === 'female' ||
    value === 'skeleton' ||
    value === 'z-anatomy'
  );
}

export function resolveMannequinModelId(
  value: unknown
): MannequinModelId | null {
  if (typeof value !== 'string') return null;
  if (value === 'z-anatomy-unified') return 'z-anatomy';
  return isMannequinModelId(value) ? value : null;
}
