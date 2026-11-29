export interface AaosRomEntry {
  id: string;
  jointName: string;
  bones: readonly string[];
  /** Primary clinical Range of Motion arc in degrees (AAOS standard goniometry). */
  romSummary: string;
  /** Compact 1-line artist & biomechanics cue shown inside JointArcGizmo & Desk Deck. */
  clinicalCue: string;
  /** Key muscle / tendon consequence artists must preserve on silhouette. */
  artistRule: string;
  chapterRef: 'ch-05' | 'ch-06' | 'ch-07' | 'ch-08' | 'ch-09' | 'ch-10' | 'ch-11' | 'ch-12' | 'ch-13';
}

export const AAOS_ROM_TABLE: ReadonlyArray<AaosRomEntry> = [
  {
    id: 'cervical-neck',
    jointName: 'Cervical Spine (Neck)',
    bones: ['neck_01', 'Head'],
    romSummary: 'Flex 45 deg · Ext 45 deg · Rot 60 deg · Lat 45 deg',
    clinicalCue: 'C7-to-skull lever; SCM rope fires on opposite turn.',
    artistRule: 'Skull pivots forward-down on C7, never directly vertical above chest.',
    chapterRef: 'ch-06',
  },
  {
    id: 'thoracic-lumbar',
    jointName: 'Thoracic & Lumbar Spine',
    bones: ['spine_01', 'spine_02', 'spine_03', 'pelvis'],
    romSummary: 'Thoracolumbar Flex 80 deg · Ext 25 deg · Rot 45 deg · Lat 35 deg',
    clinicalCue: 'Ribbon twist runs mainly T1-T12; lumbar locks side-bend & crunch.',
    artistRule: 'Twist the ribcage against a stiff pelvis; lumbar skin wedges compress.',
    chapterRef: 'ch-05',
  },
  {
    id: 'clavicle-girdle',
    jointName: 'Sternoclavicular & Scapular Girdle',
    bones: ['clavicle_l', 'clavicle_r'],
    romSummary: 'Elev 0-30 deg · Depr 10 deg · Pro/Retract 15-20 deg',
    clinicalCue: 'SC ball lifts 2:1 once arm clears 30 deg -> +30 deg at 180 deg.',
    artistRule: 'Never freeze clavicles flat during overhead arms; pit deepens at SC.',
    chapterRef: 'ch-07',
  },
  {
    id: 'glenohumeral-shoulder',
    jointName: 'Shoulder (Glenohumeral)',
    bones: ['upperarm_l', 'upperarm_r'],
    romSummary: 'Flex 0-180 deg · Abd 0-180 deg · Ext 60 deg · Rot 70/90 deg',
    clinicalCue: 'Past 90 deg humerus externally rotates so greater tubercle clears roof.',
    artistRule: 'Deltoid teardrop wraps around biceps + pec cleft like a three-ribbon hood.',
    chapterRef: 'ch-07',
  },
  {
    id: 'elbow-forearm',
    jointName: 'Elbow & Radioulnar Forearm',
    bones: ['lowerarm_l', 'lowerarm_r'],
    romSummary: 'Flex 0-150 deg · Supination 85 deg · Pronation 80 deg',
    clinicalCue: 'Ulna hinge locks at 0 deg; Radius orbits over Ulna (80 deg pronation).',
    artistRule: 'Medial epicondyle stays fixed while Brachioradialis spiral twists with thumb.',
    chapterRef: 'ch-08',
  },
  {
    id: 'wrist-carpus',
    jointName: 'Wrist (Radiocarpal)',
    bones: ['hand_l', 'hand_r'],
    romSummary: 'Flex 80 deg · Ext 70 deg · Ulnar 30 deg · Radial 20 deg',
    clinicalCue: 'Styloid steps: ulna sits dorsal-high, radial thumb side extends distal.',
    artistRule: 'Step down smoothly from boxy forearm into wedged palm; flexors crease radial.',
    chapterRef: 'ch-09',
  },
  {
    id: 'hip-coxofemoral',
    jointName: 'Hip (Acetabulofemoral)',
    bones: ['thigh_l', 'thigh_r'],
    romSummary: 'Flex 120 deg · Ext 30 deg · Abd 45 deg · Add 30 deg · Rot 45 deg',
    clinicalCue: 'Deep ball socket; femoral neck offsets shaft creating hip breadths.',
    artistRule: 'TFL & Glute Med lock lateral trochanter hollow when standing weight shifts.',
    chapterRef: 'ch-10',
  },
  {
    id: 'knee-tibiofemoral',
    jointName: 'Knee (Tibiofemoral)',
    bones: ['calf_l', 'calf_r'],
    romSummary: 'Flex 0-135 deg · Hyperext 0-5 deg',
    clinicalCue: 'Quad pulls patella up; beyond 90 deg apricot infrapatellar cushion vents.',
    artistRule: 'Knee is stepped forward-to-back: femur medial-low, tibia lateral shelf high.',
    chapterRef: 'ch-11',
  },
  {
    id: 'ankle-talocrural',
    jointName: 'Ankle & Foot Arch',
    bones: ['foot_l', 'foot_r', 'ball_l', 'ball_r'],
    romSummary: 'Plantar 50 deg · Dorsi 20 deg · Inv 35 deg · Ev 15 deg',
    clinicalCue: 'Medial malleolus rides high & forward; lateral fibular malleolus hangs low.',
    artistRule: 'Keep the stirrup triangle anchored on heel, 1st met & 5th met tripod.',
    chapterRef: 'ch-12',
  },
];

const BONE_LOOKUP = new Map<string, AaosRomEntry>();
for (const entry of AAOS_ROM_TABLE) {
  for (const bone of entry.bones) {
    BONE_LOOKUP.set(bone, entry);
  }
}

export function getAaosEntryForBone(boneName: string | null | undefined): AaosRomEntry | null {
  if (!boneName) return null;
  if (BONE_LOOKUP.has(boneName)) return BONE_LOOKUP.get(boneName) ?? null;
  if (boneName.startsWith('thumb_') || boneName.startsWith('index_') || boneName.startsWith('middle_') || boneName.startsWith('ring_') || boneName.startsWith('pinky_')) {
    return BONE_LOOKUP.get('hand_l') ?? null;
  }
  return null;
}

export function getClinicalCueForBone(boneName: string | null | undefined): {
  romSummary: string;
  clinicalCue: string;
} | null {
  const entry = getAaosEntryForBone(boneName);
  if (!entry) return null;
  return {
    romSummary: entry.romSummary,
    clinicalCue: entry.clinicalCue,
  };
}
