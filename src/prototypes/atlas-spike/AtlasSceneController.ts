import gsap from 'gsap';
import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';
import { buildAtlasSceneGraph, type AtlasSceneGraph } from './atlasGeometry';
import { createAtlasMaterials, type AtlasMaterialBundle } from './atlasMaterials';
import {
  ATLAS_NODES,
  ATLAS_PALETTE,
  type AtlasContextStatus,
  type AtlasDiagnostics,
  type AtlasNodeId,
  type AtlasProjectNodeId,
  type AtlasRendererStatus,
} from './atlasTypes';

export interface AtlasControllerCallbacks {
  onSelectNode?: (nodeId: AtlasNodeId) => void;
  onStatusChange?: (diagnostics: AtlasDiagnostics) => void;
}

interface CameraRigState {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export class AtlasSceneController {
  private container: HTMLElement;
  private callbacks: AtlasControllerCallbacks;
  private renderer: WebGLRenderer | null = null;
  private scene: Scene | null = null;
  private camera: PerspectiveCamera | null = null;
  private materials: AtlasMaterialBundle | null = null;
  private graph: AtlasSceneGraph | null = null;

  private raycaster = new Raycaster();
  private pointerNdc = new Vector2(-99, -99);
  private parallaxTarget = new Vector2(0, 0);
  private parallaxCurrent = new Vector2(0, 0);
  private pointerDownPos = { x: 0, y: 0 };

  private cameraRig: CameraRigState = {
    posX: ATLAS_NODES.overview.cameraPosition[0],
    posY: ATLAS_NODES.overview.cameraPosition[1],
    posZ: ATLAS_NODES.overview.cameraPosition[2],
    targetX: ATLAS_NODES.overview.cameraTarget[0],
    targetY: ATLAS_NODES.overview.cameraTarget[1],
    targetZ: ATLAS_NODES.overview.cameraTarget[2],
  };

  private selectedNode: AtlasNodeId = 'overview';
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
  private isPausedManually = false;
  private isReducedMotion = false;
  private isDisposed = false;
  private contextStatus: AtlasContextStatus = 'ok';
  private rendererStatus: AtlasRendererStatus = 'initializing';
  private gpuRenderer = 'Unavailable';
  private loseContextExt: WEBGL_lose_context | null = null;

  private resizeObserver: ResizeObserver | null = null;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(container: HTMLElement, callbacks: AtlasControllerCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isDocumentVisible = document.visibilityState === 'visible';
    this.init();
  }

  private init(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.contextStatus = 'unavailable';
      this.rendererStatus = 'fallback';
      this.emitStatus();
      return;
    }

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const gl = renderer.getContext();
    this.loseContextExt = gl.getExtension('WEBGL_lose_context');
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const rawRenderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      if (typeof rawRenderer === 'string' && rawRenderer.trim().length > 0) {
        this.gpuRenderer = rawRenderer;
      }
    }

    const scene = new Scene();
    scene.background = new Color(ATLAS_PALETTE.obsidianBg);
    scene.fog = new FogExp2(ATLAS_PALETTE.obsidianBg, 0.032);
    this.scene = scene;

    const camera = new PerspectiveCamera(38, width / height, 0.1, 80);
    this.camera = camera;
    this.applyCameraRig();

    // Restrained architectural studio lighting
    const hemi = new HemisphereLight('#A5B4FC', '#090B10', 0.85);
    scene.add(hemi);

    const keyLight = new DirectionalLight('#E2E8F0', 1.15);
    keyLight.position.set(8, 14, 10);
    scene.add(keyLight);

    const rimLight = new DirectionalLight('#6C8CFF', 0.55);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    this.materials = createAtlasMaterials();
    this.graph = buildAtlasSceneGraph(scene, this.materials);

