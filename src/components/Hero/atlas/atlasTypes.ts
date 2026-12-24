export type AtlasProjectNodeId = 'cityflow' | 'optitriage' | 'smart-classroom';
export type AtlasNodeId = 'overview' | AtlasProjectNodeId;

export interface AtlasNodeMeta {
  id: AtlasNodeId;
  code: string;
  label: string;
  shortLabel: string;
  category: string;
  summary: string;
  accentHex: string;
  slug?: string;
}

export interface AtlasCapabilities {
  viewportWidth: number;
  viewportHeight: number;
  pointerIsFine: boolean;
  prefersReducedMotion: boolean;
  supportsWebGL2: boolean;
  eligible: boolean;
  fallbackReason: string | null;
}

export type AtlasContextStatus = 'ok' | 'lost' | 'restored' | 'unavailable';

export type AtlasRendererStatus =
  | 'initializing'
  | 'active'
  | 'paused-offscreen'
  | 'paused-hidden'
  | 'context-lost'
  | 'fallback'
  | 'disposed';

export interface AtlasRuntimeMetrics {
  status: AtlasRendererStatus;
  contextStatus: AtlasContextStatus;
  rafActive: boolean;
  isVisible: boolean;
  isDocumentVisible: boolean;
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  dpr: number;
  disposed: boolean;
}
