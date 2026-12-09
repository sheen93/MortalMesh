'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
} from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import {
  applyPlatePose52,
  prepareZAnatomy52Scene,
  type ZAnatomy52Bundle,
} from '@/lib/codex-carnis/zAnatomy52Pose';
import type {
  Camera3DState,
  CameraFocus3D,
  DofState,
  LampState,
  Layer3DState,
  LoupeState,
  MuscleSubgroupKey,
  Palette3DMode,
  PaperTheme,
  Preset3DId,
} from '@/types/codexCarnis';

export interface Anatomy3DStageHandle {
  resetView: () => void;
  getCameraState: () => Camera3DState | undefined;
  restoreCameraState: (cam?: Camera3DState) => void;
}

export interface Telemetry3DStage {
  loaded: boolean;
  meshNames: string[];
  boneCount: number;
  skeletonVisible: boolean;
  skeletonOpacity: number;
  muscleVisible: boolean;
  muscleOpacity: number;
  subgroups: Layer3DState['subgroups'];
  paletteMode: Palette3DMode;
  activePreset: Preset3DId;
  notanActive: boolean;
  lampActive: boolean;
  lampPos: { x: number; y: number };
  lampPosition3d: [number, number, number];
  cameraFocus: CameraFocus3D;
  dof: DofState;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

declare global {
  interface Window {
    __CODEX_3D_STAGE__?: Telemetry3DStage;
  }
}

export const DEFAULT_LAYER_3D_STATE: Layer3DState = {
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

const CAMERA_PRESETS_3D: Record<CameraFocus3D, Camera3DState> = {
  'full-body': {
    position: [0, 1.06, 3.22],
    target: [0, 1.01, 0],
  },
  'plate-1': {
    position: [0.42, 1.62, 1.88],
    target: [0.24, 1.54, 0],
  },
  'plate-2': {
    position: [1.18, 1.24, 1.18],
    target: [0.26, 1.18, 0.14],
  },
  'plate-3': {
    position: [0.96, 1.48, 1.92],
    target: [0.24, 1.38, 0.28],
  },
};

const SUBGROUP_META: Array<{
  key: MuscleSubgroupKey;
  label: string;
  color: string;
}> = [
  { key: 'flexor', label: 'Flexors', color: '#C76743' },
  { key: 'extensor', label: 'Extensors', color: '#3E638C' },
  { key: 'stabilizer', label: 'Stabilizers', color: '#4E7B61' },
  { key: 'spiral', label: 'Spirals', color: '#C98B32' },
  { key: 'tendon', label: 'Tendons', color: '#7E9A9A' },
];

const FOCUS_OPTIONS: Array<{ id: CameraFocus3D; label: string }> = [
  { id: 'full-body', label: 'Full Body' },
  { id: 'plate-1', label: 'Shoulder' },
  { id: 'plate-2', label: 'Elbow' },
  { id: 'plate-3', label: 'Reach' },
];

const FUNCTIONAL_INK_COLORS = {
  skeleton: '#EFE8D8',
  flexor: '#C76743',
  extensor: '#3E638C',
  stabilizer: '#4E7B61',
  spiral: '#C98B32',
  tendon: '#7E9A9A',
} as const;

const ARCHIVAL_CLAY_COLORS = {
  skeleton: '#F1EAE0',
  flexor: '#C9B9A6',
  extensor: '#BFAEA0',
  stabilizer: '#C4B4A2',
  spiral: '#CEBFA9',
  tendon: '#DDD3C5',
} as const;

interface MaterialBank3D {
  ink: Record<'skeleton' | MuscleSubgroupKey, THREE.MeshStandardMaterial>;
  clay: Record<'skeleton' | MuscleSubgroupKey, THREE.MeshStandardMaterial>;
  notan: Record<'skeleton' | MuscleSubgroupKey, THREE.MeshToonMaterial>;
  notanGradient: THREE.DataTexture;
  dispose: () => void;
}

function createMaterialBank3D(): MaterialBank3D {
  const mkStd = (color: string, roughness: number, metalness = 0.02) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      vertexColors: false,
      side: THREE.FrontSide,
    });

