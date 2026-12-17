import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft } from 'lucide-react';
import { clamp, lerp } from '../../utils/interpolation';
import { getSmartClassroomFrame } from '../../models/SmartClassroomModel';

interface SmartClassroomVisualizationProps {
  project: ProjectEntry | ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
}

export const SmartClassroomVisualization: React.FC<SmartClassroomVisualizationProps> = ({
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
  const fanBladesRef = useRef<SVGGElement>(null);
  const onStateChangeRef = useRef(onStateChange);
  const onRequestStageRef = useRef(onRequestStage);
  const lastReportedStageRef = useRef<number | null>(null);

  const totalStates = project.simulationStates.length; // 8 states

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

  // Sync state index back to parent only in scroll-driven mode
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
    () => getSmartClassroomFrame(sp, 0, isReducedMotion),
    [sp, isReducedMotion]
  );

  const spRef = useRef(sp);
  spRef.current = sp;

  // Imperative RAF loop for motor fan rotation (zero React setState per frame)
  useEffect(() => {
    if (isReducedMotion || !frame.isMotorRunning) {
      const staticAngle = getSmartClassroomFrame(spRef.current, 0, isReducedMotion).motorRotationAngle;
      fanBladesRef.current?.setAttribute('transform', `translate(40, 40) rotate(${staticAngle})`);
      return;
    }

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
      const nextAngle = getSmartClassroomFrame(spRef.current, animTimeRef.current, false).motorRotationAngle;
      fanBladesRef.current?.setAttribute('transform', `translate(40, 40) rotate(${nextAngle})`);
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
  }, [isReducedMotion, frame.isMotorRunning]);

  const {
    sensorIntro,
    samplingIndicator,
    dht11Pulse,
    ldrPulse,
    dataFlowActive,
    processingActive,
    currentTemp,
    isFireAlert,
    buzzerIntensity,
    isMotorRunning,
    motorRotationAngle,
    espToDriverPulse,
    driverToMotorPulse,
    isOverridden,
    jsonField1,
    jsonField2,
    jsonField3,
    jsonField4,
  } = frame;

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col justify-between bg-[#08090A] border border-[#222428] relative overflow-hidden select-none">
      {/* Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-[#222428] bg-[#0c0e10] font-mono text-xs">
        <div className="flex items-center gap-3">
          <span
            className={`w-2 h-2 rounded-full ${
              isFireAlert ? 'bg-[#F44336] animate-ping' : 'bg-[#00E676] animate-pulse'
            }`}
          ></span>
          <span className="text-[#e2e2e5] font-semibold">ESP32 EMBEDDED HARDWARE</span>
          <span className="text-[#858999]">|</span>
          <span className="text-[#6C8CFF] font-medium">{stateData?.badge || 'SYSTEM INIT'}</span>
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

      {/* Main Physical Circuit Simulation Canvas */}
      <div className="relative flex-1 min-h-[340px] md:min-h-[380px] p-4 flex items-center justify-center bg-tech-grid overflow-hidden">
        <svg
          viewBox="0 0 780 400"
          className="w-full h-full max-h-[440px]"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Smart Classroom IoT control visualization showing temperature sensing, threshold detection, buzzer activation, motor control, and telemetry"
        >
          <defs>
            <filter id="circuit-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* ========================================================= */}
          {/* CONNECTING WIRES & CIRCUIT BUSES */}
          {/* ========================================================= */}
          {/* Wire 1: DHT11 -> ESP32 GPIO 4 */}
          <path
            d="M 160 100 L 290 100 L 290 170 L 320 170"
            fill="none"
            stroke={dataFlowActive > 0.1 ? '#6C8CFF' : '#222428'}
            strokeWidth="3"
          />
          {/* Wire 2: LDR -> ESP32 GPIO 34 */}
          <path
            d="M 160 260 L 290 260 L 290 220 L 320 220"
            fill="none"
            stroke={dataFlowActive > 0.1 ? '#6C8CFF' : '#222428'}
            strokeWidth="3"
          />

          {/* Wire 3: ESP32 GPIO 18 -> Buzzer Alarm */}
          <path
            d="M 460 170 L 520 170 L 520 100 L 600 100"
            fill="none"
            stroke={isFireAlert || isOverridden ? '#F44336' : '#222428'}
            strokeWidth={isFireAlert ? '4' : '3'}
            filter={isFireAlert ? 'url(#circuit-glow)' : undefined}
          />

          {/* Wire 4: ESP32 Logic -> L293D Driver Input */}
          <path
            d="M 460 220 L 510 220 L 510 240 L 540 240"
            fill="none"
            stroke={isMotorRunning || espToDriverPulse > 0.2 ? '#00E676' : '#222428'}
            strokeWidth="3"
          />

          {/* Wire 5: L293D Driver Output -> DC Motor */}
          <path
            d="M 640 250 L 680 250"
            fill="none"
            stroke={isMotorRunning || driverToMotorPulse > 0.2 ? '#00E676' : '#222428'}
            strokeWidth="4"
          />

          {/* Wire 6: External 9V Power Rail to L293D (Hardware Isolation) */}
          <path
            d="M 590 350 L 590 280"
            fill="none"
            stroke="#FF9800"
            strokeWidth="2.5"
            strokeDasharray="4,4"
          />
          <text x="590" y="370" textAnchor="middle" className="font-mono text-[8px] fill-[#FF9800]">
            EXT 9V DC RAIL (ISOLATED)
          </text>

          {/* Staggered Traveling Electrical Data Packets (0.12 -> 0.30) */}
          {!isReducedMotion && (
            <g>
              {/* DHT11 Data Pulse */}
              {dht11Pulse > 0.05 && (
                <circle
                  cx={lerp(160, 320, dht11Pulse)}
                  cy={dht11Pulse < 0.5 ? 100 : 170}
                  r="3.5"
                  fill="#6C8CFF"
                  filter="url(#circuit-glow)"
                />
              )}
              {/* LDR Data Pulse */}
              {ldrPulse > 0.05 && (
                <circle
                  cx={lerp(160, 320, ldrPulse)}
                  cy={ldrPulse < 0.5 ? 260 : 220}
                  r="3.5"
                  fill="#6C8CFF"
                  filter="url(#circuit-glow)"
                />
              )}
              {/* ESP32 -> Driver Actuation Pulse (0.66 -> 0.72) */}
              {espToDriverPulse > 0.05 && (
                <circle
                  cx={lerp(460, 540, espToDriverPulse)}
                  cy={240}
                  r="3.5"
                  fill="#00E676"
                  filter="url(#circuit-glow)"
                />
              )}
              {/* Driver -> Motor Actuation Pulse (0.71 -> 0.76) */}
              {driverToMotorPulse > 0.05 && (
                <circle
                  cx={lerp(640, 680, driverToMotorPulse)}
                  cy={250}
                  r="4"
                  fill="#00E676"
                  filter="url(#circuit-glow)"
                />
              )}
            </g>
          )}

          {/* ========================================================= */}
          {/* HARDWARE MODULES (PERSISTENT SCHEMATIC) */}
          {/* ========================================================= */}

          {/* MODULE 1: DHT11 Temperature & Humidity Sensor */}
          <g transform="translate(60, 60)" opacity={sensorIntro}>
            <rect
              width="100"
              height="80"
              fill="#0c0e10"
              stroke="#222428"
              strokeWidth="1.5"
              rx="2"
            />
            <rect x="0" y="0" width="100" height="20" fill="#121416" />
            <text x="50" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#e2e2e5] font-bold">
              DHT11 SENSOR
            </text>
            <text x="15" y="42" className="font-mono text-[9px] fill-[#8e909f]">
              TEMP:{' '}
              <tspan className={currentTemp >= 30 ? 'fill-[#F44336] font-bold' : 'fill-[#00E676]'}>
                {currentTemp.toFixed(1)}°C
              </tspan>
            </text>
            <text x="15" y="62" className="font-mono text-[9px] fill-[#8e909f]">
              HUMID: <tspan className="fill-[#6C8CFF]">48.0% RH</tspan>
            </text>
            {/* Small sampling pulse indicator */}
            {samplingIndicator > 0.05 && (
              <circle
                cx="88"
                cy="10"
                r="2.5"
                fill="#00E676"
                className={isReducedMotion ? undefined : 'animate-pulse'}
              />
            )}
          </g>

          {/* MODULE 2: LDR Light Sensor */}
          <g transform="translate(60, 220)" opacity={sensorIntro}>
            <rect
              width="100"
              height="80"
              fill="#0c0e10"
              stroke="#222428"
              strokeWidth="1.5"
              rx="2"
            />
            <rect x="0" y="0" width="100" height="20" fill="#121416" />
            <text x="50" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#e2e2e5] font-bold">
              LDR SENSOR
            </text>
            <text x="15" y="45" className="font-mono text-[9px] fill-[#8e909f]">
              ADC: <tspan className="fill-[#e2e2e5]">1840 / 4095</tspan>
            </text>
            <text x="15" y="65" className="font-mono text-[9px] fill-[#8e909f]">
              LIGHT: <tspan className="fill-[#6C8CFF]">620 LUX</tspan>
            </text>
          </g>

          {/* MODULE 3: ESP32 Microcontroller Core */}
          <g transform="translate(320, 120)">
            <rect
              width="140"
              height="150"
              fill="#08090A"
              stroke="#6C8CFF"
              strokeWidth="2"
              rx="4"
            />
            <rect x="0" y="0" width="140" height="24" fill="#121416" />
            <text x="70" y="16" textAnchor="middle" className="font-mono text-[10px] fill-[#6C8CFF] font-bold">
              ESP32 MCU CORE
            </text>

            {/* Microcontroller Registers */}
            <text x="12" y="45" className="font-mono text-[8px] fill-[#8e909f]">
              LOGIC: 3.3V CMOS
            </text>
            <text x="12" y="65" className="font-mono text-[8px] fill-[#8e909f]">
              THRESHOLD FIRE: <tspan className="fill-[#e2e2e5]">30.0°C</tspan>
            </text>
            <text x="12" y="83" className="font-mono text-[8px] fill-[#8e909f]">
              THRESHOLD MOTOR: <tspan className="fill-[#e2e2e5]">35.0°C</tspan>
            </text>
            <text x="12" y="103" className="font-mono text-[8px] fill-[#8e909f]">
              FIRE FLAG:{' '}
              <tspan className={isFireAlert ? 'fill-[#F44336] font-bold' : 'fill-[#8e909f]'}>
                {isFireAlert ? 'HIGH (ALARM)' : 'LOW (SAFE)'}
              </tspan>
            </text>
            <text x="12" y="123" className="font-mono text-[8px] fill-[#8e909f]">
              MOTOR PIN:{' '}
              <tspan className={isMotorRunning ? 'fill-[#00E676] font-bold' : 'fill-[#8e909f]'}>
                {isMotorRunning ? 'HIGH (RUN)' : 'LOW (STOP)'}
              </tspan>
            </text>

            {/* Core Processing Indicator (Subtle, no sci-fi glow) */}
            {processingActive > 0.05 && (
              <circle
                cx="124"
                cy="12"
                r="3"
                fill="#6C8CFF"
                className={isReducedMotion ? undefined : 'animate-pulse'}
              />
            )}
          </g>

          {/* MODULE 4: Piezo Buzzer & Visual Alarm */}
          <g transform="translate(600, 60)">
            <rect
              width="110"
              height="80"
              fill="#0c0e10"
              stroke={isFireAlert || isOverridden ? '#F44336' : '#222428'}
              strokeWidth={isFireAlert ? '2' : '1.5'}
              rx="2"
            />
            <rect x="0" y="0" width="110" height="20" fill="#121416" />
            <text x="55" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#e2e2e5] font-bold">
              PIEZO BUZZER
            </text>
            <circle
              cx="55"
              cy="48"
              r={lerp(12, 16, buzzerIntensity)}
              fill={isFireAlert || isOverridden ? '#F44336' : '#1a1c1e'}
              stroke="#222428"
              strokeWidth="2"
            />
            <text
              x="55"
              y="74"
              textAnchor="middle"
              className={`font-mono text-[8px] font-bold ${
                isFireAlert ? 'fill-[#F44336]' : isOverridden ? 'fill-[#FF9800]' : 'fill-[#8e909f]'
              }`}
            >
              {isFireAlert ? 'FIRE WARNING ON' : isOverridden ? 'OVERRIDE ON' : 'STANDBY (OFF)'}
            </text>
          </g>

          {/* MODULE 5: L293D Motor Driver IC (Optically / Electrically Isolated) */}
          <g transform="translate(540, 200)">
            <rect
              width="100"
              height="80"
              fill="#08090A"
              stroke={isMotorRunning || espToDriverPulse > 0.1 ? '#00E676' : '#222428'}
              strokeWidth="1.5"
              rx="2"
            />
            <rect x="0" y="0" width="100" height="18" fill="#121416" />
            <text x="50" y="13" textAnchor="middle" className="font-mono text-[8px] fill-[#00E676] font-bold">
              L293D DRIVER IC
            </text>
            <text x="10" y="38" className="font-mono text-[7px] fill-[#8e909f]">
              IN1 / IN2: H-BRIDGE
            </text>
            <text x="10" y="55" className="font-mono text-[7px] fill-[#8e909f]">
              VCC1: 3.3V LOGIC
            </text>
            <text x="10" y="70" className="font-mono text-[7px] fill-[#FF9800]">
              VCC2: 9.0V EXT PWR
            </text>
          </g>

          {/* MODULE 6: DC Fan Motor Actuator */}
          <g transform="translate(680, 200)">
            <circle
              cx="40"
              cy="40"
              r="35"
              fill="#0c0e10"
              stroke={isMotorRunning ? '#00E676' : '#222428'}
              strokeWidth={isMotorRunning ? '2.5' : '1.5'}
            />
            {/* Fan Blades (Rotates only when active) */}
            <g
              ref={fanBladesRef}
              transform={`translate(40, 40) rotate(${motorRotationAngle})`}
            >
              <line
                x1="-25"
                y1="0"
                x2="25"
                y2="0"
                stroke={isMotorRunning ? '#00E676' : '#444653'}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <line
                x1="0"
                y1="-25"
                x2="0"
                y2="25"
                stroke={isMotorRunning ? '#00E676' : '#444653'}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
            <text
              x="40"
              y="90"
              textAnchor="middle"
              className={`font-mono text-[8px] font-bold ${
                isMotorRunning ? 'fill-[#00E676]' : 'fill-[#8e909f]'
              }`}
            >
              {isMotorRunning ? 'FAN MOTOR: RUN' : 'FAN MOTOR: OFF'}
            </text>
          </g>
        </svg>

        {/* Dashboard JSON Telemetry Stream Overlay (Progressive Reveal 0.86 -> 1.00) */}
        <div className="absolute bottom-3 left-4 right-4 bg-[#08090A]/95 p-2.5 border border-[#222428] font-mono text-[10px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[#8e909f]">HTTP TELEMETRY JSON:</span>
            <span className="text-[#6C8CFF] font-medium truncate">
              {'{'}
              {jsonField1 > 0.1 && `"temp": ${currentTemp.toFixed(1)}, "hum": 48.0`}
              {jsonField2 > 0.1 && `, "fire": ${isFireAlert}`}
              {jsonField3 > 0.1 && `, "motor": ${isMotorRunning}`}
              {jsonField4 > 0.1 && `, "override": ${isOverridden}`}
              {'}'}
            </span>
          </div>
          <div className="text-[9px] text-[#8e909f]">
            STATUS:{' '}
            <span className={jsonField1 > 0.2 ? 'text-[#00E676]' : 'text-[#8e909f]'}>
              {jsonField1 > 0.2 ? '200 OK (ASYNC WEB SERVER)' : 'INITIALIZING...'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom State Details & Playback Controls */}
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
