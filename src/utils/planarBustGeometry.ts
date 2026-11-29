import * as THREE from 'three';

type RingPoint = readonly [number, number, number];

function pushOutwardTri(
  positions: number[],
  a: RingPoint,
  b: RingPoint,
  c: RingPoint,
  centroid: THREE.Vector3
): void {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const vc = new THREE.Vector3(c[0], c[1], c[2]);
  const e1 = vb.clone().sub(va);
  const e2 = vc.clone().sub(va);
  const normal = e1.cross(e2);
  if (normal.lengthSq() < 1e-12) return;
  const center = va.clone().add(vb).add(vc).multiplyScalar(1 / 3);
  if (normal.dot(center.sub(centroid)) < 0) {
    positions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
  } else {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
}

function buildClosedLoftedGeometry(
  rings: ReadonlyArray<ReadonlyArray<RingPoint>>
): THREE.BufferGeometry {
  const positions: number[] = [];
  const centroid = new THREE.Vector3();
  let count = 0;
  for (const ring of rings) {
    for (const pt of ring) {
      centroid.x += pt[0];
      centroid.y += pt[1];
      centroid.z += pt[2];
      count += 1;
    }
  }
  if (count > 0) centroid.multiplyScalar(1 / count);

  const ringPtsCount = rings[0]?.length ?? 0;
  for (let r = 0; r < rings.length - 1; r += 1) {
    const r0 = rings[r];
    const r1 = rings[r + 1];
    for (let i = 0; i < ringPtsCount; i += 1) {
      const next = (i + 1) % ringPtsCount;
      const a = r0[i];
      const b = r0[next];
      const c = r1[next];
      const d = r1[i];
      pushOutwardTri(positions, a, b, c, centroid);
      pushOutwardTri(positions, a, c, d, centroid);
    }
  }

  // Cap bottom and top rings cleanly via fan from ring center
  const capRing = (ring: ReadonlyArray<RingPoint>) => {
    const rc: RingPoint = [
      ring.reduce((s, p) => s + p[0], 0) / ring.length,
      ring.reduce((s, p) => s + p[1], 0) / ring.length,
      ring.reduce((s, p) => s + p[2], 0) / ring.length,
    ];
    for (let i = 0; i < ring.length; i += 1) {
      const next = (i + 1) % ring.length;
      pushOutwardTri(positions, rc, ring[i], ring[next], centroid);
    }
  };
  if (rings.length >= 2) {
    capRing(rings[0]);
    capRing(rings[rings.length - 1]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Helper to create a symmetric 12-vertex anatomical horizontal ring around Y-axis
 * from 6 right-side half-profile points (front center -> lateral -> occiput center).
 * +Z = face front, +Y = up, +X = left, -X = right.
 */
function symRing(
  yFront: number,
  ySide: number,
  yBack: number,
  zFront: number,
  xFrontCorner: number,
  zFrontCorner: number,
  xMidSide: number,
  zMidSide: number,
  xBackCorner: number,
  zBackCorner: number,
  zBack: number
): RingPoint[] {
  return [
    [0, yFront, zFront],
    [xFrontCorner, yFront * 0.65 + ySide * 0.35, zFrontCorner],
    [xMidSide, ySide, zMidSide],
    [xBackCorner, ySide * 0.55 + yBack * 0.45, zBackCorner],
    [0.06, yBack, zBack],
    [0, yBack, zBack * 1.02],
    [-0.06, yBack, zBack],
    [-xBackCorner, ySide * 0.55 + yBack * 0.45, zBackCorner],
    [-xMidSide, ySide, zMidSide],
    [-xFrontCorner, yFront * 0.65 + ySide * 0.35, zFrontCorner],
  ];
}

/**
 * Original Asaro-inspired flat-shaded Planar Head Geometry.
 * Unit scale: total height ~ 1.0 (Crown at +0.46, Chin at -0.52),
 * centered near cranium origin so craniumCenter maps cleanly to (0, 0, 0).
 */
export function buildPlanarHeadShellGeometry(): THREE.BufferGeometry {
  const rings: RingPoint[][] = [
    // 0. Chin bottom plane
    symRing(-0.52, -0.4, -0.22, 0.2, 0.085, 0.175, 0.19, 0.01, 0.15, -0.14, -0.22),
    // 1. Mandible / Chin block & gonion angle
    symRing(-0.4, -0.31, -0.18, 0.29, 0.125, 0.245, 0.255, 0.02, 0.21, -0.18, -0.28),
    // 2. Mouth barrel / Cheek hollows
    symRing(-0.27, -0.21, -0.11, 0.31, 0.155, 0.255, 0.29, 0.03, 0.24, -0.22, -0.34),
    // 3. Nasal base / Zygomatic arch / Occiput bulge
    symRing(-0.14, -0.1, -0.02, 0.3, 0.195, 0.285, 0.325, 0.04, 0.28, -0.26, -0.4),
    // 4. Orbital eye socket recess (stepped inward between brow & zygoma)
    symRing(-0.02, -0.01, 0.08, 0.265, 0.185, 0.245, 0.32, 0.04, 0.29, -0.26, -0.42),
    // 5. Supraorbital brow ridge (crisp overhanging keystone plane)
    symRing(0.065, 0.07, 0.18, 0.34, 0.215, 0.3, 0.325, 0.04, 0.3, -0.26, -0.41),
    // 6. Upper forehead / Temporal flat side planes
    symRing(0.24, 0.23, 0.28, 0.295, 0.2, 0.25, 0.305, 0.02, 0.275, -0.24, -0.36),
    // 7. Parietal ridge
    symRing(0.38, 0.37, 0.38, 0.18, 0.14, 0.15, 0.235, -0.01, 0.2, -0.18, -0.26),
    // 8. Cranial crown table
    symRing(0.45, 0.45, 0.45, 0.07, 0.065, 0.06, 0.11, -0.02, 0.09, -0.1, -0.14),
  ];
  return buildClosedLoftedGeometry(rings);
}

/**
 * Faceted Nasal Pyramid Wedge attached to anterior head face (+Z).
 */
export function buildPlanarNoseGeometry(): THREE.BufferGeometry {
  // Base back sits slightly embedded inside face shell at z = 0.24..0.28
  const rings: RingPoint[][] = [
    // Underside base (philtrum to tip bottom)
    [
      [0, -0.16, 0.26],
      [0.068, -0.16, 0.26],
      [0.045, -0.13, 0.39],
      [0, -0.12, 0.41],
      [-0.045, -0.13, 0.39],
      [-0.068, -0.16, 0.26],
    ],
    // Nasal tip / alar bridge
    [
      [0, -0.09, 0.27],
      [0.058, -0.1, 0.27],
      [0.036, -0.075, 0.425],
      [0, -0.07, 0.445],
      [-0.036, -0.075, 0.425],
      [-0.058, -0.1, 0.27],
    ],
    // Nasal radix / glabella keystone junction
    [
      [0, 0.06, 0.26],
      [0.042, 0.06, 0.26],
      [0.022, 0.065, 0.34],
      [0, 0.07, 0.35],
      [-0.022, 0.065, 0.34],
      [-0.042, 0.06, 0.26],
    ],
  ];
  return buildClosedLoftedGeometry(rings);
}

/**
 * Faceted angular ear block (side = +1 for left +X, -1 for right -X).
 */
export function buildPlanarEarGeometry(side: 1 | -1 = 1): THREE.BufferGeometry {
  const pt = (x: number, y: number, z: number): RingPoint => [x * side, y, z];
  const rings: RingPoint[][] = [
    [
      pt(0, -0.18, -0.04),
      pt(0.035, -0.18, -0.03),
      pt(0.048, -0.16, -0.08),
      pt(0.025, -0.15, -0.12),
      pt(0, -0.16, -0.11),
    ],
    [
      pt(0, -0.01, -0.03),
      pt(0.042, -0.01, -0.01),
      pt(0.068, 0.01, -0.085),
      pt(0.038, 0.01, -0.145),
      pt(0, 0, -0.13),
    ],
    [
      pt(0, 0.08, -0.05),
      pt(0.028, 0.08, -0.04),
      pt(0.048, 0.08, -0.095),
      pt(0.025, 0.08, -0.135),
      pt(0, 0.08, -0.12),
    ],
  ];
  return buildClosedLoftedGeometry(rings);
}

/**
 * Generic 6-sided faceted tapered column/ribbon prism (Y from 0..1)
 * for Neck cylinder, Sternocleidomastoid (SCM) straps, Clavicle bars, and Trapezius hood.
 */
export function buildFacetedStrapGeometry(
  rxBottom = 0.5,
  rzBottom = 0.5,
  rxTop = 0.42,
  rzTop = 0.42,
  sides = 6
): THREE.BufferGeometry {
  const makeRing = (y: number, rx: number, rz: number): RingPoint[] => {
    const pts: RingPoint[] = [];
    for (let i = 0; i < sides; i += 1) {
      const theta = (i / sides) * Math.PI * 2 + Math.PI / sides;
      pts.push([Math.cos(theta) * rx, y, Math.sin(theta) * rz]);
    }
    return pts;
  };
  return buildClosedLoftedGeometry([
    makeRing(0, rxBottom, rzBottom),
    makeRing(0.5, (rxBottom + rxTop) * 0.54, (rzBottom + rzTop) * 0.54),
    makeRing(1, rxTop, rzTop),
  ]);
}
