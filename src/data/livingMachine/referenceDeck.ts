import { AAOS_ROM_TABLE } from '@/data/livingMachine/aaosRomData';
import { CODEX_28_PINS } from '@/data/livingMachine/chapters';
import type { CodexChapterId, CodexDeskCardSpec } from '@/types/codex';

interface EssentialMuscleRow {
  id: string;
  title: string;
  region: string;
  role: 'Flexor' | 'Extensor' | 'Stabilizer' | 'Spiral';
  origin: string;
  insertion: string;
  trap: string;
  chapterRef: CodexChapterId;
}

const ESSENTIAL_36_MUSCLES: ReadonlyArray<EssentialMuscleRow> = [
  { id: 'm-01', title: 'Sternocleidomastoid', region: 'Neck', role: 'Spiral', origin: 'Mastoid process behind ear', insertion: 'Manubrium pit + medial clavicle', trap: 'Never draw both V-cords tight evenly during head turn.', chapterRef: 'ch-06' },
  { id: 'm-02', title: 'Trapezius', region: 'Back / Neck', role: 'Extensor', origin: 'Occiput & C7-T12 spinous midline', insertion: 'Clavicle arch, Acromion & scapular spine', trap: 'Slopes forward-down from high C7 coat-hanger onto clavicle.', chapterRef: 'ch-06' },
  { id: 'm-03', title: 'Levator Scapulae & Splenius', region: 'Deep Neck', role: 'Stabilizer', origin: 'Mastoid & C1-C4 transverse tips', insertion: 'Superior medial scapula corner', trap: 'Fills back-side neck triangle behind SCM rope.', chapterRef: 'ch-06' },
  { id: 'm-04', title: 'Deltoid (Three Heads)', region: 'Shoulder', role: 'Stabilizer', origin: 'Lat clavicle, Acromion shelf & scap spine', insertion: 'Deltoid tuberosity mid-humerus', trap: 'Wedges cleanly between biceps & triceps halfway down humerus.', chapterRef: 'ch-07' },
  { id: 'm-05', title: 'Pectoralis Major', region: 'Chest', role: 'Flexor', origin: 'Medial clavicle, sternum & 6th costal rib', insertion: 'Lateral humerus crest (twisted under)', trap: 'Lower sternal fibers tuck under clavicular fibers cleanly as arm lifts.', chapterRef: 'ch-07' },
  { id: 'm-06', title: 'Serratus Anterior', region: 'Ribcage Wall', role: 'Stabilizer', origin: 'Ribs 1-9 lateral serrated slips', insertion: 'Medial scapular border', trap: 'Visible below pec fan when arm punches or elevates.', chapterRef: 'ch-07' },
  { id: 'm-07', title: 'Latissimus Dorsi', region: 'Back Torso', role: 'Spiral', origin: 'T7-L5 fascia & posterior iliac crest', insertion: 'Anterior humerus groove (twists with teres)', trap: 'Frames torso silhouette breadth beneath triceps at armpit.', chapterRef: 'ch-07' },
  { id: 'm-08', title: 'Infraspinatus & Teres Major', region: 'Scapula', role: 'Extensor', origin: 'Infraspinous fossa & inf scap angle', insertion: 'Greater tubercle & humerus crest', trap: 'Teres major stacks under arm socket alongside latissimus tendon.', chapterRef: 'ch-07' },
  { id: 'm-09', title: 'Rhomboids', region: 'Mid-Back', role: 'Extensor', origin: 'C7-T5 spinous processes', insertion: 'Medial vertebral border of scapula', trap: 'Puffs medially only when scapulae pinch backward.', chapterRef: 'ch-07' },
  { id: 'm-10', title: 'Erector Spinae', region: 'Lower Back', role: 'Extensor', origin: 'Sacrum & iliac crest columns', insertion: 'Rib angles & spinous ribs', trap: 'Two vertical columns flanking spinal furrow above pelvis.', chapterRef: 'ch-04' },
  { id: 'm-11', title: 'Rectus Abdominis', region: 'Abdomen', role: 'Flexor', origin: 'Pubic crest symphysis', insertion: 'Xiphoid & costal cartilages 5-7', trap: 'Follows thoracic cage arch contour; narrows sharply toward pubis.', chapterRef: 'ch-04' },
  { id: 'm-12', title: 'External Oblique', region: 'Flank', role: 'Spiral', origin: 'Ribs 5-12 interdigitating with serratus', insertion: 'Iliac crest overhang & linea alba', trap: 'Creates signature flank pad shelf rolling right above iliac crest.', chapterRef: 'ch-04' },
  { id: 'm-13', title: 'Biceps Brachii', region: 'Upper Arm', role: 'Flexor', origin: 'Coracoid & supraglenoid tubercle', insertion: 'Radial tuberosity + bicipital fascia', trap: 'Short barrel silhouette that pulls taut when forearm supinates.', chapterRef: 'ch-08' },
  { id: 'm-14', title: 'Brachialis', region: 'Deep Arm', role: 'Flexor', origin: 'Distal anterior humerus shaft', insertion: 'Ulnar coronoid tuberosity', trap: 'Pushes biceps belly outward horizontally beside tricep wedge.', chapterRef: 'ch-08' },
  { id: 'm-15', title: 'Coracobrachialis', region: 'Inner Arm', role: 'Flexor', origin: 'Coracoid process scapula', insertion: 'Mid medial humerus', trap: 'Bridges armpit gap cleanly when arm abducts past 90 deg.', chapterRef: 'ch-07' },
  { id: 'm-16', title: 'Triceps Brachii (Long/Lat/Med)', region: 'Back Arm', role: 'Extensor', origin: 'Infraglenoid scapula & humerus back', insertion: 'Olecranon process via flat aponeurosis', trap: 'Upper tendon reads as a crisp flat horseshoe hollow above elbow.', chapterRef: 'ch-08' },
  { id: 'm-17', title: 'Anconeus', region: 'Elbow Back', role: 'Extensor', origin: 'Lateral humeral epicondyle', insertion: 'Lateral olecranon border', trap: 'Small wedge smoothing outer elbow gap between ulna and extensors.', chapterRef: 'ch-08' },
  { id: 'm-18', title: 'Brachioradialis', region: 'Forearm Spiral', role: 'Spiral', origin: 'Lateral supracondylar ridge (humerus)', insertion: 'Radial styloid base (thumb wrist)', trap: 'Spirals diagonally across the forearm from lateral elbow to thumb in pronation.', chapterRef: 'ch-08' },
  { id: 'm-19', title: 'Pronator Teres', region: 'Inner Elbow', role: 'Spiral', origin: 'Medial epicondyle & coronoid ulna', insertion: 'Mid lateral shaft of Red Radius', trap: 'Forms the diagonal V-crease border across inside elbow pit.', chapterRef: 'ch-08' },
  { id: 'm-20', title: 'Forearm Flexor Group (FCR / FCU)', region: 'Medial Forearm', role: 'Flexor', origin: 'Medial humeral epicondyle', insertion: 'Palmar carpals & metacarpal bases', trap: 'Thick near elbow, sweeping past straight Blue Ulna furrow.', chapterRef: 'ch-08' },
  { id: 'm-21', title: 'Extensor Carpi Radialis & Digitorum', region: 'Dorsal Forearm', role: 'Extensor', origin: 'Lateral humeral epicondyle ridge', insertion: 'Dorsal finger phalanges & metacarpals', trap: 'Tight ridge belly on upper dorsal forearm tapering into dry tendons.', chapterRef: 'ch-09' },
  { id: 'm-22', title: 'Thenar & Abductor Pollicis Cone', region: 'Thumb Palm', role: 'Flexor', origin: 'Carpal flexor retinaculum & scaphoid', insertion: 'Thumb 1st phalanx base', trap: 'Draw as an independent teardrop cushion hinged at the radial base.', chapterRef: 'ch-09' },
  { id: 'm-23', title: 'Hypothenar Pad', region: 'Pinky Edge', role: 'Stabilizer', origin: 'Pisiform & hamate ulnar border', insertion: 'Pinky proximal phalanx', trap: 'Soft continuous heel running from ulnar wrist along pinky blade.', chapterRef: 'ch-09' },
  { id: 'm-24', title: 'Gluteus Medius', region: 'Outer Hip', role: 'Stabilizer', origin: 'Outer iliac wing below iliac crest', insertion: 'Greater trochanter lateral facet', trap: 'Fills lateral notch above trochanter, bulging softly on stance leg.', chapterRef: 'ch-10' },
  { id: 'm-25', title: 'Gluteus Maximus', region: 'Posterior Hip', role: 'Extensor', origin: 'Posterior ilium, sacrum & coccyx', insertion: 'IT band & gluteal tuberosity', trap: 'Cut obliquely up-outward toward Trochanter hollow—never spherical!', chapterRef: 'ch-10' },
  { id: 'm-26', title: 'Tensor Fasciae Latae (TFL)', region: 'Front-Side Hip', role: 'Stabilizer', origin: 'Anterior ASIS crest margin', insertion: 'Iliotibial (IT) tract running down tibia', trap: 'Pairs with Glute Med as an outer teardrop framing Trochanter pit.', chapterRef: 'ch-10' },
  { id: 'm-27', title: 'Sartorius', region: 'Thigh Diagonal', role: 'Spiral', origin: 'ASIS pelvic spine (Pin 14/15)', insertion: 'Medial proximal tibia (Pes Anserinus)', trap: 'Creates signature S-ribbon separating anterior quads from inner adductors.', chapterRef: 'ch-10' },
  { id: 'm-28', title: 'Rectus Femoris', region: 'Front Thigh', role: 'Flexor', origin: 'AIIS below ASIS', insertion: 'Superior Patella border & tibial tub', trap: 'Long central strap nestled inside V-notch between Vastus L & M.', chapterRef: 'ch-11' },
  { id: 'm-29', title: 'Vastus Lateralis', region: 'Outer Thigh', role: 'Extensor', origin: 'Greater trochanter & linea aspera', insertion: 'Lateral quadriceps tendon at Patella', trap: 'Ends slightly HIGHER above knee than medial vastus teardrop.', chapterRef: 'ch-11' },
  { id: 'm-30', title: 'Vastus Medialis Obliquus (VMO)', region: 'Inner Knee', role: 'Extensor', origin: 'Medial femoral shaft', insertion: 'Medial Patella rim', trap: 'Iconic low medial teardrop overhanging the knee joint line.', chapterRef: 'ch-11' },
  { id: 'm-31', title: 'Hip Adductors & Gracilis', region: 'Inner Thigh', role: 'Spiral', origin: 'Inferior pubic & ischial ramus', insertion: 'Medial femur shaft & pes anserinus', trap: 'Mass fills upper 2/3 of inner thigh quickly leaving clean distal knee channel.', chapterRef: 'ch-10' },
  { id: 'm-32', title: 'Hamstrings (Biceps Fem / Semi)', region: 'Back Thigh', role: 'Extensor', origin: 'Ischial tuberosity & linea aspera', insertion: 'Fibular head (lat) & medial tibia', trap: 'Fork into two clean hamstring cord walls framing back-of-knee hollow.', chapterRef: 'ch-11' },
  { id: 'm-33', title: 'Gastrocnemius (Lat & Med Heads)', region: 'Back Calf', role: 'Extensor', origin: 'Posterior medial & lateral femoral condyles', insertion: 'Calcaneus via Achilles tendon', trap: 'Lateral head rides HIGHER; medial head hangs noticeably LOWER.', chapterRef: 'ch-12' },
  { id: 'm-34', title: 'Soleus', region: 'Lower Calf', role: 'Stabilizer', origin: 'Posterior proximal fibula & tibia', insertion: 'Calcaneus via Achilles tendon', trap: 'Peeps out cleanly below gastrocnemius heads on both sides.', chapterRef: 'ch-12' },
  { id: 'm-35', title: 'Tibialis Anterior', region: 'Front Shin', role: 'Flexor', origin: 'Lateral tibial condyle & shaft', insertion: 'Medial cuneiform & 1st metatarsal', trap: 'Rests purely OUTSIDE the sharp S-curved anterior shin bone edge.', chapterRef: 'ch-12' },
  { id: 'm-36', title: 'Peroneus Longus & Brevis', region: 'Outer Lower Leg', role: 'Spiral', origin: 'Head & shaft of lateral fibula', insertion: 'Loops behind lat malleolus (Pin 27/28)', trap: 'Draws clean straight vertical wire descending behind outer ankle bump.', chapterRef: 'ch-12' },
];

