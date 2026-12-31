import React, { useState, useEffect, useRef } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft, Crosshair } from 'lucide-react';
import { clamp, lerp } from '../../utils/interpolation';
import { getCityFlowFrame, CityFlowFrame, cityFlowJunctions } from '../../models/CityFlowModel';

interface CityFlowVisualizationProps {
  project: ProjectEntry | ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
  compactFooter?: boolean;
}

interface VehicleSpec {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  speed: number;
  phase: number;
  corridor: 'north' | 'central' | 'south' | 'vertical' | 'diag';
}

const CITY_VEHICLES: VehicleSpec[] = [
  // North arterial (J-01 -> J-03)
  { id: 1, x1: 120, y1: 120, x2: 680, y2: 120, speed: 0.22, phase: 0.04, corridor: 'north' },
  { id: 2, x1: 120, y1: 120, x2: 680, y2: 120, speed: 0.22, phase: 0.38, corridor: 'north' },
  { id: 3, x1: 680, y1: 120, x2: 120, y2: 120, speed: 0.19, phase: 0.72, corridor: 'north' },
  // Central arterial (J-04 -> J-05 -> J-06, subject to congestion)
  { id: 4, x1: 120, y1: 240, x2: 680, y2: 240, speed: 0.18, phase: 0.10, corridor: 'central' },
  { id: 5, x1: 120, y1: 240, x2: 680, y2: 240, speed: 0.18, phase: 0.34, corridor: 'central' },
  { id: 6, x1: 120, y1: 240, x2: 680, y2: 240, speed: 0.18, phase: 0.62, corridor: 'central' },
  { id: 7, x1: 680, y1: 240, x2: 120, y2: 240, speed: 0.16, phase: 0.85, corridor: 'central' },
  // South arterial (J-07 -> J-09, A* bypass corridor)
  { id: 8, x1: 120, y1: 360, x2: 680, y2: 360, speed: 0.24, phase: 0.15, corridor: 'south' },
  { id: 9, x1: 120, y1: 360, x2: 680, y2: 360, speed: 0.24, phase: 0.56, corridor: 'south' },
  { id: 10, x1: 680, y1: 360, x2: 120, y2: 360, speed: 0.21, phase: 0.82, corridor: 'south' },
  // Vertical arterials
  { id: 11, x1: 120, y1: 120, x2: 120, y2: 360, speed: 0.26, phase: 0.22, corridor: 'vertical' },
  { id: 12, x1: 380, y1: 120, x2: 380, y2: 360, speed: 0.23, phase: 0.50, corridor: 'vertical' },
  { id: 13, x1: 680, y1: 360, x2: 680, y2: 120, speed: 0.25, phase: 0.78, corridor: 'vertical' },
  // Diagonal bypass
  { id: 14, x1: 120, y1: 120, x2: 380, y2: 240, speed: 0.21, phase: 0.30, corridor: 'diag' },
];

// Subtle low-profile city block footprints between roads
const CITY_BLOCKS = [
  { x: 155, y: 148, w: 190, h: 64, hZ: 12 },
  { x: 415, y: 148, w: 230, h: 64, hZ: 16 },
  { x: 155, y: 268, w: 190, h: 64, hZ: 10 },
  { x: 415, y: 268, w: 230, h: 64, hZ: 14 },
];

type InspectTargetId = 'J-05' | 'J-01' | 'J-08' | 'J-03';

const INSPECT_TARGETS: Array<{
  id: InspectTargetId;
  label: string;
  role: string;
}> = [
  { id: 'J-05', label: 'J-05 CORE', role: 'Isolation Forest Anomaly Sentry' },
  { id: 'J-01', label: 'J-01 NORTH', role: 'Emergency Dispatch Origin' },
  { id: 'J-08', label: 'J-08 BYPASS', role: 'A* Reroute Distribution Node' },
  { id: 'J-03', label: 'J-03 EAST', role: 'Priority Corridor Terminus' },
];

