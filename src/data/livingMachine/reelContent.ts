import type { CodexChapterId, CodexReelSpec } from '@/types/codex';

export const CODEX_REELS: Record<CodexChapterId, CodexReelSpec> = {
  'ch-01': {
    chapterId: 'ch-01',
    hookPrompt:
      'Peel tissue inward: drop sharp [[edge-hierarchy]] over bone, firm arcs on muscle.',
    hookFocusBone: 'spine_02',
    cablePrompt:
      'Rock [[contrapposto]] tilt until rib and pelvis wedges oppose smoothly.',
    cableTargetBone: 'pelvis',
    cableTargetDelta: 6,
    redline: {
      cluePrompt: 'Tap the flat hips causing this weightless wire silhouette.',
      snapRule: 'Tilt [[pelvis]] onto one heel to pinch one waist side.',
      targetBoneName: 'pelvis',
      targetLabel: 'Level Hips',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        spine_02: { x: 4, y: 0, z: 0 },
        Head: { x: -2, y: 0, z: 0 },
      },
      fixAngles: {
        pelvis: { x: 0, y: 14, z: -8 },
        spine_02: { x: 10, y: -10, z: 6 },
        Head: { x: 4, y: 6, z: -4 },
      },
    },
    sniper: {
      prompt: 'Tap the top [[sternum]] pit to anchor your center plumb.',
      targetName: 'Sternal Notch / Manubrium',
      boneName: 'spine_03',
      boneOffset: [0, 0.14, 0.08],
      landmarkPinNumber: 5,
      cameraView: { position: [0.65, 1.38, 1.45], target: [0, 1.25, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_flexor',
      hitCaption: 'Sternum notch anchors the midline edge gradient.',
    },
    draw: {
      prompt: 'Draw the rib egg tilt, pelvis wedge, and sharp collarbone edge.',
      pencilHex: '#E5A93C',
      strokesGoal: 3,
      tip: 'Pinch one side; stretch the opposite oblique.',
    },
    shorthand: {
      primitiveKind: 'robo-bean',
      primitiveBones: ['spine_03', 'spine_02', 'pelvis'],
      cables: [
        {
          id: 'ch01-oblique',
          label: 'Oblique Pinch',
          originBone: 'spine_02',
          insertionBone: 'pelvis',
          originOffset: [-0.11, 0, 0.04],
          insertionOffset: [-0.1, 0.05, 0.04],
          colorHex: '#C76743',
        },
        {
          id: 'ch01-plumb',
          label: 'Plumb Axis',
          originBone: 'spine_03',
          insertionBone: 'foot_l',
          originOffset: [0, 0.14, 0.06],
          colorHex: '#F2EAD8',
        },
      ],
      redline: {
        labelLie: 'Level Twin Bars',
        labelFix: 'Counter-Tilted Bean',
        fromBone: 'clavicle_l',
        toBone: 'pelvis',
        mode: 'parallel-lie',
      },
    },
  },

  'ch-02': {
    chapterId: 'ch-02',
    hookPrompt:
      'Peel to bone: check how 4 body rulers lock proportions across turns.',
    hookFocusBone: 'spine_02',
    cablePrompt:
      'Coil axial twist until upper ribs angle cleanly past the pelvis.',
    cableTargetBone: 'spine_02',
    cableTargetDelta: 12,
    redline: {
      cluePrompt: 'Tap the stiff elbow bending sideways out of hinge law.',
      snapRule: 'Hinges lock side wobble; swing [[t-junction]] planes cleanly.',
      targetBoneName: 'lowerarm_r',
      targetLabel: 'Sideways Elbow',
      trapAngles: {
        lowerarm_r: { x: 12, y: 0, z: 0 },
        hand_r: { x: 0, y: 0, z: 5 },
      },
      fixAngles: {
        lowerarm_r: { x: 95, y: 70, z: 0 },
        hand_r: { x: -10, y: 0, z: -18 },
      },
    },
    sniper: {
      prompt: 'Tap the right elbow [[olecranon]] hinge point.',
      targetName: 'Right Olecranon Hinge',
      boneName: 'lowerarm_r',
      boneOffset: [0, 0, -0.04],
      landmarkPinNumber: 22,
      cameraView: { position: [-1.1, 1.25, 1.35], target: [-0.25, 1.1, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_extensor',
      hitCaption: 'Olecranon forms a pure uniaxial hinge triangle.',
    },
    draw: {
      prompt: 'Trace cranial face unit, forearm-foot ruler, and cylindrical cross-contours.',
      pencilHex: '#3E638C',
      strokesGoal: 3,
      tip: 'Curve cross-contours wider toward the lens.',
    },
    shorthand: {
      primitiveKind: 't-junction-arc',
      primitiveBones: ['upperarm_r', 'lowerarm_r', 'hand_r'],
      cables: [
        {
          id: 'ch02-bicep',
          label: 'Biceps Hinge',
          originBone: 'clavicle_r',
          insertionBone: 'lowerarm_r',
          colorHex: '#C76743',
        },
        {
          id: 'ch02-tricep',
          label: 'Triceps Extensor',
          originBone: 'upperarm_r',
          insertionBone: 'lowerarm_r',
          originOffset: [0, 0.05, -0.05],
          insertionOffset: [0, 0, -0.04],
          colorHex: '#3E638C',
        },
      ],
      redline: {
        labelLie: 'Broken Noodle Hinge',
        labelFix: 'Locked Forearm T-Overlap',
        fromBone: 'upperarm_r',
        toBone: 'lowerarm_r',
        mode: 'broken-axis',
      },
    },
  },

  'ch-03': {
    chapterId: 'ch-03',
    hookPrompt:
      'Peel muscles to reveal 28 fixed [[subcutaneous]] GPS bone pins.',
    hookFocusBone: 'pelvis',
    cablePrompt:
      'Turn head yaw while keeping brow and [[c7]] landmarks readable.',
    cableTargetBone: 'Head',
    cableTargetDelta: 22,
    redline: {
      cluePrompt: 'Tap floating posture hiding pelvic [[asis]] & ribcage landmarks.',
      snapRule: 'Anchor weight over standing heel so iliac horns tilt clearly.',
      targetBoneName: 'pelvis',
      targetLabel: 'Ghost Pelvis',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        clavicle_l: { x: 0, y: 0, z: 0 },
        spine_01: { x: 0, y: 0, z: 0 },
      },
      fixAngles: {
        pelvis: { x: 0, y: 12, z: -10 },
        spine_02: { x: 8, y: -8, z: 12 },
        clavicle_l: { x: 12, y: 0, z: 4 },
      },
    },
    sniper: {
      prompt: 'Tap the posterior [[c7]] bump at the base of the neck.',
      targetName: 'C7 Vertebra Prominens',
      boneName: 'neck_01',
      boneOffset: [0, -0.02, -0.06],
      landmarkPinNumber: 4,
      cameraView: { position: [-0.9, 1.58, -1.35], target: [0, 1.44, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_tendon',
      hitCaption: 'C7 marks the rear neck hinge across every build.',
    },
    draw: {
      prompt: 'Mark sternal pit, ASIS pelvis horns, and patella cap from X-Ray.',
      pencilHex: '#F2EAD8',
      strokesGoal: 3,
      tip: 'Outer bones stay static; heavy builds invert pins into dimples.',
    },
    shorthand: {
      primitiveKind: 'ribcage-egg',
      primitiveBones: ['spine_03', 'pelvis'],
      cables: [
        {
          id: 'ch03-scap',
          label: 'C7 to Acromion',
          originBone: 'neck_01',
          insertionBone: 'clavicle_l',
          originOffset: [0, -0.02, -0.04],
          insertionOffset: [0.06, 0, 0],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: 'No Surface Landmarks',
        labelFix: 'Locked ASIS + Clavicle Pins',
        fromBone: 'clavicle_l',
        toBone: 'pelvis',
        mode: 'stiff-stack',
      },
    },
  },

  'ch-04': {
    chapterId: 'ch-04',
    hookPrompt:
      'Peel core muscles to expose the opposing rib egg and pelvis bowl.',
    hookFocusBone: 'spine_02',
    cablePrompt:
      'Rotate torso coil: [[thoracic]] cage spins while [[lumbar]] flexes.',
    cableTargetBone: 'spine_02',
    cableTargetDelta: 18,
    redline: {
      cluePrompt: 'Tap the stiff tin-can spine erasing sacral S-curve.',
      snapRule: 'Angle chest backward and pelvis forward for natural balance.',
      targetBoneName: 'spine_01',
      targetLabel: 'Stiff Sack Spine',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        spine_01: { x: 18, y: 0, z: 0 },
        spine_02: { x: 18, y: 0, z: 0 },
        spine_03: { x: 18, y: 0, z: 0 },
      },
      fixAngles: {
        pelvis: { x: -10, y: 0, z: 0 },
        spine_01: { x: -14, y: 4, z: 2 },
        spine_02: { x: 8, y: -6, z: -3 },
        spine_03: { x: 16, y: -8, z: -4 },
      },
    },
    sniper: {
      prompt: 'Tap the lower thoracic rib arch keystone on the spine.',
      targetName: 'T12 / Costal Arch Transition',
      boneName: 'spine_01',
      boneOffset: [0, 0.08, 0.06],
      landmarkPinNumber: 12,
      cameraView: { position: [1.3, 1.22, 1.55], target: [0, 1.12, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_stabilizer',
      hitCaption: 'Costal arch frames the compressed oblique triangle.',
    },
    draw: {
      prompt: 'Draw Robo-Bean rib oval, lumbar pinch crescent, and tilted pelvis box.',
      pencilHex: '#4E7B61',
      strokesGoal: 3,
      tip: 'Never draw ribcage and hips parallel in profile.',
    },
    shorthand: {
      primitiveKind: 'spine-s-curve',
      primitiveBones: ['neck_01', 'spine_03', 'spine_02', 'spine_01', 'pelvis'],
      cables: [
        {
          id: 'ch04-rectus',
          label: 'Abs / Lumbar',
          originBone: 'spine_03',
          insertionBone: 'pelvis',
          originOffset: [0, -0.04, 0.11],
          insertionOffset: [0, -0.02, 0.1],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Rigid Brick Column',
        labelFix: 'S-Curve Egg vs Wedge',
        fromBone: 'spine_03',
        toBone: 'pelvis',
        mode: 'stiff-stack',
      },
    },
  },

  'ch-05': {
    chapterId: 'ch-05',
    hookPrompt:
      'Peel trapezius back to spot curved handlebar [[clavicle]] beams.',
    hookFocusBone: 'clavicle_l',
    cablePrompt:
      'Twist torso against pelvis: watch shoulders counter-rotate in X.',
    cableTargetBone: 'spine_03',
    cableTargetDelta: 18,
    redline: {
      cluePrompt: 'Tap frozen collarbone pair blocking diagonal torso counter-twist.',
      snapRule: 'Sweep handlebar [[clavicle]] backward; pop opposite [[scm]] neck cord.',
      targetBoneName: 'clavicle_l',
      targetLabel: 'Stiff Collarbar',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        spine_03: { x: 0, y: 0, z: 0 },
        clavicle_l: { x: -8, y: 0, z: 0 },
        clavicle_r: { x: -8, y: 0, z: 0 },
      },
      fixAngles: {
        pelvis: { x: 0, y: 18, z: -8 },
        spine_03: { x: 4, y: -22, z: 9 },
        clavicle_l: { x: 16, y: 0, z: -10 },
        clavicle_r: { x: 10, y: 0, z: 8 },
      },
    },
    sniper: {
      prompt: 'Tap the sternoclavicular root anchoring left collarbone to chest.',
      targetName: 'Left SC Joint',
      boneName: 'clavicle_l',
      boneOffset: [-0.04, 0, 0.04],
      landmarkPinNumber: 6,
      cameraView: { position: [0.45, 2.25, 1.35], target: [0.05, 1.38, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_spiral',
      hitCaption: 'Top-down reveals backwards S-curve handlebars clearly.',
    },
    draw: {
      prompt: 'Sketch S-curve clavicle handlebars and V-shaped SCM neck cords.',
      pencilHex: '#C98B32',
      strokesGoal: 3,
      tip: 'C7 in back sits higher than the front pit of neck.',
    },
    shorthand: {
      primitiveKind: 'clavicle-handlebar',
      primitiveBones: ['clavicle_l', 'spine_03', 'clavicle_r'],
      cables: [
        {
          id: 'ch05-scm',
          label: 'Left SCM Sling',
          originBone: 'Head',
          insertionBone: 'spine_03',
          originOffset: [0.06, -0.02, -0.02],
          insertionOffset: [0.01, 0.14, 0.06],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Flat Coat-Hanger Bars',
        labelFix: 'S-Curve Handlebar + X Twist',
        fromBone: 'clavicle_l',
        toBone: 'clavicle_r',
        mode: 'flat-bar',
      },
    },
  },

  'ch-06': {
    chapterId: 'ch-06',
    hookPrompt:
      'Peel facial muscles to read [[planar-head]] brow cylinder and [[tmj]] notch.',
    hookFocusBone: 'Head',
    cablePrompt:
      'Turn head yaw: feel opposite neck V-cord tighten cleanly.',
    cableTargetBone: 'Head',
    cableTargetDelta: 22,
    redline: {
      cluePrompt: 'Tap stiff puppet head lacking neck lean and chin twist.',
      snapRule: 'Slant [[cervical]] neck forward from C7; counter-tilt cranial keystone.',
      targetBoneName: 'Head',
      targetLabel: 'Puppet Head',
      trapAngles: {
        neck_01: { x: 2, y: 0, z: 0 },
        Head: { x: -10, y: 0, z: 0 },
      },
      fixAngles: {
        neck_01: { x: 22, y: -16, z: 5 },
        Head: { x: -14, y: 18, z: -6 },
      },
    },
    sniper: {
      prompt: 'Tap the mastoid ear anchor firing the turning neck cord.',
      targetName: 'Mastoid / TMJ Condyle Anchor',
      boneName: 'Head',
      boneOffset: [0.07, -0.01, -0.01],
      landmarkPinNumber: 2,
      cameraView: { position: [0.78, 1.62, 0.82], target: [0, 1.56, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_spiral',
      hitCaption: 'Opposite SCM pulls head toward the opposite collar.',
    },
    draw: {
      prompt: 'Draw cylindrical brow band, center axis, and mastoid-to-pit SCM V.',
      pencilHex: '#C76743',
      strokesGoal: 3,
      tip: 'Wrap eye corners around the dental muzzle cylinder.',
    },
    shorthand: {
      primitiveKind: 'head-loomis-axis',
      primitiveBones: ['Head', 'neck_01'],
      cables: [
        {
          id: 'ch06-scm-r',
          label: 'SCM Tension',
          originBone: 'Head',
          insertionBone: 'spine_03',
          originOffset: [0.06, -0.02, -0.02],
          insertionOffset: [0, 0.14, 0.06],
          colorHex: '#C98B32',
        },
        {
          id: 'ch06-trap',
          label: 'Trap Ribbon',
          originBone: 'Head',
          insertionBone: 'clavicle_l',
          originOffset: [0.02, -0.02, -0.07],
          insertionOffset: [0.08, 0.02, -0.02],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: 'Stiff Stovepipe Neck',
        labelFix: 'Forward Slant + Head Tilt',
        fromBone: 'Head',
        toBone: 'neck_01',
        mode: 'broken-axis',
      },
    },
  },

  'ch-07': {
    chapterId: 'ch-07',
    hookPrompt:
      'Peel [[deltoid]] & [[pectoralis]] to isolate the 2:1 rising [[clavicle]] crane.',
    hookFocusBone: 'clavicle_l',
    cablePrompt:
      'Scrub arm past 30 degrees to fire automatic 2:1 collarbone lift.',
    cableTargetBone: 'upperarm_l',
    cableTargetDelta: 65,
    redline: {
      cluePrompt: 'Tap this frozen collarbone pinching the lifted shoulder socket.',
      snapRule: 'Above 30°, arm and [[scapulohumeral]] crane rotate 2:1 together.',
      targetBoneName: 'clavicle_l',
      targetLabel: 'Dead Clavicle',
      trapAngles: {
        clavicle_l: { x: 0, y: 0, z: 0 },
        upperarm_l: { x: 0, y: 0, z: 90 },
      },
      fixAngles: {
        clavicle_l: { x: 30, y: 0, z: 0 },
        upperarm_l: { x: 0, y: 0, z: 90 },
      },
      disableCouplingOnTrap: true,
    },
    sniper: {
      prompt: 'Tap the lateral [[acromion]] roof shelf atop the shoulder.',
      targetName: 'Left Acromion Shelf',
      boneName: 'clavicle_l',
      boneOffset: [0.1, 0.02, -0.01],
      landmarkPinNumber: 8,
      cameraView: { position: [1.05, 1.56, 1.25], target: [0.16, 1.38, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_stabilizer',
      hitCaption: 'Acromion shelf is where deltoid hood wedges neatly.',
    },
    draw: {
      prompt: 'Sketch lifted handlebar clavicle, pectoral twist, and deltoid cap wedge.',
      pencilHex: '#4E7B61',
      strokesGoal: 3,
      tip: 'Pec fibers twist upside down before locking into upper humerus.',
    },
    shorthand: {
      primitiveKind: 'scapula-wedge',
      primitiveBones: ['clavicle_l', 'upperarm_l'],
      cables: [
        {
          id: 'ch07-deltoid',
          label: 'Deltoid Pulley',
          originBone: 'clavicle_l',
          insertionBone: 'upperarm_l',
          originOffset: [0.09, 0.01, 0],
          insertionOffset: [0.04, -0.09, 0],
          colorHex: '#4E7B61',
        },
        {
          id: 'ch07-pec',
          label: 'Pec Twist',
          originBone: 'spine_03',
          insertionBone: 'upperarm_l',
          originOffset: [0.02, 0.04, 0.09],
          insertionOffset: [0.03, -0.07, 0.02],
          colorHex: '#C76743',
        },
      ],
      redline: {
        labelLie: 'Flat Dead Collarbone',
        labelFix: '2:1 Lifted Crane',
        fromBone: 'spine_03',
        toBone: 'clavicle_l',
        fromOffset: [0, 0.14, 0.06],
        toOffset: [0.1, 0.01, 0],
        mode: 'flat-bar',
      },
    },
  },

  'ch-08': {
    chapterId: 'ch-08',
    hookPrompt:
      'Peel [[brachioradialis]] to watch Red [[radius]] sweep across fixed Blue [[ulna]].',
    hookFocusBone: 'lowerarm_l',
    cablePrompt:
      'Twist [[pronation]]: only thumb-side Radius crosses over pinky Ulna.',
    cableTargetBone: 'lowerarm_l',
    cableTargetDelta: 65,
    redline: {
      cluePrompt: 'Tap this rubber-wrist twisting without forearm X-crossover.',
      snapRule: 'Cross forearm bone at the root; keep [[ulnar-styloid]] fixed.',
      targetBoneName: 'lowerarm_l',
      targetLabel: 'Parallel Tube Arm',
      trapAngles: {
        lowerarm_l: { x: 45, y: 0, z: 0 },
        hand_l: { x: 0, y: 65, z: 0 },
      },
      fixAngles: {
        lowerarm_l: { x: 45, y: 78, z: 0 },
        hand_l: { x: 0, y: 0, z: 0 },
      },
    },
    sniper: {
      prompt: 'Tap the lateral [[brachioradialis]] ridge above the outer forearm.',
      targetName: 'Brachioradialis / Lateral Elbow Ridge',
      boneName: 'lowerarm_l',
      boneOffset: [0.03, 0.03, 0.03],
      landmarkPinNumber: 21,
      cameraView: { position: [1.05, 1.24, 1.18], target: [0.28, 1.08, 0.08] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_flexor',
      hitCaption: 'Brachioradialis spirals across elbow to thumb styloid.',
    },
    draw: {
      prompt: 'Draw crossed X bones plus spiraling brachioradialis wedge.',
      pencilHex: '#C76743',
      strokesGoal: 3,
      tip: 'Upper arm faces front; forearm wedge faces 90° sideways.',
    },
    shorthand: {
      primitiveKind: 'forearm-x-cross',
      primitiveBones: ['upperarm_l', 'lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'ch08-brachio',
          label: 'Brachioradialis Spiral',
          originBone: 'upperarm_l',
          insertionBone: 'hand_l',
          originOffset: [0.03, -0.1, 0],
          insertionOffset: [0.02, 0.01, 0.02],
          colorHex: '#C76743',
        },
        {
          id: 'ch08-extensor',
          label: 'Ulna Edge Ridge',
          originBone: 'lowerarm_l',
          insertionBone: 'hand_l',
          originOffset: [-0.02, 0, -0.02],
          insertionOffset: [-0.02, 0, -0.02],
          colorHex: '#3E638C',
        },
      ],
      redline: {
        labelLie: 'Parallel Sausage Pipes',
        labelFix: 'Radius X-Over Ulna',
        fromBone: 'lowerarm_l',
        toBone: 'hand_l',
        mode: 'parallel-lie',
      },
    },
  },

  'ch-09': {
    chapterId: 'ch-09',
    hookPrompt:
      'Peel hand surface to inspect [[carpus]] arch wedge and [[thenar]] cone.',
    hookFocusBone: 'hand_l',
    cablePrompt:
      'Roll wrist presentation to read thick side-to-side palm wedge.',
    cableTargetBone: 'hand_l',
    cableTargetDelta: 45,
    redline: {
      cluePrompt: 'Tap this stiff spatula wrist lacking natural palmar curl.',
      snapRule: 'Step knuckles along concentric arcs radiating from [[carpus]].',
      targetBoneName: 'hand_l',
      targetLabel: 'Paddle Wrist',
      trapAngles: {
        lowerarm_l: { x: 25, y: 0, z: 0 },
        hand_l: { x: 0, y: 0, z: 0 },
      },
      fixAngles: {
        lowerarm_l: { x: 68, y: 42, z: 0 },
        hand_l: { x: -12, y: 0, z: -18 },
      },
    },
    sniper: {
      prompt: 'Tap the pinky-side [[ulnar-styloid]] wrist bone bump.',
      targetName: 'Left Ulnar Styloid Marble',
      boneName: 'hand_l',
      boneOffset: [-0.02, 0.02, -0.02],
      landmarkPinNumber: 23,
      cameraView: { position: [0.78, 1.05, 0.85], target: [0.28, 0.9, 0.14] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_tendon',
      hitCaption: 'Ulnar styloid anchors the crisp pinky wrist corner.',
    },
    draw: {
      prompt: 'Block boxy carpus mitt, thumb cone, and curved finger arch.',
      pencilHex: '#8AA3A2',
      strokesGoal: 3,
      tip: 'Middle metacarpal is the keystone spine of the hand.',
    },
    shorthand: {
      primitiveKind: 'hand-wedge',
      primitiveBones: ['lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'ch09-flex',
          label: 'Flexor Tendons',
          originBone: 'lowerarm_l',
          insertionBone: 'hand_l',
          originOffset: [0, 0, 0.03],
          insertionOffset: [0, -0.04, 0.02],
          colorHex: '#8AA3A2',
        },
      ],
      redline: {
        labelLie: 'Flat Banana Hand',
        labelFix: 'Beveled Carpus Wedge',
        fromBone: 'lowerarm_l',
        toBone: 'hand_l',
        mode: 'flat-bar',
      },
    },
  },

  'ch-10': {
    chapterId: 'ch-10',
    hookPrompt:
      'Peel thigh fascia: see inward [[femur]] Q-angle and lateral guywire.',
    hookFocusBone: 'thigh_l',
    cablePrompt:
      'Shift hip tilt to watch stance [[gluteus-medius]] lock the pelvis.',
    cableTargetBone: 'pelvis',
    cableTargetDelta: 6,
    redline: {
      cluePrompt: 'Tap upright stilt legs erasing the inward femur [[q-angle]].',
      snapRule: 'Angle femur inward and drop stance [[pelvis]] level cleanly.',
      targetBoneName: 'thigh_l',
      targetLabel: 'Vertical Stilts',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        thigh_l: { x: 0, y: 0, z: -6 },
        thigh_r: { x: 0, y: 0, z: 6 },
      },
      fixAngles: {
        pelvis: { x: 0, y: 12, z: -9 },
        thigh_l: { x: -6, y: 4, z: 7 },
        thigh_r: { x: 12, y: -6, z: 4 },
      },
    },
    sniper: {
      prompt: 'Tap the outer hip [[greater-trochanter]] knob below iliac crest.',
      targetName: 'Left Greater Trochanter',
      boneName: 'thigh_l',
      boneOffset: [0.06, 0.03, 0],
      landmarkPinNumber: 19,
      cameraView: { position: [1.18, 1.02, 1.48], target: [0.05, 0.88, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_stabilizer',
      hitCaption: 'Trochanter hollows into a dimple below the glute med shelf.',
    },
    draw: {
      prompt: 'Sketch iliac crest wedge, glute med guywire, and inward femur sweep.',
      pencilHex: '#C76743',
      strokesGoal: 3,
      tip: 'Outer leg flattens via IT band; inner adductor softens.',
    },
    shorthand: {
      primitiveKind: 'pelvis-tilt-wedge',
      primitiveBones: ['pelvis', 'thigh_l', 'calf_l'],
      cables: [
        {
          id: 'ch10-sartorius',
          label: 'Sartorius S-Strap',
          originBone: 'pelvis',
          insertionBone: 'calf_l',
          originOffset: [0.1, 0.04, 0.07],
          insertionOffset: [-0.03, 0.12, 0.02],
          colorHex: '#C98B32',
        },
        {
          id: 'ch10-glute',
          label: 'Glute Medius Clamp',
          originBone: 'pelvis',
          insertionBone: 'thigh_l',
          originOffset: [0.11, 0.08, -0.02],
          insertionOffset: [0.06, 0.02, 0],
          colorHex: '#4E7B61',
        },
      ],
      redline: {
        labelLie: 'Parallel Vertical Pipes',
        labelFix: 'Inward Femur S-Sweep',
        fromBone: 'thigh_l',
        toBone: 'calf_l',
        mode: 'parallel-lie',
      },
    },
  },

  'ch-11': {
    chapterId: 'ch-11',
    hookPrompt:
      'Peel [[quadriceps]]: spot lower [[vmo]] teardrop and [[hoffa-fat-pad]] cushion.',
    hookFocusBone: 'calf_l',
    cablePrompt:
      'Bend knee to 135° to squeeze patella and bulge Hoffa cushion.',
    cableTargetBone: 'calf_l',
    cableTargetDelta: 45,
    redline: {
      cluePrompt: 'Tap this wooden knee hinge missing patella float and compression.',
      snapRule: 'Slide [[patella]] up femur groove while compressing soft Hoffa cushion.',
      targetBoneName: 'calf_l',
      targetLabel: 'Wood Door Knee',
      trapAngles: {
        thigh_l: { x: 0, y: 0, z: 0 },
        calf_l: { x: 2, y: 0, z: 0 },
      },
      fixAngles: {
        thigh_l: { x: -38, y: 0, z: 0 },
        calf_l: { x: 96, y: 0, z: 0 },
      },
    },
    sniper: {
      prompt: 'Tap the floating kneecap [[patella]] shielding the bent joint.',
      targetName: 'Left Patella Shield',
      boneName: 'calf_l',
      boneOffset: [0, 0.16, 0.06],
      landmarkPinNumber: 25,
      cameraView: { position: [1.12, 0.72, 1.38], target: [0.08, 0.56, 0.08] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_extensor',
      hitCaption: 'Inner thigh VMO teardrop steps noticeably lower.',
    },
    draw: {
      prompt: 'Draw stepped condyle asymmetry, shield patella, and soft Hoffa triangle.',
      pencilHex: '#3E638C',
      strokesGoal: 3,
      tip: 'Medial knee dips lower; outer quad stays clean and high.',
    },
    shorthand: {
      primitiveKind: 'quad-wedge',
      primitiveBones: ['thigh_l', 'calf_l'],
      cables: [
        {
          id: 'ch11-quad',
          label: 'Quad Pulley Line',
          originBone: 'pelvis',
          insertionBone: 'calf_l',
          originOffset: [0.08, 0, 0.08],
          insertionOffset: [0, 0.13, 0.06],
          colorHex: '#3E638C',
        },
      ],
      redline: {
        labelLie: 'Symmetric Tube Knee',
        labelFix: 'Stepped Condyle + Patella',
        fromBone: 'thigh_l',
        toBone: 'calf_l',
        mode: 'stiff-stack',
      },
    },
  },

  'ch-12': {
    chapterId: 'ch-12',
    hookPrompt:
      'Peel shin tendons: high inner, low outer ankle slant anchors stride.',
    hookFocusBone: 'foot_l',
    cablePrompt:
      'Drive knee & ankle dorsiflexion to tighten the back [[achilles]] cord.',
    cableTargetBone: 'calf_r',
    cableTargetDelta: 35,
    redline: {
      cluePrompt: 'Tap this dead level foot erasing [[achilles]] tension & arch wedge.',
      snapRule: 'Slant [[medial-malleolus]] high, [[lateral-malleolus]] low; ground foot tripod.',
      targetBoneName: 'foot_r',
      targetLabel: 'Level Slab Foot',
      trapAngles: {
        calf_r: { x: 4, y: 0, z: 0 },
        foot_r: { x: 0, y: 0, z: 0 },
        ball_r: { x: 0, y: 0, z: 0 },
      },
      fixAngles: {
        calf_r: { x: 36, y: 0, z: 0 },
        foot_r: { x: 32, y: -8, z: 6 },
        ball_r: { x: -28, y: 0, z: 0 },
      },
    },
    sniper: {
      prompt: 'Tap the lower outer [[lateral-malleolus]] ankle knob.',
      targetName: 'Left Lateral Malleolus',
      boneName: 'foot_l',
      boneOffset: [0.04, 0.04, -0.02],
      landmarkPinNumber: 27,
      cameraView: { position: [0.85, 0.34, 1.15], target: [0.08, 0.16, 0.05] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_tendon',
      hitCaption: 'Outer ankle knob always drops lower than inner tibia bump.',
    },
    draw: {
      prompt: 'Sketch ankle diagonal slant bar, calf asymmetry, and tripod foot wedge.',
      pencilHex: '#8AA3A2',
      strokesGoal: 3,
      tip: 'Calf sits high outside, low inside like crossed brackets.',
    },
    shorthand: {
      primitiveKind: 'ankle-slant-bar',
      primitiveBones: ['calf_l', 'foot_l', 'ball_l'],
      cables: [
        {
          id: 'ch12-gastroc',
          label: 'Gastroc -> Achilles',
          originBone: 'thigh_l',
          insertionBone: 'foot_l',
          originOffset: [0, -0.34, -0.05],
          insertionOffset: [0, 0.02, -0.08],
          colorHex: '#8AA3A2',
        },
      ],
      redline: {
        labelLie: 'Level Twin Ankle Bumps',
        labelFix: 'High-Medial / Low-Lateral Slant',
        fromBone: 'foot_l',
        toBone: 'ball_l',
        mode: 'flat-bar',
      },
    },
  },

  'ch-13': {
    chapterId: 'ch-13',
    hookPrompt:
      'Peel action musculature to trace diagonal torso torsion and [[kinetic-chain]] slings.',
    hookFocusBone: 'spine_02',
    cablePrompt:
      'Coil windup 35°+: feel pelvis lead before opposite ribs snap.',
    cableTargetBone: 'spine_03',
    cableTargetDelta: 15,
    redline: {
      cluePrompt: 'Tap this stiff action toy lacking opposing chest/clavicle torque.',
      snapRule: 'Lag ribcage behind twisted [[pelvis]]; lift 2:1 aiming shoulder.',
      targetBoneName: 'spine_03',
      targetLabel: 'Frozen Chest',
      trapAngles: {
        spine_01: { x: 0, y: 0, z: 0 },
        spine_03: { x: 0, y: 0, z: 0 },
        clavicle_l: { x: 0, y: 0, z: 0 },
      },
      fixAngles: {
        spine_01: { x: -4, y: 14, z: 4 },
        spine_03: { x: 6, y: -24, z: -5 },
        clavicle_l: { x: 18, y: 0, z: 0 },
      },
    },
    sniper: {
      prompt: 'Tap the coiled sacral base transmitting ground push upward.',
      targetName: 'PSIS / Sacrum Anchor',
      boneName: 'pelvis',
      boneOffset: [0, 0.06, -0.08],
      landmarkPinNumber: 16,
      cameraView: { position: [-1.45, 1.25, -2.05], target: [0, 0.96, 0] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_spiral',
      hitCaption: 'Action power winds into obliques from grounded heel up.',
    },
    draw: {
      prompt: 'Sweep continuous line-of-action S-arc and counter-coiled shoulder vs pelvis wedges.',
      pencilHex: '#C98B32',
      strokesGoal: 3,
      tip: 'Pinch the concave coil side hard; keep stretch long.',
    },
    shorthand: {
      primitiveKind: 'robo-bean',
      primitiveBones: ['spine_03', 'spine_01', 'pelvis'],
      cables: [
        {
          id: 'ch13-sling',
          label: 'Diagonal Action Sling',
          originBone: 'clavicle_l',
          insertionBone: 'pelvis',
          originOffset: [0.08, 0, -0.04],
          insertionOffset: [-0.08, 0.04, 0.04],
          colorHex: '#C98B32',
        },
      ],
      redline: {
        labelLie: 'Symmetric Action Figure',
        labelFix: 'Coiled Torsion Lag',
        fromBone: 'clavicle_l',
        toBone: 'pelvis',
        mode: 'stiff-stack',
      },
    },
  },

  'ch-14': {
    chapterId: 'ch-14',
    hookPrompt:
      'Peel limb volumes into poker-chip coin stacks to nail extreme [[foreshortening]].',
    hookFocusBone: 'upperarm_l',
    cablePrompt:
      'Sweep lens perspective up toward 85% to magnify nearest cuff overlaps.',
    cableTargetBone: 'upperarm_l',
    cableTargetDelta: 25,
    redline: {
      cluePrompt: 'Tap this dropped timid arm afraid to push straight toward camera.',
      snapRule: 'Push giant near cuffs forward; overlap receding shaft via clean T-junctions.',
      targetBoneName: 'upperarm_l',
      targetLabel: 'Shrunk Safe Arm',
      trapAngles: {
        upperarm_l: { x: 0, y: 0, z: 20 },
        lowerarm_l: { x: 15, y: 0, z: 0 },
      },
      fixAngles: {
        upperarm_l: { x: 28, y: 12, z: 85 },
        lowerarm_l: { x: 18, y: 35, z: 0 },
      },
    },
    sniper: {
      prompt: 'Tap the front forearm cuff overlapping behind the outstretched shoulder.',
      targetName: 'Foreshortened Forearm T-Cuff',
      boneName: 'lowerarm_l',
      boneOffset: [0, 0, 0.02],
      landmarkPinNumber: 21,
      cameraView: { position: [1.15, 1.32, 1.75], target: [0.16, 1.15, 0.1] },
      visualMode: 'xray-bone',
      highlightLayer: 'muscle_flexor',
      hitCaption: 'Clean T-overlaps sell depth even with a hidden mid-shaft.',
    },
    draw: {
      prompt: 'Stack overlapping ellipse rings widening 1.5x toward camera foreground.',
      pencilHex: '#C76743',
      strokesGoal: 3,
      tip: 'Let nearest T-junction hide half the arm behind it.',
    },
    shorthand: {
      primitiveKind: 'coin-stack-rings',
      primitiveBones: ['upperarm_l', 'lowerarm_l', 'hand_l'],
      cables: [
        {
          id: 'ch14-reach',
          label: 'Coin-Stack Vector',
          originBone: 'clavicle_l',
          insertionBone: 'hand_l',
          colorHex: '#E5A93C',
        },
      ],
      redline: {
        labelLie: 'Flat Sideways Reach',
        labelFix: 'Overlapping 1.5x Cuffs',
        fromBone: 'upperarm_l',
        toBone: 'hand_l',
        mode: 'parallel-lie',
      },
    },
  },

  'ch-15': {
    chapterId: 'ch-15',
    hookPrompt:
      'Peel into 2-value [[notan]] groups: render only 30% sharp over bone.',
    hookFocusBone: 'spine_02',
    cablePrompt:
      'Shift lighting terminator: drop sharp accents strictly at 5 bone turns.',
    cableTargetBone: 'spine_03',
    cableTargetDelta: 30,
    redline: {
      cluePrompt: 'Tap this stiff neutral figurine with zero asymmetric weight flow.',
      snapRule: 'Group shadows asymmetrically and limit hard edges strictly to turns.',
      targetBoneName: 'pelvis',
      targetLabel: 'Taxidermy Stiff',
      trapAngles: {
        pelvis: { x: 0, y: 0, z: 0 },
        spine_02: { x: 0, y: 0, z: 0 },
        Head: { x: 0, y: 0, z: 0 },
      },
      fixAngles: {
        pelvis: { x: 0, y: 12, z: -8 },
        spine_02: { x: 4, y: -10, z: 6 },
        Head: { x: 8, y: -14, z: -4 },
      },
    },
    sniper: {
      prompt: 'Tap the lateral trochanter shadow dimple anchoring the thigh turn.',
      targetName: 'Greater Trochanter Dimple',
      boneName: 'thigh_r',
      boneOffset: [-0.06, 0.03, 0],
      landmarkPinNumber: 20,
      cameraView: { position: [-1.25, 1.05, 1.65], target: [0, 0.9, 0] },
      visualMode: 'clay',
      highlightLayer: 'muscle_stabilizer',
      hitCaption: 'Rule of 30%: crisp accent over bone, lost edge in shadow.',
    },
    draw: {
      prompt: 'Block one big 2-value shadow shape plus 5 sharp bone accents.',
      pencilHex: '#F2EAD8',
      strokesGoal: 3,
      tip: 'Know 100% of anatomy; draw only the 30% serving light.',
    },
    shorthand: {
      primitiveKind: 'value-notan-arc',
      primitiveBones: ['Head', 'spine_03', 'pelvis'],
      cables: [
        {
          id: 'ch15-notan',
          label: 'Terminator Rhythm',
          originBone: 'clavicle_l',
          insertionBone: 'thigh_r',
          colorHex: '#E5A93C',
        },
      ],
      redline: {
        labelLie: 'Flat Wire Outline',
        labelFix: 'Asymmetric Notan & Accents',
        fromBone: 'clavicle_l',
        toBone: 'pelvis',
        mode: 'stiff-stack',
      },
    },
  },
};

export function getCodexReelSpec(chapterId: CodexChapterId): CodexReelSpec {
  return CODEX_REELS[chapterId] ?? CODEX_REELS['ch-01'];
}
