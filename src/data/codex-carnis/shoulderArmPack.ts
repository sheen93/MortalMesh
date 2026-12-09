import type { PackManifest, PlateAssetKey, PlateId, AngleId } from '@/types/codexCarnis';

export interface ScapulohumeralKinematics {
  armElevationDeg: number;
  glenohumeralDeg: number;
  scapularUpwardDeg: number;
  clavicleElevationDeg: number;
  pecTwistUnfoldRatio: number; // 0..1
  impingementLocked: boolean;
}

/**
 * True clinical 2:1 Scapulohumeral Rhythm:
 * - 0°–30°: Pure glenohumeral (humerus) rotation; clavicle & scapula stay neutral.
 * - 30°–180°: Every 2° humerus lift drives 1° scapular upward rotation (60° total)
 *   and elevates the lateral clavicle 30°–40° at the sternoclavicular pivot.
 */
export function computeScapulohumeralRhythm(rawElevationDeg: number): ScapulohumeralKinematics {
  const clamped = Math.max(0, Math.min(180, rawElevationDeg));
  const impingementLocked = rawElevationDeg >= 180;

  if (clamped <= 30) {
    return {
      armElevationDeg: clamped,
      glenohumeralDeg: clamped,
      scapularUpwardDeg: 0,
      clavicleElevationDeg: 0,
      pecTwistUnfoldRatio: clamped / 180,
      impingementLocked,
    };
  }

  const aboveSetting = clamped - 30; // 0..150
  const scapularUpwardDeg = Math.min(60, (aboveSetting / 150) * 60);
  const glenohumeralDeg = clamped - scapularUpwardDeg; // 30..120
  const clavicleElevationDeg = Math.min(38, (aboveSetting / 150) * 38);
  const pecTwistUnfoldRatio = clamped / 180;

  return {
    armElevationDeg: clamped,
    glenohumeralDeg: Number(glenohumeralDeg.toFixed(1)),
    scapularUpwardDeg: Number(scapularUpwardDeg.toFixed(1)),
    clavicleElevationDeg: Number(clavicleElevationDeg.toFixed(1)),
    pecTwistUnfoldRatio,
    impingementLocked,
  };
}

function buildPlateAssetMap(
  plateId: PlateId,
  angle: AngleId,
): Record<PlateAssetKey, string> {
  const base = `/packs/shoulder-arm/plates/${plateId}_${angle}`;
  return {
    skin_detailed: `${base}_skin_detailed.webp`,
    skin_simple: `${base}_skin_simple.webp`,
    muscle_detailed: `${base}_muscle_detailed.webp`,
    muscle_simple: `${base}_muscle_simple.webp`,
    skeleton_detailed: `${base}_skeleton_detailed.webp`,
    skeleton_simple: `${base}_skeleton_simple.webp`,
    normal: `${base}_normal.webp`,
    edge_map: `${base}_edge_map.webp`,
    archive_1890: `${base}_archive_1890.webp`,
  };
}

