'use client';

import React from 'react';
import type { LimbGroupKey } from '@/data/codex-carnis/fullBodySkeletonPack';
import type {
  BaseAnatomyLayer,
  BoneGroupId,
  DetailLevel,
  LoadedPlateAssets,
  SkeletonViewAngle,
  TechniqueKey,
} from '@/types/codexCarnis';

export interface LayerRenderProps {
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  vitruvianPoseActive?: boolean;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
  interactive?: boolean;
  onHoverBone?: (id: BoneGroupId | null) => void;
  onSelectBone?: (id: BoneGroupId) => void;
}

export const VITRUVIAN_PIVOTS: Record<
  LimbGroupKey,
  { x: number; y: number; vitruvianDeg: number; ghostDeg: number }
> = {
  'left-arm': { x: 396, y: 148, vitruvianDeg: 116, ghostDeg: 86 },
  'right-arm': { x: 604, y: 148, vitruvianDeg: -116, ghostDeg: -86 },
  'left-leg': { x: 446, y: 396, vitruvianDeg: 21, ghostDeg: 0 },
  'right-leg': { x: 554, y: 396, vitruvianDeg: -21, ghostDeg: 0 },
};

/**
 * Cross-browser safe SVG limb pivot wrapper supporting smooth CSS 460ms Vitruvian morph.
 */
export function LimbPivotGroup({
  limb,
  deg,
  animate = true,
  children,
}: {
  limb: LimbGroupKey;
  deg: number;
  animate?: boolean;
  children: React.ReactNode;
}) {
  const { x, y } = VITRUVIAN_PIVOTS[limb];
  return (
    <g transform={`translate(${x}, ${y})`}>
      <g
        style={{
          transformOrigin: '0px 0px',
          transform: `rotate(${deg}deg)`,
          transition: animate ? 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        }}
      >
        <g transform={`translate(${-x}, ${-y})`}>{children}</g>
      </g>
    </g>
  );
}

const INK = '#231D18';
const BONE_FILL = 'url(#codex-bone-grad)';
const BONE_SHADOW = '#DFCCA9';
const CAVITY_DARK = '#594A3B';
const HIGHLIGHT_VERMILION = '#B83B4B';
const SKIN_FILL = 'url(#codex-skin-grad)';
const SKIN_SHADE = '#D7B796';

/**
 * Shared SVG gradients for warm archival ivory bones and solid studio skin.
 */
export function AnatomicalSvgDefs() {
  return (
    <defs>
      <linearGradient id="codex-bone-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FCF7EC" />
        <stop offset="62%" stopColor="#F5EBDA" />
        <stop offset="100%" stopColor="#E4D1B0" />
      </linearGradient>
      <linearGradient id="codex-skin-grad" x1="18%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stopColor="#F4E3CE" />
        <stop offset="55%" stopColor="#E7CAA8" />
        <stop offset="100%" stopColor="#D3B18E" />
      </linearGradient>
    </defs>
  );
}

function getBoneGroupProps(
  id: BoneGroupId,
  opts: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >,
) {
  const isSelected = opts.activeBoneId === id;
  const isHovered = opts.hoveredBoneId === id;
  const highlighted = isSelected || isHovered;

  return {
    'data-bone-id': opts.interactive ? id : undefined,
    role: opts.interactive ? ('button' as const) : undefined,
    tabIndex: opts.interactive ? 0 : undefined,
    'aria-label': opts.interactive ? id : undefined,
    style: {
      cursor: opts.interactive ? 'pointer' : 'default',
      filter: highlighted ? 'drop-shadow(0 0 7px rgba(184, 59, 75, 0.38))' : undefined,
      transition: 'filter 140ms ease',
    },
    onPointerEnter: opts.interactive ? () => opts.onHoverBone?.(id) : undefined,
    onPointerLeave: opts.interactive ? () => opts.onHoverBone?.(null) : undefined,
    onClick: opts.interactive
      ? (e: React.MouseEvent<SVGGElement>) => {
          e.stopPropagation();
          opts.onSelectBone?.(id);
        }
      : undefined,
    onKeyDown: opts.interactive
      ? (e: React.KeyboardEvent<SVGGElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            opts.onSelectBone?.(id);
          }
        }
      : undefined,
  };
}

function strokeFor(
  id: BoneGroupId,
  activeBoneId?: BoneGroupId | null,
  hoveredBoneId?: BoneGroupId | null,
  baseWidth = 2.0,
) {
  const highlighted = activeBoneId === id || hoveredBoneId === id;
  return {
    stroke: highlighted ? HIGHLIGHT_VERMILION : INK,
    strokeWidth: highlighted ? baseWidth + 0.95 : baseWidth,
  };
}

/* ==========================================================================
 * SKELETON LAYER (Front / Side / Back + Da Vinci Vitruvian Morph)
 * Canonical 8-Head Grid: cx = 500, y = 0..800 (100 units/head)
 * ========================================================================== */

function FrontArmAndHandBones({
  side,
  interaction,
  activeBoneId,
  hoveredBoneId,
  detailed,
}: {
  side: 'left' | 'right';
  interaction: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
  detailed: boolean;
}) {
  const sx = side === 'left' ? 1 : -1;
  // Mirror cleanly around cx = 500 when side === 'right'
  const content = (
    <>
      {/* 5. HUMERUS (396,148 -> 384,300) */}
      <g {...getBoneGroupProps('humerus', interaction)}>
        <path
          d="M396,138 C406,138 411,148 405,158 L398,170 L392,284 C396,292 396,302 385,303 C374,303 372,293 377,285 L385,164 C379,154 385,138 396,138 Z"
          fill={BONE_FILL}
          {...strokeFor('humerus', activeBoneId, hoveredBoneId, 2.0)}
        />
        {detailed && (
          <path
            d="M385,182 Q390,196 388,210"
            fill="none"
            stroke={INK}
            strokeWidth={1.1}
            opacity={0.55}
          />
        )}
      </g>

      {/* 6. RADIUS & ULNA (384,300 -> 374,402) */}
      <g {...getBoneGroupProps('radius-ulna', interaction)}>
        {/* Ulna (medial anchor, thicker at elbow) */}
        <path
          d="M385,301 C391,301 395,309 391,318 L384,398 C384,403 379,403 378,398 L382,315 Z"
          fill={BONE_SHADOW}
          {...strokeFor('radius-ulna', activeBoneId, hoveredBoneId, 1.75)}
        />
        {/* Radius (lateral pivot, broad styloid at wrist) */}
        <path
          d="M376,304 C381,304 382,312 379,320 L376,396 C377,403 367,404 366,396 L371,316 Z"
          fill={BONE_FILL}
          {...strokeFor('radius-ulna', activeBoneId, hoveredBoneId, 1.9)}
        />
      </g>

      {/* 7. HANDS (Articulated palm block + thumb wedge + tapered fingers ending y=475) */}
      <g {...getBoneGroupProps('hands', interaction)}>
        {/* Carpal & Metacarpal Palm Block */}
        <path
          d="M367,401 L383,401 L385,432 L363,430 Z"
          fill={BONE_SHADOW}
          {...strokeFor('hands', activeBoneId, hoveredBoneId, 1.85)}
        />
        {/* Thumb Wedge */}
        <path
          d="M365,410 L356,434 L360,442 L367,424 Z"
          fill={BONE_FILL}
          {...strokeFor('hands', activeBoneId, hoveredBoneId, 1.7)}
        />
        {/* Tapered Grouped Finger Planes (Index -> Pinky silhouette) */}
        <path
          d="M363,430 L385,432 L383,458 L374,475 L368,475 L364,458 Z"
          fill={BONE_FILL}
          {...strokeFor('hands', activeBoneId, hoveredBoneId, 1.9)}
        />
        {detailed && (
          <path
            d="M369,432 L369,465 M375,432 L374,472 M380,432 L379,463"
            fill="none"
            stroke={INK}
            strokeWidth={0.95}
            opacity={0.55}
          />
        )}
      </g>
    </>
  );

  if (sx === 1) return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

function FrontLegAndFootBones({
  side,
  interaction,
  activeBoneId,
  hoveredBoneId,
  detailed,
}: {
  side: 'left' | 'right';
  interaction: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
  detailed: boolean;
}) {
  const sx = side === 'left' ? 1 : -1;
  const content = (
    <>
      {/* 9. FEMUR (Femoral neck cantilever 446,396 -> greater trochanter 428,408 -> Q-angle condyles 458,582) */}
      <g {...getBoneGroupProps('femur', interaction)}>
        <path
          d="M447,386 C455,386 458,396 451,403 L440,411 L454,564 C466,568 469,583 458,584 C446,584 443,572 446,562 L428,415 C423,406 426,396 436,395 Z"
          fill={BONE_FILL}
          {...strokeFor('femur', activeBoneId, hoveredBoneId, 2.1)}
        />
        {detailed && (
          <circle cx="433" cy="404" r="4.5" fill={BONE_SHADOW} stroke={INK} strokeWidth={1.1} />
        )}
      </g>

      {/* 10. PATELLA (Just above unit 6 at y=585) */}
      <g {...getBoneGroupProps('patella', interaction)}>
        <path
          d="M451,578 C455,573 463,573 466,578 C467,586 462,594 458,595 C454,594 450,586 451,578 Z"
          fill={BONE_FILL}
          {...strokeFor('patella', activeBoneId, hoveredBoneId, 1.9)}
        />
      </g>

      {/* 11. TIBIA & FIBULA (585 -> 765 with higher medial malleolus 758, lower lateral 769) */}
      <g {...getBoneGroupProps('tibia-fibula', interaction)}>
        {/* Slender lateral Fibula */}
        <path
          d="M443,604 C446,600 451,602 450,610 L453,766 C453,771 446,771 446,765 L443,610 Z"
          fill={BONE_SHADOW}
          {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 1.7)}
        />
        {/* Sturdier medial Tibia */}
        <path
          d="M447,594 L469,594 C470,604 467,614 465,624 L466,756 C468,761 460,763 456,757 L454,622 C451,610 447,604 447,594 Z"
          fill={BONE_FILL}
          {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 2.05)}
        />
      </g>

      {/* 12. FEET (Sculpted 3/4 arch wedge planted cleanly on y=800) */}
      <g {...getBoneGroupProps('feet', interaction)}>
        <path
          d="M448,765 L466,758 L473,778 L474,796 C474,800 464,800 454,800 L435,800 C430,800 430,793 436,787 Z"
          fill={BONE_FILL}
          {...strokeFor('feet', activeBoneId, hoveredBoneId, 2.0)}
        />
        <path
          d="M440,794 Q455,787 469,794"
          fill="none"
          stroke={INK}
          strokeWidth={1.1}
          opacity={0.55}
        />
      </g>
    </>
  );

  if (sx === 1) return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

