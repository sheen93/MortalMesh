'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { RigAdapter } from '@/rig/rigAdapter';
import type { FigureProportions, StudioThemeId } from '@/types/anatomy';
import type { AtelierPaperThemeId } from '@/types/atelier';
import type { CodexVisualConfig } from '@/types/codex';
import {
  effectiveShowLandmarks,
  shouldShowConstructiveRig,
  type StudioDrawingConfig,
} from '@/types/drawing';
import {
  computeConstructiveFigureData,
  type ApricotFatPadData,
  type BonyLandmarkPoint,
  type ConstructiveFigureData,
  type CrossContourRingData,
  type JointBallData,
  type LimbCylinderData,
  type PairedBoneStrutData,
  type TaperedPrismData,
} from '@/utils/constructiveGeometry';

export interface ConstructiveOverlayHandle {
  sync: () => void;
}

interface ConstructiveOverlayProps {
  mannequinId: string;
  rigAdapter: RigAdapter;
  baseHeadHeight: number;
  proportions: FigureProportions;
  groundY?: number;
  visible: boolean;
  drawing: StudioDrawingConfig;
  studioTheme: StudioThemeId;
  atelierPaperActive?: boolean;
  atelierPaperTheme?: AtelierPaperThemeId;
  codexVisual?: CodexVisualConfig;
  cameraRestSeq?: number;
}

export const NOOP_RAYCAST = () => {};

const PRISM_TRI_INDICES: ReadonlyArray<number> = [
  1, 0, 4, 1, 4, 5, // front (+Z)
  0, 3, 7, 0, 7, 4, // left (+X)
  3, 2, 6, 3, 6, 7, // back (-Z)
  2, 1, 5, 2, 5, 6, // right (-X)
  5, 4, 7, 5, 7, 6, // top (+Y)
  0, 1, 2, 0, 2, 3, // bottom (-Y)
];

function createFacetedPrismGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(PRISM_TRI_INDICES.length * 3);
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return geom;
}

function updateFacetedPrismGeometry(
  geom: THREE.BufferGeometry,
  prism: TaperedPrismData
): void {
  const attr = geom.getAttribute('position') as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  const corners = prism.corners;
  for (let i = 0; i < PRISM_TRI_INDICES.length; i += 1) {
    const c = corners[PRISM_TRI_INDICES[i]];
    const o = i * 3;
    arr[o] = c.x;
    arr[o + 1] = c.y;
    arr[o + 2] = c.z;
  }
  attr.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}

const LIMB_SEGMENTS = 12;

function createTaperedLimbGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  // 12 quads around side = 24 triangles + bottom cap (12) + top cap (12) = 48 tris = 144 verts
  const pos = new Float32Array(LIMB_SEGMENTS * 4 * 3 * 3);
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return geom;
}

function updateTaperedLimbGeometry(
  geom: THREE.BufferGeometry,
  rBottom: number,
  rTop: number,
  height: number
): void {
  const attr = geom.getAttribute('position') as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  const hy = height * 0.5;
  let ptr = 0;

  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    arr[ptr++] = ax;
    arr[ptr++] = ay;
    arr[ptr++] = az;
    arr[ptr++] = bx;
    arr[ptr++] = by;
    arr[ptr++] = bz;
    arr[ptr++] = cx;
    arr[ptr++] = cy;
    arr[ptr++] = cz;
  };

  for (let i = 0; i < LIMB_SEGMENTS; i += 1) {
    const a0 = (i / LIMB_SEGMENTS) * Math.PI * 2;
    const a1 = ((i + 1) / LIMB_SEGMENTS) * Math.PI * 2;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);

    const bx0 = c0 * rBottom;
    const bz0 = s0 * rBottom;
    const bx1 = c1 * rBottom;
    const bz1 = s1 * rBottom;

    const tx0 = c0 * rTop;
    const tz0 = s0 * rTop;
    const tx1 = c1 * rTop;
    const tz1 = s1 * rTop;

    // Outward side quad (note CCW when viewed from outside)
    pushTri(bx1, -hy, bz1, bx0, -hy, bz0, tx0, hy, tz0);
    pushTri(bx1, -hy, bz1, tx0, hy, tz0, tx1, hy, tz1);

    // Top cap (+Y)
    pushTri(0, hy, 0, tx1, hy, tz1, tx0, hy, tz0);
    // Bottom cap (-Y)
    pushTri(0, -hy, 0, bx0, -hy, bz0, bx1, -hy, bz1);
  }

  attr.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}

function appendRingSegments(
  target: number[],
  ring: CrossContourRingData
): void {
  const pts = ring.points;
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    target.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
}

function appendSegment(target: number[], a: THREE.Vector3, b: THREE.Vector3): void {
  target.push(a.x, a.y, a.z, b.x, b.y, b.z);
}

function appendPrismWireframe(target: number[], prism: TaperedPrismData): void {
  for (const [i0, i1] of prism.edges) {
    appendSegment(target, prism.corners[i0], prism.corners[i1]);
  }
  appendSegment(target, prism.frontCenterLine[0], prism.frontCenterLine[1]);
}

