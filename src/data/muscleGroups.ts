export type MuscleSide = 'l' | 'r' | 'axial';

export type MuscleProfileShape = 'fusiform' | 'fan' | 'ribbon' | 'segmented';

export type MuscleGroupId =
  | 'sternocleidomastoid'
  | 'trapezius'
  | 'deltoid'
  | 'pectoralis-major'
  | 'biceps-brachii'
  | 'triceps-brachii'
  | 'brachioradialis'
  | 'forearm-flexors'
  | 'rectus-abdominis'
  | 'external-oblique'
  | 'latissimus-dorsi'
  | 'erector-spinae'
  | 'gluteus-maximus'
  | 'quadriceps-femoris'
  | 'hamstrings'
  | 'hip-adductors'
  | 'gastrocnemius'
  | 'tibialis-anterior';

export interface MuscleAnchorSpec {
  /** Canonical bone name; `{s}` expands to `l` or `r` for bilateral muscles. */
  bone: string;
  /** Offset in canonical T-pose studio meters (+X = Left, +Y = Up, +Z = Front). */
  offset: readonly [number, number, number];
}

export interface MuscleGroupSpec {
  id: MuscleGroupId;
  name: string;
  regionLabel: string;
  bilateral: boolean;
  profileShape: MuscleProfileShape;
  origin: MuscleAnchorSpec;
  insertion: MuscleAnchorSpec;
  midControlBias: readonly [number, number, number];
  baseRadiusX: number;
  baseRadiusZ: number;
  colorHex: string;
  originText: string;
  insertionText: string;
  actionText: string;
  silhouetteTip: string;
}

export interface MuscleInstanceSpec {
  id: string;
  groupId: MuscleGroupId;
  side: MuscleSide;
  spec: MuscleGroupSpec;
  originBone: string;
  originOffset: readonly [number, number, number];
  insertionBone: string;
  insertionOffset: readonly [number, number, number];
  midControlBias: readonly [number, number, number];
}

