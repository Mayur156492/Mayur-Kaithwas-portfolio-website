import React, { useState, useEffect, useRef } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft, CheckCircle2, Wifi, Activity } from 'lucide-react';
import { clamp, lerp } from '../../utils/interpolation';
import { getOptiTriageFrame } from '../../models/OptiTriageModel';

interface OptiTriageVisualizationProps {
  project: ProjectEntry | ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
  compactFooter?: boolean;
}

interface SimulatedCase {
  id: string;
  tier: 'URGENT' | 'PRIORITY' | 'STABLE';
  tierColor: string;
  hr: string;
  hrv: string;
  rr: string;
  sqi: string;
  freqMult: number;
  peakFreqLabel: string;
  note: string;
}

const SIMULATED_CASES: SimulatedCase[] = [
  {
    id: 'CASE-A',
    tier: 'STABLE',
    tierColor: '#34D399',
    hr: '74 BPM',
    hrv: '42 ms',
    rr: '16 BrPM',
    sqi: '94% HIGH',
    freqMult: 1.0,
    peakFreqLabel: '1.23Hz',
    note: 'Baseline optical lock · NEWS2 Tier: Green (Routine Queue)',
  },
  {
    id: 'CASE-B',
    tier: 'PRIORITY',
    tierColor: '#F59E0B',
    hr: '104 BPM',
    hrv: '24 ms',
    rr: '21 BrPM',
    sqi: '89% VALID',
    freqMult: 1.28,
    peakFreqLabel: '1.73Hz',
    note: 'Elevated cardiac & respiratory harmonic · NEWS2 Tier: Amber',
  },
  {
    id: 'CASE-C',
    tier: 'URGENT',
    tierColor: '#F87171',
    hr: '126 BPM',
    hrv: '16 ms',
    rr: '25 BrPM',
    sqi: '91% VALID',
    freqMult: 1.55,
    peakFreqLabel: '2.10Hz',
    note: 'High-priority tachycardia threshold · NEWS2 Tier: Red',
  },
];

const FFT_BASE_BARS = [
  { freq: '0.6Hz', height: 14, isPeak: false },
  { freq: '0.8Hz', height: 24, isPeak: false },
  { freq: '1.0Hz', height: 42, isPeak: false },
  { freq: '1.23Hz', height: 86, isPeak: true },
  { freq: '1.5Hz', height: 34, isPeak: false },
  { freq: '1.8Hz', height: 18, isPeak: false },
  { freq: '2.1Hz', height: 10, isPeak: false },
  { freq: '2.5Hz', height: 6, isPeak: false },
];

function buildWavePath(
  phaseAcc: number,
  yOffset: number,
  amp: number,
  phase: number,
  xCompression = 1.0
): string {
  const width = 340;
  const pointsCount = 44;
  let d = '';
  for (let i = 0; i <= pointsCount; i++) {
    const normX = i / pointsCount;
    const x = normX * width;
    const waveT = normX * 12 * xCompression + phaseAcc + phase;
    const primary = Math.sin(waveT);
    const harmonic = 0.35 * Math.sin(waveT * 2 + 0.4);
    const notch = 0.16 * Math.sin(waveT * 4);
    const y = yOffset + (primary + harmonic + notch) * amp;
    d += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }
  return d;
}

