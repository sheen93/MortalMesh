import type { CodexChapterId, CodexLessonModule } from '@/types/codex';

export const CODEX_LESSONS: Record<CodexChapterId, CodexLessonModule> = {
  'ch-01': {
    chapterId: 'ch-01',
    step1Concept: {
      hook: 'Every lifelike drawing fails at the outline unless you stack three distinct edge weights around solid forms.',
      coreLaw: 'Sharp edges mark Hard bones under skin, medium edges mark Firm tense muscles, and soft blurred contours reveal Soft relaxed tissue & fat cushions.',
      threeLayers: {
        layer1Armature: 'Pin 28 bony GPS landmarks and red/blue cylinder tubes lock the figure height, ground contact, and gravity plumb line.',
        layer2Muscles: 'Fused cylindrical masses wrap bone shafts with directional flexor/extensor tension.',
        layer3SkinFat: 'Soft subcutaneous cushions bridge bony crevices (pelvic waist, infrapatellar fat pad, palm heel) so lines breathe.',
      },
      visualTakeaway: 'Squint at the silhouette first: only 15% of contours deserve Hard dark edges—usually directly over exposed bone.',
      defaultPlateStep: 4,
    },
    step2Mechanics: {
      title: 'Three-Edge Value & Depth Scale',
      schematicId: 'edge-hierarchy',
      clinicalSummary: 'Depth rings and contour hardness separate foreground limbs from receding masses without cluttering interior anatomy.',
      romBadges: [
        { label: 'Hard Edge', value: 'Bone < 3mm', tone: 'bone' },
        { label: 'Firm Edge', value: 'Active Muscle', tone: 'flexor' },
        { label: 'Soft Edge', value: 'Fat / Relaxed', tone: 'fat' },
      ],
      scrubberPrompt: 'Scrub Depth / Surface Bias from 0 to 100% to separate foreground Bone-Hard landmarks from receding Soft planes.',
    },
    step3States: {
      title: 'Edge Hardness Across Tissue States',
      edgeRule: {
        hard: 'Subcutaneous Bone: clavicle, spine ridge, kneecap, ankle malleoli, elbow point.',
        firm: 'Contracted Muscle Belly: peaked bicep, tight calf head, flared lat wing.',
        soft: 'Relaxed Belly & Fat Pad: slack quadriceps, pectoral fold at lift, cheek/fat pillows.',
      },
      movers: [
        {
          name: 'Calf Trio (Gastrocnemius)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Push',
          neutral: 'Long teardrop mass hanging high outside and lower inside behind tibia.',
          contracted: 'Crisp Firm diamond step pops clear above Achilles cord on tiptoe load.',
          stretched: 'Flattened soft taper sweeping cleanly into heel wedge on dorsiflexion.',
        },
        {
          name: 'Biceps Brachii',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Fold',
          neutral: 'Smooth tapered egg between shoulder cap and forearm crease.',
          contracted: 'Firm bulging sphere with sharp brachialis wedge biting beneath.',
          stretched: 'Long ribbon contour flattening down into the antecubital pit.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Contrapposto Stance',
          stackOrder: 'Weight-leg Tibia Shin (Hard) -> Knee Patella (Hard) -> Relaxed Thigh Fat Fold (Soft)',
          quickFix: 'Soften the non-weight hip contour so the standing leg reads locked and load-bearing.',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Coloring-Book Equal Contour vs Ranked Three-Edge Tension',
      trapSymptom: 'Symmetrical, dead-vertical silhouette where hairline stiffness treats bone and belly fat with identical ink pressure.',
      trapCause: 'Drawing an unbroken wire outline around both legs and ribcage erases weight transfer and compression.',
      surgicalFix: 'Shift weight onto one heel, counter-tilt ribcage against pelvis, and sharpen ONLY loaded bony corners.',
      trapPoseDelta: { pelvis: [0, 0, 0], spine_02: [4, 0, 0], Head: [-2, 0, 0] },
      fixPoseDelta: { pelvis: [0, 14, -8], spine_02: [10, -10, 6], Head: [4, 6, -4] },
      trapVisualNote: 'Broken: Symmetrical standing plank with flat vertical contour.',
      fixVisualNote: 'Fixed: Compressed loaded hip, elongated stretch flank, ranked Hard/Firm/Soft weight.',
    },
    step5Palpation: {
      title: '30s Elbow-to-Forearm Edge Check',
      durationSec: 30,
      bodyCue: 'Tap your bony elbow tip (olecranon), squeeze your forearm belly, then pinch the soft pad near your inner wrist.',
      feelWhat: 'Notice the instant transition from Hard knockable bone -> Firm tense cord -> yielding Soft pad.',
      labBridgeLine: 'Take that three-tier ink hierarchy straight to the Pad: ink Hard bone pins first, Firm muscle second, Soft fat bridges last.',
      missionChecklist: [
        'Toggle Layer Steps 1..4 to verify bone-to-skin hierarchy',
        'Sketch Hard vs Soft contours over the loaded stance leg',
      ],
    },
  },

  'ch-02': {
    chapterId: 'ch-02',
    step1Concept: {
      hook: 'Every limb behaves like hardware plumbing—name the joint mechanical class first and impossible twists vanish forever.',
      coreLaw: 'Ball-and-socket hips/shoulders orbit in 3 axes; hinge elbows/knees bend on 1 clean door-pin; forearm pivot crosses bone shafts.',
      threeLayers: {
        layer1Armature: 'Spherical caps mark ball-and-socket shoulders & hips; beveled pin-hinges mark knees & elbows.',
        layer2Muscles: 'Flexor wedges line the concave fold; extensor ribbons bridge over the convex bony peak.',
        layer3SkinFat: 'Crossed compression creases only appear across the flexor inside of an active hinge.',
      },
      visualTakeaway: 'Never force a 1-axis hinge knee or elbow to twist axially—twist must originate at the proximal hip or forearm pivot.',
      defaultPlateStep: 2,
    },
    step2Mechanics: {
      title: 'Synovial Joint Mechanical Dictionary',
      schematicId: 'synovial-joints-rom',
      clinicalSummary: 'Color-coded clinical cues reveal hinge pin axes, ball sockets, saddle wrists, and saddle-glide condyles in live 3D.',
      romBadges: [
        { label: 'Shoulder Ball', value: '180 deg / 3-Axis', tone: 'stabilizer' },
        { label: 'Elbow Hinge', value: '0-145 deg / 1-Axis', tone: 'flexor' },
        { label: 'Radioulnar Pivot', value: '165 deg / Twist', tone: 'spiral' },
      ],
      scrubberPrompt: 'Scrub Hinge & Arc Curl to close the forearm toward the upper arm and inspect how mechanical overlap stacks.',
    },
    step3States: {
      title: 'Mechanical Compression Across Hinge Arcs',
      edgeRule: {
        hard: 'Olecranon Point & Humeral Epicondyles lock visibly whenever the hinge closes past 75 degrees.',
        firm: 'Brachioradialis Ridge fires along the top hinge crest like a coiled door spring.',
        soft: 'Elbow Antecubital Fold pinches softly across the compressed flexor pit.',
      },
      movers: [
        {
          name: 'Brachioradialis (Hinge Clasp)',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Lock Clasp',
          neutral: 'Long diagonal clasp connecting lower humerus shaft to thumb-side styloid.',
          contracted: 'Taut tent-ridge locking over the biceps belly cleanly during mid-curl.',
          stretched: 'Flat strap merging into outer arm silhouette when elbow locks 0 degrees.',
        },
        {
          name: 'Triceps (Horseshoe + Cord)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Hinge Open',
          neutral: 'Soft flat ribbon draped behind the upper arm into flat tendon sheet.',
          contracted: 'Razor horseshoe ridge flanking the flattened distal tendon sheet.',
          stretched: 'Taut skin-hugging cable wrapped tightly around flexed elbow tip.',
        },
      ],
      overlapStacks: [
        {
          pose: '90-Degree Hammer Curl',
          stackOrder: 'Forearm Wedge (Front) -> Brachioradialis Tent -> Biceps Belly (Pressed Under) -> Hard Olecranon Point',
          quickFix: 'Draw the forearm overlapping IN FRONT OF the biceps sphere, never cut the forearm at the crease line.',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Broken Rubber-Hose Elbow vs Locked Pin Hinge',
      trapSymptom: 'Forearm twists awkwardly laterally out of the elbow hinge without rotating at shoulder or wrist.',
      trapCause: 'Ignoring that the ulna forms a rigid wrench grip around the humerus trochlea, forbidding side-tilt.',
      surgicalFix: 'Drive pure flexion around the hinge pin (`lowerarm_r.x`) and keep wrist twist synchronized with forearm pronation.',
      trapPoseDelta: { lowerarm_r: [12, 0, 0], hand_r: [0, 0, 5] },
      fixPoseDelta: { lowerarm_r: [95, 70, 0], hand_r: [-10, 0, -18] },
      trapVisualNote: 'Broken: Flat open rubber tube lacking hinge fold or forearm pronation.',
      fixVisualNote: 'Fixed: Crisp 95-deg hinge curl + 70-deg radioulnar twist overlapping cleanly.',
    },
    step5Palpation: {
      title: '30s Elbow Pit & Hinge Pin Test',
      durationSec: 30,
      bodyCue: 'Bend your elbow slowly to 90 degrees while pinching both bumpy condyles on either side of the elbow joint.',
      feelWhat: 'Notice the condyle line stays steady as a fixed axle while your forearm swings strictly forward in a single arc.',
      labBridgeLine: 'Inspect all 4 turntable views in Practice Lab and sketch hinge cylinders that maintain crisp axle alignment.',
      missionChecklist: [
        'Snap Front -> Right -> Top to inspect forearm-over-bicep overlap',
        'Draw mechanical hinge cylinder caps along all 4 turnaround panels',
      ],
    },
  },

  'ch-03': {
    chapterId: 'ch-03',
    step1Concept: {
      hook: 'Memorizing muscles without skeletal landmarks is painting wallpaper onto thin air—28 surface bony pins anchor every rhythm.',
      coreLaw: 'Where bone kisses skin directly (Pins 1–28), tissue cannot shift freely; treat these subcutaneous anchors as unyielding GPS stations.',
      threeLayers: {
        layer1Armature: '28 numbered red/gold GPS dots pinpoint sternum notch, C7 vertebrae, ASIS pelvic horns, acromions, knee patella, and ankles.',
        layer2Muscles: 'Muscle bellies always stretch from one fixed pin cluster to the next mobile lever arm.',
        layer3SkinFat: 'Skin dimples form over fixed pins when surrounding fat swells (Pins 16–17 sacral Venus dimples).',
      },
      visualTakeaway: 'Never guess limb length or twist—triangulate between Sternal Pit (#5), Shoulder Shelves (#8–9), and Hip Horns (#14–15).',
      defaultPlateStep: 1,
    },
    step2Mechanics: {
      title: '28 Subcutaneous Skeletal Landmarks Map',
      schematicId: '28-pins-map',
      clinicalSummary: 'Balanced symmetrical anchor stations organize Front torso/pelvis triangles, Back spine dimples, and Distal extremity steps.',
      romBadges: [
        { label: 'Core & Torso', value: 'Pins #1-20', tone: 'bone' },
        { label: 'Elbow & Wrist', value: 'Pins #21-24', tone: 'stabilizer' },
        { label: 'Knee & Ankle', value: 'Pins #25-28', tone: 'flexor' },
      ],
      scrubberPrompt: 'Scrub Torso Shift to test how Ribcage Pins (#5, #8, #9) counter-tilt smoothly against Pelvic Horns (#14, #15).',
    },
    step3States: {
      title: 'How Pins Switch From Bump to Dimple',
      edgeRule: {
        hard: 'Convex Bumps: C7 neck knob (#13), Patella (#25), Iliac ASIS (#14-15) in lean figures.',
        firm: 'Tension Anchors: Acromion ridge (#8-9) sharpens whenever Deltoid pulls outward.',
        soft: 'Inverted Dimples: PSIS Sacral Dimples (#16-17) carve inward where tight fascia anchors skin against glute fat.',
      },
      movers: [
        {
          name: 'Rectus Abdominis (Pins #5, #14–15)',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Front Guywire',
          neutral: 'Softly arched central sheath bridging rib costal arch down to pubis.',
          contracted: 'Crisp three-band furrow compressing distance from Pin #5 to pubic midline.',
          stretched: 'Long shallow hourglass taper pulling costal arch away from ASIS horns.',
        },
        {
          name: 'Sacral PSIS Ligament Bridge (Pins #16–17)',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Anchor Triangle',
          neutral: 'Twin inverted dimples framing the upright triangular sacrum keystone.',
          contracted: 'Tighter gluteal shelf pushes upward beneath deep dimple pockets.',
          stretched: 'Dimples broaden subtly while sacrum tilts beneath flexed lumbar arch.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Classic Contrapposto',
          stackOrder: 'Pin #5 Sternal Pit -> Pin #14 High ASIS Horn -> Sacral Triangle (#16-17)',
          quickFix: 'Always drop a diagonal T-line across Pins #14-#15 opposite the shoulder tilt across Pins #8-#9.',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Floating Neck & Level Hips vs Triangulated Bony Pins',
      trapSymptom: 'ASIS horns and collarbones sit flat horizontal despite lifted leg weight—making the statue look frozen.',
      trapCause: 'Omitting counter-tilt between the Ribcage Pin Box and Pelvic Bucket around the lumbar core.',
      surgicalFix: 'Drop swing-leg pelvis (#14) downward while lifting opposite shoulder (#9) cleanly to compress one waist flank.',
      trapPoseDelta: { pelvis: [0, 0, 0], clavicle_l: [0, 0, 0], spine_01: [0, 0, 0] },
      fixPoseDelta: { pelvis: [0, 12, -10], spine_02: [8, -8, 12], clavicle_l: [12, 0, 4] },
      trapVisualNote: 'Broken: Level box hips and collarbones hovering without counterweight.',
      fixVisualNote: 'Fixed: Angled ASIS basin (#14-#15) counter-balanced by tilted rib/clavicle bridge.',
    },
    step5Palpation: {
      title: '30s Six-Pin Palpation Triangle',
      durationSec: 30,
      bodyCue: 'Find your sternal notch (#5) with one hand and your two bony front belt corners (#14–15) with thumbs & pinky.',
      feelWhat: 'Notice the sharp rocky corners right underneath thin skin—then lean onto one leg and feel those front corners tilt like a bucket handle.',
      labBridgeLine: 'Verify your eye calibration in the 28-Pin GPS Lab by placing Pins #5, #8, #9, #14, and #15 directly on the 3D mannequin.',
      missionChecklist: [
        'Locate sternum notch #5, acromions #8/#9, and ASIS #14/#15 on Blind Pin Lab',
        'Check Reveal Vector Accuracy score for Recall Rating boost',
      ],
    },
  },

  'ch-04': {
    chapterId: 'ch-04',
    step1Concept: {
      hook: 'The human spine never arches in one uniform crescent—it whips in a rigid three-part S-wave where every segment opposes the last.',
      coreLaw: 'Green Cervical flexes neck forward, Red Thoracic locks behind rigid ribcage hoops, and Blue Lumbar snaps sharply inward at the waist.',
      threeLayers: {
        layer1Armature: 'Green C1–C7, Red T1–T12 rib-locked arc, and Blue L1–L5 belly wedge stack orthogonally over the sacrum.',
        layer2Muscles: 'Erector spinae cables sit tightly flanking Blue Lumbar groove like twin steel tension rods.',
        layer3SkinFat: 'Oblique flank pads tuck smoothly above the iliac crest over soft lumbar compression.',
      },
      visualTakeaway: 'Never draw a C-shaped hunched stick spine—anchor the thoracic C against opposing lumbar and cervical curves.',
      defaultPlateStep: 2,
    },
    step2Mechanics: {
      title: 'Green-Red-Blue Three-Region Spine Curve',
      schematicId: 'spine-3-color',
      clinicalSummary: 'Visualizing the 3 color spine zones exposes why the chest stays chunky while all deep folds happen in neck and waist.',
      romBadges: [
        { label: 'Green Cervical', value: '+/-40 deg Mob', tone: 'stabilizer' },
        { label: 'Red Thoracic', value: 'Rib-Braced', tone: 'bone' },
        { label: 'Blue Lumbar', value: '80 deg Whip', tone: 'flexor' },
      ],
      scrubberPrompt: 'Scrub Spine Wave from Slump (-30 deg) to Arch (+30 deg) and watch Red Thoracic resist while Green & Blue flex dramatically.',
    },
    step3States: {
      title: 'Compression vs Extension Along Spinal Columns',
      edgeRule: {
        hard: 'C7 Neck Vertex & Sacrum Triangle protrude cleanly through the central back furrow.',
        firm: 'Twin Lumbar Erector Columns harden like thick braided rope flanking the Blue spine.',
        soft: 'Anterior Belly Wall folds gently at the rib-pelvis gap during forward crunch.',
      },
      movers: [
        {
          name: 'Erector Spinae (Lumbar Twin Rods)',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Back Arch',
          neutral: 'Two parallel marble ribbons carving a central trench down to the sacrum.',
          contracted: 'Deep Hard central furrow as rods bulge symmetrically to lift torso upright.',
          stretched: 'Cords flatten broad and tense, vanishing nearly flush with thoracic ribs.',
        },
        {
          name: 'External Oblique / Rectus Front',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Waist Wrap',
          neutral: 'Smooth flank transition bridging 10th rib down onto iliac crest.',
          contracted: 'Tight pinch creases over belly and firm diagonal rib flare.',
          stretched: 'Elongated taut S-ribbon pulling ribcage up away from ASIS horn.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Heroic Three-Quarter Twist',
          stackOrder: 'Forward Chest Block (Red) -> Waist Shear Waistband (Blue) -> Backward Sacrum Shelf',
          quickFix: 'Step the ribcage rhythm forward of the lumbar arch in side view—the whole spine S-curve balances over heel plumb.',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Noodle C-Curve Spine vs Alternating S-Spring Anchor',
      trapSymptom: 'Back curls in an unbroken uniform banana curve like an elastic tube with zero ribcage block.',
      trapCause: 'Bending thoracic joints equally with lumbar without pinning the chest oval intact.',
      surgicalFix: 'Counter-rotate `pelvis` forward (`-10 deg`) while stacking `spine_01` inward and elevating chest `spine_03` (`+16 deg`).',
      trapPoseDelta: { pelvis: [0, 0, 0], spine_01: [18, 0, 0], spine_02: [18, 0, 0], spine_03: [18, 0, 0] },
      fixPoseDelta: { pelvis: [-10, 0, 0], spine_01: [-14, 4, 2], spine_02: [8, -6, -3], spine_03: [16, -8, -4] },
      trapVisualNote: 'Broken: Collapsing C-slump bending thoracic ribs uniformly.',
      fixVisualNote: 'Fixed: Crisp S-wave spine—grounded tilted pelvis, flexed lumbar spring, proud rib oval.',
    },
    step5Palpation: {
      title: '30s C7-to-Lumbar Ridge Walk',
      durationSec: 30,
      bodyCue: 'Touch the giant bony knob at the base of your neck (C7), then trace fingers down into the hollow curve above your belt.',
      feelWhat: 'Notice how stiff your ribcage mid-back remains when breathing while your lower back folds sharply inward above the pelvis.',
      labBridgeLine: 'Inspect the 3-Color Spine in Side view on Pad and trace Green -> Red -> Blue S-axis before sketching flesh.',
      missionChecklist: [
        'Trace Green Cervical, Red Thoracic, and Blue Lumbar axis in Side View',
        'Test Broken Slump vs Fixed S-Wave spinal posture alignment',
      ],
    },
  },

  'ch-05': {
    chapterId: 'ch-05',
    step1Concept: {
      hook: 'Flatten a figure by treating torso & pelvis as front-facing paper shields; rotate into Top-Down and the clavicle reveals its bicycle handlebar arc.',
      coreLaw: 'The ribcage egg leans gently backward; the pelvic box tips forward; the collarbones sweep backward in an S-handlebar hugging a circular rib barrel.',
      threeLayers: {
        layer1Armature: 'Ovoid rib block + tilted keystone pelvic block joined at lumbar shear; clavicle sweeps rearward to acromion shelves.',
        layer2Muscles: 'Latissimus & Pectoral slings spiral around the circular rib cage barrel like diagonal leather sashes.',
        layer3SkinFat: 'Oblique love-handle flanks wedge strictly above the iliac rim, filling the rib-to-hip hourglass.',
      },
      visualTakeaway: 'Always check torso twists from `4. Top-Down`: hips and shoulder shelves must intersect as a crisp 3D X-cross.',
      defaultPlateStep: 1,
    },
    step2Mechanics: {
      title: 'Rib-Egg, Pelvic-Bucket & Handlebar Clavicle',
      schematicId: 'clavicle-handlebar',
      clinicalSummary: 'Overhead turnaround inspection exposes why clavicles never form a straight coat-hanger bar across flat chests.',
      romBadges: [
        { label: 'Thoracic Axial Twist', value: '+/-40 deg', tone: 'spiral' },
        { label: 'Rib Pitch Tilt', value: 'Back 15 deg', tone: 'bone' },
        { label: 'Pelvis Pitch', value: 'Fwd 20 deg', tone: 'stabilizer' },
      ],
      scrubberPrompt: 'Scrub Rib-Pelvis Twist (-42..+42 deg) and check Panel 4 (Top-Down) to watch shoulder line shear against pelvis.',
    },
    step3States: {
      title: 'Compression Wrinkles vs Tension Sashes',
      edgeRule: {
        hard: 'Xiphoid & Lower Costal Arch corners hold sharp edges when upper chest rotates upward.',
        firm: 'Compressed Oblique flank puffs outward as a taut crescent pad above the high hip.',
        soft: 'Stretched Side flattens smoothly into a taut sweeping ribbon from armpit to ASIS.',
      },
      movers: [
        {
          name: 'Latissimus Dorsi (Wing Wrap)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Torso Taper',
          neutral: 'Wide triangular paper wrap tapering down from lower back to shoulder pit.',
          contracted: 'Flared cobra hood sharpening torso V-width above pinched waist.',
          stretched: 'Pulled vertically taut along rib wall when opposite arm lifts high.',
        },
        {
          name: 'Oblique Pad (Flank Loaf)',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Waist Twist',
          neutral: 'Gentle diagonal muffin-loaf wedged strictly above iliac crest.',
          contracted: 'Pinched firm bulge overhanging pelvic rim on side-bend compression.',
          stretched: 'Flattened smooth taut wall pulling downward during opposite twist.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Torso Counter-Twist (Laocoon)',
          stackOrder: 'Near Shoulder Shelf -> Diagonal Rib Barrel -> Pinched Oblique -> Far Counter-Rotated Hip',
          quickFix: 'Snap to `4. Top-Down` to confirm shoulder axis rotates cleanly past the pelvic ellipse.',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Straight Coat-Hanger Collarbone vs Curved Handlebar Box',
      trapSymptom: 'Shoulders look pasted straight horizontally across a thin plywood chest without volume or counter-rotation.',
      trapCause: 'Drawing clavicles perpendicular straight outward instead of sweeping backward around a deep rib barrel.',
      surgicalFix: 'Counter-twist `pelvis` (`+18 deg`) against `spine_03` (`-22 deg`) and sweep clavicles gently backward.',
      trapPoseDelta: { pelvis: [0, 0, 0], spine_03: [0, 0, 0], clavicle_l: [-8, 0, 0], clavicle_r: [-8, 0, 0] },
      fixPoseDelta: { pelvis: [0, 18, -8], spine_03: [4, -22, 9], clavicle_l: [16, 0, -10], clavicle_r: [10, 0, 8] },
      trapVisualNote: 'Broken: Symmetrical plank torso with drooping flat shoulders.',
      fixVisualNote: 'Fixed: Dynamic rib/pelvis X-counter-twist with wrapped handlebar clavicles.',
    },
    step5Palpation: {
      title: '30s Handlebar Collarbone Sweep',
      durationSec: 30,
      bodyCue: 'Place fingertips at your front throat notch and trace both collarbones outward until hitting your shoulder edge.',
      feelWhat: 'Feel your fingers curve forward-then-backward in a gentle S-handlebar wrapping smoothly over the top of the chest barrel.',
      labBridgeLine: 'Inspect all 4 turnaround panels (including Top-Down!) in Practice Lab and sketch torso twist boxes cleanly.',
      missionChecklist: [
        'Inspect 4. Top-Down turnaround panel to verify shoulder-vs-pelvis X',
        'Sketch front, side, back, and overhead rib-barrel masses',
      ],
    },
  },

  'ch-06': {
    chapterId: 'ch-06',
    step1Concept: {
      hook: 'The neck cylinder slants sharply forward like a tilted column, while the jaw swings cleanly along two distinct TMJ tracks.',
      coreLaw: 'Back C7 sits far higher than the front pit of the neck; Sternocleidomastoid (SCM) cords form a crisp V wrapping ONLY the turning side.',
      threeLayers: {
        layer1Armature: 'Planar Asaro cranial block tilts on C7-to-sternal-pit slant; lower jaw hinges & slides forward on TMJ track.',
        layer2Muscles: 'Paired SCM V-straps twist onto the far mastoid behind ear; upper Trapezius slopes downhill forward-to-clavicle.',
        layer3SkinFat: 'Suprahyoid & submental fat softens smoothly underneath chin when jaw tucks inward.',
      },
      visualTakeaway: 'Never draw both neck V-straps equally bold during a head turn—the stretched trailing-side SCM dominates the silhouette.',
      defaultPlateStep: 1,
    },
    step2Mechanics: {
      title: 'TMJ Hinge-Glide & Neck Cylinder Lean',
      schematicId: 'tmj-hinge-glide',
      clinicalSummary: 'Rotating the cranium activates asymmetric SCM stretch while Trap coat-hanger slopes forward downhill.',
      romBadges: [
        { label: 'Neck Forward Lean', value: '~22 deg Slope', tone: 'bone' },
        { label: 'Head Axial Turn', value: '+/-45 deg', tone: 'spiral' },
        { label: 'TMJ Jaw Drop', value: 'Hinge + Glide', tone: 'flexor' },
      ],
      scrubberPrompt: 'Scrub Head Turn (-45..+45 deg) with Planar Head active to trace brow/cheek planes and trailing SCM tension.',
    },
    step3States: {
      title: 'Neck Cylinder Tension on Turn & Tilt',
      edgeRule: {
        hard: 'Mastoid Bone & Mandible Jaw Corner catch razor edges along planar shadow turn.',
        firm: 'Trailing Sternocleidomastoid fires taut like a bowstring from ear knob to pit.',
        soft: 'Relaxed Near-Side SCM & Submental Floor tuck softly inside the jaw shadow.',
      },
      movers: [
        {
          name: 'Sternocleidomastoid (SCM Strap)',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Head Turn',
          neutral: 'Gentle twin ribbons descending into a central triangular pit.',
          contracted: 'Sharp opposite-side cord flares boldly across cylindrical neck side.',
          stretched: 'Relaxed near-side strap disappears seamlessly beneath soft platysma neck skin.',
        },
        {
          name: 'Upper Trapezius (Coat-Hanger)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Hood Slope',
          neutral: 'Sweeps forward and downward from high C7 peak onto lateral clavicle.',
          contracted: 'Raises shoulder tip steeply, hiding collarbone under bulging hood.',
          stretched: 'Thins into long sweeping ski-slope curve during opposite side-bend.',
        },
      ],
      overlapStacks: [
        {
          pose: '3/4 Heroic Look Over Shoulder',
          stackOrder: 'Planar Jaw Shadow -> Hard Trailing SCM Rope -> Foremost Clavicle Arch -> Back Trap Slope',
          quickFix: 'Always angle the neck collar line downward toward the front throat—never horizontal!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Vertical Soda-Can Neck vs Slanted Planar Head & Neck',
      trapSymptom: 'Head sits atop a rigid vertical fence-post neck with symmetrical parallel V lines and no jaw tilt.',
      trapCause: 'Drawing front neck and rear neck level instead of angling from high rear C7 down to low front sternal notch.',
      surgicalFix: 'Pitch `neck_01` cleanly forward (`+22 deg`) and turn `Head` onto the trailing shoulder (`+18 deg`) with planar shadow.',
      trapPoseDelta: { neck_01: [2, 0, 0], Head: [-10, 0, 0] },
      fixPoseDelta: { neck_01: [22, -16, 5], Head: [-14, 18, -6] },
      trapVisualNote: 'Broken: Stiff vertical neck tube erasing forward C7-pit angle.',
      fixVisualNote: 'Fixed: Natural 22-deg slanted neck column supporting asymmetrical planar head turn.',
    },
    step5Palpation: {
      title: '30s Behind-Ear SCM & C7 Slope Check',
      durationSec: 30,
      bodyCue: 'Turn your chin hard to the right while placing fingertips gently on the left side of your neck.',
      feelWhat: 'Your LEFT sternocleidomastoid jumps out instantaneously like a firm finger-thick rope anchoring behind your left ear down to your throat pit.',
      labBridgeLine: 'Trace the Planar Head cheek/jaw angles in Practice Lab and anchor Pin #13 C7 higher than Pin #5 front pit.',
      missionChecklist: [
        'Inspect Planar Head faceted planes across Side & 3/4 views',
        'Verify trailing SCM direction from Mastoid to Sternal Notch',
      ],
    },
  },

  'ch-07': {
    chapterId: 'ch-07',
    step1Concept: {
      hook: 'Raise an arm overhead without raising its collarbone crane and the shoulder joint physically snaps inside the socket.',
      coreLaw: 'Scapulohumeral 2:1 Rhythm: past 30 degrees of arm lift, every 2 degrees of humerus swing forces 1 degree of upward clavicle/scapula crane lift.',
      threeLayers: {
        layer1Armature: 'Floating shoulder girdle hinges ONLY at sternal Pin #6/#7; scapula slides smoothly across rear rib barrel.',
        layer2Muscles: 'Pectoral sternal fibers twist upside-down before humerus insertion; 3-headed Deltoid hood caps the acromion overhang.',
        layer3SkinFat: 'Armpit creases soften smoothly overhead as twisted pectoral lower shelf unfurls into a sleek flat cable.',
      },
      visualTakeaway: 'Above horizontal, the acromion shelf hikes dramatically toward the ear while upper traps shorten into a stacked cushion.',
      defaultPlateStep: 3,
    },
    step2Mechanics: {
      title: '2:1 Scapulohumeral Crane Coupling',
      schematicId: 'scapulohumeral-2-1',
      clinicalSummary: 'Real-time kinetic coupling raises the clavicle beam smoothly up to +30 deg as the upper arm reaches 180 deg overhead.',
      romBadges: [
        { label: '0-30 deg Idle', value: 'Clavicle 0 deg', tone: 'bone' },
        { label: '30-180 deg Lift', value: '2:1 Arm:Clavicle', tone: 'stabilizer' },
        { label: 'Max Overhead', value: 'Clav +30 deg', tone: 'flexor' },
      ],
      scrubberPrompt: 'Scrub Shoulder Lift 0 -> 180 deg to drive BOTH the 3D clavicle beam and the live 2:1 Schematic diagram simultaneously.',
    },
    step3States: {
      title: 'Deltoid Hood, Pectoral Twist & Pit Inversion',
      edgeRule: {
        hard: 'Acromion Shelf Corner & Clavicle Rim cut sharp when arm drops neutral.',
        firm: 'Middle Deltoid Hood locks solidly along the lateral arm cap when abducting.',
        soft: 'Twisted Lower Pectoral Fold & Rear Lat Border soften armpit transition when overhead.',
      },
      movers: [
        {
          name: 'Pectoralis Major (Twisted Fan)',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Arm Pit Anchor',
          neutral: 'Heavy overlapping square plate hiding under anterior deltoid edge.',
          contracted: 'Cleavage furrow deepens crisply while lower twisted fold hugs chest.',
          stretched: 'Twisted ribbon UNTWISTS straight upward into a sleek oblique line toward raised arm.',
        },
        {
          name: 'Deltoid (Three-Headed Cap)',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Overhead Crane',
          neutral: 'Smooth teardrop heart wedging halfway down humerus shaft.',
          contracted: 'Crisp three-part chevron separation bulging past the acromion lip.',
          stretched: 'Posterior head flattens tightly across rear humerus when arm crosses chest.',
        },
      ],
      overlapStacks: [
        {
          pose: '180-Degree Overhead Reach',
          stackOrder: 'Elevated Upper Trap -> Steeply Pitched Clavicle -> Deltoid Hood -> Untwisted Pec Strap -> Lat Wing',
          quickFix: 'Never freeze the collar pit flat at 180 deg—pitch clavicle beam upward ~30 deg toward the ear!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Frozen Flat Clavicle vs Live 2:1 Crane Coupling',
      trapSymptom: 'Arm sticks awkwardly skyward out of a flat dead collarbone, creating a painful subacromial pinch.',
      trapCause: 'Disabling scapulohumeral coupling keeps `clavicle_l` locked at `0 deg` during 180-deg reach.',
      surgicalFix: 'Enable 2:1 Kinetic Coupling so `clavicle_l.x` rises dynamically to `+30 deg` as `upperarm_l` reaches overhead.',
      trapPoseDelta: { clavicle_l: [0, 0, 0], upperarm_l: [0, 0, 90] },
      fixPoseDelta: { clavicle_l: [30, 0, 0], upperarm_l: [0, 0, 90] },
      trapVisualNote: 'Broken: Coupling OFF — 180-deg arm crushed under frozen 0-deg flat clavicle.',
      fixVisualNote: 'Fixed: Coupling ON — live 2:1 crane raises clavicle +30 deg to clear the socket.',
      disableCouplingOnTrap: true,
    },
    step5Palpation: {
      title: '30s Sternoclavicular Crane Check',
      durationSec: 30,
      bodyCue: 'Press your right fingers right onto the inner tip of your left collarbone (Pin #6) and slowly sweep your left arm up overhead.',
      feelWhat: 'At waist height nothing moves—past chest height your whole collarbone tilts upward steeply like a construction crane boom.',
      labBridgeLine: 'Now connect Deltoid + Pectoral Origins (O1..O3) to Humerus INS in Practice Lab while scrubbing Shoulder Lift.',
      missionChecklist: [
        'Inspect 0-deg vs 180-deg overhead with live 2:1 schematic active',
        'Wire O1..O3 -> INS rubber-band puzzle anchors in Practice Lab',
      ],
    },
  },

  'ch-08': {
    chapterId: 'ch-08',
    step1Concept: {
      hook: 'One forearm bone rolls over a fixed twin—draw parallel soda cans when the palm flips and your arm immediately loses structure.',
      coreLaw: 'Pinky-side Blue Ulna stays rigidly locked as a hinge; ONLY thumb-side Red Radius swings in an X-cross to turn the palm down.',
      threeLayers: {
        layer1Armature: 'Red Radius (wide at wrist, thin at elbow) crosses over stationary Blue Ulna (wide at elbow, thin at wrist).',
        layer2Muscles: 'Brachioradialis wedges between biceps and triceps like a curved chain link turning coronal upper arm into sagittal forearm.',
        layer3SkinFat: 'Flat triangular aponeurosis and diagonal flexor group taper smoothly into tight wrist tendon cords.',
      },
      visualTakeaway: 'Upper arm is wider front-to-back (coronal/sagittal flip: upper arm broad side-to-side, flexed forearm broad front-to-back) — stack them like perpendicular chain links.',
      defaultPlateStep: 2,
    },
    step2Mechanics: {
      title: 'Red Radius Crossover & Chain-Link Rotation',
      schematicId: 'radius-ulna-crossover',
      clinicalSummary: 'Supinated arms show parallel rails; pronated palms cross Red Radius obliquely across fixed Blue Ulna.',
      romBadges: [
        { label: 'Ulna Axis', value: 'Fixed Hinge', tone: 'bone' },
        { label: 'Radius Swing', value: '0-165 deg X-Cross', tone: 'flexor' },
        { label: 'Brachioradialis', value: 'Chain Bridge', tone: 'spiral' },
      ],
      scrubberPrompt: 'Scrub Forearm Twist (0..165 deg) to swing Red Radius across fixed Blue Ulna while tracking the Brachioradialis spiral.',
    },
    step3States: {
      title: 'Upper Arm to Forearm Chain-Link Tension',
      edgeRule: {
        hard: 'Blue Ulna Posterior Border runs knife-sharp from elbow tip right down to the pinky wrist marble.',
        firm: 'Pronator Teres & Brachioradialis bulge crisply around the upper third forearm pit.',
        soft: 'Distal wrist flexor tendons fan softly into a clean flat bridge before the palm heel.',
      },
      movers: [
        {
          name: 'Brachioradialis & ECRL Ridge',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Chain Link',
          neutral: 'Wedges upward along upper humerus outer crest like a half-twisted ribbon.',
          contracted: 'High crisp crest arcing cleanly over the radial wrist bridge during pronation.',
          stretched: 'Elongated flat oval gliding cleanly beside supinated bicep fold.',
        },
        {
          name: 'Biceps vs Triceps Tandem',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Supinator',
          neutral: 'Front egg opposed by flat rear triceps sheet.',
          contracted: 'Sharp biceps peak also acts as forearm supinator—twisting Red Radius open!',
          stretched: 'Long taut oval stretching along inner arm during triceps pushout.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Full Pronation (Palm Down)',
          stackOrder: 'Upper Arm Coronal Block -> Spiral Brachioradialis Bridge -> Red Radius Crossing Over Blue Ulna -> Styloid Step',
          quickFix: 'Never rotate the pinky side wrist bump—keep Blue Ulna straight from elbow point to pinky styloid!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Frozen Sausage Forearm vs Radius-Ulna X Crossing',
      trapSymptom: 'Wrist twists clumsily like a wrung towel while elbow condyles and upper forearm remain uncrossed.',
      trapCause: 'Rotating `hand_r/hand_l` axially instead of pronating Red Radius across stationary Blue Ulna via `lowerarm_l.y`.',
      surgicalFix: 'Zero out fake wrist axial twist and drive clean forearm pronation (`lowerarm_l.y = +78 deg`) along the radius track.',
      trapPoseDelta: { lowerarm_l: [45, 0, 0], hand_l: [0, 0, 5] },
      fixPoseDelta: { lowerarm_l: [45, 78, 0], hand_l: [0, 0, 0] },
      trapVisualNote: 'Broken: Parallel uncrossed bones with pinched wrist rubber twist.',
      fixVisualNote: 'Fixed: Red Radius sweeps cleanly into an X over stationary Blue Ulna.',
    },
    step5Palpation: {
      title: '30s Pinky Styloid Anchor Test',
      durationSec: 30,
      bodyCue: 'Pinch the hard pea bump on the pinky side of your wrist (#24) with your opposite fingers, then flip your palm face-up and face-down.',
      feelWhat: 'The pinky Blue Ulna bump NEVER moves—only your thumb-side Red Radius leaps over top in a sweeping arc.',
      labBridgeLine: 'Flip to Practice Lab, turn on `2. Red Bones`, and sketch X-crossed forearm planes over the live 3D turn.',
      missionChecklist: [
        'Inspect 0 deg Parallel vs 165 deg Crossed Red Radius over Blue Ulna',
        'Toggle Broken Sausage vs Fixed X-Crossed Forensic comparison',
      ],
    },
  },

  'ch-09': {
    chapterId: 'ch-09',
    step1Concept: {
      hook: 'Drawing five separate sausages from scratch guarantees clumsy mitten hands—build the beveled keystone box and thumb-cone mitt first.',
      coreLaw: '1) Beveled Carpal Wedge -> 2) Middle Metacarpal Keystone -> 3) Asymmetric Webbing Slope -> 4) Concentric Arc Finger Steps.',
      threeLayers: {
        layer1Armature: 'Thicker side-to-side carpal wrist drops cleanly onto a softly arched palm keystone wider at index than pinky.',
        layer2Muscles: 'Thenar thumb teardrop & Hypothenar heel cushion frame the cupped central palm hollow.',
        layer3SkinFat: 'Finger webbing slopes deeply toward palm side so dorsal fingers look longer than palmar pads.',
      },
      visualTakeaway: 'Knuckle ridge crests highest at the Index/Middle fingers and cascades diagonally downward toward the pinky.',
      defaultPlateStep: 1,
    },
    step2Mechanics: {
      title: 'Mitt-to-Grip 4-Step Carpal Staircase',
      schematicId: 'hand-mitt-webbing',
      clinicalSummary: 'Organizing fingers inside a shared planar mitt before splitting gaps locks anatomical unity instantly.',
      romBadges: [
        { label: 'Wrist Flexion/Ext', value: '+/-85 deg', tone: 'flexor' },
        { label: 'Knuckle Arc Slope', value: 'Index -> Pinky Drop', tone: 'bone' },
        { label: 'Thumb Opposition', value: 'Saddle Cone', tone: 'stabilizer' },
      ],
      scrubberPrompt: 'Scrub Wrist Presentation to inspect the beveled side profile step-down from forearm styloids onto arched metacarpals.',
    },
    step3States: {
      title: 'Palm Pads & Dorsal Tendon Tension',
      edgeRule: {
        hard: 'Radial/Ulna Styloid Steps (#23-24) & MCP Knuckle Peaks lock razor edges when making a fist.',
        firm: 'Thenar & Hypothenar Muscle Teardrops compress firmly around gripped objects.',
        soft: 'Sloped Dorsal Webbing Pads cushion between flexed metacarpal heads.',
      },
      movers: [
        {
          name: 'Thenar Teardrop (Thumb Base)',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Precision Grip',
          neutral: 'Plump triangular teardrop pad framing the inner lower palm.',
          contracted: 'Swollen rounded walnut bulging across the cupped palm center.',
          stretched: 'Long pulled crest spreading thumb web cleanly wide open.',
        },
        {
          name: 'Extensor Tendon Fan (Back of Hand)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Dorsal Strings',
          neutral: 'Subtle crisp radial cords radiating from wrist center to knuckles.',
          contracted: 'Knife-sharp harp strings taut along beveled dorsal box when fingers splay.',
          stretched: 'Flush flat surface sliding smoothly around clenched knuckle bridge.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Relaxed Thinker Chin Rest',
          stackOrder: 'Carpal Heel Wedge -> Swooping Thenar Cone -> Index/Middle Cascading Arcs -> Pinky Drop',
          quickFix: 'Never line knuckle crests dead horizontally straight—slope the arch cleanly from Index peak down toward Pinky!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Flat Glued-Rake Fingers vs Arched Keystone Mitt',
      trapSymptom: 'Stiff straight fingers sprout symmetrically out of a flat rectangle wrist with zero thumb saddle depth.',
      trapCause: 'Skipping beveled carpal wedge pitch and drawing dorsal & palmar webs at equal height.',
      surgicalFix: 'Tilt wrist gently along the radial step (`hand_l.z = -18`) and align Pins #21–#24 cleanly along the palm stair.',
      trapPoseDelta: { lowerarm_l: [25, 0, 0], hand_l: [0, 0, 0] },
      fixPoseDelta: { lowerarm_l: [68, 42, 0], hand_l: [-12, 0, -18] },
      trapVisualNote: 'Broken: Stiff level spatula hand ignoring wrist step-down.',
      fixVisualNote: 'Fixed: Beveled radial wrist step flowing smoothly into asymmetric arched hand wedge.',
    },
    step5Palpation: {
      title: '30s Knuckle Arc & Web Slope Check',
      durationSec: 30,
      bodyCue: 'Look at the back of your loosely relaxed hand, then flip to the palm side without moving your fingers.',
      feelWhat: 'Notice dorsal fingers appear 25% longer because sloped webbing climbs far higher onto your palm front than your back.',
      labBridgeLine: 'Jump into Blind Pin GPS Lab (#21–#24) to pinpoint elbow condyles and wrist styloid steps before blocking fingers.',
      missionChecklist: [
        'Inspect asymmetric dorsal-vs-palmar webbing slope on Step 2 SVG',
        'Place Elbow & Wrist GPS Pins #21-#24 accurately on 3D pose',
      ],
    },
  },

  'ch-10': {
    chapterId: 'ch-10',
    step1Concept: {
      hook: 'Straight vertical leg bones create wooden marionettes—the true human thigh angles sharply INWARD from trochanter to knee.',
      coreLaw: 'Wide iliac wing overhangs deep femoral ball-socket, forcing Red Femur diagonally inward (Q-Angle) while Gluteus Medius clamps the pelvis level.',
      threeLayers: {
        layer1Armature: 'Red Femur sweeps medially inward from wide Greater Trochanter (#19-20) to meet upright Blue Tibia at knee.',
        layer2Muscles: 'Sartorius S-ribbon & Quadriceps wrap femur sweep; Adductors pack inner triangle; Glute Med + IT band tighten outer hip.',
        layer3SkinFat: 'Greater Trochanter dimple carves cleanly between firm Gluteus Medius upper shelf and Gluteus Maximus overhang.',
      },
      visualTakeaway: 'Never start the outer hip flare at the femur shaft head—place the trochanteric dimple cleanly at pelvis level before sloping down.',
      defaultPlateStep: 3,
    },
    step2Mechanics: {
      title: 'Pelvis Gimbal, Trochanter Lever & Q-Angle',
      schematicId: 'pelvis-q-angle',
      clinicalSummary: 'Inward femur Q-Angle brings both ankles directly under center of gravity during walking while trochanter widens gluteal leverage.',
      romBadges: [
        { label: 'Q-Angle Sweep', value: '12-17 deg Inward', tone: 'bone' },
        { label: 'Glute Med Guywire', value: 'Stops Hip Drop', tone: 'stabilizer' },
        { label: 'Sartorius S-Strap', value: 'Longest Ribbon', tone: 'spiral' },
      ],
      scrubberPrompt: 'Scrub Trendelenburg Shift (-16..+16 deg) to test single-leg hip tilt balanced by outer Gluteus Medius stabilizer.',
    },
    step3States: {
      title: 'Hip Stabilizer vs Thigh Sweep Tension',
      edgeRule: {
        hard: 'Iliac ASIS (#14-15) & Greater Trochanter (#19-20) mark upper-outer hip width boundaries.',
        firm: 'Gluteus Medius & Tensor Fasciae Latae bulge tightly right above the trochanter dimple on stance leg.',
        soft: 'Inner Adductor Mass & Gluteal Under-Fold soften smoothly against relaxed swing leg.',
      },
      movers: [
        {
          name: 'Gluteus Medius & TFL (Outer Clamp)',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Pelvis Leveler',
          neutral: 'Upper-outer hip wedge sitting cleanly directly above the trochanter dimple.',
          contracted: 'Fires rock-Firm on standing leg to keep swing-side pelvis from collapsing.',
          stretched: 'Relaxes completely into flat broad outer hip slope on lifted leg.',
        },
        {
          name: 'Sartorius (Tailor Ribbon)',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / S-Curve Divider',
          neutral: 'Graceful S-ribbon spiralling diagonally from ASIS (#14) around inner thigh to knee.',
          contracted: 'Crisply divides anterior Quad triangle from soft inner Adductor wedge.',
          stretched: 'Flattens neatly during full hip extension, sculpting clean groin break.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Weight-Bearing Contrapposto',
          stackOrder: 'Firm Glute Med Shelf -> Hard Trochanter Corner -> Sweeping Quad Arc -> Inward Adductor Shadow',
          quickFix: 'Make sure the standing leg foot tracks straight back underneath the midline sternal notch—not outside the hip!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Parallel Rail Legs vs Converging Red-Femur Q-Angle',
      trapSymptom: 'Thighs drop straight down vertically like parallel tree trunks leaving a wide stiff gap at knees.',
      trapCause: 'Connecting knee straight below outer trochanter bump instead of tapering inward along femoral neck angle.',
      surgicalFix: 'Shift hip stance into contrapposto (`thigh_l.z = 7`, `pelvis.z = -9`) so Red Femur sweeps inward under torso center.',
      trapPoseDelta: { pelvis: [0, 0, 0], thigh_l: [0, 0, -6], thigh_r: [0, 0, 6] },
      fixPoseDelta: { pelvis: [0, 12, -9], thigh_l: [-6, 4, 7], thigh_r: [12, -6, 4] },
      trapVisualNote: 'Broken: Parallel vertical thigh pipes ignoring femoral neck convergence.',
      fixVisualNote: 'Fixed: Sweeping inward Red Femur Q-Angle transferring body weight cleanly over stance foot.',
    },
    step5Palpation: {
      title: '30s Standing Hip Dimple Firing Test',
      durationSec: 30,
      bodyCue: 'Stand tall with thumbs pressing straight into the outer dimples below your front hip bones (Pins #19–20), then lift one knee.',
      feelWhat: 'The standing-leg outer hip explodes rock-hard instantly under your thumb to catch your pelvis from falling sideways.',
      labBridgeLine: 'Now wire ASIS + Hip Origins (O1..O3) onto medial tibial Sartorius INS in the Practice Lab.',
      missionChecklist: [
        'Inspect Red Femur Q-Angle convergence in Front View',
        'Connect Sartorius & Hip Guywire O1..O3 -> INS anchors',
      ],
    },
  },

  'ch-11': {
    chapterId: 'ch-11',
    step1Concept: {
      hook: 'Most artists draw knees like symmetrical toy balls—the living knee is an asymmetric staircase cushioned by a bulging apricot fat pillow.',
      coreLaw: 'Medial Femur condyle hangs lower; Lateral Tibia condyle steps higher; Ventral Apricot Hoffa Fat Pad squeezes outward when bent >75 degrees.',
      threeLayers: {
        layer1Armature: 'Diagonal condyle step wedges Patella (#25) tightly into trochlear groove; tibial tuberosity catches patellar cord.',
        layer2Muscles: 'Low Vastus Medialis teardrop drops right beside knee, while higher Vastus Lateralis steps backward above IT band.',
        layer3SkinFat: 'Golden-Apricot Hoffa Infrapatellar Fat Pad swells dramatically on both sides of taut tendon under full flexion.',
      },
      visualTakeaway: 'Never put inside & outside quad teardrops or ankle/knee planes at matching levels—inside Quad low, outside Knee step high!',
      defaultPlateStep: 3,
    },
    step2Mechanics: {
      title: 'Screw-Home Knee & Apricot Fat Cushion Venting',
      schematicId: 'knee-screw-home-triad',
      clinicalSummary: 'Live knee flexion from 0 to 135 deg glides the patella down into the femur groove while venting Hoffa cushion sideways.',
      romBadges: [
        { label: 'Flexion Range', value: '0-135 deg', tone: 'flexor' },
        { label: 'VMO Lower Tear', value: 'Medial Drop', tone: 'extensor' },
        { label: 'Hoffa Pad Swell', value: '>75 deg Bulge', tone: 'fat' },
      ],
      scrubberPrompt: 'Scrub Knee Bend (0 -> 135 deg) to trigger the live Apricot Hoffa Pad expansion on both the 3D limb and Step 2 SVG.',
    },
    step3States: {
      title: 'Quad Compression & Rear Popliteal Void',
      edgeRule: {
        hard: 'Patella Shield (#25) & Tibial Crest step sharply whenever knee bends tightly to 90+ degrees.',
        firm: 'Vastus Medialis Teardrop pops Hard right above inner knee when extending the last 15 degrees (Screw-Home lock).',
        soft: 'Apricot Hoffa Cushion billows sideways like a squeezed stress pillow flank beneath patellar strap.',
      },
      movers: [
        {
          name: 'Quadriceps (Medial Low / Lateral High)',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Knee Lock',
          neutral: 'Triple-column front thigh arching into two offset teardrops above kneecap.',
          contracted: 'Locks Patella upward tightly with crisp Hard screw-home step on straight stance.',
          stretched: 'Flattens over curved femur front while stretching Rectus Femoris taut.',
        },
        {
          name: 'Hamstrings + Popliteal Cushion',
          familyColor: '#F8BBD0',
          familyLabel: 'Flexor / Twin Strings',
          neutral: 'Twin outer/inner rear ropes flanking a soft hollow diamond knee-pit.',
          contracted: 'Razor twin chords stand cleanly apart curving thigh deeply into calf.',
          stretched: 'Pull tight straight down into fibula & tibia when torso hinges forward.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Deep Action Lunge (95 deg Knee)',
          stackOrder: 'Sweeping Quad Tendon -> Prominent Hard Patella -> Bulging Apricot Hoffa Ears -> Tibia Tuberosity Step',
          quickFix: 'Always sketch two flanking puffy crescent ears right below the kneecap whenever a figure kneels or lunges!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Symmetrical Door Hinge vs Stepped Knee & Hoffa Cushion',
      trapSymptom: 'Straight stiff stovepipe knee erasing medial teardrop step and lacking all soft cushion venting.',
      trapCause: 'Neglecting Hoffa fat pad displacement and flattening distal quadriceps into symmetrical mirror arcs.',
      surgicalFix: 'Flex knee deeply (`thigh_l = -38 deg`, `calf_l = +96 deg`) so Patella locks into groove and Apricot Cushion flares.',
      trapPoseDelta: { thigh_l: [0, 0, 0], calf_l: [2, 0, 0] },
      fixPoseDelta: { thigh_l: [-38, 0, 0], calf_l: [96, 0, 0] },
      trapVisualNote: 'Broken: Flat extended cylinder knee lacking patella step or fat cushion.',
      fixVisualNote: 'Fixed: 96-deg flexed stepped condyles venting Apricot Hoffa cushion beneath taut tendon.',
    },
    step5Palpation: {
      title: '30s Squishy Kneecap-Pillow Check',
      durationSec: 30,
      bodyCue: 'Sit with your knee bent 90 degrees and poke gently right on the left and right sides immediately BELOW your kneecap.',
      feelWhat: 'Feel two soft rubbery pillows squeezing outward beneath skin—that is Hoffa pad cushioning the bending joint; stand straight and they vanish.',
      labBridgeLine: 'Flip to Practice Lab with `3. Apricot Fat Pads` active and scrub Knee Bend `0..135 deg` while sketching side overlap.',
      missionChecklist: [
        'Scrub Knee Bend past 75 deg to verify live Apricot Hoffa Pad venting',
        'Toggle Broken Door Hinge vs Fixed Stepped Knee in Lab',
      ],
    },
  },

  'ch-12': {
    chapterId: 'ch-12',
    step1Concept: {
      hook: 'Level ankle bumps scream beginner instantaneously—every ankle slants diagonally downward from high inner tibia to low outer fibula.',
      coreLaw: 'Ankle Diagonal = High-Forward Medial Malleolus -> Low-Back Lateral Malleolus; Foot rests on a grounded 3-point plantar tripod.',
      threeLayers: {
        layer1Armature: 'Blue Tibia + companion Fibula frame mortise block tilting outward; heel wedge, arch bridge, and broad toe fan form Tripod.',
        layer2Muscles: 'Gastrocnemius bracket sits high-outside / low-inside; peroneal & tibialis tendons brace sides like boot stirrups.',
        layer3SkinFat: 'Achilles cord carves crisp negative triangular hollows flanking ankle heel, grounded smoothly by plantar fat pad.',
      },
      visualTakeaway: 'Opposite symmetry rule of the body: Outside Calf HIGH / Outside Ankle LOW; Inside Calf LOW / Inside Ankle HIGH!',
      defaultPlateStep: 2,
    },
    step2Mechanics: {
      title: 'Diagonal Ankle Mortise & Grounded Tripod',
      schematicId: 'ankle-mortise-tripod',
      clinicalSummary: 'Balancing opposing diagonal slopes along shin calves and ankle malleoli keeps planted feet solidly anchored to floor.',
      romBadges: [
        { label: 'Malleolus Tilt', value: '18 deg Diagonal', tone: 'bone' },
        { label: 'Foot Tripod', value: 'Heel + 1st + 5th', tone: 'stabilizer' },
        { label: 'Plantar Push', value: '50 deg Push-Off', tone: 'extensor' },
      ],
      scrubberPrompt: 'Scrub Ankle/Calf Drive to load the Gastrocnemius heads cleanly onto the calcaneus heel wedge and Achilles cable.',
    },
    step3States: {
      title: 'Calf Bracket & Achilles Cord States',
      edgeRule: {
        hard: 'High-Medial Tibia Ankle (#27) & Anterior Shin Edge catch uninterrupted crisp line down to instep.',
        firm: 'Twin Gastrocnemius Heads lock sharply above long Achilles cord during sprint push-off.',
        soft: 'Plantar Heel Cushion & Arched Instep Fat Pad flatten comfortably under full body load.',
      },
      movers: [
        {
          name: 'Gastrocnemius & Soleus Bracket',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Heel Lifter',
          neutral: 'High-outside, low-inside twin diamond curves sweeping into flat Achilles ribbon.',
          contracted: 'Crisp high heart-shaped steps hardening cleanly above razor tendon.',
          stretched: 'Long stretched teardrop smoothing flat toward deeply dorsiflexed heel.',
        },
        {
          name: 'Tibialis Anterior & Stirrup Cords',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Arch Sling',
          neutral: 'Smooth front-outer shin pad crossing ankle cleanly to lift big-toe arch.',
          contracted: 'Crisp diagonal cord popping outward across front ankle crease when toes pull up.',
          stretched: 'Taut streamlined plane tracing cleanly down pointed instep.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Mid-Stride Heel Drive',
          stackOrder: 'Medial High Malleolus -> Razor Tibial Edge -> Taut Achilles Ribbon -> Heel Cube + Arch Tripod',
          quickFix: 'Never place both ankle bumps at equal height—drop the outer fibula bump lower and slightly farther back!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Symmetrical Doll-Ankle vs High-In / Low-Out Mortise',
      trapSymptom: 'Feet flatten awkwardly horizontally like wooden paddles lacking calf rhythm asymmetry or heel-arch wedge.',
      trapCause: 'Making medial and lateral malleoli level and stacking calf heads symmetrically horizontal.',
      surgicalFix: 'Load stance sprint stride (`calf_r = +36 deg`, `foot_r = +32 deg`, `ball_r = -28 deg`) to flare diagonal ankle steps.',
      trapPoseDelta: { calf_r: [4, 0, 0], foot_r: [0, 0, 0], ball_r: [0, 0, 0] },
      fixPoseDelta: { calf_r: [36, 0, 0], foot_r: [32, -8, 6], ball_r: [-28, 0, 0] },
      trapVisualNote: 'Broken: Level stiff ankle lacking Achilles tension or plantar tripod arc.',
      fixVisualNote: 'Fixed: High-medial / low-lateral diagonal mortise transferring weight onto toe tripod.',
    },
    step5Palpation: {
      title: '30s Twin Ankle-Bump Pinch Test',
      durationSec: 30,
      bodyCue: 'Cross one leg over your knee and pinch BOTH ankle bumps simultaneously between your thumb and index finger.',
      feelWhat: 'Your thumb (inner ankle) sits unmistakably higher and forward, while your index finger (outer ankle) drops noticeably lower toward the heel.',
      labBridgeLine: 'Test your eye in Blind Pin GPS Lab (#25–#28) and trace the diagonal ankle step & foot tripod cleanly.',
      missionChecklist: [
        'Inspect ankle diagonal asymmetry from Rear & Front 3D views',
        'Verify Knee/Ankle GPS Pins #25-#28 alignment in Practice Lab',
      ],
    },
  },

  'ch-13': {
    chapterId: 'ch-13',
    step1Concept: {
      hook: 'Stop drawing disjointed puzzle parts—run one continuous S-wave spiral energy cable from planted heel straight through stretched fingers.',
      coreLaw: 'Kinetic Chain Synthesis: ground push drives opposing hip shear, counter-rotating rib oval, elevated crane shoulder, and taut spiral arm.',
      threeLayers: {
        layer1Armature: 'Connected chain links orient pelvis, thoracic egg, and skull along one alternating rhythmic S-spiral.',
        layer2Muscles: 'Tension families trade cleanly side-to-side: compressed Flexors fold inside while stretched Extensors wrap outside.',
        layer3SkinFat: 'Secondary cushions settle naturally into compressed creases while long flowing ribbons stretch across open arches.',
      },
      visualTakeaway: 'When you connect every muscle in sequence—calf push -> glute anchor -> oblique whip -> lat/pec arc -> hand reach—the whole body breathes together.',
      defaultPlateStep: 4,
    },
    step2Mechanics: {
      title: 'Spiral Action Chain & Force Transmission',
      schematicId: 'kinetic-chain-spiral',
      clinicalSummary: 'Every high-energy heroic pose obeys opposing rotational momentum across spine, girdle, and limbs simultaneously.',
      romBadges: [
        { label: 'Thoracic-Hip Spiral', value: 'Counter X-Shear', tone: 'spiral' },
        { label: 'Flexor Concave Side', value: 'Compressed Fold', tone: 'flexor' },
        { label: 'Extensor Sweep', value: 'Continuous S-Arc', tone: 'extensor' },
      ],
      scrubberPrompt: 'Scrub Action Twist from -42 to +42 deg and trace the continuous helical line jumping from pelvis -> shoulder -> elbow.',
    },
    step3States: {
      title: 'Diagonal Tension Transfer Across Whole Body',
      edgeRule: {
        hard: 'Leading Thrust Bones (Acromion, ASIS Peak, Patella Crest) bite boldly into directional light.',
        firm: 'Diagonal Spiral Cables (SCM -> Opposite Pec -> Oblique -> Thigh) fire as one unbroken tension bow.',
        soft: 'Passive Fold Pockets & Relaxed Side Cushions soften contrast behind the thrust edge.',
      },
      movers: [
        {
          name: 'Anterior Oblique Kinetic Sling',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Full-Body Whip',
          neutral: 'Resting gentle diagonal cross between ribs and opposite groin.',
          contracted: 'Locks right chest Pec + External Oblique + Left Adductor into one baseball-pitching whip.',
          stretched: 'Opens explosively across whole front torso just before strike release.',
        },
        {
          name: 'Posterior Thoracolumbar Sling',
          familyColor: '#81D4FA',
          familyLabel: 'Extensor / Counter-Whip',
          neutral: 'Crossed diamond fascia sheet linking right Lat to left Glute Max.',
          contracted: 'Bows taut behind back to stabilize throwing/punching follow-through.',
          stretched: 'Expands smoothly across broad back ribs on compressed wind-up.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Heroic Adlocutio / Discobolus Whip',
          stackOrder: 'Grounded Heel -> Counter-Rotated Pelvis -> Spiral Torso Ribbon -> Elevated Clavicle Crane -> Reaching Forearm X',
          quickFix: 'Check the big S-curve first—if every torso corner aligns vertically, inject opposing hip/chest torque!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Static Mannequin Twist vs Spiral Kinetic Chain',
      trapSymptom: 'Upper arm swings aggressively while ribcage and hips stay frozen flat front-on like an uncoupled statue.',
      trapCause: 'Animating a limb alone instead of winding torque backward down into lumbar spine, pelvis, and grounded stance leg.',
      surgicalFix: 'Counter-rotate `pelvis` (`+16 deg`), whip `spine_03` (`-24 deg`), and elevate `clavicle_l` (`+18 deg`) into the arm chain.',
      trapPoseDelta: { spine_01: [0, 0, 0], spine_03: [0, 0, 0], clavicle_l: [0, 0, 0] },
      fixPoseDelta: { spine_01: [-4, 14, 4], spine_03: [6, -24, -5], clavicle_l: [18, 0, 0] },
      trapVisualNote: 'Broken: Flat untwisted torso robbing dynamic action of its coiled kinetic snap.',
      fixVisualNote: 'Fixed: Coiled pelvis-rib-shoulder S-chain transferring ground force directly through arm reach.',
    },
    step5Palpation: {
      title: '30s Crossed-Sling Anchor Twist',
      durationSec: 30,
      bodyCue: 'Hold your left front ribs and right front hip bone simultaneously, then slowly twist backward to throw an imaginary spear.',
      feelWhat: 'Feel skin & muscle tighten along a single unbroken diagonal cable crossing diagonally through your belly button.',
      labBridgeLine: 'Flip to Practice Lab to wire the broken vs fixed spinal spiral chain and sketch rhythm arrows end-to-end.',
      missionChecklist: [
        'Inspect Broken Static Torso vs Fixed Kinetic Spiral Chain',
        'Verify opposing pelvic-thoracic torque from 3/4 & Top-Down views',
      ],
    },
  },

  'ch-14': {
    chapterId: 'ch-14',
    step1Concept: {
      hook: 'Foreshortening fails whenever limbs turn into squashed circles—stack angled coin cylinders and seal overlaps with sharp T-junctions.',
      coreLaw: 'Foreshortened cylinders obey elliptical degree openings: open coin-stack face toward the lens, closed near-edge lines overlap behind-to-front via Crisp T-Overlaps.',
      threeLayers: {
        layer1Armature: 'Red/Blue limb shafts squash smoothly into staggered stack of round coins stepping progressively toward viewer.',
        layer2Muscles: 'Radial depth rings trace cross-sectional fullness without pinching tube silhouettes into flat bottlenecks.',
        layer3SkinFat: 'Crisp Y and T-overlap hooks cleanly assign which overlapping muscle crease sits closest to the eye.',
      },
      visualTakeaway: 'Never outline only the outer rim of a limb pointing straight at you—draw open interior cross-contour C-rings that curve AROUND the lens.',
      defaultPlateStep: 4,
    },
    step2Mechanics: {
      title: 'Coin-Stack Ellipses & T-Overlap Priority',
      schematicId: 'coin-stack-t-junctions',
      clinicalSummary: 'Rotating a single arm directly at the lens swaps cylinder aspect ratios from long wall pipes into stacked facing coins.',
      romBadges: [
        { label: 'FOV Compression', value: '24-120 mm', tone: 'bone' },
        { label: 'T-Junction Hook', value: 'Front Stops Back', tone: 'flexor' },
        { label: 'Contour Wrap', value: 'Depth Rings ON', tone: 'spiral' },
      ],
      scrubberPrompt: 'Scrub Fisheye Compression (24..120 mm) to watch the reaching Creation-of-Adam forearm foreshorten into crisp coin ellipses.',
    },
    step3States: {
      title: 'T-Junction Overlap Order Toward Lens',
      edgeRule: {
        hard: 'Closest Reaching Wrist/Knuckle Coin rim catches razor Hard accent ink.',
        firm: 'Mid-Arm Belly Overlaps wrap clean C-arcs across receding biceps & shoulder rings.',
        soft: 'Receding Back Torso & Far Shoulder recede quietly behind softened contrast.',
      },
      movers: [
        {
          name: 'Foreshortened Bicep-to-Forearm Stack',
          familyColor: '#F39C12',
          familyLabel: 'Spiral / Stack Order',
          neutral: 'Open long side-view tubes showing straight edge length.',
          contracted: 'Wide open overlapping coin rings: Hand Coin -> Forearm Taper -> Bicep Sphere -> Deltoid.',
          stretched: 'Long oblique ribbon rings tightening depth compression under wide-angle 28mm distortion.',
        },
        {
          name: 'Radial Cross-Contour C-Arcs',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Volume Wrap',
          neutral: 'Gentle elliptical bands circling round shafts cleanly perpendicular to axis.',
          contracted: 'Deep C-curved seam hooks turning corners cleanly toward viewer lens.',
          stretched: 'Long shallow arcs lengthening distance toward vanishing point.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Pointing Directly At Camera',
          stackOrder: '1. Hand Coin -> 2. T-Hooked Forearm Belly -> 3. Shoulder Deltoid Rim -> 4. Receding Rib Box',
          quickFix: 'Every time an overlap hits an underlying curve, stop the back line cleanly against the front line like the letter T!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Squashed Flat Noodle Arm vs Stacked Coin T-Overlaps',
      trapSymptom: 'Foreshortened limb reads like a tiny shrunken vestigial T-Rex arm sticking flatly sideways.',
      trapCause: 'Omitting full oval rings around joint creases and drawing continuous outer walls without T-junction breaks.',
      surgicalFix: 'Drive arm cleanly toward camera plane (`upperarm_l = [28, 12, 85]`, `lowerarm_l = [18, 35, 0]`) with Depth Rings ON.',
      trapPoseDelta: { upperarm_l: [0, 0, 20], lowerarm_l: [15, 0, 0] },
      fixPoseDelta: { upperarm_l: [28, 12, 85], lowerarm_l: [18, 35, 0] },
      trapVisualNote: 'Broken: Flat weak side-reach lacking foreshortened depth-ring layering.',
      fixVisualNote: 'Fixed: Bold forward camera thrust piling overlapping coin ellipses into crisp T-hooks.',
    },
    step5Palpation: {
      title: '30s Mirror Pointer Foreshortening Test',
      durationSec: 30,
      bodyCue: 'Point straight at your own nose in a mirror (or front camera) and observe your forearm crease stacking over your bicep.',
      feelWhat: 'Notice your forearm hides almost your entire upper arm behind one continuous sweeping T-line curve right under your fist.',
      labBridgeLine: 'Test your T-junction ink hierarchy on Pad with `Depth Rings` active while scrubbing `Fisheye mm` across 24..120mm.',
      missionChecklist: [
        'Inspect Coin-Stack ellipses as Fisheye FOV sweeps 24 -> 120 mm',
        'Sketch clean T-overlap hooks over the reaching Creation-of-Adam pose',
      ],
    },
  },

  'ch-15': {
    chapterId: 'ch-15',
    step1Concept: {
      hook: 'Before noodling hundreds of dimples and wrinkles, lock the big 70/30 two-value Notan rhythm—the secret behind every monumental masterwork.',
      coreLaw: 'Rule of 30: reserve ~70% calm simplified mass (grouped shadow OR calm light) and spend high-contrast anatomical detail ONLY along the active 30% focal edge.',
      threeLayers: {
        layer1Armature: 'True proportional S-curve rhythm anchors pelvic tilt, rib-barrel twist, and stable weight column beneath foot.',
        layer2Muscles: 'Mass anatomical muscle families smoothly inside unified light-or-shadow shape edges.',
        layer3SkinFat: 'Secondary female pelvis, trochanteric pad, breast teardrop & soft lower-belly swell read organically by grouping light planes.',
      },
      visualTakeaway: 'Squint at the statue until every tiny detail melts into two giant interlocking patterns (Core Shadow + Form Light)—if that abstract pattern balances cleanly, the drawing cannot fail.',
      defaultPlateStep: 4,
    },
    step2Mechanics: {
      title: 'Rule-of-30 Two-Value Massing (Notan)',
      schematicId: 'rule-of-30-notan',
      clinicalSummary: 'Grouping anatomical planes under directional lighting reveals structural rhythm far stronger than isolated muscle outlines.',
      romBadges: [
        { label: 'Calm Rest Area', value: '70% Quiet Mass', tone: 'stabilizer' },
        { label: 'Active Focus', value: '30% Sharp Accent', tone: 'bone' },
        { label: 'Subcutaneous Pad', value: 'Soft Edge Read', tone: 'fat' },
      ],
      scrubberPrompt: 'Scrub Notan Mass Contrast (0..100%) to squint-collapse minor ridges into bold 70/30 shadow-vs-light graphic shapes.',
    },
    step3States: {
      title: 'Proportional Form & Fat-Pad Rhythm Balance',
      edgeRule: {
        hard: 'Focal Accent Edge (Clavicle Corner, Knee Shield, Chin Shadow) concentrates crisp contrast inside 30% zone.',
        firm: 'Core Shadow Terminator flows cleanly over curving rib barrel and glute edge.',
        soft: 'Quiet Shadow & Soft Fat Transitions blend seamlessly so 70% calm planes never fight for attention.',
      },
      movers: [
        {
          name: 'Trochanteric & Pelvic Cushion Rhythm',
          familyColor: '#FFC49B',
          familyLabel: 'Fat Pad / Form Bridge',
          neutral: 'Smooth crescent bridge uniting iliac crest overhang cleanly down onto outer thigh.',
          contracted: 'Compresses firmer higher bulge along stance-leg outer hip beneath glute fold.',
          stretched: 'Flows quietly along gently elongated relaxed leg silhouette.',
        },
        {
          name: 'Rib-to-Pelvis Continuous Flow',
          familyColor: '#C5E1A5',
          familyLabel: 'Stabilizer / Unified Light',
          neutral: 'Calm uninterrupted light pool carrying eye smoothly along contrapposto S.',
          contracted: 'Clean pinch shadow along compressed side marks crisp structural turn.',
          stretched: 'Open sweeping light corridor carrying 70% visual rest across figure.',
        },
      ],
      overlapStacks: [
        {
          pose: 'Venus Pudica Master Composition',
          stackOrder: '1. Focal Lit Cheek/Collarbone (30% Sharp) -> 2. Unified Core Terminator -> 3. 70% Merged Shadow Grouping',
          quickFix: 'Never dot shadows with isolated white muscles inside core shadow—unite all darks into one clean silhouette shape!',
        },
      ],
    },
    step4Forensic: {
      trapTitle: 'Spotty Salt-and-Pepper Shading vs Unified 70/30 Notan Mass',
      trapSymptom: 'Over-rendered bumps fracture the torso symmetrically while losing classical weight distribution across hips and knees.',
      trapCause: 'Rendering every muscle island equally brightly inside shadow instead of unifying dark shapes and counter-tilting contrapposto.',
      surgicalFix: 'Anchor `venus-pudica` weight onto planted hip (`pelvis = [0, 12, -8]`, `spine_02 = [4, -10, 6]`) and unify terminator light.',
      trapPoseDelta: { pelvis: [0, 0, 0], spine_02: [0, 0, 0], Head: [0, 0, 0] },
      fixPoseDelta: { pelvis: [0, 12, -8], spine_02: [4, -10, 6], Head: [8, -14, -4] },
      trapVisualNote: 'Broken: Flat balanced front posture missing unified classical weight & shadow grouping.',
      fixVisualNote: 'Fixed: Classical contrapposto S-balance with grouped 70/30 shadow-to-light terminator.',
    },
    step5Palpation: {
      title: '30s Squint-Test Value Grouping',
      durationSec: 30,
      bodyCue: 'Step back slightly and squint 80% shut at your 3D Venus Pudica statue until fine ridges completely vanish.',
      feelWhat: 'Notice only TWO clean flat shapes remain—a continuous quiet shadow island and a continuous light path. That two-shape design carries 90% of a masterpiece.',
      labBridgeLine: 'Complete your mastery cycle in Practice Lab: paint bold 2-value shadow shapes first, then carve 30% focal accents on top.',
      missionChecklist: [
        'Scrub Notan Mass Contrast while squinting at 3D terminator shape',
        'Sketch bold 70/30 Light/Shadow grouping on Pad over Venus Pudica',
      ],
    },
  },
};

export function getCodexLesson(chapterId: CodexChapterId): CodexLessonModule {
  return CODEX_LESSONS[chapterId];
}
