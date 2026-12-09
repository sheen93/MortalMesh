import React, { Suspense } from 'react';
import { CodexCarnisWorkspace } from '@/components/codex-carnis/CodexCarnisWorkspace';
import { DraftingTable } from '@/components/codex-carnis/DraftingTable';
import { PwaBreakoutBar } from '@/components/codex-carnis/PwaBreakoutBar';
import type { AngleId, PlateId, SkeletonViewAngle } from '@/types/codexCarnis';

interface CodexCarnisPageProps {
  searchParams?: {
    region?: string;
    plate?: string;
    angle?: string;
    unseal?: string;
    launchedFrom?: string;
  };
}

const VALID_PLATES = new Set<PlateId>(['plate-1', 'plate-2', 'plate-3']);
const VALID_ANGLES = new Set<AngleId>(['front', 'three-quarter', 'back', 'foreshortened']);

export default function CodexCarnisPage({ searchParams }: CodexCarnisPageProps) {
  const params = searchParams ?? {};
  const region =
    params.region === 'full-body-skeleton' ? 'full-body-skeleton' : 'shoulder-arm';
  const showUnsealEntrance = params.unseal === '1';

  if (region === 'full-body-skeleton') {
    const initialSkeletonAngle: SkeletonViewAngle =
      params.angle === 'side' ? 'side' : params.angle === 'back' ? 'back' : 'front';

    return (
      <>
        <Suspense
          fallback={
            <div className="parchment-canvas flex h-dvh w-full items-center justify-center font-serif text-lg text-[#211C17]">
              Preparing Historical Parchment…
            </div>
          }
        >
          <CodexCarnisWorkspace
            initialAngle={initialSkeletonAngle}
            showUnsealEntrance={showUnsealEntrance}
          />
        </Suspense>
        <PwaBreakoutBar
          launchedFrom={params.launchedFrom}
          region="full-body-skeleton"
          plate="plate-1"
          angle={initialSkeletonAngle}
        />
      </>
    );
  }

  const plate: PlateId =
    params.plate && VALID_PLATES.has(params.plate as PlateId)
      ? (params.plate as PlateId)
      : 'plate-1';
  const angle: AngleId | undefined =
    params.angle && VALID_ANGLES.has(params.angle as AngleId)
      ? (params.angle as AngleId)
      : undefined;

  return (
    <>
      <Suspense
        fallback={
          <div className="flex h-dvh w-full items-center justify-center bg-[#EFE5CE] font-serif text-lg text-[#211C17]">
            Preparing Archival Folio…
          </div>
        }
      >
        <DraftingTable
          initialRegion="shoulder-arm"
          initialPlate={plate}
          initialAngle={angle}
          showUnsealEntrance={showUnsealEntrance}
        />
      </Suspense>
      <PwaBreakoutBar
        launchedFrom={params.launchedFrom}
        region="shoulder-arm"
        plate={plate}
        angle={angle}
      />
    </>
  );
}