export const SHOULDER_ARM_PACK: PackManifest = {
  id: 'shoulder-arm',
  name: 'Shoulder & Arm Complex',
  latinSubtitle: 'Cingulum Pectorale et Brachium',
  version: '1.0.0',
  coordinateSpace: { width: 1000, height: 1000 },
  targetPlateResolution: 1600,
  plates: [
    {
      id: 'plate-1',
      numeral: 'I',
      title: 'The 4-Joint Floating Rig',
      subtitle: 'Scapulohumeral Rhythm & Clavicular Cantilever',
      biomechanicalFocus:
        'SC -> AC -> ST -> GH mechanical coupling: 0°–30° pure humeral lift, then 2:1 humerus-to-scapula rotation with 38° clavicular rise.',
      defaultAngle: 'front',
      supportsFleshMorph: true,
      supportsJointCascade: true,
      angles: [
        { id: 'front', label: 'Front', assets: buildPlateAssetMap('plate-1', 'front') },
        {
          id: 'three-quarter',
          label: '3/4 View',
          assets: buildPlateAssetMap('plate-1', 'three-quarter'),
        },
        { id: 'back', label: 'Back', assets: buildPlateAssetMap('plate-1', 'back') },
      ],
      joints: [
        {
          id: 'elevation',
          label: 'Arm Elevation',
          minDeg: 0,
          maxDeg: 180,
          defaultDeg: 24,
          hardStopSide: 'max',
          hardStopDeg: 180,
          hardStopMessage:
            'Acromial impingement lock at 180° — greater tubercle meets the coracoacromial arch.',
          pivot: { x: 560, y: 310 },
          arcRadius: 155,
        },
      ],
      landmarks: [
        {
          id: 'sternal-notch',
          name: 'Suprasternal (Jugular) Notch',
          groupName: 'Axial Anchor',
          x: 365,
          y: 268,
          angles: ['front', 'three-quarter'],
          palpationCue:
            'Hook one fingertip into the hollow at the base of your throat—this is the single bony hinge anchoring your entire arm to the ribcage.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'clavicle-scurve',
          name: 'Clavicle S-Curve',
          groupName: 'Shoulder Girdle',
          x: 458,
          y: 256,
          angles: ['front', 'three-quarter'],
          palpationCue:
            'Trace outward from your throat to your shoulder tip—feel the bone bow forward medially, then sweep backward laterally.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'acromion',
          name: 'Acromion Process',
          groupName: 'Shoulder Cap',
          x: 564,
          y: 252,
          angles: ['front', 'three-quarter', 'back'],
          palpationCue:
            'Tap the flat bony shelf atop your shoulder right before it drops into the deltoid—that crisp plane break never gains fat.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'scapular-spine',
          name: 'Spine of the Scapula',
          groupName: 'Posterior Girdle',
          x: 465,
          y: 282,
          angles: ['back', 'three-quarter'],
          palpationCue:
            'Reach across your opposite shoulder blade to feel the diagonal bony ridge that swings upward once your arm rises past 30°.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'deltoid-tuberosity',
          name: 'Deltoid Insertion (V-Notch)',
          groupName: 'Upper Arm',
          x: 602,
          y: 448,
          angles: ['front', 'three-quarter', 'back'],
          palpationCue:
            'Slide down the outside of your upper arm to the dimple halfway to the elbow—here the deltoid wedges straight between biceps and triceps.',
          edgeType: 'muscle-firm',
          invariant: false,
        },
        {
          id: 'medial-epicondyle',
          name: 'Medial Epicondyle (Funny Bone)',
          groupName: 'Elbow Hinge',
          x: 568,
          y: 622,
          angles: ['front', 'three-quarter', 'back'],
          palpationCue:
            'Pinch the inner knob of your elbow—every wrist flexor originates from this sharp subcutaneous spur.',
          edgeType: 'bone-hard',
          invariant: true,
        },
      ],
      crossSections: [],
      forensicTrap: {
        id: 'trap-flat-clavicle',
        plateId: 'plate-1',
        title: 'Flat Horizontal Collarbone on 180° Raised Arm',
        lieSummary:
          'Classic beginner lie: the arm reaches overhead while the collarbone stays glued flat like a coat hanger, crushing the deltoid into the neck.',
        truthSummary:
          'Clinical truth: past 30° elevation, the lateral clavicle MUST rise 30°–40° at the sternoclavicular pivot as the scapula swings upward 60°.',
        hotspot: { x: 470, y: 248, radius: 92 },
        defaultDof: { elevationDeg: 162, elbowDeg: 18, pronationDeg: 0 },
      },
    },
    {
      id: 'plate-2',
      numeral: 'II',
      title: 'The Chain-Link & Great Cross-Over',
      subtitle: 'Upper Arm, Elbow Hinge & Radioulnar Pivot',
      biomechanicalFocus:
        '90° perpendicular chain-link silhouette: Ulna stays locked as the hinge anchor while the Radius rolls diagonally over it and Brachioradialis spirals across the crease.',
      defaultAngle: 'front',
      supportsGravityLoad: true,
      supportsTendonHarp: true,
      angles: [
        { id: 'front', label: 'Anterior / Chain-Link', assets: buildPlateAssetMap('plate-2', 'front') },
      ],
      joints: [
        {
          id: 'elbow',
          label: 'Elbow Hinge',
          minDeg: 0,
          maxDeg: 145,
          defaultDeg: 28,
          hardStopSide: 'min',
          hardStopDeg: 0,
          hardStopMessage:
            'Olecranon bone-stop at 0° — the ulnar beak locks solidly into the humeral olecranon fossa.',
          pivot: { x: 472, y: 478 },
          arcRadius: 132,
        },
        {
          id: 'pronation',
          label: 'Radioulnar Cross-Over',
          minDeg: 0,
          maxDeg: 90,
          defaultDeg: 18,
          hardStopSide: 'max',
          hardStopDeg: 90,
          hardStopMessage:
            'Pronation limit reached — the Radius has crossed diagonally over the stationary Ulna.',
          pivot: { x: 545, y: 740 },
          arcRadius: 96,
        },
      ],
      landmarks: [
        {
          id: 'lateral-epicondyle',
          name: 'Lateral Epicondyle',
          groupName: 'Elbow Hinge',
          x: 422,
          y: 472,
          angles: ['front'],
          palpationCue:
            'Feel the outer dimple of your elbow when extended—the extensor mass and brachioradialis launch from this ridge.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'olecranon',
          name: 'Olecranon Process (Elbow Tip)',
          groupName: 'Ulna Anchor',
          x: 494,
          y: 492,
          angles: ['front'],
          palpationCue:
            'Rest your hand on the hard point of your elbow; straighten your arm until you feel bone hit bone at 0°.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'ulna-ridge',
          name: 'Subcutaneous Ulna Furrow',
          groupName: 'Ulna Anchor',
          x: 522,
          y: 632,
          angles: ['front'],
          palpationCue:
            'Press your own sharp ulna ridge from elbow tip to pinky wrist—notice it never rotates when you flip your palm?',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'radial-styloid',
          name: 'Radial Styloid (Thumb Wrist)',
          groupName: 'Radius Pivot',
          x: 446,
          y: 786,
          angles: ['front'],
          palpationCue:
            'Pinch your thumb-side wrist bone and turn your palm over—this broad platform carries the entire hand across the ulna.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'ulnar-styloid',
          name: 'Ulnar Head / Styloid (Pinky Knob)',
          groupName: 'Ulna Anchor',
          x: 542,
          y: 782,
          angles: ['front'],
          palpationCue:
            'Find the round bony bead on your pinky wrist—it stays fixed while the radius orbits around it.',
          edgeType: 'bone-hard',
          invariant: true,
        },
      ],
      crossSections: [
        {
          id: 'mid-humerus',
          label: 'Mid-Humerus Slice',
          yNormalized: 340,
          xStart: 365,
          xEnd: 575,
          clinicalNote:
            'Upper arm is widest front-to-back: anterior Biceps/Brachialis flexors balanced against posterior Triceps around a central humeral shaft.',
          compartments: [
            {
              id: 'subcut-fat-hum',
              name: 'Subcutaneous Fat Cushion',
              groupName: 'Surface Envelope',
              color: '#E6B38A',
              path: 'M100,18 C146,18 182,54 182,100 C182,146 146,182 100,182 C54,182 18,146 18,100 C18,54 54,18 100,18 Z',
              isFat: true,
            },
            {
              id: 'biceps-brachii',
              name: 'Biceps & Brachialis (Flexors)',
              groupName: 'Anterior Flexors',
              color: '#C76743',
              path: 'M36,96 C38,48 72,30 104,30 C138,30 164,56 164,96 C140,104 62,104 36,96 Z',
            },
            {
              id: 'triceps-brachii',
              name: 'Triceps Brachii (Extensors)',
              groupName: 'Posterior Extensors',
              color: '#3E638C',
              path: 'M36,104 C62,110 138,110 164,104 C162,150 134,170 100,170 C64,170 38,148 36,104 Z',
            },
            {
              id: 'humerus-core',
              name: 'Humeral Shaft (Cortical Bone)',
              groupName: 'Bone Core',
              color: '#B93A32',
              path: 'M100,76 C115,76 125,87 125,101 C125,116 114,126 100,126 C85,126 75,115 75,101 C75,87 85,76 100,76 Z',
              isBone: true,
            },
          ],
        },
        {
          id: 'mid-forearm',
          label: 'Mid-Forearm Slice',
          yNormalized: 618,
          xStart: 382,
          xEnd: 590,
          clinicalNote:
            'Forearm flips 90° wider side-to-side: dual bone cores (Radius + subcutaneous Ulna) flanked by Flexors, Extensors, and the Amber Brachioradialis ridge.',
          compartments: [
            {
              id: 'subcut-fat-fa',
              name: 'Subcutaneous Envelope',
              groupName: 'Surface Envelope',
              color: '#E6B38A',
              path: 'M100,28 C154,28 186,60 186,100 C186,140 154,172 100,172 C46,172 14,140 14,100 C14,60 46,28 100,28 Z',
              isFat: true,
            },
            {
              id: 'forearm-flexors',
              name: 'Anterior Flexor Group',
              groupName: 'Flexors',
              color: '#C76743',
              path: 'M56,42 C108,34 156,48 168,94 C138,104 88,102 56,88 Z',
            },
            {
              id: 'forearm-extensors',
              name: 'Posterior Extensor Group',
              groupName: 'Extensors',
              color: '#3E638C',
              path: 'M52,110 C86,102 144,104 170,114 C156,154 106,164 56,152 Z',
            },
            {
              id: 'brachioradialis-wedge',
              name: 'Brachioradialis (Spiral Mover)',
              groupName: 'Spiral Ridge',
              color: '#C98B32',
              path: 'M24,96 C26,64 44,46 66,46 C72,72 72,116 64,146 C38,142 24,124 24,96 Z',
            },
            {
              id: 'radius-bone',
              name: 'Radius (Rolling Pivot)',
              groupName: 'Bone Core',
              color: '#B93A32',
              path: 'M72,82 C83,82 91,90 91,100 C91,111 83,118 72,118 C61,118 54,110 54,100 C54,90 61,82 72,82 Z',
              isBone: true,
            },
            {
              id: 'ulna-bone',
              name: 'Ulna (Subcutaneous Anchor)',
              groupName: 'Bone Core',
              color: '#B93A32',
              path: 'M144,86 C155,86 163,94 163,104 C163,115 155,123 144,123 C133,123 126,115 126,104 C126,94 133,86 144,86 Z',
              isBone: true,
            },
          ],
        },
      ],
      forensicTrap: {
        id: 'trap-tube-forearm',
        plateId: 'plate-2',
        title: 'Stiff Symmetrical Tube Forearm & Spinning Wrist',
        lieSummary:
          'Classic beginner lie: a symmetrical tapered sausage forearm with zero subcutaneous ulna furrow, rotating like a rigid broomstick at the wrist.',
        truthSummary:
          'Clinical truth: the Ulna forms an unbroken bony furrow from elbow to pinky while the Radius rolls diagonally over it, spiraling the Brachioradialis.',
        hotspot: { x: 492, y: 635, radius: 95 },
        defaultDof: { elevationDeg: 24, elbowDeg: 24, pronationDeg: 78 },
      },
    },
    {
      id: 'plate-3',
      numeral: 'III',
      title: 'The Foreshortened Reach',
      subtitle: 'Master Duel Arena — Coin-Stack Overlap Rings',
      biomechanicalFocus:
        'Dramatic camera-aimed foreshortening using Crimson (Giant Front) -> Amber (Mid) -> Cobalt (Back) cross-contour rings and T-junction overlaps.',
      defaultAngle: 'foreshortened',
      isMasterDuelArena: true,
      angles: [
        {
          id: 'foreshortened',
          label: 'Foreshortened Reach',
          assets: buildPlateAssetMap('plate-3', 'foreshortened'),
        },
      ],
      joints: [],
      landmarks: [
        {
          id: 'acromion-p3',
          name: 'Acromion (Far Back Anchor)',
          groupName: 'Back Depth Plane',
          x: 684,
          y: 332,
          angles: ['foreshortened'],
          palpationCue:
            'Even in extreme foreshortening, the acromion anchors the Cobalt back plane of the shoulder cap.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'epicondyle-p3',
          name: 'Lateral Epicondyle (Mid Plane)',
          groupName: 'Mid Depth Plane',
          x: 525,
          y: 486,
          angles: ['foreshortened'],
          palpationCue:
            'Notice how the Amber mid-plane elbow ridge tucks cleanly behind the advancing forearm cylinder.',
          edgeType: 'bone-hard',
          invariant: true,
        },
        {
          id: 'radial-styloid-p3',
          name: 'Radial Styloid (Giant Front Plane)',
          groupName: 'Front Depth Plane',
          x: 332,
          y: 618,
          angles: ['foreshortened'],
          palpationCue:
            'The Crimson front-plane wrist dominates the silhouette—overlapping every proximal cylinder behind it.',
          edgeType: 'bone-hard',
          invariant: true,
        },
      ],
      crossSections: [],
      forensicTrap: null,
    },
  ],
};
