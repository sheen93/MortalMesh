import { computeScapulohumeralRhythm } from '@/data/codex-carnis/shoulderArmPack';
import type {
  AngleId,
  DofState,
  GravityLoad,
  LampState,
  LoadedPlateAssets,
  LoupeState,
  PaperTheme,
  PhysiqueMorph,
  PlateId,
} from '@/types/codexCarnis';

export interface StageRenderParams {
  ctx: CanvasRenderingContext2D;
  size: number; // pixel size of square canvas (e.g. 1000 * dpr)
  plateId: PlateId;
  angle: AngleId;
  dof: DofState;
  loupe: LoupeState;
  lamp: LampState;
  physique: PhysiqueMorph;
  gravity: GravityLoad;
  paperTheme: PaperTheme;
  assets: LoadedPlateAssets;
  swingProgress: number; // 0 = idle, 0..1 = Blueprint-to-Flesh angle swing
  sabotageActive: boolean;
  blindXrayLocked: boolean;
  showJointCascade: boolean;
}

const INK = {
  ironGall: '#1E1B18',
  ironSoft: 'rgba(30, 27, 24, 0.52)',
  blueprintInk: '#DCE9F8',
  graphiteInk: '#EAE2D6',
  vermilionBone: '#B93A32',
  terracottaFlex: '#C76743',
  cobaltExt: '#3E638C',
  sageStab: '#4E7B61',
  amberSpiral: '#C98B32',
  silverTeal: '#7E9A9A',
  apricotFat: '#E6B38A',
  colEraseBlue: '#2E73B8',
  brass: '#B5945B',
} as const;

function getPrimaryInk(theme: PaperTheme): string {
  if (theme === 'indigo-blueprint') return INK.blueprintInk;
  if (theme === 'warm-graphite') return INK.graphiteInk;
  return INK.ironGall;
}