function FrontAxialSkeleton({
  detailed,
  interaction,
  activeBoneId,
  hoveredBoneId,
}: {
  detailed: boolean;
  interaction: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
}) {
  return (
    <>
      {/* 4. SPINE (Cervical + Lumbar column along midline) */}
      <g {...getBoneGroupProps('spine', interaction)}>
        <path
          d="M491,96 L509,96 L511,368 L489,368 Z"
          fill={BONE_FILL}
          {...strokeFor('spine', activeBoneId, hoveredBoneId, 1.9)}
        />
        {Array.from({ length: 16 }).map((_, i) => (
          <path
            key={i}
            d={`M492,${108 + i * 16} Q500,${111 + i * 16} 508,${108 + i * 16}`}
            fill="none"
            stroke={INK}
            strokeWidth={detailed ? 1.4 : 1.05}
            opacity={0.72}
          />
        ))}
      </g>

      {/* 3. RIBCAGE & STERNUM (y = 140..282, curved ribs & dark thoracic arch) */}
      <g {...getBoneGroupProps('ribcage', interaction)}>
        {/* Subtle posterior scapulae wings */}
        <path
          d="M408,148 L448,154 L436,222 L416,198 Z M592,148 L552,154 L564,222 L584,198 Z"
          fill={BONE_SHADOW}
          {...strokeFor('ribcage', activeBoneId, hoveredBoneId, 1.75)}
        />
        {/* Sculpted Ribcage Egg */}
        <path
          d="M442,148 C458,128 542,128 558,148 C573,174 568,236 554,274 C538,284 522,272 513,246 C506,228 494,228 487,246 C478,272 462,284 446,274 C432,236 427,174 442,148 Z"
          fill={BONE_FILL}
          {...strokeFor('ribcage', activeBoneId, hoveredBoneId, 2.2)}
        />
        {/* Deep Thoracic Arch Interior Shadow */}
        <path
          d="M452,270 C458,238 480,225 500,225 C520,225 542,238 548,270 C535,277 518,264 510,244 C505,232 495,232 490,244 C482,264 465,277 452,270 Z"
          fill={CAVITY_DARK}
          stroke={INK}
          strokeWidth={1.6}
        />
        {/* Manubrium + Sternum Body + Xiphoid */}
        <path
          d="M491,136 L509,136 L506,214 L500,226 L494,214 Z"
          fill={BONE_SHADOW}
          stroke={INK}
          strokeWidth={1.75}
        />
        {/* Curved Anatomical Ribs (Never flat ladder rungs) */}
        {[156, 174, 192, 210, 228].map((ry, idx) => {
          const inset = idx * 1.6;
          return (
            <path
              key={ry}
              d={`M${442 + inset},${ry} Q468,${ry + 10} 493,${ry + 2} M${558 - inset},${ry} Q532,${ry + 10} 507,${ry + 2}`}
              fill="none"
              stroke={INK}
              strokeWidth={detailed ? 1.5 : 1.15}
              opacity={detailed ? 0.78 : 0.48}
            />
          );
        })}
      </g>

      {/* 2. CLAVICLES (S-curve bicycle handlebar struts y=135..148) */}
      <g {...getBoneGroupProps('clavicle', interaction)}>
        <path
          d="M494,136 C468,125 426,127 396,138 C392,141 394,148 401,147 C428,137 468,136 494,144 Z"
          fill={BONE_FILL}
          {...strokeFor('clavicle', activeBoneId, hoveredBoneId, 2.0)}
        />
        <path
          d="M506,136 C532,125 574,127 604,138 C608,141 606,148 599,147 C572,137 532,136 506,144 Z"
          fill={BONE_FILL}
          {...strokeFor('clavicle', activeBoneId, hoveredBoneId, 2.0)}
        />
      </g>

      {/* 1. CRANIUM & JAW (Full proportional 100-unit head, y=2..100) */}
      <g {...getBoneGroupProps('cranium', interaction)}>
        <path
          d="M463,40 C463,4 537,4 537,40 C537,55 532,66 525,73 L521,92 C512,100 488,100 479,92 L475,73 C468,66 463,55 463,40 Z"
          fill={BONE_FILL}
          {...strokeFor('cranium', activeBoneId, hoveredBoneId, 2.15)}
        />
        {/* Brow line + recessed eye orbits */}
        <path
          d="M469,43 Q483,38 495,43 M531,43 Q517,38 505,43"
          fill="none"
          stroke={INK}
          strokeWidth={1.35}
          opacity={0.75}
        />
        <ellipse cx="483" cy="52" rx="8.5" ry="7.2" fill={CAVITY_DARK} stroke={INK} strokeWidth={1.3} />
        <ellipse cx="517" cy="52" rx="8.5" ry="7.2" fill={CAVITY_DARK} stroke={INK} strokeWidth={1.3} />
        {/* Nasal piriform opening */}
        <path d="M500,56 L494,70 L506,70 Z" fill={CAVITY_DARK} />
        {/* Cheekbones + Mandible angle + Teeth line */}
        <path
          d="M466,64 Q478,70 488,67 M534,64 Q522,70 512,67 M483,83 Q500,88 517,83"
          fill="none"
          stroke={INK}
          strokeWidth={1.5}
        />
        {detailed && (
          <path
            d="M491,80 L491,87 M497,81 L497,88 M503,81 L503,88 M509,80 L509,87"
            stroke={INK}
            strokeWidth={1}
            opacity={0.75}
          />
        )}
      </g>

      {/* 8. PELVIS (Butterfly Bowl, pubic symphysis cleanly at y=400 midpoint) */}
      <g {...getBoneGroupProps('pelvis', interaction)}>
        <path
          d="M432,344 C428,328 465,330 483,351 L517,351 C535,330 572,328 568,344 C573,365 564,398 548,410 C534,420 516,416 506,404 L494,404 C484,416 466,420 452,410 C436,398 427,365 432,344 Z"
          fill={BONE_FILL}
          {...strokeFor('pelvis', activeBoneId, hoveredBoneId, 2.2)}
        />
        <path
          d="M486,351 L514,351 L508,386 L500,392 L492,386 Z"
          fill={BONE_SHADOW}
          stroke={INK}
          strokeWidth={1.6}
        />
        <ellipse cx="473" cy="396" rx="10" ry="7.5" fill="#EFE5CE" stroke={INK} strokeWidth={1.6} />
        <ellipse cx="527" cy="396" rx="10" ry="7.5" fill="#EFE5CE" stroke={INK} strokeWidth={1.6} />
      </g>
    </>
  );
}

