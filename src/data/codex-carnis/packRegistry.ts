import type { RegionRegistryEntry } from '@/types/codexCarnis';

export const PACK_REGISTRY: RegionRegistryEntry[] = [
  {
    id: 'full-body-skeleton',
    name: 'Full-Body Simplified Skeleton',
    latinTitle: 'Systema Skeletale et Proportionum Canon',
    plateCount: 1,
    status: 'active',
    manifestUrl: '/packs/full-body-skeleton/manifest.json',
    summary:
      'Vitruvian 8-head proportional skeleton (Front & Side profiles), 12 interactive bone groups, X-Ray 3-layer peel, and joint DoF mini-diagrams.',
  },
  {
    id: 'shoulder-arm',
    name: 'Shoulder & Arm Complex',
    latinTitle: 'Cingulum Pectorale et Brachium',
    plateCount: 3,
    status: 'active',
    manifestUrl: '/packs/shoulder-arm/manifest.json',
    summary:
      '4-Joint Floating Rig (2:1 Scapulohumeral Rhythm), Chain-Link & Radioulnar Cross-Over, and the Foreshortened Master Duel Arena.',
  },
  {
    id: 'axial-torso',
    name: 'Axial Core & Torso',
    latinTitle: 'Thorax et Truncus',
    plateCount: 3,
    status: 'drop-in-slot',
    manifestUrl: '/packs/axial-torso/manifest.json',
    summary:
      'Ribcage egg-and-arch volume, serratus-oblique interdigitation, and contrapposto bean compression. Drop manifest.json + WebP plates to activate.',
  },
  {
    id: 'head-neck',
    name: 'Head & Neck',
    latinTitle: 'Cranium et Collum',
    plateCount: 3,
    status: 'drop-in-slot',
    manifestUrl: '/packs/head-neck/manifest.json',
    summary:
      'Cranial sphere & jaw wedge, sternocleidomastoid V-tether, and cervical column tilt mechanics.',
  },
  {
    id: 'pelvis-legs',
    name: 'Pelvis & Legs',
    latinTitle: 'Pelvis et Membrum Inferius',
    plateCount: 3,
    status: 'drop-in-slot',
    manifestUrl: '/packs/pelvis-legs/manifest.json',
    summary:
      'Iliac crest keystone, femoral neck cantilever, iliotibial band tension, and weight-bearing S-curve.',
  },
  {
    id: 'full-body-action',
    name: 'Full-Body Action',
    latinTitle: 'Motus Corporis Totius',
    plateCount: 3,
    status: 'drop-in-slot',
    manifestUrl: '/packs/full-body-action/manifest.json',
    summary:
      'Kinetic chains, center-of-gravity plumb lines, and multi-joint ballistic foreshortening.',
  },
];
