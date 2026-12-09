'use client';

import React, { useState } from 'react';
import { AlertCircle } from '@/components/codex-carnis/CodexIcons';
import { JointDiagramSVG } from '@/components/codex-carnis/JointDiagramSVG';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { BoneGroupSpec } from '@/types/codexCarnis';

interface JointDofMiniDiagramProps {
  bone: BoneGroupSpec;
  compact?: boolean;
}

export function JointDofMiniDiagram({ bone, compact = false }: JointDofMiniDiagramProps) {
  const [jointIdxByBone, setJointIdxByBone] = useState<Record<string, number>>({});
  const [degByJoint, setDegByJoint] = useState<Record<string, number>>({});

  const joints = bone.jointConnections;
  const activeIdx = Math.min(joints.length - 1, jointIdxByBone[bone.id] ?? 0);
  const joint = joints[activeIdx] ?? joints[0];
  if (!joint) return null;

  const currentDeg = degByJoint[joint.id] ?? joint.defaultDeg;
  const atHardStop = currentDeg <= joint.minDeg || currentDeg >= joint.maxDeg;

  return (
    <div
      data-testid="joint-dof-mini-diagram"
      className="rounded-xl border border-[#3A2E21]/20 bg-[#FAF4E6]/85 p-2.5 text-[#231D18] shadow-[0_6px_18px_rgba(35,29,24,0.06)]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4A3F33]">
          {joint.jointType}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            atHardStop
              ? 'bg-[#B83B4B]/14 text-[#9B2C3B]'
              : 'bg-[#3A2E21]/8 text-[#231D18]'
          }`}
        >
          {currentDeg}°{atHardStop ? ' · STOP' : ''}
        </span>
      </div>

      {joints.length > 1 && (
        <div className="mt-1.5 flex gap-1">
          {joints.map((j, idx) => (
            <button
              key={j.id}
              type="button"
              onClick={() => {
                studioFoley.playBrassClick();
                setJointIdxByBone((prev) => ({ ...prev, [bone.id]: idx }));
              }}
              className={`rounded-full px-2 py-0.5 font-mono text-[9px] transition ${
                idx === activeIdx
                  ? 'bg-[#231D18] text-[#FAF4E6]'
                  : 'border border-[#3A2E21]/20 text-[#4A3F33] hover:bg-[#3A2E21]/10'
              }`}
            >
              {j.name.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-center gap-2.5">
        <JointDiagramSVG kind={joint.schematicKind} deg={currentDeg} compact={compact} />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="truncate font-serif text-sm font-semibold leading-snug text-[#231D18]">
            {joint.name}
          </div>
          <div className="font-mono text-[9.5px] leading-tight text-[#4A3F33]">
            {joint.connectedBones.join(' → ')}
          </div>
          <input
            type="range"
            aria-label={`${joint.name} degree scrubber`}
            min={joint.minDeg}
            max={joint.maxDeg}
            value={currentDeg}
            onChange={(e) => {
              const nextVal = Number(e.target.value);
              if (nextVal === joint.minDeg || nextVal === joint.maxDeg) {
                studioFoley.playBoneStopClack();
              }
              setDegByJoint((prev) => ({ ...prev, [joint.id]: nextVal }));
            }}
            className="h-1.5 w-full cursor-pointer accent-[#B83B4B]"
          />
          <div className="flex justify-between font-mono text-[9px] text-[#4A3F33]">
            <span>{joint.minDeg}°</span>
            <span>{joint.maxDeg}°</span>
          </div>
        </div>
      </div>

      <p className="mt-1.5 flex items-start gap-1 text-[10px] leading-snug text-[#4A3F33]">
        {atHardStop && <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-[#B83B4B]" />}
        <span>{joint.hardStopNote}</span>
      </p>
    </div>
  );
}
