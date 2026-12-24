import gsap from 'gsap';
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';
import type { AtlasNodeId, AtlasProjectNodeId } from '../atlas-spike/atlasTypes';
import type { CityFlowDemoState } from './cityFlowDemo';
import {
  buildExhibitionSceneGraph,
  EXHIBITION_CAMERAS,
  type ExhibitionSceneGraph,
} from './exhibitionGeometry';
import {
  createExhibitionMaterials,
  type ExhibitionMaterialBundle,
} from './exhibitionMaterials';

interface ExhibitionCallbacks {
  onSelectNode?: (id: AtlasNodeId) => void;
  onContextLossChange?: (lost: boolean) => void;
}

interface RigState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  lightX: number;
  lightY: number;
  lightZ: number;
}

export class ExhibitionAtlasController {
  private container: HTMLElement;
  private callbacks: ExhibitionCallbacks;
  private renderer: WebGLRenderer | null = null;
  private scene: Scene | null = null;
  private camera: PerspectiveCamera | null = null;
  private accentLight: PointLight | null = null;
  private materials: ExhibitionMaterialBundle | null = null;
  private graph: ExhibitionSceneGraph | null = null;

  private raycaster = new Raycaster();
  private pointerNdc = new Vector2(-99, -99);
  private parallaxTarget = new Vector2(0, 0);
  private parallaxCurrent = new Vector2(0, 0);
  private pointerDownPos = { x: 0, y: 0 };

  private rig: RigState;
  private selectedNode: AtlasNodeId;
  private cityFlowDemo?: CityFlowDemoState;
  private optiTriageNoisy = false;
  private hoveredNode: AtlasProjectNodeId | null = null;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private isVisible = true;
  private isDocumentVisible = true;
  private isDisposed = false;
  private isContextLost = false;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(
    container: HTMLElement,
    initialNode: AtlasNodeId = 'cityflow',
    callbacks: ExhibitionCallbacks = {},
    cityFlowDemo?: CityFlowDemoState
  ) {
    this.container = container;
    this.selectedNode = initialNode;
    this.callbacks = callbacks;
    this.cityFlowDemo = cityFlowDemo;
    this.isDocumentVisible = document.visibilityState === 'visible';

    const preset = this.cameraPreset(initialNode);
    this.rig = {
      posX: preset.position[0],
      posY: preset.position[1],
      posZ: preset.position[2],
      targetX: preset.target[0],
      targetY: preset.target[1],
      targetZ: preset.target[2],
      lightX: preset.lightPos[0],
      lightY: preset.lightPos[1],
      lightZ: preset.lightPos[2],
    };

    this.init();
  }

  private init(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onContextLossChange?.(true);
      return;
    }

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new Scene();
    scene.background = new Color('#0B0F18');
    scene.fog = new FogExp2('#0B0F18', 0.022);
    this.scene = scene;

    const camera = new PerspectiveCamera(35, width / height, 0.1, 70);
    this.camera = camera;
    this.sizeRenderer(renderer, camera, width, height);

    // 4-point Illuminated Architectural Exhibition Lighting Rig
    const hemi = new HemisphereLight('#D6E4FF', '#192234', 1.2);
    scene.add(hemi);

