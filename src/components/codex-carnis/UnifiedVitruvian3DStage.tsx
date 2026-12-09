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
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AetherGogglesOverlay,
  computeGoggleRadii,
} from '@/components/codex-carnis/AetherGogglesOverlay';
import { BrassLamp } from '@/components/codex-carnis/BrassLamp';
import { MasterGuidelinesOverlay } from '@/components/codex-carnis/MasterGuidelinesOverlay';
import { WHOLE_BODY_JOINT_ATLAS } from '@/data/codex-carnis/wholeBodyJointAtlas';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import {
  applyWholeBodyJointPose,
  getJointFocusWorldPoint,
  projectLive3DOverlayLandmarks,
} from '@/lib/codex-carnis/wholeBodyJointPoser';
import {
  prepareZAnatomy52Scene,
  type ZAnatomy52Bundle,
} from '@/lib/codex-carnis/zAnatomy52Pose';
import type {
  AetherGoggle3DState,
  AllJointDofMap,
  CameraControlMode,
  MuscleSubgroupKey,
  PaperThemeId,
  Preset3DId,
  ProjectedStageOverlay,
  StudyLightState,
  SurfaceFinish3D,
  TechniqueKey,
  TwoLayerEcorcheState,
  VisualGuidesState,
  WholeBodyJointId,
} from '@/types/codexCarnis';

export interface UnifiedStageHandle {
  rotateStep: (deltaDeg: number) => void;
  startContinuousOrbit: (dir: -1 | 1) => void;
  stopContinuousOrbit: () => void;
  resetView: () => void;
}

export interface UnifiedStageTelemetry {
  loaded: boolean;
  boneCount: number;
  meshNames: string[];
  activeJointId: WholeBodyJointId | null;
  paperTheme: PaperThemeId;
  finish: SurfaceFinish3D;
  cameraMode: CameraControlMode;
  layers: TwoLayerEcorcheState;
  goggle: AetherGoggle3DState;
  lamp: StudyLightState;
  lampPosition3d: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  yawDeg: number;
  pitchDeg: number;
}

declare global {
  interface Window {
    __CODEX_UNIFIED_STAGE__?: UnifiedStageTelemetry;
    __CODEX_WEBGL_DRAWS__?: number;
  }
}

export const DEFAULT_TWO_LAYER_STATE: TwoLayerEcorcheState = {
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
  finish: 'functional-ink',
  activePreset: 'full-ecorche',
};

export function buildPresetLayerState(
  preset: Exclude<Preset3DId, 'custom'>,
  finish: SurfaceFinish3D,
): TwoLayerEcorcheState {
  const fullSub = (): TwoLayerEcorcheState['subgroups'] => ({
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
      finish,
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
      finish,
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
        stabilizer: { visible: true, opacity: 0.22 },
        spiral: { visible: true, opacity: 0.22 },
        tendon: { visible: true, opacity: 0.22 },
      },
      finish,
      activePreset: preset,
    };
  }

  return {
    skeletonVisible: true,
    skeletonOpacity: 1,
    muscleVisible: true,
    muscleOpacity: 1,
    subgroups: fullSub(),
    finish,
    activePreset: 'full-ecorche',
  };
}

const FULL_BODY_CAM_POS = new THREE.Vector3(0, 1.03, 3.65);
const FULL_BODY_CAM_TARGET = new THREE.Vector3(0, 1.0, 0);

const PAPER_BACKDROP_HEX: Record<PaperThemeId, string> = {
  'aged-parchment': '#EFE5CE',
  'indigo-plate': '#10233B',
  'warm-graphite': '#2B2926',
};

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

type MatRecord = Record<'skeleton' | MuscleSubgroupKey, THREE.Material>;

interface StencilGoggleMaterials {
  ink: MatRecord;
  clay: MatRecord;
  notan: MatRecord;
}

interface DualMaterialBank {
  main: StencilGoggleMaterials;
  goggle: StencilGoggleMaterials;
  notanGradient: THREE.DataTexture;
  dispose: () => void;
}

