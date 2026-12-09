import type { PackManifest } from '@/types/codexCarnis';

export const FULL_BODY_SKELETON_FALLBACK_MANIFEST: PackManifest = {
  id: 'full-body-skeleton',
  name: 'Full-Body Simplified Skeleton',
  latinSubtitle: 'Systema Skeletale et Proportionum Canon',
  version: '1.0.0',
  coordinateSpace: { width: 1048, height: 1030 },
  targetPlateResolution: 1600,
  plates: [
    {
      id: 'plate-1',
      numeral: 'I',
      title: 'Vitruvian 8-Head Skeleton',
      subtitle: '12 Simplified Bone Groups · Front & Side Canon',
      biomechanicalFocus:
        '8-head classical proportion stack enclosed in the Vitruvian circle and square.',
      defaultAngle: 'front',
      angles: [
        { id: 'front', label: 'Front', assets: {} },
        { id: 'back', label: 'Side', assets: {} },
      ],
      joints: [],
      landmarks: [],
      crossSections: [],
      forensicTrap: null,
    },
  ],
};
