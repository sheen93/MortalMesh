import type { BodyMassMorphs, FigureProportions } from '@/types/anatomy';

export type ProportionPresetId = 'stylized' | 'natural' | 'heroic';
export type ProportionScalarKey =
  | 'headScale'
  | 'shoulderWidth'
  | 'torsoLength'
  | 'hipWidth'
  | 'limbLength';
export type BodyMassPresetId = 'neutral' | 'athletic' | 'soft' | 'slender';

export interface ProportionPresetSpec {
  id: ProportionPresetId;
  shortLabel: string;
  label: string;
  description: string;
  proportions: FigureProportions;
}

export interface BodyMassPresetSpec {
  id: BodyMassPresetId;
  label: string;
  description: string;
  bodyMass: BodyMassMorphs;
}

export const PROPORTION_LIMITS: Record<
  ProportionScalarKey,
  { min: number; max: number; step: number; label: string }
> = {
  headScale: { min: 0.75, max: 1.3, step: 0.01, label: 'Head Size' },
  shoulderWidth: { min: 0.75, max: 1.35, step: 0.01, label: 'Shoulders' },
  torsoLength: { min: 0.8, max: 1.25, step: 0.01, label: 'Torso Length' },
  hipWidth: { min: 0.75, max: 1.35, step: 0.01, label: 'Hip Width' },
  limbLength: { min: 0.8, max: 1.25, step: 0.01, label: 'Limb Length' },
};

export const DEFAULT_BODY_MASS: BodyMassMorphs = {
  athletic: 0,
  soft: 0,
  slender: 0,
};

export const BODY_MASS_PRESET_ORDER: readonly BodyMassPresetId[] = [
  'neutral',
  'athletic',
  'soft',
  'slender',
];

export const BODY_MASS_PRESETS: Record<BodyMassPresetId, BodyMassPresetSpec> = {
  neutral: {
    id: 'neutral',
    label: 'Neutral',
    description: 'Base neutral studio mannequin form',
    bodyMass: { athletic: 0, soft: 0, slender: 0 },
  },
  athletic: {
    id: 'athletic',
    label: 'Athletic',
    description: 'Broad deltoids, muscular chest, tapered waist, fuller thighs & calves',
    bodyMass: { athletic: 0.85, soft: 0, slender: 0 },
  },
  soft: {
    id: 'soft',
    label: 'Soft',
    description: 'Plumper abdomen, hips, upper arms, and softer torso volume',
    bodyMass: { athletic: 0, soft: 0.85, slender: 0 },
  },
  slender: {
    id: 'slender',
    label: 'Slender',
    description: 'Narrower ectomorph silhouette across torso and limbs',
    bodyMass: { athletic: 0, soft: 0, slender: 0.85 },
  },
};

export const DEFAULT_FIGURE_PROPORTIONS: FigureProportions = {
  headScale: 1,
  shoulderWidth: 1,
  torsoLength: 1,
  hipWidth: 1,
  limbLength: 1,
};

export const PROPORTION_PRESET_ORDER: readonly ProportionPresetId[] = [
  'stylized',
  'natural',
  'heroic',
];

export const PROPORTION_PRESETS: Record<
  ProportionPresetId,
  ProportionPresetSpec
