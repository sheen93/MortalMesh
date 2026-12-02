'use client';

import React from 'react';
import type { CodexSchematicId } from '@/types/codex';

interface LessonSchematicProps {
  id: CodexSchematicId;
  theme?: 'light' | 'neutral-gray' | 'dark' | string;
  scrubberValue?: number;
  className?: string;
}

const PALETTE = {
  bone: '#F4B6C2',
  blueBone: '#5B9BD5',
  flexor: '#F8BBD0',
  extensor: '#81D4FA',
  stabilizer: '#C5E1A5',
  spiral: '#F39C12',
  fat: '#FFC49B',
  cervical: '#4CAF50',
  thoracic: '#E53935',
  lumbar: '#2979FF',
};

export function LessonSchematic({
  id,
  theme = 'light',
  scrubberValue = 45,
  className = '',
}: LessonSchematicProps) {
  const isDark = theme === 'dark' || theme === 'neutral-gray';
  const bg = isDark ? '#18181B' : '#FAF8F5';
  const strokeMain = isDark ? '#E4E4E7' : '#27272A';
  const strokeMuted = isDark ? '#52525B' : '#D4D4D8';
  const textFill = isDark ? '#F4F4F5' : '#18181B';
  const labelMuted = isDark ? '#A1A1AA' : '#52525B';

  const armDeg = id === 'scapulohumeral-2-1' ? Math.max(0, Math.min(180, scrubberValue)) : 35;
  const clavDeg =
    armDeg <= 30 ? 0 : Math.round(((armDeg - 30) / 150) * 30 * 10) / 10;

  return (
    <div
      data-testid="codex-lesson-schematic"
      data-schematic-id={id}
      className={`overflow-hidden rounded-xl border ${
        isDark ? 'border-zinc-700 bg-zinc-900' : 'border-zinc-200 bg-[#FAF8F5]'
      } ${className}`}
    >
      <svg
        viewBox="0 0 360 150"
        className="block h-auto w-full select-none"
        role="img"
        aria-label={`Biomechanical schematic: ${id}`}
        data-svg-clavicle-deg={id === 'scapulohumeral-2-1' ? clavDeg.toFixed(1) : undefined}
      >
        <rect x="0" y="0" width="360" height="150" fill={bg} />

        {/* Subtle millimeter schematic grid */}
        <g stroke={strokeMuted} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.45">
          <line x1="0" y1="30" x2="360" y2="30" />
          <line x1="0" y1="75" x2="360" y2="75" />
          <line x1="0" y1="120" x2="360" y2="120" />
          <line x1="90" y1="0" x2="90" y2="150" />
          <line x1="180" y1="0" x2="180" y2="150" />
          <line x1="270" y1="0" x2="270" y2="150" />
        </g>

        {id === 'edge-hierarchy' && (
          <g>
            {/* Hard bone edge */}
            <rect x="24" y="28" width="88" height="72" rx="10" fill={PALETTE.bone} fillOpacity="0.22" stroke={textFill} strokeWidth="3.2" />
            <circle cx="68" cy="58" r="14" fill={PALETTE.bone} stroke={textFill} strokeWidth="2.4" />
            <text x="68" y="116" textAnchor="middle" fill={textFill} fontSize="10" fontWeight="700">1. HARD (Bone)</text>
            <text x="68" y="129" textAnchor="middle" fill={labelMuted} fontSize="8.5">&lt; 3mm Skin Cover</text>

            {/* Firm active muscle */}
            <path d="M142,88 Q180,26 218,88 Q180,104 142,88 Z" fill={PALETTE.flexor} fillOpacity="0.45" stroke={textFill} strokeWidth="1.9" />
            <text x="180" y="116" textAnchor="middle" fill={textFill} fontSize="10" fontWeight="700">2. FIRM (Active)</text>
            <text x="180" y="129" textAnchor="middle" fill={labelMuted} fontSize="8.5">Taut Contracted Belly</text>

            {/* Soft relaxed fat/tissue */}
            <ellipse cx="292" cy="64" rx="42" ry="28" fill={PALETTE.fat} fillOpacity="0.5" stroke={labelMuted} strokeWidth="1.2" strokeDasharray="4 3" />
            <text x="292" y="116" textAnchor="middle" fill={textFill} fontSize="10" fontWeight="700">3. SOFT (Fat/Rest)</text>
            <text x="292" y="129" textAnchor="middle" fill={labelMuted} fontSize="8.5">Merged Cushions</text>
          </g>
        )}

        {id === 'synovial-joints-rom' && (
          <g>
            {/* Ball & Socket */}
            <circle cx="64" cy="60" r="22" fill={PALETTE.stabilizer} fillOpacity="0.3" stroke={strokeMain} strokeWidth="1.8" />
            <circle cx="64" cy="60" r="12" fill={PALETTE.bone} stroke={strokeMain} strokeWidth="1.6" />
            <path d="M40,42 A28,28 0 0,1 88,42" fill="none" stroke={PALETTE.spiral} strokeWidth="2" strokeDasharray="3 2" />
            <text x="64" y="106" textAnchor="middle" fill={textFill} fontSize="9.5" fontWeight="700">Ball-and-Socket</text>
            <text x="64" y="119" textAnchor="middle" fill={labelMuted} fontSize="8.5">3 Axes · Shoulder/Hip</text>

            {/* 1-Axis Hinge */}
            <rect x="150" y="42" width="60" height="18" rx="6" fill={PALETTE.bone} stroke={strokeMain} strokeWidth="1.6" />
            <circle cx="180" cy="62" r="9" fill={PALETTE.flexor} stroke={strokeMain} strokeWidth="2" />
            <line x1="180" y1="62" x2="210" y2="86" stroke={PALETTE.blueBone} strokeWidth="6" strokeLinecap="round" />
            <path d="M198,62 A20,20 0 0,1 196,80" fill="none" stroke={PALETTE.spiral} strokeWidth="1.8" />
            <text x="180" y="106" textAnchor="middle" fill={textFill} fontSize="9.5" fontWeight="700">1-Axis Hinge Pin</text>
            <text x="180" y="119" textAnchor="middle" fill={labelMuted} fontSize="8.5">0–145° · Knee/Elbow</text>

            {/* Pivot / Crossover */}
            <line x1="274" y1="42" x2="274" y2="88" stroke={PALETTE.blueBone} strokeWidth="5" strokeLinecap="round" />
            <line x1="304" y1="42" x2="272" y2="88" stroke={PALETTE.bone} strokeWidth="5" strokeLinecap="round" />
            <text x="288" y="106" textAnchor="middle" fill={textFill} fontSize="9.5" fontWeight="700">Radioulnar Pivot</text>
            <text x="288" y="119" textAnchor="middle" fill={labelMuted} fontSize="8.5">165° Crossover Twist</text>
          </g>
        )}

        {id === '28-pins-map' && (
          <g>
            {/* Torso Pin Triangle Silhouette */}
            <path d="M126,28 L234,28 L212,118 L148,118 Z" fill={PALETTE.stabilizer} fillOpacity="0.16" stroke={strokeMain} strokeWidth="1.6" />
            {/* Cross Lines */}
            <line x1="126" y1="40" x2="234" y2="40" stroke={strokeMuted} strokeWidth="1" strokeDasharray="3 2" />
            <line x1="146" y1="98" x2="214" y2="108" stroke={PALETTE.spiral} strokeWidth="1.4" />
            <line x1="180" y1="22" x2="180" y2="128" stroke={strokeMuted} strokeWidth="1" />
            {/* Landmark Pins */}
            {[
              { x: 180, y: 40, label: '#5 Pit' },
              { x: 128, y: 38, label: '#8 Acr' },
              { x: 232, y: 38, label: '#9 Acr' },
              { x: 148, y: 98, label: '#14 ASIS' },
              { x: 212, y: 108, label: '#15 ASIS' },
              { x: 180, y: 24, label: '#13 C7' },
            ].map((pin) => (
              <g key={pin.label}>
                <circle cx={pin.x} cy={pin.y} r="4.5" fill={PALETTE.thoracic} stroke="#FFF" strokeWidth="1.3" />
                <text x={pin.x} y={pin.y - 8} textAnchor="middle" fill={textFill} fontSize="8.5" fontWeight="700">{pin.label}</text>
              </g>
            ))}
            <text x="180" y="139" textAnchor="middle" fill={labelMuted} fontSize="9">
              Counter-Tilted Ribs (#8-#9) vs ASIS Pelvis (#14-#15)
            </text>
          </g>
        )}

        {id === 'spine-3-color' && (() => {
          const flex = Math.max(-30, Math.min(30, scrubberValue));
          const neckDx = flex * 0.25;
          const lumbarDx = flex * -0.45;
          return (
            <g>
              {/* Rib Block anchor */}
              <ellipse cx="192" cy="68" rx="34" ry="26" fill={PALETTE.thoracic} fillOpacity="0.14" stroke={PALETTE.thoracic} strokeWidth="1.5" strokeDasharray="4 2" />
              {/* Cervical Green */}
              <path
                d={`M${172 + neckDx},24 Q170,38 175,48`}
                fill="none"
                stroke={PALETTE.cervical}
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* Thoracic Red */}
              <path d="M175,48 Q160,72 175,92" fill="none" stroke={PALETTE.thoracic} strokeWidth="7" strokeLinecap="round" />
              {/* Lumbar Blue */}
              <path
                d={`M175,92 Q${194 + lumbarDx},108 176,126`}
                fill="none"
                stroke={PALETTE.lumbar}
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              <text x="58" y="42" fill={PALETTE.cervical} fontSize="10" fontWeight="700">1. Cervical (Green)</text>
              <text x="58" y="72" fill={PALETTE.thoracic} fontSize="10" fontWeight="700">2. Thoracic (Red Rib-Lock)</text>
              <text x="58" y="110" fill={PALETTE.lumbar} fontSize="10" fontWeight="700">3. Lumbar (Blue Whip)</text>
              <text x="276" y="72" fill={labelMuted} fontSize="9">Live Flex: {flex.toFixed(0)}°</text>
            </g>
          );
        })()}

        {id === 'clavicle-handlebar' && (
          <g>
            {/* Top-Down Rib Ellipse */}
            <ellipse cx="180" cy="78" rx="68" ry="38" fill={PALETTE.thoracic} fillOpacity="0.14" stroke={strokeMain} strokeWidth="1.8" />
            {/* Bicycle Handlebar Clavicles */}
            <path d="M180,44 C156,34 128,60 104,76" fill="none" stroke={PALETTE.bone} strokeWidth="6" strokeLinecap="round" />
            <path d="M180,44 C204,34 232,60 256,76" fill="none" stroke={PALETTE.bone} strokeWidth="6" strokeLinecap="round" />
            {/* Pelvis X Counter-shear */}
            <line x1="120" y1="64" x2="240" y2="92" stroke={PALETTE.spiral} strokeWidth="2.5" strokeDasharray="5 3" />
            <circle cx="180" cy="44" r="5" fill={PALETTE.thoracic} stroke="#FFF" strokeWidth="1.4" />
            <text x="180" y="25" textAnchor="middle" fill={textFill} fontSize="10" fontWeight="700">Top-Down · Handlebar Clavicle S-Arc</text>
            <text x="180" y="136" textAnchor="middle" fill={labelMuted} fontSize="9">Shoulder Bow curves rearward hugging Chest Barrel vs X-Pelvis</text>
          </g>
        )}

        {id === 'tmj-hinge-glide' && (
          <g>
            {/* Forward slanted Neck Column */}
            <polygon points="150,50 198,42 186,124 134,124" fill={PALETTE.stabilizer} fillOpacity="0.22" stroke={strokeMain} strokeWidth="1.5" />
            {/* Planar Skull */}
            <path d="M138,24 L212,24 L218,74 L178,94 L140,78 Z" fill={PALETTE.bone} fillOpacity="0.25" stroke={strokeMain} strokeWidth="2" />
            {/* TMJ Hinge-Glide Track */}
            <path d="M178,52 L166,58 L166,84" fill="none" stroke={PALETTE.spiral} strokeWidth="2.5" />
            <circle cx="178" cy="52" r="4" fill={PALETTE.thoracic} />
            {/* SCM V Rope */}
            <line x1="186" y1="48" x2="144" y2="118" stroke={PALETTE.spiral} strokeWidth="3.5" strokeLinecap="round" />
            <text x="58" y="42" fill={textFill} fontSize="9.5" fontWeight="700">22° Forward Neck</text>
            <text x="274" y="54" fill={PALETTE.spiral} fontSize="9.5" fontWeight="700">TMJ Glide Track</text>
            <text x="274" y="106" fill={labelMuted} fontSize="8.5">Rear C7 &gt; Front Pit</text>
          </g>
        )}

        {id === 'scapulohumeral-2-1' && (() => {
          const sx = 148;
          const sy = 76;
          const clavLen = 68;
          const clavAngleRad = (-clavDeg * Math.PI) / 180;
          const ax = sx + Math.cos(clavAngleRad) * clavLen;
          const ay = sy + Math.sin(clavAngleRad) * clavLen;

          // 0 deg = hanging straight down (+90 deg screen); 180 deg = straight up (-90 deg screen)
          const humerusRad = ((90 - armDeg) * Math.PI) / 180;
          const armLen = 64;
          const hx = ax + Math.cos(humerusRad) * armLen;
          const hy = ay + Math.sin(humerusRad) * armLen;

          return (
            <g>
              {/* Ribcage Anchor Line */}
              <line x1="148" y1="22" x2="148" y2="132" stroke={strokeMuted} strokeWidth="2" />
              <text x="112" y="80" textAnchor="end" fill={labelMuted} fontSize="9.5" fontWeight="600">Sternum SC (#6)</text>

              {/* Baseline 0° Guide */}
              <line x1={sx} y1={sy} x2={sx + clavLen} y2={sy} stroke={strokeMuted} strokeWidth="1.2" strokeDasharray="4 3" />

              {/* Scapula Triangle Hint */}
              <polygon
                points={`${ax - 18},${ay + 24} ${ax},${ay} ${ax - 8},${ay + 4}`}
                fill={PALETTE.stabilizer}
                fillOpacity="0.45"
                stroke={PALETTE.cervical}
                strokeWidth="1.3"
              />

              {/* Moving Clavicle Crane */}
              <line x1={sx} y1={sy} x2={ax} y2={ay} stroke={PALETTE.bone} strokeWidth="7" strokeLinecap="round" />
              <circle cx={sx} cy={sy} r="5" fill={PALETTE.thoracic} stroke="#FFF" strokeWidth="1.4" />
              <circle cx={ax} cy={ay} r="5.5" fill={PALETTE.spiral} stroke="#FFF" strokeWidth="1.4" />

              {/* Humerus Arm */}
              <line x1={ax} y1={ay} x2={hx} y2={hy} stroke={PALETTE.blueBone} strokeWidth="6.5" strokeLinecap="round" />
              <circle cx={hx} cy={hy} r="3.5" fill={PALETTE.blueBone} />

              {/* Readout Telemetry */}
              <rect x="242" y="14" width="108" height="44" rx="8" fill={isDark ? '#27272A' : '#FFFFFF'} stroke={strokeMuted} strokeWidth="1" />
              <text x="252" y="32" fill={textFill} fontSize="9.5" fontWeight="700">Arm: {armDeg.toFixed(0)}°</text>
              <text x="252" y="48" fill={PALETTE.spiral} fontSize="10" fontWeight="800">Clavicle: +{clavDeg.toFixed(1)}°</text>

              <text x="14" y="24" fill={textFill} fontSize="10" fontWeight="700">2:1 Scapulohumeral Crane</text>
              <text x="14" y="38" fill={labelMuted} fontSize="8.5">Arm &gt;30° → Clav +x (0–30°)</text>
            </g>
          );
        })()}

        {id === 'radius-ulna-crossover' && (() => {
          const pron = Math.max(0, Math.min(165, scrubberValue));
          const frac = pron / 165;
          const radiusTopX = 110;
          const radiusBotX = 110 + frac * 136; // Swings across Ulna to opposite side
          return (
            <g>
              {/* Fixed Blue Ulna */}
              <line x1="210" y1="30" x2="210" y2="122" stroke={PALETTE.blueBone} strokeWidth="8" strokeLinecap="round" />
              <circle cx="210" cy="122" r="5" fill={PALETTE.blueBone} stroke="#FFF" strokeWidth="1.4" />
              {/* Rotating Red Radius */}
              <line x1={radiusTopX} y1="30" x2={radiusBotX} y2="122" stroke={PALETTE.bone} strokeWidth="8" strokeLinecap="round" />
              <circle cx={radiusBotX} cy="122" r="5.5" fill={PALETTE.thoracic} stroke="#FFF" strokeWidth="1.4" />

              {/* Labels */}
              <text x="36" y="42" fill={PALETTE.bone} fontSize="10" fontWeight="700">Red Radius (Thumb)</text>
              <text x="36" y="56" fill={labelMuted} fontSize="8.5">Swings 0–165°</text>
              <text x="244" y="42" fill={PALETTE.blueBone} fontSize="10" fontWeight="700">Blue Ulna</text>
              <text x="244" y="56" fill={labelMuted} fontSize="8.5">Fixed Pinky Hinge</text>
              <text x="180" y="141" textAnchor="middle" fill={PALETTE.spiral} fontSize="9.5" fontWeight="700">
                Twist: {pron.toFixed(0)}° ({frac > 0.45 ? 'X-Cross Pronated' : 'Parallel Supinated'})
              </text>
            </g>
          );
        })()}

        {id === 'hand-mitt-webbing' && (
          <g>
            {/* Carpal Block */}
            <polygon points="94,54 148,46 154,104 94,96" fill={PALETTE.bone} fillOpacity="0.24" stroke={strokeMain} strokeWidth="1.8" />
            {/* Sloped Metacarpal Fan */}
            <path d="M148,46 L236,36 L252,72 L240,104 L154,104 Z" fill={PALETTE.stabilizer} fillOpacity="0.22" stroke={strokeMain} strokeWidth="1.8" />
            {/* Asymmetric Knuckle Cascading Arc */}
            <path d="M236,36 Q256,64 240,104" fill="none" stroke={PALETTE.spiral} strokeWidth="2.5" strokeDasharray="4 2" />
            {/* Thenar Cone */}
            <ellipse cx="144" cy="96" rx="22" ry="14" transform="rotate(-18 144 96)" fill={PALETTE.flexor} fillOpacity="0.55" stroke={strokeMain} strokeWidth="1.4" />
            <text x="120" y="34" textAnchor="middle" fill={textFill} fontSize="9.5" fontWeight="700">1. Carpal Wedge</text>
            <text x="210" y="25" textAnchor="middle" fill={PALETTE.spiral} fontSize="9.5" fontWeight="700">2. Cascading Knuckle Arc</text>
            <text x="148" y="132" textAnchor="middle" fill={labelMuted} fontSize="9">3. Sloped Webbing · Thenar Teardrop</text>
          </g>
        )}

        {id === 'pelvis-q-angle' && (
          <g>
            {/* Pelvis Width */}
            <rect x="114" y="24" width="132" height="30" rx="8" fill={PALETTE.stabilizer} fillOpacity="0.24" stroke={strokeMain} strokeWidth="1.8" />
            {/* Left Vertical Reference */}
            <line x1="128" y1="39" x2="128" y2="128" stroke={strokeMuted} strokeWidth="1.2" strokeDasharray="3 3" />
            {/* Red Femurs Inward Q-Angle */}
            <line x1="128" y1="42" x2="156" y2="126" stroke={PALETTE.bone} strokeWidth="7" strokeLinecap="round" />
            <line x1="232" y1="42" x2="204" y2="126" stroke={PALETTE.bone} strokeWidth="7" strokeLinecap="round" />
            {/* Outer Glute Med Guywire */}
            <line x1="150" y1="26" x2="120" y2="48" stroke={PALETTE.cervical} strokeWidth="4" strokeLinecap="round" />
            <circle cx="122" cy="46" r="4.5" fill={PALETTE.thoracic} />
            <text x="58" y="62" fill={PALETTE.cervical} fontSize="9.5" fontWeight="700">Glute Med Clamp</text>
            <text x="292" y="88" fill={PALETTE.bone} fontSize="9.5" fontWeight="700">15° Q-Angle</text>
            <text x="180" y="142" textAnchor="middle" fill={labelMuted} fontSize="9">Trochanter Widens Hip → Red Femur Sweeps Inward</text>
          </g>
        )}

        {id === 'knee-screw-home-triad' && (() => {
          const bend = Math.max(0, Math.min(135, scrubberValue));
          const rad = (bend * Math.PI) / 180;
          const kx = 175;
          const ky = 68;
          const shinLen = 60;
          const sx = kx - Math.sin(rad) * shinLen;
          const sy = ky + Math.cos(rad) * shinLen;
          const fatRadius = bend >= 45 ? 6 + ((bend - 45) / 90) * 9 : 4;

          return (
            <g>
              {/* Femur Shaft */}
              <line x1="175" y1="16" x2={kx} y2={ky} stroke={PALETTE.bone} strokeWidth="8.5" strokeLinecap="round" />
              {/* Tibia Shaft */}
              <line x1={kx} y1={ky} x2={sx} y2={sy} stroke={PALETTE.blueBone} strokeWidth="8" strokeLinecap="round" />
              {/* Apricot Hoffa Fat Cushion venting anteriorly below Patella */}
              <ellipse cx={kx + 11} cy={ky + 12} rx={fatRadius} ry={fatRadius * 0.72} fill={PALETTE.fat} stroke={PALETTE.spiral} strokeWidth="1.5" />
              {/* Patella Shield */}
              <circle cx={kx + 12} cy={ky - 2} r="6.5" fill="#FFF" stroke={textFill} strokeWidth="2" />

              <text x="228" y="44" fill={textFill} fontSize="9.5" fontWeight="700">Bend: {bend.toFixed(0)}°</text>
              <text x="228" y="64" fill={PALETTE.spiral} fontSize="9.5" fontWeight="700">
                Hoffa Pad: {bend >= 75 ? 'BULGING VENT' : 'Tucked Calm'}
              </text>
              <text x="228" y="84" fill={labelMuted} fontSize="8.5">VMO Low · Lat Tibia High</text>
            </g>
          );
        })()}

        {id === 'ankle-mortise-tripod' && (
          <g>
            {/* Vertical Tibia/Fibula */}
            <line x1="158" y1="22" x2="158" y2="82" stroke={PALETTE.blueBone} strokeWidth="7" strokeLinecap="round" />
            <line x1="198" y1="26" x2="198" y2="96" stroke={PALETTE.bone} strokeWidth="4.5" strokeLinecap="round" />
            {/* Diagonal Malleolus Slope */}
            <line x1="158" y1="80" x2="198" y2="96" stroke={PALETTE.spiral} strokeWidth="2.8" />
            <circle cx="158" cy="80" r="5" fill={PALETTE.thoracic} stroke="#FFF" strokeWidth="1.4" />
            <circle cx="198" cy="96" r="5" fill={PALETTE.blueBone} stroke="#FFF" strokeWidth="1.4" />
            {/* Grounded Plantar Tripod */}
            <polygon points="156,120 218,120 186,104" fill={PALETTE.stabilizer} fillOpacity="0.45" stroke={strokeMain} strokeWidth="1.6" />
            <text x="78" y="78" textAnchor="middle" fill={textFill} fontSize="9.5" fontWeight="700">Inner HIGH (#27)</text>
            <text x="278" y="96" textAnchor="middle" fill={PALETTE.blueBone} fontSize="9.5" fontWeight="700">Outer LOW (#28)</text>
            <text x="180" y="138" textAnchor="middle" fill={labelMuted} fontSize="9">Ankle Bumps Slant Down-Out · Heel + Ball Tripod</text>
          </g>
        )}

        {id === 'kinetic-chain-spiral' && (
          <g>
            {/* Sweeping Kinetic S-Chain */}
            <path
              d="M110,130 C165,110 215,96 150,74 C105,58 210,36 264,22"
              fill="none"
              stroke={PALETTE.spiral}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <polygon points="264,22 252,20 258,31" fill={PALETTE.spiral} />
            <circle cx="156" cy="98" r="6" fill={PALETTE.stabilizer} stroke={strokeMain} strokeWidth="1.5" />
            <circle cx="172" cy="52" r="6" fill={PALETTE.flexor} stroke={strokeMain} strokeWidth="1.5" />
            <text x="48" y="42" fill={textFill} fontSize="10" fontWeight="700">Continuous Action S-Whip</text>
            <text x="48" y="56" fill={labelMuted} fontSize="8.5">Heel → Hip Shear → Oblique → Reach</text>
          </g>
        )}

        {id === 'coin-stack-t-junctions' && (() => {
          const mm = Math.max(24, Math.min(120, scrubberValue));
          const squash = 0.25 + ((120 - mm) / 96) * 0.5;
          return (
            <g>
              {[0, 1, 2, 3].map((idx) => {
                const cx = 112 + idx * (16 + squash * 24);
                const r = 16 + idx * 6.5;
                return (
                  <ellipse
                    key={idx}
                    cx={cx}
                    cy={75}
                    rx={r * (0.45 + squash * 0.3)}
                    ry={r}
                    fill={bg}
                    stroke={idx === 3 ? PALETTE.spiral : strokeMain}
                    strokeWidth={idx === 3 ? 2.6 : 1.7}
                  />
                );
              })}
              <text x="180" y="24" textAnchor="middle" fill={textFill} fontSize="10" fontWeight="700">
                Foreshortened Coin Stack · {mm.toFixed(0)}mm Lens
              </text>
              <text x="180" y="138" textAnchor="middle" fill={PALETTE.spiral} fontSize="9">
                Front Coin T-Hooks Stop Background Ellipses Cleanly
              </text>
            </g>
          );
        })()}

        {id === 'rule-of-30-notan' && (() => {
          const contrast = Math.max(0, Math.min(100, scrubberValue));
          const ratio = 0.25 + (contrast / 100) * 0.6;
          return (
            <g>
              {/* Unified Form Box */}
              <rect x="52" y="26" width="256" height="92" rx="12" fill={isDark ? '#F4F4F5' : '#FFFFFF'} stroke={strokeMain} strokeWidth="1.8" />
              {/* 70% Quiet Merged Mass */}
              <path
                d="M52,26 L210,26 Q236,72 204,118 L52,118 Z"
                fill={isDark ? '#27272A' : '#27272A'}
                fillOpacity={ratio}
              />
              {/* 30% Sharp Accent Line */}
              <path d="M210,26 Q236,72 204,118" fill="none" stroke={PALETTE.spiral} strokeWidth="3.2" />
              <text x="128" y="74" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700">70% Quiet Mass</text>
              <text x="262" y="74" textAnchor="middle" fill="#18181B" fontSize="10" fontWeight="700">30% Accent</text>
              <text x="180" y="138" textAnchor="middle" fill={labelMuted} fontSize="9">
                Group 70% Shadow/Light Calm · Spend Detail on Terminator (Squint Contrast {contrast.toFixed(0)}%)
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