function BackSkeleton({
  detailed,
  interaction,
  activeBoneId,
  hoveredBoneId,
}: {
  detailed: boolean;
  interaction: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
}) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* 1. CRANIUM (Occiput & Mastoid Shelf) */}
      <g {...getBoneGroupProps('cranium', interaction)}>
        <path
          d="M463,40 C463,4 537,4 537,40 C537,62 529,82 517,92 L483,92 C471,82 463,62 463,40 Z"
          fill={BONE_FILL}
          {...strokeFor('cranium', activeBoneId, hoveredBoneId, 2.15)}
        />
        <path
          d="M472,66 Q500,76 528,66"
          fill="none"
          stroke={INK}
          strokeWidth={1.5}
          opacity={0.72}
        />
        {detailed && (
          <path d="M476,44 L500,26 L524,44" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.55} />
        )}
      </g>

      {/* 3. POSTERIOR RIBCAGE */}
      <g {...getBoneGroupProps('ribcage', interaction)}>
        <path
          d="M442,148 C458,128 542,128 558,148 C572,176 566,242 552,276 L448,276 C434,242 428,176 442,148 Z"
          fill={BONE_FILL}
          {...strokeFor('ribcage', activeBoneId, hoveredBoneId, 2.1)}
        />
        {[156, 174, 192, 210, 228, 246].map((ry, i) => (
          <path
            key={ry}
            d={`M${443 + i * 1.4},${ry} Q470,${ry - 6} 494,${ry + 2} M${557 - i * 1.4},${ry} Q530,${ry - 6} 506,${ry + 2}`}
            fill="none"
            stroke={INK}
            strokeWidth={detailed ? 1.5 : 1.15}
            opacity={0.62}
          />
        ))}
      </g>

      {/* 2. SCAPULAE & CLAVICLE GIRDLE (Triangular Blades + Oblique Spines) */}
      <g {...getBoneGroupProps('clavicle', interaction)}>
        <path
          d="M402,140 L476,150 L458,224 L424,200 Z"
          fill={BONE_SHADOW}
          {...strokeFor('clavicle', activeBoneId, hoveredBoneId, 2.0)}
        />
        <path d="M402,144 L472,164" stroke={INK} strokeWidth={2.6} />
        <path
          d="M598,140 L524,150 L542,224 L576,200 Z"
          fill={BONE_SHADOW}
          {...strokeFor('clavicle', activeBoneId, hoveredBoneId, 2.0)}
        />
        <path d="M598,144 L528,164" stroke={INK} strokeWidth={2.6} />
      </g>

      {/* 4. SPINE (C1-Sacrum Spinous Processes) */}
      <g {...getBoneGroupProps('spine', interaction)}>
        <path
          d="M491,88 L509,88 L512,374 L488,374 Z"
          fill={BONE_FILL}
          {...strokeFor('spine', activeBoneId, hoveredBoneId, 2.0)}
        />
        {Array.from({ length: 18 }).map((_, i) => (
          <g key={i}>
            <line
              x1="493"
              y1={98 + i * 15}
              x2="507"
              y2={98 + i * 15}
              stroke={INK}
              strokeWidth={1.1}
              opacity={0.65}
            />
            <circle cx="500" cy={98 + i * 15} r={i === 2 ? 3.2 : 2.1} fill={BONE_SHADOW} stroke={INK} strokeWidth={1} />
          </g>
        ))}
      </g>

      {/* 8. PELVIS (Posterior Iliac Crests, PSIS & Sacrum Wedge) */}
      <g {...getBoneGroupProps('pelvis', interaction)}>
        <path
          d="M432,344 C428,328 465,330 484,352 L516,352 C535,330 572,328 568,344 C573,368 564,400 546,412 L516,414 L500,400 L484,414 L454,412 C436,400 427,368 432,344 Z"
          fill={BONE_FILL}
          {...strokeFor('pelvis', activeBoneId, hoveredBoneId, 2.15)}
        />
        <path
          d="M484,350 L516,350 L508,392 L500,400 L492,392 Z"
          fill={BONE_SHADOW}
          stroke={INK}
          strokeWidth={1.7}
        />
        <circle cx="476" cy="356" r="3" fill={CAVITY_DARK} />
        <circle cx="524" cy="356" r="3" fill={CAVITY_DARK} />
      </g>

      {/* Arms (with posterior Olecranon elbow cap) */}
      <FrontArmAndHandBones
        side="left"
        interaction={interaction}
        activeBoneId={activeBoneId}
        hoveredBoneId={hoveredBoneId}
        detailed={detailed}
      />
      <FrontArmAndHandBones
        side="right"
        interaction={interaction}
        activeBoneId={activeBoneId}
        hoveredBoneId={hoveredBoneId}
        detailed={detailed}
      />
      <circle cx="384" cy="300" r="6" fill={BONE_SHADOW} stroke={INK} strokeWidth={1.5} pointerEvents="none" />
      <circle cx="616" cy="300" r="6" fill={BONE_SHADOW} stroke={INK} strokeWidth={1.5} pointerEvents="none" />

      {/* Legs & Calcaneus Heels (no anterior patella in back view!) */}
      <g {...getBoneGroupProps('femur', interaction)}>
        <path
          d="M447,386 C455,386 458,396 451,403 L440,411 L454,564 C466,568 469,583 458,584 C446,584 443,572 446,562 L428,415 C423,406 426,396 436,395 Z"
          fill={BONE_FILL}
          {...strokeFor('femur', activeBoneId, hoveredBoneId, 2.1)}
        />
        <path
          d="M553,386 C545,386 542,396 549,403 L560,411 L546,564 C534,568 531,583 542,584 C554,584 557,572 554,562 L572,415 C577,406 574,396 564,395 Z"
          fill={BONE_FILL}
          {...strokeFor('femur', activeBoneId, hoveredBoneId, 2.1)}
        />
      </g>
      <g {...getBoneGroupProps('tibia-fibula', interaction)}>
        <path d="M443,604 L450,606 L453,766 L446,766 Z" fill={BONE_SHADOW} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 1.7)} />
        <path d="M447,594 L469,594 L466,758 L456,758 Z" fill={BONE_FILL} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 2.05)} />
        <path d="M557,604 L550,606 L547,766 L554,766 Z" fill={BONE_SHADOW} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 1.7)} />
        <path d="M553,594 L531,594 L534,758 L544,758 Z" fill={BONE_FILL} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 2.05)} />
      </g>
      {/* Calcaneus Heel Blocks */}
      <g {...getBoneGroupProps('feet', interaction)}>
        <path d="M451,762 L469,762 L472,796 C472,800 450,800 448,796 Z" fill={BONE_FILL} {...strokeFor('feet', activeBoneId, hoveredBoneId, 2.0)} />
        <path d="M549,762 L531,762 L528,796 C528,800 550,800 552,796 Z" fill={BONE_FILL} {...strokeFor('feet', activeBoneId, hoveredBoneId, 2.0)} />
      </g>
    </g>
  );
}