> = {
  stylized: {
    id: 'stylized',
    shortLabel: '6.5H',
    label: 'Stylized (6.5H)',
    description: 'Compact expressive canon with fuller head proportion',
    proportions: {
      headScale: 1.16,
      shoulderWidth: 0.94,
      torsoLength: 0.94,
      hipWidth: 0.96,
      limbLength: 0.9,
    },
  },
  natural: {
    id: 'natural',
    shortLabel: '7.5H',
    label: 'Natural (7.5H)',
    description: 'Classical life-drawing human canon',
    proportions: { ...DEFAULT_FIGURE_PROPORTIONS },
  },
  heroic: {
    id: 'heroic',
    shortLabel: '8.5H',
    label: 'Heroic (8.5H)',
    description: 'Tall heroic canon with broad shoulders and long limbs',
    proportions: {
      headScale: 0.88,
      shoulderWidth: 1.16,
      torsoLength: 1.05,
      hipWidth: 0.96,
      limbLength: 1.12,
    },
  },
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function clampBodyMass(
  raw?: Partial<BodyMassMorphs> | null
): BodyMassMorphs {
  const safe = raw ?? {};
  const clamp01 = (v: unknown): number =>
    typeof v === 'number' && Number.isFinite(v)
      ? round2(Math.min(1, Math.max(0, v)))
      : 0;
  return {
    athletic: clamp01(safe.athletic),
    soft: clamp01(safe.soft),
    slender: clamp01(safe.slender),
  };
}

export function isDefaultBodyMass(
  m?: BodyMassMorphs | null,
  eps = 0.005
): boolean {
  if (!m) return true;
  return (
    Math.abs(m.athletic) <= eps &&
    Math.abs(m.soft) <= eps &&
    Math.abs(m.slender) <= eps
  );
}

export function bodyMassEqual(
  a?: BodyMassMorphs | null,
  b?: BodyMassMorphs | null,
  eps = 0.005
): boolean {
  const ma = clampBodyMass(a);
  const mb = clampBodyMass(b);
  return (
    Math.abs(ma.athletic - mb.athletic) <= eps &&
    Math.abs(ma.soft - mb.soft) <= eps &&
    Math.abs(ma.slender - mb.slender) <= eps
  );
}

export function detectMatchingBodyMassPreset(
  m?: BodyMassMorphs | null
): BodyMassPresetId | null {
  const clamped = clampBodyMass(m);
  for (const id of BODY_MASS_PRESET_ORDER) {
    if (bodyMassEqual(clamped, BODY_MASS_PRESETS[id].bodyMass, 0.02)) {
      return id;
    }
  }
  return null;
}

export function clampFigureProportions(
  raw?: Partial<FigureProportions> | null
): FigureProportions {
  const safe = raw ?? {};
  const clampKey = (k: ProportionScalarKey): number => {
    const { min, max } = PROPORTION_LIMITS[k];
    const v = safe[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      return Number(DEFAULT_FIGURE_PROPORTIONS[k]);
    }
    return round2(Math.min(max, Math.max(min, v)));
  };
  const bodyMass = safe.bodyMass ? clampBodyMass(safe.bodyMass) : undefined;
  const base: FigureProportions = {
    headScale: clampKey('headScale'),
    shoulderWidth: clampKey('shoulderWidth'),
    torsoLength: clampKey('torsoLength'),
    hipWidth: clampKey('hipWidth'),
    limbLength: clampKey('limbLength'),
  };
  if (bodyMass && !isDefaultBodyMass(bodyMass)) {
    base.bodyMass = bodyMass;
  }
  return base;
}

export function isDefaultProportions(
  p: FigureProportions,
  eps = 0.005
): boolean {
  return (
    Math.abs(p.headScale - 1) <= eps &&
    Math.abs(p.shoulderWidth - 1) <= eps &&
    Math.abs(p.torsoLength - 1) <= eps &&
    Math.abs(p.hipWidth - 1) <= eps &&
    Math.abs(p.limbLength - 1) <= eps &&
    isDefaultBodyMass(p.bodyMass, eps)
  );
}

export function detectMatchingProportionPreset(
  p: FigureProportions
): ProportionPresetId | null {
  for (const id of PROPORTION_PRESET_ORDER) {
    const target = PROPORTION_PRESETS[id].proportions;
    if (
      Math.abs(p.headScale - target.headScale) <= 0.015 &&
      Math.abs(p.shoulderWidth - target.shoulderWidth) <= 0.015 &&
      Math.abs(p.torsoLength - target.torsoLength) <= 0.015 &&
      Math.abs(p.hipWidth - target.hipWidth) <= 0.015 &&
      Math.abs(p.limbLength - target.limbLength) <= 0.015
    ) {
      return id;
    }
  }
  return null;
}

export function proportionsEqual(
  a?: FigureProportions | null,
  b?: FigureProportions | null,
  eps = 0.005
): boolean {
  const pa = clampFigureProportions(a);
  const pb = clampFigureProportions(b);
  return (
    Math.abs(pa.headScale - pb.headScale) <= eps &&
    Math.abs(pa.shoulderWidth - pb.shoulderWidth) <= eps &&
    Math.abs(pa.torsoLength - pb.torsoLength) <= eps &&
    Math.abs(pa.hipWidth - pb.hipWidth) <= eps &&
    Math.abs(pa.limbLength - pb.limbLength) <= eps &&
    bodyMassEqual(pa.bodyMass, pb.bodyMass, eps)
  );
}
