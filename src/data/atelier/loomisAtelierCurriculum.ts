import {
  BODY_MASS_PRESETS,
  DEFAULT_FIGURE_PROPORTIONS,
  PROPORTION_PRESETS,
} from '@/data/proportions';
import {
  CAMERA_PRESETS,
  type CameraPreset,
  type HandGestureId,
} from '@/types/anatomy';
import type {
  AtelierExaggerationStyle,
  AtelierFocusLandmark,
  AtelierSessionSpec,
  AtelierStage3DConfig,
  AtelierStageNumber,
  AtelierStagePrompt,
  AtelierUnitSpec,
} from '@/types/atelier';
import type { PoseBridge, Vec3Tuple } from '@/types/poseIO';
import type { CameraViewState } from '@/types/sceneIO';

function makeStagePrompts(spec: {
  focusAnchor: string;
  s1: string;
  s2: string;
  s3: string;
  s4: string;
  s5: string;
  s6: string;
  s7: string;
  supportsFemaleToggle?: boolean;
}): Record<AtelierStageNumber, AtelierStagePrompt> {
  return {
    1: {
      stage: 1,
      coachPrompt: spec.s1,
      watchNote: 'Capture the full spine flow and opposing shoulder/hip tilt before any contour.',
      spreadNote: 'Draw the Line of Action with one fast, confident wrist sweep in Col-Erase Blue.',
      focusAnchor: spec.focusAnchor,
      ...(spec.supportsFemaleToggle ? { supportsFemaleToggle: true } : {}),
    },
    2: {
      stage: 2,
      coachPrompt: spec.s2,
      watchNote: 'Lock head units (1–8), cranial sphere, ribcage egg, and chopped pelvis bucket.',
      spreadNote: 'Trace softly over your 20% Stage 1 stick onion-skin to hang ribs and pelvis.',
      focusAnchor: spec.focusAnchor,
      ...(spec.supportsFemaleToggle ? { supportsFemaleToggle: true } : {}),
    },
    3: {
      stage: 3,
      coachPrompt: spec.s3,
      watchNote: 'Study real skeletal landmarks: costal arch, iliac crest, trochanter, and malleoli.',
      spreadNote: 'Refine your Stage 2 simplified egg into actual curved ribs, clavicles, and ulna/radius.',
      focusAnchor: spec.focusAnchor,
    },
    4: {
      stage: 4,
      coachPrompt: spec.s4,
      watchNote: 'Convert flat shapes into occluded 3D torso boxes and perpendicular chain-link limbs.',
      spreadNote: 'Close hidden back lines mentally—draw only visible front and side box planes.',
      focusAnchor: spec.focusAnchor,
    },
    5: {
      stage: 5,
      coachPrompt: spec.s5,
      watchNote: 'Group complex anatomy into simple pulling (squash) and lengthening (stretch) cushions.',
      spreadNote: 'Wrap terracotta flexor and cobalt extensor cushions directly around Stage 4 cylinders.',
      focusAnchor: spec.focusAnchor,
    },
    6: {
      stage: 6,
      coachPrompt: spec.s6,
      watchNote: 'Scrub Classic Male ↔ Écorché X-Ray to trace tendon flat zones and T-junction overlaps.',
      spreadNote: 'Reserve crisp dark ink only for bone-hard landmarks and overlapping shadow contours.',
      focusAnchor: spec.focusAnchor,
      ...(spec.supportsFemaleToggle ? { supportsFemaleToggle: true } : {}),
    },
    7: {
      stage: 7,
      coachPrompt: spec.s7,
      watchNote: 'Push Big-Medium-Small muscle silhouettes while keeping every bony pin locked in place.',
      spreadNote: 'Contrast straight tension edges against deep exaggerated curve rhythms.',
      focusAnchor: spec.focusAnchor,
    },
  };
}

function makeSession(cfg: {
  id: string;
  number: number;
  unitId: AtelierSessionSpec['unitId'];
  title: string;
  subtitle: string;
  poseId: string;
  cameraView: CameraPreset;
  handGestureLeft?: HandGestureId;
  handGestureRight?: HandGestureId;
  defaultExaggerationStyle: AtelierExaggerationStyle;
  focusLandmark: AtelierFocusLandmark;
  tags: readonly string[];
  prompts: Parameters<typeof makeStagePrompts>[0];
}): AtelierSessionSpec {
  return {
    id: cfg.id,
    number: cfg.number,
    unitId: cfg.unitId,
    title: cfg.title,
    subtitle: cfg.subtitle,
    poseId: cfg.poseId,
    cameraView: cfg.cameraView,
    ...(cfg.handGestureLeft ? { handGestureLeft: cfg.handGestureLeft } : {}),
    ...(cfg.handGestureRight ? { handGestureRight: cfg.handGestureRight } : {}),
    defaultExaggerationStyle: cfg.defaultExaggerationStyle,
    focusLandmark: cfg.focusLandmark,
    tags: cfg.tags,
    stagePrompts: makeStagePrompts(cfg.prompts),
  };
}