    const keyLight = new DirectionalLight('#F8FAFC', 2.15);
    keyLight.position.set(10, 16, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    keyLight.shadow.camera.left = -11;
    keyLight.shadow.camera.right = 11;
    keyLight.shadow.camera.top = 11;
    keyLight.shadow.camera.bottom = -11;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const fillLight = new DirectionalLight('#93C5FD', 0.9);
    fillLight.position.set(-12, 8, 6);
    scene.add(fillLight);

    const rimLight = new DirectionalLight('#6C8CFF', 0.65);
    rimLight.position.set(0, 9, -14);
    scene.add(rimLight);

    // Focused accent light illuminating the currently selected exhibit
    const preset = this.cameraPreset(this.selectedNode);
    const accentLight = new PointLight(
      preset.accentHex,
      this.cityFlowDemo ? 4.5 : 2.2,
      this.cityFlowDemo ? 6.5 : 9.5,
      1.8
    );
    accentLight.position.set(...preset.lightPos);
    scene.add(accentLight);
    this.accentLight = accentLight;

    this.materials = createExhibitionMaterials();
    this.graph = buildExhibitionSceneGraph(scene, this.materials, this.cityFlowDemo !== undefined);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) this.isVisible = e.isIntersecting;
        this.syncLoop();
      },
      { threshold: 0.05 }
    );
    this.intersectionObserver.observe(this.container);

    document.addEventListener('visibilitychange', this.handleVisibility);
    renderer.domElement.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.renderFrame(0);
    this.syncLoop();
  }

  private applyRig(): void {
    if (!this.camera) return;
    this.camera.position.set(
      this.rig.posX + this.parallaxCurrent.x * 0.35,
      this.rig.posY + this.parallaxCurrent.y * 0.22,
      this.rig.posZ
    );
    this.camera.lookAt(this.rig.targetX, this.rig.targetY, this.rig.targetZ);
    if (this.accentLight) {
      this.accentLight.position.set(this.rig.lightX, this.rig.lightY, this.rig.lightZ);
    }
  }

  private canRun(): boolean {
    return (
      !this.isDisposed &&
      !this.isContextLost &&
      this.renderer !== null &&
      this.isVisible &&
      this.isDocumentVisible
    );
  }

  private syncLoop(): void {
    if (this.canRun()) {
      if (this.rafId === null) {
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
      }
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (now: number): void => {
    if (!this.canRun()) {
      this.rafId = null;
      return;
    }
    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0), 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.parallaxCurrent.x += (this.parallaxTarget.x - this.parallaxCurrent.x) * 0.08;
    this.parallaxCurrent.y += (this.parallaxTarget.y - this.parallaxCurrent.y) * 0.08;

    this.renderFrame(dt);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(dt: number): void {
    if (!this.renderer || !this.scene || !this.camera || !this.graph || this.isContextLost) return;
    this.graph.update(
      this.elapsed, dt, this.selectedNode, this.hoveredNode, this.cityFlowDemo, this.optiTriageNoisy
    );
    this.applyRig();
    this.renderer.render(this.scene, this.camera);
  }

  private cameraPreset(nodeId: AtlasNodeId) {
    const preset = EXHIBITION_CAMERAS[nodeId];
    if (this.cityFlowDemo && nodeId === 'overview') {
      return {
        ...preset,
        position: [-0.85, 15.7, 10.45] as const,
        target: [-0.45, 0.15, 0.05] as const,
      };
    }
    if (this.cityFlowDemo && nodeId === 'cityflow') {
      return {
        ...preset,
        position: [-9.0, 9.2, 9.6] as const,
        target: [-4.9, 0.36, 2.72] as const,
      };
    }
    if (this.cityFlowDemo && nodeId === 'optitriage') {
      return {
        ...preset,
        position: [7.85, 4.7, 7.5] as const,
        target: [5.1, 0.86, 1.04] as const,
      };
    }
    return preset;
  }

  public setCityFlowDemo(state?: CityFlowDemoState): void {
    this.cityFlowDemo = state;
  }

  public setOptiTriageNoise(noisy: boolean): void {
    this.optiTriageNoisy = noisy;
  }

  public focusNode(nodeId: AtlasNodeId): void {
    if (this.selectedNode === nodeId) return;
    const preset = this.cameraPreset(nodeId);
    this.selectedNode = nodeId;
    if (this.accentLight) {
      this.accentLight.color.set(preset.accentHex);
    }
    gsap.killTweensOf(this.rig);
    gsap.to(this.rig, {
      posX: preset.position[0],
      posY: preset.position[1],
      posZ: preset.position[2],
      targetX: preset.target[0],
      targetY: preset.target[1],
      targetZ: preset.target[2],
      lightX: preset.lightPos[0],
      lightY: preset.lightPos[1],
      lightZ: preset.lightPos[2],
      duration: 0.85,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: () => {
        if (this.rafId === null) this.renderFrame(0);
      },
      onComplete: () => {
        this.renderFrame(0);
      },
    });
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || this.isDisposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.sizeRenderer(this.renderer, this.camera, w, h);
    if (this.rafId === null) this.renderFrame(0);
  };

  private sizeRenderer(renderer: WebGLRenderer, camera: PerspectiveCamera, width: number, height: number): void {
    const touch = this.cityFlowDemo !== undefined && window.matchMedia('(pointer: coarse)').matches;
    camera.aspect = width / height;
    camera.zoom = this.cityFlowDemo ? Math.min(1, camera.aspect / (touch ? 1.67 : 1.55)) : 1;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.75));
    renderer.setSize(width, height, false);
  }

  private handleVisibility = (): void => {
    this.isDocumentVisible = document.visibilityState === 'visible';
    this.syncLoop();
  };

  private pickNode(): AtlasProjectNodeId | null {
    if (!this.camera || !this.graph) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.graph.raycastTargets, true);
    for (const hit of hits) {
      let obj = hit.object;
      while (obj) {
        const id = obj.userData?.nodeId as AtlasProjectNodeId | undefined;
        if (id) return id;
        if (!obj.parent) break;
        obj = obj.parent;
      }
    }
    return null;
  }

  private updatePointer(e: PointerEvent): void {
    if (!this.renderer) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    this.pointerNdc.set(nx, ny);
    if (e.pointerType === 'mouse') this.parallaxTarget.set(nx, ny);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.renderer || !this.canRun() || e.pointerType === 'touch') return;
    this.updatePointer(e);
    const picked = this.pickNode();
    if (picked !== this.hoveredNode) {
      this.hoveredNode = picked;
      this.renderer.domElement.style.cursor = picked ? 'pointer' : 'default';
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) return;
    this.updatePointer(e);
    const picked = this.pickNode();
    if (picked) {
      this.focusNode(picked);
      this.callbacks.onSelectNode?.(picked);
    }
  };

  private handlePointerLeave = (): void => {
    this.hoveredNode = null;
    this.parallaxTarget.set(0, 0);
    if (this.renderer) this.renderer.domElement.style.cursor = 'default';
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    gsap.killTweensOf(this.rig);
    this.syncLoop();
    this.callbacks.onContextLossChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.isContextLost = false;
    this.handleResize();
    this.renderFrame(0);
    this.syncLoop();
    this.callbacks.onContextLossChange?.(false);
  };

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    gsap.killTweensOf(this.rig);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibility);

    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointermove', this.handlePointerMove);
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('pointerup', this.handlePointerUp);
      dom.removeEventListener('pointerleave', this.handlePointerLeave);
      dom.removeEventListener('webglcontextlost', this.handleContextLost);
      dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.graph?.dispose();
      this.materials?.dispose();
      this.renderer.dispose();
      if (dom.parentNode === this.container) this.container.removeChild(dom);
      this.renderer = null;
    }
  }
}
