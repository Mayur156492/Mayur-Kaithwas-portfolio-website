import gsap from 'gsap';
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ATLAS_CAMERAS,
  buildAtlasSceneGraph,
  type AtlasSceneGraph,
} from './atlasGeometry';
import { createAtlasMaterials, type AtlasMaterialBundle } from './atlasMaterials';
import type {
  AtlasContextStatus,
  AtlasNodeId,
  AtlasProjectNodeId,
  AtlasRendererStatus,
  AtlasRuntimeMetrics,
} from './atlasTypes';
import type { ExhibitDemos } from './exhibitDemos';

export interface EngineeringAtlasCallbacks {
  onSelectNode?: (id: AtlasNodeId) => void;
  onFallbackChange?: (useFallback: boolean) => void;
}

interface CameraRigState {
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

/**
 * Production imperative vanilla Three.js controller for the Variant C Engineering Atlas.
 * - Supports desktop and touch mobile browsers with responsive camera framing and 1.25x touch DPR cap.
 * - Zero per-frame React state updates (metrics read on demand via getMetrics()).
 * - Automatic RAF suspension when offscreen (IntersectionObserver) or tab hidden.
 * - Graceful static fallback on renderer init failure or WebGL context loss.
 * - Complete GPU resource disposal on unmount / capability revocation.
 */
export class EngineeringAtlasController {
  private container: HTMLElement;
  private callbacks: EngineeringAtlasCallbacks;
  private renderer: WebGLRenderer | null = null;
  private envRenderTarget: WebGLRenderTarget | null = null;
  private scene: Scene | null = null;
  private camera: PerspectiveCamera | null = null;
  private accentLight: PointLight | null = null;
  private materials: AtlasMaterialBundle | null = null;
  private graph: AtlasSceneGraph | null = null;

  private raycaster = new Raycaster();
  private pointerNdc = new Vector2(-99, -99);
  private parallaxTarget = new Vector2(0, 0);
  private parallaxCurrent = new Vector2(0, 0);
  private pointerDownPos = { x: 0, y: 0 };

  private rig: CameraRigState;
  private introState = { progress: 1 };
  private selectedNode: AtlasNodeId;
  private demos?: ExhibitDemos;
  private hoveredNode: AtlasProjectNodeId | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;

  private frameTimeMs = 0;
  private fps = 0;
  private fpsFrames = 0;
  private fpsWindowStart = 0;

  private isVisible = true;
  private isDocumentVisible = true;
  private isDisposed = false;
  private contextStatus: AtlasContextStatus = 'ok';
  private status: AtlasRendererStatus = 'initializing';

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(
    container: HTMLElement,
    initialNode: AtlasNodeId = 'overview',
    callbacks: EngineeringAtlasCallbacks = {},
    demos?: ExhibitDemos
  ) {
    this.container = container;
    this.selectedNode = initialNode;
    this.callbacks = callbacks;
    this.demos = demos;
    this.isDocumentVisible = document.visibilityState === 'visible';

    const preset = ATLAS_CAMERAS[initialNode];
    const shouldAnimateIntro = initialNode === 'overview';
    this.introState.progress = shouldAnimateIntro ? 0 : 1;
    this.rig = {
      posX: preset.position[0],
      posY: preset.position[1] + (shouldAnimateIntro ? 3.2 : 0),
      posZ: preset.position[2] + (shouldAnimateIntro ? 2.4 : 0),
      targetX: preset.target[0],
      targetY: preset.target[1],
      targetZ: preset.target[2],
      lightX: preset.lightPos[0],
      lightY: preset.lightPos[1],
      lightZ: preset.lightPos[2],
    };

    this.init(shouldAnimateIntro, preset);
  }

  private init(
    shouldAnimateIntro: boolean,
    initialPreset: (typeof ATLAS_CAMERAS)[AtlasNodeId]
  ): void {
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
      this.contextStatus = 'unavailable';
      this.status = 'fallback';
      this.callbacks.onFallbackChange?.(true);
      return;
    }