export const ATELIER_SESSIONS: readonly AtelierSessionSpec[] = [
  // UNIT I (01-04): Foundations & 8-Head Proportions
  makeSession({
    id: 'atelier-01',
    number: 1,
    unitId: 'unit-1-foundations',
    title: 'Loomis 8-Head & Gravity Plumb',
    subtitle: 'Contrapposto plumb, 8-head thirds, and balance',
    poseId: 'contrapposto',
    cameraView: '1-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'full',
    tags: ['8-head', 'loomis', 'plumb', 'contrapposto'],
    prompts: {
      focusAnchor: 'PLUMB & 8-HEAD',
      s1: 'Sweep the S-curve Line of Action from suprasternal notch to weight heel.',
      s2: 'Divide crown-to-sole height into eight equal heads placing chin and pubis.',
      s3: 'Check sternal notch, pubic symphysis, and malleoli along vertical plumb.',
      s4: 'Align tilted thoracic and pelvic boxes cleanly inside the 1-point view.',
      s5: 'Wrap active and relaxed muscle cushions onto balanced skeletal pins.',
      s6: 'Dial Clay ↔ Musculature blend on Écorché to spot collar and shin flats.',
      s7: 'Broaden heroic shoulder caps cleanly while keeping ankle pins crisp.',
    },
  }),
  makeSession({
    id: 'atelier-02',
    number: 2,
    unitId: 'unit-1-foundations',
    title: 'S-Curve Flow vs. Stiff Axis',
    subtitle: 'Asymmetric hip lean and opposing counterbalance',
    poseId: 'casual-hip-lean',
    cameraView: '1-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'full',
    tags: ['contrapposto', 's-curve', 'flow', 'balance'],
    prompts: {
      focusAnchor: 'CONTRAPPOSTO S',
      s1: 'Replace rigid vertical sticks with one sweeping S-curve over the leg.',
      s2: 'Tip shoulder and pelvis bars into opposing angles across the navel.',
      s3: 'Check loaded right femur Q-angle directly underneath the sternal pit.',
      s4: 'Compress waist pinch box on the high hip, stretch the opposite side.',
      s5: 'Seat relaxed cushions on free leg, taut cushions on weight leg.',
      s6: 'Peel Classic surface to inspect oblique pinch overlapping iliac crest.',
      s7: 'Drive dynamic waist squeeze and dramatic calf curve above planted foot.',
    },
  }),
  makeSession({
    id: 'atelier-03',
    number: 3,
    unitId: 'unit-1-foundations',
    title: 'Male vs. Female Pinch & Flare',
    subtitle: 'Proportion shifts, shoulder taper, iliac flare',
    poseId: 'action-lunge',
    cameraView: '2-point',
    defaultExaggerationStyle: 'slender-stylized',
    focusLandmark: 'torso',
    tags: ['male-vs-female', 'pinch', 'flare', 'lunge'],
    prompts: {
      focusAnchor: 'PINCH & FLARE',
      supportsFemaleToggle: true,
      s1: 'Compare Male wide shoulder V against Female waist pinch and flare.',
      s2: 'Narrow thorax egg width slightly in Female mode, widen pelvis rim.',
      s3: 'Trace wider sacral tilt and sharper femoral Q-angle in lunge stance.',
      s4: 'Rotate rib box forward over twisting front-chopped pelvis block.',
      s5: 'Pull gluteal and quad extensors taut along extended rear lunge leg.',
      s6: 'Toggle Female vs Classic Male X-Ray to contrast fat vs tendon.',
      s7: 'Stylize sweeping waist-to-hip hourglass rhythm anchored to ASIS pins.',
    },
  }),
  makeSession({
    id: 'atelier-04',
    number: 4,
    unitId: 'unit-1-foundations',
    title: '3/4 Box Turnaround & Foreshortening',
    subtitle: 'Side-plane occlusion across turned forms',
    poseId: 'over-the-shoulder-turn',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'torso',
    tags: ['3-quarter', 'turnaround', 'foreshortening', 'box'],
    prompts: {
      focusAnchor: '3/4 PLANE TURN',
      s1: 'Arc the rotated spine and glancing head axis toward viewer.',
      s2: 'Shift ribcage centerline off-axis into three-quarter cranial side plane.',
      s3: 'Trace rotating scapular ridge sliding cleanly around curved upper ribs.',
      s4: 'Keep near box planes bold and crisp, hiding occluded far edges.',
      s5: 'Wrap sternocleidomastoid rope cleanly from ear mastoid to collar pit.',
      s6: 'Scrub X-Ray to follow latissimus spiral dipping beneath upper arm.',
      s7: 'Carve heroic trapezius ramp and dramatic turned deltoid silhouette.',
    },
  }),

  // UNIT II (05-08): Head, Ribcage & Pelvis Core
  makeSession({
    id: 'atelier-05',
    number: 5,
    unitId: 'unit-2-core',
    title: 'Loomis Ball, Brow Thirds & Jaw',
    subtitle: 'Cranial side-plane slice and neck cylinder',
    poseId: 'contrapposto',
    cameraView: '3-point',
    defaultExaggerationStyle: 'slender-stylized',
    focusLandmark: 'head-neck',
    tags: ['skull', 'loomis-head', 'jaw', 'thirds'],
    prompts: {
      focusAnchor: 'CRANIAL THIRDS',
      s1: 'Set head oval tilt and center cross before anchoring neck tilt.',
      s2: 'Slice temporal ear flat on Loomis sphere; measure three facial thirds.',
      s3: 'Inspect brow ridge, zygomatic arch, and sharp mandible angle box.',
      s4: 'Lock front and side head planes over angled cylindrical neck.',
      s5: 'Connect dual SCM bands and rear trapezius wedge supporting skull weight.',
      s6: 'Peel facial surface to verify masseter hardness against temple shadow.',
      s7: 'Chisel angular heroic jawline plane overlapping neck shadow shape.',
    },
  }),
  makeSession({
    id: 'atelier-06',
    number: 6,
    unitId: 'unit-2-core',
    title: 'Bammes Rib Egg & Robo-Bean Twist',
    subtitle: 'Ribcage tilt opposed to Laocoön spine torque',
    poseId: 'laocoon-twist',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'torso',
    tags: ['ribcage', 'robo-bean', 'laocoon', 'torque'],
    prompts: {
      focusAnchor: 'ROBO-BEAN TORQUE',
      s1: 'Capture dramatic spiraling rib-to-pelvis rhythm across torso torsion.',
      s2: 'Seat Bammes upside-down thorax egg cleanly tilted above bucket pelvis.',
      s3: 'Trace inverted-V costal arch twisting away from pelvic ASIS points.',
      s4: 'Bridge thorax box to pelvis block with pinching oblique Robo-Bean.',
      s5: 'Compress external oblique bulge on squeezed side; lengthen rectus.',
      s6: 'Toggle X-Ray to study serratus teeth interlocking under latissimus wing.',
      s7: 'Amplify heroic chest plate flare against fiercely cinched waist twist.',
    },
  }),
  makeSession({
    id: 'atelier-07',
    number: 7,
    unitId: 'unit-2-core',
    title: 'Pelvis Bucket & Spine Compression',
    subtitle: 'C-curve slouch, sacral wedge, front chop',
    poseId: 'exhausted-slouch',
    cameraView: '2-point',
    defaultExaggerationStyle: 'powerhouse',
    focusLandmark: 'torso',
    tags: ['pelvis', 'slouch', 'spine', 'compression'],
    prompts: {
      focusAnchor: 'CHOPPED PELVIS',
      s1: 'Sweep bowed forward C-curve collapsing thorax forward over settled hips.',
      s2: 'Carve Proko front-chopped pelvis bucket cradling relaxed lumbar tilt.',
      s3: 'Follow tucked sacrum wedge and curved thoracic vertebrae bead chain.',
      s4: 'Squash anterior torso box depth while opening dorsal spine plane.',
      s5: 'Compress relaxed abdominal fat fold over tucked pubic bone lip.',
      s6: 'Check lower rib shadow collapsing cleanly onto soft abdominal cushion.',
      s7: 'Push heavy powerhouse slumped shoulder hunch and thick compressed torso.',
    },
  }),
  makeSession({
    id: 'atelier-08',
    number: 8,
    unitId: 'unit-2-core',
    title: 'Heroic Torso Armor & V-Taper',
    subtitle: 'Full chest shelf, rectus plates, obliques',
    poseId: 'heroic-power-stance',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'torso',
    tags: ['torso-armor', 'v-taper', 'heroic', 'pectorals'],
    prompts: {
      focusAnchor: 'TORSO ARMOR',
      s1: 'Drive fearless upward sternum thrust over planted wide stance.',
      s2: 'Set broad thorax egg tilted upward contrasting level grounded pelvis.',
      s3: 'Anchor flaring costal arch shelf and stout S-curved sternum plate.',
      s4: 'Construct deep heroic pectoral rib box above narrow waist cube.',
      s5: 'Pack overlapping chest plates, six-pack sheath, and oblique hip flanks.',
      s6: 'Reveal linea alba tendinous divisions cutting cleanly through Classic skin.',
      s7: 'Flare winged lats and armored pec shelf in bold Big-Medium-Small rhythm.',
    },
  }),

  // UNIT III (09-12): Shoulder Girdle & Arm Mechanics
  makeSession({
    id: 'atelier-09',
    number: 9,
    unitId: 'unit-3-shoulder',
    title: 'Clavicle Handlebar & Scapula Saddle',
    subtitle: 'Neutral collar suspension and rib glide',
    poseId: 'a-pose',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'shoulder',
    tags: ['clavicle', 'scapula', 'shoulder-girdle', 'a-pose'],
    prompts: {
      focusAnchor: 'CLAVICLE SADDLE',
      s1: 'Draw hanging arm rhythm cleanly suspended off sloped shoulder bar.',
      s2: 'Hook backward S-curve handlebar clavicles onto oval sternum pit.',
      s3: 'Track acromion bone shelf meeting triangular floating shoulder blade.',
      s4: 'Bridge cylindrical upper arms out from beveled torso shoulder socket.',
      s5: 'Cushion three-headed deltoid saddle cleanly draping humerus insertion.',
      s6: 'Blend skin over collarbone ridge showing sharp bone vs firm deltoid.',
      s7: 'Cap heroic cannonball shoulders seamlessly without breaking acromion pin.',
    },
  }),
  makeSession({
    id: 'atelier-10',
    number: 10,
    unitId: 'unit-3-shoulder',
    title: '2:1 Overhead Clavicle Lift',
    subtitle: 'Scapulohumeral rhythm above 90 degrees',
    poseId: 'victory-arms-raised',
    cameraView: '1-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'shoulder',
    tags: ['overhead', 'shrug', 'clavicle-lift', '2-1-ratio'],
    prompts: {
      focusAnchor: '2:1 CLAVICLE LIFT',
      s1: 'Sweep cheering arms upward tracing stretched latissimus armpit wall.',
      s2: 'Angle lifted handlebar clavicles 35 degrees up into tall V-yoke.',
      s3: 'Notice scapula bottom tips flaring outward under raised humerus heads.',
      s4: 'Tilt chest box upward exposing underside of raised chain-link arms.',
      s5: 'Stretch stretched pec strip sliding right underneath rotated deltoid hood.',
      s6: 'Check X-Ray armpit hollow framed cleanly by pec and lat tendons.',
      s7: 'Sweep soaring comic armpit arc and compressed bulging upper traps.',
    },
  }),
  makeSession({
    id: 'atelier-11',
    number: 11,
    unitId: 'unit-3-shoulder',
    title: 'Deltoid-Pec T-Junction & Humerus',
    subtitle: 'Overlapping forward reach and biceps wedge',
    poseId: 'adlocutio',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'shoulder',
    tags: ['t-junction', 'deltoid-pec', 'reach', 'adlocutio'],
    prompts: {
      focusAnchor: 'DELTOID-PEC T',
      s1: 'Aim reaching gesture axis strongly forward through extended fingertips.',
      s2: 'Anchor extended clavicle forward cleanly off foreshortened shoulder ball.',
      s3: 'Trace rotating humerus head nesting inside glenoid scapula cup.',
      s4: 'Foreshorten overlapping upper-arm cylinder rings toward viewer eye.',
      s5: 'Wedge deltoid tip neatly between biceps belly and triceps back.',
      s6: 'Sharpen critical T-junction line where pec slips beneath anterior deltoid.',
      s7: 'Exaggerate foreshortened overlapping cuff rings rushing toward gesture.',
    },
  }),
  makeSession({
    id: 'atelier-12',
    number: 12,
    unitId: 'unit-3-shoulder',
    title: 'Posterior Scapula Pull & Archers Draw',
    subtitle: 'Compression vs full bow extension',
    poseId: 'archer-full-draw',
    cameraView: '2-point',
    defaultExaggerationStyle: 'powerhouse',
    focusLandmark: 'shoulder',
    tags: ['archer', 'scapula', 'pull-stretch', 'back-muscles'],
    prompts: {
      focusAnchor: 'SCAPULA PULL',
      s1: 'Stretch bowstring vector cleanly opposing compressed rear draw elbow.',
      s2: 'Pinch drawing-side shoulder blade back toward spine, protract bow shoulder.',
      s3: 'Follow stretched rear humerus versus compressed bent elbow hinge.',
      s4: 'Align asymmetrical shoulder boxes cleanly around rigid thoracic spine.',
      s5: 'Squash rhomboid/trap cushions behind draw arm; stretch bow-side lats.',
      s6: 'Inspect Classic back skin crease gripping pinched medial scapula border.',
      s7: 'Render explosive comic draw-arm bulge versus whip-taut bow shoulder.',
    },
  }),

  // UNIT IV (13-16): Forearm, Elbow & 3-Method Hands
  makeSession({
    id: 'atelier-13',
    number: 13,
    unitId: 'unit-4-arm-hand',
    title: 'Ulna Ridge & Radius X-Cross',
    subtitle: 'Pronation crossover and fist guard geometry',
    poseId: 'orthodox-boxing-guard',
    cameraView: '2-point',
    handGestureLeft: 'fist',
    handGestureRight: 'fist',
    defaultExaggerationStyle: 'powerhouse',
    focusLandmark: 'arm-hand',
    tags: ['radius-ulna', 'pronation', 'fist', 'forearm'],
    prompts: {
      focusAnchor: 'RADIUS X-OVER',
      s1: 'Snap protective guard zig-zag tightly shielding jawline height.',
      s2: 'Keep straight ulna hinge ridge locked from elbow tip to pinky.',
      s3: 'Trace pronating radius crossing diagonally over ulna toward thumb.',
      s4: 'Twist forearm chain-link ellipse perpendicular to upper-arm ring.',
      s5: 'Hook sweeping brachioradialis bridge twisting over elbow crevice.',
      s6: 'Mark hard olecranon tip transitioning softly into bulging flexor mass.',
      s7: 'Push tapered Popeye-like powerhouse forearm wedge into compact fist box.',
    },
  }),
  makeSession({
    id: 'atelier-14',
    number: 14,
    unitId: 'unit-4-arm-hand',
    title: 'Palm Box & 1/2-1/4-1/4 Phalanges',
    subtitle: 'Open palm anatomical box and tendon fans',
    poseId: 'creation-of-adam',
    cameraView: '3-point',
    handGestureLeft: 'open',
    handGestureRight: 'open',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'arm-hand',
    tags: ['palm-box', 'fingers', 'phalanges', 'open-hand'],
    prompts: {
      focusAnchor: '1/2 · 1/4 · 1/4',
      s1: 'Flow graceful wrist extension downward into tapering open fingers.',
      s2: 'Block palm bevel box first, leaving thumb wedged off radial side.',
      s3: 'Curve arched knuckle bridge highest along middle metacarpal ray.',
      s4: 'Divide finger lengths sharply at 1/2, 1/4, and final 1/4 distal joints.',
      s5: 'Fan subtle extensor tendons across dorsal palm box and radial snuffbox.',
      s6: 'Verify curved palm crease and soft padded fingertip pads over X-Ray.',
      s7: 'Accentuate elegant heroic wrist step and expressive fanning silhouette.',
    },
  }),
  makeSession({
    id: 'atelier-15',
    number: 15,
    unitId: 'unit-4-arm-hand',
    title: 'Elbow Squeeze vs. Pinch Hand',
    subtitle: 'Flexor bulge, extensor flat, pinch silhouette',
    poseId: 'creation-of-adam',
    cameraView: '2-point',
    handGestureLeft: 'pinch',
    handGestureRight: 'pinch',
    defaultExaggerationStyle: 'slender-stylized',
    focusLandmark: 'arm-hand',
    tags: ['elbow', 'pinch', 'flexors', 'tendon'],
    prompts: {
      focusAnchor: 'ELBOW CONTOUR',
      s1: 'Contrast languid arm drape against crisp pinched finger rhythm.',
      s2: 'Place radial thumb oval opposing arched index mitten pinch wedge.',
      s3: 'Spot twin epicondyle bone knobs flanking clean hinge olecranon.',
      s4: 'Box pinched fingers cleanly like articulated tapered clay wedges.',
      s5: 'Contrast active thenar thumb pad pull against slackened forearm back.',
      s6: 'Keep dorsal forearm bone border straight, reserving fullness on flexors.',
      s7: 'Carve razor-clean stylized tendon snap right below delicate wrist pinch.',
    },
  }),
  makeSession({
    id: 'atelier-16',
    number: 16,
    unitId: 'unit-4-arm-hand',
    title: 'Pointing Gesture & Forearm Taper',
    subtitle: 'Cylindrical wrist bevel and index pointer',
    poseId: 'adlocutio',
    cameraView: '2-point',
    handGestureLeft: 'relaxed',
    handGestureRight: 'point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'arm-hand',
    tags: ['point', 'hand', 'mitten', 'wrist'],
    prompts: {
      focusAnchor: 'MITTEN + POINTER',
      s1: 'Shoot clear pointing thrust straight past forearm cylinder centerline.',
      s2: 'Group curled ring/pinky as single oval mitten freeing index pointer.',
      s3: 'Align long pointed index bone cleanly down flat radial palm ridge.',
      s4: 'Taper chain-link cylinders cleanly down into crisp trapezoidal wrist.',
      s5: 'Tuck bulbous extensor wad close to elbow, flattening toward wrist tendons.',
      s6: 'Trace wrist flexor tendons vanishing neatly beneath curved heel of hand.',
      s7: 'Snap iconic comic index silhouette contrasting curled finger mitten mass.',
    },
  }),

  // UNIT V (17-20): Pelvis, Legs & 4-Part 3D Foot
  makeSession({
    id: 'atelier-17',
    number: 17,
    unitId: 'unit-5-leg-foot',
    title: 'Femur Q-Angle & Hip Lean',
    subtitle: 'Inward femur slope and locked stance',
    poseId: 'casual-hip-lean',
    cameraView: '1-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'leg-foot',
    tags: ['femur', 'q-angle', 'hip-lean', 'thigh'],
    prompts: {
      focusAnchor: 'FEMUR Q-ANGLE',
      s1: 'Sweep hip-cocked weight curve dropping down through planted shin.',
      s2: 'Angulate pelvic bucket steeply sideward while bracing straight leg.',
      s3: 'Angle femur shafts sharply inward toward patella above vertical shin.',
      s4: 'Interlock tapered cylindrical thigh volume cleanly into blocky knee cap.',
      s5: 'Pull sartorius diagonal strap wrapping from ASIS crest to inner knee.',
      s6: 'Blend Classic skin showing straight outer IT band against quad bulge.',
      s7: 'Exaggerate high-outside-low-inside rhythmic curves along strong thigh.',
    },
  }),
  makeSession({
    id: 'atelier-18',
    number: 18,
    unitId: 'unit-5-leg-foot',
    title: 'Chain-Link Leg Curves & Balance',
    subtitle: 'Straight-vs-curved rhythm in single-leg hold',
    poseId: 'crane-kick-balance',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'leg-foot',
    tags: ['chain-link', 'leg-rhythm', 'crane-kick', 'balance'],
    prompts: {
      focusAnchor: 'CHAIN-LINK LEGS',
      s1: 'Lock vertical plumb down supporting leg opposing coiled raised knee.',
      s2: 'Seat raised pelvis hinge level so standing femur balances trunk weight.',
      s3: 'Check raised patella and fibular head sliding below flexed thigh.',
      s4: 'Stack perpendicular oval hoops gripping flexed calf behind tucked thigh.',
      s5: 'Flex hamstring rear curve bulging taut above pinched popliteal crease.',
      s6: 'Identify exposed anterior shin crest staying bone-hard to ground.',
      s7: 'Contrast whip-straight shin edge against surging calf diamond curve.',
    },
  }),
  makeSession({
    id: 'atelier-19',
    number: 19,
    unitId: 'unit-5-leg-foot',
    title: 'Dynamic Sprint Drive & Calf Curves',
    subtitle: 'High-low gastrocnemius asymmetrical sweep',
    poseId: 'sprint-mid-stride',
    cameraView: '2-point',
    defaultExaggerationStyle: 'powerhouse',
    focusLandmark: 'leg-foot',
    tags: ['sprint', 'calf', 'gastrocnemius', 'stride'],
    prompts: {
      focusAnchor: 'CALF OFFSET',
      s1: 'Launch explosive diagonal drive connecting rear toe up through crown.',
      s2: 'Tilt sprinter thorax forward forty degrees balancing counter-swung arms.',
      s3: 'Align long Achilles tendon shaft rising diagonally toward knee pit.',
      s4: 'Twist cylindrical thigh blocks sharply past compressed sprinter pelvis.',
      s5: 'Place outer calf muscle higher than lower medial gastrocnemius head.',
      s6: 'Peel rear calf to spot crisp Achilles cord piercing heel block.',
      s7: 'Drive dynamic speed-wedge curves along sprinter quads and calves.',
    },
  }),
  makeSession({
    id: 'atelier-20',
    number: 20,
    unitId: 'unit-5-leg-foot',
    title: '3-Circle Ankle & 4-Part 3D Foot Wedge',
    subtitle: 'High-inner malleolus, heel block, arch wedge',
    poseId: 'reaching-skyward',
    cameraView: '3-point',
    defaultExaggerationStyle: 'slender-stylized',
    focusLandmark: 'leg-foot',
    tags: ['foot-wedge', 'malleolus', 'ankle', 'tiptoe'],
    prompts: {
      focusAnchor: '4-PART FOOT',
      s1: 'Stretch soaring tiptoe reach chaining ankle straight into extended toes.',
      s2: 'Assemble four-part foot wedge: heel, arch bridge, forefoot pad, toes.',
      s3: 'Mark inner ankle bone sitting visibly higher than lower outer malleolus.',
      s4: 'Bevel sloped triangular top plane meeting flat plantar sole wedge.',
      s5: 'Wrap tibialis tendon diagonally across ankle bend toward medial arch.',
      s6: 'Check soft sole heel pad bulging cleanly beneath rigid heel bone.',
      s7: 'Sweep razor-graceful arched instep tapering down into poised forefoot.',
    },
  }),

  // UNIT VI (21-24): Full-Figure Master Studies
  makeSession({
    id: 'atelier-21',
    number: 21,
    unitId: 'unit-6-master',
    title: 'Master I · Classical Contrapposto Sheet',
    subtitle: 'Complete 7-stage marble study to stylized folio',
    poseId: 'contrapposto',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'full',
    tags: ['master-study', 'contrapposto', 'classical', 'sheet'],
    prompts: {
      focusAnchor: 'CLASSICAL MASTER',
      s1: 'Capture timeless grace line before dropping a single anatomy detail.',
      s2: 'Balance eight-head proportions cleanly over opposing hip and shoulder tilt.',
      s3: 'Place every classical landmark—pit, ASIS, knee, inner ankle—along plumb.',
      s4: 'Turn torso and pelvis boxes cleanly in subtle sculptural three-quarter.',
      s5: 'Soften passive limb cushions while tightening loaded hip glute and quad.',
      s6: 'Use Classic ↔ Écorché peel to sculpt subtle bone-soft edge variety.',
      s7: 'Polish final heroic classical sweep ready for standalone folio export.',
    },
  }),
  makeSession({
    id: 'atelier-22',
    number: 22,
    unitId: 'unit-6-master',
    title: 'Master II · Discobolus Coiled Spiral',
    subtitle: 'Full-body spiral spring torsion and mass',
    poseId: 'discobolus',
    cameraView: '2-point',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'full',
    tags: ['discobolus', 'spiral', 'master-study', 'torsion'],
    prompts: {
      focusAnchor: 'SPIRAL SPRING',
      s1: 'Wind giant C-coil momentum sweeping backward hand through planted heel.',
      s2: 'Twist simplified ribcage egg steeply off forward-planted pelvis bucket.',
      s3: 'Trace strained diagonal lumbar spine connecting twisted thoracic cage.',
      s4: 'Opposing three-quarter boxes lock foreshortened thigh against coiled chest.',
      s5: 'Stretch stretched serratus/oblique wall opposite squeezed torso flank.',
      s6: 'Inspect X-Ray tension muscles winding cleanly along every skeletal lever.',
      s7: 'Unleash dramatic coiled comic silhouette poised cleanly on invariant pins.',
    },
  }),
  makeSession({
    id: 'atelier-23',
    number: 23,
    unitId: 'unit-6-master',
    title: 'Master III · Combat Rising Uppercut',
    subtitle: 'Powerhouse torque, fist pronation, hip snap',
    poseId: 'rising-uppercut',
    cameraView: '2-point',
    handGestureLeft: 'fist',
    handGestureRight: 'fist',
    defaultExaggerationStyle: 'powerhouse',
    focusLandmark: 'full',
    tags: ['uppercut', 'combat', 'powerhouse', 'master-study'],
    prompts: {
      focusAnchor: 'KINETIC TORQUE',
      s1: 'Fire ascending force whip launching off rear toe into punching knuckles.',
      s2: 'Compress crouching ribcage upward sharply over counter-turned hips.',
      s3: 'Align twisting wrist radius snapping clean vertical punch line upward.',
      s4: 'Lock deep overlapping arm cylinders tightly against raised chin guard.',
      s5: 'Expand explosive shoulder cap and roaring anterior deltoid thrust.',
      s6: 'Check Classic shading tearing crisp highlights over dense punching trap.',
      s7: 'Push massive powerhouse forearms and chest shelf in impact silhouette.',
    },
  }),
  makeSession({
    id: 'atelier-24',
    number: 24,
    unitId: 'unit-6-master',
    title: 'Master IV · Heroic Landing Masterpiece',
    subtitle: 'Three-point extreme compression & V-heroics',
    poseId: 'superhero-landing',
    cameraView: '3-point',
    handGestureLeft: 'fist',
    handGestureRight: 'open',
    defaultExaggerationStyle: 'heroic-v',
    focusLandmark: 'full',
    tags: ['superhero-landing', '3-point', 'heroic', 'capstone'],
    prompts: {
      focusAnchor: 'CAPSTONE LANDING',
      s1: 'Drive ground-shattering triangle action planting fist beside knee.',
      s2: 'Stack foreshortened cranium, crouched egg ribcage, and deep bucket pelvis.',
      s3: 'Spot compressed rib margin kissing bent thigh and planted knuckle.',
      s4: 'Render overlapping foreshortened torso box and dramatic 3-point knee wedge.',
      s5: 'Pack dense bunched deltoid, crouched quad, and ground-braced triceps.',
      s6: 'Sweep Classic ↔ Écorché slider across bunched three-point anatomy.',
      s7: 'Crown full seven-stage mastery with fearless comic Big-Medium-Small punch.',
    },
  }),
];