export const CityFlowVisualization: React.FC<CityFlowVisualizationProps> = ({
  project,
  scrollProgress,
  activeStateIndex: controlledIndex,
  onStateChange,
  onRequestStage,
  interactive = true,
  isReducedMotion = false,
  compactFooter = false,
}) => {
  const [internalState, setInternalState] = useState(controlledIndex ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [selectedJunctionId, setSelectedJunctionId] = useState<string>('J-05');

  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetSpRef = useRef(0);
  const displaySpRef = useRef(0);
  const isReducedMotionRef = useRef(isReducedMotion);
  const isMobileRef = useRef(isMobile);
  const selectedJunctionRef = useRef(selectedJunctionId);
  const lastFrameRef = useRef<CityFlowFrame | null>(null);
  const scheduleDrawRef = useRef<(() => void) | null>(null);
  const onStateChangeRef = useRef(onStateChange);
  const onRequestStageRef = useRef(onRequestStage);
  const lastReportedStageRef = useRef<number | null>(null);

  const totalStates = project.simulationStates.length;

  const isScrollDriven = typeof scrollProgress === 'number' && !Number.isNaN(scrollProgress);
  const standaloneStage = clamp(controlledIndex ?? internalState, 1, Math.max(1, totalStates));
  const sp = isScrollDriven
    ? clamp(scrollProgress, 0, 1)
    : totalStates > 1
    ? clamp((standaloneStage - 1) / (totalStates - 1), 0, 1)
    : 0;

  const currentStageIndex = isScrollDriven
    ? Math.min(totalStates, Math.floor(sp * (totalStates - 0.001)) + 1)
    : standaloneStage;

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    onRequestStageRef.current = onRequestStage;
  }, [onRequestStage]);

  useEffect(() => {
    if (!isScrollDriven && controlledIndex !== undefined) {
      setInternalState(clamp(controlledIndex, 1, Math.max(1, totalStates)));
    }
  }, [controlledIndex, isScrollDriven, totalStates]);

  useEffect(() => {
    targetSpRef.current = sp;
    if (isReducedMotionRef.current || isScrollDriven) {
      displaySpRef.current = sp;
    }
    scheduleDrawRef.current?.();
  }, [sp, isScrollDriven]);

  useEffect(() => {
    isReducedMotionRef.current = isReducedMotion;
    if (isReducedMotion) {
      displaySpRef.current = targetSpRef.current;
    }
    scheduleDrawRef.current?.();
  }, [isReducedMotion]);

  useEffect(() => {
    isMobileRef.current = isMobile;
    scheduleDrawRef.current?.();
  }, [isMobile]);

  useEffect(() => {
    selectedJunctionRef.current = selectedJunctionId;
    scheduleDrawRef.current?.();
  }, [selectedJunctionId]);

  useEffect(() => {
    if (isScrollDriven && onStateChangeRef.current && lastReportedStageRef.current !== currentStageIndex) {
      lastReportedStageRef.current = currentStageIndex;
      onStateChangeRef.current(currentStageIndex);
    }
  }, [currentStageIndex, isScrollDriven]);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      isMobileRef.current = mobile;
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const goToStage = (target: number) => {
    const clampedTarget = clamp(target, 1, Math.max(1, totalStates));
    if (isScrollDriven) {
      onRequestStageRef.current?.(clampedTarget);
      return;
    }
    setInternalState(clampedTarget);
    onStateChangeRef.current?.(clampedTarget);
  };

  useEffect(() => {
    if (!isPlaying || totalStates <= 1) return;
    const interval = setInterval(() => {
      if (isScrollDriven) {
        const nextStage = currentStageIndex >= totalStates ? 1 : currentStageIndex + 1;
        onRequestStageRef.current?.(nextStage);
      } else {
        setInternalState((prev) => {
          const next = prev >= totalStates ? 1 : prev + 1;
          onStateChangeRef.current?.(next);
          return next;
        });
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [isPlaying, totalStates, isScrollDriven, currentStageIndex]);

  const projectPoint = (
    x: number,
    y: number,
    z: number,
    frame: CityFlowFrame,
    mobile: boolean
  ) => {
    if (mobile) {
      return { x, y: y - z * 0.4 };
    }
    const originX = 400;
    const originY = 178;
    const dx = x - 400;
    const dy = y - 240;
    const angle = Math.PI / 6;
    const isoX = (dx - dy) * Math.cos(angle);
    const isoY = (dx + dy) * Math.sin(angle) - z;
    return {
      x: originX + isoX * frame.cameraScale + frame.cameraPanX,
      y: originY + isoY * frame.cameraScale + frame.cameraPanY,
    };
  };

  // Interactive canvas hit-test to inspect junctions by click
  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const frame = lastFrameRef.current;
    if (!canvas || !frame) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = ((event.clientX - rect.left) / rect.width) * 800;
    const clickY = ((event.clientY - rect.top) / rect.height) * 480;

    let closestId: string | null = null;
    let minDist = 36;
    for (const j of frame.junctions) {
      const p = projectPoint(j.x, j.y, 0, frame, isMobileRef.current);
      const d = Math.hypot(p.x - clickX, p.y - clickY);
      if (d < minDist) {
        minDist = d;
        closestId = j.id;
      }
    }

    if (closestId) {
      setSelectedJunctionId(closestId);
    }
  };

  // Main Canvas 2D Living Simulation Loop (IntersectionObserver-gated, zero React setState/frame)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const logicalWidth = 800;
    const logicalHeight = 480;

    const resizeCanvas = () => {
      if (canvas.width !== logicalWidth * dpr || canvas.height !== logicalHeight * dpr) {
        canvas.width = logicalWidth * dpr;
        canvas.height = logicalHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    let animId: number | null = null;
    let lastTime = performance.now();
    let animTime = 0;

    const drawFrame = (timestamp: number) => {
      resizeCanvas();

      const delta = Math.min(0.05, Math.max(0, (timestamp - lastTime) * 0.001));
      lastTime = timestamp;
      if (!isReducedMotionRef.current) {
        animTime = (animTime + delta) % 1000;
        // Smooth exponential damping from currently displayed progress to target stage progress
        const diff = targetSpRef.current - displaySpRef.current;
        if (Math.abs(diff) > 0.0005) {
          const easeAlpha = 1 - Math.exp(-5.2 * delta);
          displaySpRef.current += diff * easeAlpha;
        } else {
          displaySpRef.current = targetSpRef.current;
        }
      } else {
        displaySpRef.current = targetSpRef.current;
      }

      const mobile = isMobileRef.current;
      const spVal = displaySpRef.current;
      const frame = getCityFlowFrame(spVal, animTime, isReducedMotionRef.current);
      lastFrameRef.current = frame;

      // Living baseline visibility floor so Stage 1 (sp=0) is immediately rich and active
      const gridAlpha = Math.max(0.88, frame.networkGridOpacity);
      const flowAlpha = Math.max(0.65, frame.trafficDataMaster);
      const congestionFactor = clamp(frame.anomalyGlow * 0.8 + (spVal > 0.25 && spVal < 0.72 ? 0.45 : 0.12), 0, 1);

      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      // 1. Z=0 Architectural Telemetry Grid Floor
      ctx.strokeStyle = `rgba(0, 229, 255, ${gridAlpha * 0.08})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 80; x <= 720; x += 40) {
        const p1 = projectPoint(x, 80, 0, frame, mobile);
        const p2 = projectPoint(x, 400, 0, frame, mobile);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      for (let y = 80; y <= 400; y += 40) {
        const p1 = projectPoint(80, y, 0, frame, mobile);
        const p2 = projectPoint(720, y, 0, frame, mobile);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // 2. Subtle Extruded Urban Blocks (desktop isometric depth)
      if (!mobile) {
        CITY_BLOCKS.forEach((b) => {
          const b0 = projectPoint(b.x, b.y, 0, frame, false);
          const b1 = projectPoint(b.x + b.w, b.y, 0, frame, false);
          const b2 = projectPoint(b.x + b.w, b.y + b.h, 0, frame, false);
          const b3 = projectPoint(b.x, b.y + b.h, 0, frame, false);

          const t0 = projectPoint(b.x, b.y, b.hZ, frame, false);
          const t1 = projectPoint(b.x + b.w, b.y, b.hZ, frame, false);
          const t2 = projectPoint(b.x + b.w, b.y + b.h, b.hZ, frame, false);
          const t3 = projectPoint(b.x, b.y + b.h, b.hZ, frame, false);

          // Side faces
          ctx.fillStyle = 'rgba(10, 20, 32, 0.72)';
          ctx.beginPath();
          ctx.moveTo(b3.x, b3.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.lineTo(t3.x, t3.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = 'rgba(7, 15, 24, 0.85)';
          ctx.beginPath();
          ctx.moveTo(b1.x, b1.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.closePath();
          ctx.fill();

          // Roof footprint
          ctx.fillStyle = 'rgba(13, 25, 40, 0.65)';
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(t0.x, t0.y);
          ctx.lineTo(t1.x, t1.y);
          ctx.lineTo(t2.x, t2.y);
          ctx.lineTo(t3.x, t3.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      }

      // 3. Arterial Road Network Base (Z=0)
      const drawRoad = (x1: number, y1: number, x2: number, y2: number, z = 0) => {
        const p1 = projectPoint(x1, y1, z, frame, mobile);
        const p2 = projectPoint(x2, y2, z, frame, mobile);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      };

      // Road bed
      ctx.strokeStyle = 'rgba(24, 34, 48, 0.95)';
      ctx.lineWidth = mobile ? 7 : 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      drawRoad(120, 120, 680, 120);
      drawRoad(120, 240, 680, 240);
      drawRoad(120, 360, 680, 360);
      drawRoad(120, 120, 120, 360);
      drawRoad(380, 120, 380, 360);
      drawRoad(680, 120, 680, 360);
      ctx.stroke();

      // Subtle cyan telemetry lane centerlines
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = isReducedMotionRef.current ? 0 : -(animTime * 14);
      ctx.beginPath();
      drawRoad(120, 120, 680, 120);
      drawRoad(120, 240, 680, 240);
      drawRoad(120, 360, 680, 360);
      drawRoad(120, 120, 120, 360);
      drawRoad(380, 120, 380, 360);
      drawRoad(680, 120, 680, 360);
      ctx.stroke();

      // Diagonal bypass link
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.18)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      drawRoad(120, 120, 380, 240);
      drawRoad(380, 240, 680, 360);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4. Dynamic Traffic Density & Congestion Corridors (Z=4)
      ctx.globalAlpha = flowAlpha;

      // North corridor moderate load
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.32)';
      ctx.lineWidth = mobile ? 3 : 4;
      ctx.beginPath();
      drawRoad(120, 120, 680, 120, 4);
      ctx.stroke();

      // Central corridor (J-04 -> J-05) dynamic congestion heat
      const isCentralIncident = frame.anomalyGlow > 0.15;
      ctx.strokeStyle = isCentralIncident
        ? `rgba(248, 113, 113, ${0.55 + 0.35 * frame.anomalyGlow})`
        : `rgba(245, 158, 11, ${0.35 + 0.3 * congestionFactor})`;
      ctx.lineWidth = lerp(3.5, 7, congestionFactor);
      ctx.globalAlpha = frame.congestedRouteDim * flowAlpha;
      ctx.beginPath();
      drawRoad(120, 240, 380, 240, 4);
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      // 5. Living Moving Vehicles with Directional Light-Trails (Z=6)
      const vehiclesToDraw = mobile ? CITY_VEHICLES.slice(0, 8) : CITY_VEHICLES;
      vehiclesToDraw.forEach((v) => {
        // Vehicles on central corridor slow down during congestion/anomaly
        const speedMultiplier =
          v.corridor === 'central' && frame.anomalyGlow > 0.15
            ? lerp(1.0, 0.25, frame.anomalyGlow)
            : v.corridor === 'south' && frame.aStarDrawProgress > 0.3
            ? 1.25
            : 1.0;

        const tRaw = isReducedMotionRef.current
          ? v.phase
          : (animTime * v.speed * speedMultiplier + v.phase) % 1.0;
        const tailT = Math.max(0, tRaw - 0.055);

        const headX = lerp(v.x1, v.x2, tRaw);
        const headY = lerp(v.y1, v.y2, tRaw);
        const tailX = lerp(v.x1, v.x2, tailT);
        const tailY = lerp(v.y1, v.y2, tailT);

        const pHead = projectPoint(headX, headY, 6, frame, mobile);
        const pTail = projectPoint(tailX, tailY, 6, frame, mobile);

        const isCongestedCar =
          v.corridor === 'central' && (frame.anomalyGlow > 0.15 || spVal > 0.32);
        const isPriorityCar = v.corridor === 'north' && frame.emergencyRouteDraw > 0.25;
        const color = isCongestedCar
          ? '#F59E0B'
          : isPriorityCar
          ? '#34D399'
          : '#00E5FF';

        // Directional light trail
        ctx.strokeStyle = isCongestedCar
          ? 'rgba(245, 158, 11, 0.45)'
          : isPriorityCar
          ? 'rgba(52, 211, 153, 0.5)'
          : 'rgba(0, 229, 255, 0.45)';
        ctx.lineWidth = mobile ? 2 : 2.6;
        ctx.beginPath();
        ctx.moveTo(pTail.x, pTail.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();

        // Outer halo
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(pHead.x, pHead.y, mobile ? 4.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Crisp vehicle head
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = '#F4F5F8';
        ctx.beginPath();
        ctx.arc(pHead.x, pHead.y, mobile ? 2.1 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      // 6. Z=16: LSTM / GRU Predictive Horizon Overlays
      if (frame.predictionOpacity > 0.01) {
        ctx.globalAlpha = frame.predictionOpacity;
        ctx.strokeStyle = '#00E5FF';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = frame.predictionDashOffset;
        ctx.beginPath();
        drawRoad(380, 120, 680, 120, 16);
        drawRoad(120, 360, 380, 360, 16);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1.0;
      }

      // 7. Z=0 Junction Nodes + Selected Inspection Reticle
      const selectedId = selectedJunctionRef.current;
      frame.junctions.forEach((j, idx) => {
        const p = projectPoint(j.x, j.y, 0, frame, mobile);
        const isPriority =
          frame.emergencyRouteDraw > 0.2 &&
          (j.id === 'J-01' || j.id === 'J-02' || j.id === 'J-03');
        const isAnomalyNode = j.id === 'J-05' && frame.anomalyGlow > 0.15;
        const isSelected = j.id === selectedId;

        const baseR = isPriority ? 6 : isAnomalyNode ? 6 : 4.5;
        const r =
          isReducedMotionRef.current || frame.isEmergencySettled
            ? baseR
            : baseR + 0.55 * Math.sin(animTime * 2.8 + idx);

        // Selected target reticle
        if (isSelected) {
          const reticleR = isReducedMotionRef.current
            ? 14
            : 13 + 2 * Math.sin(animTime * 4);
          ctx.strokeStyle = isAnomalyNode ? '#F87171' : '#00E5FF';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(p.x, p.y, reticleR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isAnomalyNode
          ? '#F87171'
          : isPriority
          ? '#34D399'
          : '#07111C';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isAnomalyNode
          ? '#F87171'
          : isPriority
          ? '#34D399'
          : '#00E5FF';
        ctx.stroke();

        ctx.fillStyle = isSelected ? '#F4F5F8' : '#A1A8B8';
        ctx.font = isSelected ? '700 10px monospace' : '500 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(j.id, p.x, p.y + 15);
      });

      // 8. Z=38: Animated Incident / Anomaly Radar at J-05
      if (frame.anomalyGlow > 0.01) {
        const f0 = projectPoint(380, 240, 0, frame, mobile);
        const fZ = projectPoint(380, 240, mobile ? 0 : 38, frame, mobile);

        ctx.globalAlpha = frame.anomalyGlow;
        if (!mobile) {
          ctx.strokeStyle = '#F87171';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(f0.x, f0.y);
          ctx.lineTo(fZ.x, fZ.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Expanding animated radar sonar pulse
        const sonarPhase = isReducedMotionRef.current ? 0.5 : (animTime * 0.85) % 1.0;
        const sonarR = lerp(8, 38, sonarPhase) * (mobile ? 0.85 : frame.cameraScale);
        ctx.strokeStyle = `rgba(248, 113, 113, ${(1 - sonarPhase) * 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fZ.x, fZ.y, sonarR, 0, Math.PI * 2);
        ctx.stroke();

        // Outer anomaly containment ring
        ctx.fillStyle = 'rgba(248, 113, 113, 0.14)';
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(
          fZ.x,
          fZ.y,
          frame.anomalyRingRadius * (mobile ? 0.85 : frame.cameraScale),
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        if (frame.anomalyMarkerVisible > 0.02) {
          ctx.globalAlpha = frame.anomalyMarkerVisible;
          ctx.fillStyle = '#F87171';
          ctx.beginPath();
          ctx.arc(fZ.x, fZ.y, lerp(4, 7.5, frame.anomalyMarkerVisible), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1.0;
      }

      // 9. Z=38: Elevated A* Dynamic Reroute
      if (frame.aStarDrawProgress > 0.01) {
        ctx.globalAlpha = frame.aStarDrawProgress;

        const pts = [
          [120, 240],
          [120, 360],
          [380, 360],
          [680, 360],
          [680, 240],
        ] as const;

        if (!mobile) {
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          pts.forEach(([x, y], i) => {
            const s = projectPoint(x, y, 0, frame, false);
            if (i === 0) ctx.moveTo(s.x, s.y);
            else ctx.lineTo(s.x, s.y);
          });
          ctx.stroke();
        }

        const elevated = pts.map(([x, y]) => projectPoint(x, y, 38, frame, mobile));
        ctx.setLineDash([frame.aStarTotalLength]);
        ctx.lineDashOffset = frame.aStarDashOffset;

        ctx.strokeStyle = 'rgba(0, 229, 255, 0.24)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        elevated.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        ctx.strokeStyle = '#00E5FF';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        elevated.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.setLineDash([]);

        if (!mobile) {
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
          ctx.lineWidth = 1;
          pts.forEach(([x, y]) => {
            const b = projectPoint(x, y, 0, frame, false);
            const t = projectPoint(x, y, 38, frame, false);
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(t.x, t.y);
            ctx.stroke();
          });
        }
        ctx.globalAlpha = 1.0;
      }

      // 10. Z=66: Emerald Emergency Priority Corridor + Active Dispatch Vehicle
      if (frame.emergencyRouteDraw > 0.01) {
        ctx.globalAlpha = frame.emergencyRouteDraw;

        if (!mobile) {
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
          ctx.lineWidth = 10;
          const s1 = projectPoint(120, 120, 0, frame, false);
          const s2 = projectPoint(680, 120, 0, frame, false);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }

        const e1 = projectPoint(120, 120, 66, frame, mobile);
        const e2 = projectPoint(680, 120, 66, frame, mobile);
        const grad = ctx.createLinearGradient(e1.x, e1.y, e2.x, e2.y);
        grad.addColorStop(0, '#34D399');
        grad.addColorStop(1, '#00E5FF');

        const dist = Math.hypot(e2.x - e1.x, e2.y - e1.y);
        ctx.setLineDash([dist]);
        ctx.lineDashOffset = dist * (1 - frame.emergencyRouteDraw);

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.24)';
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(e1.x, e1.y);
        ctx.lineTo(e2.x, e2.y);
        ctx.stroke();

        ctx.strokeStyle = grad;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(e1.x, e1.y);
        ctx.lineTo(e2.x, e2.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Emergency Dispatch Vehicle with pulsing priority halo
        const vPos = projectPoint(frame.emergencyVehicleX, 120, 66, frame, mobile);
        if (!isReducedMotionRef.current) {
          const haloPhase = (animTime * 1.4) % 1.0;
          ctx.strokeStyle = `rgba(52, 211, 153, ${1 - haloPhase})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(vPos.x, vPos.y, lerp(8, 22, haloPhase), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#34D399';
        ctx.strokeStyle = '#F4F5F8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vPos.x, vPos.y, 6.5 * (mobile ? 1 : frame.cameraScale), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (!mobile) {
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
          ctx.lineWidth = 1;
          [120, 380, 680].forEach((x) => {
            const b = projectPoint(x, 120, 0, frame, false);
            const t = projectPoint(x, 120, 66, frame, false);
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(t.x, t.y);
            ctx.stroke();
          });
        }
        ctx.globalAlpha = 1.0;
      }
    };

    const loop = (timestamp: number) => {
      if (!isVisibleRef.current || isReducedMotionRef.current) {
        animId = null;
        return;
      }
      drawFrame(timestamp);
      animId = requestAnimationFrame(loop);
    };

    scheduleDrawRef.current = () => {
      if (!isVisibleRef.current) return;
      if (isReducedMotionRef.current) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
        drawFrame(performance.now());
      } else if (animId === null) {
        lastTime = performance.now();
        animId = requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          lastTime = performance.now();
          if (isReducedMotionRef.current) {
            drawFrame(lastTime);
          } else if (animId === null) {
            animId = requestAnimationFrame(loop);
          }
        } else if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.05 }
    );

    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      scheduleDrawRef.current = null;
      observer.disconnect();
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  const stateData =
    project.simulationStates[currentStageIndex - 1] || project.simulationStates[0];

  const inspectedJunction =
    cityFlowJunctions.find((j) => j.id === selectedJunctionId) || cityFlowJunctions[4];
  const inspectedMeta = INSPECT_TARGETS.find((t) => t.id === selectedJunctionId);

  const junctionStatus =
    selectedJunctionId === 'J-05' && sp > 0.44 && sp < 0.78
      ? { label: 'ANOMALY SPIKE', color: '#F87171' }
      : (selectedJunctionId === 'J-01' || selectedJunctionId === 'J-03') && sp > 0.74
      ? { label: 'PRIORITY LOCK', color: '#34D399' }
      : selectedJunctionId === 'J-08' && sp > 0.62
      ? { label: 'A* DIVERSION', color: '#00E5FF' }
      : { label: 'NOMINAL FLOW', color: '#00E5FF' };

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex flex-col justify-between bg-[#0A0C10] border border-[#222631] relative overflow-hidden select-none"
    >
      {/* Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#222631] bg-[#0C0F14] font-mono text-xs z-10 relative">
        <div className="flex items-center gap-2.5">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]"
            aria-hidden="true"
          />
          <span className="text-[#F4F5F8] font-semibold tracking-wider">CITYFLOW COMMAND</span>
          <span className="text-[#444653]" aria-hidden="true">|</span>
          <span className="text-[#00E5FF] font-medium">{stateData?.badge || 'TOPOLOGY'}</span>
        </div>

        <div className="flex items-center gap-3 text-[#A1A8B8]">
          <span className="font-telemetry text-[10px] uppercase tracking-wider">
            SIMULATION · STAGE {String(currentStageIndex).padStart(2, '0')}/
            {String(totalStates).padStart(2, '0')}
          </span>
          <div className="flex gap-1" role="group" aria-label="Simulation stages">
            {project.simulationStates.map((s, sIdx) => {
              const activeRatio = clamp((sp - sIdx * (1 / totalStates)) / (1 / totalStates), 0, 1);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStage(s.id)}
                  className="w-3.5 h-1.5 bg-[#1a1c1e] relative overflow-hidden cursor-pointer"
                  title={`Stage ${s.id}: ${s.name}`}
                  aria-label={`Jump to stage ${s.id}: ${s.name}`}
                  aria-current={s.id === currentStageIndex ? 'step' : undefined}
                >
                  <div
                    className="h-full w-full bg-[#00E5FF] origin-left transition-transform duration-300 ease-out"
                    style={{ transform: `scaleX(${activeRatio})` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Interactive Canvas Simulation */}
      <div className="relative flex-1 min-h-[320px] md:min-h-[420px] flex items-center justify-center bg-[#080A0E] overflow-hidden">
        <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none" />

        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-full object-contain cursor-crosshair"
          style={{ width: '100%', height: '100%' }}
          role="img"
          aria-label="CityFlow interactive isometric smart-city traffic network simulation. Click a junction or use the inspect controls to view junction telemetry."
        />

        {/* Top-Left Live Simulation Telemetry HUD */}
        <div className="absolute top-3 left-3 font-telemetry text-[10px] bg-[#07080B]/92 px-3 py-2.5 border border-[#00E5FF]/30 backdrop-blur-sm space-y-1 z-10 pointer-events-none max-w-[230px]">
          <div className="text-[#858999] uppercase tracking-wider">SIMULATED NETWORK HUD</div>
          <div className="text-[#F4F5F8]">
            MODE:{' '}
            <span className="text-[#00E5FF]">
              {sp < 0.18
                ? 'TOPOLOGY GRAPH'
                : sp < 0.35
                ? 'STREAM INGESTION'
                : sp < 0.50
                ? 'LSTM FORECAST (15m)'
                : sp < 0.65
                ? 'ISOLATION FOREST'
                : sp < 0.80
                ? 'A* DYNAMIC REROUTE'
                : sp < 0.94
                ? 'EMERGENCY PRIORITY'
                : 'FLOW STABILIZED'}
            </span>
          </div>
          <div className="text-[#A1A8B8]">
            STATE:{' '}
            <span
              className="font-bold"
              style={{
                color:
                  sp > 0.45 && sp < 0.75
                    ? '#F87171'
                    : sp > 0.75
                    ? '#34D399'
                    : '#00E5FF',
              }}
            >
              {sp > 0.45 && sp < 0.75
                ? 'INCIDENT AT J-05'
                : sp > 0.75
                ? sp >= 0.96
                  ? 'CORRIDOR CLEAR'
                  : 'PRIORITY DISPATCH'
                : 'ACTIVE FLOW'}
            </span>
          </div>
        </div>

        {/* Top-Right Selected Node Inspector Card */}
        <div className="hidden sm:block absolute top-3 right-3 font-telemetry text-[10px] bg-[#07080B]/92 px-3 py-2.5 border border-[#222428] backdrop-blur-sm space-y-1 z-10 pointer-events-none max-w-[210px]">
          <div className="flex items-center justify-between gap-2 text-[#00E5FF]">
            <span className="inline-flex items-center gap-1 font-bold">
              <Crosshair className="w-3 h-3" aria-hidden="true" />
              <span>{inspectedJunction.id}</span>
            </span>
            <span className="font-bold" style={{ color: junctionStatus.color }}>
              {junctionStatus.label}
            </span>
          </div>
          <div className="text-[#F4F5F8] font-medium truncate">{inspectedJunction.name}</div>
          <div className="text-[#858999] text-[9px] truncate">
            {inspectedMeta?.role || 'Arterial Junction Node'}
          </div>
        </div>

        {/* Bottom-Left Keyboard-Accessible Node Inspect Strip (shown inline in footer when compactFooter is true) */}
        {!compactFooter && (
          <div
            className="absolute bottom-3 left-3 flex flex-wrap gap-1 z-10"
            role="group"
            aria-label="Inspect CityFlow junctions"
          >
            {INSPECT_TARGETS.map((target) => {
              const isActive = selectedJunctionId === target.id;
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => setSelectedJunctionId(target.id)}
                  aria-pressed={isActive}
                  className={`font-telemetry text-[9px] px-2 py-1 border uppercase tracking-wider transition-colors ${
                    isActive
                      ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#F4F5F8] font-bold'
                      : 'border-[#222428] bg-[#07080B]/90 text-[#A1A8B8] hover:text-[#F4F5F8] hover:border-[#444653]'
                  }`}
                >
                  {target.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom-Right Legend */}
        <div className="hidden md:block absolute bottom-3 right-3 font-telemetry text-[9px] bg-[#07080B]/92 px-2.5 py-2 border border-[#222428] backdrop-blur-sm space-y-1 z-10 pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#00E5FF]" />
            <span className="text-[#A1A8B8]">ACTIVE / A* ROUTE</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#F59E0B]" />
            <span className="text-[#A1A8B8]">CONGESTION</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#F87171]" />
            <span className="text-[#A1A8B8]">ANOMALY RADAR</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-1 bg-[#34D399]" />
            <span className="text-[#A1A8B8]">EMERGENCY CORRIDOR</span>
          </div>
        </div>
      </div>

      {/* Bottom State Explanation & Playback Controller */}
      <div className={`${compactFooter ? 'px-4 py-3' : 'p-4 md:p-5'} border-t border-[#222631] bg-[#0C0F14] z-10 relative`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {compactFooter ? (
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Inspect CityFlow junctions"
            >
              {INSPECT_TARGETS.map((target) => {
                const isActive = selectedJunctionId === target.id;
                return (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => setSelectedJunctionId(target.id)}
                    aria-pressed={isActive}
                    className={`font-telemetry text-[10px] px-2.5 py-1.5 border uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'border-[#00E5FF] bg-[#00E5FF]/12 text-[#F4F5F8] font-bold'
                        : 'border-[#222631] bg-[#080A0F] text-[#9BA3B5] hover:text-[#F4F5F8] hover:border-[#3A4152]'
                    }`}
                  >
                    {target.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-telemetry text-xs text-[#00E5FF] font-bold">
                  STAGE {String(currentStageIndex).padStart(2, '0')}:
                </span>
                <span className="font-display text-sm font-semibold text-[#F4F5F8]">
                  {stateData.name}
                </span>
              </div>
              <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed">
                {stateData.details}
              </p>
            </div>
          )}

          {interactive && (
            <div className="flex items-center gap-2 self-end md:self-auto font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex - 1);
                }}
                disabled={currentStageIndex === 1}
                className="p-2 border border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:text-[#F4F5F8] disabled:opacity-30 transition-colors"
                title="Previous Stage"
                aria-label="Previous simulation stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-pressed={isPlaying}
                aria-label={
                  isPlaying
                    ? 'Pause automatic stage progression'
                    : 'Auto-play simulation stages'
                }
                className="px-3 py-2 border border-[#222428] bg-[#07080B] text-[#F4F5F8] hover:text-[#00E5FF] hover:border-[#00E5FF] transition-colors flex items-center gap-1.5 text-[11px] uppercase tracking-wider"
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
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex + 1);
                }}
                disabled={currentStageIndex === totalStates}
                className="p-2 border border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:text-[#F4F5F8] disabled:opacity-30 transition-colors"
                title="Next Stage"
                aria-label="Next simulation stage"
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