export const OptiTriageVisualization: React.FC<OptiTriageVisualizationProps> = ({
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
  const [selectedCaseId, setSelectedCaseId] = useState<string>('CASE-A');

  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);
  const targetSpRef = useRef(0);
  const displaySpRef = useRef(0);
  const wavePhaseRef = useRef(0);
  const scanPhaseRef = useRef(0);
  const targetFreqRef = useRef(1.0);
  const displayFreqRef = useRef(1.0);
  const isReducedMotionRef = useRef(isReducedMotion);
  const scheduleRenderRef = useRef<(() => void) | null>(null);
  const onStateChangeRef = useRef(onStateChange);
  const onRequestStageRef = useRef(onRequestStage);
  const lastReportedStageRef = useRef<number | null>(null);

  // Imperative SVG refs (zero React setState per animation frame)
  const scanLineRef = useRef<SVGRectElement>(null);
  const faceGroupRef = useRef<SVGGElement>(null);
  const faceEllipseRef = useRef<SVGEllipseElement>(null);
  const roiForeheadRef = useRef<SVGGElement>(null);
  const roiLeftCheekRef = useRef<SVGGElement>(null);
  const roiRightCheekRef = useRef<SVGGElement>(null);
  const extractGroupRef = useRef<SVGGElement>(null);
  const extractLine1Ref = useRef<SVGLineElement>(null);
  const extractLine2Ref = useRef<SVGLineElement>(null);
  const rgbGroupRef = useRef<SVGGElement>(null);
  const redPathRef = useRef<SVGPathElement>(null);
  const greenPathRef = useRef<SVGPathElement>(null);
  const bluePathRef = useRef<SVGPathElement>(null);
  const chromGroupRef = useRef<SVGGElement>(null);
  const chromPathRef = useRef<SVGPathElement>(null);
  const fftGroupRef = useRef<SVGGElement>(null);
  const fftBarRectRefs = useRef<Array<SVGRectElement | null>>([]);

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

  const selectedCase =
    SIMULATED_CASES.find((c) => c.id === selectedCaseId) || SIMULATED_CASES[0];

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
    scheduleRenderRef.current?.();
  }, [sp, isScrollDriven]);

  useEffect(() => {
    targetFreqRef.current = selectedCase.freqMult;
    if (isReducedMotionRef.current) {
      displayFreqRef.current = selectedCase.freqMult;
    }
    scheduleRenderRef.current?.();
  }, [selectedCase.freqMult]);

  useEffect(() => {
    isReducedMotionRef.current = isReducedMotion;
    if (isReducedMotion) {
      displaySpRef.current = targetSpRef.current;
      displayFreqRef.current = targetFreqRef.current;
    }
    scheduleRenderRef.current?.();
  }, [isReducedMotion]);

  useEffect(() => {
    if (isScrollDriven && onStateChangeRef.current && lastReportedStageRef.current !== currentStageIndex) {
      lastReportedStageRef.current = currentStageIndex;
      onStateChangeRef.current(currentStageIndex);
    }
  }, [currentStageIndex, isScrollDriven]);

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

  // Persistent single IntersectionObserver-gated RAF loop (never restarts on stage or case change)
  useEffect(() => {
    const applyImperativeFrame = (delta: number) => {
      if (!isReducedMotionRef.current) {
        // Smooth exponential damping toward target stage & waveform frequency
        const spDiff = targetSpRef.current - displaySpRef.current;
        if (Math.abs(spDiff) > 0.0005) {
          displaySpRef.current += spDiff * (1 - Math.exp(-5.4 * delta));
        } else {
          displaySpRef.current = targetSpRef.current;
        }

        const freqDiff = targetFreqRef.current - displayFreqRef.current;
        if (Math.abs(freqDiff) > 0.001) {
          displayFreqRef.current += freqDiff * (1 - Math.exp(-6.0 * delta));
        } else {
          displayFreqRef.current = targetFreqRef.current;
        }

        wavePhaseRef.current = (wavePhaseRef.current + delta * 3.4 * displayFreqRef.current) % (Math.PI * 200);
        scanPhaseRef.current = (scanPhaseRef.current + delta * 68) % 176;
      } else {
        displaySpRef.current = targetSpRef.current;
        displayFreqRef.current = targetFreqRef.current;
      }

      const f = getOptiTriageFrame(displaySpRef.current, 0, isReducedMotionRef.current);

      // 1. Continuous optical scanline sweep
      if (scanLineRef.current && !isReducedMotionRef.current) {
        scanLineRef.current.setAttribute('y', (24 + scanPhaseRef.current).toFixed(1));
      }

      // 2. Smooth face contour & ROI transitions
      const faceOp = Math.max(0.72, f.faceOutlineProgress);
      faceGroupRef.current?.setAttribute('opacity', faceOp.toFixed(3));
      if (faceEllipseRef.current) {
        const dash = f.faceOutlineProgress > 0.05 ? f.faceDashOffset : 0;
        faceEllipseRef.current.setAttribute('stroke-dashoffset', dash.toFixed(1));
      }

      const fRoi = Math.max(0.45, f.roiForehead);
      const lRoi = Math.max(0.35, f.roiLeftCheek);
      const rRoi = Math.max(0.35, f.roiRightCheek);
      roiForeheadRef.current?.setAttribute('opacity', fRoi.toFixed(3));
      roiLeftCheekRef.current?.setAttribute('opacity', lRoi.toFixed(3));
      roiRightCheekRef.current?.setAttribute('opacity', rRoi.toFixed(3));

      // 3. Smooth data extraction buses
      extractGroupRef.current?.setAttribute('opacity', f.extractionPathProgress.toFixed(3));
      const ex1 = lerp(178, 282, f.extractionPathProgress).toFixed(1);
      const ex2 = lerp(188, 282, f.extractionPathProgress).toFixed(1);
      extractLine1Ref.current?.setAttribute('x2', ex1);
      extractLine2Ref.current?.setAttribute('x2', ex2);

      // 4. Smooth RGB & CHROM waveforms
      const rgbOp = Math.max(0.42, f.rgbVisibility);
      rgbGroupRef.current?.setAttribute('opacity', rgbOp.toFixed(3));
      const phaseAcc = isReducedMotionRef.current ? 0 : wavePhaseRef.current;

      redPathRef.current?.setAttribute(
        'd',
        buildWavePath(phaseAcc, f.rgbRedOffset, 10 * f.rgbAmpMultiplier, 0)
      );
      greenPathRef.current?.setAttribute(
        'd',
        buildWavePath(phaseAcc, f.rgbGreenOffset, 15 * f.rgbAmpMultiplier, 0.6)
      );
      bluePathRef.current?.setAttribute(
        'd',
        buildWavePath(phaseAcc, f.rgbBlueOffset, 9 * f.rgbAmpMultiplier, 1.2)
      );

      const chromOp = Math.max(0.35, f.chromAmplitude) * f.chromFaintBackground;
      chromGroupRef.current?.setAttribute('opacity', chromOp.toFixed(3));
      chromPathRef.current?.setAttribute(
        'd',
        buildWavePath(
          phaseAcc,
          60,
          lerp(10, 22, Math.max(0.28, f.chromAmplitude)),
          0.6,
          lerp(1.0, 1.8, f.chromCompression)
        )
      );
      chromPathRef.current?.setAttribute(
        'stroke-width',
        lerp(1.6, 2.4, f.chromDominance).toFixed(2)
      );

      // 5. Smooth FFT spectral bar growth/shrink
      fftGroupRef.current?.setAttribute('opacity', f.fftBarsGrow.toFixed(3));
      FFT_BASE_BARS.forEach((bar, idx) => {
        const rect = fftBarRectRefs.current[idx];
        if (!rect) return;
        const barH = lerp(0, bar.height, f.fftBarsGrow);
        rect.setAttribute('height', barH.toFixed(1));
        rect.setAttribute('y', (95 - barH).toFixed(1));
        rect.setAttribute('stroke-width', bar.isPeak && f.peakEmphasis > 0.1 ? '1.8' : '1');
      });
    };

    let animId: number | null = null;
    let lastTime = performance.now();

    const loop = (time: number) => {
      if (!isVisibleRef.current || isReducedMotionRef.current) {
        animId = null;
        return;
      }
      const delta = Math.min(0.05, Math.max(0, (time - lastTime) * 0.001));
      lastTime = time;
      applyImperativeFrame(delta);
      animId = requestAnimationFrame(loop);
    };

    scheduleRenderRef.current = () => {
      if (!isVisibleRef.current) return;
      if (isReducedMotionRef.current) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
        applyImperativeFrame(0);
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
            applyImperativeFrame(0);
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
    applyImperativeFrame(0);

    return () => {
      scheduleRenderRef.current = null;
      observer.disconnect();
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  const stateData =
    project.simulationStates[currentStageIndex - 1] || project.simulationStates[0];

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex flex-col justify-between bg-[#0A0C10] border border-[#222631] relative overflow-hidden select-none"
    >
      {/* Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#222631] bg-[#0C0F14] font-mono text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className="w-1.5 h-1.5 bg-[#34D399] rounded-full"
            aria-hidden="true"
          />
          <span className="text-[#F4F5F8] font-semibold tracking-wider">
            OPTITRIAGE rPPG ENGINE
          </span>
          <span className="text-[#444653]" aria-hidden="true">|</span>
          <span className="text-[#34D399] font-medium">{stateData?.badge || 'OPTICAL'}</span>
        </div>

        <div className="flex items-center gap-3 text-[#A1A8B8]">
          <span className="font-telemetry text-[10px] uppercase tracking-wider">
            STAGE {String(currentStageIndex).padStart(2, '0')}/
            {String(totalStates).padStart(2, '0')}
          </span>
          <div className="flex gap-1" role="group" aria-label="Simulation stages">
            {project.simulationStates.map((s, sIdx) => {
              const activeRatio = clamp(
                (sp - sIdx * (1 / totalStates)) / (1 / totalStates),
                0,
                1
              );
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStage(s.id)}
                  className="w-3 h-1.5 bg-[#1a1c1e] relative overflow-hidden cursor-pointer"
                  title={`Stage ${s.id}: ${s.name}`}
                  aria-label={`Jump to stage ${s.id}: ${s.name}`}
                  aria-current={s.id === currentStageIndex ? 'step' : undefined}
                >
                  <div
                    className="h-full w-full bg-[#34D399] origin-left transition-transform duration-300 ease-out"
                    style={{ transform: `scaleX(${activeRatio})` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Dual-Viewport Optical & DSP Workspace */}
      <div className="relative flex-1 min-h-[290px] p-3 md:p-4 flex flex-col gap-3 bg-[#080A0E] overflow-hidden">
        <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none" />

        <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Left Viewport: Optical Face Mesh & ROI Acquisition */}
          <div className="min-h-[200px] border border-[#222428] bg-[#07080B]/95 relative flex items-center justify-center p-2.5">
            <svg
              viewBox="0 0 300 240"
              className="w-full h-full max-h-[245px]"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="OptiTriage optical face mesh and vascular region of interest tracking simulation"
            >
              <defs>
                <linearGradient id="opti-scan-emerald" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
                  <stop offset="50%" stopColor="#34D399" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
                </linearGradient>
              </defs>

              <rect
                x="18"
                y="18"
                width="264"
                height="204"
                fill="#0A120F"
                stroke="#222428"
                strokeWidth="1.5"
              />

              {/* Animated Optical Scanline Sweep */}
              {!isReducedMotion && (
                <rect
                  ref={scanLineRef}
                  x="20"
                  y="30"
                  width="260"
                  height="16"
                  fill="url(#opti-scan-emerald)"
                />
              )}

              {/* Viewfinder Reticle Corners */}
              <g>
                <path d="M 18 36 L 18 18 L 36 18" stroke="#34D399" strokeWidth="2" fill="none" />
                <path d="M 264 18 L 282 18 L 282 36" stroke="#34D399" strokeWidth="2" fill="none" />
                <path d="M 18 204 L 18 222 L 36 222" stroke="#34D399" strokeWidth="2" fill="none" />
                <path d="M 264 222 L 282 222 L 282 204" stroke="#34D399" strokeWidth="2" fill="none" />
              </g>

              {/* Face Contour */}
              <g ref={faceGroupRef} opacity="0.8">
                <ellipse
                  ref={faceEllipseRef}
                  cx="150"
                  cy="120"
                  rx="62"
                  ry="76"
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="1.4"
                  strokeDasharray="500"
                  strokeDashoffset="0"
                />
                <ellipse cx="126" cy="106" rx="10" ry="5" fill="none" stroke="#34D399" strokeWidth="1" opacity="0.7" />
                <ellipse cx="174" cy="106" rx="10" ry="5" fill="none" stroke="#34D399" strokeWidth="1" opacity="0.7" />
                <path d="M 150 110 L 146 130 L 154 130" fill="none" stroke="#34D399" strokeWidth="1" opacity="0.7" />
                <path d="M 136 154 Q 150 163 164 154" fill="none" stroke="#34D399" strokeWidth="1" opacity="0.7" />
              </g>

              {/* Facial Landmarks */}
              <g opacity="0.75">
                {[
                  [116, 106],
                  [136, 106],
                  [164, 106],
                  [184, 106],
                  [150, 110],
                  [146, 130],
                  [154, 130],
                  [136, 154],
                  [150, 163],
                  [164, 154],
                ].map(([x, y], i) => (
                  <circle key={`lm-${i}`} cx={x} cy={y} r="1.7" fill="#00E5FF" />
                ))}
                {[
                  [135, 70],
                  [150, 66],
                  [165, 70],
                  [120, 132],
                  [180, 132],
                  [135, 178],
                  [150, 186],
                  [165, 178],
                ].map(([x, y], i) => (
                  <circle key={`ct-${i}`} cx={x} cy={y} r="1.5" fill="#34D399" />
                ))}
              </g>

              {/* Vascular ROI Masks */}
              <g ref={roiForeheadRef} opacity="0.5">
                <rect
                  x="122"
                  y="62"
                  width="56"
                  height="20"
                  fill="rgba(52, 211, 153, 0.16)"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
                <text x="150" y="55" textAnchor="middle" className="font-mono text-[7.5px] fill-[#34D399] font-bold">
                  ROI: FOREHEAD VASCULAR BED
                </text>
              </g>
              <g ref={roiLeftCheekRef} opacity="0.4">
                <rect
                  x="112"
                  y="122"
                  width="24"
                  height="20"
                  fill="rgba(52, 211, 153, 0.16)"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              </g>
              <g ref={roiRightCheekRef} opacity="0.4">
                <rect
                  x="164"
                  y="122"
                  width="24"
                  height="20"
                  fill="rgba(52, 211, 153, 0.16)"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              </g>

              {/* Signal Extraction Bus */}
              <g ref={extractGroupRef} opacity="0">
                <line
                  ref={extractLine1Ref}
                  x1="178"
                  y1="72"
                  x2="178"
                  y2="72"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
                <line
                  ref={extractLine2Ref}
                  x1="188"
                  y1="132"
                  x2="188"
                  y2="132"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
              </g>

              <text x="28" y="34" className="font-mono text-[8px] fill-[#A1A8B8]">
                EDGE_CAM: 1080p @ 30fps · ZERO-CLOUD
              </text>
              <text x="28" y="212" className="font-mono text-[8px] fill-[#34D399]">
                {sp < 0.18
                  ? 'OPTICAL TRACKING LOCKED'
                  : sp < 0.38
                  ? '468-PT LANDMARK & ROI MASK'
                  : 'CHROM rPPG EXTRACTION ACTIVE'}
              </text>
            </svg>
          </div>

          {/* Right Viewport: Live RGB -> CHROM -> FFT Signal Engine */}
          <div className="min-h-[200px] border border-[#222428] bg-[#07080B]/95 flex flex-col justify-between p-3">
            <div className="flex items-center justify-between font-telemetry text-[10px] text-[#A1A8B8] border-b border-[#222428] pb-1.5">
              <span>
                {sp < 0.45
                  ? 'RGB OPTICAL CHANNELS'
                  : sp < 0.65
                  ? 'CHROM BVP PULSE SIGNAL'
                  : 'FFT SPECTRAL PEAK'}
              </span>
              <span className="text-[#34D399]">0.7 – 3.5 Hz</span>
            </div>

            <div className="relative flex-1 flex items-center justify-center my-1.5 min-h-[110px]">
              <svg
                viewBox="0 0 340 120"
                className="w-full h-full"
                preserveAspectRatio="none"
                role="img"
                aria-label="Live RGB chrominance blood volume pulse waveform and FFT spectrum"
              >
                <line x1="0" y1="30" x2="340" y2="30" stroke="#1a1c1e" strokeWidth="1" />
                <line x1="0" y1="60" x2="340" y2="60" stroke="#222428" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="0" y1="90" x2="340" y2="90" stroke="#1a1c1e" strokeWidth="1" />

                {/* RGB Channels */}
                <g ref={rgbGroupRef} opacity="0.45">
                  <path ref={redPathRef} d="" fill="none" stroke="#F87171" strokeWidth="1.3" opacity="0.7" />
                  <path ref={greenPathRef} d="" fill="none" stroke="#34D399" strokeWidth="1.8" opacity="0.92" />
                  <path ref={bluePathRef} d="" fill="none" stroke="#6C8CFF" strokeWidth="1.3" opacity="0.7" />
                </g>

                {/* CHROM BVP Signal */}
                <g ref={chromGroupRef} opacity="0.35">
                  <path
                    ref={chromPathRef}
                    d=""
                    fill="none"
                    stroke={selectedCase.tierColor}
                    strokeWidth="1.8"
                    style={{ transition: 'stroke 250ms ease' }}
                  />
                </g>

                {/* FFT Bars (imperatively scaled on stage transition) */}
                <g ref={fftGroupRef} opacity="0" transform="translate(20, 10)">
                  {FFT_BASE_BARS.map((bar, bIdx) => {
                    const barX = bIdx * 38;
                    return (
                      <g key={bIdx}>
                        <rect
                          ref={(el) => {
                            fftBarRectRefs.current[bIdx] = el;
                          }}
                          x={barX}
                          y={95}
                          width="24"
                          height={0}
                          fill={bar.isPeak ? selectedCase.tierColor : '#151821'}
                          stroke={bar.isPeak ? '#F4F5F8' : '#222428'}
                          strokeWidth="1"
                        />
                        <text
                          x={barX + 12}
                          y="108"
                          textAnchor="middle"
                          className="font-mono text-[7px] fill-[#A1A8B8]"
                        >
                          {bar.isPeak ? selectedCase.peakFreqLabel : bar.freq}
                        </text>
                      </g>
                    );
                  })}
                  <line x1="0" y1="95" x2="300" y2="95" stroke="#444653" strokeWidth="1" />
                </g>
              </svg>
            </div>

            {/* Derived Vitals Readout */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#222428] font-telemetry text-center">
              <div className="p-1.5 bg-[#0E1015] border border-[#222428]">
                <div className="text-[9px] text-[#858999]">HEART RATE</div>
                <div className="text-xs font-bold text-[#F4F5F8]">{selectedCase.hr}</div>
              </div>
              <div className="p-1.5 bg-[#0E1015] border border-[#222428]">
                <div className="text-[9px] text-[#858999]">HRV (RMSSD)</div>
                <div className="text-xs font-bold text-[#F4F5F8]">{selectedCase.hrv}</div>
              </div>
              <div className="p-1.5 bg-[#0E1015] border border-[#222428]">
                <div className="text-[9px] text-[#858999]">RESPIRATORY</div>
                <div className="text-xs font-bold text-[#F4F5F8]">{selectedCase.rr}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Simulated Triage Queue Strip (NEWS2 Stratification) */}
        <div className="relative z-10 border border-[#222428] bg-[#07080B]/95 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 font-telemetry text-[9px] uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-[#34D399]">
              <Activity className="w-3 h-3" aria-hidden="true" />
              <span>SIMULATED NEWS2 TRIAGE QUEUE (SELECT CASE TO INSPECT)</span>
            </span>
            <span className="text-[#858999]">PROTOTYPE SIMULATION · NOT DIAGNOSTIC</span>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
            role="group"
            aria-label="Inspect simulated triage cases"
          >
            {SIMULATED_CASES.map((c) => {
              const isSelected = c.id === selectedCaseId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCaseId(c.id)}
                  aria-pressed={isSelected}
                  style={
                    isSelected
                      ? {
                          borderColor: c.tierColor,
                          backgroundColor: `${c.tierColor}14`,
                        }
                      : undefined
                  }
                  className={`text-left px-2.5 py-2 border transition-colors font-telemetry text-[10px] ${
                    isSelected
                      ? 'text-[#F4F5F8]'
                      : 'border-[#222428] bg-[#0E1015] text-[#A1A8B8] hover:border-[#444653]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-bold text-[#F4F5F8]">{c.id}</span>
                    <span
                      className="font-bold px-1.5 py-0.5 border text-[9px]"
                      style={{ color: c.tierColor, borderColor: `${c.tierColor}55` }}
                    >
                      {c.tier}
                    </span>
                  </div>
                  <div className="text-[9px] text-[#A1A8B8] truncate">
                    {c.hr} · SQI {c.sqi}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clinical Telemetry Status Bar (merged into bottom bar when compactFooter is true) */}
      {!compactFooter && (
        <div className="px-4 py-2 bg-[#081310] border-t border-[#222428] flex flex-wrap items-center justify-between gap-2 font-telemetry text-[10px]">
          <div className="flex items-center gap-2">
            <span className="text-[#858999]">SQI:</span>
            <span className="font-bold text-[#34D399]">{selectedCase.sqi}</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#858999]">SELECTED TIER:</span>
            <span
              className="inline-flex items-center gap-1 font-bold"
              style={{ color: selectedCase.tierColor }}
            >
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              <span>{selectedCase.tier}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[#34D399]">
            <Wifi className="w-3 h-3" aria-hidden="true" />
            <span>LOCAL EDGE WORKER</span>
          </div>
        </div>
      )}

      {/* Bottom State Details & Playback Controls */}
      <div className={`${compactFooter ? 'px-4 py-3' : 'p-4 md:p-5'} border-t border-[#222631] bg-[#0C0F14]`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {compactFooter ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-telemetry text-[10px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#858999]">SQI:</span>
                <span className="font-bold text-[#34D399]">{selectedCase.sqi}</span>
              </span>
              <span
                className="inline-flex items-center gap-1 font-bold"
                style={{ color: selectedCase.tierColor }}
              >
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                <span>{selectedCase.tier}</span>
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-[#34D399]">
                <Wifi className="w-3 h-3" aria-hidden="true" />
                <span>EDGE WORKER</span>
              </span>
            </div>
          ) : (
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-telemetry text-xs text-[#34D399] font-bold">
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
                className="px-3 py-2 border border-[#222428] bg-[#07080B] text-[#F4F5F8] hover:text-[#34D399] hover:border-[#34D399] transition-colors flex items-center gap-1.5 text-[11px] uppercase tracking-wider"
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