export const MUSCLE_GROUPS: readonly MuscleGroupSpec[] = [
  {
    id: 'sternocleidomastoid',
    name: 'Sternocleidomastoid',
    regionLabel: 'Head & Neck',
    bilateral: true,
    profileShape: 'ribbon',
    origin: { bone: 'spine_03', offset: [0.022, 0.055, 0.072] },
    insertion: { bone: 'Head', offset: [0.062, 0.025, -0.025] },
    midControlBias: [0.008, 0, 0.012],
    baseRadiusX: 0.017,
    baseRadiusZ: 0.012,
    colorHex: '#B65445',
    originText: 'Manubrium of sternum & medial clavicle',
    insertionText: 'Mastoid process of temporal bone behind ear',
    actionText: 'Rotates head contralaterally and flexes cervical spine',
    silhouetteTip:
      'Draws the strong diagonal V-cradle from the pit of the neck behind each jaw angle.',
  },
  {
    id: 'trapezius',
    name: 'Trapezius',
    regionLabel: 'Upper Back & Neck',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'neck_01', offset: [0.015, 0.04, -0.052] },
    insertion: { bone: 'upperarm_{s}', offset: [-0.015, 0.036, -0.02] },
    midControlBias: [0.01, 0.014, -0.018],
    baseRadiusX: 0.046,
    baseRadiusZ: 0.022,
    colorHex: '#9C3E34',
    originText: 'Occipital protuberance & cervical/thoracic spinous processes',
    insertionText: 'Acromion, spine of scapula & lateral third of clavicle',
    actionText: 'Elevates, retracts, and rotates scapula upward',
    silhouetteTip:
      'Breaks the horizontal shoulder line with a gentle sloped coat-hanger contour.',
  },
  {
    id: 'deltoid',
    name: 'Deltoid',
    regionLabel: 'Shoulder Cap',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'upperarm_{s}', offset: [-0.018, 0.045, 0.004] },
    insertion: { bone: 'upperarm_{s}', offset: [0.125, 0.015, 0.005] },
    midControlBias: [0, 0.024, 0.006],
    baseRadiusX: 0.036,
    baseRadiusZ: 0.042,
    colorHex: '#BE5C48',
    originText: 'Lateral clavicle, acromion & spine of scapula',
    insertionText: 'Deltoid tuberosity halfway down lateral humerus shaft',
    actionText: 'Abducts, flexes (anterior) and extends (posterior) the arm',
    silhouetteTip:
      'Tucks wedge-like between biceps and triceps, creating an unmistakable high teardrop shoulder overlap.',
  },
  {
    id: 'pectoralis-major',
    name: 'Pectoralis Major',
    regionLabel: 'Anterior Thorax',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'spine_03', offset: [0.025, 0.02, 0.108] },
    insertion: { bone: 'upperarm_{s}', offset: [0.055, -0.005, 0.028] },
    midControlBias: [0.01, -0.008, 0.028],
    baseRadiusX: 0.028,
    baseRadiusZ: 0.054,
    colorHex: '#AF4D3F',
    originText: 'Medial clavicle, sternum & upper costal cartilages',
    insertionText: 'Lateral lip of bicipital groove on anterior humerus',
    actionText: 'Adducts, flexes, and medially rotates the humerus',
    silhouetteTip:
      'When the arm raises above 90°, the lower sternal fibers pull taut into a crisp sharp axillary fold.',
  },
  {
    id: 'biceps-brachii',
    name: 'Biceps Brachii',
    regionLabel: 'Anterior Upper Arm',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'upperarm_{s}', offset: [0.015, 0.01, 0.036] },
    insertion: { bone: 'lowerarm_{s}', offset: [0.055, 0, 0.028] },
    midControlBias: [0, 0.008, 0.024],
    baseRadiusX: 0.032,
    baseRadiusZ: 0.034,
    colorHex: '#C25F4B',
    originText: 'Supraglenoid tubercle & coracoid process of scapula',
    insertionText: 'Radial tuberosity & bicipital aponeurosis of forearm',
    actionText: 'Flexes elbow and strongly supinates the forearm',
    silhouetteTip:
      'Shortens and peaks markedly toward the upper arm when the elbow flexes toward 115°.',
  },
  {
    id: 'triceps-brachii',
    name: 'Triceps Brachii',
    regionLabel: 'Posterior Upper Arm',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'upperarm_{s}', offset: [0.012, -0.01, -0.036] },
    insertion: { bone: 'lowerarm_{s}', offset: [-0.028, 0, -0.035] },
    midControlBias: [0, -0.006, -0.024],
    baseRadiusX: 0.034,
    baseRadiusZ: 0.033,
    colorHex: '#A24338',
    originText: 'Infraglenoid tubercle of scapula & posterior humerus',
    insertionText: 'Olecranon process of ulna behind the elbow joint',
    actionText: 'Extends elbow and assists arm adduction/extension',
    silhouetteTip:
      'Stretches long and thin across the back of the flexed elbow with a flat distal tendinous strap.',
  },
  {
    id: 'brachioradialis',
    name: 'Brachioradialis',
    regionLabel: 'Lateral Forearm',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'upperarm_{s}', offset: [0.195, 0.018, 0.018] },
    insertion: { bone: 'hand_{s}', offset: [-0.01, 0.015, 0.024] },
    midControlBias: [0, 0.014, 0.02],
    baseRadiusX: 0.023,
    baseRadiusZ: 0.025,
    colorHex: '#BA5C49',
    originText: 'Lateral supracondylar ridge of distal humerus',
    insertionText: 'Styloid process of distal radius near thumb base',
    actionText: 'Flexes forearm efficiently in neutral handshake pronation',
    silhouetteTip:
      'Bridges from above the elbow bend over to the thumb side, softening the sharp elbow crease.',
  },
  {
    id: 'forearm-flexors',
    name: 'Forearm Flexors',
    regionLabel: 'Medial Forearm',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'lowerarm_{s}', offset: [0.018, -0.016, 0.024] },
    insertion: { bone: 'hand_{s}', offset: [-0.008, -0.012, 0.018] },
    midControlBias: [0, -0.012, 0.016],
    baseRadiusX: 0.025,
    baseRadiusZ: 0.024,
    colorHex: '#9E4036',
    originText: 'Medial epicondyle of humerus & proximal ulna',
    insertionText: 'Anterior carpals & metacarpal bases of palm',
    actionText: 'Flexes wrist, pronates forearm, and curls fingers',
    silhouetteTip:
      'Masses close to the elbow, tapering cleanly down into a slim wrist tendon collar.',
  },
  {
    id: 'rectus-abdominis',
    name: 'Rectus Abdominis',
    regionLabel: 'Anterior Abdomen',
    bilateral: false,
    profileShape: 'segmented',
    origin: { bone: 'pelvis', offset: [0, -0.055, 0.092] },
    insertion: { bone: 'spine_03', offset: [0, -0.08, 0.115] },
    midControlBias: [0, 0, 0.028],
    baseRadiusX: 0.068,
    baseRadiusZ: 0.026,
    colorHex: '#B85545',
    originText: 'Pubic crest and pubic symphysis',
    insertionText: 'Xiphoid process & costal cartilages of ribs 5–7',
    actionText: 'Flexes lumbar trunk and tilts pelvis posteriorly',
    silhouetteTip:
      'Track the central linea alba rhythm curve rather than drawing isolated blocks.',
  },
  {
    id: 'external-oblique',
    name: 'External Oblique',
    regionLabel: 'Lateral Flank',
    bilateral: true,
    profileShape: 'ribbon',
    origin: { bone: 'spine_03', offset: [0.12, -0.095, 0.032] },
    insertion: { bone: 'pelvis', offset: [0.132, 0.015, 0.038] },
    midControlBias: [0.026, 0, 0.014],
    baseRadiusX: 0.028,
    baseRadiusZ: 0.044,
    colorHex: '#A7493D',
    originText: 'Outer surfaces of lower eight ribs (5–12)',
    insertionText: 'Anterior iliac crest, inguinal ligament & linea alba',
    actionText: 'Laterally flexes spine and rotates ribcage contralaterally',
    silhouetteTip:
      'Forms the plush iliac-crest overhang pad separating the soft waist from the rigid pelvis rim.',
  },
  {
    id: 'latissimus-dorsi',
    name: 'Latissimus Dorsi',
    regionLabel: 'Posterior Thorax',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'spine_02', offset: [0.042, -0.055, -0.088] },
    insertion: { bone: 'upperarm_{s}', offset: [0.026, -0.018, -0.014] },
    midControlBias: [0.022, 0, -0.018],
    baseRadiusX: 0.034,
    baseRadiusZ: 0.026,
    colorHex: '#963A32',
    originText: 'Thoracolumbar fascia, lower thoracic spines & iliac crest',
    insertionText: 'Intertubercular sulcus of proximal humerus',
    actionText: 'Extends, adducts, and medially rotates the raised arm',
    silhouetteTip:
      'Defines the sweeping V-wing silhouette below the shoulder blades under each armpit.',
  },
  {
    id: 'erector-spinae',
    name: 'Erector Spinae',
    regionLabel: 'Posterior Spine',
    bilateral: true,
    profileShape: 'ribbon',
    origin: { bone: 'pelvis', offset: [0.042, 0.015, -0.095] },
    insertion: { bone: 'spine_03', offset: [0.04, 0.03, -0.09] },
    midControlBias: [0.008, 0, -0.016],
    baseRadiusX: 0.028,
    baseRadiusZ: 0.026,
    colorHex: '#8E3830',
    originText: 'Sacrum, posterior iliac crest & lumbar vertebrae',
    insertionText: 'Rib angles and thoracic/cervical transverse processes',
    actionText: 'Extends vertebral column and stabilizes upright posture',
    silhouetteTip:
      'Two deep parallel columns flanking the hollow lumbar spinal furrow.',
  },
  {
    id: 'gluteus-maximus',
    name: 'Gluteus Maximus',
    regionLabel: 'Posterior Pelvis',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'pelvis', offset: [0.055, 0.015, -0.095] },
    insertion: { bone: 'thigh_{s}', offset: [0.04, -0.145, -0.048] },
    midControlBias: [0.025, 0, -0.042],
    baseRadiusX: 0.062,
    baseRadiusZ: 0.052,
    colorHex: '#B25142',
    originText: 'Posterior gluteal line of ilium, sacrum & coccyx',
    insertionText: 'Gluteal tuberosity of femur & iliotibial tract',
    actionText: 'Extends and externally rotates the hip under load',
    silhouetteTip:
      'Creates a crisp butterfly/box step overlapping the top of the posterior thigh.',
  },
  {
    id: 'quadriceps-femoris',
    name: 'Quadriceps Femoris',
    regionLabel: 'Anterior Thigh',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'pelvis', offset: [0.088, -0.01, 0.075] },
    insertion: { bone: 'calf_{s}', offset: [0, -0.045, 0.056] },
    midControlBias: [0.008, 0, 0.036],
    baseRadiusX: 0.058,
    baseRadiusZ: 0.052,
    colorHex: '#BF5D4B',
    originText: 'AIIS pelvis & anterior/lateral proximal femur shaft',
    insertionText: 'Patella and tibial tuberosity via patellar tendon',
    actionText: 'Extends knee and flexes hip (rectus femoris head)',
    silhouetteTip:
      'Sweeps forward down the thigh to overlap and brace above the kneecap.',
  },
  {
    id: 'hamstrings',
    name: 'Hamstrings',
    regionLabel: 'Posterior Thigh',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'pelvis', offset: [0.068, -0.065, -0.055] },
    insertion: { bone: 'calf_{s}', offset: [0.005, -0.055, -0.035] },
    midControlBias: [0, 0, -0.024],
    baseRadiusX: 0.048,
    baseRadiusZ: 0.044,
    colorHex: '#983B33',
    originText: 'Ischial tuberosity & linea aspera of posterior femur',
    insertionText: 'Medial tibia & fibular head behind the knee',
    actionText: 'Flexes knee and extends hip joint',
    silhouetteTip:
      'Contrasts against anterior quads with a tighter straight-edge back silhouette that splits cleanly behind the knee.',
  },
  {
    id: 'hip-adductors',
    name: 'Hip Adductors',
    regionLabel: 'Medial Thigh',
    bilateral: true,
    profileShape: 'fan',
    origin: { bone: 'pelvis', offset: [0.045, -0.075, 0.045] },
    insertion: { bone: 'thigh_{s}', offset: [-0.038, -0.21, 0.015] },
    midControlBias: [-0.014, 0, 0.012],
    baseRadiusX: 0.038,
    baseRadiusZ: 0.042,
    colorHex: '#AA4C40',
    originText: 'Inferior pubic ramus and ischial arch',
    insertionText: 'Linea aspera along medial femur shaft',
    actionText: 'Adducts thigh inward and stabilizes stance leg balance',
    silhouetteTip:
      'Fills the upper inner thigh wedge, tapering steeply halfway down above the medial knee.',
  },
  {
    id: 'gastrocnemius',
    name: 'Gastrocnemius',
    regionLabel: 'Posterior Lower Leg',
    bilateral: true,
    profileShape: 'fusiform',
    origin: { bone: 'thigh_{s}', offset: [0, -0.355, -0.038] },
    insertion: { bone: 'foot_{s}', offset: [0, 0.025, -0.055] },
    midControlBias: [0, 0.025, -0.038],
    baseRadiusX: 0.046,
    baseRadiusZ: 0.042,
    colorHex: '#B65544',
    originText: 'Medial and lateral posterior femoral condyles',
    insertionText: 'Calcaneal tuberosity (heel) via Achilles tendon',
    actionText: 'Plantarflexes ankle when rising onto toes and assists knee flexion',
    silhouetteTip:
      'High diamond calf mass positioned higher laterally and lower medially, tapering into a razor-straight Achilles tendon.',
  },
  {
    id: 'tibialis-anterior',
    name: 'Tibialis Anterior',
    regionLabel: 'Anterior Lower Leg',
    bilateral: true,
    profileShape: 'ribbon',
    origin: { bone: 'calf_{s}', offset: [0.022, -0.055, 0.032] },
    insertion: { bone: 'foot_{s}', offset: [-0.022, 0.015, 0.055] },
    midControlBias: [0.012, 0, 0.018],
    baseRadiusX: 0.022,
    baseRadiusZ: 0.026,
    colorHex: '#C46853',
    originText: 'Lateral condyle & upper lateral surface of tibia',
    insertionText: 'Medial cuneiform and base of first metatarsal',
    actionText: 'Dorsiflexes foot upward and inverts ankle arch',
    silhouetteTip:
      'Rides flush beside the sharp anterior shin ridge, producing the classic S-curve leg rhythm opposite the calf.',
  },
];

