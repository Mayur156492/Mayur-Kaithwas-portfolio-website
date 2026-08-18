import React, { useState, useEffect } from 'react';
import { ProjectMeta } from '../../types';
import { Play, Pause, ChevronRight, ChevronLeft } from 'lucide-react';
import {
  rangeProgress,
  rangeProgressCubic,
  staggerRange,
  clamp,
  lerp,
  smoothstep,
} from '../../utils/interpolation';

interface CityFlowVisualizationProps {
  project: ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
}

export const CityFlowVisualization: React.FC<CityFlowVisualizationProps> = ({
  project,
  scrollProgress = 0,
  activeStateIndex: controlledIndex,
  onStateChange,
  interactive = true,
  isReducedMotion = false,
}) => {
  const [internalState, setInternalState] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [animTime, setAnimTime] = useState(0);

  const totalStates = project.simulationStates.length; // 6 states

  // Normalized scroll progress [0.0, 1.0]
  const isScrollDriven = scrollProgress !== undefined && scrollProgress >= 0;
  const sp = isScrollDriven
    ? clamp(scrollProgress, 0, 1)
    : clamp((internalState - 1) / (totalStates - 1), 0, 1);

  // Derive current stage index from continuous progress
  const currentStageIndex = Math.min(
    totalStates,
    Math.floor(sp * (totalStates - 0.001)) + 1
  );

  // Sync state index changes back to parent
  useEffect(() => {
    if (isScrollDriven && onStateChange) {
      onStateChange(currentStageIndex);
    }
  }, [currentStageIndex, isScrollDriven, onStateChange]);

  // Subtle ambient time loop for traveling particles & breathing indicators
  useEffect(() => {
    if (isReducedMotion) return;
    let animId: number;
    let lastTime = performance.now();

    const loop = (time: number) => {
      const delta = (time - lastTime) * 0.001;
      lastTime = time;
      setAnimTime((t) => (t + delta) % 100);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isReducedMotion]);

  // Auto-play fallback
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setInternalState((prev) => (prev >= totalStates ? 1 : prev + 1));
      }, 3500);
    }
    return () => clearInterval(interval);
  }, [isPlaying, totalStates]);

  const stateData =
    project.simulationStates[currentStageIndex - 1] || project.simulationStates[0];

  // =========================================================================
  // CHOREOGRAPHED MOTION TIMELINE (0.00 -> 1.00)
  // =========================================================================

  // 1. Network Foundation (0.00 -> 0.20): Base network establishes, nodes scale & settle
  const networkGridOpacity = rangeProgress(sp, 0.00, 0.16);

  // 2. Traffic Data (0.12 -> 0.38): Staggered entry from boundary junctions
  const trafficDataMaster = rangeProgress(sp, 0.12, 0.38);

  // 3. Traffic Intelligence / Prediction (0.28 -> 0.50): Slower dashed forecast overlays
  const predictionOpacity = rangeProgress(sp, 0.28, 0.46) * 0.65;
  const predictionDashOffset = isReducedMotion ? 0 : -(animTime * 12 + sp * 80);

  // 4. Anomaly Discovery Sequence (0.43 -> 0.62)
  const anomalyGlow = rangeProgress(sp, 0.43, 0.52);
  const anomalyRingProgress = rangeProgressCubic(sp, 0.46, 0.54);
  const anomalyMarkerVisible = rangeProgress(sp, 0.52, 0.58);
  const anomalyLabelOpacity = rangeProgress(sp, 0.55, 0.62);
  const anomalyRingRadius = lerp(6, 34, anomalyRingProgress);

  // 5. Route Optimization (0.55 -> 0.78): Causal congestion dimming -> A* path drawing
  const congestedRouteDim = lerp(1.0, 0.22, rangeProgress(sp, 0.55, 0.64));
  const aStarDrawProgress = rangeProgressCubic(sp, 0.60, 0.76);
  const aStarTotalLength = 1400;
  const aStarDashOffset = aStarTotalLength * (1 - aStarDrawProgress);
  const aStarSignalProgress = rangeProgress(sp, 0.64, 0.77);

  // 6. Emergency Priority Corridor (0.70 -> 0.94): Sequence to destination & calm settlement
  const emergencyBadgeOpacity = rangeProgress(sp, 0.70, 0.76);
  const emergencyRouteDraw = rangeProgressCubic(sp, 0.73, 0.84);
  const emergencyVehicleProgress = rangeProgressCubic(sp, 0.82, 0.90);
  const emergencyVehicleX = lerp(120, 680, emergencyVehicleProgress);
  const isEmergencySettled = sp >= 0.94;

  // Staggered traffic particles along corridors
  const particleTime = isReducedMotion ? 0 : animTime * 0.35 + sp * 0.2;
  const rawParticles = [
    // Top arterial 1 & 2 (starts at 0.12, 0.15)
    { id: 1, startWindow: 0.12, xStart: 120, xEnd: 680, y: 120, phase: 0.05 },
    { id: 2, startWindow: 0.15, xStart: 120, xEnd: 680, y: 120, phase: 0.55 },
    // Middle arterial 3 & 4 (starts at 0.18, 0.21)
    { id: 3, startWindow: 0.18, xStart: 120, xEnd: 680, y: 240, phase: 0.25 },
    { id: 4, startWindow: 0.21, xStart: 120, xEnd: 680, y: 240, phase: 0.75 },
    // Bottom arterial 5 (starts at 0.24)
    { id: 5, startWindow: 0.24, xStart: 120, xEnd: 680, y: 360, phase: 0.40 },
    // Vertical Central 6 (starts at 0.27)
    { id: 6, startWindow: 0.27, x: 380, yStart: 120, yEnd: 360, phase: 0.15, vertical: true },
    // Diagonal Bypass 7 (starts at 0.30)
    { id: 7, startWindow: 0.30, xStart: 120, xEnd: 380, yStart: 120, yEnd: 240, phase: 0.60, diag: true },
  ];

  // Junction node definitions
  const junctions = [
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

  return (
    <div className="w-full h-full flex flex-col justify-between bg-[#08090A] border border-[#222428] relative overflow-hidden select-none">
      {/* Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-[#222428] bg-[#0c0e10] font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-[#6C8CFF] rounded-full animate-pulse"></span>
          <span className="text-[#e2e2e5] font-semibold">CITYFLOW SCROLL ENGINE</span>
          <span className="text-[#444653]">|</span>
          <span className="text-[#6C8CFF] font-medium">{stateData?.badge || 'STAGE 01'}</span>
        </div>

        <div className="flex items-center gap-4 text-[#8e909f]">
          <span className="text-[11px]">
            PROGRESS {(sp * 100).toFixed(0)}% · STAGE{' '}
            {String(currentStageIndex).padStart(2, '0')} / {String(totalStates).padStart(2, '0')}
          </span>
          <div className="flex gap-1">
            {project.simulationStates.map((s, sIdx) => {
              const stageStep = 1 / (totalStates - 1);
              const targetP = sIdx * stageStep;
              const activeRatio = clamp((sp - (sIdx * (1 / totalStates))) / (1 / totalStates), 0, 1);
              return (
                <div
                  key={s.id}
                  className="w-4 h-1.5 bg-[#1a1c1e] relative overflow-hidden"
                  title={s.name}
                >
                  <div
                    className="h-full bg-[#6C8CFF] transition-all duration-75"
                    style={{ width: `${activeRatio * 100}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Interactive SVG Network Simulation Canvas */}
      <div className="relative flex-1 min-h-[320px] md:min-h-[380px] p-4 flex items-center justify-center bg-tech-grid">
        <svg
          viewBox="0 0 800 480"
          className="w-full h-full max-h-[460px]"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <filter id="cityflow-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <linearGradient id="emergency-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00E676" />
              <stop offset="100%" stopColor="#6C8CFF" />
            </linearGradient>
          </defs>

          {/* 1. Road Network Grid Links (Backbone established in 0.00 -> 0.20) */}
          <g stroke="#222428" strokeWidth="6" strokeLinecap="round" opacity={networkGridOpacity}>
            {/* Primary Grid Corridors */}
            <line x1="120" y1="120" x2="380" y2="120" />
            <line x1="380" y1="120" x2="680" y2="120" />
            <line x1="120" y1="240" x2="380" y2="240" />
            <line x1="380" y1="240" x2="680" y2="240" />
            <line x1="120" y1="360" x2="380" y2="360" />
            <line x1="380" y1="360" x2="680" y2="360" />

            {/* Vertical Arterials */}
            <line x1="120" y1="120" x2="120" y2="360" />
            <line x1="380" y1="120" x2="380" y2="360" />
            <line x1="680" y1="120" x2="680" y2="360" />

            {/* Diagonal Bypass Links */}
            <line x1="120" y1="120" x2="380" y2="240" strokeDasharray="4,4" strokeWidth="2" />
            <line x1="380" y1="240" x2="680" y2="360" strokeDasharray="4,4" strokeWidth="2" />
          </g>

          {/* 2. Traffic Flow Density Overlays (0.12 -> 0.38+) */}
          {trafficDataMaster > 0.02 && (
            <g opacity={trafficDataMaster}>
              {/* Moderate Flow Corridors */}
              <line
                x1="120"
                y1="120"
                x2="380"
                y2="120"
                stroke="#FF9800"
                strokeWidth="4"
                strokeOpacity={0.4}
              />
              {/* Congested Corridor at West Hub -> Met Core with causal dimming */}
              <line
                x1="120"
                y1="240"
                x2="380"
                y2="240"
                stroke={anomalyMarkerVisible > 0.2 ? '#F44336' : '#FF9800'}
                strokeWidth={lerp(4, 7, anomalyMarkerVisible)}
                opacity={congestedRouteDim}
              />
              <line
                x1="380"
                y1="240"
                x2="380"
                y2="360"
                stroke="#6C8CFF"
                strokeWidth="4"
                strokeOpacity="0.7"
              />
            </g>
          )}

          {/* Continuous Moving Traffic Flow Particles (Staggered offsets 0.12 -> 0.38) */}
          {!isReducedMotion && trafficDataMaster > 0.05 && (
            <g opacity={trafficDataMaster}>
              {rawParticles.map((pt) => {
                const pEntry = rangeProgress(sp, pt.startWindow, pt.startWindow + 0.12);
                if (pEntry <= 0.01) return null;

                let cx = 0;
                let cy = 0;
                const loopT = (particleTime + pt.phase) % 1.0;

                if (pt.vertical) {
                  cx = pt.x!;
                  cy = lerp(pt.yStart!, pt.yEnd!, loopT);
                } else if (pt.diag) {
                  cx = lerp(pt.xStart!, pt.xEnd!, loopT);
                  cy = lerp(pt.yStart!, pt.yEnd!, loopT);
                } else {
                  cx = lerp(pt.xStart!, pt.xEnd!, loopT);
                  cy = pt.y!;
                }

                return (
                  <circle
                    key={pt.id}
                    cx={cx}
                    cy={cy}
                    r="3.5"
                    fill="#6C8CFF"
                    filter="url(#cityflow-glow)"
                    opacity={pEntry * 0.85}
                  />
                );
              })}
            </g>
          )}

          {/* 3. Traffic Intelligence / Prediction Overlays (0.28 -> 0.50) */}
          {predictionOpacity > 0.02 && (
            <g opacity={predictionOpacity}>
              <line
                x1="380"
                y1="120"
                x2="680"
                y2="120"
                stroke="#6C8CFF"
                strokeWidth="3"
                strokeDasharray="6,6"
                strokeDashoffset={predictionDashOffset}
              />
              <line
                x1="120"
                y1="360"
                x2="380"
                y2="360"
                stroke="#6C8CFF"
                strokeWidth="3"
                strokeDasharray="6,6"
                strokeDashoffset={predictionDashOffset}
              />
            </g>
          )}

          {/* 4. Anomaly Discovery Sequence at J-05 (0.43 -> 0.62) */}
          {anomalyGlow > 0.02 && (
            <g transform="translate(380, 240)">
              {/* Subtle expanding detection boundary ring */}
              <circle
                r={anomalyRingRadius}
                fill="rgba(244, 67, 54, 0.12)"
                stroke="#F44336"
                strokeWidth="1.5"
                strokeDasharray="4,4"
                opacity={anomalyGlow}
              />
              {/* Anomaly Discovery Marker */}
              {anomalyMarkerVisible > 0.02 && (
                <circle
                  r={lerp(4, 8, anomalyMarkerVisible)}
                  fill="#F44336"
                  opacity={anomalyMarkerVisible}
                />
              )}
              {/* Anomaly Description Label */}
              {anomalyLabelOpacity > 0.05 && (
                <g opacity={anomalyLabelOpacity}>
                  <rect
                    x="-70"
                    y="-55"
                    width="140"
                    height="24"
                    fill="#08090A"
                    stroke="#F44336"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="-39"
                    textAnchor="middle"
                    className="font-mono text-[9px] fill-[#F44336] font-bold"
                  >
                    ISOLATION FOREST: ANOMALY
                  </text>
                </g>
              )}
            </g>
          )}

          {/* 5. Route Optimization: Dynamic Re-routing Path Drawing (0.55 -> 0.78) */}
          {aStarDrawProgress > 0.02 && (
            <g opacity={aStarDrawProgress}>
              <path
                d="M120,240 L120,360 L380,360 L680,360 L680,240"
                fill="none"
                stroke="#6C8CFF"
                strokeWidth="3.5"
                strokeDasharray={`${aStarTotalLength}`}
                strokeDashoffset={aStarDashOffset}
                strokeLinecap="round"
                filter="url(#cityflow-glow)"
              />
              {/* Traveling signal pulse along newly calculated A* route */}
              {!isReducedMotion && aStarSignalProgress > 0.1 && (
                <circle
                  cx={
                    aStarDrawProgress < 0.3
                      ? 120
                      : aStarDrawProgress < 0.8
                      ? lerp(120, 680, (aStarDrawProgress - 0.3) / 0.5)
                      : 680
                  }
                  cy={
                    aStarDrawProgress < 0.3
                      ? lerp(240, 360, aStarDrawProgress / 0.3)
                      : aStarDrawProgress < 0.8
                      ? 360
                      : lerp(360, 240, (aStarDrawProgress - 0.8) / 0.2)
                  }
                  r="4"
                  fill="#6C8CFF"
                  filter="url(#cityflow-glow)"
                />
              )}
              <text
                x="480"
                y="385"
                textAnchor="middle"
                className="font-mono text-[9px] fill-[#6C8CFF] font-bold"
                opacity={aStarDrawProgress}
              >
                A* DYNAMIC RE-ROUTING (BYPASS)
              </text>
            </g>
          )}

          {/* 6. Emergency Priority Routing Corridor (0.70 -> 0.94) */}
          {emergencyRouteDraw > 0.02 && (
            <g opacity={emergencyRouteDraw}>
              <line
                x1="120"
                y1="120"
                x2="680"
                y2="120"
                stroke="url(#emergency-grad)"
                strokeWidth="8"
                strokeDasharray="560"
                strokeDashoffset={560 * (1 - emergencyRouteDraw)}
                filter="url(#cityflow-glow)"
              />
              {/* Emergency vehicle marker moving continuously */}
              <circle
                cx={emergencyVehicleX}
                cy="120"
                r="7"
                fill="#00E676"
                stroke="#ffffff"
                strokeWidth="2"
              />
              {emergencyBadgeOpacity > 0.05 && (
                <g opacity={emergencyBadgeOpacity}>
                  <rect
                    x="230"
                    y="70"
                    width="220"
                    height="26"
                    fill="#08090A"
                    stroke="#00E676"
                    strokeWidth="1.5"
                  />
                  <text
                    x="340"
                    y="87"
                    textAnchor="middle"
                    className="font-mono text-[10px] fill-[#00E676] font-bold"
                  >
                    EMERGENCY-PRIORITY ROUTING CORRIDOR
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Persistent Junction Nodes with Staggered Entrance (0.00 -> 0.20) */}
          {junctions.map((j, idx) => {
            // Staggered node opacity 0.0 -> 1.0 across 0.00 to 0.18
            const nodeOpacity = staggerRange(sp, 0.00, 0.18, idx, junctions.length, 0.4);
            const nodeScale = lerp(0.96, 1.0, nodeOpacity);

            const isAnomalyNode = j.id === 'J-05' && anomalyMarkerVisible > 0.2;
            const isPriorityNode =
              emergencyRouteDraw > 0.2 &&
              (j.id === 'J-01' || j.id === 'J-02' || j.id === 'J-03');

            // Subtle node breathing (calm, stops when settled)
            const breathingR =
              isReducedMotion || isEmergencySettled
                ? 6
                : 6 + 0.6 * Math.sin(animTime * 2 + idx * 0.8);

            return (
              <g
                key={j.id}
                transform={`translate(${j.x}, ${j.y}) scale(${nodeScale})`}
                opacity={nodeOpacity}
              >
                <circle
                  r={
                    isAnomalyNode
                      ? lerp(6, 10, anomalyMarkerVisible)
                      : isPriorityNode
                      ? 8
                      : breathingR
                  }
                  fill={isAnomalyNode ? '#F44336' : isPriorityNode ? '#00E676' : '#121416'}
                  stroke={isAnomalyNode ? '#ffffff' : isPriorityNode ? '#00E676' : '#6C8CFF'}
                  strokeWidth="2"
                />
                <text
                  y="20"
                  textAnchor="middle"
                  className="font-mono text-[9px] fill-[#8e909f] font-medium"
                >
                  {j.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Live HUD Simulation Metrics Overlay */}
        <div className="absolute top-4 left-4 font-mono text-[10px] bg-[#08090A]/90 p-3 border border-[#222428] backdrop-blur-sm space-y-1">
          <div className="text-[#8e909f]">NETWORK METRICS:</div>
          <div className="text-[#e2e2e5]">
            STAGE:{' '}
            <span className="text-[#6C8CFF]">
              {sp < 0.18
                ? 'TOPOLOGY INGESTION'
                : sp < 0.35
                ? 'TRAFFIC STREAMING'
                : sp < 0.50
                ? 'LSTM PREDICTION (15m)'
                : sp < 0.65
                ? 'ISOLATION FOREST ANOMALY'
                : sp < 0.80
                ? 'A* IMPEDANCE RE-ROUTING'
                : sp < 0.94
                ? 'EMERGENCY-PRIORITY ROUTING'
                : 'FLOW STABILIZATION (RESOLVED)'}
            </span>
          </div>
          <div className="text-[#8e909f]">
            STATUS:{' '}
            <span
              className={
                anomalyMarkerVisible > 0.4 && sp < 0.75
                  ? 'text-[#F44336] font-bold'
                  : emergencyRouteDraw > 0.4
                  ? 'text-[#00E676] font-bold'
                  : 'text-[#e2e2e5]'
              }
            >
              {anomalyMarkerVisible > 0.4 && sp < 0.75
                ? 'INCIDENT DETECTED'
                : emergencyRouteDraw > 0.4
                ? isEmergencySettled
                  ? 'CORRIDOR STABILIZED'
                  : 'PRIORITY DISPATCH'
                : 'ACTIVE'}
            </span>
          </div>
        </div>

        {/* Legend Overlay */}
        <div className="absolute bottom-4 right-4 font-mono text-[9px] bg-[#08090A]/90 p-2.5 border border-[#222428] backdrop-blur-sm space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#6C8CFF]"></span>
            <span className="text-[#8e909f]">OPTIMIZED CORRIDOR</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#FF9800]"></span>
            <span className="text-[#8e909f]">MEDIUM DENSITY</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#F44336]"></span>
            <span className="text-[#8e909f]">HIGH DENSITY / ANOMALY</span>
          </div>
        </div>
      </div>

      {/* Bottom State Explanation & Controller */}
      <div className="p-4 md:p-6 border-t border-[#222428] bg-[#121416]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-[#6C8CFF] font-bold">
                STAGE {String(currentStageIndex).padStart(2, '0')}:
              </span>
              <span className="font-display text-sm font-semibold text-white">
                {stateData.name}
              </span>
            </div>
            <p className="font-sans text-xs text-[#8e909f] leading-relaxed">
              {stateData.details}
            </p>
          </div>

          {/* Controls */}
          {interactive && (
            <div className="flex items-center gap-2 self-end md:self-auto font-mono text-xs">
              <button
                onClick={() => {
                  const target = Math.max(1, currentStageIndex - 1);
                  setInternalState(target);
                  if (onStateChange) onStateChange(target);
                }}
                disabled={currentStageIndex === 1}
                className="p-2 border border-[#222428] bg-[#08090A] text-[#8e909f] hover:text-white disabled:opacity-30 transition-colors"
                title="Previous Stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-3 py-2 border border-[#222428] bg-[#08090A] text-[#e2e2e5] hover:text-[#6C8CFF] hover:border-[#6C8CFF] transition-colors flex items-center gap-1.5 text-[11px] uppercase tracking-wider"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>PAUSE</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>AUTO</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  const target = Math.min(totalStates, currentStageIndex + 1);
                  setInternalState(target);
                  if (onStateChange) onStateChange(target);
                }}
                disabled={currentStageIndex === totalStates}
                className="p-2 border border-[#222428] bg-[#08090A] text-[#8e909f] hover:text-white disabled:opacity-30 transition-colors"
                title="Next Stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