export const ATELIER_UNITS: readonly AtelierUnitSpec[] = [
  {
    id: 'unit-1-foundations',
    number: 'UNIT I',
    title: 'Proportions & Line of Action',
    subtitle: 'Loomis 8-head canon, contrapposto S-flow, Male/Female contrast & 3/4 turnaround',
    sessionIds: ['atelier-01', 'atelier-02', 'atelier-03', 'atelier-04'],
  },
  {
    id: 'unit-2-core',
    number: 'UNIT II',
    title: 'Head, Thorax & Pelvis Core',
    subtitle: 'Facial thirds, Bammes ribcage egg, chopped pelvis bucket & Robo-Bean twist',
    sessionIds: ['atelier-05', 'atelier-06', 'atelier-07', 'atelier-08'],
  },
  {
    id: 'unit-3-shoulder',
    number: 'UNIT III',
    title: 'Shoulder Girdle & Arm Mechanics',
    subtitle: 'Handlebar clavicles, 2:1 overhead lift, deltoid-pec T-junction & scapula pull',
    sessionIds: ['atelier-09', 'atelier-10', 'atelier-11', 'atelier-12'],
  },
  {
    id: 'unit-4-arm-hand',
    number: 'UNIT IV',
    title: 'Forearm, Elbow & 3-Method Hands',
    subtitle: 'Ulna ridge, radius X-over, palm box, 1/2-1/4-1/4 phalanges & oval mittens',
    sessionIds: ['atelier-13', 'atelier-14', 'atelier-15', 'atelier-16'],
  },
  {
    id: 'unit-5-leg-foot',
    number: 'UNIT V',
    title: 'Pelvis, Legs & 4-Part 3D Foot',
    subtitle: 'Femur Q-angle, chain-link leg rhythms, asymmetrical calves & ankle/foot wedges',
    sessionIds: ['atelier-17', 'atelier-18', 'atelier-19', 'atelier-20'],
  },
  {
    id: 'unit-6-master',
    number: 'UNIT VI',
    title: 'Full-Figure Master Studies',
    subtitle: 'Synthesizing all 7 stages from Stick gesture to Realistic Classic Male & Heroic sheet',
    sessionIds: ['atelier-21', 'atelier-22', 'atelier-23', 'atelier-24'],
  },
];