function syncDynamicLineSegments(
  geom: THREE.BufferGeometry,
  coords: readonly number[]
): void {
  const attr = geom.getAttribute('position') as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  const count = Math.min(coords.length, arr.length);
  for (let i = 0; i < count; i += 1) {
    arr[i] = coords[i];
  }
  for (let i = count; i < arr.length; i += 1) {
    arr[i] = 0;
  }
  attr.needsUpdate = true;
  geom.setDrawRange(0, Math.floor(count / 3));
  geom.computeBoundingSphere();
}

function syncDynamicColoredLineSegments(
  geom: THREE.BufferGeometry,
  coords: readonly number[],
  colors: readonly number[]
): void {
  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const colAttr = geom.getAttribute('color') as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const colArr = colAttr.array as Float32Array;
  const count = Math.min(coords.length, colors.length, posArr.length);
  for (let i = 0; i < count; i += 1) {
    posArr[i] = coords[i];
    colArr[i] = colors[i];
  }
  for (let i = count; i < posArr.length; i += 1) {
    posArr[i] = 0;
    colArr[i] = 0;
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  geom.setDrawRange(0, Math.floor(count / 3));
  geom.computeBoundingSphere();
}

const TEMP_CAM_FWD = new THREE.Vector3();
const TEMP_RING_VEC = new THREE.Vector3();
const TEMP_STRUT_DIR = new THREE.Vector3();
const TEMP_STRUT_MID = new THREE.Vector3();
const UP_VEC = new THREE.Vector3(0, 1, 0);
const DEPTH_COLOR_NEAR = new THREE.Color('#E11D48');
const DEPTH_COLOR_MID = new THREE.Color('#F59E0B');
const DEPTH_COLOR_FAR = new THREE.Color('#2563EB');
const DEPTH_COLOR_WORK = new THREE.Color();
const CONTOUR_DEFAULT_DARK = new THREE.Color('#38BDF8');
const CONTOUR_DEFAULT_LIGHT = new THREE.Color('#1D4ED8');
const ATELIER_CONTOUR_LIGHT = new THREE.Color('#245E9E');
const ATELIER_CONTOUR_SLATE = new THREE.Color('#5CA5EB');
const SPINE_OCHRE = new THREE.Color('#D97706');
const SPINE_COBALT = new THREE.Color('#2563EB');
const SPINE_EMERALD = new THREE.Color('#10B981');

export const ConstructiveOverlay = forwardRef<
  ConstructiveOverlayHandle,
  ConstructiveOverlayProps
>(function ConstructiveOverlay(
  {
    mannequinId,
    rigAdapter,
    baseHeadHeight,
    proportions,
    groundY = 0,
    visible,
    drawing,
    studioTheme,
    atelierPaperActive = false,
    atelierPaperTheme = 'warm-vellum',
    codexVisual,
    cameraRestSeq = 0,
  },
  ref
) {
  const { camera, invalidate } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const headSphereRef = useRef<THREE.Mesh>(null);
  const sidePlaneLRef = useRef<THREE.Mesh>(null);
  const sidePlaneRRef = useRef<THREE.Mesh>(null);
  const ribMeshRef = useRef<THREE.Mesh>(null);
  const pelvisMeshRef = useRef<THREE.Mesh>(null);
  const jawMeshRef = useRef<THREE.Mesh>(null);
  const limbMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ballMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const extremityMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const landmarkMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const redBoneMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const blueBoneMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const fatPadMeshRefs = useRef<Array<THREE.Mesh | null>>([]);

  const hasCodexOverlays = Boolean(
    codexVisual?.enabled &&
      (codexVisual.show28Pins ||
        codexVisual.showThreeColorSpine ||
        codexVisual.showRedBlueBonePairs ||
        codexVisual.showDepthRings ||
        codexVisual.showRubberBandGuides ||
        codexVisual.showFatPads)
  );
  const showStructWire = visible && shouldShowConstructiveRig(drawing);
  const showRig = visible && (shouldShowConstructiveRig(drawing) || hasCodexOverlays);
  const showSolidVolumes = visible && drawing.constructiveMode !== 'off';
  const showLandmarks =
    effectiveShowLandmarks(drawing) ||
    Boolean(codexVisual?.enabled && codexVisual.show28Pins);
  const showCrossContours =
    drawing.showCrossContours ||
    Boolean(codexVisual?.enabled && codexVisual.showDepthRings);

  const propsRef = useRef({
    mannequinId,
    rigAdapter,
    baseHeadHeight,
    proportions,
    groundY,
    showRig,
    showStructWire,
    showSolidVolumes,
    showCrossContours,
    showLineOfAction: drawing.showLineOfAction,
    showPlumbLine: drawing.showPlumbLine,
    showLandmarks,
    studioTheme,
    atelierPaperActive,
    atelierPaperTheme,
    codexEnabled: Boolean(codexVisual?.enabled),
    show28Pins: Boolean(codexVisual?.enabled && codexVisual.show28Pins),
    activePinSubset: codexVisual?.enabled ? codexVisual.activePinSubset : null,
    showThreeColorSpine: Boolean(
      codexVisual?.enabled && codexVisual.showThreeColorSpine
    ),
    showRedBlueBonePairs: Boolean(
      codexVisual?.enabled && codexVisual.showRedBlueBonePairs
    ),
    showDepthRings: Boolean(codexVisual?.enabled && codexVisual.showDepthRings),
    showRubberBandGuides: Boolean(
      codexVisual?.enabled && codexVisual.showRubberBandGuides
    ),
    activeRubberBandChapter: codexVisual?.enabled
      ? codexVisual.activeRubberBandChapter
      : null,
    showFatPads: Boolean(codexVisual?.enabled && codexVisual.showFatPads),
  });
  propsRef.current = {
    mannequinId,
    rigAdapter,
    baseHeadHeight,
    proportions,
    groundY,
    showRig,
    showStructWire,
    showSolidVolumes,
    showCrossContours,
    showLineOfAction: drawing.showLineOfAction,
    showPlumbLine: drawing.showPlumbLine,
    showLandmarks,
    studioTheme,
    atelierPaperActive,
    atelierPaperTheme,
    codexEnabled: Boolean(codexVisual?.enabled),
    show28Pins: Boolean(codexVisual?.enabled && codexVisual.show28Pins),
    activePinSubset: codexVisual?.enabled ? codexVisual.activePinSubset : null,
    showThreeColorSpine: Boolean(
      codexVisual?.enabled && codexVisual.showThreeColorSpine
    ),
    showRedBlueBonePairs: Boolean(
      codexVisual?.enabled && codexVisual.showRedBlueBonePairs
    ),
    showDepthRings: Boolean(codexVisual?.enabled && codexVisual.showDepthRings),
    showRubberBandGuides: Boolean(
      codexVisual?.enabled && codexVisual.showRubberBandGuides
    ),
    activeRubberBandChapter: codexVisual?.enabled
      ? codexVisual.activeRubberBandChapter
      : null,
    showFatPads: Boolean(codexVisual?.enabled && codexVisual.showFatPads),
  };

  const resources = useMemo(() => {
    const unitSphereGeom = new THREE.SphereGeometry(1, 20, 14);
    const pivotSphereGeom = new THREE.SphereGeometry(1, 14, 10);
    const unitCylinderGeom = new THREE.CylinderGeometry(1, 1, 1, 10);
    const sidePlaneGeom = new THREE.CylinderGeometry(1, 1, 0.012, 20);
    sidePlaneGeom.rotateZ(Math.PI / 2);

    const landmarkGeom = new THREE.OctahedronGeometry(0.016, 0);

    const ribGeom = createFacetedPrismGeometry();
    const pelvisGeom = createFacetedPrismGeometry();
    const jawGeom = createFacetedPrismGeometry();
    const extremityGeoms = Array.from({ length: 4 }, () =>
      createFacetedPrismGeometry()
    );
    const limbGeoms = Array.from({ length: 8 }, () =>
      createTaperedLimbGeometry()
    );

    // Pre-allocated dynamic line buffers (generous upper capacity, resized via drawRange)
    const maxStructFloats = 4096 * 3;
    const structLineGeom = new THREE.BufferGeometry();
    structLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(maxStructFloats), 3)
    );
    structLineGeom.setDrawRange(0, 0);

    const contourLineGeom = new THREE.BufferGeometry();
    contourLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(maxStructFloats), 3)
    );
    contourLineGeom.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(maxStructFloats), 3)
    );
    contourLineGeom.setDrawRange(0, 0);

    const spineFloats = 256 * 3;
    const spineLineGeom = new THREE.BufferGeometry();
    spineLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(spineFloats), 3)
    );
    spineLineGeom.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(spineFloats), 3)
    );
    spineLineGeom.setDrawRange(0, 0);

    const rubberBandLineGeom = new THREE.BufferGeometry();
    rubberBandLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(256 * 3), 3)
    );
    rubberBandLineGeom.setDrawRange(0, 0);

    const loaLineGeom = new THREE.BufferGeometry();
    loaLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(128 * 3), 3)
    );
    loaLineGeom.setDrawRange(0, 0);

    const plumbLineGeom = new THREE.BufferGeometry();
    plumbLineGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(512 * 3), 3)
    );
    plumbLineGeom.setDrawRange(0, 0);

    const massMat = new THREE.MeshStandardMaterial({
      color: '#D5D8DF',
      roughness: 0.72,
      metalness: 0.04,
      flatShading: true,
    });
    const limbMat = new THREE.MeshStandardMaterial({
      color: '#DDE0E6',
      roughness: 0.68,
      metalness: 0.04,
    });
    const pivotMat = new THREE.MeshStandardMaterial({
      color: '#95A2B8',
      roughness: 0.55,
      metalness: 0.08,
    });
    const landmarkMat = new THREE.MeshBasicMaterial({
      color: '#2563EB',
    });
    const redPinMat = new THREE.MeshBasicMaterial({
      color: '#DC2626',
    });
    const redBoneMat = new THREE.MeshStandardMaterial({
      color: '#DC2626',
      roughness: 0.48,
      metalness: 0.06,
    });
    const blueBoneMat = new THREE.MeshStandardMaterial({
      color: '#2563EB',
      roughness: 0.48,
      metalness: 0.06,
    });
    const fatPadMat = new THREE.MeshStandardMaterial({
      color: '#FDBA74',
      roughness: 0.62,
      metalness: 0.02,
      transparent: true,
      opacity: 0.8,
    });

    const structLineMat = new THREE.LineBasicMaterial({
      color: '#2E73B8',
      transparent: true,
      opacity: 0.85,
    });
    const contourLineMat = new THREE.LineBasicMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
    });
    const spineLineMat = new THREE.LineBasicMaterial({
      color: '#FFFFFF',
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
    });
    const rubberBandLineMat = new THREE.LineBasicMaterial({
      color: '#F97316',
      transparent: true,
      opacity: 0.95,
    });
    const loaLineMat = new THREE.LineBasicMaterial({
      color: '#E05246',
      transparent: true,
      opacity: 0.94,
    });
    const plumbLineMat = new THREE.LineBasicMaterial({
      color: '#2A9672',
      transparent: true,
      opacity: 0.9,
    });

    return {
      unitSphereGeom,
      pivotSphereGeom,
      unitCylinderGeom,
      sidePlaneGeom,
      landmarkGeom,
      ribGeom,
      pelvisGeom,
      jawGeom,
      extremityGeoms,
      limbGeoms,
      structLineGeom,
      contourLineGeom,
      spineLineGeom,
      rubberBandLineGeom,
      loaLineGeom,
      plumbLineGeom,
      massMat,
      limbMat,
      pivotMat,
      landmarkMat,
      redPinMat,
      redBoneMat,
      blueBoneMat,
      fatPadMat,
      structLineMat,
      contourLineMat,
      spineLineMat,
      rubberBandLineMat,
      loaLineMat,
      plumbLineMat,
    };
  }, []);

  useEffect(() => {
    const {
      massMat,
      limbMat,
      pivotMat,
      structLineMat,
      loaLineMat,
      plumbLineMat,
    } = resources;
    if (atelierPaperActive) {
      massMat.polygonOffset = true;
      massMat.polygonOffsetFactor = 1;
      massMat.polygonOffsetUnits = 1;
      limbMat.polygonOffset = true;
      limbMat.polygonOffsetFactor = 1;
      limbMat.polygonOffsetUnits = 1;
      if (atelierPaperTheme === 'studio-slate') {
        massMat.color.set('#C8BFB0');
        massMat.roughness = 0.76;
        limbMat.color.set('#B8AF9F');
        limbMat.roughness = 0.72;
        pivotMat.color.set('#9A8E7A');
        pivotMat.roughness = 0.62;
        structLineMat.color.set(
          drawing.constructiveMode === 'only' ? '#F2EAD8' : '#5CA5EB'
        );
        structLineMat.opacity = 0.82;
      } else {
        massMat.color.set('#EAE0CE');
        massMat.roughness = 0.76;
        limbMat.color.set('#DFD3BE');
        limbMat.roughness = 0.72;
        pivotMat.color.set('#C3AE8E');
        pivotMat.roughness = 0.6;
        structLineMat.color.set(
          drawing.constructiveMode === 'only' ? '#26201B' : '#245E9E'
        );
        structLineMat.opacity =
          drawing.constructiveMode === 'only' ? 0.82 : 0.84;
      }
      loaLineMat.color.set('#A63D2F');
      plumbLineMat.color.set('#245E9E');
      massMat.needsUpdate = true;
      limbMat.needsUpdate = true;
    } else {
      massMat.polygonOffset = false;
      massMat.polygonOffsetFactor = 0;
      massMat.polygonOffsetUnits = 0;
      limbMat.polygonOffset = false;
      limbMat.polygonOffsetFactor = 0;
      limbMat.polygonOffsetUnits = 0;
      massMat.roughness = 0.72;
      limbMat.roughness = 0.68;
      pivotMat.roughness = 0.55;
      structLineMat.opacity = 0.85;
      loaLineMat.color.set('#E05246');
      plumbLineMat.color.set('#2A9672');
      if (studioTheme === 'dark') {
        massMat.color.set('#B4BBC6');
        limbMat.color.set('#C5CBD6');
        pivotMat.color.set('#7D95B5');
        structLineMat.color.set('#60A5FA');
      } else if (studioTheme === 'light') {
        massMat.color.set('#DCDFE6');
        limbMat.color.set('#E6E8EE');
        pivotMat.color.set('#7C899E');
        structLineMat.color.set('#2563EB');
      } else {
        massMat.color.set('#D5D8DF');
        limbMat.color.set('#DDE0E6');
        pivotMat.color.set('#8796AE');
        structLineMat.color.set('#2E73B8');
      }
      massMat.needsUpdate = true;
      limbMat.needsUpdate = true;
    }
    invalidate();
  }, [
    studioTheme,
    atelierPaperActive,
    atelierPaperTheme,
    drawing.constructiveMode,
    resources,
    invalidate,
  ]);

  useEffect(() => {
    return () => {
      resources.unitSphereGeom.dispose();
      resources.pivotSphereGeom.dispose();
      resources.unitCylinderGeom.dispose();
      resources.sidePlaneGeom.dispose();
      resources.landmarkGeom.dispose();
      resources.ribGeom.dispose();
      resources.pelvisGeom.dispose();
      resources.jawGeom.dispose();
      resources.extremityGeoms.forEach((g) => g.dispose());
      resources.limbGeoms.forEach((g) => g.dispose());
      resources.structLineGeom.dispose();
      resources.contourLineGeom.dispose();
      resources.spineLineGeom.dispose();
      resources.rubberBandLineGeom.dispose();
      resources.loaLineGeom.dispose();
      resources.plumbLineGeom.dispose();
      resources.massMat.dispose();
      resources.limbMat.dispose();
      resources.pivotMat.dispose();
      resources.landmarkMat.dispose();
      resources.redPinMat.dispose();
      resources.redBoneMat.dispose();
      resources.blueBoneMat.dispose();
      resources.fatPadMat.dispose();
      resources.structLineMat.dispose();
      resources.contourLineMat.dispose();
      resources.spineLineMat.dispose();
      resources.rubberBandLineMat.dispose();
      resources.loaLineMat.dispose();
      resources.plumbLineMat.dispose();
    };
  }, [resources]);

  const applyDataToScene = useCallback(
    (data: ConstructiveFigureData) => {
      const cfg = propsRef.current;

      if (headSphereRef.current) {
        headSphereRef.current.position.copy(data.loomisHead.craniumCenter);
        headSphereRef.current.quaternion.copy(data.loomisHead.quaternion);
        headSphereRef.current.scale.setScalar(data.loomisHead.craniumRadius);
      }

      const headLeft = new THREE.Vector3(1, 0, 0).applyQuaternion(
        data.loomisHead.quaternion
      );
      if (sidePlaneLRef.current) {
        sidePlaneLRef.current.position
          .copy(data.loomisHead.craniumCenter)
          .addScaledVector(headLeft, data.loomisHead.sideOffset);
        sidePlaneLRef.current.quaternion.copy(data.loomisHead.quaternion);
        sidePlaneLRef.current.scale.set(
          1,
          data.loomisHead.sideRadius,
          data.loomisHead.sideRadius
        );
      }
      if (sidePlaneRRef.current) {
        sidePlaneRRef.current.position
          .copy(data.loomisHead.craniumCenter)
          .addScaledVector(headLeft, -data.loomisHead.sideOffset);
        sidePlaneRRef.current.quaternion.copy(data.loomisHead.quaternion);
        sidePlaneRRef.current.scale.set(
          1,
          data.loomisHead.sideRadius,
          data.loomisHead.sideRadius
        );
      }

      if (ribMeshRef.current) {
        updateFacetedPrismGeometry(resources.ribGeom, data.ribcage);
      }
      if (pelvisMeshRef.current) {
        updateFacetedPrismGeometry(resources.pelvisGeom, data.pelvisMass);
      }
      if (jawMeshRef.current) {
        updateFacetedPrismGeometry(resources.jawGeom, data.loomisHead.jawWedge);
      }

      data.extremities.forEach((ext: TaperedPrismData, i: number) => {
        const mesh = extremityMeshRefs.current[i];
        const geom = resources.extremityGeoms[i];
        if (mesh && geom) {
          updateFacetedPrismGeometry(geom, ext);
        }
      });

      data.limbs.forEach((limb: LimbCylinderData, i: number) => {
        const mesh = limbMeshRefs.current[i];
        const geom = resources.limbGeoms[i];
        if (mesh && geom) {
          mesh.position.copy(limb.midPoint);
          mesh.quaternion.copy(limb.quaternion);
          updateTaperedLimbGeometry(
            geom,
            limb.radiusStart,
            limb.radiusEnd,
            limb.length
          );
        }
      });

      data.jointBalls.forEach((ball: JointBallData, i: number) => {
        const mesh = ballMeshRefs.current[i];
        if (mesh) {
          mesh.position.copy(ball.center);
          mesh.scale.setScalar(ball.radius);
        }
      });

      const pinSubset = cfg.activePinSubset;
      data.landmarks.forEach((lm: BonyLandmarkPoint, i: number) => {
        const mesh = landmarkMeshRefs.current[i];
        if (!mesh) return;
        mesh.position.copy(lm.position);
        const shouldDisplay = cfg.show28Pins
          ? !pinSubset || pinSubset.includes(lm.number)
          : i < 14;
        mesh.visible = shouldDisplay;
        mesh.material = cfg.show28Pins ? resources.redPinMat : resources.landmarkMat;
        mesh.scale.setScalar(cfg.show28Pins ? 1.15 : 1);
      });

      // Structural wire lines (Loomis rings, Bridgman ribcage/pelvis edges & tilt bars)
      const structCoords: number[] = [];
      if (cfg.showStructWire) {
        appendRingSegments(structCoords, data.loomisHead.browRing);
        appendRingSegments(structCoords, data.loomisHead.meridianRing);
        appendRingSegments(structCoords, data.loomisHead.sideRingL);
        appendRingSegments(structCoords, data.loomisHead.sideRingR);
        appendPrismWireframe(structCoords, data.loomisHead.jawWedge);
        appendPrismWireframe(structCoords, data.ribcage);
        appendPrismWireframe(structCoords, data.pelvisMass);
        appendSegment(
          structCoords,
          data.shoulderTiltBar[0],
          data.shoulderTiltBar[1]
        );
        appendSegment(structCoords, data.hipTiltBar[0], data.hipTiltBar[1]);
        for (const ext of data.extremities) {
          appendPrismWireframe(structCoords, ext);
        }
      }
      syncDynamicLineSegments(resources.structLineGeom, structCoords);

      // Cross-contour limb rings + Coin-Stack depth coloring (computed only on sync, 0 idle draws)
      const contourCoords: number[] = [];
      const contourColors: number[] = [];
      if (cfg.showCrossContours) {
        camera.getWorldDirection(TEMP_CAM_FWD);
        const ringsWithDepth: Array<{ ring: CrossContourRingData; depth: number }> = [];
        let minDepth = Infinity;
        let maxDepth = -Infinity;
        for (const limb of data.limbs) {
          for (const ring of limb.crossContours) {
            let depth = 0;
            if (cfg.showDepthRings && ring.points.length > 0) {
              TEMP_RING_VEC.set(0, 0, 0);
              for (const pt of ring.points) TEMP_RING_VEC.add(pt);
              TEMP_RING_VEC.multiplyScalar(1 / ring.points.length);
              depth = TEMP_RING_VEC.sub(camera.position).dot(TEMP_CAM_FWD);
              if (depth < minDepth) minDepth = depth;
              if (depth > maxDepth) maxDepth = depth;
            }
            ringsWithDepth.push({ ring, depth });
          }
        }
        const depthSpan = Math.max(0.05, maxDepth - minDepth);
        const flatColor = cfg.atelierPaperActive
          ? cfg.atelierPaperTheme === 'studio-slate'
            ? ATELIER_CONTOUR_SLATE
            : ATELIER_CONTOUR_LIGHT
          : cfg.studioTheme === 'dark'
            ? CONTOUR_DEFAULT_DARK
            : CONTOUR_DEFAULT_LIGHT;

        for (const { ring, depth } of ringsWithDepth) {
          if (cfg.showDepthRings) {
            const t = THREE.MathUtils.clamp((depth - minDepth) / depthSpan, 0, 1);
            if (t < 0.5) {
              DEPTH_COLOR_WORK.copy(DEPTH_COLOR_NEAR).lerp(DEPTH_COLOR_MID, t * 2);
            } else {
              DEPTH_COLOR_WORK.copy(DEPTH_COLOR_MID).lerp(
                DEPTH_COLOR_FAR,
                (t - 0.5) * 2
              );
            }
          } else {
            DEPTH_COLOR_WORK.copy(flatColor);
          }

          const pts = ring.points;
          for (let j = 0; j < pts.length; j += 1) {
            const a = pts[j];
            const b = pts[(j + 1) % pts.length];
            contourCoords.push(a.x, a.y, a.z, b.x, b.y, b.z);
            contourColors.push(
              DEPTH_COLOR_WORK.r,
              DEPTH_COLOR_WORK.g,
              DEPTH_COLOR_WORK.b,
              DEPTH_COLOR_WORK.r,
              DEPTH_COLOR_WORK.g,
              DEPTH_COLOR_WORK.b
            );
          }
        }
      }
      syncDynamicColoredLineSegments(
        resources.contourLineGeom,
        contourCoords,
        contourColors
      );

      // 3-Color S-Curve Spine (Cervical Ochre / Thoracic Cobalt / Lumbar Emerald)
      const spineCoords: number[] = [];
      const spineColors: number[] = [];
      if (cfg.showThreeColorSpine) {
        const pushPolyline = (pts: THREE.Vector3[], col: THREE.Color) => {
          for (let j = 0; j < pts.length - 1; j += 1) {
            const a = pts[j];
            const b = pts[j + 1];
            spineCoords.push(a.x, a.y, a.z, b.x, b.y, b.z);
            spineColors.push(col.r, col.g, col.b, col.r, col.g, col.b);
          }
        };
        pushPolyline(data.cervicalPts, SPINE_OCHRE);
        pushPolyline(data.thoracicPts, SPINE_COBALT);
        pushPolyline(data.lumbarPts, SPINE_EMERALD);
      }
      syncDynamicColoredLineSegments(
        resources.spineLineGeom,
        spineCoords,
        spineColors
      );

      // Red (Femur + Radius) & Blue (Tibia + Ulna) Paired Bone Struts
      const syncBoneStruts = (
        struts: PairedBoneStrutData[],
        refs: Array<THREE.Mesh | null>,
        visibleStruts: boolean
      ) => {
        for (let i = 0; i < refs.length; i += 1) {
          const mesh = refs[i];
          if (!mesh) continue;
          const strut = struts[i];
          if (!visibleStruts || !strut) {
            mesh.visible = false;
            continue;
          }
          TEMP_STRUT_DIR.subVectors(strut.end, strut.start);
          const len = Math.max(0.01, TEMP_STRUT_DIR.length());
          TEMP_STRUT_DIR.multiplyScalar(1 / len);
          TEMP_STRUT_MID.copy(strut.start).addScaledVector(
            TEMP_STRUT_DIR,
            len * 0.5
          );
          mesh.visible = true;
          mesh.position.copy(TEMP_STRUT_MID);
          mesh.quaternion.setFromUnitVectors(UP_VEC, TEMP_STRUT_DIR);
          mesh.scale.set(strut.radius, len, strut.radius);
        }
      };
      syncBoneStruts(
        data.redBoneStruts,
        redBoneMeshRefs.current,
        cfg.showRedBlueBonePairs
      );
      syncBoneStruts(
        data.blueBoneStruts,
        blueBoneMeshRefs.current,
        cfg.showRedBlueBonePairs
      );

      // O1..O3 -> INS Rubber-Band Guides
      const rubberCoords: number[] = [];
      if (cfg.showRubberBandGuides) {
        const chFilter = cfg.activeRubberBandChapter;
        for (const guide of data.rubberBandGuides) {
          if (chFilter && guide.chapterId !== chFilter) continue;
          for (const originPt of guide.origins) {
            appendSegment(rubberCoords, originPt, guide.insertion);
          }
        }
      }
      syncDynamicLineSegments(resources.rubberBandLineGeom, rubberCoords);

      // Apricot Structural Fat-Pad Cushions
      data.apricotFatPads.forEach((pad: ApricotFatPadData, i: number) => {
        const mesh = fatPadMeshRefs.current[i];
        if (!mesh) return;
        mesh.visible = cfg.showFatPads;
        if (cfg.showFatPads) {
          mesh.position.copy(pad.center);
          mesh.quaternion.copy(pad.quaternion);
          mesh.scale.set(pad.scale[0], pad.scale[1], pad.scale[2]);
        }
      });

      // Line of Action curve
      const loaCoords: number[] = [];
      if (cfg.showLineOfAction) {
        for (let i = 0; i < data.lineOfAction.length - 1; i += 1) {
          appendSegment(
            loaCoords,
            data.lineOfAction[i],
            data.lineOfAction[i + 1]
          );
        }
      }
      syncDynamicLineSegments(resources.loaLineGeom, loaCoords);

      // Gravity Plumb Line + dashed ticks + floor crosshair
      const plumbCoords: number[] = [];
      if (cfg.showPlumbLine) {
        const [top, bot] = data.plumbLine;
        const dashes = 18;
        for (let i = 0; i < dashes; i += 2) {
          const t0 = i / dashes;
          const t1 = Math.min(1, (i + 1.15) / dashes);
          const a = top.clone().lerp(bot, t0);
          const b = top.clone().lerp(bot, t1);
          appendSegment(plumbCoords, a, b);
        }
        const yFloor = bot.y + 0.004;
        const r = 0.065;
        appendSegment(
          plumbCoords,
          new THREE.Vector3(bot.x - r, yFloor, bot.z),
          new THREE.Vector3(bot.x + r, yFloor, bot.z)
        );
        appendSegment(
          plumbCoords,
          new THREE.Vector3(bot.x, yFloor, bot.z - r),
          new THREE.Vector3(bot.x, yFloor, bot.z + r)
        );
        for (let s = 0; s < 16; s += 1) {
          const a0 = (s / 16) * Math.PI * 2;
          const a1 = ((s + 1) / 16) * Math.PI * 2;
          appendSegment(
            plumbCoords,
            new THREE.Vector3(
              bot.x + Math.cos(a0) * 0.045,
              yFloor,
              bot.z + Math.sin(a0) * 0.045
            ),
            new THREE.Vector3(
              bot.x + Math.cos(a1) * 0.045,
              yFloor,
              bot.z + Math.sin(a1) * 0.045
            )
          );
        }
      }
      syncDynamicLineSegments(resources.plumbLineGeom, plumbCoords);
    },
    [camera, resources]
  );

  const sync = useCallback(() => {
    const cfg = propsRef.current;
    if (!cfg.showRig) return;

    const data = computeConstructiveFigureData({
      mannequinId: cfg.mannequinId,
      rigAdapter: cfg.rigAdapter,
      baseHeadHeight: cfg.baseHeadHeight,
      proportions: cfg.proportions,
      groundY: cfg.groundY,
    });
    applyDataToScene(data);
    invalidate();
  }, [applyDataToScene, invalidate]);

  useImperativeHandle(ref, () => ({ sync }), [sync]);

  useEffect(() => {
    sync();
    invalidate();
  }, [
    showRig,
    showStructWire,
    showSolidVolumes,
    showCrossContours,
    drawing.showLineOfAction,
    drawing.showPlumbLine,
    showLandmarks,
    codexVisual,
    cameraRestSeq,
    proportions,
    atelierPaperActive,
    atelierPaperTheme,
    sync,
    invalidate,
  ]);

  if (!showRig) {
    return null;
  }

  return (
    <group
      ref={rootGroupRef}
      name="mortal-mesh-constructive-overlay"
      userData={{ mannequinId }}
    >
      {/* Solid Loomis & Bridgman masses (hidden in wireframe-only drawing presets unless ghost/only is selected) */}
      <group visible={showSolidVolumes}>
        <mesh
          ref={headSphereRef}
          geometry={resources.unitSphereGeom}
          material={resources.massMat}
          raycast={NOOP_RAYCAST}
          castShadow
          receiveShadow
        />
        <mesh
          ref={sidePlaneLRef}
          geometry={resources.sidePlaneGeom}
          material={resources.pivotMat}
          raycast={NOOP_RAYCAST}
        />
        <mesh
          ref={sidePlaneRRef}
          geometry={resources.sidePlaneGeom}
          material={resources.pivotMat}
          raycast={NOOP_RAYCAST}
        />
        <mesh
          ref={jawMeshRef}
          geometry={resources.jawGeom}
          material={resources.massMat}
          raycast={NOOP_RAYCAST}
          castShadow
          receiveShadow
        />
        <mesh
          ref={ribMeshRef}
          geometry={resources.ribGeom}
          material={resources.massMat}
          raycast={NOOP_RAYCAST}
          castShadow
          receiveShadow
        />
        <mesh
          ref={pelvisMeshRef}
          geometry={resources.pelvisGeom}
          material={resources.massMat}
          raycast={NOOP_RAYCAST}
          castShadow
          receiveShadow
        />
        {resources.extremityGeoms.map((geom, i) => (
          <mesh
            key={`ext-mesh-${i}`}
            ref={(el) => {
              extremityMeshRefs.current[i] = el;
            }}
            geometry={geom}
            material={resources.massMat}
            raycast={NOOP_RAYCAST}
            castShadow
            receiveShadow
          />
        ))}
        {resources.limbGeoms.map((geom, i) => (
          <mesh
            key={`limb-mesh-${i}`}
            ref={(el) => {
              limbMeshRefs.current[i] = el;
            }}
            geometry={geom}
            material={resources.limbMat}
            raycast={NOOP_RAYCAST}
            castShadow
            receiveShadow
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh
            key={`pivot-ball-${i}`}
            ref={(el) => {
              ballMeshRefs.current[i] = el;
            }}
            geometry={resources.pivotSphereGeom}
            material={resources.pivotMat}
            raycast={NOOP_RAYCAST}
          />
        ))}
      </group>

      {/* Overlay guide lines excluded cleanly from Normal+Depth edge pass */}
      <group userData={{ isConstructiveLine: true }}>
        <lineSegments
          geometry={resources.structLineGeom}
          material={resources.structLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          frustumCulled={false}
        />
        <lineSegments
          geometry={resources.contourLineGeom}
          material={resources.contourLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          visible={showCrossContours}
          frustumCulled={false}
        />
        <lineSegments
          geometry={resources.spineLineGeom}
          material={resources.spineLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          visible={Boolean(codexVisual?.enabled && codexVisual.showThreeColorSpine)}
          frustumCulled={false}
        />
        <lineSegments
          geometry={resources.rubberBandLineGeom}
          material={resources.rubberBandLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          visible={Boolean(codexVisual?.enabled && codexVisual.showRubberBandGuides)}
          frustumCulled={false}
        />
        <lineSegments
          geometry={resources.loaLineGeom}
          material={resources.loaLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          visible={drawing.showLineOfAction}
          frustumCulled={false}
        />
        <lineSegments
          geometry={resources.plumbLineGeom}
          material={resources.plumbLineMat}
          raycast={NOOP_RAYCAST}
          userData={{ isConstructiveLine: true }}
          visible={drawing.showPlumbLine}
          frustumCulled={false}
        />
        <group
          visible={Boolean(codexVisual?.enabled && codexVisual.showRedBlueBonePairs)}
          userData={{ isConstructiveLine: true }}
        >
          {Array.from({ length: 4 }, (_, i) => (
            <mesh
              key={`red-bone-strut-${i}`}
              ref={(el) => {
                redBoneMeshRefs.current[i] = el;
              }}
              geometry={resources.unitCylinderGeom}
              material={resources.redBoneMat}
              raycast={NOOP_RAYCAST}
              userData={{ isConstructiveLine: true }}
            />
          ))}
          {Array.from({ length: 4 }, (_, i) => (
            <mesh
              key={`blue-bone-strut-${i}`}
              ref={(el) => {
                blueBoneMeshRefs.current[i] = el;
              }}
              geometry={resources.unitCylinderGeom}
              material={resources.blueBoneMat}
              raycast={NOOP_RAYCAST}
              userData={{ isConstructiveLine: true }}
            />
          ))}
        </group>
        <group
          visible={Boolean(codexVisual?.enabled && codexVisual.showFatPads)}
          userData={{ isConstructiveLine: true }}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <mesh
              key={`apricot-fat-pad-${i}`}
              ref={(el) => {
                fatPadMeshRefs.current[i] = el;
              }}
              geometry={resources.unitSphereGeom}
              material={resources.fatPadMat}
              raycast={NOOP_RAYCAST}
              userData={{ isConstructiveLine: true }}
            />
          ))}
        </group>
        <group visible={showLandmarks} userData={{ isConstructiveLine: true }}>
          {Array.from({ length: 28 }, (_, i) => (
            <mesh
              key={`landmark-pin-${i}`}
              ref={(el) => {
                landmarkMeshRefs.current[i] = el;
              }}
              geometry={resources.landmarkGeom}
              material={resources.landmarkMat}
              raycast={NOOP_RAYCAST}
              userData={{ isConstructiveLine: true }}
            />
          ))}
        </group>
      </group>
    </group>
  );
});
