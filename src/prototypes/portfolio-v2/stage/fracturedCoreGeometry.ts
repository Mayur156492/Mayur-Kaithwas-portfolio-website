import * as THREE from 'three';

export interface RockChunkData {
  id: number;
  geometry: THREE.BufferGeometry;
  /** Unit radial direction pointing outward from core center */
  direction: THREE.Vector3;
  /** Deterministic tumble axis when fractured open */
  tiltAxis: THREE.Vector3;
  /** Base slight offset multiplier so chunks feel organically staggered */
  speedBias: number;
  phase: number;
}

/** Deterministic PRNG for repeatable sculptural fracture geometry */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 3D pseudo-noise for organic carved volcanic rock faces */
function rockDisplacement(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 2.7 + y * 1.9) * Math.cos(z * 2.5 - x * 1.4);
  const n2 = Math.sin(y * 5.3 - z * 4.1 + 1.2) * Math.cos(x * 4.8 + y * 2.9);
  const n3 = Math.sin((x + y + z) * 8.1) * 0.35;
  return n1 * 0.11 + n2 * 0.055 + n3 * 0.025;
}

/**
 * Clips a closed convex polyhedron (represented as an array of CCW vertex loops / polygons)
 * against the half-space `dot(p, normal) <= offset`, capping the cut cleanly with a new
 * flat geological fracture face!
 */
function clipPolyhedronByPlane(
  faces: THREE.Vector3[][],
  normal: THREE.Vector3,
  offset: number,
): THREE.Vector3[][] {
  const EPS = 1e-5;
  const result: THREE.Vector3[][] = [];
  const capEdges: Array<[THREE.Vector3, THREE.Vector3]> = [];

  for (const poly of faces) {
    if (poly.length < 3) continue;
    const dists = poly.map((v) => v.dot(normal) - offset);
    const outPoly: THREE.Vector3[] = [];
    let enterPt: THREE.Vector3 | null = null;
    let exitPt: THREE.Vector3 | null = null;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = dists[i];
      const db = dists[(i + 1) % poly.length];
      const aIn = da <= EPS;
      const bIn = db <= EPS;

      if (aIn) outPoly.push(a.clone());

      if (aIn !== bIn) {
        const t = da / (da - db);
        const inter = a.clone().lerp(b, THREE.MathUtils.clamp(t, 0, 1));
        outPoly.push(inter);
        if (aIn) {
          exitPt = inter.clone();
        } else {
          enterPt = inter.clone();
        }
      }
    }

    if (outPoly.length >= 3) {
      // Remove near-duplicate consecutive vertices
      const cleaned: THREE.Vector3[] = [];
      for (let i = 0; i < outPoly.length; i++) {
        const curr = outPoly[i];
        const prev = outPoly[(i - 1 + outPoly.length) % outPoly.length];
        if (curr.distanceToSquared(prev) > 1e-8) {
          cleaned.push(curr);
        }
      }
      if (cleaned.length >= 3) result.push(cleaned);
    }

    if (exitPt && enterPt && exitPt.distanceToSquared(enterPt) > 1e-8) {
      capEdges.push([exitPt, enterPt]);
    }
  }

  // Reconstruct the newly clipped flat fracture cap polygon in CCW winding facing `normal`
  if (capEdges.length >= 3) {
    const pts: THREE.Vector3[] = [];
    const center = new THREE.Vector3();
    for (const [p] of capEdges) {
      if (!pts.some((q) => q.distanceToSquared(p) < 1e-6)) {
        pts.push(p);
        center.add(p);
      }
    }
    if (pts.length >= 3) {
      center.divideScalar(pts.length);
      const ref = Math.abs(normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const tangentU = new THREE.Vector3().crossVectors(ref, normal).normalize();
      const tangentV = new THREE.Vector3().crossVectors(normal, tangentU).normalize();

      pts.sort((p1, p2) => {
        const a1 = Math.atan2(p1.clone().sub(center).dot(tangentV), p1.clone().sub(center).dot(tangentU));
        const a2 = Math.atan2(p2.clone().sub(center).dot(tangentV), p2.clone().sub(center).dot(tangentU));
        return a1 - a2;
      });

      result.push(pts);
    }
  }

  return result;
}

/**
 * Starts a convex faceted boulder polyhedron from a bounding cube clipped by
 * 26 icosahedral/geodesic rock-carving planes (yielding realistic chiseled volcanic facets).
 */
