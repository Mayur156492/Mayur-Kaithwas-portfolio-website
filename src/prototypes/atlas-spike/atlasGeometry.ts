import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  EdgesGeometry,
  Group,
  InstancedMesh,
  Line,
  LineSegments,
  Matrix4,
  Mesh,
  Object3D,
  RingGeometry,
  TorusGeometry,
  Vector3,
  type Scene,
} from 'three';
import type { AtlasMaterialBundle } from './atlasMaterials';
import { ATLAS_NODES, type AtlasNodeId, type AtlasProjectNodeId } from './atlasTypes';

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

interface TrafficPacketSpec {
  axis: 'x' | 'z';
  laneOffset: number;
  direction: 1 | -1;
  speed: number;
  phase: number;
  span: number;
}

interface SensorPacketSpec {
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

  const trackGeo = <T extends BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };

  // ---------------------------------------------------------------------------
  // 1. BLUEPRINT COORDINATE GRID + ORBITAL GUIDES (1 draw call)
  // ---------------------------------------------------------------------------
  const gridPoints: number[] = [];
  const gridHalf = 11;
  const gridStep = 1.1;
  for (let i = -10; i <= 10; i++) {
    const pos = i * gridStep;
    gridPoints.push(-gridHalf, -0.02, pos, gridHalf, -0.02, pos);
    gridPoints.push(pos, -0.02, -gridHalf, pos, -0.02, gridHalf);
  }

  // Concentric blueprint calibration circles around the core
  const ringRadii = [2.2, 4.75, 7.6];
  const ringSegs = 72;
  for (const r of ringRadii) {
    for (let s = 0; s < ringSegs; s++) {
      const a0 = (s / ringSegs) * Math.PI * 2;
      const a1 = ((s + 1) / ringSegs) * Math.PI * 2;
      gridPoints.push(
        Math.cos(a0) * r,
        -0.01,
        Math.sin(a0) * r,
        Math.cos(a1) * r,
        -0.01,
        Math.sin(a1) * r
      );
    }
  }

  const gridGeo = trackGeo(new BufferGeometry());
  gridGeo.setAttribute('position', new BufferAttribute(new Float32Array(gridPoints), 3));
  const gridMesh = new LineSegments(gridGeo, materials.gridLine);
  root.add(gridMesh);

  // Structural conduits connecting central core to each project platform (1 draw call)
  const conduitPoints: number[] = [];
  const projectIds: AtlasProjectNodeId[] = ['cityflow', 'optitriage', 'smart-classroom'];
  for (const pid of projectIds) {
    const [tx, , tz] = ATLAS_NODES[pid].worldPosition;
    conduitPoints.push(0, 0.04, 0, tx, 0.04, tz);
    // Elevated secondary architectural sightline
    conduitPoints.push(0, 0.28, 0, tx * 0.55, 0.28, tz * 0.55);
  }
  const conduitGeo = trackGeo(new BufferGeometry());
  conduitGeo.setAttribute('position', new BufferAttribute(new Float32Array(conduitPoints), 3));
  const conduitLines = new LineSegments(conduitGeo, materials.gridAxisLine);
  root.add(conduitLines);

  // ---------------------------------------------------------------------------
  // 2. CENTRAL ARCHITECTURAL CORE (0, 0, 0)
  // ---------------------------------------------------------------------------
  const coreGroup = new Group();
  root.add(coreGroup);

  const coreBaseGeo = trackGeo(new CylinderGeometry(1.45, 1.65, 0.26, 8));
  const coreBase = new Mesh(coreBaseGeo, materials.obsidianPlinth);
  coreBase.position.y = 0.13;
  coreGroup.add(coreBase);

  const coreMonolithGeo = trackGeo(new BoxGeometry(0.95, 2.05, 0.95));
  const coreMonolith = new Mesh(coreMonolithGeo, materials.obsidianMass);
  coreMonolith.position.y = 1.28;
  coreGroup.add(coreMonolith);

  const coreEdgesGeo = trackGeo(new EdgesGeometry(coreMonolithGeo));
  const coreEdges = new LineSegments(coreEdgesGeo, materials.edgeCore);
  coreEdges.position.copy(coreMonolith.position);
  coreGroup.add(coreEdges);

  const coreOuterRingGeo = trackGeo(new TorusGeometry(1.72, 0.018, 6, 48));
  const coreOuterRing = new Mesh(coreOuterRingGeo, materials.pulseCore);
  coreOuterRing.rotation.x = Math.PI / 2;
  coreOuterRing.position.y = 0.95;
  coreGroup.add(coreOuterRing);

  const coreInnerRingGeo = trackGeo(new TorusGeometry(1.18, 0.014, 6, 36));
  const coreInnerRing = new Mesh(coreInnerRingGeo, materials.pulseCore);
  coreInnerRing.position.y = 1.55;
  coreGroup.add(coreInnerRing);

  // ---------------------------------------------------------------------------
  // 3. NODE 01: CITYFLOW COMMAND (-4.2, 0, 2.2) — CYAN #00E5FF
  // ---------------------------------------------------------------------------
  const cityFlowGroup = new Group();
  cityFlowGroup.position.set(...ATLAS_NODES.cityflow.worldPosition);
  cityFlowGroup.userData.nodeId = 'cityflow';
  root.add(cityFlowGroup);
  raycastTargets.push(cityFlowGroup);

  const cityPlinthGeo = trackGeo(new BoxGeometry(4.1, 0.24, 4.1));
  const cityPlinth = new Mesh(cityPlinthGeo, materials.obsidianPlinth);
  cityPlinth.position.y = 0.12;
  cityFlowGroup.add(cityPlinth);

  // Combined plinth perimeter + street corridor lines in 1 draw call
  const streetPts: number[] = [];
  const halfP = 2.05;
  const topY = 0.245;
  const botY = 0.005;
  // Top and bottom plinth perimeter + 4 corner verticals
  streetPts.push(
    -halfP, topY, -halfP, halfP, topY, -halfP,
    halfP, topY, -halfP, halfP, topY, halfP,
    halfP, topY, halfP, -halfP, topY, halfP,
    -halfP, topY, halfP, -halfP, topY, -halfP,
    -halfP, botY, -halfP, -halfP, topY, -halfP,
    halfP, botY, -halfP, halfP, topY, -halfP,
    halfP, botY, halfP, halfP, topY, halfP,
    -halfP, botY, halfP, -halfP, topY, halfP
  );
  const streetOffsets = [-1.2, 0, 1.2];
  for (const offset of streetOffsets) {
    streetPts.push(-1.92, 0.25, offset, 1.92, 0.25, offset);
    streetPts.push(offset, 0.25, -1.92, offset, 0.25, 1.92);
  }
  const streetGeo = trackGeo(new BufferGeometry());
  streetGeo.setAttribute('position', new BufferAttribute(new Float32Array(streetPts), 3));
  const streetLines = new LineSegments(streetGeo, materials.edgeCityFlow);
  cityFlowGroup.add(streetLines);

  // Instanced procedural isometric city buildings (1 draw call for 36 towers!)
  const unitBoxGeo = trackGeo(new BoxGeometry(1, 1, 1));
  const buildingSpecs: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
  const blockCoords = [-1.62, -0.78, -0.42, 0.42, 0.78, 1.62];
  let seed = 17;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ix = 0; ix < blockCoords.length; ix++) {
    for (let iz = 0; iz < blockCoords.length; iz++) {
      const bx = blockCoords[ix];
      const bz = blockCoords[iz];
      // Leave central intersection slightly open for the anomaly telemetry ring
      if (Math.abs(bx) < 0.5 && Math.abs(bz) < 0.5) continue;
      const r1 = nextRand();
      const r2 = nextRand();
      const distCenter = Math.hypot(bx, bz);
      const heightBias = Math.max(0.28, 1.35 - distCenter * 0.36);
      const sy = 0.24 + r1 * heightBias * 0.95;
      const sx = 0.22 + r2 * 0.14;
      const sz = 0.22 + nextRand() * 0.14;
      buildingSpecs.push({ x: bx, z: bz, sx, sy, sz });
    }
  }

  const cityBuildings = new InstancedMesh(
    unitBoxGeo,
    materials.obsidianElevated,
    buildingSpecs.length
  );
  const mat4 = new Matrix4();
  buildingSpecs.forEach((b, idx) => {
    dummy.position.set(b.x, 0.24 + b.sy / 2, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    mat4.copy(dummy.matrix);
    cityBuildings.setMatrixAt(idx, mat4);
  });
  cityBuildings.instanceMatrix.needsUpdate = true;
  cityFlowGroup.add(cityBuildings);

  // Instanced moving cyan traffic telemetry packets (1 draw call for 18 vehicles)
  const trafficSpecs: TrafficPacketSpec[] = [];
  for (let i = 0; i < 18; i++) {
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const laneIndex = i % 3;
    const laneOffset = streetOffsets[laneIndex] + (i % 4 < 2 ? 0.06 : -0.06);
    trafficSpecs.push({
      axis,
      laneOffset,
      direction: i % 4 < 2 ? 1 : -1,
      speed: 0.35 + (i % 5) * 0.09,
      phase: (i / 18) * 3.6,
      span: 1.85,
    });
  }
  const trafficPackets = new InstancedMesh(
    unitBoxGeo,
    materials.pulseCityFlow,
    trafficSpecs.length
  );
  cityFlowGroup.add(trafficPackets);

  // Subtle expanding anomaly ring at central intersection
  const anomalyRingGeo = trackGeo(new RingGeometry(0.22, 0.265, 32));
  const anomalyRing = new Mesh(anomalyRingGeo, materials.pulseCityFlow);
  anomalyRing.rotation.x = -Math.PI / 2;
  anomalyRing.position.set(0, 0.27, 0);
  cityFlowGroup.add(anomalyRing);

  // ---------------------------------------------------------------------------
  // 4. NODE 02: OPTITRIAGE (4.4, 0, 0.5) — EMERALD #34D399
  // ---------------------------------------------------------------------------
  const optiGroup = new Group();
  optiGroup.position.set(...ATLAS_NODES.optitriage.worldPosition);
  optiGroup.userData.nodeId = 'optitriage';
  root.add(optiGroup);
  raycastTargets.push(optiGroup);

  const optiPlinthGeo = trackGeo(new CylinderGeometry(1.9, 2.05, 0.22, 8));
  const optiPlinth = new Mesh(optiPlinthGeo, materials.obsidianPlinth);
  optiPlinth.position.y = 0.11;
  optiGroup.add(optiPlinth);

  const optiPlinthEdgesGeo = trackGeo(new EdgesGeometry(optiPlinthGeo));
  const optiPlinthEdges = new LineSegments(optiPlinthEdgesGeo, materials.edgeOptiTriage);
  optiPlinthEdges.position.y = 0.11;
  optiGroup.add(optiPlinthEdges);

  // Concentric precision signal rings
  const optiRing1Geo = trackGeo(new TorusGeometry(1.42, 0.02, 6, 48));
  const optiRing1 = new Mesh(optiRing1Geo, materials.pulseOptiTriage);
  optiRing1.rotation.x = Math.PI / 2;
  optiRing1.position.y = 0.85;
  optiGroup.add(optiRing1);

  const optiRing2Geo = trackGeo(new TorusGeometry(1.02, 0.018, 6, 40));
  const optiRing2 = new Mesh(optiRing2Geo, materials.pulseOptiTriage);
  optiRing2.position.y = 1.15;
  optiGroup.add(optiRing2);

  // Structured triage pipeline slats (1 draw call for 12 instanced processing tiers)
  const pipelineCount = 12;
  const pipelineMesh = new InstancedMesh(unitBoxGeo, materials.obsidianElevated, pipelineCount);
  optiGroup.add(pipelineMesh);

  // Live 3D emerald ECG / triage waveform (pre-allocated Float32Array, updated in-place)
  const waveSamples = 48;
  const wavePositions = new Float32Array(waveSamples * 3);
  const waveGeo = trackGeo(new BufferGeometry());
  const waveAttr = new BufferAttribute(wavePositions, 3);
  waveGeo.setAttribute('position', waveAttr);
  const waveLine = new Line(waveGeo, materials.waveformOptiTriage);
  waveLine.position.y = 1.55;
  optiGroup.add(waveLine);

  // ---------------------------------------------------------------------------
  // 5. NODE 03: SMART CLASSROOM (-0.8, 0, -4.5) — AMBER #F59E0B
  // ---------------------------------------------------------------------------
  const classroomGroup = new Group();
  classroomGroup.position.set(...ATLAS_NODES['smart-classroom'].worldPosition);
  classroomGroup.userData.nodeId = 'smart-classroom';
  root.add(classroomGroup);
  raycastTargets.push(classroomGroup);

  const roomSlabGeo = trackGeo(new BoxGeometry(3.8, 0.2, 3.0));
  const roomSlab = new Mesh(roomSlabGeo, materials.obsidianPlinth);
  roomSlab.position.y = 0.1;
  classroomGroup.add(roomSlab);

  // Open architectural ceiling truss frame
  const trussGeo = trackGeo(new BoxGeometry(3.55, 1.45, 2.75));
  const trussEdgesGeo = trackGeo(new EdgesGeometry(trussGeo));
  const trussFrame = new LineSegments(trussEdgesGeo, materials.edgeSmartClassroom);
  trussFrame.position.y = 0.94;
  classroomGroup.add(trussFrame);

  // Central ESP32 controller hub
  const hubGeo = trackGeo(new BoxGeometry(0.62, 0.42, 0.62));
  const hubMesh = new Mesh(hubGeo, materials.obsidianElevated);
  hubMesh.position.set(0, 0.41, 0);
  classroomGroup.add(hubMesh);

  // 16 instanced ceiling/perimeter IoT sensor nodes (1 draw call)
  const sensorCoords: Vector3[] = [];
  const sxGrid = [-1.45, -0.48, 0.48, 1.45];
  const szGrid = [-1.1, -0.36, 0.36, 1.1];
  for (const sx of sxGrid) {
    for (const sz of szGrid) {
      sensorCoords.push(new Vector3(sx, 1.62, sz));
    }
  }

  const sensorMesh = new InstancedMesh(unitBoxGeo, materials.pulseSmartClassroom, sensorCoords.length);
  sensorCoords.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.11, 0.08, 0.11);
    dummy.updateMatrix();
    sensorMesh.setMatrixAt(idx, dummy.matrix);
  });
  sensorMesh.instanceMatrix.needsUpdate = true;
  classroomGroup.add(sensorMesh);

  // Amber signal links connecting perimeter sensors to controller hub (1 draw call)
  const linkPts: number[] = [];
  const hubCenter = new Vector3(0, 0.56, 0);
  const sensorPackets: SensorPacketSpec[] = [];
  sensorCoords.forEach((pos, idx) => {
    if (idx % 2 === 0) {
      linkPts.push(pos.x, pos.y, pos.z, hubCenter.x, hubCenter.y, hubCenter.z);
      sensorPackets.push({
        from: pos,
        to: hubCenter,
        speed: 0.42 + (idx % 3) * 0.14,
        phase: idx * 0.27,
      });
    }
  });
  const linkGeo = trackGeo(new BufferGeometry());
  linkGeo.setAttribute('position', new BufferAttribute(new Float32Array(linkPts), 3));
  const sensorLinks = new LineSegments(linkGeo, materials.edgeSmartClassroom);
  classroomGroup.add(sensorLinks);

  // 8 instanced amber telemetry packets traveling along sensor links (1 draw call)
  const packetMesh = new InstancedMesh(
    unitBoxGeo,
    materials.pulseSmartClassroom,
    sensorPackets.length
  );
  classroomGroup.add(packetMesh);

  scene.add(root);

  // ---------------------------------------------------------------------------
  // ANIMATION UPDATE (Zero per-frame allocations)
  // ---------------------------------------------------------------------------
  const update = (
    elapsed: number,
    _dt: number,
    selectedNode: AtlasNodeId,
    hoveredNode: AtlasProjectNodeId | null
  ) => {
    // 1. Core subtle harmonic rotation
    coreOuterRing.rotation.z = elapsed * 0.18;
    coreInnerRing.rotation.y = -elapsed * 0.32;
    coreInnerRing.rotation.x = Math.PI * 0.28 + Math.sin(elapsed * 0.45) * 0.12;

    // 2. CityFlow moving traffic packets + anomaly pulse
    for (let i = 0; i < trafficSpecs.length; i++) {
      const spec = trafficSpecs[i];
      const raw = ((elapsed * spec.speed + spec.phase) % (spec.span * 2)) - spec.span;
      const posAlong = raw * spec.direction;
      if (spec.axis === 'x') {
        dummy.position.set(posAlong, 0.285, spec.laneOffset);
        dummy.scale.set(0.16, 0.045, 0.055);
      } else {
        dummy.position.set(spec.laneOffset, 0.285, posAlong);
        dummy.scale.set(0.055, 0.045, 0.16);
      }
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trafficPackets.setMatrixAt(i, dummy.matrix);
    }
    trafficPackets.instanceMatrix.needsUpdate = true;

    const anomalyCycle = (elapsed * 0.55) % 1;
    const ringScale = 0.75 + anomalyCycle * 2.1;
    anomalyRing.scale.set(ringScale, ringScale, 1);

    // 3. OptiTriage concentric rings + stacked pipeline + live waveform
    optiRing1.rotation.z = elapsed * 0.26;
    optiRing2.rotation.y = elapsed * 0.44;
    optiRing2.rotation.x = Math.PI * 0.34 + Math.cos(elapsed * 0.5) * 0.16;

    for (let i = 0; i < pipelineCount; i++) {
      const angle = (i / pipelineCount) * Math.PI * 2 + elapsed * 0.14;
      const radius = 0.55;
      const lift = 0.38 + (i % 4) * 0.16 + Math.sin(elapsed * 1.4 + i * 0.65) * 0.04;
      dummy.position.set(Math.cos(angle) * radius, lift, Math.sin(angle) * radius);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(0.24, 0.07, 0.12);
      dummy.updateMatrix();
      pipelineMesh.setMatrixAt(i, dummy.matrix);
    }
    pipelineMesh.instanceMatrix.needsUpdate = true;

    // Update 3D triage ECG waveform in-place
    for (let s = 0; s < waveSamples; s++) {
      const tNorm = s / (waveSamples - 1);
      const x = (tNorm - 0.5) * 2.5;
      const phase = (tNorm * 2.0 - elapsed * 0.55) % 1;
      const wrapped = phase < 0 ? phase + 1 : phase;
      let y = 0;
      if (wrapped > 0.42 && wrapped < 0.47) {
        y = -0.1;
      } else if (wrapped >= 0.47 && wrapped < 0.52) {
        y = 0.38 * Math.sin(((wrapped - 0.47) / 0.05) * Math.PI);
      } else if (wrapped >= 0.52 && wrapped < 0.57) {
        y = -0.14;
      } else {
        y = Math.sin(tNorm * Math.PI * 6 + elapsed * 1.8) * 0.025;
      }
      const idx = s * 3;
      wavePositions[idx] = x;
      wavePositions[idx + 1] = y;
      wavePositions[idx + 2] = 0;
    }
    waveAttr.needsUpdate = true;

    // 4. Smart Classroom sensor-to-hub telemetry packets
    for (let i = 0; i < sensorPackets.length; i++) {
      const pkt = sensorPackets[i];
      const t = (elapsed * pkt.speed + pkt.phase) % 1;
      tempVec.lerpVectors(pkt.from, pkt.to, t);
      dummy.position.copy(tempVec);
      dummy.rotation.set(0, elapsed + i, 0);
      dummy.scale.set(0.07, 0.07, 0.07);
      dummy.updateMatrix();
      packetMesh.setMatrixAt(i, dummy.matrix);
    }
    packetMesh.instanceMatrix.needsUpdate = true;

    // 5. Subtle highlight response for selected / hovered node
    const highlightScale = (id: AtlasProjectNodeId) => {
      if (selectedNode === id) return 1.035;
      if (hoveredNode === id) return 1.02;
      return 1.0;
    };
    const lerpS = (grp: Group, target: number) => {
      const next = grp.scale.x + (target - grp.scale.x) * 0.1;
      grp.scale.setScalar(next);
    };
    lerpS(cityFlowGroup, highlightScale('cityflow'));
    lerpS(optiGroup, highlightScale('optitriage'));
    lerpS(classroomGroup, highlightScale('smart-classroom'));

    // Edge opacity emphasis for active node
    materials.edgeCityFlow.opacity =
      selectedNode === 'cityflow' || hoveredNode === 'cityflow' ? 1.0 : 0.72;
    materials.edgeOptiTriage.opacity =
      selectedNode === 'optitriage' || hoveredNode === 'optitriage' ? 1.0 : 0.72;
    materials.edgeSmartClassroom.opacity =
      selectedNode === 'smart-classroom' || hoveredNode === 'smart-classroom' ? 1.0 : 0.72;
  };

  return {
    root,
    raycastTargets,
    update,
    dispose: () => {
      scene.remove(root);
      for (const geo of geometries) {
        geo.dispose();
      }
    },
  };
}