    const gl = renderer.getContext();
    if (!gl || gl.isContextLost()) {
      renderer.dispose();
      this.contextStatus = 'unavailable';
      this.status = 'fallback';
      this.callbacks.onFallbackChange?.(true);
      return;
    }

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = 'opacity 160ms ease-out';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new Scene();
    scene.background = new Color('#0A0E16');
    scene.fog = new FogExp2('#0A0E16', 0.024);

    // Procedural studio softbox IBL for crisp brushed-metal & anodized-bevel reflections
    const pmrem = new PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = this.envRenderTarget.texture;
    scene.environmentIntensity = 0.52;
    roomEnv.dispose();
    pmrem.dispose();

    this.scene = scene;

    const camera = new PerspectiveCamera(35, width / height, 0.1, 70);
    this.camera = camera;
    this.sizeRenderer(renderer, camera, width, height);

    const hemi = new HemisphereLight('#DCE8FF', '#141B2B', 0.95);
    scene.add(hemi);

    const keyLight = new DirectionalLight('#F8FAFC', 2.05);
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

    const fillLight = new DirectionalLight('#93C5FD', 0.78);
    fillLight.position.set(-12, 8, 6);
    scene.add(fillLight);

    const rimLight = new DirectionalLight('#6C8CFF', 0.75);
    rimLight.position.set(0, 9, -14);
    scene.add(rimLight);

    const preset = ATLAS_CAMERAS[this.selectedNode];
    const accentLight = new PointLight(preset.accentHex, 4.5, 6.5, 1.8);
    accentLight.position.set(...preset.lightPos);
    scene.add(accentLight);
    this.accentLight = accentLight;

    this.materials = createAtlasMaterials();
    this.graph = buildAtlasSceneGraph(scene, this.materials);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          this.isVisible = entry.isIntersecting;
        }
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

    this.callbacks.onFallbackChange?.(false);

    // Compile shaders asynchronously off the main thread (KHR_parallel_shader_compile)
    // before revealing the canvas and starting the camera descent & trace-boot tweens.
    const finalizeBoot = () => {
      if (this.isDisposed || !this.renderer) return;
      this.renderFrame(0);
      this.renderer.domElement.style.opacity = '1';
      this.syncLoop();

      if (shouldAnimateIntro && this.selectedNode === 'overview') {
        gsap.to(this.rig, {
          posY: initialPreset.position[1],
          posZ: initialPreset.position[2],
          duration: 1.15,
          ease: 'power3.out',
          overwrite: true,
          onUpdate: () => {
            if (this.rafId === null) this.renderFrame(0);
          },
          onComplete: () => {
            this.renderFrame(0);
          },
        });
        gsap.to(this.introState, {
          progress: 1,
          duration: 1.25,
          ease: 'power2.out',
          overwrite: true,
          onUpdate: () => {
            if (this.rafId === null) this.renderFrame(0);
          },
          onComplete: () => {
            this.renderFrame(0);
          },
        });
      }
    };