export const MUSCLE_GROUP_BY_ID: Readonly<Record<MuscleGroupId, MuscleGroupSpec>> =
  Object.fromEntries(MUSCLE_GROUPS.map((g) => [g.id, g])) as Record<
    MuscleGroupId,
    MuscleGroupSpec
  >;

function mirrorVec(
  offset: readonly [number, number, number],
  sign: 1 | -1
): readonly [number, number, number] {
  return [offset[0] * sign, offset[1], offset[2]];
}

function expandSideBone(bonePattern: string, side: 'l' | 'r'): string {
  return bonePattern.replace('{s}', side);
}

export const MUSCLE_INSTANCES: readonly MuscleInstanceSpec[] = (() => {
  const out: MuscleInstanceSpec[] = [];
  for (const spec of MUSCLE_GROUPS) {
    if (!spec.bilateral) {
      out.push({
        id: `${spec.id}:axial`,
        groupId: spec.id,
        side: 'axial',
        spec,
        originBone: spec.origin.bone,
        originOffset: spec.origin.offset,
        insertionBone: spec.insertion.bone,
        insertionOffset: spec.insertion.offset,
        midControlBias: spec.midControlBias,
      });
      continue;
    }

    for (const side of ['l', 'r'] as const) {
      const sign: 1 | -1 = side === 'l' ? 1 : -1;
      out.push({
        id: `${spec.id}:${side}`,
        groupId: spec.id,
        side,
        spec,
        originBone: expandSideBone(spec.origin.bone, side),
        originOffset: mirrorVec(spec.origin.offset, sign),
        insertionBone: expandSideBone(spec.insertion.bone, side),
        insertionOffset: mirrorVec(spec.insertion.offset, sign),
        midControlBias: mirrorVec(spec.midControlBias, sign),
      });
    }
  }
  return out;
})();
