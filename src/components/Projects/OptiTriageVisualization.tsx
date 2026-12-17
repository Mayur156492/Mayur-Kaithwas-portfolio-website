import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft, CheckCircle2, Wifi } from 'lucide-react';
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
}

function buildWavePath(
  t: number,
  yOffset: number,
  amp: number,
  phase: number,
  freq: number,
  xCompression = 1.0
): string {
  const width = 340;
  const pointsCount = 40;
  let d = '';
  for (let i = 0; i <= pointsCount; i++) {
    const normX = i / pointsCount;
    const x = normX * width;
    const waveT = normX * 12 * xCompression + t * freq + phase;
    const primary = Math.sin(waveT);
    const harmonic = 0.35 * Math.sin(waveT * 2 + 0.4);
    const notch = 0.15 * Math.sin(waveT * 4);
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
}) => {
  const [internalState, setInternalState] = useState(controlledIndex ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);
  const animTimeRef = useRef(0);
  const onStateChangeRef = useRef(onStateChange);
  const onRequestStageRef = useRef(onRequestStage);
  const lastReportedStageRef = useRef<number | null>(null);

  const redPathRef = useRef<SVGPathElement>(null);
  const greenPathRef = useRef<SVGPathElement>(null);
  const bluePathRef = useRef<SVGPathElement>(null);
  const chromPathRef = useRef<SVGPathElement>(null);

  const totalStates = project.simulationStates.length; // 10 states

  // Normalized scroll progress [0.0, 1.0]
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

  // Sync state changes back to parent only in scroll-driven mode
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

  // Auto-play timer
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

  const stateData =
    project.simulationStates[currentStageIndex - 1] || project.simulationStates[0];

  // =========================================================================
  // CHOREOGRAPHED MOTION TIMELINE (0.00 -> 1.00)
  // =========================================================================
  const frame = useMemo(
    () => getOptiTriageFrame(sp, 0, isReducedMotion),
    [sp, isReducedMotion]
  );
  const frameRef = useRef(frame);
  frameRef.current = frame;

  const updateWavePaths = (t: number, f: typeof frame) => {
    if (f.rgbVisibility > 0.02) {
      redPathRef.current?.setAttribute(
        'd',
        buildWavePath(t, f.rgbRedOffset, 12 * f.rgbAmpMultiplier, 0, 1.0)
      );
      greenPathRef.current?.setAttribute(
        'd',
        buildWavePath(t, f.rgbGreenOffset, 16 * f.rgbAmpMultiplier, 0.6, 1.0)
      );
      bluePathRef.current?.setAttribute(
        'd',
        buildWavePath(t, f.rgbBlueOffset, 10 * f.rgbAmpMultiplier, 1.2, 1.0)
      );
    }
    if (f.chromAmplitude > 0.02) {
      chromPathRef.current?.setAttribute(
        'd',
        buildWavePath(
          t,
          60,
          lerp(12, 22, f.chromAmplitude),
          0.6,
          1.0,
          lerp(1.0, 1.8, f.chromCompression)
        )
      );
    }
  };

  const hasActiveWave = frame.rgbVisibility > 0.02 || frame.chromAmplitude > 0.02;

  // Imperative RAF loop for waveforms (zero React setState per frame)
  useEffect(() => {
    const t = isReducedMotion ? 0 : animTimeRef.current * 3.5;
    updateWavePaths(t, frameRef.current);

    if (isReducedMotion || !hasActiveWave) return;

    let animId: number | null = null;
    let lastTime = performance.now();

    const loop = (time: number) => {
      if (!isVisibleRef.current) {
        animId = null;
        return;
      }

      const delta = (time - lastTime) * 0.001;
      lastTime = time;
      animTimeRef.current = (animTimeRef.current + delta) % 100;
      updateWavePaths(animTimeRef.current * 3.5, frameRef.current);
      animId = requestAnimationFrame(loop);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting && animId === null) {
          lastTime = performance.now();
          animId = requestAnimationFrame(loop);
        } else if (!entry.isIntersecting && animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.05 }
    );

    if (containerRef.current) observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, [isReducedMotion, hasActiveWave, sp]);

  const {
    cameraFrameOpacity,
    faceOutlineProgress,
    faceDashOffset,
    landmarksEyes,
    landmarksNose,
    landmarksMouth,
    landmarksContour,
    roiForehead,
    roiLeftCheek,
    roiRightCheek,
    extractionPathProgress,
    rgbVisibility,
    rgbRedOffset,
    rgbGreenOffset,
    rgbBlueOffset,
    rgbAmpMultiplier,
    chromAmplitude,
    chromDominance,
    chromCompression,
    chromFaintBackground,
    fftBarsGrow,
    peakEmphasis,
    vitalHROpacity,
    vitalHRTranslateY,
    vitalHRVOpacity,
    vitalHRVTranslateY,
    vitalRROpacity,
    vitalRRTranslateY,
    sqiEvaluating,
    sqiHighQuality,
    triageStabilized,
    telemetrySignalProgress
  } = frame;

  const initialWaveT = isReducedMotion ? 0 : animTimeRef.current * 3.5;

  // Spectral FFT Bars (Frequencies 0.5Hz to 3.0Hz)
  const fftBars = [
    { freq: '0.6Hz', height: 12, isPeak: false },
    { freq: '0.8Hz', height: 22, isPeak: false },
    { freq: '1.0Hz', height: 45, isPeak: false },
    { freq: '1.23Hz (74 BPM)', height: 86, isPeak: true },
    { freq: '1.5Hz', height: 38, isPeak: false },
    { freq: '1.8Hz', height: 18, isPeak: false },
    { freq: '2.1Hz', height: 10, isPeak: false },
    { freq: '2.5Hz', height: 6, isPeak: false },
  ];

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col justify-between bg-[#08090A] border border-[#222428] relative overflow-hidden select-none">
      {/* Top Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-[#222428] bg-[#0c0e10] font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-[#00E5FF] rounded-full animate-pulse"></span>
          <span className="text-[#e2e2e5] font-semibold">OPTITRIAGE rPPG PIPELINE</span>
          <span className="text-[#858999]">|</span>
          <span className="text-[#00E5FF] font-medium">{stateData?.badge || 'CAMERA'}</span>
        </div>

        <div className="flex items-center gap-4 text-[#8e909f]">
          <span className="text-[11px]">
            PROGRESS {(sp * 100).toFixed(0)}% · STAGE{' '}
            {String(currentStageIndex).padStart(2, '0')} / {String(totalStates).padStart(2, '0')}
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
                  className="w-3.5 h-1.5 bg-[#1a1c1e] relative overflow-hidden cursor-pointer"
                  title={`Stage ${s.id}: ${s.name}`}
                  aria-label={`Jump to stage ${s.id}: ${s.name}`}
                  aria-current={s.id === currentStageIndex ? 'step' : undefined}
                >
                  <div
                    className="h-full bg-[#00E5FF] transition-all duration-75"
                    style={{ width: `${activeRatio * 100}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Dual-Viewport Simulation Canvas */}
      <div className="relative flex-1 min-h-[340px] md:min-h-[380px] p-4 flex flex-col lg:flex-row items-center justify-center gap-4 bg-tech-grid overflow-hidden">
        {/* Left Viewport: Video Feed & Facial Landmarking */}
        <div className="w-full lg:w-1/2 h-full min-h-[220px] max-h-[300px] border border-[#222428] bg-[#08090A] relative flex items-center justify-center p-3">
          <svg 
            viewBox="0 0 300 240" 
            className="w-full h-full" 
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="OptiTriage camera signal processing visualization showing facial regions, RGB signal extraction, CHROM processing, FFT analysis, and derived vital signs"
          >
            <defs>
              <linearGradient id="opti-scan" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#00E5FF" stopOpacity="0" />
                <stop offset="50%" stopColor="#00E5FF" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Video Frame HUD Box */}
            <rect
              x="20"
              y="20"
              width="260"
              height="200"
              fill="#0c0e10"
              stroke="#222428"
              strokeWidth="1.5"
              opacity={cameraFrameOpacity}
            />
            {/* Viewfinder Target Corners */}
            <g opacity={cameraFrameOpacity}>
              <path d="M 20 40 L 20 20 L 40 20" stroke="#00E5FF" strokeWidth="2" fill="none" />
              <path d="M 260 20 L 280 20 L 280 40" stroke="#00E5FF" strokeWidth="2" fill="none" />
              <path d="M 20 200 L 20 220 L 40 220" stroke="#00E5FF" strokeWidth="2" fill="none" />
              <path d="M 260 220 L 280 220 L 280 200" stroke="#00E5FF" strokeWidth="2" fill="none" />
            </g>

            {/* 1. Continuous Face Contour Drawing (0.04 -> 0.16) */}
            {faceOutlineProgress > 0.01 && (
              <g opacity={faceOutlineProgress}>
                {/* Head Silhouette */}
                <ellipse
                  cx="150"
                  cy="120"
                  rx="65"
                  ry="80"
                  fill="none"
                  stroke="#6C8CFF"
                  strokeWidth="1.5"
                  strokeDasharray="500"
                  strokeDashoffset={faceDashOffset}
                />
                {/* Eye Contours */}
                <ellipse
                  cx="125"
                  cy="105"
                  rx="10"
                  ry="5"
                  fill="none"
                  stroke="#6C8CFF"
                  strokeWidth="1"
                  opacity={faceOutlineProgress}
                />
                <ellipse
                  cx="175"
                  cy="105"
                  rx="10"
                  ry="5"
                  fill="none"
                  stroke="#6C8CFF"
                  strokeWidth="1"
                  opacity={faceOutlineProgress}
                />
                {/* Nose Contour */}
                <path
                  d="M 150 110 L 146 130 L 154 130"
                  fill="none"
                  stroke="#6C8CFF"
                  strokeWidth="1"
                  opacity={faceOutlineProgress}
                />
                {/* Mouth Contour */}
                <path
                  d="M 135 155 Q 150 165 165 155"
                  fill="none"
                  stroke="#6C8CFF"
                  strokeWidth="1"
                  opacity={faceOutlineProgress}
                />
              </g>
            )}

            {/* 2. Anatomical Facial Landmark Points (0.13 -> 0.27) */}
            {/* Eye Perimeter */}
            {landmarksEyes > 0.02 && (
              <g opacity={landmarksEyes}>
                {[
                  { x: 115, y: 105 },
                  { x: 135, y: 105 },
                  { x: 165, y: 105 },
                  { x: 185, y: 105 },
                ].map((pt, idx) => (
                  <circle
                    key={`eye-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={lerp(0.5, 1.8, landmarksEyes)}
                    fill="#00E5FF"
                  />
                ))}
              </g>
            )}

            {/* Nose Landmarks */}
            {landmarksNose > 0.02 && (
              <g opacity={landmarksNose}>
                {[
                  { x: 150, y: 110 },
                  { x: 146, y: 130 },
                  { x: 154, y: 130 },
                ].map((pt, idx) => (
                  <circle
                    key={`nose-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={lerp(0.5, 1.8, landmarksNose)}
                    fill="#00E5FF"
                  />
                ))}
              </g>
            )}

            {/* Mouth Landmarks */}
            {landmarksMouth > 0.02 && (
              <g opacity={landmarksMouth}>
                {[
                  { x: 135, y: 155 },
                  { x: 150, y: 165 },
                  { x: 165, y: 155 },
                ].map((pt, idx) => (
                  <circle
                    key={`mouth-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={lerp(0.5, 1.8, landmarksMouth)}
                    fill="#00E5FF"
                  />
                ))}
              </g>
            )}

            {/* Forehead & Contour Landmarks */}
            {landmarksContour > 0.02 && (
              <g opacity={landmarksContour}>
                {[
                  { x: 135, y: 70 },
                  { x: 150, y: 65 },
                  { x: 165, y: 70 },
                  { x: 125, y: 80 },
                  { x: 150, y: 78 },
                  { x: 175, y: 80 },
                  { x: 115, y: 130 },
                  { x: 130, y: 135 },
                  { x: 170, y: 135 },
                  { x: 185, y: 130 },
                  { x: 120, y: 145 },
                  { x: 180, y: 145 },
                  { x: 135, y: 180 },
                  { x: 150, y: 190 },
                  { x: 165, y: 180 },
                ].map((pt, idx) => (
                  <circle
                    key={`cnt-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={lerp(0.5, 1.8, landmarksContour)}
                    fill="#00E5FF"
                  />
                ))}
              </g>
            )}

            {/* 3. Microvascular Region of Interest (ROI) Sequential Masks (0.24 -> 0.38) */}
            {/* Forehead ROI */}
            {roiForehead > 0.02 && (
              <g
                transform={`translate(150, 73) scale(${lerp(0.0, 1.0, roiForehead)}) translate(-150, -73)`}
                opacity={roiForehead}
              >
                <rect
                  x="122"
                  y="62"
                  width="56"
                  height="22"
                  fill="rgba(0, 229, 255, 0.15)"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
                <text
                  x="150"
                  y="55"
                  textAnchor="middle"
                  className="font-mono text-[8px] fill-[#00E5FF] font-bold"
                >
                  ROI: VASCULAR BED
                </text>
              </g>
            )}

            {/* Left Cheek ROI */}
            {roiLeftCheek > 0.02 && (
              <g
                transform={`translate(125, 133) scale(${lerp(0.0, 1.0, roiLeftCheek)}) translate(-125, -133)`}
                opacity={roiLeftCheek}
              >
                <rect
                  x="112"
                  y="122"
                  width="26"
                  height="22"
                  fill="rgba(0, 229, 255, 0.15)"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              </g>
            )}

            {/* Right Cheek ROI */}
            {roiRightCheek > 0.02 && (
              <g
                transform={`translate(175, 133) scale(${lerp(0.0, 1.0, roiRightCheek)}) translate(-175, -133)`}
                opacity={roiRightCheek}
              >
                <rect
                  x="162"
                  y="122"
                  width="26"
                  height="22"
                  fill="rgba(0, 229, 255, 0.15)"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              </g>
            )}

            {/* 4. Technical Data Extraction Paths (0.35 -> 0.44) */}
            {extractionPathProgress > 0.02 && (
              <g opacity={extractionPathProgress}>
                <line
                  x1="178"
                  y1="73"
                  x2={lerp(178, 280, extractionPathProgress)}
                  y2="73"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
                <line
                  x1="188"
                  y1="133"
                  x2={lerp(188, 280, extractionPathProgress)}
                  y2="133"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                />
              </g>
            )}

            {/* Video HUD Labels */}
            <text x="30" y="38" className="font-mono text-[8px] fill-[#8e909f]">
              CAM0_INPUT: 1080p @ 30fps
            </text>
            <text x="30" y="210" className="font-mono text-[8px] fill-[#00E5FF]">
              {sp < 0.15
                ? 'CAMERA INITIALIZATION'
                : sp < 0.28
                ? 'FACIAL LANDMARK MESH (468 pts)'
                : sp < 0.40
                ? 'ROI SPATIAL EXTRACTION'
                : 'OPTICAL DERIVATION ACTIVE'}
            </text>
          </svg>
        </div>

        {/* Right Viewport: Mathematical Signal Transformation Pipeline */}
        <div className="w-full lg:w-1/2 h-full min-h-[220px] max-h-[300px] border border-[#222428] bg-[#08090A] relative flex flex-col justify-between p-3">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#8e909f] border-b border-[#222428] pb-1.5">
            <span>
              {sp < 0.40
                ? 'SIGNAL EXTRACTOR: STANDBY'
                : sp < 0.54
                ? 'RAW RGB SPATIAL SIGNALS'
                : sp < 0.66
                ? 'CHROM BVP PULSE SIGNAL'
                : 'FFT POWER SPECTRAL DENSITY'}
            </span>
            <span className="text-[#00E5FF]">
              {sp < 0.45 ? '0.00 Hz' : 'BANDPASS: 0.7 - 3.5 Hz'}
            </span>
          </div>

          {/* Continuous Waveform / FFT Canvas */}
          <div className="relative flex-1 flex items-center justify-center my-2">
            <svg
              viewBox="0 0 340 120"
              className="w-full h-full"
              preserveAspectRatio="none"
              role="img"
              aria-label="RGB and CHROM rPPG signal waveforms and FFT power spectrum"
            >
              {/* Grid Lines */}
              <line x1="0" y1="30" x2="340" y2="30" stroke="#1a1c1e" strokeWidth="1" />
              <line
                x1="0"
                y1="60"
                x2="340"
                y2="60"
                stroke="#222428"
                strokeWidth="1"
                strokeDasharray="3,3"
              />
              <line x1="0" y1="90" x2="340" y2="90" stroke="#1a1c1e" strokeWidth="1" />

              {/* 5. Raw RGB Traces converging to baseline (0.40 -> 0.63) */}
              {rgbVisibility > 0.02 && (
                <g opacity={rgbVisibility}>
                  {/* Red Channel */}
                  <path
                    ref={redPathRef}
                    d={buildWavePath(initialWaveT, rgbRedOffset, 12 * rgbAmpMultiplier, 0, 1.0)}
                    fill="none"
                    stroke="#F44336"
                    strokeWidth="1.5"
                    opacity={0.8}
                  />
                  {/* Green Channel (Highest Pulse Amplitude) */}
                  <path
                    ref={greenPathRef}
                    d={buildWavePath(initialWaveT, rgbGreenOffset, 16 * rgbAmpMultiplier, 0.6, 1.0)}
                    fill="none"
                    stroke="#00E676"
                    strokeWidth="1.8"
                    opacity={0.9}
                  />
                  {/* Blue Channel */}
                  <path
                    ref={bluePathRef}
                    d={buildWavePath(initialWaveT, rgbBlueOffset, 10 * rgbAmpMultiplier, 1.2, 1.0)}
                    fill="none"
                    stroke="#2979FF"
                    strokeWidth="1.5"
                    opacity={0.8}
                  />
                </g>
              )}

              {/* 6. CHROM / BVP Processed Pulse Waveform (0.47 -> 0.75) */}
              {chromAmplitude > 0.02 && (
                <g opacity={chromAmplitude * chromFaintBackground}>
                  <path
                    ref={chromPathRef}
                    d={buildWavePath(
                      initialWaveT,
                      60,
                      lerp(12, 22, chromAmplitude),
                      0.6,
                      1.0,
                      lerp(1.0, 1.8, chromCompression)
                    )}
                    fill="none"
                    stroke="#00E5FF"
                    strokeWidth={lerp(1.5, 2.2, chromDominance)}
                  />
                  {chromDominance > 0.1 && (
                    <text
                      x="5"
                      y="18"
                      className="font-mono text-[8px] fill-[#00E5FF] font-semibold"
                    >
                      BVP(t) = Xs - (σx/σy)Ys
                    </text>
                  )}
                </g>
              )}

              {/* 7. FFT Frequency Spectrum Bars (0.66 -> 0.78) */}
              {fftBarsGrow > 0.02 && (
                <g opacity={fftBarsGrow} transform="translate(20, 10)">
                  {fftBars.map((bar, bIdx) => {
                    const barH = lerp(0, bar.height, fftBarsGrow);
                    const barX = bIdx * 38;
                    const barY = 95 - barH;
                    const isEmphasized = bar.isPeak && peakEmphasis > 0.1;
                    return (
                      <g key={bIdx}>
                        <rect
                          x={barX}
                          y={barY}
                          width="24"
                          height={barH}
                          fill={bar.isPeak ? '#00E5FF' : '#1a1c1e'}
                          stroke={isEmphasized ? '#ffffff' : bar.isPeak ? '#00E5FF' : '#444653'}
                          strokeWidth={isEmphasized ? '2' : '1'}
                        />
                        <text
                          x={barX + 12}
                          y="108"
                          textAnchor="middle"
                          className={`font-mono text-[7px] ${
                            bar.isPeak ? 'fill-[#00E5FF] font-bold' : 'fill-[#8e909f]'
                          }`}
                        >
                          {bar.freq}
                        </text>
                      </g>
                    );
                  })}
                  <line x1="0" y1="95" x2="300" y2="95" stroke="#444653" strokeWidth="1" />
                </g>
              )}
            </svg>
          </div>

          {/* 8. Derived Physiological Metrics HUD Sequential Entrance (0.74 -> 0.84) */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#222428] font-mono text-center">
            {/* Heart Rate */}
            <div
              className="p-1.5 bg-[#0c0e10] border border-[#1a1c1e] transition-transform"
              style={{
                opacity: vitalHROpacity,
                transform: `translateY(${vitalHRTranslateY}px)`,
              }}
            >
              <div className="text-[9px] text-[#8e909f]">HEART RATE</div>
              <div className="text-xs md:text-sm font-bold text-white">
                {vitalHROpacity > 0.1 ? '74 BPM' : '--'}
              </div>
            </div>

            {/* HRV */}
            <div
              className="p-1.5 bg-[#0c0e10] border border-[#1a1c1e] transition-transform"
              style={{
                opacity: vitalHRVOpacity,
                transform: `translateY(${vitalHRVTranslateY}px)`,
              }}
            >
              <div className="text-[9px] text-[#8e909f]">HRV (RMSSD)</div>
              <div className="text-xs md:text-sm font-bold text-white">
                {vitalHRVOpacity > 0.1 ? '42 ms' : '--'}
              </div>
            </div>

            {/* Respiratory Rate */}
            <div
              className="p-1.5 bg-[#0c0e10] border border-[#1a1c1e] transition-transform"
              style={{
                opacity: vitalRROpacity,
                transform: `translateY(${vitalRRTranslateY}px)`,
              }}
            >
              <div className="text-[9px] text-[#8e909f]">RESPIRATORY</div>
              <div className="text-xs md:text-sm font-bold text-white">
                {vitalRROpacity > 0.1 ? '16 BrPM' : '--'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 9. Triage & Clinical Telemetry Footer (0.82 -> 1.00) */}
      <div className="px-4 py-2 bg-[#0c0e10] border-t border-[#222428] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
        {/* SQI Confidence Indicator */}
        <div className="flex items-center gap-2">
          <span className="text-[#8e909f]">SQI:</span>
          <span
            className={`font-bold ${
              sqiHighQuality > 0.3
                ? 'text-[#00E5FF]'
                : sqiEvaluating > 0.3
                ? 'text-[#FF9800]'
                : 'text-[#444653]'
            }`}
          >
            {sqiHighQuality > 0.3
              ? '0.94 (HIGH CONFIDENCE)'
              : sqiEvaluating > 0.3
              ? 'VALIDATING SIGNAL...'
              : 'STANDBY'}
          </span>
        </div>

        {/* NEWS2 Triage Stratification */}
        <div className="flex items-center gap-2">
          <span className="text-[#8e909f]">NEWS2 TRIAGE:</span>
          <span
            className={`font-bold flex items-center gap-1 ${
              triageStabilized > 0.2 ? 'text-[#00E676]' : 'text-[#444653]'
            }`}
          >
            {triageStabilized > 0.2 ? (
              <>
                <CheckCircle2 className="w-3 h-3 text-[#00E676]" />
                <span>TIER 1 (GREEN / STABLE)</span>
              </>
            ) : (
              'PENDING CLASSIFICATION'
            )}
          </span>
        </div>

        {/* Doctor Telemetry Link with traveling pulse */}
        <div
          className="flex items-center gap-1.5 transition-opacity"
          style={{ opacity: telemetrySignalProgress > 0.1 ? 1 : 0.2 }}
        >
          <Wifi className="w-3 h-3 text-[#00E5FF]" />
          <span className="text-[#00E5FF] font-medium">WEBSOCKET STREAM ACTIVE</span>
        </div>
      </div>

      {/* Bottom State Details & Playback Controls */}
      <div className="p-4 md:p-6 border-t border-[#222428] bg-[#121416]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-[#00E5FF] font-bold">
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
                className="px-3 py-2 border border-[#222428] bg-[#08090A] text-[#e2e2e5] hover:text-[#00E5FF] hover:border-[#00E5FF] transition-colors flex items-center gap-1.5 text-[11px] uppercase tracking-wider"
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
