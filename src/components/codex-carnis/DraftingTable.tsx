'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  Pencil,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Palette,
  Wrench,
  X,
  Award,
  Box,
} from '@/components/codex-carnis/CodexIcons';
import { PACK_REGISTRY } from '@/data/codex-carnis/packRegistry';
import { SHOULDER_ARM_PACK } from '@/data/codex-carnis/shoulderArmPack';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import { loadPackManifest, loadPlateAssets } from '@/lib/codex-carnis/packLoader';
import { exportTearSheetPng, exportTearSheetSvg } from '@/lib/codex-carnis/tearSheetExport';
import { AnatomyStage } from '@/components/codex-carnis/AnatomyStage';
import type { Anatomy3DStageHandle } from '@/components/codex-carnis/Anatomy3DStage';

const DynamicAnatomy3DStage = dynamic(
  () => import('@/components/codex-carnis/Anatomy3DStage').then((m) => m.Anatomy3DStage),
  { ssr: false },
);

const INITIAL_LAYER_3D_STATE: Layer3DState = {
  skeletonVisible: true,
  skeletonOpacity: 1,
  muscleVisible: true,
  muscleOpacity: 1,
  subgroups: {
    flexor: { visible: true, opacity: 1 },
    extensor: { visible: true, opacity: 1 },
    stabilizer: { visible: true, opacity: 1 },
    spiral: { visible: true, opacity: 1 },
    tendon: { visible: true, opacity: 1 },
  },
  paletteMode: 'functional-ink',
  activePreset: 'full-ecorche',
};
import { MasterLoupe } from '@/components/codex-carnis/MasterLoupe';
import { BrassLamp } from '@/components/codex-carnis/BrassLamp';
import { TechniquePillBar, TechniqueSvgOverlay } from '@/components/codex-carnis/TechniquePill';
import { TechniqueTutorialModal } from '@/components/codex-carnis/TechniqueTutorialModal';
import { JointControlsOverlay } from '@/components/codex-carnis/JointControlsOverlay';
import { CrimsonPencilOverlay } from '@/components/codex-carnis/CrimsonPencilOverlay';
import { BrassPaperclipTray } from '@/components/codex-carnis/BrassPaperclipTray';
import type {
  AngleId,
  CameraFocus3D,
  ClippedSheet,
  DofState,
  GravityLoad,
  LampState,
  Layer3DState,
  LoadedPlateAssets,
  LoupeState,
  PackManifest,
  PaperTheme,
  PencilGameMode,
  PhysiqueMorph,
  PlateId,
  StageViewMode,
  TechniqueKey,
  TechniqueOverlayState,
  WaxSealRecord,
} from '@/types/codexCarnis';

interface DraftingTableProps {
  initialRegion: string;
  initialPlate: PlateId;
  initialAngle?: AngleId;
  showUnsealEntrance: boolean;
}

const WAX_SEALS_KEY = 'codex_carnis_wax_seals_v1';