function SideSkeleton({
  detailed,
  interaction,
  activeBoneId,
  hoveredBoneId,
}: {
  detailed: boolean;
  interaction: Pick<
    LayerRenderProps,
    'activeBoneId' | 'hoveredBoneId' | 'interactive' | 'onHoverBone' | 'onSelectBone'
  >;
  activeBoneId?: BoneGroupId | null;
  hoveredBoneId?: BoneGroupId | null;
}) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* 4. SPINE (True cervical-thoracic-lumbar S-curve) */}
      <g {...getBoneGroupProps('spine', interaction)}>
        <path
          d="M506,96 C501,116 512,138 525,172 C536,204 532,246 520,280 C508,312 505,340 518,364 L530,360 C518,336 521,310 532,280 C544,244 548,200 536,166 C524,134 514,114 517,96 Z"
          fill={BONE_FILL}
          {...strokeFor('spine', activeBoneId, hoveredBoneId, 2.0)}
        />
        {Array.from({ length: 16 }).map((_, idx) => {
          const vy = 110 + idx * 15.5;
          const curveX = 510 + Math.sin(idx * 0.42) * 16 - (idx > 10 ? (idx - 10) * 2.5 : 0);
          return (
            <line
              key={idx}
              x1={curveX - 5}
              y1={vy}
              x2={curveX + 10}
              y2={vy + 2}
              stroke={INK}
              strokeWidth={detailed ? 1.4 : 1.05}
              opacity={0.72}
            />
          );
        })}
      </g>

      {/* 3. RIBCAGE (Forward-angled egg + posterior scapula) */}
      <g {...getBoneGroupProps('ribcage', interaction)}>
        <path
          d="M504,142 L538,154 L526,232 L500,192 Z"
          fill={BONE_SHADOW}
          {...strokeFor('ribcage', activeBoneId, hoveredBoneId, 1.8)}
        />
        <path
          d="M460,152 C448,186 452,242 470,274 C488,282 516,274 526,246 C536,210 526,158 502,140 C482,134 466,140 460,152 Z"
          fill={BONE_FILL}
          {...strokeFor('ribcage', activeBoneId, hoveredBoneId, 2.15)}
        />
        <path
          d="M472,244 C486,232 508,236 516,256 C502,270 482,270 470,262 Z"
          fill={CAVITY_DARK}
          opacity={0.85}
        />
        {[170, 194, 218].map((ry) => (
          <path
            key={ry}
            d={`M458,${ry} Q490,${ry + 10} 518,${ry + 2}`}
            fill="none"
            stroke={INK}
            strokeWidth={detailed ? 1.45 : 1.1}
            opacity={0.6}
          />
        ))}
      </g>

      {/* 2. CLAVICLE */}
      <g {...getBoneGroupProps('clavicle', interaction)}>
        <path
          d="M462,146 Q486,132 508,144 Q492,154 464,154 Z"
          fill={BONE_FILL}
          {...strokeFor('clavicle', activeBoneId, hoveredBoneId, 1.95)}
        />
      </g>

      {/* 1. CRANIUM (Sculpted Side Profile facing Left, y=2..100) */}
      <g {...getBoneGroupProps('cranium', interaction)}>
        <path
          d="M465,24 C482,4 522,7 533,38 C538,58 532,80 518,90 L513,98 L496,98 L493,88 C479,95 464,95 459,85 L461,72 L455,64 L462,54 C460,42 461,32 465,24 Z"
          fill={BONE_FILL}
          {...strokeFor('cranium', activeBoneId, hoveredBoneId, 2.15)}
        />
        <path d="M463,47 Q475,44 480,53 Q474,60 462,57 Z" fill={CAVITY_DARK} />
        <path d="M476,62 Q492,66 504,61" fill="none" stroke={INK} strokeWidth={1.55} />
        <path d="M498,66 L496,84 L463,86" fill="none" stroke={INK} strokeWidth={1.65} />
      </g>

      {/* 8. PELVIS (~12 deg anterior pelvic tilt) */}
      <g {...getBoneGroupProps('pelvis', interaction)}>
        <path
          d="M470,350 C484,332 522,334 532,364 C536,384 526,408 508,414 C492,418 474,404 470,382 C466,368 466,358 470,350 Z"
          fill={BONE_FILL}
          {...strokeFor('pelvis', activeBoneId, hoveredBoneId, 2.15)}
        />
        <ellipse cx="500" cy="396" rx="11" ry="12" fill={BONE_SHADOW} stroke={INK} strokeWidth={1.5} />
      </g>

      {/* 9. FEMUR */}
      <g {...getBoneGroupProps('femur', interaction)}>
        <path
          d="M491,398 C492,388 509,388 511,398 L510,575 C510,587 488,589 487,576 L491,488 Z"
          fill={BONE_FILL}
          {...strokeFor('femur', activeBoneId, hoveredBoneId, 2.15)}
        />
      </g>

      {/* 10. PATELLA */}
      <g {...getBoneGroupProps('patella', interaction)}>
        <ellipse cx="479" cy="585" rx="7" ry="10.5" fill={BONE_FILL} {...strokeFor('patella', activeBoneId, hoveredBoneId, 2.0)} />
      </g>

      {/* 11. TIBIA & FIBULA */}
      <g {...getBoneGroupProps('tibia-fibula', interaction)}>
        <path d="M506,598 L515,763 L521,763 L513,598 Z" fill={BONE_SHADOW} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 1.7)} />
        <path d="M487,593 L511,593 L514,766 L498,766 L493,676 Z" fill={BONE_FILL} {...strokeFor('tibia-fibula', activeBoneId, hoveredBoneId, 2.1)} />
      </g>

      {/* 12. FEET (Sculpted Side Wedge facing Left on y=800) */}
      <g {...getBoneGroupProps('feet', interaction)}>
        <path
          d="M496,766 L518,766 L527,794 C528,799 520,800 508,800 L444,800 C438,800 439,792 448,787 L484,774 Z"
          fill={BONE_FILL}
          {...strokeFor('feet', activeBoneId, hoveredBoneId, 2.1)}
        />
        <path d="M456,794 Q488,788 514,795" fill="none" stroke={INK} strokeWidth={1.2} opacity={0.55} />
      </g>

      {/* 5. HUMERUS (Natural hang slightly behind plumb line) */}
      <g {...getBoneGroupProps('humerus', interaction)}>
        <path
          d="M495,148 C495,137 514,137 515,150 L520,296 C521,307 501,307 500,296 Z"
          fill={BONE_FILL}
          {...strokeFor('humerus', activeBoneId, hoveredBoneId, 2.1)}
        />
      </g>

      {/* 6. RADIUS & ULNA */}
      <g {...getBoneGroupProps('radius-ulna', interaction)}>
        <path d="M506,298 L517,298 L492,402 L484,402 Z" fill={BONE_SHADOW} {...strokeFor('radius-ulna', activeBoneId, hoveredBoneId, 1.75)} />
        <path d="M500,302 L509,302 L483,402 L474,402 Z" fill={BONE_FILL} {...strokeFor('radius-ulna', activeBoneId, hoveredBoneId, 1.95)} />
      </g>

      {/* 7. HANDS */}
      <g {...getBoneGroupProps('hands', interaction)}>
        <path
          d="M475,402 L491,402 L486,448 L473,475 L465,470 L468,434 L461,442 L458,434 L469,416 Z"
          fill={BONE_FILL}
          {...strokeFor('hands', activeBoneId, hoveredBoneId, 1.95)}
        />
      </g>
    </g>
  );
}

/**
 * Pixel-locked Simplified & Detailed Skeleton Layer (Front / Side / Back + Vitruvian Morph)
 */
export function SkeletonLayerGroup({
  angle,
  detailLevel,
  vitruvianPoseActive = false,
  activeBoneId = null,
  hoveredBoneId = null,
  interactive = false,
  onHoverBone,
  onSelectBone,
}: LayerRenderProps) {
  const detailed = detailLevel === 'detailed';
  const interaction = {
    activeBoneId,
    hoveredBoneId,
    interactive,
    onHoverBone,
    onSelectBone,
  };

  if (angle === 'side') {
    return <SideSkeleton detailed={detailed} interaction={interaction} activeBoneId={activeBoneId} hoveredBoneId={hoveredBoneId} />;
  }

  if (angle === 'back') {
    return <BackSkeleton detailed={detailed} interaction={interaction} activeBoneId={activeBoneId} hoveredBoneId={hoveredBoneId} />;
  }

  const leftArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-arm'].vitruvianDeg : 0;
  const rightArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-arm'].vitruvianDeg : 0;
  const leftLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-leg'].vitruvianDeg : 0;
  const rightLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-leg'].vitruvianDeg : 0;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Da Vinci Double-Exposure Sepia Ghost when Vitruvian Mode is ON */}
      {vitruvianPoseActive && (
        <g opacity={0.2} pointerEvents="none" data-testid="vitruvian-ghost-exposure">
          <LimbPivotGroup limb="left-arm" deg={VITRUVIAN_PIVOTS['left-arm'].ghostDeg} animate={false}>
            <FrontArmAndHandBones side="left" interaction={{ interactive: false }} detailed={false} />
          </LimbPivotGroup>
          <LimbPivotGroup limb="right-arm" deg={VITRUVIAN_PIVOTS['right-arm'].ghostDeg} animate={false}>
            <FrontArmAndHandBones side="right" interaction={{ interactive: false }} detailed={false} />
          </LimbPivotGroup>
          <LimbPivotGroup limb="left-leg" deg={VITRUVIAN_PIVOTS['left-leg'].ghostDeg} animate={false}>
            <FrontLegAndFootBones side="left" interaction={{ interactive: false }} detailed={false} />
          </LimbPivotGroup>
          <LimbPivotGroup limb="right-leg" deg={VITRUVIAN_PIVOTS['right-leg'].ghostDeg} animate={false}>
            <FrontLegAndFootBones side="right" interaction={{ interactive: false }} detailed={false} />
          </LimbPivotGroup>
        </g>
      )}

      <FrontAxialSkeleton
        detailed={detailed}
        interaction={interaction}
        activeBoneId={activeBoneId}
        hoveredBoneId={hoveredBoneId}
      />

      <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
        <FrontLegAndFootBones
          side="left"
          interaction={interaction}
          activeBoneId={activeBoneId}
          hoveredBoneId={hoveredBoneId}
          detailed={detailed}
        />
      </LimbPivotGroup>

      <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
        <FrontLegAndFootBones
          side="right"
          interaction={interaction}
          activeBoneId={activeBoneId}
          hoveredBoneId={hoveredBoneId}
          detailed={detailed}
        />
      </LimbPivotGroup>

      <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
        <FrontArmAndHandBones
          side="left"
          interaction={interaction}
          activeBoneId={activeBoneId}
          hoveredBoneId={hoveredBoneId}
          detailed={detailed}
        />
      </LimbPivotGroup>

      <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
        <FrontArmAndHandBones
          side="right"
          interaction={interaction}
          activeBoneId={activeBoneId}
          hoveredBoneId={hoveredBoneId}
          detailed={detailed}
        />
      </LimbPivotGroup>
    </g>
  );
}

