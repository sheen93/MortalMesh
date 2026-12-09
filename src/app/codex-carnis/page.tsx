import React, { Suspense } from 'react';
import { CodexCarnisUnifiedWorkspace } from '@/components/codex-carnis/CodexCarnisUnifiedWorkspace';
import { PwaBreakoutBar } from '@/components/codex-carnis/PwaBreakoutBar';
import { WHOLE_BODY_JOINT_ORDER } from '@/data/codex-carnis/wholeBodyJointAtlas';
import type { WholeBodyJointId } from '@/types/codexCarnis';

interface CodexCarnisPageProps {
  searchParams?: {
    joint?: string;
    launchedFrom?: string;
  };
}

const VALID_JOINTS = new Set<WholeBodyJointId>(WHOLE_BODY_JOINT_ORDER);

export default function CodexCarnisPage({ searchParams }: CodexCarnisPageProps) {
  const params = searchParams ?? {};
  const initialJointId =
    params.joint && VALID_JOINTS.has(params.joint as WholeBodyJointId)
      ? (params.joint as WholeBodyJointId)
      : null;

  return (
    <>
      <Suspense
        fallback={
          <div className="parchment-stage-bg flex h-dvh w-full items-center justify-center font-serif text-lg">
            Preparing 52-Bone Codex Carnis 3D Atelier…
          </div>
        }
      >
        <CodexCarnisUnifiedWorkspace initialJointId={initialJointId} />
      </Suspense>
      <PwaBreakoutBar
        launchedFrom={params.launchedFrom}
        joint={initialJointId ?? undefined}
      />
    </>
  );
}