    if (typeof renderer.compileAsync === 'function') {
      void renderer
        .compileAsync(scene, camera)
        .then(finalizeBoot)
        .catch(finalizeBoot);
    } else {
      finalizeBoot();
    }
  }

  private sizeRenderer(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    width: number,
    height: number
  ): void {
    const touch =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    camera.aspect = width / height;
    camera.zoom = Math.min(1, camera.aspect / (touch ? 1.67 : 1.55));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.75));
    renderer.setSize(width, height, false);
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
      this.renderer !== null &&
      this.contextStatus !== 'lost' &&
      this.contextStatus !== 'unavailable' &&
      this.isVisible &&
      this.isDocumentVisible
    );
  }

  private syncLoop(): void {
    if (this.isDisposed) {
      this.stopLoop();
      this.status = 'disposed';
      return;
    }
    if (this.contextStatus === 'unavailable') {
      this.stopLoop();
      this.status = 'fallback';
      return;
    }
    if (this.contextStatus === 'lost') {
      this.stopLoop();
      this.status = 'context-lost';
      return;
    }
    if (!this.isDocumentVisible) {
      this.stopLoop();
      this.status = 'paused-hidden';
      return;
    }
    if (!this.isVisible) {
      this.stopLoop();
      this.status = 'paused-offscreen';
      return;
    }

    this.status = 'active';
    if (this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.fpsWindowStart = this.lastTimestamp;
      this.fpsFrames = 0;
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.fps = 0;
    this.frameTimeMs = 0;
  }

  private tick = (now: number): void => {
    if (!this.canRun()) {
      this.stopLoop();
      return;
    }
    const rawDtMs = now - this.lastTimestamp;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDtMs / 1000, 0), 0.05);
    this.elapsed += dt;

    this.parallaxCurrent.x += (this.parallaxTarget.x - this.parallaxCurrent.x) * 0.08;
    this.parallaxCurrent.y += (this.parallaxTarget.y - this.parallaxCurrent.y) * 0.08;

    this.renderFrame(dt);

    if (rawDtMs > 0 && rawDtMs < 250) {
      this.frameTimeMs =
        this.frameTimeMs === 0 ? rawDtMs : this.frameTimeMs * 0.85 + rawDtMs * 0.15;
    }
    this.fpsFrames += 1;
    const windowMs = now - this.fpsWindowStart;
    if (windowMs >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / windowMs);
      this.fpsFrames = 0;
      this.fpsWindowStart = now;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(dt: number): void {
    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      !this.graph ||
      this.contextStatus === 'lost' ||
      this.contextStatus === 'unavailable'
    ) {
      return;
    }
    this.graph.update(
      this.elapsed,
      dt,
      this.selectedNode,
      this.hoveredNode,
      this.demos,
      this.introState.progress
    );
    this.applyRig();
    this.renderer.render(this.scene, this.camera);
  }

  public setDemos(demos?: ExhibitDemos): void {
    this.demos = demos;
    if (this.rafId === null) {
      this.renderFrame(0);
    }
  }

  public focusNode(nodeId: AtlasNodeId): void {
    if (this.selectedNode === nodeId) return;
    const preset = ATLAS_CAMERAS[nodeId];
    if (!preset) return;
    this.selectedNode = nodeId;
    if (this.introState.progress < 1) {
      gsap.killTweensOf(this.introState);
      this.introState.progress = 1;
    }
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

  public getMetrics(): AtlasRuntimeMetrics {
    return {
      status: this.status,
      contextStatus: this.contextStatus,
      rafActive: this.rafId !== null,
      isVisible: this.isVisible,
      isDocumentVisible: this.isDocumentVisible,
      fps: this.fps,
      frameTimeMs: Number(this.frameTimeMs.toFixed(2)),
      drawCalls: this.renderer?.info.render.calls ?? 0,
      triangles: this.renderer?.info.render.triangles ?? 0,
      dpr: this.renderer?.getPixelRatio() ?? 0,
      disposed: this.isDisposed,
    };
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || this.isDisposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.sizeRenderer(this.renderer, this.camera, w, h);
    if (this.rafId === null) this.renderFrame(0);
  };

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
    gsap.killTweensOf(this.rig);
    this.contextStatus = 'lost';
    this.syncLoop();
    this.callbacks.onFallbackChange?.(true);
  };

  private handleContextRestored = (): void => {
    if (this.isDisposed || !this.renderer) return;
    this.contextStatus = 'restored';
    this.handleResize();
    this.renderFrame(0);
    this.syncLoop();
    this.callbacks.onFallbackChange?.(false);
  };

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.stopLoop();
    gsap.killTweensOf(this.rig);
    gsap.killTweensOf(this.introState);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;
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
      this.graph = null;
      this.materials?.dispose();
      this.materials = null;
      this.envRenderTarget?.dispose();
      this.envRenderTarget = null;

      this.renderer.renderLists?.dispose();
      this.renderer.dispose();
      if (dom.parentNode === this.container) {
        this.container.removeChild(dom);
      }
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;
    this.accentLight = null;
    this.status = 'disposed';
  }
}
