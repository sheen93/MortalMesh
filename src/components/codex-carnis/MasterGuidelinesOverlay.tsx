'use client';

import React from 'react';
import type {
  PaperThemeId,
  ProjectedPoint,
  ProjectedRigLandmarks,
  TechniqueKey,
} from '@/types/codexCarnis';

interface MasterGuidelinesOverlayProps {
  projected: ProjectedRigLandmarks;
  technique: TechniqueKey | null;
  paperTheme: PaperThemeId;
}

function perp(
  a: ProjectedPoint,
  b: ProjectedPoint,
): { nx: number; ny: number; angDeg: number; len: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  return {
    nx: -dy / len,
    ny: dx / len,
    angDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    len,
  };
}

function lerpPt(
  a: { x: number; y: number },
  b: { x: number; y: number },
  t: number,
): { x: number; y: number } {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function LoomisCylinder({
  a,
  b,
  rA,
  rB,
}: {
  a: ProjectedPoint;
  b: ProjectedPoint;
  rA: number;
  rB: number;
}) {
  const { nx, ny, angDeg } = perp(a, b);
  const perpDeg = angDeg + 90;
  const mid = lerpPt(a, b, 0.5);
  const rMid = (rA + rB) * 0.52;

  const ax1 = a.x + nx * rA;
  const ay1 = a.y + ny * rA;
  const ax2 = a.x - nx * rA;
  const ay2 = a.y - ny * rA;
  const bx1 = b.x + nx * rB;
  const by1 = b.y + ny * rB;
  const bx2 = b.x - nx * rB;
  const by2 = b.y - ny * rB;

  return (
    <g>
      <line x1={ax1} y1={ay1} x2={bx1} y2={by1} strokeWidth={1.35} />
      <line x1={ax2} y1={ay2} x2={bx2} y2={by2} strokeWidth={1.35} />
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        strokeWidth={0.85}
        strokeDasharray="3 3"
        opacity={0.62}
      />
      <ellipse
        cx={a.x}
        cy={a.y}
        rx={rA}
        ry={rA * 0.34}
        transform={`rotate(${perpDeg.toFixed(1)} ${a.x} ${a.y})`}
        strokeWidth={1.1}
      />
      <ellipse
        cx={mid.x}
        cy={mid.y}
        rx={rMid}
        ry={rMid * 0.32}
        transform={`rotate(${perpDeg.toFixed(1)} ${mid.x} ${mid.y})`}
        strokeWidth={0.9}
        strokeDasharray="2.5 2.5"
        opacity={0.78}
      />
      <ellipse
        cx={b.x}
        cy={b.y}
        rx={rB}
        ry={rB * 0.34}
        transform={`rotate(${perpDeg.toFixed(1)} ${b.x} ${b.y})`}
        strokeWidth={1.1}
      />
    </g>
  );
}

function BridgmanBlockWedge({
  a,
  b,
  wA,
  wB,
  fillTint,
  bevelBias = 0.25,
  chainTwist = false,
}: {
  a: ProjectedPoint;
  b: ProjectedPoint;
  wA: number;
  wB: number;
  fillTint: string;
  bevelBias?: number;
  chainTwist?: boolean;
}) {
  const { nx, ny } = perp(a, b);
  const pA1 = { x: a.x + nx * wA, y: a.y + ny * wA };
  const pA2 = { x: a.x - nx * wA, y: a.y - ny * wA };
  const pB1 = { x: b.x + nx * wB, y: b.y + ny * wB };
  const pB2 = { x: b.x - nx * wB, y: b.y - ny * wB };
  const bevelTop = lerpPt(pA2, pA1, bevelBias);
  const bevelBot = lerpPt(pB2, pB1, chainTwist ? 1 - bevelBias : bevelBias);

  return (
    <g>
      <polygon
        points={`${pA1.x.toFixed(1)},${pA1.y.toFixed(1)} ${pB1.x.toFixed(1)},${pB1.y.toFixed(1)} ${pB2.x.toFixed(1)},${pB2.y.toFixed(1)} ${pA2.x.toFixed(1)},${pA2.y.toFixed(1)}`}
        fill={fillTint}
        strokeWidth={1.45}
      />
      <line
        x1={bevelTop.x}
        y1={bevelTop.y}
        x2={bevelBot.x}
        y2={bevelBot.y}
        strokeWidth={1.1}
      />
      <line
        x1={lerpPt(pA1, pB1, 0.5).x}
        y1={lerpPt(pA1, pB1, 0.5).y}
        x2={lerpPt(pA2, pB2, 0.5).x}
        y2={lerpPt(pA2, pB2, 0.5).y}
        strokeWidth={0.9}
        strokeDasharray="3 2"
        opacity={0.72}
      />
    </g>
  );
}

function VilppuWrappingRings({
  a,
  b,
  rA,
  rB,
}: {
  a: ProjectedPoint;
  b: ProjectedPoint;
  rA: number;
  rB: number;
}) {
  const { angDeg } = perp(a, b);
  const rotDeg = angDeg + 90;
  return (
    <g>
      {[0.2, 0.5, 0.8].map((t) => {
        const c = lerpPt(a, b, t);
        const rx = rA + (rB - rA) * t;
        const ry = rx * 0.4;
        return (
          <g
            key={t}
            transform={`translate(${c.x.toFixed(1)}, ${c.y.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`}
          >
            <path d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`} strokeWidth={1.35} />
            <path
              d={`M ${rx} 0 A ${rx} ${ry} 0 0 1 ${-rx} 0`}
              strokeWidth={0.95}
              strokeDasharray="3 3"
              opacity={0.58}
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Artistic construction overlays (Loomis, Bridgman, Vilppu) anchored to
 * live projected 3D landmarks from the 52-bone Z-Anatomy rig.
 */
export function MasterGuidelinesOverlay({
  projected: p,
  technique,
  paperTheme,
}: MasterGuidelinesOverlayProps) {
  if (!technique) return null;

  const isDarkTheme = paperTheme !== 'aged-parchment';
  const loomisStroke =
    paperTheme === 'indigo-plate'
      ? '#7EC4FF'
      : paperTheme === 'warm-graphite'
        ? '#7EB5F0'
        : '#2E73B8';
  const bridgmanStroke = isDarkTheme ? '#E8735E' : '#A84232';
  const bridgmanFill = isDarkTheme
    ? 'rgba(232, 115, 94, 0.08)'
    : 'rgba(168, 66, 50, 0.045)';
  const vilppuStroke = isDarkTheme ? '#7AC99E' : '#2E6B4E';

  const s = p.skinSlices;
  const isSide = p.orientation === 'side';
  const isBack = p.orientation === 'back';
  const chestW = s.chestHalfW * 0.92;
  const waistW = s.waistHalfW * 0.9;
  const pelvW = s.pelvisHalfW * 0.92;
  const armR = Math.max(9, s.upperArmHalfW * 0.92);
  const foreR = Math.max(7, s.forearmHalfW * 0.9);
  const thighR = Math.max(13, s.thighHalfW * 0.92);
  const calfR = Math.max(10, s.calfHalfW * 0.9);

  if (technique === 'loomis') {
    const headH = Math.max(36, Math.abs(p.chin.y - p.crown.y));
    const craniumR = headH * 0.37;
    const sphereCy = p.crown.y + craniumR;
    const ribRy = Math.max(26, Math.abs(p.xiphoid.y - p.sternalNotch.y) * 0.62);

    return (
      <g
        data-testid="technique-overlay-loomis"
        pointerEvents="none"
        stroke={loomisStroke}
        fill="none"
      >
        <circle cx={p.headCenter.x} cy={sphereCy} r={craniumR} strokeWidth={1.65} />
        <ellipse
          cx={isSide ? p.headCenter.x + 4 : p.headCenter.x + craniumR * 0.72}
          cy={sphereCy}
          rx={isSide ? craniumR * 0.66 : craniumR * 0.22}
          ry={craniumR * 0.66}
          strokeWidth={1.2}
        />
        {!isSide && (
          <ellipse
            cx={p.headCenter.x - craniumR * 0.72}
            cy={sphereCy}
            rx={craniumR * 0.22}
            ry={craniumR * 0.66}
            strokeWidth={1.2}
          />
        )}
        <line
          x1={p.headCenter.x}
          y1={p.crown.y}
          x2={p.chin.x}
          y2={p.chin.y}
          strokeWidth={1.35}
        />
        <line
          x1={p.headCenter.x - craniumR}
          y1={sphereCy}
          x2={p.headCenter.x + craniumR}
          y2={sphereCy}
          strokeWidth={1.25}
        />
        <line
          x1={p.headCenter.x - craniumR * 0.85}
          y1={sphereCy + craniumR * 0.55}
          x2={p.headCenter.x + craniumR * 0.85}
          y2={sphereCy + craniumR * 0.55}
          strokeWidth={1.0}
          opacity={0.8}
        />
        <polygon
          points={`${p.headCenter.x - craniumR * 0.74},${sphereCy} ${p.headCenter.x + craniumR * 0.74},${sphereCy} ${p.chin.x + 9},${p.chin.y} ${p.chin.x - 9},${p.chin.y}`}
          strokeWidth={1.3}
        />

        <LoomisCylinder
          a={p.headCenter}
          b={p.sternalNotch}
          rA={s.neckHalfW * 0.78}
          rB={s.neckHalfW * 0.88}
        />
        <path
          d={`M ${p.shoulderL.x},${p.shoulderL.y} Q ${(p.shoulderL.x + p.sternalNotch.x) * 0.5},${p.sternalNotch.y - 8} ${p.sternalNotch.x},${p.sternalNotch.y} Q ${(p.shoulderR.x + p.sternalNotch.x) * 0.5},${p.sternalNotch.y - 8} ${p.shoulderR.x},${p.shoulderR.y}`}
          strokeWidth={1.6}
        />

        <ellipse
          cx={p.chestCenter.x}
          cy={p.chestCenter.y}
          rx={chestW}
          ry={ribRy}
          strokeWidth={1.65}
        />
        <ellipse
          cx={p.chestCenter.x}
          cy={p.chestCenter.y}
          rx={chestW}
          ry={chestW * 0.28}
          strokeDasharray="3 3"
          strokeWidth={1.0}
          opacity={0.75}
        />
        {!isBack && !isSide && (
          <path
            d={`M ${p.xiphoid.x - chestW * 0.45},${p.xiphoid.y + 12} Q ${p.xiphoid.x},${p.xiphoid.y - 10} ${p.xiphoid.x + chestW * 0.45},${p.xiphoid.y + 12}`}
            strokeWidth={1.25}
          />
        )}
        {isBack && (
          <>
            <polygon
              points={`${p.clavicleL.x + 8},${p.sternalNotch.y + 8} ${p.shoulderL.x - 4},${p.shoulderL.y + 8} ${p.scapulaL.x},${p.chestCenter.y + 8}`}
              strokeWidth={1.15}
            />
            <polygon
              points={`${p.clavicleR.x - 8},${p.sternalNotch.y + 8} ${p.shoulderR.x + 4},${p.shoulderR.y + 8} ${p.scapulaR.x},${p.chestCenter.y + 8}`}
              strokeWidth={1.15}
            />
          </>
        )}

        <line
          x1={p.sternalNotch.x}
          y1={p.sternalNotch.y}
          x2={p.pubis.x}
          y2={p.pubis.y}
          strokeDasharray="5 4"
          strokeWidth={1.3}
        />
        <polygon
          points={`${p.pelvisCenter.x - pelvW * 0.9},${p.pelvisCenter.y - 18} ${p.pelvisCenter.x + pelvW * 0.9},${p.pelvisCenter.y - 18} ${p.pelvisCenter.x + pelvW * 0.65},${p.pubis.y + 12} ${p.pelvisCenter.x - pelvW * 0.65},${p.pubis.y + 12}`}
          strokeWidth={1.65}
        />
        <ellipse
          cx={p.pelvisCenter.x}
          cy={p.pelvisCenter.y}
          rx={pelvW * 0.88}
          ry={pelvW * 0.24}
          strokeDasharray="3 3"
          strokeWidth={1.0}
          opacity={0.7}
        />

        {isSide ? (
          <>
            <LoomisCylinder a={p.shoulderL} b={p.elbowL} rA={armR} rB={armR * 0.78} />
            <LoomisCylinder a={p.elbowL} b={p.wristL} rA={foreR} rB={foreR * 0.65} />
            <LoomisCylinder a={p.wristL} b={p.handTipL} rA={foreR * 0.65} rB={foreR * 0.42} />
            <LoomisCylinder a={p.hipL} b={p.kneeL} rA={thighR} rB={s.kneeHalfW * 0.85} />
            <LoomisCylinder a={p.kneeL} b={p.ankleL} rA={calfR} rB={s.ankleHalfW * 0.82} />
            <LoomisCylinder a={p.ankleL} b={p.footTipL} rA={s.ankleHalfW * 0.82} rB={6} />
          </>
        ) : (
          <>
            <LoomisCylinder a={p.shoulderL} b={p.elbowL} rA={armR} rB={armR * 0.78} />
            <LoomisCylinder a={p.elbowL} b={p.wristL} rA={foreR} rB={foreR * 0.65} />
            <LoomisCylinder a={p.wristL} b={p.handTipL} rA={foreR * 0.65} rB={foreR * 0.42} />
            <LoomisCylinder a={p.shoulderR} b={p.elbowR} rA={armR} rB={armR * 0.78} />
            <LoomisCylinder a={p.elbowR} b={p.wristR} rA={foreR} rB={foreR * 0.65} />
            <LoomisCylinder a={p.wristR} b={p.handTipR} rA={foreR * 0.65} rB={foreR * 0.42} />

            <LoomisCylinder a={p.hipL} b={p.kneeL} rA={thighR} rB={s.kneeHalfW * 0.86} />
            <LoomisCylinder a={p.kneeL} b={p.ankleL} rA={calfR} rB={s.ankleHalfW * 0.84} />
            <LoomisCylinder a={p.ankleL} b={p.footTipL} rA={s.ankleHalfW * 0.84} rB={6} />
            <LoomisCylinder a={p.hipR} b={p.kneeR} rA={thighR} rB={s.kneeHalfW * 0.86} />
            <LoomisCylinder a={p.kneeR} b={p.ankleR} rA={calfR} rB={s.ankleHalfW * 0.84} />
            <LoomisCylinder a={p.ankleR} b={p.footTipR} rA={s.ankleHalfW * 0.84} rB={6} />
          </>
        )}

        {[p.shoulderL, p.shoulderR, p.elbowL, p.elbowR, p.hipL, p.hipR, p.kneeL, p.kneeR].map(
          (j, idx) => (
            <circle
              key={idx}
              cx={j.x}
              cy={j.y}
              r={6}
              fill="rgba(126, 196, 255, 0.14)"
              strokeWidth={1.2}
            />
          ),
        )}
      </g>
    );
  }

  if (technique === 'bridgman') {
    const hw = s.headHalfW * 0.82;
    return (
      <g
        data-testid="technique-overlay-bridgman"
        pointerEvents="none"
        stroke={bridgmanStroke}
        fill="none"
      >
        <polygon
          points={`${p.headCenter.x - hw},${p.crown.y + 4} ${p.headCenter.x + hw},${p.crown.y + 4} ${p.headCenter.x + hw * 0.72},${p.chin.y} ${p.headCenter.x - hw * 0.72},${p.chin.y}`}
          fill={bridgmanFill}
          strokeWidth={1.6}
        />
        <line
          x1={p.headCenter.x - hw * 0.42}
          y1={p.crown.y + 4}
          x2={p.headCenter.x - hw * 0.34}
          y2={p.chin.y}
          strokeWidth={1.1}
        />
        <line
          x1={p.headCenter.x + hw * 0.42}
          y1={p.crown.y + 4}
          x2={p.headCenter.x + hw * 0.34}
          y2={p.chin.y}
          strokeWidth={1.1}
        />
        <line
          x1={p.headCenter.x - hw}
          y1={p.headCenter.y}
          x2={p.headCenter.x + hw}
          y2={p.headCenter.y}
          strokeWidth={1.15}
        />

        <polygon
          points={`${p.neck.x - s.neckHalfW},${p.neck.y - 8} ${p.neck.x + s.neckHalfW},${p.neck.y - 8} ${p.shoulderL.x},${p.shoulderL.y} ${p.sternalNotch.x},${p.sternalNotch.y + 10} ${p.shoulderR.x},${p.shoulderR.y}`}
          fill={bridgmanFill}
          strokeWidth={1.35}
        />

        <polygon
          points={`${p.chestCenter.x - chestW},${p.sternalNotch.y + 4} ${p.chestCenter.x + chestW},${p.sternalNotch.y + 4} ${p.waist.x + waistW * 0.9},${p.xiphoid.y + 10} ${p.waist.x - waistW * 0.9},${p.xiphoid.y + 10}`}
          fill={bridgmanFill}
          strokeWidth={1.7}
        />
        <line
          x1={p.chestCenter.x - chestW * 0.52}
          y1={p.sternalNotch.y + 4}
          x2={p.waist.x - waistW * 0.48}
          y2={p.xiphoid.y + 10}
          strokeWidth={1.15}
        />
        <line
          x1={p.chestCenter.x + chestW * 0.52}
          y1={p.sternalNotch.y + 4}
          x2={p.waist.x + waistW * 0.48}
          y2={p.xiphoid.y + 10}
          strokeWidth={1.15}
        />
        <line
          x1={p.sternalNotch.x}
          y1={p.sternalNotch.y + 4}
          x2={p.xiphoid.x}
          y2={p.xiphoid.y + 10}
          strokeWidth={1.2}
        />

        <polygon
          points={`${p.pelvisCenter.x - pelvW},${p.pelvisCenter.y - 18} ${p.pelvisCenter.x + pelvW},${p.pelvisCenter.y - 18} ${p.pubis.x + pelvW * 0.72},${p.pubis.y + 12} ${p.pubis.x - pelvW * 0.72},${p.pubis.y + 12}`}
          fill={bridgmanFill}
          strokeWidth={1.7}
        />
        <line
          x1={p.pelvisCenter.x - pelvW * 0.46}
          y1={p.pelvisCenter.y - 18}
          x2={p.pubis.x - pelvW * 0.34}
          y2={p.pubis.y + 12}
          strokeWidth={1.1}
        />
        <line
          x1={p.pelvisCenter.x + pelvW * 0.46}
          y1={p.pelvisCenter.y - 18}
          x2={p.pubis.x + pelvW * 0.34}
          y2={p.pubis.y + 12}
          strokeWidth={1.1}
        />

        {(isSide
          ? [
              [p.shoulderL, p.elbowL, armR, armR * 0.78, false],
              [p.elbowL, p.wristL, foreR * 0.96, foreR * 0.62, true],
              [p.wristL, p.handTipL, foreR * 0.62, 5, false],
              [p.hipL, p.kneeL, thighR, s.kneeHalfW * 0.85, false],
              [p.kneeL, p.ankleL, calfR, s.ankleHalfW * 0.82, true],
              [p.ankleL, p.footTipL, s.ankleHalfW * 0.82, 6, false],
            ]
          : [
              [p.shoulderL, p.elbowL, armR, armR * 0.78, false],
              [p.elbowL, p.wristL, foreR * 0.96, foreR * 0.62, true],
              [p.wristL, p.handTipL, foreR * 0.62, 5, false],
              [p.shoulderR, p.elbowR, armR, armR * 0.78, false],
              [p.elbowR, p.wristR, foreR * 0.96, foreR * 0.62, true],
              [p.wristR, p.handTipR, foreR * 0.62, 5, false],
              [p.hipL, p.kneeL, thighR, s.kneeHalfW * 0.85, false],
              [p.kneeL, p.ankleL, calfR, s.ankleHalfW * 0.82, true],
              [p.ankleL, p.footTipL, s.ankleHalfW * 0.82, 6, false],
              [p.hipR, p.kneeR, thighR, s.kneeHalfW * 0.85, false],
              [p.kneeR, p.ankleR, calfR, s.ankleHalfW * 0.82, true],
              [p.ankleR, p.footTipR, s.ankleHalfW * 0.82, 6, false],
            ]
        ).map(([a, b, wA, wB, twist], idx) => (
          <BridgmanBlockWedge
            key={idx}
            a={a as ProjectedPoint}
            b={b as ProjectedPoint}
            wA={wA as number}
            wB={wB as number}
            fillTint={bridgmanFill}
            chainTwist={Boolean(twist)}
          />
        ))}
      </g>
    );
  }

  return (
    <g
      data-testid="technique-overlay-vilppu"
      pointerEvents="none"
      stroke={vilppuStroke}
      fill="none"
    >
      <path
        d={`M ${p.crown.x.toFixed(1)},${p.crown.y.toFixed(1)}
            C ${(p.neck.x - 12).toFixed(1)},${p.neck.y.toFixed(1)} ${(p.chestCenter.x + 14).toFixed(1)},${p.chestCenter.y.toFixed(1)} ${p.waist.x.toFixed(1)},${p.waist.y.toFixed(1)}
            C ${(p.pelvisCenter.x - 12).toFixed(1)},${p.pelvisCenter.y.toFixed(1)} ${p.pubis.x.toFixed(1)},${p.pubis.y.toFixed(1)} ${p.pubis.x.toFixed(1)},${(p.pubis.y + 14).toFixed(1)}`}
        strokeWidth={2.0}
        strokeLinecap="round"
      />

      <ellipse
        cx={p.headCenter.x}
        cy={p.headCenter.y}
        rx={s.headHalfW * 0.92}
        ry={Math.max(18, Math.abs(p.chin.y - p.crown.y) * 0.44)}
        strokeWidth={1.35}
      />
      <path
        d={`M ${p.headCenter.x - s.headHalfW * 0.9},${p.headCenter.y + 2} Q ${p.headCenter.x},${p.headCenter.y + 10} ${p.headCenter.x + s.headHalfW * 0.9},${p.headCenter.y + 2}`}
        strokeWidth={1.2}
      />

      <ellipse
        cx={p.chestCenter.x}
        cy={p.chestCenter.y}
        rx={chestW * 0.92}
        ry={Math.max(24, Math.abs(p.xiphoid.y - p.sternalNotch.y) * 0.56)}
        strokeWidth={1.55}
      />
      {[p.sternalNotch.y + 18, p.chestCenter.y + 6, p.waist.y, p.pelvisCenter.y].map(
        (y, idx) => {
          const rx =
            idx === 0
              ? chestW * 0.9
              : idx === 1
                ? chestW * 0.88
                : idx === 2
                  ? waistW * 0.88
                  : pelvW * 0.9;
          const cx =
            idx === 2
              ? p.waist.x
              : idx === 3
                ? p.pelvisCenter.x
                : p.chestCenter.x;
          return (
            <g key={idx}>
              <path
                d={`M ${cx - rx} ${y} Q ${cx} ${y + 12} ${cx + rx} ${y}`}
                strokeWidth={1.35}
              />
              <path
                d={`M ${cx + rx} ${y} Q ${cx} ${y - 9} ${cx - rx} ${y}`}
                strokeWidth={0.9}
                strokeDasharray="3 3"
                opacity={0.55}
              />
            </g>
          );
        },
      )}

      {[
        [p.shoulderL, p.elbowL, p.wristL],
        [p.hipL, p.kneeL, p.ankleL],
        ...(!isSide
          ? [
              [p.shoulderR, p.elbowR, p.wristR],
              [p.hipR, p.kneeR, p.ankleR],
            ]
          : []),
      ].map(([a, b, c], idx) => (
        <path
          key={`arc-${idx}`}
          d={`M ${a!.x.toFixed(1)},${a!.y.toFixed(1)} Q ${b!.x.toFixed(1)},${b!.y.toFixed(1)} ${c!.x.toFixed(1)},${c!.y.toFixed(1)}`}
          strokeWidth={1.75}
          strokeLinecap="round"
        />
      ))}

      <VilppuWrappingRings a={p.shoulderL} b={p.elbowL} rA={armR} rB={armR * 0.78} />
      <VilppuWrappingRings a={p.elbowL} b={p.wristL} rA={foreR} rB={foreR * 0.64} />
      <VilppuWrappingRings a={p.hipL} b={p.kneeL} rA={thighR} rB={s.kneeHalfW * 0.86} />
      <VilppuWrappingRings a={p.kneeL} b={p.ankleL} rA={calfR} rB={s.ankleHalfW * 0.84} />
      {!isSide && (
        <>
          <VilppuWrappingRings a={p.shoulderR} b={p.elbowR} rA={armR} rB={armR * 0.78} />
          <VilppuWrappingRings a={p.elbowR} b={p.wristR} rA={foreR} rB={foreR * 0.64} />
          <VilppuWrappingRings a={p.hipR} b={p.kneeR} rA={thighR} rB={s.kneeHalfW * 0.86} />
          <VilppuWrappingRings a={p.kneeR} b={p.ankleR} rA={calfR} rB={s.ankleHalfW * 0.84} />
        </>
      )}
    </g>
  );
}