function createDualMaterialBank(): DualMaterialBank {
  const notanData = new Uint8Array([
    40, 35, 31, 255,
    246, 240, 228, 255,
  ]);
  const notanGradient = new THREE.DataTexture(notanData, 2, 1, THREE.RGBAFormat);
  notanGradient.minFilter = THREE.NearestFilter;
  notanGradient.magFilter = THREE.NearestFilter;
  notanGradient.generateMipmaps = false;
  notanGradient.needsUpdate = true;

  const mkSet = (stencilMasked: boolean): StencilGoggleMaterials => {
    const stencilProps = stencilMasked
      ? {
          stencilWrite: false,
          stencilFunc: THREE.EqualStencilFunc,
          stencilRef: 1,
          stencilFail: THREE.KeepStencilOp,
          stencilZFail: THREE.KeepStencilOp,
          stencilZPass: THREE.KeepStencilOp,
        }
      : {
          stencilWrite: false,
          stencilFunc: THREE.AlwaysStencilFunc,
        };

    const mkStd = (color: string, roughness: number, metalness = 0.02) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        vertexColors: false,
        side: THREE.FrontSide,
        ...stencilProps,
      });

    const mkToon = (color: string) =>
      new THREE.MeshToonMaterial({
        color,
        gradientMap: notanGradient,
        vertexColors: false,
        ...stencilProps,
      });

    return {
      ink: {
        skeleton: mkStd(FUNCTIONAL_INK_COLORS.skeleton, 0.62, 0.02),
        flexor: mkStd(FUNCTIONAL_INK_COLORS.flexor, 0.58, 0.02),
        extensor: mkStd(FUNCTIONAL_INK_COLORS.extensor, 0.62, 0.02),
        stabilizer: mkStd(FUNCTIONAL_INK_COLORS.stabilizer, 0.64, 0.02),
        spiral: mkStd(FUNCTIONAL_INK_COLORS.spiral, 0.58, 0.02),
        tendon: mkStd(FUNCTIONAL_INK_COLORS.tendon, 0.34, 0.08),
      },
      clay: {
        skeleton: mkStd(ARCHIVAL_CLAY_COLORS.skeleton, 0.64, 0.01),
        flexor: mkStd(ARCHIVAL_CLAY_COLORS.flexor, 0.64, 0.01),
        extensor: mkStd(ARCHIVAL_CLAY_COLORS.extensor, 0.65, 0.01),
        stabilizer: mkStd(ARCHIVAL_CLAY_COLORS.stabilizer, 0.66, 0.01),
        spiral: mkStd(ARCHIVAL_CLAY_COLORS.spiral, 0.63, 0.01),
        tendon: mkStd(ARCHIVAL_CLAY_COLORS.tendon, 0.36, 0.05),
      },
      notan: {
        skeleton: mkToon('#F5EFE4'),
        flexor: mkToon('#E8DDD0'),
        extensor: mkToon('#DFD3C5'),
        stabilizer: mkToon('#E3D7C9'),
        spiral: mkToon('#ECE2D4'),
        tendon: mkToon('#EFE7DA'),
      },
    };
  };

  const main = mkSet(false);
  const goggle = mkSet(true);

  return {
    main,
    goggle,
    notanGradient,
    dispose: () => {
      [main, goggle].forEach((s) => {
        Object.values(s.ink).forEach((m) => m.dispose());
        Object.values(s.clay).forEach((m) => m.dispose());
        Object.values(s.notan).forEach((m) => m.dispose());
      });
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
  Array.from(geometries).forEach((g) => g.dispose());
  Array.from(materials).forEach((m) => m.dispose());
}

function applyMeshMaterialOpacity(
  meshes: THREE.Mesh[],
  mat: THREE.Material,
  effOpacity: number,
  order: number,
): void {
  const clamped = Math.max(0, Math.min(1, effOpacity));
  const isVisible = clamped > 0.005;
  const isTranslucent = clamped < 0.999;

  mat.opacity = clamped;
  mat.transparent = isTranslucent;
  mat.depthWrite = !isTranslucent;

  for (const m of meshes) {
    m.visible = isVisible;
    m.material = mat;
    m.renderOrder = order;
  }
}

function applyMainMaterialState(
  bundle: ZAnatomy52Bundle,
  set: StencilGoggleMaterials,
  layers: TwoLayerEcorcheState,
): void {
  const palette =
    layers.finish === 'notan'
      ? set.notan
      : layers.finish === 'archival-clay'
        ? set.clay
        : set.ink;

  const skelOpacity = layers.skeletonVisible ? layers.skeletonOpacity : 0;
  applyMeshMaterialOpacity(bundle.skeletonMeshes, palette.skeleton, skelOpacity, 1);

  (Object.keys(bundle.muscleMeshes) as MuscleSubgroupKey[]).forEach((subKey) => {
    const sub = layers.subgroups[subKey];
    const musOpacity =
      layers.muscleVisible && sub.visible
        ? layers.muscleOpacity * sub.opacity
        : 0;
    applyMeshMaterialOpacity(bundle.muscleMeshes[subKey], palette[subKey], musOpacity, 2);
  });
}

function applyGoggleMaterialState(
  bundle: ZAnatomy52Bundle,
  set: StencilGoggleMaterials,
  finish: SurfaceFinish3D,
  goggle: AetherGoggle3DState,
): void {
  const palette =
    finish === 'notan'
      ? set.notan
      : finish === 'archival-clay'
        ? set.clay
        : set.ink;

  let skelOpacity = 1;
  let primeOpacity = 0.45;
  let auxOpacity = 0.18;

  if (!goggle.xrayMode) {
    const d = Math.max(0, Math.min(1, goggle.depth));
    if (d <= 0.5) {
      const t = d * 2;
      skelOpacity = 0.25 + 0.75 * t;
      primeOpacity = 1.0 - 0.15 * t;
      auxOpacity = 1.0 - 0.78 * t;
    } else {
      const t = (d - 0.5) * 2;
      skelOpacity = 1.0;
      primeOpacity = 0.85 * (1 - t);
      auxOpacity = 0.22 * (1 - t);
    }
  }

  applyMeshMaterialOpacity(bundle.skeletonMeshes, palette.skeleton, skelOpacity, 1);
  applyMeshMaterialOpacity(bundle.muscleMeshes.flexor, palette.flexor, primeOpacity, 2);
  applyMeshMaterialOpacity(bundle.muscleMeshes.extensor, palette.extensor, primeOpacity, 2);
  applyMeshMaterialOpacity(bundle.muscleMeshes.stabilizer, palette.stabilizer, auxOpacity, 2);
  applyMeshMaterialOpacity(bundle.muscleMeshes.spiral, palette.spiral, auxOpacity, 2);
  applyMeshMaterialOpacity(bundle.muscleMeshes.tendon, palette.tendon, auxOpacity, 2);
}

function computeLampPosition(
  lamp: StudyLightState,
  target: THREE.Vector3,
): [number, number, number] {
  if (!lamp.active) {
    return [target.x + 2.35, target.y + 2.25, target.z + 3.25];
  }
  const az = ((lamp.nx - 0.5) / 0.5) * Math.PI * 0.78;
  const el = ((0.5 - lamp.ny) / 0.5) * (Math.PI * 0.4) + 0.28;
  const r = 4.2;
  return [
    target.x + r * Math.cos(el) * Math.sin(az),
    target.y + r * Math.sin(el),
    target.z + r * Math.cos(el) * Math.cos(az),
  ];
}

function computeJointCameraGoal(
  bundle: ZAnatomy52Bundle,
  jointId: WholeBodyJointId | null,
  portraitOffset = false,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  if (!jointId) {
    return {
      pos: FULL_BODY_CAM_POS.clone(),
      target: FULL_BODY_CAM_TARGET.clone(),
    };
  }

  const spec = WHOLE_BODY_JOINT_ATLAS[jointId];
  const target = getJointFocusWorldPoint(bundle, jointId);
  const yaw = THREE.MathUtils.degToRad(spec.cameraYawDeg);
  const pitch = THREE.MathUtils.degToRad(spec.cameraPitchDeg);
  const d = portraitOffset ? spec.cameraDistance * 1.15 : spec.cameraDistance;

  if (portraitOffset) {
    target.y -= d * 0.16;
  }

  const pos = new THREE.Vector3(
    target.x + d * Math.cos(pitch) * Math.sin(yaw),
    target.y + d * Math.sin(pitch),
    target.z + d * Math.cos(pitch) * Math.cos(yaw),
  );
  return { pos, target };
}

useGLTF.setDecoderPath('/draco/');
useGLTF.preload('/models/z-anatomy-unified.glb', '/draco/');

interface SceneCoreProps {
  activeJointId: WholeBodyJointId | null;
  dofMap: AllJointDofMap;
  layers: TwoLayerEcorcheState;
  paperTheme: PaperThemeId;
  cameraMode: CameraControlMode;
  overlayDragging: boolean;
  goggle: AetherGoggle3DState;
  lamp: StudyLightState;
  resetSignal: number;
  stageRef: React.MutableRefObject<UnifiedStageHandle | null>;
  onOverlayChange: (overlay: ProjectedStageOverlay) => void;
}

function UnifiedSceneCore({
  activeJointId,
  dofMap,
  layers,
  paperTheme,
  cameraMode,
  overlayDragging,
  goggle,
  lamp,
  resetSignal,
  stageRef,
  onOverlayChange,
}: SceneCoreProps) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const gltf = useGLTF('/models/z-anatomy-unified.glb', '/draco/');

  const groupRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const bundleRef = useRef<ZAnatomy52Bundle | null>(null);
  const matBankRef = useRef<DualMaterialBank | null>(null);

  const animRafRef = useRef<number>(0);
  const holdOrbitRafRef = useRef<number>(0);
  const lastOverlaySigRef = useRef<string>('');
  const prevJointRef = useRef<WholeBodyJointId | null | undefined>(undefined);
  const prevResetRef = useRef<number>(resetSignal);

  // Latest props in refs for zero-stale priority-1 dual render pass
  const layersRef = useRef(layers);
  const goggleRef = useRef(goggle);
  const paperThemeRef = useRef(paperTheme);
  const activeJointRef = useRef(activeJointId);
  const lampRef = useRef(lamp);
  layersRef.current = layers;
  goggleRef.current = goggle;
  paperThemeRef.current = paperTheme;
  activeJointRef.current = activeJointId;
  lampRef.current = lamp;

  // Dedicated screen-space Stencil Mask & Goggle Camera (allocated once, disposed on unmount)
  const stencilResources = useMemo(() => {
    const maskScene = new THREE.Scene();
    const bgScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geom = new THREE.CircleGeometry(1, 64);

    const maskMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
      stencilWrite: true,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilRef: 1,
      stencilFail: THREE.KeepStencilOp,
      stencilZFail: THREE.KeepStencilOp,
      stencilZPass: THREE.ReplaceStencilOp,
    });
    const maskMesh = new THREE.Mesh(geom, maskMat);
    maskScene.add(maskMesh);

    const bgMat = new THREE.MeshBasicMaterial({
      color: PAPER_BACKDROP_HEX['aged-parchment'],
      depthWrite: false,
      depthTest: false,
      stencilWrite: false,
      stencilFunc: THREE.EqualStencilFunc,
      stencilRef: 1,
    });
    const bgMesh = new THREE.Mesh(geom, bgMat);
    bgScene.add(bgMesh);

    const goggleCam = new THREE.PerspectiveCamera(35, 1, 0.05, 40);

    return {
      maskScene,
      bgScene,
      orthoCam,
      geom,
      maskMat,
      maskMesh,
      bgMat,
      bgMesh,
      goggleCam,
      dispose: () => {
        geom.dispose();
        maskMat.dispose();
        bgMat.dispose();
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      stencilResources.dispose();
    };
  }, [stencilResources]);

  const animateCameraTo = useCallback(
    (endPos: THREE.Vector3, endTarget: THREE.Vector3, durationMs = 340) => {
      const controls = controlsRef.current;
      if (!controls) {
        camera.position.copy(endPos);
        camera.lookAt(endTarget);
        invalidate();
        return;
      }

      cancelAnimationFrame(animRafRef.current);
      const startPos = camera.position.clone();
      const startTarget = controls.target.clone();

      if (startPos.distanceTo(endPos) < 0.002 && startTarget.distanceTo(endTarget) < 0.002) {
        invalidate();
        return;
      }

      const t0 = performance.now();
      const step = (now: number) => {
        const raw = Math.min(1, (now - t0) / durationMs);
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
    },
    [camera, invalidate],
  );

  // Expose imperative camera methods (⟲ Left, ⟳ Right, continuous orbit, Reset)
  useImperativeHandle(
    stageRef,
    () => ({
      rotateStep: (deltaDeg: number) => {
        const controls = controlsRef.current;
        const target = controls ? controls.target.clone() : FULL_BODY_CAM_TARGET.clone();
        const offset = camera.position.clone().sub(target);
        const q = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          THREE.MathUtils.degToRad(deltaDeg),
        );
        offset.applyQuaternion(q);
        animateCameraTo(target.clone().add(offset), target, 310);
      },
      startContinuousOrbit: (dir: -1 | 1) => {
        cancelAnimationFrame(holdOrbitRafRef.current);
        cancelAnimationFrame(animRafRef.current);
        let prevTime = performance.now();
        const tick = (now: number) => {
          const dt = Math.min(0.05, Math.max(0.004, (now - prevTime) / 1000));
          prevTime = now;
          const controls = controlsRef.current;
          const target = controls ? controls.target : FULL_BODY_CAM_TARGET;
          const offset = camera.position.clone().sub(target);
          const angle = THREE.MathUtils.degToRad(dir * 95 * dt);
          offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
          camera.position.copy(target).add(offset);
          controls?.update();
          invalidate();
          holdOrbitRafRef.current = requestAnimationFrame(tick);
        };
        holdOrbitRafRef.current = requestAnimationFrame(tick);
      },
      stopContinuousOrbit: () => {
        cancelAnimationFrame(holdOrbitRafRef.current);
      },
      resetView: () => {
        const bundle = bundleRef.current;
        if (!bundle) return;
        const goal = computeJointCameraGoal(
          bundle,
          activeJointRef.current,
          size.width / Math.max(1, size.height) < 0.72,
        );
        animateCameraTo(goal.pos, goal.target, 320);
      },
    }),
    [animateCameraTo, camera, invalidate, size.width, size.height],
  );

  // Mount cloned 52-bone, 6-mesh Z-Anatomy asset cleanly
  useLayoutEffect(() => {
    const holder = groupRef.current;
    if (!holder) return;

    const bundle = prepareZAnatomy52Scene(gltf.scene);
    const matBank = createDualMaterialBank();

    holder.clear();
    holder.add(bundle.root);
    bundleRef.current = bundle;
    matBankRef.current = matBank;

    applyWholeBodyJointPose(bundle, activeJointRef.current, dofMap);
    applyMainMaterialState(bundle, matBank.main, layersRef.current);
    invalidate();

    return () => {
      cancelAnimationFrame(animRafRef.current);
      cancelAnimationFrame(holdOrbitRafRef.current);
      holder.remove(bundle.root);
      disposeObjectTree(bundle.root);
      matBank.dispose();
      bundleRef.current = null;
      matBankRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gltf.scene]);

  // Adaptive FOV on narrow mobile viewports so zoomed joints & Full Body stay centered without horizontal clipping
  useEffect(() => {
    const pCam = camera as THREE.PerspectiveCamera;
    if (!pCam.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    const nextFov = aspect < 0.72 ? 46 : 35;
    if (Math.abs(pCam.fov - nextFov) > 0.1) {
      pCam.fov = nextFov;
      pCam.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, size.width, size.height, invalidate]);

  // Pose updates whenever activeJointId or dofMap changes
  useEffect(() => {
    const bundle = bundleRef.current;
    if (!bundle) return;
    applyWholeBodyJointPose(bundle, activeJointId, dofMap);
    invalidate();
  }, [activeJointId, dofMap, invalidate]);

  // Smooth camera framing when activeJointId changes (or Reset pressed)
  useEffect(() => {
    const bundle = bundleRef.current;
    if (!bundle) return;
    const isInitialMount = prevJointRef.current === undefined;
    const jointChanged = prevJointRef.current !== activeJointId;
    const resetTriggered = prevResetRef.current !== resetSignal;
    prevJointRef.current = activeJointId;
    prevResetRef.current = resetSignal;

    if (!jointChanged && !resetTriggered && !isInitialMount) return;

    const goal = computeJointCameraGoal(
      bundle,
      activeJointId,
      size.width / Math.max(1, size.height) < 0.72,
    );
    if (isInitialMount && !activeJointId) {
      camera.position.copy(goal.pos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(goal.target);
        controlsRef.current.update();
      } else {
        camera.lookAt(goal.target);
      }
      invalidate();
      return;
    }
    animateCameraTo(goal.pos, goal.target, 350);
  }, [activeJointId, resetSignal, camera, animateCameraTo, invalidate]);

  // Material, Paper Theme, Goggle & Notan invalidation trigger
  useEffect(() => {
    invalidate();
  }, [layers, goggle, paperTheme, size.width, size.height, invalidate]);

  // Compute current focus point for Study Light
  const lightTarget = useMemo(() => {
    if (!activeJointId || !bundleRef.current) return FULL_BODY_CAM_TARGET;
    return getJointFocusWorldPoint(bundleRef.current, activeJointId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJointId, dofMap]);

  const lampPos3d = useMemo(
    () => computeLampPosition(lamp, lightTarget),
    [lamp, lightTarget],
  );

  useEffect(() => {
    if (keyLightRef.current) {
      keyLightRef.current.position.set(...lampPos3d);
      keyLightRef.current.target.position.copy(lightTarget);
      keyLightRef.current.target.updateMatrixWorld();
    }
    invalidate();
  }, [lampPos3d, lightTarget, invalidate]);

  const notanActive = layers.finish === 'notan';

  // Priority-1 On-Demand Dual-Pass WebGL Renderer (Main Full Scene + Circular Stencil Goggle Pass)
  useFrame(() => {
    const bundle = bundleRef.current;
    const bank = matBankRef.current;
    if (!bundle || !bank) return;

    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    const desiredDpr =
      typeof window !== 'undefined'
        ? Math.min(2, Math.max(1, window.devicePixelRatio || 1))
        : 1;
    const expectedBw = Math.round(w * desiredDpr);
    const expectedBh = Math.round(h * desiredDpr);
    if (
      Math.abs(gl.getPixelRatio() - desiredDpr) > 0.01 ||
      Math.abs(gl.domElement.width - expectedBw) > 2 ||
      Math.abs(gl.domElement.height - expectedBh) > 2
    ) {
      gl.setPixelRatio(desiredDpr);
      gl.setSize(w, h, false);
    }
    const mainCam = camera as THREE.PerspectiveCamera;
    if (mainCam.isPerspectiveCamera) {
      const targetAspect = w / h;
      const targetFov = targetAspect < 0.72 ? 46 : 35;
      if (
        Math.abs(mainCam.aspect - targetAspect) > 0.002 ||
        Math.abs(mainCam.fov - targetFov) > 0.1
      ) {
        mainCam.aspect = targetAspect;
        mainCam.fov = targetFov;
        mainCam.updateProjectionMatrix();
      }
    }
    const curLayers = layersRef.current;
    const curGoggle = goggleRef.current;
    const curTheme = paperThemeRef.current;
    const ctrl = controlsRef.current;
    const target = ctrl ? ctrl.target : FULL_BODY_CAM_TARGET;

    if (typeof window !== 'undefined') {
      window.__CODEX_WEBGL_DRAWS__ = (window.__CODEX_WEBGL_DRAWS__ ?? 0) + 1;
    }

    const prevAutoClear = gl.autoClear;
    gl.autoClear = false;

    // Pass 1: Full-Viewport 3D Scene
    applyMainMaterialState(bundle, bank.main, curLayers);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, w, h);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, true);
    gl.render(scene, camera);

    // Pass 2: Real-Time Circular GPU Stencil Aperture for Aether Goggles
    if (curGoggle.active) {
      const gx = curGoggle.nx * w;
      const gy = curGoggle.ny * h;
      const { rAperture } = computeGoggleRadii(w, h);
      const gyGL = h - gy;

      const sx = Math.max(0, Math.floor(gx - rAperture - 2));
      const sy = Math.max(0, Math.floor(gyGL - rAperture - 2));
      const sw = Math.min(w - sx, Math.ceil(gx + rAperture + 2 - sx));
      const sh = Math.min(h - sy, Math.ceil(gyGL + rAperture + 2 - sy));

      if (sw > 2 && sh > 2) {
        const ndcX = (gx / w) * 2 - 1;
        const ndcY = 1 - (gy / h) * 2;
        const ndcRx = (rAperture * 2) / w;
        const ndcRy = (rAperture * 2) / h;

        stencilResources.maskMesh.position.set(ndcX, ndcY, 0);
        stencilResources.maskMesh.scale.set(ndcRx, ndcRy, 1);
        stencilResources.bgMesh.position.set(ndcX, ndcY, 0);
        stencilResources.bgMesh.scale.set(ndcRx, ndcRy, 1);
        stencilResources.bgMat.color.set(PAPER_BACKDROP_HEX[curTheme]);

        gl.setScissorTest(true);
        gl.setScissor(sx, sy, sw, sh);

        // 1) Write stencil = 1 strictly inside circular aperture
        gl.render(stencilResources.maskScene, stencilResources.orthoCam);

        // 2) Paint clean paper-theme optical backing inside circular stencil + reset depth
        gl.render(stencilResources.bgScene, stencilResources.orthoCam);
        gl.clear(false, true, false);

        // 3) Configure magnified off-center camera pinned strictly to (gx, gy)
        const pCam = camera as THREE.PerspectiveCamera;
        const gCam = stencilResources.goggleCam;
        gCam.fov = pCam.fov || 35;
        gCam.aspect = w / h;
        gCam.near = pCam.near || 0.05;
        gCam.far = pCam.far || 40;
        gCam.position.copy(pCam.position);
        gCam.quaternion.copy(pCam.quaternion);
        gCam.updateMatrixWorld();

        const z = Math.max(1.0, Math.min(3.0, curGoggle.opticZoom));
        if (z > 1.005) {
          gCam.setViewOffset(w * z, h * z, gx * (z - 1), gy * (z - 1), w, h);
        } else {
          gCam.clearViewOffset();
          gCam.updateProjectionMatrix();
        }

        // 4) Render independent 2-Layer Goggle Peel / X-Ray scene inside circle
        const prevShadowAuto = gl.shadowMap.autoUpdate;
        gl.shadowMap.autoUpdate = false;
        applyGoggleMaterialState(bundle, bank.goggle, curLayers.finish, curGoggle);
        gl.render(scene, gCam);
        gl.shadowMap.autoUpdate = prevShadowAuto;

        // Restore Pass 1 materials cleanly
        applyMainMaterialState(bundle, bank.main, curLayers);
        gl.setScissorTest(false);
      }
    }

    gl.autoClear = prevAutoClear;

    // Project live 3D landmarks into SVG overlay when view or pose actually changes
    const projected = projectLive3DOverlayLandmarks(bundle, camera, w, h, target);
    const sig = `${w}x${h}|${projected.yawDeg}|${projected.pitchDeg}|${projected.crownY}|${projected.solesY}|${projected.pins[1]?.x},${projected.pins[1]?.y}|${projected.pins[6]?.x},${projected.pins[6]?.y}|${projected.pins[11]?.x},${projected.pins[11]?.y}`;
    if (sig !== lastOverlaySigRef.current) {
      lastOverlaySigRef.current = sig;
      onOverlayChange(projected);
    }

    if (typeof window !== 'undefined') {
      window.__CODEX_UNIFIED_STAGE__ = {
        loaded: true,
        boneCount: bundle.rig.boneList.length,
        meshNames: bundle.meshNames,
        activeJointId: activeJointRef.current,
        paperTheme: curTheme,
        finish: curLayers.finish,
        cameraMode,
        layers: curLayers,
        goggle: curGoggle,
        lamp: lampRef.current,
        lampPosition3d: [
          Number(lampPos3d[0].toFixed(2)),
          Number(lampPos3d[1].toFixed(2)),
          Number(lampPos3d[2].toFixed(2)),
        ],
        cameraPos: [
          Number(camera.position.x.toFixed(2)),
          Number(camera.position.y.toFixed(2)),
          Number(camera.position.z.toFixed(2)),
        ],
        cameraTarget: [
          Number(target.x.toFixed(2)),
          Number(target.y.toFixed(2)),
          Number(target.z.toFixed(2)),
        ],
        yawDeg: projected.yawDeg,
        pitchDeg: projected.pitchDeg,
      };
    }
  }, 1);

  return (
    <>
      <hemisphereLight
        args={['#FAF4E6', '#7A6854', notanActive ? 0.14 : 0.65]}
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

      <group ref={groupRef} name="codex-unified-52-group" />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!overlayDragging}
        enableRotate={cameraMode === 'free' && !overlayDragging}
        enablePan={cameraMode === 'free' && !overlayDragging}
        enableZoom={!overlayDragging}
        enableDamping={false}
        minDistance={0.32}
        maxDistance={5.8}
        minPolarAngle={0.14}
        maxPolarAngle={Math.PI - 0.14}
        onStart={() => {
          cancelAnimationFrame(animRafRef.current);
          cancelAnimationFrame(holdOrbitRafRef.current);
        }}
        onChange={() => {
          invalidate();
        }}
      />
    </>
  );
}

