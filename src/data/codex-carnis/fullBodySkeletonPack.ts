import type {
  BoneGroupId,
  BoneGroupSpec,
  ConstructionStepSpec,
  SkeletonViewAngle,
} from '@/types/codexCarnis';

export const BONE_GROUP_ORDER: BoneGroupId[] = [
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

export const BONE_GROUPS: Record<BoneGroupId, BoneGroupSpec> = {
  cranium: {
    id: 'cranium',
    simplifiedName: 'Cranium & Jaw',
    detailedName: 'Cranium (Neurocranium, Zygomatic Arch & Mandible)',
    regionLabel: 'Head · 1st Canon Unit (0–100)',
    shapeCue:
      'Construct as an egg-like cranial dome (width ~74% of head height) paired with a tapered facial mask and U-shaped jaw.',
    posteriorNote:
      'Posteriorly, the rounded occipital shelf overhangs the nuchal furrow where the trapezius and cervical extensors anchor.',
    palpationCue:
      'Trace your brow ridge, cheekbone (zygomatic arch), and occipital bump at the back base of the skull.',
    calloutAnchorFront: { x: 465, y: 46 },
    calloutAnchorSide: { x: 472, y: 46 },
    calloutAnchorBack: { x: 465, y: 46 },
    labelSide: 'left',
    miniDiagramCaption: 'Atlanto-occipital nod & cervical rotation stack.',
    jointConnections: [
      {
        id: 'atlanto-occipital',
        name: 'Cervical & Atlanto-Occipital Pivot',
        connectedBones: ['Cranium', 'C1–C7 Cervical Spine'],
        jointType: 'Condyloid + Pivot',
        minDeg: -35,
        maxDeg: 45,
        defaultDeg: 0,
        hardStopNote:
          'Occipital bone locks against C1/C2 facets in extreme extension; chin hits sternum on full flexion.',
        schematicKind: 'neck-tilt',
      },
    ],
  },
  clavicle: {
    id: 'clavicle',
    simplifiedName: 'Clavicle & Scapula Girdle',
    detailedName: 'Shoulder Girdle (S-Curved Clavicle & Scapular Spine)',
    regionLabel: 'Shoulder Girdle (y 135–155)',
    shapeCue:
      'A bicycle-handlebar S-curve strut bridging the sternal notch to the flat acromion shelf (~2.08 heads wide across shoulders).',
    posteriorNote:
      'From behind, the triangular scapular blade slides over ribs 2–7 with its crisp diagonal spine climbing to the acromion.',
    palpationCue:
      'Hook one finger into your throat hollow and sweep outward—the collarbone stays subcutaneous all the way to your shoulder tip.',
    calloutAnchorFront: { x: 448, y: 138 },
    calloutAnchorSide: { x: 492, y: 138 },
    calloutAnchorBack: { x: 438, y: 158 },
    labelSide: 'left',
    miniDiagramCaption: '2:1 scapulohumeral lift elevates the lateral clavicle up to 38°.',
    jointConnections: [
      {
        id: 'sc-ac-girdle',
        name: 'Sternoclavicular & Acromioclavicular Strut',
        connectedBones: ['Manubrium', 'Clavicle', 'Scapula Acromion'],
        jointType: 'Saddle + Plane Gliding',
        minDeg: 0,
        maxDeg: 180,
        defaultDeg: 28,
        hardStopNote:
          'Past 30° arm lift, every 2° of humeral rise lifts the scapula 1° and tilts the clavicle up to 38°.',
        schematicKind: 'shoulder-rhythm',
      },
    ],
  },
  ribcage: {
    id: 'ribcage',
    simplifiedName: 'Ribcage & Sternum',
    detailedName: 'Thoracic Cage (Manubrium, Sternum & 12 Rib Pairs)',
    regionLabel: 'Thorax · Units 2–3 (y 140–282)',
    shapeCue:
      'A forward-tilted, flattened oval egg spanning from collarbones down near the navel, split anteriorly by an inverted V costal arch.',
    posteriorNote:
      'Posterior rib arches swell smoothly beside the thoracic spine while scapular blades nestle flat over the upper back.',
    palpationCue:
      'Press the center breastbone down to its soft tip at unit 2, then trace the sharp rib arch flaring out toward your sides.',
    calloutAnchorFront: { x: 432, y: 210 },
    calloutAnchorSide: { x: 468, y: 210 },
    calloutAnchorBack: { x: 436, y: 222 },
    labelSide: 'left',
    miniDiagramCaption: 'Thoracic barrel pivots subtly over the lumbar spine above the pelvic bowl.',
    jointConnections: [
      {
        id: 'thoracic-cage-pivot',
        name: 'Thoracolumbar Tilt & Breathing Expand',
        connectedBones: ['Ribcage', 'Thoracic & Lumbar Spine'],
        jointType: 'Cartilaginous + Facet Glide',
        minDeg: -25,
        maxDeg: 35,
        defaultDeg: 0,
        hardStopNote:
          'Spinous processes shingle together in extension, protecting the ribcage egg as one unified block.',
        schematicKind: 'thoracic-flex',
      },
    ],
  },
  spine: {
    id: 'spine',
    simplifiedName: 'Vertebral Column',
    detailedName: 'Vertebral Column (Cervical, Thoracic, Lumbar & Sacrum)',
    regionLabel: 'Axial S-Curve (y 100–392)',
    shapeCue:
      'A rhythmic S-curve ribbon: forward at neck, sweeping posteriorly around the ribcage, bowing forward at the waist (unit 3).',
    posteriorNote:
      'C7 (vertebra prominens) juts cleanly at the base of the neck, leading a crisp midline furrow of spinous processes down to the sacrum.',
    palpationCue:
      'Nod your head and touch the prominent bony knob at the base of your neck (C7)—then trace the furrow down to your tailbone.',
    calloutAnchorFront: { x: 500, y: 312 },
    calloutAnchorSide: { x: 528, y: 295 },
    calloutAnchorBack: { x: 500, y: 270 },
    labelSide: 'left',
    miniDiagramCaption: 'S-curve counterweight stacks ribcage egg over the pelvic bowl.',
    jointConnections: [
      {
        id: 'lumbar-column',
        name: 'Lumbar Counter-Tilt Stack',
        connectedBones: ['Thoracic Spine', 'Lumbar Spine', 'Sacrum'],
        jointType: 'Intervertebral Symphysis',
        minDeg: -25,
        maxDeg: 35,
        defaultDeg: 0,
        hardStopNote:
          'Lumbar facets resist twisting while allowing clean anterior/posterior tilt between ribcage and pelvis.',
        schematicKind: 'thoracic-flex',
      },
    ],
  },
  humerus: {
    id: 'humerus',
    simplifiedName: 'Humerus (Upper Arm)',
    detailedName: 'Humerus (Humeral Head, Shaft & Epicondyles)',
    regionLabel: 'Brachium · Units 2–3 (y 148–300)',
    shapeCue:
      'A slender cylindrical lever capped with a shoulder sphere at y=148 and wide flared epicondyle paddles at the waist (y=300).',
    posteriorNote:
      'Behind the elbow, the humerus carves a deep olecranon fossa socket receiving the ulnar beak when the arm locks straight.',
    palpationCue:
      'Pinch the inner and outer knobs of your elbow right at waist level—that wide flare marks the distal humerus.',
    calloutAnchorFront: { x: 392, y: 224 },
    calloutAnchorSide: { x: 505, y: 224 },
    calloutAnchorBack: { x: 392, y: 224 },
    labelSide: 'left',
    miniDiagramCaption: 'Glenohumeral ball rotates inside a floating scapular socket (2:1 rhythm).',
    jointConnections: [
      {
        id: 'glenohumeral',
        name: 'Glenohumeral Ball-and-Socket',
        connectedBones: ['Scapula Glenoid', 'Humerus'],
        jointType: 'Ball-and-Socket',
        minDeg: 0,
        maxDeg: 180,
        defaultDeg: 28,
        hardStopNote:
          'Acromial impingement lock at 180° when the greater tubercle meets the coracoacromial arch.',
        schematicKind: 'shoulder-rhythm',
      },
      {
        id: 'humeroulnar',
        name: 'Elbow Hinge (Distal Humerus)',
        connectedBones: ['Humerus', 'Ulna', 'Radius'],
        jointType: 'Uniaxial Hinge',
        minDeg: 0,
        maxDeg: 145,
        defaultDeg: 32,
        hardStopNote: 'Olecranon beak locks solidly into the humeral fossa at 0° full extension.',
        schematicKind: 'elbow-hinge',
      },
    ],
  },
  'radius-ulna': {
    id: 'radius-ulna',
    simplifiedName: 'Radius & Ulna',
    detailedName: 'Forearm Pair (Stationary Ulna Anchor & Rolling Radius)',
    regionLabel: 'Antebrachium · Units 3–4 (y 300–402)',
    shapeCue:
      'Two tapered rods with opposite flares: thick Ulna at the elbow, broad Radius at the thumb wrist (exact midpoint y=400).',
    posteriorNote:
      'Posteriorly, the prominent olecranon elbow tip continues as a sharp, unbroken ulnar ridge straight down to the pinky wrist.',
    palpationCue:
      'Feel the sharp bone edge from elbow point to pinky wrist—the Ulna stays fixed while the Radius rolls diagonally over it.',
    calloutAnchorFront: { x: 379, y: 352 },
    calloutAnchorSide: { x: 492, y: 352 },
    calloutAnchorBack: { x: 379, y: 352 },
    labelSide: 'left',
    miniDiagramCaption: 'Ulna acts as a rigid hinge; Radius rolls diagonally over it to turn the palm.',
    jointConnections: [
      {
        id: 'radioulnar-crossover',
        name: 'Radioulnar Pronation Pivot',
        connectedBones: ['Ulna (Fixed)', 'Radius (Rolling)'],
        jointType: 'Dual Pivot Cross-Over',
        minDeg: 0,
        maxDeg: 90,
        defaultDeg: 20,
        hardStopNote:
          'At 90° pronation the Radius crosses diagonally over the Ulna; wrist never spins like a tube.',
        schematicKind: 'forearm-pivot',
      },
      {
        id: 'elbow-flexion',
        name: 'Elbow Hinge',
        connectedBones: ['Humerus', 'Ulna'],
        jointType: 'Hinge',
        minDeg: 0,
        maxDeg: 145,
        defaultDeg: 30,
        hardStopNote: '0° straight-arm bone stop prevents hyperextension.',
        schematicKind: 'elbow-hinge',
      },
    ],
  },
  hands: {
    id: 'hands',
    simplifiedName: 'Carpals & Hand Wedge',
    detailedName: 'Carpals, Metacarpals & Phalanges (Articulated Wedge)',
    regionLabel: 'Manus · Unit 4–5 (y 402–475)',
    shapeCue:
      'Construct as a tapered trapezoidal palm block + rhythmic wedged thumb plane + grouped finger wedge reaching mid-thigh (y=475).',
    posteriorNote:
      'The dorsal metacarpal plane shows crisp extensor tendon ridges radiating from the carpal wrist bridge into four knuckle peaks.',
    palpationCue:
      'Flex your wrist—notice the entire hand pivots cleanly off the broad radial styloid platform on the thumb side.',
    calloutAnchorFront: { x: 368, y: 440 },
    calloutAnchorSide: { x: 470, y: 440 },
    calloutAnchorBack: { x: 368, y: 440 },
    labelSide: 'left',
    miniDiagramCaption: 'Condyloid wrist glides off the distal Radius for flexion & extension.',
    jointConnections: [
      {
        id: 'radiocarpal',
        name: 'Radiocarpal Wrist Hinge',
        connectedBones: ['Distal Radius', 'Carpal Arch'],
        jointType: 'Ellipsoid / Condyloid',
        minDeg: -70,
        maxDeg: 80,
        defaultDeg: 10,
        hardStopNote:
          'Carpals glide tightly against the radial styloid; wrist extends slightly less than it flexes.',
        schematicKind: 'wrist-hinge',
      },
    ],
  },
  pelvis: {
    id: 'pelvis',
    simplifiedName: 'Pelvis (Ilium Bowl)',
    detailedName: 'Pelvic Girdle (Ilium Wings, Sacrum, Pubic Symphysis & Ischium)',
    regionLabel: 'Pelvis · Unit 4 Midpoint (y 338–418)',
    shapeCue:
      'A tilted butterfly bowl anchoring the lumbar spine above and placing the pubic symphysis cleanly at the 4-head body midpoint (y=400).',
    posteriorNote:
      'Posteriorly, the two PSIS dimples flank the triangular sacrum wedge like twin landmarks above the gluteal mass.',
    palpationCue:
      'Tap your two front hip points (ASIS) at belt height, then feel the two small dimples flanking your sacrum behind.',
    calloutAnchorFront: { x: 432, y: 374 },
    calloutAnchorSide: { x: 478, y: 374 },
    calloutAnchorBack: { x: 432, y: 374 },
    labelSide: 'left',
    miniDiagramCaption: 'Pelvic tilt drives the hip socket angle and lumbar S-curve counterweight.',
    jointConnections: [
      {
        id: 'acetabulofemoral',
        name: 'Hip Socket (Acetabulum)',
        connectedBones: ['Pelvis Acetabulum', 'Femoral Head'],
        jointType: 'Deep Ball-and-Socket',
        minDeg: -15,
        maxDeg: 120,
        defaultDeg: 10,
        hardStopNote:
          'Deep bony socket prioritizes stability; anterior iliofemoral ligament halts backward extension.',
        schematicKind: 'hip-ball',
      },
    ],
  },
  femur: {
    id: 'femur',
    simplifiedName: 'Femur (Thigh Bone)',
    detailedName: 'Femur (Femoral Neck Cantilever, Q-Angle Shaft & Condyles)',
    regionLabel: 'Thigh · Units 4–6 (y 396–585)',
    shapeCue:
      'Steps laterally out at the hip greater trochanter, then angles gracefully inward (Q-angle) to wide condyles just above unit 6 (y=585).',
    posteriorNote:
      'Behind the knee, paired medial and lateral femoral condyles frame the popliteal hollow behind the shin.',
    palpationCue:
      'Place a hand on your outer upper thigh while lifting your leg—the hard bony step is the greater trochanter.',
    calloutAnchorFront: { x: 452, y: 492 },
    calloutAnchorSide: { x: 498, y: 492 },
    calloutAnchorBack: { x: 452, y: 492 },
    labelSide: 'left',
    miniDiagramCaption: 'Neck cantilever widens the hip silhouette while angling the shaft inward.',
    jointConnections: [
      {
        id: 'hip-cantilever',
        name: 'Femoral Neck & Hip Pivot',
        connectedBones: ['Pelvis', 'Femur'],
        jointType: 'Ball-and-Socket Cantilever',
        minDeg: -15,
        maxDeg: 120,
        defaultDeg: 12,
        hardStopNote:
          'Femoral neck creates an exterior hip step below the iliac crest before angling inward to the knee.',
        schematicKind: 'hip-ball',
      },
    ],
  },
  patella: {
    id: 'patella',
    simplifiedName: 'Patella (Kneecap)',
    detailedName: 'Patella (Sesamoid Pulley Shield)',
    regionLabel: 'Knee · Above Unit 6 (y 585)',
    shapeCue:
      'A crisp shield riding on the front femoral groove just above unit 6 (y=585), linking quads to the shin via the patellar tendon.',
    posteriorNote:
      'From the back view, the patella is hidden anteriorly—instead you read the twin femoral condyles meeting the tibial plateau.',
    palpationCue:
      'Relax your thigh and wiggle your kneecap gently side to side; tighten your quads to feel it lock upward.',
    calloutAnchorFront: { x: 458, y: 585 },
    calloutAnchorSide: { x: 480, y: 585 },
    calloutAnchorBack: { x: 458, y: 585 },
    labelSide: 'left',
    miniDiagramCaption: 'Floating pulley glides cleanly along the femoral groove across 0°–135°.',
    jointConnections: [
      {
        id: 'patellofemoral-hinge',
        name: 'Knee Hinge & Patellar Track',
        connectedBones: ['Femur Condyles', 'Patella', 'Tibia Plateau'],
        jointType: 'Modified Hinge',
        minDeg: 0,
        maxDeg: 135,
        defaultDeg: 12,
        hardStopNote:
          'Knee locks near 0° extension so the patella sits neatly over the tibial tuberosity.',
        schematicKind: 'knee-hinge',
      },
    ],
  },
  'tibia-fibula': {
    id: 'tibia-fibula',
    simplifiedName: 'Tibia & Fibula',
    detailedName: 'Lower Leg (Weight-Bearing Tibia Shin & Lateral Fibula)',
    regionLabel: 'Crus · Units 6–8 (y 585–765)',
    shapeCue:
      'Thick medial shin column (Tibia) curving softly beside a slender outer Fibula strut down to asymmetric ankles (inner higher).',
    posteriorNote:
      'From behind, the fibular head tucks under the outer knee while the broad tibial shaft widens toward the calcaneus.',
    palpationCue:
      'Run your fingers down your sharp front shinbone, then pinch both ankles—notice the inner knob sits noticeably higher.',
    calloutAnchorFront: { x: 460, y: 678 },
    calloutAnchorSide: { x: 504, y: 678 },
    calloutAnchorBack: { x: 460, y: 678 },
    labelSide: 'left',
    miniDiagramCaption: 'Tibial hinge swings backward only (0°–135°); Fibula stays lateral & non-weight-bearing.',
    jointConnections: [
      {
        id: 'tibiofemoral-hinge',
        name: 'Tibiofemoral Knee Hinge',
        connectedBones: ['Femur', 'Tibia'],
        jointType: 'Hinge',
        minDeg: 0,
        maxDeg: 135,
        defaultDeg: 14,
        hardStopNote:
          'Notice the asymmetric ankle fork: inner medial malleolus sits higher than the outer fibular malleolus.',
        schematicKind: 'knee-hinge',
      },
    ],
  },
  feet: {
    id: 'feet',
    simplifiedName: 'Foot Wedge & Ankle',
    detailedName: 'Tarsals, Metatarsals & Arch Wedge (Talocrural Fork)',
    regionLabel: 'Pes · Unit 8 Floor (y 765–800)',
    shapeCue:
      'A three-quarter sculpted arch wedge locked inside the offset ankle mortise—tall heel block behind, arched bridge sloping to toes.',
    posteriorNote:
      'Posteriorly, the broad calcaneus heel block grounds the lower leg vertically beneath the Achilles tendon insertion.',
    palpationCue:
      'Pinch both ankle knobs at once—feel how the inner tibial knob sits higher than the outer fibular knob.',
    calloutAnchorFront: { x: 452, y: 780 },
    calloutAnchorSide: { x: 482, y: 780 },
    calloutAnchorBack: { x: 460, y: 780 },
    labelSide: 'left',
    miniDiagramCaption: 'Talocrural ankle mortise rocks smoothly between dorsiflexion & plantarflexion.',
    jointConnections: [
      {
        id: 'talocrural',
        name: 'Talocrural Ankle Hinge',
        connectedBones: ['Tibia & Fibula Mortise', 'Talus & Calcaneus'],
        jointType: 'Mortise Hinge',
        minDeg: -20,
        maxDeg: 45,
        defaultDeg: 0,
        hardStopNote:
          'Anterior tibia stops dorsiflexion around 20° while plantarflexion opens cleanly to 45°.',
        schematicKind: 'ankle-hinge',
      },
    ],
  },
};

export const FULL_BODY_BONE_LIST: BoneGroupSpec[] = BONE_GROUP_ORDER.map((id) => BONE_GROUPS[id]);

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

export type LimbGroupKey = 'left-arm' | 'right-arm' | 'left-leg' | 'right-leg';

export interface VitruvianJointMarker {
  id: string;
  boneId: BoneGroupId;
  label: string;
  limbGroup?: LimbGroupKey;
  front: { x: number; y: number };
  side: { x: number; y: number };
  back: { x: number; y: number };
}

export const VITRUVIAN_JOINT_MARKERS: VitruvianJointMarker[] = [
  {
    id: 'jm-neck',
    boneId: 'cranium',
    label: 'Cervical Pivot',
    front: { x: 500, y: 112 },
    side: { x: 506, y: 112 },
    back: { x: 500, y: 112 },
  },
  {
    id: 'jm-shoulder-l',
    boneId: 'clavicle',
    label: 'Glenohumeral / AC Pivot',
    front: { x: 396, y: 148 },
    side: { x: 504, y: 148 },
    back: { x: 396, y: 148 },
  },
  {
    id: 'jm-shoulder-r',
    boneId: 'humerus',
    label: 'Glenohumeral Socket',
    front: { x: 604, y: 148 },
    side: { x: 504, y: 148 },
    back: { x: 604, y: 148 },
  },
  {
    id: 'jm-elbow-l',
    boneId: 'radius-ulna',
    label: 'Elbow Hinge',
    limbGroup: 'left-arm',
    front: { x: 384, y: 300 },
    side: { x: 512, y: 300 },
    back: { x: 384, y: 300 },
  },
  {
    id: 'jm-elbow-r',
    boneId: 'radius-ulna',
    label: 'Elbow Hinge',
    limbGroup: 'right-arm',
    front: { x: 616, y: 300 },
    side: { x: 512, y: 300 },
    back: { x: 616, y: 300 },
  },
  {
    id: 'jm-wrist-l',
    boneId: 'hands',
    label: 'Radiocarpal Wrist',
    limbGroup: 'left-arm',
    front: { x: 374, y: 402 },
    side: { x: 484, y: 402 },
    back: { x: 374, y: 402 },
  },
  {
    id: 'jm-wrist-r',
    boneId: 'hands',
    label: 'Radiocarpal Wrist',
    limbGroup: 'right-arm',
    front: { x: 626, y: 402 },
    side: { x: 484, y: 402 },
    back: { x: 626, y: 402 },
  },
  {
    id: 'jm-hip-l',
    boneId: 'pelvis',
    label: 'Hip Socket',
    front: { x: 446, y: 396 },
    side: { x: 500, y: 396 },
    back: { x: 446, y: 396 },
  },
  {
    id: 'jm-hip-r',
    boneId: 'femur',
    label: 'Hip Socket',
    front: { x: 554, y: 396 },
    side: { x: 500, y: 396 },
    back: { x: 554, y: 396 },
  },
  {
    id: 'jm-knee-l',
    boneId: 'patella',
    label: 'Knee Hinge',
    limbGroup: 'left-leg',
    front: { x: 458, y: 585 },
    side: { x: 498, y: 585 },
    back: { x: 458, y: 585 },
  },
  {
    id: 'jm-knee-r',
    boneId: 'patella',
    label: 'Knee Hinge',
    limbGroup: 'right-leg',
    front: { x: 542, y: 585 },
    side: { x: 498, y: 585 },
    back: { x: 542, y: 585 },
  },
  {
    id: 'jm-ankle-l',
    boneId: 'feet',
    label: 'Ankle Mortise',
    limbGroup: 'left-leg',
    front: { x: 462, y: 765 },
    side: { x: 510, y: 765 },
    back: { x: 462, y: 765 },
  },
  {
    id: 'jm-ankle-r',
    boneId: 'feet',
    label: 'Ankle Mortise',
    limbGroup: 'right-leg',
    front: { x: 538, y: 765 },
    side: { x: 510, y: 765 },
    back: { x: 538, y: 765 },
  },
];

export function getBoneCalloutAnchor(
  bone: BoneGroupSpec,
  angle: SkeletonViewAngle,
): { x: number; y: number } {
  if (angle === 'side') return bone.calloutAnchorSide;
  if (angle === 'back') return bone.calloutAnchorBack;
  return bone.calloutAnchorFront;
}
