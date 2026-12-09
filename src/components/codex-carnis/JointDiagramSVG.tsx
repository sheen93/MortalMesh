'use client';

import React from 'react';
import type { JointSchematicKind } from '@/types/codexCarnis';

interface JointDiagramSVGProps {
  kind: JointSchematicKind;
  deg: number;
  compact?: boolean;
}

const INK = '#231D18';
const BONE = '#FAF3E4';
const BONE_SHADE = '#DFCCA9';
const VERMILION = '#B83B4B';
const BLUE = '#355E8C';

export function JointDiagramSVG({ kind, deg, compact = false }: JointDiagramSVGProps) {
  function renderContent() {
    switch (kind) {
      case 'shoulder-rhythm': {
        const clamped = Math.max(0, Math.min(180, deg));
        const scapDeg = clamped > 30 ? ((clamped - 30) / 150) * 60 : 0;
        const clavDeg = clamped > 30 ? ((clamped - 30) / 150) * 38 : 0;
        const clavRad = (-clavDeg * Math.PI) / 180;
        const scX = 76;
        const scY = 50;
        const acX = scX + Math.cos(clavRad) * 44;
        const acY = scY + Math.sin(clavRad) * 44;
        const ghX = acX;
        const ghY = acY + 7;
        const armAngle = 90 - clamped;
        const armRad = (armAngle * Math.PI) / 180;
        const humEndX = ghX + Math.cos(armRad) * 52;
        const humEndY = ghY + Math.sin(armRad) * 52;
        return (
          <g>
            {/* Subtle ribcage arch */}
            <path
              d="M46,48 C50,28 84,28 88,52 L84,104 L46,104 Z"
              fill={BONE_SHADE}
              fillOpacity={0.35}
              stroke="rgba(35,29,24,0.32)"
              strokeWidth={1.2}
            />
            {/* Scapular wing rotating 0..60 deg */}
            <g transform={`translate(${acX - 12}, ${acY + 10}) rotate(${-scapDeg})`}>
              <path
                d="M12,-8 L-16,-2 L-8,28 Z"
                fill={BONE_SHADE}
                stroke={INK}
                strokeWidth={1.4}
              />
            </g>
            {/* S-curve Clavicle strut */}
            <path
              d={`M ${scX} ${scY} Q ${(scX + acX) / 2} ${scY - 8} ${acX} ${acY}`}
              fill="none"
              stroke={VERMILION}
              strokeWidth={4.2}
              strokeLinecap="round"
            />
            {/* Articulated Humerus Bone Silhouette */}
            <g transform={`translate(${ghX}, ${ghY}) rotate(${-clamped})`}>
              <path
                d="M-6,0 C-6,-7 6,-7 6,0 L5,46 C8,50 8,56 0,56 C-8,56 -8,50 -5,46 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
            </g>
            <circle cx={ghX} cy={ghY} r={4.5} fill={VERMILION} stroke={BONE} strokeWidth={1.2} />
            <path
              d={`M ${ghX} ${ghY + 34} A 34 34 0 0 0 ${humEndX} ${humEndY}`}
              fill="none"
              stroke={BLUE}
              strokeWidth={1.1}
              strokeDasharray="3 3"
              opacity={0.7}
            />
            <text x="148" y="24" fill={BLUE} fontSize="8.5" fontFamily="ui-monospace, monospace">
              SCAP +{Math.round(scapDeg)}°
            </text>
            <text x="148" y="36" fill={VERMILION} fontSize="8.5" fontFamily="ui-monospace, monospace">
              CLAV +{Math.round(clavDeg)}°
            </text>
          </g>
        );
      }

      case 'elbow-hinge': {
        const clamped = Math.max(0, Math.min(145, deg));
        return (
          <g>
            {/* Distal Humerus Silhouette */}
            <path
              d="M96,10 L114,10 L113,56 C118,62 117,71 105,71 C93,71 92,62 97,56 Z"
              fill={BONE}
              stroke={INK}
              strokeWidth={1.6}
            />
            <path
              d="M105,98 A32,32 0 0,0 137,66"
              fill="none"
              stroke={BLUE}
              strokeWidth={1.1}
              strokeDasharray="3 3"
            />
            {/* Forearm pivoting around Trochlea (105, 65) with Olecranon beak */}
            <g transform={`translate(105, 65) rotate(${-clamped * 0.88})`}>
              <path
                d="M-6,-9 C-8,-14 4,-14 6,-6 L6,44 C7,49 -6,49 -6,44 Z"
                fill={BONE_SHADE}
                stroke={INK}
                strokeWidth={1.6}
              />
            </g>
            <circle cx="105" cy="65" r="4.5" fill={VERMILION} stroke={BONE} strokeWidth={1.2} />
            <text x="146" y="26" fill="#4A3F33" fontSize="8.5" fontFamily="ui-monospace, monospace">
              {clamped <= 0 ? 'OLECRANON LOCK' : `FLEX ${clamped}°`}
            </text>
          </g>
        );
      }

      case 'forearm-pivot': {
        const t = Math.max(0, Math.min(1, deg / 90));
        const radX = 128 - t * 44;
        return (
          <g>
            {/* Stationary Ulna Rail */}
            <path
              d="M84,18 C80,18 79,26 82,34 L86,106 C86,110 92,110 92,106 L94,28 C94,20 88,18 84,18 Z"
              fill={BONE_SHADE}
              stroke={VERMILION}
              strokeWidth={1.7}
            />
            {/* Rolling Radius Bone Silhouette */}
            <path
              d={`M122,22 C117,22 117,30 120,36 L${radX - 6},102 C${radX - 6},109 ${radX + 8},109 ${radX + 8},102 L129,34 C131,26 127,22 122,22 Z`}
              fill={BONE}
              stroke={INK}
              strokeWidth={1.7}
            />
            <circle cx="88" cy="26" r="3.5" fill={VERMILION} />
            <circle cx="124" cy="26" r="3.5" fill={BLUE} />
            <text x="146" y="64" fill="#4A3F33" fontSize="8.5" fontFamily="ui-monospace, monospace">
              {t < 0.35 ? 'SUPINATED' : t < 0.7 ? 'HAMMER' : 'PRONATED'}
            </text>
          </g>
        );
      }

      case 'hip-ball': {
        const clamped = Math.max(-15, Math.min(120, deg));
        return (
          <g>
            {/* Sculpted Pelvis Acetabulum Cup */}
            <path
              d="M72,22 C86,10 124,14 134,34 C134,48 122,58 106,56 C94,54 84,48 76,36 Z"
              fill={BONE_SHADE}
              stroke={INK}
              strokeWidth={1.6}
            />
            <circle cx="105" cy="46" r="10" fill="#EFE5CE" stroke={INK} strokeWidth={1.4} />
            {/* Femoral Head + Neck + Shaft pivoting inside socket */}
            <g transform={`translate(105, 46) rotate(${-clamped * 0.78})`}>
              <path
                d="M-6,-5 C-6,-10 5,-10 7,-3 L16,4 C20,8 17,18 14,24 L13,64 L2,64 L4,14 L-6,4 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
            </g>
            <circle cx="105" cy="46" r="4.5" fill={VERMILION} stroke={BONE} strokeWidth={1.2} />
          </g>
        );
      }

      case 'knee-hinge': {
        const clamped = Math.max(0, Math.min(135, deg));
        const patOffset = (clamped / 135) * 6;
        return (
          <g>
            {/* Distal Femur Condyle */}
            <path
              d="M96,10 L114,10 L115,52 C119,60 115,68 104,68 C94,68 91,60 95,52 Z"
              fill={BONE}
              stroke={INK}
              strokeWidth={1.6}
            />
            {/* Tibia + Fibula swinging back */}
            <g transform={`translate(105, 66) rotate(${clamped * 0.78})`}>
              <path
                d="M-9,2 L10,2 L8,48 L-5,48 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
              <path d="M9,8 L14,8 L12,48 L8,48 Z" fill={BONE_SHADE} stroke={INK} strokeWidth={1.2} />
            </g>
            {/* Floating Patella Shield gliding over groove */}
            <ellipse
              cx={90 + patOffset * 0.4}
              cy={58 + patOffset}
              rx={4.5}
              ry={7.5}
              fill={BONE}
              stroke={VERMILION}
              strokeWidth={1.7}
            />
            <circle cx="105" cy="64" r="3.5" fill={VERMILION} />
          </g>
        );
      }

      case 'ankle-hinge': {
        const clamped = Math.max(-20, Math.min(45, deg));
        return (
          <g>
            {/* Distal Tibia & Fibula Mortise */}
            <path
              d="M98,12 L117,12 L118,64 C118,70 112,72 106,68 C100,72 95,69 96,62 Z"
              fill={BONE}
              stroke={INK}
              strokeWidth={1.6}
            />
            <path
              d="M117,16 L123,16 L124,72 C124,76 118,76 117,71 Z"
              fill={BONE_SHADE}
              stroke={INK}
              strokeWidth={1.3}
            />
            {/* Articulated Talus Dome + Calcaneus Heel + Arched Foot Wedge */}
            <g transform={`translate(107, 72) rotate(${-clamped})`}>
              <path
                d="M-8,-6 C-2,-11 10,-9 14,-2 L22,12 C24,18 18,22 8,22 L-38,22 C-44,22 -44,15 -34,10 L-12,0 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.7}
              />
              <path d="M-28,17 Q-6,10 13,17" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.55} />
            </g>
            <circle cx="107" cy="71" r="4" fill={VERMILION} stroke={BONE} strokeWidth={1.1} />
            <text x="150" y="34" fill="#4A3F33" fontSize="8" fontFamily="ui-monospace, monospace">
              {clamped < 0 ? 'DORSI' : clamped > 10 ? 'PLANTAR' : 'NEUTRAL'}
            </text>
          </g>
        );
      }

      case 'wrist-hinge': {
        const clamped = Math.max(-70, Math.min(80, deg));
        return (
          <g>
            {/* Distal Radius Platform + Ulna Head */}
            <path d="M96,12 L114,12 L117,64 L93,64 Z" fill={BONE} stroke={INK} strokeWidth={1.6} />
            <path d="M114,14 L122,14 L121,62 L115,62 Z" fill={BONE_SHADE} stroke={INK} strokeWidth={1.3} />
            {/* Carpal Bridge + Hand Wedge */}
            <g transform={`translate(106, 66) rotate(${clamped * 0.72})`}>
              <path
                d="M-11,2 L11,2 L13,28 L2,46 L-7,46 L-12,26 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
              <path d="M-11,8 L-19,24 L-14,29 L-9,18 Z" fill={BONE_SHADE} stroke={INK} strokeWidth={1.3} />
            </g>
            <circle cx="106" cy="65" r="4" fill={VERMILION} stroke={BONE} strokeWidth={1.1} />
          </g>
        );
      }

      case 'neck-tilt': {
        const clamped = Math.max(-35, Math.min(45, deg));
        const rad = ((clamped - 90) * Math.PI) / 180;
        const headX = 110 + Math.cos(rad) * 42;
        const headY = 92 + Math.sin(rad) * 42;
        return (
          <g>
            {/* Cervical Vertebrae C1-C7 stack */}
            {[0, 1, 2, 3, 4].map((i) => {
              const t = i / 4;
              const vx = 110 + (headX - 110) * t * 0.52;
              const vy = 98 - (98 - headY) * t * 0.56;
              return (
                <rect
                  key={i}
                  x={vx - 8}
                  y={vy - 4}
                  width={16}
                  height={7}
                  rx={2}
                  fill={BONE_SHADE}
                  stroke={INK}
                  strokeWidth={1.2}
                />
              );
            })}
            {/* Sculpted Cranium Profile tilting at Atlanto-Occipital pivot */}
            <g transform={`translate(${headX}, ${headY}) rotate(${clamped * 0.75})`}>
              <path
                d="M-14,-18 C-6,-28 16,-24 19,-6 C20,8 12,18 2,20 L-14,18 L-17,6 L-12,0 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
              <circle cx="-8" cy="-4" r="3" fill="#594A3B" />
            </g>
            <circle cx="110" cy="94" r="4" fill={VERMILION} stroke={BONE} strokeWidth={1.1} />
          </g>
        );
      }

      case 'thoracic-flex': {
        const clamped = Math.max(-25, Math.min(35, deg));
        return (
          <g>
            {/* Pelvic Anchor Block */}
            <path d="M88,92 L132,92 L126,112 L94,112 Z" fill={BONE_SHADE} stroke={INK} strokeWidth={1.5} />
            {/* Articulated Lumbar Stack + Ribcage Barrel */}
            <g transform={`translate(110, 92) rotate(${clamped * 0.75})`}>
              {[-10, -20, -30].map((ly) => (
                <rect
                  key={ly}
                  x={-8}
                  y={ly}
                  width={16}
                  height={8}
                  rx={2}
                  fill={BONE_SHADE}
                  stroke={INK}
                  strokeWidth={1.2}
                />
              ))}
              <path
                d="M-22,-74 C-14,-86 14,-86 22,-74 C28,-56 24,-36 16,-28 L-16,-28 C-24,-36 -28,-56 -22,-74 Z"
                fill={BONE}
                stroke={INK}
                strokeWidth={1.6}
              />
            </g>
            <circle cx="110" cy="92" r="4" fill={VERMILION} stroke={BONE} strokeWidth={1.1} />
          </g>
        );
      }
    }
  }

  return (
    <svg
      data-testid="joint-diagram-svg"
      viewBox="0 0 220 124"
      className={`shrink-0 rounded-lg border border-[#3A2E21]/18 bg-[#F5EEDD]/90 ${
        compact ? 'h-[68px] w-[118px]' : 'h-24 w-40'
      }`}
    >
      <line
        x1="108"
        y1="8"
        x2="108"
        y2="116"
        stroke="rgba(53,94,140,0.22)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {renderContent()}
    </svg>
  );
}