const SESSION_MAP = new Map<string, AtelierSessionSpec>(
  ATELIER_SESSIONS.map((s) => [s.id, s])
);

const UNIT_MAP = new Map<string, AtelierUnitSpec>(
  ATELIER_UNITS.map((u) => [u.id, u])
);

export function getAtelierSessionById(
  id: string
): AtelierSessionSpec | undefined {
  return SESSION_MAP.get(id);
}

export function getAtelierUnitById(
  id: string
): AtelierUnitSpec | undefined {
  return UNIT_MAP.get(id);
}

export function buildAtelierStage3DConfig(
  session: AtelierSessionSpec,
  stage: AtelierStageNumber,
  options?: {
    femaleComparison?: boolean;
    stage6XRayBlend?: number;
    stage6SideBySide?: boolean;
    exaggerationStyle?: AtelierExaggerationStyle;
  }
): AtelierStage3DConfig {
  const female = Boolean(options?.femaleComparison);
  const xrayPct = Math.max(
    0,
    Math.min(100, options?.stage6XRayBlend ?? 45)
  );
  const exStyle =
    options?.exaggerationStyle ?? session.defaultExaggerationStyle;
  const resolvedPoseId =
    stage === 7 &&
    (session.poseId === 'neutral-standing' || session.poseId === 'a-pose')
      ? 'heroic-power-stance'
      : session.poseId;

  const base = {
    poseId: resolvedPoseId,
    cameraView: session.cameraView,
    cameraFocusTarget: session.focusLandmark,
    ...(session.handGestureLeft ? { handGestureLeft: session.handGestureLeft } : {}),
    ...(session.handGestureRight ? { handGestureRight: session.handGestureRight } : {}),
    drawingStyle: 'off' as const,
    constructiveMode: 'off' as const,
    notanEnabled: false,
  };

  switch (stage) {
    case 1:
      return {
        ...base,
        primaryModelId: female ? 'female' : 'classic',
        primaryFinish: 'ivory',
        primarySurfaceOpacity: 0.72,
        primaryShaderMode: 'gesso-wash',
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        constructiveMode: 'off',
        showHeadRuler: false,
      };
    case 2:
      return {
        ...base,
        primaryModelId: female ? 'female' : 'classic',
        primaryFinish: 'ivory',
        primarySurfaceOpacity: 0.34,
        primaryShaderMode: 'gesso-wash',
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        constructiveMode: 'overlay',
        showHeadRuler: false,
      };
    case 3:
      return {
        ...base,
        primaryModelId: 'skeleton',
        primaryFinish: 'ivory',
        primarySurfaceOpacity: 1,
        primaryShaderMode: 'ivory-bone',
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        constructiveMode: 'off',
        showHeadRuler: false,
      };
    case 4:
      return {
        ...base,
        primaryModelId: 'mannequin-2',
        primaryFinish: 'ivory',
        primarySurfaceOpacity: 0.65,
        primaryShaderMode: 'gesso-wash',
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        constructiveMode: 'only',
        showHeadRuler: false,
      };
    case 5:
      return {
        ...base,
        primaryModelId: 'z-anatomy',
        primaryFinish: 'classic',
        primarySurfaceOpacity: 1,
        primaryShaderMode: 'off',
        zAnatomyClayBlend: 0,
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        zAnatomyPreset: 'prime-movers',
        showHeadRuler: false,
      };
    case 6:
      // Single-rig z-anatomy smoothly interpolates Warm Clay (#DFCBB0) <-> 6-Color Functional
      // eliminating overlapping cross-rig double hands cleanly.
      return {
        ...base,
        primaryModelId: 'z-anatomy',
        primaryFinish: 'classic',
        primarySurfaceOpacity: 1,
        primaryShaderMode: 'off',
        zAnatomyClayBlend: Number(Math.max(0, Math.min(1, 1 - xrayPct / 100)).toFixed(2)),
        primaryProportions: { ...DEFAULT_FIGURE_PROPORTIONS },
        ...(options?.stage6SideBySide
          ? { sideBySideModelId: female ? 'female' : 'mannequin-3' }
          : {}),
        zAnatomyPreset: 'full',
        showHeadRuler: false,
      };
    case 7: {
      const proportions =
        exStyle === 'powerhouse'
          ? {
              headScale: 0.9,
              shoulderWidth: 1.24,
              torsoLength: 1.0,
              hipWidth: 1.08,
              limbLength: 1.02,
              bodyMass: { athletic: 0.72, soft: 0.48, slender: 0 },
            }
          : exStyle === 'slender-stylized'
            ? {
                headScale: 0.88,
                shoulderWidth: 0.96,
                torsoLength: 1.08,
                hipWidth: 0.92,
                limbLength: 1.16,
                bodyMass: { ...BODY_MASS_PRESETS.slender.bodyMass },
              }
            : {
                ...PROPORTION_PRESETS.heroic.proportions,
                bodyMass: { ...BODY_MASS_PRESETS.athletic.bodyMass },
              };
      return {
        ...base,
        primaryModelId: 'mannequin-3',
        primaryFinish: 'classic',
        primarySurfaceOpacity: 1,
        primaryShaderMode: 'clay-heroic',
        primaryProportions: proportions,
        showHeadRuler: false,
      };
    }
  }
}