  // 2-texel nearest-neighbor ramp for crisp 2-value Notan sculpting
  const notanData = new Uint8Array([
    40, 35, 31, 255, // archival charcoal-ink shadow mass
    246, 240, 228, 255, // lit vellum mass
  ]);
  const notanGradient = new THREE.DataTexture(notanData, 2, 1, THREE.RGBAFormat);
  notanGradient.minFilter = THREE.NearestFilter;
  notanGradient.magFilter = THREE.NearestFilter;
  notanGradient.generateMipmaps = false;
  notanGradient.needsUpdate = true;

  const mkToon = (color: string) =>
    new THREE.MeshToonMaterial({
      color,
      gradientMap: notanGradient,
      vertexColors: false,
    });

  const ink = {
    skeleton: mkStd(FUNCTIONAL_INK_COLORS.skeleton, 0.62, 0.02),
    flexor: mkStd(FUNCTIONAL_INK_COLORS.flexor, 0.58, 0.02),
    extensor: mkStd(FUNCTIONAL_INK_COLORS.extensor, 0.62, 0.02),
    stabilizer: mkStd(FUNCTIONAL_INK_COLORS.stabilizer, 0.64, 0.02),
    spiral: mkStd(FUNCTIONAL_INK_COLORS.spiral, 0.58, 0.02),
    tendon: mkStd(FUNCTIONAL_INK_COLORS.tendon, 0.34, 0.08),
  };

  const clay = {
    skeleton: mkStd(ARCHIVAL_CLAY_COLORS.skeleton, 0.64, 0.01),
    flexor: mkStd(ARCHIVAL_CLAY_COLORS.flexor, 0.64, 0.01),
    extensor: mkStd(ARCHIVAL_CLAY_COLORS.extensor, 0.65, 0.01),
    stabilizer: mkStd(ARCHIVAL_CLAY_COLORS.stabilizer, 0.66, 0.01),
    spiral: mkStd(ARCHIVAL_CLAY_COLORS.spiral, 0.63, 0.01),
    tendon: mkStd(ARCHIVAL_CLAY_COLORS.tendon, 0.36, 0.05),
  };

  const notan = {
    skeleton: mkToon('#F5EFE4'),
    flexor: mkToon('#E8DDD0'),
    extensor: mkToon('#DFD3C5'),
    stabilizer: mkToon('#E3D7C9'),
    spiral: mkToon('#ECE2D4'),
    tendon: mkToon('#EFE7DA'),
  };

  return {
    ink,
    clay,
    notan,
    notanGradient,
    dispose: () => {
      Object.values(ink).forEach((m) => m.dispose());
      Object.values(clay).forEach((m) => m.dispose());
      Object.values(notan).forEach((m) => m.dispose());
      notanGradient.dispose();
    },
  };
}