/* ==========================================================================
 * COHESIVE FUNCTIONAL-PALETTE MUSCLE LAYER (Front / Side / Back + Vitruvian)
 * ========================================================================== */

function FrontMuscleArm({ side, showFibers }: { side: 'left' | 'right'; showFibers: boolean }) {
  const content = (
    <g>
      {/* Deltoid Cap (Sage Stabilizer wedging between Pec & Bicep) */}
      <path
        d="M398,136 C374,144 370,188 386,216 C400,198 410,168 408,144 Z"
        fill="#4E7B61"
        fillOpacity={0.86}
        stroke="#274634"
        strokeWidth={1.6}
      />
      {/* Biceps (Terracotta Anterior Flexor) */}
      <path
        d="M386,196 C372,226 373,268 383,294 L397,290 C402,258 402,224 398,196 Z"
        fill="#C76743"
        fillOpacity={0.84}
        stroke="#73341E"
        strokeWidth={1.6}
      />
      {/* Brachioradialis Spiral + Forearm Flexors (Amber + Terracotta) */}
      <path
        d="M380,282 C363,318 364,364 372,402 L386,402 L393,298 Z"
        fill="#C98B32"
        fillOpacity={0.84}
        stroke="#734C14"
        strokeWidth={1.6}
      />
      {/* Subcutaneous Hand Tendon & Palm */}
      <path
        d="M366,402 L384,402 L386,435 L374,474 L367,472 L363,435 L356,439 L359,418 Z"
        fill="#E5CFAF"
        stroke={INK}
        strokeWidth={1.6}
      />
      {showFibers && (
        <path d="M386,154 L388,198 M379,318 L377,384" stroke={INK} strokeWidth={0.9} opacity={0.45} fill="none" />
      )}
    </g>
  );
  if (side === 'left') return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

function FrontMuscleLeg({ side, showFibers }: { side: 'left' | 'right'; showFibers: boolean }) {
  const content = (
    <g>
      {/* Tensor Fasciae Latae & Gluteus Medius */}
      <path
        d="M428,358 C416,386 420,420 434,438 L446,412 Z"
        fill="#4E7B61"
        fillOpacity={0.82}
        stroke="#274634"
        strokeWidth={1.5}
      />
      {/* Adductors (Medial Terracotta) */}
      <path
        d="M466,400 L488,408 C484,458 474,504 466,542 L456,472 Z"
        fill="#C76743"
        fillOpacity={0.78}
        stroke="#73341E"
        strokeWidth={1.5}
      />
      {/* Quadriceps (Rectus Femoris + Vastus Lateralis/Medialis) */}
      <path
        d="M432,400 C418,464 426,530 446,574 L468,572 C475,518 476,458 466,400 Z"
        fill="#C76743"
        fillOpacity={0.86}
        stroke="#73341E"
        strokeWidth={1.7}
      />
      {/* Sartorius Ribbon (Amber Diagonal) */}
      <path
        d="M432,374 C446,438 464,514 471,590 L465,592 C457,518 440,444 426,380 Z"
        fill="#C98B32"
        fillOpacity={0.78}
        stroke="#734C14"
        strokeWidth={1.2}
      />
      {/* Silver-Teal Patellar Tendon & Kneecap */}
      <path d="M449,572 L467,572 L464,605 L452,605 Z" fill="#7E9A9A" fillOpacity={0.82} stroke="#3E5656" strokeWidth={1.3} />
      {/* Anterior Tibialis + Lateral Gastrocnemius Calf */}
      <path
        d="M442,605 C430,646 436,698 448,762 L462,760 C464,704 462,648 456,605 Z"
        fill="#3E638C"
        fillOpacity={0.82}
        stroke="#243E5C"
        strokeWidth={1.6}
      />
      <path
        d="M454,606 L469,606 L466,758 L456,758 Z"
        fill="#4E7B61"
        fillOpacity={0.8}
        stroke="#274634"
        strokeWidth={1.5}
      />
      {/* Foot */}
      <path
        d="M448,763 L467,758 L474,796 C474,800 456,800 434,800 C429,800 432,791 438,785 Z"
        fill="#E5CFAF"
        stroke={INK}
        strokeWidth={1.6}
      />
      {showFibers && (
        <path d="M446,430 L456,554 M444,634 L452,728" stroke={INK} strokeWidth={0.9} opacity={0.45} fill="none" />
      )}
    </g>
  );
  if (side === 'left') return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

export function MuscleLayerGroup({
  angle,
  detailLevel,
  vitruvianPoseActive = false,
}: {
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  vitruvianPoseActive?: boolean;
}) {
  const showFibers = detailLevel === 'detailed';

  if (angle === 'side') {
    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Cranium & Jaw */}
        <path
          d="M465,24 C482,4 522,7 533,38 C538,58 532,80 518,90 L512,98 L463,90 C456,78 460,50 465,24 Z"
          fill="#E5CFAF"
          stroke={INK}
          strokeWidth={1.8}
        />
        <path d="M484,56 L502,60 L494,82 L478,78 Z" fill="#C76743" fillOpacity={0.78} stroke="#73341E" strokeWidth={1.3} />
        {/* Neck SCM & Trapezius */}
        <path d="M493,86 L486,138 L502,138 L504,90 Z" fill="#C76743" fillOpacity={0.82} stroke="#73341E" strokeWidth={1.5} />
        <path d="M506,86 C522,110 534,132 538,158 L508,150 Z" fill="#4E7B61" fillOpacity={0.82} stroke="#274634" strokeWidth={1.5} />
        {/* Pectoralis + Latissimus + Serratus/Obliques */}
        <path d="M454,148 C444,182 452,216 488,216 L500,150 Z" fill="#C76743" fillOpacity={0.84} stroke="#73341E" strokeWidth={1.6} />
        <path d="M500,158 L538,162 C544,212 536,268 522,308 L496,294 Z" fill="#3E638C" fillOpacity={0.82} stroke="#243E5C" strokeWidth={1.6} />
        <path d="M456,216 C450,276 458,332 472,368 L516,368 L514,218 Z" fill="#4E7B61" fillOpacity={0.82} stroke="#274634" strokeWidth={1.6} />
        {/* Gluteus + Quads + Hamstrings + IT Band */}
        <path d="M500,342 C534,344 548,386 534,424 L498,418 Z" fill="#3E638C" fillOpacity={0.86} stroke="#243E5C" strokeWidth={1.7} />
        <path d="M466,386 C454,458 462,530 478,582 L502,580 L500,388 Z" fill="#C76743" fillOpacity={0.85} stroke="#73341E" strokeWidth={1.7} />
        <path d="M500,418 L530,418 C528,488 520,542 510,582 L498,580 Z" fill="#3E638C" fillOpacity={0.82} stroke="#243E5C" strokeWidth={1.7} />
        <rect x="493" y="408" width="9" height="172" rx="4" fill="#7E9A9A" fillOpacity={0.78} stroke="#3E5656" strokeWidth={1.2} />
        {/* Calves & Achilles */}
        <path d="M502,596 L528,602 C536,650 524,704 516,764 L502,764 Z" fill="#3E638C" fillOpacity={0.85} stroke="#243E5C" strokeWidth={1.7} />
        <path d="M482,596 L502,596 L502,762 L490,762 Z" fill="#4E7B61" fillOpacity={0.8} stroke="#274634" strokeWidth={1.6} />
        {/* Arm: Deltoid, Biceps, Triceps & Brachioradialis */}
        <path d="M484,148 C478,178 486,208 504,224 C524,206 528,176 516,148 Z" fill="#4E7B61" fillOpacity={0.88} stroke="#274634" strokeWidth={1.7} />
        <path d="M490,214 C484,248 490,280 503,300 L509,224 Z" fill="#C76743" fillOpacity={0.86} stroke="#73341E" strokeWidth={1.6} />
        <path d="M509,220 L526,210 C528,248 524,278 515,300 L505,296 Z" fill="#3E638C" fillOpacity={0.84} stroke="#243E5C" strokeWidth={1.6} />
        <path d="M493,290 C482,326 476,364 476,402 L495,402 L515,298 Z" fill="#C98B32" fillOpacity={0.86} stroke="#734C14" strokeWidth={1.6} />
        {/* Hand & Foot */}
        <path d="M474,402 L492,402 L487,448 L473,475 L465,470 L468,434 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.6} />
        <path d="M494,766 L518,766 L527,794 C528,799 520,800 508,800 L444,800 C438,800 439,792 448,787 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.6} />
        {showFibers && (
          <path d="M458,172 Q478,184 494,180 M472,442 Q482,502 486,554" fill="none" stroke={INK} strokeWidth={0.95} opacity={0.45} />
        )}
      </g>
    );
  }

  if (angle === 'back') {
    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Cranium & Occipital */}
        <path d="M463,40 C463,4 537,4 537,40 C537,62 529,82 517,92 L483,92 C471,82 463,62 463,40 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.8} />
        {/* Trapezius Diamond */}
        <path
          d="M484,84 L516,84 L596,144 L500,264 L404,144 Z"
          fill="#4E7B61"
          fillOpacity={0.84}
          stroke="#274634"
          strokeWidth={1.7}
        />
        {/* Latissimus Dorsi + Silver-Teal Thoracolumbar Fascia */}
        <path
          d="M432,188 L500,254 L568,188 C564,258 556,306 544,344 L456,344 C444,306 436,258 432,188 Z"
          fill="#3E638C"
          fillOpacity={0.82}
          stroke="#243E5C"
          strokeWidth={1.7}
        />
        <path d="M482,256 L518,256 L528,348 L472,348 Z" fill="#7E9A9A" fillOpacity={0.84} stroke="#3E5656" strokeWidth={1.4} />
        {/* Gluteus Medius & Maximus */}
        <path
          d="M442,344 L558,344 C570,378 564,424 544,438 L500,424 L456,438 C436,424 430,378 442,344 Z"
          fill="#3E638C"
          fillOpacity={0.86}
          stroke="#243E5C"
          strokeWidth={1.75}
        />
        <line x1="500" y1="354" x2="500" y2="424" stroke="#243E5C" strokeWidth={1.5} />
        {/* Posterior Deltoids, Triceps + Silver-Teal Horseshoe Tendon, Extensors */}
        {[1, -1].map((dir) => {
          const inner = (
            <g>
              <path d="M398,136 C374,144 370,188 386,216 C400,198 410,168 408,144 Z" fill="#4E7B61" fillOpacity={0.86} stroke="#274634" strokeWidth={1.6} />
              <path d="M385,196 C371,228 373,270 383,296 L398,290 C403,256 402,222 398,196 Z" fill="#3E638C" fillOpacity={0.85} stroke="#243E5C" strokeWidth={1.6} />
              <ellipse cx="385" cy="264" rx="7" ry="22" fill="#7E9A9A" fillOpacity={0.86} stroke="#3E5656" strokeWidth={1.2} />
              <path d="M380,284 C364,320 365,366 372,402 L386,402 L393,298 Z" fill="#3E638C" fillOpacity={0.82} stroke="#243E5C" strokeWidth={1.6} />
              <path d="M366,402 L384,402 L386,435 L374,474 L367,472 L363,435 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.6} />
              {/* Hamstrings & Gastrocnemius + Achilles */}
              <path d="M434,424 C422,478 430,540 448,582 L468,580 L474,428 Z" fill="#3E638C" fillOpacity={0.84} stroke="#243E5C" strokeWidth={1.7} />
              <path d="M442,598 C430,636 436,684 448,714 L468,714 C474,680 472,636 462,598 Z" fill="#3E638C" fillOpacity={0.86} stroke="#243E5C" strokeWidth={1.7} />
              <path d="M453,710 L464,710 L463,776 L454,776 Z" fill="#7E9A9A" fillOpacity={0.88} stroke="#3E5656" strokeWidth={1.3} />
              <path d="M450,766 L470,766 L472,796 C472,800 450,800 448,796 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.6} />
            </g>
          );
          if (dir === 1) return <g key="b-l">{inner}</g>;
          return <g key="b-r" transform="translate(1000, 0) scale(-1, 1)">{inner}</g>;
        })}
        {showFibers && (
          <path d="M440,148 L498,170 M560,148 L502,170 M446,232 L498,266 M554,232 L502,266" fill="none" stroke={INK} strokeWidth={0.95} opacity={0.42} />
        )}
      </g>
    );
  }

  // FRONT COHESIVE MUSCLE LAYER (with Vitruvian limb pivots)
  const leftArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-arm'].vitruvianDeg : 0;
  const rightArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-arm'].vitruvianDeg : 0;
  const leftLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-leg'].vitruvianDeg : 0;
  const rightLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-leg'].vitruvianDeg : 0;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Head + Neck SCM V-tether + Trapezius Hood */}
      <path d="M463,40 C463,4 537,4 537,40 C537,55 532,66 525,73 L521,92 C512,100 488,100 479,92 L475,73 C468,66 463,55 463,40 Z" fill="#E5CFAF" stroke={INK} strokeWidth={1.8} />
      <path d="M482,88 L518,88 L580,136 L500,146 L420,136 Z" fill="#4E7B61" fillOpacity={0.82} stroke="#274634" strokeWidth={1.6} />
      <path d="M478,86 L497,138 L503,138 L522,86 L516,84 L500,128 L484,84 Z" fill="#C76743" fillOpacity={0.84} stroke="#73341E" strokeWidth={1.3} />

      {/* Pectoralis Major */}
      <path d="M499,142 L416,146 C410,188 430,214 497,208 Z" fill="#C76743" fillOpacity={0.86} stroke="#73341E" strokeWidth={1.7} />
      <path d="M501,142 L584,146 C590,188 570,214 503,208 Z" fill="#C76743" fillOpacity={0.86} stroke="#73341E" strokeWidth={1.7} />

      {/* Cohesive Abdominal & Pelvic Continuity (Rectus Abdominis + Obliques + Iliac Aponeurosis) */}
      <path d="M432,208 L472,212 L474,358 L428,354 C422,306 424,254 432,208 Z" fill="#4E7B61" fillOpacity={0.8} stroke="#274634" strokeWidth={1.6} />
      <path d="M568,208 L528,212 L526,358 L572,354 C578,306 576,254 568,208 Z" fill="#4E7B61" fillOpacity={0.8} stroke="#274634" strokeWidth={1.6} />
      <path d="M470,208 L530,208 L522,396 L478,396 Z" fill="#C76743" fillOpacity={0.84} stroke="#73341E" strokeWidth={1.6} />
      <path d="M497,208 L503,208 L502,396 L498,396 Z" fill="#7E9A9A" fillOpacity={0.85} />
      <path d="M428,348 Q465,392 500,400 Q535,392 572,348 L566,374 Q530,414 500,416 Q470,414 434,374 Z" fill="#7E9A9A" fillOpacity={0.78} stroke="#3E5656" strokeWidth={1.3} />

      {showFibers && (
        <path
          d="M474,244 L526,244 M475,282 L525,282 M478,320 L522,320 M436,164 L492,174 M564,164 L508,174"
          fill="none"
          stroke={INK}
          strokeWidth={1.0}
          opacity={0.48}
        />
      )}

      <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
        <FrontMuscleLeg side="left" showFibers={showFibers} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
        <FrontMuscleLeg side="right" showFibers={showFibers} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
        <FrontMuscleArm side="left" showFibers={showFibers} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
        <FrontMuscleArm side="right" showFibers={showFibers} />
      </LimbPivotGroup>
    </g>
  );
}