interface UnifiedVitruvian3DStageProps {
  paperTheme: PaperThemeId;
  layers: TwoLayerEcorcheState;
  cameraMode: CameraControlMode;
  activeJointId: WholeBodyJointId | null;
  onSelectJoint: (jointId: WholeBodyJointId | null) => void;
  dofMap: AllJointDofMap;
  goggle: AetherGoggle3DState;
  onGoggleChange: (next: AetherGoggle3DState) => void;
  lamp: StudyLightState;
  onLampChange: (next: StudyLightState) => void;
  technique: TechniqueKey | null;
  guides: VisualGuidesState;
  activeStep: number | null;
  resetSignal: number;
  stageRef: React.MutableRefObject<UnifiedStageHandle | null>;
}

export function UnifiedVitruvian3DStage({
  paperTheme,
  layers,
  cameraMode,
  activeJointId,
  onSelectJoint,
  dofMap,
  goggle,
  onGoggleChange,
  lamp,
  onLampChange,
  technique,
  guides,
  activeStep,
  resetSignal,
  stageRef,
}: UnifiedVitruvian3DStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [overlay, setOverlay] = useState<ProjectedStageOverlay | null>(null);
  const [goggleDragging, setGoggleDragging] = useState(false);
  const [lampDragging, setLampDragging] = useState(false);
  const [hoveredJoint, setHoveredJoint] = useState<WholeBodyJointId | null>(null);
  const [dims, setDims] = useState({ width: 800, height: 800 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        setDims({ width: Math.round(r.width), height: Math.round(r.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const overlayDragging = goggleDragging || lampDragging;
  const stageW = overlay?.width ?? dims.width;
  const stageH = overlay?.height ?? dims.height;

  const isFrontish =
    overlay !== null &&
    Math.abs(overlay.yawDeg) < 42 &&
    Math.abs(overlay.pitchDeg) < 30;
  const showVitruvian =
    guides.vitruvian && activeJointId === null && overlay !== null && isFrontish;
  const showEightHead =
    guides.eightHead &&
    activeJointId === null &&
    overlay !== null &&
    Math.abs(overlay.pitchDeg) < 30;

  const handleOverlayUpdate = useCallback((next: ProjectedStageOverlay) => {
    setOverlay(next);
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="unified-vitruvian-stage"
      className="relative h-full w-full select-none overflow-hidden"
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          stencil: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
        }}
        camera={{
          position: [FULL_BODY_CAM_POS.x, FULL_BODY_CAM_POS.y, FULL_BODY_CAM_POS.z],
          fov: 35,
          near: 0.05,
          far: 40,
        }}
        className="h-full w-full"
      >
        <Suspense fallback={null}>
          <UnifiedSceneCore
            activeJointId={activeJointId}
            dofMap={dofMap}
            layers={layers}
            paperTheme={paperTheme}
            cameraMode={cameraMode}
            overlayDragging={overlayDragging}
            goggle={goggle}
            lamp={lamp}
            resetSignal={resetSignal}
            stageRef={stageRef}
            onOverlayChange={handleOverlayUpdate}
          />
        </Suspense>
      </Canvas>

      {/* Synchronized Full-Viewport 3D-Projected SVG Overlay Layer */}
      <svg
        ref={svgRef}
        data-testid="vitruvian-svg-overlay"
        viewBox={`0 0 ${stageW} ${stageH}`}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      >
        {/* 1. Vitruvian Circle + Square Frame */}
        {showVitruvian && overlay && (
          <g data-testid="vitruvian-circle-square" pointerEvents="none">
            {(() => {
              const span = Math.max(80, overlay.solesY - overlay.crownY);
              const leftX = overlay.centerX - span * 0.5;
              return (
                <>
                  <rect
                    x={leftX}
                    y={overlay.crownY}
                    width={span}
                    height={span}
                    fill="none"
                    stroke="var(--cc-guide)"
                    strokeWidth={activeStep === 1 ? 1.8 : 1.05}
                    opacity={activeStep === 1 ? 0.9 : 0.45}
                  />
                  <circle
                    cx={overlay.centerX}
                    cy={overlay.umbilicusY}
                    r={overlay.vitruvianRadius}
                    fill="none"
                    stroke="var(--cc-guide)"
                    strokeWidth={activeStep === 1 ? 1.8 : 1.05}
                    opacity={activeStep === 1 ? 0.85 : 0.42}
                  />
                  <line
                    x1={overlay.centerX}
                    y1={overlay.crownY - 10}
                    x2={overlay.centerX}
                    y2={overlay.solesY + 10}
                    stroke="var(--cc-guide)"
                    strokeWidth={0.9}
                    strokeDasharray="4 4"
                    opacity={0.35}
                  />
                </>
              );
            })()}
          </g>
        )}

        {/* 2. 8-Head Horizontal Canon Lines (1..8) */}
        {showEightHead && overlay && (
          <g data-testid="eight-head-grid" pointerEvents="none">
            {Array.from({ length: 9 }, (_, i) => {
              const span = overlay.solesY - overlay.crownY;
              const y = overlay.crownY + (span * i) / 8;
              const halfW = Math.max(90, span * 0.36);
              const highlight =
                (activeStep === 2 && (i === 1 || i === 3 || i === 4 || i === 6)) ||
                (activeStep === 3 && (i === 2 || i === 3 || i === 4)) ||
                (activeStep === 4 && (i === 4 || i === 6 || i === 8));
              return (
                <g key={i}>
                  <line
                    x1={overlay.centerX - halfW}
                    y1={y}
                    x2={overlay.centerX + halfW}
                    y2={y}
                    stroke="var(--cc-guide)"
                    strokeWidth={highlight ? 1.45 : i === 0 || i === 4 || i === 8 ? 1.15 : 0.7}
                    strokeDasharray={i === 0 || i === 8 ? undefined : '4 4'}
                    opacity={highlight ? 0.88 : i === 4 ? 0.56 : 0.34}
                  />
                  {i > 0 && (
                    <text
                      x={overlay.centerX + halfW + 8}
                      y={y - 3}
                      fill="var(--cc-muted)"
                      fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                      fontSize="10"
                      fontWeight={highlight ? '700' : '500'}
                      opacity={0.75}
                    >
                      {i}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* 3. Live 3D Construction Method Overlay (Loomis | Bridgman | Vilppu) */}
        {technique && activeJointId === null && overlay && (
          <MasterGuidelinesOverlay
            projected={overlay.landmarks}
            technique={technique}
            paperTheme={paperTheme}
          />
        )}

        {/* 4. Interactive 3D-Projected Joint Pins */}
        {guides.joints && overlay && (
          <g data-testid="vitruvian-joint-markers">
            {overlay.pins.map((pin) => {
              const isSelected = activeJointId === pin.boneId;
              const isHovered = hoveredJoint === pin.boneId;
              // Fade unselected pins when zoomed closely into another joint
              if (activeJointId !== null && !isSelected) return null;
              return (
                <g
                  key={pin.id}
                  data-testid={`stage-pin-${pin.boneId}`}
                  transform={`translate(${pin.x}, ${pin.y})`}
                  style={{ pointerEvents: 'all', cursor: 'pointer' }}
                  onPointerEnter={() => setHoveredJoint(pin.boneId)}
                  onPointerLeave={() => setHoveredJoint(null)}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    studioFoley.playBrassClick();
                    onSelectJoint(isSelected ? null : pin.boneId);
                  }}
                >
                  <circle cx={0} cy={0} r={14} fill="transparent" />
                  {(isSelected || isHovered) && (
                    <circle
                      cx={0}
                      cy={0}
                      r={10}
                      fill="none"
                      stroke="var(--cc-accent)"
                      strokeWidth={1.4}
                      opacity={0.7}
                    />
                  )}
                  <circle
                    cx={0}
                    cy={0}
                    r={isSelected ? 5.2 : 4}
                    fill={isSelected ? 'var(--cc-accent)' : 'var(--cc-surface-strong)'}
                    stroke={isSelected ? '#FAF4E6' : 'var(--cc-accent)'}
                    strokeWidth={1.6}
                  />
                  {isHovered && !isSelected && (
                    <g transform="translate(10, -10)" pointerEvents="none">
                      <rect
                        x={0}
                        y={-12}
                        width={pin.label.length * 6.5 + 14}
                        height={20}
                        rx={6}
                        fill="var(--cc-surface-strong)"
                        stroke="var(--cc-border)"
                        strokeWidth={1}
                      />
                      <text
                        x={7}
                        y={1}
                        fill="var(--cc-ink)"
                        fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {pin.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* 5. Physical Brass-Astrolabe Aether Goggles */}
        <AetherGogglesOverlay
          goggle={goggle}
          stageWidth={stageW}
          stageHeight={stageH}
          svgRef={svgRef}
          onChange={onGoggleChange}
          onDragActiveChange={setGoggleDragging}
        />
      </svg>

      {/* Draggable Study Light Brass Sun Puck */}
      <BrassLamp
        lamp={lamp}
        onChange={onLampChange}
        stageRectRef={containerRef}
        onDragActiveChange={setLampDragging}
      />

      {/* Focused Joint Header Chip + Full Body Exit Pill on Stage (Desktop; Portrait uses bottom sheet) */}
      {activeJointId !== null && (
        <div
          data-testid="stage-active-joint-banner"
          className="pointer-events-auto hidden lg:flex absolute left-1/2 top-3 z-20 -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--cc-border)] bg-[var(--cc-surface-strong)] px-3 py-1 text-xs shadow-lg backdrop-blur-md"
        >
          <span className="h-2 w-2 rounded-full bg-[var(--cc-accent)]" />
          <span className="font-serif text-sm font-semibold text-[var(--cc-ink)]">
            {WHOLE_BODY_JOINT_ATLAS[activeJointId].label}
          </span>
          <button
            type="button"
            data-testid="stage-full-body-btn"
            onClick={() => {
              studioFoley.playBrassClick();
              onSelectJoint(null);
            }}
            className="ml-1 rounded-full bg-[var(--cc-active-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--cc-active-ink)] transition hover:opacity-90"
          >
            Full Body [Esc]
          </button>
        </div>
      )}
    </div>
  );
}
