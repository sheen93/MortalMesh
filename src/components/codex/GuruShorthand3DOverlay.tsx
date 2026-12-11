'use client';

import { useMemo } from 'react';
import type {
  CodexBeatKind,
  CodexForensicToggle,
  GuruShorthandSpec,
} from '@/types/codex';

export interface ProjectedBonePoint {
  x: number;
  y: number;
  visible: boolean;
  inBounds: boolean;
}

export interface GuruShorthand3DOverlayProps {
  shorthand: GuruShorthandSpec;
  activeBeat: CodexBeatKind;
  scrubberValue: number;
  scrubberMin?: number;
  scrubberMax?: number;
  forensicMode: CodexForensicToggle | null;
  sniperHit?: boolean;
  paneWidth: number;
  paneHeight: number;
  recomputeKey: string;
  projectBonePoint: (
    boneName: string,
    offset?: [number, number, number]
  ) => ProjectedBonePoint | null;
}

function clampNorm(val: number, min: number, max: number): number {
  if (max <= min) return 0.5;
  return Math.max(0, Math.min(1, (val - min) / (max - min)));
}

export function GuruShorthand3DOverlay({
  shorthand,
  activeBeat,
  scrubberValue,
  scrubberMin = 0,
  scrubberMax = 100,
  forensicMode,
  sniperHit = false,
  paneWidth,
  paneHeight,
  recomputeKey,
  projectBonePoint,
}: GuruShorthand3DOverlayProps) {
  const showConstructs =
    activeBeat === 'hook' ||
    activeBeat === 'cable' ||
    (activeBeat === 'sniper' && sniperHit) ||
    activeBeat === 'draw';
  const showRedline = activeBeat === 'redline';

  const projection = useMemo(() => {
    void recomputeKey;
    if (paneWidth <= 0 || paneHeight <= 0) {
      return null;
    }

    const cables = showConstructs
      ? shorthand.cables
          .map((c) => {
            const pO = projectBonePoint(c.originBone, c.originOffset);
            const pI = projectBonePoint(c.insertionBone, c.insertionOffset);
            if (!pO?.visible || !pI?.visible) return null;
            return { spec: c, pO, pI };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null)
      : [];

    const primPts = showConstructs
      ? shorthand.primitiveBones
          .map((b) => projectBonePoint(b))
          .filter((p): p is ProjectedBonePoint => Boolean(p && p.visible))
      : [];

    const redFrom = showRedline
      ? projectBonePoint(shorthand.redline.fromBone, shorthand.redline.fromOffset)
      : null;
    const redTo = showRedline
      ? projectBonePoint(shorthand.redline.toBone, shorthand.redline.toOffset)
      : null;

    return { cables, primPts, redFrom, redTo };
  }, [
    paneHeight,
    paneWidth,
    projectBonePoint,
    recomputeKey,
    shorthand,
    showConstructs,
    showRedline,
  ]);

  if (!projection || paneWidth <= 0 || paneHeight <= 0) return null;

  const tensionT = clampNorm(scrubberValue, scrubberMin, scrubberMax);
  const cableStrokeW = 1.6 + tensionT * 2.2;
  const groupOpacity = activeBeat === 'draw' ? 0.36 : 0.92;
  const isFix = forensicMode === 'fix';

  return (
    <div
      data-testid="guru-shorthand-3d-overlay"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[24] overflow-hidden select-none"
    >
      <svg
        width={paneWidth}
        height={paneHeight}
        viewBox={`0 0 ${paneWidth} ${paneHeight}`}
        className="block h-full w-full"
      >
        {/* Structural Shape Primitives + Origin -> Insertion Force Cables */}
        {showConstructs && (
          <g opacity={groupOpacity}>
            {/* Primitive wireframe cue */}
            {projection.primPts.length >= 2 && (
              <g>
                {shorthand.primitiveKind === 'coin-stack-rings' &&
                  projection.primPts.map((pt, idx) => {
                    const rx = 18 + idx * 10;
                    const ry = 11 + idx * 6;
                    const color =
                      idx === projection.primPts.length - 1
                        ? '#EF4444'
                        : idx === 1
                          ? '#E5A93C'
                          : '#3E638C';
                    return (
                      <ellipse
                        key={`coin-${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        rx={rx}
                        ry={ry}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.6}
                        strokeDasharray="4 2.5"
                      />
                    );
                  })}

                {shorthand.primitiveKind === 'forearm-x-cross' &&
                  projection.primPts.length >= 2 && (
                    <g>
                      {(() => {
                        const a = projection.primPts[0];
                        const b = projection.primPts[projection.primPts.length - 1];
                        return (
                          <>
                            <line
                              x1={a.x - 9}
                              y1={a.y}
                              x2={b.x + 11 * tensionT}
                              y2={b.y}
                              stroke="#C76743"
                              strokeWidth={1.8}
                              strokeDasharray="4 2"
                            />
                            <line
                              x1={a.x + 9}
                              y1={a.y}
                              x2={b.x - 7}
                              y2={b.y}
                              stroke="#3E638C"
                              strokeWidth={1.8}
                            />
                            <circle
                              cx={(a.x + b.x) * 0.5}
                              cy={(a.y + b.y) * 0.5}
                              r={14}
                              fill="none"
                              stroke="#E5A93C"
                              strokeWidth={1}
                              strokeDasharray="3 3"
                            />
                          </>
                        );
                      })()}
                    </g>
                  )}

                {(shorthand.primitiveKind === 'clavicle-handlebar' ||
                  shorthand.primitiveKind === 'scapula-wedge') &&
                  projection.primPts.length >= 2 && (
                    <path
                      d={projection.primPts
                        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                        .join(' ')}
                      fill="none"
                      stroke="#E5A93C"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                    />
                  )}

                {shorthand.primitiveKind === 'ankle-slant-bar' &&
                  projection.primPts.length >= 2 && (
                    <g>
                      {(() => {
                        const ank = projection.primPts[1] ?? projection.primPts[0];
                        return (
                          <line
                            x1={ank.x - 22}
                            y1={ank.y - 8}
                            x2={ank.x + 22}
                            y2={ank.y + 8}
                            stroke="#E5A93C"
                            strokeWidth={2}
                          />
                        );
                      })()}
                    </g>
                  )}

                {shorthand.primitiveKind !== 'coin-stack-rings' &&
                  shorthand.primitiveKind !== 'forearm-x-cross' &&
                  shorthand.primitiveKind !== 'clavicle-handlebar' &&
                  shorthand.primitiveKind !== 'scapula-wedge' &&
                  shorthand.primitiveKind !== 'ankle-slant-bar' && (
                    <g>
                      <path
                        d={projection.primPts
                          .map(
                            (pt, i) =>
                              `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
                          )
                          .join(' ')}
                        fill="none"
                        stroke="#F2EAD8"
                        strokeOpacity={0.72}
                        strokeWidth={1.35}
                        strokeDasharray="4 3"
                      />
                      {projection.primPts.map((pt, idx) => (
                        <circle
                          key={`prim-${idx}`}
                          cx={pt.x}
                          cy={pt.y}
                          r={3}
                          fill="#E5A93C"
                          fillOpacity={0.85}
                        />
                      ))}
                    </g>
                  )}
              </g>
            )}

            {/* Origin (O) -> Insertion (I) Force Cables */}
            {projection.cables.map(({ spec, pO, pI }) => {
              const mx = (pO.x + pI.x) * 0.5;
              const my = (pO.y + pI.y) * 0.5;
              const dx = pI.x - pO.x;
              const dy = pI.y - pO.y;
              const len = Math.max(1, Math.hypot(dx, dy));
              const nx = -dy / len;
              const ny = dx / len;
              const bow = Math.min(18, len * 0.14);
              const cx = mx + nx * bow;
              const cy = my + ny * bow;
              const strokeHex = spec.colorHex || '#E5A93C';

              return (
                <g key={spec.id}>
                  <path
                    d={`M ${pO.x.toFixed(1)} ${pO.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${pI.x.toFixed(1)} ${pI.y.toFixed(1)}`}
                    fill="none"
                    stroke="#090A0D"
                    strokeOpacity={0.55}
                    strokeWidth={cableStrokeW + 2}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${pO.x.toFixed(1)} ${pO.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${pI.x.toFixed(1)} ${pI.y.toFixed(1)}`}
                    fill="none"
                    stroke={strokeHex}
                    strokeWidth={cableStrokeW}
                    strokeLinecap="round"
                  />
                  {/* Origin 'O' marker */}
                  <circle cx={pO.x} cy={pO.y} r={7} fill="#111214" stroke="#C76743" strokeWidth={1.6} />
                  <text
                    x={pO.x}
                    y={pO.y + 3}
                    textAnchor="middle"
                    fill="#F2EAD8"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    O
                  </text>
                  {/* Insertion 'I' marker */}
                  <circle cx={pI.x} cy={pI.y} r={7} fill="#111214" stroke="#3E638C" strokeWidth={1.6} />
                  <text
                    x={pI.x}
                    y={pI.y + 3}
                    textAnchor="middle"
                    fill="#F2EAD8"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    I
                  </text>
                  {/* Midpoint mono tag */}
                  <g transform={`translate(${Math.round(cx)}, ${Math.round(cy)})`}>
                    <rect
                      x={-36}
                      y={-18}
                      width={72}
                      height={14}
                      rx={3}
                      fill="#111214"
                      fillOpacity={0.86}
                      stroke={strokeHex}
                      strokeWidth={0.75}
                    />
                    <text
                      x={0}
                      y={-8.5}
                      textAnchor="middle"
                      fill="#F2EAD8"
                      fontSize="8"
                      fontFamily="monospace"
                      fontWeight="600"
                    >
                      {spec.label.slice(0, 14)}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* Beat 03: Crimson Amateur Lie Redline vs Drafting Amber Pro Alignment */}
        {showRedline &&
          projection.redFrom?.visible &&
          projection.redTo?.visible && (
            <g>
              {(() => {
                const a = projection.redFrom;
                const b = projection.redTo;
                const mx = (a.x + b.x) * 0.5;
                const my = (a.y + b.y) * 0.5;
                const stroke = isFix ? '#E5A93C' : '#EF4444';
                const tagText = isFix
                  ? `✓ ${shorthand.redline.labelFix}`
                  : `✕ ${shorthand.redline.labelLie}`;
                const boxW = Math.min(200, Math.max(108, tagText.length * 6.4 + 16));
                return (
                  <>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="#090A0D"
                      strokeOpacity={0.55}
                      strokeWidth={4.2}
                      strokeDasharray={isFix ? undefined : '7 4'}
                    />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={stroke}
                      strokeWidth={2.2}
                      strokeDasharray={isFix ? undefined : '7 4'}
                    />
                    <circle cx={a.x} cy={a.y} r={4.5} fill={stroke} />
                    <circle cx={b.x} cy={b.y} r={4.5} fill={stroke} />
                    <g
                      data-testid="guru-redline-badge"
                      transform={`translate(${Math.round(mx)}, ${Math.round(Math.max(56, my - 20))})`}
                    >
                      <rect
                        x={-boxW * 0.5}
                        y={-10}
                        width={boxW}
                        height={20}
                        rx={4}
                        fill="#111214"
                        fillOpacity={0.94}
                        stroke={stroke}
                        strokeWidth={1.1}
                      />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        fill={isFix ? '#F2EAD8' : '#FCA5A5'}
                        fontSize="9.5"
                        fontFamily="monospace"
                        fontWeight="700"
                      >
                        {tagText}
                      </text>
                    </g>
                  </>
                );
              })()}
            </g>
          )}
      </svg>
    </div>
  );
}
