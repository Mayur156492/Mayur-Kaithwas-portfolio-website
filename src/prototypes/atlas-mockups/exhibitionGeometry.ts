import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  EdgesGeometry,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Scene,
} from 'three';
import type { AtlasNodeId, AtlasProjectNodeId } from '../atlas-spike/atlasTypes';
import type { ExhibitionMaterialBundle } from './exhibitionMaterials';
import {
  CITY_FLOW_BYPASS,
  CITY_FLOW_DEMO_FRAMES,
  CITY_FLOW_MAIN_ROUTE,
} from './cityFlowDemo';
import type { ExhibitDemos } from './exhibitDemos';
import { MOCKUP_NODES, MOCKUP_PROJECT_ORDER } from './mockupData';
import { OPTI_TRIAGE_NOISE_COLOR, OPTI_TRIAGE_TRACE_SAMPLES, sampleOptiTriageTrace } from './optiTriageDemo';
import { CLASSROOM_ALERT_COLOR, CLASSROOM_MOTOR_COLOR, SMART_CLASSROOM_DEMO_FRAMES } from './smartClassroomDemo';

export interface ExhibitionCameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  lightPos: [number, number, number];
  accentHex: string;
}

// Wider spatial separation around the central core so focused views stay clean & isolated
export const EXHIBITION_WORLD_POSITIONS: Record<AtlasProjectNodeId, [number, number, number]> = {
  cityflow: [-4.7, 0, 2.5],
  optitriage: [5.1, 0, 1.1],
  'smart-classroom': [-0.2, 0, -5.5],
};

export const EXHIBITION_CAMERAS: Record<AtlasNodeId, ExhibitionCameraPreset> = {
  overview: {
    position: [0.25, 9.8, 16.4],
    target: [0.1, 0.2, -0.55],
    lightPos: [0, 4.2, 0],
    accentHex: '#6C8CFF',
  },
  cityflow: {
    position: [-9.8, 6.0, 8.2],
    target: [-4.65, 0.45, 2.4],
    lightPos: [-4.7, 3.4, 2.5],
    accentHex: '#00E5FF',
  },
  optitriage: {
    position: [9.5, 4.6, 6.2],
    target: [5.05, 0.72, 1.0],
    lightPos: [5.1, 3.2, 1.1],
    accentHex: '#34D399',
  },
  'smart-classroom': {
    position: [-0.45, 3.85, -1.05],
    target: [-0.2, 0.45, -5.45],
    lightPos: [-0.2, 2.8, -5.5],
    accentHex: '#F59E0B',
  },
};

export interface ExhibitionSceneGraph {
  root: Group;
  raycastTargets: Object3D[];
  update: (
    elapsed: number,
    dt: number,
    selectedNode: AtlasNodeId,
    hoveredNode: AtlasProjectNodeId | null,
    demos?: ExhibitDemos
  ) => void;
  dispose: () => void;
}

interface TrafficSpec {
  axis: 'x' | 'z';
  laneOffset: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
  span: number;
}

interface TracePulseSpec {
  from: Vector3;
  to: Vector3;
  speed: number;
  phase: number;
  circuit: 'sensor' | 'buzzer' | 'motor';
}

