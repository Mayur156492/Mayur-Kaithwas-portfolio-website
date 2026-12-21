export type AtlasProjectNodeId = 'cityflow' | 'optitriage' | 'smart-classroom';
export type AtlasNodeId = 'overview' | AtlasProjectNodeId;

export interface AtlasNodeConfig {
  id: AtlasNodeId;
  code: string;
  label: string;
  shortLabel: string;
  slug?: AtlasProjectNodeId;
  accentHex: string;
  summary: string;
  telemetryTag: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  worldPosition: [number, number, number];
}

export interface AtlasCapabilities {
  viewportWidth: number;
  viewportHeight: number;
  pointerIsFine: boolean;
  prefersReducedMotion: boolean;
  supportsWebGL2: boolean;
  isDocumentVisible: boolean;
  eligible: boolean;
  fallbackReason: string | null;
}

export type AtlasRendererStatus =
  | 'idle'
  | 'initializing'
  | 'active'
  | 'paused-offscreen'
  | 'paused-hidden'
  | 'paused-reduced-motion'
  | 'context-lost'
  | 'fallback'
  | 'disposed';

export type AtlasContextStatus = 'ok' | 'lost' | 'restored' | 'unavailable';

export interface AtlasDiagnostics {
  rendererStatus: AtlasRendererStatus;
  selectedNode: AtlasNodeId;
  hoveredNode: AtlasProjectNodeId | null;
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  dpr: number;
  rafActive: boolean;
  isVisible: boolean;
  isDocumentVisible: boolean;
  contextStatus: AtlasContextStatus;
  gpuRenderer: string;
  canSimulateContextLoss: boolean;
}

export const ATLAS_PALETTE = {
  obsidianBg: '#07080B',
  surfaceMass: '#0E1015',
  surfaceElevated: '#151923',
  hairlineNeutral: '#2A303D',
  coreAccent: '#6C8CFF',
  cityflow: '#00E5FF',
  optitriage: '#34D399',
  smartClassroom: '#F59E0B',
} as const;

export const ATLAS_NODES: Record<AtlasNodeId, AtlasNodeConfig> = {
  overview: {
    id: 'overview',
    code: '00',
    label: 'Atlas Overview',
    shortLabel: 'Overview',
    accentHex: ATLAS_PALETTE.coreAccent,
    summary:
      'Spatial engineering index uniting urban traffic telemetry, clinical triage signal pipelines, and embedded classroom IoT.',
    telemetryTag: 'SPATIAL INDEX // 03 SYSTEMS',
    cameraPosition: [0.0, 8.6, 13.8],
    cameraTarget: [0.0, 0.3, 0.0],
    worldPosition: [0, 0, 0],
  },
  cityflow: {
    id: 'cityflow',
    code: '01',
    label: 'CityFlow Command',
    shortLabel: 'CityFlow',
    slug: 'cityflow',
    accentHex: ATLAS_PALETTE.cityflow,
    summary:
      'Isometric smart-city traffic grid with procedural building massing, corridor routing, and real-time cyan anomaly telemetry.',
    telemetryTag: 'URBAN TELEMETRY // CYAN',
    cameraPosition: [-8.1, 4.9, 7.6],
    cameraTarget: [-4.2, 0.55, 2.2],
    worldPosition: [-4.2, 0.0, 2.2],
  },
  optitriage: {
    id: 'optitriage',
    code: '02',
    label: 'OptiTriage',
    shortLabel: 'OptiTriage',
    slug: 'optitriage',
    accentHex: ATLAS_PALETTE.optitriage,
    summary:
      'Clinical workflow and signal-processing pipeline modeled as concentric triage rings, layered queue stages, and live emerald waveform telemetry.',
    telemetryTag: 'SIGNAL PIPELINE // EMERALD',
    cameraPosition: [8.4, 4.7, 5.4],
    cameraTarget: [4.4, 0.85, 0.5],
    worldPosition: [4.4, 0.0, 0.5],
  },
  'smart-classroom': {
    id: 'smart-classroom',
    code: '03',
    label: 'Smart Classroom',
    shortLabel: 'Smart Classroom',
    slug: 'smart-classroom',
    accentHex: ATLAS_PALETTE.smartClassroom,
    summary:
      'Embedded ESP32 IoT lattice with ceiling sensor nodes, controller hub, and amber automation signal links.',
    telemetryTag: 'EMBEDDED IOT // AMBER',
    cameraPosition: [-1.4, 4.8, 0.4],
    cameraTarget: [-0.8, 0.75, -4.5],
    worldPosition: [-0.8, 0.0, -4.5],
  },
};

export const ATLAS_NODE_ORDER: AtlasNodeId[] = [
  'overview',
  'cityflow',
  'optitriage',
  'smart-classroom',
];