function getPaperColor(theme: PaperTheme): string {
  if (theme === 'indigo-blueprint') return '#10233B';
  if (theme === 'warm-graphite') return '#2B2926';
  return '#F3ECE0';
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function drawCrossHatching(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing: number,
  angleDeg: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(degToRad(angleDeg));
  const diag = Math.hypot(w, h);
  for (let i = -diag; i <= diag; i += spacing) {
    ctx.beginPath();
    ctx.moveTo(i, -diag);
    ctx.lineTo(i, diag);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws Plate I — The 4-Joint Floating Rig (Front / 3/4 / Back)
 * Enforces true 2:1 Scapulohumeral Rhythm + Flesh-Shifter Morph + Sabotage lie.
 */
function drawPlateOneLayer(
  ctx: CanvasRenderingContext2D,
  layer: 'skin' | 'muscle' | 'skeleton',
  formRatio: number, // 0 = simplified geometric, 1 = detailed anatomical
  angle: AngleId,
  dof: DofState,
  physique: PhysiqueMorph,
  primaryInk: string,
  sabotageActive: boolean,
  showJointCascade: boolean,
): void {
  const kin = computeScapulohumeralRhythm(dof.elevationDeg);
  const flipBack = angle === 'back';
  const threeQuarterScale = angle === 'three-quarter' ? 0.88 : 1;

  // Sabotage lie: flat horizontal collarbone despite raised arm
  const effectiveClavicleDeg = sabotageActive ? 2 : kin.clavicleElevationDeg;
  const effectiveScapulaDeg = sabotageActive ? 4 : kin.scapularUpwardDeg;

  const scPivot = { x: 365, y: 268 };
  const clavLen = 198 * threeQuarterScale;
  const clavRad = degToRad(-effectiveClavicleDeg);
  const acJoint = {
    x: scPivot.x + Math.cos(clavRad) * clavLen,
    y: scPivot.y + Math.sin(clavRad) * clavLen,
  };
  const ghJoint = {
    x: acJoint.x - 4,
    y: acJoint.y + 52,
  };

  // Arm angle: 0° = hanging down (+90° canvas), 180° = straight overhead (-90° canvas)
  const armRad = degToRad(90 - kin.armElevationDeg);
  const humerusLen = 285;
  const elbow = {
    x: ghJoint.x + Math.cos(armRad) * humerusLen,
    y: ghJoint.y + Math.sin(armRad) * humerusLen,
  };
  const forearmLen = 230;
  const wrist = {
    x: elbow.x + Math.cos(armRad - 0.08) * forearmLen,
    y: elbow.y + Math.sin(armRad - 0.08) * forearmLen,
  };

  const fleshWidthMod = physique === 'fuller' ? 1.24 : physique === 'aging' ? 0.92 : 1.0;
  const skinSag = physique === 'aging' ? 14 : physique === 'fuller' ? 8 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // --- LAYER: SKELETON ---
  if (layer === 'skeleton') {
    // Ribcage / Thoracic Egg
    ctx.strokeStyle = primaryInk;
    ctx.fillStyle = 'rgba(185, 58, 50, 0.08)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(365, 435, 136 * threeQuarterScale, 195, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sternum (front/3/4) or Thoracic Spine (back)
    ctx.fillStyle = 'rgba(185, 58, 50, 0.22)';
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 2.5;
    if (!flipBack) {
      ctx.beginPath();
      ctx.moveTo(351, 268);
      ctx.lineTo(379, 268);
      ctx.lineTo(375, 456);
      ctx.lineTo(365, 474);
      ctx.lineTo(355, 456);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      for (let i = 0; i < 9; i += 1) {
        const vy = 248 + i * 32;
        ctx.strokeRect(356, vy, 18, 22);
      }
    }

    // Ribs (detailed when formRatio > 0.35)
    if (formRatio > 0.25) {
      ctx.strokeStyle = primaryInk;
      ctx.globalAlpha = 0.35 + formRatio * 0.45;
      ctx.lineWidth = 1.6;
      for (let r = 0; r < 7; r += 1) {
        const ry = 315 + r * 34;
        const rw = (118 + Math.sin(r * 0.5) * 18) * threeQuarterScale;
        ctx.beginPath();
        ctx.moveTo(365 - rw, ry + 14);
        ctx.quadraticCurveTo(365, ry - 12, 365 + rw, ry + 14);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Scapula (rotating upward 0..60° around scapulothoracic glide)
    ctx.save();
    ctx.translate(acJoint.x - 52, acJoint.y + 38);
    ctx.rotate(degToRad(-effectiveScapulaDeg));
    ctx.fillStyle = flipBack ? 'rgba(185, 58, 50, 0.26)' : 'rgba(185, 58, 50, 0.12)';
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(46, -24); // acromial angle
    ctx.lineTo(-76, -12); // superior medial angle
    ctx.lineTo(-56, 138); // inferior angle
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Spine of scapula
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-70, 12);
    ctx.lineTo(52, -28);
    ctx.stroke();
    ctx.restore();

    // Clavicle S-Curve (invariant bony lever)
    ctx.strokeStyle = sabotageActive ? '#D92D20' : INK.vermilionBone;
    ctx.lineWidth = sabotageActive ? 6 : 5;
    ctx.beginPath();
    ctx.moveTo(scPivot.x, scPivot.y);
    const midX = (scPivot.x + acJoint.x) / 2;
    const midY = (scPivot.y + acJoint.y) / 2;
    ctx.bezierCurveTo(
      scPivot.x + 54,
      scPivot.y - 22,
      midX + 18,
      midY + 18,
      acJoint.x,
      acJoint.y,
    );
    ctx.stroke();

    // Humeral head & shaft
    ctx.strokeStyle = INK.vermilionBone;
    ctx.fillStyle = 'rgba(185, 58, 50, 0.18)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ghJoint.x, ghJoint.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const perpX = -Math.sin(armRad);
    const perpY = Math.cos(armRad);
    ctx.beginPath();
    ctx.moveTo(ghJoint.x + perpX * 13, ghJoint.y + perpY * 13);
    ctx.lineTo(elbow.x + perpX * 17, elbow.y + perpY * 17);
    ctx.lineTo(elbow.x - perpX * 17, elbow.y - perpY * 17);
    ctx.lineTo(ghJoint.x - perpX * 13, ghJoint.y - perpY * 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forearm bones (Ulna + Radius)
    ctx.strokeStyle = primaryInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(elbow.x + perpX * 11, elbow.y + perpY * 11);
    ctx.lineTo(wrist.x + perpX * 9, wrist.y + perpY * 9);
    ctx.moveTo(elbow.x - perpX * 11, elbow.y - perpY * 11);
    ctx.lineTo(wrist.x - perpX * 9, wrist.y - perpY * 9);
    ctx.stroke();

    // Epicondyle markers
    ctx.fillStyle = INK.vermilionBone;
    ctx.beginPath();
    ctx.arc(elbow.x + perpX * 18, elbow.y + perpY * 18, 6, 0, Math.PI * 2);
    ctx.arc(elbow.x - perpX * 18, elbow.y - perpY * 18, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- LAYER: MUSCLE ---
  if (layer === 'muscle') {
    const perpX = -Math.sin(armRad);
    const perpY = Math.cos(armRad);
    const deltoidInsert = {
      x: ghJoint.x + Math.cos(armRad) * 138,
      y: ghJoint.y + Math.sin(armRad) * 138,
    };

    // Pectoralis Major (front/3/4) or Latissimus / Trapezius (back)
    if (!flipBack) {
      ctx.fillStyle = 'rgba(199, 103, 67, 0.34)';
      ctx.strokeStyle = INK.terracottaFlex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(scPivot.x + 8, scPivot.y + 8);
      ctx.quadraticCurveTo(458, scPivot.y + 4, ghJoint.x - 8, ghJoint.y + 22);
      ctx.lineTo(deltoidInsert.x - perpX * 16, deltoidInsert.y - perpY * 16);
      ctx.quadraticCurveTo(468, 438 - kin.pecTwistUnfoldRatio * 55, scPivot.x + 6, 442);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pectoral fiber striations (detailed mode)
      if (formRatio > 0.3) {
        ctx.strokeStyle = INK.terracottaFlex;
        ctx.globalAlpha = 0.55 * formRatio;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 6; i += 1) {
          const sy = 290 + i * 24;
          ctx.beginPath();
          ctx.moveTo(scPivot.x + 12, sy);
          ctx.quadraticCurveTo(460, sy - 6, deltoidInsert.x - perpX * 12, deltoidInsert.y - perpY * 12);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else {
      // Trapezius & Latissimus Dorsi on Back view
      ctx.fillStyle = 'rgba(78, 123, 97, 0.30)';
      ctx.strokeStyle = INK.sageStab;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(365, 196);
      ctx.lineTo(acJoint.x, acJoint.y);
      ctx.lineTo(365, 468);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(62, 99, 140, 0.32)';
      ctx.strokeStyle = INK.cobaltExt;
      ctx.beginPath();
      ctx.moveTo(365, 380);
      ctx.quadraticCurveTo(485, 420, deltoidInsert.x, deltoidInsert.y);
      ctx.lineTo(445, 580);
      ctx.lineTo(365, 595);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Serratus Anterior stabilizers
    ctx.fillStyle = 'rgba(78, 123, 97, 0.28)';
    ctx.strokeStyle = INK.sageStab;
    ctx.lineWidth = 1.8;
    for (let s = 0; s < 3; s += 1) {
      ctx.beginPath();
      ctx.ellipse(478, 456 + s * 28, 28, 9, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Biceps (Anterior Flexor — Terracotta)
    ctx.fillStyle = 'rgba(199, 103, 67, 0.42)';
    ctx.strokeStyle = INK.terracottaFlex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ghJoint.x - perpX * 18, ghJoint.y - perpY * 18);
    ctx.quadraticCurveTo(
      (ghJoint.x + elbow.x) / 2 - perpX * (42 * fleshWidthMod),
      (ghJoint.y + elbow.y) / 2 - perpY * (42 * fleshWidthMod),
      elbow.x - perpX * 12,
      elbow.y - perpY * 12,
    );
    ctx.lineTo(elbow.x + perpX * 4, elbow.y + perpY * 4);
    ctx.lineTo(ghJoint.x + perpX * 4, ghJoint.y + perpY * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Triceps (Posterior Extensor — Cobalt) + Silver-Teal Horseshoe Tendon
    ctx.fillStyle = 'rgba(62, 99, 140, 0.38)';
    ctx.strokeStyle = INK.cobaltExt;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ghJoint.x + perpX * 18, ghJoint.y + perpY * 18);
    ctx.quadraticCurveTo(
      (ghJoint.x + elbow.x) / 2 + perpX * (46 * fleshWidthMod),
      (ghJoint.y + elbow.y) / 2 + perpY * (46 * fleshWidthMod),
      elbow.x + perpX * 16,
      elbow.y + perpY * 16,
    );
    ctx.lineTo(elbow.x + perpX * 2, elbow.y + perpY * 2);
    ctx.lineTo(ghJoint.x + perpX * 2, ghJoint.y + perpY * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Deltoid Cap (Sage Stabilizer — wedges aggressively between Biceps & Triceps)
    ctx.fillStyle = 'rgba(78, 123, 97, 0.46)';
    ctx.strokeStyle = INK.sageStab;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(acJoint.x - 16, acJoint.y);
    if (formRatio < 0.4) {
      // Simplified sculptural wedge
      ctx.lineTo(ghJoint.x + perpX * 48, ghJoint.y + perpY * 48);
      ctx.lineTo(deltoidInsert.x, deltoidInsert.y);
      ctx.lineTo(ghJoint.x - perpX * 36, ghJoint.y - perpY * 36);
    } else {
      ctx.quadraticCurveTo(
        ghJoint.x + perpX * (58 * fleshWidthMod),
        ghJoint.y + perpY * (58 * fleshWidthMod),
        deltoidInsert.x,
        deltoidInsert.y,
      );
      ctx.quadraticCurveTo(
        ghJoint.x - perpX * (40 * fleshWidthMod),
        ghJoint.y - perpY * (40 * fleshWidthMod),
        acJoint.x - 16,
        acJoint.y,
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brachioradialis (Amber Spiral)
    ctx.fillStyle = 'rgba(201, 139, 50, 0.42)';
    ctx.strokeStyle = INK.amberSpiral;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(elbow.x + perpX * 16, elbow.y + perpY * 16);
    ctx.quadraticCurveTo(
      (elbow.x + wrist.x) / 2 + perpX * 30,
      (elbow.y + wrist.y) / 2 + perpY * 30,
      wrist.x - perpX * 8,
      wrist.y - perpY * 8,
    );
    ctx.lineTo(wrist.x + perpX * 6, wrist.y + perpY * 6);
    ctx.lineTo(elbow.x - perpX * 8, elbow.y - perpY * 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // --- LAYER: SKIN ---
  if (layer === 'skin') {
    const perpX = -Math.sin(armRad);
    const perpY = Math.cos(armRad);
    const armHalfW = 46 * fleshWidthMod;
    const foreHalfW = 34 * fleshWidthMod;

    // Torso silhouette
    ctx.fillStyle = 'rgba(230, 179, 138, 0.24)';
    ctx.strokeStyle = primaryInk;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(310, 190);
    ctx.quadraticCurveTo(320, 255, scPivot.x - 110, 268);
    ctx.lineTo(255, 620);
    ctx.lineTo(486 + (physique === 'fuller' ? 28 : 0), 620);
    ctx.quadraticCurveTo(506 + (physique === 'fuller' ? 24 : 0), 470, ghJoint.x - perpX * 32, ghJoint.y - perpY * 32);
    ctx.lineTo(acJoint.x, acJoint.y - 12);
    ctx.quadraticCurveTo(445, scPivot.y - 24, 395, 190);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Living Arm Envelope
    ctx.fillStyle = 'rgba(230, 179, 138, 0.28)';
    ctx.beginPath();
    ctx.moveTo(acJoint.x - 10, acJoint.y - 10);
    ctx.quadraticCurveTo(
      ghJoint.x + perpX * (armHalfW + 14),
      ghJoint.y + perpY * (armHalfW + 14),
      elbow.x + perpX * (foreHalfW + 6),
      elbow.y + perpY * (foreHalfW + 6),
    );
    ctx.lineTo(wrist.x + perpX * (22 * fleshWidthMod), wrist.y + perpY * (22 * fleshWidthMod));
    ctx.lineTo(wrist.x - perpX * (20 * fleshWidthMod), wrist.y - perpY * (20 * fleshWidthMod));
    ctx.lineTo(elbow.x - perpX * (foreHalfW - 4), elbow.y - perpY * (foreHalfW - 4) + skinSag * 0.4);
    ctx.quadraticCurveTo(
      ghJoint.x - perpX * (armHalfW - 6),
      ghJoint.y - perpY * (armHalfW - 6) + skinSag,
      ghJoint.x - perpX * 28,
      ghJoint.y - perpY * 28,
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subcutaneous Clavicle & Acromion surface accents (detailed mode)
    if (formRatio > 0.35) {
      ctx.strokeStyle = primaryInk;
      ctx.globalAlpha = 0.45 * formRatio;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(scPivot.x + 8, scPivot.y + 4);
      ctx.quadraticCurveTo((scPivot.x + acJoint.x) / 2, (scPivot.y + acJoint.y) / 2 + 8, acJoint.x - 6, acJoint.y + 2);
      ctx.stroke();
      // Subtle hatching under deltoid & pectoralis
      drawCrossHatching(ctx, 270, 390, 220, 140, 11, -34, primaryInk, 0.16 * formRatio);
      ctx.globalAlpha = 1;
    }

    // Simplified mode: clean geometric cylinder seams + Group Label callout
    if (formRatio < 0.45) {
      ctx.strokeStyle = INK.colEraseBlue;
      ctx.globalAlpha = (0.45 - formRatio) * 1.7;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ghJoint.x, ghJoint.y, armHalfW * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
  }

  // Joint Connection Cascade (SC -> AC -> ST -> GH)
  if (showJointCascade) {
    const stNode = { x: acJoint.x - 76, y: acJoint.y + 84 };
    ctx.save();
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(scPivot.x, scPivot.y);
    ctx.lineTo(acJoint.x, acJoint.y);
    ctx.lineTo(stNode.x, stNode.y);
    ctx.lineTo(ghJoint.x, ghJoint.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const nodes = [
      { code: 'SC', pt: scPivot },
      { code: 'AC', pt: acJoint },
      { code: 'ST', pt: stNode },
      { code: 'GH', pt: ghJoint },
    ];
    for (const n of nodes) {
      ctx.fillStyle = INK.vermilionBone;
      ctx.beginPath();
      ctx.arc(n.pt.x, n.pt.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F3ECE0';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.code, n.pt.x, n.pt.y + 0.5);
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws Plate II — The Chain-Link & Great Cross-Over (Elbow Hinge + Radioulnar Pivot)
 */
function drawPlateTwoLayer(
  ctx: CanvasRenderingContext2D,
  layer: 'skin' | 'muscle' | 'skeleton',
  formRatio: number,
  dof: DofState,
  gravity: GravityLoad,
  primaryInk: string,
  sabotageActive: boolean,
): void {
  const shoulder = { x: 468, y: 176 };
  const elbow = { x: 472, y: 478 };
  const elbowFlexRad = degToRad(dof.elbowDeg * 0.72);
  const foreLen = 308;

  // Forearm swings forward/upward with elbow flexion
  const foreAngle = Math.PI / 2 - elbowFlexRad;
  const wristCenter = {
    x: elbow.x + Math.cos(foreAngle) * foreLen,
    y: elbow.y + Math.sin(foreAngle) * foreLen,
  };
  const fPerpX = -Math.sin(foreAngle);
  const fPerpY = Math.cos(foreAngle);

  // Pronation ratio 0 (Supinated) -> 0.5 (Mid-Hammer) -> 1.0 (Pronated)
  const pronRatio = Math.max(0, Math.min(1, dof.pronationDeg / 90));
  const ulnaWrist = {
    x: wristCenter.x - fPerpX * 32,
    y: wristCenter.y - fPerpY * 32,
  };
  // Radius rolls diagonally over stationary Ulna during pronation!
  const radiusLateralOffset = sabotageActive ? 30 : 32 - pronRatio * 68;
  const radiusWrist = {
    x: wristCenter.x + fPerpX * radiusLateralOffset,
    y: wristCenter.y + fPerpY * radiusLateralOffset,
  };

  const tensionBoost = gravity === 'heavy' ? 1.18 : 1.0;
  const bicepsBunch = 1 + (dof.elbowDeg / 145) * 0.38 * tensionBoost;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (layer === 'skeleton') {
    // Humerus shaft
    ctx.fillStyle = 'rgba(185, 58, 50, 0.18)';
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 18, shoulder.y);
    ctx.lineTo(elbow.x - 24, elbow.y - 8);
    ctx.lineTo(elbow.x + 24, elbow.y - 8);
    ctx.lineTo(shoulder.x + 18, shoulder.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Epicondyles & Olecranon lock
    ctx.beginPath();
    ctx.arc(elbow.x - 28, elbow.y - 4, 11, 0, Math.PI * 2);
    ctx.arc(elbow.x + 28, elbow.y - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ULNA (Dead-still hinge anchor, unbroken subcutaneous ridge)
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(elbow.x - fPerpX * 18, elbow.y - fPerpY * 18);
    ctx.lineTo(ulnaWrist.x, ulnaWrist.y);
    ctx.stroke();

    // RADIUS (Windshield-wiper diagonal cross-over)
    ctx.strokeStyle = sabotageActive ? '#D92D20' : '#D45B47';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(elbow.x + fPerpX * 20, elbow.y + fPerpY * 20);
    ctx.quadraticCurveTo(
      (elbow.x + radiusWrist.x) / 2 + fPerpX * (16 * (1 - pronRatio)),
      (elbow.y + radiusWrist.y) / 2 + fPerpY * (16 * (1 - pronRatio)),
      radiusWrist.x,
      radiusWrist.y,
    );
    ctx.stroke();

    // Wrist carpal platform
    ctx.strokeStyle = primaryInk;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ulnaWrist.x, ulnaWrist.y);
    ctx.lineTo(radiusWrist.x, radiusWrist.y);
    ctx.stroke();
  }

  if (layer === 'muscle') {
    // Biceps Brachii (Anterior Flexor — bunches with elbow flexion & heavy load)
    ctx.fillStyle = 'rgba(199, 103, 67, 0.45)';
    ctx.strokeStyle = INK.terracottaFlex;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 16, shoulder.y + 24);
    ctx.bezierCurveTo(
      shoulder.x - 62 * bicepsBunch,
      300,
      elbow.x - 54 * bicepsBunch,
      415,
      elbow.x - 6,
      elbow.y + 22,
    );
    ctx.lineTo(elbow.x + 8, elbow.y - 12);
    ctx.lineTo(shoulder.x + 8, shoulder.y + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Triceps + Silver-Teal Horseshoe Tendon
    ctx.fillStyle = 'rgba(62, 99, 140, 0.40)';
    ctx.strokeStyle = INK.cobaltExt;
    ctx.beginPath();
    ctx.moveTo(shoulder.x + 12, shoulder.y + 24);
    ctx.bezierCurveTo(
      shoulder.x + 64 * tensionBoost,
      290,
      elbow.x + 52,
      400,
      elbow.x + 24,
      elbow.y + 8,
    );
    ctx.lineTo(elbow.x + 6, elbow.y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horseshoe tendon aponeurosis (silver-teal)
    ctx.fillStyle = 'rgba(126, 154, 154, 0.62)';
    ctx.strokeStyle = INK.silverTeal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(elbow.x + 30, elbow.y - 62, 16, 44, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Forearm Flexors (Terracotta)
    ctx.fillStyle = 'rgba(199, 103, 67, 0.36)';
    ctx.strokeStyle = INK.terracottaFlex;
    ctx.beginPath();
    ctx.moveTo(elbow.x - fPerpX * 28, elbow.y - fPerpY * 28);
    ctx.quadraticCurveTo(
      (elbow.x + ulnaWrist.x) / 2 - fPerpX * (46 * tensionBoost),
      (elbow.y + ulnaWrist.y) / 2 - fPerpY * (46 * tensionBoost),
      ulnaWrist.x,
      ulnaWrist.y,
    );
    ctx.lineTo(wristCenter.x, wristCenter.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forearm Extensors (Cobalt)
    ctx.fillStyle = 'rgba(62, 99, 140, 0.34)';
    ctx.strokeStyle = INK.cobaltExt;
    ctx.beginPath();
    ctx.moveTo(elbow.x + fPerpX * 22, elbow.y + fPerpY * 22);
    ctx.quadraticCurveTo(
      (elbow.x + wristCenter.x) / 2 + fPerpX * (38 * tensionBoost),
      (elbow.y + wristCenter.y) / 2 + fPerpY * (38 * tensionBoost),
      wristCenter.x + fPerpX * 14,
      wristCenter.y + fPerpY * 14,
    );
    ctx.lineTo(ulnaWrist.x, ulnaWrist.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brachioradialis (Amber Spiral Mover crossing the elbow crease!)
    if (!sabotageActive) {
      ctx.fillStyle = 'rgba(201, 139, 50, 0.52)';
      ctx.strokeStyle = INK.amberSpiral;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(elbow.x + 14, elbow.y - 68);
      ctx.quadraticCurveTo(
        elbow.x + fPerpX * (58 * tensionBoost),
        elbow.y + 42,
        radiusWrist.x,
        radiusWrist.y,
      );
      ctx.quadraticCurveTo(
        (elbow.x + radiusWrist.x) / 2 + fPerpX * (12 - pronRatio * 24),
        (elbow.y + radiusWrist.y) / 2,
        elbow.x - 6,
        elbow.y - 24,
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Heavy load tendon striations
    if (gravity === 'heavy' && formRatio > 0.25) {
      ctx.strokeStyle = INK.silverTeal;
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(elbow.x + fPerpX * (i * 10), elbow.y + 50);
        ctx.lineTo(wristCenter.x + fPerpX * (i * 6), wristCenter.y);
        ctx.stroke();
      }
    }
  }

  if (layer === 'skin') {
    ctx.fillStyle = 'rgba(230, 179, 138, 0.28)';
    ctx.strokeStyle = primaryInk;
    ctx.lineWidth = 2.6;

    // Upper Arm (front-to-back wide chain link)
    ctx.beginPath();
    ctx.moveTo(shoulder.x - 46, shoulder.y);
    ctx.quadraticCurveTo(shoulder.x - 58 * bicepsBunch, 330, elbow.x - 44, elbow.y);
    ctx.lineTo(elbow.x + 48, elbow.y);
    ctx.quadraticCurveTo(shoulder.x + 56, 330, shoulder.x + 48, shoulder.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forearm (90° perpendicular chain-link flare OR sabotaged stiff sausage tube)
    ctx.beginPath();
    if (sabotageActive) {
      // Deliberate anatomy lie: symmetrical stiff sausage tube
      ctx.moveTo(elbow.x - 36, elbow.y);
      ctx.lineTo(wristCenter.x - 30, wristCenter.y);
      ctx.lineTo(wristCenter.x + 30, wristCenter.y);
      ctx.lineTo(elbow.x + 36, elbow.y);
    } else {
      ctx.moveTo(elbow.x + fPerpX * 48, elbow.y + fPerpY * 48);
      ctx.quadraticCurveTo(
        elbow.x + Math.cos(foreAngle) * 105 + fPerpX * (58 * tensionBoost),
        elbow.y + Math.sin(foreAngle) * 105 + fPerpY * (58 * tensionBoost),
        radiusWrist.x + fPerpX * 14,
        radiusWrist.y + fPerpY * 14,
      );
      ctx.lineTo(ulnaWrist.x - fPerpX * 12, ulnaWrist.y - fPerpY * 12);
      ctx.quadraticCurveTo(
        elbow.x + Math.cos(foreAngle) * 105 - fPerpX * 52,
        elbow.y + Math.sin(foreAngle) * 105 - fPerpY * 52,
        elbow.x - fPerpX * 44,
        elbow.y - fPerpY * 44,
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Unbroken subcutaneous Ulna furrow line (omitted during sabotage)
    if (!sabotageActive && formRatio > 0.3) {
      ctx.strokeStyle = INK.vermilionBone;
      ctx.globalAlpha = 0.45 * formRatio;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(elbow.x - fPerpX * 26, elbow.y - fPerpY * 26);
      ctx.lineTo(ulnaWrist.x, ulnaWrist.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

/**
 * Draws Plate III — Foreshortened Reach / Punch (Master Duel Arena)
 */
function drawPlateThreeLayer(
  ctx: CanvasRenderingContext2D,
  layer: 'skin' | 'muscle' | 'skeleton',
  formRatio: number,
  primaryInk: string,
): void {
  const shoulder = { x: 684, y: 332, r: 58 };
  const elbow = { x: 525, y: 486, r: 74 };
  const forearm = { x: 432, y: 548, r: 88 };
  const fist = { x: 316, y: 632, r: 108 };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (layer === 'skeleton') {
    const bones = [
      { pt: shoulder, r: 30, color: INK.cobaltExt },
      { pt: elbow, r: 36, color: INK.amberSpiral },
      { pt: fist, r: 54, color: INK.vermilionBone },
    ];
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(elbow.x, elbow.y);
    ctx.lineTo(fist.x, fist.y);
    ctx.stroke();

    for (const b of bones) {
      ctx.fillStyle = 'rgba(185, 58, 50, 0.16)';
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.pt.x, b.pt.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (layer === 'muscle') {
    // Back-to-front painter's order telescoping cylinders
    // 1. Deltoid cap (Back — Sage/Cobalt)
    ctx.fillStyle = 'rgba(78, 123, 97, 0.42)';
    ctx.strokeStyle = INK.cobaltExt;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(shoulder.x, shoulder.y, shoulder.r * 1.1, shoulder.r * 0.96, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2. Biceps/Triceps mid cylinder (Amber/Terracotta)
    ctx.fillStyle = 'rgba(199, 103, 67, 0.42)';
    ctx.strokeStyle = INK.amberSpiral;
    ctx.beginPath();
    ctx.ellipse(elbow.x, elbow.y, elbow.r * 1.06, elbow.r * 0.92, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Brachioradialis & Forearm (Amber -> Crimson)
    ctx.fillStyle = 'rgba(201, 139, 50, 0.46)';
    ctx.strokeStyle = INK.amberSpiral;
    ctx.beginPath();
    ctx.ellipse(forearm.x, forearm.y, forearm.r * 1.04, forearm.r * 0.9, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Giant Foreground Fist / Wrist (Crimson)
    ctx.fillStyle = 'rgba(185, 58, 50, 0.34)';
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(fist.x, fist.y, fist.r, fist.r * 0.88, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (layer === 'skin') {
    const rings = [
      { pt: shoulder, rx: shoulder.r, ry: shoulder.r * 0.92, ringColor: INK.cobaltExt },
      { pt: elbow, rx: elbow.r, ry: elbow.r * 0.9, ringColor: INK.amberSpiral },
      { pt: forearm, rx: forearm.r, ry: forearm.r * 0.88, ringColor: INK.amberSpiral },
      { pt: fist, rx: fist.r, ry: fist.r * 0.88, ringColor: INK.vermilionBone },
    ];
    for (const item of rings) {
      ctx.fillStyle = 'rgba(230, 179, 138, 0.30)';
      ctx.strokeStyle = primaryInk;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(item.pt.x, item.pt.y, item.rx, item.ry, -0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Coin-stack foreshortening contour ring
      ctx.strokeStyle = item.ringColor;
      ctx.lineWidth = formRatio < 0.5 ? 2.6 : 1.6;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(item.pt.x, item.pt.y, item.rx * 0.88, item.ry * 0.88, -0.38, 0.2, Math.PI * 1.35);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

function drawLayerWithFallback(
  ctx: CanvasRenderingContext2D,
  layer: 'skin' | 'muscle' | 'skeleton',
  params: StageRenderParams,
  primaryInk: string,
): void {
  const formRatio = params.loupe.formDial / 100;
  const detailedKey = `${layer}_detailed` as const;
  const simpleKey = `${layer}_simple` as const;
  const imgDetailed = params.assets.images[detailedKey];
  const imgSimple = params.assets.images[simpleKey];

  // Zero-code drop-in upgrade: if custom pixel-locked .webp plates exist, blend them cleanly!
  if (imgDetailed || imgSimple) {
    ctx.save();
    if (imgSimple && formRatio < 1) {
      ctx.globalAlpha = 1 - formRatio;
      ctx.drawImage(imgSimple, 0, 0, 1000, 1000);
    }
    if (imgDetailed && formRatio > 0) {
      ctx.globalAlpha = imgSimple ? formRatio : 1;
      ctx.drawImage(imgDetailed, 0, 0, 1000, 1000);
    }
    ctx.restore();
    return;
  }

  if (params.plateId === 'plate-1') {
    drawPlateOneLayer(
      ctx,
      layer,
      formRatio,
      params.angle,
      params.dof,
      params.physique,
      primaryInk,
      params.sabotageActive,
      params.showJointCascade,
    );
  } else if (params.plateId === 'plate-2') {
    drawPlateTwoLayer(
      ctx,
      layer,
      formRatio,
      params.dof,
      params.gravity,
      primaryInk,
      params.sabotageActive,
    );
  } else {
    drawPlateThreeLayer(ctx, layer, formRatio, primaryInk);
  }
}

/**
 * Edge-Hierarchy Scanner overlay inside the Master Loupe
 */
function drawEdgeHierarchyPass(
  ctx: CanvasRenderingContext2D,
  plateId: PlateId,
  assets: LoadedPlateAssets,
): void {
  if (assets.images.edge_map) {
    ctx.drawImage(assets.images.edge_map, 0, 0, 1000, 1000);
    return;
  }

  ctx.save();
  ctx.lineCap = 'round';
  if (plateId === 'plate-1') {
    // Hard Vermilion bone-to-skin plane breaks (clavicle, acromion, sternum)
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(365, 268);
    ctx.quadraticCurveTo(465, 245, 564, 252);
    ctx.stroke();

    // Firm Terracotta/Cobalt muscle contours
    ctx.strokeStyle = INK.terracottaFlex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(540, 340);
    ctx.quadraticCurveTo(518, 460, 558, 590);
    ctx.stroke();

    ctx.strokeStyle = INK.cobaltExt;
    ctx.beginPath();
    ctx.moveTo(614, 330);
    ctx.quadraticCurveTo(638, 455, 616, 588);
    ctx.stroke();

    // Soft Warm Apricot lost-edge fat transitions
    ctx.strokeStyle = INK.apricotFat;
    ctx.lineWidth = 14;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(320, 480);
    ctx.quadraticCurveTo(420, 530, 495, 500);
    ctx.stroke();
  } else if (plateId === 'plate-2') {
    // Hard Vermilion ulna ridge & epicondyles
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(494, 492);
    ctx.lineTo(542, 782);
    ctx.stroke();

    // Firm Terracotta/Cobalt contours
    ctx.strokeStyle = INK.terracottaFlex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(420, 220);
    ctx.quadraticCurveTo(395, 340, 430, 468);
    ctx.stroke();

    // Soft Apricot lost-edge transition at antecubital fossa
    ctx.strokeStyle = INK.apricotFat;
    ctx.lineWidth = 16;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(468, 484, 34, 0, Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK.vermilionBone;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(316, 632, 108, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 2-Value Notan Mode synced to Brass Lamp angle (Rule of 30% Anatomy)
 */
function drawNotanOverlay(
  ctx: CanvasRenderingContext2D,
  lamp: LampState,
  primaryInk: string,
): void {
  const lx = lamp.active ? lamp.x : 780;
  const ly = lamp.active ? lamp.y : 180;
  const angle = Math.atan2(500 - ly, 500 - lx);
  const grad = ctx.createLinearGradient(
    500 - Math.cos(angle) * 320,
    500 - Math.sin(angle) * 320,
    500 + Math.cos(angle) * 320,
    500 + Math.sin(angle) * 320,
  );
  grad.addColorStop(0, 'rgba(243, 236, 224, 0.08)');
  grad.addColorStop(0.49, 'rgba(243, 236, 224, 0.08)');
  grad.addColorStop(0.51, primaryInk === INK.ironGall ? 'rgba(30, 27, 24, 0.86)' : 'rgba(10, 20, 36, 0.86)');
  grad.addColorStop(1, primaryInk === INK.ironGall ? 'rgba(30, 27, 24, 0.92)' : 'rgba(10, 20, 36, 0.92)');

  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1000);
  ctx.restore();
}

/**
 * Height-derived directional raking light driven by the Loose Brass Lamp
 */
function drawBrassLampRakingLight(
  ctx: CanvasRenderingContext2D,
  lamp: LampState,
  paperTheme: PaperTheme,
): void {
  if (!lamp.active) return;

  ctx.save();
  // Warm brass highlight cone radiating from lamp position
  const lightGrad = ctx.createRadialGradient(lamp.x, lamp.y, 18, lamp.x, lamp.y, 680);
  lightGrad.addColorStop(0, 'rgba(255, 228, 170, 0.28)');
  lightGrad.addColorStop(0.42, 'rgba(181, 148, 91, 0.09)');
  lightGrad.addColorStop(1, 'rgba(28, 23, 20, 0.24)');

  ctx.globalCompositeOperation = paperTheme === 'aged-vellum' ? 'multiply' : 'screen';
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, 1000, 1000);

  // Subtle directional rim sheen
  const rimGrad = ctx.createLinearGradient(lamp.x, lamp.y, 1000 - lamp.x, 1000 - lamp.y);
  rimGrad.addColorStop(0, 'rgba(255, 241, 204, 0.18)');
  rimGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  rimGrad.addColorStop(1, 'rgba(18, 14, 11, 0.20)');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, 1000, 1000);
  ctx.restore();
}

/**
 * Blueprint-to-Flesh Kinetic Swing flash during angle transitions (0..1)
 */
function drawKineticSwingArmature(ctx: CanvasRenderingContext2D, progress: number): void {
  if (progress <= 0 || progress >= 1) return;
  const intensity = Math.sin(progress * Math.PI);
  const yawScale = Math.cos(progress * Math.PI);

  ctx.save();
  ctx.globalAlpha = intensity * 0.85;
  ctx.translate(500, 460);
  ctx.scale(Math.max(0.18, Math.abs(yawScale)), 1);
  ctx.translate(-500, -460);

  ctx.strokeStyle = INK.colEraseBlue;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 4]);
  // Rotating ribcage wireframe egg
  ctx.beginPath();
  ctx.ellipse(420, 440, 130, 185, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cross-contour overlap rings
  ctx.setLineDash([]);
  const ringColors = [INK.vermilionBone, INK.amberSpiral, INK.cobaltExt];
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = ringColors[i] ?? INK.colEraseBlue;
    ctx.beginPath();
    ctx.ellipse(540, 310 + i * 130, 74 - i * 8, 26, 0.12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Master demand-rendered frame function (0% idle GPU).
 */
export function renderAnatomyStage(params: StageRenderParams): void {
  const { ctx, size, loupe, lamp, paperTheme, swingProgress, blindXrayLocked } = params;
  const scale = size / 1000;
  const primaryInk = getPrimaryInk(paperTheme);

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 1000, 1000);

  // 1. Unbaked Vellum Base (one live sheet)
  ctx.fillStyle = getPaperColor(paperTheme);
  ctx.fillRect(0, 0, 1000, 1000);

  // Subtle architectural drafting crosshairs & degree grid
  ctx.strokeStyle = paperTheme === 'aged-vellum' ? 'rgba(181, 148, 91, 0.16)' : 'rgba(121, 167, 211, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(500, 36);
  ctx.lineTo(500, 964);
  ctx.moveTo(36, 500);
  ctx.lineTo(964, 500);
  ctx.stroke();

  // 2. Outer living surface layer (Skin) composited via multiply (or screen on dark themes)
  ctx.save();
  ctx.globalCompositeOperation = paperTheme === 'aged-vellum' ? 'multiply' : 'source-over';
  drawLayerWithFallback(ctx, 'skin', params, primaryInk);
  ctx.restore();

  // 3. Master Loupe Optical Interior (skipped when Blind X-Ray Challenge locks to skin)
  if (!blindXrayLocked) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(loupe.x, loupe.y, loupe.radius, 0, Math.PI * 2);
    ctx.clip();

    // Repaint clean vellum inside lens so crossfades never double-darken
    ctx.fillStyle = getPaperColor(paperTheme);
    ctx.fillRect(
      loupe.x - loupe.radius - 2,
      loupe.y - loupe.radius - 2,
      loupe.radius * 2 + 4,
      loupe.radius * 2 + 4,
    );

    const compOp = paperTheme === 'aged-vellum' ? 'multiply' : 'source-over';

    if (loupe.mode === 'xray' || loupe.mode === 'caliper') {
      // Smooth local depth peeler: 0.0 (Skin) -> 0.5 (Muscle) -> 1.0 (Skeleton)
      const d = loupe.depth;
      const featherBoost = 0.2 + loupe.feather * 0.8;

      const skinWeight = d < 0.5 ? Math.max(0, 1 - d * 2) : 0;
      const muscleWeight = d <= 0.5 ? d * 2 : Math.max(0, 1 - (d - 0.5) * 2);
      const skelWeight = d > 0.5 ? (d - 0.5) * 2 : 0;

      ctx.globalCompositeOperation = compOp;
      if (skinWeight > 0.02) {
        ctx.globalAlpha = Math.min(1, skinWeight * featherBoost + (1 - featherBoost) * 0.25);
        drawLayerWithFallback(ctx, 'skin', params, primaryInk);
      }
      if (muscleWeight > 0.02) {
        ctx.globalAlpha = Math.min(1, muscleWeight * featherBoost + 0.15);
        drawLayerWithFallback(ctx, 'muscle', params, primaryInk);
      }
      if (skelWeight > 0.02) {
        ctx.globalAlpha = Math.min(1, skelWeight * featherBoost + 0.15);
        drawLayerWithFallback(ctx, 'skeleton', params, primaryInk);
      }
      ctx.globalAlpha = 1;
    } else if (loupe.mode === 'edge-hierarchy') {
      ctx.globalCompositeOperation = compOp;
      ctx.globalAlpha = 0.45;
      drawLayerWithFallback(ctx, 'skin', params, primaryInk);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      drawEdgeHierarchyPass(ctx, params.plateId, params.assets);
    } else if (loupe.mode === 'notan') {
      ctx.globalCompositeOperation = compOp;
      drawLayerWithFallback(ctx, 'skin', params, primaryInk);
      drawLayerWithFallback(ctx, 'muscle', params, primaryInk);
      ctx.globalCompositeOperation = 'source-over';
      drawNotanOverlay(ctx, lamp, primaryInk);
    }

    ctx.restore();
  }

  // 4. Loose Brass Lamp Directional Raking Light
  drawBrassLampRakingLight(ctx, lamp, paperTheme);

  // 5. Blueprint-to-Flesh Kinetic Swing flash
  if (swingProgress > 0 && swingProgress < 1) {
    drawKineticSwingArmature(ctx, swingProgress);
  }

  ctx.restore();
}