export function computeAtelierRegionalCameraView(
  session: AtelierSessionSpec,
  stage: AtelierStageNumber,
  poseBridge: PoseBridge | null
): CameraViewState {
  const preset = CAMERA_PRESETS[session.cameraView];
  const fallback: CameraViewState = {
    position: [preset.position[0], preset.position[1], preset.position[2]],
    target: [preset.target[0], preset.target[1], preset.target[2]],
  };
  if (stage <= 2 || session.focusLandmark === 'full' || !poseBridge) {
    return fallback;
  }

  const dx = preset.position[0] - preset.target[0];
  const dy = (preset.position[1] - preset.target[1]) * 0.45;
  const dz = preset.position[2] - preset.target[2];
  const len = Math.max(0.01, Math.hypot(dx, dy, dz));
  const dir: Vec3Tuple = [dx / len, dy / len, dz / len];

  const frameAt = (target: Vec3Tuple, dist: number): CameraViewState => ({
    position: [
      target[0] + dir[0] * dist,
      target[1] + dir[1] * dist + 0.08,
      target[2] + dir[2] * dist,
    ],
    target,
  });

  const mid = (a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple => [
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5,
    (a[2] + b[2]) * 0.5,
  ];

  const getB = (name: string): Vec3Tuple | null =>
    poseBridge.getBoneWorldPosition(name);

  if (session.focusLandmark === 'arm-hand') {
    const torsoCenter = getB('spine_02') ?? getB('pelvis') ?? [0, 1, 0];
    if (session.number >= 14) {
      const wrist = getB('hand_r');
      const tip = getB('middle_03_r');
      const target = wrist && tip ? mid(wrist, tip) : wrist;
      if (target) {
        const ax = target[0] - torsoCenter[0];
        const az = target[2] - torsoCenter[2];
        const aLen = Math.max(0.01, Math.hypot(ax, az));
        const viewDir: Vec3Tuple = [
          (ax / aLen) * 0.55 + 0.15,
          0.32,
          (az / aLen) * 0.55 + 0.72,
        ];
        const vLen = Math.max(0.01, Math.hypot(viewDir[0], viewDir[1], viewDir[2]));
        const uDir: Vec3Tuple = [viewDir[0] / vLen, viewDir[1] / vLen, viewDir[2] / vLen];
        return {
          position: [
            target[0] + uDir[0] * 0.68,
            target[1] + uDir[1] * 0.68,
            target[2] + uDir[2] * 0.68,
          ],
          target,
        };
      }
    } else {
      const elbow = getB('lowerarm_l');
      const wrist = getB('hand_l');
      const target = elbow && wrist ? mid(elbow, wrist) : elbow;
      if (target) {
        const ax = target[0] - torsoCenter[0];
        const az = target[2] - torsoCenter[2];
        const aLen = Math.max(0.01, Math.hypot(ax, az));
        const viewDir: Vec3Tuple = [
          (ax / aLen) * 0.5 + 0.12,
          0.26,
          (az / aLen) * 0.5 + 0.82,
        ];
        const vLen = Math.max(0.01, Math.hypot(viewDir[0], viewDir[1], viewDir[2]));
        const uDir: Vec3Tuple = [viewDir[0] / vLen, viewDir[1] / vLen, viewDir[2] / vLen];
        return {
          position: [
            target[0] + uDir[0] * 0.96,
            target[1] + uDir[1] * 0.96,
            target[2] + uDir[2] * 0.96,
          ],
          target,
        };
      }
    }
  } else if (session.focusLandmark === 'leg-foot') {
    if (session.number >= 19) {
      const ankle = getB('foot_l');
      const ball = getB('ball_l');
      const target = ankle && ball ? mid(ankle, ball) : ankle;
      if (target) {
        return {
          position: [target[0] + 0.48, target[1] + 0.24, target[2] + 0.68],
          target,
        };
      }
    } else {
      const thigh = getB('thigh_l');
      const ankle = getB('foot_l');
      if (thigh && ankle) return frameAt(mid(thigh, ankle), 1.95);
    }
  } else if (session.focusLandmark === 'head-neck') {
    const head = getB('Head');
    if (head) {
      return {
        position: [head[0] + 0.42, head[1] + 0.16, head[2] + 1.02],
        target: [head[0], head[1] + 0.04, head[2]],
      };
    }
  } else if (session.focusLandmark === 'shoulder') {
    const spine3 = getB('spine_03');
    if (spine3) return frameAt(spine3, 2.45);
  } else if (session.focusLandmark === 'torso') {
    const spine2 = getB('spine_02');
    if (spine2) return frameAt(spine2, 2.45);
  }

  return fallback;
}