function disposeObjectTree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => m && materials.add(m));
    } else if (mesh.material) {
      materials.add(mesh.material);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

export function buildPresetLayerState(
  preset: Exclude<Preset3DId, 'custom'>,
  paletteMode: Palette3DMode,
): Layer3DState {
  const fullSub = (): Layer3DState['subgroups'] => ({
    flexor: { visible: true, opacity: 1 },
    extensor: { visible: true, opacity: 1 },
    stabilizer: { visible: true, opacity: 1 },
    spiral: { visible: true, opacity: 1 },
    tendon: { visible: true, opacity: 1 },
  });

  if (preset === 'skeleton-only') {
    return {
      skeletonVisible: true,
      skeletonOpacity: 1,
      muscleVisible: false,
      muscleOpacity: 0,
      subgroups: fullSub(),
      paletteMode,
      activePreset: preset,
    };
  }

  if (preset === 'xray-study') {
    return {
      skeletonVisible: true,
      skeletonOpacity: 1,
      muscleVisible: true,
      muscleOpacity: 0.28,
      subgroups: fullSub(),
      paletteMode,
      activePreset: preset,
    };
  }

  if (preset === 'prime-movers') {
    return {
      skeletonVisible: true,
      skeletonOpacity: 1,
      muscleVisible: true,
      muscleOpacity: 1,
      subgroups: {
        flexor: { visible: true, opacity: 1 },
        extensor: { visible: true, opacity: 1 },
        stabilizer: { visible: true, opacity: 0.2 },
        spiral: { visible: true, opacity: 0.2 },
        tendon: { visible: true, opacity: 0.2 },
      },
      paletteMode,
      activePreset: preset,
    };
  }

  return {
    skeletonVisible: true,
    skeletonOpacity: 1,
    muscleVisible: true,
    muscleOpacity: 1,
    subgroups: fullSub(),
    paletteMode,
    activePreset: 'full-ecorche',
  };
}

function computeLampPosition(
  lamp: LampState,
  target: THREE.Vector3,
): [number, number, number] {
  if (!lamp.active) {
    return [target.x + 2.4, target.y + 2.3, target.z + 3.2];
  }
  const az = ((lamp.x - 500) / 500) * Math.PI * 0.78;
  const el = ((500 - lamp.y) / 500) * (Math.PI * 0.4) + 0.28;
  const r = 4.2;
  return [
    target.x + r * Math.cos(el) * Math.sin(az),
    target.y + r * Math.sin(el),
    target.z + r * Math.cos(el) * Math.cos(az),
  ];
}

interface SceneContentProps {
  cameraFocus: CameraFocus3D;
  dof: DofState;
  layers: Layer3DState;
  lamp: LampState;
  loupeMode: LoupeState['mode'];
  resetSignal: number;
  overrideCamera: Camera3DState | null;
  onOverrideConsumed: () => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  controlsOutRef: React.MutableRefObject<OrbitControlsImpl | null>;
  cameraOutRef: React.MutableRefObject<THREE.Camera | null>;
}

useGLTF.setDecoderPath('/draco/');
useGLTF.preload('/models/z-anatomy-unified.glb', '/draco/');

function Anatomy3DSceneContent({
  cameraFocus,
  dof,
  layers,
  lamp,
  loupeMode,
  resetSignal,
  overrideCamera,
  onOverrideConsumed,
  onCanvasReady,
  controlsOutRef,
  cameraOutRef,
}: SceneContentProps) {
  const { gl, camera, invalidate } = useThree();
  const gltf = useGLTF('/models/z-anatomy-unified.glb', '/draco/');

  const groupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const bundleRef = useRef<ZAnatomy52Bundle | null>(null);
  const matBankRef = useRef<MaterialBank3D | null>(null);
  const animRafRef = useRef<number>(0);

  const notanActive = loupeMode === 'notan';

  // Expose canvas + camera references cleanly to parent for Clip Sheet / Tear-Sheet export
  useEffect(() => {
    cameraOutRef.current = camera;
    onCanvasReady?.(gl.domElement);
    return () => {
      onCanvasReady?.(null);
    };
  }, [gl, camera, onCanvasReady, cameraOutRef]);

  // Mount cloned 52-bone, 6-mesh asset cleanly and dispose resources on unmount
  useLayoutEffect(() => {
    const holder = groupRef.current;
    if (!holder) return;

    const bundle = prepareZAnatomy52Scene(gltf.scene);
    const matBank = createMaterialBank3D();

    holder.clear();
    holder.add(bundle.root);
    bundleRef.current = bundle;
    matBankRef.current = matBank;

    applyPlatePose52(bundle, cameraFocus, dof);
    invalidate();

    return () => {
      cancelAnimationFrame(animRafRef.current);
      holder.remove(bundle.root);
      disposeObjectTree(bundle.root);
      matBank.dispose();
      bundleRef.current = null;
      matBankRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf.scene]);

  // Pose update (deterministic rest-snapshot solve)
  useEffect(() => {
    const bundle = bundleRef.current;
    if (!bundle) return;
    applyPlatePose52(bundle, cameraFocus, dof);
    invalidate();
  }, [cameraFocus, dof, invalidate]);

  // 2-Layer visibility, functional subgroup filters, palette & Notan material assignment
  useEffect(() => {
    const bundle = bundleRef.current;
    const bank = matBankRef.current;
    if (!bundle || !bank) return;

    const paletteSet = notanActive
      ? bank.notan
      : layers.paletteMode === 'archival-clay'
        ? bank.clay
        : bank.ink;

    const applyMeshMaterial = (
      meshes: THREE.Mesh[],
      mat: THREE.MeshStandardMaterial | THREE.MeshToonMaterial,
      effOpacity: number,
      order: number,
    ) => {
      const clamped = Math.max(0, Math.min(1, effOpacity));
      const isVisible = clamped > 0.005;
      const isTranslucent = clamped < 0.999;

      mat.opacity = clamped;
      mat.transparent = isTranslucent;
      mat.depthWrite = !isTranslucent;
      mat.needsUpdate = true;

      for (const m of meshes) {
        m.visible = isVisible;
        m.material = mat;
        m.renderOrder = order;
      }
    };

    const skelOpacity = layers.skeletonVisible ? layers.skeletonOpacity : 0;
    applyMeshMaterial(bundle.skeletonMeshes, paletteSet.skeleton, skelOpacity, 1);

    (Object.keys(bundle.muscleMeshes) as MuscleSubgroupKey[]).forEach((subKey) => {
      const subState = layers.subgroups[subKey];
      const musOpacity =
        layers.muscleVisible && subState.visible
          ? layers.muscleOpacity * subState.opacity
          : 0;
      applyMeshMaterial(bundle.muscleMeshes[subKey], paletteSet[subKey], musOpacity, 2);
    });

    invalidate();
  }, [layers, notanActive, invalidate]);

  // Smooth camera transitions on regional focus change or explicit Reset
  useEffect(() => {
    const controls = controlsRef.current;
    const preset = CAMERA_PRESETS_3D[cameraFocus];
    if (!controls) {
      camera.position.set(...preset.position);
      camera.lookAt(...preset.target);
      invalidate();
      return;
    }

    cancelAnimationFrame(animRafRef.current);
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    const endPos = new THREE.Vector3(...preset.position);
    const endTarget = new THREE.Vector3(...preset.target);

    if (startPos.distanceTo(endPos) < 0.002 && startTarget.distanceTo(endTarget) < 0.002) {
      invalidate();
      return;
    }

    const duration = 340;
    const t0 = performance.now();

    const step = (now: number) => {
      const raw = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - raw, 3);
      camera.position.lerpVectors(startPos, endPos, ease);
      controls.target.lerpVectors(startTarget, endTarget, ease);
      controls.update();
      invalidate();
      if (raw < 1) {
        animRafRef.current = requestAnimationFrame(step);
      }
    };

    animRafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRafRef.current);
  }, [cameraFocus, resetSignal, camera, invalidate]);

  // Restore exact clipped camera coordinates when Clip Sheet is restored
  useEffect(() => {
    if (!overrideCamera || !controlsRef.current) return;
    cancelAnimationFrame(animRafRef.current);
    camera.position.set(...overrideCamera.position);
    controlsRef.current.target.set(...overrideCamera.target);
    controlsRef.current.update();
    onOverrideConsumed();
    invalidate();
  }, [overrideCamera, camera, onOverrideConsumed, invalidate]);

  // Update Brass Lamp directional light position cleanly
  const targetVec = useMemo(
    () => new THREE.Vector3(...CAMERA_PRESETS_3D[cameraFocus].target),
    [cameraFocus],
  );
  const lampPos3d = useMemo(() => computeLampPosition(lamp, targetVec), [lamp, targetVec]);

  useEffect(() => {
    if (keyLightRef.current) {
      keyLightRef.current.position.set(...lampPos3d);
      keyLightRef.current.target.position.copy(targetVec);
      keyLightRef.current.target.updateMatrixWorld();
    }
    invalidate();
  }, [lampPos3d, targetVec, invalidate]);

  // Publish QA telemetry for automated verification
  useEffect(() => {
    const bundle = bundleRef.current;
    const ctrl = controlsRef.current;
    window.__CODEX_3D_STAGE__ = {
      loaded: Boolean(bundle),
      meshNames: bundle?.meshNames ?? [],
      boneCount: bundle?.rig.boneList.length ?? 0,
      skeletonVisible: layers.skeletonVisible,
      skeletonOpacity: Number(layers.skeletonOpacity.toFixed(2)),
      muscleVisible: layers.muscleVisible,
      muscleOpacity: Number(layers.muscleOpacity.toFixed(2)),
      subgroups: layers.subgroups,
      paletteMode: layers.paletteMode,
      activePreset: layers.activePreset,
      notanActive,
      lampActive: lamp.active,
      lampPos: { x: lamp.x, y: lamp.y },
      lampPosition3d: [
        Number(lampPos3d[0].toFixed(2)),
        Number(lampPos3d[1].toFixed(2)),
        Number(lampPos3d[2].toFixed(2)),
      ],
      cameraFocus,
      dof,
      cameraPos: [
        Number(camera.position.x.toFixed(2)),
        Number(camera.position.y.toFixed(2)),
        Number(camera.position.z.toFixed(2)),
      ],
      cameraTarget: ctrl
        ? [
            Number(ctrl.target.x.toFixed(2)),
            Number(ctrl.target.y.toFixed(2)),
            Number(ctrl.target.z.toFixed(2)),
          ]
        : CAMERA_PRESETS_3D[cameraFocus].target,
    };
  }, [layers, notanActive, lamp, lampPos3d, cameraFocus, dof, camera.position]);

  return (
    <>
      <hemisphereLight
        args={['#FAF4E6', '#8A7358', notanActive ? 0.14 : 0.62]}
      />
      <directionalLight
        ref={keyLightRef}
        position={lampPos3d}
        intensity={notanActive ? 3.25 : 2.35}
        color="#FFF4E0"
        castShadow={!notanActive}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.02}
      />
      {!notanActive && (
        <>
          <directionalLight position={[-2.6, 1.4, 1.8]} intensity={0.62} color="#B8CDE0" />
          <directionalLight position={[0.4, 2.2, -3.0]} intensity={0.88} color="#FFE5BE" />
        </>
      )}

      <group ref={groupRef} name="codex-anatomy-52-group" />

      <OrbitControls
        ref={(inst) => {
          controlsRef.current = inst;
          controlsOutRef.current = inst;
        }}
        makeDefault
        enableDamping={false}
        minDistance={0.42}
        maxDistance={5.2}
        maxPolarAngle={Math.PI * 0.94}
        onStart={() => {
          cancelAnimationFrame(animRafRef.current);
        }}
        onChange={() => {
          invalidate();
        }}
      />
    </>
  );
}

