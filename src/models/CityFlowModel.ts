import {
  rangeProgress,
  rangeProgressCubic,
  staggerRange,
  clamp,
  lerp,
} from '../utils/interpolation';

export interface CityFlowFrame {
  networkGridOpacity: number;
  trafficDataMaster: number;
  predictionOpacity: number;
  predictionDashOffset: number;
  anomalyGlow: number;
  anomalyMarkerVisible: number;
  anomalyLabelOpacity: number;
  anomalyRingRadius: number;
  congestedRouteDim: number;
  aStarDrawProgress: number;
  aStarTotalLength: number;
  aStarDashOffset: number;
  aStarSignalProgress: number;
  emergencyBadgeOpacity: number;
  emergencyRouteDraw: number;
  emergencyVehicleProgress: number;
  emergencyVehicleX: number;
  isEmergencySettled: boolean;
  particleTime: number;
  rawParticles: Array<{
    id: number;
    startWindow: number;
    phase: number;
    xStart?: number;
    xEnd?: number;
    yStart?: number;
    yEnd?: number;
    x?: number;
    y?: number;
    vertical?: boolean;
    diag?: boolean;
  }>;
  junctions: Array<{ id: string; x: number; y: number; name: string }>;
  
  // Spatial Camera Choreography
  cameraPanX: number;
  cameraPanY: number;
  cameraScale: number;
  
  sp: number; // pass through for any direct use
}

export const cityFlowJunctions = [
  { id: 'J-01', x: 120, y: 120, name: 'Northwest Arterial' },
  { id: 'J-02', x: 380, y: 120, name: 'Central North Junction' },
  { id: 'J-03', x: 680, y: 120, name: 'Northeast Expressway' },
  { id: 'J-04', x: 120, y: 240, name: 'West Commercial Hub' },
  { id: 'J-05', x: 380, y: 240, name: 'Metropolitan Core (J-05)' },
  { id: 'J-06', x: 680, y: 240, name: 'East Transit Loop' },
  { id: 'J-07', x: 120, y: 360, name: 'Southwest Connector' },
  { id: 'J-08', x: 380, y: 360, name: 'South Arterial Bypass' },
  { id: 'J-09', x: 680, y: 360, name: 'Southeast Interchange' },
];

export const cityFlowRawParticles = [
  // Top arterial 1 & 2
  { id: 1, startWindow: 0.15, xStart: 120, xEnd: 680, y: 120, phase: 0.05 },
  { id: 2, startWindow: 0.18, xStart: 120, xEnd: 680, y: 120, phase: 0.55 },
  // Middle arterial 3 & 4
  { id: 3, startWindow: 0.21, xStart: 120, xEnd: 680, y: 240, phase: 0.25 },
  { id: 4, startWindow: 0.24, xStart: 120, xEnd: 680, y: 240, phase: 0.75 },
  // Bottom arterial 5
  { id: 5, startWindow: 0.27, xStart: 120, xEnd: 680, y: 360, phase: 0.40 },
  // Vertical Central 6
  { id: 6, startWindow: 0.30, x: 380, yStart: 120, yEnd: 360, phase: 0.15, vertical: true },
  // Diagonal Bypass 7
  { id: 7, startWindow: 0.33, xStart: 120, xEnd: 380, yStart: 120, yEnd: 240, phase: 0.60, diag: true },
];

