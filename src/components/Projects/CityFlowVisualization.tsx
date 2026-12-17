import React, { useState, useEffect, useRef } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft } from 'lucide-react';
import { clamp, lerp, rangeProgress } from '../../utils/interpolation';
import { getCityFlowFrame, CityFlowFrame } from '../../models/CityFlowModel';

interface CityFlowVisualizationProps {
  project: ProjectEntry | ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
}

export const CityFlowVisualization: React.FC<CityFlowVisualizationProps> = ({
  project,
  scrollProgress,
  activeStateIndex: controlledIndex,
  onStateChange,
  onRequestStage,
  interactive = true,
  isReducedMotion = false,
}) => {
  const [internalState, setInternalState] = useState(controlledIndex ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spRef = useRef(0);
  const isReducedMotionRef = useRef(isReducedMotion);
  const isMobileRef = useRef(isMobile);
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

  // Sync refs for the RAF loop to avoid stale closures
  useEffect(() => {
    spRef.current = sp;
    scheduleDrawRef.current?.();
  }, [sp]);

  useEffect(() => {
    isReducedMotionRef.current = isReducedMotion;
    scheduleDrawRef.current?.();
  }, [isReducedMotion]);

  useEffect(() => {
    isMobileRef.current = isMobile;
    scheduleDrawRef.current?.();
  }, [isMobile]);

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

  // Main Canvas Rendering Loop with Intersection Observer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays (capped at 2 for performance)
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const logicalWidth = 800;
    const logicalHeight = 480;
    
    const resizeCanvas = () => {
      // The canvas element scales via CSS to fill the container 100%, 
      // but its internal buffer resolution needs to match the dpr.
      // Since it's a fixed aspect ratio container, we use a fixed logical size.
      if (canvas.width !== logicalWidth * dpr || canvas.height !== logicalHeight * dpr) {
        canvas.width = logicalWidth * dpr;
        canvas.height = logicalHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    let animId: number | null = null;
    let lastTime = performance.now();
    let animTime = 0;

    const projectIso = (x: number, y: number, z: number, frame: CityFlowFrame, mobile: boolean) => {
      if (mobile) {
        return { x, y: y - z };
      }
      const originX = 400;
      const originY = 160;
      
      const dx = x - 400;
      const dy = y - 240;
      
      const angle = Math.PI / 6; // 30 degrees isometric
      const isoX = (dx - dy) * Math.cos(angle);
      const isoY = (dx + dy) * Math.sin(angle) - z;
      
      return {
        x: originX + isoX * frame.cameraScale + frame.cameraPanX,
        y: originY + isoY * frame.cameraScale + frame.cameraPanY
      };
    };

    const drawFrame = (timestamp: number) => {
      resizeCanvas();

      const delta = (timestamp - lastTime) * 0.001;
      lastTime = timestamp;
      if (!isReducedMotionRef.current) {
        animTime = (animTime + delta) % 100;
      }

      const mobile = isMobileRef.current;
      const sp = spRef.current;
      const frame = getCityFlowFrame(sp, animTime, isReducedMotionRef.current);

      ctx.clearRect(0, 0, logicalWidth, logicalHeight);
      
      // Z=0 Infrastructure Floor
      if (frame.networkGridOpacity > 0.01) {
        ctx.strokeStyle = `rgba(34, 36, 40, ${frame.networkGridOpacity * 0.3})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= 800; x += 40) {
          const p1 = projectIso(x, 0, 0, frame, mobile);
          const p2 = projectIso(x, 480, 0, frame, mobile);
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
        }
        for (let y = 0; y <= 480; y += 40) {
          const p1 = projectIso(0, y, 0, frame, mobile);
          const p2 = projectIso(800, y, 0, frame, mobile);
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();

        // Main Roads Z=0
        ctx.strokeStyle = `rgba(34, 36, 40, ${frame.networkGridOpacity})`;
        ctx.lineWidth = mobile ? 4 : 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const drawLine = (x1: number, y1: number, x2: number, y2: number) => {
          const p1 = projectIso(x1, y1, 0, frame, mobile);
          const p2 = projectIso(x2, y2, 0, frame, mobile);
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
        };
        drawLine(120, 120, 680, 120);
        drawLine(120, 240, 680, 240);
        drawLine(120, 360, 680, 360);
        drawLine(120, 120, 120, 360);
        drawLine(380, 120, 380, 360);
        drawLine(680, 120, 680, 360);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        drawLine(120, 120, 380, 240);
        drawLine(380, 240, 680, 360);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Base Nodes Z=0
      frame.junctions.forEach((j, idx) => {
        const nodeOpacity = clamp((sp - idx * 0.02) * 5, 0, 1) * frame.networkGridOpacity;
        if (nodeOpacity < 0.01) return;
        const p = projectIso(j.x, j.y, 0, frame, mobile);
        const isPriority = frame.emergencyRouteDraw > 0.2 && (j.id === 'J-01' || j.id === 'J-02' || j.id === 'J-03');
        const r = isPriority ? 6 : (isReducedMotionRef.current || frame.isEmergencySettled ? 4 : 4 + 0.5 * Math.sin(animTime * 2 + idx));
        
        ctx.globalAlpha = nodeOpacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = isPriority ? '#00E676' : '#121416';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isPriority ? '#00E676' : '#6C8CFF';
        ctx.stroke();
        
        // Node labels
        ctx.fillStyle = '#8e909f';
        ctx.font = '500 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(j.id, p.x, p.y + 14);
        ctx.globalAlpha = 1.0;
      });

      // Z=5: Traffic & Congestion (Slightly elevated)
      if (frame.trafficDataMaster > 0.02) {
        ctx.globalAlpha = frame.trafficDataMaster;
        ctx.lineWidth = mobile ? 3 : 4;
        
        // Medium density
        ctx.strokeStyle = `rgba(255, 152, 0, 0.4)`;
        ctx.beginPath();
        let p1 = projectIso(120, 120, 5, frame, mobile);
        let p2 = projectIso(380, 120, 5, frame, mobile);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // High density / Congested
        ctx.strokeStyle = frame.anomalyMarkerVisible > 0.2 ? '#F44336' : '#FF9800';
        ctx.lineWidth = lerp(4, 7, frame.anomalyMarkerVisible);
        ctx.globalAlpha = frame.congestedRouteDim * frame.trafficDataMaster;
        ctx.beginPath();
        p1 = projectIso(120, 240, 5, frame, mobile);
        p2 = projectIso(380, 240, 5, frame, mobile);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Normal flow
        ctx.strokeStyle = `rgba(108, 140, 255, 0.7)`;
        ctx.lineWidth = mobile ? 3 : 4;
        ctx.globalAlpha = frame.trafficDataMaster;
        ctx.beginPath();
        p1 = projectIso(380, 240, 5, frame, mobile);
        p2 = projectIso(380, 360, 5, frame, mobile);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Moving Particles Z=5 (lightweight double-circle halo instead of expensive shadowBlur)
        if (!isReducedMotionRef.current) {
          frame.rawParticles.forEach(pt => {
            const pEntry = rangeProgress(sp, pt.startWindow, pt.startWindow + 0.12);
            if (pEntry <= 0.01) return;
            const loopT = (frame.particleTime + pt.phase) % 1.0;
            let cx = 0, cy = 0;
            if (pt.vertical) { cx = pt.x!; cy = lerp(pt.yStart!, pt.yEnd!, loopT); }
            else if (pt.diag) { cx = lerp(pt.xStart!, pt.xEnd!, loopT); cy = lerp(pt.yStart!, pt.yEnd!, loopT); }
            else { cx = lerp(pt.xStart!, pt.xEnd!, loopT); cy = pt.y!; }

            const pIso = projectIso(cx, cy, 5, frame, mobile);
            ctx.fillStyle = '#6C8CFF';
            ctx.globalAlpha = pEntry * 0.22;
            ctx.beginPath();
            ctx.arc(pIso.x, pIso.y, 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = pEntry * 0.88;
            ctx.beginPath();
            ctx.arc(pIso.x, pIso.y, 3, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.globalAlpha = 1.0;
      }

      // Z=15: Prediction Overlays
      if (frame.predictionOpacity > 0.01) {
        ctx.globalAlpha = frame.predictionOpacity;
        ctx.strokeStyle = '#6C8CFF';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = frame.predictionDashOffset;
        ctx.beginPath();
        let p1 = projectIso(380, 120, 15, frame, mobile);
        let p2 = projectIso(680, 120, 15, frame, mobile);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        p1 = projectIso(120, 360, 15, frame, mobile);
        p2 = projectIso(380, 360, 15, frame, mobile);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1.0;
      }

      // Z=40: Anomaly & A* Routing
      if (frame.anomalyGlow > 0.01 || frame.aStarDrawProgress > 0.01) {
        // Anomaly ring & marker (rendered on both desktop and mobile)
        if (frame.anomalyGlow > 0.01) {
          ctx.globalAlpha = frame.anomalyGlow;
          const f0 = projectIso(380, 240, 0, frame, mobile);
          const fZ = projectIso(380, 240, mobile ? 0 : 40, frame, mobile);
          if (!mobile) {
            ctx.strokeStyle = '#F44336';
            ctx.lineWidth = 1;
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(f0.x, f0.y); ctx.lineTo(fZ.x, fZ.y);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Anomaly expanding ring
          ctx.fillStyle = 'rgba(244, 67, 54, 0.12)';
          ctx.strokeStyle = '#F44336';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(fZ.x, fZ.y, frame.anomalyRingRadius * (mobile ? 0.85 : frame.cameraScale), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);

          // Anomaly Marker
          if (frame.anomalyMarkerVisible > 0.02) {
            ctx.globalAlpha = frame.anomalyMarkerVisible;
            ctx.fillStyle = '#F44336';
            ctx.beginPath();
            ctx.arc(fZ.x, fZ.y, lerp(4, 8, frame.anomalyMarkerVisible), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1.0;
        }

        // A* Dynamic Route Z=40
        if (frame.aStarDrawProgress > 0.01) {
          ctx.globalAlpha = frame.aStarDrawProgress;

          // Ground shadows for A* Route
          if (!mobile) {
            ctx.strokeStyle = 'rgba(0,0,0,0.45)';
            ctx.lineWidth = 7;
            ctx.beginPath();
            let s1 = projectIso(120, 240, 0, frame, mobile);
            let s2 = projectIso(120, 360, 0, frame, mobile);
            let s3 = projectIso(380, 360, 0, frame, mobile);
            let s4 = projectIso(680, 360, 0, frame, mobile);
            let s5 = projectIso(680, 240, 0, frame, mobile);
            ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.lineTo(s3.x, s3.y); ctx.lineTo(s4.x, s4.y); ctx.lineTo(s5.x, s5.y);
            ctx.stroke();
          }

          let e1 = projectIso(120, 240, 40, frame, mobile);
          let e2 = projectIso(120, 360, 40, frame, mobile);
          let e3 = projectIso(380, 360, 40, frame, mobile);
          let e4 = projectIso(680, 360, 40, frame, mobile);
          let e5 = projectIso(680, 240, 40, frame, mobile);

          ctx.setLineDash([frame.aStarTotalLength]);
          ctx.lineDashOffset = frame.aStarDashOffset;

          // Lightweight halo stroke (replaces expensive shadowBlur)
          ctx.strokeStyle = 'rgba(108, 140, 255, 0.25)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y); ctx.lineTo(e4.x, e4.y); ctx.lineTo(e5.x, e5.y);
          ctx.stroke();

          // Elevated A* Route
          ctx.strokeStyle = '#6C8CFF';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y); ctx.lineTo(e4.x, e4.y); ctx.lineTo(e5.x, e5.y);
          ctx.stroke();
          ctx.setLineDash([]);
          
          // Vertical struts at junctions
          if (!mobile) {
            ctx.strokeStyle = 'rgba(108, 140, 255, 0.4)';
            ctx.lineWidth = 1;
            const drawStrut = (x: number, y: number) => {
              const b = projectIso(x, y, 0, frame, mobile);
              const t = projectIso(x, y, 40, frame, mobile);
              ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
            };
            drawStrut(120, 240); drawStrut(120, 360); drawStrut(380, 360); drawStrut(680, 360); drawStrut(680, 240);
          }
          ctx.globalAlpha = 1.0;
        }
      }

      // Z=70: Emergency Priority Corridor
      if (frame.emergencyRouteDraw > 0.01) {
        ctx.globalAlpha = frame.emergencyRouteDraw;
        
        // Ground Shadow
        if (!mobile) {
          ctx.strokeStyle = 'rgba(0,0,0,0.5)';
          ctx.lineWidth = 11;
          let s1 = projectIso(120, 120, 0, frame, mobile);
          let s2 = projectIso(680, 120, 0, frame, mobile);
          ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
        }

        // Elevated Route
        let e1 = projectIso(120, 120, 70, frame, mobile);
        let e2 = projectIso(680, 120, 70, frame, mobile);

        // Gradient
        const grad = ctx.createLinearGradient(e1.x, e1.y, e2.x, e2.y);
        grad.addColorStop(0, '#00E676');
        grad.addColorStop(1, '#6C8CFF');

        const dist = Math.hypot(e2.x - e1.x, e2.y - e1.y);
        ctx.setLineDash([dist]);
        ctx.lineDashOffset = dist * (1 - frame.emergencyRouteDraw);

        // Lightweight halo stroke
        ctx.strokeStyle = 'rgba(0, 230, 118, 0.22)';
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();

        ctx.strokeStyle = grad;
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
        ctx.setLineDash([]);

        // Emergency Vehicle
        const vPos = projectIso(frame.emergencyVehicleX, 120, 70, frame, mobile);
        ctx.fillStyle = '#00E676';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(vPos.x, vPos.y, 7 * (mobile ? 1 : frame.cameraScale), 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Struts
        if (!mobile) {
          ctx.strokeStyle = 'rgba(0, 230, 118, 0.4)';
          ctx.lineWidth = 1;
          const drawStrut = (x: number, y: number) => {
            const b = projectIso(x, y, 0, frame, mobile);
            const t = projectIso(x, y, 70, frame, mobile);
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
          };
          drawStrut(120, 120); drawStrut(380, 120); drawStrut(680, 120);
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

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col justify-between bg-[#08090A] border border-[#222428] relative overflow-hidden select-none">
      {/* Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-[#222428] bg-[#0c0e10] font-mono text-xs z-10 relative">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-[#6C8CFF] rounded-full animate-pulse"></span>
          <span className="text-[#e2e2e5] font-semibold">CITYFLOW SCROLL ENGINE</span>
          <span className="text-[#858999]">|</span>
          <span className="text-[#6C8CFF] font-medium">{stateData?.badge || 'STAGE 01'}</span>
        </div>

        <div className="flex items-center gap-4 text-[#8e909f]">
          <span className="text-[11px]">
            PROGRESS {(sp * 100).toFixed(0)}% · STAGE{' '}
            {String(currentStageIndex).padStart(2, '0')} / {String(totalStates).padStart(2, '0')}
          </span>
          <div className="flex gap-1" role="group" aria-label="Simulation stages">
            {project.simulationStates.map((s, sIdx) => {
              const activeRatio = clamp((sp - (sIdx * (1 / totalStates))) / (1 / totalStates), 0, 1);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStage(s.id)}
                  className="w-4 h-1.5 bg-[#1a1c1e] relative overflow-hidden cursor-pointer"
                  title={`Stage ${s.id}: ${s.name}`}
                  aria-label={`Jump to stage ${s.id}: ${s.name}`}
                  aria-current={s.id === currentStageIndex ? 'step' : undefined}
                >
                  <div
                    className="h-full bg-[#6C8CFF] transition-all duration-75"
                    style={{ width: `${activeRatio * 100}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Interactive Canvas Simulation */}
      <div className="relative flex-1 min-h-[320px] md:min-h-[460px] flex items-center justify-center bg-[#08090A] overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute inset-0 bg-tech-grid opacity-30 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#6C8CFF] rounded-full blur-[120px] opacity-5 pointer-events-none" />
        
        <canvas
          ref={canvasRef}
          className="w-full h-full object-contain"
          style={{ width: '100%', height: '100%' }}
          role="img"
          aria-label="CityFlow interactive isometric traffic network simulation"
        />

        {/* Live HUD Simulation Metrics Overlay */}
        <div className="absolute top-4 left-4 font-mono text-[10px] bg-[#08090A]/90 p-3 border border-[#222428] backdrop-blur-sm space-y-1 z-10 pointer-events-none">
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
                sp > 0.45 && sp < 0.75
                  ? 'text-[#F44336] font-bold'
                  : sp > 0.75
                  ? sp >= 0.96
                    ? 'text-[#e2e2e5]'
                    : 'text-[#00E676] font-bold'
                  : 'text-[#e2e2e5]'
              }
            >
              {sp > 0.45 && sp < 0.75
                ? 'INCIDENT DETECTED'
                : sp > 0.75
                ? sp >= 0.96
                  ? 'CORRIDOR STABILIZED'
                  : 'PRIORITY DISPATCH'
                : 'ACTIVE'}
            </span>
          </div>
        </div>

        {/* Legend Overlay */}
        <div className="absolute bottom-4 right-4 font-mono text-[9px] bg-[#08090A]/90 p-2.5 border border-[#222428] backdrop-blur-sm space-y-1 z-10 pointer-events-none">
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
      <div className="p-4 md:p-6 border-t border-[#222428] bg-[#121416] z-10 relative">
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
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex - 1);
                }}
                disabled={currentStageIndex === 1}
                className="p-2 border border-[#222428] bg-[#08090A] text-[#8e909f] hover:text-white disabled:opacity-30 transition-colors"
                title="Previous Stage"
                aria-label="Previous simulation stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? 'Pause automatic stage progression' : 'Auto-play simulation stages'}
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
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex + 1);
                }}
                disabled={currentStageIndex === totalStates}
                className="p-2 border border-[#222428] bg-[#08090A] text-[#8e909f] hover:text-white disabled:opacity-30 transition-colors"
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