const BODY_AS_RULER_CARDS: ReadonlyArray<CodexDeskCardSpec> = [
  {
    id: 'ruler-01',
    category: 'ruler',
    title: 'Hand Height = Face Length',
    subtitle: 'Chin-to-Hairline = Wrist Heel to Middle Fingertip',
    summary: 'Cover your face with your flat palm—fingers match hairline cleanly on almost every adult proportion.',
    chapterRef: 'ch-09',
    tags: ['ruler', 'hand', 'face', 'head', 'proportion'],
  },
  {
    id: 'ruler-02',
    category: 'ruler',
    title: 'Wingspan = Standing Height (~8 Heads)',
    subtitle: 'Vitruvian Square: Middle Fingertip to Fingertip',
    summary: 'Shoulder breadth equals ~2 heads; clavicle plus upperarm equals forearm + palm cleanly.',
    chapterRef: 'ch-01',
    tags: ['ruler', 'wingspan', 'height', '8 heads', 'vitruvian'],
  },
  {
    id: 'ruler-03',
    category: 'ruler',
    title: 'Pubic Crest = Exact 1/2 Standing Midpoint',
    subtitle: '4 Heads Above Pubis | 4 Heads Below Pubis',
    summary: 'When limbs bend or foreshorten, locate Pubis (Pin 18) first so torso vs leg balance never drifts.',
    chapterRef: 'ch-03',
    tags: ['ruler', 'pubis', 'midpoint', 'legs', 'torso'],
  },
  {
    id: 'ruler-04',
    category: 'ruler',
    title: 'Elbow Aligns to Waist / Oblique Pinch',
    subtitle: 'Wrist Cleaves Greater Trochanter at Rest',
    summary: 'In standing A-Pose, elbow sits above top pelvic crest (10th rib) and finger knuckles graze mid-thigh.',
    chapterRef: 'ch-08',
    tags: ['ruler', 'elbow', 'trochanter', 'wrist', 'waist'],
  },
];

