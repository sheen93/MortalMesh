'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { DEFAULT_STUDY_LIGHT_POS } from '@/components/codex-carnis/BrassLamp';
import {
  LandscapeLeftWing,
  LandscapeRightWing,
} from '@/components/codex-carnis/LandscapeWings';
import {
  PortraitBonePopover,
  PortraitBottomDock,
  PortraitTopBar,
} from '@/components/codex-carnis/PortraitBonePopover';
import {
  buildPresetLayerState,
  DEFAULT_TWO_LAYER_STATE,
  type UnifiedStageHandle,
} from '@/components/codex-carnis/UnifiedVitruvian3DStage';
import { createDefaultJointDofMap } from '@/data/codex-carnis/wholeBodyJointAtlas';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  AetherGoggle3DState,
  AllJointDofMap,
  CameraControlMode,
  PaperThemeId,
  Preset3DId,
  StudyLightState,
  TechniqueKey,
  TwoLayerEcorcheState,
  VisualGuidesState,
  WholeBodyJointId,
} from '@/types/codexCarnis';

const DynamicUnifiedStage = dynamic(
  () =>
    import('@/components/codex-carnis/UnifiedVitruvian3DStage').then(
      (mod) => mod.UnifiedVitruvian3DStage,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center font-serif text-base text-[var(--cc-muted)]">
        Loading 52-Bone Z-Anatomy 3D Écorché…
      </div>
    ),
  },
);

const PAPER_THEME_STORAGE_KEY = 'codex-carnis:paper-theme:v2';

function isValidPaperTheme(v: string | null): v is PaperThemeId {
  return (
    v === 'aged-parchment' || v === 'indigo-plate' || v === 'warm-graphite'
  );
}

interface CodexCarnisUnifiedWorkspaceProps {
  initialJointId?: WholeBodyJointId | null;
}

