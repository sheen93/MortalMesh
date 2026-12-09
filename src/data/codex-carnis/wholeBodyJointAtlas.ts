import type {
  AllJointDofMap,
  ConstructionStepSpec,
  JointStudySpec,
  WholeBodyJointId,
} from '@/types/codexCarnis';

export const WHOLE_BODY_JOINT_ORDER: WholeBodyJointId[] = [
  'cranium',
  'clavicle',
  'ribcage',
  'spine',
  'humerus',
  'radius-ulna',
  'hands',
  'pelvis',
  'femur',
  'patella',
  'tibia-fibula',
  'feet',
];

export const WHOLE_BODY_JOINT_ATLAS: Record<WholeBodyJointId, JointStudySpec> = {
  cranium: {
    id: 'cranium',
    label: 'Cranium & Jaw',
    detailedTitle: 'Cranium (Neurocranium, Zygomatic Arch & Mandible)',
    regionLabel: 'Head · 1st Canon Unit (0–100)',
    shapeCue:
      'Construct as an egg-like cranial dome (width ~74% of head height) paired with a tapered facial mask and U-shaped jaw.',
    posteriorNote:
      'Posteriorly, the rounded occipital shelf overhangs the nuchal furrow where the trapezius and cervical extensors anchor.',
    palpationCue:
      'Trace your brow ridge, cheekbone (zygomatic arch), and occipital bump at the back base of the skull.',
    jointType: 'Condyloid + C1/C2 Pivot',
    connectedBones: ['Cranium', 'C1–C7 Cervical Spine'],
    schematicKind: 'neck-tilt',
    hardStopNote:
      'Occipital shelf locks against C1/C2 facets in extreme extension; chin meets sternal notch near full flexion.',
    focusBonePrimary: 'Head',
    focusBoneSecondary: 'neck_01',
    focusYOffset: 0.04,
    cameraYawDeg: 24,
    cameraPitchDeg: 6,
    cameraDistance: 0.72,
    studyPoseNote: '3/4 cranium & SCM study framing with neutral torso',
    sliders: [
      {
        key: 'nodDeg',
        label: 'Head Nod (Flex / Ext)',
        shortLabel: 'Nod',
        min: -35,
        max: 40,
        defaultValue: 0,
        unit: '°',
        hardStopNote: 'Occipital stop at -35° extension; chin-to-sternum near +40° flexion.',
      },
      {
        key: 'rotDeg',
        label: 'Head Rotation (Axial Yaw)',
        shortLabel: 'Yaw',
        min: -50,
        max: 50,
        defaultValue: 0,
        unit: '°',
        hardStopNote: 'Alar ligament tension limits C1–C2 axial rotation cleanly around ±50°.',
      },
    ],
  },

  clavicle: {
    id: 'clavicle',
    label: 'Clavicle & Scapula Girdle',
    detailedTitle: 'Shoulder Girdle (S-Curved Clavicle & Scapular Spine)',
    regionLabel: 'Shoulder Girdle · SC / AC Strut',
    shapeCue:
      'A bicycle-handlebar S-curve strut bridging the sternal notch to the flat acromion shelf (~2.08 heads wide across shoulders).',
    posteriorNote:
      'From behind, the triangular scapular blade slides over ribs 2–7 with its crisp diagonal spine climbing to the acromion.',
    palpationCue:
      'Hook one finger into your throat hollow and sweep outward—the collarbone stays subcutaneous all the way to your shoulder tip.',
    jointType: 'Saddle + Plane Gliding (2:1)',
    connectedBones: ['Manubrium', 'Clavicle', 'Humerus'],
    schematicKind: 'shoulder-rhythm',
    hardStopNote:
      'Past 30° arm lift, every 2° of humeral rise lifts the scapula 1° and tilts the clavicle up to 38°.',
    focusBonePrimary: 'clavicle_l',
    focusBoneSecondary: 'upperarm_l',
    focusYOffset: 0.02,
    cameraYawDeg: 22,
    cameraPitchDeg: 8,
    cameraDistance: 1.04,
    studyPoseNote: '3/4 front-above view framing manubrium, S-clavicle & deltoid overhead path',
    sliders: [
      {
        key: 'elevationDeg',
        label: 'Arm Elevation (2:1 Rhythm)',
        shortLabel: 'Elev',
        min: 0,
        max: 180,
        defaultValue: 24,
        unit: '°',
        showShoulderRhythm: true,
        hardStopNote: 'Acromial bone-stop at 180° overhead elevation (requires 60° scapular upward rotation).',
      },
      {
        key: 'planeDeg',
        label: 'Horizontal Plane Sweep',
        shortLabel: 'Plane',
        min: -35,
        max: 105,
        defaultValue: 10,
        unit: '°',
        readoutHints: 'Coronal (-35°) -> Scaption (+30°) -> Anterior Reach (+105°)',
      },
    ],
  },

  ribcage: {
    id: 'ribcage',
    label: 'Ribcage & Sternum',
    detailedTitle: 'Thoracic Cage (Manubrium, Sternum & 12 Rib Pairs)',
    regionLabel: 'Thorax · Units 2–3',
    shapeCue:
      'A forward-tilted, flattened oval egg spanning from collarbones down near the navel, split anteriorly by an inverted V costal arch.',
    posteriorNote:
      'Posterior rib arches swell smoothly beside the thoracic spine while scapular blades nestle flat over the upper back.',
    palpationCue:
      'Press the center breastbone down to its soft tip at unit 2, then trace the sharp rib arch flaring out toward your sides.',
    jointType: 'Cartilaginous + Thoracic Facets',
    connectedBones: ['Ribcage', 'Thoracic & Lumbar Spine'],
    schematicKind: 'thoracic-flex',
    hardStopNote:
      'Spinous processes shingle together in extension, protecting the ribcage egg as one unified block.',
    focusBonePrimary: 'spine_02',
    focusBoneSecondary: 'spine_03',
    focusYOffset: 0.02,
    cameraYawDeg: 28,
    cameraPitchDeg: 8,
    cameraDistance: 1.26,
    studyPoseNote: 'Arms abducted 28° outward so serratus anterior, costal arch & obliques stay unobstructed',
    sliders: [
      {
        key: 'twistDeg',
        label: 'Thoracic Axial Twist',
        shortLabel: 'Twist',
        min: -35,
        max: 35,
        defaultValue: 0,
        unit: '°',
      },
      {
        key: 'flexDeg',
        label: 'Thoracic Flex / Arch',
        shortLabel: 'Arch',
        min: -25,
        max: 25,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  spine: {
    id: 'spine',
    label: 'Vertebral Column',
    detailedTitle: 'Vertebral Column (Cervical, Thoracic, Lumbar & Sacrum)',
    regionLabel: 'Axial S-Curve (Units 1–4)',
    shapeCue:
      'A rhythmic S-curve ribbon: forward at neck, sweeping posteriorly around the ribcage, bowing forward at the waist (unit 3).',
    posteriorNote:
      'C7 (vertebra prominens) juts cleanly at the base of the neck, leading a crisp midline furrow of spinous processes down to the sacrum.',
    palpationCue:
      'Nod your head and touch the prominent bony knob at the base of your neck (C7)—then trace the furrow down to your tailbone.',
    jointType: 'Intervertebral Symphysis',
    connectedBones: ['Thoracic Spine', 'Lumbar Spine', 'Sacrum'],
    schematicKind: 'thoracic-flex',
    hardStopNote:
      'Lumbar facets resist twisting while allowing clean anterior/posterior tilt between ribcage and pelvis.',
    focusBonePrimary: 'spine_02',
    focusBoneSecondary: 'spine_01',
    focusYOffset: -0.02,
    cameraYawDeg: -52,
    cameraPitchDeg: 6,
    cameraDistance: 1.38,
    studyPoseNote: '3/4 lateral-posterior orbit with arms swept 32° forward-outward to clear the S-curve',
    sliders: [
      {
        key: 'flexDeg',
        label: 'Spinal Flex / Ext',
        shortLabel: 'Flex',
        min: -35,
        max: 30,
        defaultValue: 0,
        unit: '°',
      },
      {
        key: 'sideBendDeg',
        label: 'Lateral Side-Bend',
        shortLabel: 'Bend',
        min: -25,
        max: 25,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  humerus: {
    id: 'humerus',
    label: 'Humerus (Upper Arm)',
    detailedTitle: 'Humerus (Humeral Head, Shaft & Epicondyles)',
    regionLabel: 'Brachium · Units 2–3',
    shapeCue:
      'A slender cylindrical lever capped with a shoulder sphere and wide flared epicondyle paddles at the waist.',
    posteriorNote:
      'Behind the elbow, the humerus carves a deep olecranon fossa socket receiving the ulnar beak when the arm locks straight.',
    palpationCue:
      'Pinch the inner and outer knobs of your elbow right at waist level—that wide flare marks the distal humerus.',
    jointType: 'Ball-and-Socket',
    connectedBones: ['Scapula Glenoid', 'Humerus'],
    schematicKind: 'shoulder-rhythm',
    hardStopNote:
      'Acromial impingement lock at high elevation unless the humerus rotates externally to clear the greater tubercle.',
    focusBonePrimary: 'upperarm_l',
    focusBoneSecondary: 'lowerarm_l',
    focusYOffset: 0.04,
    cameraYawDeg: 34,
    cameraPitchDeg: 8,
    cameraDistance: 1.02,
    studyPoseNote: 'Left elbow flexed 25° so longitudinal humeral rotation swings the forearm noticeably',
    sliders: [
      {
        key: 'flexExtDeg',
        label: 'Shoulder Flex / Ext',
        shortLabel: 'Flex',
        min: -45,
        max: 165,
        defaultValue: 22,
        unit: '°',
      },
      {
        key: 'rotDeg',
        label: 'Humeral Int / Ext Rotation',
        shortLabel: 'Rot',
        min: -60,
        max: 75,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  'radius-ulna': {
    id: 'radius-ulna',
    label: 'Radius & Ulna',
    detailedTitle: 'Forearm Pair (Stationary Ulna Anchor & Rolling Radius)',
    regionLabel: 'Antebrachium · Units 3–4',
    shapeCue:
      'Two tapered rods with opposite flares: thick Ulna at the elbow, broad Radius at the thumb wrist.',
    posteriorNote:
      'Posteriorly, the prominent olecranon elbow tip continues as a sharp, unbroken ulnar ridge straight down to the pinky wrist.',
    palpationCue:
      'Feel the sharp bone edge from elbow point to pinky wrist—the Ulna stays fixed while the Radius rolls diagonally over it.',
    jointType: 'Hinge + Radioulnar Crossover',
    connectedBones: ['Humerus', 'Ulna (Fixed)', 'Radius (Rolling)'],
    schematicKind: 'elbow-hinge',
    hardStopNote:
      'Olecranon beak locks solidly into the humeral fossa at 0° straight-arm stop; radius rolls up to 90° across the ulna.',
    focusBonePrimary: 'lowerarm_l',
    focusBoneSecondary: 'hand_l',
    focusYOffset: 0.04,
    cameraYawDeg: 52,
    cameraPitchDeg: 10,
    cameraDistance: 0.96,
    studyPoseNote: 'Upper arm angled 22° forward & 18° lateral clear of ribs for full brachioradialis/supinator read',
    sliders: [
      {
        key: 'elbowDeg',
        label: 'Elbow Hinge Flexion',
        shortLabel: 'Elbow',
        min: 0,
        max: 145,
        defaultValue: 36,
        unit: '°',
        hardStopNote: '0° straight-arm olecranon hard-stop prevents hyperextension.',
      },
      {
        key: 'pronationDeg',
        label: 'Radioulnar Crossover',
        shortLabel: 'Pron',
        min: 0,
        max: 90,
        defaultValue: 18,
        unit: '°',
        readoutHints: '0° Supinated -> 45° Mid-Hammer -> 90° Pronated',
      },
    ],
  },

  hands: {
    id: 'hands',
    label: 'Carpals & Hand Wedge',
    detailedTitle: 'Carpals, Metacarpals & 15 Articulated Phalanges',
    regionLabel: 'Manus · Units 4–5',
    shapeCue:
      'Construct as a tapered trapezoidal palm block + rhythmic wedged thumb plane + grouped finger wedge.',
    posteriorNote:
      'The dorsal metacarpal plane shows crisp extensor tendon ridges radiating from the carpal wrist bridge into four knuckle peaks.',
    palpationCue:
      'Flex your wrist—notice the entire hand pivots cleanly off the broad radial styloid platform on the thumb side.',
    jointType: 'Ellipsoid Wrist + Phalangeal Grip',
    connectedBones: ['Distal Radius', 'Carpals', 'Phalanges'],
    schematicKind: 'wrist-hinge',
    hardStopNote:
      'Carpals glide tightly against the radial styloid; ulnar deviation opens further (+30°) than radial deviation (-20°).',
    focusBonePrimary: 'hand_l',
    focusBoneSecondary: 'middle_01_l',
    focusYOffset: 0.01,
    cameraYawDeg: 54,
    cameraPitchDeg: 14,
    cameraDistance: 0.62,
    studyPoseNote: 'Elbow flexed 70° + 20° forearm pronation presenting left palm & 5 fingers clear of thigh',
    sliders: [
      {
        key: 'wristFlexDeg',
        label: 'Wrist Flex / Ext',
        shortLabel: 'Wrist',
        min: -70,
        max: 70,
        defaultValue: 0,
        unit: '°',
      },
      {
        key: 'wristDevDeg',
        label: 'Radial / Ulnar Deviation',
        shortLabel: 'Dev',
        min: -20,
        max: 30,
        defaultValue: 0,
        unit: '°',
      },
      {
        key: 'gripPct',
        label: '5-Finger Grip Curl',
        shortLabel: 'Grip',
        min: 0,
        max: 100,
        defaultValue: 15,
        unit: '%',
      },
    ],
  },

  pelvis: {
    id: 'pelvis',
    label: 'Pelvis (Ilium Bowl)',
    detailedTitle: 'Pelvic Girdle (Ilium Wings, Sacrum, Pubic Symphysis & Ischium)',
    regionLabel: 'Pelvis · Unit 4 Midpoint',
    shapeCue:
      'A tilted butterfly bowl anchoring the lumbar spine above and placing the pubic symphysis cleanly at the 4-head body midpoint.',
    posteriorNote:
      'Posteriorly, the two PSIS dimples flank the triangular sacrum wedge like twin landmarks above the gluteal mass.',
    palpationCue:
      'Tap your two front hip points (ASIS) at belt height, then feel the two small dimples flanking your sacrum behind.',
    jointType: 'Lumbosacral + Contrapposto Tilt',
    connectedBones: ['Pelvis Bowl', 'L5/S1 Sacrum', 'Femoral Heads'],
    schematicKind: 'hip-ball',
    hardStopNote:
      'Anterior iliofemoral Y-ligament tautly caps posterior pelvic tilt and hip hyperextension.',
    focusBonePrimary: 'pelvis',
    focusYOffset: 0.02,
    cameraYawDeg: 28,
    cameraPitchDeg: 8,
    cameraDistance: 1.18,
    studyPoseNote: 'Arms abducted 35° outward clear of iliac crests, oblique wings, TFL & glute medius',
    sliders: [
      {
        key: 'tiltDeg',
        label: 'Ant / Post Pelvic Tilt',
        shortLabel: 'Tilt',
        min: -25,
        max: 25,
        defaultValue: 0,
        unit: '°',
      },
      {
        key: 'contrappostoDeg',
        label: 'Contrapposto Lateral Tilt',
        shortLabel: 'Contra',
        min: -18,
        max: 18,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  femur: {
    id: 'femur',
    label: 'Femur (Thigh Bone)',
    detailedTitle: 'Femur (Femoral Neck Cantilever, Q-Angle Shaft & Condyles)',
    regionLabel: 'Thigh · Units 4–6',
    shapeCue:
      'Steps laterally out at the hip greater trochanter, then angles gracefully inward (Q-angle) to wide condyles just above unit 6.',
    posteriorNote:
      'Behind the knee, paired medial and lateral femoral condyles frame the popliteal hollow behind the shin.',
    palpationCue:
      'Place a hand on your outer upper thigh while lifting your leg—the hard bony step is the greater trochanter.',
    jointType: 'Deep Ball-and-Socket',
    connectedBones: ['Pelvis Acetabulum', 'Femoral Head'],
    schematicKind: 'hip-ball',
    hardStopNote:
      'Deep bony socket prioritizes stability; anterior iliofemoral ligament halts hyperextension near -25°.',
    focusBonePrimary: 'thigh_l',
    focusBoneSecondary: 'calf_l',
    focusYOffset: 0.04,
    cameraYawDeg: 64,
    cameraPitchDeg: 8,
    cameraDistance: 1.38,
    studyPoseNote: 'Arms clear 30°; knee softly coupled 20°–45° so raised thigh & hamstrings stay clear of floor',
    sliders: [
      {
        key: 'hipFlexDeg',
        label: 'Hip Flex / Hyperext',
        shortLabel: 'Hip',
        min: -25,
        max: 115,
        defaultValue: 18,
        unit: '°',
      },
      {
        key: 'hipAbdDeg',
        label: 'Hip Abduction / Turnout',
        shortLabel: 'Abd',
        min: -15,
        max: 45,
        defaultValue: 8,
        unit: '°',
      },
    ],
  },

  patella: {
    id: 'patella',
    label: 'Patella (Kneecap)',
    detailedTitle: 'Patella (Sesamoid Pulley Shield & Trochlear Groove)',
    regionLabel: 'Knee · Unit 6 Horizon',
    shapeCue:
      'A crisp shield riding on the front femoral groove just above unit 6, linking quads to the shin via the patellar tendon.',
    posteriorNote:
      'From the back view, the patella is hidden anteriorly—instead you read the twin femoral condyles meeting the tibial plateau.',
    palpationCue:
      'Relax your thigh and wiggle your kneecap gently side to side; tighten your quads to feel it lock upward.',
    jointType: 'Modified Hinge (Screw-Home)',
    connectedBones: ['Femur Condyles', 'Patella', 'Tibia Plateau'],
    schematicKind: 'knee-hinge',
    hardStopNote:
      'Knee locks near 0° extension so the patella sits neatly above the tibial tuberosity.',
    focusBonePrimary: 'calf_l',
    focusYOffset: -0.02,
    cameraYawDeg: 46,
    cameraPitchDeg: 6,
    cameraDistance: 0.90,
    studyPoseNote: 'Thigh flexed forward 28° so lower leg swings cleanly across 0°–135° without floor collision',
    sliders: [
      {
        key: 'kneeFlexDeg',
        label: 'Knee Hinge Flexion',
        shortLabel: 'Knee',
        min: 0,
        max: 135,
        defaultValue: 32,
        unit: '°',
      },
      {
        key: 'tibialRotDeg',
        label: 'Tibial Int / Ext Rotation',
        shortLabel: 'TibRot',
        min: -15,
        max: 20,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  'tibia-fibula': {
    id: 'tibia-fibula',
    label: 'Tibia & Fibula',
    detailedTitle: 'Lower Leg (Weight-Bearing Tibia Shin & Lateral Fibula)',
    regionLabel: 'Crus · Units 6–8',
    shapeCue:
      'Thick medial shin column (Tibia) curving softly beside a slender outer Fibula strut down to asymmetric ankles (inner higher).',
    posteriorNote:
      'From behind, the fibular head tucks under the outer knee while the broad tibial shaft widens toward the calcaneus.',
    palpationCue:
      'Run your fingers down your sharp front shinbone, then pinch both ankles—notice the inner knob sits noticeably higher.',
    jointType: 'Talocrural & Subtalar Fork',
    connectedBones: ['Tibia & Fibula Mortise', 'Talus', 'Calcaneus'],
    schematicKind: 'ankle-hinge',
    hardStopNote:
      'Notice the asymmetric ankle fork: inner medial malleolus sits higher than the outer fibular malleolus (+25° dorsi stop).',
    focusBonePrimary: 'calf_l',
    focusBoneSecondary: 'foot_l',
    focusYOffset: -0.04,
    cameraYawDeg: 38,
    cameraPitchDeg: 8,
    cameraDistance: 0.96,
    studyPoseNote: 'Left leg raised (+22° hip, +25° knee) keeping shin, Achilles & ankle mortise lifted above floor',
    sliders: [
      {
        key: 'ankleFlexDeg',
        label: 'Ankle Dorsi / Plantarflex',
        shortLabel: 'Ankle',
        min: -45,
        max: 25,
        defaultValue: 0,
        unit: '°',
        readoutHints: '-45° Plantarflex (Pointed) <-> +25° Dorsiflex (Pulled Up)',
      },
      {
        key: 'ankleInvDeg',
        label: 'Subtalar Inv / Eversion',
        shortLabel: 'Inv',
        min: -20,
        max: 20,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },

  feet: {
    id: 'feet',
    label: 'Foot Wedge & Ankle',
    detailedTitle: 'Tarsals, Metatarsals & Arch Wedge (MTP Toe Break)',
    regionLabel: 'Pes · Unit 8 Floor',
    shapeCue:
      'A three-quarter sculpted arch wedge locked inside the offset ankle mortise—tall heel block behind, arched bridge sloping to toes.',
    posteriorNote:
      'Posteriorly, the broad calcaneus heel block grounds the lower leg vertically beneath the Achilles tendon insertion.',
    palpationCue:
      'Pinch both ankle knobs at once—feel how the inner tibial knob sits higher than the outer fibular knob.',
    jointType: 'MTP Hinge + Plantar Arch',
    connectedBones: ['Talus & Tarsals', 'Metatarsal Ball', 'Phalanges'],
    schematicKind: 'ankle-hinge',
    hardStopNote:
      'Metatarsophalangeal (MTP) ball hinges up to +55° toe push-off extension while plantar curl locks near -30°.',
    focusBonePrimary: 'foot_l',
    focusBoneSecondary: 'ball_l',
    focusYOffset: 0.01,
    cameraYawDeg: 44,
    cameraPitchDeg: 14,
    cameraDistance: 0.72,
    studyPoseNote: 'Elevated push-off stance keeping calcaneus, plantar arch & MTP toe hinge cleanly unobstructed',
    sliders: [
      {
        key: 'toeBreakDeg',
        label: 'MTP Toe Break',
        shortLabel: 'Toes',
        min: -30,
        max: 55,
        defaultValue: 18,
        unit: '°',
      },
      {
        key: 'archFlexDeg',
        label: 'Plantar Arch Flex',
        shortLabel: 'Arch',
        min: -35,
        max: 20,
        defaultValue: 0,
        unit: '°',
      },
    ],
  },
};

export const WHOLE_BODY_JOINT_LIST: JointStudySpec[] = WHOLE_BODY_JOINT_ORDER.map(
  (id) => WHOLE_BODY_JOINT_ATLAS[id],
);

export const CONSTRUCTION_STEPS: ConstructionStepSpec[] = [
  {
    step: 1,
    title: 'Start with a box',
    subtitle: 'Frame 8-head height & center plumb axis',
  },
  {
    step: 2,
    title: 'Divide into 8 parts',
    subtitle: 'Mark chin (1), waist (3), pubis (4) & knees (6)',
  },
  {
    step: 3,
    title: 'Ribcage & Pelvis',
    subtitle: 'Seat egg thorax (units 2–3) above pelvic bowl (4)',
  },
  {
    step: 4,
    title: 'Limbs & Joints',
    subtitle: 'Hang shoulders at 148, wrists at 400 & ankles at 765',
  },
];

export function createDefaultJointDofMap(): AllJointDofMap {
  const out = {} as AllJointDofMap;
  for (const id of WHOLE_BODY_JOINT_ORDER) {
    const spec = WHOLE_BODY_JOINT_ATLAS[id];
    const entry: Record<string, number> = {};
    for (const s of spec.sliders) {
      entry[s.key] = s.defaultValue;
    }
    out[id] = entry;
  }
  return out;
}