/* ==========================================================================
 * SOLID OPAQUE STUDIO SKIN LAYER (Zero Double-Vision Transparency)
 * ========================================================================== */

function FrontSkinArm({ side, detailed }: { side: 'left' | 'right'; detailed: boolean }) {
  const content = (
    <g>
      <path
        d="M402,134 C372,144 366,184 374,218 C368,248 366,282 372,304 C358,334 360,372 365,402 L354,435 L361,443 L366,435 L368,476 L379,476 L388,434 L387,402 C394,372 399,336 396,304 C404,274 406,240 404,206 Z"
        fill={SKIN_FILL}
        fillOpacity={1}
        stroke={INK}
        strokeWidth={2.05}
      />
      {detailed && (
        <path d="M374,300 Q384,308 394,300 M372,212 Q386,220 398,210" fill="none" stroke={SKIN_SHADE} strokeWidth={1.5} />
      )}
    </g>
  );
  if (side === 'left') return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

function FrontSkinLeg({ side, detailed }: { side: 'left' | 'right'; detailed: boolean }) {
  const content = (
    <g>
      <path
        d="M425,360 C414,432 422,514 440,582 C428,634 432,698 446,762 L430,789 C428,798 440,800 458,800 L476,800 L472,762 C474,704 475,642 471,582 C482,524 486,466 492,414 L452,380 Z"
        fill={SKIN_FILL}
        fillOpacity={1}
        stroke={INK}
        strokeWidth={2.05}
      />
      {detailed && (
        <path d="M448,582 Q458,592 468,582 M450,596 L464,596" fill="none" stroke={SKIN_SHADE} strokeWidth={1.5} />
      )}
    </g>
  );
  if (side === 'left') return content;
  return <g transform="translate(1000, 0) scale(-1, 1)">{content}</g>;
}

export function SkinLayerGroup({
  angle,
  detailLevel,
  vitruvianPoseActive = false,
}: {
  angle: SkeletonViewAngle;
  detailLevel: DetailLevel;
  vitruvianPoseActive?: boolean;
}) {
  const detailed = detailLevel === 'detailed';

  if (angle === 'side') {
    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M462,22 C480,2 526,4 536,40 C542,60 534,82 521,92 L532,130 C548,162 548,220 534,274 C550,322 548,382 532,434 C534,488 524,540 516,584 C538,636 534,698 520,762 L530,794 C530,800 518,800 504,800 L442,800 C436,799 437,790 448,784 L484,762 C476,706 476,646 480,586 C460,536 454,462 464,386 C452,336 450,278 448,220 C446,184 452,152 470,134 L482,98 C464,96 454,84 456,68 L452,58 L460,48 Z"
          fill={SKIN_FILL}
          fillOpacity={1}
          stroke={INK}
          strokeWidth={2.15}
        />
        <path
          d="M486,144 C474,178 478,242 492,298 C482,340 474,382 472,412 L458,442 L470,478 L488,474 L496,412 C510,374 520,332 526,296 C530,242 530,178 516,144"
          fill={SKIN_FILL}
          fillOpacity={1}
          stroke={INK}
          strokeWidth={1.95}
        />
        {detailed && (
          <path d="M460,188 Q484,202 500,196 M482,582 L494,585" fill="none" stroke={SKIN_SHADE} strokeWidth={1.5} />
        )}
      </g>
    );
  }

  if (angle === 'back') {
    return (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M462,38 C462,2 538,2 538,38 C538,62 528,82 518,92 L520,118 L584,132 C618,144 624,188 614,234 L618,300 C630,336 630,376 624,408 L640,438 L624,478 L602,474 L596,406 C586,370 584,330 584,296 L574,238 C568,278 562,320 568,368 C578,434 568,514 552,582 C568,634 560,698 548,762 L568,792 C570,800 556,800 538,800 L522,800 L524,762 C516,704 516,642 520,582 L504,424 L496,424 L480,582 C484,642 484,704 476,762 L478,800 L462,800 C444,800 430,800 432,792 L452,762 C440,698 432,634 448,582 C432,514 422,434 432,368 C438,320 432,278 426,238 L416,296 C416,330 414,370 404,406 L398,474 L376,478 L360,438 L376,408 C370,376 370,336 382,300 L386,234 C376,188 382,144 416,132 L480,118 L482,92 C472,82 462,62 462,38 Z"
          fill={SKIN_FILL}
          fillOpacity={1}
          stroke={INK}
          strokeWidth={2.15}
        />
        <path d="M500,118 L500,372 M452,418 Q500,438 548,418" fill="none" stroke={SKIN_SHADE} strokeWidth={1.6} />
        {detailed && (
          <path d="M438,162 L462,216 M562,162 L538,216 M476,356 L478,360 M524,356 L522,360" fill="none" stroke={INK} strokeWidth={1.2} opacity={0.35} />
        )}
      </g>
    );
  }

  // FRONT SOLID OPAQUE SKIN (with Vitruvian Limb Pivots)
  const leftArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-arm'].vitruvianDeg : 0;
  const rightArmDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-arm'].vitruvianDeg : 0;
  const leftLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-leg'].vitruvianDeg : 0;
  const rightLegDeg = vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-leg'].vitruvianDeg : 0;

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
        <FrontSkinLeg side="left" detailed={detailed} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
        <FrontSkinLeg side="right" detailed={detailed} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
        <FrontSkinArm side="left" detailed={detailed} />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
        <FrontSkinArm side="right" detailed={detailed} />
      </LimbPivotGroup>

      {/* Solid Torso + Head Envelope */}
      <path
        d="M462,38 C462,2 538,2 538,38 C538,60 529,82 518,92 L521,122 L584,132 C598,136 604,158 594,196 L568,236 C562,276 560,318 570,364 L548,408 L508,416 L492,416 L452,408 L430,364 C440,318 438,276 432,236 L406,196 C396,158 402,136 416,132 L479,122 L482,92 C471,82 462,60 462,38 Z"
        fill={SKIN_FILL}
        fillOpacity={1}
        stroke={INK}
        strokeWidth={2.15}
      />
      {/* Clean surface landmarks */}
      <path
        d="M434,194 Q468,208 497,198 M566,194 Q532,208 503,198 M408,142 Q462,134 494,142 M592,142 Q538,134 506,142"
        fill="none"
        stroke={SKIN_SHADE}
        strokeWidth={1.6}
      />
      <circle cx="500" cy="300" r="2.2" fill={SKIN_SHADE} />
      {detailed && (
        <path d="M500,144 L500,292 M468,364 Q500,388 532,364" fill="none" stroke={INK} strokeWidth={1.1} opacity={0.32} />
      )}
    </g>
  );
}