export function getCityFlowFrame(sp: number, time: number, isReducedMotion: boolean): CityFlowFrame {
  // Overlapping windows requested:
  // network:     0.00 → 0.30
  // traffic:     0.15 → 0.45
  // prediction:  0.30 → 0.55
  // anomaly:     0.45 → 0.68
  // routing:     0.58 → 0.82
  // emergency:   0.75 → 0.96
  // settle:      0.92 → 1.00

  // 1. Network Foundation
  const networkGridOpacity = rangeProgress(sp, 0.00, 0.30);

  // 2. Traffic Data
  const trafficDataMaster = rangeProgress(sp, 0.15, 0.45);

  // 3. Traffic Intelligence / Prediction
  const predictionOpacity = rangeProgress(sp, 0.30, 0.55) * 0.65;
  const predictionDashOffset = isReducedMotion ? 0 : -(time * 12 + sp * 80);

  // 4. Anomaly Discovery Sequence
  const anomalyGlow = rangeProgress(sp, 0.45, 0.58);
  const anomalyRingProgress = rangeProgressCubic(sp, 0.48, 0.60);
  const anomalyMarkerVisible = rangeProgress(sp, 0.55, 0.65);
  const anomalyLabelOpacity = rangeProgress(sp, 0.60, 0.68);
  const anomalyRingRadius = lerp(6, 34, anomalyRingProgress);

  // 5. Route Optimization
  // Congestion dims smoothly as routing emerges
  const congestedRouteDim = lerp(1.0, 0.22, rangeProgress(sp, 0.58, 0.68));
  const aStarDrawProgress = rangeProgressCubic(sp, 0.65, 0.82);
  const aStarTotalLength = 1400;
  const aStarDashOffset = aStarTotalLength * (1 - aStarDrawProgress);
  const aStarSignalProgress = rangeProgress(sp, 0.68, 0.82);

  // 6. Emergency Priority Corridor
  const emergencyBadgeOpacity = rangeProgress(sp, 0.75, 0.82);
  const emergencyRouteDraw = rangeProgressCubic(sp, 0.78, 0.92);
  const emergencyVehicleProgress = rangeProgressCubic(sp, 0.85, 0.96);
  const emergencyVehicleX = lerp(120, 680, emergencyVehicleProgress);
  const isEmergencySettled = sp >= 0.96;

  // Staggered traffic particles along corridors
  const particleTime = isReducedMotion ? 0 : time * 0.35 + sp * 0.2;

  // =========================================================================
  // SPATIAL CAMERA CHOREOGRAPHY
  // =========================================================================
  // 0.00 - 0.30: Wide spatial network
  // 0.30 - 0.60: Push toward anomaly (J-05 at 380, 240)
  // 0.60 - 0.82: Routing emphasis
  // 0.75 - 0.96: Follow emergency corridor (Pan to X=680)
  // 0.96 - 1.00: Settle into stable final overview

  // Pan X/Y: Default center is (400, 240) which corresponds to Pan (0, 0)
  // Push toward J-05 (380, 240) -> Pan X ~ 20, Pan Y ~ 0
  // Follow emergency corridor (moving towards 680, 120) -> Pan X ~ -100, Pan Y ~ 40
  const panXAnomaly = lerp(0, 20, rangeProgressCubic(sp, 0.30, 0.60));
  const panXEmergency = lerp(panXAnomaly, -100, rangeProgressCubic(sp, 0.75, 0.96));
  const cameraPanX = isReducedMotion ? 0 : lerp(panXEmergency, 0, rangeProgressCubic(sp, 0.96, 1.0));

  const panYAnomaly = lerp(0, 0, rangeProgressCubic(sp, 0.30, 0.60));
  const panYEmergency = lerp(panYAnomaly, 40, rangeProgressCubic(sp, 0.75, 0.96));
  const cameraPanY = isReducedMotion ? 0 : lerp(panYEmergency, 0, rangeProgressCubic(sp, 0.96, 1.0));

  // Scale / Zoom: 1.0 base, pushes in to 1.15 for anomaly, 1.1 for route, 1.0 final
  const scaleAnomaly = lerp(1.0, 1.15, rangeProgressCubic(sp, 0.30, 0.60));
  const scaleEmergency = lerp(scaleAnomaly, 1.1, rangeProgressCubic(sp, 0.75, 0.96));
  const cameraScale = isReducedMotion ? 1.0 : lerp(scaleEmergency, 1.0, rangeProgressCubic(sp, 0.96, 1.0));

  return {
    networkGridOpacity,
    trafficDataMaster,
    predictionOpacity,
    predictionDashOffset,
    anomalyGlow,
    anomalyMarkerVisible,
    anomalyLabelOpacity,
    anomalyRingRadius,
    congestedRouteDim,
    aStarDrawProgress,
    aStarTotalLength,
    aStarDashOffset,
    aStarSignalProgress,
    emergencyBadgeOpacity,
    emergencyRouteDraw,
    emergencyVehicleProgress,
    emergencyVehicleX,
    isEmergencySettled,
    particleTime,
    rawParticles: cityFlowRawParticles,
    junctions: cityFlowJunctions,
    cameraPanX,
    cameraPanY,
    cameraScale,
    sp,
  };
}
