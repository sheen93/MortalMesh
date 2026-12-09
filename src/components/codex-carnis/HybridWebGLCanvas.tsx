'use client';

import React, { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  createZAnatomyMaterialSet,
  type ZAnatomyMaterialSet,
} from '@/lib/codex-carnis/parchmentChiaroscuro';
import {
  buildZAnatomyTelemetry,
  prepareZAnatomyScene,
  projectZAnatomyBoneLandmarks,
  type ZAnatomyAssetBundle,
} from '@/lib/codex-carnis/zAnatomyLoader';
import { applyZAnatomyPose } from '@/lib/codex-carnis/zAnatomyRig';
import {
  HYBRID_ORTHO_FRUSTUM,
  VIEW_YAW_RAD,
  type ProjectedRigLandmarks,
  type RigCalibrationTelemetry,
} from '@/lib/codex-carnis/threeRigCalibration';
import type { BaseAnatomyLayer, DetailLevel, SkeletonViewAngle } from '@/types/codexCarnis';

export interface HybridLayerSnapshots {
  skeletonUrl: string;
  muscleUrl: string;
  skinUrl: string;
  triLayerUrl: string;
  ghostSkeletonUrl: string | null;
  ghostMuscleUrl: string | null;
  ghostSkinUrl: string | null;
  ghostTriLayerUrl: string | null;
}

declare global {
  interface Window {
    __CODEX_CALIBRATION__?: RigCalibrationTelemetry;
    __CODEX_SNAPSHOTS__?: Pick<
      HybridLayerSnapshots,
      'skeletonUrl' | 'muscleUrl' | 'skinUrl' | 'triLayerUrl'
    >;
  }
}

useGLTF.setDecoderPath('/draco/');
useGLTF.preload('/models/z-anatomy-unified.glb', '/draco/');

interface HybridSceneContentProps {
  angle: SkeletonViewAngle;
  baseLayer: BaseAnatomyLayer;
  detailLevel: DetailLevel;
  vitruvianPoseActive: boolean;
  recoveryTick: number;
  onCalibratedUpdate: (
    projected: ProjectedRigLandmarks,
    snapshots: HybridLayerSnapshots | null,
  ) => void;
}