    // Observers & Event listeners
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(this.handleIntersection, {
      threshold: 0.05,
    });
    this.intersectionObserver.observe(this.container);

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    renderer.domElement.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.renderSingleFrame(0);
    this.updateLoopState();
  }

  private applyCameraRig(): void {
    if (!this.camera) return;
    const parallaxScale = this.isReducedMotion ? 0 : 0.42;
    this.camera.position.set(
      this.cameraRig.posX + this.parallaxCurrent.x * parallaxScale,
      this.cameraRig.posY + this.parallaxCurrent.y * (parallaxScale * 0.65),
      this.cameraRig.posZ
    );
    this.camera.lookAt(
      this.cameraRig.targetX,
      this.cameraRig.targetY,
      this.cameraRig.targetZ
    );
  }

  private canRunLoop(): boolean {
    return (
      !this.isDisposed &&
      this.renderer !== null &&
      this.isVisible &&
      this.isDocumentVisible &&
      !this.isPausedManually &&
      !this.isReducedMotion &&
      this.contextStatus !== 'lost' &&
      this.contextStatus !== 'unavailable'
    );
  }

  private updateLoopState(): void {
    if (this.isDisposed) {
      this.stopLoop();
      this.rendererStatus = 'disposed';
      this.emitStatus();
      return;
    }

    if (this.contextStatus === 'unavailable') {
      this.stopLoop();
      this.rendererStatus = 'fallback';
      this.emitStatus();
      return;
    }

    if (this.contextStatus === 'lost') {
      this.stopLoop();
      this.rendererStatus = 'context-lost';
      this.emitStatus();
      return;
    }

    if (this.isReducedMotion) {
      this.stopLoop();
      this.rendererStatus = 'paused-reduced-motion';
      this.emitStatus();
      return;
    }

    if (!this.isDocumentVisible) {
      this.stopLoop();
      this.rendererStatus = 'paused-hidden';
      this.emitStatus();
      return;
    }

    if (!this.isVisible || this.isPausedManually) {
      this.stopLoop();
      this.rendererStatus = 'paused-offscreen';
      this.emitStatus();
      return;
    }

    this.rendererStatus = 'active';
    this.startLoop();
    this.emitStatus();
  }

  private startLoop(): void {
    if (this.rafId !== null || !this.canRunLoop()) return;
    this.lastTimestamp = performance.now();
    this.fpsWindowStart = this.lastTimestamp;
    this.fpsFrames = 0;
    this.rafId = requestAnimationFrame(this.tick);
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
    if (!this.canRunLoop()) {
      this.stopLoop();
      return;
    }

    const rawDtMs = now - this.lastTimestamp;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDtMs / 1000, 0), 0.05);
    this.elapsed += dt;

    // Smooth pointer parallax damping
    this.parallaxCurrent.x += (this.parallaxTarget.x - this.parallaxCurrent.x) * 0.08;
    this.parallaxCurrent.y += (this.parallaxTarget.y - this.parallaxCurrent.y) * 0.08;

    this.renderSingleFrame(dt);

    // Lightweight FPS / frame-time telemetry without React state updates
    this.frameTimeMs = rawDtMs > 0 ? this.frameTimeMs * 0.85 + rawDtMs * 0.15 : this.frameTimeMs;
    this.fpsFrames += 1;
    const windowElapsed = now - this.fpsWindowStart;
    if (windowElapsed >= 500) {
      this.fps = Math.round((this.fpsFrames * 1000) / windowElapsed);
      this.fpsFrames = 0;
      this.fpsWindowStart = now;
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderSingleFrame(dt: number): void {
    if (!this.renderer || !this.scene || !this.camera || !this.graph) return;
    if (this.contextStatus === 'lost' || this.contextStatus === 'unavailable') return;

    this.graph.update(this.elapsed, dt, this.selectedNode, this.hoveredNode);
    this.applyCameraRig();
    this.renderer.render(this.scene, this.camera);
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || this.isDisposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    if (this.rafId === null && this.contextStatus !== 'lost') {
      this.renderSingleFrame(0);
    }
  };

  private handleIntersection = (entries: IntersectionObserverEntry[]): void => {
    for (const entry of entries) {
      this.isVisible = entry.isIntersecting;
    }
    this.updateLoopState();
  };

  private handleVisibilityChange = (): void => {
    this.isDocumentVisible = document.visibilityState === 'visible';
    this.updateLoopState();
  };

  private updatePointerFromEvent(event: PointerEvent): void {
    if (!this.renderer) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointerNdc.set(nx, ny);
    this.parallaxTarget.set(nx, ny);
  }

  private pickProjectNode(): AtlasProjectNodeId | null {
    if (!this.camera || !this.graph) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.graph.raycastTargets, true);
    for (const hit of hits) {
      let obj = hit.object;
      while (obj) {
        const nodeId = obj.userData?.nodeId as AtlasProjectNodeId | undefined;
        if (nodeId) return nodeId;
        if (!obj.parent) break;
        obj = obj.parent;
      }
    }
    return null;
  }

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.renderer || !this.canRunLoop()) return;
    this.updatePointerFromEvent(event);
    const picked = this.pickProjectNode();
    if (picked !== this.hoveredNode) {
      this.hoveredNode = picked;
      this.renderer.domElement.style.cursor = picked ? 'pointer' : 'default';
    }
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (!this.renderer || this.contextStatus === 'lost') return;
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    this.updatePointerFromEvent(event);
    const picked = this.pickProjectNode();
    if (picked) {
      this.focusNode(picked);
      this.callbacks.onSelectNode?.(picked);
    }
  };

  private handlePointerLeave = (): void => {
    this.hoveredNode = null;
    this.parallaxTarget.set(0, 0);
    if (this.renderer) {
      this.renderer.domElement.style.cursor = 'default';
    }
  };

  private handleContextLost = (event: Event): void => {
    event.preventDefault();
    gsap.killTweensOf(this.cameraRig);
    this.contextStatus = 'lost';
    this.updateLoopState();
  };

  private handleContextRestored = (): void => {
    if (this.isDisposed || !this.renderer) return;
    this.contextStatus = 'restored';
    this.handleResize();
    this.renderSingleFrame(0);
    this.updateLoopState();
  };

  private emitStatus(): void {
    this.callbacks.onStatusChange?.(this.getDiagnostics());
  }

  public focusNode(nodeId: AtlasNodeId): void {
    const config = ATLAS_NODES[nodeId];
    if (!config) return;

    this.selectedNode = nodeId;
    gsap.killTweensOf(this.cameraRig);

    const [px, py, pz] = config.cameraPosition;
    const [tx, ty, tz] = config.cameraTarget;

    if (this.isReducedMotion) {
      this.cameraRig.posX = px;
      this.cameraRig.posY = py;
      this.cameraRig.posZ = pz;
      this.cameraRig.targetX = tx;
      this.cameraRig.targetY = ty;
      this.cameraRig.targetZ = tz;
      this.renderSingleFrame(0);
      this.emitStatus();
      return;
    }

    gsap.to(this.cameraRig, {
      posX: px,
      posY: py,
      posZ: pz,
      targetX: tx,
      targetY: ty,
      targetZ: tz,
      duration: 0.9,
      ease: 'power3.inOut',
      overwrite: true,
      onUpdate: () => {
        if (this.rafId === null && this.contextStatus !== 'lost') {
          this.renderSingleFrame(0);
        }
      },
    });
    this.emitStatus();
  }

  public setOverview(): void {
    this.focusNode('overview');
  }

  public pause(): void {
    this.isPausedManually = true;
    this.updateLoopState();
  }

  public resume(): void {
    this.isPausedManually = false;
    this.updateLoopState();
  }

  public setReducedMotion(reduced: boolean): void {
    this.isReducedMotion = reduced;
    if (reduced) {
      gsap.killTweensOf(this.cameraRig);
      this.parallaxTarget.set(0, 0);
      this.parallaxCurrent.set(0, 0);
      this.setOverview();
    }
    this.updateLoopState();
  }

  public simulateContextLoss(): boolean {
    if (!this.loseContextExt || this.contextStatus === 'lost') return false;
    this.loseContextExt.loseContext();
    return true;
  }

  public simulateContextRestore(): boolean {
    if (!this.loseContextExt || this.contextStatus !== 'lost') return false;
    this.loseContextExt.restoreContext();
    return true;
  }

  public getDiagnostics(): AtlasDiagnostics {
    return {
      rendererStatus: this.rendererStatus,
      selectedNode: this.selectedNode,
      hoveredNode: this.hoveredNode,
      fps: this.fps,
      frameTimeMs: Number(this.frameTimeMs.toFixed(2)),
      drawCalls: this.renderer?.info.render.calls ?? 0,
      triangles: this.renderer?.info.render.triangles ?? 0,
      dpr: this.renderer?.getPixelRatio() ?? 0,
      rafActive: this.rafId !== null,
      isVisible: this.isVisible,
      isDocumentVisible: this.isDocumentVisible,
      contextStatus: this.contextStatus,
      gpuRenderer: this.gpuRenderer,
      canSimulateContextLoss: this.loseContextExt !== null,
    };
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.stopLoop();
    gsap.killTweensOf(this.cameraRig);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.intersectionObserver?.disconnect();
    this.intersectionObserver = null;

    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointermove', this.handlePointerMove);
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('pointerup', this.handlePointerUp);
      dom.removeEventListener('pointerleave', this.handlePointerLeave);
      dom.removeEventListener('webglcontextlost', this.handleContextLost);
      dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }

    this.graph?.dispose();
    this.graph = null;
    this.materials?.dispose();
    this.materials = null;

    if (this.renderer) {
      const dom = this.renderer.domElement;
      this.renderer.dispose();
      if (dom.parentNode === this.container) {
        this.container.removeChild(dom);
      }
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;
    this.loseContextExt = null;
    this.rendererStatus = 'disposed';
  }
}