/* ==========================================================================
 * ANATOMICAL MASTER TECHNIQUE OVERLAYS (Loomis / Bridgman / Vilppu)
 * ========================================================================== */

export function TechniqueOverlayGroup({
  angle,
  technique,
  vitruvianPoseActive = false,
}: {
  angle: SkeletonViewAngle;
  technique: TechniqueKey | null;
  vitruvianPoseActive?: boolean;
}) {
  if (!technique) return null;

  const isSide = angle === 'side';
  const leftArmDeg = !isSide && angle === 'front' && vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-arm'].vitruvianDeg : 0;
  const rightArmDeg = !isSide && angle === 'front' && vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-arm'].vitruvianDeg : 0;
  const leftLegDeg = !isSide && angle === 'front' && vitruvianPoseActive ? VITRUVIAN_PIVOTS['left-leg'].vitruvianDeg : 0;
  const rightLegDeg = !isSide && angle === 'front' && vitruvianPoseActive ? VITRUVIAN_PIVOTS['right-leg'].vitruvianDeg : 0;

  if (technique === 'loomis') {
    if (isSide) {
      const strokes = [
        'M500,-6 L500,806',
        // True cranial sphere centered on skull (500, 43) + jaw wedge
        'M500,5 A38,39 0 1,0 500.1,5 Z M476,46 A20,24 0 1,0 476.1,46 Z M464,46 L526,46 M460,54 L466,92 L506,96',
        // Ribcage ovoid + Pelvic ovoid + Joint balls
        'M492,140 A36,64 0 1,0 492.1,140 Z M498,342 A32,38 0 1,0 498.1,342 Z',
        // Tapered arm & leg cylinders
        'M492,150 L496,298 L472,402 M516,150 L522,298 L492,402',
        'M488,398 L484,585 L496,765 M514,398 L512,585 L516,765',
      ];
      return (
        <g key={`loomis-side`} pointerEvents="none">
          {strokes.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#2E5E8E"
              strokeWidth={i === 0 ? 1.6 : 2.1}
              strokeDasharray={i === 0 ? '6 5' : undefined}
              className={i === 0 ? undefined : 'animate-codex-stroke'}
              style={{ animationDelay: `${i * 55}ms` }}
              opacity={0.9}
            />
          ))}
        </g>
      );
    }

    // Front & Back Loomis Construction (with true cranial sphere on skull + limb-pivoted cylinders!)
    return (
      <g key={`loomis-${angle}`} pointerEvents="none">
        {/* Plumb line & shoulder/hip axes */}
        <path
          d="M500,-6 L500,806 M388,148 L612,148 M438,396 L562,396"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.6}
          strokeDasharray="6 5"
          opacity={0.8}
        />
        {/* True Cranial Sphere enclosing skull (y=4..82) + brow/jaw wedge */}
        <path
          d="M500,4 A39,39 0 1,0 500.1,4 Z M462,48 L538,48 M500,6 L500,100 M468,60 L479,98 L521,98 L532,60"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={2.2}
          className="animate-codex-stroke"
        />
        {/* Ribcage Egg & Pelvic Cylinder + Joint Spheres */}
        <path
          d="M500,136 A62,72 0 1,0 500.1,136 Z M436,340 L564,340 L552,414 L448,414 Z M396,133 A15,15 0 1,0 396.1,133 Z M604,133 A15,15 0 1,0 604.1,133 Z M446,381 A15,15 0 1,0 446.1,381 Z M554,381 A15,15 0 1,0 554.1,381 Z"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={2.1}
          className="animate-codex-stroke"
          style={{ animationDelay: '70ms' }}
        />

        {/* Pivoted Arm & Leg Cylinders */}
        <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
          <path
            d="M380,152 L372,300 L364,402 M410,152 L396,300 L386,402 M384,288 A12,12 0 1,0 384.1,288 Z"
            fill="none"
            stroke="#2E5E8E"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '130ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
          <path
            d="M620,152 L628,300 L636,402 M590,152 L604,300 L614,402 M616,288 A12,12 0 1,0 616.1,288 Z"
            fill="none"
            stroke="#2E5E8E"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '130ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
          <path
            d="M428,402 L446,585 L446,765 M466,402 L472,585 L470,765 M458,571 A14,14 0 1,0 458.1,571 Z"
            fill="none"
            stroke="#2E5E8E"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '190ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
          <path
            d="M572,402 L554,585 L554,765 M534,402 L528,585 L530,765 M542,571 A14,14 0 1,0 542.1,571 Z"
            fill="none"
            stroke="#2E5E8E"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '190ms' }}
          />
        </LimbPivotGroup>
      </g>
    );
  }

  if (technique === 'bridgman') {
    if (isSide) {
      return (
        <g key="bridgman-side" pointerEvents="none">
          <path
            d="M460,8 L532,12 L526,88 L462,84 Z M458,140 L534,150 L520,276 L456,266 Z M472,340 L536,350 L522,418 L466,408 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.3}
            className="animate-codex-stroke"
          />
          <path
            d="M484,144 L522,148 L522,298 L496,298 Z M496,298 L516,298 L492,402 L474,402 Z M476,400 L524,400 L514,585 L482,585 Z M482,585 L516,585 L518,765 L492,765 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '90ms' }}
          />
        </g>
      );
    }

    return (
      <g key={`bridgman-${angle}`} pointerEvents="none">
        {/* Faceted Skull Box + Counter-Opposed Thoracic & Pelvic Wedges */}
        <path
          d="M464,6 L536,6 L526,96 L474,96 Z M416,136 L584,136 L562,276 L438,276 Z M432,338 L568,338 L552,414 L448,414 Z"
          fill="none"
          stroke="#B85535"
          strokeWidth={2.3}
          className="animate-codex-stroke"
        />
        <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
          <path
            d="M380,140 L414,148 L398,298 L374,298 Z M370,298 L394,298 L386,402 L364,402 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '90ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
          <path
            d="M620,140 L586,148 L602,298 L626,298 Z M630,298 L606,298 L614,402 L636,402 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '90ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
          <path
            d="M424,398 L474,398 L470,582 L444,582 Z M442,592 L472,592 L468,765 L446,765 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '150ms' }}
          />
        </LimbPivotGroup>
        <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
          <path
            d="M576,398 L526,398 L530,582 L556,582 Z M558,592 L528,592 L532,765 L554,765 Z"
            fill="none"
            stroke="#B85535"
            strokeWidth={2.1}
            className="animate-codex-stroke"
            style={{ animationDelay: '150ms' }}
          />
        </LimbPivotGroup>
      </g>
    );
  }

  // Vilppu: Fluid Line of Action + Wrapping 3D Elliptical Cross-Contours
  if (isSide) {
    return (
      <g key="vilppu-side" pointerEvents="none">
        <path
          d="M494,20 C524,104 542,192 518,282 C496,360 482,456 502,578 C514,656 516,726 506,790"
          fill="none"
          stroke="#B83B4B"
          strokeWidth={2.6}
          className="animate-codex-stroke"
        />
        <path
          d="M456,196 A38,14 12 1,1 530,198 M466,372 A32,12 -10 1,1 530,370 M464,492 A24,10 0 1,1 516,492 M482,670 A20,9 0 1,1 524,670"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.9}
          className="animate-codex-stroke"
          style={{ animationDelay: '90ms' }}
        />
      </g>
    );
  }

  return (
    <g key={`vilppu-${angle}`} pointerEvents="none">
      {/* Sweeping Line of Action + Torso Wrapping Cross-Contours */}
      <path
        d="M500,16 C518,116 482,216 500,322 C518,430 488,588 500,792"
        fill="none"
        stroke="#B83B4B"
        strokeWidth={2.5}
        className="animate-codex-stroke"
      />
      <path
        d="M438,196 A62,18 0 1,1 562,196 M436,374 A64,18 0 1,1 564,374"
        fill="none"
        stroke="#2E5E8E"
        strokeWidth={1.9}
        className="animate-codex-stroke"
        style={{ animationDelay: '70ms' }}
      />
      <LimbPivotGroup limb="left-arm" deg={leftArmDeg}>
        <path
          d="M396,148 Q380,256 374,402 M376,226 A16,6 0 1,1 408,226 M368,350 A12,5 0 1,1 392,350"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.85}
          className="animate-codex-stroke"
          style={{ animationDelay: '130ms' }}
        />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-arm" deg={rightArmDeg}>
        <path
          d="M604,148 Q620,256 626,402 M592,226 A16,6 0 1,1 624,226 M608,350 A12,5 0 1,1 632,350"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.85}
          className="animate-codex-stroke"
          style={{ animationDelay: '130ms' }}
        />
      </LimbPivotGroup>
      <LimbPivotGroup limb="left-leg" deg={leftLegDeg}>
        <path
          d="M446,396 Q456,576 462,765 M434,492 A22,8 0 1,1 478,492 M442,672 A16,6 0 1,1 474,672"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.85}
          className="animate-codex-stroke"
          style={{ animationDelay: '180ms' }}
        />
      </LimbPivotGroup>
      <LimbPivotGroup limb="right-leg" deg={rightLegDeg}>
        <path
          d="M554,396 Q544,576 538,765 M522,492 A22,8 0 1,1 566,492 M526,672 A16,6 0 1,1 558,672"
          fill="none"
          stroke="#2E5E8E"
          strokeWidth={1.85}
          className="animate-codex-stroke"
          style={{ animationDelay: '180ms' }}
        />
      </LimbPivotGroup>
    </g>
  );
}