function createBaseBoulderFaces(radius: number, rand: () => number): THREE.Vector3[][] {
  const s = radius * 1.45;
  const v = [
    new THREE.Vector3(-s, -s, -s),
    new THREE.Vector3(s, -s, -s),
    new THREE.Vector3(s, s, -s),
    new THREE.Vector3(-s, s, -s),
    new THREE.Vector3(-s, -s, s),
    new THREE.Vector3(s, -s, s),
    new THREE.Vector3(s, s, s),
    new THREE.Vector3(-s, s, s),
  ];

  // 6 cube faces in CCW outward order
  let faces: THREE.Vector3[][] = [
    [v[4], v[5], v[6], v[7]], // +Z
    [v[1], v[0], v[3], v[2]], // -Z
    [v[5], v[1], v[2], v[6]], // +X
    [v[0], v[4], v[7], v[3]], // -X
    [v[7], v[6], v[2], v[3]], // +Y
    [v[0], v[1], v[5], v[4]], // -Y
  ];

  // Golden-spiral geodesic facet planes with organic basalt variance
  const planeCount = 34;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < planeCount; i++) {
    const y = 1 - (i / (planeCount - 1)) * 2;
    const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i + (rand() - 0.5) * 0.22;
    const n = new THREE.Vector3(
      Math.cos(theta) * rAtY,
      y + (rand() - 0.5) * 0.12,
      Math.sin(theta) * rAtY,
    ).normalize();
    const disp = rockDisplacement(n.x, n.y, n.z);
    const planeDist = radius * (0.95 + disp + (rand() - 0.5) * 0.08);
    faces = clipPolyhedronByPlane(faces, n, planeDist);
  }

  return faces;
}

/**
 * Converts a closed convex polygon list into a non-indexed faceted BufferGeometry
 * with crisp geological normals and uniform tri-planar box UVs so volcanic basalt
 * albedo, normal, and roughness maps wrap cleanly over every chiseled face & fracture wall.
 */