export function buildExhibitionSceneGraph(
  scene: Scene,
  materials: ExhibitionMaterialBundle,
  interactiveExhibits = false
): ExhibitionSceneGraph {
  const root = new Group();
  const geometries: BufferGeometry[] = [];
  const raycastTargets: Object3D[] = [];
  const dummy = new Object3D();
  const tempVec = new Vector3();

  const track = <T extends BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const unitBox = track(new BoxGeometry(1, 1, 1));
  const unitCyl = track(new CylinderGeometry(0.5, 0.5, 1, 16));

  // Helper to create a physical 3D extruded bus conduit between two XZ points
  const addBusChannel = (parent: Group, a: Vector3, b: Vector3, y: number, width: number, railMat: typeof materials.accentSmartClassroom) => {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;

    const sleeve = new Mesh(track(new BoxGeometry(width, 0.045, len)), materials.buildingDark);
    sleeve.position.set(mx, y, mz);
    sleeve.rotation.y = angle;
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    parent.add(sleeve);

    const rail = new Mesh(track(new BoxGeometry(width * 0.36, 0.018, len * 0.96)), railMat);
    rail.position.set(mx, y + 0.028, mz);
    rail.rotation.y = angle;
    parent.add(rail);
    return rail;
  };

  // ---------------------------------------------------------------------------
  // 0. MATTE EXHIBITION FLOOR (Receives Soft Contact Shadows) + RESTRAINED GRID
  // ---------------------------------------------------------------------------
  const floorGeo = track(new PlaneGeometry(42, 42));
  const floor = new Mesh(floorGeo, materials.floorMatte);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  root.add(floor);

  const gridPts: number[] = [];
  for (let i = -10; i <= 10; i++) {
    const p = i * 1.4;
    gridPts.push(-14, -0.01, p, 14, -0.01, p);
    gridPts.push(p, -0.01, -14, p, -0.01, 14);
  }
  const gridGeo = track(new BufferGeometry());
  gridGeo.setAttribute('position', new BufferAttribute(new Float32Array(gridPts), 3));
  root.add(new LineSegments(gridGeo, materials.gridLine));

  // Physical floor conduits connecting central core to each exhibit
  const conduitPts: number[] = [];
  for (const pid of ['cityflow', 'optitriage', 'smart-classroom'] as const) {
    const [tx, , tz] = EXHIBITION_WORLD_POSITIONS[pid];
    conduitPts.push(0, 0.03, 0, tx, 0.03, tz);
  }
  const conduitGeo = track(new BufferGeometry());
  conduitGeo.setAttribute('position', new BufferAttribute(new Float32Array(conduitPts), 3));
  root.add(new LineSegments(conduitGeo, materials.conduitLine));

  // The overview reads as one exhibition table, with each trace identifying an exhibit.
  const overviewStage = new Group();
  const nameplates: SpriteMaterial[] = [];
  if (interactiveExhibits) {
    const tableGeometry = track(new BoxGeometry(15.65, 0.18, 12.8));
    const table = new Mesh(tableGeometry, materials.plinthBase);
    table.position.set(-0.18, -0.085, -0.94);
    table.receiveShadow = true;
    const tableEdges = new LineSegments(track(new EdgesGeometry(tableGeometry)), materials.conduitLine);
    tableEdges.position.copy(table.position);
    overviewStage.add(table, tableEdges);

    const wireMaterials = {
      cityflow: materials.accentCityFlowEmergency,
      optitriage: materials.accentOptiTriage,
      'smart-classroom': materials.accentSmartClassroom,
    };
    const labelHeights = { cityflow: 2.5, optitriage: 2.12, 'smart-classroom': 1.72 };
    const labelDepthOffsets = { cityflow: -2.25, optitriage: -1.95, 'smart-classroom': 0 };

    for (const id of MOCKUP_PROJECT_ORDER) {
      const [x, , z] = EXHIBITION_WORLD_POSITIONS[id];
      addBusChannel(overviewStage, new Vector3(), new Vector3(x, 0, z), 0.027, 0.19, wireMaterials[id]);

      const node = MOCKUP_NODES[id];
      const canvas = document.createElement('canvas');
      canvas.width = 432;
      canvas.height = 76;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#101722';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = node.accentHex;
      ctx.fillRect(0, 0, 8, canvas.height);
      ctx.font = '600 50px monospace';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F4F5F8';
      ctx.fillText(node.shortLabel, 220, 38, 398);

      const map = new CanvasTexture(canvas);
      map.colorSpace = SRGBColorSpace;
      const material = new SpriteMaterial({ map, toneMapped: false, depthTest: false, depthWrite: false });
      const label = new Sprite(material);
      label.position.set(x, labelHeights[id], z + labelDepthOffsets[id]);
      label.scale.set(3.65, 0.64, 1);
      label.renderOrder = 1;
      overviewStage.add(label);
      nameplates.push(material);
    }
    root.add(overviewStage);
  }

  // ---------------------------------------------------------------------------
  // CENTRAL ARCHITECTURAL HUB (Compact Sculpted Core at 0,0,0 — never cropped)
  // ---------------------------------------------------------------------------
  const coreGroup = new Group();
  root.add(coreGroup);

  const corePedestal = new Mesh(track(new CylinderGeometry(1.15, 1.35, 0.22, 8)), materials.plinthBase);
  corePedestal.position.y = 0.11;
  corePedestal.castShadow = true;
  corePedestal.receiveShadow = true;
  coreGroup.add(corePedestal);

  const coreCollar = new Mesh(track(new CylinderGeometry(0.76, 0.86, 0.14, 8)), materials.brushedMetal);
  coreCollar.position.y = 0.29;
  coreCollar.castShadow = true;
  coreGroup.add(coreCollar);

  const coreTower = new Mesh(track(new BoxGeometry(0.64, 1.15, 0.64)), materials.buildingDark);
  coreTower.position.y = 0.92;
  coreTower.castShadow = true;
  coreTower.receiveShadow = true;
  coreGroup.add(coreTower);

  const coreCap = new Mesh(track(new BoxGeometry(0.46, 0.08, 0.46)), materials.brushedMetal);
  coreCap.position.y = 1.53;
  coreGroup.add(coreCap);

  const coreRing = new Mesh(track(new TorusGeometry(1.08, 0.022, 8, 48)), materials.accentCore);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 0.82;
  coreGroup.add(coreRing);

  // ---------------------------------------------------------------------------
  // EXHIBIT 01: CITYFLOW COMMAND — LIVING SMART CITY (-4.7, 0, 2.5)
  // ---------------------------------------------------------------------------
  const cityGroup = new Group();
  cityGroup.position.set(...EXHIBITION_WORLD_POSITIONS.cityflow);
  cityGroup.userData.nodeId = 'cityflow';
  root.add(cityGroup);
  raycastTargets.push(cityGroup);

  // Two-tier solid exhibition plinth with recessed border bevel
  const cityBase = new Mesh(track(new BoxGeometry(5.15, 0.28, 5.15)), materials.plinthBase);
  cityBase.position.y = 0.14;
  cityBase.castShadow = true;
  cityBase.receiveShadow = true;
  cityGroup.add(cityBase);

  const cityRim = new Mesh(track(new BoxGeometry(4.96, 0.06, 4.96)), materials.plinthTrim);
  cityRim.position.y = 0.29;
  cityRim.receiveShadow = true;
  cityGroup.add(cityRim);

  const roadDeck = new Mesh(track(new BoxGeometry(4.68, 0.03, 4.68)), materials.roadAsphalt);
  roadDeck.position.y = 0.325;
  roadDeck.receiveShadow = true;
  cityGroup.add(roadDeck);

  // Highlighted Saturated Cyan Emergency Priority Corridor (clean #00E5FF, not washed white)
  const emergEastWest = new Mesh(track(new BoxGeometry(4.52, 0.016, 0.16)), materials.accentCityFlowEmergency);
  emergEastWest.position.set(0, 0.345, 0.0);
  cityGroup.add(emergEastWest);

  const emergNorthSouth = new Mesh(track(new BoxGeometry(0.16, 0.016, 2.3)), materials.accentCityFlowEmergency);
  emergNorthSouth.position.set(0.0, 0.345, 1.15);
  cityGroup.add(emergNorthSouth);

  // Secondary arterial road markings
  const lanePts: number[] = [];
  for (const offset of [-1.42, 1.42]) {
    lanePts.push(-2.25, 0.346, offset, 2.25, 0.346, offset);
    lanePts.push(offset, 0.346, -2.25, offset, 0.346, 2.25);
  }
  lanePts.push(0, 0.346, -2.25, 0, 0.346, -0.1);
  const laneGeo = track(new BufferGeometry());
  laneGeo.setAttribute('position', new BufferAttribute(new Float32Array(lanePts), 3));
  cityGroup.add(new LineSegments(laneGeo, materials.wireCityFlow));

  // Procedural multi-tier architectural buildings with facade bands & mechanical roof wells
  const blockCoords = [-1.92, -0.98, -0.58, 0.58, 0.98, 1.92];
  const lightSpecs: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  const midSpecs: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  const rooftopCaps: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
  const facadeBands: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];

  let seed = 41;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ix = 0; ix < blockCoords.length; ix++) {
    for (let iz = 0; iz < blockCoords.length; iz++) {
      const bx = blockCoords[ix];
      const bz = blockCoords[iz];
      // Clear central intersection plaza so the cyan anomaly ring is unmistakably visible
      if (Math.abs(bx) < 0.72 && Math.abs(bz) < 0.72) continue;
      const dist = Math.hypot(bx, bz);
      const heightProfile = Math.max(0.32, 1.56 - dist * 0.34);
      const sy = 0.28 + rand() * heightProfile * 0.94;
      const sx = 0.27 + rand() * 0.14;
      const sz = 0.27 + rand() * 0.14;
      const spec = { x: bx, z: bz, sx, sy, sz };

      if ((ix + iz) % 2 === 0) {
        lightSpecs.push(spec);
      } else {
        midSpecs.push(spec);
      }

      if (sy > 0.82) {
        rooftopCaps.push({ x: bx, y: 0.34 + sy + 0.04, z: bz, sx: sx * 0.56, sz: sz * 0.56 });
        // Architectural horizontal facade bands (2 levels on tall towers)
        facadeBands.push({ x: bx, y: 0.34 + sy * 0.45, z: bz, sx: sx + 0.018, sz: sz + 0.018 });
        facadeBands.push({ x: bx, y: 0.34 + sy * 0.76, z: bz, sx: sx + 0.018, sz: sz + 0.018 });
      }
    }
  }

  const lightBuildings = new InstancedMesh(unitBox, materials.buildingLight, lightSpecs.length);
  lightBuildings.castShadow = true;
  lightBuildings.receiveShadow = true;
  lightSpecs.forEach((b, i) => {
    dummy.position.set(b.x, 0.34 + b.sy / 2, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    lightBuildings.setMatrixAt(i, dummy.matrix);
  });
  lightBuildings.instanceMatrix.needsUpdate = true;
  cityGroup.add(lightBuildings);

  const midBuildings = new InstancedMesh(unitBox, materials.buildingMid, midSpecs.length);
  midBuildings.castShadow = true;
  midBuildings.receiveShadow = true;
  midSpecs.forEach((b, i) => {
    dummy.position.set(b.x, 0.34 + b.sy / 2, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    midBuildings.setMatrixAt(i, dummy.matrix);
  });
  midBuildings.instanceMatrix.needsUpdate = true;
  cityGroup.add(midBuildings);

  // Subtle recessed architectural facade bands on tall towers (1 draw call)
  const facadeBandMesh = new InstancedMesh(unitBox, materials.buildingDark, facadeBands.length);
  facadeBands.forEach((fb, i) => {
    dummy.position.set(fb.x, fb.y, fb.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(fb.sx, 0.045, fb.sz);
    dummy.updateMatrix();
    facadeBandMesh.setMatrixAt(i, dummy.matrix);
  });
  facadeBandMesh.instanceMatrix.needsUpdate = true;
  cityGroup.add(facadeBandMesh);

  // Brushed-metal mechanical penthouses on tall towers
  const capMesh = new InstancedMesh(unitBox, materials.brushedMetal, rooftopCaps.length);
  capMesh.castShadow = true;
  rooftopCaps.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.sx, 0.08, c.sz);
    dummy.updateMatrix();
    capMesh.setMatrixAt(i, dummy.matrix);
  });
  capMesh.instanceMatrix.needsUpdate = true;
  cityGroup.add(capMesh);

  // Moving cyan vehicles along arterial corridors
  const trafficSpecs: TrafficSpec[] = [];
  const roads = [-1.42, 0, 1.42];
  for (let i = 0; i < 20; i++) {
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const lane = roads[i % 3] + (i % 4 < 2 ? 0.08 : -0.08);
    trafficSpecs.push({
      axis,
      laneOffset: lane,
      dir: i % 4 < 2 ? 1 : -1,
      speed: 0.42 + (i % 4) * 0.11,
      phase: (i / 20) * 4.4,
      span: 2.15,
    });
  }
  const trafficMesh = new InstancedMesh(unitBox, materials.accentCityFlow, trafficSpecs.length);
  cityGroup.add(trafficMesh);

  // Prominent central intersection anomaly ring + stationary inner marker
  const anomalyCenterRing = new Mesh(track(new RingGeometry(0.16, 0.22, 32)), materials.accentCityFlow);
  anomalyCenterRing.rotation.x = -Math.PI / 2;
  anomalyCenterRing.position.set(0, 0.362, 0);
  cityGroup.add(anomalyCenterRing);

  const anomalyRing = new Mesh(track(new RingGeometry(0.28, 0.34, 32)), materials.accentCityFlowEmergency);
  anomalyRing.rotation.x = -Math.PI / 2;
  anomalyRing.position.set(0, 0.364, 0);
  cityGroup.add(anomalyRing);

  const routeMaterial = interactiveExhibits
    ? new MeshBasicMaterial({ color: '#00E5FF', toneMapped: false })
    : null;
  const incidentMaterial = interactiveExhibits
    ? new MeshBasicMaterial({ color: '#FFB450', toneMapped: false })
    : null;

  const createDemoRoute = (junctions: typeof CITY_FLOW_MAIN_ROUTE, material: MeshBasicMaterial) =>
    junctions.slice(1).map((end, index) => {
      const start = junctions[index];
      const worldX = (x: number) => x < 380 ? (x - 380) * 1.42 / 260 : (x - 380) * 1.42 / 300;
      const worldZ = (y: number) => (y - 240) * 1.42 / 120;
      const x = worldX(start.x);
      const z = worldZ(start.y);
      const dx = worldX(end.x) - x;
      const dz = worldZ(end.y) - z;
      const length = Math.hypot(dx, dz);
      const mesh = new Mesh(unitBox, material);
      mesh.rotation.y = Math.atan2(dx, dz);
      cityGroup.add(mesh);
      return { mesh, x, z, dx, dz, length };
    });

  const mainRoute = routeMaterial ? createDemoRoute(CITY_FLOW_MAIN_ROUTE, routeMaterial) : [];
  const bypassRoute = routeMaterial ? createDemoRoute(CITY_FLOW_BYPASS, routeMaterial) : [];
  const bypassLength = bypassRoute.reduce((length, segment) => length + segment.length, 0);
  let routeProgress = 0;

  const blockage = incidentMaterial
    ? new Mesh(track(new RingGeometry(0.23, 0.32, 32)), incidentMaterial)
    : null;
  if (blockage) {
    blockage.rotation.x = -Math.PI / 2;
    blockage.position.set(0, 0.41, 0);
    cityGroup.add(blockage);
    emergEastWest.visible = false;
    emergNorthSouth.visible = false;
    anomalyRing.visible = false;
    anomalyCenterRing.visible = false;
  }

  // ---------------------------------------------------------------------------
  // EXHIBIT 02: OPTITRIAGE — PHYSICAL SIGNAL LABORATORY (5.1, 0, 1.1)
  // ---------------------------------------------------------------------------
  const optiGroup = new Group();
  optiGroup.position.set(...EXHIBITION_WORLD_POSITIONS.optitriage);
  optiGroup.userData.nodeId = 'optitriage';
  root.add(optiGroup);
  raycastTargets.push(optiGroup);

  const optiBase = new Mesh(track(new CylinderGeometry(2.25, 2.42, 0.26, 8)), materials.plinthBase);
  optiBase.position.y = 0.13;
  optiBase.castShadow = true;
  optiBase.receiveShadow = true;
  optiGroup.add(optiBase);

  const optiDeck = new Mesh(track(new CylinderGeometry(2.08, 2.12, 0.06, 8)), materials.plinthTrim);
  optiDeck.position.y = 0.29;
  optiDeck.receiveShadow = true;
  optiGroup.add(optiDeck);

  // Central Physical Optical Sensing Turret (rPPG Camera / Optical Head)
  const sensorStand = new Mesh(track(new CylinderGeometry(0.44, 0.62, 0.38, 24)), materials.buildingDark);
  sensorStand.position.set(0, 0.51, 0.22);
  sensorStand.castShadow = true;
  optiGroup.add(sensorStand);

  const sensorHousing = new Mesh(track(new CylinderGeometry(0.4, 0.4, 0.44, 24)), materials.brushedMetal);
  sensorHousing.position.set(0, 0.9, 0.22);
  sensorHousing.castShadow = true;
  optiGroup.add(sensorHousing);

  const sensorLens = new Mesh(track(new CylinderGeometry(0.26, 0.26, 0.08, 24)), materials.lensGlass);
  sensorLens.position.set(0, 1.14, 0.22);
  optiGroup.add(sensorLens);

  const sensorApertureRing = new Mesh(track(new TorusGeometry(0.3, 0.028, 10, 36)), materials.accentOptiTriage);
  sensorApertureRing.rotation.x = Math.PI / 2;
  sensorApertureRing.position.set(0, 1.17, 0.22);
  optiGroup.add(sensorApertureRing);

  // Sculpted Multi-Part Signal-Processing Modules (4 radial hardware enclosures with ports & status bars)
  const stageChassis = new InstancedMesh(unitBox, materials.buildingDark, 4);
  const stageCaps = new InstancedMesh(unitBox, materials.buildingLight, 4);
  const stagePorts = new InstancedMesh(unitCyl, materials.brushedMetal, 4);
  const stageLeds = new InstancedMesh(unitBox, materials.accentOptiTriage, 4);
  stageChassis.castShadow = true;
  stageChassis.receiveShadow = true;
  stageCaps.castShadow = true;

  const moduleAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.18, Math.PI * 1.82];
  for (let i = 0; i < 4; i++) {
    const a = moduleAngles[i];
    const rx = Math.cos(a) * 1.38;
    const rz = Math.sin(a) * 1.38 + 0.1;

    // Lower anodized chassis
    dummy.position.set(rx, 0.44, rz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(0.6, 0.22, 0.46);
    dummy.updateMatrix();
    stageChassis.setMatrixAt(i, dummy.matrix);

    // Upper stepped brushed-slate housing cap
    dummy.position.set(rx, 0.59, rz);
    dummy.scale.set(0.48, 0.1, 0.36);
    dummy.updateMatrix();
    stageCaps.setMatrixAt(i, dummy.matrix);

    // Metallic connector port stub facing inward toward optical turret
    const px = Math.cos(a) * 1.05;
    const pz = Math.sin(a) * 1.05 + 0.1;
    dummy.position.set(px, 0.45, pz);
    dummy.rotation.set(0, -a, Math.PI / 2);
    dummy.scale.set(0.08, 0.16, 0.08);
    dummy.updateMatrix();
    stagePorts.setMatrixAt(i, dummy.matrix);

    // Restrained emerald status indicator strip on top cap
    dummy.position.set(rx, 0.65, rz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(0.32, 0.028, 0.06);
    dummy.updateMatrix();
    stageLeds.setMatrixAt(i, dummy.matrix);

    // Physical bus channel linking each processing module to central turret
    addBusChannel(
      optiGroup,
      new Vector3(rx * 0.72, 0, rz * 0.72),
      new Vector3(0, 0, 0.22),
      0.34,
      0.09,
      materials.accentOptiTriage
    );
  }
  stageChassis.instanceMatrix.needsUpdate = true;
  stageCaps.instanceMatrix.needsUpdate = true;
  stagePorts.instanceMatrix.needsUpdate = true;
  stageLeds.instanceMatrix.needsUpdate = true;
  optiGroup.add(stageChassis, stageCaps, stagePorts, stageLeds);

  // Physical Signal-Bridge Arm linking Optical Turret -> Oscilloscope Monitor
  const bridgePillar = new Mesh(track(new BoxGeometry(0.24, 0.85, 0.22)), materials.buildingDark);
  bridgePillar.position.set(0, 0.74, -0.96);
  bridgePillar.castShadow = true;
  optiGroup.add(bridgePillar);

  addBusChannel(
    optiGroup,
    new Vector3(0, 0, 0.22),
    new Vector3(0, 0, -0.92),
    0.36,
    0.14,
    materials.accentOptiTriage
  );

  // Architectural Oscilloscope Monitor Display
  const scopeFrame = new Mesh(track(new BoxGeometry(2.55, 0.98, 0.12)), materials.buildingDark);
  scopeFrame.position.set(0, 1.48, -0.96);
  scopeFrame.castShadow = true;
  optiGroup.add(scopeFrame);

  const scopeTrim = new Mesh(track(new BoxGeometry(2.62, 0.05, 0.14)), materials.brushedMetal);
  scopeTrim.position.set(0, 1.98, -0.96);
  optiGroup.add(scopeTrim);

  const scopeScreen = new Mesh(track(new BoxGeometry(2.36, 0.8, 0.04)), materials.roadAsphalt);
  scopeScreen.position.set(0, 1.48, -0.89);
  optiGroup.add(scopeScreen);

  // OptiTriage's synthetic optical pulse trace across the monitor.
  const waveSamples = OPTI_TRIAGE_TRACE_SAMPLES;
  const wavePositions = new Float32Array(waveSamples * 3);
  const waveGeo = track(new BufferGeometry());
  const waveAttr = new BufferAttribute(wavePositions, 3);
  waveGeo.setAttribute('position', waveAttr);
  const waveLine = new Line(waveGeo, materials.wireOptiTriage);
  waveLine.position.set(0, 1.48, -0.85);
  optiGroup.add(waveLine);

  const warningTrace = interactiveExhibits
    ? new LineBasicMaterial({ color: OPTI_TRIAGE_NOISE_COLOR, toneMapped: false })
    : null;
  const qualityLight = warningTrace && incidentMaterial
    ? new Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>(unitBox, materials.accentOptiTriage)
    : null;
  if (qualityLight) {
    qualityLight.position.set(0.98, 1.05, -0.88);
    qualityLight.scale.set(0.31, 0.045, 0.035);
    optiGroup.add(qualityLight);
  }

  // Restrained precision calibration ring hugging the turret base
  const optiCalRing = new Mesh(track(new TorusGeometry(0.84, 0.018, 8, 48)), materials.accentOptiTriage);
  optiCalRing.rotation.x = Math.PI / 2;
  optiCalRing.position.set(0, 0.72, 0.22);
  optiGroup.add(optiCalRing);

  // ---------------------------------------------------------------------------
  // EXHIBIT 03: SMART CLASSROOM — ENGINEERED EMBEDDED TESTBENCH (-0.2, 0, -5.5)
  // ---------------------------------------------------------------------------
  const roomGroup = new Group();
  roomGroup.position.set(...EXHIBITION_WORLD_POSITIONS['smart-classroom']);
  roomGroup.userData.nodeId = 'smart-classroom';
  root.add(roomGroup);
  raycastTargets.push(roomGroup);

  // Tightened industrial testbench chassis (eliminates empty corner tray margins)
  const roomBase = new Mesh(track(new BoxGeometry(3.85, 0.24, 2.85)), materials.plinthBase);
  roomBase.position.y = 0.12;
  roomBase.castShadow = true;
  roomBase.receiveShadow = true;
  roomGroup.add(roomBase);

  const roomTrim = new Mesh(track(new BoxGeometry(3.72, 0.05, 2.72)), materials.plinthTrim);
  roomTrim.position.y = 0.265;
  roomTrim.receiveShadow = true;
  roomGroup.add(roomTrim);

  // Recessed dark matte workbay inside the testbench
  const workBay = new Mesh(track(new BoxGeometry(3.46, 0.03, 2.46)), materials.roadAsphalt);
  workBay.position.y = 0.295;
  workBay.receiveShadow = true;
  roomGroup.add(workBay);

  // Recessed PCB Mounting Cradle + 4 Visible Copper Standoffs
  const pcbCradle = new Mesh(track(new BoxGeometry(1.88, 0.05, 1.26)), materials.buildingDark);
  pcbCradle.position.set(-0.35, 0.325, 0.22);
  pcbCradle.receiveShadow = true;
  roomGroup.add(pcbCradle);

  const standoffMesh = new InstancedMesh(unitCyl, materials.copperPin, 4);
  const standoffCoords: Array<[number, number]> = [
    [-1.18, -0.32],
    [0.48, -0.32],
    [-1.18, 0.76],
    [0.48, 0.76],
  ];
  standoffCoords.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.39, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.08, 0.12, 0.08);
    dummy.updateMatrix();
    standoffMesh.setMatrixAt(i, dummy.matrix);
  });
  standoffMesh.instanceMatrix.needsUpdate = true;
  roomGroup.add(standoffMesh);

  // Central Physical ESP32 Microcontroller Board mounted on standoffs
  const pcbBoard = new Mesh(track(new BoxGeometry(1.74, 0.08, 1.14)), materials.pcbSubstrate);
  pcbBoard.position.set(-0.35, 0.46, 0.22);
  pcbBoard.castShadow = true;
  pcbBoard.receiveShadow = true;
  roomGroup.add(pcbBoard);

  const rfShield = new Mesh(track(new BoxGeometry(0.66, 0.15, 0.6)), materials.brushedMetal);
  rfShield.position.set(-0.62, 0.57, 0.22);
  rfShield.castShadow = true;
  roomGroup.add(rfShield);

  const usbPort = new Mesh(track(new BoxGeometry(0.22, 0.11, 0.32)), materials.brushedMetal);
  usbPort.position.set(-1.14, 0.54, 0.22);
  usbPort.castShadow = true;
  roomGroup.add(usbPort);

  // Dual rows of metallic copper GPIO header pins (24 instanced pins)
  const pinMesh = new InstancedMesh(unitCyl, materials.copperPin, 24);
  for (let i = 0; i < 12; i++) {
    const px = -0.92 + i * 0.12;
    dummy.position.set(px, 0.53, -0.24);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.04, 0.12, 0.04);
    dummy.updateMatrix();
    pinMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 0.53, 0.68);
    dummy.updateMatrix();
    pinMesh.setMatrixAt(i + 12, dummy.matrix);
  }
  pinMesh.instanceMatrix.needsUpdate = true;
  roomGroup.add(pinMesh);

  // Physical DHT11 Sensor Module (rear-left)
  const dhtBody = new Mesh(track(new BoxGeometry(0.56, 0.48, 0.34)), materials.buildingLight);
  dhtBody.position.set(-1.28, 0.54, -0.82);
  dhtBody.castShadow = true;
  roomGroup.add(dhtBody);
  const dhtLed = new Mesh(track(new BoxGeometry(0.38, 0.06, 0.05)), materials.accentSmartClassroom);
  dhtLed.position.set(-1.28, 0.68, -0.64);
  roomGroup.add(dhtLed);

  // Physical LDR Light Sensor Module (rear-center)
  const ldrBase = new Mesh(track(new BoxGeometry(0.52, 0.22, 0.42)), materials.buildingMid);
  ldrBase.position.set(-0.22, 0.41, -0.84);
  ldrBase.castShadow = true;
  roomGroup.add(ldrBase);
  const ldrDome = new Mesh(track(new CylinderGeometry(0.15, 0.17, 0.13, 16)), materials.accentSmartClassroom);
  ldrDome.position.set(-0.22, 0.58, -0.84);
  roomGroup.add(ldrDome);

  // Physical L293D Dual H-Bridge Motor Driver IC (front-right)
  const l293dChip = new Mesh(track(new BoxGeometry(0.72, 0.18, 0.44)), materials.buildingDark);
  l293dChip.position.set(1.02, 0.39, 0.72);
  l293dChip.castShadow = true;
  roomGroup.add(l293dChip);
  const l293dStripe = new Mesh(track(new BoxGeometry(0.52, 0.03, 0.07)), materials.accentSmartClassroom);
  l293dStripe.position.set(1.02, 0.49, 0.72);
  roomGroup.add(l293dStripe);

  // Physical DC Motor / Fan Actuator (right-rear)
  const motorHousing = new Mesh(track(new CylinderGeometry(0.42, 0.46, 0.58, 20)), materials.brushedMetal);
  motorHousing.position.set(1.16, 0.59, -0.45);
  motorHousing.castShadow = true;
  roomGroup.add(motorHousing);

  const motorRing = new Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>(
    track(new TorusGeometry(0.49, 0.024, 8, 32)),
    materials.accentSmartClassroom
  );
  motorRing.rotation.x = Math.PI / 2;
  motorRing.position.set(1.16, 0.9, -0.45);
  roomGroup.add(motorRing);

  const fanRotor = new Group();
  fanRotor.position.set(1.16, 0.96, -0.45);
  fanRotor.add(new Mesh(track(new CylinderGeometry(0.13, 0.13, 0.11, 16)), materials.buildingDark));
  const blade1 = new Mesh(track(new BoxGeometry(0.9, 0.04, 0.15)), materials.buildingLight);
  blade1.castShadow = true;
  fanRotor.add(blade1);
  const blade2 = new Mesh(track(new BoxGeometry(0.15, 0.04, 0.9)), materials.buildingLight);
  blade2.castShadow = true;
  fanRotor.add(blade2);
  roomGroup.add(fanRotor);

  const buzzerLight = interactiveExhibits
    ? new MeshBasicMaterial({ color: CLASSROOM_ALERT_COLOR, toneMapped: false })
    : null;
  const motorLight = interactiveExhibits
    ? new MeshBasicMaterial({ color: CLASSROOM_MOTOR_COLOR, toneMapped: false })
    : null;
  const buzzerRing = buzzerLight
    ? new Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>(
        track(new TorusGeometry(0.22, 0.028, 8, 28)),
        materials.buildingMid
      )
    : null;
  if (buzzerRing) {
    const buzzer = new Mesh(track(new CylinderGeometry(0.23, 0.25, 0.16, 24)), materials.buildingDark);
    buzzer.position.set(-1.36, 0.43, 0.76);
    buzzer.castShadow = true;
    buzzerRing.position.set(-1.36, 0.53, 0.76);
    buzzerRing.rotation.x = Math.PI / 2;
    roomGroup.add(buzzer, buzzerRing);
  }

  // Physical 3D Extruded Bus Channels (replaces fragile 1px lines!)
  const busPaths: Array<[Vector3, Vector3, TracePulseSpec['circuit']]> = [
    [new Vector3(-1.28, 0, -0.65), new Vector3(-0.82, 0, -0.28), 'sensor'],
    [new Vector3(-0.22, 0, -0.63), new Vector3(-0.22, 0, -0.28), 'sensor'],
    [new Vector3(0.48, 0, 0.52), new Vector3(0.72, 0, 0.72), 'motor'],
    [new Vector3(1.16, 0, 0.52), new Vector3(1.16, 0, -0.05), 'motor'],
  ];
  if (interactiveExhibits) busPaths.push([
    new Vector3(-0.85, 0, 0.68), new Vector3(-1.36, 0, 0.76), 'buzzer',
  ]);
  const tracePulses: TracePulseSpec[] = [];
  const classroomRails = busPaths.map(([a, b, circuit], idx) => {
    const rail = addBusChannel(roomGroup, a, b, 0.33, 0.1, materials.accentSmartClassroom);
    tracePulses.push({ from: a, to: b, circuit, speed: 0.52 + idx * 0.08, phase: idx * 0.25 });
    tracePulses.push({ from: a, to: b, circuit, speed: 0.52 + idx * 0.08, phase: idx * 0.25 + 0.5 });
    return { rail, circuit };
  });

  const pulseMesh = new InstancedMesh(unitBox, materials.accentSmartClassroom, tracePulses.length);
  roomGroup.add(pulseMesh);

  scene.add(root);

  // ---------------------------------------------------------------------------
  // ANIMATION UPDATE (Zero per-frame allocations)
  // ---------------------------------------------------------------------------
  const update = (
    elapsed: number,
    dt: number,
    selectedNode: AtlasNodeId,
    hoveredNode: AtlasProjectNodeId | null,
    demos?: ExhibitDemos
  ) => {
    overviewStage.visible = selectedNode === 'overview';
    coreRing.rotation.z = elapsed * 0.22;

    // CityFlow moving vehicles + central anomaly pulse
    const demoFrame = demos ? CITY_FLOW_DEMO_FRAMES[demos.cityFlow] : undefined;
    const blocked = selectedNode === 'cityflow' && (demoFrame?.anomalyGlow ?? 0) > 0;
    for (let i = 0; i < trafficSpecs.length; i++) {
      const s = trafficSpecs[i];
      const pos = (((elapsed * s.speed + s.phase) % (s.span * 2)) - s.span) * s.dir;
      if (s.axis === 'x') {
        dummy.position.set(pos, 0.375, s.laneOffset);
        dummy.scale.set(0.18, 0.055, 0.07);
      } else {
        dummy.position.set(s.laneOffset, 0.375, pos);
        dummy.scale.set(0.07, 0.055, 0.18);
      }
      if (blocked && Math.abs(s.laneOffset) < 0.2) dummy.scale.setScalar(0);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trafficMesh.setMatrixAt(i, dummy.matrix);
    }
    trafficMesh.instanceMatrix.needsUpdate = true;

    const ringCycle = (elapsed * 0.55) % 1;
    const ringScale = 0.85 + ringCycle * 1.65;
    anomalyRing.scale.set(ringScale, ringScale, 1);

    if (blockage && demoFrame) {
      blockage.visible = blocked;
      for (const segment of mainRoute) {
        segment.mesh.visible = !blocked;
        segment.mesh.position.set(segment.x + segment.dx / 2, 0.36, segment.z + segment.dz / 2);
        segment.mesh.scale.set(0.10, 0.020, segment.length + 0.10);
      }

      const target = blocked ? demoFrame.aStarDrawProgress : 0;
      routeProgress = target === 0 ? 0 : Math.min(target, routeProgress + dt * 2.1);
      let remaining = routeProgress * bypassLength;
      for (const segment of bypassRoute) {
        const fraction = Math.min(1, remaining / segment.length);
        segment.mesh.visible = fraction > 0;
        segment.mesh.position.set(segment.x + segment.dx * fraction / 2, 0.37, segment.z + segment.dz * fraction / 2);
        segment.mesh.scale.set(0.13, 0.025, segment.length * fraction + 0.08);
        remaining = Math.max(0, remaining - segment.length);
      }
    }

    // The quality gate highlights interference while the optical input remains active.
    const noisy = selectedNode === 'optitriage' && demos?.optiTriageNoisy === true;
    optiCalRing.rotation.z = elapsed * 0.3;
    waveLine.material = noisy && warningTrace ? warningTrace : materials.wireOptiTriage;
    if (qualityLight && incidentMaterial) {
      qualityLight.material = noisy ? incidentMaterial : materials.accentOptiTriage;
    }
    for (let s = 0; s < waveSamples; s++) {
      const u = s / (waveSamples - 1);
      const idx = s * 3;
      wavePositions[idx] = (u - 0.5) * 2.18;
      wavePositions[idx + 1] = sampleOptiTriageTrace(u, elapsed, noisy);
      wavePositions[idx + 2] = 0;
    }
    waveAttr.needsUpdate = true;

    // The classroom actuators only run once their respective thresholds are met.
    const classroom = demos ? SMART_CLASSROOM_DEMO_FRAMES[demos.smartClassroom] : undefined;
    if (classroom && buzzerRing && buzzerLight && motorLight) {
      buzzerRing.material = classroom.isFireAlert ? buzzerLight : materials.buildingMid;
      motorRing.material = classroom.isMotorRunning ? motorLight : materials.brushedMetal;
      l293dStripe.material = classroom.isMotorRunning ? materials.accentSmartClassroom : materials.buildingMid;
      if (classroom.isMotorRunning) fanRotor.rotation.y += dt * 7.2;
      else fanRotor.rotation.y = 0;
      for (const { rail, circuit } of classroomRails) {
        rail.visible = circuit === 'sensor'
          || (circuit === 'buzzer' ? classroom.isFireAlert : classroom.isMotorRunning);
      }
    } else {
      fanRotor.rotation.y += dt * 3.2;
    }
    for (let i = 0; i < tracePulses.length; i++) {
      const p = tracePulses[i];
      const t = (elapsed * p.speed + p.phase) % 1;
      tempVec.lerpVectors(p.from, p.to, t);
      dummy.position.set(tempVec.x, 0.38, tempVec.z);
      dummy.rotation.set(0, 0, 0);
      const active = !classroom || (p.circuit === 'sensor'
        || (p.circuit === 'buzzer' ? classroom.isFireAlert : classroom.isMotorRunning));
      if (active) dummy.scale.set(0.085, 0.045, 0.085);
      else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      pulseMesh.setMatrixAt(i, dummy.matrix);
    }
    pulseMesh.instanceMatrix.needsUpdate = true;

    const targetScale = (id: AtlasProjectNodeId) =>
      selectedNode === id ? 1.025 : hoveredNode === id ? 1.012 : 1.0;
    const easeScale = (grp: Group, tgt: number) => {
      grp.scale.setScalar(grp.scale.x + (tgt - grp.scale.x) * 0.1);
    };
    easeScale(cityGroup, targetScale('cityflow'));
    easeScale(optiGroup, targetScale('optitriage'));
    easeScale(roomGroup, targetScale('smart-classroom'));
  };

  return {
    root,
    raycastTargets,
    update,
    dispose: () => {
      scene.remove(root);
      for (const g of geometries) g.dispose();
      for (const material of nameplates) {
        material.map?.dispose();
        material.dispose();
      }
      routeMaterial?.dispose();
      incidentMaterial?.dispose();
      warningTrace?.dispose();
      buzzerLight?.dispose();
      motorLight?.dispose();
    },
  };
}