interface SimplifiedSkeletonSVGProps extends LayerRenderProps {
  baseLayer: BaseAnatomyLayer;
  technique: TechniqueKey | null;
  assets?: LoadedPlateAssets;
}

/**
 * Full-body interactive 8-head skeleton renderer with drop-in .webp override support
 */
export function SimplifiedSkeletonSVG({
  angle,
  baseLayer,
  detailLevel,
  vitruvianPoseActive = false,
  technique,
  activeBoneId = null,
  hoveredBoneId = null,
  onHoverBone,
  onSelectBone,
  assets,
}: SimplifiedSkeletonSVGProps) {
  const safeLayer = baseLayer === 'all3' ? 'skeleton' : baseLayer;
  const dropInKey = `${safeLayer}_${detailLevel === 'detailed' ? 'detailed' : 'simple'}` as const;
  const customImage = assets?.images[dropInKey];

  return (
    <g>
      {customImage ? (
        <image
          href={customImage.src}
          x={0}
          y={0}
          width={1000}
          height={810}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        <>
          {baseLayer === 'skin' && (
            <SkinLayerGroup
              angle={angle}
              detailLevel={detailLevel}
              vitruvianPoseActive={vitruvianPoseActive}
            />
          )}

          {baseLayer === 'muscle' && (
            <MuscleLayerGroup
              angle={angle}
              detailLevel={detailLevel}
              vitruvianPoseActive={vitruvianPoseActive}
            />
          )}

          {baseLayer === 'skeleton' && (
            <SkeletonLayerGroup
              angle={angle}
              detailLevel={detailLevel}
              vitruvianPoseActive={vitruvianPoseActive}
              activeBoneId={activeBoneId}
              hoveredBoneId={hoveredBoneId}
              interactive
              onHoverBone={onHoverBone}
              onSelectBone={onSelectBone}
            />
          )}
        </>
      )}

      {/* Pixel-locked invisible hit-targets keep all 12 bone groups clickable on Muscle & Skin */}
      {(baseLayer !== 'skeleton' || Boolean(customImage)) && (
        <g opacity={0.001}>
          <SkeletonLayerGroup
            angle={angle}
            detailLevel="simplified"
            vitruvianPoseActive={vitruvianPoseActive}
            activeBoneId={activeBoneId}
            hoveredBoneId={hoveredBoneId}
            interactive
            onHoverBone={onHoverBone}
            onSelectBone={onSelectBone}
          />
        </g>
      )}

      <TechniqueOverlayGroup
        angle={angle}
        technique={technique}
        vitruvianPoseActive={vitruvianPoseActive}
      />
    </g>
  );
}