interface Anatomy3DStageProps {
  cameraFocus: CameraFocus3D;
  onCameraFocusChange: (focus: CameraFocus3D) => void;
  dof: DofState;
  onResetPoseAndDof: () => void;
  layers: Layer3DState;
  onLayersChange: (next: Layer3DState) => void;
  lamp: LampState;
  loupeMode: LoupeState['mode'];
  paperTheme: PaperTheme;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  stageRef?: React.MutableRefObject<Anatomy3DStageHandle | null>;
  children?: React.ReactNode;
}

export const Anatomy3DStage = React.forwardRef<Anatomy3DStageHandle, Anatomy3DStageProps>(
  function Anatomy3DStage(
    {
      cameraFocus,
      onCameraFocusChange,
      dof,
      onResetPoseAndDof,
      layers,
      onLayersChange,
      lamp,
      loupeMode,
      paperTheme,
      onCanvasReady,
      stageRef,
      children,
    },
    ref,
  ) {
    const controlsOutRef = useRef<OrbitControlsImpl | null>(null);
    const cameraOutRef = useRef<THREE.Camera | null>(null);

    const [panelOpen, setPanelOpen] = useState(true);
    const [subfiltersOpen, setSubfiltersOpen] = useState(false);
    const [resetSignal, setResetSignal] = useState(0);
    const [overrideCamera, setOverrideCamera] = useState<Camera3DState | null>(null);

    useEffect(() => {
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setPanelOpen(false);
      }
    }, []);

    const handleReset = useCallback(() => {
      studioFoley.playBrassClick();
      onResetPoseAndDof();
      setResetSignal((n) => n + 1);
    }, [onResetPoseAndDof]);

    useImperativeHandle(
      stageRef ?? ref,
      () => ({
        resetView: handleReset,
        getCameraState: () => {
          const cam = cameraOutRef.current;
          const ctrl = controlsOutRef.current;
          if (!cam || !ctrl) return undefined;
          return {
            position: [cam.position.x, cam.position.y, cam.position.z],
            target: [ctrl.target.x, ctrl.target.y, ctrl.target.z],
          };
        },
        restoreCameraState: (cam) => {
          if (cam) setOverrideCamera(cam);
        },
      }),
      [handleReset],
    );

    const stopPointer = (e: React.PointerEvent | React.WheelEvent) => {
      e.stopPropagation();
    };

    const applyPreset = (preset: Exclude<Preset3DId, 'custom'>) => {
      studioFoley.playBrassClick();
      onLayersChange(buildPresetLayerState(preset, layers.paletteMode));
    };

    const themeLabel =
      paperTheme === 'indigo-blueprint'
        ? 'Indigo Plate'
        : paperTheme === 'warm-graphite'
          ? 'Warm Graphite'
          : 'Aged Vellum';

    return (
      <div
        data-testid="anatomy-3d-stage"
        className="relative aspect-square h-full max-h-[82vh] w-auto max-w-[92vw] overflow-hidden rounded-[6px] border border-brass-aged/50 shadow-[0_24px_70px_rgba(0,0,0,0.65)] transition-colors duration-300"
        style={{ backgroundColor: 'var(--paper-bg)' }}
      >
        {/* Subtle parchment paper fiber */}
        <div className="vellum-grain pointer-events-none absolute inset-0" />

        {/* Archival double-hairline inner frame */}
        <div className="pointer-events-none absolute inset-2.5 rounded-[3px] border border-brass-aged/35" />

        {/* Top-Right Compact Stage Legend */}
        <div className="pointer-events-none absolute right-4 top-4 z-10 hidden sm:flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-brass-aged/85">
          <span>{themeLabel}</span>
          <span>·</span>
          <span>52 Bones · 2 Layers</span>
        </div>

        {/* Demand-Rendered 3D Canvas (Mouse / Touch / S-Pen Orbit) */}
        <Canvas
          data-testid="anatomy-3d-canvas"
          frameloop="demand"
          shadows
          dpr={[1, 2]}
          camera={{
            position: CAMERA_PRESETS_3D[cameraFocus].position,
            fov: 38,
            near: 0.05,
            far: 40,
          }}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            powerPreference: 'high-performance',
          }}
          style={{
            width: '100%',
            height: '100%',
            background: 'transparent',
            touchAction: 'none',
          }}
        >
          <Suspense fallback={null}>
            <Anatomy3DSceneContent
              cameraFocus={cameraFocus}
              dof={dof}
              layers={layers}
              lamp={lamp}
              loupeMode={loupeMode}
              resetSignal={resetSignal}
              overrideCamera={overrideCamera}
              onOverrideConsumed={() => setOverrideCamera(null)}
              onCanvasReady={onCanvasReady}
              controlsOutRef={controlsOutRef}
              cameraOutRef={cameraOutRef}
            />
          </Suspense>
        </Canvas>

        {/* Top-Left Strictly 2-Layer Floating Control Drawer (NO SKIN CONTROLS) */}
        <div
          data-testid="controls-3d-panel"
          onPointerDown={stopPointer}
          onWheel={stopPointer}
          className={`glass-pill absolute left-3 top-3 z-20 rounded-xl text-vellum-warm shadow-2xl ${
            panelOpen ? 'w-52 max-w-[78vw]' : 'w-auto'
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => {
                studioFoley.playBrassClick();
                setPanelOpen((v) => !v);
              }}
              className="flex items-center gap-1.5 text-left whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5 text-brass-aged" />
              <span className="font-serif text-xs font-semibold tracking-wide">
                {panelOpen ? '3D Écorché' : 'Layers'}
              </span>
              {panelOpen ? (
                <ChevronDown className="h-3 w-3 text-brass-aged" />
              ) : (
                <ChevronRight className="h-3 w-3 text-brass-aged" />
              )}
            </button>

            <button
              type="button"
              data-testid="reset-3d-pose-camera-btn"
              onClick={handleReset}
              title="Reset Pose & Camera"
              className="flex items-center gap-1 rounded-md border border-brass-aged/40 px-1.5 py-0.5 font-mono text-[9px] uppercase text-brass-aged transition hover:bg-brass-aged/20 hover:text-vellum-warm"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset
            </button>
          </div>

          {panelOpen && (
            <div className="space-y-2 border-t border-white/10 px-2.5 pb-2.5 pt-2 text-[10px]">
              {/* Regional Camera Focus */}
              <div>
                <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-vellum-warm/60">
                  Camera Focus
                </div>
                <div className="grid grid-cols-4 gap-1 font-mono text-[9px]">
                  {FOCUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`focus-${opt.id}`}
                      onClick={() => {
                        studioFoley.playBrassClick();
                        onCameraFocusChange(opt.id);
                      }}
                      className={`rounded-md py-1 transition ${
                        cameraFocus === opt.id
                          ? 'bg-brass-aged font-semibold text-walnut-deep'
                          : 'bg-white/5 text-vellum-warm/75 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4 Strict 2-Layer Presets */}
              <div className="grid grid-cols-2 gap-1 font-mono text-[9px]">
                {(
                  [
                    ['full-ecorche', 'Full Écorché'],
                    ['skeleton-only', 'Skeleton Only'],
                    ['xray-study', 'X-Ray Study'],
                    ['prime-movers', 'Prime Movers'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`preset-${id}`}
                    onClick={() => applyPreset(id)}
                    className={`rounded-md border px-2 py-1 text-left transition ${
                      layers.activePreset === id
                        ? 'border-brass-aged bg-brass-aged/25 font-semibold text-vellum-warm'
                        : 'border-white/10 bg-black/25 text-vellum-warm/75 hover:bg-white/10'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Primary Layer 1: Skeleton */}
              <div className="space-y-1 rounded-lg bg-black/25 p-1.5">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <button
                    type="button"
                    data-testid="toggle-skeleton-vis"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onLayersChange({
                        ...layers,
                        skeletonVisible: !layers.skeletonVisible,
                        activePreset: 'custom',
                      });
                    }}
                    className="flex items-center gap-1.5 text-vellum-warm"
                  >
                    {layers.skeletonVisible ? (
                      <Eye className="h-3 w-3 text-brass-aged" />
                    ) : (
                      <EyeOff className="h-3 w-3 opacity-45" />
                    )}
                    <span className="h-2 w-2 rounded-full bg-[#EFE8D8]" />
                    <span>Skeleton</span>
                  </button>
                  <span className="font-mono text-[9px] text-brass-aged">
                    {Math.round(layers.skeletonOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="slider-skeleton-opacity"
                  min={0}
                  max={100}
                  value={Math.round(layers.skeletonOpacity * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onLayersChange({
                      ...layers,
                      skeletonVisible: val > 0,
                      skeletonOpacity: val,
                      activePreset: 'custom',
                    });
                  }}
                  className="h-1 w-full accent-brass-aged"
                />
              </div>

              {/* Primary Layer 2: Musculature (5 Functional Subgroups) */}
              <div className="space-y-1 rounded-lg bg-black/25 p-1.5">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <button
                    type="button"
                    data-testid="toggle-muscle-vis"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onLayersChange({
                        ...layers,
                        muscleVisible: !layers.muscleVisible,
                        activePreset: 'custom',
                      });
                    }}
                    className="flex items-center gap-1.5 text-vellum-warm"
                  >
                    {layers.muscleVisible ? (
                      <Eye className="h-3 w-3 text-terracotta-flex" />
                    ) : (
                      <EyeOff className="h-3 w-3 opacity-45" />
                    )}
                    <span className="h-2 w-2 rounded-full bg-[#C76743]" />
                    <span>Muscles</span>
                  </button>
                  <span className="font-mono text-[9px] text-apricot-fat">
                    {Math.round(layers.muscleOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  data-testid="slider-muscle-opacity"
                  min={0}
                  max={100}
                  value={Math.round(layers.muscleOpacity * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    onLayersChange({
                      ...layers,
                      muscleVisible: val > 0,
                      muscleOpacity: val,
                      activePreset: 'custom',
                    });
                  }}
                  className="h-1 w-full accent-terracotta-flex"
                />

                {/* Expandable Functional Muscle Sub-Filters */}
                <button
                  type="button"
                  data-testid="toggle-subfilters-btn"
                  onClick={() => setSubfiltersOpen((v) => !v)}
                  className="flex w-full items-center justify-between pt-0.5 font-mono text-[9px] text-brass-aged hover:text-vellum-warm"
                >
                  <span className="flex items-center gap-1">
                    <SlidersHorizontal className="h-2.5 w-2.5" />
                    Functional Subgroups
                  </span>
                  <span>{subfiltersOpen ? '−' : '+'}</span>
                </button>

                {subfiltersOpen && (
                  <div className="grid grid-cols-2 gap-1 pt-1">
                    {SUBGROUP_META.map((sub) => {
                      const state = layers.subgroups[sub.key];
                      const active = state.visible && state.opacity > 0.25;
                      return (
                        <button
                          key={sub.key}
                          type="button"
                          data-testid={`subfilter-${sub.key}`}
                          onClick={() => {
                            studioFoley.playBrassClick();
                            onLayersChange({
                              ...layers,
                              muscleVisible: true,
                              subgroups: {
                                ...layers.subgroups,
                                [sub.key]: {
                                  visible: !state.visible,
                                  opacity: !state.visible ? 1 : state.opacity,
                                },
                              },
                              activePreset: 'custom',
                            });
                          }}
                          className={`flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] transition ${
                            active
                              ? 'border-white/25 bg-white/10 text-vellum-warm'
                              : 'border-white/5 bg-black/30 text-vellum-warm/45'
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: sub.color }}
                          />
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Palette Mode Switch: Functional Ink vs Archival Clay */}
              <div className="flex items-center justify-between gap-1 font-mono text-[9px]">
                <span className="flex items-center gap-1 text-vellum-warm/65">
                  <Palette className="h-3 w-3 text-brass-aged" />
                  Finish
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="palette-functional-ink"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onLayersChange({ ...layers, paletteMode: 'functional-ink' });
                    }}
                    className={`rounded px-1.5 py-0.5 transition ${
                      layers.paletteMode === 'functional-ink'
                        ? 'bg-brass-aged font-semibold text-walnut-deep'
                        : 'bg-white/5 text-vellum-warm/70 hover:bg-white/10'
                    }`}
                  >
                    Functional Ink
                  </button>
                  <button
                    type="button"
                    data-testid="palette-archival-clay"
                    onClick={() => {
                      studioFoley.playBrassClick();
                      onLayersChange({ ...layers, paletteMode: 'archival-clay' });
                    }}
                    className={`rounded px-1.5 py-0.5 transition ${
                      layers.paletteMode === 'archival-clay'
                        ? 'bg-brass-aged font-semibold text-walnut-deep'
                        : 'bg-white/5 text-vellum-warm/70 hover:bg-white/10'
                    }`}
                  >
                    Archival Clay
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Overlaid Instruments (3D Master Loupe, Brass Lamp, 3D Joint DoF Sliders) */}
        <div className="pointer-events-none absolute inset-0 z-30">{children}</div>
      </div>
    );
  },
);