export const CODEX_DESK_DECK: ReadonlyArray<CodexDeskCardSpec> = [
  ...ESSENTIAL_36_MUSCLES.map<CodexDeskCardSpec>((m) => ({
    id: m.id,
    category: 'muscle',
    title: m.title,
    subtitle: `${m.region} · ${m.role}`,
    summary: m.trap,
    origin: m.origin,
    insertion: m.insertion,
    artistTrap: m.trap,
    chapterRef: m.chapterRef,
    tags: [m.title.toLowerCase(), m.region.toLowerCase(), m.role.toLowerCase(), 'muscle'],
  })),
  ...AAOS_ROM_TABLE.map<CodexDeskCardSpec>((rom) => ({
    id: `rom-${rom.id}`,
    category: 'joint',
    title: rom.jointName,
    subtitle: rom.romSummary,
    summary: `${rom.clinicalCue} ${rom.artistRule}`,
    romDegrees: rom.romSummary,
    artistTrap: rom.artistRule,
    chapterRef: rom.chapterRef,
    tags: [rom.jointName.toLowerCase(), rom.romSummary.toLowerCase(), 'aaos', 'rom', 'joint'],
  })),
  ...CODEX_28_PINS.map<CodexDeskCardSpec>((pin) => ({
    id: `pin-${pin.number}`,
    category: 'pin',
    title: `#${pin.number} ${pin.shortLabel}`,
    subtitle: `${pin.fullName} · ${pin.view} view`,
    summary: pin.palpationHint,
    pinNumber: pin.number,
    chapterRef: 'ch-03',
    tags: [`#${pin.number}`, pin.shortLabel.toLowerCase(), pin.fullName.toLowerCase(), 'pin', 'gps'],
  })),
  ...BODY_AS_RULER_CARDS,
];
