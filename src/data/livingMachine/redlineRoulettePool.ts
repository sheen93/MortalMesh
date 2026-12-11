import type {
  RedlineRouletteTrapSpec,
  RouletteRegion,
} from '@/types/codex';

/**
 * 18 ROM-validated Art-Guru anatomy traps staged exclusively on the
 * 52-bone, 6-layer `z-anatomy` Écorché for Daily Redline Roulette.
 * Every `guruRule` is strictly <= 12 words.
 */
export const REDLINE_ROULETTE_POOL: ReadonlyArray<RedlineRouletteTrapSpec> = [
  {
    id: 'trap-01-flat-clavicle',
    number: 1,
    title: 'Flat Collarbone on 160° Raised Arm',
    region: 'upper',
    chapterRef: 'ch-07',
    presetPoseId: 'adlocutio',
    cameraView: { position: [0.95, 1.56, 1.32], target: [0.16, 1.4, 0] },
    primaryLayers: ['muscle_stabilizer', 'muscle_flexor'],
    disableCouplingOnTrap: true,
    trapAngles: {
      clavicle_l: { x: 0, y: 0, z: 0 },
      upperarm_l: { x: 25, y: 0, z: 92 },
    },
    fixAngles: {
      clavicle_l: { x: 28, y: 0, z: -12 },
      upperarm_l: { x: 25, y: 0, z: 92 },
    },
    targetBoneName: 'clavicle_l',
    targetOffset: [0.06, 0.01, 0.01],
    targetLabel: 'Dead Flat Collarbone',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'clavicle-handlebar',
      primitiveBones: ['spine_03', 'clavicle_l', 'upperarm_l'],
      cables: [
        {
          id: 'rr01-delt',
          label: '2:1 Shoulder Crane',
          originBone: 'clavicle_l',
          insertionBone: 'upperarm_l',
          originOffset: [0.08, 0.01, 0],
          insertionOffset: [0.02, -0.09, 0],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: '0° Flat Handlebar',
        labelFix: '+28° 2:1 Lift',
        fromBone: 'spine_03',
        toBone: 'clavicle_l',
        fromOffset: [0, 0.14, 0.06],
        toOffset: [0.1, 0.01, 0],
        mode: 'flat-bar',
      },
    },
    guruRule: 'Raise clavicle 1° for every 2° of arm lift above 30°.',
    drawPrompt: 'Trace the rising S-curve collarbone up toward the raised ear.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-02-spinning-wrist',
    number: 2,
    title: 'Spinning Wrist Lie vs. Radius X-Cross',
    region: 'upper',
    chapterRef: 'ch-08',
    presetPoseId: 'neutral-standing',
    cameraView: { position: [1.05, 1.24, 1.18], target: [0.28, 1.08, 0.08] },
    primaryLayers: ['muscle_flexor', 'muscle_spiral'],
    trapAngles: {
      upperarm_l: { x: 18, y: 0, z: 18 },
      lowerarm_l: { x: 48, y: 0, z: 0 },
      hand_l: { x: 14, y: 0, z: 72 },
    },
    fixAngles: {
      upperarm_l: { x: 18, y: 0, z: 18 },
      lowerarm_l: { x: 48, y: 78, z: 0 },
      hand_l: { x: 0, y: 0, z: 12 },
    },
    targetBoneName: 'lowerarm_l',
    targetOffset: [0, -0.04, 0.02],
    targetLabel: 'Rubber-Twisted Wrist',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'forearm-x-cross',
      primitiveBones: ['upperarm_l', 'lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'rr02-radius',
          label: 'Radius X-Cross',
          originBone: 'upperarm_l',
          insertionBone: 'hand_l',
          originOffset: [0.03, -0.1, 0],
          insertionOffset: [0.02, 0.01, 0.02],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Spinning Wrist Lie',
        labelFix: 'Radius X-Over Ulna',
        fromBone: 'lowerarm_l',
        toBone: 'hand_l',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Pronation crosses the radius bone from the elbow, never the wrist.',
    drawPrompt: 'Draw the diagonal X-crossover from lateral elbow to thumb wrist.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-03-parallel-forearm',
    number: 3,
    title: 'Parallel Tube Forearm',
    region: 'upper',
    chapterRef: 'ch-08',
    presetPoseId: 'heroic-power-stance',
    cameraView: { position: [1.08, 1.25, 1.15], target: [0.3, 1.06, 0.08] },
    primaryLayers: ['muscle_flexor', 'muscle_extensor'],
    trapAngles: {
      upperarm_l: { x: 12, y: 0, z: 24 },
      lowerarm_l: { x: 16, y: 0, z: 0 },
      hand_l: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      upperarm_l: { x: 22, y: 14, z: 26 },
      lowerarm_l: { x: 84, y: 54, z: 0 },
      hand_l: { x: -8, y: 0, z: -14 },
    },
    targetBoneName: 'lowerarm_l',
    targetOffset: [0.03, 0.04, 0.02],
    targetLabel: 'Stiff Tube Forearm',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'forearm-x-cross',
      primitiveBones: ['upperarm_l', 'lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'rr03-brachio',
          label: 'Brachioradialis Taper',
          originBone: 'upperarm_l',
          insertionBone: 'hand_l',
          originOffset: [0.03, -0.09, 0.02],
          insertionOffset: [0.02, 0.02, 0.02],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Equal Pipe Edges',
        labelFix: 'High Outer Belly Taper',
        fromBone: 'upperarm_l',
        toBone: 'lowerarm_l',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Brachioradialis flares wide above the elbow and tapers into thin tendons.',
    drawPrompt: 'Sketch the asymmetric high outer forearm ridge tapering to flat wrist.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-04-deltoid-tuck',
    number: 4,
    title: 'Missing Deltoid-Pectoral Tuck',
    region: 'upper',
    chapterRef: 'ch-07',
    presetPoseId: 'creation-of-adam',
    cameraView: { position: [1.05, 1.48, 1.25], target: [0.2, 1.32, 0.05] },
    primaryLayers: ['muscle_stabilizer', 'muscle_flexor'],
    trapAngles: {
      clavicle_l: { x: -4, y: 0, z: 4 },
      upperarm_l: { x: -12, y: -15, z: 32 },
      lowerarm_l: { x: 20, y: 0, z: 0 },
    },
    fixAngles: {
      clavicle_l: { x: 22, y: 0, z: -8 },
      upperarm_l: { x: 28, y: 24, z: 76 },
      lowerarm_l: { x: 28, y: 36, z: 0 },
    },
    targetBoneName: 'upperarm_l',
    targetOffset: [0.02, 0.04, 0.03],
    targetLabel: 'Disconnected Deltoid',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'scapula-wedge',
      primitiveBones: ['clavicle_l', 'upperarm_l', 'lowerarm_l'],
      cables: [
        {
          id: 'rr04-pec',
          label: 'Pec-Deltoid Tuck',
          originBone: 'spine_03',
          insertionBone: 'upperarm_l',
          originOffset: [0.02, 0.04, 0.08],
          insertionOffset: [0.02, -0.08, 0.02],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Bubble Ball Joint',
        labelFix: 'Deltoid Wedge Overlaps Pec',
        fromBone: 'clavicle_l',
        toBone: 'upperarm_l',
        mode: 'broken-axis',
      },
    },
    guruRule: 'Pectoralis twists under the deltoid teardrop like a tucked wedge.',
    drawPrompt: 'Mark the triangular deltoid cap tucking cleanly under biceps and triceps.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-05-soldier-torso',
    number: 5,
    title: 'Stiff Soldier Torso in Contrapposto',
    region: 'axial',
    chapterRef: 'ch-01',
    presetPoseId: 'contrapposto',
    cameraView: { position: [0.95, 1.24, 1.85], target: [0, 1.05, 0] },
    primaryLayers: ['muscle_stabilizer', 'muscle_flexor'],
    trapAngles: {
      pelvis: { x: 0, y: 0, z: 0 },
      spine_01: { x: 0, y: 0, z: 0 },
      spine_02: { x: 0, y: 0, z: 0 },
      spine_03: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      pelvis: { x: 0, y: 14, z: -10 },
      spine_01: { x: 4, y: -6, z: 5 },
      spine_02: { x: 8, y: -8, z: 6 },
      spine_03: { x: 4, y: -6, z: 5 },
    },
    targetBoneName: 'spine_02',
    targetOffset: [0, 0, 0.08],
    targetLabel: 'Ramrod Stiff Spine',
    hitRadiusPx: 58,
    shorthand: {
      primitiveKind: 'robo-bean',
      primitiveBones: ['spine_03', 'spine_02', 'pelvis'],
      cables: [
        {
          id: 'rr05-oblique',
          label: 'Waist Pinch Arc',
          originBone: 'spine_03',
          insertionBone: 'pelvis',
          originOffset: [-0.11, -0.02, 0.04],
          insertionOffset: [-0.1, 0.04, 0.04],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Parallel Twin Bricks',
        labelFix: 'Opposing Rib-Pelvis Pinch',
        fromBone: 'clavicle_l',
        toBone: 'pelvis',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Drop pelvis toward free leg so ribs counter-tilt and pinch waist.',
    drawPrompt: 'Draw converging shoulder and hip wedges pinching one waist side.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-06-vertical-femur',
    number: 6,
    title: 'Straight Vertical Femur Lie',
    region: 'lower',
    chapterRef: 'ch-10',
    presetPoseId: 'contrapposto',
    cameraView: { position: [0.85, 0.85, 1.75], target: [0.02, 0.72, 0] },
    primaryLayers: ['muscle_stabilizer', 'muscle_extensor'],
    trapAngles: {
      pelvis: { x: 0, y: 0, z: 0 },
      thigh_l: { x: 0, y: 0, z: -10 },
      thigh_r: { x: 0, y: 0, z: 10 },
    },
    fixAngles: {
      pelvis: { x: 0, y: 12, z: -9 },
      thigh_l: { x: -6, y: 4, z: 8 },
      thigh_r: { x: 10, y: -6, z: 3 },
    },
    targetBoneName: 'thigh_l',
    targetOffset: [0.03, 0.02, 0.04],
    targetLabel: 'Vertical Tube Thigh',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'pelvis-tilt-wedge',
      primitiveBones: ['pelvis', 'thigh_l', 'calf_l'],
      cables: [
        {
          id: 'rr06-sart',
          label: 'Sartorius Q-Sweep',
          originBone: 'pelvis',
          insertionBone: 'calf_l',
          originOffset: [0.1, 0.04, 0.07],
          insertionOffset: [-0.03, 0.12, 0.02],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Parallel Vertical Pipes',
        labelFix: 'Inward Femur Q-Angle',
        fromBone: 'thigh_l',
        toBone: 'calf_l',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Femur slants inward from wide trochanters toward close knee condyles.',
    drawPrompt: 'Sweep the inward thigh diagonal and high lateral IT-band contour.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-07-level-ankles',
    number: 7,
    title: 'Level Ankles Lie',
    region: 'lower',
    chapterRef: 'ch-12',
    presetPoseId: 'attention-stance',
    cameraView: { position: [0.85, 0.34, 1.15], target: [0.08, 0.16, 0.05] },
    primaryLayers: ['muscle_tendon', 'muscle_extensor'],
    trapAngles: {
      calf_l: { x: 2, y: 0, z: 0 },
      foot_l: { x: 0, y: 0, z: 0 },
      ball_l: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      calf_l: { x: 34, y: 0, z: 0 },
      foot_l: { x: 28, y: 8, z: -6 },
      ball_l: { x: -24, y: 0, z: 0 },
    },
    targetBoneName: 'foot_l',
    targetOffset: [0.02, 0.04, 0.01],
    targetLabel: 'Dead Level Malleoli',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'ankle-slant-bar',
      primitiveBones: ['calf_l', 'foot_l', 'ball_l'],
      cables: [
        {
          id: 'rr07-achilles',
          label: 'Achilles Slant Line',
          originBone: 'thigh_l',
          insertionBone: 'foot_l',
          originOffset: [0, -0.34, -0.05],
          insertionOffset: [0, 0.02, -0.08],
          colorHex: '#8AA3A2',
        },
      ],
      redline: {
        labelLie: 'Level Horizon Ankles',
        labelFix: 'High Inner / Low Outer',
        fromBone: 'foot_l',
        toBone: 'ball_l',
        mode: 'flat-bar',
      },
    },
    guruRule: 'Inner medial ankle always sits higher than the outer fibula knob.',
    drawPrompt: 'Strike the upward-inward ankle diagonal before wedging the foot.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-08-flat-knee',
    number: 8,
    title: 'Hyper-Flat 0° Knee Pipe',
    region: 'lower',
    chapterRef: 'ch-11',
    presetPoseId: 'action-lunge',
    cameraView: { position: [1.14, 0.74, 1.38], target: [0.08, 0.56, 0.08] },
    primaryLayers: ['muscle_extensor', 'muscle_tendon'],
    trapAngles: {
      thigh_l: { x: -4, y: 0, z: 0 },
      calf_l: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      thigh_l: { x: -42, y: 0, z: 0 },
      calf_l: { x: 94, y: 0, z: 0 },
    },
    targetBoneName: 'calf_l',
    targetOffset: [0, 0.14, 0.06],
    targetLabel: 'Stiff Door-Hinge Knee',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'quad-wedge',
      primitiveBones: ['thigh_l', 'calf_l'],
      cables: [
        {
          id: 'rr08-quad',
          label: 'Quad -> Patella Triad',
          originBone: 'pelvis',
          insertionBone: 'calf_l',
          originOffset: [0.08, 0, 0.08],
          insertionOffset: [0, 0.14, 0.06],
          colorHex: '#3E638C',
        },
      ],
      redline: {
        labelLie: 'Flat 0° Cylinder Knee',
        labelFix: 'Patella + Hoffa Triad',
        fromBone: 'thigh_l',
        toBone: 'calf_l',
        mode: 'stiff-stack',
      },
    },
    guruRule: 'Pair quad tendon, floating patella, and soft Hoffa pad across knee.',
    drawPrompt: 'Step low inner VMO above patella shield and soft Hoffa triangle.',
    drawColorHex: '#E5A93C',
  },
  {
    id: 'trap-09-floating-jaw',
    number: 9,
    title: 'Floating Jaw / Missing SCM Pit',
    region: 'axial',
    chapterRef: 'ch-06',
    presetPoseId: 'over-the-shoulder-turn',
    cameraView: { position: [0.85, 1.6, 0.92], target: [0, 1.52, 0] },
    primaryLayers: ['muscle_spiral', 'muscle_stabilizer'],
    trapAngles: {
      neck_01: { x: 0, y: 0, z: 0 },
      Head: { x: -8, y: 0, z: 0 },
    },
    fixAngles: {
      neck_01: { x: 20, y: -18, z: 6 },
      Head: { x: -12, y: 24, z: -6 },
    },
    targetBoneName: 'Head',
    targetOffset: [0.04, -0.05, 0.02],
    targetLabel: 'Floating Puppet Neck',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'neck-v-sling',
      primitiveBones: ['Head', 'neck_01', 'spine_03'],
      cables: [
        {
          id: 'rr09-scm',
          label: 'Active SCM V-Cord',
          originBone: 'Head',
          insertionBone: 'spine_03',
          originOffset: [0.06, -0.02, -0.02],
          insertionOffset: [0, 0.14, 0.06],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Stovepipe Cylinder Neck',
        labelFix: 'SCM Anchors to Sternal Pit',
        fromBone: 'Head',
        toBone: 'spine_03',
        fromOffset: [0.06, -0.02, -0.02],
        toOffset: [0, 0.14, 0.06],
        mode: 'broken-axis',
      },
    },
    guruRule: 'Head turn fires the opposite SCM cord straight into sternal notch.',
    drawPrompt: 'Anchor mastoid-to-pit SCM ribbon cradling the turning cylinder neck.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-10-lumbar-twist',
    number: 10,
    title: 'Broken Lumbar Over-Twist',
    region: 'axial',
    chapterRef: 'ch-04',
    presetPoseId: 'discobolus',
    cameraView: { position: [1.32, 1.24, 1.55], target: [0, 1.08, 0] },
    primaryLayers: ['muscle_spiral', 'muscle_stabilizer'],
    trapAngles: {
      spine_01: { x: 4, y: 28, z: -6 },
      spine_02: { x: 2, y: 0, z: 0 },
      spine_03: { x: 2, y: 0, z: 0 },
    },
    fixAngles: {
      spine_01: { x: 6, y: 6, z: -2 },
      spine_02: { x: 8, y: 20, z: -4 },
      spine_03: { x: 10, y: 24, z: -6 },
    },
    targetBoneName: 'spine_01',
    targetOffset: [0, 0.04, 0.08],
    targetLabel: 'Twisted Lumbar Lie',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'spine-s-curve',
      primitiveBones: ['spine_03', 'spine_02', 'spine_01', 'pelvis'],
      cables: [
        {
          id: 'rr10-thorax',
          label: 'Thoracic Torsion Coil',
          originBone: 'clavicle_l',
          insertionBone: 'pelvis',
          originOffset: [0.06, 0, -0.02],
          insertionOffset: [-0.08, 0.04, 0.06],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Twisted Lower Lumbar',
        labelFix: 'Rotate Thorax T1-T12',
        fromBone: 'spine_03',
        toBone: 'spine_01',
        mode: 'broken-axis',
      },
    },
    guruRule: 'Thoracic ribcage owns torso twist; lumbar spine stays locked below.',
    drawPrompt: 'Wrap spiraling oblique tension lines from stable pelvis up twisted ribcage.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-11-symmetrical-calves',
    number: 11,
    title: 'Symmetrical Calf Twins',
    region: 'lower',
    chapterRef: 'ch-12',
    presetPoseId: 'crane-kick-balance',
    cameraView: { position: [-0.85, 0.45, -1.25], target: [0.05, 0.34, 0] },
    primaryLayers: ['muscle_extensor', 'muscle_tendon'],
    trapAngles: {
      thigh_r: { x: 0, y: 0, z: 0 },
      calf_r: { x: 4, y: 0, z: 0 },
      foot_r: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      thigh_r: { x: 10, y: 0, z: 0 },
      calf_r: { x: 16, y: 0, z: 0 },
      foot_r: { x: 46, y: 0, z: -8 },
    },
    targetBoneName: 'calf_r',
    targetOffset: [0, 0.04, -0.05],
    targetLabel: 'Twin Symmetric Calf',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'ankle-slant-bar',
      primitiveBones: ['thigh_r', 'calf_r', 'foot_r'],
      cables: [
        {
          id: 'rr11-gastroc',
          label: 'Stepped Gastrocnemius',
          originBone: 'thigh_r',
          insertionBone: 'foot_r',
          originOffset: [0, -0.32, -0.05],
          insertionOffset: [0, 0.02, -0.08],
          colorHex: '#3E638C',
        },
      ],
      redline: {
        labelLie: 'Level Heart Calves',
        labelFix: 'High Outer / Low Inner',
        fromBone: 'calf_r',
        toBone: 'foot_r',
        mode: 'stiff-stack',
      },
    },
    guruRule: 'Outer calf head rides high; inner head drops lower before Achilles.',
    drawPrompt: 'Offset outer high vs inner low calf curves down to narrow Achilles.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-12-cardboard-palm',
    number: 12,
    title: 'Flat Cardboard Palm',
    region: 'upper',
    chapterRef: 'ch-09',
    presetPoseId: 'adlocutio',
    cameraView: { position: [0.82, 1.24, 0.92], target: [0.34, 1.12, 0.22] },
    primaryLayers: ['muscle_tendon', 'muscle_flexor'],
    trapAngles: {
      hand_l: { x: 0, y: 0, z: 0 },
      thumb_01_l: { x: 0, y: 0, z: 0 },
      index_01_l: { x: 0, y: 0, z: 0 },
      middle_01_l: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      hand_l: { x: -12, y: 0, z: -22 },
      thumb_01_l: { x: 35, y: 24, z: -24 },
      index_01_l: { x: 18, y: 0, z: 6 },
      middle_01_l: { x: 32, y: 0, z: 0 },
    },
    targetBoneName: 'hand_l',
    targetOffset: [0, -0.02, 0.02],
    targetLabel: 'Flat Ironing-Board Palm',
    hitRadiusPx: 54,
    shorthand: {
      primitiveKind: 'hand-wedge',
      primitiveBones: ['lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'rr12-arch',
          label: 'Carpus Bridge Arch',
          originBone: 'lowerarm_l',
          insertionBone: 'hand_l',
          originOffset: [0, 0, 0.02],
          insertionOffset: [0, -0.05, 0.02],
          colorHex: '#8AA3A2',
        },
      ],
      redline: {
        labelLie: 'Flat 2D Mitt',
        labelFix: 'Cupped Arch + 45° Thumb',
        fromBone: 'lowerarm_l',
        toBone: 'hand_l',
        mode: 'flat-bar',
      },
    },
    guruRule: 'Cup the carpal wedge and angle the thumb cone 45° forward.',
    drawPrompt: 'Box the arched knuckle bridge and oppose the teardrop thumb pad.',
    drawColorHex: '#E5A93C',
  },
  {
    id: 'trap-13-winged-scapula',
    number: 13,
    title: 'Winged Disconnected Scapula Reach',
    region: 'upper',
    chapterRef: 'ch-07',
    presetPoseId: 'laocoon-twist',
    cameraView: { position: [-1.1, 1.48, -1.45], target: [-0.12, 1.32, 0] },
    primaryLayers: ['muscle_stabilizer', 'muscle_spiral'],
    disableCouplingOnTrap: true,
    trapAngles: {
      clavicle_r: { x: -12, y: 0, z: 0 },
      upperarm_r: { x: 45, y: -15, z: -48 },
    },
    fixAngles: {
      clavicle_r: { x: 16, y: 0, z: -16 },
      upperarm_r: { x: 56, y: -24, z: -64 },
    },
    targetBoneName: 'clavicle_r',
    targetOffset: [-0.07, -0.03, -0.06],
    targetLabel: 'Locked Back Scapula',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'scapula-wedge',
      primitiveBones: ['spine_03', 'clavicle_r', 'upperarm_r'],
      cables: [
        {
          id: 'rr13-serratus',
          label: 'Protraction Rib Glide',
          originBone: 'spine_03',
          insertionBone: 'clavicle_r',
          originOffset: [-0.06, 0.04, 0.02],
          insertionOffset: [-0.09, -0.01, -0.02],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: 'Pinched Floating Wing',
        labelFix: 'Scapula Hugs Rib Egg',
        fromBone: 'spine_03',
        toBone: 'clavicle_r',
        mode: 'broken-axis',
      },
    },
    guruRule: 'Scapula glides around the rib egg forward to extend any reach.',
    drawPrompt: 'Trace the sliding scapula triangle hugging the back rib cage curve.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-14-hip-crease',
    number: 14,
    title: 'Pinched Hip Flexion Crease',
    region: 'lower',
    chapterRef: 'ch-10',
    presetPoseId: 'crane-kick-balance',
    cameraView: { position: [1.05, 1.04, 1.48], target: [0.1, 0.92, 0.12] },
    primaryLayers: ['muscle_spiral', 'muscle_flexor'],
    trapAngles: {
      pelvis: { x: 0, y: 0, z: 0 },
      thigh_l: { x: -18, y: 0, z: 0 },
      calf_l: { x: 24, y: 0, z: 0 },
    },
    fixAngles: {
      pelvis: { x: -10, y: 8, z: 6 },
      thigh_l: { x: -95, y: 12, z: -8 },
      calf_l: { x: 108, y: 0, z: 0 },
    },
    targetBoneName: 'thigh_l',
    targetOffset: [0.02, 0.08, 0.07],
    targetLabel: 'Flat Stiff Hip Hinge',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'pelvis-tilt-wedge',
      primitiveBones: ['pelvis', 'thigh_l', 'calf_l'],
      cables: [
        {
          id: 'rr14-sartorius',
          label: 'Sartorius + TFL Fold',
          originBone: 'pelvis',
          insertionBone: 'calf_l',
          originOffset: [0.1, 0.04, 0.07],
          insertionOffset: [-0.03, 0.12, 0.02],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Single Straight Crease',
        labelFix: 'Sartorius S-Hook Wedge',
        fromBone: 'pelvis',
        toBone: 'thigh_l',
        mode: 'broken-axis',
      },
    },
    guruRule: 'Raising thigh 95° carves a deep V between TFL and Sartorius.',
    drawPrompt: 'Draw the diagonal sartorius pocket slicing across the lifted hip.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-15-tube-upperarm',
    number: 15,
    title: 'Tube Upper Arm (90° Chain-Link Offset)',
    region: 'upper',
    chapterRef: 'ch-08',
    presetPoseId: 'atlas-bearing-sky',
    cameraView: { position: [1.05, 1.44, 1.18], target: [0.22, 1.32, 0.05] },
    primaryLayers: ['muscle_stabilizer', 'muscle_flexor', 'muscle_extensor'],
    trapAngles: {
      upperarm_l: { x: 0, y: 0, z: 45 },
      lowerarm_l: { x: 20, y: 0, z: 0 },
    },
    fixAngles: {
      upperarm_l: { x: 24, y: -32, z: 78 },
      lowerarm_l: { x: 98, y: 24, z: 0 },
    },
    targetBoneName: 'upperarm_l',
    targetOffset: [0, -0.06, 0.02],
    targetLabel: 'Cylinder Tube Upper Arm',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 't-junction-arc',
      primitiveBones: ['clavicle_l', 'upperarm_l', 'lowerarm_l'],
      cables: [
        {
          id: 'rr15-chain',
          label: '90° Chain-Link Tuck',
          originBone: 'clavicle_l',
          insertionBone: 'lowerarm_l',
          originOffset: [0.09, 0.01, 0],
          insertionOffset: [0, 0.04, 0],
          colorHex: '#E5A93C',
        },
      ],
      redline: {
        labelLie: 'Same-Plane Arm Pipes',
        labelFix: '90° Chain-Link Wedge',
        fromBone: 'upperarm_l',
        toBone: 'lowerarm_l',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Deltoid wedges halfway down the arm at 90° to biceps planes.',
    drawPrompt: 'Interlock deltoid cap perpendicularly between front biceps and side forearm.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-16-offplumb-lunge',
    number: 16,
    title: 'Tipping Off-Plumb Action Lunge',
    region: 'lower',
    chapterRef: 'ch-13',
    presetPoseId: 'action-lunge',
    cameraView: { position: [1.55, 1.16, 2.05], target: [0.04, 0.94, 0.05] },
    primaryLayers: ['muscle_spiral', 'muscle_stabilizer'],
    trapAngles: {
      pelvis: { x: -16, y: 0, z: 0 },
      spine_02: { x: -14, y: 0, z: 0 },
      Head: { x: -10, y: 0, z: 0 },
    },
    fixAngles: {
      pelvis: { x: 12, y: 18, z: -6 },
      spine_02: { x: 18, y: -16, z: 5 },
      Head: { x: -8, y: 10, z: 0 },
    },
    targetBoneName: 'pelvis',
    targetOffset: [0, 0.04, 0.04],
    targetLabel: 'Leaning Back Off-Plumb',
    hitRadiusPx: 58,
    shorthand: {
      primitiveKind: 'robo-bean',
      primitiveBones: ['Head', 'spine_03', 'pelvis', 'foot_l'],
      cables: [
        {
          id: 'rr16-plumb',
          label: 'Gravity Plumb Drive',
          originBone: 'Head',
          insertionBone: 'foot_l',
          originOffset: [0, -0.04, 0],
          insertionOffset: [0, 0.02, 0],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Tipping Behind Heel',
        labelFix: 'Sternum Over Planted Foot',
        fromBone: 'spine_03',
        toBone: 'foot_l',
        mode: 'broken-axis',
      },
    },
    guruRule: 'Drop sternum and chin plumb directly above the weight-bearing planted foot.',
    drawPrompt: 'Strike the plumb line from sternal notch down through lead foot.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-17-foreshortened-punch',
    number: 17,
    title: 'Foreshortened Punch Without Overlaps',
    region: 'upper',
    chapterRef: 'ch-14',
    presetPoseId: 'rising-uppercut',
    cameraView: { position: [-0.92, 1.36, 1.52], target: [-0.14, 1.24, 0.14] },
    primaryLayers: ['muscle_flexor', 'muscle_stabilizer'],
    trapAngles: {
      upperarm_r: { x: 0, y: 0, z: -22 },
      lowerarm_r: { x: 16, y: 0, z: 0 },
      hand_r: { x: 0, y: 0, z: 0 },
    },
    fixAngles: {
      upperarm_r: { x: 52, y: -18, z: -76 },
      lowerarm_r: { x: 34, y: -38, z: 0 },
      hand_r: { x: -6, y: 0, z: -12 },
    },
    targetBoneName: 'lowerarm_r',
    targetOffset: [0, 0, 0.03],
    targetLabel: 'Shrunk Timid Punch',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'coin-stack-rings',
      primitiveBones: ['upperarm_r', 'lowerarm_r', 'hand_r'],
      cables: [
        {
          id: 'rr17-cuffs',
          label: '1.5x Cuff Overlap',
          originBone: 'clavicle_r',
          insertionBone: 'hand_r',
          colorHex: '#E5A93C',
        },
      ],
      redline: {
        labelLie: 'Flat Sideways Sticker',
        labelFix: 'Coin-Stack T-Overlaps',
        fromBone: 'upperarm_r',
        toBone: 'hand_r',
        mode: 'parallel-lie',
      },
    },
    guruRule: 'Push giant near cuffs forward; overlap receding shaft via clean T-junctions.',
    drawPrompt: 'Stack 3 widening ellipse cuffs with crisp foreground T-junction overlaps.',
    drawColorHex: '#D9433A',
  },
  {
    id: 'trap-18-collapsed-trap',
    number: 18,
    title: 'Collapsed Neck-Trap Shelf',
    region: 'axial',
    chapterRef: 'ch-05',
    presetPoseId: 'vitruvian-man',
    cameraView: { position: [0.55, 1.66, -1.28], target: [0, 1.44, 0] },
    primaryLayers: ['muscle_stabilizer', 'muscle_spiral'],
    trapAngles: {
      neck_01: { x: -16, y: 0, z: 0 },
      Head: { x: 12, y: 0, z: 0 },
      clavicle_l: { x: -12, y: 0, z: 6 },
      clavicle_r: { x: -12, y: 0, z: -6 },
    },
    fixAngles: {
      neck_01: { x: 18, y: 12, z: -4 },
      Head: { x: -10, y: 10, z: 4 },
      clavicle_l: { x: 14, y: 0, z: -8 },
      clavicle_r: { x: 10, y: 0, z: 8 },
    },
    targetBoneName: 'neck_01',
    targetOffset: [0, 0.02, -0.05],
    targetLabel: 'Collapsed Coat-Hanger Shelf',
    hitRadiusPx: 56,
    shorthand: {
      primitiveKind: 'scapula-wedge',
      primitiveBones: ['Head', 'neck_01', 'clavicle_l'],
      cables: [
        {
          id: 'rr18-trap',
          label: 'Trapezius Diamond Slope',
          originBone: 'Head',
          insertionBone: 'clavicle_l',
          originOffset: [0, -0.02, -0.07],
          insertionOffset: [0.09, 0.02, -0.01],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: 'Right-Angle L-Shaped Trap',
        labelFix: 'Sloping C7-to-Acromion Hood',
        fromBone: 'neck_01',
        toBone: 'clavicle_l',
        fromOffset: [0, 0.02, -0.05],
        toOffset: [0.09, 0.02, 0],
        mode: 'flat-bar',
      },
    },
    guruRule: 'C7 spine sits higher in back so traps slope toward clavicles.',
    drawPrompt: 'Slope the diamond trapezius hood forward from high C7 to clavicle.',
    drawColorHex: '#E5A93C',
  },
];

export function hashDateSeed(dateIso: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateIso.length; i += 1) {
    h ^= dateIso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getTrapsByRegion(region: RouletteRegion): RedlineRouletteTrapSpec[] {
  return REDLINE_ROULETTE_POOL.filter((t) => t.region === region);
}

/**
 * Deterministically picks 3 distinct traps from local `YYYY-MM-DD`:
 * Round 1 Upper Limb, Round 2 Axial/Core, Round 3 Lower Limb/Balance.
 */
export function getDailyRouletteTraps(dateIso: string): RedlineRouletteTrapSpec[] {
  const rng = mulberry32(hashDateSeed(dateIso));
  const regions: readonly RouletteRegion[] = ['upper', 'axial', 'lower'];
  const picked: RedlineRouletteTrapSpec[] = [];
  const usedIds = new Set<string>();

  for (const region of regions) {
    const candidates = getTrapsByRegion(region).filter((t) => !usedIds.has(t.id));
    const idx = Math.floor(rng() * candidates.length);
    const chosen = candidates[idx] ?? REDLINE_ROULETTE_POOL[picked.length];
    picked.push(chosen);
    usedIds.add(chosen.id);
  }
  return picked;
}

/**
 * Selects 3 fresh non-repeating traps for Endless Blitz, prioritizing missed
 * and unmastered traps and avoiding the immediately prior run when possible.
 */
export function getBlitzRouletteTraps(
  masteredIds: readonly string[] = [],
  missedIds: readonly string[] = [],
  excludeIds: readonly string[] = []
): RedlineRouletteTrapSpec[] {
  const mastered = new Set(masteredIds);
  const missed = new Set(missedIds);
  const exclude = new Set(excludeIds);

  const regions: readonly RouletteRegion[] = ['upper', 'axial', 'lower'];
  const chosen: RedlineRouletteTrapSpec[] = [];
  const usedIds = new Set<string>();

  const pickWeighted = (list: RedlineRouletteTrapSpec[]): RedlineRouletteTrapSpec => {
    const scored = list.map((trap) => {
      let weight = 3;
      if (missed.has(trap.id)) weight += 5;
      if (!mastered.has(trap.id)) weight += 3;
      if (exclude.has(trap.id)) weight = Math.max(0.4, weight * 0.2);
      return { trap, weight };
    });
    const total = scored.reduce((sum, item) => sum + item.weight, 0);
    let cursor = Math.random() * total;
    for (const item of scored) {
      cursor -= item.weight;
      if (cursor <= 0) return item.trap;
    }
    return list[0];
  };

  for (const region of regions) {
    const pool = getTrapsByRegion(region).filter((t) => !usedIds.has(t.id));
    const freshPool = pool.filter((t) => !exclude.has(t.id));
    const activePool = freshPool.length > 0 ? freshPool : pool;
    const trap = pickWeighted(activePool);
    chosen.push(trap);
    usedIds.add(trap.id);
  }

  return chosen;
}
