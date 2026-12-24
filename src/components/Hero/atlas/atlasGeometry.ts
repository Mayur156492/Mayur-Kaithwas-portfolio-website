import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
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
import { ATLAS_NODES, ATLAS_PROJECT_ORDER } from './atlasData';
import type { AtlasMaterialBundle } from './atlasMaterials';
import type { AtlasNodeId, AtlasProjectNodeId } from './atlasTypes';
import {
  CITY_FLOW_BYPASS,
  CITY_FLOW_DEMO_FRAMES,
  CITY_FLOW_MAIN_ROUTE,
} from './cityFlowDemo';
import type { ExhibitDemos } from './exhibitDemos';
import {
  OPTI_TRIAGE_NOISE_COLOR,
  OPTI_TRIAGE_TRACE_SAMPLES,
  sampleOptiTriageTrace,
} from './optiTriageDemo';
import {
  CLASSROOM_ALERT_COLOR,
  CLASSROOM_MOTOR_COLOR,
  SMART_CLASSROOM_DEMO_FRAMES,
} from './smartClassroomDemo';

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
    position: [-0.75, 17.0, 11.4],
    target: [-0.25, 0.15, -0.7],
    lightPos: [0, 4.2, 0],
    accentHex: '#6C8CFF',
  },
  cityflow: {
    position: [-9.0, 9.2, 9.6],
    target: [-4.9, 0.36, 2.72],
    lightPos: [-4.7, 3.4, 2.5],
    accentHex: '#00E5FF',
  },
  optitriage: {
    position: [7.85, 4.7, 7.5],
    target: [5.1, 0.86, 1.04],
    lightPos: [5.1, 3.2, 1.1],
    accentHex: '#34D399',
  },
  'smart-classroom': {
    position: [0.25, 4.75, -0.15],
    target: [-0.2, 0.52, -5.46],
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
    hoveredNode: AtlasProjectNodeId | null,
    demos?: ExhibitDemos,
    introProgress?: number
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
    railMat: MeshStandardMaterial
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
    sleeve.receiveShadow = true;
    parent.add(sleeve);

    const rail = new Mesh(track(new BoxGeometry(width * 0.36, 0.018, len * 0.96)), railMat);
    rail.position.set(mx, y + 0.028, mz);
    rail.rotation.y = angle;
    parent.add(rail);
    return { sleeve, rail, a, b, y };
  };

  // ---------------------------------------------------------------------------
  // 0. MATTE EXHIBITION FLOOR + RESTRAINED GRID + UNIFIED OVERVIEW PLATFORM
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
  const floorGrid = new LineSegments(gridGeo, materials.gridLine);
  root.add(floorGrid);

  const conduitPts: number[] = [];
  for (const pid of ATLAS_PROJECT_ORDER) {
    const [tx, , tz] = ATLAS_WORLD_POSITIONS[pid];
    conduitPts.push(0, 0.03, 0, tx, 0.03, tz);
  }
  const conduitGeo = track(new BufferGeometry());
  conduitGeo.setAttribute('position', new BufferAttribute(new Float32Array(conduitPts), 3));
  const floorConduits = new LineSegments(conduitGeo, materials.conduitLine);
  root.add(floorConduits);

  // Unified exhibition stage: vignetted brushed-graphite surface with etched calibration
  // rings, sector markers (01-03), baked contact shadows, conduits, and minimal callout pins.
  const overviewStage = new Group();
  const nameplates: SpriteMaterial[] = [];
  const pinLineMaterials: LineBasicMaterial[] = [];
  const overviewTextures: CanvasTexture[] = [];
  const overviewMaterials: Array<MeshStandardMaterial | MeshBasicMaterial | LineBasicMaterial> = [];

  const stageW = 18.4;
  const stageD = 15.6;
  const stageCenterX = -0.18;
  const stageCenterZ = -0.94;

  const createStageSurfaceTexture = (): CanvasTexture | null => {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const toPxX = (wx: number) => ((wx - stageCenterX) / stageW + 0.5) * size;
    const toPxY = (wz: number) => ((wz - stageCenterZ) / stageD + 0.5) * size;
    const hubX = toPxX(0);
    const hubY = toPxY(0);

    // 1. Rich brushed-graphite diagonal studio sheen (strong specular highlight near bottom-right)
    const baseGrad = ctx.createLinearGradient(size * 0.1, size * 0.05, size * 0.92, size * 0.95);
    baseGrad.addColorStop(0, '#0E131D');
    baseGrad.addColorStop(0.38, '#171E2C');
    baseGrad.addColorStop(0.68, '#283244');
    baseGrad.addColorStop(0.84, '#3F4B60');
    baseGrad.addColorStop(1, '#111622');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Soft studio specular pool near bottom-right brushed surface
    const sheenPool = ctx.createRadialGradient(
      size * 0.76,
      size * 0.78,
      size * 0.02,
      size * 0.72,
      size * 0.74,
      size * 0.34
    );
    sheenPool.addColorStop(0, 'rgba(220, 232, 250, 0.24)');
    sheenPool.addColorStop(0.5, 'rgba(180, 198, 224, 0.08)');
    sheenPool.addColorStop(1, 'rgba(180, 198, 224, 0)');
    ctx.fillStyle = sheenPool;
    ctx.fillRect(0, 0, size, size);

    // Subtle directional brushed aluminum micro-grain
    ctx.strokeStyle = 'rgba(235, 244, 255, 0.028)';
    ctx.lineWidth = 1;
    for (let y = 0; y < size; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // 2. Subtle architectural blueprint grid
    ctx.strokeStyle = 'rgba(130, 154, 196, 0.09)';
    ctx.lineWidth = 1;
    const gridStep = size / 16;
    for (let i = 1; i < 16; i++) {
      const p = i * gridStep;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // 3. Etched concentric calibration rings centered on the hub
    const ringRadii = [115, 225, 345];
    for (let i = 0; i < ringRadii.length; i++) {
      ctx.beginPath();
      ctx.arc(hubX, hubY, ringRadii[i], 0, Math.PI * 2);
      ctx.strokeStyle = i === 1 ? 'rgba(148, 174, 220, 0.2)' : 'rgba(148, 174, 220, 0.12)';
      ctx.lineWidth = i === 1 ? 1.5 : 1;
      ctx.stroke();
    }

    // Subtle radial tick marks on middle calibration ring
    ctx.strokeStyle = 'rgba(160, 184, 228, 0.24)';
    ctx.lineWidth = 1;
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const r0 = deg % 45 === 0 ? 216 : 221;
      const r1 = 229;
      ctx.beginPath();
      ctx.moveTo(hubX + Math.cos(rad) * r0, hubY + Math.sin(rad) * r0);
      ctx.lineTo(hubX + Math.cos(rad) * r1, hubY + Math.sin(rad) * r1);
      ctx.stroke();
    }

    // 4. Sector markers (01, 02, 03) etched subtly near calibration ring
    ctx.font = '500 18px monospace';
    ctx.fillStyle = 'rgba(165, 186, 220, 0.42)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', hubX - 188, hubY - 120);
    ctx.fillText('02', hubX + 162, hubY - 142);
    ctx.fillText('03', hubX + 218, hubY + 195);

    // 5. Soft baked radial contact shadows under each exhibit and central hub
    const drawContactShadow = (wx: number, wz: number, rx: number, ry: number, alpha: number) => {
      const px = toPxX(wx);
      const py = toPxY(wz);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
      grad.addColorStop(0, `rgba(4, 6, 11, ${alpha})`);
      grad.addColorStop(0.7, `rgba(4, 6, 11, ${alpha * 0.48})`);
      grad.addColorStop(1, 'rgba(4, 6, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawContactShadow(0, 0, 96, 96, 0.72);
    drawContactShadow(
      ATLAS_WORLD_POSITIONS.cityflow[0],
      ATLAS_WORLD_POSITIONS.cityflow[2],
      195,
      195,
      0.78
    );
    drawContactShadow(
      ATLAS_WORLD_POSITIONS.optitriage[0],
      ATLAS_WORLD_POSITIONS.optitriage[2],
      165,
      165,
      0.76
    );
    drawContactShadow(
      ATLAS_WORLD_POSITIONS['smart-classroom'][0],
      ATLAS_WORLD_POSITIONS['smart-classroom'][2],
      148,
      118,
      0.76
    );

    // 6. Soft outer vignette so the stage melts seamlessly into the #07090F obsidian backdrop
    ctx.globalCompositeOperation = 'destination-in';
    const maskGrad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.52,
      size * 0.2,
      size * 0.5,
      size * 0.52,
      size * 0.49
    );
    maskGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    maskGrad.addColorStop(0.62, 'rgba(255, 255, 255, 0.94)');
    maskGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.36)');
    maskGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';

    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };

  const stageSurfaceTex = createStageSurfaceTexture();
  if (stageSurfaceTex) {
    overviewTextures.push(stageSurfaceTex);
    const stageMat = new MeshStandardMaterial({
      map: stageSurfaceTex,
      roughness: 0.42,
      metalness: 0.48,
      transparent: true,
      depthWrite: false,
    });
    overviewMaterials.push(stageMat);
    const stagePlane = new Mesh(track(new PlaneGeometry(stageW, stageD)), stageMat);
    stagePlane.rotation.x = -Math.PI / 2;
    stagePlane.position.set(stageCenterX, 0.002, stageCenterZ);
    stagePlane.receiveShadow = true;
    overviewStage.add(stagePlane);
  }

  const wireMaterials = {
    cityflow: materials.accentCityFlowEmergency,
    optitriage: materials.accentOptiTriage,
    'smart-classroom': materials.accentSmartClassroom,
  };
  const labelPositions: Record<AtlasProjectNodeId, [number, number, number]> = {
    cityflow: [-4.7, 2.75, 0.05],
    optitriage: [5.1, 2.55, -0.95],
    'smart-classroom': [-0.2, 2.58, -6.05],
  };
  const pinTargets: Record<AtlasProjectNodeId, [number, number, number]> = {
    cityflow: [-4.7, 0.45, 0.05],
    optitriage: [5.1, 0.55, -0.95],
    'smart-classroom': [-0.2, 0.46, -5.5],
  };

  // Soft additive glow textures (zero post-processing cost, instant optical bloom)
  const createStripGlowTex = (hex: string): CanvasTexture | null => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const g = gctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.32, `${hex}55`);
    g.addColorStop(0.5, `${hex}CC`);
    g.addColorStop(0.68, `${hex}55`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 64, 128);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    overviewTextures.push(tex);
    return tex;
  };

  const createRadialGlowTex = (hex: string): CanvasTexture | null => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const gctx = c.getContext('2d');
    if (!gctx) return null;
    const g = gctx.createRadialGradient(64, 64, 12, 64, 64, 62);
    g.addColorStop(0, `${hex}00`);
    g.addColorStop(0.45, `${hex}66`);
    g.addColorStop(0.62, `${hex}AA`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 128, 128);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    overviewTextures.push(tex);
    return tex;
  };

  const overviewTraces: Array<{
    sleeve: Mesh;
    rail: Mesh;
    glow: Mesh | null;
    pulse: Mesh;
    endX: number;
    endZ: number;
    y: number;
    phase: number;
  }> = [];

  const pulseGeo = track(new BoxGeometry(0.14, 0.036, 0.42));

  for (let idx = 0; idx < ATLAS_PROJECT_ORDER.length; idx++) {
    const id = ATLAS_PROJECT_ORDER[idx];
    const [x, , z] = ATLAS_WORLD_POSITIONS[id];
    const ch = addBusChannel(
      overviewStage,
      new Vector3(),
      new Vector3(x, 0, z),
      0.025,
      0.24,
      wireMaterials[id]
    );

    let glow: Mesh | null = null;
    const glowTex = createStripGlowTex(ATLAS_NODES[id].accentHex);
    if (glowTex) {
      const len = Math.hypot(x, z);
      const glowMat = new MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.72,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      overviewMaterials.push(glowMat);
      glow = new Mesh(track(new PlaneGeometry(0.72, len)), glowMat);
      glow.rotation.order = 'YXZ';
      glow.rotation.y = Math.atan2(x, z);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(x / 2, ch.y + 0.032, z / 2);
      overviewStage.add(glow);
    }

    const pulse = new Mesh(pulseGeo, wireMaterials[id]);
    pulse.rotation.y = Math.atan2(x, z);
    pulse.position.set(0, ch.y + 0.04, 0);
    overviewStage.add(pulse);

    overviewTraces.push({
      sleeve: ch.sleeve,
      rail: ch.rail,
      glow,
      pulse,
      endX: x,
      endZ: z,
      y: ch.y,
      phase: idx * 0.33,
    });

    const node = ATLAS_NODES[id];
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Measure label so every pill hugs its exact text width cleanly (centered in sprite)
    ctx.font = '600 36px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const textWidth = Math.min(ctx.measureText(node.shortLabel).width, 370);
    const ph = 78;
    const pw = Math.min(canvas.width - 16, Math.ceil(96 + textWidth + 30));
    const px = Math.round((canvas.width - pw) / 2);
    const py = Math.round((canvas.height - ph) / 2);
    const r = 16;

    const roundRectPath = (x0: number, y0: number, w0: number, h0: number, rad: number) => {
      ctx.beginPath();
      ctx.moveTo(x0 + rad, y0);
      ctx.lineTo(x0 + w0 - rad, y0);
      ctx.quadraticCurveTo(x0 + w0, y0, x0 + w0, y0 + rad);
      ctx.lineTo(x0 + w0, y0 + h0 - rad);
      ctx.quadraticCurveTo(x0 + w0, y0 + h0, x0 + w0 - rad, y0 + h0);
      ctx.lineTo(x0 + rad, y0 + h0);
      ctx.quadraticCurveTo(x0, y0 + h0, x0, y0 + h0 - rad);
      ctx.lineTo(x0, y0 + rad);
      ctx.quadraticCurveTo(x0, y0, x0 + rad, y0);
      ctx.closePath();
    };

    roundRectPath(px, py, pw, ph, r);
    const pillGrad = ctx.createLinearGradient(0, py, 0, py + ph);
    pillGrad.addColorStop(0, 'rgba(24, 31, 46, 0.94)');
    pillGrad.addColorStop(1, 'rgba(13, 17, 27, 0.94)');
    ctx.fillStyle = pillGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(164, 184, 218, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle colored status dot with soft outer halo
    const dotX = px + 36;
    const dotY = canvas.height / 2;
    const halo = ctx.createRadialGradient(dotX, dotY, 2, dotX, dotY, 18);
    halo.addColorStop(0, node.accentHex);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = node.accentHex;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F4F5F8';
    ctx.fillText(node.shortLabel, px + 62, dotY + 1, 376);

    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const material = new SpriteMaterial({
      map,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const label = new Sprite(material);
    const [lx, ly, lz] = labelPositions[id];
    label.position.set(lx, ly, lz);
    label.scale.set(3.95, 0.76, 1);
    label.renderOrder = 2;
    overviewStage.add(label);
    nameplates.push(material);

    // Thin hairline vertical leader pin descending from the pill toward the exhibit bay
    const [tx, ty, tz] = pinTargets[id];
    const pinGeo = track(new BufferGeometry());
    pinGeo.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([lx, ly - 0.38, lz, tx, ty, tz]), 3)
    );
    const pinMat = new LineBasicMaterial({
      color: '#7E91B5',
      transparent: true,
      opacity: 0.45,
    });
    overviewMaterials.push(pinMat);
    pinLineMaterials.push(pinMat);
    overviewStage.add(new LineSegments(pinGeo, pinMat));
  }
  root.add(overviewStage);

  // ---------------------------------------------------------------------------
  // CENTRAL ARCHITECTURAL HUB (0, 0, 0) — MACHINED STEPPED TELEMETRY CORE
  // ---------------------------------------------------------------------------
  const coreGroup = new Group();
  root.add(coreGroup);

  const corePedestal = new Mesh(
    track(new CylinderGeometry(1.38, 1.54, 0.16, 48)),
    materials.plinthBase
  );
  corePedestal.position.y = 0.08;
  corePedestal.receiveShadow = true;
  coreGroup.add(corePedestal);

  const coreOuterRim = new Mesh(
    track(new TorusGeometry(1.34, 0.045, 12, 48)),
    materials.brushedMetal
  );
  coreOuterRim.rotation.x = Math.PI / 2;
  coreOuterRim.position.y = 0.17;
  coreGroup.add(coreOuterRim);

  const coreCollar = new Mesh(
    track(new CylinderGeometry(1.06, 1.18, 0.14, 48)),
    materials.plinthTrim
  );
  coreCollar.position.y = 0.22;
  coreCollar.receiveShadow = true;
  coreGroup.add(coreCollar);

  const coreInnerDeck = new Mesh(
    track(new CylinderGeometry(0.92, 0.96, 0.06, 48)),
    materials.roadAsphalt
  );
  coreInnerDeck.position.y = 0.31;
  coreGroup.add(coreInnerDeck);

  const coreTower = new Mesh(track(new BoxGeometry(0.58, 0.62, 0.58)), materials.buildingDark);
  coreTower.position.y = 0.64;
  coreTower.castShadow = true;
  coreTower.receiveShadow = true;
  coreGroup.add(coreTower);

  const coreCap = new Mesh(track(new BoxGeometry(0.46, 0.06, 0.46)), materials.brushedMetal);
  coreCap.position.y = 0.98;
  coreGroup.add(coreCap);

  const coreRing = new Mesh(track(new TorusGeometry(0.84, 0.024, 10, 48)), materials.accentCore);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 0.36;
  coreGroup.add(coreRing);

  const coreOuterRing = new Mesh(
    track(new TorusGeometry(1.12, 0.016, 8, 48)),
    materials.accentCore
  );
  coreOuterRing.rotation.x = Math.PI / 2;
  coreOuterRing.position.y = 0.3;
  coreGroup.add(coreOuterRing);

  const coreGlowTex = createRadialGlowTex('#6C8CFF');
  if (coreGlowTex) {
    const coreGlowMat = new MeshBasicMaterial({
      map: coreGlowTex,
      transparent: true,
      opacity: 0.58,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    overviewMaterials.push(coreGlowMat);
    const coreGlow = new Mesh(track(new PlaneGeometry(3.2, 3.2)), coreGlowMat);
    coreGlow.rotation.x = -Math.PI / 2;
    coreGlow.position.y = 0.37;
    coreGroup.add(coreGlow);
  }

  // ---------------------------------------------------------------------------
  // EXHIBIT 01: CITYFLOW COMMAND — BLOCKAGE & REROUTING SIMULATION
  // ---------------------------------------------------------------------------
  const cityGroup = new Group();
  cityGroup.position.set(...ATLAS_WORLD_POSITIONS.cityflow);
  cityGroup.userData.nodeId = 'cityflow';
  root.add(cityGroup);
  raycastTargets.push(cityGroup);

  const cityBase = new Mesh(track(new BoxGeometry(5.15, 0.28, 5.15)), materials.plinthBase);
  cityBase.position.y = 0.14;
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

  const routeMaterial = new MeshBasicMaterial({ color: '#00E5FF', toneMapped: false });
  const incidentMaterial = new MeshBasicMaterial({ color: '#FFB450', toneMapped: false });

  const createDemoRoute = (junctions: typeof CITY_FLOW_MAIN_ROUTE, material: MeshBasicMaterial) =>
    junctions.slice(1).map((end, index) => {
      const start = junctions[index];
      const worldX = (x: number) => (x < 380 ? ((x - 380) * 1.42) / 260 : ((x - 380) * 1.42) / 300);
      const worldZ = (y: number) => ((y - 240) * 1.42) / 120;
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

  const mainRoute = createDemoRoute(CITY_FLOW_MAIN_ROUTE, routeMaterial);
  const bypassRoute = createDemoRoute(CITY_FLOW_BYPASS, routeMaterial);
  const bypassLength = bypassRoute.reduce((length, segment) => length + segment.length, 0);
  let routeProgress = 0;

  const blockage = new Mesh(track(new RingGeometry(0.23, 0.32, 32)), incidentMaterial);
  blockage.rotation.x = -Math.PI / 2;
  blockage.position.set(0, 0.41, 0);
  cityGroup.add(blockage);

  // ---------------------------------------------------------------------------
  // EXHIBIT 02: OPTITRIAGE — SIGNAL-NOISE & WITHHELD-READING SIMULATION
  // ---------------------------------------------------------------------------
  const optiGroup = new Group();
  optiGroup.position.set(...ATLAS_WORLD_POSITIONS.optitriage);
  optiGroup.userData.nodeId = 'optitriage';
  root.add(optiGroup);
  raycastTargets.push(optiGroup);

  const optiBase = new Mesh(track(new CylinderGeometry(2.25, 2.42, 0.26, 8)), materials.plinthBase);
  optiBase.position.y = 0.13;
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

  const waveSamples = OPTI_TRIAGE_TRACE_SAMPLES;
  const wavePositions = new Float32Array(waveSamples * 3);
  const waveGeo = track(new BufferGeometry());
  const waveAttr = new BufferAttribute(wavePositions, 3);
  waveGeo.setAttribute('position', waveAttr);
  const waveLine = new Line(waveGeo, materials.wireOptiTriage);
  waveLine.position.set(0, 1.48, -0.85);
  optiGroup.add(waveLine);

  const warningTrace = new LineBasicMaterial({ color: OPTI_TRIAGE_NOISE_COLOR, toneMapped: false });
  const qualityLight = new Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>(
    unitBox,
    materials.accentOptiTriage
  );
  qualityLight.position.set(0.98, 1.05, -0.88);
  qualityLight.scale.set(0.31, 0.045, 0.035);
  optiGroup.add(qualityLight);

  const optiCalRing = new Mesh(track(new TorusGeometry(0.84, 0.018, 8, 48)), materials.accentOptiTriage);
  optiCalRing.rotation.x = Math.PI / 2;
  optiCalRing.position.set(0, 0.72, 0.22);
  optiGroup.add(optiCalRing);

  // ---------------------------------------------------------------------------
  // EXHIBIT 03: SMART CLASSROOM — TEMPERATURE, BUZZER & MOTOR SIMULATION
  // ---------------------------------------------------------------------------
  const roomGroup = new Group();
  roomGroup.position.set(...ATLAS_WORLD_POSITIONS['smart-classroom']);
  roomGroup.userData.nodeId = 'smart-classroom';
  root.add(roomGroup);
  raycastTargets.push(roomGroup);

  const roomBase = new Mesh(track(new BoxGeometry(3.85, 0.24, 2.85)), materials.plinthBase);
  roomBase.position.y = 0.12;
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

  const buzzerLight = new MeshBasicMaterial({ color: CLASSROOM_ALERT_COLOR, toneMapped: false });
  const motorLight = new MeshBasicMaterial({ color: CLASSROOM_MOTOR_COLOR, toneMapped: false });
  const buzzer = new Mesh(track(new CylinderGeometry(0.23, 0.25, 0.16, 24)), materials.buildingDark);
  buzzer.position.set(-1.36, 0.43, 0.76);
  buzzer.castShadow = true;
  const buzzerRing = new Mesh<BufferGeometry, MeshStandardMaterial | MeshBasicMaterial>(
    track(new TorusGeometry(0.22, 0.028, 8, 28)),
    materials.buildingMid
  );
  buzzerRing.position.set(-1.36, 0.53, 0.76);
  buzzerRing.rotation.x = Math.PI / 2;
  roomGroup.add(buzzer, buzzerRing);

  const busPaths: Array<[Vector3, Vector3, TracePulseSpec['circuit']]> = [
    [new Vector3(-1.28, 0, -0.65), new Vector3(-0.82, 0, -0.28), 'sensor'],
    [new Vector3(-0.22, 0, -0.63), new Vector3(-0.22, 0, -0.28), 'sensor'],
    [new Vector3(0.48, 0, 0.52), new Vector3(0.72, 0, 0.72), 'motor'],
    [new Vector3(1.16, 0, 0.52), new Vector3(1.16, 0, -0.05), 'motor'],
    [new Vector3(-0.85, 0, 0.68), new Vector3(-1.36, 0, 0.76), 'buzzer'],
  ];
  const tracePulses: TracePulseSpec[] = [];
  const classroomRails = busPaths.map(([a, b, circuit], idx) => {
    const { rail } = addBusChannel(roomGroup, a, b, 0.33, 0.1, materials.accentSmartClassroom);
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
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
  const exhibitGroups: Group[] = [cityGroup, optiGroup, roomGroup];

  const update = (
    elapsed: number,
    dt: number,
    selectedNode: AtlasNodeId,
    hoveredNode: AtlasProjectNodeId | null,
    demos?: ExhibitDemos,
    introProgress = 1
  ) => {
    const isOverview = selectedNode === 'overview';
    overviewStage.visible = isOverview;
    floorGrid.visible = !isOverview;
    floorConduits.visible = !isOverview;
    coreRing.rotation.z = elapsed * 0.22;

    // Staged Exhibition Boot Sequence (Hub -> Colored Connecting Traces -> Exhibits & Nameplates)
    const hubT = easeOutCubic(introProgress / 0.38);
    coreGroup.position.y = (1 - hubT) * -0.36;

    for (let i = 0; i < overviewTraces.length; i++) {
      const tr = overviewTraces[i];
      const traceT = easeOutCubic((introProgress - (0.16 + i * 0.06)) / 0.48);
      const s = Math.max(0.001, traceT);
      tr.sleeve.scale.z = s;
      tr.rail.scale.z = s;
      tr.sleeve.position.set((tr.endX * s) / 2, tr.y, (tr.endZ * s) / 2);
      tr.rail.position.set((tr.endX * s) / 2, tr.y + 0.028, (tr.endZ * s) / 2);
      tr.sleeve.visible = traceT > 0.01;
      tr.rail.visible = traceT > 0.01;
      if (tr.glow) {
        tr.glow.scale.y = s;
        tr.glow.position.set((tr.endX * s) / 2, tr.y + 0.032, (tr.endZ * s) / 2);
        tr.glow.visible = traceT > 0.05;
      }

      const pulseActive = selectedNode === 'overview' && traceT > 0.92;
      tr.pulse.visible = pulseActive;
      if (pulseActive) {
        const pt = (elapsed * 0.42 + tr.phase) % 1;
        const tTravel = 0.18 + pt * 0.62;
        tr.pulse.position.set(tr.endX * tTravel, tr.y + 0.04, tr.endZ * tTravel);
      }
    }

    for (let i = 0; i < exhibitGroups.length; i++) {
      const exT = easeOutCubic((introProgress - (0.36 + i * 0.08)) / 0.48);
      exhibitGroups[i].position.y = (1 - exT) * -0.34;
      const labelOp = easeOutCubic((introProgress - (0.56 + i * 0.07)) / 0.34);
      if (nameplates[i]) {
        nameplates[i].opacity = labelOp;
      }
      if (pinLineMaterials[i]) {
        pinLineMaterials[i].opacity = labelOp * 0.45;
      }
    }

    // 1. CityFlow blockage & bypass rerouting
    const demoFrame = demos ? CITY_FLOW_DEMO_FRAMES[demos.cityFlow] : CITY_FLOW_DEMO_FRAMES.ready;
    const blocked = selectedNode === 'cityflow' && demoFrame.anomalyGlow > 0;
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

    blockage.visible = blocked;
    for (const segment of mainRoute) {
      segment.mesh.visible = !blocked;
      segment.mesh.position.set(segment.x + segment.dx / 2, 0.36, segment.z + segment.dz / 2);
      segment.mesh.scale.set(0.1, 0.02, segment.length + 0.1);
    }

    const target = blocked ? demoFrame.aStarDrawProgress : 0;
    routeProgress = target === 0 ? 0 : Math.min(target, routeProgress + dt * 2.1);
    let remaining = routeProgress * bypassLength;
    for (const segment of bypassRoute) {
      const fraction = Math.min(1, remaining / segment.length);
      segment.mesh.visible = fraction > 0;
      segment.mesh.position.set(
        segment.x + (segment.dx * fraction) / 2,
        0.37,
        segment.z + (segment.dz * fraction) / 2
      );
      segment.mesh.scale.set(0.13, 0.025, segment.length * fraction + 0.08);
      remaining = Math.max(0, remaining - segment.length);
    }

    // 2. OptiTriage signal-noise & quality gate
    const noisy = selectedNode === 'optitriage' && demos?.optiTriageNoisy === true;
    optiCalRing.rotation.z = elapsed * 0.3;
    waveLine.material = noisy ? warningTrace : materials.wireOptiTriage;
    qualityLight.material = noisy ? incidentMaterial : materials.accentOptiTriage;
    for (let s = 0; s < waveSamples; s++) {
      const u = s / (waveSamples - 1);
      const idx = s * 3;
      wavePositions[idx] = (u - 0.5) * 2.18;
      wavePositions[idx + 1] = sampleOptiTriageTrace(u, elapsed, noisy);
      wavePositions[idx + 2] = 0;
    }
    waveAttr.needsUpdate = true;

    // 3. Smart Classroom threshold-gated buzzer & fan motor
    const classroom = demos
      ? SMART_CLASSROOM_DEMO_FRAMES[demos.smartClassroom]
      : SMART_CLASSROOM_DEMO_FRAMES.idle;
    buzzerRing.material = classroom.isFireAlert ? buzzerLight : materials.buildingMid;
    motorRing.material = classroom.isMotorRunning ? motorLight : materials.brushedMetal;
    l293dStripe.material = classroom.isMotorRunning
      ? materials.accentSmartClassroom
      : materials.buildingMid;
    if (classroom.isMotorRunning) fanRotor.rotation.y += dt * 7.2;
    else fanRotor.rotation.y = 0;
    for (const { rail, circuit } of classroomRails) {
      rail.visible =
        circuit === 'sensor' ||
        (circuit === 'buzzer' ? classroom.isFireAlert : classroom.isMotorRunning);
    }

    for (let i = 0; i < tracePulses.length; i++) {
      const p = tracePulses[i];
      const t = (elapsed * p.speed + p.phase) % 1;
      tempVec.lerpVectors(p.from, p.to, t);
      dummy.position.set(tempVec.x, 0.38, tempVec.z);
      dummy.rotation.set(0, 0, 0);
      const active =
        p.circuit === 'sensor' ||
        (p.circuit === 'buzzer' ? classroom.isFireAlert : classroom.isMotorRunning);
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
      for (const tex of overviewTextures) tex.dispose();
      for (const mat of overviewMaterials) mat.dispose();
      routeMaterial.dispose();
      incidentMaterial.dispose();
      warningTrace.dispose();
      buzzerLight.dispose();
      motorLight.dispose();
    },
  };
}