function facesToSculptedGeometry(faces: THREE.Vector3[][], uvScale = 0.62): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();

  for (const poly of faces) {
    if (poly.length < 3) continue;
    e1.subVectors(poly[1], poly[0]);
    e2.subVectors(poly[2], poly[0]);
    faceNormal.crossVectors(e1, e2);
    if (faceNormal.lengthSq() < 1e-10) continue;
    faceNormal.normalize();

    const ax = Math.abs(faceNormal.x);
    const ay = Math.abs(faceNormal.y);
    const az = Math.abs(faceNormal.z);

    const pushVertex = (p: THREE.Vector3) => {
      positions.push(p.x, p.y, p.z);
      normals.push(faceNormal.x, faceNormal.y, faceNormal.z);
      if (ay >= ax && ay >= az) {
        uvs.push(p.x * uvScale + 0.5, p.z * uvScale + 0.5);
      } else if (ax >= az) {
        uvs.push(p.z * uvScale + 0.5, p.y * uvScale + 0.5);
      } else {
        uvs.push(p.x * uvScale + 0.5, p.y * uvScale + 0.5);
      }
    };

    for (let i = 1; i < poly.length - 1; i++) {
      pushVertex(poly[0]);
      pushVertex(poly[i]);
      pushVertex(poly[i + 1]);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Generates 10 interlocking Voronoi-fractured volcanic basalt chunks carved from a
 * single sculpted polyhedral boulder, hollowed at the center so a precision brass
 * clockwork core sits cleanly inside the fracture cavity.
 */
export function createVoronoiRockChunks(): RockChunkData[] {
  const rand = mulberry32(90421);
  const boulderRadius = 1.52;
  const baseBoulder = createBaseBoulderFaces(boulderRadius, rand);

  // 10 organic spherical Voronoi seeds forming dramatic interlocking fault seams
  const seedCount = 10;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const seeds: THREE.Vector3[] = [];
  for (let i = 0; i < seedCount; i++) {
    const y = 1 - ((i + 0.5) / seedCount) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i + (rand() - 0.5) * 0.35;
    const v = new THREE.Vector3(
      Math.cos(theta) * r,
      y + (rand() - 0.5) * 0.14,
      Math.sin(theta) * r,
    ).normalize();
    // Place seed inside the rock shell thickness
    seeds.push(v.multiplyScalar(1.04 + (rand() - 0.5) * 0.12));
  }

  const chunks: RockChunkData[] = [];
  const seamClearance = 0.044;
  const cavityRadius = 0.86;

  for (let i = 0; i < seedCount; i++) {
    const si = seeds[i];
    const dir = si.clone().normalize();
    let cellFaces = baseBoulder.map((poly) => poly.map((p) => p.clone()));

    // Clip against every neighboring Voronoi bisector plane
    for (let j = 0; j < seedCount; j++) {
      if (i === j) continue;
      const sj = seeds[j];
      const planeNormal = sj.clone().sub(si).normalize();
      const midpoint = si.clone().add(sj).multiplyScalar(0.5);
      const planeOffset = midpoint.dot(planeNormal) - seamClearance;
      cellFaces = clipPolyhedronByPlane(cellFaces, planeNormal, planeOffset);
    }

    // Carve an inner angular cavity face so chunks never collide with the brass clockwork core
    const innerNormal = dir.clone().negate();
    cellFaces = clipPolyhedronByPlane(cellFaces, innerNormal, -cavityRadius);

    if (cellFaces.length < 4) continue;

    // Slight organic bevel-rounding pass on chunk geometry
    const geometry = facesToSculptedGeometry(cellFaces, 0.58);
    const tiltAxis = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();

    chunks.push({
      id: i,
      geometry,
      direction: dir,
      tiltAxis,
      speedBias: 0.85 + rand() * 0.35,
      phase: rand() * Math.PI * 2,
    });
  }

  return chunks;
}

/**
 * Generates a single sculpted angular volcanic micro-shard geometry for the
 * instanced tumbling debris field surrounding the fractured basalt core.
 */
export function createMicroShardGeometry(): THREE.BufferGeometry {
  const rand = mulberry32(31777);
  const s = 1.0;
  const v = [
    new THREE.Vector3(-s, -s, -s),
    new THREE.Vector3(s, -s, -s),
    new THREE.Vector3(s, s, -s),
    new THREE.Vector3(-s, s, -s),
    new THREE.Vector3(-s, -s, s),
    new THREE.Vector3(s, -s, s),
    new THREE.Vector3(s, s, s),
    new THREE.Vector3(-s, s, s),
  ];

  let faces: THREE.Vector3[][] = [
    [v[4], v[5], v[6], v[7]],
    [v[1], v[0], v[3], v[2]],
    [v[5], v[1], v[2], v[6]],
    [v[0], v[4], v[7], v[3]],
    [v[7], v[6], v[2], v[3]],
    [v[0], v[1], v[5], v[4]],
  ];

  // 10 asymmetrical cleavage planes -> sharp natural basalt rock chip
  for (let i = 0; i < 10; i++) {
    const n = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    const d = 0.48 + rand() * 0.38;
    faces = clipPolyhedronByPlane(faces, n, d);
  }

  return facesToSculptedGeometry(faces, 0.9);
}

/**
 * Generates a precision machined horological spur gear with real trapezoidal teeth,
 * hollowed mechanical spokes, central bore, chamfered bevels, and clean UVs.
 */
export function createMachinedGearGeometry({
  outerRadius,
  innerRimRadius,
  hubRadius,
  boreRadius,
  teeth,
  spokes,
  thickness,
}: {
  outerRadius: number;
  innerRimRadius: number;
  hubRadius: number;
  boreRadius: number;
  teeth: number;
  spokes: number;
  thickness: number;
}): THREE.BufferGeometry {
  const rootRadius = outerRadius * 0.87;
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.78;

    const p0x = Math.cos(a0) * rootRadius;
    const p0y = Math.sin(a0) * rootRadius;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootRadius, Math.sin(a1) * rootRadius);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * rootRadius, Math.sin(a4) * rootRadius);
  }
  shape.closePath();

  // Central axle bore hole (CW winding)
  if (boreRadius > 0.02) {
    const bore = new THREE.Path();
    bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    shape.holes.push(bore);
  }

  // Hollowed watchmaking spoke windows between hub and inner rim
  if (spokes >= 3 && innerRimRadius > hubRadius + 0.05) {
    const sector = (Math.PI * 2) / spokes;
    const padAngle = 0.14;
    for (let s = 0; s < spokes; s++) {
      const startA = s * sector + padAngle;
      const endA = (s + 1) * sector - padAngle;
      if (endA <= startA + 0.06) continue;

      const win = new THREE.Path();
      const segs = 10;
      // Outer arc (CW -> descending angle)
      win.moveTo(Math.cos(endA) * innerRimRadius, Math.sin(endA) * innerRimRadius);
      for (let k = 1; k <= segs; k++) {
        const a = endA - ((endA - startA) * k) / segs;
        win.lineTo(Math.cos(a) * innerRimRadius, Math.sin(a) * innerRimRadius);
      }
      // Inner arc (ascending angle)
      for (let k = 0; k <= segs; k++) {
        const a = startA + ((endA - startA) * k) / segs;
        win.lineTo(Math.cos(a) * hubRadius, Math.sin(a) * hubRadius);
      }
      win.closePath();
      shape.holes.push(win);
    }
  }

  const bevel = Math.min(0.012, thickness * 0.25);
  const depth = Math.max(0.015, thickness - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });

  geom.translate(0, 0, -depth * 0.5);
  geom.computeVertexNormals();

  // Normalize radial planar UVs so satin brushed brass grain reads crisply across teeth and spokes
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  const invR = 0.5 / outerRadius;
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * invR + 0.5;
    uvs[i * 2 + 1] = pos.getY(i) * invR + 0.5;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geom;
}