export function CodexCarnisUnifiedWorkspace({
  initialJointId = null,
}: CodexCarnisUnifiedWorkspaceProps) {
  const stageRef = useRef<UnifiedStageHandle | null>(null);

  const [paperTheme, setPaperTheme] = useState<PaperThemeId>('aged-parchment');
  const [layers, setLayers] = useState<TwoLayerEcorcheState>(
    DEFAULT_TWO_LAYER_STATE,
  );
  const [cameraMode, setCameraMode] = useState<CameraControlMode>('free');
  const [activeJointId, setActiveJointId] = useState<WholeBodyJointId | null>(
    initialJointId,
  );
  const [dofMap, setDofMap] = useState<AllJointDofMap>(createDefaultJointDofMap);
  const [goggle, setGoggle] = useState<AetherGoggle3DState>({
    active: false,
    nx: 0.52,
    ny: 0.44,
    depth: 0.5,
    opticZoom: 1.5,
    xrayMode: false,
    pinned: false,
  });
  const [lamp, setLamp] = useState<StudyLightState>({
    active: false,
    nx: DEFAULT_STUDY_LIGHT_POS.nx,
    ny: DEFAULT_STUDY_LIGHT_POS.ny,
  });
  const [technique, setTechnique] = useState<TechniqueKey | null>(null);
  const [guides, setGuides] = useState<VisualGuidesState>({
    vitruvian: true,
    eightHead: true,
    joints: true,
  });
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  const goggleActiveRef = useRef(goggle.active);
  goggleActiveRef.current = goggle.active;

  // Hydrate persisted paper theme preference safely on client
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PAPER_THEME_STORAGE_KEY);
      if (isValidPaperTheme(saved)) {
        setPaperTheme(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const handlePaperThemeChange = useCallback((next: PaperThemeId) => {
    setPaperTheme(next);
    try {
      window.localStorage.setItem(PAPER_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  // Sync URL cleanly when switching paper themes / joints without SSR coupling
  const handleSelectJoint = useCallback((jointId: WholeBodyJointId | null) => {
    setActiveJointId(jointId);
  }, []);

  const handleSelectPreset = useCallback(
    (preset: Exclude<Preset3DId, 'custom'>) => {
      setLayers((prev) => buildPresetLayerState(preset, prev.finish));
    },
    [],
  );

  const handleChangeDof = useCallback(
    (jointId: WholeBodyJointId, key: string, value: number) => {
      setDofMap((prev) => ({
        ...prev,
        [jointId]: {
          ...prev[jointId],
          [key]: value,
        },
      }));
    },
    [],
  );

  const handleToggleGuide = useCallback((key: keyof VisualGuidesState) => {
    setGuides((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleToggleStep = useCallback((step: number) => {
    setActiveStep((prev) => (prev === step ? null : step));
  }, []);

  const handleToggleGoggle = useCallback(() => {
    setGoggle((prev) => ({ ...prev, active: !prev.active }));
  }, []);

  const handleToggleLamp = useCallback(() => {
    setLamp((prev) => ({ ...prev, active: !prev.active }));
  }, []);

  const handleResetView = useCallback(() => {
    setDofMap(createDefaultJointDofMap());
    setResetSignal((n) => n + 1);
    stageRef.current?.resetView();
  }, []);

  // Unlock procedural Web Audio cleanly on first pointer interaction
  useEffect(() => {
    const unlock = () => studioFoley.unlock();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Global keyboard shortcuts (G = Goggles, T = X-Ray Shutter, R = Reset, Esc = Dismiss/Full Body)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.key.toLowerCase();
      if (k === 'g') {
        e.preventDefault();
        studioFoley.playBrassClick();
        setGoggle((prev) => ({ ...prev, active: !prev.active }));
      } else if (k === 't') {
        e.preventDefault();
        setGoggle((prev) => {
          const nextXray = prev.active ? !prev.xrayMode : true;
          studioFoley.playTriLayerShutterClick(nextXray);
          return { ...prev, active: true, xrayMode: nextXray };
        });
      } else if (k === 'r') {
        e.preventDefault();
        studioFoley.playBrassClick();
        handleResetView();
      } else if (e.key === 'Escape') {
        if (goggleActiveRef.current) {
          studioFoley.playBrassClick();
          setGoggle((prev) => ({ ...prev, active: false }));
          return;
        }
        setActiveJointId((prevJoint) => {
          if (prevJoint !== null) {
            studioFoley.playBrassClick();
            return null;
          }
          return prevJoint;
        });
      } else if (e.key === 'ArrowLeft') {
        stageRef.current?.rotateStep(-45);
      } else if (e.key === 'ArrowRight') {
        stageRef.current?.rotateStep(45);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetView]);

  const mortalMeshHref = useMemo(() => {
    const elev = Math.round(dofMap.clavicle.elevationDeg ?? 24);
    const elbow = Math.round(dofMap['radius-ulna'].elbowDeg ?? 36);
    const pron = Math.round(dofMap['radius-ulna'].pronationDeg ?? 18);
    const joint = activeJointId ?? 'full-body';
    return `/?from=codex-carnis&region=whole-body&joint=${encodeURIComponent(
      joint,
    )}&dof=${elev},${elbow},${pron}`;
  }, [dofMap, activeJointId]);

  return (
    <main
      data-testid="codex-carnis-workspace"
      data-paper-theme={paperTheme}
      className="parchment-stage-bg relative flex h-dvh w-full flex-col overflow-hidden"
    >
      {/* Cotton / Paper Surface Grain Texture Overlay */}
      <div className="parchment-grain pointer-events-none absolute inset-0 z-0" />

      {/* Mobile / Portrait Header (< 1024px) */}
      <PortraitTopBar
        paperTheme={paperTheme}
        onPaperThemeChange={handlePaperThemeChange}
        cameraMode={cameraMode}
        onToggleCameraMode={() =>
          setCameraMode((prev) => (prev === 'free' ? 'locked' : 'free'))
        }
        onRotateStep={(deg) => stageRef.current?.rotateStep(deg)}
        goggleActive={goggle.active}
        onToggleGoggle={handleToggleGoggle}
      />

      {/* Full-Bleed Desktop 3-Column Layout / Full-Viewport Mobile Center */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden lg:grid lg:grid-cols-[296px_minmax(0,1fr)_312px] xl:grid-cols-[316px_minmax(0,1fr)_328px]">
        <LandscapeLeftWing
          activeJointId={activeJointId}
          activeStep={activeStep}
          onSelectJoint={handleSelectJoint}
          onToggleStep={handleToggleStep}
        />

        <section
          aria-label="Interactive 52-Bone 3D Vitruvian Stage"
          className="relative h-full min-h-0 flex-1"
        >
          <DynamicUnifiedStage
            paperTheme={paperTheme}
            layers={layers}
            cameraMode={cameraMode}
            activeJointId={activeJointId}
            onSelectJoint={handleSelectJoint}
            dofMap={dofMap}
            goggle={goggle}
            onGoggleChange={setGoggle}
            lamp={lamp}
            onLampChange={setLamp}
            technique={technique}
            guides={guides}
            activeStep={activeStep}
            resetSignal={resetSignal}
            stageRef={stageRef}
          />
        </section>

        <LandscapeRightWing
          paperTheme={paperTheme}
          onPaperThemeChange={handlePaperThemeChange}
          layers={layers}
          onLayersChange={setLayers}
          onSelectPreset={handleSelectPreset}
          cameraMode={cameraMode}
          onToggleCameraMode={() =>
            setCameraMode((prev) => (prev === 'free' ? 'locked' : 'free'))
          }
          onRotateStep={(deg) => stageRef.current?.rotateStep(deg)}
          onStartHoldOrbit={(dir) => stageRef.current?.startContinuousOrbit(dir)}
          onStopHoldOrbit={() => stageRef.current?.stopContinuousOrbit()}
          onResetView={handleResetView}
          goggleActive={goggle.active}
          onToggleGoggle={handleToggleGoggle}
          technique={technique}
          onTechniqueChange={setTechnique}
          guides={guides}
          onToggleGuide={handleToggleGuide}
          activeJointId={activeJointId}
          onSelectJoint={handleSelectJoint}
          dofMap={dofMap}
          onChangeDof={handleChangeDof}
          lamp={lamp}
          onToggleLamp={handleToggleLamp}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled(studioFoley.toggle())}
          mortalMeshHref={mortalMeshHref}
        />
      </div>

      {/* Portrait Floating Joint Sheet + Bottom Dock (< 1024px) */}
      <PortraitBonePopover
        activeJointId={activeJointId}
        dofMap={dofMap}
        onChangeDof={handleChangeDof}
        onClose={() => handleSelectJoint(null)}
      />

      <PortraitBottomDock
        layers={layers}
        onLayersChange={setLayers}
        onSelectPreset={handleSelectPreset}
        technique={technique}
        onTechniqueChange={setTechnique}
        guides={guides}
        onToggleGuide={handleToggleGuide}
        activeJointId={activeJointId}
        onSelectJoint={handleSelectJoint}
        lamp={lamp}
        onToggleLamp={handleToggleLamp}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(studioFoley.toggle())}
        onResetView={handleResetView}
        mortalMeshHref={mortalMeshHref}
      />
    </main>
  );
}
