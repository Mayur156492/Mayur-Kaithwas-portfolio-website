import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Line,
  LineSegments,
  Mesh,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  TorusGeometry,
  Vector3,
  type Scene,
} from 'three';
import type { AtlasMaterialBundle } from './atlasMaterials';
import type { AtlasNodeId, AtlasProjectNodeId } from './atlasTypes';

export interface AtlasCameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  lightPos: [number, number, number];
  accentHex: string;
}

export const ATLAS_WORLD_POSITIONS: Record<AtlasProjectNodeId, [number, number, number]> = {
  cityflow: [-4.7, 0, 2.5],
  optitriage: [5.1, 0, 1.1],
  'smart-classroom': [-0.2, 0, -5.5],
};

export const ATLAS_CAMERAS: Record<AtlasNodeId, AtlasCameraPreset> = {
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

export interface AtlasSceneGraph {
  root: Group;
  raycastTargets: Object3D[];
  update: (
    elapsed: number,
    dt: number,
    selectedNode: AtlasNodeId,
    hoveredNode: AtlasProjectNodeId | null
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
}

export function buildAtlasSceneGraph(
  scene: Scene,
  materials: AtlasMaterialBundle
): AtlasSceneGraph {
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

  const addBusChannel = (
    parent: Group,
    a: Vector3,
    b: Vector3,
    y: number,
    width: number,
    railMat: typeof materials.accentSmartClassroom
  ) => {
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
  };

  // ---------------------------------------------------------------------------
  // 0. MATTE EXHIBITION FLOOR + RESTRAINED TECHNICAL GRID
  // ---------------------------------------------------------------------------
  const floor = new Mesh(track(new PlaneGeometry(42, 42)), materials.floorMatte);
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

  const conduitPts: number[] = [];
  for (const pid of ['cityflow', 'optitriage', 'smart-classroom'] as const) {
    const [tx, , tz] = ATLAS_WORLD_POSITIONS[pid];
    conduitPts.push(0, 0.03, 0, tx, 0.03, tz);
  }
  const conduitGeo = track(new BufferGeometry());
  conduitGeo.setAttribute('position', new BufferAttribute(new Float32Array(conduitPts), 3));
  root.add(new LineSegments(conduitGeo, materials.conduitLine));

  // ---------------------------------------------------------------------------
  // CENTRAL ARCHITECTURAL HUB (0, 0, 0)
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
  // EXHIBIT 01: CITYFLOW COMMAND — LIVING SMART CITY
  // ---------------------------------------------------------------------------
  const cityGroup = new Group();
  cityGroup.position.set(...ATLAS_WORLD_POSITIONS.cityflow);
  cityGroup.userData.nodeId = 'cityflow';
  root.add(cityGroup);
  raycastTargets.push(cityGroup);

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

  const emergEastWest = new Mesh(track(new BoxGeometry(4.52, 0.016, 0.16)), materials.accentCityFlowEmergency);
  emergEastWest.position.set(0, 0.345, 0.0);
  cityGroup.add(emergEastWest);

  const emergNorthSouth = new Mesh(track(new BoxGeometry(0.16, 0.016, 2.3)), materials.accentCityFlowEmergency);
  emergNorthSouth.position.set(0.0, 0.345, 1.15);
  cityGroup.add(emergNorthSouth);

  const lanePts: number[] = [];
  for (const offset of [-1.42, 1.42]) {
    lanePts.push(-2.25, 0.346, offset, 2.25, 0.346, offset);
    lanePts.push(offset, 0.346, -2.25, offset, 0.346, 2.25);
  }
  lanePts.push(0, 0.346, -2.25, 0, 0.346, -0.1);
  const laneGeo = track(new BufferGeometry());
  laneGeo.setAttribute('position', new BufferAttribute(new Float32Array(lanePts), 3));
  cityGroup.add(new LineSegments(laneGeo, materials.wireCityFlow));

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
      if (Math.abs(bx) < 0.72 && Math.abs(bz) < 0.72) continue;
      const dist = Math.hypot(bx, bz);
      const heightProfile = Math.max(0.32, 1.56 - dist * 0.34);
      const sy = 0.28 + rand() * heightProfile * 0.94;
      const sx = 0.27 + rand() * 0.14;
      const sz = 0.27 + rand() * 0.14;
      const spec = { x: bx, z: bz, sx, sy, sz };

      if ((ix + iz) % 2 === 0) lightSpecs.push(spec);
      else midSpecs.push(spec);

      if (sy > 0.82) {
        rooftopCaps.push({ x: bx, y: 0.34 + sy + 0.04, z: bz, sx: sx * 0.56, sz: sz * 0.56 });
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

  const anomalyCenterRing = new Mesh(track(new RingGeometry(0.16, 0.22, 32)), materials.accentCityFlow);
  anomalyCenterRing.rotation.x = -Math.PI / 2;
  anomalyCenterRing.position.set(0, 0.362, 0);
  cityGroup.add(anomalyCenterRing);

  const anomalyRing = new Mesh(track(new RingGeometry(0.28, 0.34, 32)), materials.accentCityFlowEmergency);
  anomalyRing.rotation.x = -Math.PI / 2;
  anomalyRing.position.set(0, 0.364, 0);
  cityGroup.add(anomalyRing);

  // ---------------------------------------------------------------------------
  // EXHIBIT 02: OPTITRIAGE — PHYSICAL SIGNAL LABORATORY
  // ---------------------------------------------------------------------------
  const optiGroup = new Group();
  optiGroup.position.set(...ATLAS_WORLD_POSITIONS.optitriage);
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

    dummy.position.set(rx, 0.44, rz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(0.6, 0.22, 0.46);
    dummy.updateMatrix();
    stageChassis.setMatrixAt(i, dummy.matrix);

    dummy.position.set(rx, 0.59, rz);
    dummy.scale.set(0.48, 0.1, 0.36);
    dummy.updateMatrix();
    stageCaps.setMatrixAt(i, dummy.matrix);

    const px = Math.cos(a) * 1.05;
    const pz = Math.sin(a) * 1.05 + 0.1;
    dummy.position.set(px, 0.45, pz);
    dummy.rotation.set(0, -a, Math.PI / 2);
    dummy.scale.set(0.08, 0.16, 0.08);
    dummy.updateMatrix();
    stagePorts.setMatrixAt(i, dummy.matrix);

    dummy.position.set(rx, 0.65, rz);
    dummy.rotation.set(0, -a, 0);
    dummy.scale.set(0.32, 0.028, 0.06);
    dummy.updateMatrix();
    stageLeds.setMatrixAt(i, dummy.matrix);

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

  const waveSamples = 56;
  const wavePositions = new Float32Array(waveSamples * 3);
  const waveGeo = track(new BufferGeometry());
  const waveAttr = new BufferAttribute(wavePositions, 3);
  waveGeo.setAttribute('position', waveAttr);
  const waveLine = new Line(waveGeo, materials.wireOptiTriage);
  waveLine.position.set(0, 1.48, -0.85);
  optiGroup.add(waveLine);

  const optiCalRing = new Mesh(track(new TorusGeometry(0.84, 0.018, 8, 48)), materials.accentOptiTriage);
  optiCalRing.rotation.x = Math.PI / 2;
  optiCalRing.position.set(0, 0.72, 0.22);
  optiGroup.add(optiCalRing);

  // ---------------------------------------------------------------------------
  // EXHIBIT 03: SMART CLASSROOM — ENGINEERED EMBEDDED TESTBENCH
  // ---------------------------------------------------------------------------
  const roomGroup = new Group();
  roomGroup.position.set(...ATLAS_WORLD_POSITIONS['smart-classroom']);
  roomGroup.userData.nodeId = 'smart-classroom';
  root.add(roomGroup);
  raycastTargets.push(roomGroup);

  const roomBase = new Mesh(track(new BoxGeometry(3.85, 0.24, 2.85)), materials.plinthBase);
  roomBase.position.y = 0.12;
  roomBase.castShadow = true;
  roomBase.receiveShadow = true;
  roomGroup.add(roomBase);

  const roomTrim = new Mesh(track(new BoxGeometry(3.72, 0.05, 2.72)), materials.plinthTrim);
  roomTrim.position.y = 0.265;
  roomTrim.receiveShadow = true;
  roomGroup.add(roomTrim);

  const workBay = new Mesh(track(new BoxGeometry(3.46, 0.03, 2.46)), materials.roadAsphalt);
  workBay.position.y = 0.295;
  workBay.receiveShadow = true;
  roomGroup.add(workBay);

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

  const dhtBody = new Mesh(track(new BoxGeometry(0.56, 0.48, 0.34)), materials.buildingLight);
  dhtBody.position.set(-1.28, 0.54, -0.82);
  dhtBody.castShadow = true;
  roomGroup.add(dhtBody);
  const dhtLed = new Mesh(track(new BoxGeometry(0.38, 0.06, 0.05)), materials.accentSmartClassroom);
  dhtLed.position.set(-1.28, 0.68, -0.64);
  roomGroup.add(dhtLed);

  const ldrBase = new Mesh(track(new BoxGeometry(0.52, 0.22, 0.42)), materials.buildingMid);
  ldrBase.position.set(-0.22, 0.41, -0.84);
  ldrBase.castShadow = true;
  roomGroup.add(ldrBase);
  const ldrDome = new Mesh(track(new CylinderGeometry(0.15, 0.17, 0.13, 16)), materials.accentSmartClassroom);
  ldrDome.position.set(-0.22, 0.58, -0.84);
  roomGroup.add(ldrDome);

  const l293dChip = new Mesh(track(new BoxGeometry(0.72, 0.18, 0.44)), materials.buildingDark);
  l293dChip.position.set(1.02, 0.39, 0.72);
  l293dChip.castShadow = true;
  roomGroup.add(l293dChip);
  const l293dStripe = new Mesh(track(new BoxGeometry(0.52, 0.03, 0.07)), materials.accentSmartClassroom);
  l293dStripe.position.set(1.02, 0.49, 0.72);
  roomGroup.add(l293dStripe);

  const motorHousing = new Mesh(track(new CylinderGeometry(0.42, 0.46, 0.58, 20)), materials.brushedMetal);
  motorHousing.position.set(1.16, 0.59, -0.45);
  motorHousing.castShadow = true;
  roomGroup.add(motorHousing);

  const motorRing = new Mesh(track(new TorusGeometry(0.49, 0.024, 8, 32)), materials.accentSmartClassroom);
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

  const busPaths: Array<[Vector3, Vector3]> = [
    [new Vector3(-1.28, 0, -0.65), new Vector3(-0.82, 0, -0.28)],
    [new Vector3(-0.22, 0, -0.63), new Vector3(-0.22, 0, -0.28)],
    [new Vector3(0.48, 0, 0.52), new Vector3(0.72, 0, 0.72)],
    [new Vector3(1.16, 0, 0.52), new Vector3(1.16, 0, -0.05)],
  ];
  const tracePulses: TracePulseSpec[] = [];
  busPaths.forEach(([a, b], idx) => {
    addBusChannel(roomGroup, a, b, 0.33, 0.1, materials.accentSmartClassroom);
    tracePulses.push({ from: a, to: b, speed: 0.52 + idx * 0.08, phase: idx * 0.25 });
    tracePulses.push({ from: a, to: b, speed: 0.52 + idx * 0.08, phase: idx * 0.25 + 0.5 });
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
    hoveredNode: AtlasProjectNodeId | null
  ) => {
    coreRing.rotation.z = elapsed * 0.22;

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
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trafficMesh.setMatrixAt(i, dummy.matrix);
    }
    trafficMesh.instanceMatrix.needsUpdate = true;

    const ringCycle = (elapsed * 0.55) % 1;
    const ringScale = 0.85 + ringCycle * 1.65;
    anomalyRing.scale.set(ringScale, ringScale, 1);

    optiCalRing.rotation.z = elapsed * 0.3;
    for (let s = 0; s < waveSamples; s++) {
      const u = s / (waveSamples - 1);
      const x = (u - 0.5) * 2.18;
      const phase = (u * 2.1 - elapsed * 0.6) % 1;
      const w = phase < 0 ? phase + 1 : phase;
      let y = 0;
      if (w > 0.42 && w < 0.46) y = -0.09;
      else if (w >= 0.46 && w < 0.51) y = 0.31 * Math.sin(((w - 0.46) / 0.05) * Math.PI);
      else if (w >= 0.51 && w < 0.55) y = -0.13;
      else y = Math.sin(u * Math.PI * 8 + elapsed * 2.0) * 0.025;
      const idx = s * 3;
      wavePositions[idx] = x;
      wavePositions[idx + 1] = y;
      wavePositions[idx + 2] = 0;
    }
    waveAttr.needsUpdate = true;

    fanRotor.rotation.y += dt * 3.2;
    for (let i = 0; i < tracePulses.length; i++) {
      const p = tracePulses[i];
      const t = (elapsed * p.speed + p.phase) % 1;
      tempVec.lerpVectors(p.from, p.to, t);
      dummy.position.set(tempVec.x, 0.38, tempVec.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.085, 0.045, 0.085);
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
    },
  };
}
