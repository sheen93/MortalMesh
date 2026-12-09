'use client';

import React from 'react';
import type { ProjectedPoint, ProjectedRigLandmarks } from '@/lib/codex-carnis/threeRigCalibration';
import type { BoneGroupId, DetailLevel, SkeletonViewAngle } from '@/types/codexCarnis';

const INK = '#231D18';
const FLEXOR = '#C76743'; // Terracotta anterior/flexor bellies
const EXTENSOR = '#3E638C'; // Slate Cobalt posterior/extensor masses
const STABILIZER = '#4E7B61'; // Sage lateral/stabilizer muscles
const SPIRAL = '#C98B32'; // Amber spiral muscles (SCM, Brachioradialis, Sartorius)
const TENDON = '#7E9A9A'; // Silver-Teal aponeuroses & tendon sheets

function perpUnit(a: ProjectedPoint, b: ProjectedPoint): { nx: number; ny: number; dx: number; dy: number; len: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  return { nx: -dy / len, ny: dx / len, dx: dx / len, dy: dy / len, len };
}

function lerpPt(a: { x: number; y: number }, b: { x: number; y: number }, t: number): { x: number; y: number } {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function offPt(
  a: ProjectedPoint,
  b: ProjectedPoint,
  t: number,
  perpOffset: number,
): { x: number; y: number } {
  const { nx, ny } = perpUnit(a, b);
  const p = lerpPt(a, b, t);
  return { x: p.x + nx * perpOffset, y: p.y + ny * perpOffset };
}

/**
 * Generates an organic sculpted anatomical spindle path (tapered tendinous origin -> curved belly -> tapered insertion).
 * Eliminates sharp geometric corners while hugging bone axis A -> B smoothly.
 */
function spindlePath(
  a: ProjectedPoint,
  b: ProjectedPoint,
  tStart: number,
  tPeak: number,
  tEnd: number,
  wLeft: number,
  wRight: number,
  centerBias = 0,
): string {
  const { nx, ny } = perpUnit(a, b);
  const p0 = offPt(a, b, tStart, centerBias * 0.65);
  const p1 = offPt(a, b, tEnd, centerBias * 0.65);
  const pm = offPt(a, b, tPeak, centerBias);

  const l1 = { x: lerpPt(p0, pm, 0.45).x + nx * (wLeft * 0.65), y: lerpPt(p0, pm, 0.45).y + ny * (wLeft * 0.65) };
  const lPeak = { x: pm.x + nx * wLeft, y: pm.y + ny * wLeft };
  const l2 = { x: lerpPt(pm, p1, 0.55).x + nx * (wLeft * 0.58), y: lerpPt(pm, p1, 0.55).y + ny * (wLeft * 0.58) };

  const r1 = { x: lerpPt(p0, pm, 0.45).x - nx * (wRight * 0.65), y: lerpPt(p0, pm, 0.45).y - ny * (wRight * 0.65) };
  const rPeak = { x: pm.x - nx * wRight, y: pm.y - ny * wRight };
  const r2 = { x: lerpPt(pm, p1, 0.55).x - nx * (wRight * 0.58), y: lerpPt(pm, p1, 0.55).y - ny * (wRight * 0.58) };

  return [
    `M ${p0.x.toFixed(1)},${p0.y.toFixed(1)}`,
    `C ${l1.x.toFixed(1)},${l1.y.toFixed(1)} ${lPeak.x.toFixed(1)},${lPeak.y.toFixed(1)} ${l2.x.toFixed(1)},${l2.y.toFixed(1)}`,
    `Q ${lerpPt(l2, p1, 0.65).x.toFixed(1)},${lerpPt(l2, p1, 0.65).y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`,
    `Q ${lerpPt(p1, r2, 0.35).x.toFixed(1)},${lerpPt(p1, r2, 0.35).y.toFixed(1)} ${r2.x.toFixed(1)},${r2.y.toFixed(1)}`,
    `C ${rPeak.x.toFixed(1)},${rPeak.y.toFixed(1)} ${r1.x.toFixed(1)},${r1.y.toFixed(1)} ${p0.x.toFixed(1)},${p0.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

function curvedRibbonPath(
  a: ProjectedPoint,
  b: ProjectedPoint,
  tStart: number,
  tMid: number,
  tEnd: number,
  oStart: number,
  oMid: number,
  oEnd: number,
  halfThick: number,
): string {
  const { nx, ny } = perpUnit(a, b);
  const p0 = offPt(a, b, tStart, oStart);
  const pm = offPt(a, b, tMid, oMid);
  const p1 = offPt(a, b, tEnd, oEnd);
  return [
    `M ${(p0.x + nx * halfThick).toFixed(1)},${(p0.y + ny * halfThick).toFixed(1)}`,
    `Q ${(pm.x + nx * halfThick).toFixed(1)},${(pm.y + ny * halfThick).toFixed(1)} ${(p1.x + nx * halfThick * 0.72).toFixed(1)},${(p1.y + ny * halfThick * 0.72).toFixed(1)}`,
    `L ${(p1.x - nx * halfThick * 0.72).toFixed(1)},${(p1.y - ny * halfThick * 0.72).toFixed(1)}`,
    `Q ${(pm.x - nx * halfThick).toFixed(1)},${(pm.y - ny * halfThick).toFixed(1)} ${(p0.x - nx * halfThick).toFixed(1)},${(p0.y - ny * halfThick).toFixed(1)}`,
    'Z',
  ].join(' ');
}

function striationArc(
  a: ProjectedPoint,
  b: ProjectedPoint,
  t0: number,
  t1: number,
  offset0: number,
  offset1: number,
): string {
  const p0 = offPt(a, b, t0, offset0);
  const p1 = offPt(a, b, t1, offset1);
  const mid = offPt(a, b, (t0 + t1) * 0.5, (offset0 + offset1) * 0.58);
  return `M ${p0.x.toFixed(1)},${p0.y.toFixed(1)} Q ${mid.x.toFixed(1)},${mid.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
}

interface TightMuscleVectorLayerProps {
  projected: ProjectedRigLandmarks;
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  opacity?: number;
}

/**
 * Anatomically sculpted superficial muscle layer (35+ silhouette-defining bellies & aponeuroses)
 * anchored dynamically to projected 3D rig landmarks and clamped within mannequin-3.glb's silhouette.
 */
export function TightMuscleVectorLayer({
  projected: p,
  angle,
  detailLevel,
  opacity = 1,
}: TightMuscleVectorLayerProps) {
  const detailed = detailLevel === 'detailed';
  const s = p.skinSlices;
  const isSide = angle === 'side';
  const isBack = angle === 'back';

  // Fit inside measured mannequin-3.glb bounds cleanly with hairline epidermal clearance
  const chestW = s.chestHalfW * 0.94;
  const waistW = s.waistHalfW * 0.93;
  const pelvisW = s.pelvisHalfW * 0.94;
  const armR = Math.max(16, s.upperArmHalfW * 0.96);
  const foreR = Math.max(13, s.forearmHalfW * 0.96);
  const thighR = Math.max(24, s.thighHalfW * 0.96);
  const calfR = Math.max(19, s.calfHalfW * 0.96);

  const shoulderSpanSign = p.shoulderL.x >= p.shoulderR.x ? 1 : -1;

  const renderArmMuscles = (
    shoulder: ProjectedPoint,
    elbow: ProjectedPoint,
    wrist: ProjectedPoint,
    sideSign: number,
  ) => {
    const outerSign = isSide ? -1 : sideSign;
    const innerSign = -outerSign;

    return (
      <g>
        {/* Posterior / Lateral Triceps horseshoe underlayer (fills full arm silhouette cleanly) */}
        <path
          d={spindlePath(shoulder, elbow, 0.14, 0.44, 0.88, armR * 0.92, armR * 0.92)}
          fill={EXTENSOR}
          fillOpacity={0.9}
          stroke={INK}
          strokeWidth={1.2}
        />

        {/* Triceps Horseshoe Tendon Plate on Back/Side */}
        {(isBack || isSide) && (
          <path
            d={spindlePath(shoulder, elbow, 0.56, 0.78, 0.98, armR * 0.52, armR * 0.52)}
            fill={TENDON}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.0}
          />
        )}

        {/* Front Anterior Biceps Brachii & Brachialis */}
        {!isBack && (
          <path
            d={spindlePath(
              shoulder,
              elbow,
              0.18,
              0.54,
              0.94,
              innerSign > 0 ? armR * 0.78 : armR * 0.48,
              innerSign > 0 ? armR * 0.48 : armR * 0.78,
              innerSign * 2.2,
            )}
            fill={FLEXOR}
            fillOpacity={0.92}
            stroke={INK}
            strokeWidth={1.2}
          />
        )}

        {/* Rounded 3-Head Deltoid Cap wrapping acromion & inserting smoothly onto deltoid tuberosity */}
        <path
          d={spindlePath(
            shoulder,
            elbow,
            -0.14,
            0.14,
            0.44,
            outerSign > 0 ? armR * 1.24 : armR * 0.72,
            outerSign > 0 ? armR * 0.72 : armR * 1.24,
            outerSign * 2.2,
          )}
          fill={STABILIZER}
          fillOpacity={0.94}
          stroke={INK}
          strokeWidth={1.3}
        />

        {/* Forearm Extensor Mass (full rear/outer belly) */}
        <path
          d={spindlePath(elbow, wrist, 0.02, 0.30, 0.84, foreR * 0.94, foreR * 0.90)}
          fill={isBack ? EXTENSOR : FLEXOR}
          fillOpacity={0.88}
          stroke={INK}
          strokeWidth={1.15}
        />

        {/* Forearm Medial Flexor Carpi / Pronator Teres Group */}
        <path
          d={spindlePath(
            elbow,
            wrist,
            0.0,
            0.28,
            0.78,
            innerSign > 0 ? foreR * 0.72 : foreR * 0.34,
            innerSign > 0 ? foreR * 0.34 : foreR * 0.72,
            innerSign * 2.5,
          )}
          fill={isBack ? STABILIZER : FLEXOR}
          fillOpacity={0.88}
          stroke={INK}
          strokeWidth={1.05}
        />

        {/* Brachioradialis Spiral Bridge crossing elbow outer ridge into thumb side */}
        <path
          d={curvedRibbonPath(
            elbow,
            wrist,
            -0.16,
            0.22,
            0.84,
            outerSign * (foreR * 0.48),
            outerSign * (foreR * 0.62),
            outerSign * (foreR * 0.32),
            foreR * 0.38,
          )}
          fill={SPIRAL}
          fillOpacity={0.9}
          stroke={INK}
          strokeWidth={1.1}
        />

        {/* Carpal Flexor/Extensor Retinaculum Wrist Tendon Cuff */}
        <path
          d={curvedRibbonPath(elbow, wrist, 0.74, 0.87, 1.0, 0, 0, 0, foreR * 0.54)}
          fill={TENDON}
          fillOpacity={0.92}
          stroke={INK}
          strokeWidth={1.05}
        />

        {detailed && (
          <path
            d={[
              striationArc(shoulder, elbow, 0.04, 0.36, outerSign * 4, outerSign * 1),
              striationArc(shoulder, elbow, 0.24, 0.80, innerSign * 3, innerSign * 2),
              striationArc(elbow, wrist, 0.10, 0.68, outerSign * 4, outerSign * 2),
              striationArc(elbow, wrist, 0.14, 0.66, innerSign * 3, innerSign * 1),
            ].join(' ')}
            stroke="rgba(35, 29, 24, 0.36)"
            strokeWidth={0.8}
            fill="none"
          />
        )}
      </g>
    );
  };

  const renderLegMuscles = (
    hip: ProjectedPoint,
    knee: ProjectedPoint,
    ankle: ProjectedPoint,
    sideSign: number,
  ) => {
    const outerSign = isSide ? 1 : sideSign;
    const innerSign = -outerSign;

    return (
      <g>
        {isBack ? (
          <>
            {/* Biceps Femoris (lateral posterior) & Semitendinosus/Semimembranosus (medial) */}
            <path
              d={spindlePath(
                hip,
                knee,
                0.04,
                0.44,
                0.96,
                outerSign > 0 ? thighR * 0.94 : thighR * 0.42,
                outerSign > 0 ? thighR * 0.42 : thighR * 0.94,
                outerSign * 4,
              )}
              fill={FLEXOR}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.25}
            />
            <path
              d={spindlePath(
                hip,
                knee,
                0.04,
                0.42,
                0.96,
                innerSign > 0 ? thighR * 0.92 : thighR * 0.38,
                innerSign > 0 ? thighR * 0.38 : thighR * 0.92,
                innerSign * 4,
              )}
              fill={STABILIZER}
              fillOpacity={0.86}
              stroke={INK}
              strokeWidth={1.15}
            />
            {/* Gracilis Inner Strap */}
            <path
              d={curvedRibbonPath(hip, knee, 0.06, 0.46, 0.94, innerSign * thighR * 0.68, innerSign * thighR * 0.66, innerSign * s.kneeHalfW * 0.56, 3.2)}
              fill={TENDON}
              fillOpacity={0.82}
              stroke={INK}
              strokeWidth={0.9}
            />
          </>
        ) : (
          <>
            {/* Full Vastus Lateralis Outer Thigh Sweep (eliminates bare outer gap!) */}
            <path
              d={spindlePath(
                hip,
                knee,
                0.08,
                0.48,
                0.95,
                outerSign > 0 ? thighR * 1.02 : thighR * 0.48,
                outerSign > 0 ? thighR * 0.48 : thighR * 1.02,
                outerSign * 4.5,
              )}
              fill={EXTENSOR}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.2}
            />
            {/* Hip Adductor Triangle (Pectineus / Adductor Longus / Gracilis) filling inner thigh */}
            {!isSide && (
              <path
                d={spindlePath(
                  hip,
                  knee,
                  0.04,
                  0.30,
                  0.78,
                  innerSign > 0 ? thighR * 0.98 : thighR * 0.25,
                  innerSign > 0 ? thighR * 0.25 : thighR * 0.98,
                  innerSign * 5,
                )}
                fill={FLEXOR}
                fillOpacity={0.86}
                stroke={INK}
                strokeWidth={1.15}
              />
            )}
            {/* Vastus Medialis Obliquus (VMO classic teardrop above inner knee) */}
            <path
              d={spindlePath(
                hip,
                knee,
                0.48,
                0.76,
                0.97,
                innerSign > 0 ? thighR * 0.72 : thighR * 0.22,
                innerSign > 0 ? thighR * 0.22 : thighR * 0.72,
                innerSign * 4,
              )}
              fill={EXTENSOR}
              fillOpacity={0.94}
              stroke={INK}
              strokeWidth={1.15}
            />
            {/* Rectus Femoris Central Anterior Teardrop */}
            <path
              d={spindlePath(hip, knee, 0.06, 0.44, 0.88, thighR * 0.48, thighR * 0.48)}
              fill={EXTENSOR}
              fillOpacity={0.94}
              stroke={INK}
              strokeWidth={1.2}
            />
            {/* Tensor Fasciae Latae Top-Lateral Hip Pocket */}
            <path
              d={spindlePath(
                hip,
                knee,
                -0.02,
                0.16,
                0.38,
                outerSign > 0 ? thighR * 0.86 : 2,
                outerSign > 0 ? 2 : thighR * 0.86,
                outerSign * thighR * 0.42,
              )}
              fill={STABILIZER}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.1}
            />
            {/* Iliotibial (IT) Band Lateral Tendon Strap */}
            <path
              d={curvedRibbonPath(
                hip,
                knee,
                0.18,
                0.56,
                0.98,
                outerSign * thighR * 0.84,
                outerSign * thighR * 0.86,
                outerSign * s.kneeHalfW * 0.76,
                3.4,
              )}
              fill={TENDON}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={0.95}
            />
            {/* Sartorius Sweeping Diagonal S-Ribbon (ASIS -> Pes Anserinus inner knee) */}
            <path
              d={curvedRibbonPath(
                hip,
                knee,
                0.02,
                0.52,
                0.96,
                outerSign * thighR * 0.56,
                innerSign * thighR * 0.14,
                innerSign * s.kneeHalfW * 0.74,
                3.2,
              )}
              fill={SPIRAL}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.0}
            />
          </>
        )}

        {/* Patellar / Popliteal Knee Tendon Apron */}
        <path
          d={spindlePath(hip, knee, 0.84, 0.98, 1.12, s.kneeHalfW * 0.55, s.kneeHalfW * 0.55)}
          fill={TENDON}
          fillOpacity={0.92}
          stroke={INK}
          strokeWidth={1.1}
        />

        {/* LOWER LEG (CRUS) */}
        {isBack ? (
          <>
            {/* Soleus Deeper Stabilizer Shelf */}
            <path
              d={spindlePath(knee, ankle, 0.24, 0.54, 0.84, calfR * 0.88, calfR * 0.88)}
              fill={STABILIZER}
              fillOpacity={0.86}
              stroke={INK}
              strokeWidth={1.15}
            />
            {/* Twin Gastrocnemius Heads (medial sits noticeably lower & fuller) */}
            <path
              d={spindlePath(
                knee,
                ankle,
                0.04,
                0.32,
                0.62,
                innerSign > 0 ? calfR * 0.78 : calfR * 0.24,
                innerSign > 0 ? calfR * 0.24 : calfR * 0.78,
                innerSign * 5.2,
              )}
              fill={FLEXOR}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.2}
            />
            <path
              d={spindlePath(
                knee,
                ankle,
                0.04,
                0.28,
                0.56,
                outerSign > 0 ? calfR * 0.76 : calfR * 0.24,
                outerSign > 0 ? calfR * 0.24 : calfR * 0.76,
                outerSign * 5.2,
              )}
              fill={FLEXOR}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.2}
            />
            {/* Tapered Achilles Tendon Plate descending into Calcaneus */}
            <path
              d={curvedRibbonPath(knee, ankle, 0.48, 0.74, 1.0, 0, 0, 0, s.ankleHalfW * 0.46)}
              fill={TENDON}
              fillOpacity={0.94}
              stroke={INK}
              strokeWidth={1.05}
            />
          </>
        ) : (
          <>
            {/* Gastrocnemius / Soleus Rear & Inner Silhouette Bulge */}
            <path
              d={spindlePath(
                knee,
                ankle,
                0.08,
                0.34,
                0.76,
                isSide ? calfR * 0.96 : calfR * 0.94,
                isSide ? calfR * 0.36 : calfR * 0.94,
                isSide ? calfR * 0.25 : 0,
              )}
              fill={FLEXOR}
              fillOpacity={0.86}
              stroke={INK}
              strokeWidth={1.2}
            />
            {/* Peroneus Longus Outer Stabilizer Column */}
            <path
              d={curvedRibbonPath(
                knee,
                ankle,
                0.10,
                0.42,
                0.86,
                outerSign * calfR * 0.68,
                outerSign * calfR * 0.72,
                outerSign * s.ankleHalfW * 0.62,
                calfR * 0.26,
              )}
              fill={STABILIZER}
              fillOpacity={0.88}
              stroke={INK}
              strokeWidth={1.0}
            />
            {/* Tibialis Anterior Classic Lateral-Shin Dorsiflexor */}
            <path
              d={spindlePath(
                knee,
                ankle,
                0.08,
                0.36,
                0.84,
                outerSign > 0 ? calfR * 0.56 : calfR * 0.32,
                outerSign > 0 ? calfR * 0.32 : calfR * 0.56,
                isSide ? -calfR * 0.32 : outerSign * 2,
              )}
              fill={FLEXOR}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.15}
            />
            {/* Side Profile Achilles Cord + Front Extensor Retinaculum */}
            <path
              d={curvedRibbonPath(
                knee,
                ankle,
                0.62,
                0.82,
                1.0,
                isSide ? calfR * 0.36 : 0,
                isSide ? s.ankleHalfW * 0.34 : 0,
                isSide ? s.ankleHalfW * 0.28 : 0,
                s.ankleHalfW * 0.44,
              )}
              fill={TENDON}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.0}
            />
          </>
        )}

        {detailed && (
          <path
            d={[
              striationArc(hip, knee, 0.14, 0.80, outerSign * 5, outerSign * 2),
              striationArc(hip, knee, 0.14, 0.78, innerSign * 4, innerSign * 2),
              striationArc(knee, ankle, 0.14, 0.62, outerSign * 3, outerSign * 1),
              striationArc(knee, ankle, 0.16, 0.62, innerSign * 3, innerSign * 1),
            ].join(' ')}
            stroke="rgba(35, 29, 24, 0.36)"
            strokeWidth={0.8}
            fill="none"
          />
        )}
      </g>
    );
  };

  return (
    <g
      data-testid="tight-muscle-vector-layer"
      data-angle={angle}
      opacity={opacity}
      pointerEvents="none"
    >
      {/* Head / Masseter & Cranial Wash */}
      <ellipse
        cx={p.headCenter.x}
        cy={p.headCenter.y}
        rx={s.headHalfW * 0.88}
        ry={Math.max(24, Math.abs(p.chin.y - p.crown.y) * 0.44)}
        fill="#EEDAC0"
        fillOpacity={0.72}
        stroke={INK}
        strokeWidth={1.2}
      />

      {/* NECK COLLAR & TRAPEZIUS HOOD */}
      {!isSide ? (
        <g>
          {/* Upper Trapezius curving smoothly from base of skull across neck out to acromion */}
          <path
            d={`M ${(p.neck.x - s.neckHalfW * 0.82).toFixed(1)},${(p.headCenter.y + 22).toFixed(1)}
                Q ${p.neck.x.toFixed(1)},${(p.headCenter.y + 18).toFixed(1)} ${(p.neck.x + s.neckHalfW * 0.82).toFixed(1)},${(p.headCenter.y + 22).toFixed(1)}
                Q ${(p.clavicleL.x + (p.shoulderL.x - p.clavicleL.x) * 0.56).toFixed(1)},${(p.sternalNotch.y - 16).toFixed(1)} ${p.shoulderL.x.toFixed(1)},${p.shoulderL.y.toFixed(1)}
                L ${p.chestCenter.x.toFixed(1)},${(isBack ? p.chestCenter.y + 42 : p.sternalNotch.y + 10).toFixed(1)}
                L ${p.shoulderR.x.toFixed(1)},${p.shoulderR.y.toFixed(1)}
                Q ${(p.clavicleR.x + (p.shoulderR.x - p.clavicleR.x) * 0.56).toFixed(1)},${(p.sternalNotch.y - 16).toFixed(1)} ${(p.neck.x - s.neckHalfW * 0.82).toFixed(1)},${(p.headCenter.y + 22).toFixed(1)} Z`}
            fill={STABILIZER}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.25}
          />
          {isBack ? (
            /* C7 Nuchal Tendon Kite */
            <ellipse
              cx={p.neck.x}
              cy={p.sternalNotch.y - 2}
              rx={10}
              ry={18}
              fill={TENDON}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.0}
            />
          ) : (
            <>
              {/* Sternocleidomastoid Twin V Cords sweeping mastoid -> sternal notch */}
              <path
                d={curvedRibbonPath(p.headCenter, p.sternalNotch, 0.36, 0.68, 1.0, s.neckHalfW * 0.72, s.neckHalfW * 0.42, 4, 4.5)}
                fill={SPIRAL}
                fillOpacity={0.9}
                stroke={INK}
                strokeWidth={1.05}
              />
              <path
                d={curvedRibbonPath(p.headCenter, p.sternalNotch, 0.36, 0.68, 1.0, -s.neckHalfW * 0.72, -s.neckHalfW * 0.42, -4, 4.5)}
                fill={SPIRAL}
                fillOpacity={0.9}
                stroke={INK}
                strokeWidth={1.05}
              />
            </>
          )}
        </g>
      ) : (
        <g>
          {/* Side Profile Splenius & Upper Trapezius Posterior Slope */}
          <path
            d={`M ${(p.headCenter.x + 8).toFixed(1)},${(p.headCenter.y + 18).toFixed(1)}
                Q ${(p.neck.x + 18).toFixed(1)},${p.neck.y.toFixed(1)} ${(p.sternalNotch.x + 28).toFixed(1)},${(p.sternalNotch.y + 12).toFixed(1)}
                L ${p.sternalNotch.x.toFixed(1)},${p.sternalNotch.y.toFixed(1)} Z`}
            fill={STABILIZER}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.2}
          />
          {/* Side Sternocleidomastoid Diagonal Bridge */}
          <path
            d={curvedRibbonPath(p.headCenter, p.sternalNotch, 0.34, 0.66, 0.98, 10, 6, 0, 5.5)}
            fill={SPIRAL}
            fillOpacity={0.92}
            stroke={INK}
            strokeWidth={1.1}
          />
        </g>
      )}

      {/* TORSO MUSCULATURE */}
      {isBack ? (
        <g>
          {/* Sweeping Latissimus Dorsi Wings framing back waist up to humerus */}
          <path
            d={`M ${p.chestCenter.x.toFixed(1)},${(p.chestCenter.y - 10).toFixed(1)}
                C ${(p.chestCenter.x + chestW * 0.72).toFixed(1)},${(p.chestCenter.y - 26).toFixed(1)} ${(p.chestCenter.x + chestW * 0.98).toFixed(1)},${(p.chestCenter.y - 8).toFixed(1)} ${(p.waist.x + waistW * 0.88).toFixed(1)},${p.waist.y.toFixed(1)}
                Q ${(p.pelvisCenter.x + pelvisW * 0.72).toFixed(1)},${(p.pelvisCenter.y - 16).toFixed(1)} ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 8).toFixed(1)}
                Q ${(p.pelvisCenter.x - pelvisW * 0.72).toFixed(1)},${(p.pelvisCenter.y - 16).toFixed(1)} ${(p.waist.x - waistW * 0.88).toFixed(1)},${p.waist.y.toFixed(1)}
                C ${(p.chestCenter.x - chestW * 0.98).toFixed(1)},${(p.chestCenter.y - 8).toFixed(1)} ${(p.chestCenter.x - chestW * 0.72).toFixed(1)},${(p.chestCenter.y - 26).toFixed(1)} ${p.chestCenter.x.toFixed(1)},${(p.chestCenter.y - 10).toFixed(1)} Z`}
            fill={EXTENSOR}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.25}
          />

          {/* Middle & Lower Trapezius Kite tapering to T12 */}
          <path
            d={`M ${p.shoulderL.x.toFixed(1)},${p.shoulderL.y.toFixed(1)}
                Q ${(p.scapulaL.x + 12).toFixed(1)},${(p.chestCenter.y - 22).toFixed(1)} ${p.xiphoid.x.toFixed(1)},${(p.xiphoid.y - 6).toFixed(1)}
                Q ${(p.scapulaR.x - 12).toFixed(1)},${(p.chestCenter.y - 22).toFixed(1)} ${p.shoulderR.x.toFixed(1)},${p.shoulderR.y.toFixed(1)}
                Q ${p.sternalNotch.x.toFixed(1)},${(p.sternalNotch.y - 12).toFixed(1)} ${p.shoulderL.x.toFixed(1)},${p.shoulderL.y.toFixed(1)} Z`}
            fill={STABILIZER}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.2}
          />

          {/* Infraspinatus & Teres Major/Minor Scapular Muscles */}
          {[p.scapulaL, p.scapulaR].map((sc, idx) => (
            <ellipse
              key={idx}
              cx={sc.x}
              cy={sc.y + 14}
              rx={21}
              ry={18}
              fill={idx === 0 ? STABILIZER : STABILIZER}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.1}
            />
          ))}

          {/* Thoracolumbar Fascia Silver-Teal Diamond over Lumbar Spine */}
          <path
            d={`M ${p.xiphoid.x.toFixed(1)},${(p.xiphoid.y - 10).toFixed(1)}
                Q ${(p.waist.x + waistW * 0.44).toFixed(1)},${p.waist.y.toFixed(1)} ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 4).toFixed(1)}
                Q ${(p.waist.x - waistW * 0.44).toFixed(1)},${p.waist.y.toFixed(1)} ${p.xiphoid.x.toFixed(1)},${(p.xiphoid.y - 10).toFixed(1)} Z`}
            fill={TENDON}
            fillOpacity={0.92}
            stroke={INK}
            strokeWidth={1.15}
          />

          {/* External Oblique Lateral Flanks */}
          {[-1, 1].map((sgn) => (
            <path
              key={sgn}
              d={`M ${(p.waist.x + sgn * waistW * 0.68).toFixed(1)},${(p.xiphoid.y + 6).toFixed(1)}
                  Q ${(p.waist.x + sgn * waistW * 0.98).toFixed(1)},${p.waist.y.toFixed(1)} ${(p.pelvisCenter.x + sgn * pelvisW * 0.92).toFixed(1)},${(p.pelvisCenter.y - 14).toFixed(1)}
                  L ${(p.pelvisCenter.x + sgn * pelvisW * 0.56).toFixed(1)},${(p.pelvisCenter.y - 18).toFixed(1)} Z`}
              fill={STABILIZER}
              fillOpacity={0.86}
              stroke={INK}
              strokeWidth={1.1}
            />
          ))}

          {/* Gluteus Medius Top Shelf */}
          <path
            d={`M ${(p.pelvisCenter.x - pelvisW * 0.90).toFixed(1)},${(p.pelvisCenter.y - 18).toFixed(1)}
                Q ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 34).toFixed(1)} ${(p.pelvisCenter.x + pelvisW * 0.90).toFixed(1)},${(p.pelvisCenter.y - 18).toFixed(1)}
                L ${(p.pelvisCenter.x + pelvisW * 0.72).toFixed(1)},${p.pelvisCenter.y.toFixed(1)}
                L ${(p.pelvisCenter.x - pelvisW * 0.72).toFixed(1)},${p.pelvisCenter.y.toFixed(1)} Z`}
            fill={STABILIZER}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.15}
          />

          {/* Twin Rounded Gluteus Maximus Extensors */}
          {[-1, 1].map((sgn) => (
            <path
              key={sgn}
              d={`M ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 6).toFixed(1)}
                  Q ${(p.pelvisCenter.x + sgn * pelvisW * 0.84).toFixed(1)},${(p.pelvisCenter.y - 12).toFixed(1)} ${(p.pelvisCenter.x + sgn * pelvisW * 0.96).toFixed(1)},${(p.pubis.y + 8).toFixed(1)}
                  Q ${(p.pelvisCenter.x + sgn * pelvisW * 0.56).toFixed(1)},${(p.pubis.y + 24).toFixed(1)} ${p.pubis.x.toFixed(1)},${(p.pubis.y + 12).toFixed(1)} Z`}
              fill={EXTENSOR}
              fillOpacity={0.92}
              stroke={INK}
              strokeWidth={1.25}
            />
          ))}
        </g>
      ) : isSide ? (
        <g>
          {/* Side Profile Pectoralis Rounded Front Arch */}
          <path
            d={`M ${(p.sternalNotch.x - 14).toFixed(1)},${(p.sternalNotch.y + 4).toFixed(1)}
                C ${(p.chestCenter.x - chestW * 1.05).toFixed(1)},${(p.chestCenter.y - 8).toFixed(1)} ${(p.chestCenter.x - chestW * 0.96).toFixed(1)},${(p.chestCenter.y + 24).toFixed(1)} ${(p.xiphoid.x - 10).toFixed(1)},${(p.chestCenter.y + 24).toFixed(1)}
                L ${(p.shoulderL.x + 12).toFixed(1)},${(p.chestCenter.y + 8).toFixed(1)}
                Q ${(p.shoulderL.x + 8).toFixed(1)},${p.sternalNotch.y.toFixed(1)} ${(p.sternalNotch.x - 14).toFixed(1)},${(p.sternalNotch.y + 4).toFixed(1)} Z`}
            fill={FLEXOR}
            fillOpacity={0.9}
            stroke={INK}
            strokeWidth={1.25}
          />
          {/* Posterior Latissimus Dorsi Profile Sweep */}
          <path
            d={`M ${(p.chestCenter.x + chestW * 0.18).toFixed(1)},${(p.chestCenter.y - 18).toFixed(1)}
                Q ${(p.chestCenter.x + chestW * 0.98).toFixed(1)},${(p.chestCenter.y + 10).toFixed(1)} ${(p.waist.x + waistW * 0.84).toFixed(1)},${(p.waist.y + 10).toFixed(1)}
                L ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 14).toFixed(1)}
                L ${(p.waist.x - 6).toFixed(1)},${(p.chestCenter.y + 10).toFixed(1)} Z`}
            fill={EXTENSOR}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.2}
          />
          {/* Side Rectus Abdominis Anterior Curve */}
          <path
            d={`M ${(p.xiphoid.x - 12).toFixed(1)},${(p.chestCenter.y + 22).toFixed(1)}
                Q ${(p.waist.x - waistW * 0.96).toFixed(1)},${p.waist.y.toFixed(1)} ${(p.pubis.x - 12).toFixed(1)},${p.pubis.y.toFixed(1)}
                L ${(p.pubis.x + 4).toFixed(1)},${p.pubis.y.toFixed(1)}
                L ${(p.waist.x - 4).toFixed(1)},${(p.chestCenter.y + 24).toFixed(1)} Z`}
            fill={FLEXOR}
            fillOpacity={0.86}
            stroke={INK}
            strokeWidth={1.15}
          />
          {/* External Oblique Flank Pad + Serratus Anterior Ribs */}
          <path
            d={`M ${(p.xiphoid.x - 8).toFixed(1)},${(p.chestCenter.y + 18).toFixed(1)}
                Q ${(p.waist.x + 8).toFixed(1)},${(p.waist.y + 28).toFixed(1)} ${(p.pelvisCenter.x + 12).toFixed(1)},${(p.pelvisCenter.y - 4).toFixed(1)}
                Q ${(p.waist.x + waistW * 0.72).toFixed(1)},${(p.waist.y - 6).toFixed(1)} ${(p.chestCenter.x + chestW * 0.45).toFixed(1)},${(p.chestCenter.y + 10).toFixed(1)} Z`}
            fill={STABILIZER}
            fillOpacity={0.88}
            stroke={INK}
            strokeWidth={1.15}
          />
          {/* Side Gluteus Medius & Prominent Curved Gluteus Maximus */}
          <path
            d={`M ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 26).toFixed(1)}
                Q ${(p.pelvisCenter.x + pelvisW * 1.04).toFixed(1)},${(p.pelvisCenter.y - 12).toFixed(1)} ${(p.pelvisCenter.x + pelvisW * 0.98).toFixed(1)},${(p.pubis.y + 14).toFixed(1)}
                Q ${(p.hipL.x + 18).toFixed(1)},${(p.pubis.y + 22).toFixed(1)} ${(p.hipL.x - 6).toFixed(1)},${(p.pubis.y + 8).toFixed(1)}
                L ${p.pelvisCenter.x.toFixed(1)},${(p.pelvisCenter.y - 26).toFixed(1)} Z`}
            fill={EXTENSOR}
            fillOpacity={0.92}
            stroke={INK}
            strokeWidth={1.25}
          />
        </g>
      ) : (
        <g>
          {/* Latissimus Dorsi lateral back edge peeking beneath chest */}
          {[-1, 1].map((sgn) => (
            <path
              key={`lat-${sgn}`}
              d={`M ${(p.chestCenter.x + sgn * chestW * 0.56).toFixed(1)},${(p.chestCenter.y + 12).toFixed(1)}
                  Q ${(p.chestCenter.x + sgn * chestW * 0.98).toFixed(1)},${(p.chestCenter.y + 4).toFixed(1)} ${(p.waist.x + sgn * waistW * 0.78).toFixed(1)},${(p.waist.y - 16).toFixed(1)}
                  L ${(p.waist.x + sgn * waistW * 0.46).toFixed(1)},${(p.waist.y - 10).toFixed(1)} Z`}
              fill={EXTENSOR}
              fillOpacity={0.82}
              stroke={INK}
              strokeWidth={1.05}
            />
          ))}

          {/* External Oblique Rounded Flanks hugging Iliac Crest */}
          {[-1, 1].map((sgn) => (
            <path
              key={`obl-${sgn}`}
              d={`M ${(p.chestCenter.x + sgn * chestW * 0.76).toFixed(1)},${(p.chestCenter.y + 8).toFixed(1)}
                  C ${(p.waist.x + sgn * waistW * 0.96).toFixed(1)},${(p.waist.y - 18).toFixed(1)} ${(p.pelvisCenter.x + sgn * pelvisW * 0.98).toFixed(1)},${(p.pelvisCenter.y - 20).toFixed(1)} ${(p.pelvisCenter.x + sgn * pelvisW * 0.92).toFixed(1)},${(p.pelvisCenter.y + 4).toFixed(1)}
                  Q ${(p.pelvisCenter.x + sgn * pelvisW * 0.44).toFixed(1)},${(p.pubis.y + 2).toFixed(1)} ${(p.waist.x + sgn * waistW * 0.40).toFixed(1)},${(p.waist.y - 4).toFixed(1)}
                  Z`}
              fill={STABILIZER}
              fillOpacity={0.88}
              stroke={INK}
              strokeWidth={1.15}
            />
          ))}

          {/* Serratus Anterior Rib Slips wrapping lateral chest border */}
          {[-1, 1].map((sgn) => (
            <path
              key={`ser-${sgn}`}
              d={`M ${(p.chestCenter.x + sgn * chestW * 0.78).toFixed(1)},${(p.chestCenter.y + 4).toFixed(1)}
                  Q ${(p.chestCenter.x + sgn * chestW * 0.90).toFixed(1)},${(p.chestCenter.y + 26).toFixed(1)} ${(p.waist.x + sgn * waistW * 0.72).toFixed(1)},${(p.xiphoid.y + 14).toFixed(1)}
                  L ${(p.waist.x + sgn * waistW * 0.42).toFixed(1)},${(p.xiphoid.y + 10).toFixed(1)} Z`}
              fill={STABILIZER}
              fillOpacity={0.9}
              stroke={INK}
              strokeWidth={1.0}
            />
          ))}

          {/* Segmented Rounded Rectus Abdominis Columns anchored seamlessly behind lower pecs */}
          <path
            d={`M ${(p.xiphoid.x - chestW * 0.40).toFixed(1)},${(p.chestCenter.y + 12).toFixed(1)}
                L ${(p.xiphoid.x + chestW * 0.40).toFixed(1)},${(p.chestCenter.y + 12).toFixed(1)}
                Q ${(p.waist.x + waistW * 0.48).toFixed(1)},${p.waist.y.toFixed(1)} ${(p.pubis.x + 15).toFixed(1)},${p.pubis.y.toFixed(1)}
                Q ${p.pubis.x.toFixed(1)},${(p.pubis.y + 8).toFixed(1)} ${(p.pubis.x - 15).toFixed(1)},${p.pubis.y.toFixed(1)}
                Q ${(p.waist.x - waistW * 0.48).toFixed(1)},${p.waist.y.toFixed(1)} ${(p.xiphoid.x - chestW * 0.40).toFixed(1)},${(p.chestCenter.y + 12).toFixed(1)} Z`}
            fill={FLEXOR}
            fillOpacity={0.9}
            stroke={INK}
            strokeWidth={1.2}
          />

          {/* Rounded Twin Pectoralis Major Fans sweeping across clavicular origin into humeral tendon */}
          {(
            [
              [p.shoulderL, p.elbowL],
              [p.shoulderR, p.elbowR],
            ] as const
          ).map(([sh, el], idx) => {
            const sgn = sh.x >= p.sternalNotch.x ? 1 : -1;
            const ins = lerpPt(sh, el, 0.16);
            const clavMidX = (p.sternalNotch.x + sh.x) * 0.52;
            return (
              <path
                key={`pec-${idx}`}
                d={`M ${p.sternalNotch.x.toFixed(1)},${(p.sternalNotch.y + 3).toFixed(1)}
                    Q ${clavMidX.toFixed(1)},${(p.sternalNotch.y + 5).toFixed(1)} ${ins.x.toFixed(1)},${(ins.y + 5).toFixed(1)}
                    Q ${(sh.x + sgn * 2).toFixed(1)},${(sh.y + 18).toFixed(1)} ${(p.chestCenter.x + sgn * chestW * 0.84).toFixed(1)},${(p.chestCenter.y + 18).toFixed(1)}
                    C ${(p.chestCenter.x + sgn * chestW * 0.48).toFixed(1)},${(p.chestCenter.y + 28).toFixed(1)} ${(p.chestCenter.x + sgn * 10).toFixed(1)},${(p.chestCenter.y + 22).toFixed(1)} ${p.sternalNotch.x.toFixed(1)},${(p.chestCenter.y + 18).toFixed(1)}
                    Z`}
                fill={FLEXOR}
                fillOpacity={0.92}
                stroke={INK}
                strokeWidth={1.25}
              />
            );
          })}
          {/* Tendon aponeurosis band along lower abdomen & linea alba */}
          <path
            d={`M ${(p.pubis.x - 28).toFixed(1)},${(p.pelvisCenter.y - 6).toFixed(1)}
                Q ${p.pubis.x.toFixed(1)},${(p.pubis.y + 10).toFixed(1)} ${(p.pubis.x + 28).toFixed(1)},${(p.pelvisCenter.y - 6).toFixed(1)}
                L ${(p.pubis.x + 13).toFixed(1)},${(p.pubis.y + 4).toFixed(1)}
                L ${(p.pubis.x - 13).toFixed(1)},${(p.pubis.y + 4).toFixed(1)} Z`}
            fill={TENDON}
            fillOpacity={0.86}
            stroke={INK}
            strokeWidth={1.0}
          />
          <line
            x1={p.xiphoid.x}
            y1={p.chestCenter.y + 16}
            x2={p.pubis.x}
            y2={p.pubis.y}
            stroke={TENDON}
            strokeWidth={2.2}
          />
          {[0.24, 0.54, 0.84].map((t) => {
            const bandY = p.chestCenter.y + 18 + (p.waist.y - p.chestCenter.y) * t;
            return (
              <path
                key={t}
                d={`M ${(p.waist.x - waistW * 0.38).toFixed(1)},${bandY.toFixed(1)} Q ${p.waist.x.toFixed(1)},${(bandY + 4).toFixed(1)} ${(p.waist.x + waistW * 0.38).toFixed(1)},${bandY.toFixed(1)}`}
                fill="none"
                stroke={TENDON}
                strokeWidth={1.6}
              />
            );
          })}

          {detailed && (
            <path
              d={`M ${p.sternalNotch.x + 4},${p.sternalNotch.y + 14} Q ${(p.sternalNotch.x + p.shoulderL.x) * 0.5},${p.chestCenter.y} ${p.shoulderL.x - 6},${p.shoulderL.y + 18}
                  M ${p.sternalNotch.x - 4},${p.sternalNotch.y + 14} Q ${(p.sternalNotch.x + p.shoulderR.x) * 0.5},${p.chestCenter.y} ${p.shoulderR.x + 6},${p.shoulderR.y + 18}`}
              stroke="rgba(35, 29, 24, 0.34)"
              strokeWidth={0.85}
              fill="none"
            />
          )}
        </g>
      )}

      {/* LIMB MUSCULATURE (Tracks Neutral, Vitruvian, Front, Side & Back identically) */}
      {isSide ? (
        <>
          {renderLegMuscles(p.hipL, p.kneeL, p.ankleL, 1)}
          {renderArmMuscles(p.shoulderL, p.elbowL, p.wristL, 1)}
        </>
      ) : (
        <>
          {renderLegMuscles(p.hipL, p.kneeL, p.ankleL, shoulderSpanSign)}
          {renderLegMuscles(p.hipR, p.kneeR, p.ankleR, -shoulderSpanSign)}
          {renderArmMuscles(p.shoulderL, p.elbowL, p.wristL, shoulderSpanSign)}
          {renderArmMuscles(p.shoulderR, p.elbowR, p.wristR, -shoulderSpanSign)}
        </>
      )}
    </g>
  );
}

