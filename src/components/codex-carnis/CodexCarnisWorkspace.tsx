'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BONE_GROUPS } from '@/data/codex-carnis/fullBodySkeletonPack';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import { HybridAnatomyStage } from '@/components/codex-carnis/HybridAnatomyStage';
import { AetherGogglesOverlay } from '@/components/codex-carnis/AetherGogglesOverlay';
import { LandscapeLeftWing, LandscapeRightWing } from '@/components/codex-carnis/LandscapeWings';
import {
  PortraitBonePopover,
  PortraitBottomDock,
  PortraitTopBar,
} from '@/components/codex-carnis/PortraitBonePopover';
import type {
  BaseAnatomyLayer,
  BoneGroupId,
  DetailLevel,
  SkeletonViewAngle,
  TechniqueKey,
  XRayGoggleState,
} from '@/types/codexCarnis';

interface CodexWorkspaceProps {
  initialAngle?: SkeletonViewAngle;
  showUnsealEntrance?: boolean;
}

const PORTRAIT_LOWER_AUTOPAN: Partial<Record<BoneGroupId, number>> = {
  pelvis: -95,
  femur: -125,
  patella: -165,
  'tibia-fibula': -185,
  feet: -210,
};

export function CodexCarnisWorkspace({
  initialAngle = 'front',
  showUnsealEntrance = false,
}: CodexWorkspaceProps) {
  const [angle, setAngle] = useState<SkeletonViewAngle>(initialAngle);
  const [baseLayer, setBaseLayer] = useState<BaseAnatomyLayer>('skeleton');
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('simplified');
  const [technique, setTechnique] = useState<TechniqueKey | null>(null);

  const [showVitruvian, setShowVitruvian] = useState(true);
  const [showEightHeadGrid, setShowEightHeadGrid] = useState(true);
  const [showJoints, setShowJoints] = useState(true);

  // Aether-Peel Goggles start strictly OFF on initial load
  const [xray, setXray] = useState<XRayGoggleState>({
    active: false,
    x: 500,
    y: 310,
    radius: 130,
    depth: 0.5,
    triLayerMode: false,
    opticZoom: 1.0,
    pinned: false,
  });

  // Portrait starts completely unobstructed (selectedBoneId = null)
  const [selectedBoneId, setSelectedBoneId] = useState<BoneGroupId | null>(null);
  const [hoveredBoneId, setHoveredBoneId] = useState<BoneGroupId | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);

  // Zoom (1.0x - 4.0x) & Wired Drag-to-Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState(false);

  const handleZoomChange = useCallback((nextZoom: number) => {
    const clamped = Math.max(1, Math.min(4, Number(nextZoom.toFixed(2))));
    if (clamped <= 1.01) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    setZoom(clamped);
    const maxOffset = Math.max(80, Math.round((clamped - 1) * 320));
    setPan((prev) => ({
      x: Math.max(-maxOffset, Math.min(maxOffset, Math.round(prev.x))),
      y: Math.max(-maxOffset, Math.min(maxOffset, Math.round(prev.y))),
    }));
  }, []);

  const handlePanChange = useCallback(
    (nextPan: { x: number; y: number }) => {
      if (zoom <= 1.01) {
        setPan({ x: 0, y: 0 });
        return;
      }
      const maxOffset = Math.max(80, Math.round((zoom - 1) * 320));
      setPan({
        x: Math.max(-maxOffset, Math.min(maxOffset, Math.round(nextPan.x))),
        y: Math.max(-maxOffset, Math.min(maxOffset, Math.round(nextPan.y))),
      });
    },
    [zoom],
  );

  const [foleyOn, setFoleyOn] = useState(true);
  const [unsealOpen, setUnsealOpen] = useState(showUnsealEntrance);

  // Track Portrait viewport cleanly without SSR hydration mismatch
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsPortrait(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!unsealOpen) return;
    const t = setTimeout(() => setUnsealOpen(false), 1250);
    return () => clearTimeout(t);
  }, [unsealOpen]);

  const handleResetView = useCallback(() => {
    studioFoley.playBrassClick();
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Keyboard shortcuts: G / X (Aether Goggles), Esc (close Goggles / popover), F (cycle Front -> Side -> Back), R (reset view), Space (pan)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceHeld(true);
        return;
      }
      if (e.key === 'g' || e.key === 'G' || e.key === 'x' || e.key === 'X') {
        studioFoley.playBrassClick();
        setXray((prev) => ({ ...prev, active: !prev.active }));
        return;
      }
      if (e.key === 't' || e.key === 'T') {
        setXray((prev) => {
          const nextTri = prev.active ? !prev.triLayerMode : true;
          studioFoley.playTriLayerShutterClick(nextTri);
          return { ...prev, active: true, triLayerMode: nextTri };
        });
        return;
      }
      if (e.key === 'Escape') {
        setXray((prev) => (prev.active ? { ...prev, active: false } : prev));
        setSelectedBoneId(null);
        setHoveredBoneId(null);
        return;
      }
      if (e.key === 'f' || e.key === 'F') {
        studioFoley.playBrassClick();
        setAngle((prev) => (prev === 'front' ? 'side' : prev === 'side' ? 'back' : 'front'));
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        handleResetView();
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.code === 'Space') {
        setSpaceHeld(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleResetView]);

  function handleBeamToMortalMesh() {
    const payload = {
      region: 'full-body-skeleton',
      plate: 'plate-1',
      angle,
      dof: '0,0,0',
    };

    if (typeof window !== 'undefined' && window.opener && !window.opener.closed) {
      try {
        window.opener.postMessage({ type: 'CODEX_CARNIS_BEAM', payload }, window.location.origin);
        window.opener.focus?.();
        return;
      } catch {
        // Fallback to relative same-origin navigation
      }
    }

    const params = new URLSearchParams({
      from: 'codex-carnis',
      region: payload.region,
      plate: payload.plate,
      angle: payload.angle,
      dof: payload.dof,
    });
    window.location.assign(`/?${params.toString()}`);
  }

  const landscapeActiveBone = BONE_GROUPS[hoveredBoneId ?? selectedBoneId ?? 'ribcage'];
  const portraitBoneKey = selectedBoneId ?? hoveredBoneId;
  const portraitActiveBone = portraitBoneKey ? BONE_GROUPS[portraitBoneKey] : null;
  const portraitAutoPanY =
    isPortrait && selectedBoneId ? (PORTRAIT_LOWER_AUTOPAN[selectedBoneId] ?? 0) : 0;

  return (
    <main
      data-testid="codex-workspace"
      onPointerDownCapture={() => studioFoley.unlock()}
      className="parchment-canvas relative flex h-dvh w-full flex-col overflow-hidden text-[#231D18] lg:grid lg:grid-cols-[minmax(260px,26%)_minmax(0,1fr)_minmax(260px,26%)]"
    >
      <div className="parchment-grain pointer-events-none absolute inset-0" />

      {/* Portrait Top Strip (< 1024px) */}
      <PortraitTopBar
        angle={angle}
        xrayActive={xray.active}
        onAngleChange={setAngle}
        onToggleXRay={() => setXray((prev) => ({ ...prev, active: !prev.active }))}
      />

      {/* Landscape Left Marginalia Wing (>= 1024px) */}
      <LandscapeLeftWing
        angle={angle}
        activeBone={landscapeActiveBone}
        selectedBoneId={selectedBoneId}
        hoveredBoneId={hoveredBoneId}
        detailLevel={detailLevel}
        onHoverBone={setHoveredBoneId}
        onSelectBone={setSelectedBoneId}
      />

      {/* Center Unobstructed Hybrid 3D + Tight Vector Anatomy Stage */}
      <section className="relative z-10 flex min-h-0 min-w-0 flex-1 items-center justify-center p-1 sm:p-2">
        <HybridAnatomyStage
          angle={angle}
          baseLayer={baseLayer}
          detailLevel={detailLevel}
          technique={technique}
          showVitruvian={showVitruvian}
          showEightHeadGrid={showEightHeadGrid}
          showJoints={showJoints}
          showLeaderLines
          activeBoneId={selectedBoneId}
          hoveredBoneId={hoveredBoneId}
          goggle={xray}
          zoom={zoom}
          pan={pan}
          portraitAutoPanY={portraitAutoPanY}
          spaceHeld={spaceHeld}
          onHoverBone={setHoveredBoneId}
          onSelectBone={(id) => setSelectedBoneId(id)}
          onDismissSelection={() => {
            setSelectedBoneId(null);
            setHoveredBoneId(null);
          }}
          onGoggleChange={setXray}
          onZoomChange={handleZoomChange}
          onPanChange={handlePanChange}
          onResetView={handleResetView}
          renderSvgLayers={({ snapshots, svgRef }) => (
            <AetherGogglesOverlay
              goggle={xray}
              snapshots={snapshots}
              svgRef={svgRef}
              onChange={setXray}
            />
          )}
        />

        {/* Renaissance Fugitive-Flap Entrance Overlay when arriving via Mortal Mesh ?unseal=1 */}
        {unsealOpen && (
          <div className="fugitive-flap-anim pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center border-2 border-[#8C6F3E] bg-[#F5EEDD] text-[#231D18] shadow-2xl">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#8C6F3E] bg-[#B83B4B] shadow-[0_12px_32px_rgba(184,59,75,0.4)]">
              <span className="font-serif text-3xl font-bold tracking-widest text-[#FAF4E6]">
                CC
              </span>
            </div>
            <p className="mt-4 font-serif text-2xl tracking-[0.22em] uppercase">
              Codex Unsealed
            </p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-[#9B2C3B]">
              Mortal Mesh Portal Verified · Vitruvian Skeleton
            </p>
          </div>
        )}
      </section>

      {/* Landscape Right Studio Controls Wing (>= 1024px) */}
      <LandscapeRightWing
        angle={angle}
        baseLayer={baseLayer}
        detailLevel={detailLevel}
        technique={technique}
        showVitruvian={showVitruvian}
        showEightHeadGrid={showEightHeadGrid}
        showJoints={showJoints}
        xray={xray}
        activeBone={landscapeActiveBone}
        zoom={zoom}
        foleyOn={foleyOn}
        onAngleChange={setAngle}
        onBaseLayerChange={setBaseLayer}
        onDetailLevelChange={setDetailLevel}
        onTechniqueChange={setTechnique}
        onToggleVitruvian={() => setShowVitruvian((v) => !v)}
        onToggleEightHeadGrid={() => setShowEightHeadGrid((v) => !v)}
        onToggleJoints={() => setShowJoints((v) => !v)}
        onXRayChange={setXray}
        onZoomChange={handleZoomChange}
        onResetView={handleResetView}
        onToggleFoley={() => setFoleyOn(studioFoley.toggle())}
        onBeamToMortalMesh={handleBeamToMortalMesh}
      />

      {/* Portrait Tap/Click Bone Popover & Slim Bottom Dock (< 1024px) */}
      <PortraitBonePopover
        bone={portraitActiveBone}
        angle={angle}
        detailLevel={detailLevel}
        onDetailLevelChange={setDetailLevel}
        onClose={() => {
          setSelectedBoneId(null);
          setHoveredBoneId(null);
        }}
      />

      <PortraitBottomDock
        baseLayer={baseLayer}
        technique={technique}
        showVitruvian={showVitruvian}
        showEightHeadGrid={showEightHeadGrid}
        showJoints={showJoints}
        foleyOn={foleyOn}
        onBaseLayerChange={setBaseLayer}
        onTechniqueChange={setTechnique}
        onToggleVitruvian={() => setShowVitruvian((v) => !v)}
        onToggleEightHeadGrid={() => setShowEightHeadGrid((v) => !v)}
        onToggleJoints={() => setShowJoints((v) => !v)}
        onToggleFoley={() => setFoleyOn(studioFoley.toggle())}
        onResetView={handleResetView}
      />
    </main>
  );
}