function getShortestYawTarget(fromYaw: number, targetYaw: number): number {
  let delta = ((targetYaw - fromYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return fromYaw + delta;
}

function HybridSceneContent({
  angle,
  baseLayer,
  detailLevel,
  vitruvianPoseActive,
  recoveryTick,
  onCalibratedUpdate,
}: HybridSceneContentProps) {
  const { gl, scene, camera, size, invalidate } = useThree();

  const zAnatGltf = useGLTF('/models/z-anatomy-unified.glb', '/draco/');

  const yawGroupRef = useRef<THREE.Group>(null);
  const stateRef = useRef<{
    bundle: ZAnatomyAssetBundle;
    materials: ZAnatomyMaterialSet;
  } | null>(null);

  const currentYawRef = useRef<number>(VIEW_YAW_RAD[angle]);
  const currentVitruvianRef = useRef<number>(vitruvianPoseActive ? 1 : 0);
  const currentAngleRef = useRef<SkeletonViewAngle>(angle);
  const currentBaseLayerRef = useRef<BaseAnatomyLayer>(baseLayer);
  const currentDetailRef = useRef<DetailLevel>(detailLevel);
  const mountedDetailRef = useRef<DetailLevel>(detailLevel);

  const syncOrthoFrustum = () => {
    const ortho = camera as THREE.OrthographicCamera;
    ortho.left = HYBRID_ORTHO_FRUSTUM.left;
    ortho.right = HYBRID_ORTHO_FRUSTUM.right;
    ortho.top = HYBRID_ORTHO_FRUSTUM.top;
    ortho.bottom = HYBRID_ORTHO_FRUSTUM.bottom;
    ortho.near = HYBRID_ORTHO_FRUSTUM.near;
    ortho.far = HYBRID_ORTHO_FRUSTUM.far;
    ortho.zoom = 1;
    ortho.position.set(0, 0, 5);
    ortho.lookAt(0, 0, 0);
    ortho.updateProjectionMatrix();
    ortho.updateMatrixWorld(true);
  };

  useLayoutEffect(() => {
    syncOrthoFrustum();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, size.width, size.height, invalidate]);

  const setLayerPassState = (mode: BaseAnatomyLayer) => {
    const st = stateRef.current;
    if (!st) return;
    const { bundle, materials } = st;
    const { skeletonMeshes, muscleMeshes, skinMeshes } = bundle;

    const allMuscleGroups: Array<{
      meshes: THREE.Mesh[];
      solidMat: THREE.MeshStandardMaterial;
      triMat: THREE.MeshStandardMaterial;
    }> = [
      {
        meshes: muscleMeshes.flexor,
        solidMat: materials.solid.muscleFlexor,
        triMat: materials.triLayer.muscleFlexor,
      },
      {
        meshes: muscleMeshes.extensor,
        solidMat: materials.solid.muscleExtensor,
        triMat: materials.triLayer.muscleExtensor,
      },
      {
        meshes: muscleMeshes.stabilizer,
        solidMat: materials.solid.muscleStabilizer,
        triMat: materials.triLayer.muscleStabilizer,
      },
      {
        meshes: muscleMeshes.spiral,
        solidMat: materials.solid.muscleSpiral,
        triMat: materials.triLayer.muscleSpiral,
      },
      {
        meshes: muscleMeshes.tendon,
        solidMat: materials.solid.muscleTendon,
        triMat: materials.triLayer.muscleTendon,
      },
    ];

    if (mode === 'skin') {
      if (skinMeshes.length > 0) {
        skeletonMeshes.forEach((m) => {
          m.visible = false;
        });
        allMuscleGroups.forEach((g) => {
          g.meshes.forEach((m) => {
            m.visible = false;
          });
        });
        skinMeshes.forEach((m) => {
          m.visible = true;
          m.material = materials.solid.skin;
          m.renderOrder = 3;
        });
      } else {
        // 6-mesh Écorché asset fallback (no skin mesh staged): render muscles over solid skeleton
        skeletonMeshes.forEach((m) => {
          m.visible = true;
          m.material = materials.solid.skeleton;
          m.renderOrder = 1;
        });
        allMuscleGroups.forEach((g) => {
          g.meshes.forEach((m) => {
            m.visible = true;
            m.material = g.solidMat;
            m.renderOrder = 2;
          });
        });
      }
    } else if (mode === 'muscle') {
      // Render solid bones beneath solid 3D muscles so subcutaneous cranium, ribs, clavicles, hands, and feet appear naturally
      skeletonMeshes.forEach((m) => {
        m.visible = true;
        m.material = materials.solid.skeleton;
        m.renderOrder = 1;
      });
      allMuscleGroups.forEach((g) => {
        g.meshes.forEach((m) => {
          m.visible = true;
          m.material = g.solidMat;
          m.renderOrder = 2;
        });
      });
      skinMeshes.forEach((m) => {
        m.visible = false;
      });
    } else if (mode === 'all3') {
      // Simultaneous 3-Layer Concentric Depth Order:
      // renderOrder=1 Solid Ivory Bone -> renderOrder=2 Translucent Chiaroscuro Muscle (0.56) -> renderOrder=3 Vellum Skin (0.18 + 0.88 Fresnel rim)
      skeletonMeshes.forEach((m) => {
        m.visible = true;
        m.material = materials.triLayer.skeleton;
        m.renderOrder = 1;
      });
      allMuscleGroups.forEach((g) => {
        g.meshes.forEach((m) => {
          m.visible = true;
          m.material = g.triMat;
          m.renderOrder = 2;
        });
      });
      skinMeshes.forEach((m) => {
        m.visible = true;
        m.material = materials.triLayer.skin;
        m.renderOrder = 3;
      });
    } else {
      // Layer 1: Standalone Archival Ivory Skeleton
      skeletonMeshes.forEach((m) => {
        m.visible = true;
        m.material = materials.solid.skeleton;
        m.renderOrder = 1;
      });
      allMuscleGroups.forEach((g) => {
        g.meshes.forEach((m) => {
          m.visible = false;
        });
      });
      skinMeshes.forEach((m) => {
        m.visible = false;
      });
    }
  };

  const captureFourPasses = () => {
    setLayerPassState('skeleton');
    gl.render(scene, camera);
    const skeletonUrl = gl.domElement.toDataURL('image/png');

    setLayerPassState('muscle');
    gl.render(scene, camera);
    const muscleUrl = gl.domElement.toDataURL('image/png');

    setLayerPassState('skin');
    gl.render(scene, camera);
    const skinUrl = gl.domElement.toDataURL('image/png');

    setLayerPassState('all3');
    gl.render(scene, camera);
    const triLayerUrl = gl.domElement.toDataURL('image/png');

    return { skeletonUrl, muscleUrl, skinUrl, triLayerUrl };
  };

  const emitProjectionAndSnapshots = (captureSnapshots: boolean) => {
    const st = stateRef.current;
    const yawGroup = yawGroupRef.current;
    if (!st || !yawGroup) return;

    syncOrthoFrustum();
    yawGroup.rotation.y = currentYawRef.current;

    let snapshots: HybridLayerSnapshots | null = null;
    if (captureSnapshots) {
      let ghostSkeletonUrl: string | null = null;
      let ghostMuscleUrl: string | null = null;
      let ghostSkinUrl: string | null = null;
      let ghostTriLayerUrl: string | null = null;

      if (currentVitruvianRef.current > 0.5) {
        // Synchronously capture matching Neutral Standing Ghost at the active Front/Side/Back angle
        applyZAnatomyPose(st.bundle.rig, yawGroup, 0);
        const ghostPasses = captureFourPasses();
        ghostSkeletonUrl = ghostPasses.skeletonUrl;
        ghostMuscleUrl = ghostPasses.muscleUrl;
        ghostSkinUrl = ghostPasses.skinUrl;
        ghostTriLayerUrl = ghostPasses.triLayerUrl;
      }

      // Pose at the active state (Neutral or Vitruvian) and capture live Aether Goggle passes
      applyZAnatomyPose(st.bundle.rig, yawGroup, currentVitruvianRef.current);
      const activePasses = captureFourPasses();

      snapshots = {
        skeletonUrl: activePasses.skeletonUrl,
        muscleUrl: activePasses.muscleUrl,
        skinUrl: activePasses.skinUrl,
        triLayerUrl: activePasses.triLayerUrl,
        ghostSkeletonUrl,
        ghostMuscleUrl,
        ghostSkinUrl,
        ghostTriLayerUrl,
      };
      window.__CODEX_SNAPSHOTS__ = {
        skeletonUrl: activePasses.skeletonUrl,
        muscleUrl: activePasses.muscleUrl,
        skinUrl: activePasses.skinUrl,
        triLayerUrl: activePasses.triLayerUrl,
      };
    } else {
      applyZAnatomyPose(st.bundle.rig, yawGroup, currentVitruvianRef.current);
    }

    const projected = projectZAnatomyBoneLandmarks(
      st.bundle,
      yawGroup,
      camera,
      currentAngleRef.current,
      currentVitruvianRef.current,
    );

    window.__CODEX_CALIBRATION__ = buildZAnatomyTelemetry(st.bundle, projected);

    setLayerPassState(currentBaseLayerRef.current);
    gl.render(scene, camera);
    onCalibratedUpdate(projected, snapshots);
  };

  // Initial rigged Z-Anatomy mounting via SkeletonUtils.clone & single-transform normalization
  useLayoutEffect(() => {
    const yawGroup = yawGroupRef.current;
    if (!yawGroup) return;

    const bundle = prepareZAnatomyScene(zAnatGltf.scene);
    const materials = createZAnatomyMaterialSet(currentDetailRef.current === 'detailed');

    yawGroup.clear();
    yawGroup.add(bundle.root);
    stateRef.current = { bundle, materials };
    currentAngleRef.current = angle;
    currentYawRef.current = VIEW_YAW_RAD[angle];
    currentVitruvianRef.current = vitruvianPoseActive ? 1 : 0;
    currentBaseLayerRef.current = baseLayer;
    mountedDetailRef.current = detailLevel;

    emitProjectionAndSnapshots(true);

    return () => {
      yawGroup.remove(bundle.root);
      materials.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zAnatGltf.scene]);

  // Recover cleanly from Chrome background suspension, visualViewport resize, or WebGL context loss
  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      if (size.width > 0 && size.height > 0) {
        gl.setSize(size.width, size.height, false);
      }
      emitProjectionAndSnapshots(true);
      invalidate();
      requestAnimationFrame(() => invalidate());
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, size.width, size.height, invalidate]);

  useEffect(() => {
    if (recoveryTick === 0 || !stateRef.current) return;
    if (size.width > 0 && size.height > 0) {
      gl.setSize(size.width, size.height, false);
    }
    emitProjectionAndSnapshots(false);
    invalidate();
    const raf = requestAnimationFrame(() => invalidate());
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recoveryTick]);

  // Instant base layer toggle
  useEffect(() => {
    currentBaseLayerRef.current = baseLayer;
    setLayerPassState(baseLayer);
    invalidate();
  }, [baseLayer, invalidate]);

  // Live Simple <-> Detail cavity/ink modulation + refresh Aether Goggles snapshots
  useEffect(() => {
    currentDetailRef.current = detailLevel;
    const st = stateRef.current;
    if (!st) return;
    if (mountedDetailRef.current === detailLevel) return;
    mountedDetailRef.current = detailLevel;
    st.materials.setDetailLevel(detailLevel === 'detailed');
    emitProjectionAndSnapshots(true);
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailLevel]);

  // Smooth demand-driven Front/Side/Back yaw & Neutral <-> Vitruvian 22-bone armature morph
  useEffect(() => {
    currentAngleRef.current = angle;
    const st = stateRef.current;
    const yawGroup = yawGroupRef.current;
    if (!st || !yawGroup) return;

    const startYaw = currentYawRef.current;
    const targetYaw = getShortestYawTarget(startYaw, VIEW_YAW_RAD[angle]);
    const startVit = currentVitruvianRef.current;
    const targetVit = vitruvianPoseActive ? 1 : 0;

    if (Math.abs(targetYaw - startYaw) < 1e-4 && Math.abs(targetVit - startVit) < 1e-4) {
      return;
    }

    const duration = 360;
    const t0 = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const raw = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - raw, 3);

      currentYawRef.current = startYaw + (targetYaw - startYaw) * ease;
      currentVitruvianRef.current = startVit + (targetVit - startVit) * ease;

      applyZAnatomyPose(st.bundle.rig, yawGroup, currentVitruvianRef.current);
      yawGroup.rotation.y = currentYawRef.current;
      yawGroup.updateMatrixWorld(true);

      if (raw < 1) {
        const projected = projectZAnatomyBoneLandmarks(
          st.bundle,
          yawGroup,
          camera,
          angle,
          currentVitruvianRef.current,
        );
        onCalibratedUpdate(projected, null);
        invalidate();
        rafId = requestAnimationFrame(step);
      } else {
        currentYawRef.current = VIEW_YAW_RAD[angle];
        currentVitruvianRef.current = targetVit;
        emitProjectionAndSnapshots(true);
        invalidate();
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [angle, vitruvianPoseActive]);

  return (
    <>
      {/* 3-Point Renaissance Chiaroscuro Studio Lighting + Warm Parchment Ground Bounce */}
      <hemisphereLight args={['#FAF4E6', '#8A7358', 0.55]} />
      <directionalLight position={[2.8, 3.6, 3.4]} intensity={2.1} color="#FFF6E5" />
      <directionalLight position={[-3.0, 1.2, 1.8]} intensity={0.65} color="#BFD0E2" />
      <directionalLight position={[0.5, 2.2, -3.5]} intensity={0.95} color="#FFE8C2" />

      <group ref={yawGroupRef} name="codex-yaw-root" />
    </>
  );
}

interface HybridWebGLCanvasProps {
  angle: SkeletonViewAngle;
  baseLayer: BaseAnatomyLayer;
  detailLevel: DetailLevel;
  vitruvianPoseActive: boolean;
  recoveryTick: number;
  onCalibratedUpdate: (
    projected: ProjectedRigLandmarks,
    snapshots: HybridLayerSnapshots | null,
  ) => void;
}

export function HybridWebGLCanvas({
  angle,
  baseLayer,
  detailLevel,
  vitruvianPoseActive,
  recoveryTick,
  onCalibratedUpdate,
}: HybridWebGLCanvasProps) {
  return (
    <Canvas
      data-testid="hybrid-webgl-canvas"
      frameloop="demand"
      orthographic
      dpr={[1.5, 2.5]}
      camera={{
        manual: true,
        left: HYBRID_ORTHO_FRUSTUM.left,
        right: HYBRID_ORTHO_FRUSTUM.right,
        top: HYBRID_ORTHO_FRUSTUM.top,
        bottom: HYBRID_ORTHO_FRUSTUM.bottom,
        near: HYBRID_ORTHO_FRUSTUM.near,
        far: HYBRID_ORTHO_FRUSTUM.far,
        zoom: 1,
        position: [0, 0, 5],
      }}
      gl={{
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
        powerPreference: 'high-performance',
      }}
      style={{
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        background: 'transparent',
      }}
    >
      <Suspense fallback={null}>
        <HybridSceneContent
          angle={angle}
          baseLayer={baseLayer}
          detailLevel={detailLevel}
          vitruvianPoseActive={vitruvianPoseActive}
          recoveryTick={recoveryTick}
          onCalibratedUpdate={onCalibratedUpdate}
        />
      </Suspense>
    </Canvas>
  );
}