export function DraftingTable({
  initialRegion,
  initialPlate,
  initialAngle,
  showUnsealEntrance,
}: DraftingTableProps) {
  const [manifest, setManifest] = useState<PackManifest>(SHOULDER_ARM_PACK);
  const [plateId, setPlateId] = useState<PlateId>(initialPlate);
  const [angle, setAngle] = useState<AngleId>(initialAngle ?? 'front');
  const [assets, setAssets] = useState<LoadedPlateAssets>({ images: {}, availableKeys: [] });

  // Paper Theme & Foley
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('aged-vellum');
  const [foleyOn, setFoleyOn] = useState(false);

  // Renaissance Fugitive-Flap Entrance
  const [unsealOpen, setUnsealOpen] = useState(showUnsealEntrance);

  // Folio Index Drawer & Tutorials Modal
  const [indexOpen, setIndexOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialInitialKey, setTutorialInitialKey] = useState<TechniqueKey>('loomis');

  // Zoom & Pan (1.0x to 6.0x)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stage3dRef = useRef<Anatomy3DStageHandle | null>(null);

  // Phase 7: 2.5D Parchment Plate vs 3D Live Écorché Mode
  const [stageMode, setStageMode] = useState<StageViewMode>('2.5d');
  const [cameraFocus3d, setCameraFocus3d] = useState<CameraFocus3D>('full-body');
  const [layers3d, setLayers3d] = useState<Layer3DState>(INITIAL_LAYER_3D_STATE);

  // Blueprint-to-Flesh Kinetic Swing (~420ms)
  const [swingProgress, setSwingProgress] = useState(0);

  // Biomechanics State
  const [dof, setDof] = useState<DofState>({
    elevationDeg: 24,
    elbowDeg: 28,
    pronationDeg: 18,
  });
  const [physique, setPhysique] = useState<PhysiqueMorph>('lean');
  const [gravity, setGravity] = useState<GravityLoad>('relaxed');
  const [showJointCascade, setShowJointCascade] = useState(false);

  // Instrument 1: Master Loupe
  const [loupe, setLoupe] = useState<LoupeState>({
    x: 560,
    y: 350,
    radius: 132,
    depth: 0.52,
    feather: 0.85,
    formDial: 78,
    mode: 'xray',
    pinned: false,
    activeSliceId: null,
  });

  // Instrument 2: Loose Brass Lamp
  const [lamp, setLamp] = useState<LampState>({
    x: 890,
    y: 110,
    active: false,
  });

  // Instrument 3: Technique Pill
  const [technique, setTechnique] = useState<TechniqueOverlayState>({
    active: null,
    masterDuel: false,
    duelLayout: 'ghost-overlay',
    duelStep: 3,
    remixActive: false,
    remixPair: ['loomis', 'bridgman'],
    remixOpacity: [0.85, 0.75],
  });

  // Instrument 4: Crimson Pencil
  const [pencilMode, setPencilMode] = useState<PencilGameMode>('off');
  const [pencilMenuOpen, setPencilMenuOpen] = useState(false);
  const [sabotageActive, setSabotageActive] = useState(false);
  const [blindXrayLocked, setBlindXrayLocked] = useState(false);
  const [waxSeals, setWaxSeals] = useState<WaxSealRecord[]>([]);

  const activePlate =
    manifest.plates.find((p) => p.id === plateId) ?? manifest.plates[0]!;

  // Load pack manifest on mount
  useEffect(() => {
    let active = true;
    void loadPackManifest(initialRegion).then((loaded) => {
      if (active) setManifest(loaded);
    });
    return () => {
      active = false;
    };
  }, [initialRegion]);

  // Load drop-in .webp assets when plate/angle changes (2.5D mode only)
  useEffect(() => {
    if (stageMode === '3d') return;
    let active = true;
    void loadPlateAssets(manifest, plateId, angle).then((loaded) => {
      if (active) setAssets(loaded);
    });
    return () => {
      active = false;
    };
  }, [manifest, plateId, angle, stageMode]);

  // Hydrate Wax Seals from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(WAX_SEALS_KEY);
      if (raw) setWaxSeals(JSON.parse(raw) as WaxSealRecord[]);
    } catch {
      // ignore
    }
  }, []);

  // Auto-dismiss Fugitive-Flap Entrance after animation
  useEffect(() => {
    if (!unsealOpen) return;
    const t = setTimeout(() => setUnsealOpen(false), 1300);
    return () => clearTimeout(t);
  }, [unsealOpen]);

  const handleEarnSeal = useCallback((record: WaxSealRecord) => {
    setWaxSeals((prev) => {
      const existing = prev.find((r) => r.plateId === record.plateId);
      const next = existing
        ? prev.map((r) =>
            r.plateId === record.plateId && record.bestAccuracy > r.bestAccuracy ? record : r,
          )
        : [...prev, record];
      try {
        localStorage.setItem(WAX_SEALS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  function switchStageMode(nextMode: StageViewMode) {
    if (nextMode === stageMode) return;
    studioFoley.playBrassClick();
    if (nextMode === '3d') {
      setPencilMode('off');
      const muscOp = layers3d.muscleVisible ? layers3d.muscleOpacity : 0;
      setLoupe((prev) => ({
        ...prev,
        mode: prev.mode === 'notan' ? 'notan' : 'xray',
        depth: Number((1 - muscOp).toFixed(2)),
      }));
    }
    setStageMode(nextMode);
  }

  function handleCameraFocus3dChange(nextFocus: CameraFocus3D) {
    setCameraFocus3d(nextFocus);
    if (nextFocus === 'plate-1' || nextFocus === 'plate-2' || nextFocus === 'plate-3') {
      setPlateId(nextFocus);
    }
  }

  function handleLayers3dChange(next: Layer3DState) {
    setLayers3d(next);
    const muscOp = next.muscleVisible ? next.muscleOpacity : 0;
    setLoupe((prev) => ({
      ...prev,
      depth: Number((1 - muscOp).toFixed(2)),
    }));
  }

  function handleLoupeChange(next: LoupeState) {
    setLoupe(next);
    if (stageMode === '3d') {
      const targetMuscle = Number((1 - next.depth).toFixed(2));
      setLayers3d((prev) => ({
        ...prev,
        muscleVisible: targetMuscle > 0.01,
        muscleOpacity: targetMuscle,
        activePreset: 'custom',
      }));
    }
  }

  function handleReset3dPoseAndDof() {
    setDof({
      elevationDeg: 24,
      elbowDeg: 28,
      pronationDeg: 18,
    });
  }

  function switchPlate(nextId: PlateId) {
    const target = manifest.plates.find((p) => p.id === nextId);
    if (!target) return;
    studioFoley.playPaperRip();
    setPlateId(nextId);
    setAngle(target.defaultAngle);
    if (stageMode === '3d') {
      setCameraFocus3d(nextId);
    }
    setPencilMode('off');
    setSabotageActive(false);
    setBlindXrayLocked(false);
    setLoupe((prev) => ({
      ...prev,
      mode: prev.mode === 'caliper' && target.crossSections.length === 0 ? 'xray' : prev.mode,
      activeSliceId: target.crossSections[0]?.id ?? null,
    }));
    // Activate Master Duel cleanly when entering Plate III if no technique is open
    if (nextId === 'plate-3') {
      setTechnique((prev) => ({ ...prev, masterDuel: true, duelStep: 4 }));
    } else if (technique.masterDuel) {
      setTechnique((prev) => ({ ...prev, masterDuel: false }));
    }
  }

  /**
   * Blueprint-to-Flesh Kinetic Swing (~420ms) when switching angles on Plate I
   */
  function switchAngleWithSwing(nextAngle: AngleId) {
    if (nextAngle === angle) return;
    studioFoley.playBrassClick();
    const start = performance.now();
    const duration = 420;
    let swapped = false;

    function tick(now: number) {
      const p = Math.min(1, (now - start) / duration);
      setSwingProgress(p);
      if (p >= 0.48 && !swapped) {
        swapped = true;
        setAngle(nextAngle);
      }
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        setSwingProgress(0);
      }
    }
    requestAnimationFrame(tick);
  }

  function cyclePaperTheme() {
    studioFoley.playBrassClick();
    setPaperTheme((curr) =>
      curr === 'aged-vellum'
        ? 'indigo-blueprint'
        : curr === 'indigo-blueprint'
          ? 'warm-graphite'
          : 'aged-vellum',
    );
  }

  function handleClipCurrent(): ClippedSheet | null {
    const canvas = stageCanvasRef.current;
    if (!canvas) return null;
    const thumb = document.createElement('canvas');
    thumb.width = 160;
    thumb.height = 160;
    const tctx = thumb.getContext('2d');
    if (tctx) {
      const bgMap: Record<PaperTheme, string> = {
        'aged-vellum': '#F3ECE0',
        'indigo-blueprint': '#10233B',
        'warm-graphite': '#2B2926',
      };
      tctx.fillStyle = bgMap[paperTheme];
      tctx.fillRect(0, 0, 160, 160);
      const sw = canvas.width || 160;
      const sh = canvas.height || 160;
      const ratio = Math.min(160 / sw, 160 / sh);
      const dw = sw * ratio;
      const dh = sh * ratio;
      tctx.drawImage(canvas, (160 - dw) * 0.5, (160 - dh) * 0.5, dw, dh);
    }
    return {
      id: `clip-${Date.now()}`,
      label:
        stageMode === '3d'
          ? `3D · ${cameraFocus3d === 'full-body' ? 'Full Écorché' : `Plate ${activePlate.numeral}`}`
          : `Plate ${activePlate.numeral} · ${activePlate.title}`,
      createdAt: new Date().toISOString(),
      thumbnailDataUrl: thumb.toDataURL('image/png'),
      regionId: manifest.id,
      plateId,
      angle,
      dof: { ...dof },
      loupe: { ...loupe },
      lamp: { ...lamp },
      physique,
      gravity,
      technique: { ...technique },
      stageMode,
      state3d:
        stageMode === '3d'
          ? {
              cameraFocus: cameraFocus3d,
              camera: stage3dRef.current?.getCameraState(),
              layers: {
                ...layers3d,
                subgroups: {
                  flexor: { ...layers3d.subgroups.flexor },
                  extensor: { ...layers3d.subgroups.extensor },
                  stabilizer: { ...layers3d.subgroups.stabilizer },
                  spiral: { ...layers3d.subgroups.spiral },
                  tendon: { ...layers3d.subgroups.tendon },
                },
              },
            }
          : undefined,
    };
  }

  function handleRestoreClip(clip: ClippedSheet) {
    setPlateId(clip.plateId);
    setAngle(clip.angle);
    setDof(clip.dof);
    setLoupe(clip.loupe);
    setLamp(clip.lamp);
    setPhysique(clip.physique);
    setGravity(clip.gravity);
    setTechnique(clip.technique);
    if (clip.stageMode === '3d' && clip.state3d) {
      setStageMode('3d');
      setCameraFocus3d(clip.state3d.cameraFocus);
      setLayers3d(clip.state3d.layers);
      const savedCam = clip.state3d.camera;
      if (savedCam) {
        setTimeout(() => stage3dRef.current?.restoreCameraState(savedCam), 80);
      }
    } else {
      setStageMode('2.5d');
    }
  }

  function handleBeamToMortalMesh() {
    const payload = {
      region: manifest.id,
      plate: plateId,
      angle,
      dof: `${dof.elevationDeg},${dof.elbowDeg},${dof.pronationDeg}`,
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

  return (
    <main
      data-paper-theme={paperTheme}
      className="relative flex h-dvh w-full flex-col items-center justify-between overflow-hidden bg-walnut-deep px-3 py-2.5 text-vellum-warm"
    >
      {/* Top Walnut Border Instrument Row */}
      <header className="z-30 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        {/* Left: Folio Index + Plate Title */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              studioFoley.playBrassClick();
              setIndexOpen(true);
            }}
            className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-vellum-warm transition hover:border-brass-aged"
          >
            <BookMarked className="h-4 w-4 text-brass-aged" />
            <span className="font-serif text-sm font-semibold tracking-wide">Codex Carnis</span>
            <span className="hidden md:inline font-mono text-[10px] text-brass-aged">
              · PL. {activePlate.numeral}
            </span>
          </button>

          {/* Compact Plate I · II · III Selector */}
          <div className="glass-pill hidden sm:flex items-center rounded-full p-0.5 font-mono text-[10px]">
            {manifest.plates.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => switchPlate(p.id)}
                className={`rounded-full px-2.5 py-1 transition ${
                  p.id === plateId
                    ? 'bg-brass-aged text-walnut-deep font-semibold'
                    : 'text-vellum-warm/75 hover:text-vellum-warm'
                }`}
              >
                {p.numeral}
              </button>
            ))}
          </div>

          {/* 2.5D Parchment Plate vs 3D Live Écorché Mode Switch */}
          <div className="glass-pill flex items-center rounded-full p-0.5 font-mono text-[10px]">
            <button
              type="button"
              data-testid="stage-mode-25d-btn"
              onClick={() => switchStageMode('2.5d')}
              className={`rounded-full px-2 py-1 transition ${
                stageMode === '2.5d'
                  ? 'bg-brass-aged font-semibold text-walnut-deep'
                  : 'text-vellum-warm/75 hover:text-vellum-warm'
              }`}
            >
              2.5D Plate
            </button>
            <button
              type="button"
              data-testid="stage-mode-3d-btn"
              onClick={() => switchStageMode('3d')}
              className={`flex items-center gap-1 rounded-full px-2 py-1 transition ${
                stageMode === '3d'
                  ? 'bg-brass-aged font-semibold text-walnut-deep'
                  : 'text-vellum-warm/75 hover:text-vellum-warm'
              }`}
            >
              <Box className="h-3 w-3" />
              <span>3D Écorché</span>
            </button>
          </div>
        </div>

        {/* Center: Instrument 3 — The Technique Pill (2.5D) or 3D Study Badge */}
        {stageMode === '2.5d' ? (
          <div className="order-3 flex w-full justify-center md:order-none md:w-auto">
            <TechniquePillBar
              state={technique}
              onChange={setTechnique}
              onOpenTutorials={(k) => {
                setTutorialInitialKey(k ?? 'loomis');
                setTutorialOpen(true);
              }}
            />
          </div>
        ) : (
          <div className="glass-pill hidden md:flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-wider text-vellum-warm">
            <span className="h-1.5 w-1.5 rounded-full bg-sage-stab" />
            <span>Z-ANATOMY 52-BONE ÉCORCHÉ</span>
            <span className="text-brass-aged">· MUSCLE &amp; SKELETON</span>
          </div>
        )}

        {/* Right: Utility +1 Brass Paperclip Tray + Subtle Foley/Theme/Editor */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cyclePaperTheme}
            title={`Paper Theme: ${paperTheme} (click to switch)`}
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-brass-aged transition hover:text-vellum-warm"
          >
            <Palette className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFoleyOn(studioFoley.toggle())}
            title={foleyOn ? 'Mute Studio Foley' : 'Enable Procedural Studio Foley'}
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-full text-brass-aged transition hover:text-vellum-warm"
          >
            {foleyOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
          </button>

          <Link
            href="/"
            data-testid="return-to-mortal-mesh-link"
            title="Return to Mortal Mesh 3D Studio"
            className="glass-pill hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-[10px] text-brass-aged transition hover:text-vellum-warm"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Studio</span>
          </Link>

          <Link
            href="/codex-carnis/studio-editor"
            title="Studio Calibration Inspector (0..1000 coords & drop-in pack preview)"
            className="glass-pill hidden md:flex h-8 w-8 items-center justify-center rounded-full text-brass-aged transition hover:text-vellum-warm"
          >
            <Wrench className="h-3.5 w-3.5" />
          </Link>

          <BrassPaperclipTray
            onClipCurrent={handleClipCurrent}
            onRestoreClip={handleRestoreClip}
            onExportPng={() => {
              if (!stageCanvasRef.current) return;
              exportTearSheetPng({
                sourceCanvas: stageCanvasRef.current,
                plate: activePlate,
                angle,
                dof,
                loupe,
                paperTheme,
                technique,
                stageMode,
                layers3d,
              });
            }}
            onExportSvg={() => {
              if (!stageCanvasRef.current) return;
              exportTearSheetSvg({
                sourceCanvas: stageCanvasRef.current,
                plate: activePlate,
                angle,
                dof,
                loupe,
                paperTheme,
                technique,
                stageMode,
                layers3d,
              });
            }}
            onBeamToMortalMesh={handleBeamToMortalMesh}
          />
        </div>
      </header>

      {/* Center (~85% viewport): Open Unbaked Vellum Folio */}
      <section className="relative flex flex-1 w-full items-center justify-center overflow-hidden py-2">
        <div ref={stageWrapperRef} className="relative flex h-full items-center justify-center">
          {stageMode === '3d' ? (
            <DynamicAnatomy3DStage
              stageRef={stage3dRef}
              cameraFocus={cameraFocus3d}
              onCameraFocusChange={handleCameraFocus3dChange}
              dof={dof}
              onResetPoseAndDof={handleReset3dPoseAndDof}
              layers={layers3d}
              onLayersChange={handleLayers3dChange}
              lamp={lamp}
              loupeMode={loupe.mode}
              paperTheme={paperTheme}
              onCanvasReady={(c) => {
                stageCanvasRef.current = c;
              }}
            >
              {(cameraFocus3d === 'plate-1' || cameraFocus3d === 'plate-2') && (
                <JointControlsOverlay
                  plate={activePlate}
                  angle={angle}
                  dof={dof}
                  loupe={loupe}
                  physique={physique}
                  gravity={gravity}
                  showJointCascade={showJointCascade}
                  is3DMode
                  onDofChange={setDof}
                  onPhysiqueChange={setPhysique}
                  onGravityChange={setGravity}
                  onToggleCascade={() => setShowJointCascade((v) => !v)}
                />
              )}

              <MasterLoupe
                loupe={loupe}
                onChange={handleLoupeChange}
                crossSections={activePlate.crossSections}
                stageRectRef={stageWrapperRef}
                is3DMode
              />

              <BrassLamp lamp={lamp} onChange={setLamp} stageRectRef={stageWrapperRef} />
            </DynamicAnatomy3DStage>
          ) : (
            <AnatomyStage
              plateId={plateId}
              angle={angle}
              dof={dof}
              loupe={loupe}
              lamp={lamp}
              physique={physique}
              gravity={gravity}
              paperTheme={paperTheme}
              assets={assets}
              swingProgress={swingProgress}
              sabotageActive={sabotageActive}
              blindXrayLocked={blindXrayLocked}
              showJointCascade={showJointCascade}
              zoom={zoom}
              pan={pan}
              onCanvasReady={(c) => {
                stageCanvasRef.current = c;
              }}
            >
              {/* Normalized 0..1000 Technique Construction Strokes */}
              <TechniqueSvgOverlay plateId={plateId} state={technique} />

              {/* Contextual DoF Arcs, 2:1 Rhythm, Tendon Harp & Quiet Self-Palpation Pins */}
              <JointControlsOverlay
                plate={activePlate}
                angle={angle}
                dof={dof}
                loupe={loupe}
                physique={physique}
                gravity={gravity}
                showJointCascade={showJointCascade}
                hideLandmarks={pencilMode === 'blind-xray'}
                onDofChange={setDof}
                onPhysiqueChange={setPhysique}
                onGravityChange={setGravity}
                onToggleCascade={() => setShowJointCascade((v) => !v)}
              />

              {/* Instrument 1: The Master Loupe */}
              <MasterLoupe
                loupe={loupe}
                onChange={setLoupe}
                crossSections={activePlate.crossSections}
                stageRectRef={stageWrapperRef}
                disabled={blindXrayLocked || (technique.masterDuel && technique.duelLayout === 'side-by-side')}
              />

              {/* Instrument 2: The Loose Brass Lamp */}
              <BrassLamp lamp={lamp} onChange={setLamp} stageRectRef={stageWrapperRef} />

              {/* Instrument 4: Crimson Pencil Mastery Games & Wax Seals */}
              <CrimsonPencilOverlay
                plate={activePlate}
                angle={angle}
                mode={pencilMode}
                onModeChange={setPencilMode}
                onSabotageChange={setSabotageActive}
                onBlindLockChange={setBlindXrayLocked}
                waxSeals={waxSeals}
                onEarnSeal={handleEarnSeal}
              />
            </AnatomyStage>
          )}

          {/* Renaissance Fugitive-Flap Entrance Overlay */}
          {unsealOpen && (
            <div className="fugitive-flap-anim pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center rounded-[6px] border-2 border-brass-aged bg-[#231B16] text-vellum-warm shadow-2xl">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-brass-aged bg-vermilion-bone shadow-[0_0_32px_rgba(185,58,50,0.7)]">
                <span className="font-serif text-3xl font-bold tracking-widest">CC</span>
              </div>
              <p className="mt-4 font-serif text-2xl tracking-[0.22em] uppercase">
                Codex Unsealed
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-brass-aged">
                Mortal Mesh Portal Verified · Plate {activePlate.numeral}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Walnut Margin: Angle Swing, Crimson Pencil Pickup & Zoom Controls */}
      <footer className="z-30 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
        {/* Left: Plate Caption + Angle Switcher */}
        <div className="flex items-center gap-2">
          <div className="hidden lg:block">
            <span className="font-serif text-sm font-semibold text-vellum-warm">
              {stageMode === '3d' && cameraFocus3d === 'full-body'
                ? '3D Full-Body Écorché — Z-Anatomy 52 Bones'
                : `Plate ${activePlate.numeral} — ${activePlate.title}`}
            </span>
            <span className="ml-2 font-mono text-[10px] text-brass-aged/85">
              {stageMode === '3d'
                ? 'Muscle & Skeleton Only · Demand R3F'
                : assets.availableKeys.length > 0
                  ? `${assets.availableKeys.length} Custom WebP Loaded`
                  : 'Procedural Parchment Engine'}
            </span>
          </div>

          {stageMode === '2.5d' && activePlate.angles.length > 1 && (
            <div className="glass-pill flex items-center gap-0.5 rounded-full p-0.5 font-mono text-[10px]">
              {activePlate.angles.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => switchAngleWithSwing(a.id)}
                  className={`rounded-full px-2.5 py-1 transition ${
                    angle === a.id
                      ? 'bg-brass-aged text-walnut-deep font-semibold'
                      : 'text-vellum-warm/75 hover:text-vellum-warm'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Center/Right: 3D Orbit Hint or 2.5D Crimson Pencil + Zoom 1x–6x */}
        {stageMode === '3d' ? (
          <div className="flex items-center gap-2">
            <span className="glass-pill hidden sm:inline-flex rounded-full px-3 py-1 font-mono text-[10px] text-vellum-warm/80">
              Drag to Orbit · Scroll/Pinch Zoom · Drag Brass Lamp to Relight
            </span>
            <button
              type="button"
              onClick={() => stage3dRef.current?.resetView()}
              className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] text-brass-aged transition hover:text-vellum-warm"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset View</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  studioFoley.playBrassClick();
                  setPencilMenuOpen((v) => !v);
                }}
                className={`glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] transition ${
                  pencilMode !== 'off'
                    ? 'border-vermilion-bone bg-vermilion-bone/30 text-white'
                    : 'text-apricot-fat hover:border-vermilion-bone'
                }`}
              >
                <Pencil className="h-3.5 w-3.5 text-vermilion-bone" />
                <span>
                  {pencilMode === 'off'
                    ? 'Crimson Pencil'
                    : pencilMode === 'blind-xray'
                      ? 'Blind X-Ray Active'
                      : 'Forensic Autopsy Active'}
                </span>
              </button>

              {pencilMenuOpen && (
                <div className="glass-pill absolute bottom-10 right-0 w-60 space-y-1 rounded-xl p-2 text-vellum-warm shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setPencilMode('blind-xray');
                      setPencilMenuOpen(false);
                    }}
                    className="w-full rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                  >
                    <div className="font-serif text-sm font-semibold text-apricot-fat">
                      Blind X-Ray Challenge
                    </div>
                    <div className="text-[10px] text-vellum-warm/70">
                      Pin hidden bones on Skin → earn Vermilion Wax Seal at ≥80%.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activePlate.forensicTrap) {
                        setDof(activePlate.forensicTrap.defaultDof);
                      }
                      setPencilMode('autopsy');
                      setPencilMenuOpen(false);
                    }}
                    className="w-full rounded-lg px-2.5 py-2 text-left hover:bg-white/10"
                  >
                    <div className="font-serif text-sm font-semibold text-vermilion-bone">
                      Red-Pencil Forensic Autopsy
                    </div>
                    <div className="text-[10px] text-vellum-warm/70">
                      Expose &amp; snap classic anatomy lies back to clinical truth.
                    </div>
                  </button>
                  {pencilMode !== 'off' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPencilMode('off');
                        setPencilMenuOpen(false);
                      }}
                      className="w-full rounded-lg border-t border-white/10 px-2.5 py-1.5 text-center font-mono text-[10px] text-brass-aged hover:bg-white/10"
                    >
                      Put Down Pencil
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Smooth Zoom 1.0x – 6.0x */}
            <div className="glass-pill flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                className="p-0.5 text-brass-aged hover:text-vellum-warm"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-9 text-center">{zoom.toFixed(1)}×</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(6, Number((z + 0.5).toFixed(1))))}
                className="p-0.5 text-brass-aged hover:text-vellum-warm"
                title="Zoom In (up to 6.0×)"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="ml-0.5 p-0.5 text-vellum-warm/70 hover:text-white"
                  title="Reset Zoom"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}
      </footer>

      {/* Folio Index Drawer */}
      {indexOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/65 backdrop-blur-[2px]">
          <aside className="flex h-full w-80 max-w-[90vw] flex-col border-r border-brass-aged/40 bg-walnut-deep p-5 text-vellum-warm shadow-2xl">
            <div className="flex items-center justify-between border-b border-brass-aged/25 pb-3">
              <div>
                <h2 className="font-serif text-xl font-semibold">Folio Index</h2>
                <p className="font-mono text-[10px] uppercase tracking-widest text-brass-aged">
                  Manifest-Driven Anatomy Packs
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIndexOpen(false)}
                className="rounded p-1 text-vellum-warm/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {PACK_REGISTRY.map((entry) => {
                const isActive = entry.status === 'active';
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-3 ${
                      isActive
                        ? 'border-brass-aged/70 bg-brass-aged/10'
                        : 'border-white/10 bg-white/[0.03] opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-base font-semibold">{entry.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                          isActive
                            ? 'bg-sage-stab text-white'
                            : 'border border-white/15 text-vellum-warm/60'
                        }`}
                      >
                        {isActive ? 'Active' : 'Drop-In Slot'}
                      </span>
                    </div>
                    <p className="font-serif text-xs italic text-brass-aged">{entry.latinTitle}</p>
                    <p className="mt-1 text-[11px] leading-snug text-vellum-warm/75">
                      {entry.summary}
                    </p>

                    {isActive && entry.id === 'full-body-skeleton' ? (
                      <Link
                        href="/codex-carnis?region=full-body-skeleton"
                        onClick={() => setIndexOpen(false)}
                        className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-black/30 px-2.5 py-1.5 text-left text-xs text-vellum-warm/90 transition hover:bg-white/10"
                      >
                        <span>Full-Body Vitruvian Skeleton · Interactive</span>
                        <span>→</span>
                      </Link>
                    ) : (
                      isActive && (
                        <div className="mt-2.5 space-y-1">
                          {manifest.plates.map((p) => {
                            const seal = waxSeals.find((s) => s.plateId === p.id);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  switchPlate(p.id);
                                  setIndexOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                                  p.id === plateId
                                    ? 'bg-brass-aged text-walnut-deep font-semibold'
                                    : 'bg-black/30 text-vellum-warm/85 hover:bg-white/10'
                                }`}
                              >
                                <span>
                                  Plate {p.numeral} · {p.title}
                                </span>
                                {seal && <Award className="h-3.5 w-3.5 text-vermilion-bone" />}
                              </button>
                            );
                          })}
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
          <div className="flex-1" onClick={() => setIndexOpen(false)} />
        </div>
      )}

      {/* 3-Stage Core Tutorials Modal */}
      <TechniqueTutorialModal
        open={tutorialOpen}
        initialTechnique={tutorialInitialKey}
        plateId={plateId}
        assets={assets}
        onClose={() => setTutorialOpen(false)}
        onApplyToCanvas={(key) =>
          setTechnique((prev) => ({
            ...prev,
            active: key,
            masterDuel: false,
            remixActive: false,
          }))
        }
      />
    </main>
  );
}