interface ProjectedBoneHitboxesProps {
  projected: ProjectedRigLandmarks;
  activeBoneId: BoneGroupId | null;
  hoveredBoneId: BoneGroupId | null;
  onHoverBone: (id: BoneGroupId | null) => void;
  onSelectBone: (id: BoneGroupId) => void;
}

/**
 * 12 Clickable & Hoverable Anatomical Regions dynamically bound to 3D projected skeletal landmarks.
 */
export function ProjectedBoneHitboxes({
  projected: p,
  activeBoneId,
  hoveredBoneId,
  onHoverBone,
  onSelectBone,
}: ProjectedBoneHitboxesProps) {
  const s = p.skinSlices;

  const boneProps = (id: BoneGroupId) => {
    const highlighted = activeBoneId === id || hoveredBoneId === id;
    return {
      'data-bone-id': id,
      role: 'button' as const,
      tabIndex: 0,
      'aria-label': id,
      style: {
        cursor: 'pointer',
        filter: highlighted ? 'drop-shadow(0 0 8px rgba(184, 59, 75, 0.52))' : undefined,
      },
      onPointerEnter: () => onHoverBone(id),
      onPointerLeave: () => onHoverBone(null),
      onClick: (e: React.MouseEvent<SVGGElement>) => {
        e.stopPropagation();
        onSelectBone(id);
      },
      onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelectBone(id);
        }
      },
    };
  };

  const highlightStroke = (id: BoneGroupId) => {
    const active = activeBoneId === id || hoveredBoneId === id;
    return {
      fill: active ? 'rgba(184, 59, 75, 0.14)' : 'transparent',
      stroke: active ? '#B83B4B' : 'transparent',
      strokeWidth: active ? 2.2 : 0,
    };
  };

  const midL = (a: ProjectedPoint, b: ProjectedPoint) => ({
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
  });

  return (
    <g data-testid="projected-bone-hitboxes">
      <g {...boneProps('cranium')}>
        <ellipse
          cx={p.headCenter.x}
          cy={p.headCenter.y}
          rx={s.headHalfW}
          ry={Math.max(26, Math.abs(p.chin.y - p.crown.y) * 0.52)}
          {...highlightStroke('cranium')}
        />
      </g>

      <g {...boneProps('clavicle')}>
        <rect
          x={Math.min(p.shoulderL.x, p.shoulderR.x) - 10}
          y={Math.min(p.clavicleL.y, p.clavicleR.y) - 18}
          width={Math.max(46, Math.abs(p.shoulderL.x - p.shoulderR.x) + 20)}
          height={36}
          rx={16}
          {...highlightStroke('clavicle')}
        />
      </g>

      <g {...boneProps('ribcage')}>
        <ellipse
          cx={p.chestCenter.x}
          cy={p.chestCenter.y + 8}
          rx={s.chestHalfW}
          ry={Math.max(36, Math.abs(p.xiphoid.y - p.sternalNotch.y) * 0.62)}
          {...highlightStroke('ribcage')}
        />
      </g>

      <g {...boneProps('spine')}>
        <rect
          x={p.waist.x - 24}
          y={p.xiphoid.y - 12}
          width={48}
          height={Math.max(32, p.pelvisCenter.y - p.xiphoid.y + 18)}
          rx={14}
          {...highlightStroke('spine')}
        />
      </g>

      <g {...boneProps('pelvis')}>
        <ellipse
          cx={p.pelvisCenter.x}
          cy={p.pelvisCenter.y}
          rx={s.pelvisHalfW}
          ry={34}
          {...highlightStroke('pelvis')}
        />
      </g>

      <g {...boneProps('humerus')}>
        <path
          d={`${spindlePath(p.shoulderL, p.elbowL, 0.05, 0.5, 0.95, 22, 22)} ${spindlePath(p.shoulderR, p.elbowR, 0.05, 0.5, 0.95, 22, 22)}`}
          {...highlightStroke('humerus')}
        />
      </g>

      <g {...boneProps('radius-ulna')}>
        <path
          d={`${spindlePath(p.elbowL, p.wristL, 0.05, 0.5, 0.95, 20, 20)} ${spindlePath(p.elbowR, p.wristR, 0.05, 0.5, 0.95, 20, 20)}`}
          {...highlightStroke('radius-ulna')}
        />
      </g>

      <g {...boneProps('hands')}>
        {[midL(p.wristL, p.handTipL), midL(p.wristR, p.handTipR)].map((c, idx) => (
          <circle key={idx} cx={c.x} cy={c.y} r={24} {...highlightStroke('hands')} />
        ))}
      </g>

      <g {...boneProps('femur')}>
        <path
          d={`${spindlePath(p.hipL, p.kneeL, 0.06, 0.5, 0.94, 30, 30)} ${spindlePath(p.hipR, p.kneeR, 0.06, 0.5, 0.94, 30, 30)}`}
          {...highlightStroke('femur')}
        />
      </g>

      <g {...boneProps('patella')}>
        {[p.kneeL, p.kneeR].map((k, idx) => (
          <circle key={idx} cx={k.x} cy={k.y} r={22} {...highlightStroke('patella')} />
        ))}
      </g>

      <g {...boneProps('tibia-fibula')}>
        <path
          d={`${spindlePath(p.kneeL, p.ankleL, 0.06, 0.5, 0.94, 24, 24)} ${spindlePath(p.kneeR, p.ankleR, 0.06, 0.5, 0.94, 24, 24)}`}
          {...highlightStroke('tibia-fibula')}
        />
      </g>

      <g {...boneProps('feet')}>
        {[midL(p.ankleL, p.footTipL), midL(p.ankleR, p.footTipR)].map((f, idx) => (
          <circle key={idx} cx={f.x} cy={f.y} r={26} {...highlightStroke('feet')} />
        ))}
      </g>
    </g>
  );
}
